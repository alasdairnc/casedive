// Strict gate on the six homepage example searches: every visitor tries these
// first. Each must show a best-fit case and nothing
// labelled wrong. Offline (corpus + heuristics, no model or CanLII call).
import { describe, expect, it } from "vitest";

import { EXAMPLE_SCENARIOS } from "../../src/lib/exampleScenarios.js";
import { MASTER_CASE_LAW_DB } from "../../src/lib/caselaw/index.js";
import { citationKey, runGoldEval } from "../../scripts/_retrievalGoldEval.js";
import { RETRIEVAL_HOMEPAGE_SET } from "./retrievalHomepageSet.js";

describe("homepage examples are labelled", () => {
  it("has one labelled entry per homepage example, with the same text", () => {
    expect(RETRIEVAL_HOMEPAGE_SET.map((s) => s.label)).toEqual(
      EXAMPLE_SCENARIOS.map((e) => e.label),
    );
    for (const example of EXAMPLE_SCENARIOS) {
      const entry = RETRIEVAL_HOMEPAGE_SET.find(
        (s) => s.label === example.label,
      );
      expect(
        entry.scenario,
        `${example.label}: relabel after editing the text`,
      ).toBe(example.text);
    }
  });

  it("labels only corpus cases, each in one tier", () => {
    const corpus = new Set(
      MASTER_CASE_LAW_DB.map((c) => citationKey(c.citation)),
    );
    for (const s of RETRIEVAL_HOMEPAGE_SET) {
      const all = [
        ...(s.relevant || []),
        ...(s.acceptable || []),
        ...(s.wrong || []),
      ];
      for (const c of all)
        expect(corpus.has(citationKey(c)), `${s.id}: ${c}`).toBe(true);
      expect(new Set(all.map(citationKey)).size, s.id).toBe(all.length);
      expect(
        (s.relevant || []).length,
        `${s.id} needs a best-fit case`,
      ).toBeGreaterThan(0);
    }
  });
});

describe("homepage examples show relevant case law", () => {
  it(
    "every example shows a best-fit case and nothing wrong",
    { timeout: 120_000 },
    async () => {
      const { results, fetchCalls } = await runGoldEval({
        scenarios: RETRIEVAL_HOMEPAGE_SET,
      });
      expect(fetchCalls).toBe(0);
      const bad = results
        .filter((r) => r.verdict !== "HIT")
        .map(
          (r) =>
            `${r.id}: ${r.verdict} (${r.returned.map((c) => c.title).join("; ") || "nothing"})`,
        );
      expect(bad).toEqual([]);
    },
  );
});
