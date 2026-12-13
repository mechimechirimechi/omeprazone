/**
 * Kampanye "7 Hari di Apotek" (D-49): roadmap hari, kesulitan efektif per hari, dan data simpanan.
 * Logika murni (tanpa React/DOM) sehingga dipakai bersama oleh klien, engine, server, dan tes.
 * Teks yang dibaca pemain ada di `lib/i18n/id.ts` (`kampanye`); angka di `KAMPANYE_BALANCE`.
 */
import {
  DIFFICULTY_IDS,
  type DifficultyId,
  KAMPANYE_BALANCE,
  ROLE_IDS,
  type RoleId,
  type StaffCharacterId,
} from "./balance";

export type NomorHari = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface RencanaHari {
  hari: NomorHari;
  /** Event khusus yang pasti terjadi hari itu (lihat `EVENT_KAMPANYE` di `events.ts`). */
  eventKhususId: string;
  /** Event acak yang lebih sering muncul karena sesuai tema hari itu. */
  eventTema: readonly string[];
  /** Staf yang paling sering terlibat hari itu (ikon di agenda HP & lobby). */
  tokoh: StaffCharacterId;
}

/** Roadmap 7 hari. Penjelasan lengkap: `docs/KAMPANYE_7_HARI.md`. */
export const ROADMAP_KAMPANYE: readonly RencanaHari[] = [
  { hari: 1, eventKhususId: "kampanye_sambutan", eventTema: ["micro_break_offer", "colleague_needs_help"], tokoh: "don" },
  { hari: 2, eventKhususId: "kampanye_kiriman_distributor", eventTema: ["stock_out_front", "cold_chain_alarm"], tokoh: "ezra" },
  { hari: 3, eventKhususId: "kampanye_inspeksi_mutu", eventTema: ["lasa_shelf_mixup", "incomplete_rx_signature"], tokoh: "towa" },
  { hari: 4, eventKhususId: "kampanye_listrik_padam", eventTema: ["slow_his_computer", "cold_chain_alarm"], tokoh: "ciel" },
  { hari: 5, eventKhususId: "kampanye_rombongan_kontrol", eventTema: ["angry_patient", "colleague_needs_help"], tokoh: "towa" },
  { hari: 6, eventKhususId: "kampanye_rekan_izin", eventTema: ["colleague_needs_help", "phone_ringing_ward", "micro_break_offer"], tokoh: "sooda" },
  { hari: 7, eventKhususId: "kampanye_klb_diare", eventTema: ["doctor_stat_order", "phone_ringing_ward", "angry_patient"], tokoh: "don" },
];

/** Aturan satu hari yang diteruskan ke engine. */
export interface AturanHariKampanye {
  hari: NomorHari;
  tingkat: DifficultyId;
  eventKhususId: string;
  jamEventKhusus: number;
  eventTema: readonly string[];
  bobotTema: number;
  pengaliJedaEvent: number;
  pengaliWaktuPilih: number;
}

export function adalahNomorHari(n: unknown): n is NomorHari {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= KAMPANYE_BALANCE.jumlahHari;
}

/**
 * Tingkat kesulitan yang dihadapi pada `hari` bila lobby memilih `dasar`.
 * Hari 1–4: sama dengan pilihan lobby. Hari 5–7: satu tingkat di atasnya (Sulit tetap Sulit,
 * dengan pengali hari yang lebih berat).
 */
export function tingkatEfektif(dasar: DifficultyId, hari: number): DifficultyId {
  const i = DIFFICULTY_IDS.indexOf(dasar);
  const naik = hari >= KAMPANYE_BALANCE.hariNaikTingkat ? 1 : 0;
  return DIFFICULTY_IDS[Math.min(DIFFICULTY_IDS.length - 1, Math.max(0, i) + naik)] ?? dasar;
}

export function rencanaHari(hari: NomorHari): RencanaHari {
  return ROADMAP_KAMPANYE[hari - 1]!;
}

export function aturanHari(dasar: DifficultyId, hari: NomorHari): AturanHariKampanye {
  const r = rencanaHari(hari);
  const b = KAMPANYE_BALANCE.perHari[hari - 1]!;
  return {
    hari,
    tingkat: tingkatEfektif(dasar, hari),
    eventKhususId: r.eventKhususId,
    jamEventKhusus: b.jamEventKhusus,
    eventTema: r.eventTema,
    bobotTema: b.bobotTema,
    pengaliJedaEvent: b.pengaliJedaEvent,
    pengaliWaktuPilih: b.pengaliWaktuPilih,
  };
}

