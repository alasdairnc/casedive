// Wording for the statute details on a result card. Plain functions, no React.

// What the Act's offence types mean, for readers who don't know the terms.
const OFFENCE_TYPES = {
  Hybrid:
    "Hybrid: the prosecutor chooses to treat it as the more serious kind (indictable) or the less serious kind (summary)",
  Indictable: "Indictable: the more serious kind of offence",
  Summary: "Summary: the less serious kind of offence",
};

export function describeOffenceType(severity) {
  if (!severity || severity === "N/A") return "";
  return OFFENCE_TYPES[severity] || severity;
}

// "10 years ... over $5,000; 2 years ... $5,000 or less (s. 355)." reads as one
// long run-on, so each part gets its own line. Semicolons in brackets stay put.
// Stock phrases from the data are put in plainer words.
const PLAIN_PENALTY = {
  "summary conviction available": "Lower if it is treated as a summary offence",
};

export function splitPenalty(maxPenalty) {
  if (!maxPenalty || maxPenalty === "N/A") return [];
  return maxPenalty
    .replace(
      / indictable, or summary conviction available,/g,
      " (lower if it is treated as a summary offence)",
    )
    .replace(/testamentary instrument/g, "$& (such as a will)")
    .split(/;\s+(?![^()]*\))/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map(
      (part) =>
        PLAIN_PENALTY[part.toLowerCase()] ||
        part[0].toUpperCase() + part.slice(1),
    );
}

const VARIES = /^varies by circumstances;\s*/i;

// What a card says about an offence's type and penalty. Some sections (CDSA
// ss. 4 to 7) hold one entry for every drug schedule, though the type and limit
// differ between them: trafficking cocaine is indictable only. Calling the
// section "hybrid" would make that look minor, so name the ceiling and say it
// depends on the drug.
export function offenceDetails({ severity, maxPenalty } = {}) {
  if (!VARIES.test(maxPenalty || "")) {
    return {
      type: describeOffenceType(severity),
      penalties: splitPenalty(maxPenalty),
    };
  }
  const [ceiling] = splitPenalty(maxPenalty.replace(VARIES, ""));
  return {
    type: "Depends on which drug it is. The section sets this out.",
    penalties: [
      `${ceiling.replace(/\s+indictable$/, "")} for the most serious drugs. The limit is lower for some others.`,
    ],
  };
}

// "Highest penalty the law allows" reads to a worried visitor as what they will
// get. Say it isn't, except where it is: murder carries a mandatory life
// sentence (s. 235, covering ss. 229 and 231), and so does high treason (s. 47).
const MANDATORY_LIFE_SECTIONS = new Set(["47", "229", "231", "235"]);

export function penaltyNote(citation, type, maxPenalty) {
  if (!maxPenalty || maxPenalty === "N/A") return "";
  const section = /(?:^|\s)(?:ss?\.?\s*)?(\d+(?:\.\d+)*)/i.exec(
    String(citation || ""),
  )?.[1];
  if (type === "criminal_code" && MANDATORY_LIFE_SECTIONS.has(section)) {
    return "";
  }
  if (/minimum|mandatory/i.test(maxPenalty)) {
    return "A judge sets the sentence between any minimum and this limit, from the facts, the person's record and sentences in similar cases.";
  }
  return "Not the usual sentence: most are well below this. A judge decides from the facts, the person's record and sentences in similar cases.";
}

// "s. 267(b)" gives { section: "267", paragraph: "(b)" }; null when nothing
// follows the section number. Brackets elsewhere, as in "HRC (ON) s. 5", don't count.
export function citedParagraph(citation) {
  const match = String(citation || "").match(
    /(?:^|,\s*|\bss?\b\.?\s*|\bsections?\s+)(\d+(?:\.\d+)*)\s*((?:\(\w[\w.]{0,4}\)\s*)+)/i,
  );
  return match
    ? { section: match[1], paragraph: match[2].replace(/\s+/g, "") }
    : null;
}

