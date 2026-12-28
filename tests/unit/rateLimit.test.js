import { afterEach, describe, expect, it, vi } from "vitest";

const ORIGINAL_ENV = { ...process.env };

function resetRateLimitEnv() {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  delete process.env.ALLOW_IN_MEMORY_RATE_LIMIT_FALLBACK;
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL;
}

async function loadRateLimitModule({ redisImpl = null } = {}) {
  vi.resetModules();
  if (redisImpl) {
    vi.doMock("@upstash/redis", () => ({
      Redis: class MockRedis {
        constructor() {
          return redisImpl;
        }
      },
    }));
  } else {
    vi.doMock("@upstash/redis", () => ({
      Redis: class MockRedis {
        constructor() {
          throw new Error(
            "Redis constructor should not be called in this test",
          );
        }
      },
    }));
  }
  return import("../../api/_rateLimit.js");
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
  vi.doUnmock("@upstash/redis");
  process.env = { ...ORIGINAL_ENV };
});

describe("rate limiter", () => {
  it("uses atomic Redis counters and sets expiry on the first hit", async () => {
    resetRateLimitEnv();
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token";
    process.env.VERCEL_ENV = "production";

    const redisImpl = {
      incr: vi.fn().mockResolvedValue(1),
      expire: vi.fn().mockResolvedValue(1),
    };

    const { checkRateLimit } = await loadRateLimitModule({ redisImpl });
    const result = await checkRateLimit("1.2.3.4", "analyze");

    expect(redisImpl.incr).toHaveBeenCalledTimes(1);
    expect(redisImpl.expire).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      allowed: true,
      limit: 5,
      remaining: 4,
      reason: null,
    });
  });

  it("fails closed in production when Redis is unavailable", async () => {
    resetRateLimitEnv();
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token";
    process.env.VERCEL_ENV = "production";

    const redisImpl = {
      incr: vi.fn().mockRejectedValue(new Error("redis down")),
      expire: vi.fn(),
    };

    const { checkRateLimit } = await loadRateLimitModule({ redisImpl });
    const result = await checkRateLimit("1.2.3.4", "analyze");

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("backend_unavailable");
    expect(result.retryAfterSeconds).toBe(60);
  });

  it("fails closed in production when Redis is not configured", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { checkRateLimit, redis } = await loadRateLimitModule();
    const result = await checkRateLimit("1.2.3.4", "analyze");

    expect(redis).toBeNull();
    expect(result).toMatchObject({
      allowed: false,
      reason: "backend_unavailable",
      retryAfterSeconds: 60,
    });
  });

  it.each([
    ["a preview deployment", { VERCEL_ENV: "preview" }],
    ["local dev", {}],
    [
      "production with the opt-in",
      {
        VERCEL_ENV: "production",
        ALLOW_IN_MEMORY_RATE_LIMIT_FALLBACK: "1",
      },
    ],
  ])("counts in memory without Redis in %s", async (_label, env) => {
    resetRateLimitEnv();
    Object.assign(process.env, env);

    const { checkRateLimit } = await loadRateLimitModule();

    expect(await checkRateLimit("1.2.3.4", "analyze")).toMatchObject({
      allowed: true,
      remaining: 4,
    });
  });

  it("falls back to in-memory counters in development", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "development";

    const { checkRateLimit } = await loadRateLimitModule();

    let result = null;
    for (let i = 0; i < 6; i += 1) {
      result = await checkRateLimit("1.2.3.4", "analyze");
    }

    expect(result).toMatchObject({
      allowed: false,
      limit: 5,
      remaining: 0,
      reason: null,
    });
  });

  // Security regression (CWE-770 / audit 2026-06): x-real-ip is client-spoofable
  // through the Cloudflare → Vercel chain and must NOT be trusted.
  it("ignores spoofed x-real-ip and falls back to socket address when x-vercel-forwarded-for is absent", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    const ip = getClientIp({
      headers: {
        "x-real-ip": "2.2.2.2",
        "x-forwarded-for": "9.9.9.9",
      },
      socket: { remoteAddress: "3.3.3.3" },
    });

    // x-real-ip must be ignored; socket address is the trusted fallback
    expect(ip).toBe("3.3.3.3");
  });

  it("uses x-vercel-forwarded-for (first hop) when present", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    const ip = getClientIp({
      headers: {
        "x-vercel-forwarded-for": "4.4.4.4, 5.5.5.5",
        "x-real-ip": "2.2.2.2",
        "x-forwarded-for": "9.9.9.9",
      },
      socket: { remoteAddress: "3.3.3.3" },
    });

    expect(ip).toBe("4.4.4.4");
  });

  // casedive.ca sits behind Cloudflare: the platform header holds a shared
  // Cloudflare edge address, so every visitor on that edge shared 5/hour.
  it("uses cf-connecting-ip when the request came through a Cloudflare edge", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    for (const edge of ["104.23.243.4", "172.69.6.175", "2606:4700::6810:1"]) {
      expect(
        getClientIp({
          headers: {
            "x-vercel-forwarded-for": edge,
            "cf-connecting-ip": "203.0.113.9",
          },
          socket: {},
        }),
      ).toBe("203.0.113.9");
    }
  });

  it("ignores cf-connecting-ip on a request that did not come through Cloudflare", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    const ip = getClientIp({
      headers: {
        "x-vercel-forwarded-for": "4.4.4.4",
        "cf-connecting-ip": "203.0.113.9",
      },
      socket: {},
    });

    expect(ip).toBe("4.4.4.4");
  });

  it("keeps the edge address when cf-connecting-ip is missing or malformed", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    expect(
      getClientIp({
        headers: { "x-vercel-forwarded-for": "104.23.243.4" },
        socket: {},
      }),
    ).toBe("104.23.243.4");
    expect(
      getClientIp({
        headers: {
          "x-vercel-forwarded-for": "104.23.243.4",
          "cf-connecting-ip": "rl:analyze:victim:0",
        },
        socket: {},
      }),
    ).toBe("104.23.243.4");
  });

  describe("bucket keys", () => {
    const EDGE = "2606:4700::6810:1";

    // The key for a visitor, both direct and through a Cloudflare edge.
    async function keysFor(address) {
      resetRateLimitEnv();
      const { getClientIp } = await loadRateLimitModule();
      return [
        getClientIp({
          headers: { "x-vercel-forwarded-for": address },
          socket: {},
        }),
        getClientIp({
          headers: {
            "x-vercel-forwarded-for": EDGE,
            "cf-connecting-ip": address,
          },
          socket: {},
        }),
      ];
    }

    it.each([
      "2001:db8:1:2::1",
      "2001:db8:1:2:ffff:ffff:ffff:ffff",
      "2001:0db8:0001:0002:0000:0000:0000:0001",
      "2001:DB8:1:2::ABCD",
      "2001:db8:1:2::1.2.3.4",
    ])("puts %s in its /64 bucket", async (address) => {
      expect(await keysFor(address)).toEqual([
        "2001:db8:1:2::/64",
        "2001:db8:1:2::/64",
      ]);
    });

    it("keeps neighbouring /64 networks apart", async () => {
      expect(await keysFor("2001:db8:1:3::1")).toEqual([
        "2001:db8:1:3::/64",
        "2001:db8:1:3::/64",
      ]);
    });

    it.each([
      "1.2.3.4",
      "::ffff:1.2.3.4",
      "::FFFF:102:304",
      "0:0:0:0:0:ffff:1.2.3.4",
    ])("keys %s as its IPv4 address", async (address) => {
      expect(await keysFor(address)).toEqual(["1.2.3.4", "1.2.3.4"]);
    });

    it.each([
      "999.1.1.1",
      "::ffff:999.1.1.1",
      "2001:db8::1::2",
      "2001:db8:1:2",
      "1:2:3:4:5:6:7:8:9",
      "2001:db8::12345",
      ":::",
      "beef",
      "user:123",
    ])("treats %s as malformed", async (address) => {
      // Through Cloudflare, a malformed visitor falls back to the edge address.
      expect(await keysFor(address)).toEqual(["unknown", "2606:4700:0:0::/64"]);
    });

    it("shares one quota across a /64", async () => {
      resetRateLimitEnv();
      const { checkRateLimit, getClientIp } = await loadRateLimitModule();
      const allowed = [];
      for (let i = 1; i <= 6; i += 1) {
        const key = getClientIp({
          headers: {
            "x-vercel-forwarded-for": EDGE,
            "cf-connecting-ip": `2001:db8:1:2::${i}`,
          },
          socket: {},
        });
        allowed.push((await checkRateLimit(key, "analyze")).allowed);
      }
      expect(allowed).toEqual([true, true, true, true, true, false]);
    });
  });

  it("recognises Cloudflare edge addresses and nothing else", async () => {
    resetRateLimitEnv();
    const { isCloudflareIp } = await loadRateLimitModule();
    expect(isCloudflareIp("104.16.0.1")).toBe(true);
    expect(isCloudflareIp("104.31.255.255")).toBe(false);
    expect(isCloudflareIp("172.71.255.255")).toBe(true);
    expect(isCloudflareIp("172.72.0.0")).toBe(false);
    expect(isCloudflareIp("2a06:98c7:ffff::1")).toBe(true);
    expect(isCloudflareIp("2a06:98c8::1")).toBe(false);
    expect(isCloudflareIp("::ffff:104.16.0.1")).toBe(true);
    expect(isCloudflareIp("2606:4701::1")).toBe(false);
    expect(isCloudflareIp("8.8.8.8")).toBe(false);
    expect(isCloudflareIp("not-an-ip")).toBe(false);
  });

  it("falls back to socket address when x-vercel-forwarded-for is absent", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    const ip = getClientIp({
      headers: {},
      socket: { remoteAddress: "7.7.7.7" },
    });

    expect(ip).toBe("7.7.7.7");
  });

  it("collapses malformed/injected IP header values into the shared 'unknown' bucket", async () => {
    resetRateLimitEnv();
    process.env.VERCEL_ENV = "production";

    const { getClientIp } = await loadRateLimitModule();
    // A value that is not an IP shape (e.g. a key-injection attempt) must not
    // be used verbatim as a Redis key.
    const ip = getClientIp({
      headers: { "x-vercel-forwarded-for": "rl:analyze:victim:0" },
      socket: {},
    });

    expect(ip).toBe("unknown");
  });

  // Security regression (CWE-770): on Vercel, a client cannot escape its rate-limit
  // bucket by spoofing the freely-settable X-Forwarded-For header. Two requests that
  // are identical except for X-Forwarded-For, with the trusted platform header held
  // constant, must resolve to the same bucket key.
  it("does not let a spoofed x-forwarded-for create a fresh rate-limit bucket on Vercel", async () => {
    resetRateLimitEnv();
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token";
    process.env.VERCEL_ENV = "production";

    const seen = [];
    const redisImpl = {
      incr: vi.fn((key) => {
        seen.push(key);
        return Promise.resolve(seen.filter((k) => k === key).length);
      }),
      expire: vi.fn().mockResolvedValue(1),
    };

    const { checkRateLimit, getClientIp } = await loadRateLimitModule({
      redisImpl,
    });

    const platformHeader = { "x-vercel-forwarded-for": "8.8.8.8" };
    const attempt = (spoofedXff) =>
      checkRateLimit(
        getClientIp({
          headers: { ...platformHeader, "x-forwarded-for": spoofedXff },
          socket: {},
        }),
        "analyze",
      );

    // First five exhaust the bucket; the sixth — with a rotated spoofed XFF —
    // must still be denied (same bucket), not reset to a fresh one.
    let last = null;
    for (let i = 0; i < 6; i += 1) {
      last = await attempt(`10.0.0.${i}`);
    }

    expect(last.allowed).toBe(false);
    // Every request hashed to the same key despite rotating X-Forwarded-For.
    expect(new Set(seen).size).toBe(1);
    expect(seen[0]).toContain("8.8.8.8");
  });
});
