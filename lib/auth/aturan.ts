/**
 * Aturan akun OmepraZone (dipakai klien DAN server; server selalu memeriksa ulang).
 * Login hanya username + password, tanpa email. Tidak ada pemulihan password.
 */

export const USERNAME_MIN = 3;
export const USERNAME_MAKS = 20;
export const USERNAME_POLA = /^[a-z0-9_]{3,20}$/;
export const PASSWORD_MIN = 10;
/** Batas byte bcrypt/Supabase Auth. */
export const PASSWORD_MAKS_BYTE = 72;

/** Domain email sintetis untuk Supabase Auth. `.invalid` (RFC 2606) tidak pernah bisa menerima email dan tidak pernah ditampilkan. */
export const DOMAIN_EMAIL_SINTETIS = "users.omeprazone.invalid";

/** Nama yang dicadangkan (persis). */
const NAMA_CADANGAN = new Set([
  "admin", "administrator", "root", "system", "sistem", "superuser", "moderator", "mod",
  "support", "bantuan", "staff", "official", "resmi", "omeprazone", "omepra_zone",
  "farmasi", "apotek", "claude", "anthropic", "supabase", "vercel", "api", "null",
  "undefined", "anonymous", "anonim", "guest", "tamu", "player", "pemain", "test",
  "testing", "owner", "pemilik", "security", "keamanan", "login", "logout", "register",
  "daftar", "masuk", "keluar", "me", "auth", "server", "service_role", "postgres",
]);

/** Potongan kata kasar/terlarang (cocok sebagai bagian nama). */
const POTONGAN_TERLARANG = [
  "anjing", "bangsat", "kontol", "memek", "ngentot", "jancok", "jancuk", "bajingan",
  "goblok", "tolol", "babi", "asu_", "pantek", "puki", "fuck", "shit", "bitch",
  "nigger", "nigga", "faggot", "cunt", "porn", "hitler", "nazi", "rape", "perkosa",
];

export type AlasanUsername = "kosong" | "pendek" | "panjang" | "karakter" | "cadangan" | "terlarang";
export type AlasanPassword = "pendek" | "panjang" | "umum" | "sama_username" | "lemah";

/** Username disimpan dan dibandingkan dalam huruf kecil (unik tanpa peduli huruf besar). */
export function normalisasiUsername(masukan: string): string {
  return masukan.trim().toLowerCase();
}

