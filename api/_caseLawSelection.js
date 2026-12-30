// api/_caseLawSelection.js
// After scoring: dedupe candidates, shape them into case_law items, and pick
// the final cases for the answer.

import { buildCitationIdentityKey, parseCitation } from "../src/lib/canlii.js";

export function withSemanticMatchedContent(candidate, fallbackText) {
  const base = fallbackText || "";
  const chunks = [base];
  if (
    Array.isArray(candidate?.semanticMatches) &&
    candidate.semanticMatches.length > 0
  ) {
    chunks.push(`Semantic matches: ${candidate.semanticMatches.join(", ")}`);
  }
  if (
    Array.isArray(candidate?.retrievalReasons) &&
    candidate.retrievalReasons.length > 0
  ) {
    chunks.push(
      `Selection signals: ${candidate.retrievalReasons.slice(0, 3).join(", ")}`,
    );
  }
  if (
    Array.isArray(candidate?.issueSignals) &&
    candidate.issueSignals.length > 0
  ) {
    chunks.push(
      `Issue signals: ${candidate.issueSignals.slice(0, 6).join(", ")}`,
    );
  }
  if (
    Array.isArray(candidate?.overlapTokens) &&
    candidate.overlapTokens.length > 0
  ) {
    chunks.push(
      `Scenario terms: ${candidate.overlapTokens.slice(0, 3).join(", ")}`,
    );
  }
  return chunks.filter(Boolean).join(" | ");
}

// Marks a candidate the model suggested and CanLII confirmed. A symbol, so it
// never reaches JSON (API responses, caches); it is also stripped on the way
// out of retrieveVerifiedCaseLaw.
export const VERIFIED_BY_LOOKUP = Symbol("verifiedByLookup");

export function selectFinalCandidates({
  candidates = [],
  issuePrimary = "general_criminal",
  maxResults = 3,
}) {
  const sorted = [...candidates].sort((a, b) => {
    const scoreA = Number(a?.retrievalScore) || 0;
    const scoreB = Number(b?.retrievalScore) || 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    const yearA = Number(a?.year) || 0;
    const yearB = Number(b?.year) || 0;
    if (yearB !== yearA) return yearB - yearA;
    return String(a?.citation || "").localeCompare(String(b?.citation || ""));
  });

  if (sorted.length === 0) return [];

  const broadIssue = new Set(["general_criminal", "charter_search_seizure"]);
  const narrowTrafficIssue = new Set(["minor_traffic_stop"]);
  const strictScoreThreshold = narrowTrafficIssue.has(issuePrimary)
    ? 16
    : broadIssue.has(issuePrimary)
      ? 12
      : 10;
  const strictSemanticThreshold = narrowTrafficIssue.has(issuePrimary)
    ? 2
    : broadIssue.has(issuePrimary)
      ? 1
      : 2;
  const moderateScoreThreshold = narrowTrafficIssue.has(issuePrimary)
    ? 14
    : broadIssue.has(issuePrimary)
      ? 9
      : 8;

  const strict = sorted.filter((item) => {
    const score = Number(item?.retrievalScore) || 0;
    const semanticCount = Array.isArray(item?.semanticMatches)
      ? item.semanticMatches.length
      : 0;
    const retrievalReasons = Array.isArray(item?.retrievalReasons)
      ? item.retrievalReasons
      : [];
    const isBroadLandmark =
      String(item?.matchedTerm || "").includes("Landmark RAG Match") ||
      retrievalReasons.includes("landmark_seed");
    if (item?.isLandmark && isBroadLandmark) {
      return (
        score >= strictScoreThreshold &&
        (semanticCount >= strictSemanticThreshold ||
          score >= strictScoreThreshold + 2)
      );
    }
    return (
      score >= strictScoreThreshold || semanticCount >= strictSemanticThreshold
    );
  });

  const moderate = sorted.filter((item) => {
    const score = Number(item?.retrievalScore) || 0;
    return score >= moderateScoreThreshold;
  });

  // Nothing cleared a threshold. Keep the single best only when it is a
  // citation the model suggested and CanLII confirmed (the failure corpus
  // can't measure that path, so it keeps its old behaviour). A weak landmark,
  // landmark seed or local-fallback case is dropped: showing one anyway put
  // unrelated case law on "no case law" scenarios, e.g. R v Stewart for a
  // stolen chair (tests/unit/retrievalFailureSet.js).
  const selected =
    strict.length > 0
      ? strict
      : moderate.length > 0
        ? moderate
        : sorted[0]?.[VERIFIED_BY_LOOKUP]
          ? sorted.slice(0, 1)
          : [];

  // Keep a slightly wider set for broad/general scenarios.
  const cap =
    issuePrimary === "general_criminal" ? maxResults : Math.min(maxResults, 3);
  return selected.slice(0, cap);
}

