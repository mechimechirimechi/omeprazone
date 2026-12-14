import { beforeAll, describe, expect, it } from "vitest";
import { DIFFICULTY_IDS, KAMPANYE_BALANCE, PONSEL_BALANCE } from "@/lib/game/balance";
import { cariEventKampanye, EVENT_KAMPANYE, pickNextRandomEvent, RANDOM_EVENTS } from "@/lib/game/events";
import {
  aturanHari,
  catatHasilHari,
  hariBerjalan,
  kampanyeBaru,
  kampanyeTamat,
  type NomorHari,
  normalisasiKampanye,
  ROADMAP_KAMPANYE,
  tingkatEfektif,
  totalBintang,
  totalSkor,
} from "@/lib/game/kampanye";
import { buatEngineHeadless, pasangWindowPalsu } from "../support/headless";

const SEMUA_HARI = [1, 2, 3, 4, 5, 6, 7] as const satisfies readonly NomorHari[];

describe("kampanye 7 hari: kesulitan per hari", () => {
  it("Mudah naik jadi Sedang pada hari 5–7, Sedang jadi Sulit, Sulit tetap Sulit", () => {
    expect(SEMUA_HARI.map((h) => tingkatEfektif("mudah", h))).toEqual([
      "mudah", "mudah", "mudah", "mudah", "sedang", "sedang", "sedang",
    ]);
    expect(SEMUA_HARI.map((h) => tingkatEfektif("sedang", h))).toEqual([
      "sedang", "sedang", "sedang", "sedang", "sulit", "sulit", "sulit",
    ]);
    expect(SEMUA_HARI.map((h) => tingkatEfektif("sulit", h)).every((t) => t === "sulit")).toBe(true);
  });

  it("event makin rapat & waktu memilih makin singkat menjelang hari 7", () => {
    for (const dasar of DIFFICULTY_IDS) {
      const h1 = aturanHari(dasar, 1);
      const h7 = aturanHari(dasar, 7);
      expect(h7.pengaliJedaEvent).toBeLessThan(h1.pengaliJedaEvent);
      expect(h7.pengaliWaktuPilih).toBeLessThan(h1.pengaliWaktuPilih);
    }
    expect(KAMPANYE_BALANCE.perHari).toHaveLength(KAMPANYE_BALANCE.jumlahHari);
  });

  it("roadmap: tiap hari punya event khusus yang ada dan event tema yang dikenal", () => {
    const idAcak = new Set(RANDOM_EVENTS.map((e) => e.id));
    expect(ROADMAP_KAMPANYE.map((r) => r.hari)).toEqual([...SEMUA_HARI]);
    expect(new Set(ROADMAP_KAMPANYE.map((r) => r.eventKhususId)).size).toBe(7);
    for (const r of ROADMAP_KAMPANYE) {
      const ev = cariEventKampanye(r.eventKhususId);
      expect(ev, r.eventKhususId).toBeTruthy();
      expect(ev!.choices.length).toBeGreaterThanOrEqual(2);
      for (const id of r.eventTema) expect(idAcak.has(id), id).toBe(true);
    }
    expect(EVENT_KAMPANYE).toHaveLength(7);
  });

  it("event acak bertema lebih sering muncul, tanpa tema perilaku lama tetap", () => {
    const tema = { ids: ["cold_chain_alarm"], bobot: 4 };
    let kena = 0;
    let n = 0;
    for (let i = 0; i < 1000; i += 1) {
      const rng = () => (i + 0.5) / 1000;
      if (pickNextRandomEvent(null, rng, tema).id === "cold_chain_alarm") kena += 1;
      if (pickNextRandomEvent(null, rng).id === "cold_chain_alarm") n += 1;
    }
    expect(kena).toBeGreaterThan(n * 2);
    expect(pickNextRandomEvent("cold_chain_alarm", () => 0, tema).id).not.toBe("cold_chain_alarm");
  });
});

