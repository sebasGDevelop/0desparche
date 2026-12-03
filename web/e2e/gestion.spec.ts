import { expect, test } from "@playwright/test";

test("compara dos planes lado a lado", async ({ page }) => {
  await page.goto("/#/plan/cata-cafe-origen");
  await page.getByRole("link", { name: "Comparar con otro plan" }).click();
  await expect(page.getByRole("heading", { name: "¿Con cuál lo comparas?" })).toBeVisible();
  await page.getByRole("link", { name: /Taller de terrarios/ }).click();
  await expect(page.getByRole("rowheader", { name: "Precio por persona" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Reservar Taller de terrarios/ })).toBeVisible();
});

test("el aliado crea un plan, el equipo lo publica y aparece en el catálogo", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/#/aliado");
  await page.getByText("Usa el aliado de demo").click();
  await page.getByRole("button", { name: "Entrar al panel" }).click();
  await page.getByRole("button", { name: /Tus planes/ }).click();
  await page.getByRole("button", { name: "Nuevo plan" }).click();
  await page.getByLabel("Nombre del plan").fill("Pintura de tazas");
  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(page.getByText("En revisión", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Salir" }).click();

  await page.goto("/#/admin");
  await page.getByText("Usa la cuenta de equipo de demo").click();
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("1 por revisar")).toBeVisible();
  await page.getByRole("button", { name: "Publicar" }).first().click();
  await expect(page.getByText("Todo revisado")).toBeVisible();

  await page.goto("/#/explorar?q=tazas");
  await expect(page.getByRole("link", { name: "Pintura de tazas" })).toBeVisible();
});
