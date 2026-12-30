// Deterministic case ranking for /api/analyze: which retrieved cases to show,
// and which landmark cases to offer the model as reference context.

import {
  corpusForScenario,
  detectCandidateDomains,
  detectCoreIssue,
  isCandidateCompatibleWithIssue,
  isPartyLiabilityCase,
  isYouthScenario,
  scenarioRaisesPartyLiability,
} from "./_caseLawRetrieval.js";
import {
  MIN_DISTINCT_TERMS,
  fuseRankings,
  isFullTextRankingEnabled,
  rankCorpus,
} from "./_corpusRanker.js";
import {
  RANK_STOP_WORDS,
  stripNegatedEvents,
  tokenizeWithExpansion,
} from "./_textUtils.js";

// ── Deterministic retrieval ranking ──────────────────────────────────────────

function tokenizeForRanking(text) {
  return tokenizeWithExpansion(text, {
    stopWords: RANK_STOP_WORDS,
    includeDelayAliases: true,
    returnType: "array",
  });
}

// The scenario's issue and each case's domains come from retrieval's own
// classifier (api/_caseLawRetrieval.js), so a fix there reaches this second
// pass too. This file used to keep its own copy, which missed the R v Grant
// lay-detention fix and the forced-entry s. 8 fix.
//
// Domains come from the case's own text only. Shown items' matched_content
// also carries the SCENARIO's issue terms ("Issue signals: break and enter",
// "Scenario terms: ..."); read as case text, they gave every case the
// scenario's domain, and phone-search cases passed as break and enter.
function caseDomainsForRanking(item) {
  return detectCandidateDomains({
    citation: item?.citation,
    title: item?.title,
    summary: item?.summary,
  });
}

// Stricter than retrieval on purpose: on a traffic or counsel scenario, a case
// with no recognisable domain is dropped rather than shown.
const STRICT_UNKNOWN_DOMAIN_ISSUES = new Set([
  "minor_traffic_stop",
  "charter_counsel",
]);

// `partyScenario`: the person asking was a party (lookout, driver, there but
// did nothing), so a party-liability case fits whatever the offence.
function caseFitsScenarioIssue(issue, item, partyScenario = false) {
  if (partyScenario && isPartyLiabilityCase(item)) return true;
  const domains = caseDomainsForRanking(item);
  if (domains.size === 0 && STRICT_UNKNOWN_DOMAIN_ISSUES.has(issue)) {
    return false;
  }
  return isCandidateCompatibleWithIssue(issue, domains);
}

