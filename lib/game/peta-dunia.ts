/**
 * Peta gabungan (Fase G): kelima ruangan disusun menjadi satu denah rumah sakit yang
 * bisa dijelajahi, dihubungkan pintu. Modul murni (tanpa DOM) agar bisa diuji unit.
 *
 * Koordinat: ruangan unit yang sedang dimainkan selalu berada di tile (0,0) seperti
 * sebelumnya, sehingga logika peran tidak berubah. Ruangan lain diletakkan relatif
 * terhadapnya (boleh negatif).
 */
import { CANVAS_BALANCE, type RoleId } from "./balance";
import { findPathAStar, isWalkableTile, type GridPoint } from "./pathfinding";
import { buildWalkableMatrix, getRoleRoomLayout } from "./roles";
import type { RoleRoomLayout, RoomStation } from "./roles/types";

/** Denah: posisi tile kiri-atas tiap ruangan di rumah sakit (satu ruangan = 20×11 tile). */
export const DENAH_GABUNGAN: Readonly<Record<RoleId, GridPoint>> = {
  gudang: { col: 0, row: 0 },
  kasir: { col: 20, row: 0 },
  rawat_inap: { col: 40, row: 0 },
  packing: { col: 0, row: 11 },
  vas: { col: 20, row: 11 },
};

export interface PintuPenghubung {
  /** `datar`: a di kiri b (posisi = baris). `tegak`: a di atas b (posisi = kolom). */
  a: RoleId;
  b: RoleId;
  arah: "datar" | "tegak";
  posisi: readonly number[];
}

/** Pintu dipilih di tile yang bisa dilalui di kedua sisi (diuji di tes unit). */
export const PINTU_GABUNGAN: readonly PintuPenghubung[] = [
  { a: "gudang", b: "kasir", arah: "datar", posisi: [4, 5] },
  { a: "kasir", b: "rawat_inap", arah: "datar", posisi: [3, 4] },
  { a: "packing", b: "vas", arah: "datar", posisi: [4, 5] },
  { a: "gudang", b: "packing", arah: "tegak", posisi: [11] },
  { a: "kasir", b: "vas", arah: "tegak", posisi: [12, 13] },
];

/**
 * Pintu masuk gedung dari luar: di dinding selatan Unit VAS, dekat jalur drive-thru.
 * Pasien Kasir datang dari luar lewat pintu ini, menyeberang jalur drive-thru, lalu naik ke
 * ruang tunggu Kasir. Pemain tidak bisa keluar lewat pintu ini (hanya rute pasien yang membukanya).
 */
export const PINTU_LUAR = {
  role: "vas" as RoleId,
  /** Kolom celah pintu di dinding selatan (2 tile, dua daun). */
  posisi: [9, 10] as readonly number[],
  /**
   * Tile lokal ruangan pintu yang dihindari rute pasien: mobil drive-thru dan sisinya, serta
   * tile tepat di kiri meja drive-thru (pasien memutar lewat depan kursi merah).
   */
  hindari: [
    { col: 12, row: 8 },
    { col: 13, row: 8 },
    { col: 14, row: 8 },
    { col: 12, row: 9 },
    { col: 13, row: 9 },
    { col: 14, row: 9 },
    { col: 10, row: 7 },
  ] as readonly GridPoint[],
} as const;

/**
 * Rute pasien dari luar gedung ke `tujuan` (koordinat ruangan aktif): mulai dua tile di luar
 * dinding selatan, lewat pintu luar kolom `kolomPintu` (kolom lokal ruangan pintu), lalu A*
 * di peta gabungan. Titik pertama adalah titik muncul di luar gedung. `hindariTambahan` (koordinat
 * ruangan aktif) ikut diblokir. Kosong bila tak terjangkau.
 */
