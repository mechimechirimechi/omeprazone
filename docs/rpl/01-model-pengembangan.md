# 01. Model Pengembangan Perangkat Lunak

Dokumen ini menjelaskan model pengembangan yang dipakai OmepraZone dan bukti yang mendasarinya.

| Butir | Isi |
|---|---|
| Produk | OmepraZone, game web simulasi pelayanan farmasi rumah sakit |
| Versi kode acuan | commit `975b649` di cabang `audit/mobile-lab-auth` (14 Desember 2026 WITA) |
| Disusun | 13 Desember 2026, diperbarui 14 Desember 2026 |
| Sumber bukti | `README.md` bagian 2, riwayat git, `docs/audit/AUDIT_LOG.md`, `docs/audit/DECISIONS.md`, `docs/audit/BACKLOG.md`, `.github/workflows/ci.yml` |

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

### 2.2 Fase audit (setelah rilis, cabang `audit/mobile-lab-auth`)

Setelah rilis, pengembangan dilanjutkan dengan fase audit A sampai G. Tiap fase punya tujuan, keputusan tercatat (`D-01` sampai `D-48` di `docs/audit/DECISIONS.md`), dan hasil tes di `docs/audit/AUDIT_LOG.md`.

| Fase | Commit utama (12–13 Des 2026) | Inkremen |
|---|---|---|
| A–C | `5719b8d`, `f4b0e23`, `6aad81e`, `e14b3be` | infrastruktur tes (Vitest, fast-check, Playwright, pemindai rahasia, CI), kontrol sentuh joystick, skala z-index, ukuran teks minimal |
| D | `2de312e` | aset dan animasi dimuat bertahap, service worker, skrip `test:perf` |
| E | `cdf4fd0`, `de090c9`, `a22a7b8`, `a1c6e1c` | Lab Racik, 8 resep edukasi, buku resep saku dan perpustakaan, tes unit/integrasi/e2e |
| F | `4ea13b4`, `201ec7d`, `2337324`, `2fb3835`, `b2fe232` | akun username + password, papan peringkat global khusus akun, CSP ber-nonce, tes keamanan |
| G dan lanjutan | `0da161b`, `9e8ac91`, `36a5e24`, `3f4a103`, `c984906`, `ba6de7d` | bot headless, sprite WebP, gaya jendela piksel pastel, tata letak rapat, kontras warna, mode admin |
| Lanjutan (12–13 Des 2026) | `46a0ede`, `2b220bb`, `fb25ec8`, `f5b968b`, `35defb0`, `2894a11` | perbaikan admin, HUD ponsel satu baris, kamera mengikuti pemain, garis bantu cahaya, pencahayaan per ruangan, pengaturan lokal dibaca per kunci, perbaikan tata letak sampai uji tata letak lulus |
| Peta gabungan dan NPC (13 Des 2026) | `478c7a1`, `5f448f4`, `9c6b5fb`, `1f5461f`, `c73fc5b`, `083a506`, `f28effd`, `bf476b0`, `59936ab`, `5a1a124`, `b6ae22f`, `afc1df8` | peta gabungan dengan notifikasi tupoksi (D-27), cahaya dinamis dan animasi Lab (D-29, D-30), gerak halus (D-31), hapus akun (D-32), admin lanjutan (D-33), NPC bekerja sesuai tupoksi (D-34, D-38, D-39), validasi skor dari rincian (D-35), racikan grosir (D-36), perbaikan kinerja menu (D-28, D-37, D-40) |
| Audit lanjutan (14 Des 2026 WITA) | `7c640a0`, `52a2aab`, `94a1d1f`, `ce3c33f`, `0c4249c`, `31d6426`, `6c90187`, `975b649` | pasien hanya di ruang tunggu dan loket 2 (D-41), Ezra membawa paket (D-42), bayangan barang dan aset coba ulang (D-43, D-44), tirai transisi tutorial (D-45), bantuan Mudah setengah waktu (D-46), render menu dikurangi (D-47), keluhan pasien dibawa staf (D-48) |

Setiap inkremen disertai tes otomatis di commit yang sama atau sesudahnya (`test(...)`), dan CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan `npm run test:all` pada setiap push ke `main` dan `audit/**` serta setiap pull request.

## 3. Alasan pemilihan model

1. **Fitur bisa dipecah jadi unit mandiri.** Lima unit farmasi berbagi engine, stat, dan skor yang sama, sehingga bisa ditambah satu per satu (fase 3) tanpa membongkar inti.
2. **Umpan balik cepat dari versi yang bisa dimainkan.** Setelah fase 2, game sudah bisa dimainkan di unit Kasir; fase berikutnya menambah isi, bukan menunggu semuanya selesai seperti model Waterfall.
3. **Risiko ditangani bertahap.** Hal yang berisiko (keamanan skor, akun, kinerja mobile) dikerjakan di fase sendiri dengan tes khusus (fase 4, F, D).
4. **Keputusan terdokumentasi per iterasi.** `DECISIONS.md` dan `BACKLOG.md` menunjukkan sisa pekerjaan dibawa ke iterasi berikutnya, ciri khas pengembangan iteratif.

## 4. Mengapa bukan model lain

| Model | Alasan tidak dipakai |
|---|---|
| Waterfall | kebutuhan berkembang selama pengembangan (Lab Racik, akun, admin ditambah setelah rilis), sehingga tahap analisis tunggal di awal tidak cocok |
| Scrum penuh | proyek dikerjakan perorangan tanpa peran Scrum (Product Owner, Scrum Master), sprint, atau daily standup yang tercatat |
| Prototyping murni | versi awal tidak dibuang; tiap fase membangun di atas kode sebelumnya |

## 5. Siklus satu iterasi di proyek ini

```mermaid
flowchart LR
  A["Tentukan tujuan fase<br/>(BACKLOG / temuan audit)"] --> B["Catat keputusan<br/>(DECISIONS D-xx)"]
  B --> C["Implementasi<br/>(feat / fix / perf)"]
  C --> D["Tes otomatis<br/>(test: unit, e2e, security)"]
  D --> E["CI GitHub Actions<br/>npm run test:all"]
  E --> F["Catat hasil<br/>(AUDIT_LOG)"]
  F --> A
```

## Rujukan

- Larman, C., dan Basili, V. R. (2003). *Iterative and Incremental Development: A Brief History*. IEEE Computer, 36(6), 47–56.
- Pressman, R. S., dan Maxim, B. R. (2020). *Software Engineering: A Practitioner's Approach* (edisi 9). McGraw-Hill.
- Sommerville, I. (2016). *Software Engineering* (edisi 10). Pearson.
