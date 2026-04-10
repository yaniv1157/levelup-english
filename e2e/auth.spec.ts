import { test, expect } from "@playwright/test";

test.describe("Signup page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/signup");
  });

  test("loads with form fields", async ({ page }) => {
    await expect(page.locator("h1")).toContainText("Create your account");

    // All form inputs present
    await expect(page.locator("#displayName")).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.locator("#confirmPassword")).toBeVisible();

    // Submit button
    await expect(
      page.locator('button[type="submit"]', { hasText: "Sign up" })
    ).toBeVisible();

    // Google OAuth button
    await expect(
      page.locator("button", { hasText: "Continue with Google" })
    ).toBeVisible();
  });

  test("validates empty fields on submit", async ({ page }) => {
    // Click submit without filling anything — browser validation should prevent submission
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();

    // The displayName input has required attribute — browser shows validation popup
    const displayNameInput = page.locator("#displayName");
    const isInvalid = await displayNameInput.evaluate(
      (el: HTMLInputElement) => !el.checkValidity()
    );
    expect(isInvalid).toBe(true);
  });
});

test.describe("Login page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("loads with form fields", async ({ page }) => {
    await expect(page.locator("h1")).toContainText("Welcome back");

    // Form inputs
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();

    // Submit button
    await expect(
      page.locator('button[type="submit"]', { hasText: "Log in" })
    ).toBeVisible();

    // Forgot password link
    await expect(
      page.locator('a[href="/forgot-password"]')
    ).toBeVisible();

    // Google OAuth button
    await expect(
      page.locator("button", { hasText: "Continue with Google" })
    ).toBeVisible();
  });

  test("validates empty fields on submit", async ({ page }) => {
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();

    // The email input has required attribute
    const emailInput = page.locator("#email");
    const isInvalid = await emailInput.evaluate(
      (el: HTMLInputElement) => !el.checkValidity()
    );
    expect(isInvalid).toBe(true);
  });
});

test.describe("Forgot password page", () => {
  test("loads with form", async ({ page }) => {
    await page.goto("/forgot-password");

    await expect(page.locator("h1")).toContainText("Reset your password");
    await expect(page.locator("#email")).toBeVisible();
    await expect(
      page.locator('button[type="submit"]', { hasText: "Send reset link" })
    ).toBeVisible();
    await expect(
      page.locator('a[href="/login"]', { hasText: "Back to login" })
    ).toBeVisible();
  });
});
