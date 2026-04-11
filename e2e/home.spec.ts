import { test, expect } from "@playwright/test";

test.describe("Homepage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads with correct title", async ({ page }) => {
    await expect(page).toHaveTitle(
      "LevelUp — Practice English with Real People"
    );
  });

  test("hero section visible with CTA buttons", async ({ page }) => {
    // Hero heading
    const heading = page.locator("h1");
    await expect(heading).toBeVisible();
    await expect(heading).toContainText("Real People");

    // CTA buttons
    const signupCta = page.locator('a[href="/signup"]', {
      hasText: "Get Started Free",
    });
    await expect(signupCta).toBeVisible();

    const placementCta = page.locator('a[href="/placement-test"]', {
      hasText: "Take Placement Test",
    });
    await expect(placementCta).toBeVisible();
  });

  test("navigation links visible", async ({ page }) => {
    const header = page.locator("header");
    await expect(header).toBeVisible();

    // Logo
    await expect(header.locator('a[href="/"]')).toBeVisible();

    // Auth links in header (unauthenticated state)
    await expect(
      header.locator('a[href="/login"]', { hasText: "Log in" })
    ).toBeVisible();
    await expect(
      header.locator('a[href="/signup"]', { hasText: "Sign up" })
    ).toBeVisible();
  });

  test("features section visible", async ({ page }) => {
    // Check that feature cards are displayed
    await expect(page.getByText("CEFR level")).toBeVisible();
  });

  test("footer with copyright exists", async ({ page }) => {
    const footer = page.locator("footer");
    await expect(footer).toBeVisible();

    const currentYear = new Date().getFullYear().toString();
    await expect(footer).toContainText(currentYear);
    await expect(footer).toContainText("LevelUp");
    await expect(footer).toContainText("All rights reserved");
  });
});
