/**
 * Pengaman permintaan HTTP untuk rute API (khusus server).
 * - CSRF: POST/PUT/DELETE wajib membawa Origin yang sama dengan Host (atau Sec-Fetch-Site: same-origin).
 * - Hanya `application/json`, ukuran badan dibatasi, JSON dibaca manual (tidak pernah `req.json()` tanpa batas).
 * - Semua jawaban `Cache-Control: no-store`, tidak ada header CORS (asal lain ditolak browser).
 */
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

export const BADAN_MAKS_BYTE = 4 * 1024;

export const HEADER_TANPA_CACHE = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
} as const;

export function jawabJson(body: unknown, status = 200, header: Record<string, string> = {}): NextResponse {
  return NextResponse.json(body, { status, headers: { ...HEADER_TANPA_CACHE, ...header } });
}

export function galat(pesan: string, status: number, header: Record<string, string> = {}): NextResponse {
  return jawabJson({ error: pesan }, status, header);
}

function hostDiharapkan(req: Request): string | null {
  // Di belakang proxy Vercel, Host asli ada di x-forwarded-host.
  const fwd = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return fwd || req.headers.get("host");
}

/** true bila permintaan yang mengubah data berasal dari halaman sendiri. */
export function asalSama(req: Request): boolean {
  const host = hostDiharapkan(req);
  const origin = req.headers.get("origin");
  if (origin) {
    if (origin === "null" || !host) return false;
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  // Tanpa Origin: hanya terima bila browser menyatakan same-origin.
  return req.headers.get("sec-fetch-site") === "same-origin";
}

export type HasilBaca<T> = { ok: true; data: T } | { ok: false; respons: NextResponse };

/** Periksa asal, tipe konten, ukuran, lalu parse JSON. Validasi isi dilakukan pemanggil dengan zod. */
export async function bacaJsonAman(req: Request, maksByte = BADAN_MAKS_BYTE): Promise<HasilBaca<unknown>> {
  if (!asalSama(req)) return { ok: false, respons: galat("Asal permintaan ditolak.", 403) };
  const tipe = (req.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
  if (tipe !== "application/json") return { ok: false, respons: galat("Tipe konten harus application/json.", 415) };
  const panjang = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(panjang) && panjang > maksByte) return { ok: false, respons: galat("Permintaan terlalu besar.", 413) };
  let teks: string;
  try {
    teks = await bacaTeksTerbatas(req, maksByte);
  } catch {
    return { ok: false, respons: galat("Permintaan terlalu besar.", 413) };
  }
  try {
    return { ok: true, data: JSON.parse(teks) as unknown };
  } catch {
    return { ok: false, respons: galat("JSON tidak valid.", 400) };
  }
}

async function bacaTeksTerbatas(req: Request, maksByte: number): Promise<string> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const potongan: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maksByte) {
      await reader.cancel().catch(() => {});
      throw new Error("terlalu besar");
    }
    potongan.push(value);
  }
  const gabung = new Uint8Array(total);
  let i = 0;
  for (const p of potongan) {
    gabung.set(p, i);
    i += p.byteLength;
  }
  return new TextDecoder().decode(gabung);
}

/** IP klien (header Vercel/proxy). Disimpan hanya sebagai hash, bukan IP mentah. */
export function ipKlien(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip")?.trim() || "lokal";
}

export function hashKunci(...bagian: string[]): string {
  return createHash("sha256").update(bagian.join("|")).digest("base64url").slice(0, 32);
}
