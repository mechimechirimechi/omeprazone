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

## 2026-12-12 — Fase E selesai (Lab Racik dan buku resep)

Dikerjakan:
- Data 8 resep edukasi di `lib/game/recipes.ts` (satuan "bagian", toleransi, jebakan nama mirip, peringatan, pencapaian pembuka, kesulitan 1–3).
- Mini-game murni di `lib/game/racik.ts`: ambil bahan → takar (+/− atau penggeser, langkah 0,5) → campur (tahan atau ketuk) → kemas & etiket; nilai 1–3 bintang dari ketepatan, urutan, kesalahan, dan waktu.
- Stasiun LAB RACIK dan PERPUSTAKAAN di ruangan Kasir dan Packing; pesanan racikan masuk alur resep Kasir dan order Packing; efek bintang ke Moral, Uang, Kacau, Stamina di `LAB_BALANCE`.
- Buku resep lengkap (Perpustakaan, semua resep terbaca, shift tetap berjalan) dan buku resep saku (tombol R / tombol HUD / tombol sentuh) dengan checklist otomatis dan garis target di alat takar; resep terkunci menampilkan syarat tanpa takaran.
- 8 pencapaian pembuka resep, notifikasi "Resep baru terbuka: …" dan kilau pada tombol buku saku; progres tamu di localStorage.
- Materi Lab di buku Cara Main (halaman baru) dan di langkah penutup tutorial.

Hasil tes: lint lulus, typecheck lulus, build lulus, unit 41/41 lulus (22 tes resep/racik/progres termasuk properti fast-check, 4 tes integrasi engine tanpa browser untuk Kasir & Packing), `npm audit` 0, pemindaian rahasia 0, test:perf: JS awal 192,3 KB gzip (target ≤ 200 KB).
Ditulis tetapi belum bisa dijalankan di sini: `tests/e2e/lab-racik.spec.ts` (alur racik penuh desktop & mobile, buku saku terbuka/terkunci, Perpustakaan) dan tambahan `tests/layout/layout.spec.ts` (resep racikan, tombol buku saku, Lab Racik, panel saku, buku lengkap) karena Chromium tidak tersedia (D-09).
Temuan saat tes integrasi: ringkasan dari UI sengaja dinilai terhadap resep pesanan asli (D-12), sudah sesuai rancangan.

## 2026-12-12 — Fase F selesai (login username + password dan keamanan)

Dikerjakan:
- Rute `/api/auth/register`, `/login`, `/logout`, `/me`, `/password` dan `/api/progress` (logika di `lib/auth/rute.ts`), Supabase Auth dengan email sintetis (D-14), cookie sesi `__Host-` HttpOnly, batas laju di Postgres gagal-tertutup (D-16), jawaban login seragam.
- `/api/scores` ditulis ulang (`lib/skor/rute.ts`): khusus akun, nama = username, token shift sekali pakai, zod strict (AUD-08, AUD-09, AUD-11, AUD-12).
- Migrasi `supabase/migrations/0002_auth_progress.sql`: `profiles`, `player_progress`, `auth_rate_limits`, `scores.user_id`, `scores.shift_nonce`, RLS di semua tabel. Tidak dijalankan ke produksi; langkah manual di README 6.0.
- CSP ber-nonce lewat `proxy.ts` + header keamanan di `next.config.ts` (D-15, AUD-10).
- UI: tombol Akun di menu, panel Masuk/Daftar dengan meter kekuatan dan peringatan lupa password, ganti password, keluar; rekap shift menampilkan "Skor dikirim sebagai …" atau ajakan masuk; progres buku resep disinkronkan saat login dan setelah berubah (D-20).
- `tests/security/`: aturan (14), API dengan penyedia memori (29), RLS di Postgres PGlite (10), HTTP ke `next start` hasil build (4), statis (4), Playwright browser (2). `docs/SECURITY_AUDIT.md`.
- `scripts/bundle-size.mjs` mengambil HTML dari `next start` karena halaman kini dinamis.

Hasil tes: lint lulus, typecheck lulus, build lulus, unit + security vitest 102/102 lulus, `npm audit` 0 (0 high/critical), pemindaian rahasia 0, test:perf: JS awal 194 KB gzip (target ≤ 200 KB).
Belum bisa dijalankan di sini: `tests/security/browser.spec.ts` (Playwright, Chromium tidak tersedia, D-09). RLS di Supabase asli belum terverifikasi; diuji di PGlite.


## 2026-12-12 s.d. 2026-12-13 — Fase G (audit ulang, bot, aset, UI, admin, kamera)

