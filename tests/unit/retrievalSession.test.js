// Failures from past work sessions, run through retrieval offline (corpus and
// heuristics, no model or CanLII call). Known failures are marked in the set
// and stay visible in `npm run eval:retrieval-gold`.
import { describe, expect, it } from "vitest";

import { MASTER_CASE_LAW_DB } from "../../src/lib/caselaw/index.js";
import {
  citationKey,
  runSessionEval,
  sessionStatus,
} from "../../scripts/_retrievalGoldEval.js";
import { OUTSIDE_LABELS, OUTSIDE_SET } from "./caseFinderSet.js";
import {
  RETRIEVAL_SESSION_PATTERNS,
  RETRIEVAL_SESSION_SET,
} from "./retrievalSessionSet.js";

describe("session set labels", () => {
  const corpus = new Set(
    MASTER_CASE_LAW_DB.map((c) => citationKey(c.citation)),
  );
  // Real cases CaseDive does not hold, already labelled for the case finder.
  const outside = new Set(
    [
      ...Object.values(OUTSIDE_LABELS).flat(),
      ...OUTSIDE_SET.flatMap((s) => s.relevant),
    ].map(citationKey),
  );

  it("uses unique ids and covers every pattern", () => {
    const ids = RETRIEVAL_SESSION_SET.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(RETRIEVAL_SESSION_SET.map((s) => s.pattern))).toEqual(
      new Set(Object.keys(RETRIEVAL_SESSION_PATTERNS)),
    );
  });

  it("cites only cases already in the repo, each in one tier", () => {
    for (const s of RETRIEVAL_SESSION_SET) {
      const held = ["relevant", "acceptable", "wrong"].flatMap(
        (tier) => s[tier] || [],
      );
      for (const c of held)
        expect(corpus.has(citationKey(c)), `${s.id}: ${c}`).toBe(true);
      for (const c of s.outsideCorpus || []) {
        expect(outside.has(citationKey(c)), `${s.id}: ${c}`).toBe(true);
        expect(
          corpus.has(citationKey(c)),
          `${s.id}: ${c} is in the corpus now, so label it relevant`,
        ).toBe(false);
      }
      const all = [...held, ...(s.outsideCorpus || [])].map(citationKey);
      expect(new Set(all).size, s.id).toBe(all.length);
    }
  });

  it("says why each known failure fails", () => {
    for (const s of RETRIEVAL_SESSION_SET.filter((x) => x.knownFailure)) {
      expect(["MISS", "WRONG", "REVIEW"], s.id).toContain(
        s.knownFailure.verdict,
      );
      expect(s.knownFailure.why.length, s.id).toBeGreaterThan(20);
    }
  });
});

describe("sessionStatus", () => {
  const marked = { knownFailure: { verdict: "MISS", why: "x" } };

  it("fails an unmarked miss and passes a right answer", () => {
    expect(sessionStatus({}, { verdict: "HIT" })).toBe("PASS");
    expect(sessionStatus({}, { verdict: "OK_EMPTY" })).toBe("PASS");
    expect(sessionStatus({}, { verdict: "MISS" })).toBe("FAIL");
    expect(sessionStatus({}, { verdict: "REVIEW" })).toBe("FAIL");
  });

  it("does not let a mark hide a fix or a worse failure", () => {
    expect(sessionStatus(marked, { verdict: "MISS" })).toBe("KNOWN");
    expect(sessionStatus(marked, { verdict: "HIT" })).toBe("FIXED");
    expect(sessionStatus(marked, { verdict: "WRONG" })).toBe("FAIL");
  });
});

describe("session failures (offline)", () => {
  it("fails only where marked", { timeout: 180_000 }, async () => {
    const { rows, fetchCalls } = await runSessionEval(RETRIEVAL_SESSION_SET);
    const list = (status) =>
      rows
        .filter((r) => r.status === status)
        .map((r) => {
          const titles = r.returned.map((c) => c.title).join("; ");
          return `${r.id}: ${r.verdict} (${titles || "nothing shown"})`;
        });

    expect(fetchCalls).toBe(0);
    expect(list("FAIL"), "new or different failures").toEqual([]);
    expect(list("FIXED"), "passing now: remove their knownFailure").toEqual([]);
  });
});
