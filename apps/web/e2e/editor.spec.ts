import { readFileSync, writeFileSync } from "node:fs";
import { expect } from "@playwright/test";
import { openLevel, openTools, select, test, watchErrors } from "./helpers";

const mod = process.platform === "darwin" ? "Meta" : "Control";
/** Moves the focus out of any field, so keys go to the page. */
const blur = (page: import("@playwright/test").Page) => page.locator(".play-head h1").click();

test.describe("the editor: keyboard and files", () => {
  test("runs from the keyboard, even while typing in a field", async ({ page }) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await page.keyboard.press(`${mod}+Enter`);
    await expect(page.locator(".verdict.pass")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("an edit can be undone and redone, with the buttons and with the keys", async ({ page }) => {
    await openLevel(page, "saturation");
    await expect(page.locator("#undo")).toBeDisabled();
    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await expect(page.locator("#undo")).toBeEnabled();
    await page.locator("#undo").click();
    await expect(page.locator("#node-inst")).toHaveValue("1");
    await page.locator("#redo").click();
    await expect(page.locator("#node-inst")).toHaveValue("2");

    await blur(page);
    await page.keyboard.press(`${mod}+z`);
    await select(page, "API");
    await expect(page.locator("#node-inst")).toHaveValue("1");
    await blur(page);
    await page.keyboard.press(`${mod}+Shift+z`);
    await select(page, "API");
    await expect(page.locator("#node-inst")).toHaveValue("2");
  });

  test("Delete removes what is selected, never the client, and undo brings it back", async ({ page }) => {
    await openLevel(page, "read-cache");
    await page.getByRole("button", { name: "Cache", exact: true }).click();
    await expect(page.locator(".comp")).toHaveCount(4);
    await blur(page);
    // Adding selected the new component; the click on the title did not change that.
    await page.keyboard.press("Delete");
    await expect(page.locator(".comp")).toHaveCount(3);
    await page.keyboard.press(`${mod}+z`);
    await expect(page.locator(".comp")).toHaveCount(4);

    await select(page, "Cliente");
    await blur(page);
    await page.keyboard.press("Delete");
    await expect(page.locator(".comp")).toHaveCount(4);
    // A locked component stays too.
    await select(page, "Base de datos");
    await blur(page);
    await page.keyboard.press("Delete");
    await expect(page.locator(".comp")).toHaveCount(4);

    // Typing in a field is typing: Backspace edits the text and removes nothing.
    await page.locator(".comp-name", { hasText: "Cache" }).click();
    await page.locator("#node-name").press("Backspace");
    await expect(page.locator(".comp")).toHaveCount(4);
    await page.keyboard.press("Escape");
  });

  test("a design is exported as a file and imported back, and a bad file is refused with a reason", async ({ page }, info) => {
    const errors = watchErrors(page);
    await openLevel(page, "saturation");
    await select(page, "API");
    await page.locator("#node-inst").fill("2");
    await openTools(page, "Archivo");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar JSON" }).click();
    const file = info.outputPath("saturation.json");
    await (await download).saveAs(file);
    const exported = JSON.parse(readFileSync(file, "utf8"));
    expect(exported.nodes.api.instances).toBe(2);
    expect(exported.schemaVersion).toBe(1);
    expect(Object.keys(exported.layout).sort()).toEqual(["api", "client"]);

    // Back to the start, then the file brings the fix in.
    await page.getByRole("button", { name: "Reiniciar diseño" }).click();
    await select(page, "API");
    await expect(page.locator("#node-inst")).toHaveValue("1");
    await page.locator("#import-json").setInputFiles(file);
    await select(page, "API");
    await expect(page.locator("#node-inst")).toHaveValue("2");
    await page.keyboard.press(`${mod}+Enter`);
    await expect(page.locator(".verdict.pass")).toBeVisible();

    const bad = info.outputPath("bad.json");
    writeFileSync(bad, JSON.stringify({ ...exported, edges: { e1: { id: "e1", from: "client", to: "nowhere", mode: "sync" } } }));
    await page.locator("#import-json").setInputFiles(bad);
    await expect(page.locator(".card .bad[role=alert]")).toContainText("no es un diseño válido");
    writeFileSync(bad, "not json");
    await page.locator("#import-json").setInputFiles(bad);
    await expect(page.locator(".card .bad[role=alert]")).toHaveText("El archivo no es JSON válido.");
    // The design on the canvas is untouched.
    await select(page, "API");
    await expect(page.locator("#node-inst")).toHaveValue("2");
    expect(errors).toEqual([]);
  });

  test("the shortcuts are listed with the design's file, under more tools", async ({ page }) => {
    await openLevel(page, "saturation");
    await openTools(page, "Archivo");
    await page.locator(".shortcuts summary").click();
    await expect(page.locator(".shortcuts dl div")).toHaveCount(6);
  });
});
