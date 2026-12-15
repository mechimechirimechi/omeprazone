# 06. Panduan Pengguna (User Manual)

> **Catatan:** tampilan bisa berubah di versi berikutnya. Panduan ini mengikuti kode pada commit `cdcb38c` (15 Desember 2026 WITA). Nama tombol ditulis persis seperti di layar.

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
| **MULAI MAIN** | mengisi nama, memilih karakter, tempat kerja, mode, kesulitan, dan durasi, lalu mulai shift |
| **Cara Main** | buku panduan lengkap di dalam game (juga lewat tombol **H**) |
| **Papan Peringkat** | 20 skor teratas per unit, kesulitan, dan durasi |
| **Lencana** | pencapaian yang sudah dan belum didapat |
| **Pengaturan** | volume musik dan efek, petunjuk visual, ulangi tutorial |
| Ikon akun | daftar, masuk, keluar, ganti password |
| Ikon suara | bisukan atau nyalakan suara (juga tombol **M**) |
| Ikon layar penuh | masuk atau keluar layar penuh |

## 3. Memulai shift
Atur shift terdiri dari empat langkah. Tekan **Lanjut** untuk maju dan **Kembali** untuk mundur.

1. **Siapa Namamu?**: isi nama (1–20 karakter). Bila ingin sekaligus punya akun, centang **Simpan juga sebagai akun dengan password**, lalu isi username dan password dua kali (aturan sama dengan bagian 7). Bila sudah masuk akun, username dipakai sebagai nama.
2. **Pilih Karakter**: **Doc Susi** (perempuan) atau **Doc Sensei** (laki-laki).
3. **Pilih Tempat Bekerja**: pilih satu dari lima unit. Tempat kerja menentukan seragam: **jas putih** di Kasir dan Rawat Inap, **seragam VAS** di Gudang, Unit VAS, dan Ruang Packing.

   | Unit | Tugas |
   |---|---|
   | Kasir | layani antrean pasien, baca resep, ambil obat yang tepat di rak (awas obat yang namanya mirip), serahkan, dan jawab pertanyaan konseling |
   | Gudang | terima kiriman, pilih batch yang paling dekat kedaluwarsa (FEFO), antar troli |
   | Rawat Inap | terima order perawat atau dokter (termasuk order STAT), siapkan obat per dosis, susun ke troli bangsal |
   | Unit VAS | siapkan obat, cocokkan nama pasien di jendela drive-thru, jangan kirim obat rantai dingin lewat pos biasa |
   | Ruang Packing | pakai APD bersih, ambil stok, hitung tablet dengan tepat, kirim ke baki siap |

4. **Pilih Tingkat Kesulitan**: pilih **Mode main** (**Shift Bebas** atau **7 Hari di Apotek**, lihat bagian 3.1), lalu **Mudah**, **Sedang**, atau **Sulit**, dan durasi **Pendek**, **Sedang**, atau **Penuh**. Layar menampilkan perkiraan menit nyata dan pengali skor.
5. Tekan **Mulai Shift** (di mode 7 Hari: **Mulai Hari n**). Layar **Bersiap, (nama)!** menampilkan karaktermu berseragam, unit tempat bertugas, tiga tugas utama, dan bilah muat sampai tertulis "Siap bertugas!". Setelah itu shift dimulai.
6. Pada kunjungan pertama, unit Kasir menawarkan tutorial singkat. Setelah tutorial selesai atau dilewati, tirai menutup layar dengan tulisan "Tutorial selesai!" atau "Tutorial dilewati", lalu membuka ke layar atur shift.

### 3.1 Mode 7 Hari di Apotek
Kamu bekerja tujuh hari berturut-turut. Tiap hari punya satu kejadian khusus yang pasti datang sekitar jam tertentu, dan makin hari event acak makin rapat serta waktu memilih makin singkat.

| Hari | Kejadian khusus | Sekitar jam |
|---|---|---|
| 1 | Hari pertama bertugas (sambutan) | 09:30 |
| 2 | Kiriman distributor datang | 10:00 |
| 3 | Inspeksi mutu mendadak | 10:30 |
| 4 | Listrik padam sebagian | 11:00 |
| 5 | Rombongan pasien kontrol rutin | 09:45 |
| 6 | Rekan izin sakit | 10:15 |
| 7 | Kejadian luar biasa (KLB) diare | 09:15 |

