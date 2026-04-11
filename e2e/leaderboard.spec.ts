import { test, expect } from "@playwright/test";

test.describe("Leaderboard", () => {
  test("/leaderboard page exists and returns valid response", async ({
    request,
  }) => {
    const response = await request.get("/leaderboard");
    expect([200, 307, 302, 308]).toContain(response.status());
  });

  test("unauthenticated user can view leaderboard", async ({ page }) => {
    await page.goto("/leaderboard");

    // Leaderboard is public — should NOT redirect to /login
    await expect(page).toHaveURL(/\/leaderboard/);

    // Page should render meaningful content
    const heading = page.locator("h1");
    await expect(heading).toBeVisible({ timeout: 10_000 });
  });

  test("leaderboard shows category tabs", async ({ page }) => {
    await page.goto("/leaderboard");

    await expect(page.getByText("Top Speakers")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("Most Helpful")).toBeVisible();
  });
});
