import { test, expect } from "@playwright/test";

test("affiche la fenêtre de passage et archive une trame décodée", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Station Sol CubeSat 3U/i })).toBeVisible();
  await expect(page.locator("#pass-status")).toContainText("Passage actif");

  await page.fill("#telemetry-input", "SAT1|BAT:75|TEMP:25|MODE:NOMINAL");
  await page.click('button[type="submit"]');

  await expect(page.locator("#feedback")).toContainText("Trame v1 archivée pour SAT1");
  await expect(page.locator("#telemetry-rows tr")).toHaveCount(1);
  await expect(page.locator("#telemetry-rows")).toContainText("75%");
  await expect(page.locator("#telemetry-rows")).toContainText("25°C");
});

test("signale une erreur sur une trame mal formée", async ({ page }) => {
  await page.goto("/");

  await page.fill("#telemetry-input", "CHAMP_SANS_DEUX_POINTS");
  await page.click('button[type="submit"]');

  await expect(page.locator("#feedback")).toContainText("Erreur :");
  await expect(page.locator("#telemetry-rows tr")).toHaveCount(0);
});

test("rejette et n'archive pas une trame tronquée sans champ TEMP", async ({ page }) => {
  await page.goto("/");

  await page.fill("#telemetry-input", "SAT1|BAT:80|MODE:NOMINAL");
  await page.click('button[type="submit"]');

  await expect(page.locator("#feedback")).toContainText("Erreur :");
  await expect(page.locator("#telemetry-rows tr")).toHaveCount(0);
});

test("compte et filtre uniquement les trames en alerte", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#alert-count")).toContainText("Trames en alerte : 0");

  await page.fill("#telemetry-input", "SAT1|BAT:80|TEMP:22|MODE:NOMINAL");
  await page.click('button[type="submit"]');

  await page.fill("#telemetry-input", "SAT1|BAT:15|TEMP:22|MODE:SAFE");
  await page.click('button[type="submit"]');

  await page.fill("#telemetry-input", "V2|SAT2|BAT:70|TEMP:50|SOLAR:1|MODE:PAYLOAD");
  await page.click('button[type="submit"]');

  await expect(page.locator("#alert-count")).toContainText("Trames en alerte : 2");
  await expect(page.locator("#telemetry-rows tr")).toHaveCount(3);

  await page.getByLabel("Afficher uniquement les alertes").check();

  await expect(page.locator("#telemetry-rows tr")).toHaveCount(2);
  await expect(page.locator("#telemetry-rows")).not.toContainText("NOMINAL");
  await expect(page.locator("#telemetry-rows")).toContainText("15%");
  await expect(page.locator("#telemetry-rows")).toContainText("50°C");
  await expect(page.locator("#alert-count")).toContainText("Trames en alerte : 2");

  await page.getByLabel("Afficher uniquement les alertes").uncheck();

  await expect(page.locator("#telemetry-rows tr")).toHaveCount(3);
});
