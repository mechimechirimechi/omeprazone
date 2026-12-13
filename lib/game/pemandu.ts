/**
 * Garis bantu cahaya (murni, tanpa DOM): mengubah jalur A* menjadi deretan titik
 * berjarak sama, lalu menghitung kecerahan tiap titik (gelombang lembut menuju tujuan).
 */
import {
  BANTUAN_MUDAH_BALANCE,
  CANVAS_BALANCE,
  GUIDE_BALANCE,
  SHIFT_CLOCK_BALANCE,
} from "./balance";
import type { GridPoint } from "./pathfinding";

export interface TitikPemandu {
  x: number;
  y: number;
}

/** Pusat tile (koordinat dunia). */
function pusatTile(p: GridPoint): TitikPemandu {
  const { tileSize, gridOffsetY } = CANVAS_BALANCE;
  return {
    x: p.col * tileSize + tileSize / 2,
    y: gridOffsetY + p.row * tileSize + tileSize / 2,
  };
}

/**
 * Titik-titik berjarak `jarakTitikTile` sepanjang polyline dari `awal` (posisi pemain,
 * koordinat dunia) melalui pusat tiap tile `jalur`. Bagian awal dilewati agar titik
 * tidak menimpa karakter. Jumlah dibatasi `titikMaks`.
 */
export function titikSepanjangJalur(
  awal: TitikPemandu,
  jalur: readonly GridPoint[],
  opsi: {
    jarak?: number;
    lewatiAwal?: number;
    maks?: number;
  } = {},
): TitikPemandu[] {
  const { tileSize } = CANVAS_BALANCE;
  const jarak = (opsi.jarak ?? GUIDE_BALANCE.jarakTitikTile) * tileSize;
  const lewati = (opsi.lewatiAwal ?? GUIDE_BALANCE.lewatiAwalTile) * tileSize;
  const maks = opsi.maks ?? GUIDE_BALANCE.titikMaks;
  if (jalur.length === 0 || jarak <= 0) return [];

  const simpul = [awal, ...jalur.map(pusatTile)];
  const hasil: TitikPemandu[] = [];
  let tempuh = 0; // jarak total yang sudah ditempuh sepanjang polyline
  let berikut = Math.max(lewati, jarak); // jarak tempuh untuk titik berikutnya
  for (let i = 1; i < simpul.length && hasil.length < maks; i += 1) {
    const a = simpul[i - 1]!;
    const b = simpul[i]!;
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (seg === 0) continue;
    while (berikut <= tempuh + seg && hasil.length < maks) {
      const t = (berikut - tempuh) / seg;
      hasil.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      berikut += jarak;
    }
    tempuh += seg;
  }
  return hasil;
}

/**
 * Kecerahan titik ke-`i` dari `n` pada waktu `detik`. Gelombang bergerak ke arah tujuan;
 * `tenang` (gerak dikurangi) → kecerahan tetap. Titik dekat tujuan sedikit lebih terang.
 */
export function alphaTitik(
  i: number,
  n: number,
  detik: number,
  tenang: boolean,
): number {
  const { alphaMaks, alphaMin, kecepatanGelombang, panjangGelombang } =
    GUIDE_BALANCE;
  const dekatTujuan = n <= 1 ? 1 : i / (n - 1);
  if (tenang) return alphaMin + (alphaMaks - alphaMin) * (0.45 + 0.25 * dekatTujuan);
  const fase = i / panjangGelombang - detik * kecepatanGelombang;
  const gelombang = 0.5 + 0.5 * Math.cos(2 * Math.PI * fase);
  return alphaMin + (alphaMaks - alphaMin) * (0.35 * dekatTujuan + 0.65 * gelombang);
}

/**
 * Bantuan mode Mudah (D-46): aktif bila bukan tutorial, kesulitan "mudah", dan sisa waktu shift
 * ≤ `BANTUAN_MUDAH_BALANCE.sisaWaktuRasio` dari panjang shift.
 */
export function bantuanSetengahWaktu(
  kesulitan: string,
  menitJam: number,
  tutorial: boolean,
): boolean {
  if (tutorial || kesulitan !== "mudah") return false;
  const { endMinutes, totalGameMinutes } = SHIFT_CLOCK_BALANCE;
  const sisa = Math.max(0, endMinutes - menitJam);
  return sisa <= totalGameMinutes * BANTUAN_MUDAH_BALANCE.sisaWaktuRasio;
}
