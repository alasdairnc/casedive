/**
 * Live evaluation of the case finder (docs/case-finder.md). Never run in CI.
 *
 *   npm run eval:case-finder -- --limit 5          # on your Claude subscription
 *   npm run eval:case-finder -- --limit 28         # the session failures, which run first
 *   npm run eval:case-finder -- --ids a,b
 *   npm run eval:case-finder -- --via api          # on the API key in .env
 *
 * Runs the labelled scenarios through the code /api/analyze uses. Progress is
 * saved after each one, so running it again carries on; --fresh starts over.
 * On the subscription each model call goes through Claude Code (`claude -p`) on
 * this machine and counts toward the plan's usage limits. That is for testing
 * only: the live site has to use the API key.
 */
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const via = option("via", "subscription");
const limit = Number(option("limit", Infinity));
const maxUsd = Number(option("max-usd", 5));
const ids = option("ids", null)?.split(",");
const concurrency = Number(option("concurrency", 3));
if (!["subscription", "api"].includes(via) || Number.isNaN(limit + maxUsd)) {
  console.error("Use --via subscription or --via api, and numbers for --limit and --max-usd.");
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, "..");
const outFile = path.join(root, "tmp", "case-finder-eval.json");

const realKey = process.env.ANTHROPIC_API_KEY;
if (via === "api" && !realKey) {
  console.error("ANTHROPIC_API_KEY is not set.");
  process.exit(1);
}
// Only the case finder is under test.
for (const name of ["STATUTE_GROUNDING", "OPEN_CASE_SEARCH", "RETRIEVAL_FULLTEXT"]) {
  delete process.env[name];
}
process.env.CASE_FINDER = "on";

const { __testables } = await import("../api/analyze.js");
const { fetchCase } = await import("../api/_a2aj.js");
const { findCases, pickFromCorpus, readDecision } = await import("../api/_caseFinder.js");
const { MASTER_CASE_LAW_DB } = await import("../src/lib/caselaw/index.js");
const { normalizeFilters } = await import("../api/_filters.js");
const { runCaseLawRetrieval } = await import("../api/_retrievalOrchestrator.js");
const { classifyScenario } = await import("./_retrievalGoldEval.js");
const set = async (file, name) => (await import(`../tests/unit/${file}.js`))[name];

// ── Scenarios ────────────────────────────────────────────────────────────────

const { ACTOR_SET, DECOYS, FINDER_LABELS, OFF_TOPIC, OUTSIDE_LABELS, OUTSIDE_SET } = await import(
  "../tests/unit/caseFinderSet.js"
);
const failureSet = await set("retrievalFailureSet", "RETRIEVAL_FAILURE_SET");
const scenarios = [
  // First, so --limit 28 runs just these: the prompts weren't adjusted on them.
  ...(await set("retrievalSessionSet", "RETRIEVAL_SESSION_SET")),
  ...(await set("caseFinderFreshSet", "FRESH_SET")),
  ...OUTSIDE_SET,
  ...ACTOR_SET,
  ...(await set("retrievalHomepageSet", "RETRIEVAL_HOMEPAGE_SET")),
  ...(await set("retrievalGoldSet", "RETRIEVAL_GOLD_SET")),
  ...(await set("retrievalHeldOutSet", "RETRIEVAL_HELD_OUT_SET")),
  ...(await set("retrievalHeldOutSet2", "RETRIEVAL_HELD_OUT_SET_2")),
  ...(await set("retrievalNearMissNegatives", "RETRIEVAL_NEAR_MISS_NEGATIVES")),
  ...(await set("retrievalNearMissNegatives2", "RETRIEVAL_NEAR_MISS_NEGATIVES_2")),
  ...failureSet.filter((s) => s.expectedResult === "zero_expected"),
].map((s) => ({ ...s, ...FINDER_LABELS[s.id] })).map((s) => ({
  id: s.id,
  scenario: s.scenario,
  relevant: [...(s.relevant || []), ...(s.outsideCorpus || [])],
  acceptable: [...(s.acceptable || []), ...(OUTSIDE_LABELS[s.id] || [])],
  wrong: [...(s.wrong || []), ...(OFF_TOPIC[s.id] || [])],
  decoy: s.decoy || DECOYS[s.id],
}));

// ── Claude ───────────────────────────────────────────────────────────────────

// Dollars per million tokens: input, output, cache write, cache read.
const PRICES = {
  "claude-sonnet-5-6": [2, 10, 2.5, 0.1],
  "claude-haiku-5-5": [0.1, 0.5, 0.125, 0.01],
};
let spent = 0;
let stopReason = null;
const stop = (reason) => {
  stopReason ||= reason;
  throw new Error(reason);
};

