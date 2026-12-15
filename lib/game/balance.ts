/** Karakter pemain: Susi (perempuan) & Sensei (laki-laki). */
export type CharacterId = "susi" | "sensei";
export type PatientCharacterId =
  | "kahoca"
  | "rime"
  | "kaf"
  | "koko"
  | "sekai"
  | "haru"
  | "miko"
  | "riel"
  | "rein";

/** Staf rumah sakit bernama milik pemilik (sprite chibi 176 px, idle + jalan 4 arah). */
export type StaffCharacterId = "don" | "towa" | "ciel" | "sooda" | "ezra";
export const STAFF_CHARACTER_IDS: readonly StaffCharacterId[] = [
  "don",
  "towa",
  "ciel",
  "sooda",
  "ezra",
];
/**
 * Rekan kerja tambahan yang berpasangan dengan staf bernama (mis. Edmin, rekan Ezra).
 * Baru aktif bila sprite-nya sudah dimasukkan pemilik ke folder aset.
 */
export type RekanKerjaId = "edmin";
/** Siapa pun yang berjalan sebagai staf hidup di ruangan: staf bernama atau rekan kerjanya. */
export type TokohStaf = StaffCharacterId | RekanKerjaId;
/** Semua karakter chibi yang dapat digambar sebagai NPC di kanvas. */
export type ChibiCharacterId = PatientCharacterId | StaffCharacterId;

export type RoleId = "kasir" | "gudang" | "rawat_inap" | "vas" | "packing";
export type DifficultyId = "mudah" | "sedang" | "sulit";
export type ShiftLengthId = "pendek" | "sedang" | "penuh";

export const CHARACTER_IDS: readonly CharacterId[] = ["susi", "sensei"];
export const JENIS_KELAMIN_KARAKTER: Readonly<Record<CharacterId, "P" | "L">> = { susi: "P", sensei: "L" };

/**
 * Seragam pemain mengikuti tempat kerja: jas putih (doc) di kasir & rawat inap,
 * seragam VAS di gudang, unit VAS, dan packing.
 */
export type SkinId = "doc" | "vas";
export const SKIN_PER_PERAN: Readonly<Record<RoleId, SkinId>> = {
  kasir: "doc",
  rawat_inap: "doc",
  gudang: "vas",
  vas: "vas",
  packing: "vas",
};
/** Id sprite pemain (berkas `/assets/characters/<id>-*.webp`). */
export type SpritePemainId = CharacterId | `vas-${CharacterId}`;
export const SPRITE_PEMAIN_IDS: readonly SpritePemainId[] = ["susi", "sensei", "vas-susi", "vas-sensei"];

export function spritePemain(karakter: CharacterId, peran: RoleId): SpritePemainId {
  return SKIN_PER_PERAN[peran] === "vas" ? `vas-${karakter}` : karakter;
}
export const PATIENT_CHARACTER_IDS: readonly PatientCharacterId[] = [
  "kahoca",
  "rime",
  "kaf",
  "koko",
  "sekai",
  "haru",
  "miko",
  "riel",
  "rein",
];

export const ROLE_IDS: readonly RoleId[] = [
  "kasir",
  "gudang",
  "rawat_inap",
  "vas",
  "packing",
];
export const DIFFICULTY_IDS: readonly DifficultyId[] = [
  "mudah",
  "sedang",
  "sulit",
];
export const SHIFT_LENGTH_IDS: readonly ShiftLengthId[] = [
  "pendek",
  "sedang",
  "penuh",
];

export const CANVAS_BALANCE = {
  logicalWidth: 960,
  logicalHeight: 540,
  tileSize: 48,
  gridCols: 20,
  gridRows: 11,
  gridOffsetY: 6,
  maxDeltaSeconds: 0.05,
  hudSyncIntervalSeconds: 0.15, // ~6.6x/detik (sesuai batas 4-10x/detik)
  playerWalkAnimFps: 10,
  playerIdleAnimFps: 6.5,
  npcAnimFps: 6.5,
} as const;

/**
 * Kamera mengikuti pemain (Fase G). Peta tidak lagi dipaskan seluruhnya ke layar:
 * layar memperlihatkan ±`tinggiPandangLogis` piksel-logis vertikal sehingga tile tampak
 * lebih besar, dan kamera bergeser mengikuti karakter.
 */
export const CAMERA_BALANCE = {
  /** Tinggi dunia (piksel logis) yang terlihat di layar; 432 = 9 tile. */
  tinggiPandangLogis: 432,
  /** Laju kejar kamera (per detik); makin besar makin cepat menempel ke pemain. */
  kelancaranIkut: 7,
  /** Skala maksimum kanvas cache lantai/dinding/cahaya (piksel perangkat per piksel logis). */
  skalaCacheMaks: 3,
  /** Skala cache ruangan tetangga di peta gabungan (lebih kecil: hemat memori). */
  skalaCacheTetanggaMaks: 2,
  /** Jarak lompat (piksel logis) yang dianggap teleport → kamera langsung pindah. */
  jarakLompat: 240,
} as const;

