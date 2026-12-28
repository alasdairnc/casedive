/**
 * Saves real CaseDive answers for the persona reviewers (/ui-panel) to judge.
 * Never run in CI.
 *
 *   npm run real-answers                      # all three scenarios
 *   npm run real-answers -- --only assault
 *   npm run real-answers -- --fresh           # ask again even if nothing changed
 *
 * Runs /api/analyze and /api/verify themselves, set up as they are on the live site.
 * The model calls go through Claude Code on the owner's Claude plan (see
 * _claudePlan.mjs) and count toward its usage limits; no API key is used. An answer
 * is reused until the code that writes it changes.
 *
 * One difference from the live site: there is no CanLII key here, so case cards say
 * "Not confirmed" even where the live site would confirm them.
 */
import fs from "node:fs";
import path from "node:path";
import { citationToCheck } from "../src/lib/statuteDetails.js";
import { askClaudePlan, requireClaudePlan } from "./_claudePlan.mjs";
import {
  REAL_SCENARIOS,
  answerFile,
  answerVersion,
  currentCommit,
  loadRealAnswer,
} from "./_realAnswers.mjs";

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
if (args.includes("--only") && !REAL_SCENARIOS[only]) {
  console.error(`Use --only with one of: ${Object.keys(REAL_SCENARIOS).join(", ")}`);
  process.exit(1);
}

// Set before the API code loads, because it reads these as it starts. No cache,
// accounts or error reporting, and only the flags that are on in Vercel.
for (const name of Object.keys(process.env)) {
  if (/^(KV_|UPSTASH_|SUPABASE_|SENTRY_|VERCEL|ANTHROPIC_|OPEN_CASE_SEARCH|RETRIEVAL_)/.test(name)) {
    delete process.env[name];
  }
}
process.env.CASE_FINDER = "on";
process.env.STATUTE_GROUNDING = "on";
process.env.ANTHROPIC_API_KEY = "unused";
// Must be set for the live site's first look through our own case list, which never
// calls CanLII. Taken away again before /api/verify, which would.
process.env.CANLII_API_KEY = "unused";

const { default: analyze } = await import("../api/analyze.js");
const { default: verify } = await import("../api/verify.js");
const { CASE_FINDER_READER, CASE_FINDER_WRITER } = await import("../api/_constants.js");

const realFetch = globalThis.fetch;
let planStopped = null;
globalThis.fetch = async (input, init) => {
  const { hostname } = new URL(String(input));
  if (hostname === "api.a2aj.ca") return realFetch(input, init);
  if (hostname !== "api.anthropic.com") throw new Error(`real-answers: ${hostname} is not used here`);
  if (planStopped) throw new Error(planStopped);
  const body = JSON.parse(init.body);
  // The older model stepping in would save an answer visitors rarely see.
  if (![CASE_FINDER_WRITER.model, CASE_FINDER_READER.model].includes(body.model)) {
    throw new Error("the case finder's own model failed");
  }
  try {
    return Response.json(await askClaudePlan(body));
  } catch (err) {
    if (err.planStopped) planStopped = err.message;
    throw err;
  }
};

// Claude Code takes longer to start than an API call. Holding the clock still keeps
// the site's 55-second limit from cutting real answers short.
const heldAt = Date.now();
const today = new Date(heldAt).toLocaleDateString("en-CA"); // 2026-12-27
Date.now = () => heldAt;

// The API code logs a JSON line per step.
const say = console.log;
console.log = () => {};

/** Calls one of the site's endpoints the way Vercel would. */
async function call(handler, body) {
  const payload = JSON.stringify(body);
  const req = {
    method: "POST",
    headers: { "content-type": "application/json", "content-length": String(payload.length) },
    socket: { remoteAddress: "127.0.0.1" },
    body: JSON.parse(payload),
  };
  const reply = { status: 200, body: null };
  const res = {
    setHeader: () => res,
    status: (code) => ((reply.status = code), res),
    json: (value) => ((reply.body = value), res),
    end: () => res,
  };
  await handler(req, res);
  if (reply.status !== 200) throw new Error(`HTTP ${reply.status}: ${reply.body?.error}`);
  return reply.body;
}

async function writeAnswer(scenario) {
  const answer = await call(analyze, { scenario, filters: {} });
  const { source, retrieval } = answer.meta.case_law;
  if (source !== "case_finder" || retrieval.upstreamErrors > 0) {
    throw new Error("part of the case search failed, so this isn't what a visitor would see");
  }
  return { version: answerVersion(), commit: currentCommit(), date: today, scenario, answer };
}

/** The same list the results page sends: the first 10 different citations. */
function citationsOf(answer) {
  const asked = ["criminal_code", "case_law", "civil_law", "charter"].flatMap((key) =>
    (answer[key] || [])
      .filter((item) => item.citation)
      .map((item) => citationToCheck(key, item.citation)),
  );
  return [...new Set(asked)].slice(0, 10);
}

const isCurrent = (id) => !args.includes("--fresh") && loadRealAnswer(id)?.stale === false;

/** Free, so done every time: a corrected penalty shows without a new answer. */
async function check({ stale: _stale, ...record }) {
  const citations = citationsOf(record.answer);
  return { ...record, verify: citations.length ? await call(verify, { citations }) : {} };
}

const ids = only ? [only] : Object.keys(REAL_SCENARIOS);
if (!ids.every(isCurrent)) await requireClaudePlan();
const written = await Promise.allSettled(
  ids.map((id) => (isCurrent(id) ? loadRealAnswer(id) : writeAnswer(REAL_SCENARIOS[id]))),
);
delete process.env.CANLII_API_KEY;

let failed = false;
for (const [i, id] of ids.entries()) {
  if (written[i].status === "rejected") {
    failed = true;
    say(`${id}: FAILED: ${planStopped || written[i].reason.message}`);
    continue;
  }
  const reused = isCurrent(id);
  const file = answerFile(id);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(await check(written[i].value), null, 2));
  say(`${id}: ${reused ? "nothing changed, reused" : "new answer"}. ${path.relative(process.cwd(), file)}`);
}
process.exit(failed ? 1 : 0);
