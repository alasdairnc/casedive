// api/verify.js reusing the per-case CanLII verdicts api/analyze.js cached.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map();
const redis = {
  get: vi.fn(async (key) => store.get(key) ?? null),
  mget: vi.fn(async (...keys) => keys.map((key) => store.get(key) ?? null)),
  setex: vi.fn(async (key, _ttl, value) => {
    store.set(key, JSON.parse(value)); // Upstash parses JSON on the way out
  }),
};

vi.mock("../../api/_rateLimit.js", () => ({
  redis,
  checkRateLimit: async () => ({ allowed: true, limit: 5, remaining: 4 }),
  getClientIp: () => "127.0.0.1",
  rateLimitHeaders: () => ({}),
}));

const { default: handler } = await import("../../api/verify.js");
const { cachedLookupCase } = await import("../../api/_canliiCache.js");

async function verify(citations) {
  let body;
  const res = {
    setHeader() {},
    status: () => res,
    json: (payload) => ((body = payload), res),
  };
  await handler(
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      socket: {},
      body: { citations },
    },
    res,
  );
  return body;
}

const canlii = (title, status = 200) =>
  new Response(JSON.stringify({ title }), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("verify reuses cached CanLII verdicts", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    store.clear();
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    process.env.CANLII_API_KEY = "test-key";
    globalThis.fetch = vi.fn(async () => canlii("R. v. Jordan"));
  });
  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete process.env.CANLII_API_KEY;
    vi.restoreAllMocks();
  });

  it("gives the same answer from the cache as from CanLII, without the call", async () => {
    const live = await verify(["R v Jordan, 2016 SCC 27"]);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);

    store.clear();
    await cachedLookupCase("R v Jordan, 2016 SCC 27", "test-key"); // analyze
    globalThis.fetch.mockClear();
    const cached = await verify(["R v Jordan, 2016 SCC 27"]);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(cached).toEqual(live);
  });

  it("reads every case in one round trip and shares what it looks up", async () => {
    await verify(["s. 348", "R v Jordan, 2016 SCC 27", "2016 SCC 28"]);
    expect(redis.mget).toHaveBeenCalledTimes(1);
    expect(redis.mget.mock.calls[0]).toHaveLength(2);
    globalThis.fetch.mockClear();
    await cachedLookupCase("2016 SCC 28", "test-key");
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("asks CanLII itself when the cache says not_found", async () => {
    // An old case missing from CanLII is "unverified" here, "not_found" there.
    globalThis.fetch = vi.fn(async () => canlii("", 404));
    await cachedLookupCase("R v Old, 1985 ONCA 5", "test-key");
    globalThis.fetch.mockClear();
    const body = await verify(["R v Old, 1985 ONCA 5"]);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(body["R v Old, 1985 ONCA 5"].status).toBe("unverified");
  });

  it("falls back to CanLII when Redis fails", async () => {
    redis.mget.mockRejectedValueOnce(new Error("down"));
    const body = await verify(["R v Jordan, 2016 SCC 27"]);
    expect(body["R v Jordan, 2016 SCC 27"].status).toBe("verified");
  });

  it("doesn't save a CanLII failure, so the next request tries again", async () => {
    globalThis.fetch = vi.fn(async (url) =>
      String(url).includes("scc27") ? canlii("R. v. Jordan") : canlii("", 503),
    );
    const cases = ["R v Jordan, 2016 SCC 27", "2016 SCC 28"];
    const during = await verify(cases);
    expect(during["2016 SCC 28"].status).toBe("error");

    globalThis.fetch = vi.fn(async () => canlii("R. v. Other"));
    const after = await verify(cases);
    expect(after["2016 SCC 28"].status).toBe("verified");
    // The case that did answer was kept; only the failed one is asked again.
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);

    // With no failure left, the whole answer is saved.
    globalThis.fetch.mockClear();
    redis.mget.mockClear();
    expect(await verify(cases)).toEqual(after);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(redis.mget).not.toHaveBeenCalled();
  });

  it("ignores an answer saved with an error before this was fixed", async () => {
    redis.get.mockResolvedValueOnce({
      "2016 SCC 27": { status: "error", searchUrl: "x" },
    });
    const body = await verify(["2016 SCC 27"]);
    expect(body["2016 SCC 27"].status).toBe("verified");
  });
});
