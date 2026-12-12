/**
 * Content-Security-Policy OmepraZone. Halaman memakai nonce per permintaan (lihat `proxy.ts`).
 * - script: hanya skrip sendiri ber-nonce ('strict-dynamic' meneruskan kepercayaan ke chunk yang dimuat Next).
 * - style: 'unsafe-inline' tetap dibutuhkan untuk atribut `style` React/framer-motion (tanpa nonce agar tidak diabaikan).
 * - connect: hanya origin sendiri; browser tidak pernah menghubungi Supabase langsung (semua lewat rute server).
 */
export function susunCsp(nonce: string | null, dev = false): string {
  const skrip = nonce
    ? `'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`
    : "'self'";
  return [
    "default-src 'self'",
    `script-src ${skrip}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "media-src 'self' data: blob:",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** CSP ketat untuk jawaban non-HTML (API, berkas statis): tidak boleh menjalankan apa pun. */
export const CSP_API = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export const HEADER_KEAMANAN = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), fullscreen=(self), vibrate=(self)",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
] as const;
