import { describe, it, expect } from "vitest";
import { stripAnalyticsUrl } from "../../src/lib/analyticsUrl.js";

const clean = (url) => stripAnalyticsUrl({ type: "pageview", url });

describe("stripAnalyticsUrl", () => {
  it("removes sign-in tokens in the fragment", () => {
    expect(
      clean(
        "https://casedive.ca/#access_token=abc&refresh_token=def&type=recovery",
      ),
    ).toEqual({ type: "pageview", url: "https://casedive.ca/" });
  });

  it("removes the query string", () => {
    expect(clean("https://casedive.ca/about?code=abc&q=theft#top").url).toBe(
      "https://casedive.ca/about",
    );
  });

  it("leaves a plain page address alone and keeps the other fields", () => {
    const event = {
      type: "event",
      url: "https://casedive.ca/privacy.html",
      payload: { name: "x" },
    };
    expect(stripAnalyticsUrl(event)).toEqual(event);
  });

  // null, not undefined: the Vercel script sends the raw event on undefined.
  it.each(["not a url", "", undefined, "data:text/html,#access_token=abc"])(
    "drops the event when the address is unusable: %s",
    (url) => {
      expect(clean(url)).toBeNull();
    },
  );

  it("drops a missing event", () => {
    expect(stripAnalyticsUrl(undefined)).toBeNull();
  });
});
