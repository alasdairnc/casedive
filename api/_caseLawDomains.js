// api/_caseLawDomains.js
// What area of law a candidate case is about, whether that fits the scenario's
// issue, and the hard gates (non-criminal scenarios, family vs criminal) that
// every candidate must pass.

import { normalizeForMatch } from "./_textUtils.js";

export function detectCandidateDomains(candidate) {
  const haystack = normalizeForMatch(
    `${candidate?.citation || ""} ${candidate?.title || ""} ${candidate?.summary || ""} ${candidate?.matchedTerm || ""}`,
  );
  const out = new Set();

  // Bare "consent" is not a sexual-assault signal: R v Jobidon is consent to a
  // fist fight, and reading it as sexual assault also removed its assault tag.
  const hasSexualAssaultSignal =
    /\b(sexual\s+assault|complainant|s\.?\s*271)\b/.test(haystack);

  if (
    /\b(jordan|cody|11\s*b|11\(b\)|trial\s+delay|reasonable\s+time|crown\s+delay|adjournment)\b/.test(
      haystack,
    )
  )
    out.add("trial_delay");
  if (
    /\b(oakes|section\s+1|s\.?\s*1|proportionality|minimal\s+impairment|reasonable\s+limits)\b/.test(
      haystack,
    )
  )
    out.add("charter_section1");
  if (
    /\b(counsel|lawyer|10\s*b|10\(b\)|informational\s+duty|woods)\b/.test(
      haystack,
    )
  )
    out.add("charter_counsel");
  if (
    /\b(search|seizure|warrant|privacy|hunter|marakah|vu|8\s*\)|s\.?\s*8)\b/.test(
      haystack,
    )
  )
    out.add("charter_search_seizure");
  if (/\b(detention|detained|arbitrary|grant|s\.?\s*9|9\s*\))\b/.test(haystack))
    out.add("charter_detention");
  // Only the corpus's YCJA cases name the Act; they reach the pool only for a
  // young person's scenario (corpusForScenario), whatever the offence.
  if (/\b(youth\s+criminal\s+justice\s+act|ycja)\b/.test(haystack))
    out.add("youth");
  if (
    /\b(impaired|breath|breathalyzer|over\s*80|roadside|checkstop|drunk\s+driving)\b/.test(
      haystack,
    )
  )
    out.add("impaired_driving");
  if (/\b(robbery|robbed|mugging|mugged|s\.?\s*343)\b/.test(haystack))
    out.add("robbery");
  if (/\b(theft|stolen|steal|shoplift|s\.?\s*322)\b/.test(haystack))
    out.add("theft");
  if (
    /\b(assault|bodily\s+harm|weapon|self\s*defence|self-defence|s\.?\s*267)\b/.test(
      haystack,
    ) &&
    !hasSexualAssaultSignal
  )
    out.add("assault");
  if (/\b(cdsa|trafficking|drug|narcotic|possession|s\.?\s*5)\b/.test(haystack))
    out.add("drug");
  if (
    /\b(domestic|intimate\s+partner|family\s+violence|spouse)\b/.test(haystack)
  )
    out.add("domestic");
  if (hasSexualAssaultSignal) out.add("sexual_assault");
  if (/\b(peace\s+bond|recognizance|s\.?\s*810)\b/.test(haystack))
    out.add("peace_bond");
  if (
    /\b(break\s+and\s+enter|break-in|s\.?\s*348|dwelling\s+house)\b/.test(
      haystack,
    )
  )
    out.add("break_and_enter");
  if (/\b(fraud\w*|defraud\w*|s\.?\s*380)\b/.test(haystack)) out.add("fraud");
  if (/\b(criminal\s+harassment|stalk|s\.?\s*264)\b/.test(haystack))
    out.add("criminal_harassment");
  if (/\b(uttering\s+threats|threatening|s\.?\s*264\.1)\b/.test(haystack))
    out.add("uttering_threats");

  if (
    /\b(copyright|royalt(?:y|ies)|socan|intellectual\s+property|making\s+a\s+work\s+available|digital\s+copyright)\b/.test(
      haystack,
    )
  )
    out.add("ip_copyright");
  if (
    /\b(constitution|federalism|secession|senate\s+reform|amending\s+formula|same-sex\s+marriage|impact\s+assessment|trade\s+and\s+commerce|freedom\s+of\s+religion|assisted\s+dying|security\s+of\s+the\s+person|cruel\s+and\s+unusual|section\s+12|s\.?\s*12|section\s+7|s\.?\s*7|fundamental\s+justice)\b/.test(
      haystack,
    )
  )
    out.add("constitutional_general");
  if (
    /\b(administrative\s+law|judicial\s+review|procedural\s+fairness|standard\s+of\s+review|tribunal\s+decision)\b/.test(
      haystack,
    )
  )
    out.add("administrative_general");
  if (
    /\b(indigenous|aboriginal\s+title|treaty\s+rights|duty\s+to\s+consult|first\s+nation)\b/.test(
      haystack,
    )
  )
    out.add("indigenous_general");
  // Sentencing is a criminal-law context; explicit check prevents misclassification as non-criminal.
  if (
    /\b(sentencing|sentence\w*|gladue|ipeelee|s\.?\s*718|718\.2|mitigating|aggravating|indigenous\s+offender)\b/.test(
      haystack,
    )
  )
    out.add("sentencing");

  // Family law (non-criminal). Compound terms only, to avoid tagging criminal
  // cases that merely mention "child"/"property"/"support".
  if (
    /\b(spousal\s+support|best\s+interests\s+of\s+the\s+child|child\s+custody|unjust\s+enrichment|joint\s+family\s+venture|common[\s-]law\s+(spouse|partner)|matrimonial|divorce\s+act|family\s+law)\b/.test(
      haystack,
    )
  )
    out.add("family_law");

  return out;
}

