# 02. SRS: Spesifikasi Kebutuhan Perangkat Lunak

Struktur mengikuti ISO/IEC/IEEE 29148:2018 (penerus IEEE 830-1998), bagian *Software Requirements Specification*.

| Butir | Isi |
|---|---|
| Produk | OmepraZone (nama paket npm: `farmasi-ceria`) |
| Versi kode acuan | commit `cdcb38c` (`main`), 15 Desember 2026 WITA |
| Disusun | 13 Desember 2026, diperbarui 14 dan 15 Desember 2026 |
| Status | Menggambarkan kode yang ada. Tampilan (UI, kamera, pencahayaan, tata letak ponsel) masih bisa diubah pada iterasi berikutnya, jadi bagian antarmuka bisa berubah. |

Semua kebutuhan di bawah diambil dari kode, tes, dan migrasi. Kolom **Sumber** menunjuk berkas yang menjadi bukti.

---

## 1. Pendahuluan

### 1.1 Tujuan
Dokumen ini menetapkan apa yang harus dilakukan OmepraZone, untuk pengembang, penguji, dan penilai tugas rekayasa perangkat lunak.

### 1.2 Ruang lingkup
OmepraZone adalah game web 2D bergaya piksel yang menyimulasikan satu shift kerja pegawai farmasi rumah sakit (08:00 sampai 17:00 waktu game). Pemain melayani resep di lima unit farmasi yang tersambung dalam satu denah rumah sakit, menjaga stat (Tenaga, Stamina, Moral, Kacau, Uang), meracik sediaan di Lab Racik, dan mengumpulkan skor. Game berjalan di browser PC dan ponsel, bisa dipasang sebagai PWA, dan menyimpan skor global untuk pemain yang punya akun.

Di luar ruang lingkup: transaksi uang sungguhan, data pasien sungguhan, nasihat medis. Game menyatakan: "Untuk tujuan edukasi, bukan nasihat medis. Takaran memakai satuan permainan, bukan dosis klinis." (`lib/i18n/id.ts`).

### 1.3 Definisi dan singkatan

| Istilah | Arti |
|---|---|
| Shift | satu sesi permainan dari 08:00 sampai 17:00 waktu game |
| Unit / peran | lima tempat kerja: Kasir, Gudang, Rawat Inap, Unit VAS, Ruang Packing (`role` di database: `kasir`, `gudang`, `rawat_inap`, `vas`, `packing`) |
| LASA | *Look-Alike Sound-Alike*, obat dengan nama atau rupa mirip |
| FEFO | *First Expired, First Out* |
| Cold chain | sediaan yang wajib disimpan pada suhu 2–8 °C |
| Lab Racik | mini-game meracik sediaan sederhana |
| Tamu | pemain tanpa akun; data hanya di perangkat |
| RLS | *Row Level Security* PostgreSQL |
| CSP | *Content Security Policy* |
| HMAC | *Hash-based Message Authentication Code* |
| PWA | *Progressive Web App* |

### 1.4 Rujukan
- ISO/IEC/IEEE 29148:2018, *Systems and software engineering — Life cycle processes — Requirements engineering*.
- IEEE Std 830-1998, *Recommended Practice for Software Requirements Specifications*.
- ISO/IEC 25010:2023, *Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model*.
- Dokumen proyek: `README.md`.

### 1.5 Ikhtisar
Bagian 2 menggambarkan produk secara umum. Bagian 3 berisi kebutuhan fungsional dan non-fungsional bernomor. Bagian 4 berisi matriks keterlacakan ke modul dan tes.

---

## 2. Deskripsi umum

### 2.1 Perspektif produk
OmepraZone adalah aplikasi Next.js 16 (App Router) yang di-host di Vercel. Logika game berjalan di browser (Canvas 2D). Server Next.js menyediakan API akun, progres, simpanan kampanye, skor, dan admin yang memakai Supabase (PostgreSQL + Auth). Tanpa konfigurasi Supabase, game tetap bisa dimainkan sebagai tamu dengan papan peringkat lokal.

### 2.2 Fungsi utama
1. Memuat aset dan menampilkan menu.
2. Mengatur shift dalam empat langkah (nama, karakter, tempat kerja, kesulitan), memilih Shift Bebas atau kampanye 7 Hari di Apotek, lalu layar bersiap.
3. Bermain satu shift di salah satu dari lima unit yang tersambung dalam satu peta, bersama staf NPC yang bekerja sesuai tupoksi, dengan event acak, telepon, suasana ruangan yang berubah karena event, dan HP dalam game.
4. Meracik sediaan di Lab Racik dan membuka resep di buku resep.
5. Menghitung skor, bintang, lencana, dan rekap shift.
6. Mendaftar, masuk, keluar, ganti password, dan hapus akun.
7. Menyimpan skor ke papan peringkat (global untuk akun, lokal untuk tamu), menyinkronkan progres resep, dan menyimpan progres kampanye 7 hari untuk akun.
8. Mode admin: melihat ringkasan, memblokir akun, mengganti username, mereset password, menghapus dan mengekspor skor, membaca log audit.
9. Tutorial terpandu, bantuan Mudah saat waktu tinggal setengah, buku cara main, pengaturan suara dan petunjuk visual.

### 2.3 Karakteristik pengguna

