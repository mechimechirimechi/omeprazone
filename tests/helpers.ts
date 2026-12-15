import { expect, type Page } from "@playwright/test";

export interface OmzState {
  x: number; y: number; moving: boolean; analog: boolean; clock: number;
  stats: { tenaga: number; stamina: number; moral: number; uang: number; kacau: number };
  served: number; mistakes: number; queued: number; ended: boolean; paused: boolean;
  modal: string; task: string; score: number | null; earlyReason: string | null;
  kamera: { x: number; y: number; skala: number; lebar: number; tinggi: number };
  pemandu: number;
  ruang: string;
}

/** Siapkan localStorage: lewati tawaran tutorial & bisukan suara agar tes deterministik. */
export async function siapkanPenyimpanan(page: Page, extra: Record<string, string> = {}) {
  await page.addInitScript((kv) => {
    try {
      if (!sessionStorage.getItem("__omz_init")) {
        sessionStorage.setItem("__omz_init", "1");
        localStorage.setItem("fc_tutorial_status_v1", "dilewati");
        localStorage.setItem("fc_muted_v1", "1");
        for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v);
      }
    } catch {}
  }, extra);
}

/**
 * Buka pembuka statis lalu tekan SAYA SUDAH SIAP; halaman game (/main) langsung masuk menu
 * setelah aset siap tanpa menekan SIAP kedua kali.
 */
export async function bukaMenu(page: Page, query = "e2e=1&events=0") {
  await page.goto(`/?${query}`);
  const siap = page.getByRole("link", { name: /SAYA SUDAH SIAP/i });
  await expect(siap).toBeVisible();
  await siap.click();
  await page.waitForURL(/\/main/);
  await expect(page.getByRole("button", { name: /MULAI MAIN/i })).toBeVisible({ timeout: 80_000 });
}

export async function mulaiShift(
  page: Page,
  opsi: { karakter?: "susi" | "sensei"; peran?: RegExp; kesulitan?: RegExp; durasi?: RegExp } = {},
) {
  await page.getByRole("button", { name: /MULAI MAIN/i }).click();
  // Langkah 1: nama → Lanjut; 2: karakter → Lanjut; 3: tempat bekerja → Lanjut; 4: kesulitan & durasi
  // Tunggu langkah Nama tampil (kolom nama, atau nama akun bila sudah masuk) sebelum mengisi
  const nama = page.locator('[data-ui="input-nama-pemain"]');
  await expect(nama.or(page.locator('[data-ui="nama-akun"]')).first()).toBeVisible();
  if (await nama.isVisible()) await nama.fill("Tester");
  await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  if (opsi.karakter) await page.locator(`[data-karakter="${opsi.karakter}"]`).click();
  await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  if (opsi.peran) await page.getByRole("button", { name: opsi.peran }).first().click();
  await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  if (opsi.kesulitan) await page.getByRole("button", { name: opsi.kesulitan }).first().click();
  if (opsi.durasi) await page.getByRole("button", { name: opsi.durasi }).first().click();
  await page.getByRole("button", { name: /Mulai Shift/i }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __omz?: unknown }).__omz));
}

export function state(page: Page): Promise<OmzState> {
  return page.evaluate(() => (window as unknown as { __omz: { state: () => OmzState } }).__omz.state());
}
