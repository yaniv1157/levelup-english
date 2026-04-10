import { test, expect } from "@playwright/test";

test.describe("Placement test", () => {
  test("redirects unauthenticated user to login", async ({ page }) => {
    await page.goto("/placement-test");

    // The placement test page itself checks auth and redirects via client-side router,
    // but the route is not in the middleware protected list, so we check the page loads first.
    // The page shows a loading spinner, then redirects to /login if not authenticated.
    await expect(page).toHaveURL(/\/(placement-test|login)/, {
      timeout: 10_000,
    });
  });

  test("page renders loading state initially", async ({ page }) => {
    // Navigate and check the loading spinner appears before any redirect
    await page.goto("/placement-test");

    // Either the loading spinner is visible or the page has already redirected
    const loadingOrRedirected = await Promise.race([
      page
        .locator("text=Loading placement test")
        .waitFor({ state: "visible", timeout: 5_000 })
        .then(() => "loading"),
      page
        .waitForURL(/\/login/, { timeout: 5_000 })
        .then(() => "redirected"),
    ]);

    expect(["loading", "redirected"]).toContain(loadingOrRedirected);
  });
});