- Tingkat yang kamu pilih menjadi **tingkat awal** dan dikunci selama kampanye berjalan. Mulai hari 5, kesulitan naik satu tingkat (Mudah jadi Sedang, Sedang jadi Sulit; Sulit tetap Sulit).
- Hari yang berakhir lebih awal (game over) harus diulang. Hari yang selesai membuka hari berikutnya. Di rekap tersedia **Lanjut ke Hari n** atau **Ulangi Hari n**.
- **Mulai Kampanye Baru** mengganti progres yang ada setelah kamu menekan **Ya, mulai baru**.
- **Menyimpan progres** hanya untuk pemain yang sudah masuk akun: tekan **Simpan progres** di rekap atau **Simpan sekarang** di aplikasi Simpan di HP, atau nyalakan **Simpan otomatis tiap hari selesai**. Yang disimpan adalah hari yang sudah selesai; hari yang sedang berjalan diulang dari awal saat kamu kembali. Saat masuk di perangkat lain, progres diambil dari server.
- Tamu tetap bisa bermain kampanye, tetapi progresnya hilang saat halaman ditutup.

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
| Q | buka atau tutup HP |
| R (di Lab Racik) | buka atau tutup buku resep saku |

### 4.2 Layar sentuh
| Kontrol | Fungsi |
|---|---|
| Joystick (sentuh lalu geser di area joystick) | berjalan; geseran sangat kecil diabaikan |
| Ketuk stasiun atau pasien | berjalan otomatis ke sana |
| Tombol **Aksi** | berinteraksi |
| Tombol **Jeda**, **Cara main**, **Resep** | jeda, buka panduan, buka buku resep |
| Tombol **HP** di HUD | buka HP |

Joystick dan tombol bisa dipakai bersamaan dengan dua jari. Ukuran joystick (Kecil, Sedang, Besar), transparansinya, dan posisinya (kiri atau kanan) bisa diatur di pengaturan kontrol sentuh.

## 5. Selama shift
- **Kamera** mengikuti karakter dan memperbesar peta supaya mudah dilihat di layar kecil.
- **Garis bantu cahaya** berupa titik-titik bersinar menunjukkan jalan ke tujuan berikutnya.
- **Bantuan di tingkat Mudah:** saat waktu tinggal setengah, muncul pesan "Waktu tinggal setengah! Ikuti jalur cahaya ke tujuan berikutnya." Garis bantu dan tanda **Ambil di sini** atau **Antar ke sini** tetap tampil walau petunjuk visual dimatikan. Bantuan ini tidak ada di Sedang, Sulit, dan tutorial.
- **Peta gabungan:** kelima ruangan tersambung lewat pintu. Baris atas: Gudang, Kasir, Rawat Inap. Baris bawah: Ruang Packing (di bawah Gudang) dan Unit VAS (di bawah Kasir). Kamu boleh berjalan ke ruangan lain. Di sana kamu hanya bisa memakai pantri, perpustakaan, Lab Racik (bila unitmu meracik), dan rak yang sedang dibutuhkan tugasmu. Stasiun lain menampilkan pesan "Kamu bisa mengakses ini ketika bekerja menjadi (nama unit)."
- **Cahaya ruangan** berubah mengikuti jam shift dari pagi ke sore.
- **HUD** di atas menampilkan tugas saat ini, jam game, dan empat nilai: **TENAGA**, **MORAL**, **UANG**, **KACAU**, juga jumlah dilayani, salah, dan antrean. Di layar di bawah 1024 px, HUD dirapatkan menjadi satu baris berikon.
- **Pantri** memulihkan tenaga tetapi memakan waktu.
- **Event dan telepon** bisa muncul di tengah shift; jawab sesuai pilihan di layar. Rekan kerja di ruangan yang sama akan berjalan menghampirimu ("{nama} menghampirimu"). Rekan dari unit lain menelepon telepon di ruanganmu ("Telepon dari {nama} · {unit}"), atau datang lewat pintu bila ruanganmu tidak punya telepon.
- **Rekan kerja (NPC)** bekerja sesuai tugasnya masing-masing. Pasien hanya menunggu di ruang tunggu Kasir. Saat antrean Kasir ramai (3 pasien di Mudah, 4 di Sedang dan Sulit), Doc Towa membuka **LOKET 2** untuk membantu. Pasien yang dilayani Towa tidak menambah atau mengurangi skormu. Di unit lain, keluhan pasien disampaikan oleh rekan kerja, misalnya Kurir Ezra di Unit VAS dan Ruang Packing atau Suster Sooda di Rawat Inap.
- **Kurir Ezra dan rekannya Edmin** bekerja di Unit VAS. Di Unit VAS paket dibawa dari rak ke meja MAIL RX lalu ke jendela drive-thru. Kiriman untuk Gudang diambil dari rak Unit VAS, dibawa lewat pintu ke meja RECEIVING DOCK di Gudang, lalu kurir pulang ke mejanya. Biasanya Edmin yang mengantar dan Ezra tetap di Unit VAS; bila gambar Edmin gagal dimuat, Ezra sendiri yang mengantar. Kiriman baru bisa diperiksa setelah paketnya ada di dock. Setiap rekan kerja hanya ada satu di seluruh peta.
- **Tembok dan pintu:** ruangan dipisah tembok, dan pintu kayu terbuka sendiri saat kamu atau rekan kerja mendekat, lalu menutup lagi.
- **Suasana ruangan** berubah saat event tertentu: listrik padam membuat ruangan gelap dan karaktermu memakai senter (lemari pendingin tetap menyala), alarm lemari pendingin membuat lampu merah berkedip, komputer lambat membuat layar berkedip, dan pasien marah, rombongan pasien, atau KLB membuat tepi layar merona merah. Suasana kembali normal beberapa saat setelah kamu memutuskan.
- **Kahoca**, salah satu pasien, selalu ceria. Pada event pasien marah atau resep tanpa tanda tangan, Kahoca bertanya dengan penasaran dan senang; pilihan dan akibatnya sama.
- **HP:** tekan tombol **HP** di HUD atau **Q**. Karaktermu mengangkat HP dan game berhenti selama HP terbuka. Aplikasinya:
  - **Hubungi Unit**: minta bantuan staf unit lain sekali pakai. Doc Towa menurunkan KACAU, Kurir Ezra menambah stamina dan TENAGA, Suster Ciel menurunkan KACAU dan menambah stamina, Suster Sooda menambah MORAL dan TENAGA, Doc Don menambah MORAL dan menurunkan KACAU. Setelah menelepon, tunggu 75 detik sebelum bisa menelepon lagi.
  - **Catatan** (tersimpan di perangkat, paling banyak 600 karakter), **Resep Aktif**, **Buku Racik**, **Agenda 7 Hari**, **Simpan**, **Peringkat**, **Panduan**, **Tutorial**, **Lencana**, **Akun**, **Status**.
  - Bilah bawah: **Pengaturan**, **Jeda**, **Keluar** ke menu. Bagian atas HP menampilkan nama dan **ID pemain** 9 digit yang bisa disalin.
