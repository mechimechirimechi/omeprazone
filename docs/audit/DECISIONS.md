# Keputusan teknis

## D-01 — Dokumen audit di `docs/audit/` (2026-12-12)
`.gitignore` sebelumnya mengabaikan seluruh `docs/` (catatan internal pemilik tetap lokal). Agar temuan, log, dan laporan tes ikut ke PR tanpa membawa catatan pribadi, hanya `docs/audit/` yang dikecualikan dari ignore. Angka "sebelum" disimpan di `docs/audit/baseline.json` karena `reports/` tidak dilacak.

## D-02 — Nama game
Nama yang dipakai adalah **OmepraZone** (keputusan pemilik), menggantikan "Farmasi Simulator" di prompt audit.

## D-03 — Fitur animasi Framer Motion dimuat asinkron
`LazyMotion features={() => import("@/lib/motion-features")}` memindahkan `domAnimation` (±20 KB gzip) keluar dari JS awal. Animasi masuk menunggu fitur termuat (biasanya < 100 ms setelah hidrasi); tidak ada perubahan tampilan.

## D-04 — Pemuatan aset bertahap
- Diorama menu hanya memuat sheet diam dan duduk (13 berkas). Sheet jalan 4 arah (36 berkas, ±1,8 MB) dimuat saat browser senggang (`requestIdleCallback`); sebelum siap, pejalan digambar memakai sheet diam (tetap pixel art, tidak ada placeholder kosong).
- Tahap 2 `preloadAllAssets` (sprite pasien/staf, potret) dimulai saat browser senggang, tidak lagi bersaing dengan render menu.

## D-05 — Kompresi gambar: tidak diubah
Uji pada 131 PNG di `public/assets`: PNG8 tanpa dither mengubah piksel pada semua berkas yang lebih kecil (0 dari 17 identik), WebP lossless hanya menghemat 37 KB dari 4.714 KB (< 1 %). Karena pixel art wajib utuh dan penghematan tidak sepadan dengan mengubah semua jalur aset, PNG dipertahankan (sudah dioptimalkan di commit e977a5d).

## D-06 — Atlas sprite
Ikon UI sudah berupa atlas (`game-icon-strip`, `ui-icons`, `stat-icons`). Lima sprite item kecil (total 2,8 KB) tidak digabung: penghematan permintaan tidak berarti di HTTP/2 dan sudah di-cache service worker.

## D-07 — Audio
Semua musik dan efek disintesis dengan Web Audio (`lib/game/audio.ts`); tidak ada berkas audio yang perlu dikompres atau dimuat malas.

## D-08 — Service worker v4
Strategi aset statis diubah dari cache-first menjadi stale-while-revalidate untuk `/assets/` dan `/_next/static/`; halaman tetap network-first; `/api/*` tidak pernah di-cache. Versi cache naik ke `omeprazone-pwa-v4` sehingga cache lama dihapus saat aktivasi.

## D-09 — Pengukuran tanpa browser di lingkungan audit
Lingkungan cloud audit tidak menyediakan Chrome/Chromium (unduhan browser diblokir). Ukuran bundle diukur langsung dari hasil build (`scripts/bundle-size.mjs`, skrip `noModule` polyfill tidak dihitung karena tidak dimuat browser modern). Lighthouse, FPS, long task, dan memori diukur oleh `scripts/perf.mjs`, yang berjalan penuh di CI (GitHub Actions memasang Chromium) dan di laptop pemilik; di mesin tanpa Chrome bagian itu dicatat "dilewati" beserta alasannya, dan di CI ketiadaan browser menggagalkan suite.

## D-10 — Lab Racik sebagai stasiun, bukan peran baru
Lab Racik dan Perpustakaan ditambahkan sebagai stasiun di ruangan Kasir dan Packing. Pesanan racikan muncul sebagai bagian resep (Kasir) atau order (Packing) dengan peluang di `LAB_BALANCE.peluangRacikan` (mudah 22 %, sedang 28 %, sulit 34 %), tidak sebelum detik ke-20 shift dan paling banyak 2 racikan menunggu. Pasien racikan mendapat tambahan kesabaran karena harus menunggu racikan dibuat. Skema leaderboard tidak berubah.

## D-11 — Pencapaian buku resep terpisah dari lencana
Lencana (`badges.ts`) dinilai di akhir shift, sedangkan resep harus bisa terbuka di tengah shift ("Resep baru terbuka: …"). Karena itu pembuka resep memakai 8 pencapaian kecil sendiri (`lib/game/resep-progress.ts`) yang dinilai langsung saat pasien dilayani, jawaban konseling, atau racikan selesai. Pencapaian ditampilkan di buku resep sebagai syarat buka. Progres tamu disimpan di `localStorage` (`omz_resep_v1`); sinkronisasi ke tabel `player_progress` untuk akun dikerjakan di Fase F.

## D-12 — Waktu racik diukur engine
UI Lab Racik mengirim ringkasan langkah (takaran, salah ambil, urutan, salah kemas). Engine mengabaikan `detik` dan `resepId` dari UI: lama meracik dihitung dari jam shift engine dan nilai dihitung terhadap resep pesanan yang sebenarnya, sehingga UI tidak bisa memalsukan bintang. Jam shift tetap berjalan selama mini-game (sesuai permintaan "shift tetap berjalan").

## D-13 — Satuan "bagian", bukan dosis
Delapan resep memakai sediaan sederhana yang aman (sirup gula, larutan garam latihan, emolien gliserin, losion kalamin, salep seng oksida, oralit, bedak talk, krim berair). Takaran memakai satuan permainan "bagian" dengan toleransi, bukan dosis klinis; berkas data dan buku resep memuat kalimat "Ini untuk tujuan edukasi, bukan nasihat medis."

## D-14 — Akun username + password dengan email sintetis
Supabase Auth tetap dipakai (hash password, sesi, pencabutan) tanpa kripto buatan sendiri. Username dipetakan ke `<username>@users.omeprazone.invalid` (prompt menyarankan `users.farmasi-simulator.invalid`; domain diganti mengikuti nama game). Domain `.invalid` (RFC 2606) tidak pernah bisa menerima email dan tidak pernah ditampilkan. Akun dibuat server dengan `email_confirm: true`, jadi pengaturan konfirmasi email tidak berpengaruh. Password minimal 10 karakter (rekomendasi prompt), maksimal 72 byte (batas bcrypt).