/** Garis bantu cahaya lembut dari pemain ke tujuan langkah saat ini. */
export const GUIDE_BALANCE = {
  /** Jarak antartitik (dalam tile). */
  jarakTitikTile: 0.5,
  /** Titik pertama dilewati agar tidak menimpa karakter (dalam tile). */
  lewatiAwalTile: 0.75,
  /** Radius inti titik & radius pendar (piksel logis). */
  radiusInti: 2,
  radiusPendar: 7,
  /** Transparansi maksimum/minimum titik (lembut, tidak mencolok). */
  alphaMaks: 0.55,
  alphaMin: 0.18,
  /** Gelombang cahaya bergerak menuju tujuan (siklus per detik & panjang gelombang dalam titik). */
  kecepatanGelombang: 0.9,
  panjangGelombang: 7,
  /** Jumlah titik maksimum yang digambar (batas kinerja). */
  titikMaks: 80,
} as const;

/**
 * Bantuan mode Mudah saat waktu shift tinggal sedikit (D-46): begitu sisa waktu ≤ `sisaWaktuRasio`
 * dari panjang shift, jalur cahaya & sorotan stasiun tujuan dipaksa tampil (walau petunjuk visual
 * dimatikan di Pengaturan) dan panah "ambil/antar di sini" muncul di atas stasiun tujuan.
 */
export const BANTUAN_MUDAH_BALANCE = {
  sisaWaktuRasio: 0.5,
  /** Panah memantul di atas plakat stasiun tujuan (piksel logis & siklus per detik). */
  panahJarakPx: 6,
  panahPantulPx: 3,
  panahSiklusPerDetik: 1.6,
} as const;

/**
 * Pencahayaan tiap ruangan (zona lantai). `tint` dikalikan (multiply) ke adegan,
 * `pendar` adalah kolam cahaya lembut di tengah ruangan (additive), `luar` menggelapkan
 * area di luar dinding peta.
 */
export const LIGHTING_BALANCE = {
  tema: {
    wood: { tint: "#ffe2b8", pendar: "rgba(255, 200, 120, 0.16)" },
    cream: { tint: "#fff0d6", pendar: "rgba(255, 228, 170, 0.12)" },
    mint: { tint: "#e6fff1", pendar: "rgba(190, 255, 220, 0.10)" },
    sterile: { tint: "#e4eeff", pendar: "rgba(200, 225, 255, 0.12)" },
    asphalt: { tint: "#b9c4e6", pendar: "rgba(150, 170, 255, 0.08)" },
  },
  /** Kekuatan tint multiply (0..1). */
  kekuatanTint: 0.6,
  /** Warna (r, g, b) & kepekatan area di luar peta (gelap lembut). */
  warnaLuarRgb: "18, 20, 38",
  alphaLuar: 0.62,
  /** Lebar gradasi tepi peta ke gelap (piksel logis) & jumlah anak tangga piksel. */
  lebarTepiLuar: 72,
  langkahTepi: 6,
} as const;

/**
 * Cahaya dinamis (backlog): siklus pagi → sore mengikuti jam shift (satu lapisan multiply
 * per frame) dan pendar kecil dari sumber cahaya stasiun (layar komputer, lampu meja, kulkas).
 */
export const DYNAMIC_LIGHT_BALANCE = {
  /** Titik kunci siklus: menit-game, warna multiply (r, g, b), dan kepekatan 0..1. */
  siklus: [
    { menit: 8 * 60, rgb: [228, 238, 255], alpha: 0.08 },
    { menit: 10 * 60 + 30, rgb: [255, 255, 255], alpha: 0 },
    { menit: 13 * 60, rgb: [255, 246, 226], alpha: 0.05 },
    { menit: 15 * 60 + 30, rgb: [255, 214, 168], alpha: 0.14 },
    { menit: 17 * 60, rgb: [232, 160, 128], alpha: 0.24 },
  ],
  /** Jenis sumber cahaya per label stasiun; label lain tidak bercahaya. */
  sumber: {
    layar: { label: ["computer", "counter1", "counter2", "screening", "nurseDesk", "driveThru", "postDesk"], rgb: [130, 196, 255], radius: 38, alpha: 0.2, kedip: 0.05 },
    lampu: { label: ["labRacik", "perpustakaan", "packTable", "pantry"], rgb: [255, 206, 140], radius: 54, alpha: 0.16, kedip: 0 },
    dingin: { label: ["fridge"], rgb: [196, 232, 255], radius: 42, alpha: 0.12, kedip: 0 },
  },
  /** Tambahan kekuatan pendar saat sore (dikali faktor sore 0..1). */
  penguatSore: 0.8,
  /** Kecepatan kedip layar (radian per detik). */
  kecepatanKedip: 2.4,
} as const;

/** Animasi stasiun Lab Racik di kanvas: gelembung labu & uap (backlog). */
export const LAB_ANIM_BALANCE = {
  gelembung: 3,
  /** Putaran naik per detik (normal / saat Lab Racik sedang jadi target tugas). */
  kecepatan: 0.6,
  kecepatanAktif: 1.3,
  /** Tinggi naik gelembung (piksel logis). */
  tinggi: 20,
  uap: 2,
  kecepatanUap: 0.35,
  tinggiUap: 26,
  warnaGelembung: "#B9F3E4",
  warnaUap: "#F2F4F7",
} as const;

/** Diorama latar menu/pembuka (bukan gameplay). */
export const DIORAMA_BALANCE = {
  /** Batas frame per detik animasi latar (menghemat CPU HP lambat). */
  fpsMaks: 30,
} as const;

