// api/_caseLawRetrieval.js
// Pick case law for a scenario. CanLII's API has no text search, so candidates
// come from the model's citations, the local corpus (landmark seeds, matches
// and a fact-anchored fallback). Citations not in the corpus are looked up on
// CanLII and dropped if it can't confirm them.
//
// The rules live in the _caseLaw*.js modules next to this file:
//   _caseLawText.js           scenario words: tokens, term matching, hint signals
//   _caseLawCourts.js         jurisdiction and court-level ids, verification order
//   _caseLawIssues.js         detectCoreIssue: what legal issue a scenario raises
//   _caseLawDomains.js        what a case is about, and whether it fits the issue
//   _caseLawCorpusGates.js    which corpus cases a scenario may draw on
//   _caseLawSemanticFilter.js drop candidates that don't fit the issue
//   _caseLawScoring.js        score a candidate against the scenario
//   _caseLawFallback.js       the fact-anchored local fallback
//   _caseLawSearchTerms.js    search terms, used to seed landmark cases
//   _caseLawSelection.js      dedupe, shape and pick the final cases
// This file runs them in order (retrieveVerifiedCaseLaw).

import {
  parseCitation,
  resolveCorpusCase,
  buildCaseId,
  buildCaseUrl,
  buildSearchUrl,
  buildCitationIdentityKey,
} from "../src/lib/canlii.js";
import { MASTER_CASE_LAW_DB } from "../src/lib/caselaw/index.js";
import { rankCorpus, MIN_DISTINCT_TERMS } from "./_corpusRanker.js";
import { findLandmarkSeeds } from "../src/lib/landmarkCases.js";
import { stripNegatedEvents } from "./_textUtils.js";
import { extractLegalConcepts, countConceptOverlap } from "./_legalConcepts.js";
import { cachedLookupCase } from "./_canliiCache.js";
import { sanitizeTerm, tokenizeScenario } from "./_caseLawText.js";
import {
  sortCandidatesForStableVerification,
  JURISDICTION_DB_IDS,
} from "./_caseLawCourts.js";
import {
  detectCoreIssue,
  scenarioRaisesSelfDefence,
  scenarioRaisesPartyLiability,
  isPartyLiabilityCase,
} from "./_caseLawIssues.js";
import {
  passesLegalHardGates,
  isClearlyNonCriminalScenario,
  isCandidateCompatibleWithIssue,
  detectCandidateDomains,
} from "./_caseLawDomains.js";
import {
  scenarioAllowsEntry,
  isYouthScenario,
  corpusForScenario,
} from "./_caseLawCorpusGates.js";
import { filterBySemanticRelevance } from "./_caseLawSemanticFilter.js";
import { scoreCandidateForScenario } from "./_caseLawScoring.js";
import { buildLocalFallbackCandidates } from "./_caseLawFallback.js";
import { extractCaseLawSearchTerms } from "./_caseLawSearchTerms.js";
import {
  dedupeCandidates,
  withSemanticMatchedContent,
  VERIFIED_BY_LOOKUP,
  toCaseLawItem,
  selectFinalCandidates,
  determineFallbackTriggerReason,
} from "./_caseLawSelection.js";

// Re-exported so existing imports of this file keep working.
export {
  scenarioRaisesSelfDefence,
  scenarioRaisesPartyLiability,
  isPartyLiabilityCase,
  detectCoreIssue,
};
export { detectCandidateDomains, isCandidateCompatibleWithIssue };
export { isYouthScenario, corpusForScenario, scenarioAllowsEntry };

// A vouched case's base score: above the thresholds a general or broad issue
// needs, below the 16 a minor traffic stop needs, plus one per shared word so
// better-corroborated cases rank first.
const VOUCHED_BASE_SCORE = 12;

// NOTE: The CanLII API has NO text search endpoint. The only working endpoint
// is /v1/caseBrowse/en/{dbId}/{caseId}/ for per-case lookup by exact ID.
// retrieveVerifiedCaseLaw verifies AI-generated citations directly via lookupCase().
const MAX_VERIFICATION_CALLS = 10;

