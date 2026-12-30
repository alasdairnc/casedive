// src/lib/landmarkCases.js
// High-signal landmark case seeds used by retrieval fallback/query enrichment.
//
// One summary per case: when a case is also in src/lib/caselaw/, its facts and
// ratio come from that entry (the reviewed copy the case finder reads), so a
// correction there reaches /api/case-summary too. structuredSummary here only
// carries what caselaw/ has no field for (held, significance), plus full
// summaries for the cases that aren't in caselaw/ (Cody, Askov).

import { MASTER_CASE_LAW_DB } from "./caselaw/index.js";

const LANDMARK_CASES = [
  {
    citation: "R v Jordan, 2016 SCC 27",
    title: "R v Jordan",
    summary:
      "Sets presumptive ceilings for trial delay under Charter s. 11(b) and provides the modern framework for delay applications.",
    topics: ["trial delay", "charter 11(b)", "crown delay", "reasonable time"],
    structuredSummary: {
      held: "Appeal allowed; stay of proceedings entered. The SCC held that delay exceeded the new presumptive ceiling and no exceptional circumstances justified it.",
      significance:
        "Jordan transformed Canadian delay law by replacing the Morin multi-factor balancing test with a ceiling-based framework that presumptively stays proceedings beyond fixed thresholds, dramatically increasing stays for trial delay across the country.",
    },
  },
  {
    citation: "R v Cody, 2017 SCC 31",
    title: "R v Cody",
    summary:
      "Clarifies and applies Jordan, including treatment of defence conduct and institutional delay in s. 11(b) analysis.",
    topics: [
      "trial delay",
      "charter 11(b)",
      "institutional delay",
      "jordan framework",
    ],
    structuredSummary: {
      facts:
        "Cody was charged with drug and firearms offences. Delay from charge to anticipated end of trial exceeded 30 months. The trial judge dismissed the s. 11(b) application; the Court of Appeal allowed it and entered a stay.",
      held: "Appeal dismissed; stay of proceedings upheld. The delay was presumptively unreasonable under the Jordan framework and no exceptional circumstances were established.",
      ratio:
        "The Court elaborated on how to apply Jordan: defence delay must be subtracted only where the defence caused it by its own choices, not merely because the defence was asserting its rights. The Court also addressed how to calculate delay attributable to discrete events and cautioned against over-attributing delay to the defence.",
      significance:
        "Cody is the leading application of Jordan, clarifying the treatment of defence conduct and providing guidance on how courts should attribute and calculate the components of delay under the new framework.",
    },
  },
  {
    citation: "R v Askov, [1990] 2 SCR 1199",
    title: "R v Askov",
    summary:
      "Foundational pre-Jordan delay case on Charter s. 11(b) rights and unreasonable trial delay.",
    topics: ["trial delay", "charter 11(b)", "unreasonable delay"],
    structuredSummary: {
      facts:
        "Askov and co-accused were charged with conspiracy and weapons offences. Their trial was delayed approximately two years from committal to trial, largely due to institutional delay in Peel Region.",
      held: "Stay of proceedings entered. The Court held the delay was unreasonable and violated s. 11(b) of the Charter.",
      ratio:
        "The SCC established a multi-factor balancing test for s. 11(b) applications (later clarified in Morin), weighing the length of delay, waiver of rights, the reasons for delay including systemic institutional delay, and prejudice to the accused. Systemic or institutional delay is attributable to the Crown and government.",
      significance:
        "Askov established that systemic delay is a s. 11(b) violation and led to stays in thousands of cases across Canada. It was later refined by Morin (1992) and ultimately replaced by the Jordan ceiling framework in 2016.",
    },
  },
  {
    citation: "R v Grant, 2009 SCC 32",
    title: "R v Grant",
    summary:
      "Major Charter s. 9 arbitrary detention case on police stops where people were arrested without clear grounds, refining reasonable suspicion and warrant-related detention analysis and exclusion of evidence framework.",
    topics: [
      "charter 9",
      "detention",
      "arbitrary detention",
      "exclusion of evidence",
    ],
    structuredSummary: {
      held: "Convictions upheld except on the weapons-trafficking count, where an acquittal was entered. The Court held Grant had been arbitrarily detained contrary to s. 9 and denied his s. 10(b) right to counsel, but under the new s. 24(2) framework the firearm was admitted.",
      significance:
        "Grant is the defining modern case on arbitrary detention and the exclusion of evidence. The Grant three-part test replaced the automatic exclusion approach for derivative evidence and introduced a more contextual, balancing-based analysis that now governs all s. 24(2) applications.",
    },
  },
  {
    citation: "Hunter v Southam Inc, [1984] 2 SCR 145",
    title: "Hunter v Southam Inc",
    summary:
      "Foundational s. 8 Charter case on unreasonable search and seizure.",
    topics: ["charter 8", "search", "seizure", "privacy"],
    structuredSummary: {
      held: "Search declared unreasonable; the Combines Investigation Act provisions authorizing the search were struck down as inconsistent with s. 8 of the Charter.",
      significance:
        "Hunter v Southam is the foundational s. 8 Charter decision, establishing that reasonable expectation of privacy is the governing standard, that prior judicial authorization is generally required, and that the authorizing official must be independent of the investigation. It remains the starting point for all search and seizure analysis in Canada.",
    },
  },
  {
    citation: "R v Spencer, 2014 SCC 43",
    title: "R v Spencer",
    summary:
      "Leading s. 8 case on online anonymity: police obtaining the internet subscriber information (the name and address behind an IP address) from an ISP without a warrant is a search.",
    topics: [
      "internet",
      "ip address",
      "subscriber information",
      "online anonymity",
      "isp",
    ],
    mustMatchAny: [
      "internet",
      "ip address",
      "isp",
      "subscriber",
      "online",
      "service provider",
      "anonymity",
      "spencer",
    ],
    structuredSummary: {
      held: "Obtaining the subscriber information was an unreasonable search contrary to s. 8. However, the evidence was admitted under s. 24(2) because the police had acted on a reasonable, good-faith understanding of the unsettled law, and the possession conviction was restored.",
      significance:
        "Spencer is the leading Canadian authority on online anonymity and the privacy of internet subscriber information, establishing that police generally need a production order or warrant to unmask the person behind an IP address.",
    },
  },
  {
    citation: "R v Fearon, 2014 SCC 77",
    title: "R v Fearon",
    summary:
      "Leading case on searching a cell phone incident to arrest: permitted without a warrant only within strict limits (truly incidental, tailored in scope, with detailed notes).",
    topics: [
      "cell phone",
      "cell phone search",
      "search incident to arrest",
      "text message",
    ],
    mustMatchAny: [
      "cell phone",
      "cellphone",
      "smartphone",
      "text message",
      "search incident to arrest",
      "fearon",
    ],
    structuredSummary: {
      held: "On these facts the cell-phone searches did not breach s. 8; the appeal was dismissed and the conviction upheld. The Court modified the common-law power of search incident to arrest to fit cell phones.",
      significance:
        "Fearon sets the Canadian framework for warrantless cell-phone searches incident to arrest, balancing the heightened privacy interest in digital devices against legitimate law-enforcement needs.",
    },
  },
  {
    citation: "R v Stinchcombe, [1991] 3 SCR 326",
    title: "R v Stinchcombe",
    summary: "Defines Crown disclosure obligations in criminal proceedings.",
    topics: ["disclosure", "crown", "criminal procedure"],
    structuredSummary: {
      held: "New trial ordered. The failure to disclose the statement violated the accused's right to make full answer and defence.",
      significance:
        "Stinchcombe is the foundational disclosure case in Canadian criminal law. It established the broad constitutional duty of Crown disclosure as necessary to the accused's right to make full answer and defence under s. 7 of the Charter, and remains the governing authority on disclosure obligations.",
    },
  },
  {
    citation: "R. v. Woods, 2005 SCC 42",
    title: "R. v. Woods",
    summary:
      "Clarifies the s. 10(b) right to counsel when a person is detained or arrested by police, including delayed ability to call a lawyer for hours in roadside breath-demand contexts and renewed informational duty.",
    topics: [
      "charter 10(b)",
      "right to counsel",
      "roadside detention",
      "breath demand",
    ],
    structuredSummary: {
      held: "Crown appeal dismissed; the acquittal stands. The screening sample given at the station more than an hour after arrest was not given forthwith under s. 254(2), so it could not supply grounds for the breathalyzer demand.",
      significance:
        "Woods sets the meaning of \"forthwith\" in the roadside screening scheme: the driver must comply immediately, not at a time of their choosing. That immediacy is what lets the roadside test proceed before the driver can call a lawyer.",
    },
  },
  {
    citation: "R v Ewanchuk, [1999] 1 SCR 330",
    title: "R v Ewanchuk",
    summary:
      "Leading sexual-assault case: there is no defence of 'implied consent'; consent is assessed subjectively from the complainant's perspective, and an honest but mistaken belief in consent must be grounded in reasonable steps.",
    topics: [
      "sexual",
      "consent",
      "sexual assault",
      "implied consent",
      "reasonable steps",
    ],
    mustMatchAny: [
      "sexual assault",
      "sexually assaulted",
      "sexually",
      "sexual",
      "rape",
      "raped",
      "implied consent",
      "molested",
      "ewanchuk",
    ],
    structuredSummary: {
      held: "Appeal allowed; a conviction for sexual assault was entered. The defence of 'implied consent' does not exist in Canadian law, and the trial judge erred in relying on it.",
      significance:
        "Ewanchuk is the foundational modern statement of the law of consent in sexual assault, rejecting 'implied consent' and grounding the analysis in affirmative, communicated consent and the reasonable-steps requirement.",
    },
  },
  {
    citation: "R v Khill, 2021 SCC 37",
    title: "R v Khill",
    summary:
      "Leading modern self-defence case under the reformed s. 34: defensive force is judged by a multi-factor reasonableness assessment that expressly includes the accused's role in the incident.",
    topics: [
      "self defence",
      "self defense",
      "section 34",
      "reasonable force",
      "use of force",
    ],
    mustMatchAny: [
      "self defence",
      "self defense",
      "defend myself",
      "defending myself",
      "defended myself",
      "defend himself",
      "stand my ground",
      "khill",
    ],
    structuredSummary: {
      held: "Appeal dismissed; a new trial was ordered. The trial judge erred by failing to instruct the jury to consider Mr. Khill's role in the incident as part of the reasonableness analysis under s. 34(2)(c).",
      significance:
        "Khill is the leading interpretation of Canada's 2013 self-defence reforms, confirming that a person's role in creating or escalating a confrontation bears directly on whether their defensive force was reasonable.",
    },
  },
  {
    citation: "R v Antic, 2017 SCC 27",
    title: "R v Antic",
    summary:
      "Leading bail case: the s. 11(e) right to reasonable bail requires courts to follow the 'ladder principle' and impose the least onerous form of release that is appropriate.",
    topics: [
      "bail",
      "denied bail",
      "bail conditions",
      "bail hearing",
      "surety",
      "ladder principle",
    ],
    mustMatchAny: [
      "bail",
      "denied bail",
      "release pending trial",
      "surety",
      "recognizance",
      "bail conditions",
      "judicial interim release",
      "antic",
    ],
    structuredSummary: {
      held: "The detention order was set aside. The bail judge erred by insisting on cash and failing to apply the ladder principle.",
      significance:
        "Antic is the leading modern statement of bail principles in Canada, reaffirming the presumption of release, the ladder principle, and a caution against routine or excessive conditions.",
    },
  },
  {
    citation: "R v Roy, 2012 SCC 26",
    title: "R v Roy",
    summary:
      "Leading dangerous-driving case: the fault element is a 'marked departure' from the standard of a reasonable driver, assessed on a modified objective standard.",
    topics: [
      "dangerous driving",
      "marked departure",
      "dangerous operation",
      "modified objective standard",
      "careless driving",
    ],
    mustMatchAny: [
      "dangerous driving",
      "dangerous operation",
      "marked departure",
      "careless driving",
      "driving caused",
      "street racing",
      "roy",
    ],
    structuredSummary: {
      held: "Conviction set aside and an acquittal entered: the evidence showed at most a momentary lapse, not the marked departure required for criminal fault.",
      significance:
        "Roy is the leading authority on the fault element for dangerous driving, sharply distinguishing criminal driving offences from mere negligence.",
    },
  },
  {
    citation: "Gordon v Goertz, [1996] 2 SCR 27",
    title: "Gordon v Goertz",
    summary:
      "Leading custody/relocation case: once a material change is shown, the court decides parenting and relocation solely on the best interests of the child.",
    topics: [
      "best interests of the child",
      "child custody",
      "custody of my child",
      "custody battle",
      "parenting time",
      "relocate with my child",
      "child relocation",
    ],
    mustMatchAny: [
      "best interests of the child",
      "child custody",
      "custody of my child",
      "custody of our child",
      "custody of the children",
      "custody battle",
      "custody dispute",
      "parenting time",
      "access to my child",
      "relocate with my child",
      "move away with my child",
      "gordon v goertz",
    ],
    structuredSummary: {
      held: "The custodial mother was permitted to relocate with the child, with the father's access adjusted; the Court used the appeal to set out the governing framework for relocation and variation.",
      significance:
        "Gordon v Goertz is the foundational Canadian authority on child relocation ('mobility') and the best-interests standard for varying parenting arrangements.",
    },
  },
  {
    citation: "Moge v Moge, [1992] 3 SCR 813",
    title: "Moge v Moge",
    summary:
      "Leading spousal-support case: support under the Divorce Act is primarily compensatory, recognizing the economic advantages and disadvantages arising from the marriage and its breakdown.",
    topics: [
      "spousal support",
      "spousal",
      "alimony",
      "support after divorce",
      "support after separation",
    ],
    mustMatchAny: [
      "spousal support",
      "spousal",
      "alimony",
      "support after divorce",
      "support after separation",
      "maintenance after divorce",
      "moge",
    ],
    structuredSummary: {
      held: "Appeal allowed; spousal support was continued. Self-sufficiency had been wrongly prioritized over fairly compensating the wife for the economic consequences of the marriage.",
      significance:
        "Moge transformed Canadian spousal-support law by rejecting a strict 'clean break' model in favour of a compensatory approach that accounts for the long-term economic consequences of marital roles.",
    },
  },
  {
    citation: "Kerr v Baranow, 2011 SCC 10",
    title: "Kerr v Baranow",
    summary:
      "Leading case on the property rights of common-law spouses: disputes are resolved through unjust enrichment, with a 'joint family venture' analysis where the relationship pooled efforts toward shared wealth.",
    topics: [
      "common law spouse",
      "common law partner",
      "unjust enrichment",
      "joint family venture",
      "division of property",
      "matrimonial property",
    ],
    mustMatchAny: [
      "common law spouse",
      "common law partner",
      "common-law relationship",
      "unjust enrichment",
      "joint family venture",
      "division of property",
      "matrimonial property",
      "kerr v baranow",
    ],
    structuredSummary: {
      held: "The Court set out the unjust-enrichment and 'joint family venture' framework for common-law spouses and remitted Ms. Kerr's claim for reconsideration under it.",
      significance:
        "Kerr v Baranow is the leading authority on the property entitlements of common-law spouses in Canada, since they fall outside the matrimonial-property statutes that apply to married couples.",
    },
  },
  {
    citation: "R v Gladue, [1999] 1 SCR 688",
    title: "R v Gladue",
    summary:
      "Landmark sentencing case on consideration of Indigenous circumstances under s. 718.2(e).",
    topics: ["sentencing", "indigenous", "gladue", "criminal code 718.2(e)"],
    structuredSummary: {
      held: "Appeal dismissed on the facts, but the Court used the occasion to provide comprehensive guidance on s. 718.2(e), finding the sentencing judge erred in her approach to that provision (though the sentence imposed was not demonstrably unfit).",
      significance:
        "Gladue established the constitutional and statutory framework for sentencing Indigenous people, requiring individualized Gladue reports and analysis in every case involving an Aboriginal offender. It was applied and extended in R v Ipeelee, 2012 SCC 13.",
    },
  },
  {
    citation: "R v Oakes, [1986] 1 SCR 103",
    title: "R v Oakes",
    summary:
      "Establishes the Oakes test for Charter s. 1 justification of rights limits.",
    topics: ["charter", "section 1", "oakes test", "proportionality"],
    mustMatchAny: [
      "oakes",
      "section 1",
      "s. 1",
      "proportionality",
      "minimal impairment",
      "charter justification",
      "rights limit",
      "reasonable limits",
    ],
    structuredSummary: {
      held: "Section 8 of the Narcotic Control Act violated s. 11(d) of the Charter (presumption of innocence) and was not saved by s. 1.",
      significance:
        "Oakes established the universal framework for s. 1 Charter analysis. The Oakes test governs every case in which a Charter right has been infringed and the government seeks to justify the infringement as a reasonable limit in a free and democratic society.",
    },
  },
];

