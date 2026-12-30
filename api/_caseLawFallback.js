// api/_caseLawFallback.js
// The local fallback: when nothing else is pooled, offer corpus cases whose
// facts the scenario engages (a fact-pattern anchor, not just the issue's
// vocabulary).

import { parseCitation } from "../src/lib/canlii.js";
import { normalizeForMatch, SIMPLE_STOP_WORDS } from "./_textUtils.js";
import { countConceptOverlap, extractLegalConcepts } from "./_legalConcepts.js";
import {
  dedupeStrings,
  tokenizeScenario,
  inferFallbackIssueSignals,
  termMatchesText,
} from "./_caseLawText.js";
import { detectCoreIssue } from "./_caseLawIssues.js";
import {
  isClearlyNonCriminalScenario,
  detectCandidateDomains,
  compatibilityAdjustmentForIssue,
} from "./_caseLawDomains.js";
import { corpusForScenario } from "./_caseLawCorpusGates.js";

// Words that turn up in most fact patterns, so sharing one says nothing about
// whether a case fits the user's facts.
const GENERIC_FACT_WORDS = new Set([
  "police",
  "officer",
  "officers",
  "accused",
  "charged",
  "charge",
  "person",
  "people",
  "court",
  "crown",
  "time",
  "told",
  "said",
  "went",
  "took",
  "just",
  "even",
  "after",
  "while",
  "then",
  "their",
  "there",
  "they",
  "them",
  "were",
  "been",
  "being",
  "have",
  "from",
  "with",
  "that",
  "this",
  "into",
  "about",
  "without",
]);

const STATE_ACTOR_PATTERN =
  /\b(police|officers?|cops?|rcmp|constable|detectives?|border|cbsa|customs|crown|prosecutor|judge|justice|court|trial|charged|arrest\w*|detain\w*|warrant|government|state|jail|prison|custody|bail|sentenc\w*)\b/;

function factWordsMatch(scenarioWord, factWord) {
  if (scenarioWord === factWord) return true;
  // Words of 5+ letters sharing their first 6 (or all, if shorter): "threatened" and "threatening" match.
  if (scenarioWord.length < 5 || factWord.length < 5) return false;
  const stem = Math.min(scenarioWord.length, factWord.length, 6);
  return scenarioWord.slice(0, stem) === factWord.slice(0, stem);
}

/**
 * How much the user's facts engage this case specifically, beyond the
 * issue's generic vocabulary. Issue terms ("theft", "s. 322") say what area
 * of law a scenario is in; they can't tell R v Stewart (confidential
 * information is not property) from a stolen chair. The anchor looks for
 * what's particular to the case: its fact pattern and its distinctive tags.
 */
function fallbackAnchorForEntry(entry, scenario, issue, issueTerms) {
  const scenarioNorm = normalizeForMatch(scenario);
  const scenarioWords = dedupeStrings(
    scenarioNorm
      .split(" ")
      .filter((w) => w.length >= 4 && !SIMPLE_STOP_WORDS.has(w))
      .filter((w) => !GENERIC_FACT_WORDS.has(w)),
  );
  const factWords = new Set(
    normalizeForMatch(entry?.facts || "")
      .split(" ")
      .filter((w) => w.length >= 4 && !GENERIC_FACT_WORDS.has(w)),
  );
  const factMatches = scenarioWords.filter((word) =>
    [...factWords].some((factWord) => factWordsMatch(word, factWord)),
  );

  const issueTermSet = new Set(issueTerms.map((t) => normalizeForMatch(t)));
  const paddedScenario = ` ${scenarioNorm} `;
  const tagMatches = (entry?.tags || [])
    .map((tag) => normalizeForMatch(tag))
    .filter((tag) => tag.length >= 4 && !issueTermSet.has(tag))
    .filter((tag) =>
      tag.includes(" ")
        ? paddedScenario.includes(` ${tag} `)
        : scenarioWords.some((word) => factWordsMatch(word, tag)),
    );

  // Shared words alone are weak ("asked", "briefly" put R v Sinclair on a
  // sidewalk ID check). When the scenario has a specific issue, the issue
  // classifier already ties it to an area of law; otherwise the scenario and
  // the case must share a legal concept.
  const sharedConcepts =
    issue.primary !== "general_criminal"
      ? 1
      : countConceptOverlap(
          extractLegalConcepts(scenario),
          extractLegalConcepts(
            `${entry?.facts || ""} ${entry?.ratio || ""} ${(entry?.tags || []).join(" ")} ${(entry?.topics || []).join(" ")}`,
          ),
        );
  const factAnchored = factMatches.length >= 2 && sharedConcepts > 0;

  return {
    factMatches,
    tagMatches,
    strength: tagMatches.length + (factAnchored ? factMatches.length : 0),
    anchored: tagMatches.length > 0 || factAnchored,
  };
}

