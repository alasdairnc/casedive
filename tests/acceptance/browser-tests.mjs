#!/usr/bin/env node
// Acceptance check for "browser tests run on every PR". It passes only if every
// test in browser-tests.json ran in every browser, passed, and was skipped only
// where that file allows it. It also checks that a PR workflow is wired up.
//
//   npx playwright test --reporter=json > report.json
//   node tests/acceptance/browser-tests.mjs report.json
//
// CI may split the run into parts; pass every part's report. New tests are fine.
// Only Alasdair edits this file or browser-tests.json.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const { browsers, tests, allowedSkips } = read(
  path.join(import.meta.dirname, "browser-tests.json"),
);
const problems = [];

// 1. A PR workflow runs the tests and this check, on every PR, and can fail.
const workflowDir = path.join(ROOT, ".github/workflows");
const wired = readdirSync(workflowDir)
  .map((name) =>
    readFileSync(path.join(workflowDir, name), "utf8").replace(/^\s*#.*$/gm, ""),
  )
  .some(
    (text) =>
      /^\s*pull_request:/m.test(text) &&
      /playwright test/.test(text) &&
      /tests\/acceptance\/browser-tests\.mjs/.test(text) &&
      !/continue-on-error:\s*true|^\s*paths(-ignore)?:/m.test(text),
  );
if (!wired) {
  problems.push("No workflow runs the browser tests and this check on every PR");
}

// 2. What actually ran.
const reports = process.argv.slice(2);
if (reports.length === 0) problems.push("No Playwright JSON report given");

const results = new Map();
const flaky = [];
function walk(suite, trail) {
  for (const spec of suite.specs ?? []) {
    const name = [...trail, spec.title].join(" › ");
    for (const run of spec.tests) {
      const key = `[${run.projectName}] ${name}`;
      // A later report must not hide an earlier failure.
      if (results.has(key)) problems.push(`Reported twice: ${key}`);
      if (run.status === "flaky") flaky.push(key);
      // test.fail() reports a failing test as "expected".
      results.set(key, run.expectedStatus === "failed" ? "marked as failing" : run.status);
    }
  }
  for (const child of suite.suites ?? []) walk(child, [...trail, child.title]);
}
for (const file of reports) {
  const report = read(file);
  for (const error of report.errors ?? []) {
    problems.push(`Playwright error: ${error.message?.split("\n")[0]}`);
  }
  for (const suite of report.suites) walk(suite, [suite.title]);
}

if (reports.length > 0) {
  for (const browser of browsers) {
    for (const name of tests) {
      if (!results.has(`[${browser}] ${name}`)) {
        problems.push(`Didn't run: [${browser}] ${name}`);
      }
    }
  }
}
const skipsAllowed = new Set(
  allowedSkips.flatMap((skip) => skip.browsers.map((b) => `[${b}] ${skip.test}`)),
);
for (const [key, status] of results) {
  if (status === "expected" || status === "flaky") continue;
  if (status === "skipped" && skipsAllowed.has(key)) continue;
  problems.push(`${status === "unexpected" ? "Failed" : status}: ${key}`);
}

for (const key of flaky) console.log(`Passed only on a retry: ${key}`);
if (problems.length > 0) {
  console.error(`${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 40)) console.error(`  ${problem}`);
  if (problems.length > 40) console.error(`  ...and ${problems.length - 40} more`);
  process.exit(1);
}
console.log(`${results.size} browser tests accounted for in ${browsers.length} browsers.`);
