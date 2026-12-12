import { describe, expect, it } from "vitest";

import { corpusForScenario } from "../../api/_caseLawRetrieval.js";

const titles = (scenario) => corpusForScenario(scenario).map((c) => c.title);

describe("digital-privacy cases need the technology in the scenario", () => {
  it("keeps ISP, phone, text and computer cases out of a car search", () => {
    const t = titles(
      "Police conducted a warrantless search of the vehicle and found cocaine.",
    );
    for (const name of [
      "R. v. Spencer",
      "R. v. Fearon",
      "R. v. Marakah",
      "R. v. Vu",
    ]) {
      expect(t).not.toContain(name);
    }
    expect(t).toContain("R. v. Grant");
  });

  it("offers each one when its technology is named", () => {
    expect(titles("Police searched my phone after arresting me.")).toEqual(
      expect.arrayContaining(["R. v. Fearon", "R. v. Marakah"]),
    );
    expect(
      titles("They got my name from my internet provider without a warrant."),
    ).toContain("R. v. Spencer");
    expect(titles("Officers searched my laptop at home.")).toContain(
      "R. v. Vu",
    );
  });

  it("matches whole words only", () => {
    // "isp" inside "crisp" or "text" inside "context" must not count.
    const t = titles("In this context the crisp packet was stolen.");
    expect(t).not.toContain("R. v. Spencer");
    expect(t).not.toContain("R. v. Marakah");
  });
});
