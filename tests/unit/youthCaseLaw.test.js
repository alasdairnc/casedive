import { afterEach, describe, expect, it, vi } from "vitest";

import { __testables } from "../../api/analyze.js";
import {
  corpusForScenario,
  isYouthScenario,
  retrieveVerifiedCaseLaw,
} from "../../api/_caseLawRetrieval.js";
import { normalizeFilters } from "../../api/_filters.js";

// The landing page's "Youth offender" example chip. Its only case used to be
// R v Wright, an adult sentencing appeal.
const YOUTH_EXAMPLE =
  "A 17-year-old was apprehended shoplifting $800 in clothing from a retail store. It is a first offence with no prior record.";

async function shownTitles(scenario) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })),
  );
  const { cases } = await retrieveVerifiedCaseLaw({
    scenario,
    filters: normalizeFilters({}),
    landmarkMatches: __testables.matchLandmarkCases(scenario),
    apiKey: "offline",
    maxResults: 10,
  });
  return __testables
    .selectTopRetrievedCases(scenario, cases, 3)
    .map((c) => c.title);
}

const youthOnlyTitles = (corpus) =>
  corpus.filter((c) => c.youthOnly).map((c) => c.title);

describe("youth case law", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("offers YCJA cases only to a young person's scenario", () => {
    expect(youthOnlyTitles(corpusForScenario(YOUTH_EXAMPLE))).toHaveLength(2);
    expect(
      youthOnlyTitles(
        corpusForScenario(
          "An adult was caught shoplifting $200 of groceries, first offence.",
        ),
      ),
    ).toHaveLength(0);
  });

  it("treats an adult harming a youth as not a youth scenario", () => {
    const scenario =
      "A 35-year-old man punched a 15-year-old boy outside a school, breaking his jaw.";
    expect(isYouthScenario(scenario)).toBe(false);
    expect(youthOnlyTitles(corpusForScenario(scenario))).toHaveLength(0);
  });

  it("ignores ages that belong to things, not people", () => {
    expect(
      isYouthScenario(
        "My 15-year-old car was keyed in a parking lot and I know who did it.",
      ),
    ).toBe(false);
  });

  it("shows YCJA cases for the homepage youth example, end to end", async () => {
    const titles = await shownTitles(YOUTH_EXAMPLE);
    expect(titles).toContain("R. v. B.W.P.; R. v. B.V.N.");
    expect(titles).toContain("R. v. C.D.; R. v. C.D.K.");
  });

  it("keeps YCJA cases out of an adult theft result", async () => {
    const titles = await shownTitles(
      "An adult was caught shoplifting $200 of groceries, first offence.",
    );
    expect(titles).not.toContain("R. v. B.W.P.; R. v. B.V.N.");
    expect(titles).not.toContain("R. v. C.D.; R. v. C.D.K.");
  });
});
