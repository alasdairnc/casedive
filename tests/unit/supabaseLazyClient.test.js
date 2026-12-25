// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBrowserClient } from "../../src/lib/supabaseClient.js";

const URL_UNDER_TEST = "https://projectref.supabase.co";

describe("loading the Supabase client on demand", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", URL_UNDER_TEST);
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
    vi.resetModules();
    window.localStorage.clear();
    window.location.hash = "";
  });
  afterEach(() => vi.unstubAllEnvs());

  const load = () => import("../../src/lib/supabase.js");

  // If a supabase-js upgrade moves the session, signed-in visitors would look
  // signed out. This is the alarm.
  it.each([URL_UNDER_TEST, "http://127.0.0.1:54321"])(
    "looks where supabase-js keeps the session for %s",
    async (url) => {
      const { sessionStorageKey } = await load();
      expect(sessionStorageKey(url)).toBe(
        createBrowserClient(url, "anon").auth.storageKey,
      );
    },
  );

  it("only expects a session when one is stored", async () => {
    const { mayHaveSession, sessionStorageKey } = await load();
    expect(mayHaveSession()).toBe(false);
    window.localStorage.setItem(sessionStorageKey(), "{}");
    expect(mayHaveSession()).toBe(true);
  });

  it("expects a session when an emailed link brought one", async () => {
    window.location.hash = "#access_token=abc&type=signup";
    const { mayHaveSession } = await load();
    expect(mayHaveSession()).toBe(true);
  });

  it("creates one client and shares it", async () => {
    const { getSupabase } = await load();
    const [a, b] = await Promise.all([getSupabase(), getSupabase()]);
    expect(a).toBe(b);
    expect(a.auth).toBeTruthy();
  });
});
