import { expect, test } from "@playwright/test";
import { bukaMenu, siapkanPenyimpanan } from "../helpers";

test.beforeEach(async ({ page }) => {
  await siapkanPenyimpanan(page);
});

// Regresi: membuka aplikasi Status di HP saat mode "7 Hari di Apotek" dulu membuat halaman
// berhenti dengan "This page couldn't load" (render ulang tanpa henti).
test("HP: aplikasi Status terbuka di mode kampanye tanpa error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bukaMenu(page);
  await page.getByRole("button", { name: /MULAI MAIN/i }).click();
  const nama = page.locator('[data-ui="input-nama-pemain"]');
  await expect(nama).toBeVisible();
  await nama.fill("Tester");
  for (let i = 0; i < 3; i += 1) await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  await page.getByRole("button", { name: /7 Hari di Apotek/i }).first().click();
  await page.getByRole("button", { name: /Mulai Shift/i }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __omz?: unknown }).__omz));

  await page.locator('[data-ui="tombol-ponsel"]').click();
  const ponsel = page.locator('[data-ui="ponsel"]');
  await expect(ponsel).toBeVisible();
  await ponsel.locator('[data-apl="status"]').click();
  await expect(ponsel.getByRole("heading", { name: "Status Shift" })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(ponsel.getByRole("heading", { name: "Status Shift" })).toBeVisible();
  expect(errors).toEqual([]);
});
