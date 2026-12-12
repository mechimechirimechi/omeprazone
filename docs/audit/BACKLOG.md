# Backlog (di luar cakupan audit)

- Pool objek untuk daftar `drawables` per frame di `engine.ts` (alokasi kecil per frame; belum terlihat sebagai masalah).
- Konversi aset ke WebP lossless bila suatu saat ukuran aset bertambah besar (saat ini hemat < 1 %).
- Animasi sprite khusus Lab Racik (tangan mengaduk, botol terisi) di kanvas; saat ini mini-game memakai panel pixel UI dan stasiun memakai sprite rak + meja klinis yang sudah ada.
- Resep tambahan dan tingkat kesulitan berbeda per peran Packing (mis. racikan grosir).
- Validasi skor di server dengan simulasi ulang atau log aksi shift (pencegahan kecurangan klien sepenuhnya; saat ini token shift + batas kewajaran).
- Hapus akun sendiri dari panel Akun (butuh keputusan pemilik soal skor yang sudah tercatat).
