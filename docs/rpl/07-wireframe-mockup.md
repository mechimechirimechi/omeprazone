# 07. Wireframe dan Mockup

> **Catatan:** tampilan bisa berubah. Desain di Figma disusun dari kode commit `51922f7` (13 Desember 2026). Setelah itu commit `2c8c67c` merapatkan HUD ponsel di layar di bawah 1024 px menjadi satu baris berikon, sehingga layar 08 di Figma masih menampilkan versi dua baris. Desain Figma juga dibuat sebelum peta gabungan, staf NPC yang bekerja, tirai transisi tutorial, hapus akun, tombol admin baru (Ganti nama, Reset password, Unduh CSV), atur shift empat langkah (Nama, Karakter, Tempat Bekerja, Kesulitan) dengan layar Bersiap, Mode 7 Hari di Apotek beserta tombol simpan progres di rekap, HP dalam game, seragam per tempat kerja, potret berekspresi, serta tembok dan pintu ruangan, jadi semua itu belum ada di Figma. Kode acuan terbaru adalah commit `cdcb38c` (15 Desember 2026). Acuan tampilan terbaru tetap kode dan uji tata letak (`tests/layout/layout.spec.ts`).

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

## Siapa yang bisa membuka file Figma
File ini ada di draf akun Figma pemilik proyek. Pengaturan berbagi belum diubah, jadi saat ini hanya pemilik akun dan orang yang diundang yang bisa membukanya. Pemilik bisa mengubahnya lewat tombol **Share** di Figma.
