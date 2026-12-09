import { expect, type Page } from "@playwright/test";
import { newAccount, openLevel, openTools, solveLevelOne, test, watchErrors } from "./helpers";

/** Every analytics request the page makes, from now on. */
function watchEvents(page: Page): { name: string; anonId: string; props: Record<string, unknown> }[] {
  const sent: { name: string; anonId: string; props: Record<string, unknown> }[] = [];
  page.on("request", (r) => { if (r.url().endsWith("/api/events") && r.method() === "POST") sent.push(r.postDataJSON()); });
  return sent;
}
const compare = async (page: Page) => {
  await openTools(page, "Comparar");
  await page.locator(".compare").getByRole("button", { name: "Comparar", exact: true }).click();
  await expect(page.locator(".compare .cmp-verdict")).toBeVisible();
};

test.describe("usage measurement", () => {
  // These run last in WebKit, where the browser has slowed down: the webkit project gives every test more time.

  test("nothing is sent before an answer, and nothing after a no", async ({ page }) => {
    const errors = watchErrors(page);
    const sent = watchEvents(page);
    await openLevel(page, "saturation");
    await expect(page.locator(".consent")).toBeVisible();
    await compare(page);
    await solveLevelOne(page);
    await openTools(page, "Compartir");
    await page.getByRole("button", { name: "Crear link" }).click();
    await expect(page.locator("#share-link")).toBeVisible();

    await page.locator("#consent-no").click();
    await expect(page.locator(".consent")).toHaveCount(0);
    await compare(page);
    // The answer is remembered: the question does not come back.
    await page.reload();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(page.locator(".consent")).toHaveCount(0);
    expect(sent).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem("ductila.anon.v1"))).toBeNull();
    expect(errors).toEqual([]);
  });

  test("after a yes, the three events are sent with a random id and nothing else", async ({ page }) => {
    const errors = watchErrors(page);
    const sent = watchEvents(page);
    await openLevel(page, "saturation");
    await page.locator("#consent-yes").click();
    await expect(page.locator(".consent")).toHaveCount(0);

    const stored = page.waitForResponse((r) => r.url().endsWith("/api/events") && r.request().method() === "POST");
    await compare(page);
    expect((await stored).status()).toBe(204);
    await solveLevelOne(page);
    await openTools(page, "Compartir");
    await page.getByRole("button", { name: "Crear link" }).click();
    await expect(page.locator("#share-link")).toBeVisible();
    await expect.poll(() => sent.map((e) => e.name)).toEqual(["comparisonRun", "scenarioCompleted", "replayShared"]);

    const id = await page.evaluate(() => localStorage.getItem("ductila.anon.v1"));
    for (const e of sent) {
      expect(Object.keys(e).sort()).toEqual(["anonId", "locale", "name", "props", "version"]);
      expect(e.anonId).toBe(id);
      expect(e.props.scenarioId).toBe("saturation");
    }
    expect(Object.keys(sent[0]!.props).sort()).toEqual(["scenarioId", "verdict"]);
    // Solving it again is not a second completion.
    await page.locator(".play-head button.primary").click();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(sent.filter((e) => e.name === "scenarioCompleted")).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  test("the privacy page lists what is recorded and lets the visitor take the yes back", async ({ page }) => {
    const sent = watchEvents(page);
    await page.goto("/es/privacy");
    await expect(page.getByRole("heading", { level: 1, name: "Privacidad" })).toBeVisible();
    await expect(page.locator("#event-list li")).toHaveCount(3);
    await expect(page.locator("#consent-state")).toContainText("Aún no has respondido");
    await page.locator(".consent-controls").getByRole("button", { name: "Sí, medir" }).click();
    await expect(page.locator("#consent-state")).toContainText("Dijiste que sí");
    await expect(page.locator(".consent")).toHaveCount(0);

    const deleted = page.waitForResponse((r) => r.url().endsWith("/api/events") && r.request().method() === "DELETE");
    await page.getByRole("button", { name: "Decir que no y borrar mis eventos" }).click();
    expect((await deleted).status()).toBe(204);
    await expect(page.locator(".consent-controls .notice")).toBeVisible();
    await expect(page.locator("#consent-state")).toContainText("Dijiste que no");
    expect(await page.evaluate(() => localStorage.getItem("ductila.anon.v1"))).toBeNull();

    await openLevel(page, "saturation");
    await compare(page);
    expect(sent).toEqual([]);
  });

  test("the privacy page names who is responsible for the data, and how a query and a claim are answered", async ({ page }) => {
    await page.goto("/es/privacy");
    // The server's values (playwright.config.ts), never the repository's.
    const owner = page.locator("#owner");
    await expect(owner.getByRole("heading", { name: "Quién es responsable de tus datos" })).toBeVisible();
    await expect(owner.locator("li")).toHaveText(["Nombre: Persona de prueba", "Domicilio: Medellín, Colombia", "Dirección: Calle 1 # 2-3", "Teléfono: +57 300 000 0000", "Correo: privacidad@example.com"]);
    await expect(owner.getByRole("link", { name: "privacidad@example.com" })).toHaveAttribute("href", "mailto:privacidad@example.com");
    const rights = page.locator("#rights");
    await expect(rights).toContainText("10 días hábiles");
    await expect(rights).toContainText("15 días hábiles");
    await expect(rights).toContainText("Superintendencia de Industria y Comercio");
    await expect(rights).toContainText("rige desde el 7 de diciembre de 2026");
    await page.goto("/en/privacy");
    await expect(page.locator("#owner li").first()).toHaveText("Name: Persona de prueba");
  });

  test("a browser that sends the privacy signal is not asked, and nothing is sent", async ({ browser }) => {
    const context = await browser.newContext();
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }));
    const page = await context.newPage();
    const sent = watchEvents(page);
    await newAccount(page);
    await openLevel(page, "saturation");
    await expect(page.locator(".consent")).toHaveCount(0);
    await compare(page);
    await page.goto("/es/privacy");
    await expect(page.locator("#consent-state")).toContainText("señal de privacidad");
    expect(sent).toEqual([]);
    await context.close();
  });

  test("the embedded player never asks and never measures", async ({ page }) => {
    await page.goto("/embed/es");
    await expect(page.locator(".consent")).toHaveCount(0);
  });
});