## D-15 — CSP ber-nonce dan halaman dinamis
Mengikuti panduan CSP Next.js 16: `proxy.ts` membuat nonce per permintaan, `app/page.tsx` memanggil `await connection()`. `style-src` memakai `'unsafe-inline'` tanpa nonce karena atribut `style` React/framer-motion tidak bisa diberi nonce. `worker-src` dan `manifest-src` ditulis eksplisit agar service worker dan manifest tidak terblokir. `upgrade-insecure-requests` tidak dipakai karena memutus server e2e lokal `http://127.0.0.1`; HSTS dipasang sebagai gantinya.

## D-16 — Batas laju di Postgres, gagal-tertutup
Tidak ada layanan baru (Upstash tidak dipasang). Batas laju disimpan di tabel `auth_rate_limits` dan dihitung atomik oleh fungsi `security definer` `omz_batas_laju` yang hanya bisa dipanggil `service_role`. Kunci di-hash (SHA-256) sehingga IP dan username mentah tidak tersimpan. Bila fungsi gagal, rute menolak dengan 503, bukan membiarkan percobaan lewat.

## D-17 — Kunci token shift turunan, tanpa env baru
Agar env Vercel tidak perlu diubah, kunci HMAC token shift diturunkan dari `SUPABASE_SERVICE_ROLE_KEY` dengan hash bertag, bukan memakai kunci mentah. Satu token hanya bisa dipakai untuk satu skor (indeks unik `scores.shift_nonce`).

## D-18 — Skor global khusus akun, tamu tetap lokal
Sesuai prompt: tamu tetap bisa bermain; skornya disimpan di papan peringkat lokal perangkat dengan nama yang diketik. Akun yang masuk mengirim skor tanpa input nama; nama di papan = username. `GET /api/scores?session=1` tetap menerbitkan token untuk siapa saja agar pemain yang login di tengah jalan tetap bisa mengirim skor shift itu.

## D-19 — Penyedia memori hanya untuk tes
Rute akun memakai antarmuka penyedia (`lib/auth/penyedia.ts`). Produksi memakai Supabase; Vitest dan e2e lokal tanpa Supabase memakai penyedia memori yang hanya aktif bila `E2E_ALLOW=1` atau `VITEST=true`, dan selalu mati bila `VERCEL` diset. Logika rute yang diuji sama persis dengan produksi.

## D-20 — Progres akun hanya bisa bertambah
`PUT /api/progress` menggabungkan progres kiriman dengan yang tersimpan (gabungan pencapaian, hitungan terbesar) dan menurunkan resep terbuka di server dari pencapaian. Saat login, progres tamu di perangkat digabung ke akun, sehingga resep yang sudah dibuka sebagai tamu tidak hilang.

## D-21 — Sprite WebP lossless dan cache-first
Sprite PNG dikonversi ke WebP lossless (piksel identik, pixel art tidak berubah). Service worker v6 memakai cache-first untuk aset berversi dan `Cache-Control: public, max-age=31536000, immutable` untuk `/assets`. Ukuran aset tahap 1 turun dari 376,1 KB ke 301,2 KB dan tahap 2 dari 3891,5 KB ke 3154,5 KB (−19,5 % total).

## D-22 — Gaya jendela pixel pastel untuk seluruh UI
Atas permintaan pemilik, dua referensi digabung: bilah judul biru dari referensi kedua, isi pastel krem/biru muda dari referensi pertama. Gaya ditulis sebagai CSS (`px-panel-*`, `px-titlebar`, `px-btn`) dengan variabel `--px-*`, bukan PNG 9-slice, agar tajam di semua skala dan mudah dirapatkan. Sprite dan kanvas tidak diubah. Warna dicek kontras ≥ 4,5:1 oleh axe di CI; merah, biru judul, dan hijau tua digelapkan sedikit setelah CI menemukan pasangan 3,98–4,45.

## D-23 — Tata letak rapat
Bilah kosong di atas judul dan footer yang hanya berisi tombol Tutup dihapus (tombol tutup ada di bilah judul). Padding dialog `p-2.5`/`sm:p-3`, celah `gap-2`. Dialog Akun memakai dua kolom di layar lebar, dan di tab Daftar kolom password dan ulangi password berdampingan, sehingga muat tanpa gulir pada layar lanskap setinggi 390 px. Tes `dialog Akun rapat` memeriksa ini.

## D-24 — Mode admin: peran di database, konfirmasi password, UI hanya tampilan
- Peran admin hanya di tabel `admin_users` (RLS aktif, tanpa akses `anon`/`authenticated`, tanpa kebijakan). Tidak memakai `user_metadata`/`app_metadata`, env, atau daftar username di kode.
- Setiap rute `/api/admin/*` memeriksa: asal permintaan sama (juga GET), sesi dari cookie HttpOnly, peran admin dibaca dari database pada permintaan itu, cookie mode admin, dan batas laju. Tamu dan non-admin selalu mendapat 404 yang sama, jadi keberadaan mode admin tidak terbaca dan password non-admin tidak bisa diuji lewat rute ini.
- Konfirmasi password (step-up) membuat cookie `__Host-omz_admin` (HttpOnly, Secure, SameSite=Strict, 30 menit) bertanda tangan HMAC-SHA256 dengan kunci yang diturunkan dari service role key (label berbeda dari token shift, tanpa env baru), terikat ke id akun. Cookie ini bukan izin: peran tetap dicek di database, sehingga mencabut baris `admin_users` langsung menutup akses.
- Batas laju konfirmasi: 5 gagal per akun dan 20 percobaan per IP per 15 menit; aksi admin 120 per menit. Disimpan di `auth_rate_limits` seperti login (D-16).
- Blokir akun: `profiles.blocked_at` + ban Supabase Auth; `ambilSesi` menolak akun diblokir di setiap rute, jadi token lama pun tidak berlaku. Admin tidak bisa memblokir dirinya atau admin lain.
- Semua aksi (buka mode admin, blokir, buka blokir, hapus skor) dicatat di `admin_audit_log`.
- Pilihan isi (ringkasan, akun, papan peringkat, log) adalah usulan; mengubah data lain (progres, rename) sengaja tidak disediakan.


