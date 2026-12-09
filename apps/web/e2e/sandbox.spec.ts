import { expect } from "@playwright/test";
import { openTools, run, select, startCase, test, watchErrors } from "./helpers";

/** Opens a sandbox template and waits for its first run, which holds: a template is a working design. */
async function openTemplate(page: import("@playwright/test").Page, id: string) {
  await page.goto(`/es/play/${id}`);
  await expect(page.locator(".verdict.pass")).toBeVisible();
}

test.describe("sandbox", () => {
  test("a template is a working design with ideas to try and nothing to solve", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/exercises");
    await page.locator("#f-kind").selectOption("sandbox");
    await page.getByRole("link", { name: /Monolito/ }).click();
    await expect(page.locator(".verdict.pass")).toBeVisible();
    await expect(page.locator(".play-head .eyebrow")).toHaveText("Plantilla 1");
    await expect(page.getByRole("heading", { name: "Lienzo libre" })).toBeVisible();
    await expect(page.locator("ol.hints li")).toHaveCount(3);
    // Nothing to solve: no level guide, no stars.
    await expect(page.locator(".guide")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("the traffic can be raised until the design gives, which a level never allows", async ({ page }) => {
    await openTemplate(page, "sandbox-monolith");
    await select(page, "Usuarios");
    await page.locator("#phase-0-rps").fill("3000");
    await run(page);
    await expect(page.locator(".verdict.fail li.bad").first()).toBeVisible();

    // The same edit has no place in a level: its inspector shows no traffic.
    await page.goto("/es/play/saturation");
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    await select(page, "Cliente");
    await expect(page.locator("#client-timeout")).toBeVisible();
    await expect(page.locator("#phase-0-rps")).toHaveCount(0);
  });

  test("an injected fault breaks the run, and travels with the shared link", async ({ page, browser }) => {
    const errors = watchErrors(page);
    await openTemplate(page, "sandbox-monolith");
    await page.getByRole("button", { name: "Agregar una falla" }).click();
    await page.locator("#fault-0-node").selectOption("db");
    await page.locator("#fault-0-from").fill("10");
    await page.locator("#fault-0-to").fill("40");
    await run(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    // The chart marks when the fault was in force and says what it was.
    await expect(page.locator(".chart rect.fault")).toHaveCount(1);
    await expect(page.locator(".chart-faults li")).toHaveText("Base de datos se cae del segundo 10 al 40.");
    // The selected component shows what happened to it in the run.
    await select(page, "Base de datos");
    await expect(page.locator("#total-rejected")).not.toHaveText("0");

    await openTools(page, "Compartir");

    await page.getByRole("button", { name: "Crear link" }).click();
    const link = await page.locator("#share-link").inputValue();

    // Someone else, in a clean browser, sees the same run and the fault that caused it.
    const other = await (await browser.newContext()).newPage();
    await other.goto(link);
    await expect(other.locator(".badge.verified")).toBeVisible();
    await expect(other.locator(".verdict.fail")).toBeVisible();
    await expect(other.locator(".card.faults li")).toHaveText("Base de datos se cae del segundo 10 al 40.");

    // Opening it in the editor brings the design and its fault along, with no account (09).
    await other.getByRole("link", { name: "Abrir este diseño en el editor" }).click();
    await expect(other).toHaveURL(/\/es\/play\/sandbox-monolith#d=/);
    await expect(other.locator(".verdict.fail")).toBeVisible();
    await expect(other.locator("#fault-0-node")).toHaveValue("db");
    await expect(other.locator("#fault-0-to")).toHaveValue("40");
    expect(errors).toEqual([]);
  });

  test("a zone can be cut off from the rest, and the fault travels with the shared link", async ({ page, browser }) => {
    const errors = watchErrors(page);
    await openTemplate(page, "sandbox-three-tier");
    await select(page, "Web 1");
    await page.locator("#node-zone").selectOption("zone-a");
    await expect(page.locator(".zone-tag")).toHaveText("A");

    await page.getByRole("button", { name: "Agregar una falla" }).click();
    await page.locator("#fault-0-node").selectOption("group:zone-a");
    await page.locator("#fault-0-kind").selectOption("partition");
    await page.locator("#fault-0-from").fill("10");
    await page.locator("#fault-0-to").fill("40");
    await run(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();

    await openTools(page, "Compartir");

    await page.getByRole("button", { name: "Crear link" }).click();
    const link = await page.locator("#share-link").inputValue();
    const other = await (await browser.newContext()).newPage();
    await other.goto(link);
    await expect(other.locator(".badge.verified")).toBeVisible();
    await expect(other.locator(".card.faults li")).toHaveText("Toda la zona A queda aislada del resto del segundo 10 al 40.");
    await expect(other.locator(".chart rect.fault")).toHaveCount(1);
    // The isometric view shows the zone on the component's label.
    await page.getByRole("button", { name: "Isométrica" }).click();
    await expect(page.locator(".iso-label em")).toHaveText("A");
    expect(errors).toEqual([]);
  });

  test("a fault can hit a component the player added", async ({ page }) => {
    const errors = watchErrors(page);
    await openTemplate(page, "sandbox-monolith");
    await page.getByRole("button", { name: "Externo", exact: true }).click();
    await page.getByRole("button", { name: "Agregar una falla" }).click();
    await page.locator("#fault-0-node").selectOption({ index: (await page.locator("#fault-0-node option").count()) - 1 });
    await run(page);
    await expect(page.locator(".verdict.pass, .verdict.fail")).toBeVisible();
    await expect(page.locator(".verdict")).not.toContainText("unknown");
    expect(errors).toEqual([]);
  });

  test("a charge is marked once, a repeated call to it asks for a key, and a call can be optional (engine 0.10.0)", async ({ page }) => {
    const errors = watchErrors(page);
    await openTemplate(page, "sandbox-microservices");
    await select(page, "Pagos");
    await page.locator("#node-effect").check();
    await expect(page.locator(".comp", { hasText: "Pagos" }).locator(".comp-inst")).toHaveText("efecto");
    await openTools(page, "Revisión");
    const card = page.locator(".findings");
    await card.getByRole("button", { name: "Mostrar lo que dice el diseño" }).click();
    // The call to the payments goes to the inspector from what the review says about it.
    await card.locator("li", { hasText: "servicio externo" }).getByRole("button").click();
    await page.locator("#edge-retries").fill("2");
    await expect(card).toContainText("sin clave de idempotencia");
    await page.locator("#edge-key").check();
    await expect(card).not.toContainText("sin clave de idempotencia");
    await page.locator("#edge-optional").check();
    await expect(page.locator(".react-flow__edge.edge-optional")).toHaveCount(1);
    await expect(page.locator(".react-flow__edge-text", { hasText: "opcional · clave" })).toHaveCount(1);
    await run(page);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a balancer over two zones can check its targets (engine 0.10.0)", async ({ page }) => {
    await openTemplate(page, "sandbox-two-zones");
    await openTools(page, "Revisión");
    const card = page.locator(".findings");
    await card.getByRole("button", { name: "Mostrar lo que dice el diseño" }).click();
    await expect(card).toContainText("sin revisarlos");
    await select(page, "Balanceador");
    await page.locator("#node-health").fill("1000");
    await expect(card).not.toContainText("sin revisarlos");
    await expect(page.locator(".comp", { hasText: "Balanceador" }).locator(".comp-inst")).toHaveText("revisa");
  });

  test("every template opens and holds as given", async ({ page }) => {
    for (const id of ["sandbox-three-tier", "sandbox-queue-worker", "sandbox-microservices", "sandbox-two-zones"]) await openTemplate(page, id);
  });
});
