import { describe, expect, it } from "vitest";

import { __testables } from "../../api/analyze.js";

const { correctAssaultParagraph } = __testables;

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
