import { expect, test } from "@playwright/test";

test("un jurado encuentra, reserva y el aliado confirma la llegada", async ({ page }) => {
  await page.goto("/#/");
  await expect(page.getByRole("heading", { name: /qué hacemos/i })).toBeVisible();
  await page.getByText("En pareja").click();
  await page.getByText("Hasta $60 mil").click();
  await page.getByRole("button", { name: "Ver mis planes" }).click();
  await expect(page.getByRole("heading", { name: /planes para ti/i })).toBeVisible();
  const cards = page.locator("ol li article");
  expect(await cards.count()).toBeGreaterThanOrEqual(3);

  await page.goto("/#/plan/cata-cafe-origen");
  await page.getByRole("link", { name: "Reservar" }).click();
  await expect(page.getByRole("heading", { name: "Reserva tu plan" })).toBeVisible();
  const days = page.locator("[role=radiogroup] button[role=radio]:not([disabled])");
  await days.nth(1).click();
  await page.locator("[aria-labelledby=paso-hora] button[role=radio]:not([disabled])").first().click();
  await page.getByRole("button", { name: "Confirmar reserva" }).click();

  await page.getByRole("tab", { name: "Crear cuenta" }).click();
  await page.getByLabel("Nombre").fill("Jurado Prueba");
  await page.getByLabel("Correo").fill(`jurado${Date.now()}@correo.co`);
  await page.getByLabel("Celular").fill("3001234567");
  await page.getByLabel("Contraseña").fill("secreto1");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Crear cuenta y seguir" }).click();

  await expect(page.getByRole("heading", { name: "¡Plan reservado!" })).toBeVisible();
  await expect(page.getByRole("img", { name: /código qr/i })).toBeVisible();

  await page.goto("/#/mis-planes");
  await expect(page.getByText("Cata de café de origen").first()).toBeVisible();
});

test("el aliado de demo registra una llegada de hoy", async ({ page }) => {
  await page.goto("/#/aliado");
  await page.getByText("Usa el aliado de demo").click();
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await expect(page.getByRole("heading", { name: "Barro Vivo" })).toBeVisible();
  const pending = page.getByRole("button", { name: "Marcar llegada" }).first();
  await pending.click();
  await expect(page.getByText(/llegó con/)).toBeVisible();
});

test("un código equivocado muestra un error claro", async ({ page }) => {
  await page.goto("/#/aliado");
  await page.getByText("Usa el aliado de demo").click();
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.getByLabel("Código de reserva").fill("ZZZZZZ");
  await page.getByRole("button", { name: "Confirmar llegada" }).click();
  await expect(page.getByRole("alert")).toContainText("no corresponde");
});
