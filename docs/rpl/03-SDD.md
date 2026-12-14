# 03. SDD: Dokumen Desain Perangkat Lunak

Struktur mengikuti IEEE Std 1016-2009, *Software Design Descriptions* (sudut pandang konteks, komposisi, logika, informasi, antarmuka, interaksi, keadaan, dan penempatan).

| Butir | Isi |
|---|---|
| Versi kode acuan | commit `cdcb38c` (`main`), 15 Desember 2026 WITA |
| Disusun | 13 Desember 2026, diperbarui 14 dan 15 Desember 2026 |
| Kebutuhan | [02-SRS.md](02-SRS.md) |
| Diagram | [04-diagram.md](04-diagram.md) |

Bagian antarmuka pengguna bisa berubah pada iterasi berikutnya.

---

## 1. Sudut pandang konteks

OmepraZone punya tiga pihak luar: **pemain** (tamu atau akun), **admin**, dan **Supabase** (Postgres + Auth). Browser tidak pernah menghubungi Supabase secara langsung; semua lewat rute server Next.js (`lib/keamanan/csp.ts`: `connect-src 'self'`). Diagram konteks ada di [DFD level 0](04-diagram.md#11-dfd-level-0-diagram-konteks).

## 2. Sudut pandang komposisi (arsitektur)

Arsitektur berlapis dengan pemisahan jelas antara engine game (imperatif, per frame) dan UI React (deklaratif, per kejadian).

| Lapisan | Isi | Folder |
|---|---|---|
| Presentasi | 26 komponen React: layar, atur shift 4 langkah dan layar bersiap (`ShiftSetup`), HUD, HP dalam game (`PonselGame`), modal, kontrol sentuh, panel akun dan admin, tirai transisi (`TiraiTransisi`), pembungkus animasi (`MotionHost`) | `components/`, `app/page.tsx`, `app/admin/page.tsx` |
| State UI | Zustand: layar aktif, pengaturan, snapshot HUD; store kontrol sentuh; store kampanye (progres 7 hari, simpan manual/otomatis) | `lib/store/` |
| Engine game | loop `requestAnimationFrame`, render kanvas, input, A*, peta gabungan, tembok dan pintu, staf NPC dan kerja berpasangan, suasana ruangan, cahaya, bayangan, audio, event, telepon, HP, Lab Racik, tutorial | `lib/game/engine.ts` dan modul `lib/game/*` |
| Logika peran | satu pengendali per unit di balik antarmuka `RoleSessionController` | `lib/game/roles/` |
| Domain murni | stat, skor, racik, resep, pathfinding, peta gabungan, kampanye, keseimbangan angka | `lib/game/stats.ts`, `scoring.ts`, `racik.ts`, `recipes.ts`, `pathfinding.ts`, `kampanye.ts`, `balance.ts` |
| Klien API | pemanggil `fetch` ke `/api/*` dari browser | `lib/auth/klien.ts`, `lib/admin/klien.ts`, `lib/game/leaderboard-client.ts` |
| API server | rute Next.js (runtime Node.js, dinamis) | `app/api/**/route.ts` |
| Layanan server | aturan, validasi, sesi, batas laju, token shift, validasi rincian skor, token admin, CSV | `lib/auth/`, `lib/skor/`, `lib/admin/` |
| Penyedia data | `penyedia-supabase.ts` (produksi), `penyedia-memori.ts` (tes saja) | `lib/auth/` |
| Data | Postgres dengan RLS; 5 migrasi | `supabase/migrations/` |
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
| `angkatPonsel()`, `turunkanPonsel()`, `progresPonsel()` | membuka dan menutup HP dalam game (game berhenti selama HP terbuka) |
| `hubungiUnit(staf)`, `sisaJedaBantuan()` | bantuan staf lewat HP dan sisa jedanya |
| `debugSnapshot()`, `setE2eTimeScale()`, `e2eAdvance()`, `targetSaatIni()` | kait khusus tes, hanya aktif dengan `E2E_ALLOW=1` |

Opsi `kampanye` (`AturanHariKampanye`) membawa aturan hari kampanye: event khusus dan jamnya, pengali jeda event acak, pengali waktu memilih, dan bobot event bertema. Tanpa opsi ini (shift bebas atau tutorial) tidak ada event khusus.

Metode privat penting: `update(dt)`, `updateRandomEvents`, `updatePhone`, `checkAndHandleGameOver`, `finishShift(earlyReason)`, `tanganiAksiLab`, `prosesPeristiwaResep`.

Engine mengirim snapshot HUD ke Zustand paling cepat tiap 0,15 detik (`hudSyncIntervalSeconds`), sehingga React tidak dirender ulang tiap frame. Kamera dan garis bantu diperbarui di langkah render (`perbaruiKamera`). Lantai, dinding, dan cahaya per ruangan digambar sekali ke kanvas cache, jadi biaya per frame tetap dua `drawImage`. Di peta gabungan, ruangan unit yang dimainkan digambar penuh, sedangkan empat ruangan lain diambil dari cache statis berskala paling besar 2 (`skalaCacheTetanggaMaks`); staf di ruangan tetangga tetap bergerak di atas cache itu. Aset dimuat bertahap: tahap pertama kecil untuk menu, sprite setelah layar pembuka; aset yang gagal dicoba ulang dan sementara diganti gambar cadangan.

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
| `kampanye.ts` | peta 7 hari (`ROADMAP_KAMPANYE`), tingkat efektif per hari (`tingkatEfektif`), pencatatan hari lulus (`catatHasilHari`, hari gagal tidak dicatat), dan penyaring data simpanan (`normalisasiKampanye`) yang dipakai klien dan server |
| `suasana.ts` | jenis suasana ruangan (`padam`, `layar_gangguan`, `alarm_dingin`, `tegang`, `darurat`, `inspeksi`, `sambutan`), pemetaan event ke suasana (`SUASANA_EVENT`), naik, bertahan, dan memudar |
| `pasangan-kerja.ts` | pasangan kerja Ezra dan Edmin di Unit VAS (`PASANGAN_KERJA`), syarat Edmin aktif (semua sprite termuat), pemilihan pengantar kiriman (`pilihPengantar`), titik ambil kiriman di Unit VAS |
| `pintu-ruang.ts` | pintu kayu per sambungan denah yang membuka saat aktor mendekat dan menutup setelah sepi |
| `tembok-ruang.ts` | sekat ruangan bergaya 3/4 (tebal, tinggi, sisi, bayangan) yang digambar ke cache; daun pintu digambar tiap frame |
| `potret.ts` | potret bicara tamu (Edmin), potret berekspresi, dan potret per event (`POTRET_EVENT`); Kahoca tidak pernah memakai wajah kesal |
| `kahoca.ts` | varian teks ceria untuk event yang dibawakan Kahoca (`VARIAN_EVENT_KAHOCA`); id pilihan dan efek stat tidak berubah |
| `balance.ts` | semua angka keseimbangan (laju jam, stat awal, event, Lab, skor, kampanye `KAMPANYE_BALANCE`, HP `PONSEL_BALANCE`, karakter dan seragam `SKIN_PER_PERAN`) |
| `badges.ts`, `events.ts`, `phone.ts`, `hints.ts`, `drugs.ts`, `tutorial.ts` | lencana, event acak, telepon, petunjuk, data obat, langkah tutorial |

### 3.4 Layanan akun (`lib/auth/layanan.ts`)
`LayananAkun` menggabungkan empat antarmuka sehingga rute tidak bergantung pada Supabase (*Dependency Inversion*):

| Antarmuka | Metode |
|---|---|
| `PenyediaAuth` | `daftar`, `masuk`, `pengguna`, `segarkan`, `keluar(akses, "lokal" \| "global")`, `gantiPassword`, `usernameDari`, `muatProgres`, `simpanProgres`, `muatKampanye`, `simpanKampanye`, `hapusAkun` |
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
| `campaign_saves` | `user_id` → `auth.users` (cascade) | `data jsonb` (null atau ≤ 4096 byte, sudah dinormalisasi server), `auto_save boolean` (bawaan false), `updated_at` | 0005 |

Indeks: `scores (role, difficulty, shift_length, score desc)`, `scores (user_id, created_at desc)`, `admin_audit_log (created_at desc)`, `auth_rate_limits (jendela_mulai)`.

Fungsi: `omz_batas_laju(p_kunci, p_jendela_detik, p_maks, p_tambah)`, `omz_reset_batas_laju(p_kunci)`, `omz_is_admin(p_user)` (security definer), `omz_cabut_sesi(p_user)` (0004, security definer, hanya service role, dipakai saat admin mereset password).

RLS: `scores` boleh dibaca publik (kolom `user_id` dan `shift_nonce` dicabut untuk anon), `profiles`, `player_progress`, dan `campaign_saves` hanya dibaca pemilik (`campaign_saves` tidak bisa ditulis klien sama sekali), tabel batas laju dan admin tidak punya policy untuk klien (hanya server dengan service role).

ERD: [04-diagram.md §1](04-diagram.md#1-erd).

### 4.2 Penyimpanan di browser (`localStorage`)
`fc_local_leaderboard_v1`, `fc_player_name_v1`, `fc_music_vol_v1`, `fc_sfx_vol_v1`, `fc_muted_v1`, `fc_visual_hints_v1`, `fc_best_scores_v1`, `fc_badges_v1`, `fc_completed_roles_v1`, `fc_tutorial_status_v1`, `fc_catatan_ponsel_v1` (catatan HP, maksimal 600 karakter), `omz_resep_v1`.

Progres kampanye tamu hanya disimpan di memori tab (store kampanye), tidak di `localStorage`; untuk akun, progres disimpan di tabel `campaign_saves` lewat `/api/kampanye`.

Setiap kunci dibaca sendiri-sendiri dan isinya divalidasi (`lib/store/game-store.ts`). Jika satu nilai rusak, hanya nilai itu yang diabaikan dan diganti bawaan; pengaturan lain tetap terbaca. Skor terbaik hanya menerima peran yang dikenal dan angka (tes `store-penyimpanan.test.ts`).

Sebelum migrasi `0003_admin.sql` dijalankan, kolom `profiles.blocked_at` belum ada. Penyedia Supabase menganggap galat Postgres `42703` (kolom tidak ada) sebagai "tidak diblokir" sehingga masuk tetap berjalan (`lib/auth/penyedia-supabase.ts`). Service worker tidak pernah menyimpan `/api/` maupun `/admin` di cache (`public/sw.js`).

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
| `GET /api/kampanye`, `PUT /api/kampanye` | muat dan simpan progres kampanye 7 hari beserta saklar simpan otomatis; jawaban berisi `kampanye`, `autoSimpan`, `diperbarui`, dan `idPemain` (9 digit); data disaring zod mode strict lalu `normalisasiKampanye` | 200, 400 data tidak sah, 401 tamu, 403 origin asing, 429 (20 per akun per menit), 503 |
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

Rute admin menjawab 404 (bukan 403) untuk bukan admin agar keberadaannya tidak terbaca.

## 6. Sudut pandang interaksi

Alur penting (masuk, kirim skor, Lab Racik, admin, simpan kampanye) digambar sebagai sequence diagram di [04-diagram.md §4](04-diagram.md#4-sequence-diagram).

## 7. Sudut pandang keadaan

Mesin keadaan untuk layar aplikasi (`loading → menu → setup → playing`, dengan langkah Nama, Karakter, Tempat Kerja, Kesulitan, dan layar Bersiap di dalam `setup`), fase pasien, tahap racik, dan telepon ada di [04-diagram.md §5](04-diagram.md#5-state-machine-diagram).

## 8. Desain keamanan

| Ancaman | Kendali | Bukti |
|---|---|---|
| XSS | CSP `script-src 'self' 'nonce-…' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`; React meng-escape teks; username dibatasi `[a-z0-9_]` | `lib/keamanan/csp.ts`, tes browser "XSS username ditolak" |
| Clickjacking | `X-Frame-Options: DENY`, `frame-ancestors 'none'` | `next.config.ts` |
| Pencurian sesi | cookie `__Host-`, HttpOnly, Secure | `lib/auth/sesi.ts` |
| CSRF | cek Origin sama, wajib `application/json`, SameSite | `lib/auth/http.ts` |
| Tebak password | batas gagal per username dan per IP, pesan seragam, fail-closed | `lib/auth/konfigurasi.ts` |
| Skor palsu | token shift HMAC sekali pakai, umur ≥ 8 detik dan ≤ 3 jam, batas kewajaran, nonce unik, nama dari sesi, skor dihitung ulang dari rincian dan log aksi | `lib/skor/*` |
| CSV injection | setiap sel dikutip, sel berawalan `= + - @`, tab, atau CR diberi `'` | `lib/admin/csv.ts`, `tests/unit/csv.test.ts` |
| Sesi lama setelah reset | sesi akun dicabut sebelum password diganti, gagal-tertutup | `omz_cabut_sesi` |
| Akses data langsung | RLS, kolom sensitif dicabut, tanpa policy tulis untuk klien | migrasi, `tests/security/rls.test.ts` |
| Simpanan kampanye palsu atau milik orang lain | hanya akun yang masuk, skema ketat, batas 7 hari, skor 0–1.000.000, bintang 0–3, nomor hari ditulis ulang server, data ≤ 4096 byte, batas 20 per akun per menit; baris dibaca dan ditulis per `user_id` sesi | `lib/auth/rute.ts`, `lib/game/kampanye.ts`, `tests/security/api.test.ts` |
| Penyalahgunaan admin | peran di database, konfirmasi password, token 30 menit SameSite=Strict, log audit, 404 untuk bukan admin | `tests/security/admin.test.ts` |
| Rahasia bocor | pemindai `scripts/scan-secrets.mjs` di berkas, riwayat git, dan bundle | `npm run test:security` |

Risiko sisa yang diketahui: klien yang dimodifikasi masih bisa mengarang log rincian yang konsisten, migrasi `0002` s.d. `0005` dijalankan manual oleh pemilik proyek (dilaporkan sudah dijalankan pada 14 Des 2026 WITA), simpanan kampanye berasal dari klien sehingga hanya dijaga validasi bentuk dan batas, bukan dihitung ulang, metrik browser hanya diukur di CI, batas per-IP bawaan Supabase Auth, RLS belum diuji pada Supabase sungguhan (diuji di PGlite), admin tanpa 2FA, dan akun tanpa pemulihan password.

## 9. Desain antarmuka pengguna

Wireframe (low-fi) dan mockup (gaya piksel pastel) untuk 8 layar ada di Figma; lihat [07-wireframe-mockup.md](07-wireframe-mockup.md). Desain Figma dibuat sebelum peta gabungan, jadi layar bermain di Figma masih satu ruangan, dan layar baru (atur shift 4 langkah, layar Bersiap, HP, kampanye) belum digambar. Token warna mockup sama dengan variabel `--px-*` di `app/globals.css`.
