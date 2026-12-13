# 03. SDD: Dokumen Desain Perangkat Lunak

Struktur mengikuti IEEE Std 1016-2009, *Software Design Descriptions* (sudut pandang konteks, komposisi, logika, informasi, antarmuka, interaksi, keadaan, dan penempatan).

| Butir | Isi |
|---|---|
| Versi kode acuan | commit `975b649` (digabung ke cabang dokumentasi sebagai `d635f9d`), 14 Desember 2026 WITA |
| Disusun | 13 Desember 2026, diperbarui 14 Desember 2026 |
| Kebutuhan | [02-SRS.md](02-SRS.md) |
| Diagram | [04-diagram.md](04-diagram.md) |

Bagian antarmuka pengguna bisa berubah karena audit tampilan masih berjalan.

---

## 1. Sudut pandang konteks

OmepraZone punya tiga pihak luar: **pemain** (tamu atau akun), **admin**, dan **Supabase** (Postgres + Auth). Browser tidak pernah menghubungi Supabase secara langsung; semua lewat rute server Next.js (`lib/keamanan/csp.ts`: `connect-src 'self'`). Diagram konteks ada di [DFD level 0](04-diagram.md#11-dfd-level-0-diagram-konteks).

## 2. Sudut pandang komposisi (arsitektur)

Arsitektur berlapis dengan pemisahan jelas antara engine game (imperatif, per frame) dan UI React (deklaratif, per kejadian).

| Lapisan | Isi | Folder |
|---|---|---|
| Presentasi | 25 komponen React: layar, HUD, modal, kontrol sentuh, panel akun dan admin, tirai transisi (`TiraiTransisi`), pembungkus animasi (`MotionHost`) | `components/`, `app/page.tsx`, `app/admin/page.tsx` |
| State UI | Zustand: layar aktif, pengaturan, snapshot HUD; store kontrol sentuh | `lib/store/` |
| Engine game | loop `requestAnimationFrame`, render kanvas, input, A*, peta gabungan, staf NPC, cahaya, bayangan, audio, event, telepon, Lab Racik, tutorial | `lib/game/engine.ts` dan modul `lib/game/*` |
| Logika peran | satu pengendali per unit di balik antarmuka `RoleSessionController` | `lib/game/roles/` |
| Domain murni | stat, skor, racik, resep, pathfinding, peta gabungan, keseimbangan angka | `lib/game/stats.ts`, `scoring.ts`, `racik.ts`, `recipes.ts`, `pathfinding.ts`, `balance.ts` |
| Klien API | pemanggil `fetch` ke `/api/*` dari browser | `lib/auth/klien.ts`, `lib/admin/klien.ts`, `lib/game/leaderboard-client.ts` |
| API server | rute Next.js (runtime Node.js, dinamis) | `app/api/**/route.ts` |
| Layanan server | aturan, validasi, sesi, batas laju, token shift, validasi rincian skor, token admin, CSV | `lib/auth/`, `lib/skor/`, `lib/admin/` |
| Penyedia data | `penyedia-supabase.ts` (produksi), `penyedia-memori.ts` (tes saja, D-19) | `lib/auth/` |
| Data | Postgres dengan RLS; 4 migrasi | `supabase/migrations/` |
| Lintas | CSP nonce (`proxy.ts`), header keamanan (`next.config.ts`), service worker (`public/sw.js`, tidak meng-cache `/api/` dan `/admin`), teks (`lib/i18n/id.ts`) | |

Diagram komponen: [04-diagram.md §8](04-diagram.md#8-component-diagram). Diagram penempatan: [§9](04-diagram.md#9-deployment-diagram).

## 3. Sudut pandang logika (modul inti)

### 3.1 `PharmacyGameEngine` (`lib/game/engine.ts`)
Kelas pusat yang memiliki kanvas, loop, dan semua subsistem.

| Metode publik | Fungsi |
|---|---|
| `start()`, `stop()` | memulai dan menghentikan loop |
| `setPaused(b)`, `isPaused()` | jeda |
| `setAnalogMove(x, y)`, `releaseAnalogMove()` | gerak dari joystick |
| `triggerAction()` | tombol Aksi / E |
| `dispatchModalAction(aksi)` | jawaban dari modal React kembali ke engine |
| `handlePointerInput/Move/Leave` | klik dan sentuhan di kanvas |
| `syncCanvasResolution()` | menyesuaikan resolusi saat ukuran berubah |
| `tutorialLanjut()`, `tutorialUlangiPetunjuk()`, `tutorialLewati()` | kendali tutorial |
| `debugSnapshot()`, `setE2eTimeScale()`, `e2eAdvance()`, `targetSaatIni()` | kait khusus tes, hanya aktif dengan `E2E_ALLOW=1` |

Metode privat penting: `update(dt)`, `updateRandomEvents`, `updatePhone`, `checkAndHandleGameOver`, `finishShift(earlyReason)`, `tanganiAksiLab`, `prosesPeristiwaResep`.

Engine mengirim snapshot HUD ke Zustand paling cepat tiap 0,15 detik (`hudSyncIntervalSeconds`), sehingga React tidak dirender ulang tiap frame. Kamera dan garis bantu diperbarui di langkah render (`perbaruiKamera`). Lantai, dinding, dan cahaya per ruangan digambar sekali ke kanvas cache, jadi biaya per frame tetap dua `drawImage` (D-25). Di peta gabungan, ruangan unit yang dimainkan digambar penuh, sedangkan empat ruangan lain diambil dari cache statis berskala paling besar 2 (`skalaCacheTetanggaMaks`); staf di ruangan tetangga tetap bergerak di atas cache itu (D-27, D-38). Aset dimuat bertahap: tahap pertama kecil untuk menu, sprite setelah layar pembuka; aset yang gagal dicoba ulang dan sementara diganti gambar cadangan (D-28, D-44).

### 3.2 `RoleSessionController` (`lib/game/gameplay-types.ts`)
Antarmuka yang diimplementasikan kelima unit dan dibuat lewat `createRoleSessionController` di `lib/game/roles/index.ts` (pola *Strategy* + *Factory*):

`update(dt, walkable, callbacks, seats?)`, `onStationInteract`, `onNpcClicked`, `handleModalAction`, `getCurrentTaskText`, `getActiveModal`, `getActiveOrderChip`, `getQueuedCount`, `getHighlightedStationIds`, `getCarriedItemBadge`, `getVisualNpcs`, serta opsional `configureTutorial` dan `tutorialSpawnPatient` (hanya Kasir).

Implementasi: `kasir.ts`, `gudang.ts`, `rawat-inap.ts`, `vas.ts`, `packing.ts`.

### 3.3 Domain murni
| Modul | Isi |
|---|---|
| `stats.ts` | menerapkan perubahan stat, menjepit 0–100, memeriksa game over |
| `scoring.ts` | `calculateShiftScoreBreakdown` (rumus di SRS FR-22) dan bintang |
| `racik.ts` | mesin tahap racik `ambil → takar → campur → kemas → selesai`, penilaian takaran dalam "bagian", bintang 0,85/0,6 |
| `recipes.ts` | 8 resep, bahan target, toleransi, bahan jebakan, peringatan |
| `resep-progress.ts` | resep terbuka dan 8 pencapaian; simpan di `omz_resep_v1` |
| `pathfinding.ts` | A* di grid 20×11 |
| `peta-dunia.ts` | denah gabungan lima ruangan (`DENAH_GABUNGAN`), 5 pintu (`PINTU_GABUNGAN`), jalur lintas pintu (`cariJalurDunia`), pemeriksaan akses stasiun menurut tupoksi (`periksaAksesStasiun`) |
| `kesadaran-npc.ts` | staf hidup (`StafHidup`, `PengaturStaf`): rutinitas kerja, datang ke karakter, menelepon, menitip pesan, membawa keluhan pasien (`perantaraKeluhanPasien`), membawa paket |
| `cahaya.ts` | warna siklus hari menurut jam shift (`warnaSiklusHari`) dan sumber cahaya per stasiun |
| `shadows.ts` | bayangan kontak di lantai dan di atas permukaan perabot (`gambarBayanganDiPermukaan`) |
| `kamera.ts` | ukuran pandang, batas kamera dengan memperhitungkan HUD, target, langkah halus, konversi titik layar ke dunia |
| `pemandu.ts` | titik garis bantu berjarak sama di sepanjang jalur, tingkat kecerahannya, dan bantuan setengah waktu di Mudah (`bantuanSetengahWaktu`) |
| `balance.ts` | semua angka keseimbangan (laju jam, stat awal, event, Lab, skor) |
| `badges.ts`, `events.ts`, `phone.ts`, `hints.ts`, `drugs.ts`, `tutorial.ts` | lencana, event acak, telepon, petunjuk, data obat, langkah tutorial |

### 3.4 Layanan akun (`lib/auth/layanan.ts`)
`LayananAkun` menggabungkan empat antarmuka sehingga rute tidak bergantung pada Supabase (*Dependency Inversion*):

| Antarmuka | Metode |
|---|---|
| `PenyediaAuth` | `daftar`, `masuk`, `pengguna`, `segarkan`, `keluar(akses, "lokal" \| "global")`, `gantiPassword`, `usernameDari`, `muatProgres`, `simpanProgres`, `hapusAkun` |
| `PenyimpanBatasLaju` | `periksa(kunci, jendelaDetik, maks, tambah)`, `reset` |
| `PenyimpanSkor` | `daftar(role, difficulty, shiftLength, batas)`, `simpan(skor)`, `hapusMilik` |
| `PenyediaAdmin` | `adalahAdmin`, `diblokir`, `ringkasan`, `daftarAkun`, `aturBlokir`, `daftarSkor`, `hapusSkor`, `gantiUsername`, `resetPassword`, `catatAudit`, `daftarAudit` |

Produksi memakai `penyedia-supabase.ts`; tes memakai `penyedia-memori.ts`.

Diagram kelas: [04-diagram.md §7](04-diagram.md#7-class-diagram).

## 4. Sudut pandang informasi (data)

### 4.1 Basis data
| Tabel | Kunci | Kolom | Migrasi |
|---|---|---|---|
| `scores` | `id uuid` | `player_name` (1–20), `character_id`, `role`, `difficulty`, `shift_length`, `score` (0–1.000.000), `served`, `mistakes`, `created_at`, `user_id` → `auth.users` (set null), `shift_nonce` (unik bila ada) | 0001, 0002 |
| `profiles` | `id` → `auth.users` (cascade) | `username` `^[a-z0-9_]{3,20}$`, `username_lower` (unik), `created_at`, `blocked_at` | 0002, 0003 |
| `player_progress` | `user_id` → `auth.users` (cascade) | `unlocked_recipes text[]` ≤ 64, `achievements text[]` ≤ 32, `counters jsonb` ≤ 2048 byte, `updated_at` | 0002 |
| `auth_rate_limits` | `kunci` (≤ 128) | `jendela_mulai`, `jumlah` | 0002 |
| `admin_users` | `user_id` → `auth.users` (cascade) | `catatan` (≤ 200), `created_at` | 0003 |
| `admin_audit_log` | `id bigint identity` | `admin_id` → `auth.users` (set null), `aksi` (`masuk_admin`, `blokir_akun`, `buka_blokir_akun`, `hapus_skor`, dan sejak 0004 `ganti_username`, `reset_password`, `ekspor_csv`), `target`, `detail jsonb` ≤ 1024 byte, `created_at` | 0003, 0004 |

Indeks: `scores (role, difficulty, shift_length, score desc)`, `scores (user_id, created_at desc)`, `admin_audit_log (created_at desc)`, `auth_rate_limits (jendela_mulai)`.

Fungsi: `omz_batas_laju(p_kunci, p_jendela_detik, p_maks, p_tambah)`, `omz_reset_batas_laju(p_kunci)`, `omz_is_admin(p_user)` (security definer), `omz_cabut_sesi(p_user)` (0004, security definer, hanya service role, dipakai saat admin mereset password).

RLS: `scores` boleh dibaca publik (kolom `user_id` dan `shift_nonce` dicabut untuk anon), `profiles` dan `player_progress` hanya dibaca pemilik, tabel batas laju dan admin tidak punya policy untuk klien (hanya server dengan service role).

ERD: [04-diagram.md §1](04-diagram.md#1-erd).

### 4.2 Penyimpanan di browser (`localStorage`)
`fc_local_leaderboard_v1`, `fc_player_name_v1`, `fc_music_vol_v1`, `fc_sfx_vol_v1`, `fc_muted_v1`, `fc_visual_hints_v1`, `fc_best_scores_v1`, `fc_badges_v1`, `fc_completed_roles_v1`, `fc_tutorial_status_v1`, `omz_resep_v1`.

Setiap kunci dibaca sendiri-sendiri dan isinya divalidasi (`lib/store/game-store.ts`). Jika satu nilai rusak, hanya nilai itu yang diabaikan dan diganti bawaan; pengaturan lain tetap terbaca. Skor terbaik hanya menerima peran yang dikenal dan angka (AUD-24, tes `store-penyimpanan.test.ts`).

Sebelum migrasi `0003_admin.sql` dijalankan, kolom `profiles.blocked_at` belum ada. Penyedia Supabase menganggap galat Postgres `42703` (kolom tidak ada) sebagai "tidak diblokir" sehingga masuk tetap berjalan (AUD-22, `lib/auth/penyedia-supabase.ts`). Service worker tidak pernah menyimpan `/api/` maupun `/admin` di cache (AUD-23, `public/sw.js`).

### 4.3 Cookie
| Cookie | Isi | Umur | Atribut |
|---|---|---|---|
| `__Host-omz_akses` | token akses Supabase | sesuai masa berlaku token akses | HttpOnly, Secure, SameSite=Lax, Path=/ |
| `__Host-omz_segar` | token penyegar | 30 hari | sama |
| `__Host-omz_admin` | token mode admin bertanda tangan HMAC | 30 menit | HttpOnly, Secure, SameSite=Strict |

## 5. Sudut pandang antarmuka (API)

Semua rute: `runtime = "nodejs"`, `dynamic = "force-dynamic"`, header `Cache-Control: no-store` dan CSP API ketat. Permintaan yang mengubah data wajib JSON (415 jika bukan), berasal dari origin yang sama (403 jika bukan), dan berukuran ≤ 4096 byte (413 jika lebih).

| Metode & rute | Fungsi | Jawaban penting |
|---|---|---|
| `GET /api/scores?role=&difficulty=&length=` | Top 20 | 200 |
| `GET /api/scores?session=1` | token shift untuk akun | 200, 401 tamu |
| `POST /api/scores` | kirim skor dengan token shift dan `rincian`; server menghitung ulang skor (`lib/skor/validasi-shift.ts`) | 201, 400, 401, 403 token, 409 ganda, 422 tidak wajar atau rincian tidak cocok, 429, 503 |
| `GET /api/progress`, `PUT /api/progress` | muat dan gabungkan progres resep | 200, 401, 429 |
| `POST /api/auth/register` | daftar | 201, 400, 409 username dipakai, 422 username/password tidak sah, 429 |
| `POST /api/auth/login` | masuk | 200, 401 (pesan seragam), 403 diblokir, 429 |
| `POST /api/auth/logout` | keluar | 200 |
| `GET /api/auth/me` | status sesi | 200 |
| `POST /api/auth/password` | ganti password | 200, 401, 403 password lama salah, 422, 429 |
| `POST /api/auth/hapus` | hapus akun sendiri (password + kata `HAPUS`) | 200, 400 konfirmasi salah, 401, 403 password salah atau akun admin, 429 |
| `GET /api/admin/status` | apakah sesi admin aktif | 200 atau 404 |
| `POST /api/admin/masuk`, `POST /api/admin/keluar` | masuk dan keluar mode admin | 200, 401, 404, 429 |
| `GET /api/admin/ringkasan` | 4 angka ringkasan | 200, 404 |
| `GET /api/admin/akun`, `POST /api/admin/akun` | cari akun, blokir/buka blokir | 200, 404 |
| `GET /api/admin/skor`, `POST /api/admin/skor` | saring skor, hapus skor | 200, 404 |
| `POST /api/admin/akun/username` | ganti username pemain | 200, 400, 404, 409 nama terpakai atau akun ditolak (admin), 422 diri sendiri atau nama tidak sah, 429, 503 |
| `POST /api/admin/akun/reset` | reset password; password sementara ditampilkan sekali | 200, 400, 404, 409 akun ditolak (admin), 422 diri sendiri, 429, 503 bila gagal (termasuk saat `omz_cabut_sesi` belum ada) |
| `GET /api/admin/ekspor` | unduh maksimal 5000 skor terbaru sebagai CSV | 200 (`text/csv`), 404, 429 |
| `GET /api/admin/audit` | log aksi admin | 200, 404 |

Rute admin menjawab 404 (bukan 403) untuk bukan admin agar keberadaannya tidak terbaca (D-24).

## 6. Sudut pandang interaksi

Alur penting (masuk, kirim skor, Lab Racik, admin) digambar sebagai sequence diagram di [04-diagram.md §4](04-diagram.md#4-sequence-diagram).

## 7. Sudut pandang keadaan

Mesin keadaan untuk layar aplikasi (`loading → menu → setup → playing`), fase pasien, tahap racik, dan telepon ada di [04-diagram.md §5](04-diagram.md#5-state-machine-diagram).

## 8. Desain keamanan

| Ancaman | Kendali | Bukti |
|---|---|---|
| XSS | CSP `script-src 'self' 'nonce-…' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`; React meng-escape teks; username dibatasi `[a-z0-9_]` | `lib/keamanan/csp.ts`, tes browser "XSS username ditolak" |
| Clickjacking | `X-Frame-Options: DENY`, `frame-ancestors 'none'` | `next.config.ts` |
| Pencurian sesi | cookie `__Host-`, HttpOnly, Secure | `lib/auth/sesi.ts` |
| CSRF | cek Origin sama, wajib `application/json`, SameSite | `lib/auth/http.ts` |
| Tebak password | batas gagal per username dan per IP, pesan seragam, fail-closed | `lib/auth/konfigurasi.ts`, D-16 |
| Skor palsu | token shift HMAC sekali pakai, umur ≥ 8 detik dan ≤ 3 jam, batas kewajaran, nonce unik, nama dari sesi, skor dihitung ulang dari rincian dan log aksi | `lib/skor/*`, D-17, D-18, D-35 |
| CSV injection | setiap sel dikutip, sel berawalan `= + - @`, tab, atau CR diberi `'` | `lib/admin/csv.ts`, `tests/unit/csv.test.ts` |
| Sesi lama setelah reset | sesi akun dicabut sebelum password diganti, gagal-tertutup | `omz_cabut_sesi`, D-33 |
| Akses data langsung | RLS, kolom sensitif dicabut, tanpa policy tulis untuk klien | migrasi, `tests/security/rls.test.ts` |
| Penyalahgunaan admin | peran di database, konfirmasi password, token 30 menit SameSite=Strict, log audit, 404 untuk bukan admin | D-24, `tests/security/admin.test.ts` |
| Rahasia bocor | pemindai `scripts/scan-secrets.mjs` di berkas, riwayat git, dan bundle | `npm run test:security` |

Risiko sisa yang tercatat di audit: klien yang dimodifikasi masih bisa mengarang log rincian yang konsisten (D-35), migrasi `0004` belum dijalankan ke produksi, metrik browser belum diukur di lingkungan audit (AUD-07), batas per-IP bawaan Supabase Auth (AUD-13), RLS belum diuji pada Supabase sungguhan (AUD-14, diuji di PGlite), admin tanpa 2FA, dan akun tanpa pemulihan password.

## 9. Keputusan desain

Ringkasan dari `docs/audit/DECISIONS.md` (D-01 s.d. D-48):

| ID | Keputusan | Alasan singkat |
|---|---|---|
| D-03 | fitur Framer Motion dimuat asinkron (`LazyMotion`) | memangkas JS awal |
| D-04 | pemuatan aset bertahap | menu tampil lebih cepat |
| D-06, D-21 | atlas sprite, WebP lossless, cache-first | lebih sedikit permintaan dan byte |
| D-10 | Lab Racik sebagai stasiun di Kasir dan Packing, bukan peran baru | tidak mengubah lima peran |
| D-13 | takaran dalam satuan "bagian", bukan dosis | edukasi, bukan nasihat medis |
| D-14 | akun username + password dengan email sintetis | tanpa mengumpulkan email |
| D-15 | CSP ber-nonce dan halaman dinamis | mencegah skrip sisipan |
| D-16 | batas laju di Postgres, gagal-tertutup | tetap aman saat serverless berganti instans |
| D-17 | kunci token shift diturunkan dari kunci yang sudah ada | tanpa variabel env baru |
| D-18 | skor global khusus akun | menekan skor palsu |
| D-19 | penyedia memori hanya untuk tes | logika rute bisa diuji tanpa Supabase |
| D-20 | progres akun hanya bertambah | mencegah progres terhapus karena sinkron |
| D-22, D-23 | gaya jendela piksel pastel dan tata letak rapat | konsisten dan muat di ponsel |
| D-24 | mode admin dengan peran di database dan konfirmasi password | hak admin tidak bisa dipalsukan dari klien |
| D-25 | kamera mengikuti pemain, garis bantu cahaya, pencahayaan per ruangan | peta terlalu kecil di ponsel dan rak atas tertutup HUD |
| D-26 | HUD ponsel satu baris | HUD dua baris menutupi area main |
| D-27 | peta gabungan lima ruangan dengan pintu; akses stasiun menurut tupoksi | permintaan pemilik: boleh digabung, beri notifikasi bila bukan tupoksi |
| D-28, D-37, D-40, D-47 | aset bertahap, diorama menu dipanggang, Framer Motion dipisah di `MotionHost`, render pembuka dikurangi | menurunkan TBT, TTI, dan transfer awal |
| D-29, D-30, D-43 | cahaya dinamis, animasi Lab, bayangan barang di atas perabot | barang tampak melayang dan ruangan terasa datar |
| D-31 | kamera dan gerak halus dengan `snapPiksel` | gambar bergetar saat bergerak |
| D-32 | hapus akun sendiri | pemain bisa menghapus datanya |
| D-33 | admin: ganti username, reset password, ekspor CSV | kebutuhan moderasi |
| D-34, D-38, D-39, D-48 | staf NPC bekerja menurut tupoksi, datang atau menelepon, membawa keluhan pasien | NPC tidak diam; permintaan pemilik |
| D-35 | validasi skor di server dari rincian | mengikat skor ke waktu bermain dan rumus resmi |
| D-36 | racikan grosir di Packing | tingkat kesulitan khusus Packing tanpa sediaan baru |
| D-41 | pasien hanya di ruang tunggu Kasir; Towa membuka loket 2 saat ramai | pasien tidak muncul di ruangan yang tidak perlu |
| D-42 | Ezra membawa dan menaruh paket | permintaan pemilik |
| D-44 | aset dicoba ulang dan gambar cadangan | aset kadang tidak muncul di sebagian browser |
| D-45 | tirai transisi selesai tutorial | perpindahan ke lobby terasa patah |
| D-46 | bantuan Mudah saat sisa waktu setengah | pemain Mudah dibantu menemukan tujuan |

## 10. Desain antarmuka pengguna

Wireframe (low-fi) dan mockup (gaya piksel pastel) untuk 8 layar ada di Figma; lihat [07-wireframe-mockup.md](07-wireframe-mockup.md). Desain Figma dibuat sebelum peta gabungan, jadi layar bermain di Figma masih satu ruangan. Token warna mockup sama dengan variabel `--px-*` di `app/globals.css`.