describe("kampanye 7 hari: simpanan", () => {
  it("hari lulus dicatat, hari gagal diulang, tamat setelah hari 7", () => {
    let s = kampanyeBaru("mudah");
    expect(hariBerjalan(s)).toBe(1);
    const gagal = catatHasilHari(s, { role: "kasir", skor: 500, bintang: 1, akhirDini: true });
    expect(gagal.lulus).toBe(false);
    expect(gagal.simpanan).toBe(s);
    for (let i = 0; i < 7; i += 1) {
      const r = catatHasilHari(s, { role: "gudang", skor: 1000.4, bintang: 2, akhirDini: false });
      expect(r.lulus).toBe(true);
      expect(r.hari).toBe(i + 1);
      s = r.simpanan;
    }
    expect(kampanyeTamat(s)).toBe(true);
    expect(totalSkor(s)).toBe(7000);
    expect(totalBintang(s)).toBe(14);
    expect(catatHasilHari(s, { role: "kasir", skor: 1, bintang: 3, akhirDini: false }).hari).toBeNull();
  });

  it("normalisasi menolak data rusak dan menulis ulang nomor hari", () => {
    expect(normalisasiKampanye(null)).toBeNull();
    expect(normalisasiKampanye({ versi: 2, tingkatDasar: "mudah", riwayat: [] })).toBeNull();
    expect(normalisasiKampanye({ versi: 1, tingkatDasar: "dewa", riwayat: [] })).toBeNull();
    expect(normalisasiKampanye({ versi: 1, tingkatDasar: "mudah", riwayat: [{ role: "x", skor: 1, bintang: 1 }] })).toBeNull();
    expect(
      normalisasiKampanye({ versi: 1, tingkatDasar: "mudah", riwayat: Array(8).fill({ role: "kasir", skor: 1, bintang: 1 }) }),
    ).toBeNull();
    const n = normalisasiKampanye({
      versi: 1,
      tingkatDasar: "sedang",
      riwayat: [
        { hari: 6, role: "kasir", skor: 9e9, bintang: 3 },
        { hari: 1, role: "vas", skor: -5, bintang: 0 },
      ],
    });
    expect(n).toEqual({
      versi: 1,
      tingkatDasar: "sedang",
      riwayat: [
        { hari: 1, role: "kasir", skor: 1_000_000, bintang: 3 },
        { hari: 2, role: "vas", skor: 0, bintang: 0 },
      ],
    });
  });
});

describe("engine: hari kampanye & HP", () => {
  beforeAll(() => {
    pasangWindowPalsu("?e2e=1&events=0");
  });

  it("event khusus hari itu muncul begitu jamnya tiba walau event acak mati", async () => {
    const aturan = aturanHari("mudah", 1);
    const h = await buatEngineHeadless({ role: "kasir", difficulty: aturan.tingkat, shiftLength: "pendek", kampanye: aturan });
    const dalam = h.engine as unknown as { eventKhususTerjadi: boolean; lastRandomEventId: string | null; clockMinutes: number };
    for (let i = 0; i < 240 && !dalam.eventKhususTerjadi && !h.selesai(); i += 1) h.advance(1);
    expect(dalam.eventKhususTerjadi).toBe(true);
    expect(dalam.lastRandomEventId).toBe(aturan.eventKhususId);
    expect(dalam.clockMinutes).toBeGreaterThanOrEqual(aturan.jamEventKhusus);
    expect(h.engine.hariKampanye()).toBe(1);
  });

  it("shift bebas tidak memicu event khusus", async () => {
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "mudah", shiftLength: "pendek" });
    const dalam = h.engine as unknown as { eventKhususTerjadi: boolean };
    h.advance(60);
    expect(dalam.eventKhususTerjadi).toBe(false);
    expect(h.engine.hariKampanye()).toBeNull();
  });

  it("hubungi unit lewat HP: efek stat sekali, lalu menunggu jeda", async () => {
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "sedang", shiftLength: "pendek" });
    h.advance(2);
    h.stats().moral = 50;
    const pertama = h.engine.hubungiUnit("sooda");
    expect(pertama.ok).toBe(true);
    expect(h.stats().moral).toBe(50 + PONSEL_BALANCE.bantuan.sooda.moral);
    const kedua = h.engine.hubungiUnit("sooda");
    expect(kedua).toMatchObject({ ok: false, alasan: "jeda" });
    expect(h.engine.sisaJedaBantuan().sooda).toBeGreaterThan(0);
    expect(h.engine.sisaJedaBantuan().ezra).toBe(0);
    h.advance(PONSEL_BALANCE.jedaBantuanDetik + 1);
    expect(h.engine.sisaJedaBantuan().sooda).toBe(0);
  });

  it("animasi HP: naik saat diangkat, turun lagi saat ditutup", async () => {
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "sedang", shiftLength: "pendek" });
    expect(h.engine.progresPonsel(0)).toBe(0);
    const t0 = performance.now();
    h.engine.angkatPonsel();
    expect(h.engine.progresPonsel(t0 + PONSEL_BALANCE.angkatMs + 50)).toBe(1);
    h.engine.turunkanPonsel();
    const t1 = performance.now();
    expect(h.engine.progresPonsel(t1 + PONSEL_BALANCE.turunMs + 50)).toBe(0);
  });

  it("akhir hari kampanye dilaporkan sekali", async () => {
    const hasil: { skor: number; bintang: number; akhirDini: boolean }[] = [];
    const aturan = aturanHari("sulit", 7);
    const h = await buatEngineHeadless({
      role: "kasir",
      difficulty: aturan.tingkat,
      shiftLength: "pendek",
      kampanye: aturan,
      onHariKampanyeSelesai: (x) => hasil.push(x),
    });
    for (let i = 0; i < 400 && !h.selesai(); i += 1) h.advance(1);
    expect(h.selesai()).toBe(true);
    expect(hasil).toHaveLength(1);
    expect(hasil[0]!.skor).toBe(h.hasil()!.score);
  });
});
