import { describe, expect, it } from "vitest";
import {
  caseCitationText,
  citedParagraph,
  describeOffenceType,
  offenceDetails,
  penaltyNote,
  citationToCheck,
  sectionHeading,
  sectionHeadingLabel,
  splitPenalty,
  statuteCitationText,
} from "../../src/lib/statuteDetails.js";

describe("statute details on a result card", () => {
  it("explains the offence type and hides an unknown one", () => {
    expect(describeOffenceType("Hybrid")).toMatch(/^Hybrid: the prosecutor/);
    expect(describeOffenceType("N/A")).toBe("");
    expect(describeOffenceType(undefined)).toBe("");
  });

  it("gives each penalty its own line, but not inside brackets", () => {
    expect(
      splitPenalty("10 years if over $5,000; 2 years if less (s. 355)."),
    ).toEqual(["10 years if over $5,000", "2 years if less (s. 355)."]);
    expect(splitPenalty("5 years (first; second)")).toHaveLength(1);
    expect(splitPenalty("N/A")).toEqual([]);
    expect(
      splitPenalty("5 years indictable; summary conviction available"),
    ).toEqual([
      "5 years indictable",
      "Lower if it is treated as a summary offence",
    ]);
  });

  it("puts the property offences' limits in plainer words", () => {
    expect(
      splitPenalty(
        "10 years indictable, or summary conviction available, if the property is a testamentary instrument or worth more than $5,000",
      ),
    ).toEqual([
      "10 years (lower if it is treated as a summary offence) if the property is a testamentary instrument (such as a will) or worth more than $5,000",
    ]);
  });

  // The CDSA data has one entry for every schedule. Trafficking cocaine has no
  // summary option, so the card must not offer one.
  it("doesn't call a section hybrid when its penalty depends on the drug", () => {
    const { type, penalties } = offenceDetails({
      severity: "Hybrid",
      maxPenalty:
        "Varies by circumstances; up to life imprisonment; summary conviction available",
    });
    expect(type).toMatch(/^Depends on which drug/);
    expect(penalties).toEqual([
      "Up to life imprisonment for the most serious drugs. The limit is lower for some others.",
    ]);
    expect(JSON.stringify([type, penalties])).not.toMatch(/hybrid|summary/i);
    expect(offenceDetails()).toEqual({ type: "", penalties: [] });
  });

  it("reads the paragraph after a section number, and no other brackets", () => {
    expect(citedParagraph("s. 267(b)")).toEqual({
      section: "267",
      paragraph: "(b)",
    });
    expect(citedParagraph("CDSA, s. 5 (3)(a.1)")).toEqual({
      section: "5",
      paragraph: "(3)(a.1)",
    });
    expect(citedParagraph("section 83.01(1)")?.section).toBe("83.01");
    for (const citation of [
      "s. 267",
      "HRC (ON) s. 5",
      "Youth Criminal Justice Act, SC 2002, c 1 (YCJA), s. 38",
      undefined,
    ])
      expect(citedParagraph(citation)).toBeNull();
  });

  it("cites the Acts it knows and guesses at no others", () => {
    expect(statuteCitationText("s. 354(1)", "criminal_code")).toBe(
      "Criminal Code, RSC 1985, c C-46, s 354(1)",
    );
    expect(statuteCitationText("CDSA s. 5(2)", "civil_law")).toBe(
      "Controlled Drugs and Substances Act, SC 1996, c 19, s 5(2)",
    );
    // How the live site's model writes it.
    for (const cite of [
      "Controlled Drugs and Substances Act, SC 1996, c 19, s. 5(2)",
      "Controlled Drugs and Substances Act, S.C. 1996, c. 19, s. 5(2)",
      "Controlled Drugs and Substances Act (CDSA), s. 5(2)",
      "Controlled Drugs and Substances Act s. 5(2)",
    ]) {
      expect(statuteCitationText(cite, "civil_law")).toBe(
        "Controlled Drugs and Substances Act, SC 1996, c 19, s 5(2)",
      );
    }
    expect(statuteCitationText("s. 24(2)", "charter")).toMatch(
      /^Canadian Charter of Rights and Freedoms, s 24\(2\), Part I/,
    );
    expect(statuteCitationText("HTA s. 130", "civil_law")).toBe("");
    expect(statuteCitationText("ss. 8 and 9", "charter")).toBe("");
  });

  // "Trafficking in substance" is the heading of all of s. 5. Bare on a s. 5(2)
  // card it names the wrong offence.
  it("says which section a heading belongs to on a subsection's card", () => {
    expect(sectionHeadingLabel("CDSA s. 5(2)")).toBe("Section 5: ");
    expect(sectionHeadingLabel("s. 320.14(1)(a)")).toBe("Section 320.14: ");
    expect(sectionHeadingLabel("s. 8")).toBe("");
    // Charter headings are stored per subsection, so they already fit.
    expect(sectionHeadingLabel("s. 24(2)", "charter")).toBe("");
  });

  it("heads s. 4(3) as possession, not as the section's first topic", () => {
    const postcard = "Postcard a chattel, value";
    const possession = { label: "Section 4(3): ", title: "Possession" };
    for (const cited of ["s. 4(3)", "s. 4(3)(a)", "Criminal Code s. 4(3)"]) {
      expect(sectionHeading(cited, "criminal_code", postcard)).toEqual(possession);
    }
    expect(sectionHeading("s. 4(1)", "criminal_code", postcard)).toEqual({
      label: "Section 4: ",
      title: postcard,
    });
    // The CDSA has its own s. 4(3), on penalties.
    expect(
      sectionHeading("CDSA s. 4(3)", "civil_law", "Possession of substance"),
    ).toEqual({ label: "Section 4: ", title: "Possession of substance" });
  });

  // A maximum read as the expected sentence scares people for no reason.
  it("says the highest penalty isn't the usual sentence", () => {
    expect(penaltyNote("s. 267(b)", "criminal_code", "10 years indictable")).toMatch(
      /Not the usual sentence/,
    );
    expect(
      penaltyNote("s. 344(1)", "criminal_code", "Life imprisonment; minimum 4 years if firearm used"),
    ).toMatch(/between any minimum and this limit/);
    expect(penaltyNote("CDSA s. 5(2)", "civil_law", "Life imprisonment")).toMatch(
      /Not the usual sentence/,
    );
    expect(penaltyNote("s. 266", "criminal_code", "")).toBe("");
    expect(penaltyNote("s. 266", "criminal_code", "N/A")).toBe("");
  });

  // Life is the only sentence for murder, so "well below" would be wrong.
  it("says nothing about a lower sentence for murder or high treason", () => {
    for (const cite of ["s. 229(a)", "s. 231(2)", "s. 235(1)", "s. 47(1)", "Criminal Code s. 235"]) {
      expect(penaltyNote(cite, "criminal_code", "Life imprisonment")).toBe("");
    }
    // s. 236 is manslaughter: life is the limit, not the rule.
    expect(penaltyNote("s. 236(b)", "criminal_code", "Life imprisonment")).toMatch(
      /Not the usual sentence/,
    );
  });

  // s. 145 is headed for escapes; most cards for it are about breaking bail.
  it("heads ss. 145(2) to (5) by what each subsection is about", () => {
    const escape = "Escape and being at large without excuse";
    expect(sectionHeading("s. 145(4)", "criminal_code", escape)).toEqual({
      label: "Section 145(4): ",
      title: "Failure to comply with an undertaking",
    });
    expect(sectionHeading("s. 145(5)(a)", "criminal_code", escape)).toEqual({
      label: "Section 145(5): ",
      title: "Failure to comply with a release order",
    });
    expect(sectionHeading("s. 145(2)(b)", "criminal_code", escape).title).toBe(
      "Failure to attend court",
    );
    expect(sectionHeading("s. 145(3)", "criminal_code", escape).title).toBe(
      "Failure to appear on an appearance notice or summons",
    );
    // s. 145(1) really is the escape offence.
    expect(sectionHeading("s. 145(1)", "criminal_code", escape)).toEqual({
      label: "Section 145: ",
      title: escape,
    });
    expect(sectionHeading("s. 145", "criminal_code", escape)).toEqual({
      label: "",
      title: escape,
    });
  });

  it("names the Act when a section number could be the Charter's or the Code's", () => {
    expect(citationToCheck("charter", "s. 6(2)")).toBe("Charter s. 6(2)");
    expect(citationToCheck("charter", "section 7")).toBe("Charter section 7");
    expect(citationToCheck("charter", "Charter s. 7")).toBe("Charter s. 7");
    expect(citationToCheck("criminal_code", "s. 6")).toBe("Criminal Code s. 6");
    expect(citationToCheck("criminal_code", "s. 267(b)")).toBe("s. 267(b)");
  });

  it("builds a citation to copy", () => {
    expect(
      caseCitationText({ title: "R. v. Grant", citation: "2009 SCC 32" }),
    ).toBe("R v Grant, 2009 SCC 32");
    expect(
      caseCitationText({
        title: "R v Grant",
        citation: "R v Grant, 2009 SCC 32",
      }),
    ).toBe("R v Grant, 2009 SCC 32");
    expect(caseCitationText({ citation: "2009 SCC 32" })).toBe("2009 SCC 32");
  });
});
