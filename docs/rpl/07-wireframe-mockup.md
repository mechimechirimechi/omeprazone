# 07. Wireframe dan Mockup

> **Catatan:** tampilan bisa berubah. Layar 01–08 di Figma disusun dari kode commit `51922f7` (13 Desember 2026). Layar 09–18 ditambahkan pada 15 Desember 2026 dari kode commit `cdcb38c` di bagian **OMZ Mockup · Fitur baru (14–15 Des)**, di bawah mockup lama pada halaman Mockup. Isinya: atur shift empat langkah (Nama, Karakter, Tempat Kerja, Kesulitan) dengan layar Bersiap, Mode 7 Hari beserta rekap hari dan simpan progres, HP dalam game, suasana listrik padam dengan senter, seragam per tempat kerja, tembok miring dan pintu, Ezra dan Edmin, serta potret berekspresi. Layar 03 lama tetap ada dan diberi tanda versi lama. Layar baru hanya ada di halaman Mockup, belum ada versi wireframe abu-abunya. Yang belum ada di Figma: peta gabungan, staf NPC yang bekerja, tirai transisi tutorial, hapus akun, tombol admin baru (Ganti nama, Reset password, Unduh CSV), HUD ponsel satu baris berikon dari commit `2c8c67c` (layar 08 masih versi dua baris), serta fitur yang masuk main setelah 15 Desember 2026: cutscene pengenalan dua tahap, Buku Resep di HP yang terbuka bertahap, petunjuk racik obat per langkah, pilihan Lanjutkan Game atau Game Baru setelah masuk akun, panel bantuan saat game macet, dan menu Status di HP. Tampilan teks isi juga sudah berganti ke font sans-serif bawaan sistem dengan jarak kelipatan 4 px, sedangkan Figma masih memakai Pixelify Sans untuk semua teks. Acuan tampilan terbaru tetap kode dan uji tata letak (`tests/layout/layout.spec.ts`).

**File Figma:** [OmepraZone - Wireframe & Mockup](https://www.figma.com/design/YW8wMzk0rNxUUY33CWeWwq)

Wireframe dan mockup dibuat di Figma karena gambar desain tidak bisa ditulis langsung di Markdown.

| Halaman Figma | Isi |
|---|---|
| **Wireframe (low-fi)** | kotak abu-abu yang menunjukkan tata letak dan isi tiap layar, tanpa warna atau gaya |
| **Mockup (piksel pastel)** | tampilan berwarna dengan token warna `--px-*` dari `app/globals.css` dan font Pixelify Sans serta Silkscreen seperti `app/layout.tsx` |

Ukuran bingkai 960×540, sama dengan ukuran logis kanvas game (`lib/game/balance.ts`), kecuali layar ponsel 844×390. Teks label diambil dari `lib/i18n/id.ts`; angka dan nama pemain hanya contoh.

## Daftar layar
| No | Layar | Isi utama | Komponen di kode |
|---|---|---|---|
| 01 | Layar muat | logo, bilah muat, tips farmasi, tombol **SAYA SUDAH SIAP!** | `components/LoadingScreen.tsx` |
| 02 | Menu utama | **MULAI MAIN**, Cara Main, Papan Peringkat, Lencana, Pengaturan, ikon akun, suara, layar penuh | `components/MainMenu.tsx` |
| 03 | Persiapan shift | langkah Karakter, Unit Farmasi, Kesulitan & Shift, tombol **Mulai Shift** (versi lama; kode sekarang punya empat langkah dan layar Bersiap) | `components/ShiftSetup.tsx` |
| 04 | Bermain (HUD desktop) | tugas saat ini, jam, TENAGA, MORAL, UANG, KACAU, dilayani, salah, antrean, area peta | `components/GameHud.tsx`, `GameStage.tsx` |
| 05 | Lab Racik | langkah ambil, takar, aduk, kemas; rak bahan; buku resep saku | `components/LabRacikModal.tsx` |
| 06 | Akun: daftar | username, password, meter kekuatan, tombol daftar | `components/AkunPanel.tsx` |
| 07 | Panel admin | daftar akun dan skor, blokir, buka blokir, hapus skor, kunci mode admin | `components/AdminPanel.tsx` |
| 08 | Bermain di ponsel (844×390) | HUD, joystick, tombol Jeda, Cara main, Resep, Aksi | `components/GameHud.tsx`, `TouchControls.tsx` |
| 09 | Atur shift 1: Nama | nama wajib, password opsional, penanda empat langkah | `components/ShiftSetup.tsx` |
| 10 | Atur shift 2: Karakter | Perempuan (Doc Susi) atau Laki-laki (Doc Sensei) | `components/ShiftSetup.tsx` |
| 11 | Atur shift 3: Tempat Kerja | Loket Kasir, Rawat Inap, Gudang, Unit VAS, Packing, dengan seragam masing-masing | `components/ShiftSetup.tsx`, `lib/game/balance.ts` |
| 12 | Atur shift 4: Kesulitan dan Mode 7 Hari | Mudah, Sedang, Sulit, panjang shift, pilihan Mode 7 Hari | `components/ShiftSetup.tsx` |
| 13 | Layar Bersiap | potret karakter, unit tugas, tiga tugas, bilah muat | `components/ShiftSetup.tsx` (bagian `LayarBersiap`) |
| 14 | Rekap hari (Mode 7 Hari) | lulus atau gagal, skor hari, simpan progres, lanjut ke hari berikutnya | `components/ShiftRecapModal.tsx` |
| 15 | HP dalam game (tombol Q) | beranda HP dengan 12 aplikasi, aplikasi Hubungi Unit | `components/PonselGame.tsx` |
| 16 | Suasana listrik padam | ruangan gelap, sorot senter di sekitar pemain, lemari pendingin tetap menyala | `lib/game/suasana.ts` |
| 17 | Seragam, tembok miring, pintu | tembok 3/4 dengan bayangan, pintu kayu buka tutup, seragam Doc dan VAS | `lib/game/tembok-ruang.ts`, `lib/game/pintu-ruang.ts` |
| 18 | Ezra dan Edmin, potret ekspresi | adegan Kardus Kiriman Menumpuk, potret biasa dan kesal | `components/EventCutscene.tsx`, `lib/game/pasangan-kerja.ts`, `lib/game/potret.ts` |

## Siapa yang bisa membuka file Figma
File ini ada di draf akun Figma pemilik proyek. Pengaturan berbagi belum diubah, jadi saat ini hanya pemilik akun dan orang yang diundang yang bisa membukanya. Pemilik bisa mengubahnya lewat tombol **Share** di Figma.
