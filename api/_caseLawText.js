// api/_caseLawText.js
// Scenario-text helpers for case-law retrieval (_caseLawRetrieval.js): search
// term cleanup, term matching, scenario tokens and fallback issue signals.

import {
  normalizeForMatch,
  tokenizeWithExpansion,
  SIMPLE_STOP_WORDS,
} from "./_textUtils.js";
import { FALLBACK_ISSUE_SIGNAL_RULES } from "./_filterConfig.js";

export function sanitizeTerm(term) {
  if (typeof term !== "string") return "";
  return term.replace(/\s+/g, " ").trim();
}

export function termMatchesText(term, normalizedText) {
  const normalizedTerm = normalizeForMatch(term);
  if (!normalizedTerm) return false;
  if (normalizedText.includes(normalizedTerm)) return true;

  const tokens = normalizedTerm.split(" ").filter(Boolean);
  if (tokens.length <= 1) return false;

  // Check if all tokens appear in the text (strict match)
  if (tokens.every((token) => normalizedText.includes(token))) return true;

  // Also accept if most tokens appear (70% match for compound terms) — covers "breaking and entering" vs "break and enter"
  const tokenMatches = tokens.filter((token) =>
    normalizedText.includes(token),
  ).length;
  if (tokenMatches >= Math.ceil(tokens.length * 0.7)) return true;

  return false;
}

export function dedupeStrings(values) {
  const seen = new Set();
  const deduped = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(value);
  }
  return deduped;
}

export function tokenizeScenario(text) {
  return tokenizeWithExpansion(text, {
    stopWords: SIMPLE_STOP_WORDS,
    returnType: "set",
  });
}

export function pickHelpfulScenarioTerms(scenarioTokens, limit = 2) {
  const generic = new Set([
    "very",
    "brief",
    "scenario",
    "minimal",
    "detail",
    "got",
    "into",
    "what",
    "could",
  ]);
  const out = [];
  for (const token of scenarioTokens) {
    if (generic.has(token)) continue;
    out.push(token);
  }
  if (out.length === 0) {
    out.push(...Array.from(scenarioTokens));
  }
  return dedupeStrings(out).slice(0, limit);
}

export function inferFallbackIssueSignals(scenarioTokens) {
  const tokens = new Set(
    Array.from(scenarioTokens || []).map((t) => String(t || "").toLowerCase()),
  );
  const out = [];
  const hasAny = (arr = []) => arr.some((x) => tokens.has(x));

  for (const rule of FALLBACK_ISSUE_SIGNAL_RULES) {
    if (!hasAny(rule?.tokens)) continue;
    for (const signal of rule?.signals || []) {
      out.push(signal);
    }
  }

  return dedupeStrings(out);
}
