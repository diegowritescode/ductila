import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

/* Lessons (E-12): open to anyone, step by step, with the scenes run by the engine in the browser. */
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

  test("speaks English, and an unknown lesson is not found", async ({ page, request }) => {
    await page.goto("/en/learn/why-apis-fall");
    await expect(page.locator(".lesson-step").getByRole("heading", { level: 1 })).toHaveText("Why does an API go down?");
    expect((await request.get("/es/learn/no-such-lesson")).status()).toBe(404);
  });
});
