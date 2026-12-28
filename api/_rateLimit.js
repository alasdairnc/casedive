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
 * @param {string|null} ip — identity bucket key (from getClientIp(), or a `user:<id>`
 *   string for authenticated requests). getClientIp() guarantees real IPs can
 *   never collide with the `user:` namespace.
 * @param {string} [endpoint] — optional endpoint name for per-route buckets
 * @param {{ limit?: number }} [options] — optional per-call limit override
 *   (e.g. a higher quota for a paid plan). Falls back to MAX_REQUESTS.
 * @returns {{ allowed: boolean, remaining: number, resetAt?: string, limit: number, reason?: string }}
 */
export async function checkRateLimit(ip, endpoint, options = {}) {
  const now = Date.now();
  const maxRequests =
    Number.isFinite(options.limit) && options.limit > 0
      ? options.limit
      : MAX_REQUESTS;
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
  } else if (!shouldAllowInMemoryFallback()) {
    // Each serverless instance has its own memory, so counting there would not
    // hold the limit in production.
    console.error("Redis rate limit check failed: Redis is not configured");
    return markBackendUnavailable(maxRequests);
  }

  // Fallback: in-memory store (never production, unless opted in)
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
// ::ffff:0:0/96 holds IPv4 addresses written as IPv6.
const IPV4_MAPPED_PREFIX = 0xffffn;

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

// Parse an address to { bits, value }, where bits is 32 or 128, or null when
// it isn't one. Every spelling of an address gives the same result, and an
// IPv4-mapped IPv6 address (::ffff:1.2.3.4) gives its IPv4 address.
function parseIp(ip) {
  if (typeof ip !== "string") return null;
  if (IPV4_SHAPE.test(ip)) {
    const value = ipv4ToInt(ip);
    return value === null ? null : { bits: 32, value: BigInt(value) };
  }

  // An IPv6 address may end in dotted IPv4; rewrite that as two hex groups.
  let text = ip;
  const lastColon = ip.lastIndexOf(":");
  const dotted = ip.slice(lastColon + 1);
  if (lastColon !== -1 && IPV4_SHAPE.test(dotted)) {
    const v4 = ipv4ToInt(dotted);
    if (v4 === null) return null;
    text = `${ip.slice(0, lastColon + 1)}${(v4 >>> 16).toString(16)}:${(v4 & 0xffff).toString(16)}`;
  }

  const value = ipv6ToBigInt(text);
  if (value === null) return null;
  return value >> 32n === IPV4_MAPPED_PREFIX
    ? { bits: 32, value: value & 0xffffffffn }
    : { bits: 128, value };
}

function inCidr(address, cidr) {
  const [base, prefixLength] = cidr.split("/");
  const network = parseIp(base);
  if (network.bits !== address.bits) return false;
  const shift = BigInt(network.bits - Number(prefixLength));
  return address.value >> shift === network.value >> shift;
}

export function isCloudflareIp(ip) {
  const address = parseIp(ip);
  if (!address) return false;
  return [...CLOUDFLARE_IPV4_CIDRS, ...CLOUDFLARE_IPV6_CIDRS].some((cidr) =>
    inCidr(address, cidr),
  );
}

// The bucket key for an address, or null when it isn't one. IPv4 is keyed on
// the whole address. IPv6 is keyed on its /64, because one home connection or
// server gets at least that much and can use any address inside it.
function rateLimitKeyForIp(ip) {
  const address = parseIp(ip);
  if (!address) return null;
  const { bits, value } = address;
  if (bits === 32) {
    return [24n, 16n, 8n, 0n].map((n) => (value >> n) & 0xffn).join(".");
  }
  const network = [112n, 96n, 80n, 64n].map((n) =>
    ((value >> n) & 0xffffn).toString(16),
  );
  return `${network.join(":")}::/64`;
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
// The resolved value is parsed as an IP and rewritten in one fixed spelling, with
// IPv6 cut to its /64 (see rateLimitKeyForIp). Malformed values collapse to the
// shared "unknown" bucket rather than minting a fresh one per request.
export function getClientIp(req) {
  const headers = req.headers || {};
  const firstHop = (value) =>
    typeof value === "string" ? value.split(",")[0]?.trim() : null;

  const hop =
    firstHop(headers["x-vercel-forwarded-for"]) || req.socket?.remoteAddress;

  if (isCloudflareIp(hop)) {
    const visitorKey = rateLimitKeyForIp(firstHop(headers["cf-connecting-ip"]));
    if (visitorKey) return visitorKey;
  }

  return rateLimitKeyForIp(hop) ?? "unknown";
}