export const SHIFT_CLOCK_BALANCE = {
  startMinutes: 8 * 60, // 08:00
  endMinutes: 17 * 60, // 17:00
  totalGameMinutes: 9 * 60, // 540 menit-game
  morningEndMinutes: 12 * 60,
  afternoonEndMinutes: 15 * 60 + 30,
  closingSoonMinutes: 16 * 60 + 15,
  baseGameMinutesPerRealSecond: {
    pendek: 3.0, // ~3 menit nyata
    sedang: 1.8, // ~5 menit nyata
    penuh: 1.125, // ~8 menit nyata
  } satisfies Record<ShiftLengthId, number>,
  difficultyClockFactor: {
    mudah: 0.85,
    sedang: 1.0,
    sulit: 1.15,
  } satisfies Record<DifficultyId, number>,
} as const;

export const STAT_BALANCE = {
  min: 0,
  max: 100,
  initial: {
    tenaga: 100,
    stamina: 100,
    moral: 85,
    uang: 0,
    kacau: 0,
  },
  warningThresholdLow: 25,
  warningThresholdChaos: 75,
  gameOver: {
    minTenaga: 0,
    minMoral: 0,
    maxKacau: 100,
  },
  rates: {
    tenagaPassiveDrainPerSecond: 0.14,
    tenagaWalkDrainPerSecond: 0.42,
    staminaPassiveRecoveryPerSecond: 0.22,
    staminaStationActionCost: 3.0,
    queueCrowdThreshold: 3,
    kacauPerExtraQueuedPerSecond: 0.45,
    moralDrainLongQueuePerSecond: 0.22,
  },
  pantry: {
    cooldownSeconds: 8,
    quickDrink: {
      gameMinutesCost: 6,
      tenagaGain: 20,
      staminaGain: 18,
      moralGain: 2,
      kacauDrop: 2,
    },
    fullMeal: {
      gameMinutesCost: 18,
      tenagaGain: 42,
      staminaGain: 35,
      moralGain: 6,
      kacauDrop: 4,
    },
  },
  difficultyDrainMultiplier: {
    mudah: 0.75,
    sedang: 1.0,
    sulit: 1.32,
  } satisfies Record<DifficultyId, number>,
} as const;

export const MOVEMENT_BALANCE = {
  baseSpeedTilesPerSecond: 5.0,
  patientWalkSpeedTilesPerSecond: 2.3,
  lowStaminaThreshold: 25,
  lowStaminaSpeedMultiplier: 0.72,
  playerCollisionRadiusTiles: 0.23,
  interactRangeTiles: 1.5,
  interactFacingBiasTiles: 0.55,
} as const;

/** Joystick virtual & kontrol sentuh (semua dalam px CSS kecuali disebut lain). */
export const JOYSTICK_BALANCE = {
  /** Zona mati relatif terhadap radius (±15%). */
  deadZone: 0.15,
  /** Pilihan ukuran (radius alas joystick, px CSS). */
  radiusPx: { kecil: 52, sedang: 64, besar: 80 },
  defaultSize: "sedang",
  /** Transparansi default kontrol sentuh (0–1). */
  defaultOpacity: 0.7,
  minOpacity: 0.3,
  maxOpacity: 1,
  /** Getaran singkat saat tombol aksi ditekan (ms). */
  vibrateMs: 12,
  /** Target sentuh minimum (px CSS). */
  minTouchTargetPx: 44,
  actionButtonPx: 76,
  smallButtonPx: 48,
} as const;

/**
 * Flag kesulitan untuk petunjuk visual tingkat 2 (kedip terang stasiun tujuan):
 * - Mudah = hidup (stasiun tujuan langkah menyala & berdenyut lembut)
 * - Sedang / Sulit = mati (hanya kilau halus tingkat 1 yang tetap tampil di semua objek interaktif)
 * Catatan: Tidak pernah menandai kotak obat LASA yang benar atau opsi jawaban yang benar.
 */
export const petunjukStasiun: Record<DifficultyId, boolean> = {
  mudah: true,
  sedang: false,
  sulit: false,
} as const;

/**
 * Mode tutorial (satu putaran Kasir yang dipandu). Lihat `lib/game/tutorial.ts`.
 * - Jam shift berhenti (pengali 0), tanpa game over dini, tanpa event acak otomatis,
 *   tanpa penalti salah obat, kesabaran pasien & batas waktu counseling dibekukan.
 * - Stat dikembalikan ke nilai awal saat tutorial berakhir & skor tidak pernah dikirim.
 */
export const TUTORIAL_BALANCE = {
  role: "kasir" as RoleId,
  difficulty: "mudah" as DifficultyId,
  shiftLength: "pendek" as ShiftLengthId,
  clockRateMultiplier: 0,
  drugId: "amlodipine_5",
  phoneEventId: "phone_ringing_ward",
  floorMarker: { col: 14, row: 4 },
  floorMarkerReachRadiusTiles: 0.6,
  // Batas aman stat selama tutorial (tidak pernah memicu game over dini)
  statFloor: 20,
  kacauCeiling: 80,
  /** Tirai transisi dari akhir tutorial ke pemilihan shift (ms): menutup, tahan, membuka. */
  transisiKeLobby: { tutupMs: 420, tahanMs: 700, bukaMs: 420 },
  guide: {
    sideOffsetTiles: 1.1,
    followSpeedTilesPerSecond: 3.6,
  },
} as const;

/**
 * Telepon berdering (event telepon & order telepon Rawat Inap).
 * Mesin status di engine: diam → berdering → diangkat → bicara → menutup.
 */
