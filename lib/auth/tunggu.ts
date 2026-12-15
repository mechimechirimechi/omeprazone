import { ambilTeks, formatTeks } from "@/lib/teks";

/** Lama tunggu batas laju dalam kata-kata pemain: "5 menit" atau "3 jam" (dibulatkan ke atas). */
export function teksTunggu(detik: number): string {
  const w = ambilTeks().akun.waktuTunggu;
  const menit = Math.max(1, Math.ceil(detik / 60));
  if (menit < 90) return formatTeks(w.menit, { n: menit });
  return formatTeks(w.jam, { n: Math.ceil(menit / 60) });
}

/** Header Retry-After (detik bulat, minimal 1). */
export function headerTunggu(detik: number): Record<string, string> {
  return { "Retry-After": String(Math.max(1, Math.ceil(detik))) };
}