Dikerjakan:
- Bot headless Kasir penuh di 3 kesulitan (`tests/unit/bot-kasir.test.ts`), AUD-15.
- Aset: WebP lossless, cache-first SW v6, `Cache-Control` immutable, sprite shift disiapkan sebelum mulai (D-21, AUD-16).
- UI: gaya jendela pixel pastel untuk seluruh UI, kontras ≥ 4,5:1, tata letak rapat, dialog Akun dua kolom (D-22, D-23, AUD-17, AUD-18).
- Mode admin: peran di database, konfirmasi password, 404 seragam, batas laju, blokir akun, hapus skor, log audit, migrasi `0003_admin.sql` (belum dijalankan ke produksi), langkah manual README 6.0b (D-24, AUD-21..23).
- Permintaan pemilik 2026-12-13: HUD ponsel satu baris, layar Pilih Unit tanpa gap, kamera mengikuti pemain dengan peta diperbesar, garis bantu cahaya ke tujuan, pencahayaan tiap ruangan, untuk semua unit (D-25, D-26, AUD-19).
- Keputusan pemilik 2026-12-13: semua ruangan digabung jadi satu peta yang bisa dijelajahi, dengan notifikasi tupoksi di ruangan unit lain (D-27, `lib/game/peta-dunia.ts`, `tests/unit/peta-dunia.test.ts`, tes e2e "peta gabungan").
- Audit ulang: tidak ada `console.log`/`TODO`/`any` di kode aplikasi, listener dan timer seimbang, tidak ada `eval`/`dangerouslySetInnerHTML`, `npm audit` 0, pembacaan `localStorage` diperkuat (AUD-24), catatan format (AUD-25).

- Backlog 2026-12-13: aset tahap dua ditunda sampai lewat layar pembuka, diorama menu di-cache dan dibatasi 30 fps, kolam objek engine, 26 PNG tak terpakai dihapus (D-28); cahaya dinamis (D-29); animasi Lab Racik (D-30); kamera dan gerak pemain halus (D-31); NPC sadar dan bekerja sesuai tupoksi, datang lewat cutscene, menelepon dari ruangannya, atau menitip pesan lewat rekan (D-34); validasi skor di server dari rincian dan log aksi shift (D-35); racikan grosir dan tingkat kesulitan khusus Ruang Packing (D-36); diorama menu lebih ringan untuk TBT/TTI (D-37); staf ruangan tetangga ikut bekerja di peta gabungan (D-38).
Hasil tes lokal: lint, typecheck, build lulus; vitest unit 212/212 dan keamanan 100/100 lulus; `npm audit` 0; pemindaian rahasia 0.
E2E, layout, dan perf dijalankan oleh CI (Chromium tidak tersedia di sini, D-09).

## 2026-12-13 — Kedatangan staf lintas ruangan sebelum cutscene (D-39)

Dikerjakan:
- `caraNpcMenghubungi` mendukung `"datang_jauh"` untuk staf ruangan tetangga saat ruangan aktif tidak memiliki telepon, serta `perantaraKeluhanPasien` untuk event pasien di Gudang (`towa`) dan Ruang Packing (`ezra`).
- `PharmacyGameEngine` meminjam `StafHidup` dari `stafTetangga`, menggerakkannya lintas pintu via `cariJalurDunia` sampai bersebelahan dengan pemain baru membuka cutscene, lalu mengembalikannya pulang ke meja asal setelah cutscene ditutup (`NPC_SADAR_BALANCE.batasWaktuDatangJauhDetik = 25`).
- Teks keterangan baru `npcKeluhanPasien` ditambahkan di `lib/i18n/id.ts`.
- Tes headless lintas ruangan untuk Gudang, Ruang Packing, Unit VAS, perantara keluhan pasien, perencanaan ulang jalur, dan fallback jalur kosong ditambahkan di `tests/unit/kesadaran-npc.test.ts`.

## 2026-12-13 — Optimasi performa menu TBT ≤ 200 ms dan TTI ≤ 2500 ms (D-40)

Dikerjakan:
- Menghilangkan pembuatan `AudioContext` sinkron sebelum gestur pengguna di `lib/game/audio.ts` (`existingAudioContext`), serta menunda `LazyMotion` ke `components/MotionHost.tsx` (`dynamic`, `ssr: false`) sementara splash/menu memakai animasi CSS 3-langkah (`app/globals.css`) dengan tetap menjaga LCP terlihat sejak FCP (`*-tampak` di `LoadingScreen.tsx`).
- Memindahkan kamus gameplay 59 KB keluar dari JS awal lewat `lib/i18n/id-pembuka.ts` (direferensikan ulang oleh `lib/i18n/id.ts` sehingga kamus tetap satu sumber), `dynamic(MainMenu)`, dan impor dinamis `lib/game/assets` di `GameClientApp.tsx` (`JS awal`: `197,4 KB` → `161,8 KB` gzip).
- Mengoptimalkan `components/LobbyDioramaCanvas.tsx` dan `lib/game/shadows.ts` (`img.decode()` + `createImageBitmap` dengan pemotongan baris 0 untuk `*-sit.webp`, `ResizeObserver` tanpa forced reflow saat mount, panggangan alas 3 tahap dengan `CanvasPattern`, cache stempel elips bayangan, pembatasan 1 lencana baru per frame) serta menunda unduhan strip ikon 60 KB di `GameIconBadge` (`icon-64.png` di frame 0).
- Hasil verifikasi setelah suntingan kode terakhir: `npm run build` lulus; `npm run test:perf` 3 kali berturut-turut lolos 11/11 metrik (LH Performance `100`, LCP `772–778 ms`, TBT `5–16 ms`, TTI `2051–2055 ms`, CLS `0,016`, Transfer awal `915–975 KB`, FPS `143` / `133–135`, heap `+0,7–0,8 MB`); `typecheck` & `lint` lulus; `test:unit` `20/20` file (`217/217` tes) lulus; `test:e2e` `56` lulus (`16` dilewati sesuai proyek viewport); `test:layout` `34` lulus (`1` dilewati, `1` tes `[desktop-1080] HUD, modal pertanyaan` sempat gagal karena menangkap transisi animasi cutscene lalu lulus saat diulang); `scripts/scan-secrets.mjs` `0` temuan.

