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

test("results appear while the rest of the answer is still being written", async ({
  page,
}) => {
  const result = analyzeResponse({
    case_law: [
      {
        citation: "R v Briscoe, 2010 SCC 13",
        title: "R v Briscoe",
        summary: "Wilful blindness can stand in for knowledge.",
        verificationStatus: "verified",
      },
    ],
  });
  const send = (event) => page.evaluate((e) => window.sendLine(e), event);
  const section = (key) =>
    send({
      type: "section",
      requestId: result.meta.requestId,
      key,
      value: result[key],
    });

  await streamAnalyze(page);
  await page.goto("/");
  await page
    .getByTestId("scenario-input")
    .fill("A person broke into a house at night and stole jewelry");
  await page.getByTestId("research-submit").click();

  await section("summary");
  const heading = page.getByRole("heading", { name: "Scenario Summary" });
  await expect(heading).toBeInViewport();

  await section("criminal_code");
  await expect(page.getByText("s. 348(1)(b)", { exact: true })).toBeVisible();
  await expect(page.getByText(/Checking case law/)).toBeVisible();
  await expect(page.getByTestId("export-pdf-btn")).toBeDisabled();

  await expect(heading).toBeInViewport();
  const before = await settledTop(heading);
  await send({ type: "done", result });
  await expect(page.getByText("R v Briscoe", { exact: true })).toBeVisible();
  await expect(page.getByText(/Checking case law/)).toHaveCount(0);
  await expect(page.getByTestId("export-pdf-btn")).toBeEnabled();
  // What the reader is looking at stays where it was.
  expect(await settledTop(heading)).toBeCloseTo(before, 0);
});
