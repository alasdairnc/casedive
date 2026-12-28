// The real answers `npm run real-answers` saves and `npm run shots -- --panel --answer`
// shows: the scenarios, where they are saved, and whether a saved one is out of date.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

// Keep the wording fixed, so reviewers' scores can be compared between runs.
export const REAL_SCENARIOS = {
  "car-search":
    "Police pulled over a car for no clear reason late at night. They searched it without a warrant and found 50 grams of cocaine in small baggies, a scale and $3,000 in cash. The driver was arrested.",
  assault:
    "I got in an argument with my girlfriend and pushed her. She fell and hurt her wrist. The neighbours called police and they charged me with assault. They say I can't go home or talk to her. This is my first time in trouble.",
  robbery:
    "A man showed a knife to a store clerk and took $200 from the till. Police arrested him two hours later and questioned him for three hours before they let him call a lawyer. He confessed during the questioning.",
};

export const answerFile = (id) => path.join(root, "tmp", "real-answers", `${id}.json`);

// The code that decides what an answer says. A layout change leaves it alone, so saved
// answers are reused and cost nothing. New cases or statute data don't count: use --fresh.
const ANSWER_CODE = [
  "api/analyze.js",
  "api/_a2aj.js",
  "api/_anthropic.js",
  "api/_caseFinder.js",
  "api/_constants.js",
  "api/_statuteGrounding.js",
  "src/lib/prompts.js",
];
export function answerVersion() {
  const hash = createHash("sha256");
  for (const file of ANSWER_CODE) hash.update(fs.readFileSync(path.join(root, file)));
  return hash.digest("hex").slice(0, 12);
}

export const currentCommit = () =>
  execFileSync("git", ["describe", "--always", "--dirty"], { cwd: root, encoding: "utf8" }).trim();

/** The saved answer, or null. `stale` means the code that writes answers has changed. */
export function loadRealAnswer(id) {
  const file = answerFile(id);
  if (!fs.existsSync(file)) return null;
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  const stale = saved.version !== answerVersion() || saved.scenario !== REAL_SCENARIOS[id];
  return { ...saved, stale };
}
