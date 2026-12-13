# Audit keamanan OmepraZone (Fase F)

Tanggal: 2026-12-12. Cakupan: akun username + password, sesi, API, papan peringkat, progres pemain, header & CSP, rahasia, dependensi, RLS Supabase.

## Ringkasan

| Area | Keputusan | Bukti tes |
|---|---|---|
| Login | Username + password saja, tanpa email. Supabase Auth dengan email sintetis `<username>@users.omeprazone.invalid` (domain `.invalid` tidak bisa menerima email, tidak pernah ditampilkan). Tidak ada kripto buatan sendiri: hash password oleh Supabase Auth (bcrypt); penyedia uji memakai `scrypt` bawaan Node. | `tests/security/api.test.ts` |
| Username | 3–20 karakter `[a-z0-9_]`, unik tanpa peka huruf (`profiles.username_lower` unique), nama cadangan & kasar ditolak (termasuk leetspeak). DB juga memeriksa format. | `aturan.test.ts`, `rls.test.ts` |
| Password | Min 10 karakter, maks 72 byte, tolak password umum/berulang/berurutan/memuat username, meter kekuatan di UI. Tidak ada pemulihan; UI menjelaskan "lupa password tidak bisa dipulihkan". Ganti password saat masuk (butuh password lama, semua sesi lain dicabut). | `aturan.test.ts`, `api.test.ts › ganti password` |
| Sesi | Cookie `__Host-omz_akses` dan `__Host-omz_segar`: `HttpOnly; Secure; SameSite=Lax; Path=/`, tidak pernah di localStorage. Sesi baru setiap login (sesi lama di cookie dicabut), logout mencabut sesi dan menghapus cookie, token segar sekali pakai (rotasi). Semua jawaban API `Cache-Control: no-store`. Password/hash/token tidak pernah dicatat ke log. | `api.test.ts`, `server.test.ts`, `browser.spec.ts` |
| Brute force | Batas per username (5 gagal / 15 menit), per IP (30 login / 15 menit, 5 daftar / jam), ganti password 5 / jam per akun, skor 1 / 30 detik per akun, progres 30 / menit. Disimpan di tabel `auth_rate_limits` lewat fungsi `omz_batas_laju` (bukan memori serverless). Bila penyimpanan batas tidak tersedia → 503 (gagal-tertutup). Jawaban login seragam: "Username atau password salah." (status 401 sama untuk username tak dikenal, password salah, format aneh). | `api.test.ts` |
| CSRF / CORS | POST/PUT wajib `Origin` sama dengan `Host` (atau `Sec-Fetch-Site: same-origin`), hanya `application/json`, badan maks 4 KB dibaca bertahap, zod `.strict()` di semua rute. Tidak ada header CORS. | `api.test.ts › pengaman permintaan`, `server.test.ts` |
| Skor | Skor global hanya akun yang masuk; nama = username sesi (input nama bebas dihapus dari API), `user_id` diisi server, token shift HMAC sekali pakai (`scores.shift_nonce` unik), durasi minimal 8 detik, batas kewajaran `computeMaxPlausibleMetrics`, skor identik dari akun yang sama dalam 5 menit ditolak. Tamu → 401, klien menyimpan lokal. | `api.test.ts › skor global` |
| Progres | `player_progress` (RLS pemilik saja). Server memvalidasi id pencapaian, membuang id asing, hanya menggabung (progres tidak bisa turun), dan menurunkan daftar resep terbuka sendiri (klien tidak bisa mengirim daftar resep). | `api.test.ts › progres akun` |
| RLS | RLS aktif di `scores`, `profiles`, `player_progress`, `auth_rate_limits`. `scores`: baca publik hanya kolom publik (bukan `user_id`/`shift_nonce`), tulis hanya server. `profiles`/`player_progress`: baca pemilik saja, tulis hanya server. Fungsi batas laju hanya `service_role`. | `rls.test.ts` (Postgres sungguhan via PGlite) + `supabase/tests/rls_check.sql` |
| Header | CSP ber-nonce per permintaan (`proxy.ts`): `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' data: blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`. API: `default-src 'none'`. `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (kamera/mikrofon/lokasi mati; fullscreen & vibrate untuk situs sendiri), `X-Frame-Options: DENY`, `COOP: same-origin`, HSTS, tanpa `X-Powered-By`. | `server.test.ts` (semua `<script>` ber-nonce), `browser.spec.ts` (game jalan tanpa pelanggaran CSP) |
| XSS | Tidak ada `dangerouslySetInnerHTML`/`eval`; teks pengguna dirender React sebagai teks; username dibatasi `[a-z0-9_]`. | `statis.test.ts`, `api.test.ts`, `browser.spec.ts` |
| Rahasia | `.env*` diabaikan (kecuali `.env.example` tanpa nilai). Pemindaian working tree + seluruh riwayat git + `.next/static`: 0 temuan. Kode klien tidak mengimpor modul server. | `scripts/scan-secrets.mjs`, `statis.test.ts` |
| Mode admin | Peran hanya di tabel `admin_users` (RLS, tanpa akses klien). Setiap `/api/admin/*` memeriksa asal sama, sesi HttpOnly, peran dari database pada permintaan itu, cookie konfirmasi password `__Host-omz_admin` (HMAC, terikat id akun, 30 menit, SameSite=Strict), dan batas laju. Tamu/non-admin selalu 404. Konfirmasi password: 5 gagal per akun / 20 per IP per 15 menit. Akun diblokir ditolak di semua rute (token lama pun). Semua aksi dicatat di `admin_audit_log`. UI `/admin` hanya tampilan (noindex). | `admin.test.ts` (21), `rls.test.ts › mode admin`, `server.test.ts › mode admin lewat HTTP` |
| Dependensi | `npm audit`: 0 kerentanan (0 high/critical). PGlite (Apache-2.0) hanya devDependency untuk tes RLS. | `npm audit` |

## Keputusan yang sengaja diambil

- **`style-src 'unsafe-inline'`**: React dan framer-motion memakai atribut `style` (posisi sprite, animasi). Nonce tidak berlaku untuk atribut, dan bila nonce ada di `style-src`, `'unsafe-inline'` diabaikan browser. Skrip tetap ketat (nonce + strict-dynamic); risiko injeksi CSS rendah karena tidak ada HTML mentah.
- **Halaman jadi dinamis**: nonce CSP butuh render per permintaan (`await connection()` di `app/page.tsx`). Konten halaman tetap sama; service worker tetap menyimpan salinan untuk luring (salinan membawa header CSP-nya sendiri, jadi nonce tetap cocok). JS awal 194 KB gzip (target ≤ 200).
- **Kunci HMAC token shift** diturunkan dari service role key (`sha256("omz-token-shift-v1|" + key)`), jadi tidak ada env baru di Vercel. Mode uji memakai kunci acak per proses.
- **Penyedia memori** hanya aktif bila `E2E_ALLOW=1` atau di Vitest, dan tidak pernah bila `VERCEL` diset.
- **Ganti password** memverifikasi password lama dengan login ulang lalu mencabut sesi uji itu, kemudian `admin.updateUserById` dan `signOut(global)`, lalu menerbitkan sesi baru untuk perangkat ini.

## Risiko residual

1. **Batas laju Supabase Auth per IP server.** Karena login berjalan di server Vercel, batas bawaan Supabase Auth dihitung per IP Vercel. Pada lonjakan pemain, Supabase bisa menolak sementara (pemain melihat "Layanan akun sedang tidak bisa dihubungi"). Langkah: naikkan batas di Supabase Dashboard (README 6.0).
2. **IP klien dari `x-forwarded-for`.** Di Vercel header ini diisi platform dan dapat dipercaya; di hosting lain tanpa proxy tepercaya, batas per IP bisa diakali (batas per username tetap berlaku).
3. **Skor tetap dikirim klien.** Token shift, durasi minimal, batas kewajaran, dan batas per akun mempersulit kecurangan, tetapi pemain yang memodifikasi klien masih bisa mengirim skor wajar yang tidak dimainkan. Pencegahan penuh butuh simulasi server (di luar cakupan, dicatat di BACKLOG).
4. **Tes browser dan RLS di Supabase sungguhan belum dijalankan di lingkungan audit.** `tests/security/browser.spec.ts` butuh Chromium (tidak tersedia di lingkungan cloud audit; berjalan di CI dan laptop pemilik). RLS diuji pada Postgres sungguhan (PGlite) dengan stub skema `auth`; verifikasi di Supabase lokal/staging lewat `supabase/tests/rls_check.sql` **belum terverifikasi** di Supabase asli.
5. **Admin memakai password akun yang sama.** Mode admin tidak punya faktor kedua; keamanannya bergantung pada kekuatan password admin dan batas laju. Gunakan password panjang yang unik untuk akun admin.
6. **Tanpa pemulihan akun** adalah keputusan produk: password yang lupa berarti akun hilang (progres tetap ada di perangkat sebagai tamu).

## Riwayat rahasia

Pemindaian seluruh riwayat git tidak menemukan kunci (JWT, `sb_secret_`, private key, token GitHub, nilai service role). Tidak ada riwayat yang ditulis ulang dan tidak ada rotasi kunci yang diperlukan.

## Cara menjalankan

```bash
npm run build            # server.test.ts memakai hasil build
npm run test:security    # vitest tests/security + Playwright tests/security + scan-secrets
```
