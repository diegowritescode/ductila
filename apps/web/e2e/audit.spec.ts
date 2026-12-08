import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import { test, watchErrors } from "./helpers";

/* The scenario audit (10, idea 15): internal. The test server opens it with DUCTILA_INTERNAL_TOOLS=1. */
const saturation = JSON.parse(readFileSync("../../packages/scenarios/library/01-saturation.json", "utf8"));

test.describe("the scenario audit", () => {
  test("says a library scenario is ready to ship, with its tricks, its case and both runs", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/en/internal/audit");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    await page.getByLabel("Scenario", { exact: true }).selectOption("saturation");
    await page.getByRole("button", { name: "Audit" }).click();
    await expect(page.getByRole("heading", { name: "Ready to ship" })).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("The start fails: yes. Our solution passes: yes.")).toBeVisible();
    // Each trick refused, and by what.
    const traps = page.getByRole("region", { name: "Traps" }).locator("tbody tr");
    await expect(traps).toHaveCount(7);
    await expect(traps.filter({ hasText: "A component taken out" })).toContainText("nodeRemoved");
    await expect(traps.filter({ hasText: "A call the caller stops waiting for" })).toContainText("callNotWaited");
    // The start and our solution on the same traffic.
    await expect(page.locator(".cmp-chart")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("names what is wrong with a scenario pasted before it is in the library", async ({ page }) => {
    await page.goto("/en/internal/audit");
    await page.getByLabel("Scenario", { exact: true }).selectOption({ label: "Pasted JSON" });
    // A tenth of the traffic: the start already holds, so there is nothing to solve.
    const calm = structuredClone(saturation);
    calm.id = "calm-saturation";
    calm.model.nodes.client.phases[0].rps = 120;
    await page.getByLabel("Scenario JSON").fill(JSON.stringify(calm));
    await page.getByRole("button", { name: "Audit" }).click();
    await expect(page.getByRole("region", { name: "Verdict" })).toContainText("startPasses", { timeout: 60_000 });

    await page.getByLabel("Scenario JSON").fill("{ not json");
    await page.getByRole("button", { name: "Audit" }).click();
    await expect(page.getByText(/^Not JSON:/)).toBeVisible();
    await page.getByLabel("Scenario JSON").fill("{}");
    await page.getByRole("button", { name: "Audit" }).click();
    await expect(page.getByText(/^Not a scenario:/)).toBeVisible();
  });
});
