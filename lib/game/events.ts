import { EVENT_BALANCE, type StaffCharacterId } from "./balance";
import type { ShiftStats } from "./stats";

export interface RandomEventChoice {
  id: string;
  label: string;
  outcomeToast: string;
  delta: Partial<ShiftStats>;
}

export interface RandomGameEvent {
  id: string;
  badge: string;
  title: string;
  description: string;
  choices: readonly RandomEventChoice[];
  /** Datang lewat telepon: telepon berdering dulu dan pilihan muncul setelah diangkat. */
  viaTelepon?: boolean;
}

const D = EVENT_BALANCE.deltas;

/** Siapa yang muncul bicara di cutscene event ("pasien" = salah satu pasien bernama). */
export type PembicaraEvent = StaffCharacterId | "pasien";

export const PEMBICARA_EVENT: Readonly<Record<string, PembicaraEvent>> = {
  angry_patient: "pasien",
  stock_out_front: "ezra",
  doctor_stat_order: "don",
  phone_ringing_ward: "sooda",
  slow_his_computer: "towa",
  lasa_shelf_mixup: "towa",
  colleague_needs_help: "ciel",
  micro_break_offer: "sooda",
  cold_chain_alarm: "ciel",
  incomplete_rx_signature: "pasien",
  // Disuarakan Edmin (rekan kerja Ezra) lewat telepon; potretnya diatur di potret.ts
  kurir_kiriman_menumpuk: "ezra",
  // Event khusus kampanye 7 hari
  kampanye_sambutan: "don",
  kampanye_kiriman_distributor: "ezra",
  kampanye_inspeksi_mutu: "towa",
  kampanye_listrik_padam: "ciel",
  kampanye_rombongan_kontrol: "towa",
  kampanye_rekan_izin: "sooda",
  kampanye_klb_diare: "don",
};

/**
 * 10 Event Acak Farmasi Rumah Sakit (melebihi syarat minimal 8 event).
 * Seluruh besaran efek stat diambil dari `EVENT_BALANCE.deltas` di `balance.ts`.
 */