// ---------------------------------------------------------------------------
// Data simpanan
// ---------------------------------------------------------------------------

export interface HasilHari {
  hari: NomorHari;
  role: RoleId;
  skor: number;
  bintang: 0 | 1 | 2 | 3;
}

export interface SimpananKampanye {
  versi: 1;
  tingkatDasar: DifficultyId;
  /** Hari yang sudah selesai, urut dari Hari 1. Hari berikutnya = `riwayat.length + 1`. */
  riwayat: HasilHari[];
}

export const SKOR_HARI_MAKS = 1_000_000;

export function kampanyeBaru(tingkatDasar: DifficultyId): SimpananKampanye {
  return { versi: 1, tingkatDasar, riwayat: [] };
}

/** Hari yang sedang/akan dimainkan, atau `null` bila ketujuh hari sudah selesai. */
export function hariBerjalan(s: SimpananKampanye): NomorHari | null {
  const n = s.riwayat.length + 1;
  return adalahNomorHari(n) ? n : null;
}

export function kampanyeTamat(s: SimpananKampanye): boolean {
  return hariBerjalan(s) === null;
}

/** Hari dianggap lulus bila shift bertahan sampai jam tutup dan bintangnya cukup. */
export function hariLulus(akhirDini: boolean, bintang: number): boolean {
  return !akhirDini && bintang >= KAMPANYE_BALANCE.bintangLulusMin;
}

/**
 * Catat hasil shift hari berjalan. Hari yang gagal (game over dini) tidak dicatat:
 * pemain mengulang hari yang sama. Mengembalikan simpanan baru (tidak mengubah argumen).
 */
export function catatHasilHari(
  s: SimpananKampanye,
  hasil: { role: RoleId; skor: number; bintang: 0 | 1 | 2 | 3; akhirDini: boolean },
): { simpanan: SimpananKampanye; lulus: boolean; hari: NomorHari | null } {
  const hari = hariBerjalan(s);
  if (hari === null) return { simpanan: s, lulus: false, hari: null };
  const lulus = hariLulus(hasil.akhirDini, hasil.bintang);
  if (!lulus) return { simpanan: s, lulus, hari };
  const skor = Math.max(0, Math.min(SKOR_HARI_MAKS, Math.round(hasil.skor)));
  return {
    simpanan: { ...s, riwayat: [...s.riwayat, { hari, role: hasil.role, skor, bintang: hasil.bintang }] },
    lulus,
    hari,
  };
}

export function totalSkor(s: SimpananKampanye): number {
  return s.riwayat.reduce((a, h) => a + h.skor, 0);
}

export function totalBintang(s: SimpananKampanye): number {
  return s.riwayat.reduce((a, h) => a + h.bintang, 0);
}

/**
 * Saring data mentah (dari server, localStorage, atau badan permintaan) menjadi simpanan sah.
 * Data rusak menghasilkan `null`. Nomor hari ditulis ulang berurutan agar tidak bisa melompat.
 */
export function normalisasiKampanye(mentah: unknown): SimpananKampanye | null {
  if (!mentah || typeof mentah !== "object") return null;
  const o = mentah as Record<string, unknown>;
  if (o.versi !== 1) return null;
  if (typeof o.tingkatDasar !== "string" || !(DIFFICULTY_IDS as readonly string[]).includes(o.tingkatDasar)) {
    return null;
  }
  if (!Array.isArray(o.riwayat) || o.riwayat.length > KAMPANYE_BALANCE.jumlahHari) return null;
  const riwayat: HasilHari[] = [];
  for (const [i, h] of o.riwayat.entries()) {
    if (!h || typeof h !== "object") return null;
    const x = h as Record<string, unknown>;
    if (typeof x.role !== "string" || !(ROLE_IDS as readonly string[]).includes(x.role)) return null;
    if (typeof x.skor !== "number" || !Number.isFinite(x.skor)) return null;
    if (x.bintang !== 0 && x.bintang !== 1 && x.bintang !== 2 && x.bintang !== 3) return null;
    riwayat.push({
      hari: (i + 1) as NomorHari,
      role: x.role as RoleId,
      skor: Math.max(0, Math.min(SKOR_HARI_MAKS, Math.round(x.skor))),
      bintang: x.bintang,
    });
  }
  return { versi: 1, tingkatDasar: o.tingkatDasar as DifficultyId, riwayat };
}