## D-25 — Kamera mengikuti pemain, garis bantu cahaya, pencahayaan tiap ruangan
Atas permintaan pemilik (tangkapan layar ponsel: HUD dua baris menutupi rak atas, peta terlalu kecil):
- Peta tidak lagi dipaskan seluruhnya ke layar. Pandangan memperlihatkan ±9 tile vertikal (`CAMERA_BALANCE.tinggiPandangLogis` = 432) dan tidak pernah lebih kecil dari ukuran pas-layar. Kamera mengejar pemain dengan peluruhan eksponensial (tidak bergantung FPS), langsung pindah saat gerak dikurangi, dan berhenti di tepi peta. Batas atas/bawah kamera memperhitungkan tinggi HUD (`--hud-atas`/`--hud-bawah`), sehingga rak paling atas bisa digeser keluar dari bawah HUD. Berlaku untuk semua unit karena semua peta memakai engine yang sama.
- Garis bantu: deretan titik berpendar lembut (alpha 0,18–0,55, gelombang pelan menuju tujuan, tetap diam saat gerak dikurangi) mengikuti jalur A* dari pemain ke tujuan langkah saat ini (penanda tutorial atau stasiun target terdekat). Mengikuti pengaturan petunjuk visual dan aturan petunjuk per kesulitan. Jalur dihitung ulang hanya saat tile pemain atau tujuan berubah.
- Pencahayaan: tiap zona lantai (ruang kayu, krem, mint, steril, aspal) diberi tint dan kolam cahaya sendiri, area di luar dinding digelapkan bertahap (anak tangga piksel). Semuanya "dipanggang" ke cache lantai/dinding, jadi biaya per frame tetap dua `drawImage`. Sprite aktor tidak ditint, agar warna karakter tetap.
- Matematika kamera dan garis bantu ada di modul murni `lib/game/kamera.ts` dan `lib/game/pemandu.ts` (diuji unit). Semua angka di `balance.ts`.
- "Semua map terhubung" awalnya ditunda ke BACKLOG; pemilik kemudian memutuskannya (lihat D-27).

## D-26 — HUD ponsel satu baris
Di bawah lebar 1024 px, HUD atas tidak lagi membungkus: label unit/kesulitan, tulisan UANG, dan teks tombol Jeda/Buku resep/Layar penuh disembunyikan (ikon dengan `aria-label` dan `title`), bilah vitalitas dipersempit. Layar Pilih Unit: kartu karakter mendatar, kolom tidak lagi diregangkan (`items-start`), nama unit boleh dua baris.

## D-27 — Peta gabungan: semua ruangan terhubung dalam satu denah

Keputusan pemilik 2026-12-13: ruangan-ruangan digabung menjadi satu peta besar yang bisa dijelajahi. Di area yang bukan tupoksi unit yang sedang dimainkan muncul notifikasi "Kamu bisa mengakses ini ketika bekerja menjadi (unit)". Stasiun ruangan lain hanya bisa dipakai bila sesuai tupoksi dan memang ada yang perlu diambil untuk tugas saat ini.

- Denah tetap (`lib/game/peta-dunia.ts`): baris atas Gudang, Kasir, Rawat Inap; baris bawah Ruang Packing (di bawah Gudang) dan Unit VAS (di bawah Kasir). Lima pintu: Gudang–Kasir, Kasir–Rawat Inap, Packing–VAS, Gudang–Packing, Kasir–VAS. Tes unit memastikan setiap ruangan bisa dicapai dari ruangan mana pun.
- Ruangan unit yang dimainkan tetap di koordinat (0,0), jadi logika peran, NPC, dan skor tidak berubah. Pasien dan NPC tetap memakai matriks ruangannya sendiri (pintu tertutup bagi mereka); hanya pemain yang memakai matriks gabungan.
- Ruangan lain digambar dari cache statis per ruangan (lantai, dinding, perabot, cahaya, papan nama unit), dibuat saat pertama terlihat, paling banyak satu per frame, skala cache ≤ 2 (`CAMERA_BALANCE.skalaCacheTetanggaMaks`). Kamera dan garis bantu cahaya bekerja di seluruh denah.
- Aturan akses (`periksaAksesStasiun`): boleh bila unit ini punya stasiun sejenis (tupoksi) DAN (pantri, perpustakaan, Lab Racik, atau stasiun itu sedang menjadi target tugas). Aksi diteruskan ke stasiun sejenis milik unit sendiri. Selain itu notifikasi dengan nama unit pemilik.
- Tutorial tetap satu ruangan supaya langkah tutorial tidak membingungkan.

## D-28 — Backlog kecepatan: halaman pertama hanya mengunduh yang tampak

Pemilik meminta semua backlog dikerjakan (2026-12-13), termasuk target kecepatan yang belum tercapai (Lighthouse mobile 79, transfer awal 1.207 KB, TBT 951 ms, waktu interaktif 6,7 detik).

- Aset tahap 1 tinggal tileset, item, dan ikon UI kecil (±18 KB). Sprite tokoh, potret, dan strip ikon (tahap 2) baru diunduh saat pemain meninggalkan layar pembuka (`mulaiAsetGame`), dan "Mulai Shift" tetap menunggu tahap 2 (`percepatAsetTertunda`).
- Diorama layar pembuka memakai sheet diam; 36 sheet jalan (±1,5 MB) baru diunduh setelah masuk menu.
- Service Worker (yang mem-precache ikon 512 px) dan animasi ikon tab baru dimulai setelah layar pembuka / interaksi pertama. `<link rel="icon">` cukup ikon 64 px; ikon 192/512 tetap di manifest dan apple-touch.
- Diorama: lantai dan bayangan perabot statis dipanggang ke kanvas cache per ukuran layar; tiap frame tinggal satu `drawImage` plus bayangan pejalan. Ukur ulang kanvas tiap 30 frame (bukan tiap frame), animasi dibatasi 30 fps (`DIORAMA_BALANCE.fpsMaks`).
- `scripts/perf.mjs` mencetak unduhan terbesar, waktu CPU per skrip, dan long task dari Lighthouse ke log CI, supaya penyebab angka merah bisa dibaca tanpa mengunduh artefak.
- Engine: daftar gambar urut-Y memakai kolam objek tetap (tanpa objek/closure baru per frame). 26 PNG 9-slice lama (108 KB) yang tidak lagi dirujuk dihapus dari repo dan manifest.

