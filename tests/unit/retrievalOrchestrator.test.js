import { describe, expect, it, vi } from "vitest";

import { runCaseLawRetrieval } from "../../api/_retrievalOrchestrator.js";

describe("runCaseLawRetrieval", () => {
  it("passes every input to the retrieve function and returns its result", async () => {
    const retrieveFn = vi.fn(async () => ({
      cases: [{ citation: "2016 SCC 27" }],
      meta: { reason: "verified_results" },
    }));

    const input = {
      scenario: "trial delay",
      filters: { lawTypes: { case_law: true } },
      aiSuggestions: [{ term: "delay" }],
      aiCaseLaw: [{ citation: "2016 SCC 27" }],
      landmarkMatches: [{ citation: "2017 SCC 31" }],
      criminalCode: [{ citation: "s. 348" }],
      civilLaw: [{ citation: "CDSA s. 5" }],
      apiKey: "test-key",
      maxResults: 7,
    };

    const result = await runCaseLawRetrieval({ ...input, retrieveFn });

    expect(retrieveFn).toHaveBeenCalledTimes(1);
    expect(retrieveFn).toHaveBeenCalledWith(input);
    expect(result.cases).toHaveLength(1);
    expect(result.meta.reason).toBe("verified_results");
  });

  it("throws timeout error with isTimeout=true when budget is exceeded", async () => {
    const retrieveFn = vi.fn(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ cases: [], meta: {} }), 20),
        ),
    );

    await expect(
      runCaseLawRetrieval({
        scenario: "test",
        filters: {},
        apiKey: "test-key",
        timeoutMs: 1,
        retrieveFn,
      }),
    ).rejects.toMatchObject({ message: "Retrieval timeout", isTimeout: true });
  });
});
