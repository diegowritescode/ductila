import { expect, test as base, type Page } from "@playwright/test";

/** Opens a level and waits for the first run, which always fails: every level starts broken. */
export async function openLevel(page: Page, id: string, locale = "es") {
  await page.goto(`/${locale}/play/${id}`);
  await startCase(page);
  await expect(page.locator(".verdict.fail")).toBeVisible();
}

/** An exercise with a case opens with it the first time: start the exercise. One without a case opens on its workspace. */
export async function startCase(page: Page) {
  const kase = page.locator("section.case");
  await expect(page.locator("section.case, .verdict").first()).toBeVisible();
  if (!(await kase.isVisible())) return;
  // The button works once the page is interactive: try again until the case gives way to the workspace.
  await expect(async () => {
    await kase.locator(".case-actions button").click();
    await expect(kase).toBeHidden({ timeout: 1000 });
  }).toPass();
}

/** Presses "Run" and waits for the verdict of that run. */
export async function run(page: Page) {
  const button = page.locator(".play-head button.primary");
  await button.click();
  await expect(button).toBeEnabled();
  await expect(page.locator(".verdict.pass, .verdict.fail")).toBeVisible();
}

/** Unfolds "More tools" on a level's page: comparing, sharing, the design review, export and import. */
export async function openTools(page: Page, tab?: "Comparar" | "Compartir" | "Revisión" | "Archivo") {
  const tools = page.locator("details.tools");
  if ((await tools.getAttribute("open")) === null) await tools.locator(":scope > summary").click();
  await expect(tools).toHaveAttribute("open", "");
  // One tool at a time: the comparison first, the others behind their tabs.
  if (tab) {
    await tools.getByRole("tab", { name: tab }).click();
    await expect(tools.getByRole("tab", { name: tab })).toHaveAttribute("aria-selected", "true");
  }
}

/** Selects a component on the canvas by its name. */
export const select = (page: Page, name: string) => page.locator(".comp-name", { hasText: name }).click();

/** Level 1's fix: a second instance of the API. */
export async function solveLevelOne(page: Page) {
  await select(page, "API");
  await page.locator("#node-inst").fill("2");
  await run(page);
  await expect(page.locator(".verdict.pass")).toBeVisible();
}

export const PASSWORD = "e2e-password-1";

/** Creates an account through the real form, which also signs in. */
export async function register(page: Page, email: string) {
  await page.goto("/es/register");
  await page.locator("#auth-email").fill(email);
  await page.locator("#auth-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page.locator(".board")).toBeVisible();
}

/** Signs in through the real form, to an account that exists. */
export async function signIn(page: Page, email: string) {
  await page.goto("/es/login");
  await page.locator("#auth-email").fill(email);
  await page.locator("#auth-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.locator(".board")).toBeVisible();
}

let made = 0;
/** Creates an account through the API and leaves the page's browser signed in. */
export async function newAccount(page: Page): Promise<string> {
  const email = `e2e-${Date.now()}-${made++}@example.com`;
  const res = await page.request.post("/api/auth/sign-up/email", { data: { name: "E2E", email, password: PASSWORD }, headers: { origin: "http://localhost:4311" } });
  expect(res.status(), await res.text()).toBe(200);
  return email;
}

/**
 * `test` for the specs that play: a level is played only by someone signed in, so every test starts with
 * an account of its own. A page of `browser.newContext()` is a visitor without one.
 */
export const test = base.extend<{ account: string }>({
  account: [async ({ page }, use) => { await use(await newAccount(page)); }, { auto: true }],
});

/** Fails the test on any page error or console error, except the ones a test expects. */
export function watchErrors(page: Page, allow: RegExp[] = []): string[] {
  const errors: string[] = [];
  // Next.js fetches the pages behind the links on screen ahead of time. When the test leaves the page, Firefox
  // and WebKit report each of those fetches they cut short as an error, each in its own words. The navigation
  // itself is not affected.
  // The id after _rsc= can hold a hyphen ("_rsc=NaGnHFzDo-ElI_Rk"), which \w alone missed.
  // The same happens to the session check of the sign-in library when a page navigates away while it is asking.
  // Firefox does the same to the engine's worker when a page reloads while the worker is still loading its
  // scripts: it reports the cut-short load as NS_BINDING_ABORTED. The reloaded page starts a new worker.
  // WebKit reports as an error that a resize observer (the canvas library has one) could not deliver every
  // notification in one frame. The browser delivers the rest in the next frame; nothing is lost.
  const always = [/^Failed to fetch RSC payload for .* Falling back to browser navigation/, /^ResizeObserver loop completed with undelivered notifications/, /[?&]_rsc=[\w-]+ due to access control checks\.$/, /\/api\/auth\/get-session due to access control checks\.$/, /^"NS_BINDING_ABORTED: " \{file: "[^"]*\/_next\/static\/chunks\//];
  const add = (text: string) => { if (![...always, ...allow].some((a) => a.test(text))) errors.push(text); };
  // Playwright's own script checks what a click will hit. In WebKit it can throw while the page is laying itself
  // out, and the page reports that as its own error. It is the test tool's, not the app's.
  page.on("pageerror", (e) => { if (!/\bexpectHitTarget\b/.test(e.stack ?? "")) add(e.message); });
  page.on("console", (m) => { if (m.type() === "error") add(m.text()); });
  return errors;
}