## D-29 — Cahaya dinamis: sumber cahaya stasiun dan siklus pagi ke sore

- Siklus hari mengikuti jam shift: satu lapisan `multiply` per frame (pagi sedikit sejuk, siang netral, menjelang tutup hangat dan lebih redup). Warnanya dihitung ulang hanya saat menit-game berganti.
- Pendar kecil dari sumber cahaya stasiun: layar (komputer, loket, skrining, meja perawat, drive-thru, meja pos) berkedip halus; lampu meja (Lab Racik, perpustakaan, meja packing, pantri) dan kulkas berpendar tetap. Lampu menguat saat sore. Sprite pendar radial dibuat sekali per jenis, digambar dengan mode `lighter`.
- Logika murni di `lib/game/cahaya.ts` (diuji unit), angka di `DYNAMIC_LIGHT_BALANCE`. Tutorial tidak memakai cahaya dinamis. Ruangan unit lain di peta gabungan tetap memakai cahaya statis yang dipanggang (D-27).

## D-30 — Animasi Lab Racik di kanvas

Meja Lab Racik (Kasir dan Ruang Packing) kini hidup: tiga gelembung piksel naik dari labu dan dua kepulan uap tipis, lebih cepat dan lebih tebal saat Lab Racik sedang menjadi target tugas. Mati bila gerak dikurangi. Tanpa aset baru (persegi piksel), angka di `LAB_ANIM_BALANCE`.

## D-31 — Kamera dan gerak pemain halus (permintaan pemilik 2026-12-13)

Keluhan: kamera dan gerak jalan terasa patah-patah. Penyebab dan perbaikan:

- Pemeriksaan ukuran kanvas berkala (tiap 30 frame) selalu menyetel ulang kamera sehingga kamera "loncat" ke target sekitar dua kali per detik saat berjalan. Kini kamera hanya disetel ulang bila ukuran kanvas atau skala benar-benar berubah.
- Saat berjalan per tile, sisa langkah di setiap batas tile dulu hilang (pemain tersendat sesaat di tiap tile). Sisa langkah kini dibawa ke simpul berikutnya.
- Posisi sprite dibulatkan ke piksel perangkat (`snapPiksel`), bukan ke piksel logis. Pada skala 2–3× piksel perangkat per piksel logis, pembulatan logis membuat pemain bergerak berundak 2–3 piksel layar dan tidak seirama dengan kamera yang sudah dibulatkan ke piksel perangkat.
- Mengurangi kerja per frame di ponsel: matriks area pijak pemain di-cache (dulu dibuat ulang tiap frame), dan lapisan siklus hari hanya mengisi area yang tampak di layar.

## D-32 — Hapus akun sendiri

- Panel Akun punya bagian "Hapus akun" yang terlipat. Wajib password saat ini dan mengetik `HAPUS`. Rute `POST /api/auth/hapus`: sesi wajib, asal sama (CSRF), skema ketat, batas laju 5 per jam per akun, password dicek ulang di server.
- Skor milik akun dihapus bersama akunnya (pemain yang menghapus akun berarti ingin datanya hilang, termasuk namanya di papan peringkat). Profil, progres, dan peran admin ikut terhapus lewat `on delete cascade`. Semua sesi dicabut dan cookie dihapus. Tidak perlu migrasi baru.
- Akun admin ditolak di rute ini supaya admin tidak terhapus tanpa sengaja; cabut peran admin lewat SQL dulu bila memang ingin menghapusnya.
- Tes keamanan: tanpa sesi 401, kata konfirmasi salah atau kunci asing 400, password salah 403, lintas-situs 403, akun lain tidak tersentuh, akun admin ditolak, tebak password 429.

## D-28 (tambahan) — Dinding menu ikut dipanggang

Hasil CI 59936ab: transfer awal 1001 KB (lulus), Lighthouse 96, TBT 234 ms dan TTI 4,5 detik masih merah. Long task berulang ±55 ms (CPU 4×) berasal dari gambar diorama menu per frame. Dinding utara, pintu, dan papan tanda (±150 drawImage per frame) kini ikut dipanggang ke kanvas cache bersama lantai.

## D-33 — Admin lanjutan: ganti username, reset password, ekspor CSV

- **Ganti username** (`POST /api/admin/akun/username`): untuk nama tidak pantas. Nama baru melewati aturan username yang sama dengan pendaftaran; nama terpakai 409; akun admin dan diri sendiri ditolak. Email sintetis Supabase dan nama di skor lama ikut berganti.
- **Reset password** (`POST /api/admin/akun/reset`): server membuat password sementara acak (±144 bit), ditampilkan sekali ke admin, tidak pernah dicatat di log. Semua sesi akun dicabut DULU lewat fungsi `omz_cabut_sesi` (migrasi 0004); bila fungsi belum ada, password tidak diubah (gagal-tertutup). Akun admin dan diri sendiri ditolak.
- **Ekspor CSV** (`GET /api/admin/ekspor`): maks 5000 skor terbaru, setiap sel dikutip dan sel yang diawali `= + - @` tab/CR diberi awalan `'` (anti CSV injection), `no-store`, batas 10 per jam.
- Semua lewat penjaga mode admin yang sama (asal sama, sesi, peran di DB, cookie konfirmasi password, batas laju), tercatat di log audit. Migrasi `0004_admin_lanjutan.sql` hanya berkas, belum dijalankan ke produksi.

## D-34 — NPC sadar dan bekerja sesuai tupoksi

Permintaan pemilik 2026-12-13: NPC tidak diam, bekerja melayani pasien sesuai tupoksi, dan bila butuh karakter ia datang (cutscene) atau menelepon dari ruangan tupoksinya; NPC yang tidak sibuk bisa menyampaikan kebutuhan rekannya.

