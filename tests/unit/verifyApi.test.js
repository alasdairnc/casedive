import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { citationToCheck } from "../../src/lib/statuteDetails.js";

const mockCheckRateLimit = vi.fn();
const mockGetClientIp = vi.fn(() => "127.0.0.1");
const mockRateLimitHeaders = vi.fn(() => ({ "X-RateLimit-Limit": "60" }));
const mockApplyCorsHeaders = vi.fn();
const mockIsOriginAllowed = vi.fn(() => true);

vi.mock("../../api/_rateLimit.js", () => ({
  redis: null,
  checkRateLimit: mockCheckRateLimit,
  getClientIp: mockGetClientIp,
  rateLimitHeaders: mockRateLimitHeaders,
}));

vi.mock("../../api/_cors.js", () => ({
  applyCorsHeaders: mockApplyCorsHeaders,
  isOriginAllowed: mockIsOriginAllowed,
}));

vi.mock("../../api/_logging.js", () => ({
  logRequestStart: vi.fn(),
  logRateLimitCheck: vi.fn(),
  logValidationError: vi.fn(),
  logExternalApiCall: vi.fn(),
  logSuccess: vi.fn(),
  logError: vi.fn(),
}));

const { default: handler } = await import("../../api/verify.js");

function createReq({ method = "POST", body = {}, headers = {} } = {}) {
  return {
    method,
    body,
    headers: {
      "content-type": "application/json",
      ...headers,
    },
  };
}

