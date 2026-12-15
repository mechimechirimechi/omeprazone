# HANDOFF STATUS — Antigravity → Claude Code

Terakhir diperbarui: **2026-12-16** (sudah digabung ke `main`, lihat bagian Pembaruan Claude Code di bawah)

> **PENTING UNTUK AGENT LAIN (Claude Code):**
> Seluruh task di bawah ini **SUDAH SELESAI DIKERJAKAN DAN DI-PUSH**. **JANGAN** mengerjakan ulang item-item berikut; silakan langsung fokus ke task terpisah milikmu (**styling font/spacing global** dan **kode keamanan backend / security audit**).

---

## Task yang Sudah Selesai & Di-Push

1. **Sistem Pengenalan Fitur 2 Tahap via Event Cutscene (Berlaku di Semua 5 Level / Unit Tupoksi)**
   - **Tahap 1 — Cutscene Prolog Sekilas (2 Slide Berikon):** Muncul di awal permainan sebelum waktu shift berjalan, dilengkapi strip ikon alur visual dan tombol **Lewati Panduan (*Skip Cutscene*)** (`[Esc]` / klik).
   - **Tahap 2 — 20+ Cutscene Kontekstual Satu per Satu di Semua Level:** Mencakup 100% unit tupoksi (**Kasir**, **Gudang**, **Rawat Inap**, **Unit VAS**, **Ruang Packing**) serta seluruh fitur lintas-level (**Cold Chain 2–8°C**, **Lab Racik & Buku Resep HP**, **Batch Grosir**, **Pantri**, **Telepon Berdering**, **Loket Bantuan 2**, dan **Peta Gabungan Lintas Ruang**), menjelaskan *kapan dipakai, untuk kondisi apa, dan cara pakainya* secara ringkas (maksimal 1–2 kalimat pendek + 3 chip ikon visual) tanpa *soft-lock* (jam shift & kesabaran pasien dibekukan selama cutscene tampil).
   - **Hapus Dinding Teks / Buku Panduan Pasif:** `HowToPlayBook.tsx` dirombak menjadi dek kartu aksi visual ringkas berbasis ikon + tombol reset/putar ulang cutscene; dialog panjang di `id.ts` dipangkas ke maksimal 1–2 kalimat padat.

2. **Perombakan UX Mekanik Racik Obat (`LabRacikModal.tsx`)**
   - Indikator 4 langkah berikon (`1. Ambil` → `2. Takar` → `3. Campur` → `4. Kemas`), slot urutan bahan visual `#1 → #2` di atas rak, *highlight* emas pada bahan resep berikutnya di rak (membedakan bahan wajib dari jebakan LASA tanpa menebak buta), zona hijau target visual + indikator status `PAS! / Kurang / Lebih` + tombol `Isi Pas` pada alat takar, indikator persentase homogen berubah warna saat mengaduk, lencana `✓` wadah yang cocok, serta tombol langsung **`HP Resep`** di header Lab Racik.

3. **Integrasi Buku Resep (Perpustakaan Online) & Tupoksi di HP In-Game (`HpModal.tsx`)**
   - Aplikasi **`SusiPhone`** (`[B]` di keyboard, tombol `HP` di HUD atas, tombol sentuh HP di mobile, serta tombol `HP Resep` dari dalam layar Lab Racik) dapat dibuka kapan saja selama bermain — termasuk tepat di atas layar Lab Racik tanpa me-reset progres racikan.
   - Berisi **Buku Resep (Perpustakaan Online)** berbasis ikon bahan & hasil sediaan (pencarian instan, filter bentuk `Cair / Salep / Serbuk`, pin otomatis resep `TUGAS AKTIF` beserta pengali batch grosir `×N`, dan tag jebakan nama mirip) serta tab **Daftar Tupoksi Unit & Putar Ulang Cutscene**.

4. **Perbaikan NPC Pasien & Pose Tangan Kurir (`kasir.ts`, `engine.ts`, `assets.ts`)**
   - **Bug NPC Pasien Double (`FIXED`):** Pool karakter pasien kini memeriksa `queue`, `pasienLoket2` (Loket Bantuan Doc Towa), `departingNpcs`, dan pasien latar (`haru`, `miko`) sekaligus menunda spawn bila seluruh karakter unik masih berada di layar — 0 duplikasi karakter pasien.
   - **Pasangan Pasien `riel` & `rein` (`DONE`):** Selalu datang bersamaan, selalu memilih dua kursi tunggu yang bersebelahan (`|colA - colB| === 1`), serta selalu berjalan/menunggu berdekatan kecuali saat salah satu sedang antre/dilayani obat di loket (dan saling menunggu sebelum keluar pintu berdampingan).
   - **Sprite Tangan Kurir `courier` / `ezra` Mengangkat Paket (`FIXED`):** Ditambahkan sheet `public/assets/characters/ezra-carry.webp` (`npc-ezra-carry`, 5 arah) dan genggaman tangan piksel di tepi kotak paket sehingga tangan kurir benar-benar mengangkat dan memegang paket di Gudang maupun VAS.

