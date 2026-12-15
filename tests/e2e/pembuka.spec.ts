import { expect, test } from "@playwright/test";
import { siapkanPenyimpanan } from "../helpers";

test.beforeEach(async ({ page }) => {
  await siapkanPenyimpanan(page);
});

test("pembuka tanpa React: diorama bergerak, tips berganti, SIAP langsung ke menu", async ({ page }) => {
  const galat: string[] = [];
  page.on("pageerror", (e) => galat.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /Content Security Policy/i.test(m.text())) galat.push(m.text());
  });

  await page.goto("/?e2e=1&events=0");
  // Tidak ada skrip Next/React di halaman pembuka
  expect(await page.locator('script[src*="/_next/"]').count()).toBe(0);
  await expect(page.locator("#diorama-anim")).toHaveCount(1);
  // Diorama benar-benar tergambar (piksel tidak kosong) dalam beberapa detik
  await page.waitForFunction(
    () => {
      const k = document.getElementById("diorama-alas") as HTMLCanvasElement | null;
      if (!k || k.width < 2) return false;
      const d = k.getContext("2d")?.getImageData(Math.floor(k.width / 2), Math.floor(k.height / 2), 1, 1).data;
      return (d?.[3] ?? 0) > 0;
    },
    undefined,
    { timeout: 15_000 },
  );

  const tip = page.locator("#nomor-tip");
  await expect(tip).toHaveText(/^1\//);
  await page.locator("#tombol-tip").click();
  await expect(tip).toHaveText(/^2\//);

  const siap = page.getByRole("link", { name: /SAYA SUDAH SIAP/i });
  await expect(siap).toHaveAttribute("href", "/main?e2e=1&events=0");
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/main\?e2e=1&events=0/);
  // Tanpa menekan SIAP kedua kali
  await expect(page.getByRole("button", { name: /MULAI MAIN/i })).toBeVisible({ timeout: 80_000 });
  // Tanda dari pembuka sudah dipakai dan dihapus
  expect(await page.evaluate(() => sessionStorage.getItem("omz_dari_pembuka"))).toBeNull();
  expect(galat).toEqual([]);
});

test("halaman game dibuka langsung tetap meminta SIAP", async ({ page }) => {
  await page.goto("/main?e2e=1&events=0");
  const siap = page.getByRole("button", { name: /SAYA SUDAH SIAP/i });
  await expect(siap).toBeVisible({ timeout: 80_000 });
  await page.waitForTimeout(300);
  await expect(page.getByRole("button", { name: /MULAI MAIN/i })).toHaveCount(0);
  await siap.click();
  await expect(page.getByRole("button", { name: /MULAI MAIN/i })).toBeVisible();
});
