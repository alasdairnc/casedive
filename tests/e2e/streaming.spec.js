import { test, expect } from "@playwright/test";
import { analyzeResponse } from "./helpers/analyzeFixture.js";

// page.route can only answer in one piece, so the page's own fetch is replaced
// with one that streams, and the test decides when each line arrives.
async function streamAnalyze(page) {
  await page.addInitScript(() => {
    const realFetch = window.fetch;
    window.fetch = (url, init) => {
      if (!String(url).includes("/api/analyze")) return realFetch(url, init);
      const body = new ReadableStream({
        start(controller) {
          window.sendLine = (event) =>
            controller.enqueue(
              new TextEncoder().encode(`${JSON.stringify(event)}\n`),
            );
        },
      });
      return Promise.resolve(
        new Response(body, {
          headers: { "Content-Type": "application/x-ndjson" },
        }),
      );
    };
  });
  await page.route("/api/verify", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "{}",
    }),
  );
}

// The heading's position once the fade-in and the scroll to it are over.
async function settledTop(locator) {
  let last;
  await expect
    .poll(async () => {
      const { y } = await locator.boundingBox();
      const still = y === last;
      last = y;
      return still;
    }, { intervals: [150] })
    .toBe(true);
  return last;
}

const RESULT = analyzeResponse({
  case_law: [
    ["R v Briscoe", "2010 SCC 13"],
    ["R v Grant", "2009 SCC 32"],
    ["R v Mann", "2004 SCC 52"],
  ].map(([title, citation]) => ({
    citation: `${title}, ${citation}`,
    title,
    summary: "A leading case.",
    verificationStatus: "verified",
  })),
  // Long enough to scroll: past the case law, with more still below.
  charter: [
    ...["s. 7", "s. 8", "s. 9", "s. 10(a)", "s. 10(b)", "s. 10(c)"],
    ...["s. 11(a)", "s. 11(b)", "s. 11(c)", "s. 11(d)", "s. 12", "s. 24(2)"],
  ].map((citation) => ({ citation, summary: "A right that may be engaged." })),
});

async function startSearch(page) {
  await streamAnalyze(page);
  await page.goto("/");
  await page
    .getByTestId("scenario-input")
    .fill("A person broke into a house at night and stole jewelry");
  await page.getByTestId("research-submit").click();
}
const send = (page, event) => page.evaluate((e) => window.sendLine(e), event);
const section = (page, key) =>
  send(page, {
    type: "section",
    requestId: RESULT.meta.requestId,
    key,
    value: RESULT[key],
  });

test("results appear while the rest of the answer is still being written", async ({
  page,
}) => {
  await startSearch(page);

  await section(page, "summary");
  const heading = page.getByRole("heading", { name: "Scenario Summary" });
  await expect(heading).toBeInViewport();

  await section(page, "criminal_code");
  await expect(page.getByText("s. 348(1)(b)", { exact: true })).toBeVisible();
  await expect(page.getByText(/Checking case law/)).toBeVisible();
  await expect(page.getByTestId("export-pdf-btn")).toBeDisabled();

  await expect(heading).toBeInViewport();
  const before = await settledTop(heading);
  await send(page, { type: "done", result: RESULT });
  await expect(page.getByText("R v Briscoe", { exact: true })).toBeVisible();
  await expect(page.getByText(/Checking case law/)).toHaveCount(0);
  await expect(page.getByTestId("export-pdf-btn")).toBeEnabled();
  // What the reader is looking at stays where it was.
  expect(await settledTop(heading)).toBeCloseTo(before, 0);
});

// Browsers with scroll anchoring handle this themselves, so it is switched off
// to test the page's own handling, which Safari relies on.
test("case law arriving above the reader doesn't move the page", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...args) =>
      !args[0].includes("overflow-anchor") && supports(...args);
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.overflowAnchor = "none";
    });
  });
  await startSearch(page);
  await section(page, "summary");
  await section(page, "criminal_code");
  await section(page, "charter");
  const reading = page.getByRole("heading", { name: "s. 10(b)" });
  await settledTop(page.getByRole("heading", { name: "Scenario Summary" }));
  await reading.evaluate((el) => el.scrollIntoView({ block: "start" }));
  const before = await settledTop(reading);
  // The cards land above the screen, not on it.
  await expect(page.getByText(/Checking case law/)).not.toBeInViewport();

  await send(page, { type: "done", result: RESULT });
  await expect(page.getByText("R v Briscoe", { exact: true })).toBeVisible();
  // Badges and penalties land after the cards. The citation font, first used by
  // the case cards, loads late and can add 2px to each.
  await expect(page.getByText("Not checked yet")).toHaveCount(0);
  expect(Math.abs((await settledTop(reading)) - before)).toBeLessThan(10);
});
