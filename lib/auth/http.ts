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

/**
 * IP klien (header Vercel/proxy) untuk kunci batas laju. Disimpan hanya sebagai hash, bukan IP mentah.
 * Vercel menimpa `x-forwarded-for` dengan IP asli pengunjung, jadi nilai pertama dapat dipercaya di sana.
 */
export function ipKlien(req: Request): string {
  const mentah = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim();
  return mentah ? normalisasiIp(mentah) : "lokal";
}

/**
 * Samakan bentuk IP supaya batas laju tidak bisa diakali dengan variasi penulisan:
 * - port dan zona (`1.2.3.4:5678`, `[fe80::1%eth0]:443`) dibuang;
 * - IPv4 dalam IPv6 (`::ffff:1.2.3.4`) menjadi IPv4 biasa;
 * - IPv6 dipotong ke awalan /64, karena satu pelanggan biasanya memegang satu /64 utuh
 *   dan bisa berganti alamat di dalamnya kapan saja.
 */
export function normalisasiIp(ip: string): string {
  let s = ip.trim().toLowerCase();
  if (s.startsWith("[")) {
    const tutup = s.indexOf("]");
    s = tutup > 0 ? s.slice(1, tutup) : s.slice(1);
  } else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(s)) {
    s = s.slice(0, s.indexOf(":"));
  }
  const zona = s.indexOf("%");
  if (zona >= 0) s = s.slice(0, zona);
  const v4Dalam = /^(?:0{0,4}:){0,5}ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(s.replace(/^::/, "0:"));
  if (v4Dalam) return v4Dalam[1]!;
  if (!s.includes(":")) return s.slice(0, 64);
  const grup = perluasIpv6(s);
  return grup ? `${grup.slice(0, 4).join(":")}::/64` : s.slice(0, 64);
}

/** Uraikan IPv6 ke 8 grup heksadesimal (tanpa nol di depan). null bila bentuknya tidak sah. */
function perluasIpv6(s: string): string[] | null {
  let teks = s;
  // Akhiran IPv4 (`64:ff9b::1.2.3.4`) menjadi dua grup heksadesimal.
  const v4 = /(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(teks);
  if (v4) {
    const b = v4.slice(1).map(Number);
    if (b.some((x) => x > 255)) return null;
    teks = `${teks.slice(0, v4.index)}${((b[0]! << 8) | b[1]!).toString(16)}:${((b[2]! << 8) | b[3]!).toString(16)}`;
  }
  const potong = teks.split("::");
  if (potong.length > 2) return null;
  const kiri = potong[0] ? potong[0].split(":") : [];
  const kanan = potong.length === 2 && potong[1] ? potong[1].split(":") : [];
  const kosong = 8 - kiri.length - kanan.length;
  if (potong.length === 1 ? kosong !== 0 : kosong < 1) return null;
  const semua = [...kiri, ...Array<string>(potong.length === 2 ? kosong : 0).fill("0"), ...kanan];
  if (semua.length !== 8 || semua.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return semua.map((g) => parseInt(g, 16).toString(16));
}

export function hashKunci(...bagian: string[]): string {
  return createHash("sha256").update(bagian.join("|")).digest("base64url").slice(0, 32);
}
