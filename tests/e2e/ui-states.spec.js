import { test, expect } from "@playwright/test";
import { openNavMenuIfCollapsed } from "./helpers/nav.js";
import { analyzeResponse } from "./helpers/analyzeFixture.js";

const MOCK_ANALYZE_RESPONSE = analyzeResponse();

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
      body: JSON.stringify({}),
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

test.describe("SearchHistory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("after a search, scenario appears in history and clicking Re-run re-populates the input", async ({
    page,
  }) => {
    const scenario = "A person broke into a house at night and stole jewelry";
    await setupAndSearch(page);

    // History lives in the header nav (behind Menu on phones)
    await openNavMenuIfCollapsed(page);
    const historyBtn = page.locator("button", { hasText: /history/i });
    await expect(historyBtn).toBeVisible();
    await historyBtn.click();

    // History panel header should be visible
    await expect(
      page.getByText("Search History", { exact: true }),
    ).toBeVisible();

    // History entry div (not the textarea) should contain the query
    const historyEntry = page
      .locator("div")
      .filter({ hasText: new RegExp(`^${scenario.slice(0, 50)}`) })
      .first();
    await expect(historyEntry).toBeVisible();

    // Clicking Re-run closes the panel and re-populates the input
    await page.getByRole("button", { name: /re-run/i }).click();
    await expect(page.locator('[data-testid="scenario-input"]')).toHaveValue(
      scenario,
    );
  });
});

test.describe("CriminalCodeExplorer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("opening the explorer and searching returns matching sections", async ({
    page,
  }) => {
    // Open explorer via the Criminal Code button in the header
    await openNavMenuIfCollapsed(page);
    await page.getByRole("button", { name: /criminal code explorer/i }).click();

    // Explorer panel should be visible with its header span (exact match to avoid ambiguity)
    await expect(
      page.locator("span", { hasText: "Criminal Code of Canada" }),
    ).toBeVisible();

    // Type a search term
    await page
      .locator('input[placeholder*="Try a section number"]')
      .fill("theft");

    // Results count should appear
    await expect(page.locator("text=/Showing \\d+ result/")).toBeVisible({
      timeout: 3000,
    });
  });

  test("with no search, sections are browsable by topic and Code heading", async ({
    page,
  }) => {
    await openNavMenuIfCollapsed(page);
    await page.getByRole("button", { name: /criminal code explorer/i }).click();

    const theft = page.getByRole("button", {
      name: /Theft, Robbery & Break and Enter/,
    });
    await expect(theft).toHaveAttribute("aria-expanded", "false");
    await theft.click();
    await expect(theft).toHaveAttribute("aria-expanded", "true");

    // The Code's own heading groups the sections, and s. 322 sits under it
    await expect(page.getByText("Theft", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("s. 322", { exact: true })).toBeVisible();
  });

  test("the statute switcher browses the CDSA and YCJA", async ({ page }) => {
    await openNavMenuIfCollapsed(page);
    await page.getByRole("button", { name: /criminal code explorer/i }).click();

    await page.getByRole("button", { name: "CDSA", exact: true }).click();
    await expect(
      page.locator("span", { hasText: "Controlled Drugs and Substances Act" }),
    ).toBeVisible();
    await page.getByRole("button", { name: /Offences: Possession, Trafficking/ }).click();
    // CDSA s. 5 is trafficking, not the Criminal Code's s. 5
    await expect(page.getByText("s. 5", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "YCJA", exact: true }).click();
    await expect(
      page.locator("span", { hasText: "Youth Criminal Justice Act" }),
    ).toBeVisible();
    await page
      .locator('input[placeholder*="Try a section number"]')
      .fill("64");
    await expect(page.getByText("s. 64", { exact: true })).toBeVisible({ timeout: 3000 });
  });

  test("section with enriched data can be expanded to show Definition", async ({
    page,
  }) => {
    await openNavMenuIfCollapsed(page);
    await page.getByRole("button", { name: /criminal code explorer/i }).click();
    await expect(
      page.locator("span", { hasText: "Criminal Code of Canada" }),
    ).toBeVisible();

    // Search for 348 which has enriched data
    await page
      .locator('input[placeholder*="Try a section number"]')
      .fill("348");

    // The list updates 100ms after typing. Wait for the filtered list, or
    // the click below can land on a row from the list before it updated.
    await expect(page.getByText("s. 348", { exact: true })).toBeVisible({
      timeout: 3000,
    });

    // Wait for a Full notes tag to appear
    const fullNotesTag = page.locator("text=Full notes").first();
    await expect(fullNotesTag).toBeVisible({ timeout: 3000 });

    // Click the section row containing the Full notes tag
    await fullNotesTag
      .locator("xpath=ancestor::div[contains(@style,'padding: 14px')]")
      .first()
      .click();

    // Definition label should appear in expanded view
    await expect(
      page.getByText("Definition", { exact: true }).first(),
    ).toBeVisible({ timeout: 3000 });
  });
});

test.describe("ErrorMessage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("shows error message with non-empty text when analyze returns 500", async ({
    page,
  }) => {
    await page.route("/api/analyze", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Internal server error. Please try again.",
        }),
      });
    });

    await page
      .locator('[data-testid="scenario-input"]')
      .fill("A person broke into a house");
    await page.locator('[data-testid="research-submit"]').click();

    // The heading should appear
    await expect(page.getByText("Something went wrong", { exact: true })).toBeVisible({
      timeout: 10000,
    });

    // Error message text should be visible
    await expect(
      page.getByText("Internal server error. Please try again."),
    ).toBeVisible();

    // Try Again button should be present
    await expect(
      page.getByRole("button", { name: /try again/i }),
    ).toBeVisible();
  });

  test("clicking Try Again re-submits the request", async ({ page }) => {
    let callCount = 0;

    await page.route("/api/analyze", async (route) => {
      callCount++;
      if (callCount === 1) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            error: "Internal server error. Please try again.",
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(MOCK_ANALYZE_RESPONSE),
        });
      }
    });
    await page.route("/api/verify", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({}),
      });
    });

    await page
      .locator('[data-testid="scenario-input"]')
      .fill("A person broke into a house");
    await page.locator('[data-testid="research-submit"]').click();

    await expect(page.getByRole("button", { name: /try again/i })).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole("button", { name: /try again/i }).click();

    await expect(page.locator('[data-testid="results-section"]')).toBeVisible({
      timeout: 10000,
    });
    expect(callCount).toBe(2);
  });
});

test.describe("StagedLoading", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("loading indicator is visible while analyze request is in flight", async ({
    page,
  }) => {
    await page.route("/api/analyze", async (route) => {
      // Delay response so we can observe the loading state
      await new Promise((resolve) => setTimeout(resolve, 2000));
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
        body: JSON.stringify({}),
      });
    });

    await page
      .locator('[data-testid="scenario-input"]')
      .fill("A person broke into a house");
    await page.locator('[data-testid="research-submit"]').click();

    // First stage text should appear before response arrives
    await expect(page.getByText("Analyzing scenario...")).toBeVisible({
      timeout: 3000,
    });

    // Eventually results appear
    await expect(page.locator('[data-testid="results-section"]')).toBeVisible({
      timeout: 15000,
    });
  });
});