- **Rutinitas kerja** (`rutinitasStaf` di layout ruangan, logika `PengaturStaf` di `lib/game/kesadaran-npc.ts`): Doc Towa melayani di loket 2, ambil obat dingin dan stok rak; Suster Ciel dan Sooda memeriksa pasien ranjang dan pasien menunggu, menyiapkan troli; Doc Don visite; Kurir Ezra ambil paket, antar ke drive-thru, sortir di MAIL RX. Lama tiap aktivitas di `NPC_SADAR_BALANCE`. Palang merah kecil di atas kepala saat melayani pasien.
- **Cara menghubungi karakter** (`caraNpcMenghubungi`): staf seruangan dengan karakter berjalan mendatanginya (jalur A*, dihitung ulang saat karakter pindah, batas 9 detik), lalu cutscene dengan keterangan "X menghampirimu". Staf dari unit lain, atau karakter sedang di ruangan lain, menelepon telepon klinis di ruangan tupoksi karakter: toast dan cutscene menyebut nama dan unit penelepon. Event dari pasien tetap langsung; event telepon tetap telepon; ruangan tanpa telepon (Gudang, Packing) tetap langsung.
- **Antar-NPC**: bila staf yang butuh sedang sibuk melayani dan ada rekan seruangan yang senggang, rekan itu menghampirinya, mereka bertukar pesan sebentar (gelembung bicara), lalu rekan menyampaikan ke karakter ("Sooda membawa pesan dari Ciel yang sedang melayani pasien"). Peminta tetap melayani pasien.
- Staf yang sudah sampai menunggu di sebelah karakter bila karakter sedang membuka resep, telepon, atau pantri. Event berikutnya ditunda selama staf masih membawa pesan. Tutorial tetap memakai pemandu lama tanpa rutinitas.
- Meja asal staf tetap diblokir untuk pemain (tidak berubah); staf boleh melintasinya. Staf tidak bertabrakan dengan pemain.
- Belum: staf di ruangan tetangga pada peta gabungan masih statis karena ruangan itu dipanggang ke cache gambar (D-27); tetap di BACKLOG.

## D-35 — Validasi skor di server dari rincian dan log aksi shift

- Klien kini mengirim `rincian` bersama skor: jawaban konseling benar/total, stat akhir, alasan akhir dini, detik bermain, serta waktu (detik bermain) tiap pasien dilayani dan tiap kesalahan. Engine mencatat log ini saat `recordServed` / `recordMistake`.
- Server (`lib/skor/validasi-shift.ts`) menolak 422 bila: panjang log tidak sama dengan jumlah dilayani/kesalahan, log tidak berurutan atau di luar waktu bermain, waktu bermain lebih lama dari umur token shift (jam server, kelonggaran 10 detik), laju layanan melebihi batas per menit, stat/uang/pertanyaan di luar batas yang bisa dicapai, alasan akhir dini tidak cocok dengan stat, atau skor tidak sama dengan hitungan ulang `calculateShiftScoreBreakdown`. Angka batas di `VALIDASI_SKOR_BALANCE`.
- Bot headless (shift Kasir penuh, tiga kesulitan, bot rajin/ceroboh/diam) memakai validasi yang sama untuk memastikan tidak ada penolakan palsu pada permainan sungguhan.
- Batas: klien yang dimodifikasi tetap bisa mengarang log yang konsisten. Validasi ini mengikat skor ke waktu bermain nyata dan rumus resmi; simulasi ulang penuh tetap di BACKLOG.
- Tidak ada migrasi database; kolom tabel `scores` tidak berubah.

## D-36 — Racikan grosir dan tingkat kesulitan khusus Ruang Packing

- Ruang Packing punya angka racikan sendiri di `LAB_BALANCE.packing`: peluang pesanan racikan lebih tinggi, dan resep tingkat lebih tinggi boleh muncul lebih awal (Mudah sampai tingkat 2, Sedang dan Sulit sampai tingkat 3). Kasir tetap memakai batas umum.
- "Resep tambahan" diwujudkan sebagai varian grosir dari resep aman yang sudah ada (batch ×2 di Mudah/Sedang, ×2–×3 di Sulit), bukan sediaan baru. Menambah sediaan baru berarti menambah bahan dan klaim farmasi yang perlu ditinjau apoteker; varian batch tidak mengubah komposisi atau perbandingan bahan.
- Target takaran tiap bahan dikali kelipatan; toleransi mutlak (±0,5 bagian) tidak ikut dikali sehingga batch besar lebih sulit. Batas penggeser ikut target berlipat. Waktu ideal bertambah 35% per kelipatan, kesabaran pesanan +20 detik per kelipatan, dan bonus uang +20 per kelipatan bila hasil minimal 2★. Semua angka di `LAB_BALANCE.grosir`.
- Kelipatan berasal dari pesanan di engine dan disaring (`kaliAman`, bilangan bulat 1–3); nilai `kali` dari UI diabaikan. Mode e2e yang memaksa racikan selalu memakai batch biasa supaya tes deterministik.
- UI: label "Grosir ×N" di kepala Lab Racik, petunjuk kuning saat menakar, chip pesanan "RACIKAN GROSIR ×N", dan teks tugas yang menyebut kelipatan. Buku resep saku tetap menampilkan takaran dasar.

## D-37 — Kerja per frame diorama menu dikurangi demi TBT dan TTI

- Lighthouse (CPU 4× disimulasikan) mencatat frame diorama menu sebagai long task 52–56 ms berulang, sehingga tidak pernah ada jendela tenang 5 detik dan waktu interaktif mundur.
- Diorama kini dua kanvas bertumpuk: alas statis (lantai, dinding, bayangan perabot) digambar sekali per ukuran layar, kanvas animasi di atasnya hanya dibersihkan lalu diisi perabot dan tokoh. Salinan penuh lantai tiap frame hilang. Tampilan tidak berubah.
- Layer bayangan hanya membersihkan dan menggabungkan kotak yang terisi bayangan (dulu seluruh 960×540 tiap frame). Berlaku juga untuk engine; hasil gambar sama.
- Lencana status staf dipanggang sekali per teks/warna/dpr; tidak lagi mengatur font dan mengukur teks tiap frame. Cache dikosongkan saat font web selesai dimuat.
- Persentase pemuatan diperbarui per langkah 10%, mengurangi render ulang layar pembuka saat halaman baru dimuat.
- Resolusi kanvas diorama mengikuti piksel layar yang tampil: di ponsel potret diorama 960 px logis diperkecil sekitar 0,4×, sehingga kanvas lama (960 × dpr) menggambar lebih dari 5× piksel yang tidak pernah terlihat. Kini skala piksel = dpr × min(1, skala CSS); di layar besar tetap seperti dulu.
- Diorama, layar pembuka, dan menu dibungkus batas `Suspense` agar hidrasi awal terpecah menjadi beberapa tugas.
- Catatan pengukuran: angka TBT di runner CI berubah-ubah cukup jauh antarjalan pada kode yang sama (mis. 202 ms dan 394 ms), jadi tiap perubahan dinilai dari beberapa jalan.