- Game otomatis **dijeda** saat kamu berpindah tab.

### Kapan shift berakhir
- Normal: saat jam game mencapai 17:00. Layar **Rekap** menampilkan skor, bintang (0–3), akurasi, dan lencana baru. Di mode 7 Hari, rekap juga menampilkan hasil hari dan tombol simpan progres.
- Lebih awal (game over): jika TENAGA habis, MORAL habis, atau KACAU penuh (100). Skor dipotong, dan potret karaktermu di rekap tampil dengan wajah kesal.
- Bonus **Zero Error** (+180) didapat jika melayani minimal 3 pasien tanpa salah.

## 6. Lab Racik
Lab Racik terbuka saat ada pesanan racikan, atau dari meja **Perpustakaan** untuk membaca buku resep lengkap.

1. **Ambil**: pilih bahan dari rak. Hati-hati dengan bahan jebakan yang namanya mirip; bahan yang salah ditolak dan dicatat sebagai kesalahan. Urutan ambil yang benar memberi nilai lebih baik.
2. **Takar**: atur jumlah tiap bahan (naik dan turun per 0,5), lalu konfirmasi.
3. **Aduk**: aduk sampai campuran rata.
4. **Kemas**: pilih wadah dan etiket yang benar.

Hasilnya dinilai 1–3 bintang dari ketepatan takaran, kesalahan, urutan, dan waktu.

Di **Ruang Packing**, pesanan racikan lebih sering muncul dan bisa berupa **racikan grosir** (tanda "RACIKAN GROSIR ×2" atau "×3", dan "Grosir ×N" di kepala Lab Racik). Takaran tiap bahan dikali kelipatannya, tetapi batas toleransinya tetap ±0,5 bagian, jadi lebih sulit tepat. Waktu dan kesabaran pesanan ditambah, dan ada bonus uang bila hasilnya minimal 2 bintang. Buku resep saku tetap menampilkan takaran dasar. Resep baru terbuka dari pencapaian, misalnya 5 pasien tanpa salah dalam satu shift, 10 jawaban konseling benar, atau racikan 3 bintang. Resep yang belum terbuka tampil terkunci tanpa takaran di buku saku.