| Pengguna | Deskripsi | Hak |
|---|---|---|
| Tamu | pemain tanpa akun | main semua fitur game; skor dan progres disimpan di `localStorage` |
| Pemain terdaftar | punya akun username + password | skor masuk papan global; progres resep dan progres kampanye tersimpan di server |
| Admin | akun yang tercatat di tabel `admin_users` | membuka `/admin` setelah konfirmasi password; blokir akun, ganti username, reset password, hapus dan ekspor skor, baca log |
| Pemilik / pengembang | mengelola Supabase dan Vercel | menjalankan migrasi, mengisi env, menambah admin lewat SQL (README 6.0b) |

### 2.4 Batasan
- Browser modern dengan Canvas 2D dan JavaScript; Node.js ≥ 20.9 untuk pengembangan (`package.json` `engines`).
- Orientasi yang dituju lanskap (`app/manifest.ts`: `orientation: "landscape"`).
- Akun tidak memakai email; password yang lupa tidak bisa dipulihkan (`lib/i18n/id.ts`, `akun.peringatanLupa`).
- Bahasa antarmuka: Indonesia (`lib/i18n/id.ts`).

### 2.5 Asumsi dan ketergantungan
- Supabase menyediakan Postgres, Auth, dan RLS. Lima migrasi `supabase/migrations/0001..0005` sudah dijalankan. Migrasi `0002` sampai `0005` dijalankan manual oleh pemilik; tanpa `0004`, reset password admin ditolak (gagal-tertutup), dan tanpa `0005`, simpan kampanye gagal tetapi kampanye tetap bisa dimainkan.
- Variabel lingkungan Supabase diisi di Vercel (nama variabel ada di `.env.example`; nilainya rahasia dan tidak dicantumkan di dokumen ini).

---

## 3. Kebutuhan spesifik

### 3.1 Antarmuka eksternal

| ID | Antarmuka | Uraian | Sumber |
|---|---|---|---|
| EI-01 | Antarmuka pengguna | layar Muat, Menu, Atur Shift (4 langkah), Bersiap, Bermain (kanvas + HUD), HP dalam game, modal gameplay, Lab Racik, Buku Resep, Rekap Shift, Akun, Admin; gaya jendela piksel pastel | `components/*.tsx`, `app/globals.css` |
| EI-02 | Perangkat keras | keyboard, mouse, layar sentuh (multitouch) | `lib/game/input.ts`, `lib/game/input-terpadu.ts`, `components/TouchControls.tsx` |
| EI-03 | Perangkat lunak | Supabase Auth dan PostgREST lewat `@supabase/supabase-js` di server | `lib/auth/penyedia-supabase.ts`, `lib/supabase/server.ts` |
| EI-04 | Komunikasi | HTTPS JSON ke `/api/*`; cookie `__Host-` HttpOnly; header CSP per permintaan | `app/api/**/route.ts`, `proxy.ts`, `next.config.ts` |

### 3.2 Kebutuhan fungsional

#### A. Memuat, menu, dan pengaturan

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-01 | Sistem harus memuat aset bertahap dan menampilkan persentase muat, lalu tombol "SAYA SUDAH SIAP!" yang juga bisa dipicu Enter atau Spasi. | `components/LoadingScreen.tsx`, `lib/game/assets.ts` |
| FR-02 | Menu utama harus menyediakan MULAI MAIN, Cara Main, Papan Peringkat, Lencana, Pengaturan, dan Akun. | `components/MainMenu.tsx`, `lib/i18n/id.ts` (`menu`) |
| FR-03 | Pengaturan harus mengatur volume musik, volume efek, bisu, dan petunjuk visual, lalu menyimpannya di `localStorage`. | `lib/store/game-store.ts` (kunci `fc_*`) |
| FR-04 | Tombol M membisukan atau menyalakan suara; tombol H membuka buku cara main. | `components/GameClientApp.tsx` |

#### B. Mengatur shift

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-05 | Pemain harus melewati empat langkah berurutan (Nama, Karakter, Tempat Kerja, Kesulitan) dengan tombol Lanjut dan Kembali: memilih karakter, satu dari lima unit, mode (Shift Bebas atau 7 Hari di Apotek), tingkat kesulitan (Mudah, Sedang, Sulit), dan durasi (Pendek, Sedang, Penuh). | `components/ShiftSetup.tsx`, `lib/game/balance.ts` |
| FR-06 | Laju jam game harus mengikuti durasi: Pendek 3,0, Sedang 1,8, Penuh 1,125 menit game per detik nyata, dikali faktor kesulitan 0,85 / 1,0 / 1,15. | `lib/game/balance.ts` |

#### C. Bermain satu shift

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-07 | Pemain bergerak dengan WASD atau panah (PC) atau joystick mengambang (sentuh); berinteraksi dengan E, Spasi, Enter, klik, atau tombol Aksi. | `lib/game/input.ts`, `lib/game/input-terpadu.ts` |
| FR-08 | Klik atau ketuk pada lantai menggerakkan karakter memakai pathfinding A*. Satu ruangan berukuran 20×11 ubin; di peta gabungan jalur dicari lintas pintu (`cariJalurDunia`). | `lib/game/pathfinding.ts`, `lib/game/peta-dunia.ts`, `lib/game/engine.ts` |
| FR-09 | Tiap unit punya alur sendiri: Kasir (antrean, resep, rak, LASA, konseling), Gudang (kiriman, FEFO), Rawat Inap (order perawat/dokter, Unit Dose, STAT), Unit VAS (drive-thru, verifikasi nama, cold chain), Ruang Packing (PPE, hitung tablet). | `lib/game/roles/*.ts`, `lib/i18n/id.ts` (`roles`) |
| FR-10 | Sistem harus menjaga stat Tenaga, Stamina, Moral, Uang, Kacau dengan nilai awal 100, 100, 85, 0, 0. | `lib/game/balance.ts`, `lib/game/stats.ts` |
| FR-11 | Shift harus berakhir lebih awal (game over) jika Tenaga 0, Moral 0, atau Kacau 100. | `lib/game/stats.ts`, `lib/game/engine.ts` (`checkAndHandleGameOver`) |
| FR-12 | Sistem harus memunculkan 10 jenis event acak (mis. pasien marah, stok habis, STAT order dari dokter, alarm cold chain); sebagian datang lewat telepon yang harus diangkat. | `lib/game/events.ts`, `lib/game/phone.ts` |
| FR-13 | Pantri harus memulihkan stat lewat minum cepat atau makan lengkap. | `lib/game/balance.ts` (`pantry`) |
| FR-14 | Esc atau P menjeda permainan; permainan dijeda otomatis saat tab disembunyikan. | `lib/game/input.ts`, `tests/e2e/alur.spec.ts` |
| FR-15 | Data obat harus memuat 24 obat dengan 12 pasangan LASA. | `lib/game/drugs.ts` |

