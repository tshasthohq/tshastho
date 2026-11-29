import { test, expect } from "@playwright/test";

// Read-only smoke tests: they never create, change or delete data.

test.describe("blood pages load", () => {
  const pages: [string, RegExp][] = [
    ["/blood-bank", /blood/i],
    ["/blood-bank/banks", /blood bank/i],
    ["/blood-bank/camps", /donation camps/i],
    ["/blood-bank/disclaimer", /medical and safety notice/i],
    ["/privacy", /blood donation information/i],
    ["/terms", /blood donation features/i],
  ];
  for (const [path, text] of pages) {
    test(`page ${path}`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBeLessThan(400);
      await expect(page.locator("body")).toContainText(text);
    });
  }

  test("request page asks visitors to log in", async ({ page }) => {
    await page.goto("/blood-bank/request");
    await expect(page.getByText("Please log in to post a blood request.")).toBeVisible();
  });
});

test.describe("blood api guards", () => {
  test("public lists respond", async ({ request }) => {
    for (const u of ["/api/blood/requests", "/api/blood/banks", "/api/blood/camps"]) {
      expect((await request.get(u)).status(), u).toBe(200);
    }
  });

  test("writes need login", async ({ request }) => {
    expect((await request.post("/api/blood/requests", { data: {} })).status()).toBe(401);
    expect((await request.post("/api/blood/reports", { data: {} })).status()).toBe(401);
    expect((await request.post("/api/blood/camps/x/signup")).status()).toBe(401);
    expect((await request.get("/api/blood/plans")).status()).toBe(401);
    expect((await request.delete("/api/blood/donor-data", { data: { confirm: "DELETE" } })).status()).toBe(401);
  });

  test("bank and admin apis are closed to visitors", async ({ request }) => {
    for (const u of ["/api/blood-bank/camps", "/api/blood-bank/location", "/api/admin/blood/analytics", "/api/admin/blood/reports"]) {
      expect([401, 403], u).toContain((await request.get(u)).status());
    }
  });

  test("cron endpoints reject a missing secret", async ({ request }) => {
    for (const u of ["camp-reminders", "plan-reminders", "request-followups", "reminders"]) {
      expect((await request.post(`/api/internal/blood/${u}`)).status(), u).toBe(401);
    }
  });
});