// Outside the Charter, the data holds one heading per section. On a card for a
// subsection the bare heading can name a different offence: s. 5 of the CDSA is
// headed "Trafficking in substance", but s. 5(2) is possession for the purpose.
// So say which section it belongs to.
export function sectionHeadingLabel(citation, type) {
  if (type === "charter") return "";
  const match = String(citation || "").match(/s\.\s*([\d.]+)\s*\(/);
  return match ? `Section ${match[1]}: ` : "";
}

// Some Criminal Code sections hold unrelated offences under the heading of the
// first. Section 4 covers six topics and is headed "Postcard a chattel, value",
// but results cite s. 4(3) for what possession means. Section 145 is headed
// "Escape and being at large without excuse", but ss. 145(2) to (5) are about
// missing court or breaking release conditions, which is far more common. Those
// subsections get their own heading, worded from the section's text.
const SUBSECTION_HEADINGS = {
  "4(3)": "Possession",
  "145(2)": "Failure to attend court",
  "145(3)": "Failure to appear on an appearance notice or summons",
  "145(4)": "Failure to comply with an undertaking",
  "145(5)": "Failure to comply with a release order",
};

export function sectionHeading(citation, type, title) {
  const cited = type === "criminal_code" ? citedParagraph(citation) : null;
  const subsection = cited?.paragraph.match(/^\(\w+\)/)?.[0];
  const key = subsection && `${cited.section}${subsection}`;
  if (key && SUBSECTION_HEADINGS[key]) {
    return { label: `Section ${key}: `, title: SUBSECTION_HEADINGS[key] };
  }
  return { label: sectionHeadingLabel(citation, type), title };
}

// McGill form for the Acts results cite most. Any other Act returns "", so the
// card offers no citation rather than a guessed one.
const ACT_CITATIONS = {
  criminal_code: "Criminal Code, RSC 1985, c C-46",
  CDSA: "Controlled Drugs and Substances Act, SC 1996, c 19",
  YCJA: "Youth Criminal Justice Act, SC 2002, c 1",
};

// The model writes the same Act as "CDSA s. 5(2)" or in full, with or without
// its source: "Controlled Drugs and Substances Act, SC 1996, c 19, s. 5(2)".
const ACT_NAMES = [
  [
    "CDSA",
    /^(?:CDSA|Controlled Drugs and Substances Act)(?:\s*\(CDSA\))?(?:,\s*S\.?C\.?\s*1996,\s*c\.?\s*19)?,?\s+/i,
  ],
  [
    "YCJA",
    /^(?:YCJA|Youth Criminal Justice Act)(?:\s*\(YCJA\))?(?:,\s*S\.?C\.?\s*2002,\s*c\.?\s*1)?,?\s+/i,
  ],
];

export function statuteCitationText(citation, type) {
  const cite = String(citation || "").trim();
  const [act, name] = ACT_NAMES.find(([, pattern]) => pattern.test(cite)) || [];
  const match = (name ? cite.replace(name, "") : cite).match(
    /^s\.?\s*(\d[\d.]*(?:\(\w[\w.]*\))*)$/,
  );
  if (!match) return "";
  const [, section] = match;
  if (type === "charter" && !act) {
    return `Canadian Charter of Rights and Freedoms, s ${section}, Part I of the Constitution Act, 1982, being Schedule B to the Canada Act 1982 (UK), 1982, c 11`;
  }
  const source = ACT_CITATIONS[act || type];
  return source ? `${source}, s ${section}` : "";
}

// McGill style: no periods in "R v", and the case name before the neutral citation.
export function caseCitationText({ title, citation } = {}) {
  const cite = String(citation || "").trim();
  const name = String(title || "")
    .trim()
    .replace(/^R\.\s*(?=v)/, "R ")
    .replace(/\sv\.\s/, " v ");
  const startsWithYear = /^[[(]?\d{4}\b/.test(cite);
  return name && startsWithYear ? `${name}, ${cite}` : cite || name;
}

// What to ask /api/verify about a card. Its answer comes back under this name.
// A plain "s. 34" could be the Charter's or the Criminal Code's, as the Charter
// runs to s. 35, and /api/verify has to guess. So a Criminal Code card names its
// Act, or self-defence would link to the Charter, and a Charter card names the
// Charter, or s. 6(2) on mobility would link to the Criminal Code.
export function citationToCheck(section, citation) {
  const number = /^(?:s\.\s*|section\s+)?(\d+)/i.exec(citation || "")?.[1];
  if (section === "charter" && number) return `Charter ${citation}`;
  return section === "criminal_code" && number && Number(number) <= 35
    ? `Criminal Code ${citation}`
    : citation;
}
