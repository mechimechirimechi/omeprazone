/**
 * Abstraksi penyedia akun & batas laju (khusus server).
 * Produksi: Supabase Auth + tabel Supabase (lihat `supabase/migrations/0002_auth_progress.sql`).
 * Tes/e2e lokal tanpa Supabase: penyedia memori (hanya bila `E2E_ALLOW=1` atau di Vitest), TIDAK PERNAH di produksi.
 */
import type { SimpananKampanye } from "@/lib/game/kampanye";
import type { ProgresResep } from "@/lib/game/resep-progress";

/** Baris simpanan kampanye. `data` mentah: selalu dinormalisasi sebelum dipakai. */
export interface BarisKampanye {
  data: unknown;
  autoSimpan: boolean;
  diperbarui: string;
}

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
  /** true bila username (sudah dinormalisasi) sudah dipakai akun lain. */
  usernameAda(username: string): Promise<boolean>;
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
  /** Hapus akun beserta profil & progres (cascade). Semua sesi ikut tidak berlaku. */
  hapusAkun(userId: string): Promise<boolean>;
  /** Simpanan kampanye 7 hari milik akun (null = belum pernah disimpan). */
  muatKampanye(userId: string): Promise<BarisKampanye | null>;
  simpanKampanye(userId: string, data: SimpananKampanye | null, autoSimpan: boolean): Promise<string | null>;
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
  /** Hapus semua skor milik akun (dipakai saat pemilik menghapus akunnya). */
  hapusMilik(userId: string): Promise<boolean>;
}

export interface RingkasanAdmin {
  akun: number;
  akunDiblokir: number;
  skor: number;
  skor24Jam: number;
}

export interface BarisAkunAdmin {
  id: string;
  username: string;
  created_at: string;
  diblokir: boolean;
  admin: boolean;
  jumlahSkor: number;
}

export interface BarisSkorAdmin extends BarisSkor {
  /** Username pemilik akun (null untuk skor lama tanpa akun). */
  pemilik: string | null;
}

export type AksiAudit =
  | "masuk_admin"
  | "blokir_akun"
  | "buka_blokir_akun"
  | "hapus_skor"
  | "ganti_username"
  | "reset_password"
  | "ekspor_csv";

/** "ditolak": akun tidak ada atau akun admin (admin tidak bisa diubah lewat mode admin). */
export type HasilUbahAkunAdmin = "ok" | "dipakai" | "ditolak" | "gagal";

export interface BarisAudit {
  id: string;
  admin: string | null;
  aksi: AksiAudit;
  target: string | null;
  created_at: string;
}

export interface FilterSkorAdmin {
  role?: string;
  difficulty?: string;
  shiftLength?: string;
  urut: "terbaru" | "tertinggi";
  halaman: number;
  batas: number;
}

/**
 * Operasi mode admin (khusus server). Pemanggil WAJIB sudah memeriksa `adalahAdmin` di permintaan yang sama.
 * Peran admin hanya dibaca dari tabel `admin_users`, tidak pernah dari data yang bisa diubah klien.
 */
export interface PenyediaAdmin {
  adalahAdmin(userId: string): Promise<boolean>;
  diblokir(userId: string): Promise<boolean>;
  ringkasan(): Promise<RingkasanAdmin>;
  daftarAkun(cari: string, halaman: number, batas: number): Promise<{ baris: BarisAkunAdmin[]; total: number }>;
  /** Blokir/buka blokir akun. Menolak (false) bila akun tidak ada atau akun admin. */
  aturBlokir(userId: string, blokir: boolean): Promise<boolean>;
  daftarSkor(f: FilterSkorAdmin): Promise<{ baris: BarisSkorAdmin[]; total: number }>;
  hapusSkor(id: string): Promise<boolean>;
  /** Ganti username akun pemain (mis. nama tidak pantas); nama di skor lamanya ikut diganti. */
  gantiUsername(userId: string, usernameBaru: string): Promise<HasilUbahAkunAdmin>;
  /** Pasang password sementara dan cabut semua sesi akun itu. */
  resetPassword(userId: string, passwordSementara: string): Promise<HasilUbahAkunAdmin>;
  catatAudit(adminId: string, aksi: AksiAudit, target: string | null, detail?: Record<string, string | number>): Promise<void>;
  daftarAudit(batas: number): Promise<BarisAudit[]>;
}

export interface LayananAkun {
  auth: PenyediaAuth;
  batas: PenyimpanBatasLaju;
  skor: PenyimpanSkor;
  admin: PenyediaAdmin;
}
