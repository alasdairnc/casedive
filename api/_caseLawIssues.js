// api/_caseLawIssues.js
// What legal issue a scenario raises (detectCoreIssue), plus the self-defence
// and party-liability tests it and the semantic filter share.

import { normalizeForMatch } from "./_textUtils.js";

function isMinorTrafficStopScenario(scenario) {
  const s = String(scenario || "").toLowerCase();
  if (!s) return false;

  const hasTrafficStopContext =
    /\b(pulled\s+over|traffic\s+stop|roadside|stopped|speed\s+limit|speeding|speeding\s+stop|ticket|citation|fine)\b/.test(
      s,
    );
  const hasMinorSpeedContext =
    /\b(\d+\s*km\/h|km\/h|over\s*the\s*limit|over\s*\d+\s*km\/h|speed\s*overage|speeding\s+ticket|speeding\s+stop)\b/.test(
      s,
    );
  const hasSeriousCharterOrCriminalContext =
    /\b(charter|detain\w*|arrest\w*|search\w*|seiz\w*|counsel|warrant|impaired|breath|drunk|dangerous|careless)\b/.test(
      s,
    );

  return (
    (hasTrafficStopContext && hasMinorSpeedContext) ||
    (hasTrafficStopContext &&
      !hasSeriousCharterOrCriminalContext &&
      /\b(speed\s+limit|speeding\s+stop|speeding\s+ticket)\b/.test(s))
  );
}

// Someone attacked or broke in on the person asking, and they used force.
const SELF_DEFENCE_TESTS = [
  /\b(self[\s-]?defen[cs]e|defend\w*\s+(myself|my\s+\w+)|protect\w*\s+(myself|my\s+\w+)|broke\s+into\s+my|intruder|attacked\s+me|came\s+at\s+me|jumped\s+me|swung\s+at\s+me|lunged\s+at\s+me|charged\s+at\s+me|threatened\s+me)\b/,
  /\bi\s+(hit|punched|struck|stabbed|shot|pushed|shoved|kicked|tackled|grabbed|fought\s+back|used\s+force|defended)\b/,
];

export function scenarioRaisesSelfDefence(scenario) {
  const text = String(scenario || "").toLowerCase();
  if (/\b(self\s*-?defence|self defense)\b/.test(text)) return true;
  return SELF_DEFENCE_TESTS.every((regex) => regex.test(text));
}