export function ruteDariLuarGedung(
  peta: PetaDunia,
  kolomPintu: number,
  tujuan: GridPoint,
  hindariTambahan: readonly GridPoint[] = [],
): GridPoint[] {
  const { gridRows } = CANVAS_BALANCE;
  const r = peta.ruang.find((x) => x.role === PINTU_LUAR.role);
  if (!r || !PINTU_LUAR.posisi.includes(kolomPintu)) return [];
  const walk = peta.walkable.map((baris) => [...baris]);
  const set = (col: number, row: number, nilai: boolean) => {
    const baris = walk[row - peta.row0];
    if (baris && col - peta.col0 >= 0 && col - peta.col0 < baris.length) baris[col - peta.col0] = nilai;
  };
  for (const t of PINTU_LUAR.hindari) set(t.col + r.ox, t.row + r.oy, false);
  for (const t of hindariTambahan) set(t.col, t.row, false);
  const col = kolomPintu + r.ox;
  const barisPintu = r.oy + gridRows - 1;
  set(col, barisPintu, true);
  const dalam = findPathAStar(
    walk,
    { col: col - peta.col0, row: barisPintu - peta.row0 },
    { col: tujuan.col - peta.col0, row: tujuan.row - peta.row0 },
  ).map((p) => ({ col: p.col + peta.col0, row: p.row + peta.row0 }));
  const akhir = dalam.at(-1);
  if (!akhir || akhir.col !== tujuan.col || akhir.row !== tujuan.row) return [];
  return [
    { col, row: barisPintu + 2 },
    { col, row: barisPintu + 1 },
    { col, row: barisPintu },
    ...dalam,
  ];
}

export interface RuangDunia {
  role: RoleId;
  layout: RoleRoomLayout;
  /** Geser tile relatif terhadap ruangan aktif. */
  ox: number;
  oy: number;
  aktif: boolean;
}

export interface PetaDunia {
  aktif: RoleId;
  ruang: readonly RuangDunia[];
  /** Batas dunia dalam tile (koordinat ruangan aktif). */
  col0: number;
  row0: number;
  cols: number;
  rows: number;
  /** walkable[row - row0][col - col0], pintu sudah terbuka. */
  walkable: boolean[][];
}

export type SisiRuang = "kiri" | "kanan" | "atas" | "bawah";

/** Tile pintu di sisi ruangan `role` (koordinat lokal ruangan itu). */
export function tilePintuRuang(role: RoleId): Array<GridPoint & { sisi: SisiRuang }> {
  const { gridCols, gridRows } = CANVAS_BALANCE;
  const hasil: Array<GridPoint & { sisi: SisiRuang }> = [];
  for (const p of PINTU_GABUNGAN) {
    for (const v of p.posisi) {
      if (p.arah === "datar") {
        if (p.a === role) hasil.push({ col: gridCols - 1, row: v, sisi: "kanan" });
        if (p.b === role) hasil.push({ col: 0, row: v, sisi: "kiri" });
      } else {
        if (p.a === role) hasil.push({ col: v, row: gridRows - 1, sisi: "bawah" });
        if (p.b === role) {
          hasil.push({ col: v, row: 0, sisi: "atas" });
          hasil.push({ col: v, row: 1, sisi: "atas" });
        }
      }
    }
  }
  return hasil;
}

/** Apakah sisi ruangan berbatasan langsung dengan ruangan lain di denah. */
export function adaTetangga(role: RoleId, sisi: SisiRuang): boolean {
  const { gridCols, gridRows } = CANVAS_BALANCE;
  const asal = DENAH_GABUNGAN[role];
  const dcol = sisi === "kiri" ? -gridCols : sisi === "kanan" ? gridCols : 0;
  const drow = sisi === "atas" ? -gridRows : sisi === "bawah" ? gridRows : 0;
  return Object.values(DENAH_GABUNGAN).some(
    (p) => p.col === asal.col + dcol && p.row === asal.row + drow,
  );
}

