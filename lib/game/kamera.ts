/**
 * Matematika kamera murni (tanpa DOM) agar bisa diuji unit.
 *
 * Koordinat dunia = koordinat logis peta (0..logicalWidth × 0..logicalHeight).
 * Kamera menyimpan titik kiri-atas pandangan di koordinat dunia (`x`, `y`).
 */
import { CAMERA_BALANCE, CANVAS_BALANCE } from "./balance";

export interface UkuranPandang {
  /** Piksel CSS per piksel logis. */
  skala: number;
  /** Lebar & tinggi pandangan dalam piksel logis. */
  lebar: number;
  tinggi: number;
}

export interface InsetPandang {
  /** Bagian atas/bawah layar yang tertutup HUD (piksel logis). */
  atas: number;
  bawah: number;
}

export interface PosisiKamera {
  x: number;
  y: number;
}

/**
 * Skala pandangan: minimal "pas layar" (seluruh peta terlihat) dan diperbesar sampai
 * tinggi terlihat = `tinggiPandangLogis`. Hasil tidak pernah memperkecil peta.
 */
export function hitungUkuranPandang(
  cssW: number,
  cssH: number,
  tinggiPandang: number = CAMERA_BALANCE.tinggiPandangLogis,
): UkuranPandang {
  const w = Math.max(1, cssW);
  const h = Math.max(1, cssH);
  const skalaPas = Math.min(
    w / CANVAS_BALANCE.logicalWidth,
    h / CANVAS_BALANCE.logicalHeight,
  );
  const skala = Math.max(skalaPas, h / Math.max(1, tinggiPandang));
  return { skala, lebar: w / skala, tinggi: h / skala };
}

/** Rentang satu sumbu: bila pandangan lebih besar dari dunia → dipusatkan. */
function rentangSumbu(
  awalDunia: number,
  akhirDunia: number,
  panjangPandang: number,
  insetAwal: number,
  insetAkhir: number,
): [number, number] {
  const min = awalDunia - insetAwal;
  const max = akhirDunia - panjangPandang + insetAkhir;
  if (max <= min) {
    const tengah = (awalDunia + akhirDunia - panjangPandang + insetAkhir - insetAwal) / 2;
    return [tengah, tengah];
  }
  return [min, max];
}

/** Persegi dunia (piksel logis). Bawaan: satu ruangan; peta gabungan memberi batas lebih luas. */
export interface BatasDunia {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const DUNIA_SATU_RUANG: BatasDunia = {
  x0: 0,
  y0: 0,
  x1: CANVAS_BALANCE.logicalWidth,
  y1: CANVAS_BALANCE.logicalHeight,
};

/** Batas posisi kamera: tepi peta boleh bergeser keluar dari bawah HUD agar tidak tertutup. */
export function batasKamera(
  pandang: UkuranPandang,
  inset: InsetPandang,
  dunia: BatasDunia = DUNIA_SATU_RUANG,
): { x: [number, number]; y: [number, number] } {
  return {
    x: rentangSumbu(dunia.x0, dunia.x1, pandang.lebar, 0, 0),
    y: rentangSumbu(dunia.y0, dunia.y1, pandang.tinggi, inset.atas, inset.bawah),
  };
}

const jepit = (v: number, [a, b]: [number, number]) =>
  Math.min(b, Math.max(a, v));

/**
 * Posisi kamera ideal: titik fokus (mis. pusat pemain) berada di tengah area yang
 * tidak tertutup HUD, lalu dijepit ke batas.
 */
export function targetKamera(
  fokusX: number,
  fokusY: number,
  pandang: UkuranPandang,
  inset: InsetPandang,
  dunia: BatasDunia = DUNIA_SATU_RUANG,
): PosisiKamera {
  const batas = batasKamera(pandang, inset, dunia);
  const tinggiBersih = Math.max(1, pandang.tinggi - inset.atas - inset.bawah);
  return {
    x: jepit(fokusX - pandang.lebar / 2, batas.x),
    y: jepit(fokusY - inset.atas - tinggiBersih / 2, batas.y),
  };
}

/**
 * Satu langkah kejar kamera (peluruhan eksponensial, tidak bergantung FPS).
 * `langsung` (gerak dikurangi / teleport) → kamera langsung di target.
 */
export function langkahKamera(
  kini: PosisiKamera,
  target: PosisiKamera,
  dt: number,
  langsung = false,
  kelancaran: number = CAMERA_BALANCE.kelancaranIkut,
): PosisiKamera {
  const dx = target.x - kini.x;
  const dy = target.y - kini.y;
  if (langsung || Math.hypot(dx, dy) > CAMERA_BALANCE.jarakLompat) {
    return { ...target };
  }
  const k = 1 - Math.exp(-Math.max(0, dt) * kelancaran);
  const x = kini.x + dx * k;
  const y = kini.y + dy * k;
  // Hentikan sisa gerak sub-piksel agar gambar tidak "bergetar" saat diam.
  return {
    x: Math.abs(target.x - x) < 0.05 ? target.x : x,
    y: Math.abs(target.y - y) < 0.05 ? target.y : y,
  };
}

/** Ubah titik layar (CSS, relatif kiri-atas kanvas) ke koordinat dunia. */
export function layarKeDunia(
  cssX: number,
  cssY: number,
  skala: number,
  kamera: PosisiKamera,
): { x: number; y: number } {
  return { x: cssX / skala + kamera.x, y: cssY / skala + kamera.y };
}