export const PHONE_BALANCE = {
  // Batas waktu dering sebelum berhenti sendiri (tidak diangkat)
  ringTimeoutSeconds: {
    mudah: 20,
    sedang: 15,
    sulit: 11,
  } satisfies Record<DifficultyId, number>,
  missedPenalty: {
    moral: -8,
    kacau: 12,
  },
  pickupSeconds: 0.45,
  hangupSeconds: 0.35,
  // Pola nada pixel "tring-tring, jeda": trill dua nada square bergantian
  ring: {
    toneAHz: 1318.51,
    toneBHz: 1046.5,
    trillStepSeconds: 0.045,
    burstSeconds: 0.4,
    burstGapSeconds: 0.16,
    pauseSeconds: 1.25,
    peakGain: 0.085,
    schedulerLookaheadSeconds: 0.25,
  },
  shake: {
    amplitudePx: 2,
    frequencyHz: 22,
  },
  waves: {
    frameSeconds: 0.16,
    drawWidthPx: 20,
    drawHeightPx: 24,
    gapPx: 2,
  },
  handset: {
    drawSizePx: 22,
    // Posisi relatif terhadap kotak sprite pemain (0..1): tangan → telinga
    handAnchor: { x: 0.7, y: 0.72 },
    earAnchor: { x: 0.72, y: 0.42 },
  },
} as const;

/** Perabot memanjang (meja/konter): lebar ujung kiri & kanan sprite yang tidak direntang (rasio lebar sumber). */
export const PERABOT_MELEBAR = { rasioUjung: 0.3 } as const;

export const SHADOW_BALANCE = {
  globalAlpha: 0.28,
  // Cahaya global dari kiri-atas -> bayangan jatuh sedikit ke kanan-bawah
  lightOffsetX: 2,
  lightOffsetY: 1,
  radii: {
    humanChibi: { rx: 13, ry: 5 },
    humanPixel: { rx: 10, ry: 4 },
    chairSingle: { rx: 13, ry: 5 },
    benchHalf: { rx: 22, ry: 6 },
    trolley: { rx: 17, ry: 6 },
    car: { rx: 36, ry: 8 },
    propUnit: { rx: 14, ry: 5 },
  },
  /**
   * Bayangan kontak barang yang berdiri di atas permukaan perabot (monitor, telepon, peti, kotak obat).
   * Lapisan bayangan lantai tertutup oleh perabot, jadi barang di atasnya digambari bayangan sendiri.
   */
  permukaan: { alpha: 0.24, ry: 3, rasioLebar: 0.4, rxMin: 5 },
  /** Bayangan kapsul perabot: ujung membulat (rx, ry), jarak dari tepi sprite, & naik dari alas tile. */
  perabot: { rx: 12, ry: 6, insetSisi: 4, naikDariAlas: 3 },
} as const;

export const SEAT_ANIM_BALANCE = {
  sitTransitionSeconds: 0.3,
  standTransitionSeconds: 0.3,
  randomActionMinSeconds: 2.0,
  randomActionMaxSeconds: 6.0,
  randomActionDurationSeconds: 1.5,
  impatientPatienceRatio: 0.35,
  // Pasien yang tidak mengantre duduk lama di kursi tunggu, sesekali berdiri lalu duduk lagi
  ambientSitMinSeconds: 40.0,
  ambientSitMaxSeconds: 80.0,
  ambientSeekSeatChance: 1,
} as const;

export const KASIR_BALANCE = {
  maxQueueSize: 6,
  /** Pasien datang/pulang lewat pintu luar gedung (Unit VAS): jalan sedikit lebih cepat di rute luar. */
  pintuLuar: {
    kaliKecepatanJalan: 1.5,
  },
  shelfGridSize: 9,
  initialSpawnDelaySeconds: 1.0,
  secondPatientSpawnDelaySeconds: 2.2,
  spawnIntervalSeconds: {
    mudah: 15,
    sedang: 11,
    sulit: 8,
  } satisfies Record<DifficultyId, number>,
  patientPatienceSeconds: {
    mudah: 75,
    sedang: 58,
    sulit: 44,
  } satisfies Record<DifficultyId, number>,
  counselingTimeLimitSeconds: {
    mudah: 24,
    sedang: 18,
    sulit: 13,
  } satisfies Record<DifficultyId, number>,
  rewards: {
    dispenseMoney: 25,
    dispenseKacauRelief: 8,
    counselingCorrectMoral: 6,
    counselingCorrectMoney: 20,
    counselingCorrectKacauRelief: 5,
    fastServePatienceRatio: 0.55,
    fastServeMoneyBonus: 10,
  },
  penalties: {
    acceptRxStaminaCost: 2,
    pickDrugStaminaCost: 4,
    wrongLasaMoral: 10,
    wrongLasaKacau: 12,
    wrongGenericMoral: 6,
    wrongGenericKacau: 8,
    counselingWrongMoral: 8,
    counselingWrongKacau: 7,
    patientWalkoutMoral: 12,
    patientWalkoutKacau: 16,
  },
  /**
   * Rekan apoteker (Doc Towa) membuka loket DISPENSING 2 saat antrean ramai (D-41).
   * Ia melayani satu pasien sekali jalan; pasien itu keluar tanpa menambah skor pemain.
   */
  bantuanLoket: {
    /** Jumlah pasien di antrean (termasuk yang sedang dilayani pemain) agar loket 2 dibuka. */
    ambangAntrean: { mudah: 3, sedang: 4, sulit: 4 } satisfies Record<DifficultyId, number>,
    /** Lama rekan melayani satu pasien di loket 2 (detik). */
    lamaLayanDetik: { mudah: 9, sedang: 11, sulit: 13 } satisfies Record<DifficultyId, number>,
  },
  /**
   * Pasangan pasien Riel & Rein (D-49): selalu datang bersamaan, memilih dua kursi tunggu yang
   * bersebelahan, dan berjalan/menunggu berdekatan kecuali saat salah satu sedang antre/dilayani obat di loket.
   */
  pasanganPasien: {
    anggota: ["riel", "rein"] as const,
    /** Selisih jarak maksimal saat berjalan bersama menuju kursi atau pintu keluar (tile). */
    jarakJalanBersamaMaksTile: 1.55,
    /** Jeda percobaan ulang spawn bila seluruh karakter pasien unik masih tampil di layar (detik). */
    jedaTungguSlotUnikDetik: 0.35,
  },
} as const;