function norm(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreLandmark(caseItem, haystack) {
  const text = norm(
    [
      caseItem.title,
      caseItem.citation,
      caseItem.summary,
      ...(caseItem.topics || []),
    ].join(" "),
  );
  if (!text) return 0;

  let score = 0;
  if (haystack.includes(norm(caseItem.title))) score += 12;
  if (haystack.includes(norm(caseItem.citation))) score += 14;

  for (const topic of caseItem.topics || []) {
    const t = norm(topic);
    if (!t) continue;
    if (haystack.includes(t)) score += 4;
    const tokens = t.split(" ").filter(Boolean);
    if (tokens.length > 1 && tokens.every((tok) => haystack.includes(tok))) {
      score += 2;
    }
  }

  return score;
}

function hasStrongLandmarkSignal(caseItem, haystack, score) {
  const haystackTokens = new Set(haystack.split(" ").filter(Boolean));
  const matchesRequiredTerm = (term) => {
    if (!term) return false;
    const termTokens = term.split(" ").filter(Boolean);
    if (termTokens.length === 0) return false;
    if (termTokens.length === 1) return haystackTokens.has(termTokens[0]);

    const escaped = termTokens.map((token) =>
      token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    );
    const phrasePattern = new RegExp(`\\b${escaped.join("\\s+")}\\b`);
    if (phrasePattern.test(haystack)) return true;

    return termTokens.every((token) => haystackTokens.has(token));
  };

  const requiredTerms = Array.isArray(caseItem.mustMatchAny)
    ? caseItem.mustMatchAny.map(norm).filter(Boolean)
    : [];
  if (
    requiredTerms.length > 0 &&
    !requiredTerms.some((term) => matchesRequiredTerm(term))
  ) {
    return false;
  }

  const normalizedTitle = norm(caseItem.title);
  const normalizedCitation = norm(caseItem.citation);
  const titleOrCitationHit =
    (normalizedTitle && haystack.includes(normalizedTitle)) ||
    (normalizedCitation && haystack.includes(normalizedCitation));

  if (titleOrCitationHit) return true;

  // Topic-only matches need a higher bar to avoid broad false positives.
  return score >= 6;
}

export function findLandmarkSeeds({
  scenario = "",
  terms = [],
  limit = 3,
} = {}) {
  const haystack = norm([scenario, ...(terms || [])].join(" "));
  if (!haystack) return [];

  const scored = LANDMARK_CASES.map((item) => ({
    item,
    score: scoreLandmark(item, haystack),
  }))
    .filter((entry) => entry.score > 0)
    .filter((entry) =>
      hasStrongLandmarkSignal(entry.item, haystack, entry.score),
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, limit))
    .map((entry) => ({
      citation: entry.item.citation,
      title: entry.item.title,
      summary: entry.item.summary,
      matchedTerm: "Landmark seed",
      isLandmark: true,
      landmarkSeed: true,
      retrievalScore: 20 + entry.score,
      retrievalReasons: ["landmark_seed", `seed_score:${entry.score}`],
      semanticMatches: [],
      issueSignals: entry.item.topics.slice(0, 6),
      overlapTokens: [],
    }));

  return scored;
}

