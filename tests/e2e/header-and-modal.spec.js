import { test, expect } from "@playwright/test";
import { openNavMenuIfCollapsed } from "./helpers/nav.js";
import { analyzeResponse } from "./helpers/analyzeFixture.js";

const MOCK_ANALYZE_RESPONSE = analyzeResponse({
  case_law: [
    {
      citation: "R v Briscoe, 2010 SCC 13",
      title: "R v Briscoe",
      court: "SCC",
      year: "2010",
      summary:
        "Wilful blindness can substitute for knowledge as a fault element.",
    },
  ],
});

const MOCK_VERIFY_RESPONSE = {
  "s. 348(1)(b)": {
    status: "verified",
    url: "https://laws-lois.justice.gc.ca/eng/acts/C-46/section-348.html",
    searchUrl: "https://laws-lois.justice.gc.ca/eng/acts/C-46/section-348.html",
  },
  "R v Briscoe, 2010 SCC 13": {
    status: "verified",
    url: "https://www.canlii.org/en/ca/scc/doc/2010/2010scc13/2010scc13.html",
    searchUrl:
      "https://www.canlii.org/en/ca/scc/doc/2010/2010scc13/2010scc13.html",
  },
};

async function setupAndSearch(page) {
  await page.route("/api/analyze", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_ANALYZE_RESPONSE),
    });
  });
  await page.route("/api/verify", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_VERIFY_RESPONSE),
    });
  });
  await page
    .locator('[data-testid="scenario-input"]')
    .fill("A person broke into a house at night and stole jewelry");
  await page.locator('[data-testid="research-submit"]').click();
  await expect(page.locator('[data-testid="results-section"]')).toBeVisible({
    timeout: 10000,
  });
}

test.describe("Header", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders the casedive title", async ({ page }) => {
    await expect(page.getByAltText(/casedive/i)).toBeVisible();
  });

  test("renders navigation actions", async ({ page }) => {
    await openNavMenuIfCollapsed(page);
    await expect(page.getByRole("button", { name: /saved/i })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /criminal code explorer/i }),
    ).toBeVisible();
  });

  test("renders no theme toggle (dark-only theme since 2026-06-14)", async ({
    page,
  }) => {
    // The navy/teal theme is dark-only; the old Light/Dark toggle was removed.
    await expect(
      page.getByRole("button", { name: /^(dark|light)$/i }),
    ).toHaveCount(0);
  });
});

test.describe("CaseSummaryModal", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("opens modal when a case law card is clicked", async ({ page }) => {
    await page.route("/api/case-summary", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          facts:
            "The accused was present at the scene when the victim was killed.",
          held: "Wilful blindness is sufficient to establish the fault element of knowledge.",
          ratio:
            "Deliberate ignorance can substitute for actual knowledge in criminal law.",
          keyQuote: null,
          significance:
            "Clarified the doctrine of wilful blindness in Canadian criminal law.",
        }),
      });
    });

    await setupAndSearch(page);

    // Case law cards are clickable divs — click the card containing the citation
    const caseLawCitation = page
      .getByTestId("results-section")
      .getByText("R v Briscoe, 2010 SCC 13")
      .first();
    await expect(caseLawCitation).toBeVisible({ timeout: 5000 });
    await caseLawCitation.click();

    // Modal should appear with the citation in the header
    await expect(page.getByText("R v Briscoe, 2010 SCC 13").nth(1)).toBeVisible(
      { timeout: 5000 },
    );

    // Facts section should display the mock facts text
    await expect(
      page.getByText(
        "The accused was present at the scene when the victim was killed.",
      ),
    ).toBeVisible({ timeout: 5000 });
  });

  test("modal can be closed with the Close button", async ({ page }) => {
    await page.route("/api/case-summary", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          facts: "Test facts content.",
          held: "Test held content.",
          ratio: "Test ratio content.",
          keyQuote: null,
          significance: "Test significance content.",
        }),
      });
    });

    await setupAndSearch(page);

    const caseLawCitation = page.getByText("R v Briscoe, 2010 SCC 13").first();
    await caseLawCitation.click();
    await expect(page.getByText("Test facts content.")).toBeVisible({
      timeout: 5000,
    });

    await page.getByRole("button", { name: /close/i }).first().click();
    await expect(page.getByText("Test facts content.")).not.toBeVisible();
  });
});