#### D. Lab Racik dan buku resep

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-16 | Pesanan racikan muncul di Kasir dengan peluang 22/28/34% dan di Ruang Packing dengan peluang 26/34/42% (Mudah/Sedang/Sulit), tidak sebelum detik ke-20 shift, dan paling banyak 2 menunggu. Di Packing, resep tingkat lebih tinggi boleh muncul lebih awal (Mudah sampai tingkat 2, Sedang dan Sulit sampai tingkat 3). | `lib/game/balance.ts` (`LAB_BALANCE`, `LAB_BALANCE.packing`) |
| FR-17 | Racik harus melalui tahap berurutan Ambil bahan → Takar → Campur → Kemas & etiket → Selesai. Bahan jebakan ditolak dan dikembalikan ke rak. | `lib/game/racik.ts` |
| FR-18 | Takaran memakai satuan "bagian"; nilai racik menghasilkan 1 sampai 3 bintang dengan ambang 0,85 dan 0,6. | `lib/game/racik.ts` |
| FR-19 | Tersedia 8 resep edukasi dengan tingkat 1 sampai 3 (mis. Simple Syrup, Normal Saline, Calamine Lotion, Aqueous Cream). | `lib/game/recipes.ts` |
| FR-20 | Tombol R membuka buku resep saku di ruang yang punya Lab; takaran resep yang belum dibuka tetap terkunci. | `lib/game/engine.ts`, `tests/e2e/lab-racik.spec.ts` |
| FR-21 | Sistem harus mencatat 8 pencapaian resep dan menyimpannya di `localStorage` (`omz_resep_v1`), serta di server untuk akun. | `lib/game/resep-progress.ts`, `app/api/progress/route.ts` |

#### E. Skor, lencana, rekap

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-22 | Skor akhir = maks(0, 120×dilayani + 60×jawaban benar + bonus akurasi 180 (jika dilayani ≥ 3 dan tanpa salah) + 3×sisa vitalitas + 2×uang − 80×kesalahan) × pengali kesulitan (0,8/1,0/1,5) × pengali durasi (0,75/1,0/1,35) × 0,55 jika game over dini; dibulatkan, maksimal 1.000.000. | `lib/game/scoring.ts`, `lib/game/balance.ts` |
| FR-23 | Bintang: 1 ≥ 350, 2 ≥ 750, 3 ≥ 1200. Jika game over dini, paling banyak 1 bintang (bila skor ≥ 750). | `lib/game/scoring.ts` |
| FR-24 | Sistem harus memberi 8 lencana (mis. tanpa kesalahan, jagoan konseling, bertahan di Sulit, mata elang LASA). | `lib/game/badges.ts` |
| FR-25 | Akhir shift menampilkan rekap: rincian skor, bintang, lencana baru. | `components/ShiftRecapModal.tsx`, `lib/game/engine.ts` (`finishShift`) |

#### F. Akun dan sesi

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-26 | Pendaftaran memakai username 3–20 karakter `[a-z0-9_]` dan password minimal 10 karakter, maksimal 72 byte. Email tidak diminta. | `lib/auth/aturan.ts` |
| FR-27 | Masuk berhasil membuat sesi di cookie `__Host-omz_akses` dan `__Host-omz_segar` (HttpOnly); cookie penyegar berumur 30 hari. Gagal masuk selalu menjawab "Username atau password salah." | `lib/auth/konfigurasi.ts`, `lib/auth/rute.ts` |
| FR-28 | Pemain bisa keluar dan mengganti password; ganti password mengeluarkan sesi lain. | `app/api/auth/logout`, `app/api/auth/password`, `lib/i18n/id.ts` |
| FR-28a | Pemain bisa menghapus akunnya sendiri dengan password saat ini dan mengetik `HAPUS`. Skor, profil, dan progres ikut terhapus; semua sesi dicabut. Akun admin ditolak. | `app/api/auth/hapus/route.ts` |
| FR-29 | Akun yang diblokir admin tidak bisa masuk dan mendapat pesan blokir. | `lib/auth/rute.ts`, `supabase/migrations/0003_admin.sql` |