// Statutes the product files under civil_law that are enforced as crimes. A
// scenario whose only statutes are these is still a criminal-law question.
const PENAL_STATUTE_PATTERN =
  /controlled drugs and substances act|youth criminal justice act|cannabis act|firearms act|fisheries act|environmental protection act|customs act/i;

/**
 * The model's own view of scope. When it cites no Criminal Code section and the
 * only statutes it cites are civil or provincial (a Residential Tenancies Act,
 * a Highway Traffic Act, a Human Rights Code), the question is not criminal
 * law and case law from a criminal corpus would only mislead. A Charter
 * citation does not rescue it: the model attaches one to almost any question
 * about a search. Family law is exempt; the product serves it deliberately.
 */
export function modelSaysNonCriminal({ criminalCode, civilLaw, issuePrimary }) {
  if (String(issuePrimary || "").startsWith("family_")) return false;
  if (!Array.isArray(criminalCode) || criminalCode.length > 0) return false;
  if (!Array.isArray(civilLaw) || civilLaw.length === 0) return false;
  return !civilLaw.some((item) =>
    PENAL_STATUTE_PATTERN.test(String(item?.citation || "")),
  );
}

export async function retrieveVerifiedCaseLaw({
  scenario: rawScenario = "",
  filters = {},
  aiSuggestions = [],
  aiCaseLaw = [],
  landmarkMatches = [],
  criminalCode = [],
  civilLaw = [],
  apiKey = "",
  maxResults = 3,
} = {}) {
  // "There was no search or detention" describes what didn't happen; left
  // in, it seeds Hunter and Grant on a speeding ticket.
  const scenario = stripNegatedEvents(rawScenario);
  if (!apiKey) {
    return {
      cases: [],
      meta: {
        reason: "missing_api_key",
        issuePrimary: detectCoreIssue(scenario).primary,
        termsTried: 0,
        candidateCount: 0,
        verificationCalls: 0,
        verifiedCount: 0,
        upstreamErrors: 0,
      },
    };
  }

  const scopeIssue = detectCoreIssue(scenario);
  if (
    modelSaysNonCriminal({
      criminalCode,
      civilLaw,
      issuePrimary: scopeIssue.primary,
    })
  ) {
    return {
      cases: [],
      meta: {
        reason: "non_criminal_scope",
        issuePrimary: scopeIssue.primary,
        termsTried: 0,
        candidateCount: 0,
        verificationCalls: 0,
        verifiedCount: 0,
        upstreamErrors: 0,
      },
    };
  }

  const terms = extractCaseLawSearchTerms({
    scenario,
    aiSuggestions,
    criminalCode,
  });
  const detectedIssue = detectCoreIssue(scenario);
  let localFallbackUsed = false;
  const prefilterDiagnostics = {
    totalAiCandidatesParsed: 0,
    passed: 0,
    passedByTokenOverlap: 0,
    passedByConceptOverlap: 0,
    passedByConceptRescue: 0,
    rejected: 0,
    reasonCounts: {
      token_overlap_failed: 0,
      concept_overlap_failed: 0,
      both_failed: 0,
    },
  };

  // Build candidates from AI-generated case citations
  const aiCitationCandidates = [];
  // The model also cites cases for scenarios that should show nothing (a
  // disclosure case for an online defamation question). A case resolved to the
  // corpus must therefore share at least MIN_DISTINCT_TERMS different words
  // with the scenario; otherwise it is treated as before (verified through
  // CanLII, and dropped when that cannot confirm it).
  let corpusRanking = null;
  const sharedWordsWithScenario = (row) => {
    corpusRanking ||= rankCorpus(scenario, MASTER_CASE_LAW_DB);
    const entry = corpusRanking.find(
      (r) => r.caseLaw.citation === row.citation,
    );
    return entry ? entry.matchedWords : 0;
  };
  if (Array.isArray(aiCaseLaw)) {
    for (const item of aiCaseLaw) {
      if (!item || !item.citation) continue;
      const citation = sanitizeTerm(item.citation);
      const parsed = parseCitation(citation);
      if (!parsed) continue;

      // A case we already hold, written with a wrong or unverifiable number:
      // use our row. It stays a model suggestion (not a landmark match), so
      // selection treats it like a verified model citation.
      const resolved = resolveCorpusCase(
        { citation, title: item.title },
        MASTER_CASE_LAW_DB,
      );
      // A case we hold that is gated to certain facts (a drug-dog case, a
      // 911-call case) is not offered on the model's word alone when the
      // scenario lacks those facts; otherwise every gate leaks through here.
      if (resolved && !scenarioAllowsEntry(scenario, resolved)) continue;
      const sharedWords = resolved ? sharedWordsWithScenario(resolved) : 0;
      if (resolved && sharedWords >= MIN_DISTINCT_TERMS) {
        aiCitationCandidates.push({
          citation: resolved.citation,
          title: resolved.title,
          summary: [
            resolved.ratio,
            ...(resolved.tags || []),
            ...(resolved.topics || []),
          ]
            .filter(Boolean)
            .join(" "),
          ratio: resolved.ratio || "",
          url: "",
          matchedTerm: "AI suggestion",
          court: resolved.court,
          year: resolved.year,
          isLandmark: true, // curated: no CanLII call needed
          modelSuggested: true,
          resolvedFromCorpus: true,
          fullTextWords: sharedWords,
        });
        prefilterDiagnostics.totalAiCandidatesParsed += 1;
        continue;
      }

      aiCitationCandidates.push({
        citation,
        title: parsed.parties || sanitizeTerm(item.title || "") || null,
        summary: item.summary || "",
        url: "",
        matchedTerm: "AI suggestion",
        court: parsed.courtCode,
        year: parsed.year,
      });
      prefilterDiagnostics.totalAiCandidatesParsed += 1;
    }

    // Apply pre-verify semantic gate: filter AI citations by scenario relevance
    // Candidate passes when there is either lexical or concept overlap.
    const scenarioTokens = tokenizeScenario(scenario);
    const scenarioConcepts = extractLegalConcepts(scenario);

    const filtered = [];
    for (const candidate of aiCitationCandidates) {
      if (scenarioTokens.size === 0) {
        filtered.push(candidate);
        prefilterDiagnostics.passed += 1;
        prefilterDiagnostics.passedByTokenOverlap += 1;
        continue;
      }

      const candSummary =
        `${candidate.title || ""} ${candidate.summary || ""}`.toLowerCase();
      let overlapCount = 0;
      for (const token of scenarioTokens) {
        if (candSummary.includes(token)) overlapCount++;
      }

      const candidateConcepts = extractLegalConcepts(candSummary);
      const conceptOverlap = countConceptOverlap(
        scenarioConcepts,
        candidateConcepts,
      );

      const meetsTokenThreshold = overlapCount >= 1;
      const meetsConceptThreshold = conceptOverlap >= 2;

      if (!meetsTokenThreshold)
        prefilterDiagnostics.reasonCounts.token_overlap_failed += 1;
      if (!meetsConceptThreshold)
        prefilterDiagnostics.reasonCounts.concept_overlap_failed += 1;

      if (meetsTokenThreshold || meetsConceptThreshold) {
        prefilterDiagnostics.passed += 1;
        if (meetsTokenThreshold) prefilterDiagnostics.passedByTokenOverlap += 1;
        if (meetsConceptThreshold)
          prefilterDiagnostics.passedByConceptOverlap += 1;
        if (!meetsTokenThreshold && meetsConceptThreshold) {
          prefilterDiagnostics.passedByConceptRescue += 1;
        }
        filtered.push({
          ...candidate,
          prefilterSignal: meetsTokenThreshold
            ? "token_overlap"
            : "concept_overlap",
        });
      } else {
        prefilterDiagnostics.rejected += 1;
        prefilterDiagnostics.reasonCounts.both_failed += 1;
      }
    }

    aiCitationCandidates.splice(0, aiCitationCandidates.length, ...filtered);
  }

  // Sources that failed (CanLII 5xx/429, network error, timeout).
  // They fail open, so the result is just shorter; analyze.js reads this count
  // to keep such a result out of its cache.
  let upstreamErrors = 0;

  // Inject Local Landmark RAG Matches into the verification pool
  if (Array.isArray(landmarkMatches)) {
    for (const landmark of landmarkMatches) {
      if (!landmark || !landmark.citation) continue;
      const citation = sanitizeTerm(landmark.citation);
      const parsed = parseCitation(citation);
      aiCitationCandidates.push({
        citation,
        title: landmark.title || citation,
        summary: [
          landmark.ratio,
          ...(landmark.tags || []),
          ...(landmark.topics || []),
        ]
          .filter(Boolean)
          .join(" "),
        ratio: landmark.ratio || "",
        url: "",
        matchedTerm: "Landmark RAG Match",
        court: parsed?.courtCode || landmark.court,
        year: parsed?.year || landmark.year,
        isLandmark: true, // Flag for verification bypass
      });
    }
  }

  // Add deterministic landmark seeds from scenario + extracted terms.
  // This covers common high-signal flows like Jordan/Cody delay scenarios.
  const landmarkSeeds = findLandmarkSeeds({
    scenario,
    terms,
    limit: Math.max(1, Math.min(3, maxResults)),
  });
  if (landmarkSeeds.length > 0) {
    aiCitationCandidates.push(...landmarkSeeds);
  }

  if (aiCitationCandidates.length === 0) {
    const fallbackCandidates = buildLocalFallbackCandidates({
      scenario,
      maxResults,
    });
    if (fallbackCandidates.length > 0) {
      aiCitationCandidates.push(...fallbackCandidates);
      localFallbackUsed = true;
    }
  }

  if (aiCitationCandidates.length === 0) {
    return {
      cases: [],
      meta: {
        reason: terms.length === 0 ? "no_terms_or_databases" : "no_verified",
        issuePrimary: detectedIssue.primary,
        termsTried: terms.length,
        candidateCount: 0,
        verificationCalls: 0,
        verifiedCount: 0,
        upstreamErrors,
        relevanceScoreAvg: null,
        fallbackPathUsed: localFallbackUsed,
        fallbackReason: localFallbackUsed ? "local_fallback" : null,
        prefilterDiagnostics,
        fallbackDiagnostics: {
          aiCandidatesParsed: prefilterDiagnostics.totalAiCandidatesParsed,
          semanticFilteredCount: 0,
          verificationRequested: 0,
          verificationSucceeded: 0,
          landmarkDirectMatches: 0,
          selectedBeforeFallback: 0,
          fallbackRequired: localFallbackUsed,
          fallbackTriggerReason: localFallbackUsed ? "no_ai_citations" : null,
        },
        semanticFilterDropCount: 0,
        candidateSourceMix: {
          ai: 0,
          landmark: 0,
          localFallback: 0,
        },
      },
    };
  }

  // Apply semantic filtering by core legal issue and score candidates by scenario fit.
  //
  // Corpus cases the model suggested and the scenario text corroborates (two
  // or more shared words) are "vouched". They skip the lexical heuristics that
  // were dropping them (the trial-delay regex, compatibility demotion, score
  // thresholds) but still pass the gates that encode legal facts, and they
  // rank by how much text they share with the scenario.
  const vouchedCandidates = aiCitationCandidates.filter(
    (c) => c.resolvedFromCorpus,
  );
  const regularCandidates = aiCitationCandidates.filter(
    (c) => !c.resolvedFromCorpus,
  );
  const semanticFilter = filterBySemanticRelevance(scenario, regularCandidates);
  const issue = semanticFilter.issue;
  const semanticFiltered = semanticFilter.candidates;
  const scenarioTokens = tokenizeScenario(scenario);
  const scoredCandidates = semanticFiltered
    .map((candidate) =>
      scoreCandidateForScenario({
        candidate,
        scenarioTokens,
        issue,
        filters,
      }),
    )
    .concat(
      vouchedCandidates
        .filter((c) => passesLegalHardGates(scenario, issue, c))
        .map((c) => ({
          ...c,
          retrievalScore: VOUCHED_BASE_SCORE + (c.fullTextWords || 0),
          retrievalReasons: [
            "model_suggested_corpus_case",
            `fulltext_words:${c.fullTextWords || 0}`,
          ],
        })),
    );

  // Verify AI citations via the working lookupCase() endpoint
  const sorted = sortCandidatesForStableVerification(
    dedupeCandidates(scoredCandidates),
  );

  // Split landmarks (no API call needed) from regular candidates
  const landmarkResults = [];
  const toVerify = [];
  const citationLookupSeen = new Set();

  for (const candidate of sorted) {
    if (candidate.isLandmark) {
      let landmarkUrl = candidate.url || "";
      if (!landmarkUrl) {
        const parsed = parseCitation(candidate.citation);
        const searchQuery =
          candidate.title && candidate.title !== candidate.citation
            ? `${candidate.title} ${candidate.citation}`
            : candidate.citation;
        // Pre-2000 cases predate the neutral citation scheme — no reliable direct CanLII URL.
        // Use name+citation search URL for those; prefer direct URL for post-2000.
        const useDirectUrl = parsed?.webDbId && Number(parsed.year) >= 2000;
        if (useDirectUrl) {
          const caseId = buildCaseId({
            year: parsed.year,
            courtCode: parsed.courtCode,
            number: parsed.number,
            isLegacy: parsed.isLegacy,
          });
          landmarkUrl = caseId
            ? buildCaseUrl(parsed.webDbId, parsed.year, caseId)
            : buildSearchUrl(searchQuery);
        } else {
          landmarkUrl = buildSearchUrl(searchQuery);
        }
      }
      landmarkResults.push({
        citation: candidate.citation,
        title: candidate.title || null,
        summary: candidate.summary,
        // The case's own holding, for display; summary above is search text.
        ...(candidate.ratio ? { ratio: candidate.ratio } : {}),
        court: candidate.court,
        year: candidate.year,
        url_canlii: landmarkUrl,
        matched_content: withSemanticMatchedContent(
          candidate,
          "Landmark Case Law Database",
        ),
        verificationStatus: "verified",
        retrievalScore: Number(candidate?.retrievalScore) || 0,
        ...(candidate.modelSuggested ? { [VERIFIED_BY_LOOKUP]: true } : {}),
      });
    } else {
      if (toVerify.length >= MAX_VERIFICATION_CALLS) continue;
      const key = buildCitationIdentityKey(candidate.citation);
      if (citationLookupSeen.has(key)) continue;
      citationLookupSeen.add(key);
      toVerify.push(candidate);
    }
  }

  // Verify non-landmark candidates in parallel (Redis-cached per citation;
  // falls through to a direct lookupCase on any cache miss/timeout).
  const verificationResults = await Promise.all(
    toVerify.map((candidate) => cachedLookupCase(candidate.citation, apiKey)),
  );
  // "error" is the only lookup status that means CanLII didn't answer; a 404
  // is "not_found", a real answer.
  upstreamErrors += verificationResults.filter(
    (result) => result?.status === "error",
  ).length;

  const verifiedCases = [];
  for (let i = 0; i < toVerify.length; i++) {
    if (verificationResults[i].status === "verified") {
      verifiedCases.push({
        ...toCaseLawItem(toVerify[i], verificationResults[i]),
        [VERIFIED_BY_LOOKUP]: true,
      });
    }
  }

  // Rank and gate final verified output by scenario relevance.
  let selectedCandidates = selectFinalCandidates({
    candidates: [...landmarkResults, ...verifiedCases],
    issuePrimary: issue?.primary || "general_criminal",
    maxResults,
  });
  const selectedBeforeFallbackCount = selectedCandidates.length;

  let postVerificationFallbackUsed = false;
  if (selectedCandidates.length === 0) {
    const postVerifyFallback = buildLocalFallbackCandidates({
      scenario,
      maxResults,
    });
    if (postVerifyFallback.length > 0) {
      selectedCandidates = selectFinalCandidates({
        candidates: postVerifyFallback,
        issuePrimary: issue?.primary || "general_criminal",
        maxResults,
      });
      postVerificationFallbackUsed = selectedCandidates.length > 0;
    }
  }

  const relevanceScoreAvg =
    selectedCandidates.length > 0
      ? Number(
          (
            selectedCandidates.reduce(
              (sum, item) => sum + (Number(item?.retrievalScore) || 0),
              0,
            ) / selectedCandidates.length
          ).toFixed(3),
        )
      : null;

  const candidateSourceMix = scoredCandidates.reduce(
    (acc, candidate) => {
      const term = String(candidate?.matchedTerm || "");
      if (term.includes("Local") || term.includes("local"))
        acc.localFallback += 1;
      else if (term.includes("Landmark")) acc.landmark += 1;
      else acc.ai += 1;
      return acc;
    },
    { ai: 0, landmark: 0, localFallback: 0 },
  );

  const fallbackReason = localFallbackUsed
    ? "local_fallback"
    : postVerificationFallbackUsed
      ? "post_verify_local_fallback"
      : semanticFilter.fallbackUsed
        ? "semantic_filter_fallback"
        : null;

  const fallbackTriggerReason = fallbackReason
    ? determineFallbackTriggerReason({
        aiCandidatesParsed: prefilterDiagnostics.totalAiCandidatesParsed,
        semanticFilteredCount: semanticFiltered.length,
        verificationRequested: toVerify.length,
        verificationSucceeded: verifiedCases.length,
        landmarkDirectMatches: landmarkResults.length,
        selectedBeforeFallback: selectedBeforeFallbackCount,
      })
    : null;

  const selectedIdentityKeys = new Set(
    selectedCandidates.map((item) =>
      buildCitationIdentityKey(item?.citation || ""),
    ),
  );
  const hasLandmarkSeedResult = scoredCandidates.some(
    (item) =>
      item?.landmarkSeed === true &&
      selectedIdentityKeys.has(buildCitationIdentityKey(item?.citation || "")),
  );
  const retrievalPass = hasLandmarkSeedResult
    ? "landmark_seed"
    : localFallbackUsed || postVerificationFallbackUsed
      ? "local_fallback"
      : semanticFilter.fallbackUsed
        ? "semantic_fallback"
        : "semantic_primary";

  const cases = selectedCandidates.slice(0, maxResults).map((item) => {
    const {
      retrievalScore: _dropScore,
      [VERIFIED_BY_LOOKUP]: _dropVerified,
      ...rest
    } = item;
    return rest;
  });
  const verificationCallsTotal = toVerify.length;

  return {
    cases,
    meta: {
      issuePrimary:
        semanticFilter?.issue?.primary ||
        detectedIssue.primary ||
        "general_criminal",
      termsTried: terms.length,
      candidateCount: aiCitationCandidates.length,
      verificationCalls: verificationCallsTotal,
      verifiedCount: cases.length,
      upstreamErrors,
      aiCitationsVerified: aiCitationCandidates.length,
      relevanceScoreAvg,
      fallbackPathUsed: Boolean(fallbackReason),
      fallbackReason,
      prefilterDiagnostics,
      fallbackDiagnostics: {
        aiCandidatesParsed: prefilterDiagnostics.totalAiCandidatesParsed,
        semanticFilteredCount: semanticFiltered.length,
        verificationRequested: toVerify.length,
        verificationSucceeded: verifiedCases.length,
        landmarkDirectMatches: landmarkResults.length,
        selectedBeforeFallback: selectedBeforeFallbackCount,
        fallbackRequired: Boolean(fallbackReason),
        fallbackTriggerReason,
      },
      retrievalPass,
      semanticFilterDropCount: semanticFilter.dropCount,
      candidateSourceMix,
      reason: cases.length > 0 ? "verified_results" : "no_verified",
    },
  };
}

// Exposed for offline diagnostics (scripts and tests); not part of the API.
export const __testables = {
  JURISDICTION_DB_IDS,
  detectCoreIssue,
  passesLegalHardGates,
  isClearlyNonCriminalScenario,
  isCandidateCompatibleWithIssue,
  detectCandidateDomains,
  filterBySemanticRelevance,
  scoreCandidateForScenario,
  selectFinalCandidates,
  tokenizeScenario,
  buildLocalFallbackCandidates,
};
