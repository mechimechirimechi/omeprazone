/**
 * Mesin status murni mini-game Lab Racik (tanpa React, tanpa DOM) supaya mudah diuji.
 * Empat tahap: ambil bahan dari rak → takar → campur → kemas & beri etiket.
 *
 * Ini untuk tujuan edukasi, bukan nasihat medis.
 */

import { type DifficultyId, LAB_BALANCE } from "./balance";
import {
  ambilResep,
  type BahanId,
  RESEP,
  type Resep,
  WADAH_BENTUK,
  type WadahSediaan,
} from "./recipes";

export type TahapRacik = "ambil" | "takar" | "campur" | "kemas" | "selesai";

export type PesanRacik =
  | { jenis: "salah_ambil"; bahan: BahanId }
  | { jenis: "sudah_diambil"; bahan: BahanId }
  | { jenis: "takaran_kosong" }
  | { jenis: "salah_wadah" }
  | { jenis: "salah_etiket" };

export interface StateRacik {
  resepId: string;
  /** Kelipatan batch (1 = biasa, 2–3 = racikan grosir Ruang Packing). */
  kali: number;
  tahap: TahapRacik;
  /** Isi rak lab (bahan resep + jebakan bernama mirip), sudah diacak. */
  rak: readonly BahanId[];
  /** Bahan resep yang sudah diambil, sesuai urutan pengambilan. */
  diambil: readonly BahanId[];
  /** Bahan jebakan yang sempat diambil lalu dikembalikan. */
  ditolak: readonly BahanId[];
  salahAmbil: number;
  urutanTepat: boolean;
  takaran: Readonly<Record<string, number>>;
  indeksTakar: number;
  /** Homogenitas campuran 0..1. */
  homogen: number;
  wadah: WadahSediaan | null;
  etiket: string | null;
  opsiEtiket: readonly string[];
  salahKemas: number;
  pesan: PesanRacik | null;
}

export type AksiRacik =
  | { type: "ambil"; bahan: BahanId }
  | { type: "takar_ubah"; delta: number }
  | { type: "takar_set"; nilai: number }
  | { type: "takar_konfirmasi" }
  | { type: "aduk"; tambah: number }
  | { type: "kemas_wadah"; wadah: WadahSediaan }
  | { type: "kemas_etiket"; resepId: string };

export interface RingkasanRacik {
  resepId: string;
  /** Kelipatan batch; diisi engine dari pesanan, bukan dipercaya dari UI. */
  kali?: number;
  takaran: Readonly<Record<string, number>>;
  salahAmbil: number;
  urutanTepat: boolean;
  salahKemas: number;
  detik: number;
}

export interface NilaiRacik {
  skor: number;
  bintang: 1 | 2 | 3;
  akurasi: number;
  semuaDalamToleransi: boolean;
}

function acakUrutan<T>(arr: readonly T[], acak: () => number): T[] {
  const hasil = [...arr];
  for (let i = hasil.length - 1; i > 0; i -= 1) {
    const j = Math.floor(acak() * (i + 1));
    const a = hasil[i] as T;
    hasil[i] = hasil[j] as T;
    hasil[j] = a;
  }
  return hasil;
}

function bulatkanLangkah(nilai: number): number {
  const langkah = LAB_BALANCE.takar.langkah;
  return Math.round(nilai / langkah) * langkah;
}

export function batasTakar(target: number): number {
  return Math.max(1, Math.ceil(target * LAB_BALANCE.takar.faktorMaksSlider));
}

/** Kelipatan batch yang sah: bilangan bulat 1..kaliBatas; selain itu dianggap 1. */
export function kaliAman(kali: unknown): number {
  if (typeof kali !== "number" || !Number.isInteger(kali)) return 1;
  return Math.min(LAB_BALANCE.grosir.kaliBatas, Math.max(1, kali));
}

/** Target takaran sebuah bahan untuk batch berlipat `kali`. */
export function targetBahan(bahan: { target: number }, kali: number): number {
  return bahan.target * kaliAman(kali);
}