#### G. Papan peringkat dan progres

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-30 | `GET /api/scores` mengembalikan Top 20 per kombinasi unit, kesulitan, durasi. | `lib/skor/rute.ts` |
| FR-31 | Saat shift dimulai, klien akun meminta token shift (`GET /api/scores?session=1`); skor dikirim dengan token itu (`POST /api/scores`). Token sekali pakai, umur maksimal 3 jam, shift minimal 8 detik. Skor dikirim bersama `rincian`: jawaban konseling, stat akhir, alasan akhir dini, detik bermain, dan waktu tiap pasien dilayani serta tiap kesalahan. | `lib/skor/token-shift.ts`, `lib/skor/rute.ts` |
| FR-32 | Server menolak skor yang melebihi batas kewajaran, kesalahan > 400, token tidak sah (403), dan nonce ganda (409). Server juga menghitung ulang skor dari `rincian` dan menolak dengan 422 bila log tidak cocok dengan jumlah dilayani atau kesalahan, tidak berurutan, lebih lama dari umur token, melebihi laju layanan, stat di luar batas, atau skor tidak sama dengan hitungan ulang. | `lib/skor/rute.ts`, `lib/skor/validasi-shift.ts` |
| FR-33 | Skor global hanya untuk akun dan dikirim atas nama username sesi. Tamu menyimpan skor di papan peringkat lokal. | `lib/game/leaderboard-client.ts` |
| FR-34 | Progres resep di server hanya bisa bertambah saat digabung, tidak pernah berkurang. | `lib/auth/rute.ts` |

#### H. Mode admin

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-35 | `/admin` dan `/api/admin/*` menjawab 404 untuk tamu dan bukan admin. | `lib/admin/rute.ts` |
| FR-36 | Admin harus mengonfirmasi ulang password; mode admin berlaku 30 menit lewat cookie `__Host-omz_admin` bertanda tangan HMAC, SameSite=Strict. | `lib/admin/token-admin.ts` |
| FR-37 | Admin bisa melihat ringkasan (akun terdaftar, akun diblokir, skor tersimpan, skor 24 jam), mencari akun, memblokir dan membuka blokir, mengganti username, mereset password, menyaring dan menghapus skor, mengekspor skor ke CSV, serta membaca log aksi. | `components/AdminPanel.tsx`, `app/api/admin/*` |
| FR-38 | Setiap aksi admin (masuk, blokir, buka blokir, hapus skor, ganti username, reset password, ekspor CSV) dicatat di `admin_audit_log`. | `0003_admin.sql`, `0004_admin_lanjutan.sql` |

#### I. Bantuan

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-39 | Tutorial Kasir terpandu 16 langkah; jam berhenti dan tanpa penalti selama tutorial; skor tutorial tidak disimpan. | `lib/game/tutorial.ts`, `lib/i18n/id.ts` |
| FR-40 | Game bisa dipasang sebagai PWA (`display: standalone`) dan aset disimpan oleh service worker `omeprazone-pwa-v6`; API dan halaman `/admin` tidak pernah di-cache. | `app/manifest.ts`, `public/sw.js` |

#### J. Kamera dan petunjuk arah

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-41 | Peta diperbesar sehingga terlihat sekitar 9 ubin vertikal (432 piksel logis), tidak pernah lebih kecil dari ukuran pas-layar, dan kamera mengikuti pemain dengan gerak halus yang tidak bergantung FPS, berhenti di tepi peta, serta memperhitungkan tinggi HUD. Saat "gerak dikurangi" aktif, kamera langsung pindah. | `lib/game/kamera.ts`, `lib/game/balance.ts` (`CAMERA_BALANCE`) |
| FR-42 | Garis bantu berupa titik bercahaya lembut mengikuti jalur A* dari pemain ke tujuan langkah saat ini, mengikuti pengaturan petunjuk visual. | `lib/game/pemandu.ts`, `GUIDE_BALANCE` |
| FR-43 | Tiap zona lantai punya warna cahaya sendiri dan area di luar dinding digelapkan bertahap; sprite karakter tidak diwarnai. | `lib/game/engine.ts` |
| FR-44 | Di layar lebih sempit dari 1024 px, HUD atas tampil satu baris: label teks disembunyikan dan diganti ikon berlabel aksesibel. | `components/GameHud.tsx` |

#### K. Peta gabungan dan staf NPC

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-45 | Kelima ruangan disusun dalam satu denah: baris atas Gudang, Kasir, Rawat Inap; baris bawah Ruang Packing (di bawah Gudang) dan Unit VAS (di bawah Kasir), dihubungkan 5 pintu (Gudang–Kasir, Kasir–Rawat Inap, Packing–VAS, Gudang–Packing, Kasir–VAS). Kamera dibatasi seluruh denah. | `lib/game/peta-dunia.ts` (`DENAH_GABUNGAN`, `PINTU_GABUNGAN`) |
| FR-46 | Di ruangan unit lain, pemain hanya boleh memakai stasiun yang juga ada di unitnya: pantri, perpustakaan, Lab Racik (bila unitnya meracik), atau rak yang sedang dibutuhkan tugas. Selain itu muncul notifikasi "Kamu bisa mengakses ini ketika bekerja menjadi {unit}." | `periksaAksesStasiun` di `peta-dunia.ts`, `lib/i18n/id.ts` (`aksesUnitLain`) |
| FR-47 | Staf NPC bekerja menurut rutinitas tupoksinya. Bila butuh karakter, staf seruangan mendatanginya; staf unit lain menelepon telepon klinis di ruangan karakter, atau menitipkan pesan lewat rekan; staf bisa datang lintas ruangan dengan batas 25 detik. | `lib/game/kesadaran-npc.ts` (`PengaturStaf`, `caraNpcMenghubungi`) |
| FR-48 | Pasien latar hanya ada di ruang tunggu Kasir. Saat antrean mencapai ambang (Mudah 3, Sedang dan Sulit 4), Doc Towa membuka loket 2. Pasien yang dilayani Towa tidak mengubah stat dan skor pemain. | `lib/game/balance.ts` (`ambangAntrean`) |
| FR-49 | Keluhan pasien di luar ruang tunggu dibawa staf: Towa (Gudang, dan Kasir bila pemain tidak di Kasir), Ezra (Packing dan VAS), Suster Sooda (Rawat Inap). | `kesadaran-npc.ts` |
| FR-50 | Kurir membawa paket: di VAS dari rak ke meja MAIL RX lalu ke drive-thru; kiriman Gudang diambil dari rak Unit VAS, dibawa lewat pintu antar ruangan ke RECEIVING DOCK, lalu kurir pulang ke mejanya (rincian di FR-65). | `kesadaran-npc.ts`, `lib/game/pasangan-kerja.ts` |