// "R v Jordan, 2016 SCC 27" -> "2016 SCC 27", the form caselaw/ uses.
function reporterCitation(citation) {
  const match = citation.match(/(\[\d{4}\]\s+\d+\s+SCR\s+\d+|\d{4}\s+SCC\s+\d+)\s*$/);
  return match ? match[1] : null;
}

const CASELAW_BY_CITATION = new Map(
  MASTER_CASE_LAW_DB.map((entry) => [norm(entry.citation), entry]),
);

function corpusEntryFor(citation) {
  const short = reporterCitation(citation);
  return short ? CASELAW_BY_CITATION.get(norm(short)) || null : null;
}

// Look up a curated structured summary for a landmark case by citation.
// Returns { facts, held, ratio, significance, keyQuote } or null if not found.
// Used by api/case-summary.js to skip the Claude call for known landmark cases.
// Returns null (so the caller falls back to Claude) if any field is missing.
export function findLandmarkSummary(citation) {
  if (!citation || typeof citation !== "string") return null;
  const normalizedInput = norm(citation);
  for (const item of LANDMARK_CASES) {
    if (!item.structuredSummary) continue;
    if (norm(item.citation) === normalizedInput) {
      const corpus = corpusEntryFor(item.citation);
      const summary = {
        facts: item.structuredSummary.facts || corpus?.facts || null,
        held: item.structuredSummary.held || null,
        ratio: item.structuredSummary.ratio || corpus?.ratio || null,
        significance: item.structuredSummary.significance || null,
      };
      if (Object.values(summary).some((value) => !value)) return null;
      return { ...summary, keyQuote: null };
    }
  }
  return null;
}

export { LANDMARK_CASES };
