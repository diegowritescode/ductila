import { writeFileSync } from "node:fs";
import { expect } from "@playwright/test";
import { openLevel, openTools, run, select, solveLevelOne, startCase, test, watchErrors } from "./helpers";

test.describe("playing", () => {
  test("the home page of someone signed in is the path: unit by unit, the next step first, starting with a lesson", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tu ruta");
    await expect(page.locator(".board .count")).toHaveText("0 de 46 pasos");
    await expect(page.locator("a.next-up")).toHaveAttribute("href", "/es/learn/why-apis-fall");
    await expect(page.locator(".unit")).toHaveCount(18);
    // A unit: its lesson, its level, and the real outage that uses it, with that outage's own lesson first.
    const retries = page.locator('.unit[data-unit="retries"]');
    await expect(retries.locator(".step")).toHaveCount(4);
    await expect(retries.locator(".step.outage")).toContainText("Quinientos reintentos");
    await expect(page.locator('.unit[data-unit="scaling"] .step.outage')).toHaveCount(2);
    await expect(page.locator(".step.current")).toHaveAttribute("data-step", "why-apis-fall");
    // Seen to the end, a lesson is done, and the next step is its level.
    await page.locator(".step.current a").click();
    await expect(page).toHaveURL(/\/es\/learn\/why-apis-fall$/);
    const card = page.locator(".lesson-step");
    const back = card.getByRole("link", { name: "Volver a tu ruta" });
    const next = card.getByRole("button", { name: "Continuar", disabled: false });
    const choice = card.locator(".lesson-choice:enabled").first();
    for (let i = 0; i < 20 && !(await back.isVisible()); i++) {
      // As in the study's walk: wait until the step can be acted on, then for the next step to be drawn.
      await expect(back.or(next).or(choice).first()).toBeVisible();
      if (await back.isVisible()) break;
      if (await choice.isVisible()) await choice.click();
      const counter = card.locator(".lesson-meta .eyebrow").last();
      const step = (await counter.textContent())!;
      await next.click();
      await expect(counter).not.toHaveText(step);
    }
    await back.click();
    await expect(page.locator(".board .count")).toHaveText("1 de 46 pasos");
    // Beside the units, how far by kind of step: the lesson just seen.
    await expect(page.locator(".wide-side .tally div").first()).toHaveText("Lecciones vistas1 / 21");
    await expect(page.locator(".step.done")).toHaveAttribute("data-step", "why-apis-fall");
    await expect(page.locator("a.next-up")).toHaveAttribute("href", "/es/play/saturation");
    // The other orders, a click away; the menu puts the path first.
    await expect(page.locator(".path-more").getByRole("link", { name: "todos los ejercicios, con filtros" })).toHaveAttribute("href", "/es/exercises");
    await expect(page.locator(".path-more").getByRole("link", { name: "todas las lecciones" })).toHaveAttribute("href", "/es/learn");
    await expect(page.locator("#top-links a")).toHaveText(["Ruta", "Lecciones", "Ejercicios", "Lab", "El modelo"]);
    // Signed in, the foot of the page offers the path too (H105).
    await expect(page.locator(".site-foot").getByRole("link", { name: "Ruta", exact: true })).toHaveAttribute("href", "/es");
    expect(errors).toEqual([]);
  });

  test("the exercises are a list with filters kept in the address, in both languages", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/exercises");
    // What to play next comes first: for a new account, level 1.
    await expect(page.locator("a.next-up")).toHaveAttribute("href", "/es/play/saturation");
    await expect(page.locator(".board .count")).toHaveText("0 de 25 resueltos");
    const rows = page.locator("table.library tbody tr");
    await expect(rows).toHaveCount(30);
    await expect(page.locator(".filters .shown")).toHaveText("30 ejercicios");
    for (const [kind, count] of [["incident", 4], ["challenge", 3], ["proposal", 1], ["sandbox", 5], ["level", 17]] as const) {
      await page.locator("#f-kind").selectOption(kind);
      await expect(rows).toHaveCount(count);
    }
    // A topic and a difficulty narrow it down, and the address keeps them.
    await page.locator("#f-topic").selectOption("queues");
    await expect(rows).toHaveCount(4);
    await page.locator("#f-difficulty").selectOption("1");
    await expect(rows).toHaveCount(1);
    await expect(page).toHaveURL(/\/es\/exercises\?kind=level&topic=queues&difficulty=1$/);
    await expect(page.locator(".filters .shown")).toHaveText("1 de 30 ejercicios");
    const row = rows.first();
    await expect(row).toHaveAttribute("data-id", "async-queue");
    await expect(row.locator(".topics li")).toHaveText(["Colas"]);
    await expect(row.locator(".difficulty")).toHaveText("Fácil");
    await expect(row.locator(".c-attempts")).toHaveText("0");
    // Nothing solved yet: an empty list says so, and the filters can be cleared in one go.
    await page.locator("#f-progress").selectOption("solved");
    await expect(rows).toHaveCount(0);
    await expect(page.locator(".library-none")).toHaveText("Ningún ejercicio con esos filtros.");
    await page.getByRole("button", { name: "Quitar los filtros" }).click();
    await expect(rows).toHaveCount(30);
    await expect(page).toHaveURL(/\/es\/exercises$/);
    // A sandbox template has nothing to solve: no difficulty, no stars, no attempts.
    await page.locator("#f-kind").selectOption("sandbox");
    await expect(page.locator("table.library .none")).toHaveCount(15);
    // A link opens the same list, an old one to the home page and the old board's #incident too, and an unknown filter is ignored.
    await page.goto("/en?topic=retries&difficulty=3");
    await expect(rows).toHaveCount(4);
    await expect(page.locator("#f-topic")).toHaveValue("retries");
    await page.goto("/en#incident");
    await expect(page.locator("#f-kind")).toHaveValue("incident");
    await expect(rows).toHaveCount(4);
    await expect(page).toHaveURL(/\/en\/exercises\?kind=incident$/);
    await page.goto("/en?kind=nope&difficulty=9");
    await expect(rows).toHaveCount(30);
    expect(errors).toEqual([]);
  });

  test("on a phone the diagram is a column, Run stays at the bottom, and a picked box brings its card", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openLevel(page, "saturation");
    // The calls flow down, so the boxes stay big enough to read.
    const client = (await page.locator(".react-flow__node", { hasText: "Cliente" }).boundingBox())!;
    const api = (await page.locator(".react-flow__node", { hasText: "API" }).boundingBox())!;
    expect(api.y).toBeGreaterThan(client.y + client.height);
    expect(Math.abs(api.x - client.x)).toBeLessThan(10);
    expect(api.width).toBeGreaterThan(150);
    // Run is at the bottom of the screen, wherever the page is scrolled.
    const runButton = page.locator(".play-head button.primary");
    expect((await runButton.boundingBox())!.y).toBeGreaterThan(844 - 80);
    // Picking a box brings the design card into view, right under the canvas.
    await select(page, "API");
    await expect(page.locator("#design-card")).toBeInViewport();
    await page.locator("#node-inst").fill("2");
    await runButton.click();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a level starts broken, the fix passes, and the result is remembered in this browser", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await expect(page.locator(".verdict li.bad").first()).toBeVisible();
    // The brief is shown whole: the board's three-line clip once cut it and drew the goal over it.
    const brief = page.locator(".card.brief");
    expect(await brief.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    const textBottom = await brief.locator("p").first().evaluate((el) => el.getBoundingClientRect().bottom);
    expect((await brief.locator("h2").boundingBox())!.y).toBeGreaterThanOrEqual(textBottom);
    await solveLevelOne(page);
    const guide = page.locator(".guide");
    await expect(guide.locator(".takeaway")).toBeVisible();
    // The card keeps the side column's width, title above its text (a page style once leaked into the old one).
    const card = (await guide.boundingBox())!, side = (await page.locator(".side").boundingBox())!;
    expect(card.x + card.width).toBeLessThanOrEqual(side.x + side.width + 1);
    expect((await guide.locator(".takeaway h4").boundingBox())!.width).toBeGreaterThan(card.width / 2);

    await page.goto("/es/exercises");
    await expect(page.locator(".board .count")).toHaveText("1 de 25 resueltos");
    const solved = page.locator("table.library tr.row-solved");
    await expect(solved).toHaveCount(1);
    await expect(solved).toHaveAttribute("data-id", "saturation");
    await expect(solved.locator(".stars i.on")).toHaveCount(3);
    await expect(solved.locator(".c-attempts")).toHaveText("1");
    await page.locator("#f-progress").selectOption("solved");
    await expect(page.locator("table.library tbody tr")).toHaveCount(1);
    await page.locator("#f-progress").selectOption("unsolved");
    await expect(page.locator("table.library tbody tr")).toHaveCount(24);
    // The next thing to play is now level 2.
    await expect(page.locator("a.next-up")).toHaveAttribute("href", "/es/play/read-cache");
    // Coming back, the saved design is restored and runs again, and the guide grades it again.
    await page.goto("/es/play/saturation");
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(guide).toHaveAttribute("data-phase", "done");
    await expect(guide).toContainText("3 de 3 estrellas");
    expect(errors).toEqual([]);
  });

  test("the guide leads through the level one step at a time, grades the design that passes, and Next opens the next level", async ({ page }) => {
    // It leaves pages while the editor's code may still be loading: Firefox reports each code chunk it cut short as
    // an error (NS_BINDING_ABORTED), and WebKit each request ("Load failed"); the page itself is not affected.
    const errors = watchErrors(page, [/NS_BINDING_ABORTED/, /^Load failed$/]);
    await openLevel(page, "saturation");
    const guide = page.locator(".guide");
    const step = guide.locator('.guide-steps li[aria-current="step"]');
    // 1: the failure. Nothing to run yet, one button to go on.
    await expect(guide).toHaveAttribute("data-phase", "watch");
    await expect(step).toContainText("Mira cómo falla");
    await guide.getByRole("button", { name: "Entendido: a cambiarlo" }).click();
    // 2: change the design. The guide offers to run only once there is a change.
    await expect(guide).toHaveAttribute("data-phase", "change");
    await expect(guide.getByRole("button", { name: "Correr" })).toHaveCount(0);
    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await page.locator("#node-inst").fill("1");
    await expect(guide).toHaveAttribute("data-phase", "change");
    // A hint takes no star away: the stars measure the design, and the hints are said apart.
    await expect(guide).toContainText("Las pistas no quitan ninguna.");
    await guide.getByRole("button", { name: "Ver una pista" }).click();
    await expect(guide.locator("ol.hints li")).toHaveCount(1);
    // 3: run it from the guide. The first run of a visit asks first where it will break: here, that it passes.
    await page.locator("#node-inst").fill("2");
    await expect(guide).toHaveAttribute("data-phase", "run");
    await expect(guide.getByRole("button", { name: "Correr", exact: true })).toHaveCount(0);
    await guide.getByRole("group").getByRole("button", { name: "Pasa" }).click();
    // 4: the result, and what became of the prediction.
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(guide).toHaveAttribute("data-phase", "done");
    await expect(guide.locator(".predicted")).toHaveText("Predijiste que pasaría, y pasó.");
    // The reference's own fix: it passes, costs the same and holds as much extra traffic.
    await expect(guide.locator(".stars i.on")).toHaveCount(3);
    await expect(guide).toContainText("3 de 3 estrellas · Con una pista.");
    await expect(guide.locator(".grade li.on")).toHaveText(["★ Pasa.", "★ Costo: el mismo de la referencia.", "★ Margen: aguanta 1,5 veces el tráfico; la referencia, 1,5."]);
    // Breaking it again sends the guide back to step 2 with the reason in the verdict.
    await page.locator("#node-inst").fill("1");
    await expect(guide).toHaveAttribute("data-phase", "run");
    await guide.getByRole("button", { name: "Correr" }).click();
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(guide).toHaveAttribute("data-phase", "retry");
    await expect(step).toContainText("Cambia el diseño");
    await page.locator("#node-inst").fill("2");
    await guide.getByRole("button", { name: "Correr" }).click();
    await expect(guide).toHaveAttribute("data-phase", "done");

    // Next is the next step of the path: the next unit's lesson, then its level.
    await guide.getByRole("link", { name: "Siguiente: Lección 2 · ¿Qué hace una cache? →" }).click();
    await expect(page).toHaveURL(/\/es\/learn\/what-a-cache-does$/);
    await page.goto("/es/play/read-cache");
    await expect(page.locator(".play-head .before").getByRole("link", { name: "Lección 2: ¿Qué hace una cache?" })).toHaveAttribute("href", "/es/learn/what-a-cache-does");
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(page.locator(".guide")).toHaveAttribute("data-phase", "watch");
    await page.goto("/es/exercises");
    await expect(page.locator("table.library tr.row-solved .stars i.on")).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test("every run is a numbered attempt that says what happened, and any one can be put back", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    const list = page.locator(".attempts");
    // The run on opening was nobody's attempt.
    await expect(list).toHaveCount(0);
    await run(page);
    await expect(list.locator("li")).toHaveCount(1);
    await expect(list.locator("li").first()).toContainText(/Intento 1No aguantó: API se llenó en el segundo [\d,]+\./);
    await solveLevelOne(page);
    const items = list.locator("li");
    await expect(items).toHaveCount(2);
    // Newest first, with its stars once measured; the one on screen is marked.
    await expect(items.first()).toContainText("Intento 2Pasa.");
    await expect(items.first().locator(".stars i.on")).toHaveCount(3);
    await expect(items.first()).toContainText("Es el que ves");
    // Back to the first: its design is on the canvas and runs again, and no attempt is added.
    await items.nth(1).getByRole("button", { name: "Volver a este" }).click();
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(items).toHaveCount(2);
    await expect(items.nth(1)).toContainText("Es el que ves");
    await select(page, "API");
    await expect(page.locator("#node-inst")).toHaveValue("1");
    // They are kept in this browser.
    await page.reload();
    await expect(page.locator(".attempts li")).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test("before the first run of a visit the guide asks where the design breaks, and it can be skipped", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    const guide = page.locator(".guide");
    const choices = guide.getByRole("group");
    // The choices are the design's components, without the traffic's source, and "it passes".
    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await expect(guide.locator("h3")).toHaveText("Antes de correr: ¿dónde se rompe?");
    await expect(choices.getByRole("button")).toHaveText(["API", "Pasa"]);
    // Skipped: the run is like any other, with nothing to say about a prediction.
    await guide.getByRole("button", { name: "Correr sin predecir" }).click();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(guide).toHaveAttribute("data-phase", "done");
    await expect(guide.locator(".predicted")).toHaveCount(0);
    await expect(page.locator(".attempts li").first()).toHaveText(/^Intento 1Pasa\.(?!.*predij)/);
    // A new visit asks again. A wrong prediction says where it broke instead, and its attempt keeps it.
    await page.reload();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await select(page, "API");
    await page.locator("#node-inst").fill("1");
    await choices.getByRole("button", { name: "Pasa" }).click();
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(guide).toHaveAttribute("data-phase", "retry");
    await expect(guide.locator(".predicted")).toHaveText("Predijiste que pasaría; se rompió primero API.");
    await expect(page.locator(".attempts li").first()).toContainText("No era lo que predijiste.");
    // Asked once per visit: the next run is the guide's plain button, and the prediction is not said again.
    await page.locator("#node-inst").fill("2");
    await expect(choices).toHaveCount(0);
    await guide.getByRole("button", { name: "Correr", exact: true }).click();
    await expect(guide).toHaveAttribute("data-phase", "done");
    await expect(guide.locator(".predicted")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("losing a zone: the dark zone's boxes say so, components stay in the level's zones, and a zone that carries on alone passes", async ({ page }, info) => {
    const errors = watchErrors(page);
    await openLevel(page, "zone-loss");
    const note = page.locator("#break-note");
    await expect(note).toContainText("Base de datos empezó a rechazar llamadas en el segundo 15");
    await expect(note).toContainText("Estaba caído: la falla programada apagó su zona, la A.");
    await expect(note.locator(".break-review")).toContainText("la base de datos vive en una de ellas");
    // At the break zone A is dark on the canvas, and at the start nothing is.
    await note.getByRole("button", { name: "Ir al quiebre" }).click();
    await expect(page.locator(".comp.off .comp-name")).toHaveText(["Web A", "Base de datos"]);
    await expect(page.locator(".comp.off .off-tag").first()).toHaveText("Apagado");
    await page.locator("#tick").fill("0");
    await expect(page.locator(".comp.off")).toHaveCount(0);
    // A component lives in one of the level's zones, never in none. The balancer is the provider's: no zone to pick.
    await select(page, "Base de datos");
    await expect(page.locator("#node-zone option")).toHaveText(["Zona A", "Zona B"]);
    await select(page, "Balanceador");
    await expect(page.locator("#node-zone")).toHaveCount(0);
    // A design that brings a database in no zone is refused, and says which one.
    const web = (id: string, name: string, group: string) => ({ id, kind: "service", name, group, instances: 1, concurrency: 12, queueLimit: 100, service: { dist: "lognormal", meanUs: 5000, cv: 0.5 } });
    const db = (id: string, name: string, group?: string) => ({ id, kind: "database", name, ...(group ? { group } : {}), instances: 1, concurrency: 20, queueLimit: 100, service: { dist: "lognormal", meanUs: 15000, cv: 0.5 } });
    const sync = (id: string, from: string, to: string, timeoutUs?: number) => ({ id, from, to, mode: "sync", ...(timeoutUs ? { policy: { timeoutUs } } : {}) });
    const file = info.outputPath("zones.json");
    writeFileSync(file, JSON.stringify({
      schemaVersion: 1, id: "zone-loss", name: "Se apaga una zona",
      nodes: {
        client: { id: "client", kind: "source", name: "Usuarios", phases: [{ fromUs: 0, rps: 400 }], policy: { timeoutUs: 2000000 } },
        lb: { id: "lb", kind: "loadBalancer", name: "Balanceador", algorithm: "leastConnections" },
        weba: web("weba", "Web A", "zone-a"), webb: web("webb", "Web B", "zone-b"), db: db("db", "Base de datos", "zone-a"), dbb: db("dbb", "Base de datos B"),
      },
      edges: { e1: sync("e1", "client", "lb"), e2: sync("e2", "lb", "weba", 1000000), e3: sync("e3", "lb", "webb", 1000000), e4: sync("e4", "weba", "db", 500000), e5: sync("e5", "webb", "dbb", 500000) },
      groups: { "zone-a": { id: "zone-a", name: "A", kind: "zone" }, "zone-b": { id: "zone-b", name: "B", kind: "zone" } },
      layout: { client: { x: 0, y: 85 }, lb: { x: 260, y: 85 }, weba: { x: 520, y: 0 }, webb: { x: 520, y: 170 }, db: { x: 800, y: 0 }, dbb: { x: 800, y: 170 } },
    }));
    await openTools(page, "Archivo");
    await page.locator("#import-json").setInputFiles(file);
    await run(page);
    await expect(page.locator(".verdict.fail")).toContainText("En este nivel todo lo que trabaja vive en una de sus zonas o regiones (Base de datos B)");
    // Placed in zone B, each zone carries on alone, and it passes.
    await select(page, "Base de datos B");
    await expect(page.locator("#node-zone")).toHaveValue("");
    await page.locator("#node-zone").selectOption("zone-b");
    await run(page);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a design over the level's limit is refused with a reason", async ({ page }) => {
    await openLevel(page, "saturation");
    await select(page, "API");
    await page.locator("#node-inst").fill("5");
    await run(page);
    // It names the component as the player sees it.
    await expect(page.locator(".verdict.fail")).toContainText("La capacidad supera el límite de este nivel (API)");
  });

  test("comparing shows that the fix is better on the same traffic", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await openTools(page);
    const card = page.locator(".compare");
    await card.getByRole("button", { name: "Comparar", exact: true }).click();
    await expect(card.locator(".cmp-verdict")).toHaveText("Sin diferencia clara");

    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await expect(card.locator(".cmp-result.stale")).toBeVisible();
    await card.getByRole("button", { name: "Comparar", exact: true }).click();
    await expect(card.locator(".cmp-verdict")).toHaveText("El tuyo es mejor");
    await expect(card.locator("thead")).toContainText("Inicial");
    await expect(card.locator("thead")).toContainText("Tuyo");
    await expect(card.locator(".cmp-result.stale")).toHaveCount(0);
    await expect(card.locator("tbody tr").first()).toContainText("0 / 5");
    await expect(card.locator("tbody tr").first()).toContainText("5 / 5");
    await expect(card.locator(".cmp-seeds li.ok")).toHaveCount(5);
    expect(errors).toEqual([]);
  });

  test("comparing in a level where a zone goes dark runs the zone's loss", async ({ page }) => {
    // The fault names a zone, not a component: the comparison once dropped it and failed.
    const errors = watchErrors(page);
    await openLevel(page, "zone-loss");
    await openTools(page);
    const card = page.locator(".compare");
    await card.getByRole("button", { name: "Comparar", exact: true }).click();
    await expect(card.locator(".cmp-verdict")).toHaveText("Sin diferencia clara", { timeout: 30_000 });
    await expect(card.locator("tbody tr").first()).toContainText("0 / 5");
    expect(errors).toEqual([]);
  });

  test("a link made with an older engine still shows the same run", async ({ page }) => {
    // Recorded with engine 0.3.0: this design gives another result on later engines (ADR-008).
    const made = "XVFNT8MwDP0r6J3DlDLGR26IExIHJDQuiEOUup1Fk5QknYCp_x25G6UiJ8f2e372O6CJydsCUylQaDnQC6XMMcBAr9YrDYXsKNjE8aGGQXa2o_M4lEVhhlQKPtbUwRyQ3Y68XZb4Pz5YTzB4ltTZKRVrygJ3HVMoEk2w03fG3P_-3zlMtHFIjqDQ72wWhtcDmhT9NsNohdRnmErrUf2lK318p-pG6_FNoY8duy-ZW9hTHMqidRwVbM-zKIlnRXdPDws5lPY86eGQiw1OJFUKLgY3pERBRlRa4WOggR7Zc4FZi5ZfpDmg5lxg0MU2iEkdFDzZsD2KlWa3h9GrjcgaSpxOK0DPAeZCwdtPmCuFYlNLZVu4429bJjv06lqhT3HPYs9MKTuOClS3RxeompelCmq63dKNEucziPGy-VdwmEgaDi2lPrHYiJtGN7cXa71ZX-qb5vJKrLI5w5Q00PgD";
    const errors = watchErrors(page);
    await page.goto(`/es/replay#${made}`);
    await expect(page.locator(".badge.verified")).toContainText("0.3.0");
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(page.locator(".stage")).toContainText("motor 0.3.0");
    expect(errors).toEqual([]);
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

  test("an incident opens with its case, starts the exercise, and the case can be read again", async ({ page }) => {
    // The test reloads and leaves pages while the editor's code may still be loading. Firefox reports each code
    // chunk it cut short as an error (NS_BINDING_ABORTED), and WebKit each request ("Load failed"); the page
    // itself is not affected.
    const errors = watchErrors(page, [/NS_BINDING_ABORTED/, /^Load failed$/]);
    await page.goto("/es/play/square-2017");
    const kase = page.locator("section.case");
    await expect(kase).toContainText("Jueves 16 de marzo de 2017");
    await expect(kase.locator(".case-timeline li")).toHaveCount(8);
    await expect(kase.locator(".case-timeline")).toContainText("Termina la reversión de Roster. La caída sigue.");
    await expect(kase.locator(".case-role")).toContainText("Son las 11:30");
    await expect(kase.locator(".case-model li").first()).toContainText("Tres componentes");
    await expect(kase.locator(".case-source a")).toHaveAttribute("href", "https://developer.squareup.com/blog/incident-summary-2017-03-16/");
    // The workspace and its buttons wait until the player starts.
    await expect(page.locator(".play-grid")).toHaveCount(0);
    await expect(page.locator("#undo")).toBeHidden();
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    // Read once, the case does not open again on the next visit, and it can still be read from the brief.
    await page.reload();
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(kase).toHaveCount(0);
    await page.locator(".card.brief").getByRole("button", { name: "Leer el caso" }).click();
    await expect(kase).toBeVisible();
    await kase.getByRole("button", { name: "Volver al ejercicio" }).click();
    await expect(page.locator(".verdict.fail")).toBeVisible();
    // In English; a level tells an invented company's case, with no source; a sandbox template opens on its workspace.
    await page.goto("/en/play/heroku-2013");
    await expect(kase).toContainText("February 2013");
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await page.goto("/en/play/saturation");
    await expect(kase).toContainText("Corrientazo is an invented app");
    await expect(kase.locator(".case-timeline li")).toHaveCount(3);
    await expect(kase.locator(".case-source")).toHaveCount(0);
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await page.goto("/en/play/sandbox-monolith");
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(kase).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("on a wide screen the case is as wide as the level, with the player's part first in a side column that stays in view", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1600, height: 860 });
    await page.goto("/es/play/square-2017");
    const kase = page.locator("section.case");
    await expect(kase).toContainText("Jueves 16 de marzo de 2017");
    // The head and the case take the level's width, not the narrow column they once had.
    const head = (await page.locator(".play-head").boundingBox())!;
    const box = (await kase.boundingBox())!;
    expect(box.width).toBeGreaterThan(1400);
    expect(Math.abs(head.width - box.width)).toBeLessThan(2);
    // The story's parts are panels, two side by side.
    const parts = kase.locator(".case-parts > section");
    await expect(parts).toHaveCount(4);
    const xs = await parts.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(xs).size).toBe(2);
    // The side column: the player's part first; it stays in view under the bar and, longer than the screen, scrolls
    // on its own. The way in stays at the bottom of the screen from the top of the page to its end.
    const side = kase.locator(".case-side");
    expect(await side.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    await expect(side.locator(":scope > :first-child")).toHaveClass(/case-role/);
    expect(await side.evaluate((el) => el.clientHeight <= window.innerHeight - 73 && el.scrollHeight > el.clientHeight)).toBe(true);
    const start = kase.getByRole("button", { name: "Empezar el ejercicio" });
    await expect(start).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await expect(start).toBeInViewport();
    // On a phone: one column, the side column after the story, and the way in still at hand.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await side.evaluate((el) => getComputedStyle(el).position)).toBe("static");
    const story = (await kase.locator(".case-story").boundingBox())!;
    expect((await side.boundingBox())!.y).toBeGreaterThan(story.y + story.height - 1);
    await expect(start).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test("once solved, our solution says what it changes, what it costs, and compares with the player's design", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    // Not before it is solved.
    await expect(page.locator(".card.solution")).toHaveCount(0);
    await solveLevelOne(page);
    const card = page.locator(".card.solution");
    await expect(card).toContainText("Así lo resolvimos");
    // Asked for: a player after the third star alone does not see it by accident.
    await expect(card).not.toContainText("Lo que cambia");
    await card.getByRole("button", { name: "Ver cómo lo resolvimos" }).click();
    await expect(card.locator(".changes")).toHaveText("API: instancias: 1 → 2.");
    await expect(card).toContainText(/Cuesta [\d,]+ unidades y aguanta/);
    await card.getByRole("button", { name: "Compararla con la tuya" }).click();
    const compare = page.locator("#compare-card");
    await expect(compare).toBeInViewport();
    await expect(compare.locator("thead")).toContainText("Nuestra solución");
    await expect(compare.locator(".cmp-verdict")).toBeVisible({ timeout: 30_000 });
    // Solved before, in this browser: it is there when the player comes back.
    await page.reload();
    await startCase(page);
    await expect(page.locator(".card.solution")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("once it passes, raising the traffic says how far the design holds and where it gives way", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await expect(page.locator(".card.how-far")).toHaveCount(0);
    await solveLevelOne(page);
    const card = page.locator(".card.how-far");
    await card.getByRole("button", { name: "Subir el tráfico" }).click();
    await expect(card.locator(".far-result")).toContainText(/^Aguanta (solo este tráfico|[\d,]+ veces el tráfico)\. Con [\d,]+ veces ya no cumple\./, { timeout: 60_000 });
    // Where it gave way at that step, as after any run that fails: two API servers, now turning calls away.
    await expect(card.locator(".far-result")).toContainText("API empezó a rechazar llamadas");
    await expect(card.locator(".break-why")).toContainText("(2 instancias, 10 a la vez cada una,");
    // A change to the design starts the card over: an answer never outlives its design.
    await page.locator("#node-name").fill("API principal");
    await run(page);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(card.locator(".far-result")).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Subir el tráfico" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a run that fails says where it broke first, marks it on the chart, and goes there", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "square-2017");
    const note = page.locator("#break-note");
    await expect(note).toContainText("Almacén de sesiones se llenó en el segundo 10");
    await expect(note).toContainText("Estaba lento por la falla programada.");
    // Why, in figures from the run: what arrived and what it served, slower than its usual work, and the retries.
    await expect(note.locator(".break-why")).toHaveText(/^Almacén de sesiones recibía unas [\d.]+ llamadas por segundo y atendía unas \d+ \(1 instancia, 8 a la vez, \d+ ms por llamada\)\. Normalmente tarda 20 ms por llamada\. De lo que le llegaba, unas [\d.]+ por segundo eran reintentos de Inicio de sesión\.$/);
    // And what the design review says there, not folded away: the call that filled it retries at once.
    await expect(note.locator(".break-review")).toContainText("Inicio de sesión → Almacén de sesiones: Reintenta hasta");
    // The cascade: the login service gave up on its calls to the store, and retried them.
    await expect(note).toContainText(/Después, Inicio de sesión esperó de más y reintentó desde el segundo 10[,.]\d\./);
    await expect(note).toContainText("Las solicitudes empezaron a fallar en el segundo 11.");
    await expect(page.locator(".chart .break-mark")).toHaveCount(1);
    // The canvas draws the break up to the time on screen: nothing at the start, the origin at the break.
    await page.locator("#tick").fill("0");
    await expect(page.locator(".comp.break-origin, .comp.break-reached")).toHaveCount(0);
    await note.getByRole("button", { name: "Ir al quiebre" }).click();
    await expect(page.locator(".timeline .clock")).toHaveText(/^10\.\d s$/);
    await expect(page.locator(".comp.break-origin")).toContainText("Almacén de sesiones");
    // Further on, the cascade has reached the login service, and the wave ran back along its call to the store.
    await page.locator("#tick").fill("150");
    await expect(page.locator(".comp.break-reached")).toContainText("Inicio de sesión");
    await expect(page.locator(".react-flow__edge.edge-broken")).toHaveCount(1);
    await expect(page.locator(".edge-wave.wave-back")).toHaveCount(1);
    expect(await page.locator(".comp.break-origin").evaluate((el) => getComputedStyle(el).animationName)).toContain("break-shake");
    // With reduced motion nothing shakes or runs: only the colours stay.
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.locator(".comp.break-origin").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect(await page.locator(".edge-wave").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    // A level that passes has nothing to say about a break.
    await openLevel(page, "saturation");
    await expect(page.locator("#break-note")).toContainText("API se llenó");
    await expect(page.locator("#break-note .break-why")).toHaveText(/^API recibía unas [\d.]+ llamadas por segundo y atendía unas [\d.]+ \(1 instancia, 10 a la vez, [\d,]+ ms por llamada\)\.$/);
    // The review's load figures are what the sentence already measured, and the shape of the design is left out.
    await expect(page.locator("#break-note .break-review")).toHaveCount(0);
    await solveLevelOne(page);
    await expect(page.locator("#break-note")).toHaveCount(0);
    await expect(page.locator(".chart .break-mark")).toHaveCount(0);
    await expect(page.locator(".comp.break-origin, .comp.break-reached, .react-flow__edge.edge-broken")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("a design that passes says what it left spare, and each name selects its component", async ({ page }) => {
    const errors = watchErrors(page);
    const spare = page.locator(".card.spare");
    // Level one solved at its limit uses all it was given.
    await openLevel(page, "saturation");
    await solveLevelOne(page);
    await expect(spare).toContainText("En lo que puedes cambiar no sobra nada");
    // A run that fails says where it broke instead.
    await openLevel(page, "endless-backlog");
    await expect(spare).toHaveCount(0);
    // The backlog's fix leaves the API almost idle: at its busiest it used a few of its 300 slots.
    await select(page, "Worker");
    await page.locator("#node-inst").fill("2");
    await run(page);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(spare.locator("li")).toHaveCount(1);
    await expect(spare.locator("li")).toContainText(/^APIEn su momento de más trabajo usó el [\d,]+ % de su capacidad \(\d+ de 300 a la vez\)\. Podría ser más pequeño\.$/);
    await spare.getByRole("button", { name: "API" }).click();
    await expect(page.locator("#node-conc")).toHaveValue("300");
    expect(errors).toEqual([]);
  });

  test("after a run that fails, a short replay of the break plays close to where it started, and can be skipped", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "square-2017");
    const skip = page.getByRole("button", { name: "Saltar la repetición del quiebre" });
    const tick = page.locator("#tick");
    // Once the run has played, it goes back to just before the break and plays it again, centred on the store.
    // The cursor counts at most 100 ms per frame, so a browser drawing few frames plays slower than real time:
    // late in a full run, WebKit took more than 30 s to play the first 7.5 s.
    await expect(skip).toBeVisible({ timeout: 120_000 });
    expect(Number(await tick.inputValue())).toBeLessThan(170);
    await expect(page.locator(".react-flow__viewport")).toHaveAttribute("style", /scale\(1\.25\)/);
    await expect(page.locator(".comp.break-origin")).toContainText("Almacén de sesiones");
    // Skipping goes to the end of the run, and the whole design is in view again.
    await skip.click();
    await expect(skip).toBeHidden();
    await expect(tick).toHaveValue((await tick.getAttribute("max"))!);
    await expect(page.locator(".react-flow__viewport")).not.toHaveAttribute("style", /scale\(1\.25\)/);
    // In the maquette the store that broke keeps its card open.
    await page.getByRole("button", { name: "Isométrica" }).click();
    await expect(page.locator(".iso-label.down", { hasText: "Almacén de sesiones" })).toHaveCount(1);
    await expect(page.locator(".iso-label.down", { hasText: "Inicio de sesión" })).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("with reduced motion a run that fails goes straight to its end, with no replay of the break", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openLevel(page, "square-2017");
    const tick = page.locator("#tick");
    await expect(tick).toHaveValue((await tick.getAttribute("max"))!);
    await page.waitForTimeout(1000);
    await expect(page.getByRole("button", { name: "Saltar la repetición del quiebre" })).toHaveCount(0);
    await expect(tick).toHaveValue((await tick.getAttribute("max"))!);
  });

  test("an interview challenge opens as a failing design with its own label", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "ticket-sale");
    await expect(page.locator(".play-head .eyebrow")).toHaveText("Reto 3");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diseña una venta de entradas");
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(page).toHaveTitle(/\(Reto 3\) · Ductila$/);
    expect(errors).toEqual([]);
  });

  test("an AI proposal opens with what the assistant said, and fails as given under its own label", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/play/failure-proof-checkout");
    await expect(page.locator(".case")).toContainText("Lo que propuso la IA");
    await expect(page.locator(".case")).toContainText("lista para producción");
    await openLevel(page, "failure-proof-checkout");
    await expect(page.locator(".play-head .eyebrow")).toHaveText("Propuesta de IA 1");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("El checkout a prueba de fallos");
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await expect(page).toHaveTitle(/\(Propuesta de IA 1\) · Ductila$/);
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

  test("the design review is asked for, names the cause, and follows the design as it changes", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "square-2017");
    await openTools(page, "Revisión");
    const card = page.locator(".findings");
    // Nothing is given away until the player asks.
    await expect(card.locator("li")).toHaveCount(0);
    await card.getByRole("button", { name: "Mostrar lo que dice el diseño" }).click();
    await expect(card.locator("li.risk")).toHaveCount(2);
    await expect(card).toContainText("Reintenta hasta 10 veces sin esperar entre intentos.");
    await expect(card).toContainText("los reintentos pueden convertir eso en 1980/s");

    // A finding leads to the thing it is about.
    await card.locator("li", { hasText: "sin esperar" }).getByRole("button").click();
    await expect(page.locator("#edge-retries")).toHaveValue("10");
    await page.locator("#edge-retries").fill("0");
    await expect(card.locator("li.risk")).toHaveCount(0);
    await run(page);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("the design review also says what the shape of the design implies, apart from the warnings", async ({ page }) => {
    await page.goto("/es/play/sandbox-microservices");
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await openTools(page, "Revisión");
    const card = page.locator(".findings");
    await card.getByRole("button", { name: "Mostrar lo que dice el diseño" }).click();
    // Every request goes through the gateway; the catalog database is four waits away.
    await expect(card.locator("li.structure", { hasText: "Gateway" })).toContainText("Todas las solicitudes esperan a este componente");
    await expect(card.locator("li.structure", { hasText: "BD del catálogo" })).toContainText("espera a 4 componentes seguidos");
    await expect(card.locator("li.structure .tag").first()).toHaveText("Estructura");
    await expect(card.locator("li.structure")).toHaveCount(2);
  });

  test("on a wide screen the way back sits above the title, the side column scrolls on its own, and more tools shows one at a time", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 820 });
    await openLevel(page, "saturation");
    await expect(page.locator(".play-head .crumbs .back")).toHaveText("← Tu ruta");
    await expect(page.locator(".play-head .crumbs .eyebrow")).toHaveText("Nivel 1");
    // Nothing beside the title pushes it right: it starts where the toolbar and the canvas start.
    const title = (await page.locator(".play-head h1").boundingBox())!, bar = (await page.locator(".stage .toolbar").boundingBox())!;
    expect(Math.abs(title.x - bar.x)).toBeLessThan(2);
    // The side column stays under the bar and scrolls on its own, so it does not stretch the page.
    await openTools(page);
    const side = page.locator(".play-grid > .side");
    expect(await side.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    expect(await side.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    // One tool at a time: the comparison first.
    const tools = page.locator("details.tools");
    await expect(tools.getByRole("tab", { name: "Comparar" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#compare-card")).toBeVisible();
    await expect(page.locator("#tool-file")).toBeHidden();
    await tools.getByRole("tab", { name: "Archivo" }).click();
    await expect(page.locator("#tool-file")).toBeVisible();
    await expect(page.locator("#compare-card")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test.describe("the view of a level", () => {
    test("a level opens on the 2D diagram, and a choice of the maquette is kept for the next one", async ({ page }) => {
      const errors = watchErrors(page);
      await openLevel(page, "saturation");
      const view = page.getByRole("group", { name: "Vista" });
      await expect(view.getByRole("button", { name: "2D" })).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".comp-name").first()).toBeVisible();
      // The guide points at what is drawn: boxes on the diagram, buildings and bridges on the maquette.
      const guide = page.locator(".guide");
      await expect(guide).toContainText("En el lienzo, una caja en rojo no da abasto");
      await view.getByRole("button", { name: "Isométrica" }).click();
      await expect(page.locator(".canvas .iso canvas")).toBeVisible();
      await expect(guide).toContainText("En la maqueta, un edificio con las ventanas en rojo está lleno");
      await expect(guide).not.toContainText("lienzo");
      await guide.getByRole("button", { name: "Entendido: a cambiarlo" }).click();
      await expect(guide).toContainText("Haz clic en una estructura o en un puente");
      await expect(guide).not.toContainText("lienzo");
      await page.goto("/es/play/read-cache");
      await startCase(page);
      await expect(view.getByRole("button", { name: "Isométrica" })).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".canvas .iso canvas")).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("a browser without WebGL gets the 2D diagram, with no isometric view offered", async ({ page }) => {
      const errors = watchErrors(page);
      await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
          return kind.startsWith("webgl") ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
        } as typeof real;
      });
      await openLevel(page, "saturation");
      await expect(page.locator(".comp-name", { hasText: "API" })).toBeVisible();
      await expect(page.getByRole("group", { name: "Vista" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });

  test.describe("editing in the isometric view", () => {
    const iso = async (page: import("@playwright/test").Page) => {
      await openLevel(page, "saturation");
      await page.getByRole("button", { name: "Isométrica" }).click();
      await expect(page.locator(".iso canvas")).toBeVisible();
    };
    const label = (page: import("@playwright/test").Page, name: string) => page.locator("button.iso-label", { hasText: name });
    /** A point on the structure itself: just under its label. */
    const structure = async (page: import("@playwright/test").Page, name: string) => {
      const box = (await label(page, name).boundingBox())!;
      return { x: box.x + box.width / 2, y: box.y + box.height + 30 };
    };

    test("a structure can be selected from its label, edited, and the level solved", async ({ page }) => {
      const errors = watchErrors(page);
      await iso(page);
      await label(page, "API").click();
      await expect(label(page, "API")).toHaveAttribute("aria-pressed", "true");
      await page.locator("#node-inst").fill("2");
      await run(page);
      await expect(page.locator(".verdict.pass")).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("clicking the structure selects it, and clicking the ground clears the selection", async ({ page }) => {
      await iso(page);
      const at = await structure(page, "API");
      await page.mouse.click(at.x, at.y);
      await expect(label(page, "API")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#node-inst")).toBeVisible();
      const canvas = (await page.locator(".iso").boundingBox())!;
      await page.mouse.click(canvas.x + 20, canvas.y + canvas.height - 20);
      await expect(label(page, "API")).toHaveAttribute("aria-pressed", "false");
    });

    test("dragging a structure moves it, and the 2D view shows the new place", async ({ page }) => {
      await iso(page);
      const before = (await label(page, "API").boundingBox())!;
      const at = await structure(page, "API");
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(at.x + 60, at.y + 50, { steps: 6 });
      await page.mouse.move(at.x + 120, at.y + 100, { steps: 6 });
      await page.mouse.up();
      const after = (await label(page, "API").boundingBox())!;
      expect(after.x - before.x).toBeGreaterThan(80);
      expect(after.y - before.y).toBeGreaterThan(60);
      // A drag is not a click: nothing was selected.
      await expect(label(page, "API")).toHaveAttribute("aria-pressed", "false");

      // The level's design did not change, only its layout: it still runs and gives the same verdict.
      await page.getByRole("button", { name: "2D" }).click();
      await expect(page.locator(".comp-name", { hasText: "API" })).toBeVisible();
      await run(page);
      await expect(page.locator(".verdict.fail")).toBeVisible();
    });

    test("dragging the ground turns the board without touching the selection, and the view comes back", async ({ page }) => {
      await iso(page);
      await label(page, "API").click();
      const before = (await label(page, "API").boundingBox())!;
      const canvas = (await page.locator(".iso").boundingBox())!;
      const y = canvas.y + canvas.height - 30;
      await page.mouse.move(canvas.x + 40, y);
      await page.mouse.down();
      await page.mouse.move(canvas.x + 140, y, { steps: 5 });
      await page.mouse.move(canvas.x + 240, y, { steps: 5 });
      await page.mouse.up();
      const turned = (await label(page, "API").boundingBox())!;
      expect(Math.hypot(turned.x - before.x, turned.y - before.y)).toBeGreaterThan(20);
      // Turning is not a click on the ground: the structure stays selected, and nothing moved in the design.
      await expect(label(page, "API")).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "Vista inicial" }).click();
      await expect.poll(async () => { const b = (await label(page, "API").boundingBox())!; return Math.round(Math.hypot(b.x - before.x, b.y - before.y)); }).toBeLessThan(3);
    });

    test("the camera buttons turn and zoom the board", async ({ page }) => {
      await iso(page);
      const spread = async () => {
        const a = (await label(page, "Cliente").boundingBox())!, b = (await label(page, "API").boundingBox())!;
        return Math.hypot(a.x - b.x, a.y - b.y);
      };
      const start = await spread();
      await page.getByRole("button", { name: "Acercar" }).click();
      await page.getByRole("button", { name: "Acercar" }).click();
      await expect.poll(spread).toBeGreaterThan(start * 1.4);
      const before = (await label(page, "API").boundingBox())!;
      await page.getByRole("button", { name: "Girar a la derecha" }).click();
      await expect.poll(async () => { const b = (await label(page, "API").boundingBox())!; return Math.hypot(b.x - before.x, b.y - before.y); }).toBeGreaterThan(20);
    });

    test("a component can be added and connected without leaving the view", async ({ page }) => {
      const errors = watchErrors(page);
      await iso(page);
      await page.locator(".toolbar").getByRole("button", { name: "Base de datos" }).click();
      await expect(page.locator("button.iso-label")).toHaveCount(3);
      await page.locator(".toolbar").getByRole("button", { name: "Conectar" }).click();
      await expect(page.locator(".stage [role=status]")).toContainText("hace la llamada");
      await label(page, "API").click();
      await expect(page.locator(".stage [role=status]")).toContainText("Desde API");
      // The client only makes calls: it cannot be the target, and linking stays on.
      await label(page, "Cliente").click();
      await expect(page.locator(".stage [role=status]")).toContainText("Desde API");
      await label(page, "Base de datos").click();
      // The new connection is selected, ready to edit, and linking mode is over.
      await expect(page.locator("#edge-timeout")).toBeVisible();
      await expect(page.locator(".toolbar").getByRole("button", { name: "Conectar" })).toHaveAttribute("aria-pressed", "false");
      await run(page);
      await expect(page.locator(".verdict.pass, .verdict.fail")).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
});
