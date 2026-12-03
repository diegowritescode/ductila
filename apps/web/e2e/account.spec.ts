import { expect, test } from "@playwright/test";
import { openLevel, signIn, solveLevelOne, watchErrors } from "./helpers";

// A new address for every run, so the test never depends on what an earlier run left in the database.
const email = `e2e-${Date.now()}@example.com`;

test.describe("playing with an account", () => {
  test("progress follows the account to another browser, and a replay gets a short link", async ({ page, browser }) => {
    const errors = watchErrors(page);
    await signIn(page, email);
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await page.getByRole("button", { name: "Crear link" }).click();
    const link = await page.locator("#share-link").inputValue();
    expect(link).toMatch(/\/es\/r\/[A-Za-z0-9]{10}$/);
    expect(errors).toEqual([]);

    // Someone without an account opens the short link.
    const visitorContext = await browser.newContext();
    const visitor = await visitorContext.newPage();
    await visitor.goto(link);
    await expect(visitor.locator(".badge.verified")).toBeVisible();
    // The link preview of a stored run has its own picture, which says whether the design held.
    expect(await visitor.locator('meta[property="og:image"]').first().getAttribute("content")).toBe(`${link}/opengraph-image`);
    const picture = await visitor.request.get(`${link}/opengraph-image`);
    expect(picture.status()).toBe(200);
    expect(picture.headers()["content-type"]).toContain("image/png");
    // The stored run in the embeddable player: its attribution opens the short link.
    const id = link.split("/").pop()!;
    await visitor.goto(`/embed/es/r/${id}`);
    await expect(visitor.locator(".embed-verdict")).toHaveText("Aguantó");
    await expect(visitor.locator(".embed-by")).toHaveAttribute("href", `/es/r/${id}`);
    await visitorContext.close();
    // The code to paste names the stored run by its id.
    await page.getByText("Insertar en una página").click();
    expect(await page.locator("#embed-code").inputValue()).toContain(`<ductila-player replay="${id}" lang="es">`);

    // The same person signs in from a browser that has never seen the app.
    const secondContext = await browser.newContext();
    const second = await secondContext.newPage();
    await second.goto("/es");
    await expect(second.locator("h2 .count").first()).toHaveText("0 de 10 resueltos");
    await signIn(second, email);
    await second.goto("/es");
    await expect(second.locator("h2 .count").first()).toHaveText("1 de 10 resueltos");
    await second.goto("/es/play/saturation");
    await expect(second.locator(".verdict.pass")).toBeVisible();
    await secondContext.close();
  });

  test("signing out goes back to this browser's own progress", async ({ page }) => {
    await signIn(page, `e2e-out-${Date.now()}@example.com`);
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page.locator("a.account")).toHaveText("Entrar");
  });

  test("the API refuses a signed-out write and an unknown replay id", async ({ page, request }) => {
    await page.goto("/es");
    const put = await request.put("/api/progress", { data: { scenarioId: "saturation", design: {} }, headers: { origin: "http://localhost:4311" } });
    expect(put.status()).toBe(401);
    const missing = await page.goto("/es/r/doesNotExist1");
    expect(missing?.status()).toBe(404);
    expect((await request.get("/es/r/doesNotExist1/opengraph-image")).status()).toBe(404);
  });
});
