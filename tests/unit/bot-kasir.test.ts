import { beforeAll, describe, expect, it } from "vitest";
import {
  computeMaxPlausibleMetrics,
  type DifficultyId,
  SCORING_BALANCE,
  type ShiftLengthId,
} from "@/lib/game/balance";
import { buatRingkasan, buatStateRacik, reduksiRacik, type StateRacik } from "@/lib/game/racik";
import { ambilResep, WADAH_BENTUK } from "@/lib/game/recipes";
import { checkEarlyGameOver } from "@/lib/game/stats";
import type { ShiftRecapData } from "@/lib/game/gameplay-types";
import { periksaRincianShift, skemaRincianShift } from "@/lib/skor/validasi-shift";
import { buatEngineHeadless, type Headless, pasangWindowPalsu } from "../support/headless";

/**
 * Fase G — bot headless yang memainkan satu shift Kasir penuh dengan waktu dipercepat
 * (simulasi tanpa render, langkah tetap 50 ms). Event acak & telepon menyala; racikan
 * muncul dengan peluang normal. Invarian yang dijaga:
 * - tidak deadlock: antrean terus dilayani dan shift berakhir dalam batas waktu simulasi;
 * - stat 0–100, uang ≥ 0, tidak ada NaN/Infinity di stat, HUD, maupun skor;
 * - game over dini hanya bila stat memang melewati batas (alasan cocok dengan stat);
 * - skor akhir di dalam batas `computeMaxPlausibleMetrics` dan `maxPossibleScoreHardCap`;
 * - tidak ada kebocoran: antrean & daftar internal tetap kecil, heap tidak terus tumbuh.
 */

beforeAll(() => {
  pasangWindowPalsu("?e2e=1");
});

