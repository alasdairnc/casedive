import { describe, expect, it, vi } from "vitest";
import { validateJsonRequest } from "../../api/_apiCommon.js";

function validate(req, maxBytes = 1_000) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const valid = validateJsonRequest(
    { headers: { "content-type": "application/json" }, ...req },
    res,
    { requestId: "r1", endpoint: "test", maxBytes, logValidationError: vi.fn() },
  );
  return { valid, status: res.status.mock.calls[0]?.[0] };
}

describe("validateJsonRequest", () => {
  it("accepts an object body", () => {
    expect(validate({ body: { a: 1 } })).toEqual({
      valid: true,
      status: undefined,
    });
  });

  it.each([null, undefined, [], "text", 5, true])(
    "rejects a body of %j with a 400",
    (body) => {
      expect(validate({ body })).toEqual({ valid: false, status: 400 });
    },
  );

  it("still answers 413 for an oversized body", () => {
    expect(validate({ body: "x".repeat(1_001) }).status).toBe(413);
  });

  it("answers 400 when reading the body throws, as Vercel does on bad JSON", () => {
    const req = {
      headers: { "content-type": "application/json" },
      get body() {
        throw new Error("Invalid JSON");
      },
    };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };

    expect(
      validateJsonRequest(req, res, {
        requestId: "r1",
        endpoint: "test",
        maxBytes: 1_000,
        logValidationError: vi.fn(),
      }),
    ).toBe(false);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("rejects extreme nesting without throwing", () => {
    let body = {};
    for (let i = 0; i < 200_000; i += 1) body = { a: body };
    // 400 or 413: it depends on whether this Node version can stringify it.
    expect([400, 413]).toContain(validate({ body }).status);
  });
});
