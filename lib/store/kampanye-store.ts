"use client";

/**
 * Status kampanye "7 Hari di Apotek" di klien.
 * - Tamu: kampanye hanya hidup di memori tab (bisa main beruntun, tidak bisa disimpan).
 * - Akun: simpan manual dari HP / rekap, atau simpan otomatis tiap hari lulus bila dinyalakan.
 * Dipisah dari `game-store` agar store utama tidak makin gemuk; `game-store` memanggil
 * `akunMasuk()` / `akunKeluar()` saat status akun berubah.
 */
import { create } from "zustand";
import type { DifficultyId, RoleId } from "@/lib/game/balance";
import {
  aturanHari,
  type AturanHariKampanye,
  catatHasilHari,
  hariBerjalan,
  kampanyeBaru,
  type NomorHari,
  normalisasiKampanye,
  type SimpananKampanye,
} from "@/lib/game/kampanye";
import { muatKampanyeAkun, simpanKampanyeAkun } from "@/lib/auth/klien";

export type ModeMain = "bebas" | "kampanye";
export type StatusSimpan = "diam" | "menyimpan" | "tersimpan" | "gagal";

/** Hasil hari terakhir untuk ditampilkan di rekap shift. */
export interface HasilHariTerakhir {
  hari: NomorHari;
  lulus: boolean;
  tamat: boolean;
  disimpanOtomatis: boolean;
}

export interface KampanyeState {
  modeMain: ModeMain;
  kampanye: SimpananKampanye | null;
  /** Akun sedang masuk (diset oleh game-store). Simpan hanya boleh bila true. */
  akunMasuk: boolean;
  autoSimpan: boolean;
  idPemain: string | null;
  statusSimpan: StatusSimpan;
  terakhirDisimpan: string | null;
  /** Ada hari lulus yang belum tersimpan di server. */
  belumDisimpan: boolean;
  hasilTerakhir: HasilHariTerakhir | null;

  setModeMain: (mode: ModeMain) => void;
  mulaiKampanyeBaru: (tingkatDasar: DifficultyId) => void;
  /** Aturan hari berjalan untuk engine; null bila bukan mode kampanye atau sudah tamat. */
  aturanHariIni: () => AturanHariKampanye | null;
  catatHari: (hasil: { role: RoleId; skor: number; bintang: 0 | 1 | 2 | 3; akhirDini: boolean }) => void;
  simpanSekarang: () => Promise<boolean>;
  setAutoSimpan: (nyala: boolean) => Promise<boolean>;
  sinkronAkunMasuk: () => Promise<void>;
  akunKeluar: () => void;
  /** Simpanan akun sedang dimuat dari server (tombol Lanjutkan Game menunggu). */
  memuatSimpanan: boolean;
  /**
   * Simpanan lama yang disisihkan saat pemain memilih Game Baru di dashboard. Baru benar-benar
   * diganti ketika kampanye baru dimulai; sebelum itu pemain masih bisa kembali dan memuatnya.
   */
  simpananDisisihkan: SimpananKampanye | null;
  /** Dashboard: lanjutkan simpanan kampanye (Load game). */
  muatGame: () => void;
  /** Dashboard: siapkan kampanye baru tanpa langsung menghapus simpanan lama (New game). */
  siapkanGameBaru: () => void;
}

/** Pilih simpanan yang progresnya lebih jauh; seri → server (sumber kebenaran). */
function pilihSimpanan(lokal: SimpananKampanye | null, server: SimpananKampanye | null) {
  if (!lokal) return { pilih: server, dariLokal: false };
  if (!server) return { pilih: lokal, dariLokal: true };
  return lokal.riwayat.length > server.riwayat.length
    ? { pilih: lokal, dariLokal: true }
    : { pilih: server, dariLokal: false };
}

