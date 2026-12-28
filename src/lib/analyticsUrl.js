// Vercel Analytics sends the full page address. After an emailed sign-in link
// that address holds the session tokens in its fragment, so only the origin
// and path may leave the browser.
//
// Drop an event by returning null: the Vercel script treats undefined as
// "send it unchanged".
export function stripAnalyticsUrl(event) {
  try {
    const { origin, pathname } = new URL(event.url);
    // Schemes like "data:" parse, but have no real origin.
    if (origin === "null") return null;
    return { ...event, url: origin + pathname };
  } catch {
    return null;
  }
}
