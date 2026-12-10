import { expect, test, type Page } from "@playwright/test";
import { openLevel, openTools, PASSWORD, register, run, signIn, solveLevelOne, startCase, watchErrors } from "./helpers";

/** What the signed-in account keeps for a level, as the server says. */
async function saved(page: Page, id: string): Promise<{ passed: boolean; everPassed: boolean } | undefined> {
  const res = await page.request.get("/api/progress");
  if (!res.ok()) return undefined;
  return ((await res.json()) as { progress: { scenarioId: string; passed: boolean; everPassed: boolean }[] }).progress.find((p) => p.scenarioId === id);
}

// A new address for every run, so the test never depends on what an earlier run left in the database.
const email = `e2e-${Date.now()}@example.com`;

test.describe("accounts", () => {
  test("a visitor plays a level without an account, and the account made after the pass keeps it", async ({ page }) => {
    const errors = watchErrors(page);
    // Nothing asks for an account before playing (09).
    await openLevel(page, "saturation");
    await expect(page.locator(".save-card")).toHaveCount(0);
    await solveLevelOne(page);
    // Once solved, the offer to keep it; creating the account goes back to the level.
    const card = page.locator(".save-card");
    await expect(card).toContainText("Guarda tu avance y tus estrellas");
    await card.getByRole("link", { name: "Crear cuenta gratis" }).click();
    await expect(page).toHaveURL(/\/es\/register\?next=%2Fes%2Fplay%2Fsaturation$/);
    await page.locator("#auth-email").fill(`e2e-open-${Date.now()}@example.com`);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page).toHaveURL(/\/es\/play\/saturation$/);
    // The level opens on the design that solved it, and the account has it.
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(page.locator(".save-card")).toHaveCount(0);
    await expect.poll(async () => (await saved(page, "saturation"))?.everPassed).toBe(true);
    expect(errors).toEqual([]);
  });

  test("a level solved and then broken without an account reaches the account solved; signing out leaves nothing behind", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await page.locator("#node-inst").fill("1");
    await run(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(page.locator(".save-card")).toHaveCount(0);
    // An account made from the menu, later: all the browser played goes to it at once.
    await register(page, `e2e-broken-${Date.now()}@example.com`);
    await expect(page.locator(".board .count")).toHaveText("1 de 45 pasos");
    await expect.poll(async () => { const p = await saved(page, "saturation"); return p && { passed: p.passed, everPassed: p.everPassed }; }).toEqual({ passed: false, everPassed: true });
    // The last design is the one kept: the level opens broken, as it was left.
    await openLevel(page, "saturation");
    await page.locator(".avatar").click();
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page.locator(".landing")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("ductila.progress.v1"))).toBeNull();
    expect(errors).toEqual([]);
  });

  test("a visitor reads an incident's whole case without an account, plays it, and the case is not told twice", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/play/square-2017");
    const kase = page.locator("section.case");
    await expect(kase).toContainText("Jueves 16 de marzo de 2017");
    await expect(kase.locator(".case-timeline li")).toHaveCount(8);
    await expect(kase.locator(".case-role")).toContainText("Son las 11:30");
    await startCase(page);
    await expect(page.locator(".verdict")).toBeVisible();
    await expect(page.locator(".canvas")).toBeVisible();
    // Read once, the exercise opens on its workspace.
    await page.reload();
    await expect(page.locator(".verdict")).toBeVisible();
    await expect(kase).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("progress follows the account to another browser, and a replay gets a short link", async ({ page, browser }) => {
    const errors = watchErrors(page);
    await register(page, email);
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await openTools(page, "Compartir");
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
    await expect(second.locator(".board .count")).toHaveText("1 de 45 pasos");
    await second.goto("/es/play/saturation");
    await startCase(second);
    await expect(second.locator(".verdict.pass")).toBeVisible();
    await secondContext.close();
  });

  test("an account made from the door of a level opens that level, and the lists drop their marks", async ({ page }) => {
    const errors = watchErrors(page);
    // A design shared in the address travels through the door (09, amendment of 2026-12-10).
    await page.goto("/es/play/retry-storm#d=x");
    const door = page.locator("main.locked");
    await expect(door.getByRole("link", { name: "Crear cuenta gratis" })).toHaveAttribute("href", "/es/register?next=%2Fes%2Fplay%2Fretry-storm%23d%3Dx");
    await page.goto("/es/play/retry-storm");
    await door.getByRole("link", { name: "Crear cuenta gratis" }).click();
    await expect(page).toHaveURL(/\/es\/register\?next=%2Fes%2Fplay%2Fretry-storm$/);
    await page.locator("#auth-email").fill(`e2e-door-${Date.now()}@example.com`);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
    await expect(page).toHaveURL(/\/es\/play\/retry-storm$/);
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(page.locator("main.locked")).toHaveCount(0);
    // Signed in, every lesson opens and the lists mark nothing.
    await page.goto("/es/learn/what-a-cache-does");
    await expect(page.locator(".lesson-step")).toBeVisible();
    await page.goto("/es/exercises");
    await expect(page.locator(".library tbody tr").first()).toBeVisible();
    await expect(page.locator(".access, .visitor-card, .is-open, .is-locked, .state.shut")).toHaveCount(0);
    await page.goto("/es/learn");
    await expect(page.locator(".lesson-index li").first()).toBeVisible();
    await expect(page.locator(".access, .visitor-card, .is-open, .is-locked, .lock-corner")).toHaveCount(0);
    expect(errors).toEqual([]);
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

  test("an account deletes itself from its page, after typing its email, and cannot sign in again", async ({ page }) => {
    const errors = watchErrors(page);
    const address = `e2e-delete-${Date.now()}@example.com`;
    await register(page, address);
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await expect.poll(async () => (await saved(page, "saturation"))?.everPassed).toBe(true);
    // From the account menu.
    await page.getByRole("button", { name: "Cuenta" }).click();
    await page.locator("#account-menu").getByRole("link", { name: "Tu cuenta" }).click();
    await expect(page).toHaveURL(/\/es\/account$/);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    const button = page.getByRole("button", { name: "Borrar mi cuenta para siempre" });
    // A slip deletes nothing: the button waits for the account's own email.
    await expect(button).toBeDisabled();
    await page.locator("#delete-email").fill("otra@example.com");
    await expect(button).toBeDisabled();
    await page.locator("#delete-email").fill(address);
    await button.click();
    await expect(page.locator(".account-delete .ok")).toHaveText("Se borraron tu cuenta y todo lo que se guardaba para ella.");
    // Signed out, the browser's progress gone with it, and the address no longer signs in.
    expect((await page.request.get("/api/progress")).status()).toBe(401);
    await page.goto("/es");
    await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
    expect(errors).toEqual([]);
    // The refused sign-in is a 401, which the browser reports; that one is expected.
    await page.goto("/es/login");
    await page.locator("#auth-email").fill(address);
    await page.locator("#auth-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.locator(".auth-form [role=alert]")).toBeVisible();
  });

  test("the account page asks a signed-out visitor to sign in", async ({ page }) => {
    await page.goto("/es/account");
    await expect(page.getByText("No has entrado.")).toBeVisible();
    await expect(page.locator("#delete-email")).toHaveCount(0);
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
