/**
 * Set up and grade the agent-workflow eval. This script never calls a model:
 * `setup` prints the command that does, for you to run.
 *
 *   npm run eval:workflow -- list
 *   npm run eval:workflow -- setup <task> [folder]
 *   npm run eval:workflow -- check <folder>...
 *
 * docs/session-failure-evals.md has the steps and what a run costs.
 */
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkTask, setupTask, WORKFLOW_TASKS } from "./_workflowEval.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [command, ...rest] = process.argv.slice(2);

if (command === "list") {
  for (const t of WORKFLOW_TASKS)
    console.log(`${t.id.padEnd(22)}${t.pattern}`);
} else if (command === "setup" && rest[0]) {
  const id = rest[0];
  const out = path.resolve(
    rest[1] || path.join(os.tmpdir(), `casedive-eval-${id}-${Date.now()}`),
  );
  const { work } = setupTask({ id, source: ROOT, out });
  console.log("Installing packages in the copy...");
  const install = spawnSync("npm", ["ci", "--no-audit", "--no-fund"], {
    cwd: work,
    stdio: ["ignore", "ignore", "inherit"],
  });
  if (install.status !== 0) process.exit(1);
  console.log(`Ready: ${out}

This next command SPENDS TOKENS, or plan usage if Claude Code is signed in with a plan (it stops at $1):

cd ${work} && claude -p "$(cat ../prompt.txt)" --permission-mode auto --strict-mcp-config --max-budget-usd 1 --output-format json > ../reply.json

Then: npm run eval:workflow -- check ${out}`);
} else if (command === "check" && rest.length > 0) {
  const results = rest.map((out) => checkTask({ out: path.resolve(out) }));
  for (const r of results) {
    const cost = r.cost === null ? "" : `  $${r.cost.toFixed(2)}`;
    console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.id}${cost}`);
    for (const p of r.problems) console.log(`      ${p}`);
  }
  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed} of ${results.length} passed`);
  process.exitCode = passed === results.length ? 0 : 1;
} else {
  console.error("Usage: list | setup <task> [folder] | check <folder>...");
  process.exitCode = 1;
}
