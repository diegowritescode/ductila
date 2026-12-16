import { expect, test } from "@playwright/test";
import { solveLevelOne, startCase, watchErrors } from "./helpers";

/* What search engines and link previews get: titles, descriptions, translations, the sitemap and the launch switch. */
const BASE = "http://localhost:4311";
// Next may send a page's metadata after the first bytes, so the tags are looked for in the whole document.
const head = async (page: import("@playwright/test").Page, selector: string, attribute = "content") => page.locator(selector).first().getAttribute(attribute, { timeout: 10_000 });

test.describe("public pages", () => {
  test("the home page describes itself and points at its translation", async ({ page }) => {
    await page.goto("/es");
    await expect(page).toHaveTitle("Ductila: diseña una arquitectura de software y mírala bajo carga");
    expect(await head(page, 'meta[name="description"]')).toContain("Dibuja una arquitectura");
    expect(await head(page, 'link[rel="canonical"]', "href")).toBe(`${BASE}/es`);
    expect(await head(page, 'link[rel="alternate"][hreflang="en"]', "href")).toBe(`${BASE}/en`);
    expect(await head(page, 'link[rel="alternate"][hreflang="x-default"]', "href")).toBe(`${BASE}/es`);
    expect(await head(page, 'meta[property="og:title"]')).toContain("Ductila");
    expect(await head(page, 'meta[property="og:image"]')).toContain("/opengraph-image");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    // The explanation is in the page itself, not only behind a level: level 1 in four moments.
    await expect(page.locator(".story .step")).toHaveCount(4);
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data).toMatchObject({ "@type": "WebApplication", name: "Ductila", inLanguage: "es" });

    await page.goto("/en");
    await expect(page).toHaveTitle("Ductila: design a software architecture and watch it under load");
    expect(await head(page, 'link[rel="canonical"]', "href")).toBe(`${BASE}/en`);
  });

  test("a level has its own title and description, readable without running anything", async ({ page, request }) => {
    await page.goto("/es/play/retry-storm");
    await expect(page).toHaveTitle(/\(Nivel 3\) · Ductila$/);
    expect((await head(page, 'meta[name="description"]'))!.length).toBeGreaterThan(60);
    expect(await head(page, 'link[rel="canonical"]', "href")).toBe(`${BASE}/es/play/retry-storm`);
    expect(await head(page, 'link[rel="alternate"][hreflang="en"]', "href")).toBe(`${BASE}/en/play/retry-storm`);
    // The level's title is in the HTML the server sends. Without an account a level that is not open shows the way in
    // (09, amendment of 2026-12-10); one that is open sends the case it opens with.
    const html = await (await request.get("/en/play/retry-storm")).text();
    expect(html).toContain("<h1");
    expect(html).toContain("auth locked");
    expect(html).not.toContain('class="case-lead"');
    expect(await (await request.get("/en/play/square-2017")).text()).toContain('class="case-lead"');
    expect((await request.get("/es/play/no-such-level")).status()).toBe(404);
  });

  test("a level has its own link preview picture", async ({ page, request }) => {
    await page.goto("/es/play/retry-storm");
    expect(await head(page, 'meta[property="og:image"]')).toBe(`${BASE}/es/play/retry-storm/opengraph-image`);
    expect(await head(page, 'meta[name="twitter:image"]')).toBe(`${BASE}/es/play/retry-storm/opengraph-image`);
    for (const locale of ["es", "en"]) {
      const res = await request.get(`/${locale}/play/retry-storm/opengraph-image`);
      expect(res.status(), locale).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
    }
    expect((await request.get("/es/play/no-such-level/opengraph-image")).status()).toBe(404);
  });

  test("without an account a few lessons and exercises open, and the rest show the way in", async ({ page }) => {
    const errors = watchErrors(page);
    // A level that is not open (09, amendment of 2026-12-10): what it is, the drawn gate, the way in and what is open.
    await page.goto("/es/play/retry-storm");
    const door = page.locator("main.locked");
    await expect(door.getByRole("heading", { level: 1 })).toHaveText("El pico terminó. La caída, no.");
    await expect(door.locator("svg.locked-art")).toBeVisible();
    await expect(page.locator(".play-head")).toHaveCount(0);
    await expect(door.getByRole("heading", { name: "Este ejercicio se abre con tu cuenta" })).toBeVisible();
    await expect(door.getByRole("link", { name: "Crear cuenta gratis" })).toHaveAttribute("href", "/es/register?next=%2Fes%2Fplay%2Fretry-storm");
    await expect(door.getByRole("link", { name: "Ya tengo cuenta" })).toHaveAttribute("href", "/es/login?next=%2Fes%2Fplay%2Fretry-storm");
    const open = door.locator(".open-list a");
    expect(await open.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["/es/learn/why-apis-fall", "/es/play/saturation", "/es/play/square-2017", "/es/play/url-shortener", "/es/play/failure-proof-checkout", "/es/play/sandbox-monolith"]);
    // Level 1 is one of them, and it plays.
    await open.filter({ hasText: "Nivel 1" }).click();
    await expect(page).toHaveURL(/\/es\/play\/saturation$/);
    await startCase(page);
    await expect(page.locator(".verdict.fail")).toBeVisible();
    // The home page is the landing for a visitor, not a path: the way back is the list of exercises (H106).
    await expect(page.locator(".play-head .crumbs .back")).toHaveText("← Ejercicios");
    await expect(page.locator(".play-head .crumbs .back")).toHaveAttribute("href", "/es/exercises");
    // Once solved, the next step opens with an account, and its button says so with a padlock (H104).
    await solveLevelOne(page);
    await expect(page.locator(".button.shut .lock-icon")).toBeVisible();
    await expect(page.locator(".button.shut")).toContainText("Lección 2");

    // A lesson that is not open shows the same door; lesson 1 opens.
    await page.goto("/es/learn/what-a-cache-does");
    await expect(page.locator("main.locked").getByRole("heading", { name: "Esta lección se abre con tu cuenta" })).toBeVisible();
    await expect(page.locator("main.locked").getByRole("link", { name: "Crear cuenta gratis" })).toHaveAttribute("href", "/es/register?next=%2Fes%2Flearn%2Fwhat-a-cache-does");
    await page.goto("/es/learn/why-apis-fall");
    await expect(page.locator(".lesson-step").getByRole("heading", { level: 1 })).toHaveText("¿Por qué se cae una API?");

    // The lists set apart what opens without an account, and dim what needs one behind a padlock (H104).
    await page.goto("/es/exercises");
    await expect(page.locator('tr.is-open[data-id="saturation"] .access.open')).toHaveText("Sin cuenta · Pruébalo");
    await expect(page.locator('tr.is-locked[data-id="retry-storm"] .state.shut')).toHaveText("Con cuenta");
    await expect(page.locator("tr.is-open")).toHaveCount(5);
    await expect(page.locator("tr.is-locked")).toHaveCount(25);
    expect(Number(await page.locator('tr[data-id="retry-storm"] .c-exercise').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.6);
    await expect(page.locator(".visitor-card")).toContainText("Sin cuenta puedes abrir 5 de 30.");
    await page.goto("/es/learn");
    await expect(page.locator(".lesson-index li.is-open .access.open")).toHaveText(["Sin cuenta · Pruébala", "Sin cuenta · Pruébala"]);
    await expect(page.locator(".lesson-index li.is-locked .lock-corner")).toHaveCount(19);
    await expect(page.locator(".lesson-index li.is-locked").first()).toContainText("Ábrela con tu cuenta");
    await expect(page.locator(".visitor-card")).toContainText("Sin cuenta puedes abrir 2 de 21.");
    expect(errors).toEqual([]);
  });

  test("the scope page says what the simulation models and what it leaves out", async ({ page }) => {
    await page.goto("/es");
    await page.locator(".landing footer").getByRole("link", { name: "Qué modela la simulación" }).click();
    await expect(page).toHaveURL(/\/es\/model$/);
    await expect(page).toHaveTitle("Qué modela la simulación · Ductila");
    for (const title of ["Cómo funciona una corrida", "Qué representa bien", "Qué simplifica", "Qué deja por fuera"]) await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.locator("main")).toContainText("Erlang C");
    await page.goto("/en/model");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What the simulation models");
    // Every page links to it.
    await page.goto("/en/play/saturation");
    await expect(page.locator(".site-foot a", { hasText: "What the simulation models" })).toHaveAttribute("href", "/en/model");
  });

  test("the Lab page shows the engine against a real system, with both sides and the data", async ({ page, request }) => {
    const errors = watchErrors(page);
    await page.goto("/es/lab");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lab: el motor frente a un sistema real");
    await expect(page.locator(".lab-verdict")).toHaveCount(4);
    await expect(page.locator(".lab-verdict.verified")).toHaveCount(3);
    // The database experiment does not agree within its limit, and the page says so.
    await expect(page.locator("#database .lab-verdict.mismatch")).toHaveText("El motor no coincide con el sistema real");
    await expect(page.locator("#database tbody tr")).toHaveCount(7);
    await expect(page.locator("#saturation tbody tr")).toHaveCount(8);
    await expect(page.locator("#retry-storm tbody tr")).toHaveCount(4);
    await expect(page.locator("#retry-storm tbody tr").nth(1)).toContainText("nunca");
    await expect(page.locator("#retry-storm svg")).toHaveCount(4);
    // The engine against queueing theory: four systems, every case within its limit.
    await expect(page.locator("#theory .lab-verdict.verified")).toHaveText("El motor coincide con las fórmulas");
    await expect(page.locator("#theory table")).toHaveCount(4);
    await expect(page.locator("#theory caption").first()).toContainText("Erlang C");
    await expect(page.locator("#theory tbody tr")).toHaveCount(13);
    await expect(page.locator(".site-foot a", { hasText: "Lab" })).toHaveAttribute("href", "/es/lab");
    const data = await request.get("/api/lab/retry-storm");
    expect(data.status()).toBe(200);
    expect((await data.json()).order.agrees).toBe(true);
    expect((await (await request.get("/api/lab/theory")).json()).agrees).toBe(true);
    expect((await request.get("/api/lab/nothing")).status()).toBe(404);
    await page.goto("/en/lab");
    await expect(page.locator(".lab-verdict").first()).toHaveText("The engine agrees with the real system");
    expect(errors).toEqual([]);
  });

  test("a page to read has a side column that stays in view, with every section and the one being read", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/lab");
    const side = page.locator(".wide-side");
    expect(await side.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    // Every section, and beside each experiment its verdict.
    const toc = side.locator(".toc");
    await expect(toc.getByRole("link")).toHaveCount(8);
    await expect(toc.locator(".toc-note.ok")).toHaveCount(3);
    await expect(toc.locator(".toc-note.bad")).toHaveText(["no coincide"]);
    const database = toc.getByRole("link", { name: /Una base de datos real/ });
    await database.click();
    await expect(page).toHaveURL(/#database$/);
    await expect(database).toHaveAttribute("aria-current", "location");
    // The model: its four parts.
    await page.goto("/es/model");
    await expect(page.locator(".wide-side .toc").getByRole("link")).toHaveText(["Cómo funciona una corrida", "Qué representa bien", "Qué simplifica", "Qué deja por fuera"]);
    expect(errors).toEqual([]);
  });

  test("signing in and signing up show the product beside the form, with a maquette of level 1", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/es/login");
    await expect(page.locator(".auth-title")).toHaveText("Diseña sistemas que ceden sin romperse.");
    await expect(page.locator(".auth-points li")).toHaveCount(3);
    // Signing in, both instances already stand and the load holds.
    const art = page.locator(".auth-art");
    await expect(art).toHaveClass(/steady/);
    await expect(art.locator(".c-held")).toContainText("Aguanta");
    await expect(art.locator(".c-rise")).toHaveCount(0);
    const card = (await page.locator(".auth-card").boundingBox())!;
    expect(card.x).toBeGreaterThan((await art.boundingBox())!.x + 500);
    // Signing up, the story plays once: the full API, a second instance, the load held.
    await page.goto("/es/register");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Crea tu cuenta");
    await expect(art).toHaveClass(/story/);
    await expect(art.locator(".c-rise")).toContainText("+1 instancia");
    // With reduced motion it is the picture of the end: the queue gone, the second instance standing.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    expect(await art.locator(".q").first().evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    expect(await art.locator(".rise").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    // On a phone the maquette comes small over the form, without the title.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".auth-title")).toBeHidden();
    await expect(art).toBeVisible();
    expect((await art.boundingBox())!.y).toBeLessThan((await page.locator(".auth-card").boundingBox())!.y);
    expect(errors).toEqual([]);
  });

  test("an address that leads nowhere has its own page, in the site's frame and language", async ({ page }) => {
    const errors = watchErrors(page, [/404/]);
    const res = await page.goto("/es/nada/por/aqui");
    expect(res?.status()).toBe(404);
    await expect(page.locator(".top")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta página no existe.");
    // The drawing of a road that ends before an empty plot, and the ways on.
    await expect(page.locator(".missing-art")).toBeVisible();
    await expect(page.locator(".missing-art .c-404")).toContainText("404");
    const go = page.locator(".missing-go");
    await expect(go.getByRole("link")).toHaveText(["Ir al inicio", "Ejercicios", "Lecciones"]);
    await go.getByRole("link", { name: "Ejercicios" }).click();
    await expect(page).toHaveURL(/\/es\/exercises$/);
    // A level that does not exist, in English.
    expect((await page.goto("/en/play/no-such-level"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page does not exist.");
    await expect(page.locator(".missing-go").getByRole("link").first()).toHaveAttribute("href", "/en");
    expect(errors).toEqual([]);
  });

  test("the sitemap lists every content page in both languages", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    for (const path of ["/es", "/en", "/es/model", "/en/model", "/es/play/saturation", "/en/play/saturation", "/es/play/square-2017"]) expect(xml, path).toContain(`<loc>${BASE}${path}</loc>`);
    expect(xml).toContain('hreflang="en"');
    // Pages that are not content stay out.
    for (const path of ["/login", "/register", "/replay", "/r/", "/embed", "/api"]) expect(xml, path).not.toContain(path);
  });

  test("search engines stay out until the launch switch is on", async ({ page, request }) => {
    // The test server runs without ALLOW_INDEXING, like production before the launch.
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Disallow: \/\s*$/m);
    expect(robots).not.toContain("Sitemap:");
    expect((await request.get("/es")).headers()["x-robots-tag"]).toContain("noindex");
    await page.goto("/es");
    expect(await head(page, 'meta[name="robots"]')).toContain("noindex");
  });

  test("no response says what it is built with", async ({ request }) => {
    for (const path of ["/es", "/api/health", "/robots.txt", "/embed/es"]) {
      expect((await request.get(path)).headers()["x-powered-by"], path).toBeUndefined();
    }
  });

  test("sign-in and replays are never offered to search engines", async ({ page }) => {
    for (const path of ["/es/login", "/es/register", "/es/replay"]) {
      await page.goto(path);
      expect(await head(page, 'meta[name="robots"]'), path).toContain("noindex");
    }
  });

  test("the first visit goes to the language the browser asks for", async ({ browser }) => {
    for (const [locale, path] of [["en-US", "/en"], ["es-CO", "/es"], ["fr-FR", "/es"]] as const) {
      const context = await browser.newContext({ locale });
      const page = await context.newPage();
      await page.goto("/");
      await expect(page, locale).toHaveURL(new RegExp(`${path}$`));
      await context.close();
    }
  });

  test("the logo is in the page and the browser gets an icon", async ({ page, request }) => {
    await page.goto("/es");
    // The logo is a drawing, so its name is given to those who cannot see it.
    await expect(page.locator(".landing .nav a.brand").getByRole("img", { name: "Ductila" })).toBeVisible();
    await page.goto("/es/lab");
    await expect(page.locator("nav.top a.brand").getByRole("img", { name: "Ductila" })).toBeVisible();
    const icon = await head(page, 'link[rel="icon"]', "href");
    expect(icon).toContain("/icon.svg");
    const res = await request.get(icon!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/svg+xml");
  });

  test("the landing page says what the product is, starts the path with a lesson, and leads to an account", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diseña sistemas que ceden sin romperse.");
    // The site navigation gives way to the landing's own.
    await expect(page.locator("nav.top")).toBeHidden();
    await expect(page.locator(".landing .nav").getByRole("link", { name: "Entrar" })).toBeVisible();
    // The consent question is a card over the landing, at the bottom of the screen, and does not push it down.
    await expect(page.locator(".consent")).toBeVisible();
    expect((await page.locator(".consent").boundingBox())!.y).toBeGreaterThan(500);
    expect((await page.locator(".landing main").boundingBox())!.y).toBe(0);
    await expect(page.locator(".track")).toHaveCount(5);
    await expect(page.locator(".track").first()).toContainText("17 niveles");
    // The figures are level 1 run by the engine: before its fix the goal is missed, after it is met.
    await expect(page.locator(".cmp .cmp-row.broke")).toHaveCount(1);
    await expect(page.locator(".cmp .cmp-row.held")).toHaveCount(1);
    // The path starts with a lesson, open to anyone.
    await expect(page.locator(".hero").getByRole("link", { name: "Empieza por la primera lección" })).toHaveAttribute("href", "/es/learn/why-apis-fall");
    // Its bar links the same pages as the site's.
    const pages = page.locator(".landing .nav nav a");
    await expect(pages).toHaveText(["Lecciones", "Ejercicios", "Lab", "El modelo"]);
    expect(await pages.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["/es/learn", "/es/exercises", "/es/lab", "/es/model"]);
    await page.locator(".landing .nav").getByRole("link", { name: "Crear cuenta" }).click();
    await expect(page).toHaveURL(/\/es\/register$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Crea tu cuenta");
    // The other language opens the same page.
    await page.locator(".langs a", { hasText: "EN" }).click();
    await expect(page).toHaveURL(/\/en\/register$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Create your account");
    expect(errors).toEqual([]);
  });

  test("the landing page's maquette plays level 1 as the visitor scrolls, and its traffic keeps flowing", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/es");
    // A drawing, not a 3D canvas: it is there for every browser, and it assembles once it is framed.
    const maquette = page.locator(".landing .scene-wrap svg.mq");
    await expect(maquette).toHaveClass(/ready/);
    await expect(page.locator(".landing .scene-wrap canvas")).toHaveCount(0);
    // Standing still, the requests keep moving down the road.
    const where = () => maquette.locator(".rq").evaluateAll((list) => list.map((c) => `${c.getAttribute("cx")},${c.getAttribute("cy")}`).join(" "));
    const before = await where();
    await expect.poll(where).not.toBe(before);
    // Story time t: block i of the story, and how far its middle has gone past the middle of the screen.
    const scrollTo = (t: number) => page.evaluate((t) => {
      const blocks = Array.from(document.querySelectorAll<HTMLElement>("[data-block]"));
      const b = blocks[Math.floor(t)]!.getBoundingClientRect();
      window.scrollTo(0, b.top + window.scrollY + (t % 1) * b.height - window.innerHeight / 2);
    }, t);
    // The second moment: the queue is full, the API's windows are copper, requests are turned away.
    await scrollTo(2.7);
    await expect.poll(() => maquette.locator(".qc.in").count()).toBeGreaterThanOrEqual(18);
    await expect(maquette.locator(".api1 .win.hot").first()).toBeAttached();
    await expect.poll(() => maquette.locator(".rq.bad").count()).toBeGreaterThan(0);
    await expect(page.locator('[data-label="queue"]')).toHaveCSS("opacity", "1");
    // The last: a second instance stands, the queue is empty, the load holds.
    await scrollTo(4.7);
    await expect.poll(() => maquette.locator(".mq-rise").evaluate((g) => getComputedStyle(g).opacity)).toBe("1");
    await expect.poll(() => maquette.locator(".qc.in").count()).toBe(0);
    await expect(maquette.locator(".api1 .win.hot")).toHaveCount(0);
    await expect(page.locator('[data-label="verdict-after"]')).toHaveCSS("opacity", "1");
    expect(errors).toEqual([]);
  });

  test("the landing page opens in the other language and fits a phone", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/es");
    await page.locator(".landing .nav-lang").click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design systems that bend without breaking.");
    // Scrolled from top to bottom, nothing is wider than the screen.
    for (const id of ["momento-2", "curva", "adentro", "lab", "empieza"]) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(390);
    }
    await expect(page.locator(".landing footer").getByRole("link", { name: "Español" })).toBeVisible();
    // On a phone the pages fold into a menu.
    await page.evaluate(() => window.scrollTo(0, 0));
    const menu = page.locator("#landing-menu");
    await expect(menu).toBeHidden();
    await page.locator(".landing .nav").getByRole("button", { name: "Menu" }).click();
    await expect(menu.getByRole("link")).toHaveText(["Lessons", "Exercises", "Lab", "The model", "Sign in"]);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await page.locator(".landing .nav").getByRole("button", { name: "Menu" }).click();
    await menu.getByRole("link", { name: "Exercises" }).click();
    await expect(page).toHaveURL(/\/en\/exercises$/);
    expect(errors).toEqual([]);
  });

  test("with reduced motion the landing page shows its stills", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await page.goto("/es");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The maquette is a picture: its requests stand where they are.
    const maquette = page.locator(".landing svg.mq");
    await expect(maquette).toHaveClass(/ready/);
    const where = () => maquette.locator(".rq").evaluateAll((list) => list.map((c) => `${c.getAttribute("cx")},${c.getAttribute("cy")}`).join(" "));
    const first = await where();
    await page.waitForTimeout(400);
    expect(await where()).toBe(first);
    await page.locator("#lab").scrollIntoViewIfNeeded();
    await expect(page.locator("#lab .verdict-tag").first()).toBeVisible();
    expect(errors).toEqual([]);
    await context.close();
  });

  test("the bar links every page a visitor can open, marks the one open, and fits down to where it folds", async ({ page }) => {
    const errors = watchErrors(page);
    const pages = [
      { name: "Lecciones", url: /\/es\/learn$/ },
      { name: "Ejercicios", url: /\/es\/exercises$/ },
      { name: "Lab", url: /\/es\/lab$/ },
      { name: "El modelo", url: /\/es\/model$/ },
    ];
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/es/privacy");
    const links = page.locator("#top-links");
    // The path is the home page of someone signed in. Signed out the home page is the landing, so the bar offers no
    // path (H104); the logo still leads home.
    await expect(links.getByRole("link", { name: "Ruta", exact: true })).toHaveCount(0);
    await expect(page.locator(".site-foot").getByRole("link", { name: "Ruta", exact: true })).toHaveCount(0);
    await expect(page.locator(".top .brand")).toHaveAttribute("href", "/es");
    for (const p of pages) {
      await links.getByRole("link", { name: p.name, exact: true }).click();
      await expect(page).toHaveURL(p.url);
      await expect(links.locator("a[aria-current=page]")).toHaveText(p.name);
    }
    // The widest the bar folds at, signed out, in both languages: nothing spills out of it.
    await page.setViewportSize({ width: 861, height: 800 });
    for (const path of ["/es/login", "/en/login"]) {
      await page.goto(path);
      await expect(links).toBeVisible();
      expect(await links.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(861);
    }
    expect(errors).toEqual([]);
    // A lesson is under the lessons. Last, after the errors: a lesson starts the engine's worker, and WebKit reports
    // the worker's files it cuts short when the test closes the page ("Load failed").
    await page.goto("/es/learn/why-apis-fall");
    await expect(links.locator("a[aria-current=page]")).toHaveText("Lecciones");
  });

  test("on a phone the navigation folds into a menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/es/login");
    const links = page.locator("#top-links");
    await expect(links).toBeHidden();
    await page.getByRole("button", { name: "Menú" }).click();
    for (const name of ["Lecciones", "Ejercicios", "Lab", "El modelo", "Crear cuenta"]) await expect(links.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(links.getByRole("link", { name: "Ruta", exact: true })).toHaveCount(0);
    // Nothing is wider than the screen.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await links.getByRole("link", { name: "Ejercicios" }).click();
    await expect(page).toHaveURL(/\/es\/exercises$/);
    await expect(links).toBeHidden();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("the link preview picture is served", async ({ request }) => {
    const res = await request.get("/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  });
});