---

## Daftar File yang Diubah / Ditambahkan (Jangan Dikerjakan Ulang)

- `lib/game/pengenalan-cutscene.ts` *(baru — mesin cutscene pengenalan 2 tahap & pelacak tupoksi 5 unit)*
- `components/HpModal.tsx` *(baru — aplikasi HP in-game: Buku Resep Perpustakaan Online & Tupoksi)*
- `components/EventCutscene.tsx` *(strip ikon visual, pembekuan timer pengenalan, tombol Skip Cutscene)*
- `components/LabRacikModal.tsx` *(perombakan UX racik obat 4 langkah visual + integrasi tombol HP Resep)*
- `components/HowToPlayBook.tsx` *(kartu referensi visual berbasis ikon pengganti buku teks pasif)*
- `components/GameStage.tsx`, `components/GameHud.tsx`, `components/TouchControls.tsx`, `components/CharacterSpritePreview.tsx`
- `lib/game/engine.ts`, `lib/game/e2e.ts`, `lib/game/gameplay-types.ts`, `lib/game/assets.ts`, `lib/game/balance.ts`
- `lib/game/roles/kasir.ts`, `lib/game/roles/gudang.ts`, `lib/game/roles/rawat-inap.ts`, `lib/game/roles/vas.ts`, `lib/game/roles/packing.ts`
- `lib/i18n/id.ts`, `lib/store/game-store.ts`
- `public/assets/characters/riel-sit.webp`, `public/assets/characters/rein-sit.webp`, `public/assets/characters/ezra-carry.webp`
- `tests/unit/pasangan-pasien.test.ts`, `tests/unit/pengenalan-cutscene.test.ts`, `tests/unit/aset.test.ts`

*(Catatan batasan terjaga: `app/globals.css`, konfigurasi font/spacing global, serta seluruh route backend/keamanan `app/api/*`, `lib/auth/*`, `lib/skor/*`, `next.config.*`, dan `supabase/*` **tidak disentuh sama sekali**.)*

---

## Pembaruan Claude Code — 16 Des 2026 (PR #13, branch `feature/cutscene-2-tahap`)

Pekerjaan di atas awalnya di-push ke branch lama `audit/mobile-lab-auth` (tertinggal 37 commit dari `main`). Claude Code menggabungkannya ke `main` lewat PR #13. Sesudah ini, ambil `main` terbaru sebelum mulai kerja, jangan lanjut dari `audit/mobile-lab-auth`.

### Sudah selesai
- **Gabung ke `main`:** bentrok di `GameStage.tsx`, `engine.ts`, `gameplay-types.ts`, `assets.ts`, `game-store.ts`, `id.ts`, `aset.test.ts` diselesaikan. Aset potret & sprite yang bentrok memakai versi `main` yang sudah dipalet ulang; anggaran aset tetap 3.600 KB.
- **Satu HP:** `[Q]`, tombol HP di HUD, dan tombol HP sentuh membuka HP `main` (`PonselGame`). Aplikasi Buku Resep di HP, tombol HP Resep di Lab Racik, dan `[B]` membuka Buku Resep Online (`HpModal`). Tombol HP ganda di HUD dihapus.
- **Cutscene:** cek cakupan 5 unit (Kasir, Gudang, Rawat Inap, VAS, Packing) + fitur lintas level. Ditambah cutscene `lintas_hp_bantuan` (HP [Q] → Hubungi Unit) yang muncul di semua unit saat antrean ≥ 3. Petunjuk tombol di prolog, racik, dan peta gabungan diperbarui ke `[Q]` (HP) dan `[B]` (Buku Resep).
- **Event suasana & kampanye 7 hari** (mati lampu, rombongan, inspeksi, dll.) sudah tampil sebagai event cutscene sendiri, jadi tidak diberi cutscene pengenalan tambahan.
- **Bug Riel & Rein:** pasien berpasangan kini hilang di pintu bersamaan (`lib/game/roles/kasir.ts`).
- **Tes:** `pengenalan-cutscene.test.ts` (kanvas palsu + jam dibaca dari engine, tes baru cutscene HP) dan `pasangan-pasien.test.ts` (acak berbenih, 360 detik) lolos; lint, type-check, dan build lolos.

