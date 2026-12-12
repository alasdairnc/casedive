// api/_rateLimit.js — Fixed-window rate limiter for Vercel serverless
//
// Uses atomic Redis counters in production.
// Falls back to in-memory state only in local development or via explicit opt-in.

import { Redis } from "@upstash/redis";
import { RATE_LIMIT_REDIS_TIMEOUT_MS } from "./_constants.js";
import { withRedisTimeout } from "./_redisTimeout.js";

const MAX_REQUESTS = 5;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const REDIS_TIMEOUT_MS = RATE_LIMIT_REDIS_TIMEOUT_MS;
// Token-gated internal dashboard. Auto-refresh polls every 30s (120/h) and
// triage POSTs share the budget, so 100/h returned 429s mid-session.
const RETRIEVAL_HEALTH_MAX_REQUESTS = 600;
const BACKEND_UNAVAILABLE_RETRY_AFTER_SECONDS = 60;

export let redis = null;

// Support both direct Upstash env vars and Vercel KV integration env vars.
const redisUrl =
  process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

// Initialize Redis client only if credentials are provided
if (redisUrl && redisToken) {
  redis = new Redis({
    url: redisUrl,
    token: redisToken,
  });
}

// Fallback in-memory store for development
const store = new Map();

function getLimitForEndpoint(endpoint) {
  return endpoint === "retrieval-health"
    ? RETRIEVAL_HEALTH_MAX_REQUESTS
    : MAX_REQUESTS;
}

function shouldAllowInMemoryFallback() {
  if (process.env.ALLOW_IN_MEMORY_RATE_LIMIT_FALLBACK === "1") return true;
  return process.env.VERCEL_ENV !== "production";
}

function buildKey(endpoint, ip, bucketId) {
  const prefix = endpoint ? `rl:${endpoint}` : "rl";
  return `${prefix}:${ip ?? "unknown"}:${bucketId}`;
}

function buildWindowResult({ allowed, count, limit, resetAt, reason = null }) {
  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - count),
    resetAt,
    reason,
  };
}

function markBackendUnavailable(limit) {
  const resetAt = new Date(
    Date.now() + BACKEND_UNAVAILABLE_RETRY_AFTER_SECONDS * 1000,
  ).toISOString();
  return {
    allowed: false,
    limit,
    remaining: 0,
    resetAt,
    reason: "backend_unavailable",
    retryAfterSeconds: BACKEND_UNAVAILABLE_RETRY_AFTER_SECONDS,
  };
}

function updateInMemoryCounter(key, bucketId) {
  const current = store.get(key);
  if (!current || current.bucketId !== bucketId) {
    const next = { bucketId, count: 1 };
    store.set(key, next);
    return next.count;
  }

  current.count += 1;
  store.set(key, current);
  return current.count;
}

/**
 * Check whether the given identity is within the rate limit.
 * @param {string|null} ip — identity bucket key (a client IP, or a `user:<id>`
 *   string for authenticated requests). getClientIp() guarantees real IPs can
 *   never collide with the `user:` namespace.
 * @param {string} [endpoint] — optional endpoint name for per-route buckets
 * @param {{ limit?: number }} [options] — optional per-call limit override
 *   (e.g. a higher quota for a paid plan). Falls back to the endpoint default.
 * @returns {{ allowed: boolean, remaining: number, resetAt?: string, limit: number, reason?: string }}
 */
export async function checkRateLimit(ip, endpoint, options = {}) {
  const now = Date.now();
  const maxRequests =
    Number.isFinite(options.limit) && options.limit > 0
      ? options.limit
      : getLimitForEndpoint(endpoint);
  const bucketId = Math.floor(now / WINDOW_MS);
  const key = buildKey(endpoint, ip, bucketId);
  const resetAt = new Date((bucketId + 1) * WINDOW_MS).toISOString();

  if (redis) {
    try {
      // Use atomic INCR+EXPIRE for fixed window
      // Set expiry only if key is new (INCR returns 1)
      const currentCount = await withRedisTimeout(
        redis.incr(key),
        REDIS_TIMEOUT_MS,
      );
      if (!Number.isFinite(currentCount) || currentCount <= 0) {
        throw new Error("Invalid Redis counter value");
      }
      if (currentCount === 1) {
        // Set expiry for the window
        await withRedisTimeout(
          redis.expire(key, Math.ceil(WINDOW_MS / 1000) + 5),
          REDIS_TIMEOUT_MS,
        );
      }
      return buildWindowResult({
        allowed: currentCount <= maxRequests,
        count: currentCount,
        limit: maxRequests,
        resetAt,
      });
    } catch (err) {
      console.error("Redis rate limit check failed:", err.message);
      if (!shouldAllowInMemoryFallback()) {
        return markBackendUnavailable(maxRequests);
      }
    }
  }

  // Fallback: in-memory store (development or Redis unavailable)
  const currentCount = updateInMemoryCounter(key, bucketId);

  // Prune old entries to avoid unbounded memory growth
  if (store.size > 500) {
    for (const [storeKey, value] of store) {
      if (!value || value.bucketId !== bucketId) {
        store.delete(storeKey);
      }
    }
    if (store.size > 500) {
      const targetSize = 430;
      const excess = store.size - targetSize;
      if (excess > 0) {
        const oldestKeys = Array.from(store.keys()).slice(0, excess);
        for (const staleKey of oldestKeys) {
          store.delete(staleKey);
        }
      }
    }
  }

  return buildWindowResult({
    allowed: currentCount <= maxRequests,
    count: currentCount,
    limit: maxRequests,
    resetAt,
  });
}

