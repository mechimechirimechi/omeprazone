# Backlog (di luar cakupan audit)

- Pool objek untuk daftar `drawables` per frame di `engine.ts` (alokasi kecil per frame; belum terlihat sebagai masalah).
- Animasi sprite khusus Lab Racik (tangan mengaduk, botol terisi) di kanvas; saat ini mini-game memakai panel pixel UI dan stasiun memakai sprite rak + meja klinis yang sudah ada.
- Resep tambahan dan tingkat kesulitan berbeda per peran Packing (mis. racikan grosir).
- Validasi skor di server dengan simulasi ulang atau log aksi shift (pencegahan kecurangan klien sepenuhnya; saat ini token shift + batas kewajaran).
- Hapus akun sendiri dari panel Akun (butuh keputusan pemilik soal skor yang sudah tercatat).
- Mode admin lanjutan: ganti nama akun yang tidak pantas, reset password oleh admin, ekspor CSV, notifikasi aksi admin. Sengaja tidak dibuat di Fase G (D-24).
- Aset UI 9-slice PNG lama (`public/assets/ui/btn-*`, `panel-*`) tidak dipakai lagi sejak gaya jendela CSS; bisa dihapus setelah gaya baru disetujui.
- Semua peta terhubung menjadi satu dunia (berjalan dari Kasir ke Gudang, Rawat Inap, dst.) dengan lorong antarruangan. Butuh keputusan pemilik karena mengubah alur shift per unit, skor, dan tutorial (D-25).
- Lampu dinamis per sumber (lampu meja, layar komputer) dan siklus siang–sore lewat jam shift; saat ini pencahayaan statis per ruangan (D-25).
