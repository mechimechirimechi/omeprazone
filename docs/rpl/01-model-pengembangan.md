# 01. Model Pengembangan Perangkat Lunak

Dokumen ini menjelaskan model pengembangan yang dipakai OmepraZone dan bukti yang mendasarinya.

| Butir | Isi |
|---|---|
| Produk | OmepraZone, game web simulasi pelayanan farmasi rumah sakit |
| Versi kode acuan | commit `cdcb38c` (15 Desember 2026 WITA) |
| Disusun | 13 Desember 2026, diperbarui 14 dan 15 Desember 2026 |
| Sumber bukti | `README.md` bagian 2, riwayat git, `.github/workflows/ci.yml` |

## 1. Model yang dipakai

**Iterative and Incremental Development (pengembangan bertahap dan berulang)**, dengan setiap tahap berupa satu fase berfokus yang menghasilkan bagian produk yang bisa dimainkan, lalu diuji sebelum fase berikutnya.

Model ini dekat dengan *Incremental Model* (Pressman) dan praktik *iterative development* (Larman dan Basili, 2003): produk dibangun sebagai rangkaian inkremen, dan tiap inkremen melewati analisis, desain, implementasi, dan pengujian secara singkat.

## 2. Bukti dari riwayat proyek

### 2.1 Fase pembangunan awal (sebelum rilis publik)

README bagian 2 mencatat lima fase sebelum rilis. Riwayat git repo ini dimulai dari rilis publik (`71c96eb`, 11 Desember 2026), jadi fase 1 sampai 5 hanya tercatat di README, bukan di commit terpisah.

| Fase | Fokus | Inkremen yang dihasilkan |
|---|---|---|
| 1 | Fondasi engine dan art direction | game loop `requestAnimationFrame` dengan delta-time dibatasi, pramuat aset 2 tahap, pathfinding A*, UI 9-slice |
| 2 | Mekanik inti Kasir | antrean pasien dengan mesin status 8 fase, resep (Rx), rak 3×3 dan cold chain, jebakan LASA, konseling |
| 3 | Ekspansi 4 unit lain | Gudang, Rawat Inap, Unit VAS, Ruang Packing memakai ulang engine, stat, event, dan rumus skor (data di `balance.ts`, `drugs.ts`, `events.ts`) |
| 4 | Persistensi dan keamanan papan peringkat | Supabase Postgres, batas kewajaran skor di server, token HMAC-SHA256, pembatas laju di database |
| 5 | Polish dan rilis | kontrol keyboard dan sentuh, audio Web Audio, kompresi PNG, deploy Vercel |

### 2.2 Fase perbaikan (setelah rilis)

Setelah rilis, pengembangan dilanjutkan dengan fase perbaikan A sampai G. Tiap fase punya tujuan, perubahan kode yang diuji, dan hasil tes di CI.

