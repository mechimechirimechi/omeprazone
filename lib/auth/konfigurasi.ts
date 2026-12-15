/** Batas laju autentikasi & skor (bukan angka permainan, jadi tidak di balance.ts). */
export const BATAS_AUTH = {
  /** Gagal login per username: 5 kali per 15 menit, lalu terkunci sampai jendela habis. */
  gagalPerUsername: { jendelaDetik: 15 * 60, maks: 5 },
  /** Gagal login per username dalam sehari: 20 (menahan tebakan pelan 5 per 15 menit sepanjang hari). */
  gagalPerUsernameHarian: { jendelaDetik: 24 * 60 * 60, maks: 20 },
  /**
   * Percobaan login per IP: 200 per 15 menit (berhasil maupun gagal). Longgar supaya satu kelas di jaringan
   * sekolah yang sama bisa login bersamaan; tebakan password tetap ditahan batas per username.
   */
  loginPerIp: { jendelaDetik: 15 * 60, maks: 200 },
  /**
   * Akun baru di seluruh server: 100 per jam (rem darurat spam). Tidak ada batas pendaftaran per IP,
   * atas permintaan pemilik: game diuji satu kelas dari jaringan sekolah yang sama.
   */
  akunBaruGlobal: { jendelaDetik: 60 * 60, maks: 100 },
  /** Ganti password per akun: 5 per jam. */
  gantiPasswordPerAkun: { jendelaDetik: 60 * 60, maks: 5 },
  /** Percobaan hapus akun per akun: 5 per jam (password dicek ulang). */
  hapusAkunPerAkun: { jendelaDetik: 60 * 60, maks: 5 },
  /** Kirim skor per akun: 1 per 30 detik. */
  skorPerAkun: { jendelaDetik: 30, maks: 1 },
  /** Kirim skor ke papan peringkat untuk seluruh server: 120 per menit (cukup untuk beberapa kelas selesai bersamaan). */
  skorGlobal: { jendelaDetik: 60, maks: 120 },
  /** Simpan progres per akun: 30 per menit. */
  progresPerAkun: { jendelaDetik: 60, maks: 30 },
  /** Simpan kampanye per akun: 20 per menit (manual + otomatis). */
  kampanyePerAkun: { jendelaDetik: 60, maks: 20 },
} as const;

export const NAMA_COOKIE_AKSES = "__Host-omz_akses";
export const NAMA_COOKIE_SEGAR = "__Host-omz_segar";
/** Umur cookie token segar (refresh) — sesi dianggap berakhir setelahnya. */
export const UMUR_SESI_DETIK = 30 * 24 * 60 * 60;

/** Mode admin: konfirmasi password, aksi, dan umur cookie mode admin. */
export const BATAS_ADMIN = {
  /** Gagal konfirmasi password admin per akun: 5 kali per 15 menit. */
  gagalPerAkun: { jendelaDetik: 15 * 60, maks: 5 },
  /** Percobaan konfirmasi password admin per IP: 20 per 15 menit. */
  percobaanPerIp: { jendelaDetik: 15 * 60, maks: 20 },
  /** Aksi admin per akun: 120 per menit. */
  aksiPerAkun: { jendelaDetik: 60, maks: 120 },
  /** Ekspor CSV per akun admin: 10 per jam. */
  eksporPerAkun: { jendelaDetik: 60 * 60, maks: 10 },
  /** Reset password & ganti username per akun admin: 20 per jam. */
  ubahAkunPerAkun: { jendelaDetik: 60 * 60, maks: 20 },
} as const;

export const NAMA_COOKIE_ADMIN = "__Host-omz_admin";
/** Mode admin berakhir 30 menit setelah konfirmasi password; harus dikonfirmasi ulang. */
export const UMUR_MODE_ADMIN_DETIK = 30 * 60;