function scoreRetrievedCase(
  scenarioTokens,
  scenarioIssue,
  item,
  partyScenario = false,
) {
  const haystack =
    `${item?.citation || ""} ${item?.summary || ""} ${item?.matched_content || ""}`.toLowerCase();
  const haystackTokens = new Set(tokenizeForRanking(haystack));

  let overlap = 0;
  for (const token of scenarioTokens) {
    if (haystackTokens.has(token)) overlap += 1;
  }

  let score = overlap * 4;

  const compatible = caseFitsScenarioIssue(scenarioIssue, item, partyScenario);
  if (!compatible) score -= 10;

  // Domain-specific boosts for common impaired-driving / search-and-seizure scenarios.
  const impairedScenario =
    scenarioTokens.has("ride") ||
    scenarioTokens.has("breath") ||
    scenarioTokens.has("breathalyzer") ||
    scenarioTokens.has("impaired") ||
    scenarioTokens.has("drunk");
  if (impairedScenario) {
    if (/\bcharter\b/.test(haystack)) score += 2;
    if (/\bdetention\b|\barrest\b/.test(haystack)) score += 2;
    if (/\bsearch\b|\bseizure\b/.test(haystack)) score += 2;
    if (/\bbreath\b|\bblood\b|\bimpaired\b/.test(haystack)) score += 3;
    if (/\bgrant\b/.test(haystack)) score += 6;
  }

  const bloodScenario = scenarioTokens.has("blood");
  if (bloodScenario && /\bblood\b/.test(haystack)) score += 2;

  // Assault scenarios
  const assaultScenario =
    scenarioTokens.has("assault") ||
    scenarioTokens.has("struck") ||
    scenarioTokens.has("punch");
  if (assaultScenario) {
    if (/\bbodily\s+harm\b/.test(haystack)) score += 3;
    if (/\bweapon\b/.test(haystack)) score += 2;
    if (/\bdefence\b|\bself[\s-]?defence\b/.test(haystack)) score += 2;
    if (/\bconsent\b/.test(haystack)) score += 1;
  }

  // Search and seizure scenarios
  const searchScenario =
    scenarioTokens.has("search") ||
    scenarioTokens.has("seizure") ||
    scenarioTokens.has("warrant") ||
    scenarioTokens.has("privacy");
  if (searchScenario) {
    if (/\bsearch\b/.test(haystack)) score += 3;
    if (/\bseizure\b/.test(haystack)) score += 3;
    if (/\bwarrant\b/.test(haystack)) score += 2;
    if (/\bprivacy\b/.test(haystack)) score += 2;
    if (/\bhunter\b|\bmarakah\b|\bvu\b/.test(haystack)) score += 3;
  }

  // Drug / CDSA scenarios
  const drugScenario =
    scenarioTokens.has("drug") ||
    scenarioTokens.has("cocaine") ||
    scenarioTokens.has("fentanyl") ||
    scenarioTokens.has("trafficking") ||
    scenarioTokens.has("cdsa");
  if (drugScenario) {
    if (/\btraffick\w*\b/.test(haystack)) score += 3;
    if (/\bcdsa\b|\bcontrolled\s+substance\b/.test(haystack)) score += 3;
    if (/\bpossession\b/.test(haystack)) score += 2;
    if (/\bschedule\b/.test(haystack)) score += 1;
  }

  // Theft / robbery scenarios
  const theftScenario =
    scenarioTokens.has("theft") ||
    scenarioTokens.has("steal") ||
    scenarioTokens.has("robbery") ||
    scenarioTokens.has("stolen");
  if (theftScenario) {
    if (/\btheft\b/.test(haystack)) score += 2;
    if (/\brobbery\b/.test(haystack)) score += 3;
    if (/\bstolen\b|\bproperty\b/.test(haystack)) score += 1;
  }

  // Sexual assault scenarios
  const sexualScenario =
    scenarioTokens.has("sexual") || scenarioTokens.has("rape");
  if (sexualScenario) {
    if (/\bconsent\b/.test(haystack)) score += 3;
    if (/\bcomplainant\b/.test(haystack)) score += 2;
    if (/\bsexual\b/.test(haystack)) score += 2;
  }

  // Charter scenarios
  const charterScenario =
    scenarioTokens.has("charter") ||
    scenarioTokens.has("rights") ||
    scenarioTokens.has("detention");
  if (charterScenario) {
    if (/\bcharter\b/.test(haystack)) score += 3;
    if (/\bsection\s+[89]\b|\bs\.\s*[89]\b/.test(haystack)) score += 2;
    if (/\bsection\s+24\b|\bs\.\s*24\b/.test(haystack)) score += 2;
    if (/\bexclusion\b|\b24\s*\(2\)/.test(haystack)) score += 2;
  }

  // Homicide / manslaughter scenarios
  const homicideScenario =
    scenarioTokens.has("murder") ||
    scenarioTokens.has("manslaughter") ||
    scenarioTokens.has("homicide") ||
    scenarioTokens.has("kill");
  if (homicideScenario) {
    if (/\bmurder\b/.test(haystack)) score += 3;
    if (/\bmanslaughter\b/.test(haystack)) score += 3;
    if (/\bcriminal\s+negligence\b/.test(haystack)) score += 2;
    if (/\bintent\b|\bmens\s+rea\b/.test(haystack)) score += 2;
  }

  if (/\bSCC\b/i.test(item?.citation || "")) score += 1.5;
  if (/\bONCA\b/i.test(item?.citation || "")) score += 1;

  const yearNum = Number(item?.year);
  if (Number.isFinite(yearNum) && yearNum >= 2000) score += 0.4;

  // Retrieval labels curated landmark results "Landmark Case Law Database"
  // in matched_content; "Landmark RAG Match" is the candidate-side label. Only
  // matching the latter meant this bonus never fired on real retrieval output,
  // and the overlap filter dropped R v Woods on right-to-counsel scenarios.
  const matchedContent = String(item?.matched_content || "");
  if (
    matchedContent.includes("Landmark RAG Match") ||
    matchedContent.startsWith("Landmark Case Law Database")
  ) {
    score += compatible ? 8 : 1;
  }

  return score;
}

// Curated cases carry their holding as ratio, while summary is the case's
// search text (holding plus tags and topics), used for ranking above. Users
// see the holding alone.
export function toDisplayCase(item) {
  if (!item || typeof item !== "object" || !item.ratio) return item;
  const { ratio, ...rest } = item;
  return { ...rest, summary: ratio };
}

