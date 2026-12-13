# 06. Panduan Pengguna (User Manual)

> **Catatan:** tampilan bisa berubah di versi berikutnya. Panduan ini mengikuti kode pada commit `2894a11` (13 Desember 2026). Nama tombol ditulis persis seperti di layar.

OmepraZone adalah game simulasi apoteker rumah sakit. Kamu bertugas satu shift (08:00–17:00 waktu game) di salah satu dari lima unit farmasi, melayani pasien dengan tepat, dan menjaga tenaga, moral, serta ketenangan ruangan.

Game ini untuk edukasi dan hiburan. Takaran dan resep di dalam game **bukan nasihat medis**.

## 1. Membuka game
1. Buka https://www.dakusaido.web.id (cadangan: https://omeprazone.vercel.app) di browser desktop atau ponsel.
2. Di ponsel, putar layar ke mode **lanskap**. Jika masih tegak, game menampilkan "Putar ponsel ke mode landscape" (ada tombol **Tetap lanjutkan**).
3. Tunggu layar muat sampai 100 %, lalu tekan **SAYA SUDAH SIAP!** (atau Enter / Spasi).
4. Game bisa dipasang sebagai aplikasi (PWA) lewat menu browser "Instal aplikasi" atau "Tambahkan ke layar utama".

## 2. Menu utama
| Tombol | Fungsi |
|---|---|
| **MULAI MAIN** | memilih karakter, unit, kesulitan, dan durasi, lalu mulai shift |
| **Cara Main** | buku panduan lengkap di dalam game (juga lewat tombol **H**) |
| **Papan Peringkat** | 20 skor teratas per unit, kesulitan, dan durasi |
| **Lencana** | pencapaian yang sudah dan belum didapat |
| **Pengaturan** | volume musik dan efek, petunjuk visual, ulangi tutorial |
| Ikon akun | daftar, masuk, keluar, ganti password |
| Ikon suara | bisukan atau nyalakan suara (juga tombol **M**) |
| Ikon layar penuh | masuk atau keluar layar penuh |

## 3. Memulai shift
1. **Karakter**: saat ini karakter yang dimainkan adalah Doc Susi.
2. **Unit Farmasi**: pilih satu dari lima unit.

   | Unit | Tugas |
   |---|---|
   | Kasir | layani antrean pasien, baca resep, ambil obat yang tepat di rak (awas obat yang namanya mirip), serahkan, dan jawab pertanyaan konseling |
   | Gudang | terima kiriman, pilih batch yang paling dekat kedaluwarsa (FEFO), antar troli |
   | Rawat Inap | terima order perawat atau dokter (termasuk order STAT), siapkan obat per dosis, susun ke troli bangsal |
   | Unit VAS | siapkan obat, cocokkan nama pasien di jendela drive-thru, jangan kirim obat rantai dingin lewat pos biasa |
   | Ruang Packing | pakai APD bersih, ambil stok, hitung tablet dengan tepat, kirim ke baki siap |

3. **Kesulitan & Shift**: pilih **Mudah**, **Sedang**, atau **Sulit**, dan durasi **Pendek**, **Sedang**, atau **Penuh**. Layar menampilkan perkiraan menit nyata dan pengali skor.
4. Tekan **Mulai Shift**. Pada kunjungan pertama, unit Kasir menawarkan tutorial singkat.

## 4. Kontrol
### 4.1 Keyboard dan mouse
| Tombol | Fungsi |
|---|---|
| W A S D atau panah | berjalan |
| Klik stasiun atau pasien | berjalan otomatis ke sana (jalur terpendek) |
| E, Spasi, Enter | berinteraksi dengan stasiun atau pasien terdekat |
| 1–9 | memilih jawaban atau barang di rak secara langsung |
| Esc atau P | jeda (Esc juga menutup jendela yang terbuka) |
| H | buka atau tutup Buku Cara Main |
| M | bisukan atau nyalakan suara |
| R (di Lab Racik) | buka atau tutup buku resep saku |

### 4.2 Layar sentuh
| Kontrol | Fungsi |
|---|---|
| Joystick (sentuh lalu geser di area joystick) | berjalan; geseran sangat kecil diabaikan |
| Ketuk stasiun atau pasien | berjalan otomatis ke sana |
| Tombol **Aksi** | berinteraksi |
| Tombol **Jeda**, **Cara main**, **Resep** | jeda, buka panduan, buka buku resep |

Joystick dan tombol bisa dipakai bersamaan dengan dua jari. Ukuran joystick (Kecil, Sedang, Besar), transparansinya, dan posisinya (kiri atau kanan) bisa diatur di pengaturan kontrol sentuh.