export const useKampanyeStore = create<KampanyeState>((set, get) => ({
  modeMain: "bebas",
  kampanye: null,
  akunMasuk: false,
  autoSimpan: false,
  idPemain: null,
  statusSimpan: "diam",
  terakhirDisimpan: null,
  belumDisimpan: false,
  hasilTerakhir: null,
  memuatSimpanan: false,
  simpananDisisihkan: null,

  setModeMain: (modeMain) => set({ modeMain }),

  mulaiKampanyeBaru: (tingkatDasar) => {
    set({
      kampanye: kampanyeBaru(tingkatDasar),
      modeMain: "kampanye",
      belumDisimpan: true,
      hasilTerakhir: null,
      simpananDisisihkan: null,
    });
    const s = get();
    if (s.akunMasuk && s.autoSimpan) void s.simpanSekarang();
  },

  aturanHariIni: () => {
    const { modeMain, kampanye } = get();
    if (modeMain !== "kampanye" || !kampanye) return null;
    const hari = hariBerjalan(kampanye);
    return hari ? aturanHari(kampanye.tingkatDasar, hari) : null;
  },

  catatHari: (hasil) => {
    const { kampanye } = get();
    if (!kampanye) return;
    const { simpanan, lulus, hari } = catatHasilHari(kampanye, hasil);
    if (hari === null) return;
    const tamat = hariBerjalan(simpanan) === null;
    const s = get();
    const otomatis = lulus && s.akunMasuk && s.autoSimpan;
    set({
      kampanye: simpanan,
      belumDisimpan: s.belumDisimpan || lulus,
      hasilTerakhir: { hari, lulus, tamat, disimpanOtomatis: otomatis },
    });
    if (otomatis) void get().simpanSekarang();
  },

  simpanSekarang: async () => {
    const s = get();
    if (!s.akunMasuk) return false;
    set({ statusSimpan: "menyimpan" });
    // Simpanan yang disisihkan "Game Baru" tetap dipakai sampai kampanye baru benar-benar dimulai.
    const r = await simpanKampanyeAkun(s.kampanye ?? s.simpananDisisihkan, s.autoSimpan);
    if (!r) {
      set({ statusSimpan: "gagal" });
      return false;
    }
    set({
      statusSimpan: "tersimpan",
      belumDisimpan: false,
      terakhirDisimpan: r.diperbarui,
      idPemain: r.idPemain ?? get().idPemain,
    });
    return true;
  },

  setAutoSimpan: async (nyala) => {
    const s = get();
    if (!s.akunMasuk) return false;
    const lama = s.autoSimpan;
    set({ autoSimpan: nyala });
    // Menyalakan otomatis langsung menyimpan kondisi sekarang; mematikan hanya menyimpan preferensi.
    const ok = await get().simpanSekarang();
    if (!ok) set({ autoSimpan: lama });
    return ok;
  },

  sinkronAkunMasuk: async () => {
    set({ akunMasuk: true, memuatSimpanan: true });
    const r = await muatKampanyeAkun().finally(() => set({ memuatSimpanan: false }));
    if (!r) return;
    const server = normalisasiKampanye(r.kampanye);
    const { pilih, dariLokal } = pilihSimpanan(get().kampanye, server);
    set({
      kampanye: pilih,
      autoSimpan: r.autoSimpan,
      idPemain: r.idPemain,
      terakhirDisimpan: r.diperbarui,
      belumDisimpan: dariLokal,
      statusSimpan: "diam",
      modeMain: pilih && hariBerjalan(pilih) !== null ? "kampanye" : get().modeMain,
    });
    if (dariLokal && r.autoSimpan) void get().simpanSekarang();
  },

  akunKeluar: () =>
    set({
      akunMasuk: false,
      kampanye: null,
      autoSimpan: false,
      idPemain: null,
      statusSimpan: "diam",
      terakhirDisimpan: null,
      belumDisimpan: false,
      hasilTerakhir: null,
      modeMain: "bebas",
      memuatSimpanan: false,
      simpananDisisihkan: null,
    }),

  muatGame: () => {
    const s = get();
    const simpanan = s.kampanye ?? s.simpananDisisihkan;
    if (!simpanan) return;
    set({ kampanye: simpanan, simpananDisisihkan: null, modeMain: "kampanye", hasilTerakhir: null });
  },

  siapkanGameBaru: () => {
    const s = get();
    set({
      kampanye: null,
      simpananDisisihkan: s.kampanye ?? s.simpananDisisihkan,
      modeMain: "kampanye",
      hasilTerakhir: null,
    });
  },
}));