## D-38 — Staf ruangan tetangga ikut bekerja di peta gabungan

- Ruangan tetangga yang punya rutinitas staf (Kasir, Rawat Inap, VAS) mendapat `PengaturStaf` sendiri. Stafnya menjalankan rutinitas tupoksi yang sama (melayani, ambil stok, mencatat, antar paket) tetapi tidak pernah menghampiri karakter atau membawa event; itu tetap tugas staf ruangan aktif (D-34).
- Staf tersebut tidak lagi dipanggang ke cache ruangan tetangga. Tiap frame, tiap staf digambar ke kanvas kecil yang dipakai ulang bersama potongan perabot di depannya (urutan-Y), lalu disinari dengan tint multiply dan pendar yang sama seperti cache ruangan itu, sehingga warna menyatu. Kendaraan tetap dipanggang.
- Biaya per frame kecil (kanvas ±72×76 logis per staf yang terlihat); ruangan yang tidak terlihat tidak digambar.

## D-39 — Kedatangan staf lintas ruangan (`datang_jauh`) dan perantara keluhan pasien

- Sebelumnya, di ruangan tanpa telepon (Gudang, Ruang Packing, Unit VAS), event staf dari unit lain serta event keluhan pasien langsung membuka cutscene tanpa ada NPC yang berjalan mendekat.
- `caraNpcMenghubungi` (`lib/game/kesadaran-npc.ts`) kini memiliki cara `"datang_jauh"` untuk staf yang tidak berada di ruangan aktif ketika ruangan aktif tidak memiliki telepon tetapi staf tersebut hidup di ruangan tetangga peta gabungan (`stafTetangga`). Ruangan bertelepon (Kasir, Rawat Inap) tetap memakai dering telepon seperti semula.
- Engine (`lib/game/engine.ts`) meminjam `StafHidup` dari `stafTetangga` (`UNIT_TUGAS_STAF[tokoh]`), menggeser posisinya ke koordinat ruangan aktif (`+ox, +oy`), menandainya `dipinjamLuar` agar dilewati update dan `gambarStafTetangga`, lalu menggambarnya bersama `stafDigambar` sehingga urutan kedalaman (urutan-Y) dan animasi jalan 8-frame akurat saat melewati pintu.
- Jalur lintas pintu dihitung dengan `cariJalurDunia` dan diperbarui tiap `NPC_SADAR_BALANCE.selangRencanaUlangDetik` sampai jarak `<= jarakSampaiTile`, lalu `bukaCutsceneKedatangan` dipanggil. Bila jalur awal kosong atau `batasWaktuDatangJauhDetik` (25 detik) habis, cutscene dibuka langsung sebagai pengaman. Setelah cutscene ditutup, staf berjalan pulang ke meja asalnya via `cariJalurDunia` lalu dikembalikan ke pengatur ruangan asalnya dalam koordinat lokal.
- Untuk event pasien (`angry_patient`, `incomplete_rx_signature`) di ruangan tanpa loket pasien, staf unit tetangga terdekat datang menyampaikan keluhan (`Doc Towa` dari Kasir untuk Gudang, `Kurir Ezra` dari Unit VAS untuk Ruang Packing) dengan keterangan `"{nama} datang menyampaikan keluhan pasien"`. (Diperbarui D-48: Unit VAS dan Rawat Inap juga memakai perantara.)

## D-40 — Penurunan TBT (≤ 200 ms) dan TTI (≤ 2500 ms) di menu tanpa mengubah tampilan

- Profiling trace Chrome dan Lighthouse menunjukkan 3 penyebab utama long task & lambatnya TTI di layar awal:
  1. `syncBackgroundMusic` di `lib/game/audio.ts` memanggil `getAudioContext()` (`new window.AudioContext()`) saat mount awal sebelum ada gestur pengguna (`85–368 ms`). Diperbaiki dengan `existingAudioContext()` sehingga `AudioContext` baru dibuat malas saat `unlockWebAudio()` pada gestur pertama.
  2. `framer-motion` (`LazyMotion` + `domAnimation`) dimuat di bundel awal (`197,4 KB` gzip) dan memicu task evaluasi/chunk tambahan. Layar `LoadingScreen`, `MainMenu`, `OrientationGuard`, dan `TalkingBust` kini memakai transisi CSS 3-langkah (`app/globals.css`, `120 ms steps(3, end)`) dan `matchMedia`; `framer-motion` diisolasi ke `components/MotionHost.tsx` (`dynamic(..., { ssr: false })`) hanya untuk `ShiftSetup`, `GameStage`, dan modal. Pada `LoadingScreen`, animasi awal memakai kelas `*-tampak` (tanpa `opacity: 0` awal) agar LCP tetap langsung tercatat pada FCP (`~775 ms`), bukan tertunda sampai `pressEnterHint` muncul.
  3. Di `components/LobbyDioramaCanvas.tsx`: gambar sprite di-decode di ThreadPool (`img.decode()` + `createImageBitmap`, pemotongan baris 0 untuk `*-sit.webp` guna memangkas unggahan tekstur GPU `Commit`, jeda antrian 64 ms), ukuran kanvas awal memakai viewport tanpa `getBoundingClientRect()` sinkron (disempurnakan oleh `ResizeObserver`), `alasCanvas` dipanggang bertahap 3 fase (`gambarLantai` dengan `CanvasPattern`, `gambarBayanganStatis`, `gambarDinding`), dan pembuatan lencana dibatasi 1 per frame. Di `lib/game/shadows.ts`, konteks kanvas bayangan dan stempel elips `#000` di-cache agar bebas alokasi berulang.
