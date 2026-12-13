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
| AUD-15 | Info | Bot headless memainkan shift Kasir penuh di 3 kesulitan: tidak ada deadlock, stat selalu 0–100 tanpa NaN, skor di dalam batas kewajaran | `tests/unit/bot-kasir.test.ts` | Tes ditambahkan sebagai pagar regresi | selesai |
| AUD-16 | Medium | Aset lambat dimuat: sprite PNG besar, service worker selalu memeriksa ulang | ukuran aset tahap 1 376,1 KB, tahap 2 3891,5 KB | WebP lossless (piksel identik), cache-first SW v6, `Cache-Control` immutable (D-21) | selesai: −19,5 % |
| AUD-17 | Medium | Kontras teks di bawah 4,5:1 (merah di latar steril 4,45; emas di biru judul 3,98) | axe di CI `test:layout` | Merah, biru, hijau tua digelapkan (D-22) | selesai |
| AUD-18 | Medium | Tata letak sempit: dialog Akun perlu gulir di layar lanskap 390 px, layar Pilih Unit punya ruang kosong besar dan nama unit terpotong, teks Lab Racik 11 px | CI `test:layout` (iphone-844, pixel-851, mobile-640) dan tangkapan layar pemilik | Dialog Akun dua kolom, kartu karakter mendatar, kolom tidak diregangkan, nama unit dua baris, teks ≥ 12 px (D-23, D-26) | selesai, diverifikasi CI |
| AUD-19 | High | Di ponsel, HUD atas dua baris dan pita tutorial menutupi peta; rak paling atas tidak terlihat dan peta terlalu kecil untuk diketuk | tangkapan layar pemilik (2026-12-13) | HUD satu baris ikon, kamera mengikuti pemain dengan peta diperbesar dan batas kamera yang memperhitungkan tinggi HUD, garis bantu cahaya ke tujuan (D-25, D-26) | selesai, diverifikasi CI |
| AUD-20 | Low | Tes e2e joystick multi-sentuh salah: `touchEnd` CDP melepas semua jari | `tests/e2e/joystick.spec.ts` | Jari kedua dilepas dengan `touchMove` | selesai (tes saja) |
| AUD-21 | Info | Mode admin baru: izin harus dicek di server | permintaan pemilik | Peran di tabel `admin_users`, cek per permintaan, konfirmasi password, 404 seragam untuk non-admin, batas laju, log audit (D-24); 32 tes keamanan | selesai |
| AUD-22 | Medium | Sebelum migrasi 0003 dijalankan, kolom `profiles.blocked_at` belum ada sehingga semua sesi akan gagal setelah deploy | `AdminSupabase.diblokir` | Galat kolom hilang (42703) dianggap "tidak diblokir"; galat lain tetap gagal-tertutup | selesai |
| AUD-23 | Low | Service worker men-cache semua halaman GET, termasuk `/admin` | `public/sw.js` | `/admin` dan `/api/` tidak pernah di-cache | selesai |
| AUD-24 | Low | Satu nilai `localStorage` rusak mereset semua pengaturan (volume, bisu, status tutorial); volume bukan angka menjadi NaN | `hydrateFromStorage` di `lib/store/game-store.ts` | Tiap kunci dibaca terpisah dan divalidasi | selesai |
| AUD-25 | Info | `prettier --check .` melaporkan 95 berkas belum diformat (34 sebelum audit; berkas baru audit ditulis tanpa memformat ulang). Bukan bagian `lint`, tidak memengaruhi perilaku | `npx prettier --check .` | Sengaja tidak diformat massal agar diff PR tetap bisa ditinjau; sebaiknya satu commit `style: prettier` terpisah setelah merge | risiko residual |

## Audit ulang 14 Desember 2026 (permintaan pemilik 13 Des 16:03 UTC)