### File yang diubah Claude Code
`components/GameStage.tsx`, `components/GameHud.tsx`, `lib/game/engine.ts`, `lib/game/gameplay-types.ts`, `lib/game/assets.ts`, `lib/game/pengenalan-cutscene.ts`, `lib/game/roles/kasir.ts`, `lib/i18n/id.ts`, `lib/store/game-store.ts`, `tests/unit/aset.test.ts`, `tests/unit/pengenalan-cutscene.test.ts`, `tests/unit/pasangan-pasien.test.ts`, `HANDOFF.md`.

### Tipografi & spacing (PR #14, sudah di `main`)
- Teks isi memakai font sans-serif bawaan sistem (`--font-teks` di `app/globals.css`); font piksel tetap untuk judul, angka, dan tombol.
- Jarak Tailwind di semua komponen dirapikan ke kelipatan 4 px (0.5→1, 1.5→1, 2.5→2, 3.5→3); padding `.px-btn` dan panel ikut disesuaikan.
- Label langkah Lab Racik boleh turun baris agar tidak terpotong di layar sempit.
- File diubah: `app/globals.css`, `components/*.tsx`, `components/ui/*.tsx`.

### Buku Resep terbuka bertahap (PR #17) & petunjuk Lab Racik (PR #18), sudah di `main`
- Buku Resep di HP: resep yang belum terbuka tampil terkunci dengan syarat pencapaiannya; resep pesanan racikan aktif selalu terbaca dan dipin paling atas; ada penghitung "n/total resep terbuka". Memakai progres resep yang sudah ada (`player_progress.unlocked_recipes`), tanpa migrasi.
- Lab Racik: pita petunjuk menampilkan "Langkah n/4", satu kalimat aksi singkat, dan progres langkah (bahan diambil, bahan ditakar, persen homogen, wadah + etiket). Bahan giliran berikutnya dan tombol Takaran pas diberi cincin emas berdenyut (`.px-sorot`).
- File diubah: `components/HpModal.tsx`, `components/LabRacikModal.tsx`, `lib/game/engine.ts`, `lib/game/resep-progress.ts`, `lib/store/game-store.ts`, `lib/i18n/id.ts`, `app/globals.css`, `tests/unit/buku-resep-hp.test.ts`.

### Belum selesai
- Menu Status di HP dan layar putih/hitam/stuck selesai di PR #19; menu pembuka tanpa React selesai di PR #22 (lihat bagian di bawah).
- Daftar tunggu: desain ulang Figma (menunggu kabar Mechi).

---

## Audit keamanan full-stack — 16 Des 2026

### Sudah selesai
- Rahasia: `.env*` diabaikan git, pemindaian seluruh riwayat git dan berkas kerja bersih, kunci Supabase hanya dibaca server.
- Akses data: RLS di semua tabel, rute akun hanya memakai `user_id` dari sesi, mode admin dicek di server tiap permintaan.
- Validasi server: badan JSON dibatasi dan divalidasi ketat (zod), skor dihitung ulang di server, progres dan kampanye dinormalisasi.
- XSS/injection: tidak ada HTML mentah, query lewat klien Supabase berparameter, CSP ber-nonce. Tidak ada fitur unggah berkas atau AI.
- Pembuatan akun: batas global 100 akun baru per jam untuk seluruh server; username terpakai tidak menghabiskan kuota. Pesan ke pemain menyebut lama tunggu dalam menit atau jam.
- Batas pendaftaran per IP sengaja DIHAPUS (permintaan Mechi, 16 Des): game diuji satu kelas dari jaringan sekolah yang sama. Jangan pasang lagi tanpa kata Mechi.
- IP dinormalisasi (IPv6 per awalan /64) untuk batas login per IP.
- Login: selain batas per IP dan per username per 15 menit, kini ada batas gagal harian per username.
- Batas login per jaringan dinaikkan ke 200 percobaan per 15 menit dan batas kiriman skor seluruh server ke 120 per menit (atas persetujuan Mechi), supaya satu kelas di wifi sekolah bisa login dan selesai bersamaan. Batas per akun tetap.
- Angka batas ada di `lib/auth/konfigurasi.ts` (`BATAS_AUTH`). Tes di `tests/security/api.test.ts`.