export function isClearlyNonCriminalScenario(scenario) {
  const scenarioDomainHints = detectCandidateDomains({ summary: scenario });
  const nonCriminalScenarioDomains = [
    "ip_copyright",
    "administrative_general",
    "constitutional_general",
    "indigenous_general",
    // New: add explicit workplace injury, tort, employment signals
    "workplace_injury",
    "tort_general",
    "employment_law",
    "wsib",
    "negligence",
    "occupational_health_safety",
    "personal_injury",
    "civil_liability",
  ];
  const criminalScenarioDomains = [
    "trial_delay",
    "charter_section1",
    "charter_counsel",
    "charter_search_seizure",
    "charter_detention",
    "impaired_driving",
    "robbery",
    "theft",
    "assault",
    "drug",
    "domestic",
    "sexual_assault",
    "peace_bond",
    "break_and_enter",
    "fraud",
    "criminal_harassment",
    "uttering_threats",
    "sentencing",
  ];
  const scenarioHasNonCriminalDomain = nonCriminalScenarioDomains.some((d) =>
    scenarioDomainHints.has(d),
  );
  const scenarioHasCriminalDomain = criminalScenarioDomains.some((d) =>
    scenarioDomainHints.has(d),
  );

  // Extra: keyword-based detection for workplace injury/tort/employment
  const s = String(scenario || "").toLowerCase();
  const workplaceSignals = [
    "workplace injury",
    "injured at work",
    "burned at work",
    "burnt at work",
    "wsib",
    "workers compensation",
    "occupational health",
    "safety board",
    "co-worker",
    "coworker",
    "employer",
    "employment law",
    "tort",
    "negligence",
    "personal injury",
    "civil liability",
    "slip and fall",
    "work accident",
    "injury claim",
    "damages",
    "liability insurance",
    "compensation claim",
    "wrongful dismissal",
    "constructive dismissal",
    "harassment at work",
    "workplace harassment",
    "occupational injury",
    "workplace safety",
    "employment standards",
    "labour standards",
    "labour board",
    "employment standards act",
    "termination pay",
    "severance pay",
    "employment contract",
    "civil suit",
    "civil action",
  ];
  // "tort" as a bare substring matched "tortured"; "negligence" also sits inside
  // the criminal offence "criminal negligence".
  const hasWorkplaceSignal = workplaceSignals.some((kw) =>
    kw === "tort" ? /\btorts?\b/.test(s) : s.includes(kw),
  );
  const hasCriminalOffenceSignal =
    /\b(criminal\s+negligence|dangerous\s+(driving|operation)|manslaughter|s\.?\s*(219|220|221|320\.13))\b/.test(
      s,
    );

  // Block criminal case-law if any non-criminal domain or workplace/tort/employment signal is present and no criminal domain is present
  return (
    (scenarioHasNonCriminalDomain || hasWorkplaceSignal) &&
    !scenarioHasCriminalDomain &&
    !hasCriminalOffenceSignal
  );
}

