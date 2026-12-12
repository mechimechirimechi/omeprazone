/** Memilih penyedia akun: Supabase bila dikonfigurasi; memori hanya untuk tes/e2e lokal. */
import { createHash, randomBytes } from "node:crypto";
import type { LayananAkun } from "./penyedia";
import { layananMemori } from "./penyedia-memori";
import { layananSupabase } from "./penyedia-supabase";

export function supabaseTerkonfigurasi(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

function memoriDiizinkan(): boolean {
  if (process.env.VERCEL) return false; // tidak pernah di deployment Vercel
  return process.env.E2E_ALLOW === "1" || process.env.VITEST === "true";
}

export function ambilLayananAkun(): LayananAkun | null {
  if (supabaseTerkonfigurasi()) return layananSupabase();
  if (memoriDiizinkan()) return layananMemori();
  return null;
}

const gl = globalThis as unknown as { __omzRahasiaUji?: string };

/**
 * Kunci HMAC token shift. Produksi: diturunkan dari service role key (tidak ada env baru).
 * Mode memori (tes/e2e lokal): kunci acak per proses. Tanpa keduanya: null.
 */
export function rahasiaTokenShift(): string | null {
  const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (kunci) return createHash("sha256").update(`omz-token-shift-v1|${kunci}`).digest("base64url");
  if (memoriDiizinkan()) {
    gl.__omzRahasiaUji ??= randomBytes(32).toString("base64url");
    return gl.__omzRahasiaUji;
  }
  return null;
}