- Tambahan efisiensi bundel & prioritas unduhan: potongan teks khusus layar pembuka dipisah ke `lib/i18n/id-pembuka.ts` (diimpor ulang penuh oleh `lib/i18n/id.ts` sebagai sumber tunggal) sehingga `LoadingScreen`, `OrientationGuard`, dan `lib/store/game-store.ts` tidak menarik 59 KB kamus gameplay ke JS awal (`197,4 KB → 161,8 KB` gzip). `MainMenu` serta impor `lib/game/assets` di `GameClientApp.tsx` dimuat dinamis; `GameIconBadge` (`PixelUI.tsx`) memakai `icon-64.png` (identik dengan frame 0, 0 selisih kanal piksel) pada muat awal sebelum strip kilau 60 KB dimuat setelah 2,4 detik; `LobbyDioramaCanvas` dan `AnimatedBrowserIcon` dipasang setelah frame hidrasi awal.
- Hasil verifikasi (`npm run test:perf` 3 kali berturut-turut, target semua 11 metrik lolos 3/3): Lighthouse Performance 100 (target ≥ 90), LCP 772–778 ms (≤ 2500 ms), TBT 5–16 ms (≤ 200 ms; dari 202–664 ms), TTI 2051–2055 ms (≤ 2500 ms; dari 4212–5367 ms), CLS 0,016 (≤ 0,05), JS awal 161,8 KB gzip (≤ 200 KB), FPS bermain 143 desktop / 133–135 CPU 4×, rata-rata long task bermain 0 ms, pertumbuhan heap 0,7–0,8 MB.

## D-41 — Pasien hanya di ruang tunggu, rekan apoteker membuka loket 2 saat ramai

- Pasien latar yang berkeliling di Gudang, Ruang Packing, Rawat Inap, dan Unit VAS dihapus (`patients: []`). Ruangan itu bukan tempat pasien menunggu. Pasien kini hanya ada di ruang tunggu Kasir (kursi tunggu, antrean loket, dua pasien latar di koridor tunggu). Pelanggan Unit VAS tetap datang lewat mobil drive-thru dan pesanan mail-Rx.
- Saat antrean Kasir mencapai `KASIR_BALANCE.bantuanLoket.ambangAntrean` (Mudah 3, Sedang/Sulit 4), Doc Towa membuka loket DISPENSING 2: `PengaturStaf.tahanDi` menahannya di belakang loket 2, lalu setelah ia berdiri di sana `KasirRoleController` memanggil pasien kedua di antrean (pasien terdepan tetap untuk pemain) ke depan loket 2. Towa melayani selama `lamaLayanDetik` lalu pasien keluar. Loket ditutup lagi setelah antrean reda.
- Pasien yang dilayani Towa tidak menambah atau mengurangi stat dan skor pemain, sehingga validasi skor server (D-35) tidak berubah. Manfaatnya: antrean berkurang dan pasien tidak pergi kecewa.
- Bila Towa dipanggil menyampaikan pesan ke karakter, waktu layan loket 2 berhenti sampai ia kembali.

## D-42 — Kurir Ezra membawa dan menaruh paket

- `TitikKerjaStaf` punya penanda opsional `paket: "ambil" | "taruh"` dan `simpanPaket`. Saat staf tiba di titik `ambil`, paket diangkat dari permukaan di depannya (atau di sebelahnya pada meja panjang yang sama); di titik `taruh`, paket diletakkan. Staf yang membawa paket hanya memilih titik `taruh` dan tidak kembali ke meja asal sebelum paketnya diletakkan.
- Rutinitas Ezra di Unit VAS: ambil paket obat di rak → taruh di meja MAIL RX (paket menumpuk, maksimal `NPC_SADAR_BALANCE.paketMaksPerMeja`) → ambil paket dari meja MAIL RX → serahkan lewat jendela drive-thru ke mobil.
- Di Gudang, Ezra datang dari kendaraan di luar pintu sambil membawa kotak kiriman, lalu menaruhnya di ujung meja RECEIVING DOCK. Paket hilang dari dock saat karakter menerima kiriman.
- Gambar: aset `item-parcel-box` yang sudah ada (frame 0). Paket di tangan digambar di depan badan, atau di balik badan saat menghadap atas. Saat diambil/ditaruh, paket melengkung antara meja dan tangan selama `lamaGerakPaketDetik` (0,45 dtk). Tumpukan di meja punya bayangan kontak dan diurutkan tepat setelah meja di bawahnya (urutan-Y).
- Tidak ada angka skor atau stat yang berubah (D-35 tetap). Paket di ruangan tetangga hanya terlihat di tangan Ezra; tumpukan di mejanya tidak digambar karena ruangan itu dipanggang ke cache.

## D-43 — Bayangan barang yang berdiri di atas perabot

- Penyebab: semua bayangan kontak digambar dalam satu lapisan lantai sebelum perabot (D-xx bayangan tunggal). Barang yang berdiri di atas meja atau konter (monitor, telepon, peti kayu, kopi, camilan, slip resep, kit APD, kotak obat, wastafel) tidak punya bayangan sendiri, sehingga tampak melayang. Di lobby, troli bangsal, tiga tanaman pemisah, sofa, kursi roda, dan tanaman sudut juga tidak punya bayangan lantai.
- Perbaikan: `gambarBayanganDiPermukaan` (`lib/game/shadows.ts`) menggambar elips piksel kecil di permukaan perabot tepat sebelum barangnya, dengan arah cahaya yang sama (`SHADOW_BALANCE.lightOffsetX/Y`) dan kekuatan `SHADOW_BALANCE.permukaan`. Engine memakai `drawAtlasDiAtas` dan `drawItemDiAtas` untuk setiap barang di atas stasiun; lobby (`LobbyDioramaCanvas`) memakai helper yang sama dan menambah bayangan lantai yang hilang. Tumpukan paket kurir (D-42) memakai bayangan yang sama.
- Diperiksa satu per satu: stasiun Kasir, Gudang, Packing, Rawat Inap, VAS (counter, window, shelf, fridge, pantry, desk, phone, trolley, sink, dock, pallets, lab, library, waiting), props tiap ruangan (tidak ada prop yang menumpang di atas stasiun; ranjang + tiang infus Rawat Inap berdampingan di lantai dan sudah punya bayangan lantai), dan seluruh perabot lobby.

