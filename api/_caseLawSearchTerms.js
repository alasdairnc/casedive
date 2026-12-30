// api/_caseLawSearchTerms.js
// Search terms for a scenario: case names it mentions, curated phrases for
// common criminal patterns, and the model's suggestions. CanLII has no text
// search, so these now only seed landmark cases and count as termsTried.

import { sanitizeTerm, dedupeStrings } from "./_caseLawText.js";

const MAX_TERMS = 4;

/**
 * High-signal CanLII keyword phrases from common Canadian criminal patterns (no fabricated citations).
 */
function curatedTermsFromScenario(scenario) {
  const s = sanitizeTerm(scenario || "").toLowerCase();
  if (!s) return [];

  const out = [];
  const push = (...xs) => {
    for (const x of xs) {
      const v = sanitizeTerm(x);
      if (v) out.push(v);
    }
  };

  // ── Impaired driving / RIDE ─────────────────────────────────────────────────
  const ride = /\bride\b|\broadside\b|\bcheck\s*point\b|\bcheckpoint\b/.test(s);
  const alcohol =
    /\balcohol\b|\bbreath\b|\bbreathalyzer\b|\bimpaired\b|\bintoxicat\b|\bdrunk\b|\bdwi\b|\bover\s*80\b/.test(
      s,
    ) || /\b80\b/.test(s);
  const refusal = /\brefus\w*\b|\brefused\b/.test(s);
  const blood = /\bblood\b/.test(s);
  const searchSeizure = /\bsearch\b/.test(s) && /\bseiz\w*\b/.test(s);

  if (ride && alcohol) {
    push(
      "R v Grant reasonable suspicion",
      "motor vehicle stop Charter",
      "checkstop Charter section 9",
      "R. v. Woods 2005 SCC 42 right to counsel breath demand",
      "roadside detention right to call lawyer",
    );
  }
  if (
    /\b(delay|delayed|adjourned|adjournment|postponed|backlog|crown\s+delay)\b/.test(
      s,
    )
  ) {
    push(
      "R v Jordan 2016 SCC 27",
      "R v Cody 2017 SCC 31",
      "Charter section 11(b) trial within reasonable time",
      "unreasonable trial delay Crown",
    );
  }
  if (refusal && (alcohol || /\bbreath\b/.test(s))) {
    push(
      "refusal breath sample Criminal Code",
      "reasonable grounds breath demand",
    );
  }
  if (blood) {
    push("blood sample Charter section 8", "seizure blood sample warrantless");
  }
  if (
    searchSeizure ||
    /\bsearch\b/.test(s) ||
    /\bwarrant\w*\b/.test(s) ||
    /\bprivacy\b/.test(s)
  ) {
    push(
      "Charter section 8 search seizure",
      "unreasonable search warrant",
      "R v Grant",
      "Hunter v Southam Inc",
      "R v Marakah",
      "R v Vu",
    );
  }

  // ── Assault ─────────────────────────────────────────────────────────────────
  const assault =
    /\bassault\w*\b|\bstruck\b|\bhit\b|\bbatter\w*\b|\bbeat\w*\b|\bphysical\s+force\b/.test(
      s,
    );
  const weapon =
    /\bweapon\b|\bknife\b|\bgun\b|\bfirearm\b|\bclub\b|\bstab\w*\b/.test(s);
  if (assault && weapon) {
    push(
      "assault with weapon Criminal Code section 267",
      "R v assault weapon bodily harm",
    );
  } else if (
    assault &&
    /\bbodily\s+harm\b|\binjur\w*\b|\bbroke\b|\bfracture\b/.test(s)
  ) {
    push(
      "assault causing bodily harm Criminal Code section 267",
      "R v bodily harm assault",
    );
  } else if (assault) {
    push("assault Criminal Code section 266", "common assault consent defence");
  }

  // ── Sexual assault ───────────────────────────────────────────────────────────
  const sexual = /\bsexual\b|\bsex\b/.test(s);
  if (
    sexual &&
    /\bassault\b|\battack\b|\btouch\w*\b|\bintercourse\b|\bcoerce\w*\b/.test(s)
  ) {
    push(
      "sexual assault Criminal Code section 271",
      "R v consent sexual assault",
    );
  }

  // ── Drug offences ────────────────────────────────────────────────────────────
  const drugs =
    /\bdrug\w*\b|\bcocaine\b|\bfentanyl\b|\bheroin\b|\bmarijuana\b|\bcannabis\b|\bnarcotic\b|\bCDSA\b|\bcontrolled\s+substance\b/.test(
      s,
    );
  const trafficking =
    /\btraffick\w*\b|\bsell\w*\b|\bdistribut\w*\b|\bdeal\w*\b/.test(s);
  if (drugs && trafficking) {
    push(
      "drug trafficking CDSA section 5",
      "possession for purpose of trafficking",
    );
  } else if (drugs && /\bpossession\b/.test(s)) {
    push(
      "possession controlled substance CDSA section 4",
      "simple possession drug offence",
    );
  } else if (drugs) {
    push(
      "CDSA controlled substance offence",
      "drug possession trafficking Canada",
    );
  }

  // ── Theft / robbery / fraud ───────────────────────────────────────────────────
  const theft =
    /\btheft\b|\bstole\b|\bsteal\w*\b|\bshoplifting\b|\bstolen\b/.test(s);
  const robbery = /\brobbery\b|\bheld\s+up\b/.test(s);
  const fraud = /\bfraud\b|\bextort\w*\b|\bdeceiv\w*\b|\bforger\w*\b/.test(s);
  if (robbery) {
    push(
      "robbery Criminal Code section 343",
      "theft violence or threats robbery",
    );
  } else if (fraud) {
    push(
      "fraud Criminal Code section 380",
      "fraudulent misrepresentation Criminal Code",
    );
  } else if (theft) {
    push(
      "theft Criminal Code section 322",
      "theft under over 5000 Criminal Code",
    );
  }

  // ── Break and enter ───────────────────────────────────────────────────────────
  if (
    /\bbreak\s+and\s+enter\b|\bbreaking\s+and\s+enter\w*\b|\bbreaking\s+enter\w*\b|\bbroke\s+into\b|\bburglar\w*\b|\bbreak-in\b|\bbreaking\s+in\b/.test(
      s,
    )
  ) {
    push(
      "break and enter dwelling house Criminal Code section 348",
      "B&E intent commit offence",
    );
  }

  // ── Homicide / manslaughter ────────────────────────────────────────────────────
  const homicide =
    /\bmurder\b|\bmanslaughter\b|\bhomicide\b|\bkill\w*\b|\bdeath\b/.test(s);
  if (homicide) {
    if (/\bfirst\s+degree\b|\bplanned\b|\bdeliberat\w*\b/.test(s)) {
      push("first degree murder planned deliberate Criminal Code section 231");
    } else if (/\bmanslaughter\b/.test(s)) {
      push(
        "manslaughter Criminal Code section 234",
        "criminal negligence causing death",
      );
    } else {
      push(
        "second degree murder Criminal Code section 235",
        "murder intent subjective mens rea",
      );
    }
  }

  // ── Charter s. 9 — arbitrary detention ────────────────────────────────────────
  const detention = /\bdetain\w*\b|\bdetention\b|\barrest\w*\b/.test(s);
  if (detention && /\bcharter\b|\barbitrar\w*\b/.test(s)) {
    push(
      "Charter section 9 arbitrary detention",
      "R v Grant arbitrary detention analysis",
    );
  }

  // ── Charter s. 10(b) — right to counsel ───────────────────────────────────────
  if (
    /\blawyer\b|\bcounsel\b|\blegal\s+aid\b/.test(s) ||
    (detention && /\bcharter\b/.test(s))
  ) {
    push(
      "Charter section 10 right to counsel",
      "informational duty right to counsel detention",
      "R. v. Woods 2005 SCC 42 right to counsel breath demand",
    );
  }

  // ── Domestic violence ─────────────────────────────────────────────────────────
  if (
    /\bdomestic\b|\bspouse\b|\bintimate\s+partner\b|\bfamily\s+violence\b/.test(
      s,
    ) &&
    assault
  ) {
    push("domestic assault intimate partner violence Criminal Code");
  }

  // ── Uttering threats ──────────────────────────────────────────────────────────
  if (/\bthreat\w*\b|\buttering\b/.test(s)) {
    push(
      "uttering threats Criminal Code section 264.1",
      "threatening death bodily harm Criminal Code",
    );
  }

  // ── Criminal harassment / stalking ────────────────────────────────────────────
  if (/\bharassment\b|\bstalk\w*\b/.test(s)) {
    push(
      "criminal harassment Criminal Code section 264",
      "repeated following communication harassment",
    );
  }

  // ── Mischief ──────────────────────────────────────────────────────────────────
  if (
    /\bmischief\b|\bvandal\w*\b|\bdestroy\w*\b|\bdamage\w*\b/.test(s) &&
    !/\bbodily\b/.test(s)
  ) {
    push(
      "mischief Criminal Code section 430",
      "wilful damage property Criminal Code",
    );
  }

  // ── Firearm / weapons ─────────────────────────────────────────────────────────
  if (weapon && !assault) {
    push(
      "possession firearm Criminal Code section 91",
      "unauthorized possession firearm Criminal Code",
    );
  }

  // ── DUI / impaired without RIDE ───────────────────────────────────────────────
  if (alcohol && !ride) {
    push(
      "impaired driving Criminal Code section 320.14",
      "over 80 blood alcohol concentration",
    );
  }

  // ── Dangerous / careless driving ──────────────────────────────────────────────
  if (
    /\bdangerous\s+driv\w*\b|\bcareless\s+driv\w*\b|\bstreet\s+rac\w*\b|\bstunt\s+driv\w*\b/.test(
      s,
    )
  ) {
    push(
      "dangerous driving Criminal Code section 320.13",
      "criminal negligence operation motor vehicle",
    );
  }

  // ── Bail / surety / breach of conditions ───────────────────────────────────────
  if (
    /\bbail\b|\bsurety\b|\brelease\s+condition\w*\b|\bbreach\s+of\s+condition\w*\b|\bbreach\s+condition\w*\b/.test(
      s,
    )
  ) {
    push(
      "bail release conditions Criminal Code section 145",
      "breach recognizance undertaking Criminal Code",
    );
  }

  // ── Child exploitation / luring ────────────────────────────────────────────────
  if (
    /\bchild\s+pornograph\w*\b|\bluring\b|\bchild\s+exploit\w*\b|\bchild\s+sexual\b/.test(
      s,
    )
  ) {
    push(
      "child luring Criminal Code section 172.1",
      "child exploitation sexual offence Criminal Code",
    );
  }

  // ── Indigenous sentencing / Gladue rights ─────────────────────────────────────
  if (
    /\bgladue\b/.test(s) ||
    (/\bindigenous\b|\bfirst\s+nation\b|\baboriginal\b/.test(s) &&
      /\bsentencing\b|\bsentence\b|\bmitigating\b/.test(s))
  ) {
    push(
      "R v Gladue indigenous sentencing principles s. 718.2(e)",
      "R v Ipeelee Gladue analysis sentencing",
    );
  }

  // ── Peace bond ────────────────────────────────────────────────────────────────
  if (/\bpeace\s+bond\b|\brecognizance\b|\bs\.?\s*810\b/.test(s)) {
    push(
      "peace bond recognizance Criminal Code section 810",
      "fear of injury peace bond",
    );
  }

  // ── Obstruction of justice / resisting arrest ─────────────────────────────────
  if (
    /\bobstruct\w*\b|\bresist\w*\s+arrest\w*\b|\bevad\w*\b|\bflee\w*\b|\bflight\b/.test(
      s,
    )
  ) {
    push(
      "obstruct justice Criminal Code section 139",
      "resist arrest obstruct peace officer section 129",
    );
  }

  // ── Arson ──────────────────────────────────────────────────────────────────────
  if (
    /\barson\b|\bset\s+fire\b|\bburn\w*\b/.test(s) &&
    /\bproperty\b|\bhouse\b|\bbuild\w*\b/.test(s)
  ) {
    push(
      "arson Criminal Code section 434",
      "intentionally setting fire property Criminal Code",
    );
  }

  return dedupeStrings(out);
}