#### L. Tampilan dan bantuan tambahan

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-51 | Cahaya dinamis mengikuti waktu shift, Lab Racik punya animasi gelembung dan uap, dan barang di atas meja atau konter punya bayangan sendiri. | `lib/game/cahaya.ts`, `lib/game/shadows.ts` |
| FR-52 | Aset yang gagal dimuat dicoba ulang 2 kali (jeda 0,5 dan 1 detik) dan sekali lagi saat perangkat kembali online; selama gagal, gambar cadangan dipakai supaya game tetap berjalan. | `lib/game/assets.ts` |
| FR-53 | Akhir tutorial ke pengaturan shift memakai tirai transisi (420 ms menutup, tahan 700 ms, 420 ms membuka); bila "gerak dikurangi" aktif, tirai tidak beranimasi. | `components/TiraiTransisi.tsx`, `TUTORIAL_BALANCE.transisiKeLobby` |
| FR-54 | Di tingkat Mudah, saat sisa waktu ≤ 50%, garis bantu dan sorotan tujuan dipaksa tampil walau petunjuk visual mati, dengan label "Ambil di sini" atau "Antar ke sini" dan pesan sekali "Waktu tinggal setengah! Ikuti jalur cahaya ke tujuan berikutnya." Tidak berlaku di Sedang, Sulit, dan tutorial. | `lib/game/pemandu.ts` (`bantuanSetengahWaktu`), `BANTUAN_MUDAH_BALANCE` |

#### M. Racikan grosir

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-55 | Di Ruang Packing, pesanan racikan bisa berupa batch grosir ×2 (Mudah, Sedang) atau ×2–×3 (Sulit) dengan peluang 30/45/60%. Target takaran dikali kelipatan, toleransi ±0,5 bagian tetap; waktu ideal +35% dan kesabaran +20 detik per kelipatan; bonus uang +20 per kelipatan bila minimal 2 bintang. Kelipatan diambil dari engine dan disaring ke bilangan bulat 1–3. | `LAB_BALANCE.grosir`, `lib/game/racik.ts` |

#### N. Atur shift, karakter, dan seragam

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-56 | Langkah Nama ("Siapa Namamu?") mewajibkan nama 1–20 karakter. Pemain boleh mencentang "Simpan juga sebagai akun dengan password" untuk sekaligus mendaftar (username 3–20 huruf kecil, angka, atau garis bawah; password diketik dua kali). Pemain yang sudah masuk akun memakai username-nya sebagai nama. | `components/ShiftSetup.tsx`, `lib/auth/klien.ts` (`daftarAkun`) |
| FR-57 | Langkah Karakter menawarkan Doc Susi (perempuan) dan Doc Sensei (laki-laki, Clinical Pharmacist), masing-masing dengan label jenis kelamin. | `CHARACTER_IDS`, `JENIS_KELAMIN_KARAKTER` di `lib/game/balance.ts` |
| FR-58 | Tempat kerja menentukan seragam karakter: jas putih di Kasir dan Rawat Inap, seragam VAS di Gudang, Unit VAS, dan Packing. Sprite karakter di peta mengikuti seragam itu. | `SKIN_PER_PERAN`, `spritePemain` di `lib/game/balance.ts` |
| FR-59 | Setelah "Mulai Shift", layar "Bersiap, {nama}!" menampilkan karakter berseragam, unit tempat bertugas, tiga tugas utama unit, dan bilah muat ("Menyiapkan ruangan…" lalu "Siap bertugas!") sebelum shift dimulai. | `components/ShiftSetup.tsx`, `lib/i18n/id.ts` (`tugasPeran`) |

#### O. Kampanye 7 Hari di Apotek

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-60 | Mode 7 Hari di Apotek terdiri dari 7 hari berurutan. Tiap hari punya satu event khusus yang pasti muncul pada jamnya (09:30, 10:00, 10:30, 11:00, 09:45, 10:15, 09:15) walau event acak tidak muncul; jeda event acak dikali 1,3 sampai 0,8 dan waktu memilih dikali 1,15 sampai 0,9 dari hari 1 ke hari 7. Mulai hari 5, kesulitan naik satu tingkat (Sulit tetap Sulit). Hari yang berakhir dengan game over dini tidak dicatat dan diulang; setelah hari 7 kampanye tamat. Shift Bebas tidak memicu event khusus. | `lib/game/kampanye.ts`, `KAMPANYE_BALANCE`, `EVENT_KAMPANYE` di `lib/game/events.ts` |
| FR-61 | Pemain yang masuk akun bisa menyimpan progres kampanye secara manual (dari rekap hari atau HP) atau otomatis setiap hari selesai bila Simpan Otomatis dinyalakan. Progres dimuat dari server saat masuk; bila progres di perangkat lebih jauh, progres itu dipertahankan. Server memvalidasi data (skema ketat, maksimal 7 hari, skor 0–1.000.000, bintang 0–3) dan menulis ulang nomor hari. Tamu bisa memainkan kampanye, tetapi progresnya hanya ada selama tab terbuka. | `app/api/kampanye/route.ts`, `lib/auth/rute.ts`, `lib/store/kampanye-store.ts`, `0005_kampanye.sql` |