export function selectTopRetrievedCases(
  rawScenario,
  retrievedCases,
  limit = 3,
) {
  // Same as retrieval: a denied search or arrest is not a search or arrest.
  const scenario = stripNegatedEvents(rawScenario);
  const cases = Array.isArray(retrievedCases) ? [...retrievedCases] : [];
  const scenarioTokens = new Set(tokenizeForRanking(scenario));
  const scenarioIssue = detectCoreIssue(scenario).primary;
  const partyScenario = scenarioRaisesPartyLiability(scenario);
  const minOverlap =
    scenarioTokens.size >= 8 ? 3 : scenarioTokens.size >= 4 ? 2 : 1;
  const strictNoFallbackIssues = new Set([
    "minor_traffic_stop",
    "charter_counsel",
  ]);

  const compatibleCases = cases.filter((c) =>
    caseFitsScenarioIssue(scenarioIssue, c, partyScenario),
  );

  // Filter: allow a dynamic overlap threshold or strong ranked score to avoid overly strict misses.
  const filtered = compatibleCases.filter((c) => {
    const haystack = `${c?.citation || ""} ${c?.summary || ""}`.toLowerCase();
    let overlapCount = 0;
    for (const token of scenarioTokens) {
      if (haystack.includes(token)) overlapCount++;
    }
    const strongScore =
      scoreRetrievedCase(scenarioTokens, scenarioIssue, c, partyScenario) >= 10;
    return overlapCount >= minOverlap || strongScore;
  });

  if (filtered.length === 0 && strictNoFallbackIssues.has(scenarioIssue)) {
    return [];
  }

  const pool =
    filtered.length > 0
      ? filtered
      : compatibleCases.length > 0
        ? compatibleCases
        : cases;

  pool.sort((a, b) => {
    const scoreDiff =
      scoreRetrievedCase(scenarioTokens, scenarioIssue, b, partyScenario) -
      scoreRetrievedCase(scenarioTokens, scenarioIssue, a, partyScenario);
    if (scoreDiff !== 0) return scoreDiff;

    const yearA = Number(a?.year) || 0;
    const yearB = Number(b?.year) || 0;
    if (yearB !== yearA) return yearB - yearA;

    return String(a?.citation || "").localeCompare(String(b?.citation || ""));
  });

  return pool.slice(0, limit);
}

// ── Deterministic RAG Token Matching ─────────────────────────────────────────
// Words for who is in a scenario, not what happened. A fraud victim shares
// "victim" with R v Barton's "indigenous victim" tag and nothing else, so on
// their own these never make a match.
const LANDMARK_ROLE_WORDS = new Set([
  "victim",
  "victims",
  "accused",
  "complainant",
  "complainants",
  "offender",
  "suspect",
  "defendant",
]);

export function matchLandmarkCases(scenario) {
  if (!scenario) return [];
  // "There was no search" must not match the "search" tag.
  const s = stripNegatedEvents(scenario).toLowerCase();
  const scenarioTokens = new Set(tokenizeForRanking(s));
  const matched = [];
  const corpus = corpusForScenario(scenario);
  const youth = isYouthScenario(scenario);

  for (const caseLaw of corpus) {
    // A young person's scenario: YCJA cases speak to it whatever the offence.
    let score = youth && caseLaw.youthOnly ? 10 : 0;

    // 1. Literal Substring Matches (High Signal)
    for (const tag of caseLaw.tags) {
      if (s.includes(tag.toLowerCase())) score += 10;
    }

    // 2. Token Overlap (Fuzzy Signal)
    const tagTokens = new Set();
    caseLaw.tags.forEach((t) =>
      t
        .toLowerCase()
        .split(/\s+/)
        .forEach((token) => tagTokens.add(token)),
    );
    caseLaw.topics.forEach((t) =>
      t
        .toLowerCase()
        .split(/\s+/)
        .forEach((token) => tagTokens.add(token)),
    );
    // Also add title tokens to the matching pool!
    caseLaw.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .forEach((token) => tagTokens.add(token));

    for (const token of scenarioTokens) {
      if (LANDMARK_ROLE_WORDS.has(token)) continue;
      if (tagTokens.has(token)) score += 3;
    }

    // 3. Case Name Match (Direct Signal - punctuation insensitive)
    const normalizedTitle = caseLaw.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "");
    const normalizedS = s.replace(/[^a-z0-9\s]/g, "");
    if (normalizedS.includes(normalizedTitle)) score += 20;

    if (score >= 3) {
      matched.push({ caseLaw, score });
    }
  }

  matched.sort((a, b) => b.score - a.score);
  const literal = matched.map((m) => m.caseLaw);
  if (!isFullTextRankingEnabled()) return literal.slice(0, 3);

  // Full-text pass (RETRIEVAL_FULLTEXT=on): also rank facts and ratio, and
  // fuse with the literal ranking. A case only the full-text ranker found
  // must match at least MIN_DISTINCT_TERMS different words.
  const literalCitations = new Set(literal.map((c) => c.citation));
  const fullText = rankCorpus(s, corpus)
    .filter(
      (r) =>
        literalCitations.has(r.caseLaw.citation) ||
        r.matchedWords >= MIN_DISTINCT_TERMS,
    )
    .map((r) => r.caseLaw);
  return fuseRankings(literal, fullText)
    .slice(0, 3)
    .map((f) => f.caseLaw);
}
