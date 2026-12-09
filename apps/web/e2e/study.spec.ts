import { expect, test, type Page } from "@playwright/test";
import pg from "pg";
import { newAccount, watchErrors } from "./helpers";

/* The E-12 study (ADR-025): no account, one part after the other, every part saved on the server. */
test.use({ reducedMotion: "reduce" });
// A reload while the next part's code is still loading: Firefox reports each script and worker it cut
// short as an error, in more than one wording (from the page, or from Playwright's own worker hook).
// WebKit reports each code chunk it cut short as a NetworkError that says only "Load failed", or as a chunk it
// "cannot load due to access control checks".
const RELOAD = [/NS_BINDING_ABORTED/, /^Load failed$/, /\/_next\/static\/chunks\/[\w-]+\.js due to access control checks\.$/];

async function stored(code: string) {
  const db = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await db.connect();
  try { return (await db.query("select * from study_session where code = $1", [code])).rows[0]; } finally { await db.end(); }
}

/** What `pnpm study grant` does: lets the account with this email read the answers' page. */
async function grant(email: string) {
  const db = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await db.connect();
  try { await db.query('insert into study_admin (user_id) select id from "user" where email = $1', [email]); } finally { await db.end(); }
}

/** Consent, experience, whether Ductila was used before, and the start. */
async function begin(page: Page) {
  await page.goto("/es/study/e12");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  const go = page.getByRole("button", { name: "Empezar" });
  await page.getByLabel("Estoy aprendiendo, o estudio algo relacionado").check();
  await page.locator("#study-consent").check();
  await page.locator("#study-adult").check();
  // Whether the person had used Ductila is asked too: without an answer, nothing starts.
  await expect(go).toBeDisabled();
  await page.getByLabel("No, es la primera vez").check();
  await page.locator("#study-adult").uncheck();
  // Both yeses are needed: without being an adult, nothing starts.
  await expect(go).toBeDisabled();
  await page.locator("#study-adult").check();
  await go.click();
  await expect(page.locator(".study-bar")).toContainText("Parte 1 de 4 · Lección");
}

/** Through the lesson, taking the first choice of each prediction, whatever the version. */
async function lesson(page: Page) {
  const card = page.locator(".lesson-step");
  const finish = card.getByRole("button", { name: "Seguir con las preguntas" });
  const next = card.getByRole("button", { name: "Continuar", disabled: false });
  const choice = card.locator(".lesson-choice:enabled").first();
  for (let i = 0; i < 20; i++) {
    // Wait until the step can be acted on: "Continuar" stays off until the runs are in and, on a prediction,
    // until a choice is made, so a look before the step has drawn its choices would miss them.
    await expect(finish.or(next).or(choice).first()).toBeVisible();
    if (await finish.isVisible()) {
      // The study compares the 2D diagram with the city: its lesson offers no isometric view, on any step.
      await expect(page.getByRole("button", { name: "Isométrica" })).toHaveCount(0);
      await finish.click();
      return;
    }
    if (await choice.isVisible()) await choice.click();
    // The next look waits for the next step: right after the click the old one can still be on screen.
    const counter = card.locator(".lesson-meta .eyebrow").last();
    const step = (await counter.textContent())!;
    await next.click();
    await expect(counter).not.toHaveText(step);
  }
  throw new Error("the lesson did not end");
}

async function quiz(page: Page) {
  await expect(page.locator(".study-bar")).toContainText("Parte 2 de 4 · Preguntas");
  await page.getByLabel("250").check();
  await page.getByLabel("Crece hasta su límite, y desde ahí se rechazan solicitudes").check();
  const send = page.getByRole("button", { name: "Seguir con el nivel" });
  await expect(send).toBeDisabled();
  await page.locator("#quiz-fix").getByLabel("No estoy seguro").check();
  await send.click();
}