export function buatStateRacik(
  resepId: string,
  acak: () => number = Math.random,
  kali = 1,
): StateRacik {
  const resep = ambilResep(resepId) ?? RESEP[0]!;
  const rak = acakUrutan(
    [...resep.bahan.map((b) => b.id), ...resep.jebakan],
    acak,
  );
  const lain = acakUrutan(
    RESEP.filter((r) => r.id !== resep.id).map((r) => r.id),
    acak,
  ).slice(0, 2);
  const takaran: Record<string, number> = {};
  for (const b of resep.bahan) takaran[b.id] = 0;
  return {
    resepId: resep.id,
    kali: kaliAman(kali),
    tahap: "ambil",
    rak,
    diambil: [],
    ditolak: [],
    salahAmbil: 0,
    urutanTepat: true,
    takaran,
    indeksTakar: 0,
    homogen: 0,
    wadah: null,
    etiket: null,
    opsiEtiket: acakUrutan([resep.id, ...lain], acak),
    salahKemas: 0,
    pesan: null,
  };
}

function resepDari(state: StateRacik): Resep {
  return ambilResep(state.resepId) ?? RESEP[0]!;
}

export function bahanSedangDitakar(state: StateRacik) {
  return resepDari(state).bahan[state.indeksTakar] ?? null;
}

export function reduksiRacik(state: StateRacik, aksi: AksiRacik): StateRacik {
  const resep = resepDari(state);

  switch (aksi.type) {
    case "ambil": {
      if (state.tahap !== "ambil") return state;
      if (!state.rak.includes(aksi.bahan)) return state;
      if (state.ditolak.includes(aksi.bahan)) return state;
      const bagianResep = resep.bahan.some((b) => b.id === aksi.bahan);
      if (!bagianResep) {
        return {
          ...state,
          ditolak: [...state.ditolak, aksi.bahan],
          salahAmbil: state.salahAmbil + 1,
          pesan: { jenis: "salah_ambil", bahan: aksi.bahan },
        };
      }
      if (state.diambil.includes(aksi.bahan)) {
        return { ...state, pesan: { jenis: "sudah_diambil", bahan: aksi.bahan } };
      }
      const diharapkan = resep.bahan[state.diambil.length]?.id;
      const diambil = [...state.diambil, aksi.bahan];
      const lengkap = diambil.length >= resep.bahan.length;
      return {
        ...state,
        diambil,
        urutanTepat: state.urutanTepat && diharapkan === aksi.bahan,
        tahap: lengkap ? "takar" : "ambil",
        indeksTakar: 0,
        pesan: null,
      };
    }

    case "takar_ubah":
    case "takar_set": {
      if (state.tahap !== "takar") return state;
      const bahan = resep.bahan[state.indeksTakar];
      if (!bahan) return state;
      const sekarang = state.takaran[bahan.id] ?? 0;
      const mentah =
        aksi.type === "takar_ubah" ? sekarang + aksi.delta : aksi.nilai;
      if (!Number.isFinite(mentah)) return state;
      const nilai = Math.min(
        batasTakar(targetBahan(bahan, state.kali)),
        Math.max(0, bulatkanLangkah(mentah)),
      );
      return {
        ...state,
        takaran: { ...state.takaran, [bahan.id]: nilai },
        pesan: null,
      };
    }

    case "takar_konfirmasi": {
      if (state.tahap !== "takar") return state;
      const bahan = resep.bahan[state.indeksTakar];
      if (!bahan) return state;
      if ((state.takaran[bahan.id] ?? 0) <= 0) {
        return { ...state, pesan: { jenis: "takaran_kosong" } };
      }
      const berikut = state.indeksTakar + 1;
      return {
        ...state,
        indeksTakar: Math.min(berikut, resep.bahan.length - 1),
        tahap: berikut >= resep.bahan.length ? "campur" : "takar",
        pesan: null,
      };
    }

    case "aduk": {
      if (state.tahap !== "campur") return state;
      if (!Number.isFinite(aksi.tambah) || aksi.tambah <= 0) return state;
      const homogen = Math.min(1, state.homogen + aksi.tambah);
      return {
        ...state,
        homogen,
        tahap: homogen >= 1 ? "kemas" : "campur",
        pesan: null,
      };
    }

    case "kemas_wadah": {
      if (state.tahap !== "kemas" || state.wadah !== null) return state;
      if (aksi.wadah !== WADAH_BENTUK[resep.bentuk]) {
        return {
          ...state,
          salahKemas: state.salahKemas + 1,
          pesan: { jenis: "salah_wadah" },
        };
      }
      return selesaikanBilaLengkap({ ...state, wadah: aksi.wadah, pesan: null });
    }

    case "kemas_etiket": {
      if (state.tahap !== "kemas" || state.etiket !== null) return state;
      if (aksi.resepId !== resep.id) {
        return {
          ...state,
          salahKemas: state.salahKemas + 1,
          pesan: { jenis: "salah_etiket" },
        };
      }
      return selesaikanBilaLengkap({ ...state, etiket: aksi.resepId, pesan: null });
    }

    default:
      return state;
  }
}

