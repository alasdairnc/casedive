// api/_caseLawSemanticFilter.js
// Drop case-law candidates that don't fit the scenario's core legal issue.

import { normalizeForMatch } from "./_textUtils.js";
import { ISSUE_DOMAIN_RULES } from "./_filterConfig.js";
import {
  extractLegalConcepts,
  missingRequiredConceptBuckets,
  hasAnyConcept,
} from "./_legalConcepts.js";
import {
  tokenizeScenario,
  termMatchesText,
  dedupeStrings,
  inferFallbackIssueSignals,
} from "./_caseLawText.js";
import {
  detectCoreIssue,
  scenarioRaisesPartyLiability,
  isPartyLiabilityCase,
  scenarioRaisesSelfDefence,
} from "./_caseLawIssues.js";
import {
  isClearlyNonCriminalScenario,
  detectCandidateDomains,
  compatibilityAdjustmentForIssue,
} from "./_caseLawDomains.js";
import { isYouthScenario } from "./_caseLawCorpusGates.js";

function issueExpansionHints(issuePrimary) {
  const map = {
    robbery: ["robbery", "s. 343", "violence", "threat", "force", "stolen"],
    theft: [
      "theft",
      "s. 322",
      "dishonesty",
      "without consent",
      "stolen",
      "taking",
    ],
    charter_search_seizure: [
      "s. 8",
      "search",
      "seizure",
      "warrant",
      "privacy",
      "phone",
    ],
    charter_counsel: [
      "s. 10",
      "s. 10(b)",
      "right to counsel",
      "lawyer",
      "informational duty",
      "woods",
      "suberu",
    ],
    charter_detention: [
      "s. 9",
      "detention",
      "arbitrary",
      "grant",
      "psychological detention",
    ],
    trial_delay: [
      "charter",
      "s. 11(b)",
      "trial delay",
      "reasonable time",
      "jordan",
      "cody",
    ],
    impaired_driving: [
      "impaired",
      "breath",
      "roadside",
      "detention",
      "reasonable suspicion",
    ],
    break_and_enter: ["break and enter", "s. 348", "dwelling", "intent"],
    domestic_assault: [
      "domestic",
      "intimate partner",
      "assault",
      "s. 266",
      "s. 267",
    ],
    assault_bodily_harm: ["assault", "bodily harm", "s. 267", "intent"],
    assault_weapon: ["assault", "weapon", "s. 267", "dangerous"],
    drug_trafficking: ["cdsa", "s. 5", "trafficking", "possession", "intent"],
    sexual_assault: ["sexual assault", "s. 271", "consent", "complainant"],
    criminal_harassment: [
      "criminal harassment",
      "s. 264",
      "repeated communication",
    ],
    uttering_threats: ["uttering threats", "s. 264.1", "threat"],
    peace_bond: ["peace bond", "recognizance", "s. 810"],
  };
  return map[issuePrimary] || [];
}

/**
 * Filter case law candidates by semantic relevance to the detected core issue.
 */