/**
 * Build standard rate limit response headers.
 * @param {{ remaining: number, resetAt?: string }} result
 */
export function rateLimitHeaders(result) {
  const headers = {
    "X-RateLimit-Limit": String(result.limit ?? MAX_REQUESTS),
    "X-RateLimit-Remaining": String(result.remaining ?? 0),
  };
  if (result.resetAt) {
    const resetEpoch = Math.ceil(new Date(result.resetAt).getTime() / 1000);
    headers["X-RateLimit-Reset"] = String(resetEpoch);
    headers["Retry-After"] = String(
      result.reason === "backend_unavailable"
        ? (result.retryAfterSeconds ?? BACKEND_UNAVAILABLE_RETRY_AFTER_SECONDS)
        : Math.max(0, resetEpoch - Math.ceil(Date.now() / 1000)),
    );
  }
  return headers;
}

// Cloudflare's published edge ranges (cloudflare.com/ips, read 2026-12-12).
// casedive.ca is proxied through Cloudflare, so x-vercel-forwarded-for holds a
// Cloudflare edge address shared by many visitors, not the visitor's own.
const CLOUDFLARE_IPV4_CIDRS = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
];
const CLOUDFLARE_IPV6_CIDRS = [
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
];

const IPV4_SHAPE = /^(\d{1,3}\.){3}\d{1,3}$/;
const IP_SHAPE = /^(\d{1,3}\.){3}\d{1,3}$|^[a-fA-F0-9:]+$/;

function ipv4ToInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !(n >= 0 && n <= 255))) {
    return null;
  }
  return (
    ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]
  );
}

function ipv6ToBigInt(ip) {
  const halves = ip.toLowerCase().split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const groups = [...head, ...Array(missing).fill("0"), ...tail];
  let value = 0n;
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    value = (value << 16n) + BigInt(parseInt(group, 16));
  }
  return value;
}

function inCidr(ip, cidr) {
  const [base, bitsText] = cidr.split("/");
  const bits = Number(bitsText);
  if (IPV4_SHAPE.test(ip)) {
    if (!IPV4_SHAPE.test(base)) return false;
    const a = ipv4ToInt(ip);
    const b = ipv4ToInt(base);
    if (a === null || b === null) return false;
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (a & mask) >>> 0 === (b & mask) >>> 0;
  }
  if (IPV4_SHAPE.test(base)) return false;
  const a = ipv6ToBigInt(ip);
  const b = ipv6ToBigInt(base);
  if (a === null || b === null) return false;
  const shift = BigInt(128 - bits);
  return a >> shift === b >> shift;
}

export function isCloudflareIp(ip) {
  if (typeof ip !== "string" || !IP_SHAPE.test(ip)) return false;
  const list = IPV4_SHAPE.test(ip)
    ? CLOUDFLARE_IPV4_CIDRS
    : CLOUDFLARE_IPV6_CIDRS;
  return list.some((cidr) => inCidr(ip, cidr));
}

// Resolve the client IP used as the rate-limit bucket key.
//
// Security: only trust headers that the client cannot forge through the
// Cloudflare → Vercel proxy chain:
//   1. x-vercel-forwarded-for — set by Vercel edge, not passable by clients
//   2. req.socket.remoteAddress — kernel-level TCP source address
//   3. cf-connecting-ip — ONLY when the hop above is a Cloudflare edge
//      address. Cloudflare overwrites that header with the visitor's IP, so
//      it can't be forged through Cloudflare; a request sent straight to the
//      Vercel URL doesn't come from a Cloudflare address, so its header is
//      ignored.
// x-real-ip and x-forwarded-for are NOT trusted: Cloudflare does not strip
// client-sent X-Real-IP, so a client can mint unlimited fresh rate-limit
// buckets by rotating that header (confirmed in black-box audit 2026-06).
// The resolved value is validated as an IP shape; malformed values collapse
// to the shared "unknown" bucket rather than minting a fresh one per request.
export function getClientIp(req) {
  const headers = req.headers || {};
  const firstHop = (value) =>
    typeof value === "string" ? value.split(",")[0]?.trim() : null;

  const hop =
    firstHop(headers["x-vercel-forwarded-for"]) || req.socket?.remoteAddress;

  if (isCloudflareIp(hop)) {
    const visitor = firstHop(headers["cf-connecting-ip"]);
    if (typeof visitor === "string" && IP_SHAPE.test(visitor)) return visitor;
  }

  // Basic validation: must look like an IPv4 or IPv6 address
  if (typeof hop === "string" && IP_SHAPE.test(hop)) {
    return hop;
  }
  return "unknown";
}