| ID | Keparahan | Temuan | Bukti | Perbaikan | Status |
|---|---|---|---|---|---|
| AUD-26 | Medium | Pasien latar berkeliling di Gudang, Packing, Rawat Inap, dan Unit VAS, padahal pasien hanya menunggu di ruang tunggu | tangkapan layar pemilik ("Kahoca ada di tiap ruangan") | Pasien latar hanya di ruang tunggu Kasir (D-41) | selesai |
| AUD-27 | Medium | Event pasien di Unit VAS dan Rawat Inap tetap membuka cutscene dengan pasien acak sebagai pembicara, jadi pasien seolah muncul di ruangan itu | `sampaikanEvent` di `lib/game/engine.ts` | Keluhan dibawa Ezra (VAS), Suster Sooda (Rawat Inap), atau Doc Towa bila karakter Kasir di luar ruangannya; staf berjalan dulu (D-48) | selesai |
| AUD-28 | Low | Saat antrean Kasir ramai hanya karakter yang melayani; rekan apoteker diam | permintaan pemilik | Doc Towa membuka loket 2 dan melayani pasien kedua (D-41) | selesai |
| AUD-29 | Medium | Barang yang berdiri di atas perabot (monitor, telepon, kopi, kotak obat, peti) tidak punya bayangan karena lapisan bayangan digambar di bawah perabot; beberapa troli dan tanaman di lobi juga tanpa bayangan lantai | pemeriksaan per elemen `renderStationSpriteOnly` dan `LobbyDioramaCanvas` | Bayangan permukaan per barang dan bayangan lantai yang hilang ditambahkan (D-43) | selesai |
| AUD-30 | High | Di sebagian browser (Safari, Firefox tertentu) gambar diorama lobi tidak pernah muncul bila `createImageBitmap` gagal; satu unduhan aset yang gagal membuat aset jadi kotak kosong sampai halaman dimuat ulang | `getCachedImage` dengan `catch` kosong; `loadAssetIntoRegistry` tanpa coba ulang | Jatuh ke gambar biasa, coba ulang 2 kali, muat ulang saat kembali online (D-44) | selesai |
| AUD-31 | Low | Akhir tutorial langsung berpindah ke pemilihan shift tanpa transisi | permintaan pemilik | Tirai transisi bertangga dengan kartu "Tutorial selesai!" (D-45) | selesai |
| AUD-32 | Low | Di mode Mudah, pemain yang mematikan petunjuk visual tidak mendapat bantuan saat waktu menipis | permintaan pemilik | Sisa waktu ≤ setengah: jalur cahaya, sorotan, dan panah "Ambil di sini/Antar ke sini" dipaksa tampil, toast sekali (D-46) | selesai |
| AUD-33 | Medium | TTI menu di CI 2981–3397 ms (target ≤ 2500 ms). Long task terakhir berasal dari render React saat unduhan aset selesai (tiga render terpisah) dan `TalkingBust` yang memanggil `setState` tiap 95 ms | log `test:perf` CI | Satu render saat aset siap, diorama di-memo, potret bicara memakai animasi CSS (D-47). Hasil CI: lihat AUDIT_LOG | selesai, diverifikasi CI: TTI 2122–2128 ms dan 11 dari 11 target kinerja terpenuhi di 3 run berturut-turut setelah D-47 |
| AUD-34 | Info | Kurir Ezra tidak terlihat membawa paket | permintaan pemilik | Ezra mengambil paket di rak atau mobil, membawanya, dan menaruhnya di meja; kurir Gudang membawa paket ke dok (D-42) | selesai |
| AUD-35 | Low | `aria-label="Menu Utama"` ditulis langsung di komponen, bukan di kamus teks | `components/MainMenu.tsx` | Dipindah ke `pembukaMenuControl.menuUtamaAria` | selesai |
| AUD-36 | Info | Tumpukan paket di meja ruangan tetangga tidak digambar (ruangan itu dipanggang ke cache) dan kotak yang melayang ke meja di ruangan tetangga bisa sedikit terpotong | D-42 | Dicatat; hanya terlihat dari kejauhan | risiko residual |