### Belum selesai / langkah pemilik
- Matikan "Allow new users to sign up" di Supabase (README bagian 6.0 langkah 4).
- Tidak ada migrasi Supabase baru untuk pekerjaan ini.

---

## Layar pembuka tanpa React — 16 Des 2026 (PR #22)

### Sudah selesai
- `/` sekarang HTML statis dari `app/route.ts` (CSP nonce dari `proxy.ts`, `Cache-Control: no-store`). Game pindah ke `app/main/page.tsx` (`/main`).
- Skrip layar pembuka ada di `lib/pembuka/pembuka.ts` dan dibangun ke `public/pembuka/pembuka.js` oleh `scripts/bangun-pembuka.mjs` (dijalankan otomatis oleh `predev` dan `prebuild`). Skrip ini memakai `vite` yang sudah ikut terpasang bersama `vitest`; tidak ada dependensi baru. `public/pembuka/` diabaikan git.
- Kode diorama lobi dipindah ke `lib/game/diorama-lobi.ts` (`mulaiDiorama`); `LobbyDioramaCanvas` tinggal pembungkus React. Di layar pembuka kanvas digambar 1× resolusi.
- Tombol SIAP menyimpan tanda `omz_dari_pembuka` di sessionStorage (`lib/pembuka/sinyal.ts`), lalu `LoadingScreen` membuka menu sendiri setelah shift siap. Membuka `/main` langsung tetap meminta SIAP.
- Posisi diorama dibawa ke `/main` lewat sessionStorage `omz_diorama_v1` (berlaku 30 detik).
- Kode game diunduh lebih dulu (`<link rel=prefetch>`) sejak sentuhan pertama, saat tombol SIAP disorot, atau setelah 8 detik.
- Service worker v8 menyimpan `/main` dan `/pembuka/pembuka.js` untuk mode offline.
- Tes: `tests/e2e/pembuka.spec.ts` baru; `tests/helpers.ts`, tes tata letak, tes header keamanan, dan `scripts/perf.mjs` mengikuti alur baru.
- `test:perf`: TTI median 625 ms (target ≤ 1000 ms).

### Catatan
- Layar pembuka tidak punya tombol layar penuh; tombol itu tetap ada di menu.
- Judul di layar pembuka memakai huruf monospace bawaan sistem, bukan Silkscreen, supaya tidak perlu mengunduh font.
- Di iPhone, musik menu baru mulai setelah sentuhan pertama di `/main` (aturan putar otomatis browser).

---

## Pasien Kasir datang dari luar gedung — 16 Des 2026

### Sudah selesai
- Pasien Kasir tidak lagi muncul tiba-tiba di ruang tunggu. Di peta gabungan mereka muncul di luar gedung (di bawah tembok selatan Unit VAS), masuk lewat pintu luar baru di tembok itu (kolom 9–10, dekat jalur drive-thru), menyeberang jalur, memutar di depan kursi merah, naik lewat pintu Unit VAS → ruang tunggu Kasir, lalu lanjut ke kursi/loket seperti biasa.
- Pulang lewat jalan yang sama: keluar pintu ruang tunggu, lewat pintu luar, lalu hilang setelah di luar gedung. Riel & Rein berjalan beriringan dan hilang bersamaan.
- Pintu luar: celah di tembok bawah Unit VAS dengan ambang & kusen kayu, dua daun pintu yang membuka sendiri saat pasien mendekat. Pemain tetap tidak bisa keluar gedung.
- Kesabaran pasien belum berkurang selama berjalan dari luar gedung. Pasien yang dipanggil ke loket saat masih di jalan langsung menuju loket setelah masuk. Kecepatan jalan di rute ini 1,5× (`KASIR_BALANCE.pintuLuar.kaliKecepatanJalan`).
- Tutorial tetap seperti dulu (pasien muncul di ruang tunggu) karena tutorial tidak memakai peta gabungan.
- File diubah: `lib/game/peta-dunia.ts` (`PINTU_LUAR`, `ruteDariLuarGedung`), `lib/game/roles/kasir.ts`, `lib/game/gameplay-types.ts` (`aturRuteLuarGedung`), `lib/game/engine.ts`, `lib/game/pintu-ruang.ts`, `lib/game/tembok-ruang.ts`, `lib/game/balance.ts`, `tests/unit/pasien-luar-gedung.test.ts` (baru), `tests/unit/pintu-ruang.test.ts`, `tests/unit/pengenalan-cutscene.test.ts` (pasien pertama kini butuh beberapa detik lebih lama untuk tiba).

### Belum selesai
- Tidak ada migrasi Supabase.
