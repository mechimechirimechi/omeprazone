# OmepraZone

> **Pernyataan Edukasi**: Seluruh nama sediaan obat, aturan pakai (*Signa*), skenario *Look-Alike Sound-Alike (LASA)*, dan kuis *Patient Counseling* di dalam aplikasi ini disusun semata-mata untuk tujuan edukasi & simulasi permainan, bukan pedoman klinis maupun nasihat medis.

Game web simulasi pelayanan instalasi farmasi rumah sakit 2D *top-down pixel-art* yang dibangun menggunakan **Next.js (App Router)**, **TypeScript (`strict`)**, **HTML5 Canvas 2D**, **Tailwind CSS**, **Framer Motion** (khusus transisi UI), **Zustand**, **Web Audio API**, dan **Supabase** (dengan *fallback* otomatis ke `localStorage`).

---

## 1. Fitur Utama (Tahap 1)

- **5 Unit Pelayanan Farmasi Playable (`08:00–17:00` Waktu Game)**:
  1. **Kasir (*Outpatient Dispensing* — Mode Lengkap)**: Antrean pasien dinamis dengan indikator kesabaran, pembacaan *Prescription (Rx)*, pengambilan obat pada rak 3×3 (*Drug Shelf* & kulkas *Cold Chain 2–8°C*) dengan jebakan obat nama/kemasan mirip (**LASA**), penyerahan obat, serta kuis *Patient Counseling* 3 opsi berbatas waktu.
  2. **Gudang (*Medical Store & FEFO*)**: Penerimaan kiriman kardus stok di *Receiving Dock*, seleksi batch berdasarkan prinsip **FEFO (*First Expired, First Out*)**, pemantauan *Buffer Stock PC*, dan pengantaran troli indent ke *Unit Dispatch*.
  3. **Rawat Inap (*Inpatient & Unit Dose*)**: Penanganan slip order bangsal & **STAT Order** prioritas tinggi, konsultasi dosis via *Telepon Klinis*, pengambilan sediaan *Unit Dose* 24 jam, dan pengisian *Ward Trolley*.
  4. **Unit VAS (*Drive-Thru & Mail Rx*)**: Penyiapan obat disertai verifikasi kecocokan identitas pengambil di jendela *Drive-Thru* serta penapisan keamanan suhu untuk mencegah pengiriman sediaan *Cold Chain* lewat paket pos reguler.
  5. **Ruang Packing (*Pre-Packing & PPE*)**: Prosedur wajib *Handwash & PPE* (otomatis di-reset setiap kali masuk ruang istirahat *Pantri*), pengambilan stok curah, penghitungan presisi unit tablet di *Packing Table*, dan penyerahan ke *Ready Tray*.
- **Manajemen 5 Indikator & Game Over Dini**:
  - `Tenaga`, `Stamina`, `Moral`, `Uang`, dan `Kacau` (pemulihan di stasiun **PANTRI**).
  - *Game Over* dini aktif apabila `Tenaga = 0`, `Moral = 0`, atau `Kacau = 100`.
- **24 Data Obat Nyata (12 Pasangan LASA)** di `lib/game/drugs.ts` & **10 Event Random Rumah Sakit** di `lib/game/events.ts`.
- **8 Lencana Pencapaian**, **Rincian Skor & Bintang (0–3)**, serta **Papan Peringkat Top 20** per kombinasi `(unit + kesulitan + durasi shift)` melalui Supabase atau *fallback* `localStorage`.
- **Art Direction Pixel-Art 9-Slice Terpadu, Audio Sintetis Web Audio API (BGM + SFX), Kontrol Sentuh Mobile Landscape, & PWA Berversi**.

---

## 2. Arsitektur & Cara Kustomisasi Cepat

Seluruh parameter dirancang terpisah agar mudah dimodifikasi tanpa menyentuh logika engine:

- **Mengganti Judul Game**: Ubah satu konstanta `GAME_TITLE` di `lib/config.ts` (otomatis memperbarui layar Loading, Menu Utama, metadata HTML, dan PWA manifest).
- **Mengubah Angka Balance, Durasi Shift, & Rumus Skor**: Seluruh angka kecepatan jam, kesabaran pasien, kurva stat, peluang event, dan poin berada di satu tempat: `lib/game/balance.ts`.
- **Menambah / Mengubah Obat & Kuis Counseling**: Edit array `DRUGS` di `lib/game/drugs.ts`.
- **Menambah / Mengubah Event Random**: Edit array `RANDOM_EVENTS` di `lib/game/events.ts`.
- **Mengubah Teks Antarmuka**: Edit kamus terpusat di `lib/i18n/id.ts`.
- **Catatan Performa Game Loop**: Dunia game berjalan di objek *mutable* di dalam `lib/game/engine.ts` menggunakan `requestAnimationFrame` + *clamped delta-time* dan pencarian jalur `A*` (`lib/game/pathfinding.ts`). Zustand hanya menerima *snapshot* HUD secara *throttled* (~6,6×/detik — tanpa `setState` React tiap frame).

