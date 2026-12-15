/**
 * Progres buku resep: pencapaian yang membuka resep di buku resep saku.
 * Tamu menyimpan di localStorage; akun yang masuk disinkronkan ke tabel `player_progress`
 * lewat API server (server memvalidasi id pencapaian & resep terhadap daftar resmi).
 */

import { type DifficultyId, LAB_BALANCE } from "./balance";
import { type PencapaianResepId, RESEP } from "./recipes";

export const PENCAPAIAN_RESEP_IDS: readonly PencapaianResepId[] = [
  "lab_pemula",
  "penjawab_10",
  "racik_perdana",
  "tiga_bintang",
  "racik_5",
  "tanpa_walkout",
  "tiga_bintang_3",
  "racik_sulit",
];

export const KUNCI_PROGRES_RESEP = "omz_resep_v1";

export interface ProgresResep {
  versi: 1;
  pencapaian: readonly PencapaianResepId[];
  jawabanBenarTotal: number;
  racikanTotal: number;
  tigaBintangTotal: number;
}

export interface KonteksShiftResep {
  difficulty: DifficultyId;
  servedShift: number;
  mistakesShift: number;
  walkoutsShift: number;
}

export type PeristiwaResep =
  | { jenis: "dilayani" }
  | { jenis: "jawaban"; benar: boolean }
  | { jenis: "racik"; bintang: 1 | 2 | 3 };

export function progresKosong(): ProgresResep {
  return {
    versi: 1,
    pencapaian: [],
    jawabanBenarTotal: 0,
    racikanTotal: 0,
    tigaBintangTotal: 0,
  };
}

function hitungAman(x: unknown): number {
  if (typeof x !== "number" || !Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(1_000_000, Math.floor(x)));
}

export function apakahPencapaianValid(x: unknown): x is PencapaianResepId {
  return (
    typeof x === "string" &&
    (PENCAPAIAN_RESEP_IDS as readonly string[]).includes(x)
  );
}

/** Saring data dari penyimpanan/jaringan: id tak dikenal dibuang, angka dijepit. */
export function normalisasiProgres(x: unknown): ProgresResep {
  if (!x || typeof x !== "object") return progresKosong();
  const o = x as Record<string, unknown>;
  const daftar = Array.isArray(o.pencapaian) ? o.pencapaian : [];
  return {
    versi: 1,
    pencapaian: PENCAPAIAN_RESEP_IDS.filter((id) => daftar.includes(id)),
    jawabanBenarTotal: hitungAman(o.jawabanBenarTotal),
    racikanTotal: hitungAman(o.racikanTotal),
    tigaBintangTotal: hitungAman(o.tigaBintangTotal),
  };
}

/** Gabungkan dua progres (mis. progres tamu dengan progres akun): gabungan pencapaian, hitungan terbesar. */
export function gabungProgres(a: ProgresResep, b: ProgresResep): ProgresResep {
  const set = new Set([...a.pencapaian, ...b.pencapaian]);
  return {
    versi: 1,
    pencapaian: PENCAPAIAN_RESEP_IDS.filter((id) => set.has(id)),
    jawabanBenarTotal: Math.max(a.jawabanBenarTotal, b.jawabanBenarTotal),
    racikanTotal: Math.max(a.racikanTotal, b.racikanTotal),
    tigaBintangTotal: Math.max(a.tigaBintangTotal, b.tigaBintangTotal),
  };
}

export function resepTerbuka(progres: ProgresResep): readonly string[] {
  const set = new Set(progres.pencapaian);
  return RESEP.filter((r) => set.has(r.achievementId)).map((r) => r.id);
}

/** Satu baris daftar Buku Resep di HP. */
export interface EntriResepHp {
  resep: (typeof RESEP)[number];
  /** Takaran boleh dibaca: resep sudah terbuka lewat pencapaian, atau sedang jadi tugas. */
  terbuka: boolean;
  /** Resep pesanan racikan yang sedang dikerjakan. */
  tugas: boolean;
}

/**
 * Susun daftar Buku Resep di HP secara bertahap: resep tugas aktif paling atas
 * (selalu terbaca agar pemain tidak buntu), lalu resep yang sudah terbuka,
 * lalu resep terkunci. Urutan di dalam tiap kelompok mengikuti daftar resmi.
 */
