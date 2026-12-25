import { describe, expect, it } from "vitest";

import { __testables } from "../../api/_caseLawRetrieval.js";
import { normalizeFilters } from "../../api/_filters.js";
import { jurisdictions } from "../../src/lib/constants.js";

const { JURISDICTION_DB_IDS, scoreCandidateForScenario } = __testables;
const values = jurisdictions.map((j) => j.value);

describe("jurisdiction filter", () => {
  it.each(values)("keeps the dropdown choice %s", (jurisdiction) => {
    expect(normalizeFilters({ jurisdiction }).jurisdiction).toBe(jurisdiction);
  });

  it("turns an unknown jurisdiction into all", () => {
    expect(normalizeFilters({ jurisdiction: "Atlantis" }).jurisdiction).toBe(
      "all",
    );
  });

  it("has a retrieval entry for every dropdown jurisdiction", () => {
    expect(Object.keys(JURISDICTION_DB_IDS).sort()).toEqual(
      values.filter((v) => v !== "all").sort(),
    );
  });

  // Fake citations: only the court code matters here.
  const reasonsFor = (citation, filters) =>
    scoreCandidateForScenario({
      candidate: { citation, title: "R v Example", year: "2015" },
      scenarioTokens: ["theft"],
      issue: { primary: "theft", allowed: new Set() },
      filters: normalizeFilters(filters),
    }).retrievalReasons;

  it.each([
    ["2015 YKCA 1", "Yukon", "appeal"],
    ["2015 YKSC 1", "Yukon", "superior"],
    ["2015 NUCJ 1", "Nunavut", "superior"],
  ])("ranks %s up for %s and %s", (citation, jurisdiction, courtLevel) => {
    const reasons = reasonsFor(citation, { jurisdiction, courtLevel });
    expect(reasons).toContain(`jurisdiction:${jurisdiction}`);
    expect(reasons).toContain(`court_level:${courtLevel}`);
  });

  it("does not rank another court up for a territory", () => {
    const jurisdiction = "Northwest Territories";
    expect(reasonsFor("2015 BCCA 1", { jurisdiction })).not.toContain(
      `jurisdiction:${jurisdiction}`,
    );
  });
});