#### P. HP dalam game

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-62 | HP dibuka dari tombol HP di HUD atau tombol Q, dengan animasi angkat 320 ms dan turun 240 ms; game berhenti selama HP terbuka. Aplikasinya: Hubungi Unit, Catatan (maksimal 600 karakter, disimpan di perangkat), Resep Aktif, Buku Racik, Agenda 7 Hari, Simpan, Peringkat, Panduan, Tutorial, Lencana, Akun, Status, serta Pengaturan, Jeda, dan Keluar. Profil menampilkan nama dan ID pemain 9 digit. | `components/PonselGame.tsx`, `PONSEL_BALANCE`, `lib/auth/id-pemain.ts` |
| FR-63 | Hubungi Unit menelepon staf unit lain untuk bantuan sekali pakai: Towa (Kacau −10, Moral +3), Ezra (Stamina +14, Tenaga +4), Ciel (Kacau −6, Stamina +6), Sooda (Moral +7, Tenaga +6), Don (Moral +5, Kacau −5), lalu menunggu jeda 75 detik. | `PONSEL_BALANCE.bantuan`, `lib/game/engine.ts` |

#### Q. Suasana, staf, dan ruangan

| ID | Kebutuhan | Sumber |
|---|---|---|
| FR-64 | Event tertentu mengubah suasana ruangan dan kembali normal setelah diputuskan (atau setelah batas aman bila tidak diputuskan): listrik padam (ruangan gelap, senter, lemari pendingin tetap menyala), komputer lambat (layar berkedip), alarm lemari pendingin, pasien marah dan rombongan pasien (rona waspada), KLB diare (rona lebih kuat), inspeksi mutu, dan sambutan hari pertama. | `lib/game/suasana.ts` (`SUASANA_EVENT`) |
| FR-65 | Setiap staf hanya ada satu di seluruh peta. Edmin adalah rekan kerja Ezra di Unit VAS: bila semua sprite Edmin termuat, Edmin yang mengantar kiriman Gudang dan Ezra tetap di Unit VAS; bila tidak, Ezra sendiri yang mengantar dan Edmin tidak muncul. Kiriman Gudang baru bisa diperiksa setelah paketnya ada di RECEIVING DOCK; kiriman pagi sudah ada di dock saat shift dimulai. | `lib/game/pasangan-kerja.ts`, `lib/game/kesadaran-npc.ts` |
| FR-66 | Sekat antar ruangan digambar sebagai tembok bergaya 3/4 dengan bayangan. Setiap sambungan denah punya satu pintu kayu yang terbuka saat aktor mendekat (0,22 detik) dan menutup lagi setelah sepi (0,35 detik, jeda 0,45 detik); ubin pintu tetap bisa dilewati. | `lib/game/tembok-ruang.ts`, `lib/game/pintu-ruang.ts` |
| FR-67 | Potret Edmin dan Doc Susi berseragam VAS punya varian wajah kesal untuk event tertentu, dan rekap shift memakai potret karakter dengan wajah kesal saat game over dini. Pasien Kahoca tidak pernah memakai potret kesal; pada event pasien marah dan resep tanpa tanda tangan, teksnya diganti versi Kahoca yang penasaran dan senang dengan id pilihan dan efek stat yang sama. | `lib/game/potret.ts`, `lib/game/kahoca.ts`, `components/ShiftRecapModal.tsx` |

### 3.3 Kebutuhan non-fungsional

Dikelompokkan menurut karakteristik ISO/IEC 25010.

