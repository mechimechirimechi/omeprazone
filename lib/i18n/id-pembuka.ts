/**
 * Potongan teks Bahasa Indonesia khusus layar pembuka & penjaga orientasi agar bundel JS awal
 * tidak memuat seluruh kamus gameplay (`id.ts`, ~59 KB) sebelum pemain masuk ke lobi (D-40).
 * Diimpor ulang oleh `lib/i18n/id.ts` sehingga seluruh teks pemain tetap bersumber satu.
 */
export const pembukaOrientation = {
  title: "Putar ponsel ke mode landscape",
  description:
    "Area farmasi dan panel HUD dirancang melebar agar rak obat serta antrean pasien nyaman disentuh.",
  continueAnyway: "Tetap lanjutkan",
} as const;

export const pembukaLoading = {
  loadingAssets: "Memuat aset... {percent}%",
  preparingShift: "Menyiapkan shift...",
  memuatGame: "Memuat game...",
  readyButton: "SAYA SUDAH SIAP!",
  pressEnterHint: "Tekan ENTER / SPASI atau klik tombol untuk masuk",
  nextTipButton: "Tip Berikutnya",
  castStripLabel: "Tim Klinis & Pasien Hari Ini",
  stageReadyTag: "INSTALASI SIAP · 08:00",
  tipsLabel: "Tips Farmasi Klinis",
  tips: [
    "Waspadai obat LASA (Look-Alike Sound-Alike) seperti Amlodipine 5mg vs Amiloride 5mg atau Losec vs Lasix sebelum dispensing.",
    "Terapkan prinsip FEFO (First Expired, First Out) pada drug storage: keluarkan batch terdekat yang masih valid, jangan pernah serahkan expired drug.",
    "Sediaan Cold Chain seperti Insulin Glargine wajib disimpan pada suhu 2–8°C dan tidak boleh dikirim melalui paket reguler.",
    "Saat counseling pasien pengguna Budesonide MDI (corticosteroid inhaler), ingatkan kumur air bersih setelah inhalasi untuk mencegah oral candidiasis.",
  ],
} as const;

export const pembukaMenuControl = {
  fullscreenAria: "Layar Penuh",
  muteAria: "Suara (M)",
  susiName: "Doc Susi",
  menuUtamaAria: "Menu Utama",
} as const;

export const pembukaRoleDefaultTasks = {
  kasir: "Menunggu pasien Outpatient berikutnya tiba di loket...",
  gudang: "Menunggu kiriman stok atau permintaan indent unit...",
  rawat_inap: "Memantau permintaan Inpatient Ward dari perawat & dokter...",
  vas: "Memantau antrean mobil Drive-Thru dan meja Mail Rx...",
  packing: "Siapkan PPE lalu kemas sediaan obat sesuai kuota resep...",
} as const;

export function formatPembuka(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`,
  );
}

/** Tirai transisi antar layar (mis. akhir tutorial ke pemilihan shift). */
export const pembukaTransisi = {
  tutorialSelesai: "Tutorial selesai!",
  tutorialDilewati: "Tutorial dilewati",
  menyiapkanShift: "Menyiapkan pilihan shift...",
} as const;
