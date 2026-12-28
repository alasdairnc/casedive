import { describe, expect, it } from "vitest";

import { __testables } from "../../api/analyze.js";

const { correctAssaultParagraph, correctAggravatedLabel, fixCriminalCode } =
  __testables;

// The landing page's "Assault with injuries" example. The live answer cited
// s. 267(a), assault with a weapon, for a fist fight.
const BAR_FIGHT =
  "Two people got into a fight outside a bar. One person punched the other repeatedly, causing a broken nose and cheekbone fracture that required surgery.";

const item = (citation, summary = "Assault causing bodily harm.") => ({
  citation,
  title: "Assault",
  summary,
});

describe("correctAssaultParagraph", () => {
  it("cites s. 267(b) for an injury caused without a weapon", () => {
    const [fixed] = correctAssaultParagraph(
      [item("Criminal Code, s. 267(a)")],
      BAR_FIGHT,
    );
    expect(fixed.citation).toBe("Criminal Code, s. 267(b)");
  });

  it("leaves s. 267(a) when the scenario names a weapon", () => {
    const items = [item("s. 267(a)")];
    expect(
      correctAssaultParagraph(
        items,
        "He hit the victim with a beer bottle, causing a cut that needed stitches.",
      ),
    ).toEqual(items);
  });

  it("leaves s. 267(a) when the item itself describes a weapon", () => {
    const items = [item("s. 267(a)", "Assault while carrying a weapon.")];
    expect(correctAssaultParagraph(items, BAR_FIGHT)).toEqual(items);
  });

  it("leaves s. 267(a) when the scenario names no injury", () => {
    const items = [item("s. 267(a)")];
    expect(
      correctAssaultParagraph(items, "Two people shoved each other at a bar."),
    ).toEqual(items);
  });

  it("leaves choking cases alone, which are s. 267(c)", () => {
    const items = [item("s. 267(a)")];
    expect(
      correctAssaultParagraph(
        items,
        "He choked his partner until she passed out and was hospitalized.",
      ),
    ).toEqual(items);
  });

  it("changes nothing else", () => {
    const items = [item("s. 267(b)"), item("s. 268(1)"), item("s. 266")];
    expect(correctAssaultParagraph(items, BAR_FIGHT)).toEqual(items);
  });
});

describe("correctAggravatedLabel", () => {
  const mislabelled = {
    citation: "s. 268(1)(a)",
    summary: "Assault causing bodily harm — force that causes an injury (s. 268).",
    matched_section: "s. 268(1)(a): the broken nose is bodily harm",
  };

  it("cites s. 267(b) when a fist fight is labelled assault causing bodily harm", () => {
    expect(correctAggravatedLabel([mislabelled], BAR_FIGHT)).toEqual([
      {
        citation: "s. 267(b)",
        summary:
          "Assault causing bodily harm — force that causes an injury (s. 267(b)).",
        matched_section: "s. 267(b): the broken nose is bodily harm",
      },
    ]);
  });

  it("keeps one s. 267(b) card, the one that describes bodily harm", () => {
    const simple = item("s. 267(a)", "Assault — force without consent.");
    const fixed = fixCriminalCode(
      [simple, mislabelled, item("s. 34", "Self-defence.")],
      BAR_FIGHT,
    );
    expect(fixed.map((i) => i.citation)).toEqual(["s. 267(b)", "s. 34"]);
    expect(fixed[0].summary).toMatch(/^Assault causing bodily harm/);
  });

  it.each([
    "Aggravated assault — wounding, maiming or disfiguring someone.",
    "Aggravated assault — more serious than assault causing bodily harm.",
    "The more serious charge if the injury goes beyond assault causing bodily harm.",
    "Assault causing bodily harm — an assault that wounds or endangers life.",
    "",
  ])("leaves s. 268 when the item says: %s", (summary) => {
    const items = [{ citation: "s. 268(1)", summary }];
    expect(correctAggravatedLabel(items, BAR_FIGHT)).toEqual(items);
  });

  it.each([
    "He pulled a knife and stabbed the other man, who needed surgery.",
    "They kicked his head until he was in a coma and he nearly died.",
    "She was left with life-threatening injuries after the beating.",
    "The cut left him permanently disfigured.",
  ])("leaves s. 268 when the scenario is: %s", (scenario) => {
    expect(correctAggravatedLabel([mislabelled], scenario)).toEqual([
      mislabelled,
    ]);
  });

  it("never touches other sections", () => {
    const items = [item("s. 267(a)"), item("s. 266"), item("s. 2680")];
    expect(correctAggravatedLabel(items, BAR_FIGHT)).toEqual(items);
    expect(correctAggravatedLabel(undefined, BAR_FIGHT)).toBeUndefined();
  });
});
