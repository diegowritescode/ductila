import { expect, test } from "@playwright/test";
import { openLevel, openTools, PASSWORD, register, signIn, solveLevelOne, startCase, watchErrors } from "./helpers";

// A new address for every run, so the test never depends on what an earlier run left in the database.
const email = `e2e-${Date.now()}@example.com`;

test.describe("accounts", () => {
  test("a visitor reads what a level is about, and plays it after creating an account", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/play/saturation");
    // The level is described, and the editor is not there.
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Más tráfico que servidores");
    await expect(page.locator(".gate-in")).toBeVisible();
    await expect(page.locator(".canvas")).toHaveCount(0);
    // Creating the account goes back to the level that was asked for.
    await page.locator(".gate-in").getByRole("link", { name: "Crear cuenta gratis" }).click();
    await expect(page).toHaveURL(/\/es\/register\?next=%2Fes%2Fplay%2Fsaturation$/);
    await page.locator("#auth-email").fill(`e2e-gate-${Date.now()}@example.com`);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page).toHaveURL(/\/es\/play\/saturation$/);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a visitor reads an incident's whole case without an account, and the exercise does not tell it twice", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/play/square-2017");
    const kase = page.locator("section.case");
    await expect(kase).toContainText("Jueves 16 de marzo de 2017");
    await expect(kase.locator(".case-timeline li")).toHaveCount(8);
    await expect(kase.locator(".case-role")).toContainText("Son las 11:30");
    await expect(page.locator(".gate-in")).toBeVisible();
    await expect(page.locator(".canvas")).toHaveCount(0);
    // After creating the account, the exercise opens on its workspace: the case was read on the way in.
    await page.locator(".gate-in").getByRole("link", { name: "Crear cuenta gratis" }).click();
    await page.locator("#auth-email").fill(`e2e-case-${Date.now()}@example.com`);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page).toHaveURL(/\/es\/play\/square-2017$/);
    await expect(page.locator(".verdict")).toBeVisible();
    await expect(kase).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("progress follows the account to another browser, and a replay gets a short link", async ({ page, browser }) => {
    const errors = watchErrors(page);
    await register(page, email);
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await openTools(page);
    await page.getByRole("button", { name: "Crear link" }).click();
    const link = await page.locator("#share-link").inputValue();
    expect(link).toMatch(/\/es\/r\/[A-Za-z0-9]{10}$/);
    expect(errors).toEqual([]);

    // Someone without an account opens the short link: a shared run is public.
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
    await signIn(second, email);
    // The path follows the account; the lessons seen stay in the browser that saw them.
    await expect(second.locator(".board .count")).toHaveText("1 de 31 pasos");
    await second.goto("/es/play/saturation");
    await startCase(second);
    await expect(second.locator(".verdict.pass")).toBeVisible();
    await secondContext.close();
  });

  test("a wrong password and an address already taken are refused, each with its reason", async ({ page }) => {
    const taken = `e2e-taken-${Date.now()}@example.com`;
    await register(page, taken);
    await page.locator(".avatar").click();
    await page.getByRole("button", { name: "Salir" }).click();
    // Signed out, the home page is the landing page again.
    await expect(page.locator(".landing")).toBeVisible();
    await expect(page.locator(".landing .nav").getByRole("link", { name: "Entrar" })).toBeVisible();

    await page.goto("/es/login");
    await page.locator("#auth-email").fill(taken);
    await page.locator("#auth-password").fill("not-the-password");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.locator(".auth-form [role=alert]")).toContainText("no corresponden a una cuenta");

    await page.getByRole("link", { name: "Créala" }).click();
    await expect(page).toHaveURL(/\/es\/register$/);
    await page.locator("#auth-email").fill(taken);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page.locator(".auth-form [role=alert]")).toContainText("Ya hay una cuenta con ese correo");
    // A password shorter than the minimum never leaves the browser.
    await page.locator("#auth-email").fill(`e2e-short-${Date.now()}@example.com`);
    await page.locator("#auth-password").fill("corta");
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page).toHaveURL(/\/es\/register$/);
    expect(await page.locator("#auth-password").evaluate((el: HTMLInputElement) => el.validity.tooShort)).toBe(true);
  });

  test("after signing in, only a page of this site is opened", async ({ page }) => {
    const address = `e2e-next-${Date.now()}@example.com`;
    await page.goto("/es/register?next=https://evil.example/");
    await page.locator("#auth-email").fill(address);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page).toHaveURL(/localhost:4311\/es$/);
    // Someone signed in has nothing to do on the sign-in page.
    await page.goto("/es/login?next=//evil.example");
    await expect(page).toHaveURL(/localhost:4311\/es$/);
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
