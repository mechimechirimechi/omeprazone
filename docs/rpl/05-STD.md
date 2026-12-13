# 05. STD: Dokumentasi Pengujian Perangkat Lunak

Struktur dokumen mengikuti **ISO/IEC/IEEE 29119-3:2021** (*Test documentation*): rencana uji, spesifikasi desain dan kasus uji, hasil, laporan insiden, dan laporan penyelesaian uji. Teknik uji mengikuti **ISO/IEC/IEEE 29119-4:2021** (*Test techniques*). Mutu produk dinilai dengan model **ISO/IEC 25010:2023**.

Semua angka di dokumen ini berasal dari tes yang benar-benar dijalankan. Tidak ada hasil yang dikira-kira.

| Butir | Isi |
|---|---|
| Kode yang diuji | commit `2894a11`, cabang `audit/mobile-lab-auth` (13 Desember 2026), setelah mode admin dan semua perbaikan audit selesai |
| Uji di CI | GitHub Actions run [49052849022](https://github.com/mechimechirimechi/omeprazone/actions/runs/49052849022), 13 Des 2026 pukul 01:46–01:53 UTC, Ubuntu, Node.js 24, Chromium Playwright. Kesimpulan run: **lulus** |
| Uji lokal | 13 Des 2026 pukul 01:55–01:56 UTC, kontainer Linux, Node.js v22.23.5, tanpa browser (bagian browser hanya dijalankan di CI) |
| Kebutuhan acuan | [02-SRS.md](02-SRS.md) |

---

## 1. Ringkasan hasil (laporan penyelesaian uji)

| Tingkat / jenis uji | Perintah | Hasil |
|---|---|---|
| Analisis statis (lint) | `npm run lint` | lulus (exit 0), CI dan lokal |
| Pemeriksaan tipe | `npm run typecheck` | lulus (exit 0), CI dan lokal |
| Build produksi | `npm run build` | lulus (exit 0) |
| Semua tes Vitest | `npm run test:unit` | **15 berkas, 159 tes lulus, 0 gagal** (CI dan lokal): 70 tes unit di `tests/unit` dan 89 tes keamanan/integrasi di `tests/security` |
| Cakupan kode (white box) | bagian dari `test:unit` | pernyataan 70,98 %, cabang 57,94 %, fungsi 62,15 %, baris 74,15 % (CI) |
| Keamanan | `npm run test:security` | 89 tes Vitest lulus, 2 tes browser lulus, pemindai rahasia 0 temuan (289 berkas, riwayat git, 23 berkas bundle) |
| Sistem / E2E (Playwright) | `npm run test:e2e` | **54 lulus, 12 dilewati, 0 gagal** (11 skenario × 6 perangkat) |
| Tata letak dan aksesibilitas | `npm run test:layout` | **35 lulus, 1 dilewati, 0 gagal** (6 skenario × 6 perangkat) |
| Kinerja | `npm run test:perf` | 6 dari 11 metrik memenuhi target, **5 belum** (lihat §6.5) |
| Kerentanan dependensi | `npm audit` | 0 kerentanan (lokal) |

Kesimpulan: semua tes fungsional, keamanan, E2E, dan tata letak lulus. Yang belum memenuhi target adalah 5 metrik kinerja pada simulasi ponsel; ini dicatat sebagai insiden terbuka (§7).

---

## 2. Rencana uji (*Test Plan*)

### 2.1 Ruang lingkup
Diuji: logika game (stat, skor, racik, resep, pathfinding, kamera, garis bantu, tutorial, input), API akun/skor/progres/admin, kebijakan database (RLS), keamanan HTTP, alur pengguna di browser, tata letak di 6 ukuran layar, kinerja.

Tidak diuji otomatis: Supabase produksi yang sebenarnya (RLS diuji di PGlite, yaitu Postgres yang berjalan di dalam proses tes), metrik kinerja di ponsel fisik (diuji dengan simulasi Lighthouse dan perlambatan CPU), dan pengujian penerimaan oleh pemain sungguhan.

### 2.2 Tingkat dan jenis uji
| Tingkat | Alat | Lokasi tes |
|---|---|---|
| Unit | Vitest 5, fast-check (uji berbasis properti) | `tests/unit/*.test.ts` |
| Integrasi | Vitest + penyedia memori, PGlite untuk SQL | `tests/unit/engine-lab.test.ts`, `tests/security/api.test.ts`, `admin.test.ts`, `rls.test.ts` |
| Sistem (E2E) | Playwright | `tests/e2e/*.spec.ts` |
| Tata letak & aksesibilitas | Playwright + axe-core | `tests/layout/layout.spec.ts` |
| Keamanan | Vitest, Playwright, `scripts/scan-secrets.mjs` | `tests/security/*` |
| Kinerja | Lighthouse + Playwright, `scripts/perf.mjs` | |
| Ketahanan (bot) | bot headless yang memainkan shift penuh | `tests/unit/bot-kasir.test.ts` |

### 2.3 Teknik uji (ISO/IEC/IEEE 29119-4)
| Teknik | Dipakai untuk |
|---|---|
| Partisi ekuivalensi (ECP) | username dan password sah/tidak sah, peran pengguna (tamu, pemain, admin) |
| Analisis nilai batas (BVA) | panjang username 2/3/20/21, password di bawah 10 karakter dan di atas 72 byte, batas laju ke-5/ke-6 dan ke-30/ke-31, shift minimal 8 detik |
| Transisi keadaan | tahap racik, fase pasien, telepon, layar aplikasi |
| Tabel keputusan | kondisi game over, aturan bintang skor |
| Skenario (*use case*) | E2E dari menu sampai shift dan Lab Racik |
| Uji berbasis properti | stat selalu 0–100, skor bulat dan dalam batas, racik tidak pernah rusak oleh urutan aksi acak, langkah A* bertetangga |
| Cakupan pernyataan dan cabang (white box) | modul inti di `lib/game/*` dan `lib/auth/*` |
| Uji jalur dasar (basis path) | fungsi game over, bintang skor, aksi racik |

### 2.4 Lingkungan uji
| Lingkungan | Rincian |
|---|---|
| CI | GitHub Actions `ubuntu-latest`, Node.js 24, Chromium dari `npx playwright install --with-deps chromium`, server `next start` di port 3100 dengan `E2E_ALLOW=1`, tanpa kunci Supabase (layanan akun memakai penyedia memori di tes) |
| Perangkat Playwright | `desktop-720`, `desktop-1080`, `mobile-640`, `iphone-844`, `pixel-851`, `tablet-1024` (`playwright.config.ts`) |
| Lokal | kontainer Linux, Node.js v22.23.5, tanpa browser |

### 2.5 Kriteria masuk dan keluar
- Masuk: build produksi lulus, lint dan typecheck lulus.
- Keluar: semua tes fungsional, keamanan, E2E, dan tata letak lulus; 0 temuan rahasia; 0 kerentanan dependensi. Metrik kinerja yang belum memenuhi target dicatat sebagai insiden dan tidak menghentikan rilis (keputusan proyek: `test:perf` menulis laporan, bukan memblokir).

---

## 3. Pengujian black box

Kolom **Hasil aktual** dan **Status** berasal dari run CI 49052849022 dan run lokal 13 Desember 2026. Semua tes di bawah lulus di kedua run (E2E dan tes browser hanya di CI).

### 3.1 Akun (ECP dan BVA)
| ID | Fitur | Teknik | Masukan | Hasil yang diharapkan | Hasil aktual | Status | Tes |
|---|---|---|---|---|---|---|---|
| BB-01 | Validasi username | ECP | `Apoteker_01` | diterima, dinormalkan jadi `apoteker_01` | sesuai | Lulus | `aturan.test.ts` |
| BB-02 | Panjang username | BVA | 2, 3, 20, 21 karakter `a` | 2 ditolak (pendek), 3 dan 20 diterima, 21 ditolak (panjang) | sesuai | Lulus | `aturan.test.ts` |
| BB-03 | Karakter username | ECP | `nama spasi`, `<script>`, `héllo` | ditolak (karakter) | sesuai | Lulus | `aturan.test.ts` |
| BB-04 | Nama cadangan | ECP | `admin`, `omeprazone` | ditolak (cadangan) | sesuai | Lulus | `aturan.test.ts` |
| BB-05 | Panjang password | BVA | `Pendek1!` (8 karakter); 40 × `é` (80 byte); frasa 23 karakter | 8 karakter ditolak (minimal 10), 80 byte ditolak (maks 72), frasa diterima | sesuai | Lulus | `aturan.test.ts` |
| BB-06 | Password lemah | ECP | `password123`, karakter berulang, karakter berurutan, password yang memuat username | semua ditolak | sesuai | Lulus | `aturan.test.ts` |
| BB-07 | Masuk gagal | ECP | username tak dikenal; password salah | 401 dengan pesan yang sama persis | sesuai | Lulus | `api.test.ts` |
| BB-08 | Tebak password per akun | BVA | 5 kali salah, lalu password benar | percobaan ke-6 dijawab 429 dengan `Retry-After` | sesuai | Lulus | `api.test.ts` |
| BB-09 | Tebak password per IP | BVA | 31 percobaan dari satu IP | percobaan ke-31 dijawab 429 | sesuai | Lulus | `api.test.ts` |
| BB-10 | Batas daftar per IP | BVA | 6 pendaftaran dari satu IP | 5 kali 201, ke-6 dijawab 429 | sesuai | Lulus | `api.test.ts` |
| BB-11 | Pengaman permintaan | ECP | Origin lain; tipe bukan JSON; badan terlalu besar; JSON rusak | 403; 415; 413; 400 | sesuai | Lulus | `api.test.ts` |
| BB-12 | Ganti password | skenario | sesi aktif, password lama benar | berhasil, semua sesi lama dicabut | sesuai | Lulus | `api.test.ts` |

### 3.2 Skor dan progres
| ID | Fitur | Teknik | Masukan | Hasil yang diharapkan | Hasil aktual | Status | Tes |
|---|---|---|---|---|---|---|---|
| BB-13 | Skor tamu | ECP | kirim skor tanpa sesi | 401, skor hanya lokal | sesuai | Lulus | `api.test.ts` |
| BB-14 | Nama di papan | ECP | skor dengan field `player_name` dari klien; skor tanpa field itu | ditolak; nama di papan = username sesi | sesuai | Lulus | `api.test.ts` |
| BB-15 | Token shift | ECP/BVA | token palsu; token dari shift yang terlalu singkat (< 8 detik) | keduanya 403 | sesuai | Lulus | `api.test.ts` |
| BB-16 | Batas kewajaran | BVA | `score` 9.999.999; `served` 99.999 | 400 (melebihi skema); 422 (tidak wajar) | sesuai | Lulus | `api.test.ts` |
| BB-17 | Skor ganda | transisi | token yang sama dikirim 2 kali; nonce sama setelah batas laju direset | 409 / 429; 409 | sesuai | Lulus | `api.test.ts` |
| BB-18 | Privasi papan | ECP | `GET /api/scores` | tidak memuat `user_id` atau nonce | sesuai | Lulus | `api.test.ts` |
| BB-19 | Progres akun | ECP | tamu; id resep asing; akun lain | 401; ditolak skema; tidak terlihat | sesuai | Lulus | `api.test.ts` |

### 3.3 Mode admin
| ID | Fitur | Teknik | Masukan | Hasil yang diharapkan | Hasil aktual | Status | Tes |
|---|---|---|---|---|---|---|---|
| BB-20 | Akses bukan admin | ECP | tamu; pemain biasa; pemain dengan cookie admin curian | semua rute admin 404 | sesuai | Lulus | `admin.test.ts` |
| BB-21 | Konfirmasi password | ECP/BVA | password salah; 5 kali salah | 401; 429 walau password benar | sesuai | Lulus | `admin.test.ts` |
| BB-22 | Cookie mode admin | ECP | diubah, dipalsukan, kedaluwarsa, milik admin lain | ditolak; mode berakhir setelah 30 menit | sesuai | Lulus | `admin.test.ts` |
| BB-23 | Blokir akun | skenario | admin memblokir pemain, lalu membuka blokir | sesi pemain langsung tidak berlaku dan tidak bisa masuk; buka blokir memulihkan; log tercatat | sesuai | Lulus | `admin.test.ts` |
| BB-24 | Batas blokir | ECP | blokir diri sendiri; blokir admin lain | ditolak | sesuai | Lulus | `admin.test.ts` |
| BB-25 | Hapus skor | skenario | hapus skor ada; id tak dikenal | skor hilang dan log tercatat; 404 | sesuai | Lulus | `admin.test.ts` |

### 3.4 Gameplay (tabel keputusan, transisi keadaan, skenario)
| ID | Fitur | Teknik | Masukan | Hasil yang diharapkan | Hasil aktual | Status | Tes |
|---|---|---|---|---|---|---|---|
| BB-26 | Game over dini | tabel keputusan | stat awal; tenaga 0; moral 0; kacau 100 | tidak berakhir; `tenaga_habis`; `moral_habis`; `kacau_penuh` | sesuai | Lulus | `stats-scoring.test.ts` |
| BB-27 | Potongan skor | ECP | hasil shift yang sama, dengan dan tanpa game over dini | skor dengan game over dini lebih kecil | sesuai | Lulus | `stats-scoring.test.ts` |
| BB-28 | Racik sempurna | skenario | takaran tepat untuk tiap dari 8 resep | 3 bintang | sesuai | Lulus | `lab-racik.test.ts` |
| BB-29 | Bahan jebakan | transisi | ambil bahan bernama mirip | ditolak, salah ambil +1, tidak masuk daftar | sesuai | Lulus | `lab-racik.test.ts` |
| BB-30 | Aksi di luar tahap | transisi | aksi takar saat tahap ambil, dsb. | diabaikan, state tetap | sesuai | Lulus | `lab-racik.test.ts` |
| BB-31 | Tutorial | skenario | jalankan semua langkah | dapat diselesaikan dari awal sampai tamat | sesuai | Lulus | `tutorial-input.test.ts` |
| BB-32 | Simpan pengaturan | ECP | satu nilai `localStorage` rusak | kunci lain tetap terbaca, nilai rusak diabaikan | sesuai | Lulus | `store-penyimpanan.test.ts` |

### 3.5 Sistem di browser (E2E, 6 perangkat)
| ID | Skenario | Perangkat | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| BB-33 | Muat → menu → shift berjalan | 6 | tanpa galat di console | sesuai | Lulus 6/6 |
| BB-34 | WASD menggerakkan karakter | 2 desktop (4 layar sentuh dilewati) | posisi berubah | sesuai | Lulus 2/2 |
| BB-35 | Joystick sesuai arah, dead zone, multitouch dengan Jeda dan Aksi | 4 layar sentuh (2 desktop dilewati) | arah benar, geseran kecil diabaikan, dua jari bekerja | sesuai | Lulus 16/16 |
| BB-36 | Tab disembunyikan | 6 | game terjeda otomatis | sesuai | Lulus 6/6 |
| BB-37 | Rotasi / ubah ukuran | 6 | state tidak rusak | sesuai | Lulus 6/6 |
| BB-38 | Kamera | 6 | peta diperbesar, karakter selalu di dalam pandangan | sesuai | Lulus 6/6 |
| BB-39 | Lab Racik penuh | 6 | racikan diserahkan dengan 3 bintang | sesuai | Lulus 6/6 |
| BB-40 | Buku saku resep | 6 | resep yang belum terbuka tampil terkunci tanpa takaran | sesuai | Lulus 6/6 |
| BB-41 | CSP di browser | desktop-720 | game bisa dimulai tanpa pelanggaran CSP | sesuai | Lulus |
| BB-42 | Daftar lewat UI | desktop-720 | cookie HttpOnly tidak terbaca `document.cookie`; username berisi XSS ditolak dan tampil sebagai teks | sesuai | Lulus |

Total E2E: 11 skenario × 6 perangkat = 66 kasus, 54 lulus, 12 dilewati karena tidak berlaku (keyboard tidak diuji di layar sentuh, joystick tidak diuji di desktop).

### 3.6 Tata letak dan aksesibilitas (6 perangkat)
Setiap layar diperiksa otomatis: teks minimal 12 px, tidak ada teks terpotong, tidak ada elemen keluar layar, kontras warna ≥ 4,5:1 dan aturan axe-core lainnya.

| Skenario | Hasil |
|---|---|
| Layar muat dan menu | 6/6 lulus |
| Pilih peran, papan peringkat, pengaturan, buku cara main | 6/6 lulus |
| HUD, modal pertanyaan, event, telepon, rekap | 6/6 lulus |
| Tutorial | 6/6 lulus |
| Lab Racik, buku resep saku, perpustakaan | 6/6 lulus |
| Dialog Akun muat tanpa gulir | 5/5 lulus, 1 dilewati (`mobile-640`: tinggi layar di bawah 390 px, di luar target) |

---

## 4. Pengujian white box

### 4.1 Cakupan kode
Diukur oleh Vitest dengan penyedia v8 pada berkas yang dipilih di `vitest.config.ts` (modul logika inti dan seluruh `lib/auth`).

| Ukuran | CI (`2894a11`) | Lokal (`2894a11`) |
|---|---|---|
| Pernyataan | 70,98 % (888/1251) | 71,06 % (889/1251) |
| Cabang | 57,94 % (503/868) | 58,17 % (505/868) |
| Fungsi | 62,15 % (156/251) | 62,15 % (156/251) |
| Baris | 74,15 % (769/1037) | 74,25 % (770/1037) |

Selisih kecil antara CI dan lokal berasal dari jalur acak uji berbasis properti (fast-check membuat masukan acak di tiap run).

Cakupan per berkas (run lokal):

| Berkas | Pernyataan | Cabang | Fungsi | Baris |
|---|---|---|---|---|
| `lib/game/stats.ts` | 100 % | 100 % (22/22) | 100 % | 100 % |
| `lib/game/pathfinding.ts` | 95,4 % | 90,62 % (58/64) | 100 % | 98,55 % |
| `lib/game/racik.ts` | 93,51 % | 84,61 % (77/91) | 93,33 % | 96,62 % |
| `lib/game/recipes.ts` | 94,11 % | 80 % (4/5) | 87,5 % | 92,85 % |
| `lib/game/balance.ts` | 91,89 % | tidak ada cabang | 66,66 % | 91,89 % |
| `lib/game/scoring.ts` | 87,5 % | 68,18 % (15/22) | 50 % | 87,5 % |
| `lib/game/resep-progress.ts` | 86,44 % | 82,6 % (38/46) | 88,88 % | 87,75 % |
| `lib/game/tutorial.ts` | 73,33 % | 51,21 % (21/41) | 81,25 % | 80,76 % |
| `lib/game/input.ts` | 37,25 % | 27,16 % (22/81) | 47,36 % | 37,23 % |
| `lib/game/input-terpadu.ts` | 39,47 % | 11,53 % (3/26) | 44,44 % | 40,54 % |
| `lib/auth/aturan.ts` | 92,59 % | 88,15 % (67/76) | 100 % | 100 % |
| `lib/auth/http.ts` | 92,3 % | 81,81 % (27/33) | 88,88 % | 97,82 % |
| `lib/auth/rute.ts` | 89,74 % | 78,75 % (63/80) | 75 % | 97,52 % |
| `lib/auth/sesi.ts` | 85,71 % | 84,21 % (16/19) | 62,5 % | 95,23 % |
| `lib/auth/penyedia-memori.ts` | 94,66 % | 71,27 % (67/94) | 88,88 % | 96,09 % |
| `lib/auth/layanan.ts` | 47,05 % | 35,71 % (5/14) | 50 % | 61,53 % |
| `lib/auth/klien.ts` | 15,15 % | 0 % (0/18) | 0 % | 19,23 % |
| `lib/auth/penyedia-supabase.ts` | 1,86 % | 0 % (0/136) | 0 % | 2,38 % |
| `lib/auth/konfigurasi.ts`, `skema.ts`, `penyedia.ts` | 100 % | tidak ada cabang | 100 % | 100 % |

Catatan cakupan rendah:
- `penyedia-supabase.ts` hanya berjalan dengan Supabase sungguhan, yang tidak tersedia di tes (keputusan D-19). Kebijakan SQL-nya tetap diuji lewat `rls.test.ts` di PGlite, dan logika rute diuji lewat penyedia memori.
- `klien.ts` berjalan di browser dan diuji tidak langsung lewat E2E dan tes browser.
- `input.ts` dan `input-terpadu.ts` banyak bergantung pada kejadian DOM; jalurnya diuji lewat E2E keyboard dan joystick.

### 4.2 Uji jalur dasar (*basis path*)
Kompleksitas siklomatik dihitung dengan V(G) = jumlah keputusan + 1.

**a. `checkEarlyGameOver(stats)`** (`lib/game/stats.ts`), 3 keputusan, V(G) = 4.

| Jalur | Kondisi | Keluaran | Kasus uji |
|---|---|---|---|
| P1 | tenaga ≤ 0 | `tenaga_habis` | `{ tenaga: 0 }` |
| P2 | tenaga > 0, moral ≤ 0 | `moral_habis` | `{ moral: 0 }` |
| P3 | tenaga > 0, moral > 0, kacau ≥ 100 | `kacau_penuh` | `{ kacau: 100 }` |
| P4 | semua aman | `null` | stat awal |

Keempat jalur diuji eksplisit di `stats-scoring.test.ts` ("game over dini untuk ketiga kondisi"). Cakupan cabang berkas 100 %.

**b. Penentuan bintang di `calculateShiftScoreBreakdown`** (`lib/game/scoring.ts`), 5 keputusan, V(G) = 6.

| Jalur | Kondisi | Bintang |
|---|---|---|
| P1 | tidak game over, skor ≥ 1200 | 3 |
| P2 | tidak game over, 750 ≤ skor < 1200 | 2 |
| P3 | tidak game over, 350 ≤ skor < 750 | 1 |
| P4 | tidak game over, skor < 350 | 0 |
| P5 | game over dini, skor ≥ 750 | 1 |
| P6 | game over dini, skor < 750 | 0 |

Jalur ini dilalui oleh uji berbasis properti "skor dalam batas, integer, tanpa NaN" yang membangkitkan masukan acak (termasuk keempat alasan game over) dan memeriksa bintang selalu 0–3. Tidak ada tes yang memeriksa nilai bintang tertentu untuk tiap jalur, dan cakupan cabang berkas ini 68,18 %. Ini dicatat sebagai celah (§7, INC-05).

**c. Aksi `ambil` di `reduksiRacik`** (`lib/game/racik.ts`), 6 keputusan, V(G) = 7.

| Jalur | Kondisi | Hasil | Kasus uji |
|---|---|---|---|
| P1 | tahap bukan `ambil` | state tetap | "aksi di luar tahapnya diabaikan" |
| P2 | bahan tidak ada di rak | state tetap | uji properti aksi acak |
| P3 | bahan sudah ditolak | state tetap | uji properti aksi acak |
| P4 | bahan bukan bagian resep (jebakan) | ditolak, salah ambil +1 | "jebakan diambil: ditolak…" |
| P5 | bahan sudah diambil | pesan "sudah diambil" | uji properti aksi acak |
| P6 | bahan benar, belum lengkap | tetap tahap `ambil` | "racikan sempurna…" |
| P7 | bahan benar, lengkap | pindah ke `takar` | "racikan sempurna…" |

**d. Bintang di `nilaiRacik`** (`lib/game/racik.ts`), V(G) = 3 untuk percabangan bintang.

| Jalur | Kondisi | Bintang | Kasus uji |
|---|---|---|---|
| P1 | skor ≥ 0,85 dan semua takaran dalam toleransi | 3 | "racikan sempurna untuk semua resep → 3 bintang" |
| P2 | skor ≥ 0,6 (tidak memenuhi P1) | 2 | "urutan ambil salah menurunkan skor…", "waktu lama menurunkan skor…" |
| P3 | lainnya | 1 | uji properti "nilai selalu dalam batas…" |

---

## 5. Pengujian keamanan

| Area | Isi tes | Jumlah | Hasil |
|---|---|---|---|
| API akun, skor, progres | daftar, masuk, batas laju, CSRF, tipe, ukuran, gagal-tertutup, skor, progres | 29 | lulus |
| Mode admin | 404 untuk bukan admin, konfirmasi password, cookie, batas laju, aksi, log | 21 | lulus |
| Aturan username dan password | panjang, karakter, cadangan, kata kasar, password umum | 14 | lulus |
| RLS (PGlite) | RLS aktif di semua tabel, pemilik saja, kolom tersembunyi, tidak bisa ditulis klien, fungsi admin terkunci | 16 | lulus |
| Server produksi | CSP ber-nonce, header keamanan, API `default-src 'none'`, CORS tertutup, `/admin` 404 untuk bukan admin | 5 | lulus |
| Statis | tanpa `dangerouslySetInnerHTML`/`eval`, kode klien tidak menyentuh kunci server, `.env*` diabaikan git, CSP produksi tanpa `unsafe-eval` | 4 | lulus |
| Browser | CSP tanpa pelanggaran; cookie HttpOnly dan XSS username | 2 | lulus |
| Pemindai rahasia | 289 berkas, riwayat git, 23 berkas bundle | 0 temuan | lulus |
| Dependensi | `npm audit` | 0 kerentanan | lulus |

Risiko sisa yang tidak bisa diuji otomatis di sini: RLS belum diuji pada Supabase sungguhan, batas per-IP bawaan Supabase Auth, admin tanpa 2FA, dan akun tanpa pemulihan password (lihat [03-SDD.md §8](03-SDD.md#8-desain-keamanan)).

## 6. Pengujian lainnya

### 6.1 Integrasi
- `engine-lab.test.ts` (4 tes): engine + peran Kasir/Packing + Lab Racik + progres resep bekerja bersama.
- `api.test.ts` dan `admin.test.ts`: rute API + layanan akun + batas laju + token, memakai penyedia memori.
- `rls.test.ts`: migrasi SQL asli dijalankan di PGlite, lalu hak akses diuji sebagai `anon`, `authenticated`, dan `service_role`.

### 6.2 Ketahanan (bot headless)
`bot-kasir.test.ts`, 10 tes, semua lulus:
- bot rajin menyelesaikan shift Kasir penuh di Mudah, Sedang, Sulit;
- bot ceroboh (galat 60 %) tetap menghasilkan angka sah di tiga kesulitan;
- bot diam berakhir dengan game over dini dan alasan yang benar di tiga kesulitan;
- heap stabil setelah beberapa shift berturut-turut.

### 6.3 Kamera dan garis bantu
`kamera-pemandu.test.ts`, 15 tes, semua lulus: ukuran pandang di ponsel 851×393 dan desktop 1280×720, batas kamera dengan HUD, gerak halus yang tidak bergantung FPS, konversi titik layar ke dunia, titik garis bantu mengikuti belokan jalur.

### 6.4 Anggaran aset
`aset.test.ts`, 2 tes, lulus: semua berkas di manifest ada, sprite memakai WebP, ukuran tahap 1 dan total di bawah anggaran.

### 6.5 Kinerja (CI, 13 Des 2026)
Diukur oleh `scripts/perf.mjs` di runner CI dengan simulasi Lighthouse mobile (jaringan 4G simulasi) dan perlambatan CPU 4× lewat Chromium. Ini bukan pengukuran di ponsel fisik.

| Metrik | Hasil | Target | Status |
|---|---|---|---|
| JS awal sampai menu (gzip) | 195,4 KB | ≤ 200 KB | memenuhi |
| Lighthouse Performance (mobile, menu) | 78 | ≥ 90 | **belum** |
| LCP | 842 ms | ≤ 2500 ms | memenuhi |
| TBT | 1041 ms | ≤ 200 ms | **belum** |
| CLS | 0,006 | ≤ 0,05 | memenuhi |
| Transfer awal (total byte Lighthouse) | 1207 KB | ≤ 1024 KB | **belum** |
| Waktu sampai interaktif (4G simulasi) | 7337 ms | ≤ 2500 ms | **belum** |
| FPS bermain (desktop) | 60 | ≥ 55 | memenuhi |
| FPS bermain (CPU 4×) | 54 | ≥ 30 | memenuhi |
| Rata-rata long task saat bermain (CPU 4×) | 302 ms | ≤ 100 ms | **belum** |
| Pertumbuhan heap setelah shift penuh dipercepat | 0,6 MB | ≤ 15 MB | memenuhi |

Pengukuran lokal (tanpa browser) mendapat JS awal 195,4 KB gzip, CSS 9,7 KB gzip, dan seluruh chunk JS 347,3 KB gzip.

---

## 7. Laporan insiden (*Test Incident Report*)

| ID | Ditemukan | Uraian | Tingkat | Status di `2894a11` |
|---|---|---|---|---|
| INC-01 | CI `ba6de7d`, 12 Des 2026 | `test:layout` 11 gagal: teks 11 px di langkah Lab Racik (6 perangkat), nama unit terpotong di Pilih Unit (3 ponsel), dialog Akun perlu gulir (2 ponsel) | Sedang | **Selesai** (commit `2b220bb`) |
| INC-02 | CI `fb25ec8`, 13 Des 2026 | `test:layout` 7 gagal: subjudul Perpustakaan terpotong (6 perangkat); kontras 3,09:1 pada bilah vitalitas kritis yang berkedip di rekap (tablet) | Sedang | **Selesai** (commit `35defb0`, `2894a11`) |
| INC-03 | Audit AUD-24 | satu nilai `localStorage` rusak mereset semua pengaturan | Rendah | **Selesai** (commit `f5b968b`, tes `store-penyimpanan.test.ts`) |
| INC-04 | CI `2894a11`, 13 Des 2026 | 5 metrik kinerja di luar target: Lighthouse 78, TBT 1041 ms, transfer awal 1207 KB, TTI 7337 ms, long task 302 ms | Sedang | **Terbuka** |
| INC-05 | analisis white box | jalur bintang skor tidak diuji dengan nilai pasti; cakupan cabang `scoring.ts` 68,18 % | Rendah | **Terbuka** (saran: tambah tes tabel keputusan untuk 6 jalur) |

Riwayat run CI di cabang ini: `ba6de7d` gagal di uji tata letak (11 kasus), `fb25ec8` gagal di uji tata letak (7 kasus), `2894a11` **lulus semua**.

---

## 8. Evaluasi mutu ISO/IEC 25010:2023

| Karakteristik | Sub-karakteristik yang diuji | Bukti | Penilaian |
|---|---|---|---|
| Kesesuaian fungsional | kelengkapan, ketepatan | 159 tes Vitest, 54 kasus E2E, 42 kasus black box di §3 | Baik: semua lulus |
| Efisiensi kinerja | perilaku waktu, pemakaian sumber daya | §6.5: FPS 60 / 54, heap +0,6 MB, JS awal 195,4 KB | Cukup: lancar saat bermain, tetapi pemuatan awal di ponsel lambat (5 metrik belum memenuhi target) |
| Kompatibilitas | koeksistensi, interoperabilitas | 6 profil perangkat Playwright; API JSON standar | Baik |
| Kemampuan interaksi (dulu *usability*) | operabilitas, perlindungan dari kesalahan, keterlibatan, inklusivitas | `test:layout` 35/35 (teks ≥ 12 px, tanpa terpotong, kontras ≥ 4,5:1, axe), tutorial bisa diselesaikan | Baik |
| Keandalan | kematangan, toleransi kesalahan | bot 10/10, game tetap jalan tanpa Supabase, layanan gagal-tertutup 503, `localStorage` rusak tidak mereset semua | Baik |
| Keamanan | kerahasiaan, integritas, akuntabilitas, autentisitas, ketahanan | 89 + 2 tes keamanan, 0 rahasia, 0 kerentanan, log audit admin | Baik, dengan risiko sisa di §5 |
| Kemudahan pemeliharaan | modularitas, kemampuan diuji, kemampuan dianalisis | TypeScript strict, lint lulus, angka terpusat di `balance.ts`, penyedia memori untuk tes | Baik; cakupan cabang total 57,94 % masih bisa dinaikkan |
| Fleksibilitas (dulu *portability*) | adaptabilitas, kemudahan instalasi | PWA, 6 ukuran layar, deploy Vercel | Baik |
| Keselamatan | peringatan bahaya | pernyataan "bukan nasihat medis", takaran dalam satuan permainan | Sesuai untuk game edukasi |

---

## 9. Cara mengulang pengujian

```bash
npm ci
npx playwright install --with-deps chromium   # sekali, untuk E2E/layout/kinerja
npm run test:all    # lint, typecheck, build, unit, keamanan, e2e, layout, kinerja, lalu laporan
```

Perintah per bagian ada di tabel §1. Laporan HTML dan JSON ditulis ke folder `reports/` (tidak di-commit), dan ringkasan terakhir ke `docs/audit/TEST_REPORT.md`.

## Rujukan
- ISO/IEC/IEEE 29119-3:2021, *Software and systems engineering — Software testing — Part 3: Test documentation*.
- ISO/IEC/IEEE 29119-4:2021, *Software and systems engineering — Software testing — Part 4: Test techniques*.
- ISO/IEC 25010:2023, *Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model*.
- McCabe, T. J. (1976). A Complexity Measure. *IEEE Transactions on Software Engineering*, SE-2(4), 308–320.