## 7. Akun (pilihan)
Tanpa akun, kamu bermain sebagai **tamu**: skor dan progres hanya tersimpan di browser ini.

Dengan akun, skor masuk papan peringkat online, dan progres resep serta progres Mode 7 Hari ikut ke perangkat lain. Akun bisa dibuat dari ikon akun di menu atau langsung di langkah **Siapa Namamu?** saat atur shift.

- **Daftar**: username 3–20 karakter (huruf kecil, angka, garis bawah) dan password minimal 10 karakter. Email tidak diminta.
- Password yang terlalu umum, berulang, berurutan, atau memuat username ditolak.
- Setelah 5 kali salah password, akun dikunci sementara. Tunggu sebentar lalu coba lagi.
- **Lupa password tidak bisa dipulihkan** karena tidak ada email. Simpan password di pengelola password.
- Ganti password di panel Akun. Setelah diganti, semua sesi lain otomatis keluar.
- Jika muncul "Akun ini diblokir oleh admin", hubungi pengelola game.
- **Hapus akun:** buka panel Akun, bagian **Hapus akun**. Isi **Password sekarang**, ketik `HAPUS` di kolom **Ketik HAPUS untuk konfirmasi**, lalu tekan **Hapus akun permanen**. Akun, progres resep, progres Mode 7 Hari, dan semua skormu di papan peringkat dihapus dan tidak bisa dibatalkan. Akun admin tidak bisa dihapus dari sini.
- Skor yang dikirim ke papan online diperiksa ulang oleh server dari catatan permainan. Skor yang tidak cocok dengan catatan itu ditolak.

## 8. Mode admin (khusus pengelola)
Mode admin hanya untuk akun yang sudah dijadikan admin di database oleh pemilik proyek (lihat README bagian Supabase). Bagi akun lain, halaman admin tampil sebagai "tidak ditemukan".

1. Masuk dengan akun admin seperti biasa.
2. Buka `/admin` di alamat game.
3. Ketik ulang password untuk membuka mode admin. Mode ini berlaku 30 menit, lalu harus dikonfirmasi lagi.
4. Di panel admin kamu bisa melihat daftar akun dan skor, **memblokir** atau **membuka blokir** akun (tidak bisa memblokir diri sendiri atau admin lain), dan **menghapus skor**.
   - **Ganti nama**: mengganti username yang tidak pantas. Nama di skor lama ikut berganti.
   - **Reset password**: semua sesi pemain dikeluarkan, lalu tampil password sementara satu kali. Tekan **Salin**, berikan ke pemilik akun lewat jalur pribadi, dan minta ia menggantinya di panel Akun. Fitur ini butuh migrasi `0004_admin_lanjutan.sql`.
   - **Unduh CSV**: mengunduh paling banyak 5000 skor terbaru (paling banyak 10 kali per jam).
   - Ganti nama dan reset password tidak bisa dipakai pada akun sendiri atau akun admin.
5. Setiap aksi admin tercatat di log.
6. Tekan **Kunci mode admin** untuk keluar dari mode admin.

## 9. Masalah umum
| Masalah | Yang bisa dicoba |
|---|---|
| Layar tegak di ponsel | putar ke lanskap |
| Tidak ada suara | tekan M atau cek ikon suara dan volume di Pengaturan |
| Karakter tidak bergerak di ponsel | sentuh dan geser lebih jauh dari titik awal joystick |
| Skor tidak masuk papan online | pastikan sudah masuk akun; tamu hanya punya papan lokal |
| Pemuatan pertama lambat di ponsel | lihat hasil kinerja di [05-STD.md §6.5](05-STD.md#65-kinerja); setelah pemuatan pertama, sebagian aset disimpan oleh aplikasi (PWA) di perangkat |
| Gambar barang atau tokoh sempat tidak muncul | game mencoba memuat ulang gambar itu dua kali dan sekali lagi saat internet tersambung kembali; sementara itu gambar pengganti dipakai. Jika tetap kosong, muat ulang halaman |
| Stasiun di ruangan lain tidak bisa dipakai | itu bukan tugas unitmu; pesan di layar menyebut unit pemiliknya |
| Kiriman di Gudang belum bisa diperiksa | tunggu kurir menaruh paketnya di meja RECEIVING DOCK |
| Progres 7 Hari tidak tersimpan | pastikan sudah masuk akun; tamu tidak bisa menyimpan. Jika muncul "Gagal menyimpan", coba lagi sebentar lagi |
| Tidak bisa menelepon lewat Hubungi Unit | tunggu jeda 75 detik setelah panggilan sebelumnya |