function selesaikanBilaLengkap(state: StateRacik): StateRacik {
  if (state.wadah !== null && state.etiket !== null) {
    return { ...state, tahap: "selesai" };
  }
  return state;
}

export function buatRingkasan(state: StateRacik, detik: number): RingkasanRacik {
  return {
    resepId: state.resepId,
    kali: state.kali,
    takaran: state.takaran,
    salahAmbil: state.salahAmbil,
    urutanTepat: state.urutanTepat,
    salahKemas: state.salahKemas,
    detik,
  };
}

function angkaAman(x: unknown, min: number, max: number, cadangan: number): number {
  if (typeof x !== "number" || !Number.isFinite(x)) return cadangan;
  return Math.min(max, Math.max(min, x));
}

/**
 * Hitung bintang 1–3 dari ketepatan takaran, urutan, kesalahan ambil/kemas, dan waktu.
 * Masukan disaring ulang (angka tak wajar dijepit) karena datang dari lapisan UI.
 */
export function nilaiRacik(
  ringkasan: RingkasanRacik,
  difficulty: DifficultyId,
): NilaiRacik {
  const resep = ambilResep(ringkasan.resepId) ?? RESEP[0]!;
  const n = LAB_BALANCE.nilai;
  const kali = kaliAman(ringkasan.kali ?? 1);

  let totalSkorBahan = 0;
  let semuaDalamToleransi = true;
  for (const b of resep.bahan) {
    const target = targetBahan(b, kali);
    const nilai = angkaAman(ringkasan.takaran[b.id], 0, batasTakar(target), 0);
    const selisih = Math.abs(nilai - target);
    // Toleransi mutlak tidak ikut dikali: batch besar menuntut takaran lebih teliti
    if (selisih <= b.toleransi + 1e-9) {
      totalSkorBahan += 1;
    } else {
      semuaDalamToleransi = false;
      totalSkorBahan += Math.max(0, 1 - (selisih - b.toleransi) / target);
    }
  }
  const akurasi = resep.bahan.length > 0 ? totalSkorBahan / resep.bahan.length : 0;

  const salahAmbil = angkaAman(ringkasan.salahAmbil, 0, 20, 0);
  const salahKemas = angkaAman(ringkasan.salahKemas, 0, 20, 0);
  const detik = angkaAman(ringkasan.detik, 0, 3600, 0);
  const target =
    LAB_BALANCE.targetDetik[difficulty] *
    (1 + (kali - 1) * LAB_BALANCE.grosir.tambahWaktuPerKali);
  const lewat = Math.max(0, Math.min(1, (detik - target) / target));

  const skor = Math.max(
    0,
    Math.min(
      1,
      akurasi -
        salahAmbil * n.penaltiSalahAmbil -
        salahKemas * n.penaltiSalahKemas -
        (ringkasan.urutanTepat === true ? 0 : n.penaltiUrutan) -
        lewat * n.penaltiWaktuMaks,
    ),
  );

  let bintang: 1 | 2 | 3 = 1;
  if (skor >= n.ambangTigaBintang && semuaDalamToleransi) bintang = 3;
  else if (skor >= n.ambangDuaBintang) bintang = 2;

  return { skor, bintang, akurasi, semuaDalamToleransi };
}
