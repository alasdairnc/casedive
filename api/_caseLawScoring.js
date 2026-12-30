// api/_caseLawScoring.js
// Score one case-law candidate against the scenario: shared words and
// concepts, issue signals, fact anchors, and the jurisdiction and court-level
// filters.

import { normalizeForMatch } from "./_textUtils.js";
import { extractLegalConcepts, countConceptOverlap } from "./_legalConcepts.js";
import {
  termMatchesText,
  inferFallbackIssueSignals,
  dedupeStrings,
  pickHelpfulScenarioTerms,
} from "./_caseLawText.js";
import {
  candidateDbId,
  COURT_LEVEL_DB_IDS,
  JURISDICTION_DB_IDS,
} from "./_caseLawCourts.js";

export function scoreCandidateForScenario({
  candidate,
  scenarioTokens,
  issue,
  filters = {},
}) {
  const rawCandidateText = `${candidate?.title || ""} ${candidate?.summary || ""} ${candidate?.matchedTerm || ""}`;
  const text = normalizeForMatch(rawCandidateText);
  let overlap = 0;
  const overlapTokens = [];
  for (const token of scenarioTokens) {
    if (text.includes(token)) {
      overlap += 1;
      overlapTokens.push(token);
    }
  }

  const reasons = [];
  let score = Math.min(10, overlap * 2);
  if (overlap > 0) reasons.push(`token_overlap:${overlap}`);

  const compatibilityAdjustment =
    Number(candidate?.compatibilityAdjustment) || 0;
  if (compatibilityAdjustment !== 0) {
    score += compatibilityAdjustment;
    reasons.push(`compat:${compatibilityAdjustment}`);
  }

  let semanticMatches = Array.isArray(candidate?.semanticMatches)
    ? candidate.semanticMatches
    : [];
  if (semanticMatches.length === 0 && issue?.allowed?.size > 0) {
    semanticMatches = [...issue.allowed].filter((sub) =>
      termMatchesText(sub, text),
    );
  }
  if (semanticMatches.length > 0) {
    score += 10 + semanticMatches.length * 2;
    reasons.push(`semantic_match:${semanticMatches.slice(0, 3).join(",")}`);
  }

  const issuePrimary = issue?.primary || "general_criminal";
  const scenarioTokenText = Array.isArray(scenarioTokens)
    ? scenarioTokens.join(" ")
    : scenarioTokens instanceof Set
      ? [...scenarioTokens].join(" ")
      : String(scenarioTokens || "");
  const scenarioHasImpairedSignal =
    /\b(impaired|drunk|breath|breathalyzer|ride|checkstop|roadside|over\s*80|refus\w*)\b/.test(
      scenarioTokenText,
    );
  const scenarioHasCounselSignal =
    /\b(counsel|lawyer|10\(b\)|10\s*b|right\s+to\s+counsel)\b/.test(
      scenarioTokenText,
    );
  if (issuePrimary !== "general_criminal") {
    if (issuePrimary === "charter_detention") {
      if (
        /\b(detention|detained|arbitrary|grant|s\.?\s*9|section\s*9)\b/.test(
          text,
        )
      )
        score += 6;
      if (
        /\b(search|seizure|warrant|privacy)\b/.test(text) &&
        !/\b(detention|detained|arbitrary|grant)\b/.test(text)
      )
        score -= 4;
      if (
        !scenarioHasImpairedSignal &&
        /\b(impaired|breath|breathalyzer|drunk\s*driving|over\s*80)\b/.test(
          text,
        )
      )
        score -= 5;
    }
    if (issuePrimary === "charter_counsel") {
      if (
        /\b(counsel|lawyer|10\(b\)|10\s*b|woods|informational\s+duty)\b/.test(
          text,
        )
      )
        score += 6;
      if (!/\b(counsel|lawyer|10\(b\)|10\s*b)\b/.test(text)) score -= 4;
    }
    if (issuePrimary === "drug_trafficking") {
      if (
        /\b(cdsa|traffick|drug|fentanyl|cocaine|possession|s\.?\s*5)\b/.test(
          text,
        )
      )
        score += 6;
      else score -= 4;
    }
    if (
      issuePrimary === "assault_bodily_harm" ||
      issuePrimary === "assault_weapon"
    ) {
      if (
        /\b(bodily\s+harm|weapon|self\s*defence|self-defence|s\.?\s*267|assault)\b/.test(
          text,
        )
      )
        score += 4;
      if (/\b(sexual\s+assault|consent|complainant|s\.?\s*271)\b/.test(text))
        score -= 6;
    }
    if (issuePrimary === "robbery") {
      if (
        /\b(robbery|robbed|mugging|mugged|s\.?\s*343|force|threat)\b/.test(text)
      )
        score += 5;
      else score -= 4;
    }
    if (issuePrimary === "theft") {
      if (
        /\b(theft|stolen|steal|shoplift|s\.?\s*322|dishonesty|without\s+consent)\b/.test(
          text,
        )
      )
        score += 5;
      else score -= 4;
    }
    if (issuePrimary === "impaired_driving" && !scenarioHasCounselSignal) {
      if (
        /\b(counsel|lawyer|10\(b\)|10\s*b|informational\s+duty)\b/.test(text) &&
        !/\b(reasonable\s+suspicion|s\.?\s*9|grant|checkpoint|checkstop)\b/.test(
          text,
        )
      ) {
        score -= 5;
      }
    }
  }

  const scenarioConcepts = extractLegalConcepts(scenarioTokenText);
  const candidateConcepts = extractLegalConcepts(rawCandidateText);
  const conceptOverlap = countConceptOverlap(
    scenarioConcepts,
    candidateConcepts,
  );
  if (conceptOverlap >= 3) {
    score += 6;
    reasons.push(`concept_overlap:${conceptOverlap}`);
  } else if (conceptOverlap >= 2) {
    score += 4;
    reasons.push(`concept_overlap:${conceptOverlap}`);
  } else if (conceptOverlap >= 1) {
    score += 1;
    reasons.push("concept_overlap:1");
  }

  const issueSignals =
    issue?.allowed?.size > 0
      ? [...issue.allowed].slice(0, 8)
      : inferFallbackIssueSignals(scenarioTokens).slice(0, 8);
  if (issueSignals.length > 0) {
    reasons.push(`issue:${issue.primary}`);
  }

  const year = Number(candidate?.year) || 0;
  if (year >= 2015) {
    score += 3;
    reasons.push("recent_case");
  } else if (year >= 2000) {
    score += 1;
    reasons.push("modern_case");
  }

  const dbId = candidateDbId(candidate);
  if (filters?.courtLevel && filters.courtLevel !== "all") {
    const allowed = COURT_LEVEL_DB_IDS[filters.courtLevel] || [];
    if (allowed.includes(dbId)) {
      score += 4;
      reasons.push(`court_level:${filters.courtLevel}`);
    }
  }
  if (filters?.jurisdiction && filters.jurisdiction !== "all") {
    const preferred = JURISDICTION_DB_IDS[filters.jurisdiction] || [];
    if (preferred.includes(dbId)) {
      score += 4;
      reasons.push(`jurisdiction:${filters.jurisdiction}`);
    }
  }

  if (candidate?.isLandmark) {
    score += 2;
    reasons.push("landmark");
  }

  // Carried over from the local fallback, where it was measured against the
  // case's facts (which the summary scored here doesn't include).
  const fallbackAnchor = Number(candidate?.fallbackAnchor) || 0;
  if (fallbackAnchor > 0) {
    score += fallbackAnchor * 3;
    reasons.push(`fallback_anchor:${fallbackAnchor}`);
  }

  const contextTerms = dedupeStrings(overlapTokens);
  if (issueSignals.length > 0 && contextTerms.length < 2) {
    for (const token of pickHelpfulScenarioTerms(scenarioTokens, 4)) {
      if (contextTerms.includes(token)) continue;
      contextTerms.push(token);
      if (contextTerms.length >= 2) break;
    }
  }

  return {
    ...candidate,
    semanticMatches,
    overlapTokens: contextTerms.slice(0, 4),
    issuePrimary: issue?.primary || "general_criminal",
    issueSignals,
    retrievalScore: score,
    retrievalReasons: reasons,
  };
}
