/**
 * Fungsi murni untuk cahaya dinamis: warna siklus hari dari jam shift dan jenis sumber cahaya
 * stasiun. Angkanya ada di `DYNAMIC_LIGHT_BALANCE` (balance.ts).
 */
import { DYNAMIC_LIGHT_BALANCE } from "./balance";
import type { StationLabelKey } from "./roles/types";

export interface WarnaSiklus {
  r: number;
  g: number;
  b: number;
  alpha: number;
  /** 0 = pagi/siang, 1 = menjelang tutup (dipakai untuk menguatkan lampu). */
  faktorSore: number;
}

const campur = (a: number, b: number, t: number) => a + (b - a) * t;

/** Warna lapisan multiply untuk menit-game tertentu (interpolasi linear antar titik kunci). */
export function warnaSiklusHari(menit: number): WarnaSiklus {
  const titik = DYNAMIC_LIGHT_BALANCE.siklus;
  const awal = titik[0];
  const akhir = titik[4];
  const faktorSore = Math.max(0, Math.min(1, (menit - 13 * 60) / (akhir.menit - 13 * 60)));
  if (menit <= awal.menit) return { r: awal.rgb[0], g: awal.rgb[1], b: awal.rgb[2], alpha: awal.alpha, faktorSore };
  if (menit >= akhir.menit) return { r: akhir.rgb[0], g: akhir.rgb[1], b: akhir.rgb[2], alpha: akhir.alpha, faktorSore };
  for (let i = 0; i < titik.length - 1; i += 1) {
    const a = titik[i];
    const b = titik[i + 1];
    if (!a || !b) break;
    if (menit >= a.menit && menit <= b.menit) {
      const t = (menit - a.menit) / (b.menit - a.menit);
      return {
        r: Math.round(campur(a.rgb[0], b.rgb[0], t)),
        g: Math.round(campur(a.rgb[1], b.rgb[1], t)),
        b: Math.round(campur(a.rgb[2], b.rgb[2], t)),
        alpha: +campur(a.alpha, b.alpha, t).toFixed(3),
        faktorSore,
      };
    }
  }
  return { r: 255, g: 255, b: 255, alpha: 0, faktorSore };
}

export type JenisSumberCahaya = keyof typeof DYNAMIC_LIGHT_BALANCE.sumber;

/** Jenis sumber cahaya sebuah stasiun, atau null bila stasiun itu tidak bercahaya. */
export function jenisSumberCahaya(label: StationLabelKey): JenisSumberCahaya | null {
  const sumber = DYNAMIC_LIGHT_BALANCE.sumber;
  for (const jenis of Object.keys(sumber) as JenisSumberCahaya[]) {
    if ((sumber[jenis].label as readonly string[]).includes(label)) return jenis;
  }
  return null;
}
