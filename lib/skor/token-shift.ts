/**
 * Token sesi shift bertanda tangan HMAC (khusus server): diterbitkan saat shift dimulai,
 * wajib dibawa saat mengirim skor. Mencegah POST skor langsung tanpa bermain dan
 * (lewat nonce unik di tabel `scores`) mencegah satu shift dikirim dua kali.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const DURASI_SHIFT_MIN_MS = 8_000;
export const UMUR_TOKEN_MAKS_MS = 3 * 60 * 60_000;

interface IsiToken {
  iat: number;
  n: string;
  r: string;
  d: string;
  l: string;
}

function tanda(isiB64: string, rahasia: string): string {
  return createHmac("sha256", rahasia).update(`omeprazone-shift-v1:${isiB64}`).digest("base64url");
}

export function terbitkanTokenShift(role: string, difficulty: string, panjang: string, rahasia: string, now = Date.now()): string {
  const isi: IsiToken = { iat: now, n: randomBytes(12).toString("hex"), r: role, d: difficulty, l: panjang };
  const isiB64 = Buffer.from(JSON.stringify(isi), "utf8").toString("base64url");
  return `${isiB64}.${tanda(isiB64, rahasia)}`;
}

export type HasilTokenShift =
  | { ok: true; nonce: string; iat: number }
  | { ok: false; alasan: "format" | "tanda" | "cocok" | "singkat" | "kedaluwarsa" };

export function periksaTokenShift(
  token: string,
  role: string,
  difficulty: string,
  panjang: string,
  rahasia: string,
  now = Date.now(),
): HasilTokenShift {
  const [isiB64, sig, lebih] = token.split(".");
  if (!isiB64 || !sig || lebih !== undefined) return { ok: false, alasan: "format" };
  const a = Buffer.from(sig);
  const b = Buffer.from(tanda(isiB64, rahasia));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, alasan: "tanda" };
  let isi: IsiToken;
  try {
    isi = JSON.parse(Buffer.from(isiB64, "base64url").toString("utf8")) as IsiToken;
  } catch {
    return { ok: false, alasan: "format" };
  }
  if (isi.r !== role || isi.d !== difficulty || isi.l !== panjang || typeof isi.iat !== "number" || typeof isi.n !== "string") {
    return { ok: false, alasan: "cocok" };
  }
  const umur = now - isi.iat;
  if (umur < DURASI_SHIFT_MIN_MS) return { ok: false, alasan: "singkat" };
  if (umur > UMUR_TOKEN_MAKS_MS) return { ok: false, alasan: "kedaluwarsa" };
  return { ok: true, nonce: isi.n, iat: isi.iat };
}