export const ROLE_WORKFLOW_BALANCE = {
  initialSpawnDelaySeconds: 1.4,
  spawnIntervalSeconds: {
    mudah: 14,
    sedang: 10,
    sulit: 7.5,
  } satisfies Record<DifficultyId, number>,
  orderPatienceSeconds: {
    mudah: 72,
    sedang: 55,
    sulit: 42,
  } satisfies Record<DifficultyId, number>,
  statOrderPatienceFactor: 0.72,
  maxPendingOrders: 4,
  gudangBatchOptionsCount: 3,
  rawatInapStatProbability: 0.42,
  rawatInapPhoneOrderEveryN: 3,
  vasDriveThruMatchProbability: 0.65,
  vasMailColdChainProbability: 0.42,
  packingTargetQuantities: [10, 14, 15, 20, 25, 30] as const,
  packingStepButtons: [5, 1, -1] as const,
  ppeRequiredSteps: 4,
  rewards: {
    taskCompleteMoney: 40,
    statBonusMoney: 18,
    taskCompleteMoral: 5,
    taskCompleteKacauRelief: 11,
  },
  penalties: {
    stepStaminaCost: 4,
    heavyStepStaminaCost: 6,
    mistakeMoral: 8,
    mistakeKacau: 10,
    expiredOrderMoral: 11,
    expiredOrderKacau: 15,
  },
} as const;

export const EVENT_BALANCE = {
  initialDelaySeconds: 18,
  minIntervalSeconds: {
    mudah: 36,
    sedang: 27,
    sulit: 20,
  } satisfies Record<DifficultyId, number>,
  choiceTimeoutSeconds: {
    mudah: 22,
    sedang: 17,
    sulit: 13,
  } satisfies Record<DifficultyId, number>,
  timeoutPenalty: {
    moral: -7,
    kacau: 11,
  },
  deltas: {
    smallGain: 5,
    mediumGain: 9,
    largeGain: 15,
    smallCost: -5,
    mediumCost: -9,
    largeCost: -14,
    moneySmall: 15,
    moneyMedium: 30,
    chaosReliefSmall: -6,
    chaosReliefMedium: -11,
    chaosSpikeSmall: 7,
    chaosSpikeMedium: 13,
  },
} as const;

/** NPC staf yang bekerja di ruangannya dan "sadar" saat butuh karakter pemain (D-34). */
export const NPC_SADAR_BALANCE = {
  /** Kecepatan jalan staf (tile per detik), sedikit lebih santai dari pemain. */
  kecepatanTilePerDetik: 2.6,
  /** Lama berdiam di titik kerja per jenis aktivitas, [min, maks] detik. */
  lamaAktivitasDetik: {
    melayani: [7, 12],
    stok: [3, 6],
    catat: [4, 8],
    antar: [4, 7],
  },
  /** Peluang kembali ke meja asal setelah satu aktivitas selesai. */
  peluangKembaliKeMeja: 0.45,
  /** Jarak (tile) yang dianggap sudah sampai di sebelah karakter pemain atau rekan. */
  jarakSampaiTile: 1.15,
  /** Batas waktu staf berjalan mencari karakter; lewat ini ia memanggil dari tempatnya. */
  batasWaktuDatangDetik: 9,
  /** Batas waktu staf berjalan lintas ruangan lewat pintu di peta gabungan (`datang_jauh`). */
  batasWaktuDatangJauhDetik: 25,
  /** Selang hitung ulang jalur saat karakter pemain berpindah. */
  selangRencanaUlangDetik: 0.5,
  /** Lama dua staf bertukar pesan sebelum rekan yang senggang berangkat. */
  lamaObrolanRekanDetik: 1.1,
  /** Lama paket berpindah antara meja dan tangan kurir saat diambil/ditaruh (D-42). */
  lamaGerakPaketDetik: 0.45,
  /** Paket paling banyak yang terlihat menumpuk di satu meja. */
  paketMaksPerMeja: 3,
} as const;

