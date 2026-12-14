/**
 * Suasana ruangan karena event (murni, tanpa DOM): event mana mengubah suasana apa,
 * dan bagaimana kekuatan suasana naik/turun mengikuti waktu. Engine hanya menggambar.
 */
import { SUASANA_BALANCE } from "./balance";
import type { JenisSumberCahaya } from "./cahaya";

export type JenisSuasana =
  | "padam"
  | "layar_gangguan"
  | "alarm_dingin"
  | "tegang"
  | "darurat"
  | "inspeksi"
  | "sambutan";

export const JENIS_SUASANA: readonly JenisSuasana[] = [
  "padam",
  "layar_gangguan",
  "alarm_dingin",
  "tegang",
  "darurat",
  "inspeksi",
  "sambutan",
];

/** Event yang mengubah suasana ruangan. Event lain tidak mengubah tampilan. */
export const SUASANA_EVENT: Readonly<Record<string, JenisSuasana>> = {
  kampanye_listrik_padam: "padam",
  slow_his_computer: "layar_gangguan",
  cold_chain_alarm: "alarm_dingin",
  angry_patient: "tegang",
  kampanye_rombongan_kontrol: "tegang",
  kampanye_klb_diare: "darurat",
  kampanye_inspeksi_mutu: "inspeksi",
  kampanye_sambutan: "sambutan",
};

export function suasanaUntukEvent(eventId: string): JenisSuasana | null {
  return SUASANA_EVENT[eventId] ?? null;
}

export interface KeadaanSuasana {
  jenis: JenisSuasana;
  /** Event yang memicu (agar event yang sama tidak memulai ulang suasana). */
  eventId: string;
  /** 0..1, naik saat masuk dan turun saat keluar. */
  kekuatan: number;
  /** Menit-game suasana mulai memudar; null selama event belum diputuskan. */
  selesaiMenit: number | null;
  /** Menit-game saat suasana dimulai (untuk batas aman). */
  mulaiMenit: number;
}

/** Mulai suasana dari event. Event yang sama tidak memulai ulang; event lain menggantikannya. */
export function mulaiSuasana(
  kini: KeadaanSuasana | null,
  eventId: string,
  menitKini: number,
): KeadaanSuasana | null {
  const jenis = suasanaUntukEvent(eventId);
  if (!jenis) return kini;
  if (kini && kini.eventId === eventId && kini.selesaiMenit === null) return kini;
  return {
    jenis,
    eventId,
    // Suasana sejenis yang masih memudar dilanjutkan dari kekuatannya, tidak berkedip ke 0
    kekuatan: kini && kini.jenis === jenis ? kini.kekuatan : 0,
    selesaiMenit: null,
    mulaiMenit: menitKini,
  };
}

/** Event sudah diputuskan (dipilih atau habis waktu): suasana bertahan sebentar lalu memudar. */
export function tandaiEventSelesai(
  kini: KeadaanSuasana | null,
  eventId: string,
  menitKini: number,
): KeadaanSuasana | null {
  if (!kini || kini.eventId !== eventId || kini.selesaiMenit !== null) return kini;
  return {
    ...kini,
    selesaiMenit: menitKini + SUASANA_BALANCE.durasiSetelahPilihMenit[kini.jenis],
  };
}

/** Masih menuju terang penuh / bertahan (true) atau sedang memudar (false). */
export function suasanaMasihBerlaku(k: KeadaanSuasana, menitKini: number): boolean {
  if (k.selesaiMenit !== null) return menitKini < k.selesaiMenit;
  return menitKini - k.mulaiMenit < SUASANA_BALANCE.batasTanpaPilihanMenit;
}

/**
 * Maju satu langkah: kekuatan naik selama suasana berlaku, turun setelahnya.
 * Mengembalikan null saat suasana sudah hilang sepenuhnya. Mengubah objek di tempat
 * (dipanggil tiap frame, tanpa alokasi).
 */
export function majukanSuasana(
  k: KeadaanSuasana | null,
  dt: number,
  menitKini: number,
): KeadaanSuasana | null {
  if (!k) return null;
  const { masuk, keluar } = SUASANA_BALANCE.lamaTransisiDetik;
  if (suasanaMasihBerlaku(k, menitKini)) {
    k.kekuatan = Math.min(1, k.kekuatan + dt / masuk);
    return k;
  }
  k.kekuatan = Math.max(0, k.kekuatan - dt / keluar);
  return k.kekuatan <= 0 ? null : k;
}

/** Pengali pendar sumber cahaya stasiun selama suasana (1 = normal). */
export function pengaliSumberCahaya(k: KeadaanSuasana | null, sumber: JenisSumberCahaya): number {
  if (!k || k.jenis !== "padam") return 1;
  const target = SUASANA_BALANCE.padam.pengaliSumber[sumber];
  return 1 + (target - 1) * k.kekuatan;
}

/** Denyut 0..1 untuk lampu alarm/rona waspada; konstan saat gerak dikurangi. */
export function denyut(waktuDetik: number, kecepatan: number, gerakDikurangi: boolean): number {
  if (gerakDikurangi) return 0.6;
  return 0.5 + 0.5 * Math.sin(waktuDetik * kecepatan);
}
