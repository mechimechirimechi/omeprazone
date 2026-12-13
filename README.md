# OmepraZone

**Mainkan Langsung (Live):** https://www.dakusaido.web.id  
*(Domain cadangan Vercel: https://omeprazone.vercel.app)*

> **Pernyataan Edukasi**: Seluruh nama sediaan obat, aturan pakai (*Signa*), skenario *Look-Alike Sound-Alike (LASA)*, dan kuis *Patient Counseling* di dalam aplikasi ini disusun semata-mata untuk tujuan edukasi & simulasi permainan, bukan pedoman klinis maupun nasihat medis.

Game web simulasi pelayanan instalasi farmasi rumah sakit 2D *top-down pixel-art* (`08:00–17:00` waktu game) yang dapat dimainkan di PC maupun perangkat seluler (*landscape*).

---

## 1. Teknologi, Bahasa Pemrograman, & Database

| Lapisan | Teknologi yang Digunakan | Keterangan |
|---|---|---|
| **Bahasa Pemrograman** | **TypeScript `6.0.3`** (`strict` mode), **SQL (PostgreSQL)**, **CSS3 / HTML5** | Tipe data ketat di seluruh engine kanvas, state UI, dan API server |
| **Framework Web** | **Next.js `16.5.1`** (App Router & Route Handlers) + **React `19.3.1`** | SSR/static shell untuk UI + endpoint server `/api/scores` (`runtime = "nodejs"`) |
| **Engine Grafis & Audio** | **HTML5 Canvas 2D** + **Web Audio API** | Loop `requestAnimationFrame` *pixel-perfect* (`imageSmoothingEnabled = false`), *A\* pathfinding*, sintesis BGM & SFX |
| **Styling & Animasi UI** | **Tailwind CSS `v4`** (`@tailwindcss/postcss`) + **Framer Motion `^15.0.2`** | Panel & tombol 9-slice pixel-art kustom + transisi stepped & buku panduan 3D |
| **State Management** | **Zustand `^5.1.0`** | Sinkronisasi *snapshot* HUD ter-*throttle* tanpa `setState` per frame |
| **Database & Keamanan** | **Supabase (PostgreSQL + RLS)** via `@supabase/supabase-js ^2.120.0` | Papan Peringkat Top 20 daring dengan *fallback* otomatis ke `localStorage` |
| **Hosting & PWA** | **Vercel** + **Web App Manifest & Service Worker** (`public/sw.js`) | *Auto-deploy* dari GitHub, sertifikat HTTPS, dan cache aset offline |

---

## 2. Metode Pengembangan

Proyek ini dikembangkan menggunakan pendekatan **Iterative & Incremental Phased Development** (pengembangan bertahap dan berulang):

1. **Fase 1 — Fondasi Engine & Art Direction**: Perancangan *game loop* terpisah (*decoupled*) dengan `requestAnimationFrame` + *clamped delta-time*, pra-pemuatan aset 2-tahap, *pathfinding* `A*`, dan sistem UI 9-slice terpadu.
2. **Fase 2 — Mekanik Inti (*Kasir / Outpatient Dispensing*)**: Implementasi penuh antrean pasien dengan mesin status duduk 8-fase, pembacaan *Rx*, rak obat 3×3 + *Cold Chain*, jebakan **LASA**, dan *Patient Counseling*.
3. **Fase 3 — Ekspansi Modular 4 Unit Lain**: Pembangunan unit *Gudang*, *Rawat Inap*, *Unit VAS*, dan *Ruang Packing* yang memakai ulang engine, sistem stat, event acak, dan rumus skor yang sama (**Data-Driven Design** lewat `balance.ts`, `drugs.ts`, dan `events.ts`).
4. **Fase 4 — Persistensi & Keamanan Papan Peringkat**: Integrasi PostgreSQL Supabase dengan validasi batas kewajaran skor di server, token sesi bertanda tangan **HMAC-SHA256**, dan pembatas laju berbasis database.
5. **Fase 5 — Polish, Audio, Kontrol Ganda, & Rilis Produksi**: Dukungan penuh keyboard PC + sentuh mobile, sintesis Web Audio, optimasi kompresi PNG, dan deploy Vercel + custom domain.

---

## 3. Arsitektur Sistem & Entity Relationship Diagram (ERD)

### 3.1 Alur Data & Arsitektur Aplikasi

```mermaid
flowchart LR
  Player["Pemain (PC / Mobile)"] -->|"Input Keyboard & Sentuh"| Engine["Canvas 2D Engine (lib/game/engine.ts)"]
  Engine -->|"Snapshot HUD (~6.6 Hz)"| Store["Zustand Store (lib/store/game-store.ts)"]
  Store -->|"Render HUD & Modal"| UI["React + Tailwind 9-Slice UI"]
  UI -->|"/api/auth/* (cookie HttpOnly)"| Auth["Rute akun (lib/auth/rute.ts)"]
  UI -->|"GET /api/scores?session=1 & POST /api/scores"| API["Rute skor (lib/skor/rute.ts)"]
  Auth -->|"Supabase Auth + profiles/player_progress"| DB["Supabase PostgreSQL (RLS)"]
  API -->|"Sesi akun, HMAC, Plausibility, Rate Limit di DB"| DB
  UI -.->|"Fallback Offline / Tanpa Env"| Local["Browser localStorage"]
```

### 3.2 ERD Database Supabase (`public.scores`)

Database menggunakan **PostgreSQL (Supabase)** dengan tabel utama `public.scores` yang diproteksi **Row Level Security (RLS)**: publik hanya memiliki izin `SELECT` melalui policy `"public read scores"`, sedangkan operasi `INSERT` hanya diizinkan dari sisi server Next.js memakai `SUPABASE_SERVICE_ROLE_KEY`.

```mermaid
erDiagram
  PUBLIC_SCORES {
    uuid id PK "gen_random_uuid()"
    text player_name "NOT NULL, 1..20 chars"
    text character_id "NOT NULL (e.g. susi)"
    text role "CHECK: kasir | gudang | rawat_inap | vas | packing"
    text difficulty "CHECK: mudah | sedang | sulit"
    text shift_length "CHECK: pendek | sedang | penuh"
    integer score "NOT NULL, CHECK: 0..1000000"
    integer served "NOT NULL, DEFAULT 0, >= 0"
    integer mistakes "NOT NULL, DEFAULT 0, >= 0"
    timestamptz created_at "NOT NULL, DEFAULT now()"
  }
```

- **Indeks Komposit**: `(role, difficulty, shift_length, score DESC)` untuk pengambilan Top 20 tercepat per kategori shift.

---

## 4. Fitur Utama

- **5 Unit Pelayanan Farmasi Playable (`08:00–17:00` Waktu Game)**:
  1. **Kasir (*Outpatient Dispensing*)**: Antrean pasien & kursi tunggu, pembacaan *Prescription (Rx)*, rak obat 3×3 (*Drug Shelf* & *Cold Chain 2–8°C*) dengan jebakan obat nama/kemasan mirip (**LASA**), penyerahan obat, serta kuis *Patient Counseling* 3 opsi berbatas waktu.
  2. **Gudang (*Medical Store & FEFO*)**: Penerimaan kiriman stok di *Receiving Dock*, seleksi batch berdasarkan prinsip **FEFO (*First Expired, First Out*)**, pemantauan *Buffer Stock PC*, dan pengantaran ke *Unit Dispatch*.
  3. **Rawat Inap (*Inpatient & Unit Dose*)**: Penanganan slip order bangsal & **STAT Order**, konsultasi dosis via *Telepon Klinis*, pengambilan *Unit Dose* 24 jam, dan pengisian *Ward Trolley*.
  4. **Unit VAS (*Drive-Thru & Mail Rx*)**: Verifikasi kecocokan identitas pengambil di *Drive-Thru* serta penapisan keamanan suhu untuk mencegah pengiriman sediaan *Cold Chain* lewat paket pos reguler.
  5. **Ruang Packing (*Pre-Packing & PPE*)**: Prosedur wajib *Handwash & PPE* (otomatis di-reset setiap kali masuk ruang *Pantri*), pengambilan stok curah, penghitungan tablet, dan penyerahan ke *Ready Tray*.
- **Manajemen 5 Indikator & Game Over Dini**: `Tenaga`, `Stamina`, `Moral`, `Uang`, dan `Kacau` (*Game Over* dini aktif bila `Tenaga = 0`, `Moral = 0`, atau `Kacau = 100`).
- **Racikan grosir di Ruang Packing**: pesanan racikan di Packing lebih sering dan resepnya lebih sulit daripada Kasir, dan bisa berupa batch grosir ×2/×3. Semua takaran dikali kelipatannya, sementara toleransinya tetap, jadi batch besar menuntut takaran lebih teliti; waktu ideal dan kesabaran pesanan ikut ditambah, serta ada bonus uang untuk hasil minimal 2★. Takaran tetap satuan "bagian" permainan, bukan dosis klinis.
- **Staf NPC yang bekerja dan sadar**: Doc Towa, Doc Don, Suster Ciel & Sooda, dan Kurir Ezra bekerja sesuai tupoksi di ruangannya (melayani pasien, ambil stok, antar paket). Saat butuh karaktermu mereka datang lewat cutscene, menelepon dari ruangan tupoksinya, atau menitip pesan ke rekan yang sedang senggang. Di peta gabungan, staf ruangan tetangga juga terlihat bekerja.
- **24 Data Obat Nyata (12 Pasangan LASA)** di `lib/game/drugs.ts` & **10 Event Random Rumah Sakit** di `lib/game/events.ts`.
- **8 Lencana Pencapaian**, **Rincian Skor & Bintang (0–3)**, **Tutorial Interaktif**, **Buku Panduan Cara Main**, serta **Papan Peringkat Top 20**.
- **Akun pemain**: daftar, masuk, ganti password, dan hapus akun sendiri (butuh password + ketik `HAPUS`; skor di papan peringkat ikut terhapus). Skor global dihitung ulang server dari rincian dan log aksi shift sebelum disimpan.
- **Kontrol PC & Mobile**: Gerak `W/A/S/D` atau `Panah`, interaksi `E`/`Spasi`/`Enter`, navigasi modal `1–9`/`Panah`, jeda `Esc`/`P`, buku panduan `H`, suara `M`, serta ketuk layar sentuh di mode *landscape*.
- **Mode 7 Hari di Apotek (kampanye)**: pilih **Mode Kampanye** di layar pilih shift. Kamu bekerja 7 hari berturut-turut. Tiap hari punya satu event khusus yang pasti terjadi di jam tertentu, event acak datang makin rapat, dan waktu memilih jawaban makin singkat. Tingkat kesulitan di lobi menjadi titik awal: mulai hari ke-5, kesulitan naik satu tingkat (Mudah menjadi Sedang, Sedang menjadi Sulit; Sulit tetap Sulit tapi event makin padat). Hari yang gagal (game over dini) diulang; hari yang selesai membuka hari berikutnya. Skor papan peringkat dicatat dengan kesulitan yang benar-benar dihadapi hari itu.

  | Hari | Tema dan event khusus | Kesulitan (mulai Mudah / Sedang / Sulit) |
  |---|---|---|
  | 1 | Hari Pertama Bertugas: event lebih jarang, waktu memilih lebih longgar | Mudah / Sedang / Sulit |
  | 2 | Kiriman Distributor Datang: stok depan dan obat rantai dingin | Mudah / Sedang / Sulit |
  | 3 | Inspeksi Mutu Mendadak: penandaan LASA, kartu stok, kelengkapan resep | Mudah / Sedang / Sulit |
  | 4 | Listrik Padam Sebagian: jaga suhu kulkas obat | Mudah / Sedang / Sulit |
  | 5 | Jumat Ramai: rombongan pasien kontrol rutin | Sedang / Sulit / Sulit |
  | 6 | Rekan Izin Sakit: staf berkurang, event lebih sering | Sedang / Sulit / Sulit |
  | 7 | Kejadian Luar Biasa: KLB diare, order cito bertubi-tubi | Sedang / Sulit / Sulit |

- **Simpan progres kampanye**: khusus pemain yang sudah masuk akun. Setelah satu hari selesai, progres bisa disimpan manual (tombol di rekap hari atau di HP) atau otomatis bila **Simpan Otomatis** dinyalakan. Saat masuk lagi di perangkat lain, progres diambil dari server. Tamu tetap bisa memainkan kampanye, tetapi progresnya hilang saat halaman ditutup.
- **HP dalam game**: tombol HP di HUD membuat karakter mengangkat HP (game berhenti sementara selama HP terbuka). Semua fitur ada di satu layar ikon:
  - **Kontak**: telepon staf unit lain untuk bantuan (misalnya Doc Towa menenangkan keadaan, Kurir Ezra membantu tenaga). Ada jeda sebelum bisa menelepon lagi.
  - **Catatan**: catatan bebas yang tersimpan di perangkat.
  - **Resep**: resep atau pesanan yang sedang dikerjakan, dan **Buku Racik** bila unit punya meja racik.
  - **Agenda**: peta 7 hari kampanye, kesulitan tiap hari, jam event khusus, dan bintang yang sudah didapat.
  - **Simpan**: simpan manual dan saklar simpan otomatis.
  - **Peringkat**, **Panduan**, **Tutorial**, **Lencana**, **Akun**, dan **Status** (indikator shift saat ini).
  - Bilah bawah: **Pengaturan**, **Jeda**, **Keluar** ke menu, dan **Tutup**. Profil di atas menampilkan nama dan **ID pemain** yang bisa disalin.

---

## 5. Persiapan Lokal

Prasyarat: **Node.js `>= 20.9`**.

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

> **Tanpa Supabase tetap langsung jalan**: Jika file `.env.local` belum diisi, game secara otomatis menjalankan Papan Peringkat dalam **Mode Lokal (`localStorage`)** tanpa error.

Perintah verifikasi kualitas kode:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 6. Konfigurasi Database Supabase

### 6.0 Langkah manual pemilik untuk akun (username + password)

Kode tidak pernah menjalankan migrasi ke database produksi dan tidak mengubah env Vercel. Lakukan sendiri:

1. Buka **Supabase Dashboard → SQL Editor**, tempel isi `supabase/migrations/0002_auth_progress.sql`, jalankan. Skrip aman dijalankan ulang. Ia membuat `profiles`, `player_progress`, `auth_rate_limits`, fungsi batas laju, kolom `scores.user_id` dan `scores.shift_nonce`, serta RLS di semua tabel. Data skor lama tetap ada.
2. **Authentication → Providers → Email**: biarkan provider Email aktif (akun memakai email sintetis `<username>@users.omeprazone.invalid` yang tidak pernah ditampilkan). Konfirmasi email tidak perlu dimatikan karena server membuat akun dengan status terkonfirmasi.
3. **Authentication → Rate Limits**: semua login lewat server Vercel, jadi batas per IP bawaan Supabase dihitung per IP Vercel. Bila banyak pemain login bersamaan dan muncul "Layanan akun sedang tidak bisa dihubungi", naikkan batas "sign-in/sign-up". Batas per pemain tetap ditegakkan aplikasi di tabel `auth_rate_limits`.
4. **Env Vercel tidak berubah**: tetap `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (lihat `.env.example`). Jangan set `E2E_ALLOW` di Vercel (diabaikan juga oleh kode).
5. Opsional, di Supabase lokal/staging: jalankan `supabase/tests/rls_check.sql` untuk memeriksa RLS. Tes otomatis yang sama berjalan di `npm run test:security` memakai PGlite.

Catatan: setelah migrasi, skor global hanya bisa dikirim akun yang masuk. Tamu tetap bisa bermain dan skornya tersimpan di papan peringkat lokal perangkat.

### 6.0b Langkah manual pemilik untuk mode admin

Mode admin ada di `/admin`. Izin admin diperiksa di server pada setiap permintaan: peran disimpan di tabel `admin_users` (bukan di kode, env, atau metadata akun), lalu admin wajib mengetik ulang password-nya untuk membuka mode admin selama 30 menit. Tidak ada username atau password admin di repo.

1. **Supabase Dashboard → SQL Editor**: tempel isi `supabase/migrations/0003_admin.sql`, jalankan (aman dijalankan ulang). Ia membuat `admin_users`, `admin_audit_log`, kolom `profiles.blocked_at`, dan fungsi `omz_is_admin`. Semua dengan RLS aktif dan tanpa akses untuk `anon`/`authenticated`.
1b. Lalu jalankan `supabase/migrations/0004_admin_lanjutan.sql` (aman dijalankan ulang). Ia menambah aksi log baru (ganti username, reset password, ekspor CSV) dan fungsi `omz_cabut_sesi` yang dipakai reset password. Tanpa migrasi ini, reset password menolak dengan aman.
2. Daftar akun biasa di game dengan username pilihanmu (password hanya kamu yang tahu; jangan dibagikan ke siapa pun, termasuk ke chat).
3. Di **SQL Editor** yang sama, jadikan akun itu admin. Ganti `USERNAME_KAMU` dengan username tadi (huruf kecil):

   ```sql
   insert into public.admin_users (user_id, catatan)
   select id, 'pemilik' from public.profiles where username_lower = 'USERNAME_KAMU'
   on conflict (user_id) do nothing;
   ```

   Cek hasilnya: `select p.username from public.admin_users a join public.profiles p on p.id = a.user_id;`
4. Masuk ke game dengan akun itu, buka **Akun → Buka Mode Admin** (atau langsung `/admin`), ketik ulang password.
5. Mencabut admin: `delete from public.admin_users where user_id = (select id from public.profiles where username_lower = 'USERNAME_KAMU');`. Akses langsung hilang di permintaan berikutnya.

Isi mode admin: ringkasan (jumlah akun, akun diblokir, skor), daftar akun dengan pencarian serta blokir/buka blokir (akun diblokir langsung keluar dan tidak bisa masuk atau mengirim skor), papan peringkat dengan filter dan hapus skor, serta log aksi admin. Akun admin tidak bisa diblokir lewat UI dan admin tidak bisa memblokir dirinya sendiri. **Env Vercel tidak berubah.**

### 6.0c Langkah manual pemilik untuk simpan kampanye

Fitur simpan progres Mode 7 Hari memakai tabel baru. Jalankan sendiri:

1. **Supabase Dashboard → SQL Editor**: tempel isi `supabase/migrations/0005_kampanye.sql`, jalankan (aman dijalankan ulang). Ia membuat tabel `campaign_saves` (satu baris per akun, ukuran data dibatasi) dengan RLS aktif: pemain hanya bisa membaca simpanannya sendiri, dan penulisan hanya lewat server.
2. **Env Vercel tidak berubah.** Tanpa migrasi ini, kampanye tetap bisa dimainkan, tetapi tombol simpan menampilkan pesan gagal menyimpan.

### 6.1 Jalankan Migrasi SQL
Buat proyek baru di [Supabase](https://supabase.com/), buka **SQL Editor**, lalu jalankan skrip dari `supabase/migrations/0001_scores.sql`, lalu `0002_auth_progress.sql` (Bagian 6.0), lalu `0003_admin.sql` dan `0004_admin_lanjutan.sql` (Bagian 6.0b), lalu `0005_kampanye.sql` (Bagian 6.0c):

```sql
create table public.scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 1 and 20),
  character_id text not null,
  role text not null check (role in ('kasir','gudang','rawat_inap','vas','packing')),
  difficulty text not null check (difficulty in ('mudah','sedang','sulit')),
  shift_length text not null check (shift_length in ('pendek','sedang','penuh')),
  score integer not null check (score between 0 and 1000000),
  served integer not null default 0 check (served >= 0),
  mistakes integer not null default 0 check (mistakes >= 0),
  created_at timestamptz not null default now()
);
create index on public.scores (role, difficulty, shift_length, score desc);
alter table public.scores enable row level security;
create policy "public read scores" on public.scores for select using (true);
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.scores to anon, authenticated, service_role;
grant all on table public.scores to service_role;
```

### 6.2 Variabel Lingkungan (`.env.local`)
Salin `.env.example` menjadi `.env.local` dan isi kredensial dari **Supabase Dashboard -> Project Settings -> API**:

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

**Catatan Keamanan**:
1. **Jangan pernah** menambahkan awalan `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY`. Kunci ini hanya dibaca di sisi server (`lib/supabase/server.ts`, `lib/auth/*`).
2. `POST /api/scores` hanya menerima akun yang masuk (nama di papan = username), memvalidasi dengan zod, mewajibkan token shift HMAC sekali pakai dan durasi minimal, memeriksa batas kewajaran `computeMaxPlausibleMetrics`, dan membatasi laju per akun di database.

---

## 7. Langkah Deploy ke Vercel

1. Buat project di **Supabase** dan jalankan SQL pada Bagian 6.1 dan 6.0 di **SQL Editor**.
2. Uji terlebih dahulu secara lokal dengan mengisi `.env.local` lalu memastikan `npm run build` lulus tanpa error maupun warning.
3. *Push* repositori proyek ke **GitHub** (pastikan `.env*` tercantum di `.gitignore`).
4. Masuk ke [Vercel](https://vercel.com/), klik **Add New... -> Project**, lalu **Import** repositori GitHub tersebut.
5. Pada halaman **Project Settings -> Environment Variables**, tambahkan `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`.
6. Klik **Deploy**. Aplikasi aktif otomatis lengkap dengan dukungan **PWA Landscape** dan *Service Worker* berversi (`public/sw.js`).

---

## 8. Struktur Folder

```text
app/
  layout.tsx                 # Font pixel, metadata, & ikon tab/PWA
  manifest.ts                # Web App Manifest landscape dinamis
  page.tsx                   # Entry halaman game (client)
  api/scores/route.ts        # GET Top 20 / token sesi & POST skor tervalidasi (nodejs)
components/
  ui/PixelUI.tsx             # Primitif tombol 9-slice 5-state, ikon pixel, bar, & volume
  AnimatedBrowserIcon.tsx    # Animasi kedip 8-frame favicon tab browser
  GameClientApp.tsx          # Preloader, BGM sync, & registrasi SW production
  GameStage.tsx  GameHud.tsx  GameplayModals.tsx  ShiftRecapModal.tsx
  LoadingScreen.tsx  LobbyDioramaCanvas.tsx  MainMenu.tsx  MenuModals.tsx
  OrientationGuard.tsx  ShiftSetup.tsx  HowToPlayBook.tsx  TutorialPanel.tsx
  EventCutscene.tsx  TalkingBust.tsx
lib/
  config.ts                  # GAME_TITLE ("OmepraZone")
  teks.ts  i18n/             # Kamus teks terpusat
  store/game-store.ts        # State UI, pengaturan audio, lencana, & snapshot HUD
  supabase/server.ts         # Klien Supabase service-role khusus server
  game/
    assets.ts  sprites-atlas.ts  balance.ts  pathfinding.ts  audio.ts
    engine.ts  hints.ts  input.ts  phone.ts  shadows.ts  tutorial.ts
    stats.ts  drugs.ts  events.ts  scoring.ts  badges.ts  leaderboard-client.ts
    roles/ (index.ts, types.ts, kasir.ts, gudang.ts, rawat-inap.ts, vas.ts, packing.ts)
public/
  favicon.ico  sw.js
  assets/                    # Sprite karakter, potret talk, tileset, item, & UI 9-slice
supabase/migrations/0001_scores.sql
```