const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "case-finder-"));
// Claude Code must use its own sign-in, so it gets no key and nothing else from
// .env.
const childEnv = Object.fromEntries(
  ["HOME", "PATH", "USER", "LOGNAME", "SHELL", "TMPDIR", "LANG", "TERM", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN"]
    .filter((name) => process.env[name])
    .map((name) => [name, process.env[name]]),
);

async function askSubscription(body) {
  const system = body.system.map((b) => b.text).join("\n\n");
  const file = path.join(emptyDir, `${createHash("sha256").update(system).digest("hex").slice(0, 16)}.txt`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, system);
  const child = spawn(
    "claude",
    [
      "-p", "--safe-mode", "--no-session-persistence", "--strict-mcp-config",
      "--tools", "", "--output-format", "json",
      "--model", body.model, "--effort", body.output_config.effort,
      "--system-prompt-file", file,
    ],
    { cwd: emptyDir, env: childEnv, stdio: ["pipe", "pipe", "pipe"] },
  );
  let out = "";
  let err = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err += d));
  child.stdin.end(body.messages[0].content);
  const timer = setTimeout(() => child.kill(), 180_000);
  await new Promise((resolve, reject) => child.on("close", resolve).on("error", reject));
  clearTimeout(timer);
  let reply;
  try {
    reply = JSON.parse(out);
  } catch {
    throw new Error(`claude -p: ${(err || out || "no output").slice(0, 200)}`);
  }
  if (reply.is_error) {
    const message = String(reply.result || reply.subtype);
    if (/limit|log ?in|auth/i.test(message)) stop(`Claude Code said: ${message.slice(0, 200)}`);
    throw new Error(message.slice(0, 200));
  }
  return { stop_reason: "end_turn", content: [{ type: "text", text: reply.result }], usage: reply.usage };
}

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  if (stopReason) throw new Error(stopReason);
  if (new URL(String(input)).hostname !== "api.anthropic.com") {
    const response = await realFetch(input, init);
    if (response.status === 429) stop("A2AJ's limit is 1,000 requests an hour, and it's used up. Wait an hour.");
    return response;
  }
  const body = JSON.parse(init.body);
  // Today's model stepping in would hide a failure of the one being tested.
  if (!PRICES[body.model]) throw new Error("the case finder's own model failed");
  if (via === "subscription") return Response.json(await askSubscription(body));

  if (spent >= maxUsd) stop(`reached --max-usd ${maxUsd}`);
  const response = await realFetch(input, init);
  const data = await response.clone().json().catch(() => ({}));
  const u = data.usage || {};
  const [inUsd, outUsd, writeUsd, readUsd] = PRICES[body.model];
  spent +=
    ((u.input_tokens || 0) * inUsd +
      (u.output_tokens || 0) * outUsd +
      (u.cache_creation_input_tokens || 0) * writeUsd +
      (u.cache_read_input_tokens || 0) * readUsd) /
    1e6;
  if ([400, 401, 403].includes(response.status)) stop(data.error?.message || `HTTP ${response.status}`);
  return response;
};

if (via === "subscription") {
  const status = await promisify(execFile)("claude", ["auth", "status", "--json"], { env: childEnv })
    .then(({ stdout }) => JSON.parse(stdout))
    .catch((err) => ({ error: err.code === "ENOENT" ? "Claude Code isn't installed" : "not signed in" }));
  if (!status.loggedIn || status.authMethod !== "claude.ai") {
    console.error(
      `Claude Code isn't signed in with a Claude subscription (${status.error || status.authMethod || "not signed in"}). Run: claude auth login`,
    );
    process.exit(1);
  }
}

// ── Run ──────────────────────────────────────────────────────────────────────

const apiKey = via === "api" ? realKey : "unused";
const filters = normalizeFilters({});

async function runOne(item) {
  const started = Date.now();
  const scenario = item.scenario.trim();
  // Claude Code takes longer to start than an API call, so on the subscription
  // the site's time limits would only add false failures.
  const deadline = started + (via === "api" ? 55_000 : 900_000);
  const pre = await runCaseLawRetrieval({
    scenario, filters, apiKey: "unused", maxResults: 5, timeoutMs: 5_000,
  });
  const picks = pickFromCorpus({ scenario, apiKey, deadline });
  picks.catch(() => {});
  const { result } = await __testables.writeAnswer(scenario, filters, apiKey, pre.cases, deadline);
  if (!result) throw new Error("no usable answer");
  const { cases, meta } = await findCases({
    scenario, picks, named: result.case_law, suggestions: result.suggestions, filters, apiKey, deadline,
  });
  if (stopReason) throw new Error(stopReason);
  if (meta.upstreamErrors > 0) throw new Error(`${meta.upstreamErrors} lookup or reading step(s) failed`);
  let decoyRefused = null;
  if (item.decoy) {
    const decision = await fetchCase(item.decoy, deadline);
    if (!decision?.text) throw new Error(`decoy ${item.decoy} not readable`);
    decoyRefused = (await readDecision({ scenario, decision, apiKey, deadline })) === null;
  }
  const { verdict, returned } = classifyScenario(item, cases);
  return {
    verdict,
    decoyRefused,
    seconds: (Date.now() - started) / 1000,
    named: (result.case_law || []).map((c) => c.citation),
    searchUsed: meta.fallbackSearchUsed,
    shown: cases.map((c, i) => ({
      title: c.title, citation: c.citation, summary: c.summary, url: c.url_canlii,
      from: c.verificationStatus === "verified" ? "our list" : "courts",
      label: returned?.[i]?.label,
    })),
  };
}