/** Pemeriksaan server atas rincian & log aksi shift saat skor dikirim (D-35). */
export const VALIDASI_SKOR_BALANCE = {
  /** Kelonggaran jam: waktu bermain boleh melebihi umur token shift sebanyak ini (detik). */
  kelonggaranJamDetik: 10,
  /** Tambahan jumlah layanan di atas laju maksimum per menit (awal shift, pembulatan). */
  kelonggaranLayanan: 3,
  /** Batas atas Uang akhir: per pasien dilayani, per pertanyaan, per menit bermain, dan dasar. */
  uangMaksPerLayanan: 120,
  uangMaksPerPertanyaan: 30,
  uangMaksPerMenit: 60,
  uangDasar: 100,
  /** Pertanyaan konseling paling banyak per aksi (layanan + kesalahan) ditambah dasar. */
  pertanyaanPerAksi: 2,
  pertanyaanDasar: 10,
  /** Panjang log maksimum per jenis dan batas badan permintaan skor (byte). */
  logMaks: 1500,
  badanMaksByte: 24 * 1024,
} as const;

export const DIFFICULTY_SCORE_MULTIPLIER: Record<DifficultyId, number> = {
  mudah: 0.8,
  sedang: 1.0,
  sulit: 1.5,
};

export const SHIFT_LENGTH_SCORE_MULTIPLIER: Record<ShiftLengthId, number> = {
  pendek: 0.75,
  sedang: 1.0,
  penuh: 1.35,
};

export const SCORING_BALANCE = {
  pointsPerServed: 120,
  pointsPerCorrectAnswer: 60,
  accuracyPerfectBonus: 180,
  pointsPerRemainingStatUnit: 3,
  pointsPerMoneyUnit: 2,
  penaltyPerMistake: 80,
  earlyGameOverMultiplier: 0.55,
  starThresholds: {
    oneStar: 350,
    twoStars: 750,
    threeStars: 1200,
  },
  minTasksPerRealMinuteBound: 18,
  maxPossibleScoreHardCap: 1_000_000,
} as const;

/**
 * Lab Racik (Fase E): pesanan racikan muncul di alur Kasir & Packing.
 * Semua angka mini-game racik ada di sini; satuan takaran adalah "bagian" (unit permainan, bukan dosis klinis).
 */
export const LAB_BALANCE = {
  /** Peluang satu pesanan baru berupa racikan. */
  peluangRacikan: {
    mudah: 0.22,
    sedang: 0.28,
    sulit: 0.34,
  } satisfies Record<DifficultyId, number>,
  /** Paling banyak pesanan racikan yang menunggu bersamaan di antrean. */
  maksRacikanAntre: 2,
  /** Pesanan racikan pertama tidak muncul sebelum detik ini (beri waktu pemanasan). */
  jedaAwalDetik: 20,
  /** Tambahan kesabaran pasien/pesanan racikan karena butuh waktu meracik. */
  bonusKesabaranDetik: {
    mudah: 60,
    sedang: 52,
    sulit: 45,
  } satisfies Record<DifficultyId, number>,
  /** Waktu ideal menyelesaikan mini-game (detik waktu nyata). */
  targetDetik: {
    mudah: 45,
    sedang: 40,
    sulit: 35,
  } satisfies Record<DifficultyId, number>,
  /** Tingkat kesulitan resep tertinggi yang boleh muncul pada tiap level. */
  kesulitanResepMaks: {
    mudah: 1,
    sedang: 2,
    sulit: 3,
  } satisfies Record<DifficultyId, 1 | 2 | 3>,
  takar: {
    /** Langkah tombol +/− dalam bagian. */
    langkah: 0.5,
    /** Batas atas penggeser takaran = target × faktor ini (dibulatkan). */
    faktorMaksSlider: 2,
  },
  campur: {
    /** Tambahan homogenitas per ketukan ritmis. */
    perKetuk: 0.09,
    /** Tambahan homogenitas per detik saat ditahan/diaduk. */
    perDetikTahan: 0.34,
  },
  nilai: {
    /** Pengurangan skor per bahan salah ambil (jebakan nama mirip). */
    penaltiSalahAmbil: 0.15,
    /** Pengurangan skor bila urutan memasukkan bahan tidak sesuai resep. */
    penaltiUrutan: 0.12,
    /** Pengurangan skor per wadah/etiket salah. */
    penaltiSalahKemas: 0.1,
    /** Pengurangan skor maksimum karena waktu (tercapai pada 2× target). */
    penaltiWaktuMaks: 0.2,
    ambangTigaBintang: 0.85,
    ambangDuaBintang: 0.6,
  },
  /** Efek ke statistik saat racikan diserahkan, menurut jumlah bintang. */
  efek: {
    1: { moral: -4, uang: 10, kacau: 6, stamina: -4 },
    2: { moral: 3, uang: 30, kacau: -4, stamina: -4 },
    3: { moral: 7, uang: 45, kacau: -8, stamina: -4 },
  } satisfies Record<1 | 2 | 3, { moral: number; uang: number; kacau: number; stamina: number }>,
  /**
   * Racikan grosir khusus Ruang Packing: resep yang sama dibuat dalam batch berlipat.
   * Target takaran dikali `kali`, toleransi mutlak tetap, jadi makin besar batch makin
   * sulit tepat. Satuan tetap "bagian" permainan, bukan dosis klinis.
   */
  grosir: {
    /** Peluang pesanan racikan di Packing berupa batch grosir. */
    peluang: {
      mudah: 0.3,
      sedang: 0.45,
      sulit: 0.6,
    } satisfies Record<DifficultyId, number>,
    /** Kelipatan batch terbesar yang boleh muncul per tingkat. */
    kaliMaks: {
      mudah: 2,
      sedang: 2,
      sulit: 3,
    } satisfies Record<DifficultyId, 2 | 3>,
    /** Batas kelipatan yang diterima penilai (saringan masukan). */
    kaliBatas: 3,
    /** Tambahan waktu ideal per kelipatan di atas 1 (proporsi dari target waktu). */
    tambahWaktuPerKali: 0.35,
    /** Tambahan kesabaran pesanan per kelipatan di atas 1 (detik). */
    tambahKesabaranPerKali: 20,
    /** Tambahan uang saat diserahkan per kelipatan di atas 1, bila minimal 2★. */
    bonusUangPerKali: 20,
  },
  /**
   * Ruang Packing meracik lebih sulit daripada Kasir: resep tingkat lebih tinggi
   * boleh muncul lebih awal, dan pesanan racikan lebih sering.
   */
  packing: {
    kesulitanResepMaks: {
      mudah: 2,
      sedang: 3,
      sulit: 3,
    } satisfies Record<DifficultyId, 1 | 2 | 3>,
    peluangRacikan: {
      mudah: 0.26,
      sedang: 0.34,
      sulit: 0.42,
    } satisfies Record<DifficultyId, number>,
  },
  /** Syarat pencapaian yang membuka resep di buku resep saku. */
  pencapaian: {
    pasienTanpaSalahSatuShift: 5,
    jawabanBenarTotal: 10,
    racikanTotal: 5,
    tigaBintangTotal: 3,
    pasienTanpaWalkoutSatuShift: 8,
    bintangMinRacikSulit: 2,
  },
} as const;

