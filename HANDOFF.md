# HANDOFF STATUS — Antigravity → Claude Code

Terakhir diperbarui & di-push ke branch `audit/mobile-lab-auth`: **2026-12-16**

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
