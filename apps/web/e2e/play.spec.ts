import { expect, test } from "@playwright/test";
import { openLevel, run, select, solveLevelOne, watchErrors } from "./helpers";

test.describe("playing without an account", () => {
  test("the home page lists the levels and the incidents, in both languages", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es");
    await expect(page.locator("ol.levels").nth(0).locator("li")).toHaveCount(10);
    await expect(page.locator("ol.levels").nth(1).locator("li")).toHaveCount(3);
    await expect(page.getByRole("heading", { name: /Incidentes reales/ })).toBeVisible();
    await page.goto("/en");
    await expect(page.getByRole("heading", { name: /Real incidents/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a level starts broken, the fix passes, and the result is remembered in this browser", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await expect(page.locator(".verdict li.bad").first()).toBeVisible();
    await solveLevelOne(page);
    await expect(page.locator(".card.lesson")).toBeVisible();

    await page.goto("/es");
    await expect(page.locator("h2 .count").first()).toHaveText("1 de 10 resueltos");
    // Coming back, the saved design is restored and runs again.
    await page.goto("/es/play/saturation");
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a design over the level's limit is refused with a reason", async ({ page }) => {
    await openLevel(page, "saturation");
    await select(page, "API");
    await page.locator("#node-inst").fill("5");
    await run(page);
    await expect(page.locator(".verdict.fail")).toContainText("api");
  });

  test("comparing shows that the fix is better on the same traffic", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    const card = page.locator(".compare");
    await card.getByRole("button", { name: "Comparar A con B" }).click();
    await expect(card.locator(".cmp-verdict")).toHaveText("Sin diferencia clara");

    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await expect(card.locator(".cmp-result.stale")).toBeVisible();
    await card.getByRole("button", { name: "Comparar A con B" }).click();
    await expect(card.locator(".cmp-verdict")).toHaveText("B es mejor: el diseño actual");
    await expect(card.locator(".cmp-result.stale")).toHaveCount(0);
    await expect(card.locator("tbody tr").first()).toContainText("0 / 5");
    await expect(card.locator("tbody tr").first()).toContainText("5 / 5");
    await expect(card.locator(".cmp-seeds li.ok")).toHaveCount(5);
    expect(errors).toEqual([]);
  });

  test("a shared link reproduces the run for someone else", async ({ page, browser }) => {
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await page.getByRole("button", { name: "Crear link" }).click();
    const link = await page.locator("#share-link").inputValue();
    expect(link).toContain("/es/replay#");

    const other = await browser.newContext();
    const visitor = await other.newPage();
    const errors = watchErrors(visitor);
    await visitor.goto(link);
    await expect(visitor.locator(".badge.verified")).toBeVisible();
    await expect(visitor.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
    await other.close();
  });

  test("a link that was changed by hand is not shown as verified", async ({ page }) => {
    await page.goto("/es/replay#not-a-replay");
    await expect(page.locator(".badge.verified")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("no es un replay válido");
  });

  test("component names follow the page language", async ({ page }) => {
    await openLevel(page, "sale-day");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Base de datos", "Correos"]);
    await expect(page.locator(".verdict li")).toHaveCount(2);
    await openLevel(page, "sale-day", "en");
    await expect(page.locator(".comp-name")).toHaveText(["Client", "API", "Database", "Mailer"]);
  });

  test("an incident cites its source and can be solved", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "heroku-2013");
    await expect(page.locator(".card.source a")).toHaveAttribute("href", "https://www.heroku.com/blog/routing_performance_update/");
    await select(page, "Router");
    await page.locator("#node-algo").selectOption("leastConnections");
    await run(page);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("the isometric view draws the run", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await page.getByRole("button", { name: "Isométrica" }).click();
    await expect(page.locator(".canvas canvas")).toBeVisible();
    await expect(page.locator(".canvas")).toContainText("API");
    expect(errors).toEqual([]);
  });
});
