import { expect, test } from "@playwright/test";
import pg from "pg";
import { watchErrors } from "./helpers";

/* The waitlist experiment (ADR-026): four messages, one drawn per visit, and a list with an authorization. */
const ENGLISH_TITLES = [
  "Design the system. The judge runs it and tells you whether it holds.",
  "Fix the outages that took down Slack, Heroku and Square.",
  "Find the simplest design that holds.",
  "Prepare your system design round by running what you draw.",
];

async function query(sql: string, params: unknown[]) {
  const db = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await db.connect();
  try { return (await db.query(sql, params)).rows; } finally { await db.end(); }
}

test.describe("the waitlist", () => {
  test("a visit draws one of the four messages and is counted, with where the link was shared and nothing else", async ({ page }) => {
    const errors = watchErrors(page);
    const ref = `e2e-${Date.now()}`;
    await page.goto(`/en/waitlist?ref=${ref}`);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    const title = (await page.getByRole("heading", { level: 1 }).textContent()) ?? "";
    expect(ENGLISH_TITLES).toContain(title);
    const variant = await page.locator("main.wait").getAttribute("data-variant");
    await expect.poll(() => query("select variant, locale from waitlist_visit where ref = $1", [ref])).toEqual([{ variant, locale: "en" }]);
    // The page asks its own question, so the usage-measurement banner stays away.
    await expect(page.locator(".consent")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("joining needs the authorization; the address is kept once, and a preview link is not counted as a visit", async ({ page }) => {
    const errors = watchErrors(page);
    const ref = `e2e-preview-${Date.now()}`;
    const email = `e2e-wait-${Date.now()}@example.com`;
    await page.goto(`/es/waitlist?m=incidents&ref=${ref}`);
    const card = page.locator(".wait-card");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Arregla las caídas que tumbaron a Slack, Heroku y Square.");
    await card.getByLabel("Tu correo").fill(email);
    await card.getByRole("button", { name: "Apúntame" }).click();
    await expect(card.getByRole("alert")).toHaveText("Para apuntarte, marca la autorización.");
    await card.getByRole("checkbox").check();
    await card.getByRole("button", { name: "Apúntame" }).click();
    await expect(card.getByRole("status")).toContainText("Listo, estás en la lista.");
    await expect(card.getByRole("link", { name: /lee el caso de Square/ })).toHaveAttribute("href", "/es/play/square-2017");
    expect(await query("select variant, locale, ref, assigned from waitlist_signup where email = $1", [email])).toEqual([{ variant: "incidents", locale: "es", ref, assigned: "link" }]);
    expect(await query("select 1 from waitlist_visit where ref = $1", [ref])).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("the privacy page says what the list keeps, and nothing on the site links to the page", async ({ page, request }) => {
    await page.goto("/es/privacy#waitlist");
    await expect(page.locator("#waitlist")).toContainText("24 meses");
    await page.goto("/es");
    await expect(page.locator('a[href*="waitlist"]')).toHaveCount(0);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain("waitlist");
  });
});