export function isCandidateCompatibleWithIssue(issuePrimary, candidateDomains) {
  if (!issuePrimary) return true;
  const hasDomains =
    candidateDomains instanceof Set && candidateDomains.size > 0;

  const criminalDomains = new Set([
    "trial_delay",
    "charter_section1",
    "charter_counsel",
    "charter_search_seizure",
    "charter_detention",
    "impaired_driving",
    "robbery",
    "theft",
    "assault",
    "drug",
    "domestic",
    "sexual_assault",
    "peace_bond",
    "break_and_enter",
    "fraud",
    "criminal_harassment",
    "uttering_threats",
  ]);
  const clearlyNonCriminal = new Set([
    "ip_copyright",
    "constitutional_general",
    "administrative_general",
    "indigenous_general",
  ]);

  if (issuePrimary === "general_criminal") {
    if (!hasDomains) return true;
    let hasCriminalSignal = false;
    let hasOnlyNonCriminalSignals = true;
    for (const domain of candidateDomains) {
      if (criminalDomains.has(domain)) {
        hasCriminalSignal = true;
        hasOnlyNonCriminalSignals = false;
      } else if (!clearlyNonCriminal.has(domain)) {
        hasOnlyNonCriminalSignals = false;
      }
    }
    if (hasCriminalSignal) return true;
    return !hasOnlyNonCriminalSignals;
  }

  // A YCJA case speaks to any offence a young person is charged with.
  if (hasDomains && candidateDomains.has("youth")) return true;

  // For specific issues, keep strictness where broad landmark leakage is common.
  if (!hasDomains) {
    const strictUnknownDomainIssues = new Set([
      "theft",
      "robbery",
      "trial_delay",
    ]);
    return !strictUnknownDomainIssues.has(issuePrimary);
  }

  const compatibility = {
    charter_search_seizure: new Set([
      "charter_search_seizure",
      "charter_detention",
      "impaired_driving",
    ]),
    impaired_driving: new Set([
      "impaired_driving",
      "charter_search_seizure",
      "charter_detention",
      "charter_counsel",
    ]),
    charter_detention: new Set([
      "charter_detention",
      "charter_search_seizure",
      "charter_counsel",
    ]),
    charter_counsel: new Set([
      "charter_counsel",
      "charter_detention",
      "impaired_driving",
    ]),
    minor_traffic_stop: new Set(["minor_traffic_stop", "impaired_driving"]),
    trial_delay: new Set(["trial_delay"]),
    charter_section1: new Set(["charter_section1"]),
    robbery: new Set(["robbery", "theft", "assault"]),
    theft: new Set(["theft", "robbery"]),
    fraud: new Set(["fraud", "theft"]),
    assault_bodily_harm: new Set(["assault", "domestic"]),
    assault_weapon: new Set(["assault", "domestic"]),
    domestic_assault: new Set(["domestic", "assault"]),
    drug_trafficking: new Set(["drug"]),
    sexual_assault: new Set(["sexual_assault"]),
    break_and_enter: new Set(["break_and_enter", "theft"]),
    peace_bond: new Set([
      "peace_bond",
      "criminal_harassment",
      "uttering_threats",
    ]),
    criminal_harassment: new Set([
      "criminal_harassment",
      "uttering_threats",
      "peace_bond",
    ]),
    uttering_threats: new Set([
      "uttering_threats",
      "criminal_harassment",
      "peace_bond",
    ]),
    dangerous_driving: new Set(["impaired_driving"]),
  };

  const allowed = compatibility[issuePrimary];
  if (!allowed) return true;

  for (const domain of candidateDomains) {
    if (allowed.has(domain)) return true;
  }
  return false;
}

function hasOnlyClearlyNonCriminalDomains(candidateDomains) {
  if (!(candidateDomains instanceof Set) || candidateDomains.size === 0)
    return false;
  const clearlyNonCriminal = new Set([
    "ip_copyright",
    "constitutional_general",
    "administrative_general",
    "indigenous_general",
  ]);
  let sawNonCriminal = false;
  for (const domain of candidateDomains) {
    if (!clearlyNonCriminal.has(domain)) return false;
    sawNonCriminal = true;
  }
  return sawNonCriminal;
}

export function compatibilityAdjustmentForIssue(
  issuePrimary,
  candidateDomains,
) {
  if (issuePrimary === "general_criminal") {
    return hasOnlyClearlyNonCriminalDomains(candidateDomains) ? -6 : 0;
  }
  if (!(candidateDomains instanceof Set) || candidateDomains.size === 0)
    return -1;
  if (hasOnlyClearlyNonCriminalDomains(candidateDomains)) return -8;
  return isCandidateCompatibleWithIssue(issuePrimary, candidateDomains)
    ? 0
    : -4;
}

// The gates a model suggestion must still pass: legal facts, not wording.
//  - clearly non-criminal scenarios get no case law
//  - family and criminal law stay in separate lanes
// (The state-actor rule for pure Charter cases is not applied: it exists for
// the local fallback, which guesses, and it would drop R v Oakes for "does
// this law violate the Charter", which has no officer in it.)
export function passesLegalHardGates(scenario, issue, candidate) {
  if (isClearlyNonCriminalScenario(scenario)) return false;
  const domains = detectCandidateDomains({
    citation: candidate.citation,
    title: candidate.title,
    summary: candidate.summary,
  });
  const issueIsFamily = String(issue?.primary || "").startsWith("family_");
  return domains.has("family_law") === issueIsFamily;
}