export const BADGE_BALANCE = {
  minServedForZeroMistake: 3,
  counselorStreakTarget: 5,
  calmWardMaxKacau: 20,
  highMoraleMin: 90,
  fastCounterMinServed: 5,
  totalRolesCount: 5,
} as const;

export function getGameMinutesPerRealSecond(
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
): number {
  return (
    SHIFT_CLOCK_BALANCE.baseGameMinutesPerRealSecond[shiftLength] *
    SHIFT_CLOCK_BALANCE.difficultyClockFactor[difficulty]
  );
}

export function getEstimatedShiftRealMinutes(
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
): number {
  const rate = getGameMinutesPerRealSecond(difficulty, shiftLength);
  const seconds = SHIFT_CLOCK_BALANCE.totalGameMinutes / rate;
  return Math.max(1, Math.round(seconds / 60));
}

export function computeMaxPlausibleMetrics(
  _role: RoleId,
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
): { maxServed: number; maxScore: number } {
  const rate = getGameMinutesPerRealSecond(difficulty, shiftLength);
  const realMinutes = SHIFT_CLOCK_BALANCE.totalGameMinutes / rate / 60;
  const maxServed = Math.ceil(
    realMinutes * SCORING_BALANCE.minTasksPerRealMinuteBound + 10,
  );
  const rawMax =
    maxServed *
      (SCORING_BALANCE.pointsPerServed +
        SCORING_BALANCE.pointsPerCorrectAnswer +
        80) +
    SCORING_BALANCE.accuracyPerfectBonus +
    400 * SCORING_BALANCE.pointsPerRemainingStatUnit;
  const scaledMax = Math.ceil(
    rawMax *
      DIFFICULTY_SCORE_MULTIPLIER[difficulty] *
      SHIFT_LENGTH_SCORE_MULTIPLIER[shiftLength],
  );
  return {
    maxServed,
    maxScore: Math.min(SCORING_BALANCE.maxPossibleScoreHardCap, scaledMax),
  };
}

/**
 * Kampanye "7 Hari di Apotek". Roadmap hari ada di `lib/game/kampanye.ts` (ringkasannya di README);
 * semua angka penyesuaiannya di sini.
 *
 * Kesulitan efektif: tingkat yang dipilih di lobby adalah titik awal. Mulai `hariNaikTingkat`
 * tingkatnya naik satu (Mudah → Sedang, Sedang → Sulit). Sulit tidak punya tingkat di atasnya,
 * jadi tekanannya naik lewat pengali hari saja (jeda event & batas waktu pilihan makin pendek).
 */
export const KAMPANYE_BALANCE = {
  jumlahHari: 7,
  /** Hari pertama yang memakai tingkat satu di atas pilihan lobby. */
  hariNaikTingkat: 5,
  /**
   * Per hari (indeks 0 = Hari 1):
   * - `pengaliJedaEvent`: dikali jeda antarevent acak (< 1 = event lebih sering).
   * - `pengaliWaktuPilih`: dikali batas waktu memilih jawaban event (< 1 = lebih singkat).
   * - `jamEventKhusus`: jam-game (menit sejak 00:00) event khusus hari itu dimulai.
   * - `bobotTema`: bobot pilihan event acak yang sesuai tema hari dibanding event lain (bobot 1).
   */
  perHari: [
    { pengaliJedaEvent: 1.3, pengaliWaktuPilih: 1.15, jamEventKhusus: 9 * 60 + 30, bobotTema: 2 },
    { pengaliJedaEvent: 1.15, pengaliWaktuPilih: 1.1, jamEventKhusus: 10 * 60, bobotTema: 3 },
    { pengaliJedaEvent: 1.05, pengaliWaktuPilih: 1.0, jamEventKhusus: 10 * 60 + 30, bobotTema: 3 },
    { pengaliJedaEvent: 0.95, pengaliWaktuPilih: 1.0, jamEventKhusus: 11 * 60, bobotTema: 3 },
    { pengaliJedaEvent: 1.0, pengaliWaktuPilih: 1.0, jamEventKhusus: 9 * 60 + 45, bobotTema: 3 },
    { pengaliJedaEvent: 0.9, pengaliWaktuPilih: 0.95, jamEventKhusus: 10 * 60 + 15, bobotTema: 4 },
    { pengaliJedaEvent: 0.8, pengaliWaktuPilih: 0.9, jamEventKhusus: 9 * 60 + 15, bobotTema: 4 },
  ],
  /** Event khusus tidak menunggu lebih dari ini (detik nyata) bila ada modal lain yang terbuka. */
  /** Bintang minimal agar hari dianggap lulus (0 = cukup bertahan sampai jam 17:00). */
  bintangLulusMin: 0,
} as const;

