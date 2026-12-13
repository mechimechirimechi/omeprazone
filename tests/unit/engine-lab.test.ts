import { beforeAll, describe, expect, it } from "vitest";
import { buatRingkasan, buatStateRacik, reduksiRacik, type StateRacik } from "@/lib/game/racik";
import { ambilResep, WADAH_BENTUK } from "@/lib/game/recipes";
import { buatEngineHeadless, type Headless, pasangWindowPalsu } from "../support/headless";

/**
 * Tes integrasi engine tanpa browser: alur Lab Racik dari loket → lab → loket.
 * `?e2e=1&events=0&racik=1` memaksa tiap pesanan baru berupa racikan & mematikan event acak.
 */
beforeAll(() => {
  pasangWindowPalsu("?e2e=1&events=0&racik=1");
});

function racikSempurna(resepId: string): StateRacik {
  const resep = ambilResep(resepId)!;
  let st = buatStateRacik(resepId);
  for (const b of resep.bahan) st = reduksiRacik(st, { type: "ambil", bahan: b.id });
  for (const b of resep.bahan) {
    st = reduksiRacik(st, { type: "takar_set", nilai: b.target });
    st = reduksiRacik(st, { type: "takar_konfirmasi" });
  }
  st = reduksiRacik(st, { type: "aduk", tambah: 1 });
  st = reduksiRacik(st, { type: "kemas_wadah", wadah: WADAH_BENTUK[resep.bentuk] });
  st = reduksiRacik(st, { type: "kemas_etiket", resepId });
  return st;
}

async function tungguResep(h: Headless) {
  for (let i = 0; i < 30 && h.modal().kind !== "prescription"; i += 1) {
    h.advance(1);
    h.stasiun("counter1");
  }
  return h.modal();
}

describe("engine: Lab Racik di peran Kasir", () => {
  it("resep racikan → lab → racikan 3★ diserahkan, resep baru terbuka", async () => {
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "sedang", shiftLength: "pendek" });
    const rx = await tungguResep(h);
    expect(rx.kind).toBe("prescription");
    if (rx.kind !== "prescription") return;
    expect(rx.racikan).toBeTruthy();
    const resepId = rx.racikan!.resepId;

    h.aksi({ type: "accept_rx" });
    expect(h.modal().kind).toBe("none");
    expect(h.hud()?.adaLabRacik).toBe(true);

    // Loket saat racikan belum dibuat: hanya membuka kartu resep lagi
    h.stasiun("counter1");
    expect(h.modal().kind).toBe("prescription");
    h.aksi({ type: "close_modal" });

    h.stasiun("labRacik");
    const lab = h.modal();
    expect(lab.kind).toBe("lab_racik");
    if (lab.kind !== "lab_racik") return;
    expect(lab.resepId).toBe(resepId);
    expect(lab.resepTerbuka).toEqual([]);

    const servedAwal = h.hud()?.served ?? 0;
    h.advance(5);
    h.aksi({ type: "selesai_racik", ringkasan: buatRingkasan(racikSempurna(resepId), 0) });
    expect(h.modal().kind).toBe("none");

    // Racikan pertama + 3★ membuka dua pencapaian
    h.advance(0.1);
    expect(h.progres()?.pencapaian).toEqual(expect.arrayContaining(["racik_perdana", "tiga_bintang"]));
    expect(h.hud()?.resepBaru).toBe(true);

    h.stasiun("counter1");
    h.advance(0.1);
    expect(h.hud()?.served).toBe(servedAwal + 1);
    const s = h.stats();
    for (const v of [s.tenaga, s.stamina, s.moral, s.kacau]) {
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }

    // Membuka buku saku menghapus tanda kilau resep baru
    h.aksi({ type: "buka_buku_resep" });
    expect(h.modal().kind).toBe("buku_resep");
    expect(h.hud()?.resepBaru).toBe(false);
    h.aksi({ type: "close_modal" });
    expect(h.modal().kind).toBe("none");
  });

  it("ringkasan dari UI dinilai terhadap resep pesanan asli (bukan resepId kiriman); tinggalkan lab bisa diulang", async () => {
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "mudah", shiftLength: "pendek" });
    await tungguResep(h);
    h.aksi({ type: "accept_rx" });
    h.stasiun("labRacik");
    const lab1 = h.modal();
    expect(lab1.kind).toBe("lab_racik");
    if (lab1.kind !== "lab_racik") return;

    h.aksi({ type: "tinggalkan_racik" });
    expect(h.modal().kind).toBe("none");
    h.stasiun("labRacik");
    const lab2 = h.modal();
    expect(lab2.kind).toBe("lab_racik");
    if (lab2.kind !== "lab_racik") return;
    expect(lab2.sesi).toBeGreaterThan(lab1.sesi);

    const servedAwal = h.hud()?.served ?? 0;
    const salahAwal = h.hud()?.mistakes ?? 0;
    // Kirim racikan sempurna untuk resep LAIN sambil mengaku resep pesanan: takaran tidak cocok → 1★
    const lain = lab2.resepId === "simple_syrup" ? "normal_saline" : "simple_syrup";
    const palsu = buatRingkasan(racikSempurna(lain), 0);
    h.aksi({ type: "selesai_racik", ringkasan: { ...palsu, resepId: lab2.resepId } });
    h.advance(0.1);
    expect(h.progres()?.pencapaian).toContain("racik_perdana");
    expect(h.progres()?.pencapaian).not.toContain("tiga_bintang");
    h.stasiun("counter1");
    h.advance(0.1);
    expect(h.hud()?.served).toBe(servedAwal + 1);
    expect(h.hud()?.mistakes).toBe(salahAwal + 1);
  });

  it("Perpustakaan membuka buku lengkap; lab tanpa pesanan hanya memberi toast", async () => {
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "sulit", shiftLength: "pendek" });
    h.stasiun("labRacik");
    expect(h.modal().kind).toBe("none");
    h.stasiun("perpustakaan");
    const buku = h.modal();
    expect(buku.kind).toBe("buku_resep");
    if (buku.kind === "buku_resep") expect(buku.mode).toBe("lengkap");
  });
});

describe("engine: Lab Racik di peran Packing", () => {
  it("order racikan membuka lab dan hasilnya diterima", async () => {
    const h = await buatEngineHeadless({ role: "packing", difficulty: "sedang", shiftLength: "pendek" });
    let lab = h.modal();
    for (let i = 0; i < 20 && lab.kind !== "lab_racik"; i += 1) {
      h.advance(1);
      h.stasiun("labRacik");
      lab = h.modal();
    }
    expect(lab.kind).toBe("lab_racik");
    if (lab.kind !== "lab_racik") return;
    h.aksi({ type: "selesai_racik", ringkasan: buatRingkasan(racikSempurna(lab.resepId), 0) });
    expect(h.modal().kind).toBe("none");
    // Lab tidak terbuka lagi untuk order yang sama
    h.stasiun("labRacik");
    expect(h.modal().kind).toBe("none");
  });
});