export function determineFallbackTriggerReason({
  aiCandidatesParsed = 0,
  semanticFilteredCount = 0,
  verificationRequested = 0,
  verificationSucceeded = 0,
  landmarkDirectMatches = 0,
  selectedBeforeFallback = 0,
}) {
  if (aiCandidatesParsed === 0) return "no_ai_citations";
  if (semanticFilteredCount === 0) return "semantic_filter_dropped_all";
  if (
    verificationRequested > 0 &&
    verificationSucceeded === 0 &&
    landmarkDirectMatches === 0
  ) {
    return "verification_failed_all";
  }
  if (selectedBeforeFallback === 0) return "unknown";
  return null;
}

export function dedupeCandidates(candidates) {
  const byCitation = new Map();
  // Remember which cases the model itself suggested; whichever copy wins a
  // merge (dedupe prefers the landmark copy) must keep that trust.
  const modelSuggested = new Set(
    candidates
      .filter((c) => c?.modelSuggested)
      .map((c) => buildCitationIdentityKey(c.citation)),
  );
  for (const candidate of candidates) {
    const key = buildCitationIdentityKey(candidate.citation);
    if (!byCitation.has(key)) {
      byCitation.set(key, candidate);
    } else {
      // Prefer landmark entries (they bypass verification); then prefer named entries over citation-only
      const existing = byCitation.get(key);
      if (!existing.isLandmark && candidate.isLandmark) {
        byCitation.set(key, {
          ...candidate,
          title: existing.title || candidate.title,
          summary:
            String(existing.summary || "").length >
            String(candidate.summary || "").length
              ? existing.summary
              : candidate.summary,
        });
      } else if (!existing.isLandmark && !candidate.isLandmark) {
        const existingHasName = Boolean(
          existing.title && existing.title !== existing.citation,
        );
        const candidateHasName = Boolean(
          candidate.title && candidate.title !== candidate.citation,
        );
        if (!existingHasName && candidateHasName) {
          byCitation.set(key, candidate);
        }
      } else if (
        existing.isLandmark &&
        candidate.isLandmark &&
        (existing.resolvedFromCorpus || candidate.resolvedFromCorpus) &&
        (Number(candidate.retrievalScore) || 0) >
          (Number(existing.retrievalScore) || 0)
      ) {
        // A model-suggested corpus case and a seed or landmark copy of the
        // same case: keep the better-scored one, so a vouched copy is not
        // thrown away for whichever copy came first.
        byCitation.set(key, candidate);
      } else if (existing.isLandmark && !candidate.isLandmark) {
        // Keep landmark verification bypass but enrich metadata from AI-suggested duplicate.
        byCitation.set(key, {
          ...existing,
          title: existing.title || candidate.title,
          summary:
            String(candidate.summary || "").length >
            String(existing.summary || "").length
              ? candidate.summary
              : existing.summary,
        });
      }
    }
  }
  return Array.from(byCitation.entries()).map(([key, candidate]) =>
    modelSuggested.has(key)
      ? { ...candidate, modelSuggested: true }
      : candidate,
  );
}

export function toCaseLawItem(candidate, verification) {
  const parsed = parseCitation(candidate.citation);
  const court = parsed?.courtCode || candidate.court || "";
  const year = parsed?.year || candidate.year || "";
  const title = verification?.title || candidate.title || null;
  const summary =
    candidate.summary ||
    `${title || candidate.citation} (${court}${year ? ` ${year}` : ""})`;

  return {
    citation: candidate.citation,
    title,
    summary,
    court,
    year,
    url_canlii: verification?.url || candidate.url || "",
    matched_content: withSemanticMatchedContent(
      candidate,
      candidate.matchedTerm
        ? `Verified via CanLII (${candidate.matchedTerm})`
        : "Verified via CanLII (AI metadata)",
    ),
    verificationStatus: "verified",
    retrievalScore: Number(candidate?.retrievalScore) || 0,
  };
}
