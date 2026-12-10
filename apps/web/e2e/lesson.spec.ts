import { expect } from "@playwright/test";
import { test, watchErrors } from "./helpers";

/*
 * Lessons (E-12): step by step, with the scenes run by the engine in the browser. Two open without an account and the
 * rest with one (09, amendment of 2026-12-10), so every test here starts signed in; what a visitor sees is in
 * public.spec.ts.
 */
// The scenes that play show their last second at once, so the test does not wait for them.
test.use({ reducedMotion: "reduce" });

test.describe("lesson 1", () => {
  test("a visitor goes through it, predicts before each reveal and ends in level 1", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-apis-fall");
    await expect(page).toHaveTitle(/¿Por qué se cae una API\?/);
    // On trial: reachable by its link, kept out of search engines.
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("¿Por qué se cae una API?");
    await next.click();

    // The introductions to each piece can be skipped together.
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("La pieza: el cliente");
    await card.getByRole("button", { name: "Ya la conozco: saltar" }).click();
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("Un día normal");
    // The numbers in the text come from the run: 200 requests per second, an API that uses part of what it can.
    await expect(card).toContainText("Con 200 pedidos por segundo");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API"]);
    await next.click();

    // A prediction comes before the scene that answers it, and the lesson waits for it.
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("Llega el pico");
    await expect(next).toBeDisabled();
    await card.getByRole("button", { name: /Responde todo/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("No exactamente.");
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: La cola se llena");
    await next.click();

    // The spike: the queue is full and the API rejects requests.
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("El pico");
    await expect(card).toContainText("solo se atiende el 46 %");
    await expect(page.locator(".comp", { hasText: "API" })).toHaveClass(/hot/);
    await expect(page.locator(".comp", { hasText: "API" })).toContainText("rechazados/s");
    await next.click();
    await next.click();

    await card.getByRole("button", { name: /Tres instancias/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    // The fix, on the same traffic: three instances, on the box itself.
    await expect(page.locator(".comp", { hasText: "API" }).locator(".comp-inst")).toHaveText("×3");
    await expect(card).toContainText("se atiende el 100 %");
    await next.click();

    await card.getByRole("button", { name: "3", exact: true }).click();
    await next.click();
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("Lo que te llevas");
    await expect(card.locator(".lesson-points li")).toHaveCount(3);
    await card.getByRole("link", { name: "Ahora prueba el nivel 1" }).click();
    await expect(page).toHaveURL(/\/es\/play\/saturation$/);
    expect(errors).toEqual([]);
  });

  test("the city version shows a maquette, then flattens it into the diagram for the last question", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-apis-fall?v=city");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 12");
    await expect(page.locator(".city canvas")).toBeVisible();
    // The city is its own maquette: the isometric view of the levels is not offered over it.
    await expect(page.getByRole("button", { name: "Isométrica" })).toHaveCount(0);
    await next.click();
    // The pieces are introduced as the maquette shows them, with their numbers on them.
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("La pieza: el cliente, una plaza");
    await expect(page.locator(".city-label.client")).toContainText("la plaza");
    await expect(page.locator(".city-label.client")).toContainText("pedidos/s");
    await next.click();
    await expect(page.locator(".city-label.api")).toContainText("casa de 1 piso = 1 instancia");
    await next.click();
    await next.click();
    await card.getByRole("button", { name: /La cola se llena/ }).click();
    await next.click();
    await expect(card).toContainText("Todas las ventanas están encendidas");
    await expect(page.locator(".city-label.api")).toHaveClass(/hot/);
    await next.click();
    await next.click();
    await card.getByRole("button", { name: /Tres instancias/ }).click();
    await next.click();
    await expect(page.locator(".city-label.api")).toContainText("edificio de 3 pisos = 3 instancias");
    await next.click();
    // The maquette flattens and the diagram takes its place, in the same arrangement.
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("De la maqueta al diagrama");
    await expect(page.locator(".lesson-overlay .comp-name")).toHaveText(["Cliente", "API"]);
    await next.click();
    // The question that transfers is asked on the diagram, as in the 2D version.
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("Ahora tú");
    await expect(page.locator(".city")).toHaveCount(0);
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API"]);
    expect(errors).toEqual([]);
  });

  test("a browser that cannot draw the city gets the whole lesson in 2D", async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind.startsWith("webgl") ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof real;
    });
    await page.goto("/es/learn/why-apis-fall?v=city");
    const card = page.locator(".lesson-step");
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 11");
    await card.getByRole("button", { name: "Continuar" }).click();
    await expect(card.getByRole("heading", { level: 1 })).toHaveText("La pieza: el cliente");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API"]);
    // Nor the isometric view, which needs the same drawing.
    await expect(page.getByRole("button", { name: "Isométrica" })).toHaveCount(0);
  });

  test("speaks English, and an unknown lesson is not found", async ({ page, request }) => {
    await page.goto("/en/learn/why-apis-fall");
    await expect(page.locator(".lesson-step").getByRole("heading", { level: 1 })).toHaveText("Why does an API go down?");
    expect((await request.get("/es/learn/no-such-lesson")).status()).toBe(404);
  });
});

