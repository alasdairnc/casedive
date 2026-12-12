import { describe, expect, it } from "vitest";

import { corpusForScenario } from "../../api/_caseLawRetrieval.js";

const titles = (scenario) => corpusForScenario(scenario).map((c) => c.title);

describe("specialised cases need their subject in the scenario", () => {
  it("keeps Aboriginal title and treaty cases out of an ordinary roadside stop", () => {
    const t = titles(
      "I was pulled over at a RIDE checkpoint and asked to provide a breath sample. What are my rights?",
    );
    expect(t).not.toContain("Calder v. British Columbia (AG)");
    expect(t).not.toContain("R. v. Sparrow");
    expect(t).toContain("R. v. Woods");
  });

  it("offers them when the scenario is about Indigenous rights", () => {
    const t = titles(
      "I'm a member of a First Nation and was charged for fishing on our traditional territory.",
    );
    expect(t).toContain("R. v. Sparrow");
  });

  it("keeps theft-of-information cases out of a plain theft charge", () => {
    const t = titles(
      "My trial for a theft charge is taking over two years to get to court. Can the charge be stayed?",
    );
    expect(t).not.toContain("R. v. Stewart");
    expect(t).not.toContain("R. v. McLaughlin");
    expect(t).toContain("R. v. Jordan");
  });

  it("offers them when the scenario is about copying data", () => {
    expect(
      titles(
        "He copied confidential customer information from the company's computer.",
      ),
    ).toEqual(expect.arrayContaining(["R. v. Stewart", "R. v. McLaughlin"]));
  });
});
