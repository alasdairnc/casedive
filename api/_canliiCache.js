// api/_canliiCache.js
// Redis-backed cache around CanLII citation verification (lookupCase).
//
// Why: each /api/analyze request looks up to 10 citations on CanLII (the
// model's, plus open-search hits when that flag is on), in the pass after the
// model call; the pre-model pass only matches the local corpus. lookupCase() is the only CanLII network
// call in the retrieval path, and the same citations recur across users, so
// this wrapper caches the verdict.
//
// Zero behavior change: on any miss / null Redis / timeout it falls straight
// through to lookupCase(). Only the two statuses that cost a network round-trip
// (verified, not_found) are cached; transient errors are never cached.
//
// Redis lives in the api/ layer only — src/lib/canlii.js is imported by the
// frontend and must stay client-safe.

import { lookupCase } from "../src/lib/canlii.js";
import { redis } from "./_rateLimit.js";
import { withRedisTimeout } from "./_redisTimeout.js";
import { API_REDIS_TIMEOUT_MS } from "./_constants.js";

const CACHE_PREFIX = "canlii:verify:v1:";
const TTL_VERIFIED_S = 60 * 60 * 24 * 7; // 7d — verified corpus facts are stable
const TTL_NOT_FOUND_S = 60 * 60 * 24; // 24h — softer signal (404 + partiesMatch heuristic)

// Only statuses that cost a network round-trip and are stable facts about
// CanLII's corpus. `error`/`unverified`/`unparseable`/`unknown_court` are either
// transient or return before the fetch — caching them would poison results or
// save nothing.
const CACHEABLE = new Set(["verified", "not_found"]);

// Parties-INCLUSIVE key. lookupCase's verdict depends on the parties (partiesMatch),
// so two citations sharing a neutral cite but differing in parties
// (R v Smith, 2020 ONCA 123 vs R v Jones, 2020 ONCA 123) must NOT collide.
// Do not reuse buildCitationIdentityKey — it drops parties for numbered cites.
function verifyCacheKey(citation) {
  return (
    CACHE_PREFIX +
    String(citation || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
  );
}

function ttlForStatus(status) {
  return status === "verified" ? TTL_VERIFIED_S : TTL_NOT_FOUND_S;
}

// Stores a verdict without making the caller wait or fail.
function storeVerdict(key, result) {
  withRedisTimeout(
    redis.setex(key, ttlForStatus(result.status), JSON.stringify(result)),
    API_REDIS_TIMEOUT_MS,
  ).catch(() => {});
}

/**
 * The cached "verified" verdicts for these citations, read in one round trip.
 * api/verify.js checks the cases api/analyze.js looked up seconds earlier, so
 * most are here. Only "verified" is shared: verify.js words a miss differently
 * for old cases (isReliable404), and the cache doesn't say which kind it was.
 *
 * @param {string[]} citations
 * @returns {Promise<Map<string, {status: string, url: string, searchUrl: string, title: string}>>}
 */
export async function cachedVerifiedCases(citations) {
  const found = new Map();
  if (!redis || citations.length === 0) return found;
  const hits = await withRedisTimeout(
    redis.mget(...citations.map(verifyCacheKey)),
    API_REDIS_TIMEOUT_MS,
  ).catch(() => null);
  citations.forEach((citation, i) => {
    try {
      const raw = hits?.[i];
      const hit = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (hit?.status === "verified") found.set(citation, hit);
    } catch {
      // Unreadable entry: look the case up as usual.
    }
  });
  return found;
}

/** Keep a verified verdict that api/verify.js looked up itself. */
export function rememberVerifiedCase(citation, result) {
  if (redis && result.status === "verified") {
    storeVerdict(verifyCacheKey(citation), result);
  }
}

/**
 * Verify a citation through the CanLII lookup pipeline, reading/writing a Redis
 * cache for stable verdicts. Falls back to a direct lookupCase() call on any
 * cache miss, Redis absence, or timeout.
 *
 * @param {string} citation
 * @param {string} apiKey
 * @returns {Promise<{status: string, url?: string, searchUrl?: string, title?: string}>}
 */
export async function cachedLookupCase(citation, apiKey) {
  const key = verifyCacheKey(citation);

  if (redis) {
    const hit = await withRedisTimeout(
      redis.get(key),
      API_REDIS_TIMEOUT_MS,
    ).catch(() => null);
    if (hit) {
      return typeof hit === "string" ? JSON.parse(hit) : hit;
    }
  }

  const result = await lookupCase(citation, apiKey);

  if (redis && CACHEABLE.has(result.status)) {
    storeVerdict(key, result);
  }

  return result;
}
