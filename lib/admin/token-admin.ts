/**
 * Cookie "mode admin" (khusus server): bukti bahwa admin baru saja mengonfirmasi password-nya.
 * Isi: id akun + waktu berakhir + nonce, ditandatangani HMAC-SHA256 dengan kunci server.
 * Cookie ini BUKAN izin admin: setiap permintaan tetap memeriksa sesi login dan peran admin di database.
 */
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { UMUR_MODE_ADMIN_DETIK } from "@/lib/auth/konfigurasi";

const gl = globalThis as unknown as { __omzRahasiaAdminUji?: string };

function memoriDiizinkan(): boolean {
  if (process.env.VERCEL) return false;
  return process.env.E2E_ALLOW === "1" || process.env.VITEST === "true";
}

/** Kunci HMAC: diturunkan dari service role key (tanpa env baru); mode memori memakai kunci acak per proses. */
export function rahasiaModeAdmin(): string | null {
  const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (kunci)
    return createHash("sha256")
      .update(`omz-mode-admin-v1|${kunci}`)
      .digest("base64url");
  if (memoriDiizinkan()) {
    gl.__omzRahasiaAdminUji ??= randomBytes(32).toString("base64url");
    return gl.__omzRahasiaAdminUji;
  }
  return null;
}

function tanda(isi: string, rahasia: string): string {
  return createHmac("sha256", rahasia).update(isi).digest("base64url");
}

export function terbitkanTokenAdmin(
  userId: string,
  rahasia: string,
  now = Date.now(),
): string {
  const isi = `${userId}.${Math.floor(now / 1000) + UMUR_MODE_ADMIN_DETIK}.${randomBytes(12).toString("base64url")}`;
  return `${isi}.${tanda(isi, rahasia)}`;
}

/** true hanya bila tanda tangan sah, belum kedaluwarsa, dan milik akun yang sama. */
export function periksaTokenAdmin(
  token: string | undefined,
  userId: string,
  rahasia: string,
  now = Date.now(),
): boolean {
  if (!token || token.length > 256) return false;
  const bagian = token.split(".");
  if (bagian.length !== 4) return false;
  const [id, exp, nonce, sig] = bagian as [string, string, string, string];
  const harap = Buffer.from(tanda(`${id}.${exp}.${nonce}`, rahasia));
  const dapat = Buffer.from(sig);
  if (harap.length !== dapat.length || !timingSafeEqual(harap, dapat))
    return false;
  if (id !== userId) return false;
  const berakhir = Number(exp);
  return (
    Number.isInteger(berakhir) &&
    berakhir * 1000 > now &&
    berakhir * 1000 <= now + UMUR_MODE_ADMIN_DETIK * 1000 + 5000
  );
}
