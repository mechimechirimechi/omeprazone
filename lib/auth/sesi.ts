/**
 * Cookie sesi (khusus server): HttpOnly, Secure, SameSite=Lax, Path=/, prefiks __Host-.
 * Token tidak pernah disimpan di localStorage dan tidak pernah dibaca JavaScript halaman.
 */
import type { NextRequest, NextResponse } from "next/server";
import { NAMA_COOKIE_AKSES, NAMA_COOKIE_SEGAR, UMUR_SESI_DETIK } from "./konfigurasi";
import type { LayananAkun, SesiToken } from "./penyedia";

const OPSI_DASAR = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" };

export function pasangCookieSesi(res: NextResponse, sesi: SesiToken): void {
  res.cookies.set(NAMA_COOKIE_AKSES, sesi.akses, { ...OPSI_DASAR, maxAge: sesi.aksesBerlakuDetik });
  res.cookies.set(NAMA_COOKIE_SEGAR, sesi.segar, { ...OPSI_DASAR, maxAge: UMUR_SESI_DETIK });
}

export function hapusCookieSesi(res: NextResponse): void {
  res.cookies.set(NAMA_COOKIE_AKSES, "", { ...OPSI_DASAR, maxAge: 0 });
  res.cookies.set(NAMA_COOKIE_SEGAR, "", { ...OPSI_DASAR, maxAge: 0 });
}

function batasToken(t: string | undefined): string | null {
  if (!t || t.length > 4096 || !/^[A-Za-z0-9._~+/=-]+$/.test(t)) return null;
  return t;
}

export interface SesiAktif {
  userId: string;
  akses: string;
  /** Diisi bila token disegarkan; pemanggil wajib memasang cookie baru ke jawabannya. */
  sesiBaru: SesiToken | null;
}

async function sesiTanpaBlokir(req: NextRequest, layanan: LayananAkun): Promise<SesiAktif | null> {
  const akses = batasToken(req.cookies.get(NAMA_COOKIE_AKSES)?.value);
  if (akses) {
    const u = await layanan.auth.pengguna(akses).catch(() => null);
    if (u) return { userId: u.userId, akses, sesiBaru: null };
  }
  const segar = batasToken(req.cookies.get(NAMA_COOKIE_SEGAR)?.value);
  if (segar) {
    const baru = await layanan.auth.segarkan(segar).catch(() => null);
    if (baru) return { userId: baru.userId, akses: baru.akses, sesiBaru: baru };
  }
  return null;
}

/**
 * Sesi aktif dari cookie. Akun yang diblokir admin dianggap tidak masuk (token lama yang belum kedaluwarsa pun ditolak).
 * Galat saat membaca status blokir dilempar ke pemanggil (gagal-tertutup → 503).
 */
export async function ambilSesi(req: NextRequest, layanan: LayananAkun): Promise<SesiAktif | null> {
  const sesi = await sesiTanpaBlokir(req, layanan);
  if (!sesi) return null;
  if (await layanan.admin.diblokir(sesi.userId)) return null;
  return sesi;
}

export function adaCookieSesi(req: NextRequest): boolean {
  return Boolean(req.cookies.get(NAMA_COOKIE_AKSES)?.value || req.cookies.get(NAMA_COOKIE_SEGAR)?.value);
}