test.describe("the E-12 study", () => {
  // These run near the end in WebKit, where the browser has slowed down: the webkit project gives every test more time,
  // and these two, the longest, get three times that (one ran out of it with every step still moving, about 1 s each).

  test("a person goes through the four parts without an account, and the server keeps what each part measured", async ({ page, browserName }) => {
    test.slow(browserName === "webkit", "the longest tests, near the end of a slowed-down WebKit");
    const errors = watchErrors(page, RELOAD);
    await begin(page);
    await lesson(page);
    await quiz(page);

    // The level, as on the site but leading nowhere else; nothing is saved as the person's progress.
    await expect(page.locator(".study-bar")).toContainText("Parte 3 de 4 · Nivel");
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(page.getByRole("link", { name: /Tu ruta/ })).toHaveCount(0);
    // Nor does it point to the lesson before it, as a level on the path does.
    await expect(page.locator(".play-head .before")).toHaveCount(0);
    // Solved on the 2D diagram, as the protocol says: the isometric view, which may look like the city, is not offered.
    await expect(page.getByRole("button", { name: "Isométrica" })).toHaveCount(0);
    // The study's level stays as it was when the study began: no note on where the run broke, no mark on the chart.
    await expect(page.locator("#break-note")).toHaveCount(0);
    await expect(page.locator(".chart .break-mark")).toHaveCount(0);
    const guide = page.locator(".guide");
    await page.locator(".comp-name", { hasText: "API" }).click();
    await page.locator("#node-inst").fill("2");
    await guide.getByRole("button", { name: "Correr" }).click();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await guide.getByRole("button", { name: /Seguir con la última pregunta/ }).click();

    await expect(page.locator(".study-bar")).toContainText("Parte 4 de 4 · Tu opinión");
    await expect(page.locator(".study-pref img")).toHaveCount(2);
    await page.getByRole("button", { name: "Como ciudad" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Gracias" })).toBeVisible();
    const code = (await page.locator("#study-code").textContent())!;
    expect(code).toMatch(/^[A-Z2-9]{6}$/);

    const row = await stored(code);
    expect(row.finished_at).not.toBeNull();
    expect(row).toMatchObject({ experience: "learning", used_before: false, locale: "es", preference: "city" });
    // Shown the version it was given (the browsers here draw WebGL), with all three predictions.
    expect(row.lesson.rendered).toBe(row.version);
    expect(row.lesson.answers).toHaveLength(3);
    expect(row.quiz.score).toBe(2);
    expect(row.transfer).toMatchObject({ solved: true, runs: 1, hints: 0, stars: 3 });
    expect(await page.evaluate(() => localStorage.getItem("ductila.progress.v1"))).toBeNull();
    // A finished study shows its end again when opened.
    await page.reload();
    await expect(page.locator("#study-code")).toHaveText(code);
    expect(errors).toEqual([]);
  });

  test("a reload goes on where it was, and the level can be left unsolved", async ({ page, browserName }) => {
    test.slow(browserName === "webkit", "the longest tests, near the end of a slowed-down WebKit");
    const errors = watchErrors(page, RELOAD);
    await begin(page);
    await lesson(page);
    // Once a part is saved, the next one is where a reload lands.
    await expect(page.locator(".study-bar")).toContainText("Parte 2 de 4 · Preguntas");
    await page.reload();
    await quiz(page);
    await expect(page.locator(".study-bar")).toContainText("Parte 3 de 4 · Nivel");
    await page.reload();
    await expect(page.locator(".study-bar")).toContainText("Parte 3 de 4 · Nivel");
    await expect(page.locator(".verdict.fail")).toBeVisible();
    // A hint, then giving up: not solved, and the hint is counted.
    await page.locator(".guide").getByRole("button", { name: /Ver una pista/ }).click();
    await page.locator(".guide").getByRole("button", { name: "No logro resolverlo: seguir" }).click();
    await page.getByRole("button", { name: "Me da igual" }).click();
    const code = (await page.locator("#study-code").textContent())!;
    const row = await stored(code);
    expect(row.transfer).toMatchObject({ solved: false, runs: 0, hints: 1, stars: null });
    expect(row.preference).toBe("same");
    expect(errors).toEqual([]);
  });

  test("the answers' page exists only for an account the owner granted", async ({ page }) => {
    // The two refusals are pages that answer 404, which the browser reports on its console.
    const errors = watchErrors(page, [/status of 404/]);
    const open = async () => (await page.goto("/es/study/e12/results"))!.status();
    expect(await open()).toBe(404);
    const email = await newAccount(page);
    expect(await open()).toBe(404);
    await grant(email);
    expect(await open()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("E-12: las respuestas");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    // The report's parts: progress among people starting, the three criteria, and every version and stratum.
    await expect(page.locator(".panel-meter")).toHaveCount(2);
    await expect(page.locator(".panel-criteria li")).toHaveCount(3);
    await expect(page.locator(".panel-table tbody tr")).toHaveCount(6);
    expect(errors).toEqual([]);
  });
});