// Results made by different code, a different curated list or on a different
// route don't mix.
const version = createHash("sha256")
  .update(via)
  .update(JSON.stringify(MASTER_CASE_LAW_DB))
  .update(
    ["api/_caseFinder.js", "api/_a2aj.js", "api/_constants.js", "src/lib/prompts.js"]
      .map((f) => fs.readFileSync(path.join(root, f), "utf8"))
      .join(),
  )
  .digest("hex")
  .slice(0, 12);
let saved = { version, results: {} };
if (!args.includes("--fresh") && fs.existsSync(outFile)) {
  const previous = JSON.parse(fs.readFileSync(outFile, "utf8"));
  if (previous.version === version) saved = previous;
  else console.log("The code or route changed since the last run, so this starts over.");
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
const save = () => fs.writeFileSync(outFile, JSON.stringify(saved, null, 2));

const wanted = scenarios.filter((s) => !ids || ids.includes(s.id));
const queue = wanted.filter((s) => !saved.results[s.id]).slice(0, limit);
console.log(
  `${wanted.length} scenarios, ${wanted.filter((s) => saved.results[s.id]).length} already done, running ${queue.length} on the ${via === "api" ? "API key" : "subscription"}.`,
);
const failures = [];
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (queue.length > 0 && !stopReason) {
      const item = queue.shift();
      try {
        const row = await runOne(item);
        saved.results[item.id] = row;
        save();
        console.log(`${row.verdict.padEnd(9)} ${item.id}: ${row.shown.map((c) => c.title).join("; ") || "(nothing)"}`);
      } catch (err) {
        if (!stopReason) {
          failures.push(item.id);
          console.log(`FAILED    ${item.id}: ${err.message}`);
        }
      }
    }
  }),
);

// ── Report ───────────────────────────────────────────────────────────────────

// Scored again from the current labels, so a change to the answer key counts
// for saved results too.
const done = wanted.filter((s) => saved.results[s.id]).map((s) => {
  const row = saved.results[s.id];
  const { verdict, returned } = classifyScenario(s, row.shown);
  return { ...s, ...row, verdict, shown: returned };
});
const withAnswer = done.filter((r) => r.relevant.length + r.acceptable.length > 0);
const without = done.filter((r) => r.relevant.length + r.acceptable.length === 0);
const count = (rows, ...verdicts) => rows.filter((r) => verdicts.includes(r.verdict)).length;
const wrong = done.filter((r) => r.verdict === "WRONG");
const decoys = done.filter((r) => typeof r.decoyRefused === "boolean");
const read = done.flatMap((r) => r.shown.filter((c) => c.label === "unlabelled").map((c) => ({ ...c, id: r.id })));

console.log(`
Done:                    ${done.length} of ${wanted.length}
Right case shown:        ${count(withAnswer, "HIT", "HIT_WEAK")} of ${withAnswer.length}   (want 9 in 10)
Best case shown:         ${count(withAnswer, "HIT")} of ${withAnswer.length}
Wrong case shown:        ${wrong.length}   (want 0)${wrong.length ? `: ${wrong.map((r) => r.id).join(", ")}` : ""}
Look-alike refused:      ${decoys.filter((r) => r.decoyRefused).length} of ${decoys.length}   (want all but 1)
No answer in the key:    ${without.length}, of which ${count(without, "OK_EMPTY")} showed nothing
To read by hand:         ${read.length} cases that aren't in the answer key
Missed:                  ${withAnswer.filter((r) => r.verdict === "MISS").map((r) => r.id).join(", ") || "none"}`);
for (const c of read) console.log(`  ${c.id}: ${c.title}, ${c.citation} (${c.from})`);
if (via === "api") console.log(`\nSpent about $${spent.toFixed(2)}.`);
if (failures.length) console.log(`\nFailed, will be tried again next time: ${failures.join(", ")}`);
if (stopReason) console.log(`\nStopped early: ${stopReason}\nRun the same command later to carry on.`);
console.log(`\nFull results: ${path.relative(process.cwd(), outFile)}`);
process.exit(stopReason || failures.length ? 1 : 0);