---

## 3. Persiapan Lokal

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

## 4. Konfigurasi Database Supabase (Opsional untuk Papan Peringkat Online)

### 4.1 Jalankan Migrasi SQL
Buat proyek baru di [Supabase](https://supabase.com/), buka **SQL Editor**, lalu jalankan skrip dari `supabase/migrations/0001_scores.sql` berikut:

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
-- Tanpa policy insert/update/delete untuk anon: hanya service_role (server) yang bisa menulis.
```

### 4.2 Variabel Lingkungan (`.env.local`)
Salin `.env.example` menjadi `.env.local` dan isi kredensial dari **Supabase Dashboard -> Project Settings -> API**:

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

**Catatan Keamanan Penting**:
1. **Jangan pernah** menambahkan awalan `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY`. Kunci ini hanya dibaca di sisi server (`lib/supabase/server.ts` & `app/api/scores/route.ts`).
2. Endpoint `POST /api/scores` memvalidasi tipe/enum, menyaring nama pemain (`1–20` karakter), mewajibkan token sesi shift bertanda tangan HMAC-SHA256 beserta durasi minimal bermain, memeriksa batas kewajaran skor & jumlah layanan berdasarkan `computeMaxPlausibleMetrics` di `lib/game/balance.ts`, serta menerapkan pembatas laju dan deteksi duplikat berbasis database Supabase lintas-*instance*.

---

## 5. Langkah Deploy ke Vercel

1. Buat project di **Supabase** dan jalankan SQL pada Bagian 4.1 di **SQL Editor**.
2. Uji terlebih dahulu secara lokal dengan mengisi `.env.local` lalu memastikan `npm run build` lulus tanpa error maupun warning.
3. *Push* repositori proyek ke **GitHub** (pastikan `.env*` dan folder sumber mentah `FARM ASSET/` tetap tercantum di `.gitignore`).
4. Masuk ke [Vercel](https://vercel.com/), klik **Add New... -> Project**, lalu **Import** repositori GitHub tersebut.
5. Pada halaman konfigurasi Vercel (**Project Settings -> Environment Variables**), tambahkan variabel berikut untuk environment *Production* (dan *Preview* bila diperlukan):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
6. Klik **Deploy**. Setelah *deployment* selesai, aplikasi siap dimainkan di desktop maupun ponsel (termasuk dukungan instalasi **PWA Landscape** dan *Service Worker* berversi `public/sw.js` yang aktif khusus di *production*).

---

## 6. Struktur Folder & Catatan Aset

```text
app/
  layout.tsx                 # Font pixel, metadata, & ikon PWA
  manifest.ts                # Web App Manifest landscape dinamis
  page.tsx                   # Entry halaman game (client)
  api/scores/route.ts        # GET Top 20 & POST skor tervalidasi (runtime nodejs)
components/
  ui/PixelUI.tsx             # Primitif tombol 9-slice 5-state, ikon pixel, bar, & kontrol volume
  GameClientApp.tsx          # Preloader, BGM sync, & registrasi SW production
  GameStage.tsx  GameHud.tsx  GameplayModals.tsx  ShiftRecapModal.tsx
  LoadingScreen.tsx  MainMenu.tsx  MenuModals.tsx  OrientationGuard.tsx  ShiftSetup.tsx
lib/
  config.ts                  # GAME_TITLE
  i18n/                      # Kamus teks terpusat
  store/game-store.ts        # State UI, pengaturan audio, lencana, & snapshot HUD
  supabase/server.ts         # Klien Supabase service-role khusus server
  game/
    assets.ts  sprites-atlas.ts  balance.ts  pathfinding.ts  audio.ts
    engine.ts  stats.ts  drugs.ts  events.ts  scoring.ts  badges.ts
    leaderboard-client.ts
    roles/ (index.ts, types.ts, kasir.ts, gudang.ts, rawat-inap.ts, vas.ts, packing.ts)
public/
  sw.js                      # Service worker cache berversi
  assets/                    # Sprite karakter, NPC, tileset, item, & UI 9-slice
supabase/migrations/0001_scores.sql
```

- **Aset & Lisensi**: Daftar lengkap seluruh aset asli vs. sprite pelengkap yang digenerate (`generated: true`) tercatat di `docs/ASSETS.md`. Paket pihak ketiga `Modern_Interiors_Free_v2.2` (LimeZu) memiliki lisensi *Non-Commercial Free Version* — aman untuk edukasi/prototipe Tahap 1, namun perlu diganti atau dilisensikan apabila game dirilis secara komersial.