function createRes() {
  return {
    statusCode: null,
    headers: {},
    body: null,
    ended: false,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

describe("verify handler", () => {
  const originalApiKey = process.env.CANLII_API_KEY;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckRateLimit.mockResolvedValue({
      allowed: true,
      limit: 60,
      remaining: 59,
      reset: 123,
    });
    process.env.CANLII_API_KEY = "test-key";
  });

  afterEach(() => {
    process.env.CANLII_API_KEY = originalApiKey;
    globalThis.fetch = originalFetch;
  });

  it("returns error status for citation when upstream fetch times out", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("TimeoutError"));

    const req = createReq({ body: { citations: ["2016 SCC 27"] } });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body["2016 SCC 27"]).toMatchObject({ status: "error" });
    expect(res.body["2016 SCC 27"].searchUrl).toContain("canlii.org");
  });

  it("returns 415 when content-type is not application/json", async () => {
    const req = createReq({
      body: { citations: ["2016 SCC 27"] },
      headers: { "content-type": "text/plain" },
    });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(415);
    expect(res.body).toEqual({
      error: "Content-Type must be application/json",
    });
    expect(mockCheckRateLimit).not.toHaveBeenCalled();
  });

  it.each([null, [], "text"])("returns 400 for a JSON body of %j", async (body) => {
    const res = createRes();

    await handler(createReq({ body }), res);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: "Request body must be a JSON object" });
  });

  it("marks citations it can't read as unparseable instead of failing", async () => {
    const splitEmoji = `${"x".repeat(499)}\u{1f600}`;
    const res = createRes();

    await handler(
      createReq({
        body: { citations: [null, { toString: 1 }, "\ud800", splitEmoji] },
      }),
      res,
    );

    expect(res.statusCode).toBe(200);
    const results = Object.values(res.body);
    expect(results).toHaveLength(4);
    expect(results.every((r) => r.status === "unparseable")).toBe(true);
  });

  it("returns 413 when body exceeds 50kb", async () => {
    const req = createReq({
      body: { citations: ["x".repeat(50_001)] },
    });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(413);
    expect(res.body).toEqual({ error: "Request body too large" });
    expect(mockCheckRateLimit).not.toHaveBeenCalled();
  });

  it("returns 429 when verify rate limit is exceeded", async () => {
    mockCheckRateLimit.mockResolvedValue({
      allowed: false,
      limit: 60,
      remaining: 0,
      reset: 123,
    });
    const req = createReq({ body: { citations: ["2016 SCC 27"] } });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(429);
    expect(res.body).toEqual({
      error: "Rate limit exceeded. Please try again later.",
    });
  });

  it("returns 503 when the rate-limit backend is unavailable", async () => {
    mockCheckRateLimit.mockResolvedValue({
      allowed: false,
      limit: 60,
      remaining: 0,
      resetAt: new Date(Date.now() + 60_000).toISOString(),
      reason: "backend_unavailable",
      retryAfterSeconds: 60,
    });
    const req = createReq({ body: { citations: ["2016 SCC 27"] } });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({
      error: "Service temporarily unavailable. Please try again shortly.",
    });
  });

  it("returns error status when upstream responds with non-JSON content type", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      headers: { get: vi.fn(() => "text/html") },
      json: vi.fn(),
    });

    const req = createReq({ body: { citations: ["2016 SCC 27"] } });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body["2016 SCC 27"]).toMatchObject({ status: "error" });
  });

  describe("when CanLII responds 404", () => {
    async function verifyMissing(citation) {
      globalThis.fetch = vi.fn().mockResolvedValue({
        status: 404,
        ok: false,
        headers: { get: vi.fn(() => "application/json") },
        json: vi.fn(),
      });
      const res = createRes();
      await handler(createReq({ body: { citations: [citation] } }), res);
      expect(res.statusCode).toBe(200);
      return res.body[citation];
    }

    it.each(["2016 SCC 27", "R v Example, 2000 SCC 9999", "2005 CanLII 9999 (ONCA)"])(
      "reports a recent case as not found: %s",
      async (citation) => {
        const result = await verifyMissing(citation);
        expect(result).toMatchObject({ status: "not_found" });
        expect(result).not.toHaveProperty("url");
      },
    );

    it.each([
      ["a pre-2000 case", "R v Example, 1999 CanLII 9999 (SCC)"],
      ["a court whose database we can't look up", "R v Example, 2012 ABQB 9999"],
      ["a court code shared by two databases", "R v Example, 2012 ONSC 9999"],
    ])("stays undecided for %s", async (_label, citation) => {
      expect(await verifyMissing(citation)).toMatchObject({
        status: "unverified",
      });
    });
  });

  it("handles mixed citation batches across verified and error branches", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      headers: { get: vi.fn(() => "application/json") },
      json: async () => ({ title: "R v Jordan" }),
    });

    const req = createReq({
      body: {
        citations: ["2016 SCC 27", "not a citation", "2020 ZZZZ 99"],
      },
    });
    const res = createRes();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body["2016 SCC 27"]).toMatchObject({
      status: "verified",
      title: "R v Jordan",
    });
    expect(res.body["not a citation"]).toMatchObject({ status: "unparseable" });
    expect(res.body["2020 ZZZZ 99"]).toMatchObject({ status: "unknown_court" });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });
  it("verifies CDSA and YCJA sections beyond the curated set, with penalty data", async () => {
    globalThis.fetch = vi.fn();
    const req = createReq({
      body: { citations: ["CDSA s. 7.1", "CDSA s. 5(2)", "YCJA s. 137", "CDSA s. 9999"] },
    });
    const res = createRes();

    await handler(req, res);

    expect(res.body["CDSA s. 7.1"]).toMatchObject({ status: "verified", statute: "Controlled Drugs and Substances Act" });
    expect(res.body["CDSA s. 5(2)"].maxPenalty).toMatch(/life/i);
    expect(res.body["YCJA s. 137"]).toMatchObject({ status: "verified", severity: "Summary" });
    expect(res.body["CDSA s. 9999"]).toMatchObject({ status: "unverified" });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
  describe("paragraphs of a section", () => {
    async function verifyAll(citations) {
      globalThis.fetch = vi.fn();
      const res = createRes();
      await handler(createReq({ body: { citations } }), res);
      expect(globalThis.fetch).not.toHaveBeenCalled();
      return res.body;
    }

    it.each([
      "s. 267(b)",
      "s. 267(z)",
      "s. 34(2)",
      "s. 10(1)",
      "Criminal Code s. 268(1)(a)",
      "CDSA s. 5(2)",
      "Youth Criminal Justice Act, SC 2002, c 1, s. 38(2)",
      "Charter s. 6(2)(b)",
    ])("confirms the section but not the paragraph of %s", async (citation) => {
      const results = await verifyAll([citation]);
      expect(results[citation]).toMatchObject({
        status: "verified",
        paragraphChecked: false,
      });
    });

    it.each(["s. 267", "Criminal Code s. 268", "CDSA s. 5", "s. 8"])(
      "has nothing to add for %s, which names no paragraph",
      async (citation) => {
        const results = await verifyAll([citation]);
        expect(results[citation].status).toBe("verified");
        expect(results[citation]).not.toHaveProperty("paragraphChecked");
      },
    );

    it.each(["s. 11(b)", "s. 24(2)", "Charter s. 10(b)", "Charter s. 2 (B)"])(
      "confirms %s in full, because the Charter data lists it",
      async (citation) => {
        const results = await verifyAll([citation]);
        expect(results[citation]).toMatchObject({
          status: "verified",
          paragraphChecked: true,
        });
      },
    );

    it.each(["s. 11(z)", "s. 24(3)", "Charter s. 11(z)", "Charter s. 10(1)"])(
      "does not confirm %s, a paragraph the Charter doesn't have",
      async (citation) => {
        const results = await verifyAll([citation]);
        expect(results[citation]).toMatchObject({
          status: "unverified",
          url: "https://laws-lois.justice.gc.ca/eng/const/page-15.html",
        });
      },
    );
  });
  // The self-defence card was titled "Citation" and linked to the Charter.
  it.each([
    ["s. 16", "Defence of mental disorder"],
    ["s. 17", "Compulsion by threats"],
    ["s. 21(1)(b)", "Parties to offence"],
    ["s. 25", "Protection of persons acting under authority"],
    ["s. 34", "Defence — use or threat of force"],
  ])("tells a Criminal Code card's %s from the Charter's", async (cited, title) => {
    globalThis.fetch = vi.fn();
    const asked = citationToCheck("criminal_code", cited);
    const res = createRes();
    await handler(createReq({ body: { citations: [asked] } }), res);

    const number = cited.match(/\d+/)[0];
    expect(res.body[asked]).toMatchObject({
      status: "verified",
      title,
      url: expect.stringMatching(new RegExp(`/c-46/section-${number}\\.html$`, "i")),
    });
  });

  // s. 6(2) on mobility was matched to the Code's s. 6, "Presumption of innocence".
  it.each([
    ["s. 6(2)", "Mobility of citizens"],
    ["section 7", "Life, liberty and security of person"],
    ["s. 11(b)", "Right to be tried within a reasonable time"],
  ])("tells a Charter card's %s from the Criminal Code's", async (cited, title) => {
    globalThis.fetch = vi.fn();
    const asked = citationToCheck("charter", cited);
    const res = createRes();
    await handler(createReq({ body: { citations: [asked] } }), res);
    expect(res.body[asked]).toMatchObject({
      status: "verified",
      title,
      url: expect.stringContaining("/eng/const/"),
    });
  });

  it("links to the Criminal Code when it has no such low section", async () => {
    globalThis.fetch = vi.fn();
    const res = createRes();
    await handler(
      createReq({ body: { citations: ["Criminal Code s. 8.5"] } }),
      res,
    );
    expect(res.body["Criminal Code s. 8.5"]).toMatchObject({
      status: "unverified",
      url: "https://laws-lois.justice.gc.ca/eng/acts/c-46/section-8.5.html",
    });
  });

  it("verifies CDSA and YCJA schedules and rejects repealed ones", async () => {
    globalThis.fetch = vi.fn();
    const req = createReq({
      body: { citations: ["CDSA Schedule I", "YCJA Schedule", "CDSA Schedule VII"] },
    });
    const res = createRes();

    await handler(req, res);

    expect(res.body["CDSA Schedule I"]).toMatchObject({ status: "verified", statute: "Controlled Drugs and Substances Act" });
    expect(res.body["CDSA Schedule I"].url).toContain("FullText.html#h-");
    expect(res.body["YCJA Schedule"]).toMatchObject({ status: "verified", statute: "Youth Criminal Justice Act" });
    expect(res.body["CDSA Schedule VII"]).toMatchObject({ status: "unverified" });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