| Fase | Commit utama (12–13 Des 2026) | Inkremen |
|---|---|---|
| A–C | `af7749c`, `669376d`, `924c2f2`, `00694d4` | infrastruktur tes (Vitest, fast-check, Playwright, pemindai rahasia, CI), kontrol sentuh joystick, skala z-index, ukuran teks minimal |
| D | `9092555` | aset dan animasi dimuat bertahap, service worker, skrip `test:perf` |
| E | `6a5243e`, `ddfcf72`, `4394149`, `d62550d` | Lab Racik, 8 resep edukasi, buku resep saku dan perpustakaan, tes unit/integrasi/e2e |
| F | `2b9e681`, `7d126a6`, `9a9e89d`, `4424f95`, `c94518d` | akun username + password, papan peringkat global khusus akun, CSP ber-nonce, tes keamanan |
| G dan lanjutan | `8258aaa`, `d5a4142`, `5c02e69`, `e23cd97`, `6663e06`, `51922f7` | bot headless, sprite WebP, gaya jendela piksel pastel, tata letak rapat, kontras warna, mode admin |
| Lanjutan (12–13 Des 2026) | `a5eccdb`, `2c8c67c`, `529df71`, `88621ef`, `0fec624`, `b5d4982` | perbaikan admin, HUD ponsel satu baris, kamera mengikuti pemain, garis bantu cahaya, pencahayaan per ruangan, pengaturan lokal dibaca per kunci, perbaikan tata letak sampai uji tata letak lulus |
| Peta gabungan dan NPC (13 Des 2026) | `68c024a`, `c8612ca`, `b324a70`, `bb362ba`, `3e58cb2`, `4366de0`, `0b8004d`, `6326fe7`, `957f752`, `32b7d58`, `443cee9`, `52b0d89` | peta gabungan dengan notifikasi tupoksi, cahaya dinamis dan animasi Lab, gerak halus, hapus akun, admin lanjutan, NPC bekerja sesuai tupoksi, validasi skor dari rincian, racikan grosir, perbaikan kinerja menu |
| Perbaikan lanjutan (14 Des 2026 WITA) | `b61adf9`, `2664ce9`, `148da17`, `c0c9640`, `f166d9f`, `f0229b7`, `7ac4cfa`, `e8c03e0` | pasien hanya di ruang tunggu dan loket 2, Ezra membawa paket, bayangan barang dan aset coba ulang, tirai transisi tutorial, bantuan Mudah setengah waktu, render menu dikurangi, keluhan pasien dibawa staf |
| Mode 7 Hari dan HP (14–15 Des 2026 WITA) | `e44189b`, `0b30523`, `49e1f0d`, `654ea28`, `0a0fe10`, `79517fd`, `43f11cd`, `8a7f0ea`, `6b50e29`, `914b8de`, `19bf060`, `308eb9b`, `325a1a7`, `acfc4c5`, `3aadba4`, `eca38d4`, `cdcb38c` | kampanye 7 Hari di Apotek dengan event khusus harian dan kesulitan yang naik, simpan progres kampanye untuk akun (migrasi `0005`), HP dalam game (tombol Q, Hubungi Unit, Catatan, Agenda), suasana ruangan saat event, tembok 3/4 dan pintu kayu, kurir lintas ruangan dan kerja berpasangan Ezra–Edmin tanpa staf kembar, atur shift 4 langkah dengan karakter Doc Sensei, seragam per tempat kerja, layar Bersiap, potret berekspresi, Kahoca selalu ceria, aset dikompres sampai sekitar 2.000 KB |

Setiap inkremen disertai tes otomatis di commit yang sama atau sesudahnya (`test(...)`), dan CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan `npm run test:all` pada setiap push ke `main` dan `audit/**` serta setiap pull request.

## 3. Alasan pemilihan model

1. **Fitur bisa dipecah jadi unit mandiri.** Lima unit farmasi berbagi engine, stat, dan skor yang sama, sehingga bisa ditambah satu per satu (fase 3) tanpa membongkar inti.
2. **Umpan balik cepat dari versi yang bisa dimainkan.** Setelah fase 2, game sudah bisa dimainkan di unit Kasir; fase berikutnya menambah isi, bukan menunggu semuanya selesai seperti model Waterfall.
3. **Risiko ditangani bertahap.** Hal yang berisiko (keamanan skor, akun, kinerja mobile) dikerjakan di fase sendiri dengan tes khusus (fase 4, F, D).
4. **Keputusan terdokumentasi per iterasi.** Keputusan dan sisa pekerjaan tiap fase dibawa ke iterasi berikutnya, ciri khas pengembangan iteratif.

## 4. Mengapa bukan model lain

| Model | Alasan tidak dipakai |
|---|---|
| Waterfall | kebutuhan berkembang selama pengembangan (Lab Racik, akun, admin ditambah setelah rilis), sehingga tahap analisis tunggal di awal tidak cocok |
| Scrum penuh | proyek dikerjakan perorangan tanpa peran Scrum (Product Owner, Scrum Master), sprint, atau daily standup yang tercatat |
| Prototyping murni | versi awal tidak dibuang; tiap fase membangun di atas kode sebelumnya |

## 5. Siklus satu iterasi di proyek ini

```mermaid
flowchart LR
  A["Tentukan tujuan fase<br/>(daftar pekerjaan / temuan)"] --> B["Catat keputusan"]
  B --> C["Implementasi<br/>(feat / fix / perf)"]
  C --> D["Tes otomatis<br/>(test: unit, e2e, security)"]
  D --> E["CI GitHub Actions<br/>npm run test:all"]
  E --> F["Catat hasil<br/>(laporan tes)"]
  F --> A
```

## Rujukan

- Larman, C., dan Basili, V. R. (2003). *Iterative and Incremental Development: A Brief History*. IEEE Computer, 36(6), 47–56.
- Pressman, R. S., dan Maxim, B. R. (2020). *Software Engineering: A Practitioner's Approach* (edisi 9). McGraw-Hill.
- Sommerville, I. (2016). *Software Engineering* (edisi 10). Pearson.
