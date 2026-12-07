import { expect, test } from "@playwright/test";
import pg from "pg";
import { PASSWORD, solveLevelOne, watchErrors } from "./helpers";

/* Where an exercise link was shared (ADR-027): four steps counted from it, with no identifier. */
async function query(sql: string, params: unknown[]) {
  const db = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await db.connect();
  try { return (await db.query(sql, params)).rows; } finally { await db.end(); }
}
// Steps sent at the same moment can land in any order: they are compared in the order a visitor takes them.
const ORDER = ["visit", "account", "run", "solved"];
const steps = async (ref: string) => (await query("select step, scenario, locale from ref_step where ref = $1", [ref])).sort((a, b) => ORDER.indexOf(a.step) - ORDER.indexOf(b.step));
const counted = (step: string) => ({ step, scenario: "saturation", locale: "es" });

test("a shared exercise link counts the visit, the account made from it, the first run and the pass, each once", async ({ page }) => {
  const errors = watchErrors(page);
  const ref = `e2e-${Date.now()}`;
  await page.goto(`/es/play/saturation?ref=${ref}`);
  await expect(page.locator(".gate-in")).toBeVisible();
  await expect.poll(() => steps(ref)).toEqual([counted("visit")]);
  // Creating the account keeps the place, and coming back to the exercise is not a second visit.
  await page.locator(".gate-in").getByRole("link", { name: "Crear cuenta gratis" }).click();
  await expect(page).toHaveURL(new RegExp(`/es/register\\?next=%2Fes%2Fplay%2Fsaturation%3Fref%3D${ref}$`));
  await page.locator("#auth-email").fill(`e2e-ref-${Date.now()}@example.com`);
  await page.locator("#auth-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/es/play/saturation\\?ref=${ref}$`));
  // The case was read on the way in, so the exercise opens on its workspace.
  await expect(page.locator(".verdict.fail")).toBeVisible();
  await expect.poll(() => steps(ref)).toEqual([counted("visit"), counted("account")]);
  // The starting design's own run is not the player's: the first run counted is one the player asks for.
  await solveLevelOne(page);
  await expect.poll(() => steps(ref)).toEqual([counted("visit"), counted("account"), counted("run"), counted("solved")]);
  await page.locator(".play-head button.primary").click();
  await expect(page.locator(".verdict.pass")).toBeVisible();
  await page.waitForTimeout(500);
  expect(await steps(ref)).toHaveLength(4);
  expect(errors).toEqual([]);
});

test("a link without a place, or with one that is not a plain name, counts nothing", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/es/play/saturation?ref=Ana%20P%C3%A9rez");
  await expect(page.locator(".gate-in")).toBeVisible();
  await expect(page.locator(".gate-in").getByRole("link", { name: "Crear cuenta gratis" })).toHaveAttribute("href", "/es/register?next=%2Fes%2Fplay%2Fsaturation");
  await page.waitForTimeout(500);
  expect(await query("select 1 from ref_step where ref like 'Ana%'", [])).toEqual([]);
  expect(errors).toEqual([]);
});
