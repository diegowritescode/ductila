import { expect, test, type Page } from "@playwright/test";
import { watchErrors } from "./helpers";

/*
 * The embeddable player (ADR-017), inside pages of other sites. The tests serve those pages
 * themselves, under made-up domains; the player and its frame come from the real app.
 */
const APP = "http://localhost:4311";
// A replay of the "scale-out" level, as it travels in a link.
const RUN = "XVFNT8MwDP0r6J3DlDLGR26IExIHJDQuiEOUup1Fk5QknYCp_x25G6UiJ8f2e372O6CJydsCUylQaDnQC6XMMcBAr9YrDYXsKNjE8aGGQXa2o_M4lEVhhlQKPtbUwRyQ3Y68XZb4Pz5YTzB4ltTZKRVrygJ3HVMoEk2w03fG3P_-3zlMtHFIjqDQ72wWhtcDmhT9NsNohdRnmErrUf2lK318p-pG6_FNoY8duy-ZW9hTHMqidRwVbM-zKIlnRXdPDws5lPY86eGQiw1OJFUKLgY3pERBRlRa4WOggR7Zc4FZi5ZfpDmg5lxg0MU2iEkdFDzZsD2KlWa3h9GrjcgaSpxOK0DPAeZCwdtPmCuFYlNLZVu4429bJjv06lqhT3HPYs9MKTuOClS3RxeompelCmq63dKNEucziPGy-VdwmEgaDi2lPrHYiJtGN7cXa71ZX-qb5vJKrLI5w5Q00PgD";

/** Opens a page of another site that embeds the player with the given attributes. */
async function embedOn(page: Page, site: string, attributes: string) {
  await page.route(`http://${site}/**`, (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html><head><title>A client's page</title><script src="${APP}/player.js" async></script></head><body><h1>Our post</h1><ductila-player ${attributes}></ductila-player></body></html>`,
  }));
  await page.goto(`http://${site}/post`);
  return page.frameLocator("ductila-player iframe");
}

test.describe("the embeddable player", () => {
  test("shows a run in another site's page, with the attribution", async ({ page }) => {
    const errors = watchErrors(page);
    const player = await embedOn(page, "blog.example", `data="${RUN}" lang="es"`);
    await expect(player.locator(".embed-verdict")).toHaveText("Aguantó");
    await expect(player.locator(".canvas canvas")).toBeVisible();
    // The attribution opens the full replay page, outside the frame.
    const by = player.locator(".embed-by");
    await expect(by).toHaveText("Hecho con Ductila · abrir");
    await expect(by).toHaveAttribute("target", "_blank");
    expect(await by.getAttribute("href")).toBe(`/es/replay#${RUN}`);
    // The run can be played and moved through.
    await player.locator("#tick").fill("300");
    await expect(player.locator(".clock")).toHaveText("30.0 s");
    await player.getByRole("button", { name: "2D" }).click();
    await expect(player.locator(".react-flow")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("follows the language asked for", async ({ page }) => {
    const player = await embedOn(page, "blog.example", `data="${RUN}" lang="en"`);
    await expect(player.locator(".embed-verdict")).toHaveText("It held");
    await expect(player.locator(".embed-by")).toHaveText("Made with Ductila · open");
  });

  test("a licence on its own domain removes the attribution", async ({ page }) => {
    const player = await embedOn(page, "client.example", `data="${RUN}" licence="e2e-licence-key"`);
    await expect(player.locator(".embed-verdict")).toHaveText("Aguantó");
    await expect(player.locator(".embed-by")).toHaveCount(0);
  });

  test("an unknown key shows only the public mode, with the attribution", async ({ page }) => {
    const player = await embedOn(page, "client.example", `data="${RUN}" licence="not-a-real-key"`);
    await expect(player.locator(".embed-verdict")).toHaveText("Aguantó");
    await expect(player.locator(".embed-by")).toBeVisible();
  });

  test("a real key on a domain that is not allowed shows only the public mode", async ({ page }) => {
    const player = await embedOn(page, "copycat.example", `data="${RUN}" licence="e2e-licence-key"`);
    await expect(player.locator(".embed-verdict")).toHaveText("Aguantó");
    await expect(player.locator(".embed-by")).toBeVisible();
  });

  test("a key opened directly, outside any page, shows the public mode", async ({ page }) => {
    await page.goto(`/embed/es?k=e2e-licence-key#${RUN}`);
    await expect(page.locator(".embed-verdict")).toHaveText("Aguantó");
    await expect(page.locator(".embed-by")).toBeVisible();
  });

  test("a replay that is not valid says so, and nothing is drawn", async ({ page }) => {
    const player = await embedOn(page, "blog.example", `data="AAAA"`);
    await expect(player.locator("main")).toContainText("no es un replay válido");
    // With neither a replay nor data, the element stays empty.
    await page.route("http://empty.example/**", (route) => route.fulfill({ contentType: "text/html", body: `<!doctype html><script src="${APP}/player.js"></script><ductila-player></ductila-player>` }));
    await page.goto("http://empty.example/");
    await expect(page.locator("ductila-player")).toBeAttached();
    await expect(page.locator("ductila-player iframe")).toHaveCount(0);
  });

  test("only the player can be framed: the app itself refuses", async ({ request }) => {
    const app = await request.get("/es");
    expect(app.headers()["x-frame-options"]).toBe("DENY");
    expect(app.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    const player = await request.get("/embed/es");
    expect(player.headers()["x-frame-options"]).toBeUndefined();
    expect(player.headers()["content-security-policy"]).toContain("frame-ancestors *");
    expect(player.headers()["x-robots-tag"]).toContain("noindex");
    expect((await request.get("/embed/xx")).status()).toBe(404);
    expect((await request.get("/embed/es/r/doesNotExist1")).status()).toBe(404);
  });
});