// The person asking was there or helped but may not have done the act
// themselves: party liability (s. 21) applies whatever the offence.
const PARTY_ROLE_PATTERN =
  /\b(i\s+was\s+(just\s+)?there|was\s+there\s+but|just\s+watching|never\s+touched|didn'?t\s+touch|did\s+not\s+touch|getaway|drove\s+(them|the\s+car|my\s+friends?)|lookout|look-out|my\s+friends?\s+(did|beat|robbed|stole|attacked|hit)|aiding|abetting|party\s+to)\b/;

export function scenarioRaisesPartyLiability(scenario) {
  return PARTY_ROLE_PATTERN.test(String(scenario || "").toLowerCase());
}

const PARTY_LIABILITY_CASE_PATTERN =
  /\b(s\.?\s*21|aid\w*\s+(and|or)\s+abet\w*|party\s+liability|parties\s+to\s+an\s+offence|mere\s+presence)\b/;

export function isPartyLiabilityCase(candidate) {
  return PARTY_LIABILITY_CASE_PATTERN.test(
    normalizeForMatch(
      `${candidate?.title || ""} ${candidate?.summary || ""} ${candidate?.ratio || ""}`,
    ),
  );
}

/**
 * Detect the core legal issue from a scenario.
 * Returns { primary: string, subIssues: Set<string> }
 * Used to filter case law results to semantically relevant categories.
 */
export function detectCoreIssue(scenario) {
  const s = (scenario || "").toLowerCase();

  if (isMinorTrafficStopScenario(s)) {
    return {
      primary: "minor_traffic_stop",
      allowed: new Set([
        "speed limit",
        "speeding ticket",
        "traffic stop",
        "roadside stop",
        "motor vehicle",
      ]),
    };
  }

  const patterns = {
    // The person asking used force against someone who attacked them or broke
    // in. That is an assault question with self-defence at its centre, not a
    // break-and-enter or robbery question (the intruder's crime is not theirs).
    self_defence: {
      tests: SELF_DEFENCE_TESTS,
      primary: "assault_bodily_harm",
      subIssues: new Set([
        "self-defence",
        "s. 34",
        "use of force",
        "reasonableness",
        "proportionality",
      ]),
    },
    search_seizure: {
      tests: [
        // The second alternative is lay phrasing of a forced police entry
        // ("police busted down my door") that never says "search". Police must
        // be the subject next to the verb, so a burglar kicking in a door while
        // police are mentioned elsewhere still reads as break and enter.
        /\b(search|searched|searching|seiz\w*|warrant|warrantless|privacy|phone|device|records|text|computer|digital)\b|\b(police|officers?|cops?|rcmp)\s+(\w+\s+){0,2}?((bust\w*|kick\w*|smash\w*|batter\w*|rammed|forced|burst|barg\w*|storm\w*)\s+(\w+\s+){0,2}?(down|open|in|into|through)\s+(\w+\s+){0,3}?(door|doors|home|house|apartment|condo|suite|residence)|forced\s+(their|his|her)\s+way\s+(in|into))\b/,
        /\b(charter|police|officer\w*|cops?|rcmp|lawful|unreasonable|state|without\s+warrant|no\s+warrant)\b/,
      ],
      primary: "charter_search_seizure",
      subIssues: new Set([
        "charter",
        "s. 8",
        "search",
        "seizure",
        "warrant",
        "privacy",
        "phone",
        "digital",
        "grant",
        "hunter",
        "marakah",
        "vu",
      ]),
    },
    impaired_motor: {
      tests: [
        // "Breath test" is also a medical term, so it needs police or roadside context.
        /\b(impaired|ride|drunk|over\s*80|breathalyzer|breath\s+sample|breath\s+demand|refus\w*)\b|\b(police|officers?|cops?|rcmp|demand\w*|fail\w*)\s+(\w+\s+){0,5}?breath\s+test\b|^(?=.*\bbreath\s+test\b).*\b(roadside|checkpoint|checkstop|pulled\s+over)\b/s,
        /\b(motor|vehicle|drive|driving|stop|stopped|checkpoint|checkstop|pulled\s+over|station)\b/,
      ],
      primary: "impaired_driving",
      subIssues: new Set([
        "s. 9",
        "detention",
        "stop",
        "breath",
        "roadside",
        "grant",
        "reasonable suspicion",
        "breath demand",
        "impaired",
      ]),
    },
    assault_harm: {
      tests: [
        /\b(assault|punch\w*|struck|hit|fight|physical\s+contact)\b/,
        /\b(bodily|harm|injur\w*|wound\w*|broke|broken|fracture\w*|stitches?|minor\s+injur\w*)\b/,
      ],
      primary: "assault_bodily_harm",
      subIssues: new Set([
        "bodily harm",
        "s. 267",
        "recklessness",
        "self-defence",
        "punch",
      ]),
    },
    assault_weapon: {
      tests: [
        /\b(assault|attack|confrontation|fight|stab\w*|shoot\w*)\b/,
        /\b(weapon|knife|gun|firearm|club|stab\w*)\b/,
      ],
      primary: "assault_weapon",
      subIssues: new Set([
        "weapon",
        "s. 267",
        "self-defence",
        "dangerous",
        "knife",
        "firearm",
      ]),
    },
    sexual_assault: {
      tests: [
        // "Complainant" alone is any assault victim; it means sexual assault
        // only alongside consent.
        /\b(sexual|mistaken\s+belief\s+in\s+consent)\b|\bcomplainant\b[^]*\bconsent|\bconsent\b[^]*\bcomplainant\b/,
        /\b(assault|attack|touch|intercourse|coerce|consent)\b/,
      ],
      primary: "sexual_assault",
      subIssues: new Set([
        "s. 271",
        "consent",
        "s. 273",
        "complainant",
        "credibility",
      ]),
    },
    drug_trafficking: {
      tests: [
        /\b(drug|narcotic|cocaine|fentanyl|cannabis|marijuana)\b/,
        /\b(traffick\w*|sell|sold|distribut\w*|deal\w*)\b/,
      ],
      primary: "drug_trafficking",
      subIssues: new Set([
        "cdsa",
        "s. 5",
        "trafficking",
        "possession",
        "schedule",
        "intent",
      ]),
    },
    charter_detention: {
      tests: [
        // "held for thirty minutes" / "stopped by police" are common lay
        // phrasings of psychological detention that never use "detain".
        /\b(charter|detain\w*|arbitrary|free\s+to\s+leave|boxed\s+in|stopped\s+by\s+(the\s+)?police|held\s+for)\b/,
        /\b(detain\w*|arbitrary|free\s+to\s+leave|boxed\s+in|questioned|held\s+for\s+\w+\s+(minutes?|hours?)|without\s+being\s+told)\b/,
      ],
      primary: "charter_detention",
      subIssues: new Set([
        "s. 9",
        "detention",
        "arbitrary",
        "grant",
        "psychological detention",
      ]),
    },
    charter_counsel: {
      tests: [
        /\b(right\s+to)?\s*counsel\b|\blawyer\b/,
        /\b(detain\w*|detention|arrest\w*)\b/,
      ],
      primary: "charter_counsel",
      subIssues: new Set([
        "s. 10",
        "s. 10(b)",
        "right to counsel",
        "informational",
        "detention",
        "waiver",
        "woods",
        "suberu",
      ]),
    },
    minor_traffic_stop: {
      tests: [
        /\b(pulled\s+over|traffic\s+stop|roadside)\b/,
        /\b(speed\s+limit|speeding|km\/h|over\s*\d+\s*km\/h|over\s+the\s+limit)\b/,
      ],
      primary: "minor_traffic_stop",
      subIssues: new Set([
        "speed limit",
        "speeding ticket",
        "traffic stop",
        "roadside stop",
        "motor vehicle",
      ]),
    },
    uttering_threats: {
      tests: [
        /\b(threat\w*|uttering)\b/,
        /\b(text|message|call|phone|email|voicemail|said|told|communicat\w*)\b/,
      ],
      primary: "uttering_threats",
      subIssues: new Set([
        "uttering threats",
        "s. 264.1",
        "threatening",
        "communication",
      ]),
    },
    criminal_harassment: {
      tests: [
        /\b(harass\w*|stalk\w*)\b/,
        /\b(repeat\w*|follow\w*|fear|safety|communicat\w*)\b/,
      ],
      primary: "criminal_harassment",
      subIssues: new Set([
        "criminal harassment",
        "s. 264",
        "repeated communication",
        "fear for safety",
      ]),
    },
    dangerous_driving: {
      tests: [
        /\b(dangerous|careless|stunt|racing|high\s+speed)\b/,
        /\b(driv\w*|vehicle|car|motor)\b/,
      ],
      primary: "dangerous_driving",
      subIssues: new Set([
        "dangerous driving",
        "s. 320.13",
        "criminal negligence",
        "motor vehicle",
      ]),
    },
    peace_bond: {
      tests: [/\b(peace\s+bond|recognizance|s\.?\s*810|\b810\b)\b/],
      primary: "peace_bond",
      subIssues: new Set([
        "peace bond",
        "recognizance",
        "s. 810",
        "fear of injury",
      ]),
    },
    break_and_enter: {
      tests: [
        /\b(break\s+and\s+enter|break-in|breaking\s+in|broke\s+into|burglar\w*|dwelling\s+house|residential\s+home|occupied\s+house|home\s+invasion)\b/,
      ],
      primary: "break_and_enter",
      subIssues: new Set([
        "break and enter",
        "breaking and entering",
        "break-in",
        "breaking in",
        "s. 348",
        "section 348",
        "348",
        "dwelling house",
        "dwelling-house",
        "occupied dwelling",
        "occupied house",
        "residential home",
        "intent",
        "dishonestly",
        "housebreaking",
        "stolen",
        "theft",
        "electronics",
        "property",
        "robbery",
        "burglar",
        "burglary",
        "burglarious intent",
        "night",
        "person found",
        "articles",
        "valuables",
      ]),
    },
    robbery: {
      tests: [
        /\b(robbery|robbed|mugg(?:ed|ing)?)\b|\b(took|take|stole|steal\w*|grabbed|snatched)\b.*\b(wallet|cash|money|property|phone|bag|purse|backpack)\b.*\b(force|threat|threatened|violence|violent|knife|gun|firearm|shove\w*)\b|\b(force|threat|threatened|violence|violent|knife|gun|firearm|shove\w*)\b.*\b(took|take|stole|steal\w*|grabbed|snatched)\b.*\b(wallet|cash|money|property|phone|bag|purse|backpack)\b/,
      ],
      primary: "robbery",
      subIssues: new Set([
        "robbery",
        "robbed",
        "mugging",
        "s. 343",
        "violence",
        "threat",
        "force",
      ]),
    },
    fraud: {
      tests: [
        /\b(fraud\w*|defraud\w*|ponzi|embezzl\w*|false\s+pretences?|fake\s+investment|investment\s+scam|scamm?(ed|er|ers)?)\b/,
      ],
      primary: "fraud",
      subIssues: new Set([
        "fraud",
        "defraud",
        "s. 380",
        "dishonesty",
        "deceit",
        "deprivation",
        "investment",
        "investors",
        "misrepresentation",
      ]),
    },
    theft: {
      tests: [
        /\b(theft|steal\w*|stole|stolen|shoplift\w*|merchandise|without\s+paying)\b/,
      ],
      primary: "theft",
      subIssues: new Set([
        "theft",
        "s. 322",
        "dishonesty",
        "without consent",
        "stolen",
        "taking",
      ]),
    },
    domestic_assault: {
      tests: [
        /\b(domestic|spouse|partner|intimate|family)\b/,
        /\b(assault|physical\s+contact|hit|punch\w*|fight|violence)\b/,
      ],
      primary: "domestic_assault",
      subIssues: new Set([
        "domestic",
        "intimate partner",
        "assault",
        "s. 266",
        "s. 267",
        "bodily harm",
      ]),
    },
    trial_delay: {
      tests: [
        /\b(delay|delayed|adjourned|adjournment|postponed|backlog|waited)\b/,
        /\b(trial|case|charge\w*|crown|court|hearing|charter|11\(b\))\b/,
      ],
      primary: "trial_delay",
      subIssues: new Set([
        "charter",
        "s. 11(b)",
        "trial delay",
        "crown delay",
        "jordan",
        "cody",
        "reasonable time",
      ]),
    },
    // ── FAMILY LAW ─────────────────────────────────────────────
    // Compound-phrase tests only (bare "custody"/"support"/"property"
    // collide with criminal contexts). Placed LAST in orderedKeys so any
    // criminal pattern wins first; these only classify scenarios that match
    // no criminal pattern.
    family_support: {
      tests: [
        /\b(spousal\s+support|spousal|alimony|support\s+after\s+(a\s+)?(divorce|separation)|maintenance\s+after\s+(a\s+)?(divorce|separation))\b/,
      ],
      primary: "family_support",
      subIssues: new Set([
        "spousal support",
        "compensatory",
        "non-compensatory",
        "self-sufficiency",
        "maintenance",
        "economic disadvantage",
        "divorce act",
      ]),
    },
    family_custody: {
      tests: [
        /\b(child\s+custody|custody\s+battle|custody\s+dispute|custody\s+of\s+(my|our|the)\s+(child|children|kids?)|parenting\s+time|best\s+interests\s+of\s+the\s+child|access\s+to\s+(my|the)\s+(child|children)|relocate\s+with\s+(my|the)\s+(child|children)|child\s+relocation|parenting\s+(plan|order|arrangement))\b/,
      ],
      primary: "family_custody",
      subIssues: new Set([
        "custody",
        "best interests of the child",
        "relocation",
        "mobility",
        "parenting",
        "access",
        "material change",
      ]),
    },
    family_property: {
      tests: [
        /\b(common[\s-]law\s+(spouse|partner|relationship)|unjust\s+enrichment|joint\s+family\s+venture|matrimonial\s+property|division\s+of\s+(family\s+)?property|constructive\s+trust)\b/,
      ],
      primary: "family_property",
      subIssues: new Set([
        "unjust enrichment",
        "joint family venture",
        "common law spouse",
        "constructive trust",
        "division of property",
        "contributions",
      ]),
    },
  };

  const orderedKeys = [
    // Specificity-first ordering: narrow/high-signal classes before broad Charter buckets.
    "minor_traffic_stop",
    "peace_bond",
    "trial_delay",
    "charter_counsel",
    "search_seizure",
    "impaired_motor",
    "charter_detention",
    "self_defence",
    "break_and_enter",
    "robbery",
    "fraud",
    "theft",
    "drug_trafficking",
    "sexual_assault",
    "assault_weapon",
    "domestic_assault",
    "assault_harm",
    "uttering_threats",
    "criminal_harassment",
    "dangerous_driving",
    // Family law last: only classifies scenarios matching no criminal pattern.
    "family_support",
    "family_custody",
    "family_property",
  ];

  for (const key of orderedKeys) {
    const config = patterns[key];
    if (!config) continue;
    const allMatch = config.tests.every((regex) => regex.test(s));
    if (allMatch) {
      const allowed = new Set(config.subIssues || []);
      if (
        config.primary === "assault_bodily_harm" &&
        !scenarioRaisesSelfDefence(s)
      ) {
        allowed.delete("self-defence");
      }
      return { primary: config.primary, allowed };
    }
  }

  return { primary: "general_criminal", allowed: new Set() };
}
