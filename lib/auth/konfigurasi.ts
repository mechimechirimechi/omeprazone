/** Batas laju autentikasi & skor (bukan angka permainan, jadi tidak di balance.ts). */
export const BATAS_AUTH = {
  /** Gagal login per username: 5 kali per 15 menit, lalu terkunci sampai jendela habis. */
  gagalPerUsername: { jendelaDetik: 15 * 60, maks: 5 },
  /** Percobaan login per IP: 30 per 15 menit. */
  loginPerIp: { jendelaDetik: 15 * 60, maks: 30 },
  /** Pendaftaran per IP: 5 per jam. */
  daftarPerIp: { jendelaDetik: 60 * 60, maks: 5 },
  /** Ganti password per akun: 5 per jam. */
  gantiPasswordPerAkun: { jendelaDetik: 60 * 60, maks: 5 },
  /** Kirim skor per akun: 1 per 30 detik. */
  skorPerAkun: { jendelaDetik: 30, maks: 1 },
  /** Simpan progres per akun: 30 per menit. */
  progresPerAkun: { jendelaDetik: 60, maks: 30 },
} as const;

export const NAMA_COOKIE_AKSES = "__Host-omz_akses";
export const NAMA_COOKIE_SEGAR = "__Host-omz_segar";
/** Umur cookie token segar (refresh) — sesi dianggap berakhir setelahnya. */
export const UMUR_SESI_DETIK = 30 * 24 * 60 * 60;
