/**
 * Data resep Lab Racik OmepraZone.
 *
 * Ini untuk tujuan edukasi, bukan nasihat medis.
 *
 * Semua takaran memakai satuan permainan "bagian" (parts), BUKAN dosis klinis.
 * Resep dipilih yang sederhana dan aman (sirup gula, salep, losion, larutan garam),
 * tanpa obat keras atau obat yang diawasi. Nama sediaan & bahan memakai istilah
 * farmasi dalam Bahasa Inggris; teks penjelasan untuk pemain ada di `lib/teks.ts` (bagian `lab`).
 */

import type { DifficultyId } from "./balance";
import { LAB_BALANCE } from "./balance";

export type BentukSediaan =
  | "powder"
  | "ointment"
  | "cream"
  | "syrup"
  | "solution"
  | "lotion";

export type WadahSediaan = "botol" | "pot" | "sachet";

export type LangkahRacikId = "ambil" | "takar" | "campur" | "kemas";

export type PeringatanId =
  | "pemakaian_luar"
  | "hindari_mata"
  | "diabetes"
  | "bukan_injeksi"
  | "iritasi"
  | "jangan_dihirup"
  | "larutkan_air_matang";

export type PencapaianResepId =
  | "lab_pemula"
  | "penjawab_10"
  | "racik_perdana"
  | "tiga_bintang"
  | "racik_5"
  | "tanpa_walkout"
  | "tiga_bintang_3"
  | "racik_sulit";

export const BAHAN_RACIK = {
  purified_water: "Purified Water",
  sucrose: "Sucrose",
  glucose: "Glucose",
  sodium_chloride: "Sodium Chloride",
  potassium_chloride: "Potassium Chloride",
  sodium_citrate: "Sodium Citrate",
  sodium_bicarbonate: "Sodium Bicarbonate",
  calamine: "Calamine",
  zinc_oxide: "Zinc Oxide",
  zinc_sulfate: "Zinc Sulfate",
  glycerin: "Glycerin",
  propylene_glycol: "Propylene Glycol",
  white_soft_paraffin: "White Soft Paraffin",
  liquid_paraffin: "Liquid Paraffin",
  talc: "Purified Talc",
  starch: "Maize Starch",
  calcium_carbonate: "Calcium Carbonate",
  emulsifying_ointment: "Emulsifying Ointment",
  emulsifying_wax: "Emulsifying Wax",
} as const;

export type BahanId = keyof typeof BAHAN_RACIK;

export interface BahanResep {
  id: BahanId;
  /** Target takaran dalam "bagian". */
  target: number;
  /** Selisih maksimum yang masih dianggap tepat (bagian). */
  toleransi: number;
}

export interface Resep {
  id: string;
  /** Nama sediaan (Bahasa Inggris, istilah farmasi). */
  nama: string;
  bentuk: BentukSediaan;
  /** Bahan sesuai URUTAN memasukkan yang benar. */
  bahan: readonly BahanResep[];
  /** Bahan bernama mirip yang ikut dipajang di rak lab sebagai jebakan. */
  jebakan: readonly BahanId[];
  langkah: readonly LangkahRacikId[];
  peringatan: readonly PeringatanId[];
  /** Pencapaian yang membuka resep ini di buku resep saku. */
  achievementId: PencapaianResepId;
  kesulitan: 1 | 2 | 3;
}

const LANGKAH_STANDAR: readonly LangkahRacikId[] = [
  "ambil",
  "takar",
  "campur",
  "kemas",
];