## D-44 — Aset yang kadang tidak muncul di sebagian browser

- Penyebab 1 (diorama lobby, D-40): `getCachedImage` menunggu `createImageBitmap` selesai. Bila `decode()`/`createImageBitmap` gagal atau macet (Safari dan Firefox tertentu, terutama potongan `createImageBitmap(img, x, y, w, h)`), gambar tidak pernah digambar karena `catch` kosong dan `src` tetap tercatat sudah diantre. Sekarang kegagalan dicatat (`BITMAP_GAGAL`) dan gambar biasa langsung dipakai; bitmap yang belum siap setelah 1,5 detik juga diganti gambar biasa.
- Penyebab 2 (aset game): satu unduhan gagal (jaringan seluler sesaat, Safari membatalkan permintaan ketika banyak gambar dimuat) membuat aset itu menjadi kotak placeholder sampai halaman dimuat ulang. Sekarang `loadAssetIntoRegistry` mencoba ulang 2 kali (jeda 0,5 dan 1 detik, `?coba=n` agar tidak memakai respons gagal dari cache), dan aset yang masih gagal dicoba lagi saat browser kembali online.
- Diperiksa juga: semua wilayah atlas berada di dalam gambar sumber, dan ukuran seluruh 104 gambar di `public/assets` cocok dengan manifest, jadi tidak ada potongan di luar batas yang ditolak Safari.

## D-45 — Tirai transisi dari akhir tutorial ke pemilihan shift

- Sebelumnya `finishTutorial` langsung mengganti layar ke `setup`: permainan hilang seketika dan diorama lobi muncul sambil memanggang lantainya, jadi terasa "patah".
- Sekarang store memasang `tiraiTransisi` (komponen `TiraiTransisi`, warna lantai lobi): tirai menutup permainan yang sudah membeku (420 ms, bertangga gaya piksel) dengan kartu "Tutorial selesai!" atau "Tutorial dilewati", layar berganti ke pemilihan shift di balik tirai, ditahan 700 ms supaya diorama selesai memanggang, lalu tirai membuka (420 ms). Angka ada di `TUTORIAL_BALANCE.transisiKeLobby`; teks di `lib/i18n/id-pembuka.ts` (`pembukaTransisi`) agar tidak menambah kamus besar ke JS awal.
- `prefers-reduced-motion`: animasi dimatikan, urutan dan pesan tetap.

## D-46 — Bantuan mode Mudah saat waktu tinggal setengah

- Permintaan Mechi: di mode Mudah, saat waktu shift tinggal setengah, langsung tunjukkan jalannya dan di mana barang yang harus diambil.
- Begitu sisa jam shift ≤ 50% (`BANTUAN_MUDAH_BALANCE.sisaWaktuRasio`), jalur cahaya ke tujuan, sorotan stasiun, dan plakat emas dipaksa tampil walau "Petunjuk visual" dimatikan di Pengaturan. Di atas plakat stasiun tujuan muncul panah piksel memantul dengan teks "Ambil di sini" (tangan kosong) atau "Antar ke sini" (sedang membawa barang).
- Saat bantuan pertama kali menyala muncul toast sekali: "Waktu tinggal setengah! Ikuti jalur cahaya ke tujuan berikutnya."
- Tidak berlaku di Sedang, Sulit, atau tutorial (tutorial punya penanda sendiri). `prefers-reduced-motion`: panah diam.
- Logika murni `bantuanSetengahWaktu` di `lib/game/pemandu.ts`; tes `tests/unit/bantuan-mudah.test.ts`.

## D-47 — Kerja React selama layar pembuka dikurangi (TTI menu)

- CI mencatat TTI menu 3027–3397 ms (target ≤ 2500 ms). Long task terakhir (±80 ms, sekitar detik ke-3) berasal dari chunk React: render ulang saat unduhan aset selesai.
- Sebelumnya selesainya unduhan memicu tiga render terpisah: progres 100%, `setAssetRegistry` yang merender ulang seluruh akar termasuk diorama, lalu `shiftPrepared` 260 ms kemudian. Sekarang: progres dikirim per 20% dan 100% ditangani di callback akhir bersama registry (React menggabungkannya jadi satu render), diorama dibungkus `memo` sehingga tidak ikut dirender ulang, dan tombol "siap" langsung muncul saat aset siap.
- `TalkingBust` sebelumnya memanggil `setState` tiap 95 ms selama potret bicara (termasuk sepanjang layar pembuka). Sekarang mulut digerakkan animasi CSS bertangga `px-bicara` (`steps(8)`), jadi tidak ada render React berulang. `prefers-reduced-motion` tetap mematikan animasi.

## D-48 — Keluhan pasien di luar ruang tunggu dibawa staf

- Temuan audit ulang: setelah D-41 menghapus pasien latar dari Unit VAS dan Rawat Inap, event pasien (`angry_patient`, `incomplete_rx_signature`) di dua ruangan itu masih membuka cutscene dengan pasien acak (mis. Kahoca) sebagai pembicara. Pasien seolah muncul di setiap ruangan, padahal pasien hanya menunggu di ruang tunggu Kasir. Hal yang sama terjadi bila karakter Kasir sedang menjelajah ruangan lain.
- Sekarang `perantaraKeluhanPasien(role, pemainDiRuangTugas)` memilih staf pembawa keluhan: Unit VAS oleh Kurir Ezra, Rawat Inap oleh Suster Sooda (keduanya staf ruangan itu sendiri, jadi berjalan mendatangi karakter lewat `mintaDatang`), Gudang dan Packing tetap seperti D-39, dan Kasir oleh Doc Towa bila karakter tidak sedang di ruang Kasir. Pasien hanya bicara langsung bila karakter berada di ruang tunggu Kasir.
- `PengaturStaf.mintaDatang` menerima penanda keluhan pasien sehingga cutscene memakai keterangan "{nama} datang menyampaikan keluhan pasien". Bila staf sedang sibuk, rekannya yang senggang membawa pesan (perilaku D-34); bila tidak ada yang bisa datang, cutscene dibuka dengan staf itu sebagai pembicara, bukan pasien.
- Tes: `tests/unit/kesadaran-npc.test.ts` (VAS dan Rawat Inap: staf berjalan dulu, pembicara staf, keterangan keluhan pasien).
