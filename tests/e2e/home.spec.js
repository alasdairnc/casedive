import { test, expect } from "@playwright/test";

test.describe("Home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads and shows core UI elements", async ({ page }) => {
    await expect(page.getByAltText(/casedive/i)).toBeVisible();
    await expect(page.locator('[data-testid="scenario-input"]')).toBeVisible();
    await expect(
      page.getByPlaceholder(/Police stopped my car/),
    ).toBeVisible();
    await expect(
      page.locator("button").filter({ hasText: /research/i }),
    ).toBeVisible();
  });

  test("shows character count near input limit", async ({ page }) => {
    await page.locator('[data-testid="scenario-input"]').fill("a".repeat(4500));
    await expect(page.getByText(/^500$/)).toBeVisible();
  });

  test("filters are visible with default values", async ({ page }) => {
    await expect(
      page.getByRole("combobox", { name: /jurisdiction/i }),
    ).toHaveValue("all");
    await expect(
      page.getByRole("combobox", { name: /court level/i }),
    ).toHaveValue("all");
    await expect(
      page.getByRole("combobox", { name: /date range/i }),
    ).toHaveValue("all");
  });

  test("research button is disabled when scenario is empty", async ({
    page,
  }) => {
    const btn = page.locator("button").filter({ hasText: /research/i });
    await expect(btn).toBeDisabled();
  });

  test("shows disclaimer in footer", async ({ page }) => {
    await expect(
      page.getByText(/Educational tool only .* not legal advice/i),
    ).toBeVisible();
  });

  test("the arrested or charged link leaves the address alone", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /arrested or charged/i }).click();
    const heading = page.getByRole("heading", { name: /arrested or charged/i });
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
    expect(new URL(page.url()).hash).toBe("");
  });
});
