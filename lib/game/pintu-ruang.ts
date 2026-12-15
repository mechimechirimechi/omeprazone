/**
 * Pintu antar ruangan di peta gabungan. Modul murni (tanpa DOM): menghitung letak tiap pintu
 * dan membuka/menutupnya saat ada aktor (pemain, staf, pasien, NPC) di dekatnya.
 * Pintu hanya visual; tile pintu tetap bisa dilalui sehingga jalur NPC tidak bergantung padanya.
 */
import { CANVAS_BALANCE } from "./balance";
import { PINTU_GABUNGAN, PINTU_LUAR, type PetaDunia } from "./peta-dunia";

export const PINTU_BALANCE = {
  /** Detik untuk membuka penuh / menutup penuh. */
  detikBuka: 0.22,
  detikTutup: 0.35,
  /** Jeda sebelum pintu menutup lagi setelah aktor menjauh. */
  jedaTutup: 0.45,
  /** Jangkauan deteksi aktor (tile) dari garis pintu dan dari ujung celah. */
  jangkauGaris: { datar: 1.6, tegak: 2.8 },
  jangkauUjung: 0.35,
} as const;

export interface PintuDunia {
  id: string;
  /** `datar`: pintu di dinding tegak antara ruangan kiri & kanan. `tegak`: di dinding utara ruangan bawah. */
  arah: "datar" | "tegak";
  /** Garis pintu (tile, koordinat ruangan aktif): x untuk `datar`, y untuk `tegak`. */
  garis: number;
  /** Rentang celah sepanjang garis (tile): baris untuk `datar`, kolom untuk `tegak`. */
  awal: number;
  akhir: number;
  /** 0 = tertutup, 1 = terbuka penuh. */
  bukaan: number;
  /** Arah daun membuka: +1 ke kanan/bawah, -1 ke kiri/atas. */
  sisi: 1 | -1;
  sisaJeda: number;
  /** Pintu luar gedung (di tembok bawah yang rendah), bukan pintu antar ruangan. */
  luar?: boolean;
}

export interface TitikAktor {
  /** Pojok kiri-atas tile aktor (pecahan boleh), koordinat ruangan aktif. */
  x: number;
  y: number;
}

export function bangunPintuDunia(peta: PetaDunia): PintuDunia[] {
  const { gridCols, gridRows } = CANVAS_BALANCE;
  const hasil: PintuDunia[] = [];
  for (const p of PINTU_GABUNGAN) {
    const ra = peta.ruang.find((r) => r.role === p.a);
    const rb = peta.ruang.find((r) => r.role === p.b);
    if (!ra || !rb || p.posisi.length === 0) continue;
    const min = Math.min(...p.posisi);
    const max = Math.max(...p.posisi);
    if (p.arah === "datar") {
      hasil.push({
        id: `${p.a}-${p.b}`,
        arah: "datar",
        garis: ra.ox + gridCols,
        awal: ra.oy + min,
        akhir: ra.oy + max + 1,
        bukaan: 0,
        sisi: 1,
        sisaJeda: 0,
      });
    } else {
      hasil.push({
        id: `${p.a}-${p.b}`,
        arah: "tegak",
        // Kaki dinding utara ruangan bawah (dinding utara setinggi 2 tile)
        garis: rb.oy + 2,
        awal: ra.ox + min,
        akhir: ra.ox + max + 1,
        bukaan: 0,
        sisi: 1,
        sisaJeda: 0,
      });
    }
  }
  // Pintu luar gedung di tembok bawah Unit VAS (pasien datang & pulang lewat sini)
  const rl = peta.ruang.find((r) => r.role === PINTU_LUAR.role);
  if (rl && PINTU_LUAR.posisi.length > 0) {
    hasil.push({
      id: `luar-${PINTU_LUAR.role}`,
      arah: "tegak",
      // Di muka tembok bawah (sedikit di atas garis luar ruangan)
      garis: rl.oy + gridRows - 0.05,
      awal: rl.ox + Math.min(...PINTU_LUAR.posisi),
      akhir: rl.ox + Math.max(...PINTU_LUAR.posisi) + 1,
      bukaan: 0,
      sisi: -1,
      sisaJeda: 0,
      luar: true,
    });
  }
  return hasil;
}

/** Posisi aktor relatif ke pintu: jarak ke garis (bertanda) dan apakah sejajar celah. */
function ukurAktor(pintu: PintuDunia, a: TitikAktor): { jarak: number; sejajar: boolean } {
  const cx = a.x + 0.5;
  const cy = a.y + 0.5;
  const sepanjang = pintu.arah === "datar" ? cy : cx;
  const melintang = pintu.arah === "datar" ? cx : cy;
  const { jangkauUjung } = PINTU_BALANCE;
  return {
    jarak: melintang - pintu.garis,
    sejajar: sepanjang >= pintu.awal - jangkauUjung && sepanjang <= pintu.akhir + jangkauUjung,
  };
}

/**
 * Buka pintu yang didekati aktor, tutup kembali setelah sepi. Daun pintu membuka menjauhi
 * aktor pertama yang mendekat (didorong), dan arahnya tetap sampai pintu tertutup lagi.
 */
export function perbaruiPintu(
  daftar: readonly PintuDunia[],
  aktor: readonly TitikAktor[],
  dt: number,
): void {
  const { detikBuka, detikTutup, jedaTutup, jangkauGaris } = PINTU_BALANCE;
  for (const pintu of daftar) {
    let terdekat: number | null = null;
    for (const a of aktor) {
      const { jarak, sejajar } = ukurAktor(pintu, a);
      if (!sejajar || Math.abs(jarak) > jangkauGaris[pintu.arah]) continue;
      if (terdekat === null || Math.abs(jarak) < Math.abs(terdekat)) terdekat = jarak;
    }
    if (terdekat !== null) {
      if (pintu.bukaan <= 0) pintu.sisi = terdekat < 0 ? 1 : -1;
      pintu.sisaJeda = jedaTutup;
      pintu.bukaan = Math.min(1, pintu.bukaan + dt / detikBuka);
    } else if (pintu.sisaJeda > 0) {
      pintu.sisaJeda = Math.max(0, pintu.sisaJeda - dt);
    } else {
      pintu.bukaan = Math.max(0, pintu.bukaan - dt / detikTutup);
    }
  }
}

/** Sudut daun pintu (radian) dengan perlambatan di ujung gerak. */
export function sudutDaun(bukaan: number): number {
  const t = Math.min(1, Math.max(0, bukaan));
  const halus = t * t * (3 - 2 * t);
  return halus * (Math.PI / 2);
}
