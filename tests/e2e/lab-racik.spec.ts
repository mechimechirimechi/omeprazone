import { expect, type Page, test } from "@playwright/test";
import { ambilResep, WADAH_BENTUK } from "../../lib/game/recipes";
import { PENCAPAIAN_RESEP_IDS } from "../../lib/game/resep-progress";
import { bukaMenu, mulaiShift, siapkanPenyimpanan, state } from "../helpers";

type Omz = {
  advance: (s: number) => void;
  stasiun: (id: string) => boolean;
  modal: () => { kind: string; resepId?: string };
  modalAction: (a: unknown) => void;
};

const omz = <T,>(page: Page, fn: (o: Omz) => T) =>
  page.evaluate(`(${fn.toString()})(window.__omz)`) as Promise<T>;

const progresPenuh = JSON.stringify({
  versi: 1,
  pencapaian: PENCAPAIAN_RESEP_IDS,
  jawabanBenarTotal: 20,
  racikanTotal: 10,
  tigaBintangTotal: 5,
});

async function bukaLabDenganPesanan(page: Page): Promise<string> {
  await bukaMenu(page, "e2e=1&events=0&racik=1");
  await mulaiShift(page);
  // Pasien racikan datang ke loket, resep diterima, lalu ke Lab Racik
  await expect
    .poll(async () => {
      await omz(page, (o) => o.advance(2));
      await omz(page, (o) => o.stasiun("counter1"));
      return omz(page, (o) => o.modal().kind);
    }, { timeout: 30_000 })
    .toBe("prescription");
  await expect(page.locator('[data-ui="rx-racikan"]')).toBeVisible();
  await omz(page, (o) => o.modalAction({ type: "accept_rx" }));
  await omz(page, (o) => o.stasiun("labRacik"));
  await expect(page.locator('[data-ui="lab-racik"]')).toBeVisible();
  const resepId = await omz(page, (o) => o.modal().resepId ?? "");
  expect(resepId).not.toBe("");
  return resepId;
}

async function bukaSaku(page: Page, isMobile: boolean) {
  if (isMobile) await page.locator('[data-ui="tombol-buku-saku-lab"]').click();
  else await page.keyboard.press("KeyR");
  await expect(page.locator('[data-ui="panel-saku"]')).toBeVisible();
}

test("Lab Racik: alur racik penuh sampai racikan diserahkan (3 bintang)", async ({ page, isMobile }) => {
  await siapkanPenyimpanan(page, { omz_resep_v1: progresPenuh });
  const resepId = await bukaLabDenganPesanan(page);
  const resep = ambilResep(resepId)!;
  const servedAwal = (await state(page)).served;

  // Buku saku: resep terbuka → takaran & checklist tampil, garis target muncul di alat takar
  await bukaSaku(page, isMobile);
  await expect(page.locator('[data-ui="kartu-resep"][data-terkunci="false"]')).toBeVisible();

  // 1) Ambil bahan sesuai urutan; checklist tercentang otomatis
  for (const b of resep.bahan) {
    await page.locator(`[data-ui="bahan-rak"][data-bahan="${b.id}"]`).click();
  }
  await expect(page.locator('[data-ui="bahan-resep"][data-centang="true"]')).toHaveCount(resep.bahan.length);
  await expect(page.locator('[data-ui="lab-racik"]')).toHaveAttribute("data-tahap", "takar");

  // 2) Takar tiap bahan tepat di target
  await expect(page.locator('[data-ui="garis-target"]')).toBeVisible();
  for (const b of resep.bahan) {
    await page.locator('[data-ui="takar"] input[type="range"]').fill(String(b.target));
    await page.locator('[data-ui="takar-pas"]').click();
  }

  // 3) Campur sampai homogen (ketuk berirama)
  const lab = page.locator('[data-ui="lab-racik"]');
  for (let i = 0; i < 30 && (await lab.getAttribute("data-tahap")) === "campur"; i += 1) {
    await page.locator('[data-ui="tombol-ketuk"]').click();
  }
  await expect(lab).toHaveAttribute("data-tahap", "kemas");

  // 4) Kemas & etiket
  await page.locator(`[data-ui="pilih-wadah"][data-wadah="${WADAH_BENTUK[resep.bentuk]}"]`).click();
  await page.locator(`[data-ui="pilih-etiket"][data-resep="${resep.id}"]`).click();
  await expect(page.locator('[data-ui="hasil-racik"]')).toHaveAttribute("data-bintang", "3");
  await page.locator('[data-ui="tombol-bawa-racikan"]').click();
  await expect(lab).toBeHidden();

  // Serahkan ke pasien di loket
  await omz(page, (o) => o.stasiun("counter1"));
  await expect.poll(async () => (await state(page)).served).toBe(servedAwal + 1);
});

test("Buku saku: resep belum terbuka tampil terkunci tanpa takaran", async ({ page, isMobile }) => {
  await siapkanPenyimpanan(page);
  await bukaLabDenganPesanan(page);
  await bukaSaku(page, isMobile);
  const kartu = page.locator('[data-ui="panel-saku"] [data-ui="kartu-resep"]');
  await expect(kartu).toHaveAttribute("data-terkunci", "true");
  await expect(kartu.locator('[data-ui="bahan-resep"]')).toHaveCount(0);
  await page.locator('[data-ui="bahan-rak"]').first().click();
  await expect(page.locator('[data-ui="garis-target"]')).toHaveCount(0);

  // Perpustakaan: semua resep bisa dibaca penuh
  await page.locator('[data-ui="tombol-tinggalkan-racik"]').click();
  await omz(page, (o) => o.stasiun("perpustakaan"));
  await expect(page.locator('[data-ui="buku-resep"][data-mode="lengkap"] [data-ui="kartu-resep"]')).toHaveAttribute("data-terkunci", "false");
});
