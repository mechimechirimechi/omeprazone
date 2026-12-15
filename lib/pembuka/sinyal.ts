/**
 * Tanda di sessionStorage bahwa pemain baru saja menekan SAYA SUDAH SIAP di layar pembuka
 * statis. Halaman game membacanya untuk langsung masuk menu setelah aset siap, tanpa meminta
 * pemain menekan SIAP dua kali.
 */
export const KUNCI_DARI_PEMBUKA = "omz_dari_pembuka";
/** Tanda yang lebih tua dari ini diabaikan (mis. tab dibuka ulang jauh kemudian). */
export const BATAS_UMUR_TANDA_MS = 60_000;

/** Membaca lalu menghapus tanda; true kalau pemain datang dari tombol SIAP di pembuka. */
export function ambilTandaDariPembuka(): boolean {
  try {
    const nilai = window.sessionStorage.getItem(KUNCI_DARI_PEMBUKA);
    if (!nilai) return false;
    window.sessionStorage.removeItem(KUNCI_DARI_PEMBUKA);
    const t = Number(nilai);
    return Number.isFinite(t) && Date.now() - t >= 0 && Date.now() - t < BATAS_UMUR_TANDA_MS;
  } catch {
    return false;
  }
}
