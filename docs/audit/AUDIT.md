# Temuan audit OmepraZone

Status: **selesai**, **risiko residual**, **terblokir**, atau **terbuka**. "Sebelum" = commit main `f6c0820`.

## Pengukuran awal (2026-12-12, lingkungan cloud tanpa browser)

| Pemeriksaan | Hasil sebelum |
|---|---|
| `npm run build` | lulus |
| `tsc --noEmit` | lulus |
| lint | lulus |
| `npm audit` | 0 temuan (high/critical 0) |
| JS awal sampai menu (gzip) | 272,8 KB (target ≤ 200 KB) |
| Font | 18,3 KB |
| Pemindaian rahasia (working tree, riwayat, bundle) | 0 temuan |
| Lighthouse, FPS, memori | belum terukur di cloud (tidak ada Chrome), lihat D-09 |

## Temuan

| ID | Keparahan | Temuan | Bukti | Perbaikan | Status |
|---|---|---|---|---|---|
| AUD-01 | High | JS awal menu 272,8 KB gzip melebihi target 200 KB | `reports/perf/bundle-sebelum.json` | Layar dimuat malas (Fase C/D), fitur Framer Motion dimuat asinkron (D-03) | selesai: 188,5 KB |
| AUD-02 | Medium | Diorama menu memuat 49 sprite sheet (±2,4 MB) sebelum menu siap | `LobbyDioramaCanvas.tsx` pre-warm semua arah jalan | Hanya sheet diam/duduk dulu, sisanya saat senggang (D-04) | selesai |
| AUD-03 | Medium | `test:perf` memanggil `scripts/perf.mjs` yang tidak ada | `package.json` | Skrip perf lengkap (bundle, Lighthouse, FPS 1×/4×, long task, heap soak) | selesai |
| AUD-04 | Low | Tahap 2 pemuatan aset berjalan langsung, bersaing dengan render menu | `lib/game/assets.ts` | Dijadwalkan saat senggang (D-04) | selesai |
| AUD-05 | Low | Service worker cache-first untuk aset, tanpa pembaruan latar | `public/sw.js` v3 | Stale-while-revalidate, versi v4 (D-08) | selesai |
| AUD-06 | Medium | `test:security` merujuk `tests/security` yang belum ada | `package.json` | Dibuat di Fase F: 61 tes vitest + 2 tes Playwright | selesai |
| AUD-07 | Info | Metrik browser (Lighthouse, FPS, memori) tidak bisa diukur di lingkungan audit cloud | unduhan Chromium diblokir | Diukur otomatis di CI dan laptop pemilik oleh `npm run test:perf` | risiko residual: angka menunggu CI |
| AUD-08 | High | Skor global menerima nama bebas dari klien; siapa pun bisa mengirim skor atas nama orang lain | `app/api/scores/route.ts` (versi sebelum) | Skor global khusus akun, nama = username sesi, `user_id` dari server (D-14) | selesai |
| AUD-09 | Medium | Batas laju skor per IP dan nonce token disimpan di memori serverless (hilang antar-instance) | `ipTimestamps`, `usedSessionNonces` | Batas laju di tabel `auth_rate_limits`, nonce unik di `scores.shift_nonce` (D-16) | selesai |
| AUD-10 | Medium | Tidak ada CSP dan header keamanan | `next.config.ts` | CSP ber-nonce + header keamanan (D-15) | selesai |
| AUD-11 | Medium | `POST /api/scores` membaca `req.json()` tanpa batas ukuran, tanpa cek Origin/Content-Type | rute skor lama | `bacaJsonAman` (Origin, JSON saja, 4 KB) + zod strict di semua rute | selesai |
| AUD-12 | Low | Kunci HMAC token shift = service role key mentah | rute skor lama | Kunci diturunkan (hash bertag) dari service role key (D-17) | selesai |
| AUD-13 | Info | Batas laju Supabase Auth dihitung per IP Vercel | arsitektur login server | Langkah pemilik di README 6.0 | risiko residual |
| AUD-14 | Info | RLS belum diuji di Supabase asli | lingkungan audit | Diuji di PGlite; `supabase/tests/rls_check.sql` untuk staging | risiko residual: belum terverifikasi di Supabase |