export function validasiUsername(masukan: unknown): { ok: true; username: string } | { ok: false; alasan: AlasanUsername } {
  if (typeof masukan !== "string" || masukan.trim() === "") return { ok: false, alasan: "kosong" };
  const u = normalisasiUsername(masukan);
  if (u.length < USERNAME_MIN) return { ok: false, alasan: "pendek" };
  if (u.length > USERNAME_MAKS) return { ok: false, alasan: "panjang" };
  if (!USERNAME_POLA.test(u)) return { ok: false, alasan: "karakter" };
  if (NAMA_CADANGAN.has(u) || NAMA_CADANGAN.has(u.replace(/_/g, ""))) return { ok: false, alasan: "cadangan" };
  const rata = u.replace(/[0-9_]/g, (c) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t" })[c] ?? "");
  if (POTONGAN_TERLARANG.some((p) => u.includes(p) || rata.includes(p.replace(/_/g, "")))) {
    return { ok: false, alasan: "terlarang" };
  }
  return { ok: true, username: u };
}

export function emailSintetis(username: string): string {
  return `${normalisasiUsername(username)}@${DOMAIN_EMAIL_SINTETIS}`;
}

/** Password yang sangat umum (daftar ringkas; dicek tanpa peduli huruf besar). */
const PASSWORD_UMUM = new Set([
  "password", "password1", "password12", "password123", "password1234", "passw0rd", "p@ssw0rd",
  "123456", "1234567", "12345678", "123456789", "1234567890", "0123456789", "0987654321",
  "987654321", "111111", "11111111", "1111111111", "000000", "00000000", "0000000000",
  "121212", "123123", "123123123", "123321", "654321", "666666", "696969", "777777",
  "888888", "999999", "112233", "qwerty", "qwerty123", "qwertyuiop", "qwertyui", "asdfghjkl",
  "asdfasdf", "zxcvbnm", "1q2w3e4r", "1q2w3e4r5t", "qazwsx", "qazwsxedc", "abc123", "abcd1234",
  "abcdefgh", "abcdefghij", "iloveyou", "iloveyou1", "letmein", "letmein123", "welcome",
  "welcome1", "welcome123", "admin", "admin123", "admin1234", "administrator", "root",
  "toor", "login", "master", "monkey", "dragon", "football", "baseball", "sunshine",
  "princess", "shadow", "superman", "batman", "trustno1", "starwars", "whatever",
  "freedom", "computer", "internet", "samsung", "google", "secret", "changeme",
  "default", "test1234", "testtest", "omeprazone", "omeprazone1", "omeprazone123",
  "farmasi", "farmasi123", "apoteker", "apotek123", "indonesia", "indonesia1",
  "bismillah", "sayang", "sayangku", "rahasia", "rahasia123", "katasandi", "katasandi123",
  "kucing", "doraemon", "naruto", "jakarta", "makassar", "merdeka", "garuda",
]);

export function apakahPasswordUmum(pw: string): boolean {
  const k = pw.toLowerCase();
  if (PASSWORD_UMUM.has(k)) return true;
  // Satu karakter diulang atau deret angka/huruf berurutan
  if (/^(.)\1+$/.test(k)) return true;
  const deret = "0123456789abcdefghijklmnopqrstuvwxyz";
  if (k.length >= 6 && (deret.includes(k) || deret.split("").reverse().join("").includes(k))) return true;
  return false;
}

export function panjangByte(s: string): number {
  return new TextEncoder().encode(s).length;
}

/** Skor kekuatan 0–4 untuk meteran (perkiraan sederhana, bukan jaminan). */
export function kekuatanPassword(pw: string, username = ""): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  if (apakahPasswordUmum(pw)) return 0;
  const u = normalisasiUsername(username);
  if (u && pw.toLowerCase().includes(u)) return 1;
  let kelas = 0;
  if (/[a-z]/.test(pw)) kelas += 1;
  if (/[A-Z]/.test(pw)) kelas += 1;
  if (/[0-9]/.test(pw)) kelas += 1;
  if (/[^A-Za-z0-9]/.test(pw)) kelas += 1;
  const unik = new Set(pw).size;
  let skor = 0;
  if (pw.length >= PASSWORD_MIN) skor += 1;
  if (pw.length >= 14) skor += 1;
  if (kelas >= 3) skor += 1;
  if (pw.length >= 18 || (kelas === 4 && pw.length >= 12)) skor += 1;
  if (unik < 4) return 0;
  if (unik < 6) skor = Math.min(skor, 1);
  return Math.max(0, Math.min(4, skor)) as 0 | 1 | 2 | 3 | 4;
}

export function validasiPassword(pw: unknown, username: string): { ok: true } | { ok: false; alasan: AlasanPassword } {
  if (typeof pw !== "string" || pw.length < PASSWORD_MIN) return { ok: false, alasan: "pendek" };
  if (panjangByte(pw) > PASSWORD_MAKS_BYTE) return { ok: false, alasan: "panjang" };
  if (apakahPasswordUmum(pw)) return { ok: false, alasan: "umum" };
  const u = normalisasiUsername(username);
  if (u && (pw.toLowerCase() === u || pw.toLowerCase().includes(u))) return { ok: false, alasan: "sama_username" };
  if (kekuatanPassword(pw, username) < 1) return { ok: false, alasan: "lemah" };
  return { ok: true };
}
