import {
  pembukaLoading,
  pembukaMenuControl,
  pembukaOrientation,
  pembukaRoleDefaultTasks,
  pembukaTransisi,
} from "./id-pembuka";

export const idDictionary = {
  common: {
    educationalDisclaimer:
      "Untuk tujuan edukasi & simulasi — bukan clinical guideline atau medical advice.",
    close: "Tutup",
    back: "Kembali",
    next: "Selanjutnya",
    save: "Simpan",
    cancel: "Batal",
    confirm: "Konfirmasi",
    noneYet: "belum ada",
    minutesShort: "mnt",
    secondsShort: "dtk",
  },
  orientation: pembukaOrientation,
  transisi: pembukaTransisi,
  loading: {
    loadingAssets: pembukaLoading.loadingAssets,
    preparingShift: pembukaLoading.preparingShift,
    readyButton: pembukaLoading.readyButton,
    pressEnterHint: pembukaLoading.pressEnterHint,
    nextTipButton: pembukaLoading.nextTipButton,
    castStripLabel: pembukaLoading.castStripLabel,
    stageReadyTag: pembukaLoading.stageReadyTag,
    tipsLabel: pembukaLoading.tipsLabel,
    tips: [...pembukaLoading.tips],
  },
  menu: {
    startPlay: "MULAI MAIN",
    howToPlay: "Cara Main",
    leaderboard: "Papan Peringkat",
    badges: "Lencana",
    settings: "Pengaturan",
    bestScorePrefix: "Skor Terbaik",
    pharmacistBadge: "Clinical Pharmacist",
    patientsPreviewLabel: "Pasien Rumah Sakit",
    shiftScheduleTag: "SHIFT 08:00–17:00",
    totalBestLabel: "Total Skor",
    unitsClearedLabel: "Unit Tuntas",
    badgesProgressLabel: "Lencana",
    fullscreenAria: pembukaMenuControl.fullscreenAria,
    muteAria: pembukaMenuControl.muteAria,
    activePharmacistHeader: "Apoteker Penanggung Jawab",
    hospitalRosterHeader: "Tim Medis & Staf Farmasi",
    departmentsBoardHeader: "Papan 5 Unit Instalasi Farmasi",
    selectedUnitChip: "Unit Aktif: {unit}",
    unitClearedTag: "TUNTAS",
    tutorialNewTag: "PANDUAN AWAL",
    tutorialDoneTag: "SELESAI",
    sudahPunyaAkun: "Sudah punya akun? Masuk",
    loadGame: "Lanjutkan Game",
    loadGameHari: "Hari {n} dari 7",
    loadGameTamat: "Kampanye tamat",
    memuatSimpanan: "Memuat simpanan…",
    belumAdaSimpanan: "Belum ada simpanan",
    newGame: "Game Baru",
    konfirmasiGameBaru: "Simpanan Hari {n} diganti begitu kampanye baru dimulai. Lanjut?",
    yaGameBaru: "Ya, game baru",
    batalGameBaru: "Batal",
    liveWindowTag: "LOBI INSTALASI AKTIF",
    liveStageHint: "KLIK STAF DI BAWAH UNTUK SOROT DI RUANGAN",
    rosterQuotes: {
      susi: {
        name: "Doc Susi",
        role: "Clinical Pharmacist",
        line: "Cek ulang label LASA dan kekuatan sediaan sebelum diserahkan ke pasien.",
      },
      don: {
        name: "Doc Don",
        role: "Attending Physician",
        line: "STAT Order dari bangsal butuh respons sigap — pastikan Unit Dose akurat!",
      },
      towa: {
        name: "Doc Towa",
        role: "Medical Specialist",
        line: "Angkat Telepon Klinis segera bila ada konfirmasi Prescription (Rx) mendesak.",
      },
      ciel: {
        name: "Nurse Ciel",
        role: "Inpatient Nurse",
        line: "Ward Trolley bangsal siap memuat sediaan oral maupun Cold Chain pagi ini.",
      },
      sooda: {
        name: "Nurse Sooda",
        role: "Clinic Nurse",
        line: "Jaga Tenaga & Stamina tetap prima — mampir ke Pantri sebelum kelelahan.",
      },
      ezra: {
        name: "Ezra",
        role: "Pharmacy Courier",
        line: "Kiriman baru tiba di Receiving Dock! Keluarkan batch sesuai aturan FEFO.",
      },
    },
  },
  setup: {
    langkah: ["Nama", "Karakter", "Tempat Kerja", "Kesulitan"],
    langkahLabel: "Langkah {n} dari {total}",
    lanjut: "Lanjut",
    kembali: "Kembali",
    isiNamaJudul: "Siapa Namamu?",
    isiNamaHint: "Nama ini dipakai saat bertugas dan di papan skor. Wajib diisi.",
    namaLabel: "Nama pemain",
    namaPlaceholder: "1–20 karakter",
    namaKosong: "Isi namamu dulu (1–20 karakter).",
    namaMasuk: "Kamu sudah masuk sebagai {username}. Nama ini dipakai saat bertugas dan di papan skor.",
    buatAkunLabel: "Simpan juga sebagai akun dengan password",
    buatAkunHint:
      "Opsional. Tanpa password, nama hanya tersimpan di perangkat ini dan tidak dikirim ke server.",
    buatAkunCatatan:
      "Namamu menjadi username akun: 3–20 huruf kecil, angka, atau garis bawah (_).",
    pilihKarakterJudul: "Pilih Karakter",
    pilihKarakterHint: "Siapa apoteker yang bertugas hari ini?",
    jenisKelamin: { P: "Perempuan", L: "Laki-laki" },
    pilihTempatJudul: "Pilih Tempat Bekerja",
    pilihTempatHint:
      "Seragam mengikuti tempat kerja: jas putih di Kasir & Rawat Inap, seragam VAS di Gudang, Unit VAS, dan Ruang Packing.",
    seragam: { doc: "Jas putih", vas: "Seragam VAS" },
    pilihKesulitanJudul: "Pilih Tingkat Kesulitan",
    chooseRoleTitle: "Pilih Tempat Bekerja",
    difficultyLabel: "Tingkat Kesulitan",
    durationLabel: "Durasi Shift (08:00–17:00)",
    estimatedRealTime: "~{minutes} menit nyata",
    scoreMultiplier: "Skor ×{multiplier}",
    startShiftButton: "Mulai Shift",
    preparingSprites: "Menyiapkan sprite…",
    phaseNoticeKasir: "Mode Lengkap",
    phaseNoticeSimple: "Mode Ringkas Playable",
    ringkasanUnit: "Tempat",
    ringkasanKarakter: "Karakter",
    ringkasanEstimasi: "Estimasi",
    bersiapJudul: "Bersiap, {nama}!",
    bersiapSub: "Hari ini kamu bertugas di {unit}.",
    bersiapTugasJudul: "Tugasmu:",
    bersiapMemuat: "Menyiapkan ruangan…",
    bersiapSiap: "Siap bertugas!",
    tugasPeran: {
      kasir: [
        "Panggil pasien di loket dan baca resepnya",
        "Ambil obat yang tepat di rak, awas obat mirip (LASA)",
        "Serahkan obat dan jawab pertanyaan pasien",
      ],
      gudang: [
        "Terima kardus kiriman di Receiving Dock",
        "Pilih batch dengan kedaluwarsa terdekat (FEFO)",
        "Antar troli ke Unit Dispatch",
      ],
      rawat_inap: [
        "Terima order dari perawat dan dokter, dahulukan STAT Order",
        "Ambil obat Unit Dose di rak",
        "Susun obat ke Ward Trolley",
      ],
      vas: [
        "Siapkan obat untuk antrean Drive-Thru",
        "Cocokkan nama pasien di jendela Drive-Thru",
        "Kirim Mail Rx dan jaga obat Cold Chain",
      ],
      packing: [
        "Cuci tangan dan pakai PPE di Handwash Station",
        "Hitung tablet dengan tepat di Packing Table",
        "Kirim kemasan ke Ready Tray",
      ],
    },
  },
  characters: {
    susi: {
      name: "Doc Susi",
      title: "Clinical Pharmacist",
      bio: "Teliti melakukan Prescription (Rx) Screening, akurat dalam Medication Dispensing, dan ramah saat Patient Counseling.",
    },
    sensei: {
      name: "Doc Sensei",
      title: "Clinical Pharmacist",
      bio: "Tenang di jam sibuk, cekatan menyiapkan obat, dan sabar menjelaskan aturan pakai kepada pasien.",
    },
  },
  roles: {
    kasir: {
      name: "Kasir",
      badge: "Outpatient Dispensing",
      desc: "Layani antrean pasien, baca Prescription (Rx), ambil sediaan tepat di rak (awas LASA trap), serahkan obat, dan jawab Patient Counseling.",
      defaultTask: pembukaRoleDefaultTasks.kasir,
    },
    gudang: {
      name: "Gudang",
      badge: "Medical Store & FEFO",
      desc: "Terima kiriman kardus di Receiving Dock, pilih batch sesuai FEFO di Drug Shelf, dan antarkan troli ke Unit Dispatch.",
      defaultTask: pembukaRoleDefaultTasks.gudang,
    },
    rawat_inap: {
      name: "Rawat Inap",
      badge: "Inpatient & Unit Dose",
      desc: "Terima order perawat/dokter termasuk STAT Order, ambil obat Unit Dose di rak, dan susun ke Ward Trolley.",
      defaultTask: pembukaRoleDefaultTasks.rawat_inap,
    },
    vas: {
      name: "Unit VAS",
      badge: "Drive-Thru & Mail Rx",
      desc: "Siapkan obat, verifikasi nama pasien di jendela Drive-Thru, dan cegah pengiriman Cold Chain lewat pos reguler.",
      defaultTask: pembukaRoleDefaultTasks.vas,
    },
    packing: {
      name: "Ruang Packing",
      badge: "Pre-Packing & PPE",
      desc: "Kenakan PPE bersih di Handwash Station, ambil stok obat, hitung jumlah tablet secara tepat di Packing Table, dan kirim ke Ready Tray.",
      defaultTask: pembukaRoleDefaultTasks.packing,
    },
  },
  difficulties: {
    mudah: {
      name: "Mudah",
      desc: "Tempo pelayanan santai dengan penurunan tenaga lebih ringan.",
    },
    sedang: {
      name: "Sedang",
      desc: "Tempo standar rumah sakit dengan beban antrean seimbang.",
    },
    sulit: {
      name: "Sulit",
      desc: "Jam sibuk penuh tekanan, STAT Order dan interupsi datang bersamaan.",
    },
  },
  shiftLengths: {
    pendek: {
      name: "Pendek",
      desc: "Shift ringkas 08:00–17:00 untuk uji mekanik cepat.",
    },
    sedang: {
      name: "Sedang",
      desc: "Durasi menengah 08:00–17:00 yang seimbang.",
    },
    penuh: {
      name: "Penuh",
      desc: "Simulasi shift penuh 08:00–17:00.",
    },
  },
  hud: {
    currentTask: "TUGAS SAAT INI",
    tenaga: "TENAGA",
    stamina: "STAMINA",
    moral: "MORAL",
    uang: "UANG",
    kacau: "KACAU",
    servedShort: "Dilayani",
    mistakesShort: "Salah",
    queueShort: "Antrean",
    carryingPrefix: "Membawa",
    sessionMorning: "Sesi Pagi",
    sessionAfternoon: "Sesi Siang",
    sessionLate: "Sesi Sore",
    sessionClosing: "Hampir Tutup",
    shiftEndsAt: "Selesai 17:00",
    pause: "Jeda",
    fullscreenOn: "Layar Penuh",
    fullscreenOff: "Keluar Layar Penuh",
    resume: "Lanjutkan",
    pausedTitle: "Permainan Dijeda",
    pausedAutoHint:
      "Otomatis dijeda saat berpindah tab atau menekan tombol Jeda (Esc / P).",
    returnToMenu: "Keluar ke Menu",
    restartShift: "Ulangi Shift",
    changeRoleButton: "Ganti Unit / Pengaturan Shift",
    openHowToPlayButton: "Buku Cara Main (H)",
    openSettingsButton: "Pengaturan (Suara & Petunjuk)",
    interactKeyBadge: "[E]",
    muteToastOn: "Suara dibisukan (M)",
    muteToastOff: "Suara diaktifkan kembali (M)",
    modalKeyboardFooter:
      "Keyboard: 1–3 (1–9 di Rak) pilih langsung · Panah geser · Enter/Spasi konfirmasi · Esc tutup",
    controlsHint:
      "Klik/sentuh stasiun berkilau atau pasien untuk melayani (A*) · WASD juga didukung",
  },
  stations: {
    pantry: "PANTRI",
    shelf: "DRUG SHELF",
    counter1: "DISPENSING 1",
    counter2: "DISPENSING 2",
    screening: "RX SCREENING",
    fridge: "COLD CHAIN 2-8°C",
    phone: "TELEPON KLINIS",
    waiting: "RUANG TUNGGU",
    dock: "RECEIVING DOCK",
    bulk: "BULK STOCK",
    exitDoor: "UNIT DISPATCH",
    computer: "BUFFER STOCK PC",
    wardTrolley: "WARD TROLLEY",
    nurseDesk: "INPATIENT DESK",
    driveThru: "DRIVE-THRU",
    postDesk: "MAIL RX DESK",
    sinkPpe: "HANDWASH & PPE",
    packTable: "PACKING TABLE",
    readyTray: "READY TRAY",
    labRacik: "LAB RACIK",
    perpustakaan: "PERPUSTAKAAN",
    missingAssetPlaceholder: "ASET: {id}",
  },
  gameplay: {
    // Nama pasien mengikuti nama karakter sprite milik pemilik
    namaPasien: {
      kahoca: "Kahoca",
      rime: "Rime",
      kaf: "Kaf",
      koko: "Koko",
      sekai: "Sekai",
      haru: "Haru",
      miko: "Miko",
      riel: "Riel",
      rein: "Rein",
    },
    namaStaf: {
      don: "Doc Don",
      towa: "Doc Towa",
      ciel: "Suster Ciel",
      sooda: "Suster Sooda",
      ezra: "Kurir Ezra",
    },
    patientNames: [
      "Kahoca",
      "Rime",
      "Kaf",
      "Koko",
      "Sekai",
      "Haru",
      "Miko",
      "Riel",
      "Rein",
    ],
    wardNames: [
      "Inpatient Ward 2A (Internal Medicine)",
      "Inpatient Ward 3B (Cardiology)",
      "Pediatric Ward 1C",
      "ICU / Emergency STAT",
    ],
    courierBadge: "KIRIMAN!",
    unitNames: [
      "Outpatient Dispensary",
      "Inpatient Ward 2A",
      "Emergency Pharmacy",
      "Polyclinic Respiratory",
    ],
    // Teks tugas & toast Kasir
    taskClickCounterForRx:
      "Klik loket DISPENSING 1 atau pasien terdepan ({patient}) untuk membaca Prescription (Rx)",
    taskPickDrugShelf:
      "Ambil {drug} di DRUG SHELF (hati-hati jebakan obat LASA!)",
    taskPickDrugColdChain:
      "Ambil {drug} di kulkas COLD CHAIN 2-8°C (sediaan suhu dingin!)",
    taskDeliverToCounter:
      "Kembali ke DISPENSING 1 untuk menyerahkan {drug} kepada {patient}",
    taskAnswerCounseling:
      "Jawab pertanyaan Patient Counseling dari {patient} sebelum waktu habis!",
    toastNoPatientYet:
      "Belum ada pasien di loket — tunggu sebentar hingga pasien tiba.",
    toastNeedColdChain:
      "{drug} adalah sediaan Cold Chain! Ambil dari kulkas COLD CHAIN 2-8°C di kanan atas.",
    toastNeedRegularShelf:
      "{drug} disimpan pada suhu ruang! Ambil dari DRUG SHELF utama.",
    toastRxAccepted: "Rx {code} diterima — segera ambil {drug}.",
    toastDrugPicked: "{drug} berhasil diambil! Kembali ke loket untuk dispensing.",
    toastLasaTrapError:
      "JEBAKAN LASA! Kamu memilih {picked}, padahal Rx meminta {target}!",
    toastWrongDrugError:
      "Salah obat! {picked} tidak sesuai dengan Rx ({target}).",
    toastCounselingCorrect:
      "Patient Counseling tepat! {patient} sangat terbantu (+Moral, +Uang).",
    toastCounselingWrong:
      "Jawaban kurang tepat! Ingat: {correctHint}",
    toastCounselingTimeout:
      "Waktu habis! Pasien bingung karena tidak mendapat penjelasan tepat waktu.",
    toastPatientWalkout:
      "{patient} kecewa menunggu terlalu lama dan meninggalkan antrean!",
    toastPatientWalkoutKahoca:
      "{patient} pamit sambil tersenyum, \"Aku penasaran obatku, nanti aku balik lagi ya!\" Antrean terlalu lama.",
    toastLoket2Dibuka:
      "Antrean ramai: Doc Towa membuka loket DISPENSING 2 untuk membantu.",
    npcPotretTamu: "Pesan dari {nama} · rekan kerja Ezra",
    toastLoket2Selesai: "Doc Towa selesai melayani {patient} di loket 2.",
    badgeLoket2: "LOKET 2",
    toastNeedRxFirst:
      "Ambil Prescription (Rx) pasien di loket DISPENSING terlebih dahulu!",

    // Modal Prescription (Rx)
    rxModalBadge: "PRESCRIPTION (RX) SLIP",
    rxModalTitle: "Periksa Resep Pasien",
    rxPatientLabel: "Nama Pasien",
    rxDrugLabel: "Sediaan Obat & Kekuatan",
    rxClassLabel: "Golongan Terapi",
    rxDosageLabel: "Aturan Pakai (Signa)",
    rxStorageLabel: "Lokasi Penyimpanan",
    rxStorageCold: "COLD CHAIN 2-8°C (Kulkas Medis)",
    rxStorageShelf: "DRUG SHELF (Rak Suhu Ruang)",
    rxQueueWaiting: "{count} pasien sedang mengantre",
    rxAcceptButton: "Terima Rx & Ambil Obat",

    // Modal Rak Obat 3x3
    shelfModalBadge: "MEDICATION PICKING · WASPADA LASA",
    shelfModalColdBadge: "COLD CHAIN STORAGE (2–8°C)",
    shelfModalTitle: "Pilih Obat yang Tepat dari Rak",
    shelfTargetHint: "Resep meminta: {drug} ({dosage})",

    // Modal Counseling 3 Opsi
    counselingModalBadge: "PATIENT COUNSELING",
    counselingTimerLabel: "Sisa waktu: {seconds} dtk",

    // Modal Pantri
    pantryModalBadge: "RUANG ISTIRAHAT & PANTRI",
    pantryModalTitle: "Pulihkan Tenaga & Stamina",
    pantryModalDesc:
      "Jam shift tetap berjalan selama istirahat. Pilih durasi pemulihan sesuai kepadatan antrean:",
    pantryCooldownNotice:
      "Baru saja istirahat — tersedia lagi dalam {seconds} detik.",
    pantryQuickTitle: "Minum Teh / Kopi Hangat (+6 mnt game)",
    pantryQuickEffect: "+20 Tenaga · +18 Stamina · +2 Moral",
    pantryMealTitle: "Makan & Istirahat Duduk (+18 mnt game)",
    pantryMealEffect: "+42 Tenaga · +35 Stamina · +6 Moral",
    toastBantuanSetengahWaktu:
      "Waktu tinggal setengah! Ikuti jalur cahaya ke tujuan berikutnya.",
    bantuanAmbilDiSini: "Ambil di sini",
    bantuanAntarKeSini: "Antar ke sini",
    toastPantryRested: "Selesai istirahat di Pantri — Tenaga & Stamina pulih!",

    // Modal Random Event
    eventModalTimer: "Keputusan dalam {seconds} dtk",
    eventChoiceHint: "Pilih tanggapan: 1/2/3, panah + Enter, atau klik",
    toastEventTimeout: "Terlambat merespons situasi mendadak! Kacau meningkat.",
    npcDatang: "{nama} menghampirimu",
    npcKeluhanPasien: "{nama} datang menyampaikan keluhan pasien",
    npcTitipPesan: "{nama} membawa pesan dari {asal}",
    npcTitipPesanSibuk: "{nama} membawa pesan dari {asal} yang sedang {aktivitas}",
    npcTelepon: "Telepon dari {nama} · {unit}",
    aktivitasStaf: {
      melayani: "melayani pasien",
      stok: "mengambil stok",
      catat: "mencatat",
      antar: "mengantar paket",
    },

    // Fase 3: Gudang, Rawat Inap, VAS, Packing
    toastNoActiveOrderYet:
      "Belum ada permintaan aktif — tunggu sebentar hingga order berikutnya masuk.",
    toastOrderExpired:
      "Permintaan {code} ({target}) terlambat diproses dan memicu komplain unit!",
    toastOrderExpiredKahoca:
      "Permintaan {code} untuk {target} terlambat diproses. {target} riang bertanya kapan siap, tapi unit tetap mencatat keterlambatannya.",
    gudangTaskReceiveDock:
      "Kurir Ezra tiba! Periksa kiriman kardus obat di RECEIVING DOCK ({code})",
    gudangTaskPickFefo:
      "Pilih batch valid sesuai FEFO di {storage} untuk {unit} ({drug})",
    gudangTaskDeliverExit:
      "Dorong troli indent {code} ({drug}) ke pintu UNIT DISPATCH",
    gudangTaskTungguKurir:
      "Kurir sedang membawa kiriman {code} dari Unit VAS ke RECEIVING DOCK. Tunggu sebentar.",
    gudangTaskKirimanTiba:
      "Kiriman sudah ditaruh kurir di RECEIVING DOCK. Periksa kardus obatnya ({code})",
    gudangToastKirimanBelumTiba:
      "Kiriman belum sampai di RECEIVING DOCK. Kurir masih dalam perjalanan dari Unit VAS.",
    gudangToastDockReceived:
      "Kiriman stok diterima di Receiving Dock! Lanjut pilih batch FEFO di rak penyimpanan.",
    gudangToastComputerStatus:
      "Buffer Stock PC: {count} indent aktif — prioritas saat ini {code} ({drug}) untuk {unit}.",
    gudangFefoBadge: "MEDICAL STORE · PRINSIP FEFO",
    gudangFefoTitle: "Pilih Batch Obat untuk Indent {unit}",
    gudangFefoHint:
      "Pilih batch yang BELUM EXPIRED dengan tanggal kedaluwarsa PALING DEKAT (First Expired, First Out).",
    gudangErrorExpired:
      "BAHAYA! Batch {batch} sudah EXPIRED! Jangan pernah keluarkan obat kedaluwarsa.",
    gudangErrorNotEarliest:
      "Kurang tepat! Ada batch aktif lain yang masa kedaluwarsanya lebih dekat (aturan FEFO).",
    gudangToastDispatched:
      "Troli indent {code} berhasil dikirim tepat FEFO! (+Uang, -Kacau)",

    inpatientTaskCheckOrder:
      "Ambil slip order dari perawat/dokter di {station} ({ward})",
    inpatientTaskPhoneConsult:
      "Jawab konsultasi dosis telepon dari {ward} di TELEPON KLINIS ({code})!",
    inpatientTaskPickDrug:
      "Ambil sediaan Unit Dose {drug} di {storage} untuk {ward}",
    inpatientTaskLoadTrolley:
      "Masukkan {drug} ({doses} dosis/24 jam) ke WARD TROLLEY",
    inpatientModalBadge: "INPATIENT PHARMACY · UNIT DOSE",
    inpatientStatTag: "STAT ORDER — PRIORITAS TINGGI",
    inpatientRoutineTag: "WARD TROLLEY ORDER",
    inpatientDosesLabel: "Kebutuhan Unit Dose (24 Jam): {doses} unit sediaan",
    inpatientAcceptButton: "Siapkan Sediaan Bangsal",
    inpatientToastOrderAccepted:
      "Order {code} diterima — siapkan {doses} unit {drug} untuk {ward}.",
    inpatientToastDelivered:
      "Laci Unit Dose untuk {ward} siap di Ward Trolley! (+Uang, +Moral)",

    vasTaskPickOrderDrug:
      "Ambil {drug} di {storage} untuk pesanan {channel} ({patient})",
    vasTaskVerifyDriveThru:
      "Menuju jendela DRIVE-THRU untuk verifikasi identitas & penyerahan ke {patient}",
    vasTaskVerifyMail:
      "Menuju meja MAIL RX DESK untuk pengecekan kelayakan kirim pos ({drug})",
    vasModalDriveThruBadge: "VAS · JENDELA DRIVE-THRU",
    vasModalMailBadge: "VAS · VERIFIKASI PAKET MAIL RX",
    vasOrderPatientLabel: "Data Pesanan Terdaftar",
    vasSpeakerLabel: "Pernyataan Penerima / Status Paket",
    vasApproveDriveThruBtn: "Identitas Cocok — Serahkan Obat Drive-Thru",
    vasRejectDriveThruBtn: "Identitas Tidak Sesuai — Minta Konfirmasi / Surat Kuasa",
    vasApproveMailBtn: "Aman Suhu Ruang — Segel & Kirim Paket Pos",
    vasRejectMailBtn: "Tahan Paket! Sediaan Cold Chain Wajib Cold Box / Drive-Thru",
    vasSpeakerMatch:
      "\"Selamat siang, saya mengambil obat Drive-Thru atas nama {name}, nomor antrean sesuai aplikasi.\"",
    vasSpeakerMismatch:
      "\"Halo, saya mau ambil obat atas nama {wrongName}, tapi tidak membawa KTP maupun surat kuasa pasien.\"",
    vasMailColdChainNote:
      "Pemeriksaan fisik: {drug} membutuhkan suhu penyimpanan Cold Chain (2–8°C). Paket pos reguler tidak memiliki pendingin.",
    vasMailRegularNote:
      "Pemeriksaan fisik: {drug} stabil pada suhu ruang terkendali, alamat & label pasien lengkap.",
    vasErrorWrongDecision:
      "Keputusan verifikasi keliru! Periksa kembali kecocokan identitas atau syarat suhu Cold Chain.",
    vasToastSuccess: "Layanan VAS ({code}) selesai dengan aman dan tepat!",

    packingTaskSanitize:
      "Cuci tangan & pakai PPE di stasiun HANDWASH & PPE sebelum mengemas obat!",
    packingTaskPickBulk:
      "Ambil stok curah {drug} dari {storage} untuk pesanan kemas {code}",
    packingTaskCountTablets:
      "Hitung tepat {count} unit {drug} di PACKING TABLE lalu segel kemasan",
    packingTaskDeliverTray:
      "Antarkan baki kemasan {code} ({drug}) ke stasiun READY TRAY",
    packingToastPpeReady:
      "Handwash & 4 tahap PPE (Head Cap, Mask, Apron, Gloves) lengkap!",
    packingToastPpeReset:
      "Masuk Pantri melepaskan PPE — jangan lupa Handwash & PPE ulang sebelum mengemas!",
    packingModalBadge: "PRE-PACKING · TABLET COUNTING",
    packingTargetLabel: "Target Kuantitas Resep",
    packingCurrentLabel: "Jumlah di Baki Hitung",
    packingUnitWord: "unit",
    packingResetBtn: "Kosongkan (0)",
    packingSealBtn: "Verifikasi Label & Segel Kemasan",
    packingErrorMismatch:
      "Jumlah belum tepat! Terhitung {current} unit, sedangkan label meminta tepat {target} unit.",
    packingToastDelivered:
      "Kemasan {code} tersegel rapi di Ready Tray! (+Uang, -Kacau)",
  },
  recap: {
    shiftCompleteBadge: "SHIFT SELESAI · 17:00",
    earlyGameOverBadge: "GAME OVER DINI",
    titleSuccess: "Kerja Hebat di Instalasi Farmasi, Doc Susi!",
    titleGameOverTenaga: "Shift Terhenti: Tenaga Habis (Kelelahan)!",
    titleGameOverMoral: "Shift Terhenti: Moral Habis (Burnout)!",
    titleGameOverKacau: "Shift Terhenti: Farmasi Terlalu Kacau (100/100)!",
    subtitleSummary: "Unit {role} · Kesulitan {difficulty} · Durasi {length}",
    personalBestTag: "REKOR SKOR LOKAL BARU!",
    metricsTitle: "Ringkasan Kinerja Pelayanan",
    servedLabel: "Pasien / Order Dilayani",
    mistakesLabel: "Medication / Counseling Error",
    counselingLabel: "Counseling Tepat",
    accuracyLabel: "Akurasi Pelayanan",
    walkoutsLabel: "Pasien / Order Batal Tunggu",
    finalStatsTitle: "Stat Akhir Shift",
    scoreBreakdownTitle: "Rincian Perhitungan Skor",
    scoreServedRow: "Poin Pelayanan",
    scoreCounselingRow: "Bonus Patient Counseling",
    scoreAccuracyRow: "Bonus Zero Error",
    scoreRemainingStatsRow: "Bonus Sisa Vitalitas & Ketertiban",
    scoreMoneyRow: "Konversi Uang Pelayanan",
    scorePenaltyRow: "Penalti Kesalahan",
    scoreMultiplierRow: "Pengali Kesulitan & Durasi",
    scoreEarlyPenaltyNote: "Penalti Game Over Dini (×0.55)",
    totalScoreLabel: "SKOR AKHIR",
    newBadgesTitle: "Lencana Baru Terbuka!",
    noNewBadgesNote:
      "Belum ada lencana baru pada shift ini — cek syarat di menu Lencana.",
    submitBoxTitle: "Catat Skor ke Papan Peringkat",
    playerNamePlaceholder: "Nama Apoteker (1–20 karakter)",
    submitScoreBtn: "Kirim Skor",
    submittingScoreBtn: "Mengirim...",
    submitNameError: "Masukkan nama 1 hingga 20 karakter terlebih dahulu.",
    submittedOnlineNotice:
      "Skor berhasil tercatat di Papan Peringkat Online (Supabase)!",
    submittedLocalNotice:
      "Skor berhasil tercatat di Papan Peringkat Lokal perangkat ini!",
    viewLeaderboardBtn: "Lihat Papan Peringkat",
    playAgainBtn: "Main Shift Lagi",
    changeUnitBtn: "Ganti Unit / Kesulitan",
    backToMenuBtn: "Menu Utama",
  },
  howToPlay: {
    title: "Cara Bermain",
    introTitle: "Panduan Pelayanan Instalasi Farmasi",
    controlsItem:
      "Kontrol Sentuh & Mouse/Keyboard: Sentuh atau klik lantai/stasiun berbingkai emas untuk menggerakkan Doc Susi otomatis (pathfinding A*). Di desktop, tombol WASD / Panah serta E / Spasi untuk interaksi juga didukung.",
    statsItem:
      "5 Indikator & Pantri: Jaga Tenaga, Stamina, Moral, Uang, dan Kacau sepanjang shift 08:00–17:00. Bila Tenaga = 0, Moral = 0, atau Kacau = 100, terjadi Game Over dini! Kunjungi PANTRI untuk memulihkan Tenaga & Stamina.",
    lasaItem:
      "Medication Safety (LASA, Cold Chain, FEFO, PPE): Waspadai obat Look-Alike Sound-Alike (mis. Amlodipine 5mg vs Amiloride 5mg), ambil sediaan suhu 2–8°C di kulkas Cold Chain, keluarkan batch valid terdekat sesuai FEFO di Gudang, dan wajib Handwash & PPE di Ruang Packing.",
    counselingItem:
      "Patient Counseling & Skor: Jawab pertanyaan pilihan ganda pasien atau telepon klinis sebelum waktu habis untuk menambah Moral, Uang, bintang skor, dan membuka 8 Lencana pencapaian.",
    scoringTipTitle: "Tips Meraih Bintang 3 & Lencana",
    scoringTipBody:
      "Hindari Medication Error untuk mendapat Bonus Zero Error (+180), cegah pasien batal menunggu, dan sesuaikan tingkat kesulitan (Mudah ×0.8, Sedang ×1.0, Sulit ×1.5) untuk pengali skor tertinggi.",
  },
  leaderboard: {
    title: "Papan Peringkat",
    subtitle: "Top 20 Skor Berdasarkan Unit, Kesulitan, & Durasi Shift",
    emptyState:
      "Belum ada skor tercatat untuk kombinasi unit, kesulitan, dan durasi shift ini.",
    loadingState: "Memuat data papan peringkat...",
    onlineModeBadge: "Online (Supabase)",
    localModeBadge: "Mode Lokal (Perangkat)",
    refreshBtn: "Muat Ulang",
    colRank: "#",
    colPlayer: "Pemain",
    colScore: "Skor",
    colServed: "Dilayani",
    colMistakes: "Salah",
  },
  badges: {
    title: "Koleksi Lencana",
    subtitle: "Pencapaian pelayanan farmasi rumah sakit (tersimpan lokal)",
    progressCounter: "{unlocked} / {total} Terbuka",
    lockedLabel: "Terkunci",
    unlockedLabel: "Terbuka",
    previewList: [
      {
        id: "zero_mistake",
        title: "Zero Medication Error",
        desc: "Selesaikan satu shift penuh (min. 3 layanan) tanpa kesalahan sedikit pun.",
      },
      {
        id: "counselor_ace",
        title: "Clinical Counselor",
        desc: "Jawab 5 pertanyaan Patient Counseling secara benar berturut-turut dalam satu shift.",
      },
      {
        id: "hard_survivor",
        title: "Peak-Hour Survivor",
        desc: "Tuntaskan shift pada tingkat kesulitan Sulit tanpa Game Over dini.",
      },
      {
        id: "lasa_hawk",
        title: "LASA Guardian",
        desc: "Layani minimal 3 pasien tanpa sekalipun terjebak obat Look-Alike Sound-Alike.",
      },
      {
        id: "calm_ward",
        title: "Controlled Queue",
        desc: "Akhiri shift dengan meter Kacau di bawah 20.",
      },
      {
        id: "high_morale",
        title: "Patient Care Star",
        desc: "Akhiri shift dengan Moral minimal 90.",
      },
      {
        id: "speed_counter",
        title: "Fast Dispensing",
        desc: "Layani minimal 5 pasien/order dalam satu shift tanpa satu pun batal menunggu.",
      },
      {
        id: "all_rounder",
        title: "Hospital All-Rounder",
        desc: "Selesaikan minimal satu shift di kelima unit farmasi.",
      },
    ],
  },
  settings: {
    title: "Pengaturan",
    musicVolumeLabel: "Volume Musik",
    sfxVolumeLabel: "Volume Efek Suara",
    muteShortcutLabel: "Status Suara Utama (Tombol M)",
    muteStateMuted: "Dibisukan",
    muteStateActive: "Aktif",
    toggleMuteButtonOn: "Aktifkan Suara",
    toggleMuteButtonOff: "Bisukan Semua",
    visualHintsLabel: "Efek Kilau & Kedip",
    visualHintsDesc:
      "Kilau bintang halus pada objek yang bisa diklik & denyut terang pada stasiun tujuan (kedip stasiun hanya di tingkat Mudah; menghormati mode kurangi-gerak sistem).",
    visualHintsOn: "Hidup",
    visualHintsOff: "Mati",
    decreaseVolumeAria: "Kurangi volume",
    increaseVolumeAria: "Tambah volume",
    resetLocalDataLabel: "Data Lokal Perangkat",
    resetLocalDataButton: "Reset Skor & Lencana Lokal",
    resetConfirmDone: "Data lokal berhasil direset.",
  },
  tutorial: {
    hudLabel: "Tutorial",
    menuButton: "Tutorial",
    pemanduNama: "Doc Don · Apoteker Senior",
    langkahLabel: "Langkah {n}/{total}",
    tombolLanjut: "Lanjut",
    tombolMengerti: "Mengerti",
    tombolPetunjuk: "Petunjuk",
    klikUntukLanjut: "Klik / Enter untuk lanjut",
    tombolMulaiMain: "Mulai Main",
    tombolUlangi: "Ulangi petunjuk",
    tombolSembunyikan: "Sembunyikan",
    tombolLewati: "Lewati tutorial",
    petunjukKeyboardLanjut: "Enter / Spasi = Lanjut",
    konfirmasiLewatiJudul: "Lewati tutorial?",
    konfirmasiLewatiIsi:
      "Kamu bisa mengulanginya kapan saja lewat tombol Tutorial di menu utama atau Pengaturan.",
    konfirmasiLewatiYa: "Ya, lewati",
    konfirmasiLewatiBatal: "Lanjutkan tutorial",
    toastIkutiPetunjuk:
      "Ikuti petunjuk dulu — objek yang menyala emas adalah tujuanmu.",
    bannerObatSalah:
      "Itu {picked}, bukan {target}. Tidak apa-apa, di tutorial tidak ada penalti — pilih lagi kotak yang ditandai.",
    tawaranJudul: "Pertama kali bertugas?",
    tawaranIsi:
      "Mainkan tutorial singkat bersama apoteker senior: belajar kontrol, membaca resep, mengambil obat, dan menjawab pertanyaan pasien. Tanpa batas waktu dan tanpa penalti.",
    tawaranMulai: "Mulai tutorial",
    tawaranLewati: "Lewati",
    pengaturanJudul: "Tutorial Kasir",
    pengaturanDesc:
      "Mainkan ulang putaran Kasir yang dipandu. Skor dan stat tutorial tidak disimpan.",
    pengaturanTombol: "Ulangi tutorial",
    catatan: {
      obatSalah:
        "Nama obat mirip (LASA)! Cocokkan nama serta kekuatannya dengan resep, lalu pilih kotak bertanda emas.",
    },
    langkah: {
      sambutan: {
        judul: "Selamat datang di Instalasi Farmasi!",
        isi: "Layani pasien cepat dan tepat selama shift 08:00–17:00 sambil menjaga Tenaga, Stamina, Moral, dan Kacau.",
        tujuan: "",
      },
      gerak: {
        judul: "Berjalan",
        isi: "Gunakan W/A/S/D, panah, atau ketuk lantai tujuan. Berjalanlah ke penanda emas.",
        tujuan: "Jalan ke penanda emas.",
      },
      hudTenaga: {
        judul: "Meter TENAGA",
        isi: "Turun sepanjang shift dan saat berjalan. Pulihkan di PANTRI sebelum menyentuh 0.",
        tujuan: "",
      },
      hudStamina: {
        judul: "Meter STAMINA",
        isi: "Terpakai tiap aksi kerja; bila rendah langkahmu melambat. Pulihkan dengan istirahat sejenak.",
        tujuan: "",
      },
      hudMoral: {
        judul: "Meter MORAL",
        isi: "Naik saat layanan tepat, turun bila salah obat atau pasien batal menunggu.",
        tujuan: "",
      },
      hudUang: {
        judul: "UANG",
        isi: "Bertambah dari obat tepat, konseling benar, dan layanan cepat.",
        tujuan: "",
      },
      hudKacau: {
        judul: "Meter KACAU",
        isi: "Naik bila antrean menumpuk atau salah tindak; tekan tetap di bawah 100.",
        tujuan: "",
      },
      hudSelesaiDini: {
        judul: "Batas Shift Berhenti",
        isi: "Shift gagal lebih awal jika Tenaga 0, Moral 0, atau Kacau 100.",
        tujuan: "",
      },
      pasienDatang: {
        judul: "Buka Resep",
        isi: "Hampiri loket DISPENSING 1 yang menyala, lalu tekan [E] atau klik loket.",
        tujuan: "Buka resep di DISPENSING 1 [E].",
      },
      bacaResep: {
        judul: "Cek Resep (Rx)",
        isi: "Periksa nama obat, kekuatan dosis, dan lokasi simpan, lalu tekan Terima Rx.",
        tujuan: "Tekan Terima Rx [Enter].",
      },
      ambilObat: {
        judul: "Ambil Obat & Waspada LASA",
        isi: "Buka DRUG SHELF dan pilih obat yang persis sesuai Rx (awas Amlodipine vs Amiloride!).",
        tujuan: "Ambil Amlodipine 5mg di DRUG SHELF.",
      },
      serahObat: {
        judul: "Serahkan Obat",
        isi: "Kembali ke loket DISPENSING 1 [E] untuk menyerahkan obat ke pasien.",
        tujuan: "Serahkan obat di DISPENSING 1.",
      },
      jawabPertanyaan: {
        judul: "Konseling Pasien",
        isi: "Pilih edukasi obat yang tepat (1/2/3 atau klik) sebelum batas waktu habis.",
        tujuan: "Pilih jawaban konseling (1/2/3).",
      },
      teleponBerdering: {
        judul: "Telepon Klinis!",
        isi: "Saat telepon berdering, segera angkat di TELEPON KLINIS [E] agar tidak kena penalti.",
        tujuan: "Angkat TELEPON KLINIS [E].",
      },
      pilihEvent: {
        judul: "Keputusan Cepat",
        isi: "Pilih tindakan terbaik (1/2/3); tiap opsi langsung mengubah meter vitalitasmu.",
        tujuan: "Pilih tindakan (1/2/3).",
      },
      penutup: {
        judul: "Siap Bertugas!",
        isi: "Tiap fitur baru dikenalkan lewat cutscene singkat saat kamu memakainya. Buka HP [Q] kapan saja; Buku Resep Online ada di [B].",
        tujuan: "",
      },
    },
  },
  panduan: {
    ariaBuku: "Buku Cara Main",
    judulSampul: "Cara Main",
    daftarIsi: "Daftar Isi",
    halamanDari: "Halaman {n} dari {total}",
    sebelumnya: "Sebelumnya",
    selanjutnya: "Selanjutnya",
    tutup: "Tutup buku",
    petunjukBalik:
      "Klik halaman kanan untuk lanjut, kiri untuk kembali · ←/→ atau A/D · Esc menutup",
    mulaiTutorial: "Mulai Tutorial",
    penandaBab: "Penanda bab",
    bab: {
      isi: "Isi",
      dasar: "Dasar",
      kasir: "Kasir",
      lanjutan: "Lanjutan",
      tutorial: "Tutorial",
    },
    halaman: {
      sampul: {
        judul: "Daftar Isi",
        pembuka: "",
        baris: [],
        penutup: "",
      },
      tujuan: {
        judul: "Tujuan Permainan",
        pembuka:
          "Kamu bertugas sebagai pegawai farmasi rumah sakit selama satu shift, pukul 08:00 sampai 17:00 waktu game.",
        baris: [
          {
            label: "Layani dengan benar",
            isi: "Berikan obat yang tepat sesuai resep dan jawab pertanyaan pasien dengan benar.",
          },
          {
            label: "Layani dengan cepat",
            isi: "Pasien yang menunggu terlalu lama akan pergi dan Moral turun.",
          },
          {
            label: "Jaga dirimu",
            isi: "Pertahankan Tenaga, Stamina, dan Moral; tekan Kacau serendah mungkin.",
          },
          {
            label: "Kumpulkan Uang & skor",
            isi: "Setiap layanan yang baik menambah Uang dan skor akhir shift.",
          },
        ],
        penutup: "Bertahanlah sampai pukul 17:00 dengan skor setinggi mungkin!",
      },
      kontrol: {
        judul: "Kontrol",
        pembuka: "Semua aksi bisa dilakukan dengan keyboard, mouse, atau sentuhan.",
        baris: [
          { label: "W/A/S/D · Panah", isi: "Berjalan 8 arah (tahan tombol)." },
          {
            label: "E · Spasi · Enter",
            isi: "Berinteraksi dengan objek terdekat yang bertanda [E].",
          },
          {
            label: "1 / 2 / 3",
            isi: "Memilih jawaban langsung; panah ↑/↓ lalu Enter juga bisa.",
          },
          { label: "Esc · P", isi: "Jeda / lanjutkan permainan." },
          { label: "H", isi: "Membuka buku Cara Main ini kapan saja." },
          { label: "Q", isi: "Membuka / menutup HP saat bertugas." },
          { label: "M", isi: "Bisukan / aktifkan suara." },
          {
            label: "Sentuh / klik",
            isi: "Ketuk lantai tujuan atau objek; karakter berjalan sendiri.",
          },
        ],
        penutup: "",
      },
      hud: {
        judul: "HUD dan Stat",
        pembuka:
          "Bagian atas layar menampilkan jam, TUGAS SAAT INI, dan lima stat:",
        baris: [
          {
            label: "Tenaga",
            isi: "Turun perlahan sepanjang shift dan saat berjalan. Naik dengan istirahat di Pantri.",
          },
          {
            label: "Stamina",
            isi: "Terpakai untuk aksi kerja, pulih saat santai atau di Pantri. Jika rendah, langkahmu melambat.",
          },
          {
            label: "Moral",
            isi: "Naik saat pasien puas dan jawaban tepat; turun karena kesalahan atau pasien pergi.",
          },
          {
            label: "Uang",
            isi: "Bertambah dari obat yang diserahkan, jawaban benar, dan bonus layanan cepat.",
          },
          {
            label: "Kacau",
            isi: "Naik saat antrean menumpuk, ada kesalahan, atau kejadian diabaikan. Turun saat pasien terlayani.",
          },
        ],
        penutup: "TUGAS SAAT INI selalu memberi tahu langkah berikutnya.",
      },
      selesaiDini: {
        judul: "Game Selesai Lebih Awal",
        pembuka:
          "Shift langsung berhenti — dan skornya dipotong — bila salah satu ini terjadi:",
        baris: [
          {
            label: "Tenaga 0",
            isi: "Kamu kelelahan. Sempatkan istirahat di Pantri.",
          },
          {
            label: "Moral 0",
            isi: "Semangatmu habis. Hindari kesalahan dan jangan biarkan pasien menunggu lama.",
          },
          {
            label: "Kacau 100",
            isi: "Farmasi terlalu kacau. Layani antrean dan tanggapi kejadian mendadak.",
          },
        ],
        penutup: "Meter yang hampir kritis berkedip merah di HUD.",
      },
      alurKasir: {
        judul: "Alur Kasir",
        pembuka: "Peran Kasir melayani pasien rawat jalan di loket:",
        baris: [
          {
            label: "1. Pasien datang",
            isi: "Pasien duduk di ruang tunggu lalu dipanggil ke loket.",
          },
          {
            label: "2. Baca resep",
            isi: "Berinteraksi dengan loket untuk membuka Prescription (Rx): nama obat, kekuatan, aturan pakai, lokasi simpan.",
          },
          {
            label: "3. Ambil obat",
            isi: "Pergi ke DRUG SHELF atau kulkas COLD CHAIN 2-8°C, lalu pilih obat yang sama persis.",
          },
          {
            label: "4. Serahkan",
            isi: "Kembali ke loket DISPENSING untuk menyerahkan obat.",
          },
          {
            label: "5. Jawab pertanyaan",
            isi: "Pasien bertanya tentang obatnya; pilih jawaban yang tepat sebelum waktu habis.",
          },
        ],
        penutup: "",
      },
      lasa: {
        judul: "Obat Bernama Mirip",
        pembuka:
          "Look-alike/sound-alike (LASA) adalah obat yang nama atau kemasannya mirip tetapi isinya berbeda. Salah ambil membuat Moral turun dan Kacau naik.",
        baris: [
          {
            label: "Amlodipine 5mg ↔ Amiloride 5mg",
            isi: "Calcium channel blocker vs diuretic.",
          },
          {
            label: "Metformin 500mg ↔ Metronidazole 500mg",
            isi: "Antidiabetic vs antibiotic.",
          },
          {
            label: "Cetirizine 10mg ↔ Sertraline 50mg",
            isi: "Antihistamine vs antidepressant (SSRI).",
          },
        ],
        penutup:
          "Tips: baca nama DAN kekuatan dua kali, cocokkan dengan resep, dan perhatikan lokasi simpan (rak suhu ruang atau Cold Chain).",
      },
      pertanyaan: {
        judul: "Pertanyaan Pasien & Kejadian Acak",
        pembuka: "",
        baris: [
          {
            label: "Patient counseling",
            isi: "Setelah obat diserahkan, pasien bertanya. Ada 3 pilihan dan batas waktu. Benar: Moral & Uang naik. Salah/terlambat: Moral turun, Kacau naik.",
          },
          {
            label: "Kejadian acak",
            isi: "Telepon berdering, stok habis, pasien mengeluh, dan lainnya. Tiap pilihan mengubah stat secara berbeda.",
          },
          {
            label: "Batas waktu",
            isi: "Kejadian yang tidak dijawab tepat waktu menaikkan Kacau.",
          },
        ],
        penutup: "Pakai tombol 1/2/3 untuk menjawab cepat.",
      },
      peranLain: {
        judul: "Peran Lain",
        pembuka: "Setelah menguasai Kasir, coba unit lain:",
        baris: [
          {
            label: "Gudang",
            isi: "Terima kiriman di Receiving Dock, pilih batch sesuai FEFO, lalu kirim troli ke unit.",
          },
          {
            label: "Rawat Inap",
            isi: "Proses order perawat/dokter termasuk STAT order, siapkan Unit Dose ke Ward Trolley.",
          },
          {
            label: "Unit VAS",
            isi: "Layani Drive-Thru dan Mail Rx; cek identitas dan jangan kirim obat Cold Chain lewat pos.",
          },
          {
            label: "Ruang Packing",
            isi: "Handwash & PPE dulu, lalu hitung tablet dengan tepat dan segel kemasan.",
          },
        ],
        penutup: "",
      },
      labRacik: {
        judul: "Lab Racik & Buku Resep",
        pembuka:
          "Di Kasir dan Ruang Packing kadang muncul resep RACIKAN: sediaan yang harus kamu buat sendiri di Lab Racik.",
        baris: [
          {
            label: "Ambil bahan",
            isi: "Pilih bahan dari rak lab sesuai urutan resep. Awas bahan bernama mirip!",
          },
          {
            label: "Takar",
            isi: "Pakai +/− atau penggeser sampai garis target, dalam satuan permainan \"bagian\".",
          },
          {
            label: "Campur",
            isi: "Tahan tombol Aduk atau ketuk berirama sampai bar homogen penuh.",
          },
          {
            label: "Kemas & serahkan",
            isi: "Pilih wadah dan etiket yang benar, lalu bawa racikan ke loket atau Ready Tray. Bintang 1–3 memengaruhi Moral, Uang, dan Kacau.",
          },
          {
            label: "Buku resep",
            isi: "Tekan R (atau tombol buku di HUD) untuk buku resep saku berisi resep yang sudah terbuka lewat pencapaian. Semua resep bisa dibaca lengkap di Perpustakaan, tapi shift tetap berjalan.",
          },
        ],
        penutup: "Untuk tujuan edukasi, bukan nasihat medis.",
      },
      skor: {
        judul: "Skor, Lencana & Papan Peringkat",
        pembuka: "",
        baris: [
          {
            label: "Skor",
            isi: "Dihitung dari pasien yang dilayani, jawaban benar, sisa stat, dan Uang, dikurangi kesalahan, lalu dikali tingkat kesulitan dan durasi.",
          },
          {
            label: "Lencana",
            isi: "Pencapaian khusus, mis. shift tanpa kesalahan atau 5 jawaban benar berturut-turut.",
          },
          {
            label: "Papan Peringkat",
            isi: "Skor dicatat terpisah per peran, kesulitan, dan durasi shift.",
          },
        ],
        penutup: "Skor tutorial tidak pernah dicatat.",
      },
      petunjukVisual: {
        judul: "Petunjuk Visual",
        pembuka: "",
        baris: [
          {
            label: "Kilau kecil",
            isi: "Bintang kecil yang muncul sebentar menandakan objek itu bisa diklik atau ditekan.",
          },
          {
            label: "Kedip terang",
            isi: "Objek yang menyala emas dan berdenyut adalah target langkah saat ini (tingkat Mudah dan tutorial).",
          },
          {
            label: "Petunjuk [E]",
            isi: "Muncul di atas objek terdekat yang bisa diinteraksi.",
          },
        ],
        penutup: "Efek kilau & kedip bisa dimatikan di Pengaturan.",
      },
      akhir: {
        judul: "Siap Mencoba?",
        pembuka:
          "Cara tercepat belajar adalah langsung bermain. Tutorial memandumu melayani satu pasien Kasir dari awal sampai akhir, tanpa batas waktu dan tanpa penalti.",
        baris: [],
        penutup: "",
      },
    },
  },
  telepon: {
    tugasAngkat: "Telepon berdering! Angkat di TELEPON KLINIS sebelum berhenti.",
    toastBerdering: "Telepon klinis berdering — hampiri dan angkat (E / klik).",
    toastDariStaf:
      "{nama} menelepon dari {unit} — hampiri telepon klinis dan angkat (E / klik).",
    toastTidakDiangkat:
      "Telepon tidak diangkat — penelepon kecewa (Moral turun, Kacau naik).",
  },
  sentuh: {
    joystickAria: "Joystick gerak (sentuh dan geser)",
    aksi: "Aksi",
    aksiAria: "Interaksi dengan objek terdekat",
    jeda: "Jeda",
    caraMain: "Cara main",
    resep: "Resep",
    resepAria: "Buka Buku Resep saku",
    judulPengaturan: "Kontrol sentuh",
    mode: "Tampilkan kontrol",
    modeOtomatis: "Otomatis",
    modeAktif: "Selalu",
    modeMati: "Mati",
    ukuran: "Ukuran joystick",
    ukuranKecil: "Kecil",
    ukuranSedang: "Sedang",
    ukuranBesar: "Besar",
    opasitas: "Transparansi",
    sisi: "Posisi joystick",
    sisiKiri: "Kiri",
    sisiKanan: "Kanan",
    getar: "Getaran",
    getarHidup: "Hidup",
    getarMati: "Mati",
    catatanOtomatis:
      "Otomatis: tampil di perangkat sentuh atau setelah sentuhan pertama. Di PC tampil bila dipilih Selalu.",
    layarPenuh: "Layar penuh",
  },
  lab: {
    judulLab: "Lab Racik",
    satuan: "bagian",
    disclaimer:
      "Untuk tujuan edukasi, bukan nasihat medis. Takaran memakai satuan permainan, bukan dosis klinis.",
    untuk: "Untuk {pemesan} · {kode}",
    tahap: {
      ambil: "Ambil bahan",
      takar: "Takar",
      campur: "Campur",
      kemas: "Kemas & etiket",
      selesai: "Selesai",
    },
    petunjuk: {
      ambil: "Ketuk bahan yang menyala emas, mulai dari #1.",
      takar: "Takar {bahan} sampai PAS, lalu ketuk Takaran pas.",
      campur: "Tahan Aduk sampai bar penuh hijau.",
      kemas: "Pilih wadah COCOK, lalu etiket bernama resep ini.",
      selesai: "Racikan siap dibawa!",
    },
    visual: {
      slotBahan: "Urutan Bahan",
      urutanKe: "#{n}",
      berikutnya: "AMBIL INI",
      targetTakar: "Target: {nilai} bgn (±{toleransi})",
      statusPas: "PAS!",
      statusKurang: "Kurang",
      statusLebih: "Lebih",
      isiTargetCepat: "Isi Pas ({nilai})",
      wadahCocok: "COCOK",
      etiketCocok: "PILIH ETIKET",
      tombolHpResep: "HP Resep",
      langkahKe: "Langkah {n}/{total}",
      progresAmbil: "{n}/{total} bahan",
      progresTakar: "Bahan {n}/{total}",
      progresCampur: "{persen}%",
      progresKemas: "{n}/2 siap",
    },
    rakJudul: "Rak bahan",
    diambilJudul: "Sudah diambil",
    takarKurang: "Kurangi takaran",
    takarTambah: "Tambah takaran",
    takarPenggeser: "Penggeser takaran {bahan}",
    takarPas: "Takaran pas",
    takaranTerkini: "{nilai} bagian",
    garisTarget: "Garis target dari buku resep saku",
    aduk: "Aduk (tahan)",
    ketuk: "Ketuk",
    homogen: "Homogen {persen}%",
    wadahJudul: "Wadah",
    etiketJudul: "Etiket",
    wadah: {
      botol: "Botol",
      pot: "Pot salep",
      sachet: "Sachet",
    },
    pesan: {
      salahAmbil: "{bahan} bukan bahan resep ini. Dikembalikan ke rak.",
      sudahDiambil: "{bahan} sudah diambil.",
      takaranKosong: "Isi takarannya dulu.",
      salahWadah: "Wadah itu tidak cocok untuk sediaan ini.",
      salahEtiket: "Etiket tidak sesuai dengan racikan.",
    },
    hasilJudul: "Racikan selesai!",
    hasilBintang: "{bintang} dari 3 bintang",
    hasilAkurasi: "Ketepatan takaran {persen}%",
    tombolSelesai: "Bawa racikan",
    tombolTinggalkan: "Tinggalkan",
    toastTidakAdaRacikan:
      "Belum ada pesanan racikan. Racikan datang dari resep di loket atau order packing.",
    toastPakaiLab: "Pesanan {kode} adalah racikan: buat di Lab Racik.",
    toastRacikDitinggalkan:
      "Racikan ditinggalkan. Kembali ke Lab Racik untuk mengulang.",
    toastRacikSiap: "{nama} siap ({bintang}★). Bawa ke {tujuan}.",
    toastResepBaru: "Resep baru terbuka: {nama}",
    toastDiserahkan: {
      1: "{pemesan} kurang puas dengan racikan {nama} (1★).",
      2: "{pemesan} menerima racikan {nama} (2★).",
      3: "Racikan sempurna! {pemesan} senang dengan {nama} (3★).",
    },
    toastDiserahkanKahoca1:
      "{pemesan} mengamati racikan {nama} dengan penasaran, \"Kok bentuknya beda ya? Seru!\" (1★).",
    tujuanLoket: "loket",
    tujuanTray: "Ready Tray",
    taskRacik: "Racik {nama} di Lab Racik untuk {pemesan}",
    taskRacikGrosir:
      "Racik {nama} grosir ×{kali} di Lab Racik untuk {pemesan} — semua takaran dikali {kali}",
    grosirLabel: "Grosir ×{kali}",
    grosirPetunjuk:
      "Batch grosir ×{kali}: target tiap bahan sudah dikali {kali}, toleransi tetap ±{toleransi} bagian.",
    taskSerahKasir: "Serahkan racikan {nama} ke {pemesan} di loket",
    taskSerahPacking: "Taruh racikan {kode} di Ready Tray",
    rxRacikanLabel: "RACIKAN",
    rxRacikanPetunjuk:
      "Buat di Lab Racik. Cek takaran di buku resep saku (R) atau di Perpustakaan.",
    chipRacikan: "RACIKAN",
    chipRacikanGrosir: "RACIKAN GROSIR ×{kali}",
    badgeRacik: "RACIK!",
    badgeBawa: "RACIKAN",
    buku: {
      judulSaku: "Buku Resep Saku",
      judulLengkap: "Buku Resep Lengkap",
      sublLengkap:
        "Perpustakaan: semua resep bisa dibaca lengkap di sini, tapi shift tetap berjalan.",
      sublSaku: "Resep yang sudah terbuka lewat pencapaian.",
      tombolBuka: "Buku resep (R)",
      ariaBaru: "Ada resep baru di buku resep saku",
      tutup: "Tutup buku",
      terkunci: "Terkunci",
      syaratBuka: "Buka dengan pencapaian: {syarat}",
      kosong:
        "Belum ada resep terbuka. Baca semua resep di Perpustakaan, atau kumpulkan pencapaian.",
      bentuk: "Bentuk",
      wadah: "Wadah",
      bahanJudul: "Bahan (urutan masuk)",
      langkahJudul: "Langkah",
      peringatanJudul: "Peringatan",
      target: "{nilai} bagian (±{toleransi})",
      sedangDiracik: "Sedang diracik",
      sebelumnya: "Resep sebelumnya",
      berikutnya: "Resep berikutnya",
      halaman: "{n} / {total}",
    },
    bentuk: {
      powder: "Serbuk (powder)",
      ointment: "Salep (ointment)",
      cream: "Krim (cream)",
      syrup: "Sirup (syrup)",
      solution: "Larutan (solution)",
      lotion: "Losion (lotion)",
    },
    langkah: {
      ambil: "Ambil semua bahan dari rak sesuai urutan di daftar.",
      takar: "Takar tiap bahan sampai garis target.",
      campur: "Aduk sampai campuran homogen.",
      kemas: "Kemas di wadah yang tepat dan pasang etiket nama sediaan.",
    },
    peringatan: {
      pemakaian_luar: "Hanya untuk pemakaian luar.",
      hindari_mata: "Hindari kontak dengan mata.",
      diabetes: "Mengandung gula: perhatikan pasien dengan diabetes.",
      bukan_injeksi: "Sediaan latihan untuk bilas/kompres, bukan untuk injeksi.",
      iritasi: "Hentikan pemakaian bila kulit iritasi atau muncul ruam (alergi).",
      jangan_dihirup: "Jangan ditaburkan dekat wajah bayi; jangan dihirup.",
      larutkan_air_matang: "Larutkan dengan air matang sesuai etiket sebelum diminum.",
    },
    pencapaian: {
      lab_pemula: "Layani 5 pasien tanpa salah dalam satu shift",
      penjawab_10: "Kumpulkan 10 jawaban konseling benar",
      racik_perdana: "Selesaikan racikan pertamamu",
      tiga_bintang: "Buat satu racikan 3 bintang",
      racik_5: "Selesaikan 5 racikan",
      tanpa_walkout: "Layani 8 pasien tanpa ada yang pergi dalam satu shift",
      tiga_bintang_3: "Buat tiga racikan 3 bintang",
      racik_sulit: "Racikan minimal 2 bintang di level Sulit",
    },
  },
  akun: {
    judul: "Akun",
    tombolMenu: "Akun",
    tabMasuk: "Masuk",
    tabDaftar: "Daftar",
    username: "Username",
    password: "Password",
    passwordUlang: "Ulangi password",
    passwordLama: "Password sekarang",
    passwordBaru: "Password baru",
    petunjukUsername: "3–20 karakter: huruf kecil, angka, atau garis bawah (_).",
    petunjukPassword: "Minimal 10 karakter. Pakai frasa panjang yang mudah kamu ingat.",
    peringatanLupa:
      "Lupa password tidak bisa dipulihkan karena akun tidak memakai email. Simpan password-mu baik-baik.",
    tamuInfo:
      "Kamu bermain sebagai tamu. Progres tersimpan di perangkat ini; skor hanya masuk papan peringkat lokal.",
    keuntungan:
      "Dengan akun, skor masuk papan peringkat global dan resep yang terbuka ikut tersimpan di akunmu.",
    tombolMasuk: "Masuk",
    tombolDaftar: "Buat akun",
    tombolKeluar: "Keluar",
    hapusJudul: "Hapus akun",
    hapusPenjelasan:
      "Akun, progres resep, dan semua skormu di papan peringkat dihapus permanen. Ini tidak bisa dibatalkan.",
    hapusPasswordLabel: "Password sekarang",
    hapusKonfirmasiLabel: "Ketik HAPUS untuk konfirmasi",
    tombolHapus: "Hapus akun permanen",
    berhasilHapus: "Akunmu sudah dihapus.",
    tombolGanti: "Ganti password",
    tombolSimpanPassword: "Simpan password baru",
    tombolTutup: "Tutup",
    memproses: "Memproses...",
    masukSebagai: "Masuk sebagai {username}",
    berhasilMasuk: "Berhasil masuk. Selamat bertugas, {username}!",
    berhasilDaftar: "Akun {username} dibuat. Kamu sudah masuk.",
    berhasilKeluar: "Kamu sudah keluar.",
    berhasilGanti: "Password diganti. Sesi lain sudah dikeluarkan.",
    kekuatan: ["Sangat lemah", "Lemah", "Cukup", "Kuat", "Sangat kuat"],
    kekuatanLabel: "Kekuatan password: {nilai}",
    galat: {
      kredensial: "Username atau password salah.",
      terlaluBanyak: "Terlalu banyak percobaan. Coba lagi dalam {waktu}.",
      akunBaruTerlaluBanyak:
        "Sudah terlalu banyak akun baru dari jaringan ini. Coba lagi dalam {waktu}, atau masuk ke akun yang sudah ada.",
      pendaftaranRamai: "Pendaftaran akun sedang ramai. Coba lagi dalam {waktu}.",
      usernameDipakai: "Username itu sudah dipakai. Pilih yang lain.",
      usernameKosong: "Isi username dulu.",
      usernamePendek: "Username minimal 3 karakter.",
      usernamePanjang: "Username maksimal 20 karakter.",
      usernameKarakter: "Username hanya boleh huruf kecil, angka, dan garis bawah (_).",
      usernameCadangan: "Username itu dicadangkan. Pilih yang lain.",
      usernameTerlarang: "Username itu tidak diizinkan. Pilih yang lain.",
      passwordPendek: "Password minimal 10 karakter.",
      passwordPanjang: "Password terlalu panjang (maksimal 72 byte).",
      passwordUmum: "Password itu terlalu umum dan mudah ditebak.",
      passwordSamaUsername: "Password tidak boleh memuat username.",
      passwordLemah: "Password terlalu lemah. Pakai lebih banyak karakter berbeda.",
      passwordTidakSama: "Kedua password tidak sama.",
      passwordLamaSalah: "Password sekarang salah.",
      passwordSalah: "Password salah.",
      konfirmasiHapus: "Ketik HAPUS dan isi password untuk menghapus akun.",
      adminTakBisaHapus: "Akun admin tidak bisa dihapus dari sini. Cabut peran admin dulu.",
      perluMasuk: "Masuk dulu untuk memakai fitur ini.",
      belumTersedia: "Akun belum tersedia di server ini. Kamu tetap bisa bermain sebagai tamu.",
      layananSibuk: "Layanan akun sedang tidak bisa dihubungi. Coba lagi nanti.",
      permintaan: "Permintaan tidak valid.",
      jaringan: "Tidak bisa terhubung ke server. Periksa koneksi.",
      akunDiblokir: "Akun ini diblokir oleh admin. Hubungi pengelola game.",
    },
    waktuTunggu: { menit: "{n} menit", jam: "{n} jam" },
    tombolAdmin: "Buka Mode Admin",
    skorPerluMasuk:
      "Skor disimpan di perangkat ini. Masuk ke akun agar skor berikutnya tampil di papan peringkat global.",
    skorSebagai: "Skor dikirim sebagai {username}.",
  },
  admin: {
    judul: "Mode Admin",
    tidakDitemukan: "Halaman tidak ditemukan.",
    kembali: "Kembali ke game",
    memuat: "Memuat…",
    konfirmasiJudul: "Konfirmasi password admin",
    konfirmasiInfo: "Masukkan ulang password akunmu untuk membuka mode admin. Mode admin berakhir otomatis setelah 30 menit.",
    password: "Password",
    tombolBuka: "Buka mode admin",
    tombolKunci: "Kunci mode admin",
    masukSebagai: "Admin: {username}",
    tab: { ringkasan: "Ringkasan", akun: "Akun", skor: "Papan Peringkat", log: "Log Aksi" },
    ringkasan: { akun: "Akun terdaftar", diblokir: "Akun diblokir", skor: "Skor tersimpan", skor24: "Skor 24 jam terakhir" },
    cariAkun: "Cari username",
    tombolCari: "Cari",
    muatUlang: "Muat ulang",
    filter: { peran: "Peran", kesulitan: "Kesulitan", durasi: "Durasi", urut: "Urutan" },
    batal: "Batal",
    ya: "Ya, lanjutkan",
    kolom: {
      username: "Username",
      dibuat: "Dibuat",
      status: "Status",
      skor: "Skor",
      aksi: "Aksi",
      pemain: "Pemain",
      pemilik: "Akun",
      peran: "Peran",
      nilai: "Nilai",
      waktu: "Waktu",
      admin: "Admin",
      target: "Target",
    },
    status: { aktif: "Aktif", diblokir: "Diblokir", admin: "Admin" },
    tombolBlokir: "Blokir",
    tombolBukaBlokir: "Buka blokir",
    tombolHapus: "Hapus",
    yakinBlokir: "Blokir akun {username}? Semua sesinya langsung dikeluarkan.",
    yakinHapus: "Hapus skor {nilai} milik {pemain}? Ini tidak bisa dibatalkan.",
    semua: "Semua",
    urutTerbaru: "Terbaru",
    urutTertinggi: "Tertinggi",
    sebelumnya: "Sebelumnya",
    berikutnya: "Berikutnya",
    halaman: "Halaman {nomor} dari {total}",
    kosong: "Tidak ada data.",
    berhasil: "Tersimpan.",
    aksiLog: {
      masuk_admin: "Membuka mode admin",
      blokir_akun: "Memblokir akun",
      buka_blokir_akun: "Membuka blokir akun",
      hapus_skor: "Menghapus skor",
      ganti_username: "Mengganti username",
      reset_password: "Mereset password",
      ekspor_csv: "Mengekspor skor (CSV)",
    },
    tombolGantiNama: "Ganti nama",
    tombolResetPassword: "Reset password",
    tombolEkspor: "Unduh CSV",
    gantiNamaJudul: "Ganti username {username}",
    gantiNamaInfo: "Pakai untuk nama yang tidak pantas. Nama di skor lamanya ikut berganti. Pemain masuk dengan nama baru.",
    usernameBaru: "Username baru",
    simpan: "Simpan",
    yakinReset: "Reset password {username}? Semua sesinya dikeluarkan dan password lama tidak berlaku lagi.",
    passwordSementaraJudul: "Password sementara untuk {username}",
    passwordSementaraInfo:
      "Hanya tampil sekali. Berikan ke pemilik akun lewat jalur pribadi, lalu minta dia menggantinya di panel Akun.",
    salin: "Salin",
    tersalin: "Tersalin",
    tutup: "Tutup",
    csv: {
      waktu: "Waktu",
      pemain: "Nama di papan",
      akun: "Akun",
      peran: "Peran",
      kesulitan: "Kesulitan",
      durasi: "Durasi",
      skor: "Skor",
      dilayani: "Dilayani",
      kesalahan: "Kesalahan",
    },
    galat: {
      password: "Password salah.",
      kedaluwarsa: "Mode admin sudah berakhir. Konfirmasi password lagi.",
      diriSendiri: "Kamu tidak bisa memblokir akunmu sendiri.",
      diriSendiriUbah: "Ubah akunmu sendiri lewat panel Akun.",
      usernameTidakSah: "Username baru tidak sah (3–20 huruf kecil, angka, atau garis bawah).",
      gagalUbah: "Akun tidak ditemukan, atau akun admin (tidak bisa diubah dari sini).",
      gagal: "Aksi gagal. Akun admin tidak bisa diblokir, atau data sudah berubah.",
    },
  },
  petaGabungan: {
    masukRuang:
      "Kamu masuk area {unit}. Di sini kamu hanya bisa mengambil yang dibutuhkan tugasmu.",
    aksesUnitLain: "Kamu bisa mengakses ini ketika bekerja menjadi {unit}.",
  },
  suasana: {
    mulai: {
      padam: "Listrik padam! Ruangan gelap, kamu menyalakan senter kecil. Lemari pendingin tetap menyala dari genset.",
      layar_gangguan: "Layar komputer berkedip dan melambat. Periksa ulang data sebelum menyerahkan obat.",
      alarm_dingin: "Lampu alarm lemari pendingin berkedip merah.",
      tegang: "Suasana ruangan mendadak tegang.",
      darurat: "Kejadian Luar Biasa: lampu waspada menyala di seluruh unit.",
      inspeksi: "Tim inspeksi mutu datang. Ruangan dirapikan dan lampu dinyalakan terang.",
      sambutan: "Selamat datang di hari pertama! Ruangan terasa hangat.",
    },
    selesai: {
      padam: "Listrik kembali menyala.",
      layar_gangguan: "Komputer kembali normal.",
      alarm_dingin: "Alarm lemari pendingin sudah tenang.",
      tegang: "Suasana kembali tenang.",
      darurat: "Status waspada dicabut.",
      inspeksi: "Inspeksi selesai.",
      sambutan: null,
    },
  },
  kampanye: {
    judul: "Kampanye 7 Hari di Apotek",
    modeBebas: "Shift Bebas",
    modeKampanye: "7 Hari di Apotek",
    pilihMode: "Mode main",
    ringkas:
      "Bekerja tujuh hari berturut-turut. Tiap hari punya kejadian khusus dan makin hari makin berat.",
    hariKe: "Hari {n}",
    hariDari: "Hari {n} dari 7",
    tingkatAwal: "Tingkat awal",
    tingkatHariIni: "Kesulitan hari ini",
    naikTingkat: "Mulai Hari 5 kesulitan naik satu tingkat (Mudah jadi Sedang, Sedang jadi Sulit).",
    sulitMakinBerat: "Sulit tetap Sulit, tapi hari terakhir lebih padat event dan waktu memilih lebih singkat.",
    tingkatTerkunci: "Tingkat awal dikunci selama kampanye berjalan. Mulai kampanye baru untuk menggantinya.",
    eventHariIni: "Kejadian khusus",
    sekitarJam: "sekitar {jam}",
    lanjutkanHari: "Mulai Hari {n}",
    mulaiBaru: "Mulai Kampanye Baru",
    konfirmasiBaru: "Progres kampanye sekarang akan diganti. Lanjutkan?",
    ya: "Ya, mulai baru",
    batal: "Batal",
    tamatJudul: "Kampanye selesai!",
    tamatTeks: "Kamu menuntaskan 7 hari di apotek. Total skor {skor} dengan {bintang} bintang.",
    totalSkor: "Total skor",
    riwayat: "Riwayat hari",
    belumAda: "Belum ada hari yang selesai.",
    tamuCatatan:
      "Kamu bermain sebagai tamu. Progres kampanye hilang saat halaman ditutup. Masuk akun untuk menyimpan.",
    memuat: "Memuat progres kampanye…",
    hari: [
      {
        nama: "Hari Pertama Bertugas",
        ringkas: "Hari pengenalan. Event datang lebih jarang dan waktu memilih lebih longgar.",
      },
      {
        nama: "Kiriman Distributor Datang",
        ringkas: "Truk obat datang. Stok depan dan obat rantai dingin jadi sorotan.",
      },
      {
        nama: "Inspeksi Mutu Mendadak",
        ringkas: "Tim mutu memeriksa penandaan LASA, kartu stok, dan kelengkapan resep.",
      },
      {
        nama: "Listrik Padam Sebagian",
        ringkas: "Komputer lambat dan listrik sempat padam. Jaga suhu kulkas obat.",
      },
      {
        nama: "Jumat Ramai",
        ringkas: "Rombongan pasien kontrol rutin datang. Kesulitan naik satu tingkat mulai hari ini.",
      },
      {
        nama: "Rekan Izin Sakit",
        ringkas: "Staf berkurang. Event lebih sering dan waktu memilih lebih singkat.",
      },
      {
        nama: "Kejadian Luar Biasa",
        ringkas: "Hari puncak: KLB diare di sekolah dekat RS. Order cito datang bertubi-tubi.",
      },
    ],
    rekap: {
      lulus: "Hari {n} selesai!",
      gagal: "Hari {n} belum berhasil",
      gagalTeks: "Shift berakhir lebih awal. Ulangi Hari {n} untuk melanjutkan kampanye.",
      lanjut: "Lanjut ke Hari {n}",
      ulangi: "Ulangi Hari {n}",
      simpan: "Simpan progres",
      tersimpan: "Progres tersimpan",
      menyimpan: "Menyimpan…",
      gagalSimpan: "Gagal menyimpan. Coba lagi sebentar lagi.",
      autoTersimpan: "Tersimpan otomatis",
      perluMasuk: "Masuk akun untuk menyimpan progres dan melanjutkan lain waktu.",
      tamat: "Lihat hasil kampanye",
    },
  },
  ponsel: {
    tombol: "HP",
    tombolAria: "Buka HP (Q)",
    tutup: "Tutup HP",
    tutupAria: "Tutup HP (Q)",
    tamu: "Tamu",
    id: "ID: {id}",
    idTamu: "ID: belum masuk akun",
    salinId: "Salin ID",
    idTersalin: "ID disalin",
    sinyal: "Sinyal",
    cuaca: { pagi: "Cerah", siang: "Terik", sore: "Berawan", tutup: "Senja" },
    kembali: "Kembali",
    apl: {
      kontak: "Hubungi Unit",
      catatan: "Catatan",
      resep: "Resep Aktif",
      bukuResep: "Buku Racik",
      agenda: "Agenda 7 Hari",
      simpan: "Simpan",
      peringkat: "Peringkat",
      panduan: "Panduan",
      tutorial: "Tutorial",
      lencana: "Lencana",
      akun: "Akun",
      status: "Status",
      pengaturan: "Pengaturan",
      jeda: "Jeda",
      keluar: "Keluar",
    },
    kontak: {
      judul: "Hubungi Unit Lain",
      ringkas: "Minta bantuan rekan dari unit lain. Tiap unit bisa dihubungi lagi setelah jeda.",
      panggil: "Telepon",
      jeda: "Tunggu {detik} dtk",
      unit: {
        towa: "Apoteker · Loket Kasir",
        ezra: "Kurir · Unit VAS",
        ciel: "Perawat · Rawat Inap",
        sooda: "Perawat · Rawat Inap",
        don: "Dokter · Rawat Inap",
      },
      bantuan: {
        towa: "Bantu urai antrean (Kacau turun)",
        ezra: "Bawakan barang ke mejamu (Stamina naik)",
        ciel: "Ambil alih tugas kecil (Kacau turun, Stamina naik)",
        sooda: "Kirim camilan dan semangat (Moral naik)",
        don: "Beri arahan singkat (Moral naik, Kacau turun)",
      },
      hasil: {
        towa: "Doc Towa membantu mengurai antrean!",
        ezra: "Kurir Ezra membawakan barang, langkahmu jadi ringan.",
        ciel: "Suster Ciel mengambil alih satu tugas kecil.",
        sooda: "Suster Sooda mengirim camilan. Semangat naik!",
        don: "Doc Don memberi arahan singkat. Kamu lebih tenang.",
      },
    },
    catatan: {
      judul: "Catatan",
      placeholder: "Tulis pengingat, misalnya obat yang perlu dicek ulang…",
      tersimpan: "Tersimpan di perangkat ini",
      sisa: "{n} karakter tersisa",
      hapus: "Hapus catatan",
    },
    resep: {
      judul: "Resep & Tugas Aktif",
      tugas: "Tugas sekarang",
      tiket: "Tiket aktif",
      tidakAda: "Belum ada tiket aktif.",
      dibawa: "Sedang dibawa",
      bukaBuku: "Buka buku resep racik",
      tanpaLab: "Buku resep racik hanya tersedia di unit yang punya Lab Racik.",
    },
    status: {
      judul: "Status Shift",
      dilayani: "Dilayani",
      kesalahan: "Kesalahan",
      antrean: "Antrean",
      unit: "Unit",
      kesulitan: "Kesulitan",
      mode: "Mode",
    },
    simpan: {
      judul: "Simpan Progres",
      perluMasuk: "Simpan progres hanya untuk pemain yang sudah masuk akun.",
      masuk: "Masuk atau daftar",
      manual: "Simpan sekarang",
      auto: "Simpan otomatis tiap hari selesai",
      autoNyala: "Nyala",
      autoMati: "Mati",
      terakhir: "Terakhir disimpan: {waktu}",
      belum: "Belum pernah disimpan dari perangkat ini.",
      catatanHariBerjalan:
        "Yang disimpan adalah hari yang sudah selesai. Hari yang sedang berjalan diulang dari awal saat kamu kembali.",
      bukanKampanye: "Simpan progres dipakai di mode 7 Hari di Apotek. Shift bebas tidak perlu disimpan.",
    },
    tutorialKonfirmasi: "Shift ini akan ditinggalkan untuk membuka tutorial. Lanjutkan?",
    keluarKonfirmasi: "Keluar ke menu utama? Shift yang sedang berjalan tidak disimpan.",
    ya: "Ya",
    batal: "Batal",
  },
  controlsSummary: {
    title: "Ringkasan Kontrol PC & Sentuh",
    rows: [
      { keys: "W/A/S/D · Panah", action: "Jalan 8 arah (tahan)" },
      { keys: "E · Spasi · Enter", action: "Interaksi objek terdekat [E]" },
      { keys: "1–3 (1–9) · ↑↓ + Enter", action: "Pilih jawaban / obat di modal" },
      { keys: "Esc · P", action: "Jeda / lanjutkan shift" },
      { keys: "H · M", action: "Buku Cara Main · Bisukan suara" },
      { keys: "Q", action: "Buka / tutup HP" },
      { keys: "R", action: "Buku resep saku (saat meracik)" },
      { keys: "B", action: "Buku Resep Online" },
      { keys: "Klik · Ketuk", action: "Jalan otomatis (A*) & klik objek" },
    ],
  },
  hp: {
    tombolHud: "Buku Resep [B]",
    tombolSentuhAria: "Buka HP (Q)",
    judulHp: "SusiPhone · RS-NET",
    sinyal: "ONLINE",
    tabResep: "Buku Resep",
    tabTupoksi: "Tupoksi",
    cariPlaceholder: "Cari sediaan / bahan...",
    filterSemua: "Semua",
    filterCair: "Cair",
    filterSalep: "Salep",
    filterSerbuk: "Serbuk",
    sedangTugas: "TUGAS AKTIF",
    wadahLabel: "Wadah",
    jebakanLabel: "Awas mirip",
    kosongCari: "Tidak ada resep cocok.",
    syaratBuka: "Buka: {syarat}",
    jumlahTerbuka: "{n}/{total} resep terbuka",
    tupoksiJudul: "Daftar Tupoksi Unit",
    panduanJudul: "Putar Ulang Cutscene",
    putarProlog: "Prolog Sekilas",
    aktifkanPanduan: "Panduan Otomatis: ON",
    matikanPanduan: "Panduan Otomatis: OFF",
    tutupAria: "Tutup HP",
    peringatanSingkat: {
      pemakaian_luar: "Obat luar",
      hindari_mata: "Hindari mata",
      diabetes: "Cek gula/diabetes",
      bukan_injeksi: "Bukan injeksi",
      iritasi: "Cek alergi kulit",
      jangan_dihirup: "Jangan dihirup",
      larutkan_air_matang: "Larutkan air matang",
    },
  },
  pengenalan: {
    badgeProlog: "PROLOG",
    badgeTupoksi: "TUPOKSI UNIT",
    badgeFitur: "FITUR BARU",
    tombolLanjut: "Lanjut",
    tombolMulai: "Mulai Shift",
    tombolMengerti: "Mengerti",
    tombolBukaHp: "Mengerti",
    tombolLewatiSemua: "Lewati Panduan",
    tupoksiBarLabel: "Tupoksi",
    tupoksiUnit: {
      kasir: [
        { id: "rx", icon: "rx", label: "Terima Rx" },
        { id: "ambil", icon: "pill", label: "Ambil Obat" },
        { id: "konseling", icon: "moral", label: "Serah & Edukasi" },
        { id: "racik", icon: "rotate", label: "Lab Racik" },
      ],
      gudang: [
        { id: "dock", icon: "box", label: "Terima Dock" },
        { id: "fefo", icon: "clock", label: "Pilih FEFO" },
        { id: "kirim", icon: "trolley", label: "Kirim Unit" },
      ],
      rawat_inap: [
        { id: "order", icon: "rx", label: "Cek Bangsal" },
        { id: "dosis", icon: "pill", label: "Siapkan UDD" },
        { id: "troli", icon: "trolley", label: "Muat Troli" },
      ],
      vas: [
        { id: "ambil", icon: "pill", label: "Siapkan Obat" },
        { id: "verifikasi", icon: "car", label: "Cek & Serah" },
      ],
      packing: [
        { id: "apd", icon: "ppe", label: "Cuci & APD" },
        { id: "hitung", icon: "pill", label: "Hitung Pas" },
        { id: "baki", icon: "box", label: "Taruh Baki" },
      ],
    },
    cutscenes: {
      prolog_1: {
        speaker: "don",
        badge: "PROLOG 1/2",
        title: "Selamat Bertugas di Instalasi Farmasi!",
        description:
          "Selesaikan daftar tupoksi unitmu sebelum pukul 17:00. Jaga Tenaga, Moral, dan tekan Kacau agar shift tidak gagal dini.",
        steps: [
          { icon: "rx", label: "Cek Tupoksi" },
          { icon: "pill", label: "Tepat Obat" },
          { icon: "clock", label: "08:00–17:00" },
        ],
      },
      prolog_2: {
        speaker: "towa",
        badge: "PROLOG 2/2",
        title: "Alat Bantu: HP Resep, Lab Racik & Pantri",
        description:
          "Buka HP [Q] untuk minta bantuan unit dan Buku Resep [B] untuk formula racikan. Detail tiap fitur muncul saat kamu memakainya.",
        steps: [
          { icon: "phone", label: "HP [Q]" },
          { icon: "rotate", label: "Lab Racik" },
          { icon: "coffee", label: "Pantri" },
        ],
      },
      kasir_loket_rx: {
        speaker: "towa",
        badge: "TUPOKSI KASIR",
        title: "Loket Resep (Dispensing)",
        description:
          "Pakai saat pasien tiba di depan loket untuk membaca nama obat, dosis, dan lokasi simpan pada slip Rx.",
        steps: [
          { icon: "rx", label: "Klik Loket" },
          { icon: "pill", label: "Baca Dosis" },
          { icon: "check", label: "Terima Rx" },
        ],
      },
      kasir_rak_lasa: {
        speaker: "don",
        badge: "WASPADA LASA",
        title: "Rak Obat Suhu Ruang",
        description:
          "Pakai untuk obat non-dingin. Cocokkan ejaan serta kekuatan mg agar tidak tertukar obat bernama mirip (LASA)!",
        steps: [
          { icon: "pill", label: "Buka Rak" },
          { icon: "alert", label: "Cek LASA" },
          { icon: "check", label: "Pilih Tepat" },
        ],
      },
      kasir_konseling: {
        speaker: "don",
        badge: "EDUKASI PASIEN",
        title: "Serah Obat & Konseling Klinis",
        description:
          "Serahkan obat di loket, lalu jawab pertanyaan aturan pakai sebelum bar waktu habis untuk bonus Moral & Uang.",
        steps: [
          { icon: "rx", label: "Serah Loket" },
          { icon: "moral", label: "Jawab 1/2/3" },
          { icon: "uang", label: "Bonus Skor" },
        ],
      },
      kasir_loket2: {
        speaker: "towa",
        badge: "BANTUAN REKAN",
        title: "Loket 2 Dibuka Otomatis",
        description:
          "Saat antrean padat, aku membuka DISPENSING 2 untuk mengurai pasien tunggu sementara kamu fokus pada pasien terdepan.",
        steps: [
          { icon: "alert", label: "Antrean Padat" },
          { icon: "check", label: "Towa Bantu" },
          { icon: "rx", label: "Fokus Loket 1" },
        ],
      },
      gudang_dock: {
        speaker: "ezra",
        badge: "TUPOKSI GUDANG",
        title: "Receiving Dock & Kiriman Stok",
        description:
          "Pakai saat kurir menaruh paket di RECEIVING DOCK untuk menerima permintaan indent unit rumah sakit.",
        steps: [
          { icon: "box", label: "Hampiri Dock" },
          { icon: "rx", label: "Terima Indent" },
          { icon: "pill", label: "Cek Lokasi" },
        ],
      },
      gudang_fefo: {
        speaker: "don",
        badge: "PRINSIP FEFO",
        title: "Pilih Batch FEFO",
        description:
          "Keluarkan batch bertanggal kedaluwarsa paling dekat yang MASIH VALID. Jangan pernah pilih batch yang sudah EXPIRED!",
        steps: [
          { icon: "clock", label: "Cek Tanggal" },
          { icon: "alert", label: "Tolak Expired" },
          { icon: "check", label: "Valid Terdekat" },
        ],
      },
      gudang_distribusi: {
        speaker: "ezra",
        badge: "DISTRIBUSI",
        title: "Pintu Distribusi Unit",
        description:
          "Setelah batch tepat di tangan, antar ke PINTU DISTRIBUSI untuk mengirim stok ke unit pemesan.",
        steps: [
          { icon: "box", label: "Bawa Batch" },
          { icon: "trolley", label: "Ke Distribusi" },
          { icon: "check", label: "Order Selesai" },
        ],
      },
      ri_order_bangsal: {
        speaker: "ciel",
        badge: "RAWAT INAP",
        title: "Meja Perawat & Order STAT",
        description:
          "Buka MEJA PERAWAT saat order bangsal masuk. Utamakan slip bertanda STAT/CITO karena memberi bonus dan butuh cepat!",
        steps: [
          { icon: "rx", label: "Meja Perawat" },
          { icon: "alert", label: "Cek STAT" },
          { icon: "check", label: "Terima Order" },
        ],
      },
      ri_telepon_dosis: {
        speaker: "don",
        badge: "KONSULTASI DOSIS",
        title: "Konfirmasi Dosis via Telepon",
        description:
          "Order klinis ini butuh konfirmasi dosis terlebih dulu. Jawab pertanyaan klinis di TELEPON sebelum menyiapkan obat!",
        steps: [
          { icon: "phone", label: "Buka Telepon" },
          { icon: "moral", label: "Jawab Klinis" },
          { icon: "rx", label: "Lanjut Order" },
        ],
      },
      ri_ambil_udd: {
        speaker: "sooda",
        badge: "UNIT DOSE",
        title: "Siapkan Obat Bangsal (UDD)",
        description:
          "Ambil sediaan dosis harian yang persis cocok dengan instruksi bangsal di RAK OBAT tanpa salah LASA.",
        steps: [
          { icon: "pill", label: "Rak Bangsal" },
          { icon: "alert", label: "Cocokkan Dosis" },
          { icon: "trolley", label: "Siap Muat" },
        ],
      },
      ri_troli_udd: {
        speaker: "sooda",
        badge: "PENGANTARAN",
        title: "Muat ke Ward Trolley",
        description:
          "Masukkan dosis yang sudah disiapkan ke TROLI BANGSAL agar perawat segera mengantarnya ke kamar pasien.",
        steps: [
          { icon: "pill", label: "Bawa Dosis" },
          { icon: "trolley", label: "Muat Troli" },
          { icon: "check", label: "Terkirim" },
        ],
      },
      vas_kanal_order: {
        speaker: "ezra",
        badge: "UNIT VAS",
        title: "Pesanan Drive-Thru & Mail Rx",
        description:
          "Ambil obat sesuai lokasi simpan (Rak atau Kulkas 2–8°C), lalu bawa ke loket kanal pemesan (Mobil atau Meja Pos).",
        steps: [
          { icon: "pill", label: "Ambil Obat" },
          { icon: "car", label: "Drive-Thru" },
          { icon: "box", label: "Mail Rx" },
        ],
      },
      vas_verifikasi: {
        speaker: "ezra",
        badge: "VERIFIKASI VAS",
        title: "Kapan Serahkan vs Tolak?",
        description:
          "Pilih SERAHKAN hanya bila nama penerima cocok & aman dikirim. Pilih TANDAI MASALAH bila identitas beda atau obat Cold Chain dikirim via pos!",
        steps: [
          { icon: "check", label: "Cocok = Serah" },
          { icon: "alert", label: "Nama Beda = Tolak" },
          { icon: "cold", label: "Pos Dingin = Tolak" },
        ],
      },
      packing_apd: {
        speaker: "sooda",
        badge: "STERILISASI",
        title: "Wajib Cuci Tangan & APD",
        description:
          "Sebelum menyentuh obat curah — atau setiap habis makan/minum di Pantri — wajib cuci tangan & pakai APD di WASTAFEL!",
        steps: [
          { icon: "ppe", label: "Ke Wastafel" },
          { icon: "check", label: "APD Aktif" },
          { icon: "alert", label: "Ulang Seusai Pantri" },
        ],
      },
      packing_ambil_curah: {
        speaker: "sooda",
        badge: "STOK CURAH",
        title: "Ambil Obat Curah",
        description:
          "Saat APD sudah aktif, ambil sediaan curah yang sesuai kode order di RAK OBAT untuk dikemas ulang.",
        steps: [
          { icon: "ppe", label: "APD Siap" },
          { icon: "pill", label: "Pilih Obat" },
          { icon: "box", label: "Ke Meja Kemas" },
        ],
      },
      packing_hitung: {
        speaker: "sooda",
        badge: "HITUNG TABLET",
        title: "Meja Kemas & Hitung Pas",
        description:
          "Gunakan tombol +1, +5, +10 di MEJA KEMAS hingga jumlah tablet sama persis dengan angka target, lalu segel!",
        steps: [
          { icon: "pill", label: "+1 / +5 / +10" },
          { icon: "check", label: "Pas Target" },
          { icon: "box", label: "Segel Kemasan" },
        ],
      },
      packing_baki: {
        speaker: "towa",
        badge: "SIAP EDAR",
        title: "Taruh di Ready Tray",
        description:
          "Letakkan kantong obat atau hasil racikan yang sudah disegel ke BAKI SIAP (Ready Tray) untuk menyelesaikan order.",
        steps: [
          { icon: "box", label: "Bawa Kemasan" },
          { icon: "check", label: "Ready Tray" },
          { icon: "uang", label: "Order Tuntas" },
        ],
      },
      lintas_cold_chain: {
        speaker: "towa",
        badge: "COLD CHAIN 2–8°C",
        title: "Obat Rantai Dingin!",
        description:
          "Resep ini butuh suhu 2–8°C (insulin/vaksin/tetes dingin). Ambil di KULKAS COLD CHAIN, bukan di rak biasa!",
        steps: [
          { icon: "cold", label: "Suhu 2–8°C" },
          { icon: "pill", label: "Buka Kulkas" },
          { icon: "check", label: "Pilih Sediaan" },
        ],
      },
      lintas_racik_hp: {
        speaker: "don",
        badge: "RACIK & HP RESEP",
        title: "Tugas Meracik + Buku Resep di HP!",
        description:
          "Pesanan ini RACIKAN. Cek formula di Buku Resep [B], lalu racik 4 langkah di LAB RACIK.",
        steps: [
          { icon: "book", label: "Buku Resep [B]" },
          { icon: "rotate", label: "Ke Lab Racik" },
          { icon: "star-full", label: "Serah Hasil" },
        ],
      },
      lintas_grosir_racik: {
        speaker: "don",
        badge: "BATCH GROSIR",
        title: "Racikan Grosir Berlipat!",
        description:
          "Order packing ini meminta batch ×2/×3! Semua target takaran bahan di Lab Racik & HP sudah otomatis dikalikan untukmu.",
        steps: [
          { icon: "phone", label: "Cek Target ×N" },
          { icon: "rotate", label: "Takar Zona Hijau" },
          { icon: "box", label: "Taruh Baki" },
        ],
      },
      lintas_pantri: {
        speaker: "towa",
        badge: "VITALITAS RENDAH",
        title: "Saatnya Istirahat di Pantri!",
        description:
          "Tenaga atau Staminamu mulai menipis! Kunjungi PANTRI: pilih Kopi untuk pulih cepat (+5 mnt) atau Makan untuk pulih penuh (+15 mnt).",
        steps: [
          { icon: "tenaga", label: "Cek Meter" },
          { icon: "coffee", label: "Kopi Cepat" },
          { icon: "meal", label: "Makan Penuh" },
        ],
      },
      lintas_telepon_dering: {
        speaker: "ciel",
        badge: "TELEPON MASUK",
        title: "Angkat Telepon Berdering!",
        description:
          "Saat TELEPON KLINIS berdering dan bergetar, hampiri lalu angkat [E] sebelum berhenti agar Moral tidak turun dan Kacau tidak naik.",
        steps: [
          { icon: "phone", label: "Dering Masuk" },
          { icon: "check", label: "Angkat [E]" },
          { icon: "moral", label: "Pilih Tanggapan" },
        ],
      },
      lintas_hp_bantuan: {
        speaker: "towa",
        badge: "HP · BANTUAN UNIT",
        title: "Antrean Menumpuk? Pakai HP!",
        description:
          "Saat pekerjaan menumpuk, buka HP [Q] lalu Hubungi Unit untuk minta bantuan rekan. Tiap unit bisa dipanggil lagi setelah jeda.",
        steps: [
          { icon: "phone", label: "Buka HP [Q]" },
          { icon: "arrow-right", label: "Hubungi Unit" },
          { icon: "clock", label: "Tunggu Jeda" },
        ],
      },
      lintas_peta_unit: {
        speaker: "don",
        badge: "PETA GABUNGAN",
        title: "Jelajah Lintas Ruang & Perpustakaan",
        description:
          "Semua ruang terhubung lewat pintu. Referensi lengkap ada di rak PERPUSTAKAAN atau Buku Resep [B].",
        steps: [
          { icon: "arrow-right", label: "Lewat Pintu" },
          { icon: "book", label: "Perpustakaan" },
          { icon: "phone", label: "HP Kapan Saja" },
        ],
      },
    },
  },
};

export type Dictionary = typeof idDictionary;