export function susunResepHp(opsi: {
  terbuka: readonly string[];
  tugasId: string | null;
  cocok?: (resep: (typeof RESEP)[number], terbuka: boolean) => boolean;
}): EntriResepHp[] {
  const set = new Set(opsi.terbuka);
  const entri = RESEP.map((resep) => {
    const tugas = resep.id === opsi.tugasId;
    return { resep, tugas, terbuka: tugas || set.has(resep.id) };
  }).filter((e) => (opsi.cocok ? opsi.cocok(e.resep, e.terbuka) : true));
  const peringkat = (e: EntriResepHp) => (e.tugas ? 0 : e.terbuka ? 1 : 2);
  return entri
    .map((e, i) => ({ e, i }))
    .sort((a, b) => peringkat(a.e) - peringkat(b.e) || a.i - b.i)
    .map(({ e }) => e);
}

export function resepTerbukaUntuk(
  pencapaianId: PencapaianResepId,
): readonly string[] {
  return RESEP.filter((r) => r.achievementId === pencapaianId).map((r) => r.id);
}

/**
 * Catat satu peristiwa permainan lalu periksa pencapaian.
 * Mengembalikan progres baru dan pencapaian yang baru terbuka (urut sesuai daftar resmi).
 */
export function catatPeristiwaResep(
  progres: ProgresResep,
  peristiwa: PeristiwaResep,
  konteks: KonteksShiftResep,
): { progres: ProgresResep; baru: PencapaianResepId[] } {
  const syarat = LAB_BALANCE.pencapaian;
  let { jawabanBenarTotal, racikanTotal, tigaBintangTotal } = progres;

  if (peristiwa.jenis === "jawaban" && peristiwa.benar) jawabanBenarTotal += 1;
  if (peristiwa.jenis === "racik") {
    racikanTotal += 1;
    if (peristiwa.bintang === 3) tigaBintangTotal += 1;
  }

  const sudah = new Set(progres.pencapaian);
  const layak = (id: PencapaianResepId): boolean => {
    switch (id) {
      case "lab_pemula":
        return (
          konteks.servedShift >= syarat.pasienTanpaSalahSatuShift &&
          konteks.mistakesShift === 0
        );
      case "penjawab_10":
        return jawabanBenarTotal >= syarat.jawabanBenarTotal;
      case "racik_perdana":
        return racikanTotal >= 1;
      case "tiga_bintang":
        return tigaBintangTotal >= 1;
      case "racik_5":
        return racikanTotal >= syarat.racikanTotal;
      case "tanpa_walkout":
        return (
          konteks.servedShift >= syarat.pasienTanpaWalkoutSatuShift &&
          konteks.walkoutsShift === 0
        );
      case "tiga_bintang_3":
        return tigaBintangTotal >= syarat.tigaBintangTotal;
      case "racik_sulit":
        return (
          peristiwa.jenis === "racik" &&
          konteks.difficulty === "sulit" &&
          peristiwa.bintang >= syarat.bintangMinRacikSulit
        );
      default:
        return false;
    }
  };

  const baru: PencapaianResepId[] = [];
  for (const id of PENCAPAIAN_RESEP_IDS) {
    if (!sudah.has(id) && layak(id)) {
      sudah.add(id);
      baru.push(id);
    }
  }

  return {
    progres: {
      versi: 1,
      pencapaian: PENCAPAIAN_RESEP_IDS.filter((id) => sudah.has(id)),
      jawabanBenarTotal,
      racikanTotal,
      tigaBintangTotal,
    },
    baru,
  };
}

export function muatProgresLokal(): ProgresResep {
  if (typeof window === "undefined") return progresKosong();
  try {
    const mentah = window.localStorage.getItem(KUNCI_PROGRES_RESEP);
    return mentah ? normalisasiProgres(JSON.parse(mentah)) : progresKosong();
  } catch {
    return progresKosong();
  }
}

export function simpanProgresLokal(progres: ProgresResep): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_PROGRES_RESEP, JSON.stringify(progres));
  } catch {
    // localStorage bisa diblokir (mode privat); progres tetap berlaku untuk sesi ini
  }
}
