import type { PixelIconName } from "@/components/ui/PixelUI";
import type { Dictionary } from "@/lib/i18n";

/**
 * Data halaman buku "Cara Main". Isi teks ada di `dict.panduan.halaman[...]` (lib/teks.ts);
 * file ini hanya menyusun urutan halaman, bab (penanda), ikon, dan ilustrasi dari aset pemilik.
 * Materi mengikuti urutan langkah tutorial (`lib/game/tutorial.ts`).
 */

export type KunciHalamanPanduan = keyof Dictionary["panduan"]["halaman"];
export type KunciBabPanduan = keyof Dictionary["panduan"]["bab"];

export type IlustrasiPanduan =
  | "karakter"
  | "lasa"
  | "kilau"
  | "pemandu";

export interface HalamanPanduan {
  id: KunciHalamanPanduan;
  bab: KunciBabPanduan;
  jenis: "sampul" | "isi" | "akhir";
  ikon: PixelIconName;
  /** Ikon per baris (indeks sejajar dengan `dict.panduan.halaman[id].baris`). */
  ikonBaris?: readonly PixelIconName[];
  ilustrasi?: IlustrasiPanduan;
}

export const HALAMAN_PANDUAN: readonly HalamanPanduan[] = [
  { id: "sampul", bab: "isi", jenis: "sampul", ikon: "book" },
  {
    id: "tujuan",
    bab: "dasar",
    jenis: "isi",
    ikon: "star-full",
    ikonBaris: ["check", "clock", "tenaga", "uang"],
    ilustrasi: "karakter",
  },
  { id: "kontrol", bab: "dasar", jenis: "isi", ikon: "gear" },
  {
    id: "hud",
    bab: "dasar",
    jenis: "isi",
    ikon: "tenaga",
    ikonBaris: ["tenaga", "stamina", "moral", "uang", "kacau"],
  },
  {
    id: "selesaiDini",
    bab: "dasar",
    jenis: "isi",
    ikon: "alert",
    ikonBaris: ["tenaga", "moral", "kacau"],
  },
  {
    id: "alurKasir",
    bab: "kasir",
    jenis: "isi",
    ikon: "rx",
    ikonBaris: ["clock", "rx", "pill", "box", "moral"],
  },
  {
    id: "lasa",
    bab: "kasir",
    jenis: "isi",
    ikon: "pill",
    ilustrasi: "lasa",
  },
  {
    id: "pertanyaan",
    bab: "kasir",
    jenis: "isi",
    ikon: "moral",
    ikonBaris: ["moral", "phone", "clock"],
  },
  {
    id: "peranLain",
    bab: "lanjutan",
    jenis: "isi",
    ikon: "trolley",
    ikonBaris: ["box", "trolley", "car", "ppe"],
  },
  {
    id: "labRacik",
    bab: "lanjutan",
    jenis: "isi",
    ikon: "book",
    ikonBaris: ["box", "check", "rotate", "star-full", "book"],
  },
  {
    id: "skor",
    bab: "lanjutan",
    jenis: "isi",
    ikon: "trophy",
    ikonBaris: ["star-full", "medal", "trophy"],
  },
  {
    id: "petunjukVisual",
    bab: "lanjutan",
    jenis: "isi",
    ikon: "star-full",
    ilustrasi: "kilau",
  },
  {
    id: "akhir",
    bab: "tutorial",
    jenis: "akhir",
    ikon: "play",
    ilustrasi: "pemandu",
  },
];

export const URUTAN_BAB_PANDUAN: readonly KunciBabPanduan[] = [
  "isi",
  "dasar",
  "kasir",
  "lanjutan",
  "tutorial",
];

/** Pasangan obat LASA untuk ilustrasi (id obat di `lib/game/drugs.ts`). */
export const CONTOH_LASA_PANDUAN: readonly (readonly [string, string])[] = [
  ["amlodipine_5", "amiloride_5"],
  ["metformin_500", "metronidazole_500"],
  ["cetirizine_10", "sertraline_50"],
];

export function halamanPertamaBab(bab: KunciBabPanduan): number {
  const idx = HALAMAN_PANDUAN.findIndex((h) => h.bab === bab);
  return idx < 0 ? 0 : idx;
}
