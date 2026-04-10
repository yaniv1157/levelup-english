import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
  test('clicking "Sign up" from homepage navigates to /signup', async ({
    page,
  }) => {
    await page.goto("/");

    // Click the header "Sign up" link
    const signupLink = page
      .locator("header")
      .locator('a[href="/signup"]', { hasText: "Sign up" });
    await signupLink.click();

    await expect(page).toHaveURL("/signup");
    await expect(page.locator("h1")).toContainText("Create your account");
  });

  test('clicking "Log in" from homepage navigates to /login', async ({
    page,
  }) => {
    await page.goto("/");

    const loginLink = page
      .locator("header")
      .locator('a[href="/login"]', { hasText: "Log in" });
    await loginLink.click();

    await expect(page).toHaveURL("/login");
    await expect(page.locator("h1")).toContainText("Welcome back");
  });

  test("unauthenticated user redirected from /members to /login", async ({
    page,
  }) => {
    await page.goto("/members");

    // Middleware redirects to /login with redirect param
    await expect(page).toHaveURL(/\/login/);
  });

  test("unauthenticated user redirected from /chat to /login", async ({
    page,
  }) => {
    await page.goto("/chat");

    // Middleware redirects to /login with redirect param
    await expect(page).toHaveURL(/\/login/);
  });
});