test.describe("lesson 2", () => {
  test("a visitor watches a cache take the database's load, fills it cold, and ends in level 2", async ({ page }) => {
    const errors = watchErrors(page);
    // In 2D only until the test decides (E-12): asking for the city shows the diagram.
    await page.goto("/es/learn/what-a-cache-does?v=city");
    await expect(page).toHaveTitle(/¿Qué hace una cache\?/);
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await expect(page.locator(".city")).toHaveCount(0);
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Base de datos"]);
    await next.click();
    await expect(title).toHaveText("La pieza: la base de datos");
    await expect(card).toContainText("un techo de unas 333 lecturas por segundo");
    await next.click();

    // Every read goes to the database, which falls short; the API does not.
    await expect(title).toHaveText("Cada lectura va a la base de datos");
    await expect(card).toContainText("solo se atiende el 66 %");
    await expect(page.locator(".comp", { hasText: "Base de datos" })).toHaveClass(/hot/);
    await next.click();

    await expect(next).toBeDisabled();
    await card.getByRole("button", { name: /Dos instancias más de la API/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Guardar en memoria");
    await next.click();
    // The new piece, which a learner who knows it can skip.
    await expect(title).toHaveText("La pieza: la cache");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Cache", "Base de datos"]);
    await next.click();

    await card.getByRole("button", { name: /con errores hasta que la cache se llena/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("Los errores paran a los 5 segundos");
    await next.click();
    await expect(card).toContainText("A la base de datos le llegan unas 100 lecturas por segundo");
    await expect(card).toContainText("se atiende el 100 %");
    await next.click();

    await expect(title).toHaveText("Ahora tú");
    await card.getByRole("button", { name: "150", exact: true }).click();
    await next.click();
    await expect(title).toHaveText("Lo que te llevas");
    await expect(card.locator(".lesson-points li")).toHaveCount(3);
    await card.getByRole("link", { name: "Ahora prueba el nivel 2" }).click();
    await expect(page).toHaveURL(/\/es\/play\/read-cache$/);
    expect(errors).toEqual([]);
  });
});

test.describe("lessons 3 and 4", () => {
  test("lesson 3: the outage outlives the spike with retries at once, and a budget ends it", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-outages-stay");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("¿Por qué la caída no termina con el pico?");
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await next.click();
    await card.getByRole("button", { name: "Ya la conozco: saltar" }).click();
    await expect(title).toHaveText("Un día normal");
    await next.click();
    await card.getByRole("button", { name: /Se recupera sola/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Sigue caída");
    await next.click();
    await expect(card).toContainText("le llegan unas 2.500 llamadas por segundo, 4 veces lo que mandan los clientes");
    await next.click();
    // The spike is over and nothing is served: the database works on calls nobody waits for.
    await expect(title).toHaveText("El pico terminó. La caída, no");
    await expect(card).toContainText("se atiende el 0 %");
    await expect(page.locator(".comp", { hasText: "Base de datos" })).toHaveClass(/hot/);
    await next.click();
    await card.getByRole("button", { name: /Un presupuesto/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("se recupera 7 segundos después del pico");
    await next.click();
    await card.getByRole("button", { name: "4.000", exact: true }).click();
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 3" }).click();
    await expect(page).toHaveURL(/\/es\/play\/retry-storm$/);
    expect(errors).toEqual([]);
  });

  test("lesson 4: the shop fails waiting for the mailer, a queue holds the sale, and the backlog takes its time", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/what-a-queue-is-for");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 12");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Correos"]);
    await next.click();
    await expect(card).toContainText("un techo de 100 correos por segundo");
    await next.click();
    await next.click();
    await card.getByRole("button", { name: /Fallan casi todas/ }).click();
    await next.click();
    await expect(card).toContainText("solo sale el 5 % de las compras");
    await next.click();
    await card.getByRole("button", { name: /Dejar el correo en una cola/ }).click();
    await next.click();
    await expect(title).toHaveText("La pieza: una cola de mensajes");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Correos por enviar", "Correos"]);
    await next.click();
    await expect(card).toContainText("sale el 100 %");
    await expect(card).toContainText("tiene unos 2.000 correos");
    await next.click();
    // The sum, before the scene shows it.
    await card.getByRole("button", { name: "Unos 20 segundos" }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Unos 40 segundos");
    await next.click();
    await expect(card).toContainText("La cola se vacía unos 39 segundos después de la oferta");
    await next.click();
    await card.getByRole("button", { name: /factura en PDF/ }).click();
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 4" }).click();
    await expect(page).toHaveURL(/\/es\/play\/async-queue$/);
    expect(errors).toEqual([]);
  });
});

test.describe("lessons 5 and 6", () => {
  test("lesson 5: a flood leaves the database working for nobody, and a limit at the gateway serves some", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-saying-no-helps");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("¿Por qué ayuda decir que no?");
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "Entrada", "API", "Base de datos"]);
    await next.click();
    await expect(title).toHaveText("La pieza: la entrada");
    await next.click();
    await expect(card).toContainText("tiene una cola larga, de 3.000 puestos");
    await next.click();
    await card.getByRole("button", { name: /Casi nada/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    // The database is busy and nothing it finishes is still awaited.
    await expect(title).toHaveText("Trabajar para nadie");
    await expect(card).toContainText("se atiende el 0 %");
    await expect(page.locator(".comp", { hasText: "Base de datos" })).toHaveClass(/hot/);
    await next.click();
    await expect(card).toContainText("tarda 15 segundos en vaciarla");
    await next.click();
    await card.getByRole("button", { name: /Más instancias de la API/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Que la entrada deje pasar como mucho 350 por segundo");
    await next.click();
    await expect(card).toContainText("rechaza unos 1.150 pedidos por segundo");
    await expect(card).toContainText("se atiende el 24 %");
    await next.click();
    await card.getByRole("button", { name: /Unos 8 segundos/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 5" }).click();
    await expect(page).toHaveURL(/\/es\/play\/load-shedding$/);
    expect(errors).toEqual([]);
  });

  test("lesson 6: a slow provider takes down the requests that never pay, and a breaker protects them", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-slow-hurts");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Base de datos", "Pagos"]);
    await next.click();
    await expect(card).toContainText("Uno de cada 5 pedidos lo necesita");
    await next.click();
    await next.click();
    await card.getByRole("button", { name: /Nada: no llaman al proveedor/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Fallan casi todos también");
    await next.click();
    // The API is full of waits; the database has nearly nothing to do.
    await expect(title).toHaveText("Todos esperan a los pagos");
    await expect(card).toContainText("se atiende el 22 %");
    await expect(page.locator(".comp", { hasText: "API" })).toHaveClass(/hot/);
    await next.click();
    await card.getByRole("button", { name: /Esperar al proveedor como mucho 300 ms/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(title).toHaveText("La pieza: un circuit breaker");
    await next.click();
    await expect(card).toContainText("se atiende el 81 %");
    await expect(card).toContainText("se atiende el 100 %");
    await next.click();
    await card.getByRole("button", { name: "150: más de los que hay" }).click();
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 6" }).click();
    await expect(page).toHaveURL(/\/es\/play\/slow-dependency$/);
    expect(errors).toEqual([]);
  });
});

test.describe("lessons 7 and 8", () => {
  test("lesson 7: a launch outgrows two instances, and the autoscaler's instances arrive seconds later", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-scaling-lags");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("¿Por qué el autoescalado llega tarde?");
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await next.click();
    await expect(card).toContainText("La API corre 2 instancias que juntas atienden unos 400 por segundo");
    await next.click();
    await card.getByRole("button", { name: /Casi nada/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Unos 400 de cada 500: el 80 %");
    await next.click();
    await expect(title).toHaveText("Un techo fijo");
    await expect(page.locator(".comp", { hasText: "API" })).toHaveClass(/hot/);
    await next.click();
    await expect(title).toHaveText("La pieza: el autoescalado");
    await next.click();
    await card.getByRole("button", { name: /Unos segundos después/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    // The autoscaled box shows how many instances are up once the scene has played.
    await expect(card).toContainText("Llegan en el segundo 16");
    await expect(page.locator(".comp", { hasText: "API" }).locator(".comp-inst")).toHaveText("×6", { timeout: 15_000 });
    await next.click();
    await expect(card).toContainText("se queda en 4");
    await next.click();
    await card.getByRole("button", { name: "Unos 12.000" }).click();
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 7" }).click();
    await expect(page).toHaveURL(/\/es\/play\/scale-out$/);
    expect(errors).toEqual([]);
  });

  test("lesson 8: taking turns feeds a slow server half the traffic, and the fewest in progress moves it away", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/what-a-balancer-decides");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "Balanceador", "Servidor A", "Servidor B"]);
    await next.click();
    await card.getByRole("button", { name: "Ya la conozco: saltar" }).click();
    await expect(title).toHaveText("Dos servidores sanos");
    await next.click();
    await card.getByRole("button", { name: /Más o menos la mitad/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("Se atiende el 50 %");
    await expect(page.locator(".comp", { hasText: "Servidor B" })).toHaveClass(/hot/);
    await next.click();
    await card.getByRole("button", { name: /al azar/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Mandar cada pedido al servidor con menos pedidos en curso");
    await next.click();
    await expect(title).toHaveText("La pieza: menos pedidos en curso");
    await next.click();
    await expect(card).toContainText("Se atiende el 100 %, con B igual de lento");
    await next.click();
    await card.getByRole("button", { name: "Más o menos un tercio" }).click();
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 8" }).click();
    await expect(page).toHaveURL(/\/es\/play\/uneven-backends$/);
    expect(errors).toEqual([]);
  });
});

test.describe("lessons 9 and 10", () => {
  test("lesson 9: a queue hides a worker that falls behind until orders vanish, and a second worker ends it", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-a-queue-fills");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("¿Por qué se llena una cola?");
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 9");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Pedidos", "Worker"]);
    await next.click();
    await card.getByRole("button", { name: "Ya la conozco: saltar" }).click();
    await expect(card).toContainText("así que la cola crece 50 cada segundo");
    await next.click();
    await card.getByRole("button", { name: /A los 13 segundos/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: A los 40 segundos");
    await next.click();
    // Orders are lost while the client still sees everything served.
    await expect(title).toHaveText("Desaparecen pedidos");
    await expect(card).toContainText("el cliente sigue viendo el 100 % atendido");
    // Every box says "pedidos/s": find the queue by its name.
    await expect(page.locator(".comp", { has: page.locator(".comp-name", { hasText: /^Pedidos$/ }) })).toHaveClass(/hot/, { timeout: 30_000 });
    await next.click();
    await card.getByRole("button", { name: "Un segundo worker." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("no se pierde ninguno");
    await next.click();
    await card.getByRole("button", { name: "En más o menos una hora" }).click();
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 9" }).click();
    await expect(page).toHaveURL(/\/es\/play\/endless-backlog$/);
    expect(errors).toEqual([]);
  });

  test("lesson 10: a sale takes the shop down twice over, and only both fixes bring it back", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/why-incidents-compound");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 11");
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Base de datos", "Correos"]);
    await next.click();
    await next.click();
    await card.getByRole("button", { name: "La base de datos." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: El servicio de correos, y con él cada pedido");
    await next.click();
    await expect(card).toContainText("durante la oferta se atiende el 5 %");
    await next.click();
    await expect(title).toHaveText("Terminó la oferta. La caída, no");
    await expect(card).toContainText("unas 1.600 llamadas por segundo para un techo de 400");
    await next.click();
    await card.getByRole("button", { name: /La oferta va mejor/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    // The queue is on the diagram now, and the shop is still down after the sale.
    await expect(page.locator(".comp-name")).toHaveText(["Cliente", "API", "Base de datos", "Correos por enviar", "Correos"]);
    await expect(card).toContainText("después de la oferta se atiende el 0 %, como antes");
    await next.click();
    await card.getByRole("button", { name: /Menos reintentos/ }).click();
    await next.click();
    await expect(card).toContainText("la tienda vuelve en el segundo 31");
    await next.click();
    await card.getByRole("button", { name: "16", exact: true }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el nivel 10" }).click();
    await expect(page).toHaveURL(/\/es\/play\/sale-day$/);
    expect(errors).toEqual([]);
  });
});

// The incidents' lessons: each ends in its incident, numbered within the incidents.
test.describe("lessons 11 to 14", () => {
  // Every box says "pedidos/s": find a component by its exact name.
  const comp = (page: import("@playwright/test").Page, name: string) => page.locator(".comp", { has: page.locator(".comp-name", { hasText: new RegExp(`^${name}$`) }) });

  test("lesson 11: five slow seconds keep Square's logins down, and fewer retries end it", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/what-happened-at-square");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("¿Qué le pasó a Square en 2017?");
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 9");
    await expect(page.locator(".comp-name")).toHaveText(["Clientes", "Inicio de sesión", "Almacén de sesiones"]);
    await next.click();
    await card.getByRole("button", { name: "Ya la conozco: saltar" }).click();
    await expect(card).toContainText("El almacén usa el 45 % de lo que puede");
    await next.click();
    await card.getByRole("button", { name: "Todo vuelve a salir enseguida." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Sigue caído, aunque el almacén ya es rápido.");
    await next.click();
    // The store is fast again and still under water.
    await expect(title).toHaveText("Cinco segundos, y después nada");
    await expect(card).toContainText("unas 2.000 lecturas por segundo");
    await expect(card).toContainText("Desde el segundo 30 sale el 0 %");
    await expect(comp(page, "Almacén de sesiones")).toHaveClass(/hot/, { timeout: 30_000 });
    await next.click();
    await card.getByRole("button", { name: /Como mucho 2 reintentos/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("vuelven en el segundo 17");
    await next.click();
    await card.getByRole("button", { name: "Llamadas que reintentan muchas veces sin esperar" }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el incidente 1" }).click();
    await expect(page).toHaveURL(/\/es\/play\/square-2017$/);
    expect(errors).toEqual([]);
  });

  test("lesson 12: Heroku's random router makes requests wait next to free dynos, and two ways out", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/what-happened-at-heroku");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await expect(page.locator(".comp-name")).toHaveText(["Clientes", "Router", "Dyno 1", "Dyno 2", "Dyno 3"]);
    await next.click();
    await card.getByRole("button", { name: "Ya la conozco: saltar" }).click();
    await expect(card).toContainText("cada dyno trabaja más o menos el 61 % del tiempo");
    await next.click();
    await card.getByRole("button", { name: /Más o menos lo que tarda cualquiera/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Varias veces lo que tarda un pedido normal.");
    await next.click();
    await expect(title).toHaveText("Esperar al lado de un dyno libre");
    await expect(card).toContainText("uno de cada cien tarda 435 ms o más: 9 veces");
    await next.click();
    await card.getByRole("button", { name: /con menos pedidos en curso/ }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("el p99 baja de 435 a 212 ms");
    await next.click();
    await expect(title).toHaveText("La salida de Heroku");
    await expect(card).toContainText("el p99 es 163 ms");
    await next.click();
    await card.getByRole("button", { name: "A cualquiera de los diez, con la misma probabilidad" }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el incidente 2" }).click();
    await expect(page).toHaveURL(/\/es\/play\/heroku-2013$/);
    expect(errors).toEqual([]);
  });

  test("lesson 13: Slack's Monday arrives before its new servers, and a minimum raised before serves it", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/what-happened-at-slack");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 9");
    await expect(page.locator(".comp-name")).toHaveText(["Clientes", "Capa web"]);
    await next.click();
    await expect(card).toContainText("la capa web se redujo a 1 servidor");
    await next.click();
    await card.getByRole("button", { name: "Enseguida: el autoescalador funciona." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Unos 15 segundos después de que lo nota.");
    await next.click();
    await expect(title).toHaveText("Los servidores llegan tarde");
    await expect(card).toContainText("Del segundo 10 al 26 se atiende el 2 %");
    await next.click();
    await card.getByRole("button", { name: "Subir el mínimo a 6 servidores antes del lunes." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(card).toContainText("del segundo 10 al 26 se atiende el 99 %");
    await next.click();
    await expect(title).toHaveText("Lo que escribió Slack");
    await next.click();
    await card.getByRole("button", { name: "Antes de las 8:50" }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el incidente 3" }).click();
    await expect(page).toHaveURL(/\/es\/play\/slack-2021$/);
    expect(errors).toEqual([]);
  });

  test("lesson 14: GitHub's peak fills a sidecar, retries make each request ten, and only both changes end it", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn/what-happened-at-github");
    const card = page.locator(".lesson-step");
    const next = card.getByRole("button", { name: "Continuar" });
    const title = card.getByRole("heading", { level: 1 });
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 1 de 10");
    await expect(page.locator(".comp-name")).toHaveText(["Clientes", "Puerta de entrada", "Sidecar de la malla", "Servicio de tokens"]);
    await next.click();
    await expect(card).toContainText("atiende unos 400 por segundo");
    await next.click();
    await card.getByRole("button", { name: "El sidecar." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await expect(title).toHaveText("Un pedido se vuelve diez");
    await expect(card).toContainText("unas 6.400 llamadas por segundo, 10 veces los 650 pedidos que hace la gente, y rechaza la mayoría");
    await next.click();
    await card.getByRole("button", { name: "Que el sidecar crezca hasta 3 servidores." }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("La respuesta: Las dos cosas.");
    await next.click();
    await expect(title).toHaveText("Crecer no basta");
    await expect(card).toContainText("Del segundo 25 al 60 se atiende el 0 %");
    await next.click();
    await expect(card).toContainText("vuelven a salir desde el segundo 20");
    await expect(card).toContainText("Del segundo 25 al 60 se atiende el 100 %");
    await next.click();
    await expect(title).toHaveText("Lo que escribió GitHub");
    await next.click();
    await card.getByRole("button", { name: "Desde unos 2.000" }).click();
    await expect(card.locator(".lesson-feedback")).toContainText("Correcto.");
    await next.click();
    await card.getByRole("link", { name: "Ahora prueba el incidente 4" }).click();
    await expect(page).toHaveURL(/\/es\/play\/github-2026$/);
    expect(errors).toEqual([]);
  });
});

test.describe("the isometric view", () => {
  test("a lesson opens on the diagram, as a stage; the maquette says what it shows, and the choice is kept", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/es/learn/what-a-cache-does");
    const view = page.getByRole("group", { name: "Vista" });
    await expect(view.getByRole("button", { name: "2D" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".lesson-diagram")).toBeVisible();
    // A stage: the scene takes the screen beside the step, and the site's footer waits.
    await expect(page.locator(".site-foot")).toBeHidden();
    expect((await page.locator(".lesson-canvas").boundingBox())!.height).toBeGreaterThan(600);
    await view.getByRole("button", { name: "Isométrica" }).click();
    await expect(page.locator(".lesson-canvas .iso canvas")).toBeVisible();
    await expect(page.locator(".lesson-diagram")).toHaveCount(0);
    // How to read it, folded until asked for.
    const key = page.locator(".lesson-iso-key");
    await expect(key.getByText(/Cada piso es una instancia/)).toBeHidden();
    await key.getByText("Cómo leer la maqueta").click();
    await expect(key.getByText(/Cada piso es una instancia/)).toBeVisible();
    // The steps go on over the maquette, which says what it shows of the step's components, from the same run.
    const card = page.locator(".lesson-step");
    const seen = page.locator(".lesson-iso-seen");
    await card.getByRole("button", { name: "Continuar" }).click();
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 2 de 10");
    await expect(seen).toHaveCount(0);
    await card.getByRole("button", { name: "Continuar" }).click();
    await expect(card.locator(".eyebrow").nth(1)).toHaveText("Paso 3 de 10");
    await expect(seen).toHaveText("En la maqueta: Base de datos: todas sus ventanas encendidas, en rojo: el edificio está lleno. El edificio tiene grietas y está inclinado: lleva varios segundos lleno y con fila.");
    // The choice is kept for the next lesson. A step whose words name the diagram has its own over the maquette:
    // lesson 1's client is the square.
    await page.goto("/es/learn/why-apis-fall");
    await expect(view.getByRole("button", { name: "Isométrica" })).toHaveAttribute("aria-pressed", "true");
    await card.getByRole("button", { name: "Continuar" }).click();
    await expect(card).toContainText("En la maqueta es la plaza");
    // 2D brings the diagram and its words back, and stays after a reload.
    await view.getByRole("button", { name: "2D" }).click();
    await expect(page.locator(".lesson-diagram")).toBeVisible();
    await expect(card).toContainText("El número en la caja");
    await expect(seen).toHaveCount(0);
    await page.reload();
    await expect(view.getByRole("button", { name: "2D" })).toHaveAttribute("aria-pressed", "true");
    expect(errors).toEqual([]);
  });

  test("on a phone the scene comes first and the step follows below it", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/es/learn/what-a-cache-does");
    await expect(page.locator(".lesson-diagram")).toBeVisible();
    const scene = (await page.locator(".lesson-canvas").boundingBox())!;
    const step = (await page.locator(".lesson-step").boundingBox())!;
    expect(step.y).toBeGreaterThanOrEqual(scene.y + scene.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});

test.describe("the lessons' index", () => {
  test("lists every lesson in order with what it ends in, and the site links to it", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/es/learn");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    const cards = page.locator(".lesson-index li");
    await expect(cards).toHaveCount(21);
    await expect(cards.first().locator(".eyebrow")).toHaveText("Lección 1");
    await expect(cards.nth(9)).toContainText("Termina en el nivel 10");
    // The levels' lessons first, the newest ones (losing a zone, too many at once, a message that always fails, copies that only read, what a page can do without, a retry that charges twice, a balancer that checks) with them; then the real outages'.
    await expect(cards.nth(10)).toContainText("Termina en el nivel 11");
    await expect(cards.nth(11)).toContainText("Termina en el nivel 12");
    await expect(cards.nth(12)).toContainText("Termina en el nivel 13");
    await expect(cards.nth(13)).toContainText("Termina en el nivel 14");
    await expect(cards.nth(14)).toContainText("Termina en el nivel 15");
    await expect(cards.nth(15)).toContainText("Termina en el nivel 16");
    await expect(cards.nth(16)).toContainText("Termina en el nivel 17");
    await expect(cards.nth(17)).toContainText("Termina en el incidente 1");
    await expect(cards.nth(20)).toContainText("Termina en el incidente 4");
    // Only lesson 1 has a city version.
    await expect(page.getByRole("link", { name: "También como ciudad" })).toHaveCount(1);
    await expect(cards.first().getByRole("link", { name: "También como ciudad" })).toHaveAttribute("href", "/es/learn/why-apis-fall?v=city");
    // Signed in, every lesson is open, whatever was solved: the whole card opens it.
    await expect(cards.nth(1).locator(".lesson-open")).toHaveText("Abrir la lección →");
    // A click anywhere on the card, here its middle, lands on the title's link that covers it.
    await cards.nth(1).click();
    await expect(page).toHaveURL(/\/es\/learn\/what-a-cache-does$/);
    await page.goBack();
    await cards.nth(19).getByRole("heading").getByRole("link").click();
    await expect(page).toHaveURL(/\/es\/learn\/what-happened-at-slack$/);
    // Linked since the path (08): the footer of every page, and the landing page starts with lesson 1.
    await expect(page.locator(".site-foot a", { hasText: "Lecciones" })).toHaveAttribute("href", "/es/learn");
    expect(errors).toEqual([]);
  });
});
