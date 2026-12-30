// api/_caseLawCorpusGates.js
// Which corpus cases a scenario may draw on: youth-only cases and cases gated
// on facts the scenario must mention.

import { MASTER_CASE_LAW_DB } from "../src/lib/caselaw/index.js";
import { detectYouth } from "./_statuteGrounding.js";

// The corpus a scenario may draw on. YCJA cases (`youthOnly`) are offered
// only when the scenario names a young person and no adult age: an adult
// accused, or an adult harming a youth, never gets youth sentencing law.
export function isYouthScenario(scenario) {
  const youth = detectYouth(scenario);
  return youth.detected && !youth.ambiguous;
}

export function corpusForScenario(scenario) {
  const youth = isYouthScenario(scenario);
  const text = String(scenario || "").toLowerCase();
  return MASTER_CASE_LAW_DB.filter(
    (entry) => (youth || !entry?.youthOnly) && scenarioMentionsAny(text, entry),
  );
}

// The same test for one entry (used when the model names a corpus case).
export function scenarioAllowsEntry(scenario, entry) {
  const text = String(scenario || "").toLowerCase();
  return (
    (!entry?.youthOnly || isYouthScenario(scenario)) &&
    scenarioMentionsAny(text, entry)
  );
}

// Cases about one technology (phones, the internet, computers) are offered
// only when the scenario mentions it: a "warrantless search" of a car is not
// an ISP-records case. `onlyIfScenarioMentions` lists the trigger words.
function mentionsAnyWord(lowerText, words) {
  return words.some((w) =>
    new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(
      lowerText,
    ),
  );
}

// `onlyIfScenarioMentionsAll` is a list of word lists: the scenario must
// mention a word from each one (a breath test AND a lawyer).
function scenarioMentionsAny(lowerText, entry) {
  const words = entry?.onlyIfScenarioMentions;
  if (
    Array.isArray(words) &&
    words.length > 0 &&
    !mentionsAnyWord(lowerText, words)
  ) {
    return false;
  }
  const groups = entry?.onlyIfScenarioMentionsAll;
  if (Array.isArray(groups)) {
    return groups.every(
      (group) => !Array.isArray(group) || mentionsAnyWord(lowerText, group),
    );
  }
  return true;
}
