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
    await expect(heading).toContainText("real");
    await expect(heading).toContainText("progress");

    // CTA buttons
    const signupCta = page.locator('a[href="/signup"]', {
      hasText: "Start now",
    });
    await expect(signupCta).toBeVisible();

    const loginCta = page.locator('a[href="/login"]', {
      hasText: "I already have an account",
    });
    await expect(loginCta).toBeVisible();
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

  test("CEFR level bar visible", async ({ page }) => {
    // Check that all 6 CEFR levels are displayed
    const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
    for (const level of levels) {
      await expect(page.getByText(level, { exact: true }).first()).toBeVisible();
    }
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