| ID | Karakteristik ISO 25010 | Kebutuhan | Sumber |
|---|---|---|---|
| NFR-01 | Efisiensi kinerja | JS awal sampai menu ≤ 200 KB gzip | `scripts/perf.mjs` (TARGET) |
| NFR-02 | Efisiensi kinerja | Lighthouse Performance mobile ≥ 90, LCP ≤ 2500 ms, TBT ≤ 200 ms, CLS ≤ 0,05, transfer awal ≤ 1024 KB, waktu sampai interaktif (4G simulasi) ≤ 2500 ms | `scripts/perf.mjs` |
| NFR-03 | Efisiensi kinerja | FPS bermain ≥ 55 (desktop) dan ≥ 30 (CPU diperlambat 4×); rata-rata long task ≤ 100 ms; pertumbuhan heap setelah shift penuh ≤ 15 MB | `scripts/perf.mjs` |
| NFR-04 | Efisiensi kinerja | HUD React disinkronkan dari engine paling cepat tiap 0,15 detik, bukan tiap frame | `lib/game/balance.ts` (`hudSyncIntervalSeconds`) |
| NFR-05 | Keamanan (kerahasiaan) | password tidak pernah disimpan atau dicatat oleh aplikasi; sesi di cookie HttpOnly, Secure, awalan `__Host-` | `lib/auth/sesi.ts`, `tests/security/` |
| NFR-06 | Keamanan (integritas) | CSP ber-nonce per permintaan dan header keamanan di semua halaman | `proxy.ts`, `next.config.ts` |
| NFR-07 | Keamanan (integritas) | semua badan permintaan dibatasi 4096 byte, wajib JSON, Origin sama, dan divalidasi zod mode strict | `lib/auth/http.ts`, `lib/auth/skema.ts` |
| NFR-08 | Keamanan (ketahanan serangan) | batas laju di Postgres, menolak saat database gagal (fail-closed): gagal masuk 5 per username per 15 menit, masuk 30 per IP per 15 menit, daftar 5 per IP per jam, ganti password 5 per akun per jam, skor 1 per akun per 30 detik, progres 30 per akun per menit, simpan kampanye 20 per akun per menit, hapus akun 5 per akun per jam; admin 5 gagal per akun dan 20 per IP per 15 menit, 120 aksi per menit, ubah akun (ganti username, reset password) 20 per akun per jam, ekspor CSV 10 per akun per jam | `lib/auth/konfigurasi.ts` |
| NFR-09 | Keamanan (kerahasiaan data) | RLS aktif di semua tabel; kolom `user_id` dan `shift_nonce` di `scores` tidak bisa dibaca publik; tabel admin tidak bisa diakses klien; `campaign_saves` hanya bisa dibaca pemiliknya dan ditulis server | `supabase/migrations/0002_auth_progress.sql`, `0003_admin.sql`, `0005_kampanye.sql` |
| NFR-10 | Keamanan (akuntabilitas) | aksi admin tercatat dengan waktu, admin, aksi, target; password sementara hasil reset tidak pernah dicatat | `0003_admin.sql`, `0004_admin_lanjutan.sql` |
| NFR-11 | Keandalan | tanpa Supabase, game tetap bisa dimainkan sebagai tamu dengan papan peringkat lokal | `lib/game/leaderboard-client.ts` |
| NFR-12 | Keandalan | engine tidak bocor memori dan tetap stabil saat dimainkan bot selama shift penuh di tiga kesulitan | `tests/unit/bot-kasir.test.ts` |
| NFR-13 | Kemudahan penggunaan | teks minimal 12 px (14 px untuk isi utama), tanpa teks terpotong, kontras warna ≥ 4,5:1, lolos axe-core | `tests/layout/layout.spec.ts`, commit `6663e06` |
| NFR-14 | Kemudahan penggunaan | dialog Akun dan formulir Daftar muat tanpa gulir di lanskap tinggi 390 px | `tests/layout/layout.spec.ts`, commit `6663e06` |
| NFR-15 | Portabilitas | berjalan di desktop 720p/1080p, ponsel lanskap (640, 844, 851 px), dan tablet 1024 px | `playwright.config.ts` |
| NFR-16 | Kemudahan pemeliharaan | TypeScript strict, ESLint, angka keseimbangan terpusat di `balance.ts`, teks di `lib/i18n/id.ts` | `tsconfig.json`, `eslint.config.mjs` |
| NFR-17 | Kemudahan pemeliharaan | CI menjalankan lint, typecheck, build, unit, security, e2e, layout, perf di setiap push dan PR | `.github/workflows/ci.yml`, `package.json` (`test:all`) |
| NFR-18 | Keandalan (toleransi kesalahan) | satu nilai rusak di `localStorage` tidak mereset pengaturan lain; masuk tetap berjalan sebelum migrasi admin `0003` dijalankan | `lib/store/game-store.ts`, `lib/auth/penyedia-supabase.ts` |
| NFR-19 | Keamanan (integritas) | ekspor CSV mengutip setiap sel dan memberi awalan `'` pada sel yang diawali `= + - @`, tab, atau CR (anti CSV injection) | `lib/admin/csv.ts` |
| NFR-20 | Keamanan (ketahanan serangan) | reset password admin mencabut semua sesi akun lebih dulu lewat `omz_cabut_sesi`; bila fungsi belum ada, password tidak diubah (gagal-tertutup) | `0004_admin_lanjutan.sql` |

### 3.4 Kebutuhan data

| Entitas | Isi pokok | Sumber |
|---|---|---|
| `scores` | skor per shift: nama pemain, unit, kesulitan, durasi, skor 0–1.000.000, dilayani, kesalahan, `user_id`, `shift_nonce` | `0001_scores.sql`, `0002_auth_progress.sql` |
| `profiles` | username unik (tidak peka huruf besar), waktu dibuat, `blocked_at` | `0002`, `0003` |
| `player_progress` | resep terbuka (≤ 64), pencapaian (≤ 32), penghitung (≤ 2048 byte) | `0002` |
| `auth_rate_limits` | kunci (hash), awal jendela, jumlah | `0002` |
| `admin_users` | daftar admin | `0003` |
| `admin_audit_log` | log aksi admin; aksi yang diizinkan diperluas di `0004` | `0003`, `0004` |
| `campaign_saves` | satu simpanan kampanye per akun: data JSON (≤ 4096 byte), saklar simpan otomatis, waktu diperbarui | `0005` |
| `localStorage` | pengaturan, skor terbaik, lencana, unit tuntas, status tutorial, papan lokal, progres resep, catatan HP | `lib/store/game-store.ts`, `lib/game/leaderboard-client.ts`, `lib/game/resep-progress.ts`, `components/PonselGame.tsx` |