export function bangunPetaDunia(aktif: RoleId): PetaDunia {
  const { gridCols, gridRows } = CANVAS_BALANCE;
  const pusat = DENAH_GABUNGAN[aktif];
  const ruang: RuangDunia[] = (Object.keys(DENAH_GABUNGAN) as RoleId[]).map((role) => ({
    role,
    layout: getRoleRoomLayout(role),
    ox: DENAH_GABUNGAN[role].col - pusat.col,
    oy: DENAH_GABUNGAN[role].row - pusat.row,
    aktif: role === aktif,
  }));
  const col0 = Math.min(...ruang.map((r) => r.ox));
  const row0 = Math.min(...ruang.map((r) => r.oy));
  const cols = Math.max(...ruang.map((r) => r.ox)) + gridCols - col0;
  const rows = Math.max(...ruang.map((r) => r.oy)) + gridRows - row0;
  const walkable = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  for (const r of ruang) {
    const m = buildWalkableMatrix(r.layout);
    for (let y = 0; y < gridRows; y += 1) {
      for (let x = 0; x < gridCols; x += 1) {
        walkable[r.oy + y - row0]![r.ox + x - col0] = Boolean(m[y]?.[x]);
      }
    }
    for (const t of tilePintuRuang(r.role)) {
      walkable[r.oy + t.row - row0]![r.ox + t.col - col0] = true;
    }
  }
  return { aktif, ruang, col0, row0, cols, rows, walkable };
}

export function bisaDipijakDunia(peta: PetaDunia, col: number, row: number): boolean {
  return isWalkableTile(peta.walkable, col - peta.col0, row - peta.row0);
}

/** A* di peta gabungan; titik masuk/keluar dalam koordinat ruangan aktif. */
export function cariJalurDunia(
  peta: PetaDunia,
  dari: GridPoint,
  ke: GridPoint,
): GridPoint[] {
  return findPathAStar(
    peta.walkable,
    { col: dari.col - peta.col0, row: dari.row - peta.row0 },
    { col: ke.col - peta.col0, row: ke.row - peta.row0 },
  ).map((p) => ({ col: p.col + peta.col0, row: p.row + peta.row0 }));
}

/** Ruangan yang memuat tile (koordinat ruangan aktif), atau null di luar denah. */
export function ruangDiTile(peta: PetaDunia, col: number, row: number): RuangDunia | null {
  const { gridCols, gridRows } = CANVAS_BALANCE;
  for (const r of peta.ruang) {
    if (col >= r.ox && col < r.ox + gridCols && row >= r.oy && row < r.oy + gridRows) {
      return r;
    }
  }
  return null;
}

/** Salinan stasiun ruangan lain dengan koordinat digeser ke ruangan aktif. */
export function geserStasiun(st: RoomStation, r: RuangDunia): RoomStation {
  return {
    ...st,
    col: st.col + r.ox,
    row: st.row + r.oy,
    interactTile: { col: st.interactTile.col + r.ox, row: st.interactTile.row + r.oy },
  };
}

export type HasilAkses =
  | { boleh: true; stasiunSendiri: RoomStation }
  | { boleh: false; pemilik: RoleId };

/**
 * Aturan pemilik game: stasiun di ruangan unit lain hanya bisa dipakai bila sesuai tupoksi
 * unit yang sedang dimainkan (unit ini punya stasiun sejenis) DAN memang ada yang perlu
 * diambil untuk tugas saat ini. Pantri (makan/minum), perpustakaan, dan Lab Racik termasuk
 * kebutuhan tetap bila unit ini memilikinya. Selain itu ditolak dengan notifikasi.
 */
export function periksaAksesStasiun(
  st: RoomStation,
  pemilik: RoleId,
  layoutAktif: RoleRoomLayout,
  targetAktif: readonly string[],
): HasilAkses {
  const sendiri = layoutAktif.stations.find((s) => s.labelKey === st.labelKey);
  if (!sendiri) return { boleh: false, pemilik };
  if (sendiri.labelKey === "pantry" || sendiri.kind === "library" || sendiri.kind === "lab") {
    return { boleh: true, stasiunSendiri: sendiri };
  }
  if (targetAktif.includes(sendiri.id)) return { boleh: true, stasiunSendiri: sendiri };
  return { boleh: false, pemilik };
}
