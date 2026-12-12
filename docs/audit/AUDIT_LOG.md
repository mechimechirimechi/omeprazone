# Log audit

Catatan fase A–C (commit 5719b8d, f4b0e23, 6aad81e, e14b3be) ada di catatan lokal pemilik; log ini dimulai dari kelanjutan di lingkungan cloud.

## 2026-12-12 — Fase D selesai (ringan dan loading minimal)

Dikerjakan:
- Fitur Framer Motion dimuat asinkron (`lib/motion-features.ts`).
- Diorama menu: sheet jalan dimuat saat senggang, fallback sheet diam.
- Tahap 2 pemuatan aset saat senggang.
- Service worker v4 stale-while-revalidate.
- `scripts/bundle-size.mjs` dan `scripts/perf.mjs` (test:perf).
- Dokumen audit dipindah ke `docs/audit/` yang dilacak.

Sudah ada dari sesi sebelumnya dan diverifikasi di kode: cache lantai/dinding offscreen (`engine.ts`), DPR maksimal 2, render dijeda saat tab tersembunyi, pool kilau (`hints.ts`), HUD tidak re-render untuk snapshot identik, layar dimuat malas dengan `next/dynamic`.

Hasil tes: lint lulus, typecheck lulus, build lulus, unit 15/15 lulus, `npm audit` 0, pemindaian rahasia 0, test:perf: JS awal 188,5 KB gzip (target ≤ 200 KB, sebelum 272,8 KB); bagian browser dilewati karena tidak ada Chrome di lingkungan ini (D-09).
Terblokir: e2e/layout Playwright dan Lighthouse tidak bisa dijalankan di sini (Chromium tidak tersedia, unduhan diblokir); dijalankan oleh CI.
