// Deterministic fixes to the model's own sections (criminal code, charter,
// civil law). The finished answer and the sections streamed early both go
// through these, so a card shown early doesn't change later.

import {
  anchorStatuteItems,
  checkStatuteCitations,
  isStatuteGroundingEnabled,
} from "./_statuteGrounding.js";

// "s. 380(1)" next to "s. 380(1)(a)" shows the same offence twice. Keep the
// more specific citation and drop the one that only contains it.
function sectionKey(citation) {
  const m = String(citation || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .match(/(\d+(?:\.\d+)?)((?:\([0-9a-z.]+\))*)/);
  return m ? m[1] + m[2] : null;
}

export function dropBroaderSectionDuplicates(items) {
  if (!Array.isArray(items)) return items;
  const keys = items.map((item) => sectionKey(item?.citation));
  return items.filter((item, i) => {
    const key = keys[i];
    if (!key) return true;
    return !keys.some(
      (other, j) =>
        j !== i &&
        other &&
        other.length > key.length &&
        other.startsWith(key) &&
        other[key.length] === "(",
    );
  });
}

// s. 267(a) is assault with a weapon; (b) is assault causing bodily harm.
// The model cited (a) for a bar fight with fists (live, Dec 2026). When
// neither the scenario nor the item names a weapon but the scenario names an
// injury, the paragraph is (b).
const WEAPON_SIGNAL =
  /\b(weapons?|imitation|replica|knife|knives|blade|box\s*cutter|gun|firearm|pistol|rifle|shotgun|bat|bottle|glass|stab\w*|club|pipe|hammer|machete|axe|brick|rock|stone|crowbar|tire\s+iron|bear\s+spray|pepper\s+spray|taser)\b/i;
const CHOKING_SIGNAL = /\b(chok\w*|strangl\w*|suffocat\w*)\b/i;
const INJURY_SIGNAL =
  /\b(bodily\s+harm|broke|broken|fractur\w*|injur\w*|bleed\w*|bled|stitches|concussion|surgery|hospital\w*|wound\w*|bruis\w*|black\s+eye|lacerat\w*)\b/i;

export function correctAssaultParagraph(items, scenario) {
  if (!Array.isArray(items)) return items;
  const text = String(scenario || "");
  if (
    WEAPON_SIGNAL.test(text) ||
    CHOKING_SIGNAL.test(text) ||
    !INJURY_SIGNAL.test(text)
  )
    return items;
  return items.map((item) => {
    const citation = String(item?.citation || "");
    if (sectionKey(citation) !== "267(a)") return item;
    if (WEAPON_SIGNAL.test(`${item?.title || ""} ${item?.summary || ""}`))
      return item;
    return {
      ...item,
      citation: citation.replace(/267\s*\(\s*a\s*\)/i, "267(b)"),
    };
  });
}

// The model also cites s. 268 for "assault causing bodily harm", which is
// s. 267(b): s. 268 is aggravated assault (23 of 26 bar-fight answers, Dec 2026).
// The number is changed only when the item's own label names the lesser offence.
// An injury in the scenario is never enough, and anything that points to
// wounding or danger to life keeps s. 268.
const BODILY_HARM_LABEL =
  /^\W*(?:s\.\s*268[\d().a-z]*\W+)?(?:the\s+offence\s+of\s+)?assault\s+causing\s+bodily\s+harm\b/i;
const AGGRAVATED_SIGNAL =
  /\b(aggravated|wound\w*|maim\w*|disfigur\w*|endanger\w*|life[\s-]threatening|stab\w*|slash\w*|shot|gunshot|coma|critical\s+condition|(?:nearly|almost)\s+(?:died|killed)|paraly[sz]\w*|brain\s+(?:bleed\w*|damage|injur\w*)|bleeding\s+(?:in|on)\s+(?:\w+\s+)?brain)\b/i;
const SECTION_268 = /\b268(?:\s*\(\s*\w+\s*\))*/g;

export function correctAggravatedLabel(items, scenario) {
  if (!Array.isArray(items) || AGGRAVATED_SIGNAL.test(String(scenario || "")))
    return items;
  const to267b = (text) =>
    typeof text === "string" ? text.replace(SECTION_268, "267(b)") : text;
  let corrected = null;
  const fixed = items.map((item) => {
    if (!/^268(?:\(|$)/.test(sectionKey(item?.citation) || "")) return item;
    const { title, summary, matched_section: matched } = item;
    const named = [title, summary].some((text) =>
      BODILY_HARM_LABEL.test(String(text || "")),
    );
    if (!named || AGGRAVATED_SIGNAL.test(`${title} ${summary} ${matched}`))
      return item;
    corrected = {
      ...item,
      citation: to267b(item.citation),
      summary: to267b(summary),
      matched_section: to267b(matched),
    };
    return corrected;
  });
  if (!corrected) return items;
  // The same answers often listed s. 267(b) as well, described as simple
  // assault. Keep one card, the one whose description fits the section.
  return fixed.filter(
    (item) =>
      item === corrected ||
      !/^267(?:\(1\))?\(b\)/.test(sectionKey(item?.citation) || ""),
  );
}

// Fixes to the model's own sections. The finished answer and the sections sent
// early both go through these, so a card shown early doesn't change later.
export function fixCriminalCode(items, scenario) {
  return chargedFirst(
    dropBroaderSectionDuplicates(
      correctAggravatedLabel(
        correctAssaultParagraph(items, scenario),
        scenario,
      ),
    ),
  );
}

// Someone charged with assault must not meet a worse charge first and take it
// for theirs. The prompt asks for this order; this makes sure of it.
function chargedFirst(items) {
  if (!Array.isArray(items)) return items;
  const isCharged = (item) => item?.charge_status === "charged";
  return [
    ...items.filter(isCharged),
    ...items.filter((item) => !isCharged(item)),
  ];
}

// The model kept softening this to "allows a court to exclude". Shortened from
// charterData.js, which has the Charter's own words.
const EXCLUSION_TEXT =
  "If evidence was obtained in a way that breached Charter rights, the court must exclude it when admitting it would bring the administration of justice into disrepute (harm the justice system's reputation), looking at all the circumstances.";
export function fixCharter(items) {
  if (!Array.isArray(items)) return items;
  return items.map((item) =>
    sectionKey(item?.citation) === "24(2)"
      ? { ...item, summary: EXCLUSION_TEXT, summary_source: "checked" }
      : item,
  );
}

// Statute grounding (flag-gated): drop CDSA/YCJA citations whose section does
// not exist in the Act, and put the verified section text on the rest. Changes
// `result.civil_law` in place; null when it doesn't apply.
export function groundCivilLaw(result, filters, scenario) {
  if (!isStatuteGroundingEnabled() || filters.lawTypes.civil_law === false) {
    return null;
  }
  const grounded = {
    check: checkStatuteCitations(result),
    anchored: anchorStatuteItems(result, scenario),
  };
  result.civil_law = chargedFirst(result.civil_law);
  return grounded;
}

export function fixEarlySection(key, value, scenario, filters) {
  if (!Array.isArray(value)) return value;
  if (key === "criminal_code") return fixCriminalCode(value, scenario);
  if (key === "civil_law") {
    const holder = { civil_law: value };
    groundCivilLaw(holder, filters, scenario);
    return holder.civil_law;
  }
  if (key === "charter") return fixCharter(value);
  return value;
}