export const RANDOM_EVENTS: readonly RandomGameEvent[] = [
  {
    id: "angry_patient",
    badge: "QUEUE ALERT",
    title: "Pasien Mengeluh Antrean Lama",
    description:
      "Seorang pasien Outpatient mengetuk kaca loket karena waktu tunggu melebihi ekspektasi sementara antrean mulai padat.",
    choices: [
      {
        id: "calm_empathy",
        label: "Sapa sopan, jelaskan estimasi dispensing, & tenangkan pasien",
        outcomeToast: "Pasien lebih tenang melihat komunikasi yang empatik.",
        delta: {
          stamina: D.smallCost,
          moral: D.smallGain,
          kacau: D.chaosReliefMedium,
        },
      },
      {
        id: "call_colleague",
        label: "Minta bantuan rekan kerja membuka jalur verifikasi tambahan",
        outcomeToast: "Rekan membantu mengurai antrean loket.",
        delta: {
          tenaga: D.smallCost,
          uang: D.moneySmall,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "ignore_focus",
        label: "Tetap diam dan fokus menyelesaikan Rx di meja saja",
        outcomeToast: "Pasien makin menggerutu di ruang tunggu.",
        delta: {
          moral: D.mediumCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
  {
    id: "stock_out_front",
    badge: "BUFFER STOCK",
    title: "Stok Amlodipine 5mg di Rak Depan Kosong",
    description:
      "Kotak terakhir di Drug Shelf depan habis saat jam sibuk, padahal masih ada karton cadangan di sub-storage belakang.",
    choices: [
      {
        id: "refill_back",
        label: "Ambil karton cadangan segera & cek tanggal FEFO",
        outcomeToast: "Rak depan terisi kembali sesuai urutan FEFO!",
        delta: {
          tenaga: D.mediumCost,
          stamina: D.mediumCost,
          moral: D.smallGain,
          uang: D.moneySmall,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "call_prescriber",
        label: "Telepon dokter penulis Rx untuk konfirmasi ketersediaan sediaan",
        outcomeToast: "Dokter mengapresiasi konfirmasi stok yang cepat.",
        delta: {
          stamina: D.smallCost,
          moral: D.smallGain,
        },
      },
      {
        id: "delay_patient",
        label: "Minta pasien menunggu tanpa kepastian sampai shift sore",
        outcomeToast: "Antrean tersendat akibat stok belum diisi.",
        delta: {
          moral: D.smallCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
  {
    id: "doctor_stat_order",
    badge: "STAT ORDER",
    title: "Dokter IGD Meminta Ceftriaxone 1g STAT!",
    description:
      "Perawat IGD datang membawa slip STAT Order yang membutuhkan verifikasi alergi beta-lactam dan penyerahan segera.",
    choices: [
      {
        id: "prioritize_stat",
        label: "Verifikasi beta-lactam allergy & siapkan STAT Order sekarang",
        outcomeToast: "STAT Order IGD terkirim cepat dan aman!",
        delta: {
          tenaga: D.smallCost,
          stamina: D.mediumCost,
          moral: D.mediumGain,
          uang: D.moneyMedium,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "delegate_check",
        label: "Siapkan vial sambil minta rekan double-check dosis",
        outcomeToast: "Double-check selesai, obat dikirim ke IGD.",
        delta: {
          stamina: D.smallCost,
          moral: D.smallGain,
          uang: D.moneySmall,
        },
      },
      {
        id: "postpone_stat",
        label: "Tumpuk di baki reguler bersama resep rawat jalan",
        outcomeToast: "IGD menelepon ulang karena STAT Order terlambat!",
        delta: {
          moral: D.largeCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
  {
    id: "phone_ringing_ward",
    viaTelepon: true,
    badge: "CLINICAL CALL",
    title: "Telepon Klinis dari Inpatient Ward Berdering",
    description:
      "Kepala ruang bangsal menanyakan kompatibilitas penyimpanan Insulin Glargine Pen yang baru dibuka.",
    choices: [
      {
        id: "answer_accurately",
        label: "Angkat & jelaskan panduan Cold Chain serta masa simpan in-use",
        outcomeToast: "Informasi drug information tercatat jelas oleh perawat.",
        delta: {
          stamina: D.smallCost,
          moral: D.mediumGain,
          uang: D.moneySmall,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "promise_callback",
        label: "Catat nomor ekstensi & hubungi balik 5 menit lagi",
        outcomeToast: "Perawat bersedia menunggu callback singkat.",
        delta: {
          kacau: D.chaosSpikeSmall,
        },
      },
      {
        id: "let_ring",
        label: "Biarkan telepon terus berdering sampai berhenti",
        outcomeToast: "Dering telepon menambah ketegangan ruangan.",
        delta: {
          moral: D.mediumCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
  {
    id: "slow_his_computer",
    badge: "E-PRESCRIBING",
    title: "Komputer Sistem E-Prescribing Melambat",
    description:
      "Layar Hospital Information System membeku saat mencetak etiket dosis pasien.",
    choices: [
      {
        id: "manual_double_verify",
        label: "Tulis etiket standar terverifikasi ganda sambil menunggu sinkronisasi",
        outcomeToast: "Pelayanan tetap berjalan tanpa mengorbankan akurasi label.",
        delta: {
          tenaga: D.smallCost,
          stamina: D.mediumCost,
          moral: D.smallGain,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "reboot_terminal",
        label: "Restart terminal & umumkan penundaan singkat ke ruang tunggu",
        outcomeToast: "Sistem pulih, sebagian pasien maklum.",
        delta: {
          stamina: D.smallCost,
          kacau: D.chaosSpikeSmall,
        },
      },
    ],
  },
  {
    id: "lasa_shelf_mixup",
    badge: "LASA SAFETY",
    title: "Kotak Obat LASA Tertukar Posisi di Rak",
    description:
      "Kamu melihat kotak Cetirizine 10mg terselip tepat di barisan Sertraline 50mg tanpa pembatas Tall Man Lettering.",
    choices: [
      {
        id: "reorganize_lasa",
        label: "Pisahkan segera & pasang stiker peringatan LASA",
        outcomeToast: "Risiko medication error berhasil dicegah!",
        delta: {
          stamina: D.mediumCost,
          moral: D.mediumGain,
          kacau: D.chaosReliefMedium,
        },
      },
      {
        id: "mental_note",
        label: "Ingat-ingat saja dalam hati dan rapikan nanti sore",
        outcomeToast: "Rak masih rawan memicu salah ambil obat.",
        delta: {
          moral: D.smallCost,
          kacau: D.chaosSpikeSmall,
        },
      },
    ],
  },
  {
    id: "colleague_needs_help",
    badge: "TEAMWORK",
    title: "Rekan Meminta Independent Double-Check",
    description:
      "Rekan di meja sebelah meminta verifikasi cepat perhitungan Unit Dose untuk pasien lansia dengan gangguan fungsi ginjal.",
    choices: [
      {
        id: "assist_check",
        label: "Bantu lakukan double-check Rx dan dosis bersama",
        outcomeToast: "Potensi overdosis tertangkap sebelum obat dikemas!",
        delta: {
          tenaga: D.smallCost,
          stamina: D.smallCost,
          moral: D.mediumGain,
          uang: D.moneySmall,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "decline_politely",
        label: "Minta ia menunggu karena antrean loketmu sedang penuh",
        outcomeToast: "Rekan mencari apoteker lain untuk verifikasi.",
        delta: {
          moral: D.smallCost,
        },
      },
    ],
  },
  {
    id: "micro_break_offer",
    badge: "STAFF WELLNESS",
    title: "Kesempatan Minum Air & Peregangan Singkat",
    description:
      "Ada jeda beberapa detik di sela pergantian nomor antrean dan rekan menawarkan teh hangat di Pantri.",
    choices: [
      {
        id: "take_tea",
        label: "Minum teh hangat & tarik napas 1 menit",
        outcomeToast: "Tubuh terasa lebih segar untuk melanjutkan shift!",
        delta: {
          tenaga: D.largeGain,
          stamina: D.mediumGain,
          moral: D.smallGain,
        },
      },
      {
        id: "keep_working",
        label: "Lewati istirahat untuk membereskan meja kerja",
        outcomeToast: "Meja rapi, meski tenaga sedikit terkuras.",
        delta: {
          tenaga: D.smallCost,
          kacau: D.chaosReliefSmall,
        },
      },
    ],
  },
  {
    id: "cold_chain_alarm",
    badge: "COLD CHAIN 2-8°C",
    title: "Alarm Suhu Kulkas Vaksin & Insulin Berbunyi",
    description:
      "Indikator digital kulkas Cold Chain naik ke 8,4°C karena pintu kurang rapat seusai pengambilan stok.",
    choices: [
      {
        id: "seal_and_log",
        label: "Rapatkan pintu, cek grafik temperature logger, & catat tindakan",
        outcomeToast: "Suhu kembali stabil di 4,2°C — sediaan Cold Chain aman!",
        delta: {
          stamina: D.smallCost,
          moral: D.mediumGain,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "mute_alarm_only",
        label: "Matikan bunyi buzzer saja tanpa memeriksa pintu kulkas",
        outcomeToast: "Suhu kulkas masih berfluktuasi dan memicu kekhawatiran!",
        delta: {
          moral: D.mediumCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
  {
    id: "incomplete_rx_signature",
    badge: "RX SCREENING",
    title: "Resep Tanpa Paraf Dokter & Berat Badan Anak",
    description:
      "Sebuah lembar Prescription (Rx) masuk tanpa paraf dokter penulis dan kolom berat badan kosong.",
    choices: [
      {
        id: "intervene_doctor",
        label: "Lakukan clinical intervention ke poli untuk melengkapi Rx",
        outcomeToast: "Dokter melengkapi data & berterima kasih atas ketelitianmu!",
        delta: {
          stamina: D.smallCost,
          moral: D.mediumGain,
          uang: D.moneySmall,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "guess_and_dispense",
        label: "Kira-kira sendiri supaya antrean cepat bergerak",
        outcomeToast: "Tindakan berisiko! Supervisor menegur pelanggaran SOP.",
        delta: {
          moral: D.largeCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
  {
    id: "kurir_kiriman_menumpuk",
    badge: "KURIR",
    title: "Kardus Kiriman Menumpuk",
    description:
      "Edmin, kurir rekan Ezra, menghela napas di telepon: \"Kardus kiriman untuk Gudang menumpuk di jalur antar ruangan. Bisa dibantu cek penerimaannya sekarang?\"",
    viaTelepon: true,
    choices: [
      {
        id: "terima_sekarang",
        label: "Cek dan tanda terima kirimannya sekarang",
        outcomeToast: "Edmin lega, kiriman langsung tercatat di stok.",
        delta: {
          stamina: D.smallCost,
          moral: D.smallGain,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "minta_tata_dulu",
        label: "Minta Edmin menata kardus di RECEIVING DOCK dulu",
        outcomeToast: "Kardus tertata rapi, pencatatan stok menyusul.",
        delta: {
          tenaga: D.smallCost,
          kacau: D.chaosReliefSmall,
        },
      },
      {
        id: "tunda_kiriman",
        label: "Tunda dulu, fokus ke antrean",
        outcomeToast: "Kardus makin menumpuk dan Edmin harus kembali lagi nanti.",
        delta: {
          moral: D.mediumCost,
          kacau: D.chaosSpikeMedium,
        },
      },
    ],
  },
];

/**
 * Event khusus kampanye "7 Hari di Apotek": satu per hari, pasti terjadi pada jam yang
 * ditentukan `KAMPANYE_BALANCE.perHari[n].jamEventKhusus`. Tidak masuk kolam event acak.
 */
export const EVENT_KAMPANYE: readonly RandomGameEvent[] = [
  {
    id: "kampanye_sambutan",
    badge: "HARI 1",
    title: "Sambutan Hari Pertama",
    description:
      "Doc Don, dokter senior rumah sakit, mampir ke unitmu di hari pertama. Ia ingin memastikan kamu tahu alur kerja dan siapa yang bisa dihubungi lewat HP kalau butuh bantuan.",
    choices: [
      {
        id: "dengarkan_arahan",
        label: "Dengarkan arahan singkat dan catat nomor unit penting",
        outcomeToast: "Kamu jadi tahu siapa yang bisa dihubungi. Semangat bertambah!",
        delta: { moral: D.mediumGain, stamina: D.smallCost },
      },
      {
        id: "keliling_kenalan",
        label: "Minta diantar berkenalan dengan rekan di unit lain",
        outcomeToast: "Rekan-rekan menyambut hangat. Suasana kerja lebih tenang.",
        delta: { tenaga: D.smallCost, moral: D.smallGain, kacau: D.chaosReliefSmall },
      },
      {
        id: "langsung_kerja",
        label: "Bilang sudah siap dan langsung kembali melayani",
        outcomeToast: "Doc Don mengangguk, tapi kamu belum hafal alurnya.",
        delta: { uang: D.moneySmall, kacau: D.chaosSpikeSmall },
      },
    ],
  },
  {
    id: "kampanye_kiriman_distributor",
    badge: "HARI 2",
    title: "Kiriman Distributor Datang",
    description:
      "Kurir Ezra mengabarkan truk distributor obat sudah di depan. Barang harus dicocokkan dengan faktur, dicek tanggal kedaluwarsa, dan obat rantai dingin segera masuk kulkas.",
    choices: [
      {
        id: "cek_faktur_suhu",
        label: "Cocokkan faktur, cek ED, dan dahulukan obat rantai dingin",
        outcomeToast: "Semua barang tercatat rapi dan obat dingin aman di kulkas.",
        delta: { stamina: D.mediumCost, moral: D.smallGain, kacau: D.chaosReliefMedium },
      },
      {
        id: "titip_ezra",
        label: "Minta Ezra menurunkan barang, kamu cek fakturnya nanti",
        outcomeToast: "Barang turun cepat, tapi pemeriksaan tertunda.",
        delta: { tenaga: D.smallCost, kacau: D.chaosSpikeSmall },
      },
      {
        id: "tanda_tangan_saja",
        label: "Tanda tangan terima tanpa memeriksa supaya cepat",
        outcomeToast: "Ternyata ada dus yang kurang. Atasan menegur.",
        delta: { moral: D.largeCost, kacau: D.chaosSpikeMedium },
      },
    ],
  },
  {
    id: "kampanye_inspeksi_mutu",
    badge: "HARI 3",
    title: "Inspeksi Mutu Mendadak",
    description:
      "Tim mutu rumah sakit datang tanpa pemberitahuan. Mereka memeriksa penandaan obat LASA, kartu stok, dan kelengkapan resep.",
    choices: [
      {
        id: "dampingi_tim",
        label: "Dampingi tim dan tunjukkan penandaan LASA serta kartu stok",
        outcomeToast: "Tim mutu puas. Unitmu dapat catatan baik!",
        delta: { stamina: D.mediumCost, moral: D.largeGain, uang: D.moneySmall },
      },
      {
        id: "minta_towa",
        label: "Minta Doc Towa yang mendampingi, kamu tetap di loket",
        outcomeToast: "Inspeksi berjalan, antrean tetap bergerak.",
        delta: { tenaga: D.smallCost, kacau: D.chaosReliefSmall },
      },
      {
        id: "rapikan_buru_buru",
        label: "Rapikan rak terburu-buru sebelum mereka sampai",
        outcomeToast: "Dua kotak LASA tertukar tempat. Tim mutu mencatat temuan.",
        delta: { moral: D.mediumCost, kacau: D.chaosSpikeMedium },
      },
    ],
  },
  {
    id: "kampanye_listrik_padam",
    badge: "HARI 4",
    title: "Listrik Padam Sebagian",
    description:
      "Listrik di sayap farmasi padam. Genset menyala, tapi komputer sempat mati dan Suster Ciel khawatir suhu kulkas obat naik.",
    choices: [
      {
        id: "cek_kulkas_catat_manual",
        label: "Cek termometer kulkas dan catat resep manual sementara",
        outcomeToast: "Suhu kulkas aman dan pelayanan tetap jalan dengan catatan manual.",
        delta: { stamina: D.mediumCost, moral: D.smallGain, kacau: D.chaosReliefMedium },
      },
      {
        id: "lapor_teknisi",
        label: "Telepon teknisi lalu tunggu listrik pulih",
        outcomeToast: "Teknisi datang, tapi antrean sempat menumpuk.",
        delta: { tenaga: D.smallCost, kacau: D.chaosSpikeSmall },
      },
      {
        id: "tutup_loket",
        label: "Tutup loket sampai komputer menyala lagi",
        outcomeToast: "Pasien kecewa menunggu tanpa kepastian.",
        delta: { moral: D.mediumCost, kacau: D.chaosSpikeMedium },
      },
    ],
  },
  {
    id: "kampanye_rombongan_kontrol",
    badge: "HARI 5",
    title: "Rombongan Pasien Kontrol Rutin",
    description:
      "Jumat pagi, puluhan pasien penyakit kronis datang bersamaan untuk mengambil obat bulanan sebelum akhir pekan. Ruang tunggu langsung penuh.",
    choices: [
      {
        id: "nomor_antrean",
        label: "Bagikan nomor antrean dan dahulukan resep yang sudah siap",
        outcomeToast: "Antrean lebih tertib. Pasien mau menunggu dengan sabar.",
        delta: { stamina: D.mediumCost, moral: D.smallGain, kacau: D.chaosReliefMedium },
      },
      {
        id: "buka_loket_dua",
        label: "Minta Doc Towa membuka loket kedua",
        outcomeToast: "Loket kedua membantu, tapi kamu kehilangan rekan di belakang.",
        delta: { tenaga: D.smallCost, uang: D.moneySmall, kacau: D.chaosReliefSmall },
      },
      {
        id: "layani_seadanya",
        label: "Layani secepatnya tanpa menjelaskan aturan pakai",
        outcomeToast: "Beberapa pasien kembali bertanya. Antrean justru makin panjang.",
        delta: { moral: D.mediumCost, kacau: D.chaosSpikeMedium },
      },
    ],
  },
  {
    id: "kampanye_rekan_izin",
    badge: "HARI 6",
    title: "Rekan Izin Sakit",
    description:
      "Suster Sooda mengabarkan satu apoteker shift hari ini izin sakit. Kamu harus membagi tenaga untuk dua pekerjaan sampai sore.",
    choices: [
      {
        id: "atur_prioritas",
        label: "Susun prioritas tugas dan minta bantuan unit lain lewat HP bila perlu",
        outcomeToast: "Rencana kerja jelas. Kamu siap menghadapi hari padat.",
        delta: { stamina: D.smallCost, moral: D.smallGain, kacau: D.chaosReliefSmall },
      },
      {
        id: "kerjakan_sendiri",
        label: "Kerjakan semuanya sendiri tanpa istirahat",
        outcomeToast: "Semua tertangani, tapi tenagamu terkuras.",
        delta: { tenaga: D.largeCost, uang: D.moneyMedium },
      },
      {
        id: "tunda_semua",
        label: "Tunda pekerjaan rekan sampai besok",
        outcomeToast: "Pekerjaan menumpuk dan unit lain mulai mengeluh.",
        delta: { moral: D.smallCost, kacau: D.chaosSpikeMedium },
      },
    ],
  },
  {
    id: "kampanye_klb_diare",
    badge: "HARI 7",
    title: "Kejadian Luar Biasa Diare",
    description:
      "Puluhan siswa sekolah dekat rumah sakit dirawat karena diare. Doc Don meminta farmasi menyiapkan oralit dan zinc dalam jumlah besar secepatnya.",
    choices: [
      {
        id: "siapkan_paket",
        label: "Siapkan paket oralit dan zinc per pasien beserta etiket",
        outcomeToast: "Paket siap tepat waktu. Tim medis berterima kasih!",
        delta: { stamina: D.largeCost, moral: D.largeGain, kacau: D.chaosReliefMedium },
      },
      {
        id: "minta_stok_gudang",
        label: "Hubungi gudang untuk menambah stok lebih dulu",
        outcomeToast: "Stok tercukupi, tapi penyiapan sedikit terlambat.",
        delta: { tenaga: D.mediumCost, uang: D.moneySmall, kacau: D.chaosReliefSmall },
      },
      {
        id: "layani_biasa",
        label: "Layani resep seperti biasa sesuai urutan antrean",
        outcomeToast: "Bangsal kewalahan menunggu obat. Situasi makin kacau.",
        delta: { moral: D.largeCost, kacau: D.chaosSpikeMedium },
      },
    ],
  },
];

export function cariEventKampanye(id: string): RandomGameEvent | null {
  return EVENT_KAMPANYE.find((e) => e.id === id) ?? null;
}

/**
 * Pilih event acak berikutnya (tidak mengulang event terakhir).
 * Kampanye: event yang ada di `tema` diberi bobot `bobotTema` (event lain berbobot 1).
 */
export function pickNextRandomEvent(
  lastEventId: string | null,
  rng: () => number = Math.random,
  tema?: { ids: readonly string[]; bobot: number },
): RandomGameEvent {
  const pool = RANDOM_EVENTS.filter((ev) => ev.id !== lastEventId);
  const source = pool.length > 0 ? pool : RANDOM_EVENTS;
  if (!tema || tema.ids.length === 0 || tema.bobot <= 1) {
    const idx = Math.floor(rng() * source.length);
    return source[idx] ?? RANDOM_EVENTS[0]!;
  }
  const bobot = (ev: RandomGameEvent) => (tema.ids.includes(ev.id) ? tema.bobot : 1);
  const total = source.reduce((a, ev) => a + bobot(ev), 0);
  let r = rng() * total;
  for (const ev of source) {
    r -= bobot(ev);
    if (r < 0) return ev;
  }
  return source[source.length - 1] ?? RANDOM_EVENTS[0]!;
}