export const RESEP: readonly Resep[] = [
  {
    id: "simple_syrup",
    nama: "Simple Syrup",
    bentuk: "syrup",
    bahan: [
      { id: "sucrose", target: 6, toleransi: 0.5 },
      { id: "purified_water", target: 4, toleransi: 0.5 },
    ],
    jebakan: ["glucose", "sodium_citrate"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["diabetes"],
    achievementId: "lab_pemula",
    kesulitan: 1,
  },
  {
    id: "normal_saline",
    nama: "Normal Saline (Practice Rinse)",
    bentuk: "solution",
    bahan: [
      { id: "purified_water", target: 8, toleransi: 0.5 },
      { id: "sodium_chloride", target: 1, toleransi: 0.5 },
    ],
    jebakan: ["potassium_chloride", "sodium_citrate"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["bukan_injeksi"],
    achievementId: "penjawab_10",
    kesulitan: 1,
  },
  {
    id: "glycerin_emollient",
    nama: "Glycerin Emollient",
    bentuk: "ointment",
    bahan: [
      { id: "white_soft_paraffin", target: 4, toleransi: 0.5 },
      { id: "liquid_paraffin", target: 2, toleransi: 0.5 },
      { id: "glycerin", target: 1, toleransi: 0.5 },
    ],
    jebakan: ["propylene_glycol", "emulsifying_wax"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["pemakaian_luar"],
    achievementId: "racik_perdana",
    kesulitan: 1,
  },
  {
    id: "calamine_lotion",
    nama: "Calamine Lotion",
    bentuk: "lotion",
    bahan: [
      { id: "calamine", target: 3, toleransi: 0.5 },
      { id: "zinc_oxide", target: 1, toleransi: 0.5 },
      { id: "glycerin", target: 1, toleransi: 0.5 },
      { id: "purified_water", target: 5, toleransi: 0.5 },
    ],
    jebakan: ["zinc_sulfate", "propylene_glycol"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["pemakaian_luar", "hindari_mata"],
    achievementId: "tiga_bintang",
    kesulitan: 2,
  },
  {
    id: "zinc_oxide_ointment",
    nama: "Zinc Oxide Ointment",
    bentuk: "ointment",
    bahan: [
      { id: "zinc_oxide", target: 2, toleransi: 0.5 },
      { id: "white_soft_paraffin", target: 8, toleransi: 0.5 },
    ],
    jebakan: ["zinc_sulfate", "liquid_paraffin"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["pemakaian_luar", "iritasi"],
    achievementId: "racik_5",
    kesulitan: 2,
  },
  {
    id: "oral_rehydration_salts",
    nama: "Oral Rehydration Salts",
    bentuk: "powder",
    bahan: [
      { id: "glucose", target: 4, toleransi: 0.5 },
      { id: "sodium_chloride", target: 2, toleransi: 0.5 },
      { id: "sodium_citrate", target: 1.5, toleransi: 0.5 },
      { id: "potassium_chloride", target: 1, toleransi: 0.5 },
    ],
    jebakan: ["sucrose", "sodium_bicarbonate"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["larutkan_air_matang"],
    achievementId: "tanpa_walkout",
    kesulitan: 2,
  },
  {
    id: "talc_dusting_powder",
    nama: "Talc Dusting Powder",
    bentuk: "powder",
    bahan: [
      { id: "talc", target: 6, toleransi: 0.5 },
      { id: "zinc_oxide", target: 2, toleransi: 0.5 },
      { id: "starch", target: 2, toleransi: 0.5 },
    ],
    jebakan: ["calcium_carbonate", "zinc_sulfate"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["pemakaian_luar", "jangan_dihirup"],
    achievementId: "tiga_bintang_3",
    kesulitan: 3,
  },
  {
    id: "aqueous_cream",
    nama: "Aqueous Cream",
    bentuk: "cream",
    bahan: [
      { id: "emulsifying_ointment", target: 3, toleransi: 0.5 },
      { id: "purified_water", target: 7, toleransi: 0.5 },
    ],
    jebakan: ["emulsifying_wax", "liquid_paraffin"],
    langkah: LANGKAH_STANDAR,
    peringatan: ["pemakaian_luar", "iritasi"],
    achievementId: "racik_sulit",
    kesulitan: 3,
  },
];

export type ResepId = (typeof RESEP)[number]["id"];

const RESEP_PER_ID = new Map(RESEP.map((r) => [r.id, r] as const));

export const RESEP_IDS: readonly string[] = RESEP.map((r) => r.id);

export function ambilResep(id: string): Resep | undefined {
  return RESEP_PER_ID.get(id);
}

export function apakahResepValid(id: unknown): id is string {
  return typeof id === "string" && RESEP_PER_ID.has(id);
}

/** Wadah yang benar untuk tiap bentuk sediaan. */
export const WADAH_BENTUK: Record<BentukSediaan, WadahSediaan> = {
  powder: "sachet",
  ointment: "pot",
  cream: "pot",
  syrup: "botol",
  solution: "botol",
  lotion: "botol",
};

export function namaBahan(id: BahanId): string {
  return BAHAN_RACIK[id];
}

/** Resep yang boleh muncul sebagai pesanan pada tingkat kesulitan tertentu. */
export function resepUntukKesulitan(
  difficulty: DifficultyId,
  maksKesulitan: 1 | 2 | 3 = LAB_BALANCE.kesulitanResepMaks[difficulty],
): readonly Resep[] {
  return RESEP.filter((r) => r.kesulitan <= maksKesulitan);
}

export function pilihResepAcak(
  difficulty: DifficultyId,
  acak: () => number = Math.random,
  maksKesulitan?: 1 | 2 | 3,
): Resep {
  const kandidat = resepUntukKesulitan(difficulty, maksKesulitan);
  const idx = Math.min(kandidat.length - 1, Math.floor(acak() * kandidat.length));
  return kandidat[idx] ?? RESEP[0]!;
}
