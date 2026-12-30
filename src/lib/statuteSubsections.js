// src/lib/statuteSubsections.js
// Hand-written summaries for single CDSA and YCJA subsections that results cite
// on their own. The section summaries in cdsaData.js and ycjaData.js cover the
// whole section in order, and a result card shows only their lead, so a card for
// "CDSA s. 11(7)" (search without a warrant in urgent cases) showed the
// warrant rules in s. 11(1) and stopped before the sentence it was about.
// Each entry was checked against the Act's text (Justice Laws, via A2AJ,
// 2026-12-30). Add one here when a subsection is cited often and its section's
// summary is too long to show whole.

export const SUBSECTION_SUMMARIES = {
  CDSA: {
    "11(1)":
      "A justice may issue a search warrant, on an ex parte application supported by information on oath, where there are reasonable grounds to believe that a controlled substance or precursor involved in an offence under the Act, something containing or concealing it, offence-related property, or evidence of an offence under the Act (or of Criminal Code s. 354 or 462.31 tied to it) is in a place. The warrant lets a peace officer search the place and seize those things.",
    "11(5)":
      "An officer executing a s. 11(1) warrant may search any person found in the place, and seize what they find, if the officer has reasonable grounds to believe the person has on them a controlled substance, precursor, property or thing named in the warrant.",
    "11(6)":
      "An officer executing a s. 11(1) warrant may also seize things not named in it that the officer believes on reasonable grounds are a controlled substance or precursor involved in an offence under the Act, something containing or concealing one, offence-related property, or evidence of an offence under the Act.",
    "11(7)":
      "A peace officer may search a place, search a person found there and seize things, as s. 11(1), (5) and (6) allow, without a warrant. This applies only if the grounds for getting a warrant exist and exigent (urgent) circumstances make it impracticable to get one.",
    "11(8)":
      "An officer executing a s. 11 warrant, searching a person under s. 11(5) or searching without a warrant under s. 11(7) may also seize anything the officer believes on reasonable grounds was obtained by or used in committing an offence, or will afford evidence of an offence.",
  },
  YCJA: {
    "146(2)":
      "A statement by a young person under 18 to a peace officer or other person in authority, made on arrest or detention or when that person has reasonable grounds to believe the young person committed an offence, can be used against the young person only if (a) it was voluntary; (b) beforehand, the person clearly explained, in language suited to the young person's age and understanding, that they need not make a statement, that it may be used as evidence against them, that they may consult counsel and a parent or other appropriate adult, and that any statement must be made in front of those people unless the young person wants otherwise; (c) the young person had a reasonable opportunity to consult counsel and a parent (or, failing one, an adult relative or another appropriate adult who is not a co-accused or under investigation for the same offence); and (d) if they consulted someone, they had a reasonable opportunity to make the statement in that person's presence.",
  },
};

// "CDSA s. 11(7)" gives { section: "11", subsection: "(7)" }; "s. 146(2)(b)"
// keeps only the subsection, "(2)". No subsection gives subsection "".
export function citedSubsection(citation) {
  const m = String(citation || "").match(
    /\b(?:s{1,2}\.|sections?)\s*(\d+(?:\.\d+)?)\s*(\(\d+(?:\.\d+)?\))?/i,
  );
  return m ? { section: m[1], subsection: m[2] || "" } : null;
}

export function subsectionSummary(act, section, subsection) {
  if (!subsection) return "";
  return SUBSECTION_SUMMARIES[act]?.[`${section}${subsection}`] || "";
}