Rancangan lengkap dan ERD ada di [03-SDD.md](03-SDD.md) dan [04-diagram.md](04-diagram.md#1-erd).

### 3.5 Batasan desain
- Kanvas logis 960×540, ubin 48 px, grid 20×11 per ruangan (`lib/game/balance.ts`); peta gabungan 60×22 ubin (`lib/game/peta-dunia.ts`).
- Next.js App Router, semua rute API `runtime = "nodejs"` dan `dynamic = "force-dynamic"`.
- Kunci HMAC token shift diturunkan dari service role key; nilai kunci tidak boleh ditulis di kode atau dokumen.

---

## 4. Matriks keterlacakan

| Kebutuhan | Modul utama | Tes yang membuktikan |
|---|---|---|
| FR-01, FR-02 | `LoadingScreen`, `MainMenu` | e2e "loading → menu → shift tanpa error console" |
| FR-07, FR-14 | `input.ts`, `input-terpadu.ts` | e2e "PC: WASD menggerakkan karakter", joystick (4 tes), "jeda otomatis saat tab tersembunyi" |
| FR-08 | `pathfinding.ts`, `peta-dunia.ts` | unit `pathfinding.test.ts` (4 tes) |
| FR-10, FR-11, FR-22, FR-23 | `stats.ts`, `scoring.ts` | unit `stats-scoring.test.ts` (7 tes), bot "diam game over dini" |
| FR-16 s.d. FR-21 | `racik.ts`, `recipes.ts`, `resep-progress.ts`, `engine.ts` | unit `lab-racik.test.ts` (28), `engine-lab.test.ts` (4), e2e "Lab Racik alur racik penuh 3 bintang", "Buku saku resep terkunci tanpa takaran" |
| FR-26 s.d. FR-29, FR-28a | `lib/auth/*`, `app/api/auth/hapus` | security `aturan.test.ts` (14), `api.test.ts` (41, termasuk 5 tes hapus akun), browser "daftar via UI" |
| FR-30 s.d. FR-34 | `lib/skor/*`, `lib/auth/rute.ts` | security `api.test.ts` (termasuk "validasi server: skor dihitung ulang dari rincian dan log aksi shift"), `rls.test.ts` (19) |
| FR-35 s.d. FR-38, NFR-19, NFR-20 | `lib/admin/*` | security `admin.test.ts` (26), unit `csv.test.ts` (3) |
| FR-39 | `tutorial.ts` | unit `tutorial-input.test.ts` (4) |
| NFR-01 s.d. NFR-03 | seluruh klien | `npm run test:perf` |
| NFR-05 s.d. NFR-10 | `proxy.ts`, `lib/auth/*`, migrasi | `npm run test:security` (109 tes Vitest + 2 Playwright + pemindai rahasia) |
| NFR-12 | `engine.ts` | unit `bot-kasir.test.ts` (10) |
| NFR-18 | `game-store.ts` | unit `store-penyimpanan.test.ts` (2) |
| FR-41, FR-42 | `kamera.ts`, `pemandu.ts`, `engine.ts` | unit `kamera-pemandu.test.ts` (15), e2e "kamera: peta diperbesar dan karakter selalu di dalam pandangan" |
| NFR-13 s.d. NFR-15, FR-44 | komponen UI | `npm run test:layout` |
| FR-45, FR-46 | `peta-dunia.ts`, `engine.ts` | unit `peta-dunia.test.ts` (11), e2e "peta gabungan: lewat pintu ke ruangan unit lain, kamera ikut, dan ada notifikasi" |
| FR-47, FR-49 | `kesadaran-npc.ts` | unit `kesadaran-npc.test.ts` (20) |
| FR-48 | `kesadaran-npc.ts`, `engine.ts` | unit `loket-bantuan.test.ts` (2) |
| FR-50 | `kesadaran-npc.ts` | unit `paket-kurir.test.ts` (2), `kurir-lintas-ruang.test.ts` (11) |
| FR-51 | `cahaya.ts`, `shadows.ts` | unit `cahaya.test.ts` (4), `bayangan.test.ts` (3) |
| FR-52 | `assets.ts` | unit `aset.test.ts` (3), `aset-coba-ulang.test.ts` (1) |
| FR-53 | `TiraiTransisi.tsx` | unit `tirai-transisi.test.ts` (1) |
| FR-54 | `pemandu.ts` | unit `bantuan-mudah.test.ts` (3) |
| FR-55 | `racik.ts` | unit `lab-racik.test.ts` (5 tes grosir di antara 28) |
| FR-05, FR-56 s.d. FR-59 | `ShiftSetup.tsx`, `balance.ts` | e2e "loading → menu → shift berjalan tanpa error console" (melewati keempat langkah dan layar bersiap); layout `npm run test:layout` |
| FR-60 | `kampanye.ts`, `engine.ts` | unit `kampanye.test.ts` (11: kenaikan kesulitan, jeda event, roadmap, hari lulus dan gagal, normalisasi, event khusus tepat jam, shift bebas) |
| FR-61 | `kampanye-store.ts`, `lib/auth/rute.ts`, `0005_kampanye.sql` | unit `kampanye-store.test.ts` (5), security `api.test.ts` (6 tes `/api/kampanye`), `rls.test.ts` (3 tes `campaign_saves`) |
| FR-62, FR-63 | `PonselGame.tsx`, `engine.ts` | unit `kampanye.test.ts` ("hubungi unit lewat HP", "animasi HP") |
| FR-64 | `suasana.ts` | unit `suasana.test.ts` (7) |
| FR-65 | `pasangan-kerja.ts`, `kesadaran-npc.ts` | unit `kurir-lintas-ruang.test.ts` (11) |
| FR-66 | `pintu-ruang.ts`, `tembok-ruang.ts` | unit `pintu-ruang.test.ts` (5) |
| FR-67 | `potret.ts`, `kahoca.ts` | unit `potret.test.ts` (4), `kahoca.test.ts` (4) |

Hasil setiap tes ada di [05-STD.md](05-STD.md).