export function filterBySemanticRelevance(scenario, candidates) {
  const issue = detectCoreIssue(scenario);
  const scenarioTokens = tokenizeScenario(scenario);
  const scenarioConcepts = extractLegalConcepts(scenario);
  if (isClearlyNonCriminalScenario(scenario)) {
    return {
      candidates: [],
      dropCount: Array.isArray(candidates) ? candidates.length : 0,
      fallbackUsed: false,
      issue,
    };
  }
  const scenarioDelaySignal =
    /\b(delay|delayed|adjourned|adjournment|postponed|backlog|waited|11\(b\)|reasonable\s+time|crown\s+delay)\b/i.test(
      String(scenario || ""),
    );
  const isTrialDelayCandidate = (candidate) => {
    const haystack = normalizeForMatch(
      `${candidate?.citation || ""} ${candidate?.title || ""} ${candidate?.summary || ""} ${candidate?.matchedTerm || ""}`,
    );
    return /\b(jordan|cody|11\s*b|11\(b\)|trial\s+delay|reasonable\s+time|crown\s+delay)\b/i.test(
      haystack,
    );
  };

  const withoutDelayLeaks = Array.isArray(candidates)
    ? candidates.filter((candidate) => {
        if (!candidate) return false;
        if (issue.primary === "trial_delay" || scenarioDelaySignal) return true;
        return !isTrialDelayCandidate(candidate);
      })
    : [];

  const youthScenario = isYouthScenario(scenario);
  const youthCase = (candidate) =>
    youthScenario &&
    (
      candidate?.candidateDomains || [...detectCandidateDomains(candidate)]
    ).includes("youth");

  // Phase 2: demote incompatible domains instead of hard-dropping them.
  const compatibilityRanked = withoutDelayLeaks.map((candidate) => {
    const domains = detectCandidateDomains(candidate);
    return {
      ...candidate,
      compatibilityAdjustment: compatibilityAdjustmentForIssue(
        issue.primary,
        domains,
      ),
      candidateDomains: Array.from(domains),
    };
  });

  const issueStrictFiltered = compatibilityRanked.filter((candidate) => {
    const summary = normalizeForMatch(
      `${candidate?.title || ""} ${candidate?.summary || ""}`,
    );
    const scenarioNorm = normalizeForMatch(scenario || "");
    const candidateConcepts = extractLegalConcepts(summary);
    const scenarioHasImpairedSignal =
      /\b(impaired|drunk|breath|breathalyzer|ride|checkstop|roadside|over\s*80|refus\w*)\b/.test(
        scenarioNorm,
      );
    const scenarioHasCounselSignal =
      /\b(counsel|lawyer|10\(b\)|10\s*b|right\s+to\s+counsel)\b/.test(
        scenarioNorm,
      );

    // YCJA cases are about how a young person is dealt with, not about the
    // offence, so the offence's concept rules don't apply to them.
    if (youthCase(candidate)) return true;
    // Same for party liability when the person asking was a party.
    if (
      scenarioRaisesPartyLiability(scenario) &&
      isPartyLiabilityCase(candidate)
    )
      return true;

    const domainRule = ISSUE_DOMAIN_RULES[issue.primary];
    if (domainRule) {
      if (
        missingRequiredConceptBuckets(
          candidateConcepts,
          domainRule.requiredConceptBuckets || [],
        )
      ) {
        return false;
      }

      if (
        Array.isArray(domainRule.discouragedConcepts) &&
        domainRule.discouragedConcepts.length > 0
      ) {
        const candidateHasDiscouraged = hasAnyConcept(
          candidateConcepts,
          domainRule.discouragedConcepts,
        );
        if (candidateHasDiscouraged) {
          const scenarioAllows = hasAnyConcept(
            scenarioConcepts,
            domainRule.allowDiscouragedWhenScenarioHas || [],
          );
          const candidateHasAllowingConcept = hasAnyConcept(
            candidateConcepts,
            domainRule.allowDiscouragedWhenCandidateHasAny || [],
          );
          if (!scenarioAllows && !candidateHasAllowingConcept) return false;
        }
      }
    }

    if (issue.primary === "charter_detention") {
      const hasDetentionCore =
        /\b(detention|detained|arbitrary|grant|s\.?\s*9|section\s*9|arrest\w*)\b/.test(
          summary,
        );
      const hasImpairedOnly =
        /\b(impaired|breath|breathalyzer|drunk\s*driving|over\s*80|checkstop|roadside)\b/.test(
          summary,
        );
      if (!hasDetentionCore) return false;
      if (
        !scenarioHasImpairedSignal &&
        hasImpairedOnly &&
        !/\b(s\.?\s*9|arbitrary|grant)\b/.test(summary)
      )
        return false;
    }

    if (issue.primary === "impaired_driving") {
      const hasImpairedCore =
        /\b(impaired|breath|breathalyzer|drunk\s*driving|over\s*80|checkstop|roadside|refus\w*)\b/.test(
          summary,
        );
      const hasTrafficDetentionCore =
        /\b(detention|detained|s\.?\s*9|grant|reasonable\s+suspicion|motor\s+vehicle\s+stop|checkpoint|checkstop)\b/.test(
          summary,
        );
      const hasCounselCore =
        /\b(counsel|lawyer|10\(b\)|10\s*b|informational\s+duty)\b/.test(
          summary,
        );
      const hasDetentionOrSearchCore =
        /\b(detention|detained|s\.?\s*9|grant|search|seizure|warrant|reasonable)\b/.test(
          summary,
        );
      if (!hasImpairedCore && !hasTrafficDetentionCore) return false;
      if (
        !scenarioHasCounselSignal &&
        hasCounselCore &&
        !hasDetentionOrSearchCore
      )
        return false;
    }

    if (issue.primary === "charter_counsel") {
      return /\b(counsel|lawyer|10\(b\)|10\s*b|woods|suberu)\b/.test(summary);
    }
    if (issue.primary === "assault_bodily_harm") {
      const scenarioHasSelfDefenceSignal =
        scenarioRaisesSelfDefence(scenarioNorm);
      const hasAssaultCore = /\bassault\b/.test(summary);
      const hasBodilyHarmSignal =
        /\b(bodily\s+harm|injur\w*|wound\w*|s\.?\s*267)\b/.test(summary);
      const hasSelfDefenceOnlySignal =
        /\b(self\s*-?defence|self defense)\b/.test(summary) &&
        !hasBodilyHarmSignal;
      if (!hasAssaultCore) return false;
      if (hasSelfDefenceOnlySignal && !scenarioHasSelfDefenceSignal)
        return false;
      return (
        (hasBodilyHarmSignal ||
          (scenarioHasSelfDefenceSignal && hasSelfDefenceOnlySignal)) &&
        !/\b(sexual\s+assault|complainant|s\.?\s*271)\b/.test(summary)
      );
    }
    if (issue.primary === "assault_weapon") {
      return (
        /\b(weapon|knife|firearm|stab|s\.?\s*267|assault)\b/.test(summary) &&
        !/\b(sexual\s+assault|consent|complainant|s\.?\s*271)\b/.test(summary)
      );
    }
    if (issue.primary === "domestic_assault") {
      return /\b(domestic|spouse|partner|family|intimate|assault|violence)\b/.test(
        summary,
      );
    }
    return true;
  });

  if (issue.allowed.size === 0) {
    return {
      candidates: issueStrictFiltered,
      dropCount: Math.max(
        0,
        (candidates || []).length - issueStrictFiltered.length,
      ),
      fallbackUsed: false,
      issue,
    };
  }

  const filtered = issueStrictFiltered
    .map((c) => {
      const summary = normalizeForMatch(`${c.title || ""} ${c.summary || ""}`);
      const semanticMatches = [...issue.allowed].filter((sub) =>
        termMatchesText(sub, summary),
      );
      if (semanticMatches.length === 0 && youthCase(c))
        semanticMatches.push("youth criminal justice act");
      if (
        semanticMatches.length === 0 &&
        scenarioRaisesPartyLiability(scenario) &&
        isPartyLiabilityCase(c)
      )
        semanticMatches.push("party liability");
      if (semanticMatches.length === 0) return null;

      const dedupedMatches = dedupeStrings(semanticMatches).slice(0, 3);
      const semanticTag = `Semantic: ${issue.primary} (${dedupedMatches.join(", ")})`;
      const mergedMatchedTerm = c.matchedTerm
        ? `${c.matchedTerm}; ${semanticTag}`
        : semanticTag;

      return {
        ...c,
        semanticMatches: dedupedMatches,
        matchedTerm: mergedMatchedTerm,
        compatibilityAdjustment: Number(c?.compatibilityAdjustment) || 0,
      };
    })
    .filter(Boolean);

  // Avoid hard-empty results when term matching is overly strict for a scenario.
  if (filtered.length > 0) {
    return {
      candidates: filtered,
      dropCount:
        Math.max(0, issueStrictFiltered.length - filtered.length) +
        Math.max(0, (candidates || []).length - issueStrictFiltered.length),
      fallbackUsed: false,
      issue,
    };
  }

  // Controlled expansion pass: widen terms, but still require a semantic match and some scenario overlap.
  const expandedTermSet = new Set([
    ...issue.allowed,
    ...inferFallbackIssueSignals(scenarioTokens),
    ...issueExpansionHints(issue.primary),
  ]);

  const expandedTerms = [...expandedTermSet].filter(Boolean);
  const expanded = issueStrictFiltered
    .map((candidate) => {
      const summary = normalizeForMatch(
        `${candidate.title || ""} ${candidate.summary || ""}`,
      );
      const semanticMatches = expandedTerms.filter((sub) =>
        termMatchesText(sub, summary),
      );
      if (semanticMatches.length === 0) return null;

      let tokenOverlap = 0;
      for (const token of scenarioTokens) {
        if (summary.includes(token)) tokenOverlap += 1;
      }
      if (tokenOverlap === 0 && semanticMatches.length < 2) return null;

      const dedupedMatches = dedupeStrings(semanticMatches).slice(0, 3);
      const semanticTag = `Semantic-expanded: ${issue.primary} (${dedupedMatches.join(", ")})`;
      const mergedMatchedTerm = candidate.matchedTerm
        ? `${candidate.matchedTerm}; ${semanticTag}`
        : semanticTag;

      return {
        ...candidate,
        semanticMatches: dedupedMatches,
        matchedTerm: mergedMatchedTerm,
        compatibilityAdjustment:
          Number(candidate?.compatibilityAdjustment) || 0,
      };
    })
    .filter(Boolean);

  if (expanded.length > 0) {
    return {
      candidates: expanded,
      dropCount:
        Math.max(0, issueStrictFiltered.length - expanded.length) +
        Math.max(0, (candidates || []).length - issueStrictFiltered.length),
      fallbackUsed: true,
      issue,
    };
  }

  return {
    candidates: [],
    dropCount: Math.max(0, (candidates || []).length),
    fallbackUsed: true,
    issue,
  };
}
