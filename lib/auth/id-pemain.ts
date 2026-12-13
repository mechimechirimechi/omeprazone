import { createHash } from "node:crypto";

/**
 * ID pemain 9 digit untuk ditampilkan di HP dalam game (D-50). Diturunkan satu arah dari id akun,
 * jadi stabil per akun tetapi tidak membuka id internal Supabase.
 */
export function idPemainDari(userId: string): string {
  const h = createHash("sha256").update(`omz-id-pemain-v1|${userId}`).digest();
  const n = h.readUInt32BE(0) % 900_000_000;
  return String(100_000_000 + n);
}