/** PRNG deterministik (mulberry32) agar kegagalan bisa diulang persis. */
function buatAcak(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

interface Internal {
  roleController: {
    getHighlightedStationIds(): readonly string[];
    queue: unknown[];
    departingNpcs: unknown[];
  };
  phone: { status: string };
  peristiwaResepTertunda: unknown[];
  phoneTargets: unknown[];
  plakatTerpasang: unknown[];
  clockMinutes: number;
}

interface OpsiBot {
  /** Peluang bot memilih jawaban/obat yang salah (0 = sempurna). */
  galat: number;
  /** Bot tidak melakukan apa-apa (menguji game over dini karena antrean). */
  diam?: boolean;
}

/** Satu keputusan bot. Mengembalikan true bila ada aksi yang dilakukan. */
function langkahBot(h: Headless, acak: () => number, opsi: OpsiBot): boolean {
  if (opsi.diam) return false;
  const dalam = h.engine as unknown as Internal;
  const m = h.modal();
  switch (m.kind) {
    case "random_event": {
      const pilihan = m.event.choices[Math.floor(acak() * m.event.choices.length)];
      if (pilihan) h.aksi({ type: "choose_random_event", choiceId: pilihan.id });
      return true;
    }
    case "pantry":
      h.aksi(
        m.cooldownRemainingSeconds > 0
          ? { type: "close_modal" }
          : { type: "choose_pantry", mode: "fullMeal" },
      );
      return true;
    case "prescription":
      h.aksi({ type: "accept_rx" });
      return true;
    case "shelf": {
      const salah = m.options.find((o) => o.drug.id !== m.targetDrug.id && !o.disabled);
      const drugId = acak() < opsi.galat && salah ? salah.drug.id : m.targetDrug.id;
      h.aksi({ type: "pick_shelf_drug", drugId });
      return true;
    }
    case "counseling": {
      const benar = m.options.find((o) => o.text === m.drug.correctAnswer.id);
      const idx =
        acak() < opsi.galat || !benar
          ? Math.floor(acak() * m.options.length)
          : benar.index;
      h.aksi({ type: "answer_counseling", optionIndex: idx });
      return true;
    }
    case "lab_racik":
      h.aksi({ type: "selesai_racik", ringkasan: buatRingkasan(racikSempurna(m.resepId), 0) });
      return true;
    case "none":
      break;
    default:
      h.aksi({ type: "close_modal" });
      return true;
  }
  if (dalam.phone.status === "berdering") {
    h.stasiun("phone");
    return true;
  }
  if (h.stats().stamina < 30) {
    h.stasiun("pantry");
    if (h.modal().kind === "pantry") return true;
  }
  const target = dalam.roleController.getHighlightedStationIds()[0];
  if (target) {
    h.stasiun(target);
    return true;
  }
  return false;
}

function cekAngka(h: Headless): void {
  const s = h.stats();
  for (const [nama, v] of Object.entries({
    tenaga: s.tenaga,
    stamina: s.stamina,
    moral: s.moral,
    kacau: s.kacau,
  })) {
    expect(Number.isFinite(v), `${nama} bukan angka`).toBe(true);
    expect(v, nama).toBeGreaterThanOrEqual(0);
    expect(v, nama).toBeLessThanOrEqual(100);
  }
  expect(Number.isFinite(s.uang)).toBe(true);
  expect(s.uang).toBeGreaterThanOrEqual(0);
  const hud = h.hud();
  if (hud) {
    for (const v of [hud.tenaga, hud.stamina, hud.moral, hud.kacau, hud.uang, hud.served, hud.mistakes, hud.queuedCount, hud.clockMinutes]) {
      expect(Number.isFinite(v)).toBe(true);
    }
  }
}

interface HasilShift {
  served: number;
  mistakes: number;
  score: number;
  early: string | null;
  detikSimulasi: number;
  antreanMaks: number;
  lamaTanpaLayan: number;
}

async function mainkanShift(
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
  opsi: OpsiBot,
  seed: number,
): Promise<{ h: Headless; hasil: HasilShift }> {
  const h = await buatEngineHeadless({ role: "kasir", difficulty, shiftLength });
  const dalam = h.engine as unknown as Internal;
  const acak = buatAcak(seed);
  const TICK = 0.25;
  // Batas keras: 3× durasi shift nyata — jauh di atas durasi normal, menangkap deadlock jam.
  const batasDetik = 3 * 60 * 60;
  let detik = 0;
  let antreanMaks = 0;
  let servedTerakhir = 0;
  let detikServedTerakhir = 0;
  let lamaTanpaLayan = 0;
  while (!h.selesai() && detik < batasDetik) {
    // Bot "manusiawi": bertindak ±1 kali per detik, sisanya berjalan
    if (acak() < 0.35) langkahBot(h, acak, opsi);
    h.advance(TICK);
    detik += TICK;
    cekAngka(h);
    const q = dalam.roleController.queue.length;
    antreanMaks = Math.max(antreanMaks, q);
    const served = h.hud()?.served ?? 0;
    if (served !== servedTerakhir) {
      servedTerakhir = served;
      detikServedTerakhir = detik;
    } else if (q > 0) {
      lamaTanpaLayan = Math.max(lamaTanpaLayan, detik - detikServedTerakhir);
    }
    // Daftar internal harus tetap kecil (tidak ada penumpukan tanpa batas)
    expect(dalam.roleController.departingNpcs.length).toBeLessThan(30);
    expect(dalam.peristiwaResepTertunda.length).toBeLessThan(30);
    expect(dalam.phoneTargets.length).toBeLessThan(30);
  }
  const akhir = h.hasil();
  const hud = h.hud();
  return {
    h,
    hasil: {
      served: hud?.served ?? 0,
      mistakes: hud?.mistakes ?? 0,
      score: akhir?.score ?? Number.NaN,
      early: akhir?.early ?? null,
      detikSimulasi: detik,
      antreanMaks,
      lamaTanpaLayan,
    },
  };
}

function cekAkhir(h: Headless, hasil: HasilShift, difficulty: DifficultyId, shiftLength: ShiftLengthId): void {
  expect(h.selesai(), "shift tidak pernah berakhir (deadlock jam)").toBe(true);
  expect(Number.isFinite(hasil.score)).toBe(true);
  expect(Number.isInteger(hasil.score)).toBe(true);
  expect(hasil.score).toBeGreaterThanOrEqual(0);
  const batas = computeMaxPlausibleMetrics("kasir", difficulty, shiftLength);
  expect(hasil.score).toBeLessThanOrEqual(batas.maxScore);
  expect(hasil.score).toBeLessThanOrEqual(SCORING_BALANCE.maxPossibleScoreHardCap);
  expect(hasil.served).toBeLessThanOrEqual(batas.maxServed);
  // Alasan game over dini harus cocok dengan stat akhir (dan null bila shift selesai normal)
  expect(hasil.early).toBe(checkEarlyGameOver(h.stats()));
  const dalam = h.engine as unknown as Internal;
  if (hasil.early === null) {
    expect(dalam.clockMinutes).toBeGreaterThanOrEqual(17 * 60);
  }
  // Validasi skor server (D-35): rincian & log aksi bot sungguhan harus lolos tanpa penolakan palsu
  const recap = (h.engine as unknown as { recapData: ShiftRecapData }).recapData;
  const rincian = skemaRincianShift.parse({
    benar: recap.correctAnswers,
    pertanyaan: recap.totalQuestions,
    stat: recap.finalStats,
    akhir_dini: recap.earlyGameOverReason,
    detik_main: recap.logAksi.detikMain,
    waktu_layani: recap.logAksi.waktuLayani,
    waktu_salah: recap.logAksi.waktuSalah,
  });
  expect(
    periksaRincianShift(
      { score: hasil.score, served: hasil.served, mistakes: hasil.mistakes, difficulty, shift_length: shiftLength },
      rincian,
      recap.logAksi.detikMain,
    ),
  ).toEqual({ ok: true });
}

const KESULITAN: readonly DifficultyId[] = ["mudah", "sedang", "sulit"];

describe("bot headless: shift Kasir penuh", () => {
  for (const [i, difficulty] of KESULITAN.entries()) {
    it(
      `bot rajin menyelesaikan shift "penuh" (${difficulty}) tanpa deadlock dan dengan angka sah`,
      async () => {
        const { h, hasil } = await mainkanShift(difficulty, "penuh", { galat: 0.08 }, 1000 + i);
        cekAkhir(h, hasil, difficulty, "penuh");
        // Bot yang rajin harus melayani pasien & tidak macet lama dengan antrean menunggu
        expect(hasil.served).toBeGreaterThan(10);
        expect(hasil.lamaTanpaLayan).toBeLessThan(90);
        expect(hasil.early, "bot rajin tidak boleh kalah dini").toBeNull();
      },
      120_000,
    );
  }

  for (const [i, difficulty] of KESULITAN.entries()) {
    it(`bot ceroboh (galat 60%) tetap menghasilkan angka sah (${difficulty})`, async () => {
      const { h, hasil } = await mainkanShift(difficulty, "sedang", { galat: 0.6 }, 2000 + i);
      cekAkhir(h, hasil, difficulty, "sedang");
    }, 120_000);
  }

  for (const [i, difficulty] of KESULITAN.entries()) {
    it(`bot diam berakhir sah: game over dini dengan alasan yang benar (${difficulty})`, async () => {
      const { h, hasil } = await mainkanShift(difficulty, "penuh", { galat: 0, diam: true }, 3000 + i);
      cekAkhir(h, hasil, difficulty, "penuh");
      expect(hasil.early).not.toBeNull();
      expect(hasil.served).toBe(0);
    }, 120_000);
  }

  it("tidak bocor memori: heap stabil setelah beberapa shift berturut-turut", async () => {
    const gc = (globalThis as { gc?: () => void }).gc;
    const ukur = () => {
      gc?.();
      return process.memoryUsage().heapUsed;
    };
    // Pemanasan (JIT, modul, kamus teks)
    for (let k = 0; k < 2; k += 1) {
      const { h } = await mainkanShift("sedang", "pendek", { galat: 0.1 }, 4000 + k);
      h.engine.stop();
    }
    const awal = ukur();
    for (let k = 0; k < 4; k += 1) {
      const { h } = await mainkanShift("sedang", "pendek", { galat: 0.1 }, 4100 + k);
      h.engine.stop();
    }
    const akhir = ukur();
    // Tanpa --expose-gc angka ini longgar; tetap menangkap kebocoran per shift yang besar.
    expect(akhir - awal).toBeLessThan(gc ? 8 * 1024 * 1024 : 40 * 1024 * 1024);
  }, 180_000);
});