/** HP dalam game: animasi angkat & bantuan unit. */
export const PONSEL_BALANCE = {
  /** Lama karakter mengangkat HP sebelum layar HP muncul (ms) dan lama menurunkannya. */
  angkatMs: 320,
  turunMs: 240,
  /** Lama panel HP meluncur naik/turun (ms). */
  panelMs: 280,
  /** Ukuran gambar HP kecil di tangan karakter (piksel logis) dan posisinya relatif kotak sprite. */
  gambar: { lebar: 10, tinggi: 15, tangan: { x: 0.64, y: 0.74 }, wajah: { x: 0.6, y: 0.56 } },
  /** Satu unit hanya bisa dimintai bantuan sekali per jeda ini (detik bermain). */
  jedaBantuanDetik: 75,
  /** Efek bantuan tiap unit ke statistik (dipakai sekali per jeda). */
  bantuan: {
    towa: { kacau: -10, moral: 3 },
    ezra: { stamina: 14, tenaga: 4 },
    ciel: { kacau: -6, stamina: 6 },
    sooda: { moral: 7, tenaga: 6 },
    don: { moral: 5, kacau: -5 },
  } satisfies Record<StaffCharacterId, Partial<Record<"tenaga" | "stamina" | "moral" | "uang" | "kacau", number>>>,
  /** Panjang catatan maksimum (karakter). */
  catatanMaks: 600,
} as const;

/**
 * Suasana ruangan saat event: event tertentu benar-benar mengubah tampilan ruangan
 * (listrik padam = gelap + senter, alarm cold chain = lampu merah berdenyut, dst.).
 * Durasi dihitung dalam menit-game setelah pilihan event diambil.
 */
export const SUASANA_BALANCE = {
  /** Lama masuk/keluar suasana (detik nyata) agar perubahan cahaya tidak patah. */
  lamaTransisiDetik: { masuk: 1.2, keluar: 2.5 },
  /** Menit-game suasana masih bertahan setelah event diputuskan. */
  durasiSetelahPilihMenit: {
    padam: 45,
    layar_gangguan: 25,
    alarm_dingin: 20,
    tegang: 15,
    darurat: 40,
    inspeksi: 30,
    sambutan: 20,
  },
  /** Batas aman bila pemain belum memutuskan (menit-game sejak suasana mulai). */
  batasTanpaPilihanMenit: 120,
  padam: {
    /** Kepekatan gelap di luar sorot senter (0..1). */
    kegelapan: 0.86,
    warnaGelap: [6, 8, 20],
    /** Jari-jari sorot senter (tile) dan bagian tengah yang terang penuh (0..1). */
    radiusSenterTile: 2.3,
    intiTerang: 0.35,
    /** Sorot sedikit maju ke arah hadap karakter (tile). */
    majuSorotTile: 0.6,
    /** Kedip halus senter (bagian radius) dan kecepatannya (radian per detik). */
    kedipSenter: 0.03,
    kecepatanKedipSenter: 7,
    warnaSorot: [255, 236, 190],
    alphaSorot: 0.12,
    /** Lemari pendingin tetap menyala dari genset; lampu & layar mati. */
    pengaliSumber: { layar: 0, lampu: 0, dingin: 1.6 },
  },
  layarGangguan: {
    warna: [255, 176, 72],
    alpha: 0.34,
    radius: 40,
    /** Kedip cepat layar yang lambat/macet (radian per detik). */
    kecepatan: 19,
  },
  alarmDingin: {
    warna: [255, 64, 64],
    alpha: 0.42,
    radius: 70,
    /** Denyut lampu alarm (radian per detik). */
    kecepatan: 5,
    /** Rona merah tipis di tepi layar agar terasa walau lemari pendingin di luar pandangan. */
    vinyet: 0.1,
  },
  tegang: { warna: [214, 60, 60], alphaMaks: 0.16, kecepatan: 2.6 },
  darurat: { warna: [230, 40, 40], alphaMaks: 0.28, kecepatan: 4.2 },
  inspeksi: { warna: [214, 232, 255], alpha: 0.1 },
  sambutan: { warna: [255, 214, 120], alpha: 0.1 },
} as const;

/** Kerja berpasangan dan antar barang lintas ruangan (kurir benar-benar berjalan lewat pintu). */
export const PASANGAN_KERJA_BALANCE = {
  /** Paket kiriman paling banyak yang menumpuk di RECEIVING DOCK Gudang. */
  maksPaketDiDock: 3,
  /** Jeda sebelum kurir berangkat lagi setelah pulang (detik), agar tidak bolak-balik terus. */
  jedaBerangkatDetik: 2,
  /** Batas aman perjalanan satu arah (detik); lewat dari ini kurir dipulangkan lewat jalur ulang. */
  batasPerjalananDetik: 60,
} as const;