## 5. Selama shift
- **Kamera** mengikuti karakter dan memperbesar peta supaya mudah dilihat di layar kecil.
- **Garis bantu cahaya** berupa titik-titik bersinar menunjukkan jalan ke tujuan berikutnya.
- **HUD** di atas menampilkan tugas saat ini, jam game, dan empat nilai: **TENAGA**, **MORAL**, **UANG**, **KACAU**, juga jumlah dilayani, salah, dan antrean. Di layar di bawah 1024 px, HUD dirapatkan menjadi satu baris berikon.
- **Pantri** memulihkan tenaga tetapi memakan waktu.
- **Event dan telepon** bisa muncul di tengah shift; jawab sesuai pilihan di layar.
- Game otomatis **dijeda** saat kamu berpindah tab.

### Kapan shift berakhir
- Normal: saat jam game mencapai 17:00. Layar **Rekap** menampilkan skor, bintang (0–3), akurasi, dan lencana baru.
- Lebih awal (game over): jika TENAGA habis, MORAL habis, atau KACAU penuh (100). Skor dipotong.
- Bonus **Zero Error** (+180) didapat jika melayani minimal 3 pasien tanpa salah.

## 6. Lab Racik
Lab Racik terbuka saat ada pesanan racikan, atau dari meja **Perpustakaan** untuk membaca buku resep lengkap.

1. **Ambil**: pilih bahan dari rak. Hati-hati dengan bahan jebakan yang namanya mirip; bahan yang salah ditolak dan dicatat sebagai kesalahan. Urutan ambil yang benar memberi nilai lebih baik.
2. **Takar**: atur jumlah tiap bahan (naik dan turun per 0,5), lalu konfirmasi.
3. **Aduk**: aduk sampai campuran rata.
4. **Kemas**: pilih wadah dan etiket yang benar.

Hasilnya dinilai 1–3 bintang dari ketepatan takaran, kesalahan, urutan, dan waktu. Resep baru terbuka dari pencapaian, misalnya 5 pasien tanpa salah dalam satu shift, 10 jawaban konseling benar, atau racikan 3 bintang. Resep yang belum terbuka tampil terkunci tanpa takaran di buku saku.

## 7. Akun (pilihan)
Tanpa akun, kamu bermain sebagai **tamu**: skor dan progres hanya tersimpan di browser ini.

Dengan akun, skor masuk papan peringkat online dan progres resep ikut ke perangkat lain.

- **Daftar**: username 3–20 karakter (huruf kecil, angka, garis bawah) dan password minimal 10 karakter. Email tidak diminta.
- Password yang terlalu umum, berulang, berurutan, atau memuat username ditolak.
- Setelah 5 kali salah password, akun dikunci sementara. Tunggu sebentar lalu coba lagi.
- **Lupa password tidak bisa dipulihkan** karena tidak ada email. Simpan password di pengelola password.
- Ganti password di panel Akun. Setelah diganti, semua sesi lain otomatis keluar.
- Jika muncul "Akun ini diblokir oleh admin", hubungi pengelola game.

## 8. Mode admin (khusus pengelola)
Mode admin hanya untuk akun yang sudah dijadikan admin di database oleh pemilik proyek (lihat README bagian Supabase). Bagi akun lain, halaman admin tampil sebagai "tidak ditemukan".

1. Masuk dengan akun admin seperti biasa.
2. Buka `/admin` di alamat game.
3. Ketik ulang password untuk membuka mode admin. Mode ini berlaku 30 menit, lalu harus dikonfirmasi lagi.
4. Di panel admin kamu bisa melihat daftar akun dan skor, **memblokir** atau **membuka blokir** akun (tidak bisa memblokir diri sendiri atau admin lain), dan **menghapus skor**.
5. Setiap aksi admin tercatat di log.
6. Tekan **Kunci mode admin** untuk keluar dari mode admin.

## 9. Masalah umum
| Masalah | Yang bisa dicoba |
|---|---|
| Layar tegak di ponsel | putar ke lanskap |
| Tidak ada suara | tekan M atau cek ikon suara dan volume di Pengaturan |
| Karakter tidak bergerak di ponsel | sentuh dan geser lebih jauh dari titik awal joystick |
| Skor tidak masuk papan online | pastikan sudah masuk akun; tamu hanya punya papan lokal |
| Pemuatan pertama lambat di ponsel | ini masalah yang sudah diketahui (lihat [05-STD.md §6.5](05-STD.md#65-kinerja-ci-13-des-2026)); setelah pemuatan pertama, sebagian aset disimpan oleh aplikasi (PWA) di perangkat |