function isCharterOnlyEntry(candidateDomains) {
  if (!(candidateDomains instanceof Set) || candidateDomains.size === 0)
    return false;
  const charterDomains = new Set([
    "charter_search_seizure",
    "charter_detention",
    "charter_counsel",
    "charter_section1",
  ]);
  for (const domain of candidateDomains) {
    if (!charterDomains.has(domain)) return false;
  }
  return true;
}

export function buildLocalFallbackCandidates({
  scenario = "",
  maxResults = 3,
}) {
  if (isClearlyNonCriminalScenario(scenario)) return [];

  const scenarioTokens = tokenizeScenario(scenario);
  const issue = detectCoreIssue(scenario);
  const issueTerms =
    issue.allowed.size > 0
      ? [...issue.allowed]
      : inferFallbackIssueSignals(scenarioTokens);
  const scenarioHasStateActor = STATE_ACTOR_PATTERN.test(
    normalizeForMatch(scenario),
  );

  const scored = [];
  for (const entry of corpusForScenario(scenario)) {
    if (!entry?.citation) continue;
    const text = normalizeForMatch(
      `${entry.title || ""} ${entry.ratio || ""} ${(entry.tags || []).join(" ")} ${(entry.topics || []).join(" ")}`,
    );

    let overlap = 0;
    for (const token of scenarioTokens) {
      if (text.includes(token)) overlap += 1;
    }

    let issueHits = 0;
    for (const term of issueTerms) {
      if (termMatchesText(term, text)) issueHits += 1;
    }

    // A fallback case has to fit the facts, not just the area of law.
    const anchor = fallbackAnchorForEntry(entry, scenario, issue, issueTerms);
    if (!anchor.anchored) continue;

    let score = overlap * 3 + issueHits * 5 + anchor.strength * 3;

    const candidateDomains = detectCandidateDomains({
      citation: entry.citation,
      title: entry.title,
      summary: `${entry.ratio || ""} ${(entry.tags || []).join(" ")} ${(entry.topics || []).join(" ")}`,
    });

    // Keep family-law and criminal cases in separate lanes: a family case must
    // not leak into a criminal/general fallback (e.g. a relocation case for a
    // "child abuse charge"), and a family issue must not surface criminal cases.
    const issueIsFamily = String(issue.primary).startsWith("family_");
    if (candidateDomains.has("family_law") !== issueIsFamily) continue;

    // The Charter binds government (s. 32). A pure Charter case can't fit
    // facts with no police, court or other state actor in them, e.g. a phone
    // lost at a cafe.
    if (!scenarioHasStateActor && isCharterOnlyEntry(candidateDomains))
      continue;

    const compatibilityAdjustment = compatibilityAdjustmentForIssue(
      issue.primary,
      candidateDomains,
    );
    score += compatibilityAdjustment;

    // For specific issues, require at least one issue-term hit; token overlap alone is too noisy.
    if (issue.primary !== "general_criminal" && issueHits === 0) continue;

    // Keep Oakes focused on section 1/proportionality contexts, not as a broad Charter fallback.
    const isOakes =
      /\boakes\b/i.test(String(entry?.title || "")) ||
      /\boakes\b/i.test(String(entry?.citation || ""));
    const hasSectionOneSignal =
      /\b(oakes|section\s+1|s\.\s*1|proportionality|minimal\s+impairment|reasonable\s+limits|charter\s+justification)\b/i.test(
        String(scenario || ""),
      );
    if (isOakes && !hasSectionOneSignal) {
      score -= 8;
    }

    if (score <= 0) continue;

    const parsed = parseCitation(entry.citation);
    scored.push({
      citation: entry.citation,
      title: entry.title || entry.citation,
      summary: [entry.ratio, ...(entry.tags || []), ...(entry.topics || [])]
        .filter(Boolean)
        .join(" "),
      ratio: entry.ratio || "",
      url: "",
      matchedTerm: "Local issue fallback",
      court: parsed?.courtCode || entry.court,
      year: parsed?.year || entry.year,
      isLandmark: true,
      retrievalScore: score,
      fallbackAnchor: anchor.strength,
      issueSignals: issueTerms.slice(0, 8),
      overlapTokens: Array.from(scenarioTokens).slice(0, 4),
      retrievalReasons: [
        "local_fallback",
        `overlap:${overlap}`,
        `issue_hits:${issueHits}`,
        `anchor:${anchor.strength}`,
        `compat:${compatibilityAdjustment}`,
      ],
    });
  }

  // Nothing fits the facts: show nothing. (It used to fall back to the first
  // corpus row, R. v. Jordan, a trial-delay case, for any specific issue with
  // no match, e.g. a theft question.)
  if (scored.length === 0) return [];

  return scored
    .sort((a, b) => b.retrievalScore - a.retrievalScore)
    .slice(0, Math.max(1, Math.min(3, maxResults)));
}