/**
 * Detect Canadian case-name patterns (e.g. "R v Jordan", "Jordan v Canada")
 * and return them as high-priority CanLII search terms.
 */
function extractCaseNameTerms(scenario) {
  const s = sanitizeTerm(scenario || "");
  if (!s) return [];

  const out = [];

  // Normalize "R." → "R", "v." → "v" for consistent search
  const normalize = (name) =>
    name
      .replace(/\bR\./gi, "R")
      .replace(/\bv\./gi, "v")
      .replace(/\s+/g, " ")
      .trim();

  // Full-string match: entire input is a case name (with optional trailing citation)
  const fullMatch = s.match(
    /^(R\.?\s+v\.?\s+[A-Za-z][A-Za-z' -]+?)(?:,?\s+\d{4}\s+[A-Z]{2,8}\s+\d+)?$/i,
  );
  if (fullMatch) {
    out.push(normalize(fullMatch[1]));
    // Also push the full string if it includes a neutral citation
    if (s.length > fullMatch[1].length + 2) out.push(s);
  }

  // Civil-style: "Smith v Jones" / "Company v Canada" (only short inputs, not full sentences)
  if (!fullMatch && s.split(/\s+/).length <= 6) {
    const civilMatch = s.match(
      /^([A-Za-z][A-Za-z' -]+)\s+v\.?\s+([A-Za-z][A-Za-z' -]+?)(?:,?\s+\d{4}\s+[A-Z]{2,8}\s+\d+)?$/i,
    );
    if (civilMatch) {
      out.push(normalize(`${civilMatch[1]} v ${civilMatch[2]}`));
      // Also push full string if it includes a neutral citation
      if (s.length > civilMatch[1].length + civilMatch[2].length + 4)
        out.push(s);
    }
  }

  // Embedded case refs within a longer scenario: "the decision in R v Grant about detention"
  const embedded = [
    ...s.matchAll(/\bR\.?\s+v\.?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g),
  ];
  for (const m of embedded) {
    out.push(normalize(`R v ${m[1]}`));
  }

  return dedupeStrings(out);
}

export function extractCaseLawSearchTerms({
  scenario,
  aiSuggestions,
  criminalCode = [],
}) {
  const terms = [];

  // 0. Highest priority: case-name terms ("R v Jordan" → direct search)
  const caseNameTerms = extractCaseNameTerms(scenario);
  for (const c of caseNameTerms) terms.push(c);

  const curated = curatedTermsFromScenario(scenario);
  for (const c of curated) terms.push(c);

  // 1. Primary: Use explicit CanLII search terms from AI suggestions
  if (Array.isArray(aiSuggestions)) {
    for (const suggestion of aiSuggestions) {
      if (!suggestion) continue;
      // Accept 'canlii' type, or any suggestion that has a 'term' field
      if (suggestion.type === "canlii" || suggestion.term) {
        const value = sanitizeTerm(suggestion.term || suggestion.label || "");
        if (value) terms.push(value);
      }
    }
  }

  // 2. Secondary: Use criminal code sections (e.g., "s. 265") as search keywords
  if (Array.isArray(criminalCode)) {
    for (const item of criminalCode) {
      if (!item || !item.citation) continue;
      const sectionMatch = item.citation.match(/s\.\s*([\d.]+)/);
      if (sectionMatch) {
        // Search for the section number + short title
        const keyword = `Criminal Code s. ${sectionMatch[1]}`;
        terms.push(keyword);
      }
    }
  }

  // 3. Short scenarios (≤ 80 chars): use the raw text as a direct search term
  const trimmedScenario = sanitizeTerm(scenario || "");
  if (trimmedScenario.length > 0 && trimmedScenario.length <= 80) {
    terms.push(trimmedScenario);
  }

  // 4. Fallback: Take a few key nouns/verbs from the scenario
  const words = trimmedScenario
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 3 &&
        !["this", "that", "with", "from", "into", "into", "their"].includes(w),
    );

  if (words.length > 0 && terms.length < MAX_TERMS) {
    const fallback = words.slice(0, 5).join(" ");
    if (fallback) terms.push(fallback);
  }

  // Allow extra term slots when case-name detected
  const extraSlots = caseNameTerms.length > 0 ? 2 : 0;
  return dedupeStrings(terms).slice(
    0,
    MAX_TERMS + Math.min(3, curated.length) + extraSlots,
  );
}
