# Keputusan teknis

## D-01 — Dokumen audit di `docs/audit/` (2026-12-12)
`.gitignore` sebelumnya mengabaikan seluruh `docs/` (catatan internal pemilik tetap lokal). Agar temuan, log, dan laporan tes ikut ke PR tanpa membawa catatan pribadi, hanya `docs/audit/` yang dikecualikan dari ignore. Angka "sebelum" disimpan di `docs/audit/baseline.json` karena `reports/` tidak dilacak.

## D-02 — Nama game
Nama yang dipakai adalah **OmepraZone** (keputusan pemilik), menggantikan "Farmasi Simulator" di prompt audit.

## D-03 — Fitur animasi Framer Motion dimuat asinkron
`LazyMotion features={() => import("@/lib/motion-features")}` memindahkan `domAnimation` (±20 KB gzip) keluar dari JS awal. Animasi masuk menunggu fitur termuat (biasanya < 100 ms setelah hidrasi); tidak ada perubahan tampilan.

## D-04 — Pemuatan aset bertahap
- Diorama menu hanya memuat sheet diam dan duduk (13 berkas). Sheet jalan 4 arah (36 berkas, ±1,8 MB) dimuat saat browser senggang (`requestIdleCallback`); sebelum siap, pejalan digambar memakai sheet diam (tetap pixel art, tidak ada placeholder kosong).
- Tahap 2 `preloadAllAssets` (sprite pasien/staf, potret) dimulai saat browser senggang, tidak lagi bersaing dengan render menu.

## D-05 — Kompresi gambar: tidak diubah
Uji pada 131 PNG di `public/assets`: PNG8 tanpa dither mengubah piksel pada semua berkas yang lebih kecil (0 dari 17 identik), WebP lossless hanya menghemat 37 KB dari 4.714 KB (< 1 %). Karena pixel art wajib utuh dan penghematan tidak sepadan dengan mengubah semua jalur aset, PNG dipertahankan (sudah dioptimalkan di commit e977a5d).

## D-06 — Atlas sprite
Ikon UI sudah berupa atlas (`game-icon-strip`, `ui-icons`, `stat-icons`). Lima sprite item kecil (total 2,8 KB) tidak digabung: penghematan permintaan tidak berarti di HTTP/2 dan sudah di-cache service worker.

## D-07 — Audio
Semua musik dan efek disintesis dengan Web Audio (`lib/game/audio.ts`); tidak ada berkas audio yang perlu dikompres atau dimuat malas.

## D-08 — Service worker v4
Strategi aset statis diubah dari cache-first menjadi stale-while-revalidate untuk `/assets/` dan `/_next/static/`; halaman tetap network-first; `/api/*` tidak pernah di-cache. Versi cache naik ke `omeprazone-pwa-v4` sehingga cache lama dihapus saat aktivasi.

## D-09 — Pengukuran tanpa browser di lingkungan audit
Lingkungan cloud audit tidak menyediakan Chrome/Chromium (unduhan browser diblokir). Ukuran bundle diukur langsung dari hasil build (`scripts/bundle-size.mjs`, skrip `noModule` polyfill tidak dihitung karena tidak dimuat browser modern). Lighthouse, FPS, long task, dan memori diukur oleh `scripts/perf.mjs`, yang berjalan penuh di CI (GitHub Actions memasang Chromium) dan di laptop pemilik; di mesin tanpa Chrome bagian itu dicatat "dilewati" beserta alasannya, dan di CI ketiadaan browser menggagalkan suite.