## 2026-12-14 — Pasien di ruang tunggu dan loket bantuan (D-41)

Dikerjakan:
- Pasien latar dihapus dari Gudang, Ruang Packing, Rawat Inap, dan Unit VAS; pasien hanya di ruang tunggu Kasir.
- Doc Towa membuka loket DISPENSING 2 saat antrean ramai dan melayani satu pasien sekali jalan.
- Tes baru `tests/unit/loket-bantuan.test.ts`. Unit 219/219 lulus.

## 2026-12-14 — Kurir Ezra membawa paket (D-42)

Dikerjakan:
- Titik kerja staf bisa menandai `ambil`/`taruh` paket; `PengaturStaf` menyimpan tumpukan paket per meja dan animasi pindah meja ↔ tangan.
- Rutinitas Ezra di Unit VAS (rak → MAIL RX → drive-thru) dan kedatangan Ezra di Gudang membawa kiriman ke RECEIVING DOCK.
- Tes baru `tests/unit/paket-kurir.test.ts`. Unit 221/221 lulus; lint dan typecheck bersih.

## 2026-12-14 — Bayangan barang di atas perabot dan aset lintas browser (D-43, D-44)

Dikerjakan:
- Bayangan kontak untuk setiap barang di atas meja/konter di semua ruangan dan lobby; bayangan lantai yang hilang di lobby ditambahkan.
- Diorama lobby memakai gambar biasa bila bitmap gagal atau terlambat; aset game dicoba ulang 2 kali dan dimuat lagi saat kembali online.
- Tes baru `tests/unit/aset-coba-ulang.test.ts`. Unit 222/222 dan keamanan 100/100 lulus.

## 2026-12-14 — Transisi akhir tutorial (D-45)

Dikerjakan:
- Tirai transisi bertangga dari akhir tutorial (selesai atau dilewati) ke pemilihan shift.
- Tes baru `tests/unit/tirai-transisi.test.ts`.

## 2026-12-14 — Bantuan mode Mudah setengah waktu (D-46)

Dikerjakan:
- Jalur, sorotan, dan panah "Ambil di sini/Antar ke sini" otomatis tampil di mode Mudah saat sisa waktu shift tinggal setengah, plus toast sekali.
- Tes baru `tests/unit/bantuan-mudah.test.ts`.

## 2026-12-14 — Kerja React di layar pembuka (D-47)

Dikerjakan:
- Satu render saat aset siap (bukan tiga), diorama di-memo, potret bicara memakai animasi CSS.
- Unit 225/225, keamanan 100/100, build lulus. TTI diukur ulang di CI.

## 2026-12-14 — Audit ulang: keluhan pasien di luar ruang tunggu (D-48)

Dikerjakan:
- Ditemukan pasien acak masih muncul sebagai pembicara cutscene di Unit VAS dan Rawat Inap. Sekarang keluhan dibawa Ezra (VAS) dan Suster Sooda (Rawat Inap) yang berjalan mendekat; Doc Towa menyusul bila karakter Kasir sedang di ruangan lain.
- Tes engine headless baru untuk D-46 (toast dan jalur saat petunjuk visual mati). Unit 227/227 lulus.

## 2026-12-14 — Dokumentasi audit ulang

Dikerjakan:
- `docs/audit/AUDIT.md`: temuan AUD-26 s.d. AUD-36.
- `README.md`: bagian "Pembaruan Terbaru" setelah tabel teknologi (ditempatkan di luar bagian yang diubah PR dokumentasi #1 agar tidak bentrok).
- Teks `aria-label` Menu Utama dipindah ke kamus teks.

## 2026-12-14 — Hasil CI setelah D-46 s.d. D-48

- Commit `31d6426`, `6c90187`, `c3914ff`: semua job CI lulus. Unit 227/227, keamanan 100/100, keamanan browser 2/2, E2E 56 lulus, tata letak 35 lulus.
- `test:perf`: 11 dari 11 target terpenuhi di ketiga run. TTI menu 2122–2128 ms (sebelumnya 2981–3397 ms), TBT 9–12 ms, Lighthouse 100, FPS 60 dan 56 (CPU 4×).
