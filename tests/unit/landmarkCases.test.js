import { describe, expect, it } from "vitest";

import {
  LANDMARK_CASES,
  findLandmarkSeeds,
  findLandmarkSummary,
} from "../../src/lib/landmarkCases.js";
import { MASTER_CASE_LAW_DB } from "../../src/lib/caselaw/index.js";

describe("findLandmarkSeeds", () => {
  it("does not seed Oakes for generic Charter counsel scenarios", () => {
    const seeds = findLandmarkSeeds({
      scenario: "i was arrested and not told i could call a lawyer",
      terms: ["Charter section 10 right to counsel"],
      limit: 3,
    });

    const citations = seeds.map((s) => String(s.citation || ""));
    expect(citations.some((c) => c.includes("Oakes"))).toBe(false);
  });

  it("seeds Oakes when section 1 proportionality language appears", () => {
    const seeds = findLandmarkSeeds({
      scenario: "is this Charter limit saved by section 1 proportionality",
      terms: ["oakes test minimal impairment"],
      limit: 3,
    });

    const citations = seeds.map((s) => String(s.citation || ""));
    expect(citations.some((c) => c.includes("Oakes"))).toBe(true);
  });

  it("seeds Woods for right-to-counsel roadside scenarios", () => {
    const seeds = findLandmarkSeeds({
      scenario: "roadside stop and breath demand before speaking to lawyer",
      terms: ["right to counsel", "s. 10(b)", "breath demand"],
      limit: 3,
    });

    const citations = seeds.map((s) => String(s.citation || ""));
    expect(citations.some((c) => c.includes("Woods"))).toBe(true);
  });
});

describe("findLandmarkSummary", () => {
  it("returns all four fields for every curated landmark summary", () => {
    for (const item of LANDMARK_CASES.filter((c) => c.structuredSummary)) {
      const summary = findLandmarkSummary(item.citation);
      expect(summary, item.citation).not.toBeNull();
      for (const field of ["facts", "held", "ratio", "significance"]) {
        expect(summary[field], `${item.citation} ${field}`).toMatch(/\S/);
      }
    }
  });

  it("takes facts and ratio from the caselaw/ entry, so there is one copy", () => {
    const corpus = MASTER_CASE_LAW_DB.find((c) => c.citation === "2005 SCC 42");
    const summary = findLandmarkSummary("R. v. Woods, 2005 SCC 42");
    expect(summary.facts).toBe(corpus.facts);
    expect(summary.ratio).toBe(corpus.ratio);
    for (const item of LANDMARK_CASES) {
      const short = item.citation.split(", ").pop();
      if (MASTER_CASE_LAW_DB.some((c) => c.citation === short)) {
        expect(item.structuredSummary?.facts, item.citation).toBeUndefined();
        expect(item.structuredSummary?.ratio, item.citation).toBeUndefined();
      }
    }
  });

  it("R. v. Woods says the Crown lost because the sample was not given forthwith", () => {
    const summary = findLandmarkSummary("R. v. Woods, 2005 SCC 42");
    expect(summary.held).toMatch(/acquittal stands/);
    expect(summary.held).toMatch(/forthwith/);
  });

  it("R. v. Grant says the firearm was admitted, not excluded", () => {
    const summary = findLandmarkSummary("R v Grant, 2009 SCC 32");
    expect(summary.held).toMatch(/firearm was admitted/);
    expect(summary.held).not.toMatch(/excluded/);
  });
});
