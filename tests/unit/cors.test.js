import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleOptionsAndMethod } from "../../api/_apiCommon.js";
import { applyCorsHeaders } from "../../api/_cors.js";

const DEPLOYMENT = "casefinder-project-abc123-team.vercel.app";
const BRANCH = "casefinder-project-git-some-branch-team.vercel.app";

// What an endpoint does first: null means the request goes through.
function call(origin) {
  const res = {
    statusCode: null,
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json() {},
    end() {},
  };
  const req = { method: "POST", headers: origin ? { origin } : {} };
  applyCorsHeaders(req, res, "POST, OPTIONS", "Content-Type");
  handleOptionsAndMethod(req, res, "POST");
  return {
    status: res.statusCode,
    allowOrigin: res.headers["Access-Control-Allow-Origin"],
  };
}

const allowed = (origin) => ({ status: null, allowOrigin: origin });
const REFUSED = { status: 403, allowOrigin: undefined };

function deployedAs(env) {
  vi.stubEnv("VERCEL_ENV", env);
  vi.stubEnv("VERCEL_URL", DEPLOYMENT);
  vi.stubEnv("VERCEL_BRANCH_URL", BRANCH);
}

beforeEach(() => {
  for (const name of ["VERCEL_ENV", "VERCEL_URL", "VERCEL_BRANCH_URL"]) {
    vi.stubEnv(name, undefined);
  }
});
afterEach(() => vi.unstubAllEnvs());

describe("allowed origins", () => {
  it.each(["production", "preview", undefined])(
    "lets the live site through and refuses strangers (VERCEL_ENV=%s)",
    (env) => {
      deployedAs(env);
      expect(call("https://www.casedive.ca")).toEqual(allowed("https://www.casedive.ca"));
      expect(call("https://evil.example")).toEqual(REFUSED);
    },
  );

  it("lets a preview call its own API at either of its addresses", () => {
    deployedAs("preview");
    for (const host of [DEPLOYMENT, BRANCH]) {
      expect(call(`https://${host}`)).toEqual(allowed(`https://${host}`));
    }
  });

  it("refuses preview addresses everywhere else", () => {
    for (const env of ["production", "development", undefined]) {
      deployedAs(env);
      expect(call(`https://${DEPLOYMENT}`)).toEqual(REFUSED);
      expect(call(`https://${BRANCH}`)).toEqual(REFUSED);
    }
  });

  it("refuses other Vercel sites, lookalikes and http on a preview", () => {
    deployedAs("preview");
    for (const origin of [
      "https://someone-else.vercel.app",
      `https://${DEPLOYMENT}.evil.example`,
      `http://${DEPLOYMENT}`,
      "https://undefined",
      "null",
    ]) {
      expect(call(origin)).toEqual(REFUSED);
    }
  });

  it("allows nothing extra when a preview doesn't know its address", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(call("https://undefined")).toEqual(REFUSED);
    expect(call("https://")).toEqual(REFUSED);
  });
});
