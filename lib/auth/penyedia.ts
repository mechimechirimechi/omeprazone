/**
 * Abstraksi penyedia akun & batas laju (khusus server).
 * Produksi: Supabase Auth + tabel Supabase (lihat `supabase/migrations/0002_auth_progress.sql`).
 * Tes/e2e lokal tanpa Supabase: penyedia memori (hanya bila `E2E_ALLOW=1` atau di Vitest), TIDAK PERNAH di produksi.
 */
import type { ProgresResep } from "@/lib/game/resep-progress";

export interface SesiToken {
  akses: string;
  segar: string;
  /** Detik sampai token akses berakhir. */
  aksesBerlakuDetik: number;
  userId: string;
}

export type HasilDaftar =
  | { ok: true; userId: string }
  | { ok: false; alasan: "username_dipakai" | "gagal" };

export interface PenyediaAuth {
  readonly nama: "supabase" | "memori";
  daftar(username: string, password: string): Promise<HasilDaftar>;
  /** null untuk username tak dikenal ATAU password salah (sengaja tidak dibedakan). */
  masuk(username: string, password: string): Promise<SesiToken | null>;
  pengguna(akses: string): Promise<{ userId: string } | null>;
  segarkan(segar: string): Promise<SesiToken | null>;
  /** Cabut sesi ini (`lokal`) atau semua sesi pengguna (`global`). */
  keluar(akses: string, cakupan: "lokal" | "global"): Promise<void>;
  gantiPassword(userId: string, passwordBaru: string): Promise<boolean>;
  usernameDari(userId: string): Promise<string | null>;
  muatProgres(userId: string): Promise<unknown | null>;
  simpanProgres(userId: string, progres: ProgresResep, resepTerbuka: readonly string[]): Promise<boolean>;
}

export interface PenyimpanBatasLaju {
  /**
   * Catat (bila `tambah`) dan periksa kunci. Mengembalikan detik tunggu (0 = boleh).
   * Melempar galat bila penyimpanan tidak tersedia (pemanggil menolak permintaan: gagal-tertutup).
   */
  periksa(kunci: string, jendelaDetik: number, maks: number, tambah: boolean): Promise<number>;
  reset(kunci: string): Promise<void>;
}

export interface BarisSkor {
  id: string;
  player_name: string;
  character_id: string;
  role: string;
  difficulty: string;
  shift_length: string;
  score: number;
  served: number;
  mistakes: number;
  created_at: string;
}

export interface SkorBaru {
  userId: string;
  username: string;
  characterId: string;
  role: string;
  difficulty: string;
  shiftLength: string;
  score: number;
  served: number;
  mistakes: number;
  /** Nonce token shift (unik): satu token = satu skor. */
  shiftNonce: string;
}

export type HasilSimpanSkor = { ok: true; entry: BarisSkor } | { ok: false; alasan: "duplikat" | "gagal" };

export interface PenyimpanSkor {
  daftar(role: string, difficulty: string, shiftLength: string, batas: number): Promise<BarisSkor[] | null>;
  /** Menolak nonce yang sudah dipakai dan skor identik dari akun yang sama dalam 5 menit. */
  simpan(skor: SkorBaru): Promise<HasilSimpanSkor>;
}

export interface LayananAkun {
  auth: PenyediaAuth;
  batas: PenyimpanBatasLaju;
  skor: PenyimpanSkor;
}
