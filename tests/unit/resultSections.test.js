import { describe, expect, it } from "vitest";
import { orderedSections } from "../../src/lib/resultSections.js";

const first = (criminal, civil) =>
  orderedSections({
    criminal_code: criminal.map((citation) => ({ citation })),
    civil_law: civil.map((citation) => ({ citation })),
  })[0].key;

describe("orderedSections", () => {
  // casedive.ca put s. 354 (the cash) above the trafficking charge.
  it("puts a drug charge above the side charges that come with it", () => {
    const full = "Controlled Drugs and Substances Act, SC 1996, c 19, s. 5(2)";
    expect(first(["s. 354(1)(a)"], [full])).toBe("civil_law");
    expect(first(["s. 145(5)", "s. 462.31"], ["CDSA s. 5(1)"])).toBe(
      "civil_law",
    );
    expect(first([], ["CDSA s. 4(1)"])).toBe("civil_law");
  });

  it("keeps the Criminal Code first when it may hold the main charge", () => {
    expect(first(["s. 344(1)"], ["CDSA s. 4(1)"])).toBe("criminal_code");
    expect(first(["s. 354(1)", "s. 95(1)"], ["CDSA s. 5(2)"])).toBe(
      "criminal_code",
    );
    expect(first(["s. 354(1)"], ["CDSA s. 55"])).toBe("criminal_code");
    expect(
      first(["s. 354(1)"], ["Highway Traffic Act, RSO 1990, c H.8, s. 5"]),
    ).toBe("criminal_code");
  });

  it("puts the group with the charge someone named first", () => {
    const item = (citation, charge_status) => ({ citation, charge_status });
    const lead = (criminal_code, civil_law) =>
      orderedSections({ criminal_code, civil_law })[0].key;
    expect(
      lead([item("s. 354(1)", "charged")], [item("CDSA s. 5(2)", "possible")]),
    ).toBe("criminal_code");
    expect(
      lead([item("s. 88(1)", "possible")], [item("CDSA s. 4(1)", "charged")]),
    ).toBe("civil_law");
  });

  it("copes with missing groups", () => {
    expect(orderedSections({}).map((s) => s.key)).toEqual([
      "criminal_code",
      "civil_law",
      "case_law",
      "charter",
    ]);
    expect(orderedSections(null)).toHaveLength(4);
  });
});
