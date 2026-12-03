import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { SERVER_LOG } from "../playwright.config";

/** Opens a level and waits for the first run, which always fails: every level starts broken. */
export async function openLevel(page: Page, id: string, locale = "es") {
  await page.goto(`/${locale}/play/${id}`);
  await expect(page.locator(".verdict.fail")).toBeVisible();
}

/** Presses "Run" and waits for the verdict of that run. */
export async function run(page: Page) {
  const button = page.locator(".play-head button.primary");
  await button.click();
  await expect(button).toBeEnabled();
  await expect(page.locator(".verdict.pass, .verdict.fail")).toBeVisible();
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

/** Signs in through the real flow: asks for a link, reads it from the server log, opens it. */
export async function signIn(page: Page, email: string) {
  await page.goto("/es/login");
  await page.locator("#login-email").fill(email);
  await page.getByRole("button", { name: "Envíame un link" }).click();
  await expect(page.locator(".notice")).toBeVisible();
  let link: string | undefined;
  await expect.poll(() => {
    const line = readFileSync(SERVER_LOG, "utf8").split("\n").reverse().find((l) => l.includes(`sign-in link for ${email}`));
    link = line?.slice(line.indexOf("http")).trim();
    return link;
  }).toBeTruthy();
  await page.goto(link!);
  await expect(page.locator(".account")).toContainText(email);
}

/** Fails the test on any page error or console error, except the ones a test expects. */
export function watchErrors(page: Page, allow: RegExp[] = []): string[] {
  const errors: string[] = [];
  const add = (text: string) => { if (!allow.some((a) => a.test(text))) errors.push(text); };
  page.on("pageerror", (e) => add(e.message));
  page.on("console", (m) => { if (m.type() === "error") add(m.text()); });
  return errors;
}
