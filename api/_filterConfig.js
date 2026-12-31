/**
 * Centralized filter configuration for case law retrieval.
 * Stop words and relevance thresholds for the word-matching scoring.
 * All thresholds can be adjusted here without code changes.
 */

export const FILTER_CONFIG = {
  // ── Stop words (low-signal tokens removed from tokenization) ───────────────
  stop_words: new Set([
    // Common English
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "from",
    "into",
    "were",
    "was",
    "when",
    "where",
    "while",
    "have",
    "has",
    "had",
    "over",
    "under",
    "they",
    "their",
    "them",
    "than",
    "then",
    "been",
    "about",
    "would",
    "could",
    "should",
    "after",
    "before",
    "because",
    "through",
    "between",
    // Legal / domain noise
    "driver",
    "person",
    "police",
    "case",
    "law",
    "court",
    "officer",
    "crown",
    "defendant",
    "accused",
    "facts",
    "held",
    "found",
    "order",
    "section",
    "said",
    "made",
    "day",
    "time",
    "year",
    "called",
    "also",
    "may",
    "does",
    "even",
  ]),

  // ── Relevance scoring defaults (override via env for calibration) ───────
  relevance_min_score: 4,
  relevance_min_token_overlap: 2,
  relevance_min_concept_overlap: 1,
};

export const FALLBACK_ISSUE_SIGNAL_RULES = [
  {
    tokens: [
      "drug",
      "cocaine",
      "fentanyl",
      "trafficking",
      "possession",
      "narcotic",
    ],
    signals: ["cdsa", "s. 5", "trafficking", "possession", "intent"],
  },
  {
    tokens: [
      "charter",
      "arrest",
      "arrested",
      "detained",
      "detention",
      "warrant",
      "police",
    ],
    signals: ["charter", "s. 9", "detention", "arbitrary", "reasonable"],
  },
  {
    tokens: ["lawyer", "counsel"],
    signals: [
      "s. 10",
      "s. 10(b)",
      "right to counsel",
      "informational",
      "detention",
      "waiver",
      "woods",
    ],
  },
  {
    tokens: [
      "search",
      "searched",
      "searching",
      "seizure",
      "seized",
      "warrant",
      "warrantless",
      "privacy",
      "phone",
      "device",
      "records",
      "text",
      "computer",
      "digital",
    ],
    signals: ["charter", "s. 8", "search", "seizure", "warrant", "privacy"],
  },
  {
    tokens: ["weapon", "knife", "stabbed", "stab", "gun", "firearm"],
    signals: ["weapon", "s. 267", "intent", "dangerous", "self-defence"],
  },
  {
    tokens: ["spouse", "domestic", "partner", "family"],
    signals: ["domestic", "intimate partner", "assault", "s. 266", "s. 267"],
  },
  {
    tokens: [
      "threat",
      "threats",
      "uttering",
      "harass",
      "harassment",
      "stalk",
      "stalking",
      "message",
      "messages",
      "text",
    ],
    signals: [
      "uttering threats",
      "criminal harassment",
      "s. 264",
      "s. 264.1",
      "repeated communication",
    ],
  },
  {
    tokens: [
      "dangerous",
      "careless",
      "speed",
      "racing",
      "stunt",
      "driving",
      "drive",
    ],
    signals: [
      "dangerous driving",
      "s. 320.13",
      "criminal negligence",
      "motor vehicle",
    ],
  },
  {
    tokens: ["peace", "bond", "recognizance", "810"],
    signals: ["peace bond", "recognizance", "s. 810"],
  },
  {
    tokens: ["break", "enter", "broke", "burglar", "house", "dwelling", "home"],
    signals: ["break and enter", "s. 348", "dwelling house", "intent"],
  },
  {
    tokens: [
      "robbery",
      "robbed",
      "mugged",
      "mugging",
      "theft",
      "stolen",
      "steal",
      "shoplift",
      "shoplifting",
    ],
    signals: [
      "robbery",
      "theft",
      "s. 343",
      "s. 322",
      "dishonesty",
      "without consent",
      "force",
      "threat",
      "stolen",
    ],
  },
];

export const ISSUE_DOMAIN_RULES = {
  charter_detention: {
    requiredConceptBuckets: [["detention", "s9"]],
    discouragedConcepts: ["impaired"],
    allowDiscouragedWhenScenarioHas: ["impaired"],
  },
  impaired_driving: {
    requiredConceptBuckets: [["impaired", "trafficStop", "detention", "s9"]],
    discouragedConcepts: ["counsel", "s10b"],
    allowDiscouragedWhenScenarioHas: ["counsel", "s10b"],
    allowDiscouragedWhenCandidateHasAny: ["detention", "s9", "search", "s8"],
  },
  charter_counsel: {
    requiredConceptBuckets: [["counsel", "s10b"]],
  },
  charter_search_seizure: {
    requiredConceptBuckets: [["search", "s8"]],
  },
  robbery: {
    requiredConceptBuckets: [["robbery", "theft"]],
  },
  theft: {
    requiredConceptBuckets: [["theft", "robbery"]],
  },
  drug_trafficking: {
    requiredConceptBuckets: [["drug"]],
  },
  sexual_assault: {
    requiredConceptBuckets: [["sexualAssault"]],
  },
  trial_delay: {
    requiredConceptBuckets: [["trialDelay"]],
  },
};
