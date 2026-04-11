import { test, expect } from "@playwright/test";

test.describe("Dashboard", () => {
  test("unauthenticated user redirected from /dashboard to /login", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    // Dashboard requires auth — middleware should redirect to /login
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });

  test("/dashboard page exists and returns valid response", async ({
    request,
  }) => {
    // Verify the route exists (will return 200 or 307 redirect, not 404)
    const response = await request.get("/dashboard");
    expect([200, 307, 302, 308]).toContain(response.status());
  });
});
