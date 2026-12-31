// The /api/analyze result cache (key, what may be cached) and the meta fields
// every response carries.

import { createHash } from "crypto";
import { ANALYZE_CACHE_TTL_SECONDS } from "./_constants.js";
import { isCaseFinderEnabled } from "./_caseFinder.js";
import { isStatuteGroundingEnabled } from "./_statuteGrounding.js";
import { isFullTextRankingEnabled } from "./_corpusRanker.js";

export const CACHE_TTL_S = ANALYZE_CACHE_TTL_SECONDS;

// True when the case law in a result is missing or short because of an outage
// or missing config, not because of the scenario: retrieval timed out or threw,
// there is no CanLII key, or a source failed fast and its cases were dropped.
// Such a result is never cached, and an old cached copy is treated as a miss;
// cached, it showed "no case law" for that scenario for the whole cache TTL.
export function hasDegradedCaseLaw(result) {
  const caseLawMeta = result?.meta?.case_law;
  if (!caseLawMeta || typeof caseLawMeta !== "object") return false;
  const retrieval =
    caseLawMeta.retrieval && typeof caseLawMeta.retrieval === "object"
      ? caseLawMeta.retrieval
      : null;
  return (
    caseLawMeta.source === "retrieval_error" ||
    caseLawMeta.reason === "missing_api_key" ||
    Number(retrieval?.upstreamErrors) > 0 ||
    // Cached before upstreamErrors existed: it can't say whether a lookup
    // failed fast, so one that made lookups runs again. Dead once a full cache
    // TTL has passed since this shipped.
    (retrieval !== null &&
      !("upstreamErrors" in retrieval) &&
      Number(retrieval.verificationCalls) > 0)
  );
}

export function cacheKey(scenario, filters) {
  // Flag-on results carry statute grounding (g), full-text case ranking (f),
  // open case-law search (o) or the case finder (c); keep each out of other
  // users' cache. All off is plain "v12". Each bump retires results that would
  // otherwise show for up to 7 days. v8 (Dec 2026): written before case reasons
  // and charge order. v9 (Dec 2026): left out or misstated liability for helping
  // or encouraging (s. 21). v10 (Dec 2026): called a broken bone alone aggravated
  // assault (s. 268). v11 (Dec 2026): left out shared plans (s. 21(2)) and helping
  // by failing to act. v12 (Dec 2026): could call a threat with a knife aggravated
  // assault and cap robbery at 14 years. c2 (Dec 2026): finder results that could
  // hold an off-topic case the writer named. c3 (Dec 2026): could show a police case
  // when a school or business acted. c4 (Dec 2026): a case's reason could mention
  // "the list" it was given, or give a case the visitor's own facts. c5 (Dec
  // 2026): could show a party case (R v Briscoe) when nobody else took part, an
  // outside case (R v Steele) for a bare report of a crime, and missed a listed
  // case the writer named without its accents (R v Théroux). g2 (Dec
  // 2026): a CDSA or YCJA subsection card could show its section's first
  // subsection instead (s. 11(7) showed the s. 11(1) warrant rules).
  const flags =
    (isStatuteGroundingEnabled() ? "g2" : "") +
    (isFullTextRankingEnabled() ? "f" : "") +
    (isCaseFinderEnabled() ? "c5" : "");
  return (
    `cache:analyze:v12${flags}:` +
    createHash("sha256")
      .update(scenario + JSON.stringify(filters))
      .digest("hex")
  );
}

export function ensureMetaContainer(result) {
  if (
    !result.meta ||
    typeof result.meta !== "object" ||
    Array.isArray(result.meta)
  ) {
    result.meta = {};
  }
  return result.meta;
}

export function withRequestId(result, requestId) {
  const base =
    result && typeof result === "object" && !Array.isArray(result)
      ? result
      : {};
  const meta =
    base.meta && typeof base.meta === "object" && !Array.isArray(base.meta)
      ? base.meta
      : {};

  return {
    ...base,
    meta: {
      ...meta,
      requestId,
    },
  };
}
