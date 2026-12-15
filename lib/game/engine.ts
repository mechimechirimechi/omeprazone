import { fontKanvas } from "./font-kanvas";
import {
  type AssetRegistry,
  drawAtlasRegionOrPlaceholder,
  drawSpriteFrameOrPlaceholder,
  type FacingDirection,
  getCharacterAssetId,
  getChibiPatientAssetId,
  isStaffCharacter,
  aturSkalaPiksel,
  snapPiksel,
} from "./assets";
import { playGameSfx, syncPhoneRing } from "./audio";
import { type BadgeId, evaluateNewlyUnlockedBadges } from "./badges";
import {
  CAMERA_BALANCE,
  CANVAS_BALANCE,
  GUIDE_BALANCE,
  DYNAMIC_LIGHT_BALANCE,
  SUASANA_BALANCE,
  LAB_ANIM_BALANCE,
  LIGHTING_BALANCE,
  type CharacterId,
  type DifficultyId,
  EVENT_BALANCE,
  PONSEL_BALANCE,
  getGameMinutesPerRealSecond,
  MOVEMENT_BALANCE,
  NPC_SADAR_BALANCE,
  type ChibiCharacterId,
  type StaffCharacterId,
  type RekanKerjaId,
  PASANGAN_KERJA_BALANCE,
  STAFF_CHARACTER_IDS,
  PATIENT_CHARACTER_IDS,
  type PatientCharacterId,
  PHONE_BALANCE,
  petunjukStasiun,
  BANTUAN_MUDAH_BALANCE,
  type RoleId,
  SEAT_ANIM_BALANCE,
  SHADOW_BALANCE,
  SHIFT_CLOCK_BALANCE,
  type ShiftLengthId,
  STAT_BALANCE,
  TUTORIAL_BALANCE,
  PERABOT_MELEBAR,
  spritePemain,
  type SpritePemainId,
} from "./balance";
import { teksEventUntukPembicara } from "./kahoca";
import { NAMA_POTRET_TAMU, POTRET_EVENT } from "./potret";
import {
  PEMBICARA_EVENT,
  cariEventKampanye,
  pickNextRandomEvent,
  RANDOM_EVENTS,
  type RandomGameEvent,
} from "./events";
import type {
  ActiveGameplayModal,
  GameplayModalAction,
  PatientPhase,
  QueuedVisualNpc,
  RoleControllerCallbacks,
  RoleSessionController,
  SeatedActionKind,
  ShiftRecapData,
} from "./gameplay-types";
import {
  alphaTarget,
  buildRoomInteractableRegistry,
  type EntityId,
  findBestInteractableInRange,
  type InteractableEntity,
  VisualHintSystem,
} from "./hints";
import {
  GameKeyboardInput,
  isConfirmCode,
  isPauseCode,
  TOMBOL_PONSEL,
} from "./input";
import { jenisSumberCahaya, type JenisSumberCahaya, warnaSiklusHari } from "./cahaya";
import { InputGerakTerpadu } from "./input-terpadu";
import {
  batasKamera,
  type BatasDunia,
  DUNIA_SATU_RUANG,
  hitungUkuranPandang,
  langkahKamera,
  layarKeDunia,
  targetKamera,
  type InsetPandang,
  type PosisiKamera,
  type UkuranPandang,
} from "./kamera";
import {
  alphaTitik,
  bantuanSetengahWaktu,
  titikSepanjangJalur,
  type TitikPemandu,
} from "./pemandu";
import {
  denyut,
  majukanSuasana,
  mulaiSuasana,
  pengaliSumberCahaya,
  suasanaMasihBerlaku,
  tandaiEventSelesai,
  type KeadaanSuasana,
} from "./suasana";
import {
  bangunPetaDunia,
  bisaDipijakDunia,
  cariJalurDunia,
  geserStasiun,
  periksaAksesStasiun,
  PINTU_LUAR,
  ruteDariLuarGedung,
  type PetaDunia,
  type RuangDunia,
  ruangDiTile,
  tilePintuRuang,
} from "./peta-dunia";
import { e2eEventAcakMati, isE2eMode } from "./e2e";
import { bangunPintuDunia, perbaruiPintu, sudutDaun, type PintuDunia, type TitikAktor } from "./pintu-ruang";
import { gambarDaunPintu, gambarTembokRuang, TEMBOK_BALANCE, WARNA_TEMBOK } from "./tembok-ruang";
import { findPathAStar, type GridPoint, isWalkableTile } from "./pathfinding";
import { PengarahCutscenePengenalan } from "./pengenalan-cutscene";
import {
  arahHadap,
  caraNpcMenghubungi,
  gerakkanStafSepanjangJalur,
  ID_ASET_KE_TOKOH,
  type KedatanganStaf,
  permukaanDepan,
  PengaturStaf,
  perantaraKeluhanPasien,
  type StafHidup,
  sudahSampai,
  UNIT_TUGAS_STAF,
  unitAsalPenelepon,
} from "./kesadaran-npc";
import {
  denahDenganRekan,
  PASANGAN_KERJA,
  pilihPengantar,
  rekanSiap,
  TITIK_AMBIL_KIRIMAN,
} from "./pasangan-kerja";
import { PhoneStateMachine, sedangBerbunyi } from "./phone";
import {
  buildWalkableForActor,
  buildWalkableMatrix,
  createRoleSessionController,
  type FloorTheme,
  getRoleRoomLayout,
  type PaketDibawa,
  type RoleRoomLayout,
  type RoomPropPlacement,
  type RoomStation,
  type StaffOrVehiclePlacement,
  type TitikKerjaStaf,
  type TumpukanPaket,
  type WaitingSeat,
} from "./roles";
import { kaliAman, nilaiRacik, type RingkasanRacik } from "./racik";
import { ambilResep } from "./recipes";
import {
  catatPeristiwaResep,
  type PeristiwaResep,
  progresKosong,
  type ProgresResep,
  resepTerbuka,
  resepTerbukaUntuk,
} from "./resep-progress";
import { calculateShiftScoreBreakdown } from "./scoring";
import {
  type FloorClipBounds,
  gambarBayanganDiPermukaan,
  renderShadowAndSeatDebug,
  renderShadows,
  type ShadowSpec,
} from "./shadows";
import { type AtlasSpriteKey, OWNER_SPRITE_ATLAS } from "./sprites-atlas";
import {
  applyPantryRecovery,
  applyPassiveStatTick,
  applyStatDelta,
  checkEarlyGameOver,
  createInitialStats,
  type EarlyGameOverReason,
  type ShiftStats,
} from "./stats";
import {
  type LangkahTutorial,
  type NamaEventTutorial,
  SOROT_PENANDA_LANTAI,
  TutorialDirector,
} from "./tutorial";
import { ambilTeks, formatTeks, type Locale } from "@/lib/teks";
import type { HudSnapshot } from "@/lib/store/game-store";
import type { AturanHariKampanye } from "./kampanye";

export interface EngineInitOptions {
  canvas: HTMLCanvasElement;
  assets: AssetRegistry;
  character: CharacterId;
  role: RoleId;
  difficulty: DifficultyId;
  shiftLength: ShiftLengthId;
  locale: Locale;
  unlockedBadges: readonly string[];
  completedRolesHistory: readonly RoleId[];
  isTutorial?: boolean;
  getSfxVolume?: () => number;
  getVisualHintsEnabled?: () => boolean;
  isExternalOverlayOpen?: () => boolean;
  onToggleHowToPlay?: () => void;
  onToggleHp?: () => void;
  onToggleMute?: () => boolean;
  /** Pintasan Q: buka/tutup HP. `bolehBuka` false = hanya boleh menutup. Mengembalikan true bila ditangani. */
  onTogglePonsel?: (bolehBuka: boolean) => boolean;
  onModalKeyCode?: (code: string, event: KeyboardEvent) => boolean;
  /** Dipanggil sekali saat tutorial selesai (`true`) atau dilewati (`false`). */
  onTutorialFinished?: (completed: boolean) => void;
  onPersistOutcome: (
    role: RoleId,
    finalScore: number,
    earlyGameOverReason: EarlyGameOverReason | null,
    newBadges: readonly BadgeId[],
  ) => boolean;
  onHudSnapshot: (snapshot: HudSnapshot) => void;
  /** Progres buku resep (pencapaian Lab Racik) saat shift dimulai. */
  progresResep?: ProgresResep;
  /** Dipanggil setiap kali progres buku resep berubah (pencapaian baru). */
  onProgresResep?: (progres: ProgresResep) => void;
  /** Aturan hari kampanye "7 Hari di Apotek" (null/absen = shift bebas). */
  kampanye?: AturanHariKampanye | null;
  /** Dipanggil sekali ketika hari kampanye berakhir (tamat jam atau akhir dini). */
  onHariKampanyeSelesai?: (hasil: { skor: number; bintang: 0 | 1 | 2 | 3; akhirDini: boolean }) => void;
}

/** Hasil meminta bantuan unit lewat HP. */
export type HasilBantuanUnit =
  | { ok: true; pesan: string }
  | { ok: false; alasan: "jeda" | "selesai"; sisaDetik: number };

interface MutablePlayer {
  x: number;
  y: number;
  facing: FacingDirection;
  moving: boolean;
  path: GridPoint[];
  animTime: number;
  pendingStation: RoomStation | null;
  pendingCustomAction: {
    stationId: string;
    interactTile: GridPoint;
  } | null;
}

interface MutableAmbientPatient {
  id: string;
  patientId: PatientCharacterId;
  x: number;
  y: number;
  facing: FacingDirection;
  defaultFacing: FacingDirection;
  moving: boolean;
  path: GridPoint[];
  waypoints: readonly GridPoint[];
  waypointIndex: number;
  waitTimerSeconds: number;
  animTime: number;
  idlePose: "idle" | "phone" | "sit3";
  seatPhase: "roaming" | "toSeat" | "sitting" | "seated" | "standing";
  seatId: string | null;
  seatRow: number | null;
  seatFacing: FacingDirection;
  approachTile: GridPoint | null;
  seatAnchorPos: { x: number; y: number } | null;
  transitionFrom: { x: number; y: number };
  transitionTo: { x: number; y: number };
  transitionProgress: number;
  seatedPose: SeatedActionKind | undefined;
  nextRandomActionTimer: number;
  activeRandomActionRemaining: number;
}

/** Jenis item yang diurutkan menurut Y saat render (kolam objek, tanpa closure per frame). */
const JENIS_GAMBAR = {
  stasiun: 0,
  prop: 1,
  dudukan: 2,
  sandaran: 3,
  staf: 4,
  pasienLatar: 5,
  antrean: 6,
  pemain: 7,
  paket: 8,
  daunPintu: 9,
} as const;
type JenisGambar = (typeof JENIS_GAMBAR)[keyof typeof JENIS_GAMBAR];

interface ItemGambarUrut {
  sortY: number;
  jenis: JenisGambar;
  obj: unknown;
}

/** Satu daun pintu antar ruangan (engsel & arah tertutup tetap; sudut dari bukaan pintunya). */
interface DaunPintu {
  pintu: PintuDunia;
  engselX: number;
  engselY: number;
  /** Arah daun saat tertutup (sepanjang garis pintu). */
  tutupX: number;
  tutupY: number;
  panjang: number;
  tinggi: number;
}

const bandingkanUrutanY = (a: ItemGambarUrut, b: ItemGambarUrut): number => a.sortY - b.sortY;

/** Posisi pemain semu di luar ruangan (staf tetangga hanya menjalankan rutinitas). */
const LUAR_RUANG = { x: -1000, y: -1000 } as const;
/** Kotak kerja staf tetangga relatif ke pojok petak staf (logis): sprite 68 px + gerak naik-turun. */
const KOTAK_STAF_TETANGGA = { kiri: -12, atas: -22, lebar: 72, tinggi: 76 } as const;

/** Ukuran & titik pegang kotak paket kurir (piksel logis; D-42). */
const PAKET_VISUAL = {
  ukuranPx: 24,
  /** Tepi bawah gambar kotak di dalam frame 32 px (kotak tidak memenuhi frame). */
  alasDalamFrame: 0.84,
  /** Tinggi tangan dari kaki saat menghadap depan/samping, dan saat menghadap atas. */
  tanganPx: 14,
  tanganAtasPx: 19,
  tanganSampingPx: 12,
  /** Alas paket di atas meja, sebagai pecahan tile dari tepi atas tile meja. */
  alasDiMeja: 0.42,
  tinggiTumpukPx: 9,
  lengkungPx: 7,
} as const;

/** Staf yang sedang mengantar barang ke ruangan aktif, berjalan sungguhan lewat pintu. */
interface PengantarKiriman {
  staf: StafHidup;
  ruangAsal: RuangDunia;
  fase: "ambil" | "berangkat" | "taruh" | "pulang";
  sisaBatas: number;
}

interface TamuStafJauh {
  staf: StafHidup;
  /** Staf bernama yang dipinjam (yang bicara di cutscene). */
  tokoh: StaffCharacterId;
  ruangAsal: RuangDunia;
  fase: "datang" | "bicara" | "pulang";
  ev: RandomGameEvent | null;
  keluhanPasien: boolean;
  sisaBatas: number;
  jedaRencana: number;
  tujuanTerakhir: GridPoint | null;
}

export class PharmacyGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private assets: AssetRegistry;

  private character: CharacterId;
  /** Sprite pemain sesuai seragam tempat kerja (doc / VAS). */
  private spriteKarakter: SpritePemainId = "susi";
  private role: RoleId;
  private difficulty: DifficultyId;
  private shiftLength: ShiftLengthId;
  private locale: Locale;
  private unlockedBadges: readonly string[];
  private completedRolesHistory: readonly RoleId[];
  private isTutorial: boolean;
  private getSfxVolume: () => number;
  private getVisualHintsEnabled: () => boolean;
  private isExternalOverlayOpen: () => boolean;
  private onToggleHowToPlay?: () => void;
  private onToggleHp?: () => void;
  private onToggleMute?: () => boolean;
  private onTogglePonsel?: (bolehBuka: boolean) => boolean;
  private onModalKeyCode?: (code: string, event: KeyboardEvent) => boolean;
  private onTutorialFinished?: (completed: boolean) => void;
  private onPersistOutcome: EngineInitOptions["onPersistOutcome"];
  private onHudSnapshot: (snapshot: HudSnapshot) => void;

  private layout: RoleRoomLayout;
  private walkable: boolean[][];
  private seats: WaitingSeat[];
  private shadowLayerCanvas: HTMLCanvasElement;
  private debugMode: boolean;
  private hintSystem: VisualHintSystem;
  private keyboardInput: GameKeyboardInput;
  /** Sumber input terpadu: keyboard + joystick analog + tombol aksi sentuh. */
  private readonly inputGerak = new InputGerakTerpadu();
  private hoveredEntityId: EntityId | null = null;
  private lastPointerInteractive = false;
  private nearbyInteractable: InteractableEntity | null = null;
  private roleController: RoleSessionController;
  private player: MutablePlayer;
  private ambientPatients: MutableAmbientPatient[];
  private stats: ShiftStats;

  private clockMinutes: number = SHIFT_CLOCK_BALANCE.startMinutes;
  private bantuanSetengahWaktuDiumumkan = false;
  private paused = false;
  private shiftEnded = false;
  private recapData: ShiftRecapData | null = null;

  // Metrik kinerja shift
  private servedCount = 0;
  private mistakeCount = 0;
  private lasaTrapCount = 0;
  private walkoutCount = 0;
  private correctCounselingCount = 0;
  private totalCounselingCount = 0;
  private currentCounselingStreak = 0;
  private maxCounselingStreak = 0;

  // Modal tingkat engine (Pantri & Random Event)
  private pantryModalOpen = false;
  /** Mini-game Lab Racik yang sedang terbuka (modal tingkat engine). */
  private labRacik: {
    kode: string;
    resepId: string;
    pemesan: string;
    kali: number;
    sesi: number;
    mulaiDetik: number;
  } | null = null;
  private sesiLab = 0;
  /** Buku resep saku (R / tombol HUD) atau lengkap (Perpustakaan) yang sedang terbuka. */
  private bukuResep: { mode: "saku" | "lengkap" } | null = null;
  private progresResep: ProgresResep = progresKosong();
  /** Cache daftar resep terbuka per objek progres (HUD dipancarkan sering). */
  private resepTerbukaCache: { progres: ProgresResep; ids: readonly string[] } | null = null;
  private readonly onProgresResep?: (progres: ProgresResep) => void;
  private readonly peristiwaResepTertunda: PeristiwaResep[] = [];
  private resepBaruBelumDilihat = false;
  /** Detik permainan berjalan (tanpa jeda), dipakai mengukur lama meracik. */
  private detikBermain = 0;
  /** Kampanye 7 hari: aturan hari ini & status event khusus. */
  private readonly kampanye: AturanHariKampanye | null;
  private readonly onHariKampanyeSelesai: EngineInitOptions["onHariKampanyeSelesai"];
  private eventKhususTerjadi = false;
  /** HP dalam game: waktu mulai animasi angkat/turun (ms performa) & arahnya. */
  private ponselDiangkat = false;
  private ponselAnimMulaiMs: number | null = null;
  /** Detik bermain saat tiap unit terakhir dimintai bantuan lewat HP. */
  private readonly bantuanTerakhir = new Map<StaffCharacterId, number>();
  /** Detik bermain saat tiap pasien dilayani / tiap kesalahan (log aksi untuk validasi skor server). */
  private readonly waktuLayani: number[] = [];
  private readonly waktuSalah: number[] = [];
  private pantryCooldownSeconds = 0;

  private activeRandomEvent: RandomGameEvent | null = null;
  /** Suasana ruangan karena event (gelap saat listrik padam, alarm merah, dst.). */
  private suasana: KeadaanSuasana | null = null;
  private suasanaSelesaiDiumumkan = false;
  private activeEventSpeaker: ChibiCharacterId = "towa";
  /** Potret tamu (mis. Edmin) yang menyuarakan event aktif; null = pembicara biasa. */
  private potretEventAktif: (typeof POTRET_EVENT)[string] | null = null;
  private lastRandomEventId: string | null = null;
  private eventSpawnTimerSeconds: number = EVENT_BALANCE.initialDelaySeconds;
  private eventDecisionRemainingSeconds = 0;
  private eventDecisionTotalSeconds = 0;

  private toastText: string | null = null;
  private toastTimerSeconds = 0;
  private forceNextHudSync = false;

  private targetMarker: { col: number; row: number; pulse: number } | null =
    null;
  private worldAnimSeconds = 0;
  private hudSyncAccumulator = 0;
  private e2eTimeScale = 1;
  private renderSkipped = false;

  private rafId: number | null = null;
  private lastTimestampMs: number | null = null;
  private dpr = 1;
  private viewLogicalW: number = CANVAS_BALANCE.logicalWidth;
  private viewLogicalH: number = CANVAS_BALANCE.logicalHeight;
  private viewOffsetX = 0;
  private viewOffsetY = 0;
  /** Kamera (Fase G): pandangan diperbesar dan mengikuti pemain. */
  private pandang: UkuranPandang = {
    skala: 1,
    lebar: CANVAS_BALANCE.logicalWidth,
    tinggi: CANVAS_BALANCE.logicalHeight,
  };
  /** Piksel perangkat per piksel logis (skala CSS × DPR). */
  private skalaRender = 1;
  private kamera: PosisiKamera = { x: 0, y: 0 };
  private kameraSiap = false;
  private insetHud: InsetPandang = { atas: 0, bawah: 0 };
  private dtRender = 0;
  private kunciUkuranKanvas = "";
  /** Persegi dunia yang dicakup cache lapisan statis (kelipatan tile). */
  private rectCache: { x0: number; y0: number; x1: number; y1: number } = {
    x0: 0,
    y0: 0,
    x1: CANVAS_BALANCE.logicalWidth,
    y1: CANVAS_BALANCE.logicalHeight,
  };
  /** Garis bantu: jalur ke tujuan (di-cache per tile pemain & tujuan). */
  private pemandu: { kunci: string; titik: TitikPemandu[]; jalur: GridPoint[] } = {
    kunci: "",
    titik: [],
    jalur: [],
  };
  private spritePendar: HTMLCanvasElement | null = null;
  /** Peta gabungan semua ruangan (null saat tutorial: tutorial tetap satu ruangan). */
  private readonly petaDunia: PetaDunia | null;
  private batasDunia: BatasDunia = DUNIA_SATU_RUANG;
  private readonly lapisanTetangga = new Map<
    RoleId,
    { kanvas: HTMLCanvasElement; kunci: string }
  >();
  /** Staf ruangan tetangga di peta gabungan yang ikut bekerja (rutinitas saja, tanpa event). */
  private readonly stafTetangga = new Map<RoleId, PengaturStaf>();
  private pintuDunia: PintuDunia[] = [];
  private daunPintu: DaunPintu[] = [];
  private readonly titikAktor: TitikAktor[] = [];
  private tokohLoketBantuan: StaffCharacterId | null = null;
  /** Kanvas kerja kecil untuk menggambar & menyinari staf tetangga (dipakai ulang tiap frame). */
  private kanvasStafTetangga: HTMLCanvasElement | null = null;
  private salinanStafTetangga: HTMLCanvasElement | null = null;
  private tetanggaTertunda: { st: RoomStation; pemilik: RoleId } | null = null;
  private tetanggaDekat: { st: RoomStation; pemilik: RoleId } | null = null;
  private ruangPemain: RoleId | null = null;

  private readonly controllerCallbacks: RoleControllerCallbacks;
  /** Kotak plakat nama stasiun yang sudah digambar pada frame ini (x, y, w, h berurutan), dipakai ulang tiap frame. */
  private readonly plakatTerpasang: number[] = [];

  // Mode tutorial (mesin langkah hidup di dalam engine; React hanya menerima tampilan langkah aktif)
  private tutorial: TutorialDirector | null = null;
  private readonly pengenalan: PengarahCutscenePengenalan;
  private tutorialEnded = false;
  private tutorialMarker: GridPoint | null = null;
  private tutorialGuideMoving = false;
  // Telepon klinis: mesin status diam → berdering → diangkat → bicara → menutup
  private readonly phone = new PhoneStateMachine();
  private readonly phoneStation: RoomStation | null;
  private pendingPhoneEvent: RandomGameEvent | null = null;
  /** Staf yang menelepon untuk event yang tertunda (null = telepon klinis biasa). */
  private peneleponTertunda: StaffCharacterId | null = null;
  /** Staf ruangan aktif yang bekerja sesuai tupoksi dan mendatangi karakter saat butuh (null di tutorial). */
  private readonly pengaturStaf: PengaturStaf | null;
  /** Staf ruangan tetangga yang sedang berkunjung lintas ruangan (`datang_jauh`, D-39). */
  private readonly tamuJauh: TamuStafJauh[] = [];
  /** Kurir yang sedang membawa kiriman dari ruangan lain ke ruangan aktif (null bila tidak ada). */
  private pengantar: PengantarKiriman | null = null;
  private jedaPengantar = 0;
  /** Rekan kerja (mis. Edmin, rekan Ezra) yang sprite-nya sudah ada sehingga ikut bekerja. */
  private readonly rekanAktif: RekanKerjaId[];
  private readonly penempatanStafGabungan: StaffOrVehiclePlacement[] = [];
  /** Keterangan cara staf menghubungi karakter untuk cutscene yang sedang tampil. */
  private keteranganEvent: string | null = null;
  private readonly phoneTargets: string[] = [];
  private readonly promptAnchorScratch = { x: 0, y: 0 };
  private readonly tutorialGuide: StaffOrVehiclePlacement = {
    id: "tutorial-guide",
    assetId: "npc-don",
    col: 0,
    row: 0,
    facingRow: 0,
  };

  constructor(options: EngineInitOptions) {
    this.canvas = options.canvas;
    this.ctx = this.canvas.getContext("2d");
    this.assets = options.assets;
    this.character = options.character;
    this.role = options.role;
    this.spriteKarakter = spritePemain(options.character, options.role);
    this.difficulty = options.difficulty;
    this.shiftLength = options.shiftLength;
    this.locale = options.locale;
    this.unlockedBadges = options.unlockedBadges;
    this.completedRolesHistory = options.completedRolesHistory;
    this.isTutorial = options.isTutorial ?? false;
    this.getSfxVolume = options.getSfxVolume ?? (() => 85);
    this.getVisualHintsEnabled = options.getVisualHintsEnabled ?? (() => true);
    this.isExternalOverlayOpen = options.isExternalOverlayOpen ?? (() => false);
    this.onToggleHowToPlay = options.onToggleHowToPlay;
    this.onToggleHp = options.onToggleHp;
    this.onTogglePonsel = options.onTogglePonsel;
    this.onToggleMute = options.onToggleMute;
    this.pengenalan = new PengarahCutscenePengenalan({
      isTutorial: this.isTutorial,
    });
    this.onModalKeyCode = options.onModalKeyCode;
    this.onTutorialFinished = options.onTutorialFinished;
    this.onPersistOutcome = options.onPersistOutcome;
    this.onHudSnapshot = options.onHudSnapshot;
    this.progresResep = options.progresResep ?? progresKosong();
    this.onProgresResep = options.onProgresResep;
    this.kampanye = this.isTutorial ? null : (options.kampanye ?? null);
    this.onHariKampanyeSelesai = options.onHariKampanyeSelesai;

    this.rekanAktif = PASANGAN_KERJA.filter((p) =>
      rekanSiap(p.rekan, (id) => this.assets.get(id)?.status === "loaded"),
    ).map((p) => p.rekan);
    this.layout = denahDenganRekan(getRoleRoomLayout(this.role), this.role, this.rekanAktif);
    this.walkable = buildWalkableMatrix(this.layout);
    this.pengaturStaf = this.isTutorial
      ? null
      : new PengaturStaf(this.layout, this.walkable);
    this.petaDunia = this.isTutorial ? null : bangunPetaDunia(this.role);
    this.daunPintu = this.petaDunia ? this.bangunDaunPintu(this.petaDunia) : [];
    for (const r of this.petaDunia?.ruang ?? []) {
      if (r.aktif || !r.layout.rutinitasStaf) continue;
      this.stafTetangga.set(
        r.role,
        new PengaturStaf(denahDenganRekan(r.layout, r.role, this.rekanAktif), buildWalkableMatrix(r.layout)),
      );
    }
    this.ruangPemain = this.role;
    if (this.petaDunia) {
      const { tileSize, gridOffsetY } = CANVAS_BALANCE;
      const p = this.petaDunia;
      this.batasDunia = {
        x0: p.col0 * tileSize,
        y0: p.row0 * tileSize,
        x1: (p.col0 + p.cols) * tileSize,
        y1: (p.row0 + p.rows) * tileSize + gridOffsetY,
      };
    }
    this.phoneStation =
      this.layout.stations.find((s) => s.id === "phone") ?? null;
    this.seats = (this.layout.seats ?? []).map((cfg) => ({
      ...cfg,
      state: "free" as const,
      occupantId: undefined,
    }));

    this.shadowLayerCanvas =
      typeof document !== "undefined"
        ? document.createElement("canvas")
        : (options.canvas as HTMLCanvasElement);
    this.shadowLayerCanvas.width = CANVAS_BALANCE.logicalWidth;
    this.shadowLayerCanvas.height = CANVAS_BALANCE.logicalHeight;

    this.debugMode =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "1";

    this.roleController = createRoleSessionController(
      this.role,
      this.difficulty,
    );
    // Di peta gabungan kiriman Gudang dibawa kurir dari Unit VAS lewat pintu (tidak ada kurir kembar)
    if (this.petaDunia) {
      this.roleController.aktifkanKurirLintasRuang?.();
      const peta = this.petaDunia;
      const kolomPintuLuar = PINTU_LUAR.posisi[0] ?? 9;
      this.roleController.aturRuteLuarGedung?.((tujuan, hindari) =>
        ruteDariLuarGedung(peta, kolomPintuLuar, tujuan, hindari),
      );
    }
    this.stats = createInitialStats();

    const interactables = buildRoomInteractableRegistry(this.layout.stations);
    this.hintSystem = new VisualHintSystem(interactables, (offCtx, entityId) => {
      const st = this.layout.stations.find((s) => s.id === entityId);
      if (st) {
        this.renderStationSpriteOnly(offCtx, st);
      }
    });

    this.keyboardInput = new GameKeyboardInput({
      isWorldMovementBlocked: () =>
        this.phone.mengunciGerak ||
        this.paused ||
        this.shiftEnded ||
        this.isExternalOverlayOpen() ||
        this.resolveTopActiveModal().kind !== "none",
      onSystemOrModalCode: (code, event) =>
        this.handleSystemOrModalKeyCode(code, event),
      onFocusLost: () => {
        this.inputGerak.bersihkan();
        if (!this.shiftEnded) {
          this.setPaused(true);
        }
      },
    });

    this.player = {
      x: this.layout.spawn.col,
      y: this.layout.spawn.row,
      facing: "down",
      moving: false,
      path: [],
      animTime: 0,
      pendingStation: null,
      pendingCustomAction: null,
    };

    this.ambientPatients = this.layout.patients.map((pt, idx) => ({
      id: pt.id,
      patientId: pt.patientId,
      x: pt.spawn.col,
      y: pt.spawn.row,
      facing: pt.defaultFacing,
      defaultFacing: pt.defaultFacing,
      moving: false,
      path: [],
      waypoints: pt.waypoints,
      waypointIndex: 0,
      waitTimerSeconds: 1.6 + idx * 1.4,
      animTime: idx * 0.43,
      idlePose: pt.idlePose ?? "idle",
      seatPhase: "roaming" as const,
      seatId: null,
      seatRow: null,
      seatFacing: pt.defaultFacing,
      approachTile: null,
      seatAnchorPos: null,
      transitionFrom: { x: pt.spawn.col, y: pt.spawn.row },
      transitionTo: { x: pt.spawn.col, y: pt.spawn.row },
      transitionProgress: 0,
      seatedPose: undefined,
      nextRandomActionTimer: 2.8 + idx * 0.9,
      activeRandomActionRemaining: 0,
    }));

    this.controllerCallbacks = {
      applyStats: (delta) => {
        applyStatDelta(this.stats, delta);
        this.checkAndHandleGameOver();
      },
      showToast: (message) => {
        this.showToast(message);
      },
      recordServed: () => {
        this.servedCount += 1;
        this.waktuLayani.push(Math.round(this.detikBermain * 10) / 10);
        this.peristiwaResepTertunda.push({ jenis: "dilayani" });
        playGameSfx("dispense", this.getSfxVolume());
      },
      recordMistake: (isLasaTrap = false) => {
        this.mistakeCount += 1;
        this.waktuSalah.push(Math.round(this.detikBermain * 10) / 10);
        if (isLasaTrap) {
          this.lasaTrapCount += 1;
        }
        playGameSfx("mistake", this.getSfxVolume());
      },
      recordWalkout: () => {
        this.walkoutCount += 1;
        playGameSfx("walkout", this.getSfxVolume());
      },
      recordCounselingResult: (correct) => {
        this.totalCounselingCount += 1;
        this.peristiwaResepTertunda.push({ jenis: "jawaban", benar: correct });
        if (correct) {
          this.correctCounselingCount += 1;
          this.currentCounselingStreak += 1;
          if (this.currentCounselingStreak > this.maxCounselingStreak) {
            this.maxCounselingStreak = this.currentCounselingStreak;
          }
          playGameSfx("counseling_ok", this.getSfxVolume());
        } else {
          this.currentCounselingStreak = 0;
        }
      },
      requestHudSync: () => {
        this.forceNextHudSync = true;
      },
      emitTutorialEvent: (nama, target) => {
        this.emitTutorialEvent(nama, target);
      },
    };

    if (e2eEventAcakMati()) {
      this.eventSpawnTimerSeconds = Number.POSITIVE_INFINITY;
    }

    if (this.isTutorial) {
      this.setupTutorial();
    }

    this.syncCanvasResolution();
  }

  // ===========================================================================
  // MODE TUTORIAL
  // ===========================================================================

  private setupTutorial(): void {
    this.roleController.configureTutorial?.({
      drugId: TUTORIAL_BALANCE.drugId,
    });
    this.eventSpawnTimerSeconds = Number.POSITIVE_INFINITY;
    this.tutorialGuide.col =
      this.player.x - TUTORIAL_BALANCE.guide.sideOffsetTiles;
    this.tutorialGuide.row = this.player.y;

    const stationIds = new Set(this.layout.stations.map((s) => s.id));
    this.tutorial = new TutorialDirector(stationIds, {
      onMasukLangkah: (langkah) => this.onTutorialStepEnter(langkah),
      onSelesai: () => this.finishTutorial(true),
    });
    this.tutorial.mulai();
  }

  private onTutorialStepEnter(langkah: LangkahTutorial): void {
    this.tutorialMarker = null;
    if (langkah.aksiMasuk === "pasang-penanda") {
      const want = TUTORIAL_BALANCE.floorMarker;
      this.tutorialMarker = isWalkableTile(this.walkable, want.col, want.row)
        ? { col: want.col, row: want.row }
        : { col: this.layout.spawn.col + 3, row: this.layout.spawn.row };
    } else if (langkah.aksiMasuk === "datangkan-pasien") {
      this.roleController.tutorialSpawnPatient?.();
    } else if (langkah.aksiMasuk === "telepon-berdering") {
      this.startPhoneRinging("tutorial");
    }
    this.forceNextHudSync = true;
  }

  private emitTutorialEvent(nama: NamaEventTutorial, target?: string): void {
    if (!this.tutorial || this.tutorialEnded) return;
    if (this.tutorial.terimaEvent(nama, target)) {
      this.forceNextHudSync = true;
    }
  }

  private finishTutorial(completed: boolean): void {
    if (this.tutorialEnded) return;
    this.tutorialEnded = true;
    this.phone.reset();
    // Stat dipulihkan ke nilai awal; skor, lencana, dan papan peringkat tidak disentuh
    this.stats = createInitialStats();
    this.shiftEnded = true;
    this.player.moving = false;
    this.player.path = [];
    this.keyboardInput.clearAll();
    this.setCanvasCursor(false);
    this.activeRandomEvent = null;
    this.pantryModalOpen = false;
    this.onTutorialFinished?.(completed);
  }

  /** Tombol "Lanjut" / "Mulai Main" pada panel tutorial (juga Enter/Spasi). */
  public tutorialLanjut(): void {
    if (!this.tutorial || this.tutorialEnded || this.paused) return;
    if (this.resolveTopActiveModal().kind !== "none") return;
    if (this.tutorial.lanjutKlik() && !this.tutorialEnded) {
      this.emitHudSnapshot();
    }
  }

  /** Tombol "Ulangi petunjuk": tampilkan ulang teks langkah saat ini. */
  public tutorialUlangiPetunjuk(): void {
    if (!this.tutorial || this.tutorialEnded) return;
    this.tutorial.ulangiPetunjuk();
    this.emitHudSnapshot();
  }

  /** Tombol "Lewati tutorial" (setelah konfirmasi di UI). */
  public tutorialLewati(): void {
    if (!this.tutorial) return;
    this.finishTutorial(false);
  }

  private updateTutorial(dt: number): void {
    const tutorial = this.tutorial;
    if (!tutorial) return;

    // Penanda lantai: event "bergerak" saat pemain menginjak penanda
    if (this.tutorialMarker && tutorial.menungguEvent("bergerak")) {
      const d = Math.hypot(
        this.player.x - this.tutorialMarker.col,
        this.player.y - this.tutorialMarker.row,
      );
      if (d <= TUTORIAL_BALANCE.floorMarkerReachRadiusTiles) {
        this.emitTutorialEvent("bergerak", SOROT_PENANDA_LANTAI);
      }
    }

    // Pemandu (apoteker senior) mengikuti pemain dari samping
    const guide = this.tutorialGuide;
    const { gridCols, gridRows } = CANVAS_BALANCE;
    const side = TUTORIAL_BALANCE.guide.sideOffsetTiles;
    let targetX = this.player.x - side;
    if (targetX < 1) targetX = this.player.x + side;
    targetX = Math.min(gridCols - 2, Math.max(1, targetX));
    const targetY = Math.min(gridRows - 2, Math.max(2, this.player.y));
    const dx = targetX - guide.col;
    const dy = targetY - guide.row;
    const dist = Math.hypot(dx, dy);
    const step = TUTORIAL_BALANCE.guide.followSpeedTilesPerSecond * dt;
    this.tutorialGuideMoving = dist > 0.08;
    if (dist > 0.02) {
      const k = Math.min(1, step / dist);
      guide.col += dx * k;
      guide.row += dy * k;
    }
    // Arah hadap (0 bawah, 1 kiri, 2 kanan, 3 atas): ikut arah jalan; saat diam menghadap depan seperti pemain
    guide.facingRow = !this.tutorialGuideMoving
      ? 0
      : Math.abs(dx) >= Math.abs(dy)
        ? dx < 0
          ? 1
          : 2
        : dy < 0
          ? 3
          : 0;
  }

  private openTutorialPhoneEvent(): void {
    const ev =
      RANDOM_EVENTS.find((e) => e.id === TUTORIAL_BALANCE.phoneEventId) ??
      RANDOM_EVENTS[0];
    if (!ev) return;
    this.openRandomEventModal(ev);
  }

  /** Pilih pembicara cutscene: staf sesuai event, atau pasien bernama (utamakan yang tampil di ruangan). */
  private resolveEventSpeaker(ev: RandomGameEvent): ChibiCharacterId {
    const who = PEMBICARA_EVENT[ev.id] ?? "towa";
    if (who !== "pasien") return who;
    const visible = this.roleController
      .getVisualNpcs()
      .map((n) => n.patientId)
      .filter((id): id is PatientCharacterId =>
        (PATIENT_CHARACTER_IDS as readonly string[]).includes(id),
      );
    const pool = visible.length > 0 ? visible : PATIENT_CHARACTER_IDS;
    return pool[Math.floor(Math.random() * pool.length)] ?? "kahoca";
  }

  private openRandomEventModal(
    ev: RandomGameEvent,
    opsi: { pembicara?: ChibiCharacterId; keterangan?: string | null } = {},
  ): void {
    this.picuSuasana(ev);
    this.activeEventSpeaker = opsi.pembicara ?? this.resolveEventSpeaker(ev);
    this.activeRandomEvent = teksEventUntukPembicara(ev, this.activeEventSpeaker);
    this.potretEventAktif = POTRET_EVENT[ev.id] ?? null;
    this.keteranganEvent =
      opsi.keterangan ??
      (this.potretEventAktif
        ? formatTeks(ambilTeks(this.locale).gameplay.npcPotretTamu, {
            nama: NAMA_POTRET_TAMU[this.potretEventAktif.id],
          })
        : null);
    const limit =
      EVENT_BALANCE.choiceTimeoutSeconds[this.difficulty] *
      (this.kampanye?.pengaliWaktuPilih ?? 1);
    this.eventDecisionTotalSeconds = limit;
    this.eventDecisionRemainingSeconds = limit;
    this.keyboardInput.clearAll();
    this.player.moving = false;
    this.forceNextHudSync = true;
  }

  // ===========================================================================
  // TELEPON KLINIS (event telepon, order telepon peran, & tutorial)
  // ===========================================================================

  private startPhoneRinging(sumber: "event" | "peran" | "tutorial"): boolean {
    if (!this.phoneStation) return false;
    if (!this.phone.mulaiBerdering(sumber, this.difficulty, Boolean(this.tutorial))) {
      return false;
    }
    const teksTelepon = ambilTeks(this.locale);
    const penelepon = sumber === "event" ? this.peneleponTertunda : null;
    const unitPenelepon = penelepon ? unitAsalPenelepon(penelepon) : null;
    this.showToast(
      penelepon && unitPenelepon
        ? formatTeks(teksTelepon.telepon.toastDariStaf, {
            nama: teksTelepon.gameplay.namaStaf[penelepon],
            unit: teksTelepon.roles[unitPenelepon].name,
          })
        : teksTelepon.telepon.toastBerdering,
    );
    this.emitTutorialEvent("telepon:berdering");
    this.forceNextHudSync = true;
    return true;
  }

  private answerPhone(): void {
    if (!this.phone.angkat()) return;
    // Dering & getar langsung berhenti; karakter mengangkat gagang ke telinga
    this.player.path = [];
    this.player.pendingStation = null;
    this.player.pendingCustomAction = null;
    this.player.moving = false;
    this.targetMarker = null;
    this.keyboardInput.clearAll();
    if (this.phoneStation) this.faceTowardsStation(this.phoneStation);
    playGameSfx("pickup", this.getSfxVolume());
    this.emitTutorialEvent("telepon:diangkat");
    this.forceNextHudSync = true;
  }

  private openPhoneDialog(sumber: "event" | "peran" | "tutorial" | null): void {
    if (sumber === "event" && this.pendingPhoneEvent) {
      const penelepon = this.peneleponTertunda;
      const unit = penelepon ? unitAsalPenelepon(penelepon) : null;
      const d = ambilTeks(this.locale);
      this.openRandomEventModal(this.pendingPhoneEvent, {
        pembicara: penelepon ?? undefined,
        keterangan:
          penelepon && unit
            ? formatTeks(d.gameplay.npcTelepon, {
                nama: d.gameplay.namaStaf[penelepon],
                unit: d.roles[unit].name,
              })
            : null,
      });
      this.pendingPhoneEvent = null;
      this.peneleponTertunda = null;
    } else if (sumber === "tutorial") {
      this.openTutorialPhoneEvent();
    } else if (sumber === "peran" && this.phoneStation) {
      this.roleController.onStationInteract(
        this.phoneStation.id,
        this.phoneStation.labelKey,
        this.controllerCallbacks,
      );
    }
    this.emitHudSnapshot();
  }

  private updatePhone(dt: number): void {
    if (!this.phoneStation) return;

    // Order telepon peran (Rawat Inap) membuat telepon berdering
    const rolePending = this.roleController.isPhoneCallPending?.() ?? false;
    if (this.phone.status === "diam" && rolePending) {
      this.startPhoneRinging("peran");
    } else if (
      this.phone.status === "berdering" &&
      this.phone.sumber === "peran" &&
      !rolePending
    ) {
      // Order sudah batal/kedaluwarsa: telepon berhenti berdering tanpa penalti tambahan
      this.phone.reset();
      this.forceNextHudSync = true;
    }

    // Dialog telepon selesai dijawab -> menaruh gagang
    if (
      this.phone.status === "bicara" &&
      this.resolveTopActiveModal().kind === "none"
    ) {
      this.phone.tutup();
    }

    const sumber = this.phone.sumber;
    const transisi = this.phone.update(dt);
    if (transisi === "siap-bicara") {
      this.openPhoneDialog(sumber);
    } else if (transisi === "tidak-diangkat") {
      applyStatDelta(this.stats, PHONE_BALANCE.missedPenalty);
      if (sumber === "event") {
        this.pendingPhoneEvent = null;
        this.peneleponTertunda = null;
        this.eventSpawnTimerSeconds =
          this.jedaEventDetik();
      } else if (sumber === "peran") {
        this.roleController.onPhoneCallMissed?.(this.controllerCallbacks);
      }
      playGameSfx("mistake", this.getSfxVolume());
      this.showToast(ambilTeks(this.locale).telepon.toastTidakDiangkat);
      this.checkAndHandleGameOver();
    } else if (transisi === "selesai") {
      this.forceNextHudSync = true;
    }
  }

  /** Pergeseran getar sprite telepon (dibulatkan ke piksel logis). */
  private phoneShakeDx(): number {
    if (this.phone.status !== "berdering") return 0;
    const t = this.phone.lamaBerdering;
    if (!sedangBerbunyi(t)) return 0;
    const { amplitudePx, frequencyHz } = PHONE_BALANCE.shake;
    return Math.round(Math.sin(t * frequencyHz * 2 * Math.PI) * amplitudePx);
  }

  private phoneShakeDy(): number {
    if (this.phone.status !== "berdering") return 0;
    const t = this.phone.lamaBerdering;
    if (!sedangBerbunyi(t)) return 0;
    return Math.round(
      Math.cos(t * PHONE_BALANCE.shake.frequencyHz * Math.PI) * 0.6,
    );
  }

  private renderPhoneRingWaves(ctx: CanvasRenderingContext2D): void {
    const st = this.phoneStation;
    if (!st || this.phone.status !== "berdering") return;
    const t = this.phone.lamaBerdering;
    if (!sedangBerbunyi(t)) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { frameSeconds, drawWidthPx, drawHeightPx, gapPx } =
      PHONE_BALANCE.waves;
    const cx = Math.round(st.col * tileSize + (st.widthTiles * tileSize) / 2);
    // Sedikit di bawah plakat nama agar busur tidak tertutup label stasiun
    const cy = Math.round(gridOffsetY + st.row * tileSize + 12);
    const frame = Math.floor(t / frameSeconds) % 2;
    const top = cy - Math.round(drawHeightPx / 2);
    const label = "ring";

    drawSpriteFrameOrPlaceholder(
      ctx, this.assets, "ui-phone-ring-waves", frame, 0,
      cx + 14 + gapPx, top, drawWidthPx, drawHeightPx, label,
    );
    ctx.save();
    ctx.translate(cx - 14 - gapPx, 0);
    ctx.scale(-1, 1);
    drawSpriteFrameOrPlaceholder(
      ctx, this.assets, "ui-phone-ring-waves", frame, 0,
      0, top, drawWidthPx, drawHeightPx, label,
    );
    ctx.restore();
  }

  /**
   * Gelembung piksel di atas staf ruangan aktif: tanda seru saat membawa kebutuhan ke karakter,
   * titik-titik saat berbicara, dan ikon kecil aktivitas saat melayani pasien.
   */
  private gambarGelembungStaf(ctx: CanvasRenderingContext2D): void {
    const pengatur = this.pengaturStaf;
    if (!pengatur && this.tamuJauh.length === 0) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const diam = this.hintSystem.isReducedMotion();
    const gambarSatu = (s: StafHidup): void => {
      const jenis =
        s.gelembung ?? (s.aktivitas === "melayani" && !s.bergerak ? "layani" : null);
      if (!jenis) return;
      const cx = Math.round(s.sv.col * tileSize + tileSize / 2 + 12);
      const top = Math.round(gridOffsetY + s.sv.row * tileSize + tileSize - 68 + 3);
      const w = jenis === "bicara" ? 26 : 15;
      const h = 15;
      const bx = cx - Math.round(w / 2);
      const naik = diam || jenis !== "pesan" ? 0 : Math.round(Math.sin(this.worldAnimSeconds * 6) * 1.5);
      const by = top - 8 + naik;
      ctx.save();
      ctx.fillStyle = "#121526";
      ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      ctx.fillRect(bx + 3, by + h, 5, 3);
      ctx.fillStyle = jenis === "pesan" ? "#F4C76B" : "#F2F4F7";
      ctx.fillRect(bx, by, w, h);
      ctx.fillRect(bx + 4, by + h, 3, 2);
      if (jenis === "pesan") {
        ctx.fillStyle = "#121526";
        ctx.fillRect(bx + 6, by + 3, 3, 6);
        ctx.fillRect(bx + 6, by + 10, 3, 2);
      } else if (jenis === "bicara") {
        const aktif = diam ? 3 : (Math.floor(this.worldAnimSeconds * 3) % 3) + 1;
        for (let i = 0; i < 3; i += 1) {
          ctx.fillStyle = i < aktif ? "#121526" : "#C3CCD6";
          ctx.fillRect(bx + 5 + i * 6, by + 6, 3, 3);
        }
      } else {
        // Palang medis kecil: sedang melayani pasien
        ctx.fillStyle = "#D94A4A";
        ctx.fillRect(bx + 6, by + 3, 3, 9);
        ctx.fillRect(bx + 3, by + 6, 9, 3);
      }
      ctx.restore();
    };
    if (pengatur) {
      for (const s of pengatur.staf) gambarSatu(s);
    }
    for (const t of this.tamuJauh) gambarSatu(t.staf);
  }

  /** Gelembung bicara piksel di atas Doc Don selama ia menjelaskan (langkah klik-lanjut). */
  private renderTutorialGuideBubble(ctx: CanvasRenderingContext2D): void {
    if (!this.tutorial || this.tutorialEnded || !this.tutorial.butuhKlikLanjut()) {
      return;
    }
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const g = this.tutorialGuide;
    const cx = Math.round(g.col * tileSize + tileSize / 2 + 14);
    const top = Math.round(gridOffsetY + g.row * tileSize + tileSize - 68 + 3);
    const w = 26;
    const h = 15;
    const bx = cx - Math.round(w / 2);
    const by = top - 8;
    ctx.save();
    ctx.fillStyle = "#121526";
    ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillRect(bx + 4, by + h, 5, 3);
    ctx.fillStyle = "#F2F4F7";
    ctx.fillRect(bx, by, w, h);
    ctx.fillRect(bx + 5, by + h, 3, 2);
    // Tiga titik bergantian (bicara)
    const active = this.hintSystem.isReducedMotion()
      ? 3
      : (Math.floor(this.worldAnimSeconds * 3) % 3) + 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < active ? "#121526" : "#C3CCD6";
      ctx.fillRect(bx + 5 + i * 6, by + 6, 3, 3);
    }
    ctx.restore();
  }

  private renderTutorialMarker(ctx: CanvasRenderingContext2D): void {
    const marker = this.tutorialMarker;
    if (!marker) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const steady =
      this.hintSystem.isReducedMotion() || !this.getVisualHintsEnabled();
    const alpha = alphaTarget(this.worldAnimSeconds, steady);
    const x = marker.col * tileSize;
    const y = gridOffsetY + marker.row * tileSize;

    ctx.save();
    ctx.globalAlpha = alpha * 0.45;
    ctx.fillStyle = "#F4C76B";
    ctx.fillRect(x + 6, y + 6, tileSize - 12, tileSize - 12);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#E4B03E";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 5.5, y + 5.5, tileSize - 11, tileSize - 11);
    // Panah piksel kecil menunjuk ke penanda
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#121526";
    const cx = Math.round(x + tileSize / 2);
    ctx.fillRect(cx - 5, y - 10, 10, 4);
    ctx.fillRect(cx - 3, y - 6, 6, 3);
    ctx.fillRect(cx - 1, y - 3, 2, 2);
    ctx.restore();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.keyboardInput.attach();
    this.lastTimestampMs = null;
    this.emitHudSnapshot();
    this.rafId = window.requestAnimationFrame(this.loop);
    if (isE2eMode()) {
      (window as unknown as { __omz?: unknown }).__omz = {
        state: () => this.debugSnapshot(),
        setTimeScale: (n: number) => this.setE2eTimeScale(n),
        advance: (detik: number) => this.e2eAdvance(detik),
        analog: (x: number, y: number) => this.setAnalogMove(x, y),
        action: () => this.triggerAction(),
        modalAction: (a: GameplayModalAction) => this.dispatchModalAction(a),
        modal: () => this.resolveTopActiveModal(),
        pointer: (cx: number, cy: number) => this.handlePointerInput(cx, cy),
        stasiun: (id: string) => {
          const st = this.layout.stations.find((x) => x.id === id);
          if (st) this.interactWithStation(st);
          this.emitHudSnapshot();
          return Boolean(st);
        },
        paksaEvent: (lewatTelepon = false) => {
          for (let i = 0; i < 40; i += 1) {
            const ev = pickNextRandomEvent(this.lastRandomEventId);
            this.lastRandomEventId = ev.id;
            if (Boolean(ev.viaTelepon) !== lewatTelepon) continue;
            if (lewatTelepon) {
              this.pendingPhoneEvent = ev;
              this.startPhoneRinging("event");
            } else {
              this.openRandomEventModal(ev);
            }
            break;
          }
          this.emitHudSnapshot();
        },
        angkatTelepon: () => {
          this.answerPhone();
          this.emitHudSnapshot();
        },
        stats: (d: Partial<ShiftStats>) => {
          applyStatDelta(this.stats, d);
          this.checkAndHandleGameOver();
          this.emitHudSnapshot();
        },
        stasiunList: () => this.layout.stations.map((x) => x.id),
      };
    }
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.keyboardInput.detach();
    this.inputGerak.bersihkan();
    syncPhoneRing(false, 0);
    if (isE2eMode()) {
      delete (window as unknown as { __omz?: unknown }).__omz;
    }
    this.hintSystem.destroy();
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    this.emitHudSnapshot();
  }

  public setPaused(paused: boolean): void {
    if (this.shiftEnded || this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.keyboardInput.clearAll();
      this.setCanvasCursor(false);
    } else {
      this.lastTimestampMs = null;
    }
    this.emitHudSnapshot();
  }

  public isPaused(): boolean {
    return this.paused;
  }

  /** Vektor analog joystick (panjang ≤ 1; kecepatan sebanding panjang). */
  public setAnalogMove(x: number, y: number): void {
    this.inputGerak.setAnalog(x, y);
  }

  public releaseAnalogMove(): void {
    this.inputGerak.lepasAnalog();
  }

  /** Tombol aksi sentuh (setara E / Spasi / Enter). */
  public triggerAction(): void {
    if (this.paused || this.shiftEnded) return;
    this.inputGerak.picuAksi();
  }

  /** Snapshot ringan untuk tes otomatis (`?e2e=1`) — bukan untuk UI. */
  public debugSnapshot(): {
    x: number;
    y: number;
    moving: boolean;
    analog: boolean;
    clock: number;
    stats: { tenaga: number; stamina: number; moral: number; uang: number; kacau: number };
    served: number;
    mistakes: number;
    queued: number;
    ended: boolean;
    paused: boolean;
    modal: string;
    task: string;
    score: number | null;
    earlyReason: string | null;
    kamera: { x: number; y: number; skala: number; lebar: number; tinggi: number };
    pemandu: number;
    ruang: string;
    suasana: string;
  } {
    return {
      x: this.player.x,
      y: this.player.y,
      moving: this.player.moving,
      analog: this.inputGerak.analogAktif,
      clock: this.clockMinutes,
      stats: { ...this.stats },
      served: this.servedCount,
      mistakes: this.mistakeCount,
      queued: this.roleController.getQueuedCount(),
      ended: this.shiftEnded,
      paused: this.paused,
      modal: this.resolveTopActiveModal().kind,
      task: this.roleController.getCurrentTaskText(),
      score: this.recapData ? this.recapData.scoreBreakdown.finalScore : null,
      earlyReason: this.recapData ? this.recapData.earlyGameOverReason : null,
      kamera: {
        x: -this.viewOffsetX,
        y: -this.viewOffsetY,
        skala: this.pandang.skala,
        lebar: this.pandang.lebar,
        tinggi: this.pandang.tinggi,
      },
      pemandu: this.pemandu.titik.length,
      ruang: this.ruangPemain ?? "",
      suasana: this.suasana?.jenis ?? "",
    };
  }

  /** Percepatan waktu khusus tes otomatis (`?e2e=1`). */
  public setE2eTimeScale(scale: number): void {
    this.e2eTimeScale = Math.max(1, Math.min(200, Math.floor(scale)));
  }

  /** Simulasi tanpa render untuk bot headless (tes): maju `seconds` detik dalam langkah tetap. */
  public e2eAdvance(seconds: number, stepSeconds = 0.05): void {
    let sisa = seconds;
    while (sisa > 0 && !this.shiftEnded) {
      const dt = Math.min(stepSeconds, sisa);
      if (!this.paused && !this.isExternalOverlayOpen()) this.update(dt);
      sisa -= dt;
    }
  }

  /**
   * Mengembalikan daftar ID entitas tujuan langkah saat ini (turunan dari TUGAS SAAT INI
   * atau langkah tutorial). Dipakai bersama oleh sistem petunjuk visual & mode tutorial.
   */
  public targetSaatIni(): readonly EntityId[] {
    if (this.tutorial) {
      return this.tutorial.sorotStasiun();
    }
    const base = this.roleController.getHighlightedStationIds();
    // Telepon yang berdering ikut menjadi target (kedip terang mengikuti flag petunjukStasiun)
    if (
      this.phone.status !== "berdering" ||
      !this.phoneStation ||
      base.includes(this.phoneStation.id)
    ) {
      return base;
    }
    this.phoneTargets.length = 0;
    this.phoneTargets.push(this.phoneStation.id);
    for (const id of base) this.phoneTargets.push(id);
    return this.phoneTargets;
  }

  private allowStationObjectivePulse(): boolean {
    return this.isTutorial || petunjukStasiun[this.difficulty];
  }

  /**
   * Mode Mudah, sisa waktu shift ≤ setengah (D-46): jalur & tujuan dipaksa tampil.
   * Publik supaya bisa diuji headless.
   */
  public bantuanSetengahWaktuAktif(): boolean {
    return bantuanSetengahWaktu(this.difficulty, this.clockMinutes, Boolean(this.tutorial));
  }

  /** Petunjuk tujuan (jalur, sorotan, plakat emas) tampil: pengaturan aktif, atau bantuan setengah waktu. */
  private petunjukTujuanTampil(): boolean {
    if (this.bantuanSetengahWaktuAktif()) return true;
    return this.getVisualHintsEnabled() && this.allowStationObjectivePulse();
  }

  public dispatchModalAction(action: GameplayModalAction): void {
    if (this.shiftEnded || this.paused) return;
    const dict = ambilTeks(this.locale);

    // 1. Aksi Modal Pantri
    if (action.type === "choose_pantry") {
      if (this.pantryCooldownSeconds <= 0) {
        const addedMinutes = applyPantryRecovery(this.stats, action.mode);
        this.clockMinutes = Math.min(
          SHIFT_CLOCK_BALANCE.endMinutes,
          this.clockMinutes + addedMinutes,
        );
        this.pantryCooldownSeconds = STAT_BALANCE.pantry.cooldownSeconds;
        playGameSfx("pantry", this.getSfxVolume());
        this.showToast(dict.gameplay.toastPantryRested);
      }
      this.pantryModalOpen = false;
      this.checkAndHandleGameOver();
      this.emitHudSnapshot();
      return;
    }

    // 2. Aksi Modal Event Random & Cutscene Pengenalan 2 Tahap
    if (action.type === "skip_all_onboarding") {
      this.pengenalan.lewatiSemua();
      this.emitHudSnapshot();
      return;
    }
    if (action.type === "replay_onboarding") {
      if (action.id === "toggle_auto") {
        this.pengenalan.ubahPanduanOtomatis(!this.pengenalan.apakahPanduanOtomatisHidup());
      } else {
        this.pantryModalOpen = false;
        this.bukuResep = null;
        this.pengenalan.putarUlang(action.id);
      }
      this.emitHudSnapshot();
      return;
    }
    if (action.type === "choose_random_event") {
      if (!this.activeRandomEvent && this.pengenalan.sedangTampil()) {
        if (action.choiceId === "onboarding_skip_all") {
          this.pengenalan.lewatiSemua();
        } else {
          this.pengenalan.konfirmasiSekarang();
        }
        this.emitHudSnapshot();
        return;
      }
      if (!this.activeRandomEvent) return;
      const picked = this.activeRandomEvent.choices.find(
        (c) => c.id === action.choiceId,
      );
      if (picked) {
        applyStatDelta(this.stats, picked.delta);
        this.showToast(picked.outcomeToast);
      }
      this.suasana = tandaiEventSelesai(this.suasana, this.activeRandomEvent.id, this.clockMinutes);
      this.activeRandomEvent = null;
      this.eventSpawnTimerSeconds = this.tutorial
        ? Number.POSITIVE_INFINITY
        : this.jedaEventDetik();
      if (picked) {
        this.emitTutorialEvent("pilih-event", picked.id);
      }
      this.checkAndHandleGameOver();
      this.emitHudSnapshot();
      return;
    }

    if (action.type === "close_modal" && this.pantryModalOpen) {
      this.pantryModalOpen = false;
      this.emitHudSnapshot();
      return;
    }

    // 3. Lab Racik & buku resep (modal tingkat engine)
    if (this.tanganiAksiLab(action)) {
      this.prosesPeristiwaResep();
      this.checkAndHandleGameOver();
      this.emitHudSnapshot();
      return;
    }

    // 4. Delegasikan ke RoleController
    this.roleController.handleModalAction(action, this.controllerCallbacks);
    this.prosesPeristiwaResep();
    this.evaluasiCutscenePengenalan();
    this.checkAndHandleGameOver();
    this.emitHudSnapshot();
  }

  /** Aksi modal Lab Racik & buku resep. Mengembalikan true bila aksi sudah ditangani di sini. */
  private tanganiAksiLab(action: GameplayModalAction): boolean {
    const dict = ambilTeks(this.locale);

    if (action.type === "buka_buku_resep") {
      if (this.resolveTopActiveModal().kind !== "none" && !this.labRacik) return true;
      if (this.labRacik) return true; // di dalam lab, buku saku tampil sebagai panel samping (UI)
      this.bukuResep = { mode: "saku" };
      this.resepBaruBelumDilihat = false;
      return true;
    }

    if (this.bukuResep && action.type === "close_modal") {
      this.bukuResep = null;
      return true;
    }

    if (!this.labRacik) {
      return action.type === "selesai_racik" || action.type === "tinggalkan_racik";
    }

    if (action.type === "tinggalkan_racik" || action.type === "close_modal") {
      this.labRacik = null;
      this.showToast(dict.lab.toastRacikDitinggalkan);
      return true;
    }

    if (action.type === "selesai_racik") {
      const lab = this.labRacik;
      const ringkasan: RingkasanRacik = {
        ...action.ringkasan,
        resepId: lab.resepId,
        // Kelipatan batch berasal dari pesanan di engine, bukan dari UI
        kali: lab.kali,
        // Lama meracik diukur engine sendiri, bukan dipercaya dari UI
        detik: Math.max(0, this.detikBermain - lab.mulaiDetik),
      };
      const hasil = nilaiRacik(ringkasan, this.difficulty);
      this.labRacik = null;
      this.roleController.onRacikSelesai?.(
        { kode: lab.kode, resepId: lab.resepId, bintang: hasil.bintang },
        this.controllerCallbacks,
      );
      playGameSfx(hasil.bintang === 3 ? "counseling_ok" : "pickup", this.getSfxVolume());
      const tujuan =
        this.role === "packing" ? dict.lab.tujuanTray : dict.lab.tujuanLoket;
      this.showToast(
        formatTeks(dict.lab.toastRacikSiap, {
          nama: ambilResep(lab.resepId)?.nama ?? lab.resepId,
          bintang: hasil.bintang,
          tujuan,
        }),
      );
      if (!this.tutorial) {
        this.peristiwaResepTertunda.push({ jenis: "racik", bintang: hasil.bintang });
      }
      this.emitTutorialEvent("interaksi", "labRacik");
      return true;
    }

    return false;
  }

  /** Evaluasi pencapaian buku resep dari peristiwa yang terkumpul (setelah seluruh efek aksi diterapkan). */
  private daftarResepTerbuka(): readonly string[] {
    const cache = this.resepTerbukaCache;
    if (cache && cache.progres === this.progresResep) return cache.ids;
    const ids = resepTerbuka(this.progresResep);
    this.resepTerbukaCache = { progres: this.progresResep, ids };
    return ids;
  }

  private prosesPeristiwaResep(): void {
    if (this.peristiwaResepTertunda.length === 0) return;
    if (this.tutorial) {
      this.peristiwaResepTertunda.length = 0;
      return;
    }
    const dict = ambilTeks(this.locale);
    let berubah = false;
    const namaBaru: string[] = [];
    for (const peristiwa of this.peristiwaResepTertunda) {
      const { progres, baru } = catatPeristiwaResep(this.progresResep, peristiwa, {
        difficulty: this.difficulty,
        servedShift: this.servedCount,
        mistakesShift: this.mistakeCount,
        walkoutsShift: this.walkoutCount,
      });
      if (progres !== this.progresResep) berubah = true;
      this.progresResep = progres;
      for (const id of baru) {
        for (const resepId of resepTerbukaUntuk(id)) {
          namaBaru.push(ambilResep(resepId)?.nama ?? resepId);
        }
      }
    }
    this.peristiwaResepTertunda.length = 0;
    if (namaBaru.length > 0) {
      this.resepBaruBelumDilihat = true;
      this.showToast(formatTeks(dict.lab.toastResepBaru, { nama: namaBaru.join(", ") }));
    }
    if (berubah) this.onProgresResep?.(this.progresResep);
  }

  public syncCanvasResolution(): void {
    if (typeof window === "undefined") return;
    const nextDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.dpr = nextDpr;

    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(
      1,
      rect.width || window.innerWidth || CANVAS_BALANCE.logicalWidth,
    );
    const cssH = Math.max(
      1,
      rect.height || window.innerHeight || CANVAS_BALANCE.logicalHeight,
    );

    // Kamera: peta diperbesar (tinggi terlihat ±9 tile) dan pandangan mengikuti pemain.
    this.pandang = hitungUkuranPandang(cssW, cssH);
    this.viewLogicalW = this.pandang.lebar;
    this.viewLogicalH = this.pandang.tinggi;
    this.skalaRender = this.pandang.skala * nextDpr;
    this.bacaInsetHud();
    this.hitungRectCache();

    const targetW = Math.round(cssW * nextDpr);
    const targetH = Math.round(cssH * nextDpr);

    // Pemeriksaan berkala (tiap 30 frame) tidak boleh memindahkan kamera bila ukuran sama:
    // dulu kamera selalu "loncat" ke target ±2× per detik → gerak terasa patah-patah.
    const kunciUkuran = `${targetW}x${targetH}x${this.skalaRender}`;
    const ukuranBerubah = kunciUkuran !== this.kunciUkuranKanvas;
    this.kunciUkuranKanvas = kunciUkuran;

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    if (!ukuranBerubah) return;
    // Ukuran berubah → kamera langsung ke posisi benar (tanpa animasi geser)
    this.kameraSiap = false;
    this.perbaruiKamera(0);
    if (this.ctx) {
      this.terapkanTransformDunia(this.ctx);
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  /** Bagian layar yang tertutup HUD (dibaca dari variabel CSS yang ditulis GameHud). */
  private bacaInsetHud(): void {
    if (typeof document === "undefined") return;
    const gaya = getComputedStyle(document.documentElement);
    const atas = parseFloat(gaya.getPropertyValue("--hud-atas")) || 0;
    const bawah = parseFloat(gaya.getPropertyValue("--hud-bawah")) || 0;
    const skala = this.pandang.skala || 1;
    this.insetHud = { atas: atas / skala, bawah: bawah / skala };
  }

  /** Area dunia yang mungkin terlihat di semua posisi kamera → ukuran cache lantai/dinding/cahaya. */
  private hitungRectCache(): void {
    const { tileSize, logicalWidth, logicalHeight, gridOffsetY, gridRows } = CANVAS_BALANCE;
    if (this.petaDunia) {
      // Peta gabungan: cache ruangan aktif pas satu ruangan; sekelilingnya ruangan tetangga.
      this.rectCache = { x0: 0, y0: 0, x1: logicalWidth, y1: gridOffsetY + gridRows * tileSize };
      return;
    }
    const batas = batasKamera(this.pandang, this.insetHud);
    const ke = (v: number, naik: boolean) =>
      (naik ? Math.ceil(v / tileSize) : Math.floor(v / tileSize)) * tileSize;
    this.rectCache = {
      x0: ke(Math.min(0, batas.x[0]), false) - tileSize,
      y0: ke(Math.min(0, batas.y[0]), false) - tileSize,
      x1: ke(Math.max(logicalWidth, batas.x[1] + this.pandang.lebar), true) + tileSize,
      y1: ke(Math.max(logicalHeight, batas.y[1] + this.pandang.tinggi), true) + tileSize,
    };
  }

  /** Geser kamera menuju pemain (tidak bergantung FPS; langsung saat gerak dikurangi). */
  private perbaruiKamera(dt: number): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const fokusX = this.player.x * tileSize + tileSize / 2;
    const fokusY = gridOffsetY + this.player.y * tileSize + tileSize / 2;
    const target = targetKamera(fokusX, fokusY, this.pandang, this.insetHud, this.batasDunia);
    const langsung = !this.kameraSiap || this.hintSystem.isReducedMotion();
    this.kamera = langkahKamera(this.kamera, target, dt, langsung);
    this.kameraSiap = true;
    // Bulatkan ke piksel perangkat agar seni piksel tetap tajam saat bergeser
    const r = this.skalaRender || 1;
    this.viewOffsetX = -Math.round(this.kamera.x * r) / r;
    this.viewOffsetY = -Math.round(this.kamera.y * r) / r;
  }

  private terapkanTransformDunia(ctx: CanvasRenderingContext2D): void {
    const r = this.skalaRender;
    ctx.setTransform(r, 0, 0, r, r * this.viewOffsetX, r * this.viewOffsetY);
  }

  private clientToRoomLogical(
    clientX: number,
    clientY: number,
  ): { x: number; y: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return layarKeDunia(
      clientX - rect.left,
      clientY - rect.top,
      this.pandang.skala,
      { x: -this.viewOffsetX, y: -this.viewOffsetY },
    );
  }

  public handlePointerInput(clientX: number, clientY: number): void {
    if (this.paused || this.shiftEnded) return;
    if (this.resolveTopActiveModal().kind !== "none") return;

    const pt = this.clientToRoomLogical(clientX, clientY);
    if (!pt) return;
    const logicalX = pt.x;
    const logicalY = pt.y;

    const col = Math.floor(logicalX / CANVAS_BALANCE.tileSize);
    const row = Math.floor(
      (logicalY - CANVAS_BALANCE.gridOffsetY) / CANVAS_BALANCE.tileSize,
    );

    const currentTile: GridPoint = {
      col: Math.round(this.player.x),
      row: Math.round(this.player.y),
    };
    this.tetanggaTertunda = null;

    if (
      col < 0 ||
      col >= CANVAS_BALANCE.gridCols ||
      row < 0 ||
      row >= CANVAS_BALANCE.gridRows
    ) {
      // Peta gabungan: klik di ruangan unit lain (stasiun atau lantai)
      if (this.petaDunia) this.klikRuangLain(col, row, currentTile);
      return;
    }

    const playerWalkable = this.walkablePemain();

    // 1. Cek apakah pemain mengklik NPC antrean peran
    const npcTarget = this.roleController.onNpcClicked(col, row);
    if (npcTarget && !this.isTutorialInteractionAllowed(npcTarget.stationId)) {
      return;
    }
    if (npcTarget) {
      const targetSt =
        this.layout.stations.find((s) => s.id === npcTarget.stationId) ?? null;
      if (
        currentTile.col === npcTarget.interactTile.col &&
        currentTile.row === npcTarget.interactTile.row
      ) {
        this.player.path = [];
        this.player.pendingStation = null;
        this.player.pendingCustomAction = null;
        if (targetSt) {
          this.interactWithStation(targetSt);
        }
        return;
      }
      const pathToNpcStation = this.jalurPemain(
        playerWalkable,
        currentTile,
        npcTarget.interactTile,
      );
      if (pathToNpcStation.length > 0) {
        this.player.path = pathToNpcStation;
        this.player.pendingStation = targetSt;
        this.player.pendingCustomAction = npcTarget;
        this.targetMarker = {
          col: npcTarget.interactTile.col,
          row: npcTarget.interactTile.row,
          pulse: 0,
        };
      }
      return;
    }

    // 2. Cek klik stasiun kerja
    const clickedStation = this.findStationAt(col, row);
    if (
      clickedStation &&
      !this.isTutorialInteractionAllowed(clickedStation.id)
    ) {
      return;
    }
    if (clickedStation) {
      const anchor = clickedStation.interactTile;
      if (currentTile.col === anchor.col && currentTile.row === anchor.row) {
        this.player.path = [];
        this.player.pendingStation = null;
        this.player.pendingCustomAction = null;
        this.interactWithStation(clickedStation);
        return;
      }

      const pathToStation = this.jalurPemain(playerWalkable, currentTile, anchor);
      if (pathToStation.length > 0) {
        this.player.path = pathToStation;
        this.player.pendingStation = clickedStation;
        this.player.pendingCustomAction = null;
        this.targetMarker = { col: anchor.col, row: anchor.row, pulse: 0 };
      }
      return;
    }

    // 3. Jalan biasa ke lantai
    const path = this.jalurPemain(playerWalkable, currentTile, { col, row });
    if (path.length > 0) {
      const dest = path[path.length - 1];
      this.player.path = path;
      this.player.pendingStation = null;
      this.player.pendingCustomAction = null;
      if (dest) {
        this.targetMarker = { col: dest.col, row: dest.row, pulse: 0 };
      }
    }
  }

  public handlePointerMove(clientX: number, clientY: number): void {
    if (
      this.paused ||
      this.shiftEnded ||
      this.isExternalOverlayOpen() ||
      this.resolveTopActiveModal().kind !== "none"
    ) {
      this.hoveredEntityId = null;
      this.setCanvasCursor(false);
      return;
    }

    const pt = this.clientToRoomLogical(clientX, clientY);
    if (!pt) return;
    const logicalX = pt.x;
    const logicalY = pt.y;

    const hitEntity = this.hintSystem.findEntityAtLogicalPoint(
      logicalX,
      logicalY,
    );

    const col = Math.floor(logicalX / CANVAS_BALANCE.tileSize);
    const row = Math.floor(
      (logicalY - CANVAS_BALANCE.gridOffsetY) / CANVAS_BALANCE.tileSize,
    );
    const hitNpc =
      col >= 0 &&
      col < CANVAS_BALANCE.gridCols &&
      row >= 0 &&
      row < CANVAS_BALANCE.gridRows &&
      this.roleController.onNpcClicked(col, row) !== null;

    this.hoveredEntityId =
      hitEntity?.id ??
      (hitNpc ? "counter1" : null);
    this.setCanvasCursor(Boolean(hitEntity) || hitNpc);
  }

  public handlePointerLeave(): void {
    this.hoveredEntityId = null;
    this.setCanvasCursor(false);
  }

  private setCanvasCursor(interactive: boolean): void {
    if (this.lastPointerInteractive === interactive) return;
    this.lastPointerInteractive = interactive;
    this.canvas.style.cursor = interactive ? "pointer" : "default";
  }

  private handleSystemOrModalKeyCode(
    code: string,
    event: KeyboardEvent,
  ): boolean {
    const dict = ambilTeks(this.locale);

    // 1. Pintasan M: Bisukan / aktifkan suara di mana saja
    if (code === "KeyM" && this.onToggleMute) {
      const muted = this.onToggleMute();
      this.showToast(muted ? dict.hud.muteToastOn : dict.hud.muteToastOff);
      this.emitHudSnapshot();
      return true;
    }

    // 2. Pintasan H: Buka / tutup buku Cara Main
    if (code === "KeyH" && this.onToggleHowToPlay) {
      this.onToggleHowToPlay();
      return true;
    }
    if (code === "KeyB" && this.onToggleHp) {
      this.onToggleHp();
      return true;
    }

    // 2b. Pintasan Q: buka / tutup HP (tidak di tutorial; membuka hanya saat tidak ada jeda/modal)
    if (code === TOMBOL_PONSEL && this.onTogglePonsel && !this.tutorial) {
      const bolehBuka =
        !this.paused && !this.shiftEnded && this.resolveTopActiveModal().kind === "none";
      if (this.onTogglePonsel(bolehBuka)) return true;
    }

    // 3. Jika buku Cara Main / Pengaturan / Buku Resep Online terbuka di atas kanvas, Esc menutup overlay tersebut
    if (this.isExternalOverlayOpen()) {
      if (code === "Escape" && this.onToggleHowToPlay) {
        this.onToggleHowToPlay();
      }
      return true;
    }

    if (this.shiftEnded) {
      return false;
    }

    // 4. Saat permainan sedang dijeda, Esc atau P melanjutkan shift
    if (this.paused) {
      if (isPauseCode(code)) {
        this.setPaused(false);
        return true;
      }
      if (
        (code === "Enter" || code === "NumpadEnter" || code === "Space") &&
        typeof document !== "undefined" &&
        document.activeElement?.tagName !== "BUTTON"
      ) {
        this.setPaused(false);
        return true;
      }
      return true;
    }

    // 5. Saat modal gameplay (Resep, Rak, Counseling, Pantri, Random Event, dsb.) terbuka
    const topModal = this.resolveTopActiveModal();
    if (topModal.kind !== "none") {
      if (this.onModalKeyCode?.(code, event)) {
        return true;
      }
      if (code === "KeyR" && topModal.kind === "buku_resep") {
        this.dispatchModalAction({ type: "close_modal" });
        return true;
      }
      if (code === "Escape") {
        // Cutscene pengenalan fitur mendukung tombol Skip (Esc = lewati semua panduan)
        if (topModal.kind === "random_event" && topModal.isOnboardingCutscene) {
          this.dispatchModalAction({ type: "skip_all_onboarding" });
          return true;
        }
        // Modal berbatas waktu (counseling & random_event) wajib dijawab; modal lain bisa ditutup dengan Esc
        if (
          topModal.kind !== "counseling" &&
          topModal.kind !== "random_event"
        ) {
          this.dispatchModalAction({ type: "close_modal" });
        }
        return true;
      }
      // Blokir semua tombol gerak agar karakter tidak berjalan di belakang modal
      return true;
    }

    // 5b. Pintasan R: buku resep saku (hanya di ruangan yang punya Lab Racik)
    if (code === "KeyR" && this.layout.stations.some((s) => s.kind === "lab")) {
      this.dispatchModalAction({ type: "buka_buku_resep" });
      return true;
    }

    // 6. Tutorial: Enter / Spasi = "Lanjut" pada langkah yang menunggu klik-lanjut
    if (
      this.tutorial?.butuhKlikLanjut() &&
      isConfirmCode(code) &&
      typeof document !== "undefined" &&
      document.activeElement?.tagName !== "BUTTON"
    ) {
      this.tutorialLanjut();
      return true;
    }

    // 7. Esc atau P saat bermain normal -> Jeda
    if (isPauseCode(code)) {
      this.setPaused(true);
      return true;
    }

    return false;
  }

  private loop = (timestampMs: number): void => {
    if (this.lastTimestampMs === null) {
      this.lastTimestampMs = timestampMs;
    }
    const rawDt = (timestampMs - this.lastTimestampMs) / 1000;
    this.lastTimestampMs = timestampMs;
    const dt = Math.min(Math.max(0, rawDt), CANVAS_BALANCE.maxDeltaSeconds);

    if (!this.paused && !this.shiftEnded && !this.isExternalOverlayOpen()) {
      for (let i = 0; i < this.e2eTimeScale && !this.shiftEnded; i += 1) {
        this.update(dt);
      }
    }

    // Jeda render saat tab tersembunyi (hemat baterai); loop tetap hidup agar cepat kembali
    if (typeof document !== "undefined" && document.hidden) {
      this.renderSkipped = true;
      syncPhoneRing(false, 0);
      this.rafId = window.requestAnimationFrame(this.loop);
      return;
    }
    this.renderSkipped = false;

    // Nada dering berulang hanya saat telepon berdering dan permainan berjalan
    syncPhoneRing(
      this.phone.status === "berdering" &&
        !this.paused &&
        !this.shiftEnded &&
        !this.isExternalOverlayOpen(),
      this.getSfxVolume(),
    );

    this.dtRender = dt;
    this.render();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.worldAnimSeconds += dt;

    // Bekukan jam shift, kesabaran pasien, & stat pasif selama cutscene pengenalan fitur tampil
    if (this.pengenalan.sedangTampil() && this.resolveTopActiveModal().kind === "random_event") {
      this.keyboardInput.clearAll();
      this.inputGerak.ambilPemicuAksi();
      this.player.moving = false;
      if (this.forceNextHudSync) {
        this.forceNextHudSync = false;
        this.hudSyncAccumulator = 0;
        this.emitHudSnapshot();
      }
      return;
    }

    this.detikBermain += dt;

    // 1. Jam shift 08:00 -> 17:00 (tutorial: jam berhenti)
    const clockRate =
      getGameMinutesPerRealSecond(this.difficulty, this.shiftLength) *
      (this.tutorial ? TUTORIAL_BALANCE.clockRateMultiplier : 1);
    this.clockMinutes = Math.min(
      SHIFT_CLOCK_BALANCE.endMinutes,
      this.clockMinutes + clockRate * dt,
    );

    if (
      !this.tutorial &&
      this.clockMinutes >= SHIFT_CLOCK_BALANCE.endMinutes
    ) {
      this.finishShift(null);
      return;
    }

    // 1b. Bantuan mode Mudah: sekali saat sisa waktu menyentuh setengah (D-46)
    if (!this.bantuanSetengahWaktuDiumumkan && this.bantuanSetengahWaktuAktif()) {
      this.bantuanSetengahWaktuDiumumkan = true;
      this.showToast(ambilTeks(this.locale).gameplay.toastBantuanSetengahWaktu);
    }

    // 2. Cooldown Pantri
    if (this.pantryCooldownSeconds > 0) {
      this.pantryCooldownSeconds = Math.max(0, this.pantryCooldownSeconds - dt);
    }

    // 3. Pergerakan Doc Susi (ditahan saat modal terbuka supaya tidak nyasar)
    // Modal terbuka atau animasi angkat/menaruh gagang telepon -> karakter tidak bergerak
    const modalOpen =
      this.resolveTopActiveModal().kind !== "none" || this.phone.mengunciGerak;
    if (modalOpen) {
      this.keyboardInput.clearAll();
      this.inputGerak.ambilPemicuAksi();
    }

    const analogMulai = this.inputGerak.ambilAnalogBaruAktif();
    if (this.keyboardInput.consumeMovementCancelTrigger() || analogMulai) {
      this.player.path = [];
      this.player.pendingStation = null;
      this.player.pendingCustomAction = null;
      this.targetMarker = null;
    }

    const speedMult =
      this.stats.stamina < MOVEMENT_BALANCE.lowStaminaThreshold
        ? MOVEMENT_BALANCE.lowStaminaSpeedMultiplier
        : 1;
    const tileSpeed = MOVEMENT_BALANCE.baseSpeedTilesPerSecond * speedMult;
    const moveDir = this.inputGerak.vektor(this.keyboardInput.pressedCodes);

    if (!modalOpen && (moveDir.x !== 0 || moveDir.y !== 0)) {
      this.tetanggaTertunda = null;
      this.player.path = [];
      this.player.pendingStation = null;
      this.player.pendingCustomAction = null;
      this.targetMarker = null;
      this.updateKeyboardMovement(dt, tileSpeed, moveDir);
    } else if (!modalOpen && this.player.path.length > 0) {
      this.updatePathMovement(dt, tileSpeed);
    } else {
      this.player.moving = false;
    }

    this.player.animTime += dt;
    if (this.targetMarker) {
      this.targetMarker.pulse += dt * 5;
    }

    // 3b. Evaluasi objek interaktif terdekat di depan arah hadap & pemicu tombol E / Spasi / Enter
    this.nearbyInteractable = modalOpen
      ? null
      : findBestInteractableInRange(
          this.hintSystem.getEntities(),
          this.player.x,
          this.player.y,
          this.player.facing,
        );

    this.tetanggaDekat =
      modalOpen || this.nearbyInteractable ? null : this.cariStasiunTetanggaDekat();
    this.perbaruiRuangPemain();

    const pemicuKeyboard = this.keyboardInput.consumeInteractTrigger();
    const pemicuSentuh = this.inputGerak.ambilPemicuAksi();
    if (!modalOpen && (pemicuKeyboard || pemicuSentuh) && this.tetanggaDekat) {
      this.player.path = [];
      this.player.pendingStation = null;
      this.player.pendingCustomAction = null;
      this.targetMarker = null;
      this.interaksiTetangga(this.tetanggaDekat);
    } else if (!modalOpen && (pemicuKeyboard || pemicuSentuh)) {
      const targetEntity = this.nearbyInteractable;
      if (targetEntity) {
        const st = this.layout.stations.find((s) => s.id === targetEntity.id);
        if (st) {
          this.player.path = [];
          this.player.pendingStation = null;
          this.player.pendingCustomAction = null;
          this.targetMarker = null;
          this.faceTowardsStation(st);
          this.interactWithStation(st);
        }
      }
    }

    // 4. Update pasien latar, sistem petunjuk visual, & siklus tugas RoleController
    this.updateTutorial(dt);
    if (this.shiftEnded) return;
    this.updateAmbientPatients(dt);
    this.roleController.update(
      dt,
      this.walkable,
      this.controllerCallbacks,
      this.seats,
    );
    // Pesanan racikan batal (pasien pergi / order kedaluwarsa) saat lab terbuka -> tutup lab
    if (this.labRacik) {
      const masih = this.roleController.getPermintaanRacik?.() ?? null;
      if (!masih || masih.kode !== this.labRacik.kode) {
        this.labRacik = null;
        this.forceNextHudSync = true;
      }
    }
    this.prosesPeristiwaResep();
    if (this.shiftEnded) return;
    this.updatePhone(dt);
    if (this.shiftEnded) return;

    this.hintSystem.update(
      dt,
      this.getVisualHintsEnabled(),
      this.allowStationObjectivePulse(),
      this.targetSaatIni(),
    );

    // 5. Update Event Random & Cutscene Pengenalan Kontekstual (hanya muncul bila tidak membuka modal kerja lain)
    this.updateStaf(dt);
    this.updateRandomEvents(dt);
    this.updateSuasana(dt);
    if (this.shiftEnded) return;
    this.evaluasiCutscenePengenalan();

    // 6. Stat pasif & cek Game Over dini (Tenaga = 0 | Moral = 0 | Kacau = 100)
    if (!this.tutorial) {
      applyPassiveStatTick(
        this.stats,
        dt,
        this.player.moving,
        this.roleController.getQueuedCount(),
        this.difficulty,
      );
    }
    if (this.checkAndHandleGameOver()) {
      return;
    }

    // 7. Timer toast
    if (this.toastTimerSeconds > 0) {
      this.toastTimerSeconds = Math.max(0, this.toastTimerSeconds - dt);
      if (this.toastTimerSeconds === 0 && this.toastText !== null) {
        this.toastText = null;
        this.forceNextHudSync = true;
      }
    }

    // 8. Sinkronisasi snapshot HUD throttled (~6.6 Hz)
    this.hudSyncAccumulator += dt;
    if (
      this.forceNextHudSync ||
      this.hudSyncAccumulator >= CANVAS_BALANCE.hudSyncIntervalSeconds
    ) {
      this.forceNextHudSync = false;
      this.hudSyncAccumulator = 0;
      this.emitHudSnapshot();
    }
  }

  /** Jeda antarevent acak; kampanye memakai pengali hari. */
  private jedaEventDetik(): number {
    return (
      EVENT_BALANCE.minIntervalSeconds[this.difficulty] *
      (this.kampanye?.pengaliJedaEvent ?? 1)
    );
  }

  private temaEvent(): { ids: readonly string[]; bobot: number } | undefined {
    if (!this.kampanye) return undefined;
    return { ids: this.kampanye.eventTema, bobot: this.kampanye.bobotTema };
  }

  /** Hari kampanye yang sedang dimainkan (null = shift bebas). */
  public hariKampanye(): number | null {
    return this.kampanye?.hari ?? null;
  }

  // ===========================================================================
  // HP DALAM GAME
  // ===========================================================================

  /** Karakter berhenti dan mengangkat HP ke depan wajah (animasi di kanvas). */
  public angkatPonsel(): void {
    if (this.shiftEnded) return;
    this.player.path = [];
    this.player.pendingStation = null;
    this.player.pendingCustomAction = null;
    this.player.moving = false;
    this.targetMarker = null;
    this.keyboardInput.clearAll();
    this.inputGerak.bersihkan();
    this.player.facing = "down";
    this.ponselDiangkat = true;
    this.ponselAnimMulaiMs = performance.now();
  }

  /** HP diturunkan kembali (animasi kebalikan). */
  public turunkanPonsel(): void {
    if (!this.ponselDiangkat) return;
    this.ponselDiangkat = false;
    this.ponselAnimMulaiMs = performance.now();
  }

  /** 0 = HP di saku, 1 = HP di depan wajah. Dihitung dari jam nyata (kanvas tetap digambar saat jeda). */
  public progresPonsel(nowMs: number = performance.now()): number {
    if (this.ponselAnimMulaiMs === null) return 0;
    const dur = this.ponselDiangkat ? PONSEL_BALANCE.angkatMs : PONSEL_BALANCE.turunMs;
    const t = Math.min(1, Math.max(0, (nowMs - this.ponselAnimMulaiMs) / dur));
    if (!this.ponselDiangkat && t >= 1) {
      this.ponselAnimMulaiMs = null;
      return 0;
    }
    return this.ponselDiangkat ? t : 1 - t;
  }

  /** Sisa jeda (detik) sebelum tiap unit bisa dimintai bantuan lagi. */
  public sisaJedaBantuan(): Record<StaffCharacterId, number> {
    const hasil = {} as Record<StaffCharacterId, number>;
    for (const id of STAFF_CHARACTER_IDS) {
      const t = this.bantuanTerakhir.get(id);
      hasil[id] =
        t === undefined
          ? 0
          : Math.max(0, Math.ceil(PONSEL_BALANCE.jedaBantuanDetik - (this.detikBermain - t)));
    }
    return hasil;
  }

  /** Minta bantuan unit lain lewat HP: efek stat kecil, sekali per jeda untuk tiap unit. */
  public hubungiUnit(staf: StaffCharacterId): HasilBantuanUnit {
    if (this.shiftEnded) return { ok: false, alasan: "selesai", sisaDetik: 0 };
    const sisa = this.sisaJedaBantuan()[staf];
    if (sisa > 0) return { ok: false, alasan: "jeda", sisaDetik: sisa };
    this.bantuanTerakhir.set(staf, this.detikBermain);
    applyStatDelta(this.stats, PONSEL_BALANCE.bantuan[staf]);
    const d = ambilTeks(this.locale);
    const pesan = d.ponsel.kontak.hasil[staf];
    this.showToast(pesan);
    playGameSfx("counseling_ok", this.getSfxVolume());
    this.checkAndHandleGameOver();
    this.forceNextHudSync = true;
    this.emitHudSnapshot();
    return { ok: true, pesan };
  }

  /** Event yang mengubah suasana ruangan memulai suasananya (sekali per event). */
  private picuSuasana(ev: RandomGameEvent): void {
    if (this.isTutorial) return;
    const lama = this.suasana;
    const baru = mulaiSuasana(lama, ev.id, this.clockMinutes);
    if (!baru || baru === lama) return;
    this.suasana = baru;
    this.suasanaSelesaiDiumumkan = false;
    this.showToast(ambilTeks(this.locale).suasana.mulai[baru.jenis]);
  }

  private updateSuasana(dt: number): void {
    const k = this.suasana;
    if (!k) return;
    if (!this.suasanaSelesaiDiumumkan && k.selesaiMenit !== null && !suasanaMasihBerlaku(k, this.clockMinutes)) {
      this.suasanaSelesaiDiumumkan = true;
      const pesan: string | null = ambilTeks(this.locale).suasana.selesai[k.jenis];
      if (pesan) this.showToast(pesan);
    }
    this.suasana = majukanSuasana(k, dt, this.clockMinutes);
  }

  private updateRandomEvents(dt: number): void {
    const dict = ambilTeks(this.locale);

    if (this.activeRandomEvent) {
      // Tutorial: tanpa tekanan waktu pada pilihan event
      if (this.tutorial) return;
      this.eventDecisionRemainingSeconds = Math.max(
        0,
        this.eventDecisionRemainingSeconds - dt,
      );
      if (this.eventDecisionRemainingSeconds <= 0) {
        // Timeout tidak memilih keputusan event
        applyStatDelta(this.stats, EVENT_BALANCE.timeoutPenalty);
        this.suasana = tandaiEventSelesai(this.suasana, this.activeRandomEvent.id, this.clockMinutes);
        this.activeRandomEvent = null;
        this.eventSpawnTimerSeconds =
          this.jedaEventDetik();
        this.showToast(dict.gameplay.toastEventTimeout);
        this.checkAndHandleGameOver();
        this.forceNextHudSync = true;
      }
      return;
    }

    // Jangan timpa modal resep/rak/counseling/pantri yang sedang dibuka
    if (this.pantryModalOpen || this.roleController.getActiveModal().kind !== "none") {
      return;
    }

    // Telepon sedang dipakai/berdering: tunda event berikutnya
    if (this.phone.status !== "diam") return;
    // Staf sedang berjalan menyampaikan kebutuhan / masih bicara: tunda event berikutnya
    if (this.pengaturStaf?.adaTugasPesan() || this.adaTugasPesanJauh()) return;

    // Kampanye: event khusus hari ini pasti terjadi begitu jamnya tiba
    if (
      this.kampanye &&
      !this.eventKhususTerjadi &&
      this.clockMinutes >= this.kampanye.jamEventKhusus
    ) {
      const khusus = cariEventKampanye(this.kampanye.eventKhususId);
      this.eventKhususTerjadi = true;
      if (khusus) {
        this.lastRandomEventId = khusus.id;
        this.sampaikanEvent(khusus);
        return;
      }
    }

    this.eventSpawnTimerSeconds -= dt;
    if (this.eventSpawnTimerSeconds <= 0) {
      const ev = pickNextRandomEvent(this.lastRandomEventId, Math.random, this.temaEvent());
      this.lastRandomEventId = ev.id;
      this.sampaikanEvent(ev);
    }
  }

  /**
   * NPC "sadar": staf yang butuh karakter mendatanginya bila seruangan (atau menitip pesan ke rekan
   * yang senggang), menelepon dari ruangan tupoksinya bila ruangan aktif bertelepon, atau berjalan
   * lintas ruangan lewat pintu (`datang_jauh`, D-39) bila ruangan aktif tidak punya telepon.
   * Di Gudang & Packing (tanpa loket pasien), keluhan pasien juga dibawa oleh staf unit terdekat.
   */
  private sampaikanEvent(ev: RandomGameEvent): void {
    // Kejadiannya terjadi sekarang (mis. listrik padam), sebelum staf sempat datang menyampaikan
    this.picuSuasana(ev);
    const pembicaraAsli = PEMBICARA_EVENT[ev.id] ?? "towa";
    // Pasien hanya ada di ruang tunggu Kasir (D-41): di tempat lain keluhannya dibawa staf (D-48).
    const perantara =
      pembicaraAsli === "pasien"
        ? perantaraKeluhanPasien(this.role, this.ruangPemain === this.role)
        : null;
    const keluhanPasien = perantara !== null;
    const pembicara = perantara ?? pembicaraAsli;
    const stafDiRuangTetangga =
      pembicara !== "pasien" && this.punyaStafTetangga(pembicara);
    const cara = caraNpcMenghubungi(ev, {
      pembicara,
      stafDiRuangPemain:
        pembicara !== "pasien" && (this.pengaturStaf?.punyaTokoh(pembicara) ?? false),
      pemainDiRuangTugas: this.ruangPemain === this.role,
      adaTelepon: this.phoneStation !== null,
      stafDiRuangTetangga,
    });
    if (cara === "telepon") {
      // Event lewat telepon: telepon berdering dulu, pilihan muncul setelah diangkat
      this.pendingPhoneEvent = ev;
      this.peneleponTertunda =
        pembicara !== "pasien" && !ev.viaTelepon ? pembicara : null;
      this.startPhoneRinging("event");
      return;
    }
    if (
      cara === "datang" &&
      pembicara !== "pasien" &&
      this.pengaturStaf?.mintaDatang(ev, pembicara, keluhanPasien)
    ) {
      return;
    }
    if (
      cara === "datang_jauh" &&
      pembicara !== "pasien" &&
      this.mulaiDatangJauh(ev, pembicara, keluhanPasien)
    ) {
      return;
    }
    if (keluhanPasien && perantara) {
      const d = ambilTeks(this.locale).gameplay;
      this.openRandomEventModal(ev, {
        pembicara: perantara,
        keterangan: formatTeks(d.npcKeluhanPasien, { nama: d.namaStaf[perantara] }),
      });
    } else {
      this.openRandomEventModal(ev);
    }
    playGameSfx("event_alert", this.getSfxVolume());
  }

  private punyaStafTetangga(tokoh: StaffCharacterId): boolean {
    const unit = UNIT_TUGAS_STAF[tokoh];
    // Termasuk staf yang sedang pulang dari ruangan aktif (bisa dipanggil balik di jalan)
    return this.stafTetangga.get(unit)?.staf.some((s) => s.tokoh === tokoh) ?? false;
  }

  private adaTugasPesanJauh(): boolean {
    return this.tamuJauh.some((t) => t.fase !== "pulang");
  }

  /**
   * Meminjam `StafHidup` dari ruangan tetangga (`stafTetangga`), menggeser koordinatnya ke ruang
   * aktif, lalu mencari jalur lintas pintu via `cariJalurDunia`. Bila jalur kosong, mengembalikan
   * false agar pemanggil langsung membuka cutscene.
   */
  private mulaiDatangJauh(
    ev: RandomGameEvent,
    tokoh: StaffCharacterId,
    keluhanPasien: boolean,
  ): boolean {
    const peta = this.petaDunia;
    if (!peta) return false;
    const unitAsal = UNIT_TUGAS_STAF[tokoh];
    const pengaturAsal = this.stafTetangga.get(unitAsal);
    const ruangAsal = peta.ruang.find((r) => r.role === unitAsal);
    if (!pengaturAsal || !ruangAsal || ruangAsal.aktif) return false;

    const pTile: GridPoint = {
      col: Math.round(this.player.x),
      row: Math.round(this.player.y),
    };

    const sedangPulang = this.tamuJauh.find((t) => t.staf.tokoh === tokoh);
    if (sedangPulang) {
      if (sedangPulang.fase !== "pulang") return false;
      const jalur = cariJalurDunia(peta, sedangPulang.staf.tile(), pTile);
      const dekat = sudahSampai(
        sedangPulang.staf.sv.col,
        sedangPulang.staf.sv.row,
        this.player.x,
        this.player.y,
        NPC_SADAR_BALANCE.jarakSampaiTile,
      );
      if (jalur.length === 0 && !dekat) return false;
      sedangPulang.staf.jalur = jalur;
      sedangPulang.staf.bergerak = jalur.length > 0;
      sedangPulang.staf.gelembung = "pesan";
      sedangPulang.fase = "datang";
      sedangPulang.ev = ev;
      sedangPulang.keluhanPasien = keluhanPasien;
      sedangPulang.sisaBatas = NPC_SADAR_BALANCE.batasWaktuDatangJauhDetik;
      sedangPulang.jedaRencana = NPC_SADAR_BALANCE.selangRencanaUlangDetik;
      sedangPulang.tujuanTerakhir = pTile;
      return true;
    }

    const staf = pengaturAsal.staf.find((s) => s.tokoh === tokoh && !s.dipinjamLuar);
    if (!staf) return false;

    const kolLama = staf.sv.col;
    const barLama = staf.sv.row;
    staf.sv.col += ruangAsal.ox;
    staf.sv.row += ruangAsal.oy;

    const jalur = cariJalurDunia(peta, staf.tile(), pTile);
    const dekat = sudahSampai(
      staf.sv.col,
      staf.sv.row,
      this.player.x,
      this.player.y,
      NPC_SADAR_BALANCE.jarakSampaiTile,
    );
    if (jalur.length === 0 && !dekat) {
      staf.sv.col = kolLama;
      staf.sv.row = barLama;
      return false;
    }

    staf.dipinjamLuar = true;
    staf.tugas = null;
    staf.aktivitas = null;
    staf.sibuk = false;
    staf.gelembung = "pesan";
    staf.jalur = jalur;
    staf.bergerak = jalur.length > 0;

    this.tamuJauh.push({
      staf,
      tokoh,
      ruangAsal,
      fase: "datang",
      ev,
      keluhanPasien,
      sisaBatas: NPC_SADAR_BALANCE.batasWaktuDatangJauhDetik,
      jedaRencana: NPC_SADAR_BALANCE.selangRencanaUlangDetik,
      tujuanTerakhir: pTile,
    });
    return true;
  }

  private mulaiPulangTamuJauh(t: TamuStafJauh): void {
    t.fase = "pulang";
    t.staf.gelembung = null;
    const peta = this.petaDunia;
    if (!peta) {
      this.kembalikanTamuJauh(t);
      const idx = this.tamuJauh.indexOf(t);
      if (idx >= 0) this.tamuJauh.splice(idx, 1);
      return;
    }
    const mejaDunia: GridPoint = {
      col: t.staf.meja.col + t.ruangAsal.ox,
      row: t.staf.meja.row + t.ruangAsal.oy,
    };
    const jalur = cariJalurDunia(peta, t.staf.tile(), mejaDunia);
    const akhir = jalur[jalur.length - 1];
    if (
      akhir &&
      (akhir.col !== mejaDunia.col || akhir.row !== mejaDunia.row) &&
      Math.abs(akhir.col - mejaDunia.col) + Math.abs(akhir.row - mejaDunia.row) === 1
    ) {
      // Tile meja asal staf diblokir bagi pemain di petaDunia; staf melangkah masuk ke mejanya sendiri
      jalur.push(mejaDunia);
    } else if (
      jalur.length === 0 &&
      (t.staf.tile().col !== mejaDunia.col || t.staf.tile().row !== mejaDunia.row) &&
      Math.abs(t.staf.tile().col - mejaDunia.col) + Math.abs(t.staf.tile().row - mejaDunia.row) === 1
    ) {
      jalur.push(mejaDunia);
    }
    t.staf.jalur = jalur;
    t.staf.bergerak = jalur.length > 0;
    if (jalur.length === 0) {
      this.kembalikanTamuJauh(t);
      const idx = this.tamuJauh.indexOf(t);
      if (idx >= 0) this.tamuJauh.splice(idx, 1);
    }
  }

  /**
   * Kurir lintas ruangan (kerja berpasangan): staf dari ruangan asal mengambil paket di sana,
   * berjalan lewat pintu ke ruangan aktif, menaruh paket, lalu pulang ke mejanya. Selama pergi,
   * ia tidak digambar di ruangan asal, jadi tidak pernah ada dua sosok yang sama.
   */
  private updatePengantar(dt: number): void {
    const peta = this.petaDunia;
    const kiriman = this.roleController.getKirimanLintasRuang?.() ?? null;
    if (!peta || !kiriman) return;
    const p = this.pengantar;
    if (!p) {
      if (this.jedaPengantar > 0) {
        this.jedaPengantar -= dt;
        return;
      }
      if (kiriman.butuh && !this.shiftEnded) this.mulaiPengantar(peta);
      return;
    }
    const s = p.staf;
    p.sisaBatas -= dt;
    if (s.paketGerak) {
      s.paketGerak.t += dt / NPC_SADAR_BALANCE.lamaGerakPaketDetik;
      if (s.paketGerak.t < 1) return;
      const g = s.paketGerak;
      s.paketGerak = null;
      if (p.fase === "ambil" && g.ambil) {
        this.arahkanPengantar(p, kiriman.titikTaruh, "berangkat");
      } else if (p.fase === "taruh" && !g.ambil) {
        this.roleController.terimaKirimanLintasRuang?.();
        this.arahkanPengantarPulang(p);
      }
      return;
    }
    gerakkanStafSepanjangJalur(s, dt);
    if (s.bergerak || s.jalur.length > 0) {
      // Tersesat terlalu lama (jalur tertutup): putar balik pulang lewat jalur baru
      if (p.sisaBatas <= 0 && p.fase !== "pulang") this.arahkanPengantarPulang(p);
      return;
    }
    if (p.fase === "ambil") {
      const titik = TITIK_AMBIL_KIRIMAN[p.ruangAsal.role];
      if (titik) s.sv.facingRow = titik.hadap;
      const depan = titik ? permukaanDepan(titik) : s.tile();
      s.bawaPaket = true;
      s.paketGerak = {
        t: 0,
        ambil: true,
        meja: { col: depan.col + p.ruangAsal.ox, row: depan.row + p.ruangAsal.oy },
        simpan: false,
      };
    } else if (p.fase === "berangkat") {
      s.sv.facingRow = kiriman.titikTaruh.hadap;
      s.bawaPaket = false;
      s.paketGerak = { t: 0, ambil: false, meja: kiriman.permukaan, simpan: false };
      p.fase = "taruh";
    } else if (p.fase === "pulang") {
      this.kembalikanPengantar(p);
    }
  }

  private mulaiPengantar(peta: PetaDunia): void {
    for (const pasangan of PASANGAN_KERJA) {
      const pengatur = this.stafTetangga.get(pasangan.unit);
      const ruangAsal = peta.ruang.find((r) => r.role === pasangan.unit);
      const ambil = TITIK_AMBIL_KIRIMAN[pasangan.unit];
      if (!pengatur || !ruangAsal || ruangAsal.aktif || !ambil) continue;
      const tokoh = pilihPengantar(pasangan, pengatur.staf.some((x) => x.tokoh === pasangan.rekan));
      // Tunggu sampai ia selesai dengan pekerjaannya sendiri (tidak sedang berjalan/membawa paket)
      const s = pengatur.staf.find(
        (x) =>
          x.tokoh === tokoh &&
          !x.dipinjamLuar &&
          x.tugas === null &&
          !x.bergerak &&
          !x.bawaPaket &&
          !x.paketGerak,
      );
      if (!s) continue;
      s.sv.col += ruangAsal.ox;
      s.sv.row += ruangAsal.oy;
      s.dipinjamLuar = true;
      s.aktivitas = null;
      s.sibuk = false;
      s.gelembung = null;
      const p: PengantarKiriman = { staf: s, ruangAsal, fase: "ambil", sisaBatas: 0 };
      const tujuan = { ...ambil, col: ambil.col + ruangAsal.ox, row: ambil.row + ruangAsal.oy };
      if (!this.arahkanPengantar(p, tujuan, "ambil", true)) {
        // Tidak ada jalan: batalkan tanpa memindahkan siapa pun
        s.sv.col -= ruangAsal.ox;
        s.sv.row -= ruangAsal.oy;
        s.dipinjamLuar = false;
        s.aktivitas = s.titikKini.aktivitas;
        this.jedaPengantar = PASANGAN_KERJA_BALANCE.jedaBerangkatDetik;
        continue;
      }
      this.pengantar = p;
      return;
    }
  }

  /** Arahkan pengantar ke titik (koordinat ruangan aktif). False bila tidak ada jalan ke sana. */
  private arahkanPengantar(
    p: PengantarKiriman,
    titik: Pick<TitikKerjaStaf, "col" | "row">,
    fase: PengantarKiriman["fase"],
    cekSaja = false,
  ): boolean {
    const peta = this.petaDunia;
    if (!peta) return false;
    const dari = p.staf.tile();
    const sudahDiSana = dari.col === titik.col && dari.row === titik.row;
    const jalur = sudahDiSana ? [] : cariJalurDunia(peta, dari, { col: titik.col, row: titik.row });
    if (!sudahDiSana && jalur.length === 0) {
      if (cekSaja) return false;
      this.arahkanPengantarPulang(p);
      return false;
    }
    p.staf.jalur = jalur;
    p.staf.bergerak = jalur.length > 0;
    p.fase = fase;
    p.sisaBatas = PASANGAN_KERJA_BALANCE.batasPerjalananDetik;
    return true;
  }

  private arahkanPengantarPulang(p: PengantarKiriman): void {
    const peta = this.petaDunia;
    p.fase = "pulang";
    p.sisaBatas = PASANGAN_KERJA_BALANCE.batasPerjalananDetik;
    if (!peta) {
      this.kembalikanPengantar(p);
      return;
    }
    const meja = { col: p.staf.meja.col + p.ruangAsal.ox, row: p.staf.meja.row + p.ruangAsal.oy };
    const jalur = cariJalurDunia(peta, p.staf.tile(), meja);
    const akhir = jalur[jalur.length - 1] ?? p.staf.tile();
    // Tile meja asal diblokir bagi pemain di peta gabungan; staf melangkah masuk ke mejanya sendiri
    if ((akhir.col !== meja.col || akhir.row !== meja.row) && Math.abs(akhir.col - meja.col) + Math.abs(akhir.row - meja.row) === 1) {
      jalur.push(meja);
    }
    p.staf.jalur = jalur;
    p.staf.bergerak = jalur.length > 0;
  }

  /** Pengantar sampai di mejanya: kembali menjadi staf ruangan asal. */
  private kembalikanPengantar(p: PengantarKiriman): void {
    const s = p.staf;
    s.titikKini = s.meja;
    s.sv.col = s.meja.col;
    s.sv.row = s.meja.row;
    s.sv.facingRow = s.meja.hadap;
    s.aktivitas = s.meja.aktivitas;
    s.sibuk = s.meja.sibuk;
    s.gelembung = null;
    s.jalur = [];
    s.bergerak = false;
    s.tugas = null;
    s.paketGerak = null;
    s.bawaPaket = false;
    s.dipinjamLuar = false;
    this.pengantar = null;
    this.jedaPengantar = PASANGAN_KERJA_BALANCE.jedaBerangkatDetik;
  }

  private kembalikanTamuJauh(t: TamuStafJauh): void {
    const s = t.staf;
    s.sv.col -= t.ruangAsal.ox;
    s.sv.row -= t.ruangAsal.oy;
    s.titikKini = s.meja;
    s.sv.col = s.meja.col;
    s.sv.row = s.meja.row;
    s.sv.facingRow = s.meja.hadap;
    s.aktivitas = s.meja.aktivitas;
    s.sibuk = s.meja.sibuk;
    s.gelembung = null;
    s.jalur = [];
    s.bergerak = false;
    s.tugas = null;
    s.dipinjamLuar = false;
  }

  private updateTamuJauh(dt: number): void {
    if (this.tamuJauh.length === 0) return;
    if (!this.activeRandomEvent) {
      for (let i = this.tamuJauh.length - 1; i >= 0; i -= 1) {
        const t = this.tamuJauh[i];
        if (t && t.fase === "bicara") {
          this.mulaiPulangTamuJauh(t);
        }
      }
    }
    for (let i = this.tamuJauh.length - 1; i >= 0; i -= 1) {
      const t = this.tamuJauh[i];
      if (!t) continue;
      if (t.fase === "pulang") {
        gerakkanStafSepanjangJalur(t.staf, dt);
        if (t.staf.jalur.length === 0 && !t.staf.bergerak) {
          this.kembalikanTamuJauh(t);
          this.tamuJauh.splice(i, 1);
        }
        continue;
      }
      if (t.fase !== "datang") continue;

      t.sisaBatas -= dt;
      t.jedaRencana -= dt;
      const pTile: GridPoint = {
        col: Math.round(this.player.x),
        row: Math.round(this.player.y),
      };
      if (
        this.petaDunia &&
        t.jedaRencana <= 0 &&
        (!t.tujuanTerakhir ||
          t.tujuanTerakhir.col !== pTile.col ||
          t.tujuanTerakhir.row !== pTile.row)
      ) {
        t.jedaRencana = NPC_SADAR_BALANCE.selangRencanaUlangDetik;
        t.tujuanTerakhir = pTile;
        t.staf.jalur = cariJalurDunia(this.petaDunia, t.staf.tile(), pTile);
      }
      gerakkanStafSepanjangJalur(t.staf, dt);

      const sampai = sudahSampai(
        t.staf.sv.col,
        t.staf.sv.row,
        this.player.x,
        this.player.y,
        NPC_SADAR_BALANCE.jarakSampaiTile,
      );
      const bolehBicara =
        this.resolveTopActiveModal().kind === "none" &&
        this.phone.status === "diam" &&
        !this.phone.mengunciGerak;

      if (sampai && !bolehBicara) {
        t.staf.jalur = [];
        t.staf.bergerak = false;
        t.staf.sv.facingRow = arahHadap(t.staf.sv.col, t.staf.sv.row, this.player.x, this.player.y);
        continue;
      }

      if (bolehBicara && sampai && t.ev) {
        const ev = t.ev;
        t.ev = null;
        t.fase = "bicara";
        t.staf.jalur = [];
        t.staf.bergerak = false;
        t.staf.sv.facingRow = arahHadap(t.staf.sv.col, t.staf.sv.row, this.player.x, this.player.y);
        t.staf.gelembung = "bicara";
        this.bukaCutsceneKedatangan({
          ev,
          pembawa: t.tokoh,
          atasNama: t.tokoh,
          aktivitasAtasNama: null,
          keluhanPasien: t.keluhanPasien,
        });
        continue;
      }

      if (
        bolehBicara &&
        t.ev &&
        (t.sisaBatas <= 0 || (t.staf.jalur.length === 0 && !t.staf.bergerak))
      ) {
        const ev = t.ev;
        t.ev = null;
        t.fase = "bicara";
        t.staf.jalur = [];
        t.staf.bergerak = false;
        t.staf.gelembung = "bicara";
        if (t.keluhanPasien) {
          const d = ambilTeks(this.locale).gameplay;
          this.openRandomEventModal(ev, {
            pembicara: t.tokoh,
            keterangan: formatTeks(d.npcKeluhanPasien, {
              nama: d.namaStaf[t.tokoh],
            }),
          });
        } else {
          this.openRandomEventModal(ev, { pembicara: t.tokoh });
        }
        playGameSfx("event_alert", this.getSfxVolume());
        this.emitHudSnapshot();
      }
    }
  }

  /** Rutinitas staf + staf yang sampai di sebelah karakter membuka cutscene. */
  private updateStaf(dt: number): void {
    // Staf ruangan tetangga tetap menjalankan rutinitas tupoksinya (staf yang dipinjam dilewati)
    for (const p of this.stafTetangga.values()) {
      p.update(dt, LUAR_RUANG, false, false);
    }
    this.updateTamuJauh(dt);
    this.updatePengantar(dt);
    const pengatur = this.pengaturStaf;
    if (!pengatur) return;
    // Cutscene sudah ditutup (dipilih atau habis waktu): staf kembali bekerja
    if (!this.activeRandomEvent && pengatur.sedangMenungguBicara()) {
      pengatur.selesaiBicara();
    }
    const bolehBicara =
      !pengatur.adaTugasPesan() ||
      (this.resolveTopActiveModal().kind === "none" &&
        this.phone.status === "diam" &&
        !this.phone.mengunciGerak);
    const datang = pengatur.update(
      dt,
      this.player,
      this.ruangPemain === this.role,
      bolehBicara,
    );
    if (datang) this.bukaCutsceneKedatangan(datang);
    this.aturLoketBantuan(pengatur);
  }

  /** Rekan apoteker membuka loket di sebelah saat antrean ramai (D-41). */
  private aturLoketBantuan(pengatur: PengaturStaf): void {
    const rc = this.roleController;
    if (!rc.getBantuanLoket) return;
    const bantuan = rc.getBantuanLoket();
    if (bantuan) {
      pengatur.tahanDi(bantuan.tokoh, bantuan.titik);
      this.tokohLoketBantuan = bantuan.tokoh;
    } else if (this.tokohLoketBantuan) {
      pengatur.tahanDi(this.tokohLoketBantuan, null);
      this.tokohLoketBantuan = null;
    }
    rc.setPembantuLoketSiap?.(bantuan ? pengatur.diTitikTahan(bantuan.tokoh) : false);
  }

  private bukaCutsceneKedatangan(datang: KedatanganStaf): void {
    const d = ambilTeks(this.locale).gameplay;
    const nama = d.namaStaf[datang.pembawa];
    const keterangan = datang.keluhanPasien
      ? formatTeks(d.npcKeluhanPasien, { nama })
      : datang.pembawa === datang.atasNama
        ? formatTeks(d.npcDatang, { nama })
        : formatTeks(
            datang.aktivitasAtasNama ? d.npcTitipPesanSibuk : d.npcTitipPesan,
            {
              nama,
              asal: d.namaStaf[datang.atasNama],
              aktivitas: datang.aktivitasAtasNama
                ? d.aktivitasStaf[datang.aktivitasAtasNama]
                : "",
            },
          );
    // Karakter menoleh ke staf yang datang (baik staf seruangan maupun tamu lintas ruangan)
    const staf =
      this.pengaturStaf?.staf.find((x) => x.tokoh === datang.pembawa) ??
      this.tamuJauh.find((t) => t.staf.tokoh === datang.pembawa)?.staf;
    if (staf) {
      this.player.path = [];
      this.player.pendingStation = null;
      this.player.pendingCustomAction = null;
      const arah = staf.sv.col - this.player.x;
      const arahY = staf.sv.row - this.player.y;
      this.player.facing =
        Math.abs(arah) >= Math.abs(arahY)
          ? arah < 0
            ? "left"
            : "right"
          : arahY < 0
            ? "up"
            : "down";
    }
    this.openRandomEventModal(datang.ev, { pembicara: datang.pembawa, keterangan });
    playGameSfx("event_alert", this.getSfxVolume());
    this.emitHudSnapshot();
  }

  /** Penempatan staf & kendaraan yang digambar di ruangan aktif (termasuk tamu lintas ruangan). */
  private stafDigambar(): readonly StaffOrVehiclePlacement[] {
    const dasar = this.pengaturStaf?.semuaPenempatan() ?? this.layout.staffAndVehicles;
    if (this.tamuJauh.length === 0 && !this.pengantar) return dasar;
    this.penempatanStafGabungan.length = 0;
    for (const sv of dasar) this.penempatanStafGabungan.push(sv);
    for (const t of this.tamuJauh) this.penempatanStafGabungan.push(t.staf.sv);
    if (this.pengantar) this.penempatanStafGabungan.push(this.pengantar.staf.sv);
    return this.penempatanStafGabungan;
  }

  private checkAndHandleGameOver(): boolean {
    if (this.shiftEnded) return true;
    if (this.tutorial) {
      // Tutorial tidak pernah berakhir dini: jaga stat di batas aman
      const floor = TUTORIAL_BALANCE.statFloor;
      this.stats.tenaga = Math.max(floor, this.stats.tenaga);
      this.stats.stamina = Math.max(floor, this.stats.stamina);
      this.stats.moral = Math.max(floor, this.stats.moral);
      this.stats.kacau = Math.min(
        TUTORIAL_BALANCE.kacauCeiling,
        this.stats.kacau,
      );
      return false;
    }
    const reason = checkEarlyGameOver(this.stats);
    if (reason !== null) {
      this.finishShift(reason);
      return true;
    }
    return false;
  }

  private finishShift(earlyReason: EarlyGameOverReason | null): void {
    if (this.shiftEnded) return;
    this.shiftEnded = true;
    this.phone.reset();
    this.pendingPhoneEvent = null;
    this.peneleponTertunda = null;
    this.pengaturStaf?.batalkanSemua();
    for (const t of this.tamuJauh) {
      this.kembalikanTamuJauh(t);
    }
    this.tamuJauh.length = 0;
    if (this.pengantar) this.kembalikanPengantar(this.pengantar);
    this.player.moving = false;
    this.player.path = [];
    this.keyboardInput.clearAll();
    this.setCanvasCursor(false);
    this.pantryModalOpen = false;
    this.activeRandomEvent = null;
    this.suasana = null;

    const finalStatsSnapshot: ShiftStats = {
      tenaga: Math.round(this.stats.tenaga),
      stamina: Math.round(this.stats.stamina),
      moral: Math.round(this.stats.moral),
      uang: Math.round(this.stats.uang),
      kacau: Math.round(this.stats.kacau),
    };

    const scoreBreakdown = calculateShiftScoreBreakdown({
      served: this.servedCount,
      correctAnswers: this.correctCounselingCount,
      totalQuestions: this.totalCounselingCount,
      mistakes: this.mistakeCount,
      finalStats: finalStatsSnapshot,
      difficulty: this.difficulty,
      shiftLength: this.shiftLength,
      earlyGameOverReason: earlyReason,
    });

    const newlyUnlockedBadges = evaluateNewlyUnlockedBadges(
      {
        role: this.role,
        difficulty: this.difficulty,
        served: this.servedCount,
        mistakes: this.mistakeCount,
        lasaTrapsHit: this.lasaTrapCount,
        walkouts: this.walkoutCount,
        maxCounselingStreak: this.maxCounselingStreak,
        finalStats: finalStatsSnapshot,
        earlyGameOverReason: earlyReason,
        completedRolesHistory: this.completedRolesHistory,
      },
      this.unlockedBadges,
    );

    const isNewPersonalBest = this.onPersistOutcome(
      this.role,
      scoreBreakdown.finalScore,
      earlyReason,
      newlyUnlockedBadges,
    );

    this.recapData = {
      role: this.role,
      difficulty: this.difficulty,
      shiftLength: this.shiftLength,
      endedAtClockMinutes: Math.floor(this.clockMinutes),
      earlyGameOverReason: earlyReason,
      served: this.servedCount,
      mistakes: this.mistakeCount,
      correctAnswers: this.correctCounselingCount,
      totalQuestions: this.totalCounselingCount,
      lasaTrapsHit: this.lasaTrapCount,
      walkouts: this.walkoutCount,
      finalStats: finalStatsSnapshot,
      scoreBreakdown,
      newlyUnlockedBadges,
      isNewPersonalBest,
      logAksi: {
        detikMain: Math.ceil(this.detikBermain * 10) / 10,
        waktuLayani: [...this.waktuLayani],
        waktuSalah: [...this.waktuSalah],
      },
    };

    if (this.kampanye) {
      this.onHariKampanyeSelesai?.({
        skor: scoreBreakdown.finalScore,
        bintang: scoreBreakdown.stars,
        akhirDini: earlyReason !== null,
      });
    }

    this.emitHudSnapshot();
  }

  private showToast(message: string): void {
    this.toastText = message;
    this.toastTimerSeconds = 3.5;
    this.forceNextHudSync = true;
  }

  private updateAmbientPatients(dt: number): void {
    const walkSpeed = MOVEMENT_BALANCE.patientWalkSpeedTilesPerSecond;
    const roleNpcs = this.roleController.getVisualNpcs();
    // Pasien yang tidak mengantre mencari kursi kosong lalu duduk menunggu
    const allowAmbientChairUse = this.seats.length > 0;
    const randomActions: readonly SeatedActionKind[] = [
      "phone",
      "turn_left",
      "turn_right",
    ];

    for (const pt of this.ambientPatients) {
      pt.animTime += dt;

      if (pt.seatPhase === "sitting") {
        const dur = Math.max(0.08, SEAT_ANIM_BALANCE.sitTransitionSeconds);
        pt.transitionProgress = Math.min(1, pt.transitionProgress + dt / dur);
        const t = pt.transitionProgress;
        pt.x =
          pt.transitionFrom.x + (pt.transitionTo.x - pt.transitionFrom.x) * t;
        pt.y =
          pt.transitionFrom.y + (pt.transitionTo.y - pt.transitionFrom.y) * t;
        pt.moving = false;
        pt.facing = pt.seatFacing;
        pt.seatedPose = t < 0.25 ? undefined : t < 0.72 ? "half_sit" : "idle";

        if (pt.transitionProgress >= 1) {
          pt.seatPhase = "seated";
          pt.seatedPose = "idle";
          pt.waitTimerSeconds =
            SEAT_ANIM_BALANCE.ambientSitMinSeconds +
            Math.random() *
              (SEAT_ANIM_BALANCE.ambientSitMaxSeconds -
                SEAT_ANIM_BALANCE.ambientSitMinSeconds);
          const seat = pt.seatId
            ? this.seats.find((s) => s.id === pt.seatId)
            : undefined;
          if (seat) {
            seat.state = "occupied";
            seat.occupantId = pt.id;
          }
        }
        continue;
      }

      if (pt.seatPhase === "seated") {
        pt.moving = false;
        pt.facing = pt.seatFacing;
        if (pt.seatAnchorPos) {
          pt.x = pt.seatAnchorPos.x;
          pt.y = pt.seatAnchorPos.y;
        }

        if (pt.activeRandomActionRemaining > 0) {
          pt.activeRandomActionRemaining -= dt;
          if (pt.activeRandomActionRemaining <= 0) {
            pt.seatedPose = "idle";
            pt.nextRandomActionTimer =
              SEAT_ANIM_BALANCE.randomActionMinSeconds +
              Math.random() *
                (SEAT_ANIM_BALANCE.randomActionMaxSeconds -
                  SEAT_ANIM_BALANCE.randomActionMinSeconds);
          }
        } else {
          pt.nextRandomActionTimer -= dt;
          if (pt.nextRandomActionTimer <= 0) {
            pt.seatedPose =
              randomActions[Math.floor(Math.random() * randomActions.length)] ??
              "phone";
            pt.activeRandomActionRemaining =
              SEAT_ANIM_BALANCE.randomActionDurationSeconds;
          }
        }

        pt.waitTimerSeconds -= dt;
        if (pt.waitTimerSeconds <= 0 && pt.approachTile) {
          pt.seatPhase = "standing";
          pt.transitionFrom = { x: pt.x, y: pt.y };
          pt.transitionTo = {
            x: pt.approachTile.col,
            y: pt.approachTile.row,
          };
          pt.transitionProgress = 0;
          pt.seatedPose = "idle";
        }
        continue;
      }

      if (pt.seatPhase === "standing") {
        const dur = Math.max(0.08, SEAT_ANIM_BALANCE.standTransitionSeconds);
        pt.transitionProgress = Math.min(1, pt.transitionProgress + dt / dur);
        const t = pt.transitionProgress;
        pt.x =
          pt.transitionFrom.x + (pt.transitionTo.x - pt.transitionFrom.x) * t;
        pt.y =
          pt.transitionFrom.y + (pt.transitionTo.y - pt.transitionFrom.y) * t;
        pt.moving = false;
        pt.facing = pt.seatFacing;
        pt.seatedPose = t < 0.28 ? "idle" : t < 0.75 ? "half_sit" : undefined;

        if (pt.transitionProgress >= 1) {
          if (pt.approachTile) {
            pt.x = pt.approachTile.col;
            pt.y = pt.approachTile.row;
          }
          const seat = pt.seatId
            ? this.seats.find((s) => s.id === pt.seatId)
            : undefined;
          if (seat && seat.occupantId === pt.id) {
            seat.state = "free";
            seat.occupantId = undefined;
          }
          pt.seatId = null;
          pt.seatRow = null;
          pt.seatAnchorPos = null;
          pt.seatedPose = undefined;
          pt.seatPhase = "roaming";
          pt.waitTimerSeconds = 1.8;
        }
        continue;
      }

      if (pt.path.length > 0) {
        const next = pt.path[0];
        if (!next) {
          pt.moving = false;
          continue;
        }
        const dx = next.col - pt.x;
        const dy = next.row - pt.y;
        const dist = Math.hypot(dx, dy);

        if (Math.abs(dx) > Math.abs(dy)) {
          pt.facing = dx < 0 ? "left" : "right";
        } else if (Math.abs(dy) > 0.001) {
          pt.facing = dy < 0 ? "up" : "down";
        }

        const step = walkSpeed * dt;
        if (dist <= step) {
          pt.x = next.col;
          pt.y = next.row;
          pt.path.shift();
          if (pt.path.length === 0) {
            pt.moving = false;
            if (pt.seatPhase === "toSeat" && pt.seatAnchorPos) {
              pt.seatPhase = "sitting";
              pt.transitionFrom = { x: pt.x, y: pt.y };
              pt.transitionTo = {
                x: pt.seatAnchorPos.x,
                y: pt.seatAnchorPos.y,
              };
              pt.transitionProgress = 0;
              pt.facing = pt.seatFacing;
            } else {
              pt.seatPhase = "roaming";
              pt.facing = pt.defaultFacing;
              pt.waitTimerSeconds = 3.5 + ((pt.waypointIndex * 1.7) % 3.2);
            }
          } else {
            pt.moving = true;
          }
        } else {
          pt.x += (dx / dist) * step;
          pt.y += (dy / dist) * step;
          pt.moving = true;
        }
        continue;
      }

      pt.moving = false;
      if (pt.waypoints.length <= 1 && !allowAmbientChairUse) continue;

      pt.waitTimerSeconds -= dt;
      if (pt.waitTimerSeconds <= 0) {
        const startTile: GridPoint = {
          col: Math.round(pt.x),
          row: Math.round(pt.y),
        };
        const actorWalkable = buildWalkableForActor(
          this.walkable,
          this.seats,
          pt.id,
        );

        // Di ruang selain Kasir, pasien latar bisa memilih kursi kosong terdekat untuk duduk beristirahat
        if (
          allowAmbientChairUse &&
          Math.random() < SEAT_ANIM_BALANCE.ambientSeekSeatChance
        ) {
          const freeSeat = this.seats.find((s) => s.state === "free");
          if (freeSeat) {
            const seatPath = findPathAStar(
              actorWalkable,
              startTile,
              freeSeat.approachTile,
            );
            if (
              seatPath.length > 0 ||
              (startTile.col === freeSeat.approachTile.col &&
                startTile.row === freeSeat.approachTile.row)
            ) {
              freeSeat.state = "reserved";
              freeSeat.occupantId = pt.id;
              pt.seatId = freeSeat.id;
              pt.seatRow = freeSeat.tile.row;
              pt.seatFacing = freeSeat.facing;
              pt.approachTile = freeSeat.approachTile;
              pt.seatAnchorPos = {
                x:
                  freeSeat.tile.col +
                  freeSeat.seatOffset.x / CANVAS_BALANCE.tileSize,
                y:
                  freeSeat.tile.row +
                  freeSeat.seatOffset.y / CANVAS_BALANCE.tileSize,
              };
              pt.seatPhase = seatPath.length > 0 ? "toSeat" : "sitting";
              pt.transitionFrom = { x: pt.x, y: pt.y };
              pt.transitionTo = {
                x: pt.seatAnchorPos.x,
                y: pt.seatAnchorPos.y,
              };
              pt.transitionProgress = 0;
              pt.path = seatPath;
              continue;
            }
          }
        }

        if (pt.waypoints.length <= 1) {
          pt.waitTimerSeconds = 3.0;
          continue;
        }

        pt.waypointIndex = (pt.waypointIndex + 1) % pt.waypoints.length;
        const target = pt.waypoints[pt.waypointIndex];
        if (target) {
          const occupied =
            this.ambientPatients.some(
              (other) =>
                other.id !== pt.id &&
                Math.round(other.x) === target.col &&
                Math.round(other.y) === target.row,
            ) ||
            roleNpcs.some(
              (rn) =>
                Math.round(rn.x) === target.col &&
                Math.round(rn.y) === target.row,
            );

          if (occupied) {
            pt.waitTimerSeconds = 2.2;
            continue;
          }

          const newPath = findPathAStar(actorWalkable, startTile, target);
          if (newPath.length > 0) {
            pt.path = newPath;
          } else {
            pt.waitTimerSeconds = 3.5;
          }
        }
      }
    }
  }

  private updatePathMovement(dt: number, tileSpeed: number): void {
    // Sisa langkah dibawa ke simpul berikutnya: tanpa ini pemain "tersendat" sesaat di
    // setiap batas tile (sisa jarak frame itu hilang), terasa patah-patah saat berjalan.
    let sisa = tileSpeed * dt;
    while (sisa > 0) {
      const nextNode = this.player.path[0];
      if (!nextNode) {
        this.player.moving = false;
        return;
      }

      const dx = nextNode.col - this.player.x;
      const dy = nextNode.row - this.player.y;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) > Math.abs(dy)) {
        this.player.facing = dx < 0 ? "left" : "right";
      } else if (Math.abs(dy) > 0.001) {
        this.player.facing = dy < 0 ? "up" : "down";
      }

      if (dist > sisa) {
        this.player.x += (dx / dist) * sisa;
        this.player.y += (dy / dist) * sisa;
        this.player.moving = true;
        return;
      }

      sisa -= dist;
      this.player.x = nextNode.col;
      this.player.y = nextNode.row;
      this.player.path.shift();

      if (this.player.path.length === 0) {
        this.player.moving = false;
        this.targetMarker = null;
        if (this.tetanggaTertunda) {
          const tujuan = this.tetanggaTertunda;
          this.tetanggaTertunda = null;
          this.interaksiTetangga(tujuan);
        }
        if (this.player.pendingStation) {
          const station = this.player.pendingStation;
          this.player.pendingStation = null;
          this.player.pendingCustomAction = null;
          this.faceTowardsStation(station);
          this.interactWithStation(station);
        }
        return;
      }
      this.player.moving = true;
    }
  }

  private canPlayerOccupy(
    x: number,
    y: number,
    walkable: readonly (readonly boolean[])[],
  ): boolean {
    const r = MOVEMENT_BALANCE.playerCollisionRadiusTiles;
    const peta = this.petaDunia;
    const pijak = (c: number, b: number) =>
      peta ? bisaDipijakDunia(peta, c, b) : isWalkableTile(walkable, c, b);
    return (
      pijak(Math.round(x - r), Math.round(y - r)) &&
      pijak(Math.round(x + r), Math.round(y - r)) &&
      pijak(Math.round(x - r), Math.round(y + r)) &&
      pijak(Math.round(x + r), Math.round(y + r))
    );
  }

  private updateKeyboardMovement(
    dt: number,
    tileSpeed: number,
    moveDir: { x: number; y: number },
  ): void {
    if (moveDir.x === 0 && moveDir.y === 0) {
      this.player.moving = false;
      return;
    }

    // 4 arah hadap sprite: untuk diagonal gunakan sumbu dominan
    if (Math.abs(moveDir.x) >= Math.abs(moveDir.y)) {
      this.player.facing = moveDir.x < 0 ? "left" : "right";
    } else {
      this.player.facing = moveDir.y < 0 ? "up" : "down";
    }

    // moveDir sudah ternormalisasi (panjang = 1), sehingga diagonal tidak lebih cepat dari lurus
    const stepX = moveDir.x * tileSpeed * dt;
    const stepY = moveDir.y * tileSpeed * dt;

    const playerWalkable = this.walkablePemain();

    // Proses sumbu X dan Y terpisah agar karakter mulus menyusur dinding/konter tanpa macet
    let moved = false;
    if (
      stepX !== 0 &&
      this.canPlayerOccupy(this.player.x + stepX, this.player.y, playerWalkable)
    ) {
      this.player.x += stepX;
      moved = true;
    }
    if (
      stepY !== 0 &&
      this.canPlayerOccupy(this.player.x, this.player.y + stepY, playerWalkable)
    ) {
      this.player.y += stepY;
      moved = true;
    }
    this.player.moving = moved;
  }

  /**
   * Matriks jalan pemain di-cache: bagi pemain, kursi selalu terblokir apa pun okupansinya,
   * jadi hasilnya hanya bergantung pada `walkable` dasar. Dulu matriks baru dibuat tiap
   * frame saat berjalan dengan keyboard (sampah memori → jeda GC, gerak tersendat di HP).
   */
  private walkablePemainCache: { dasar: readonly (readonly boolean[])[]; kursi: number; m: boolean[][] } | null = null;
  private walkablePemain(): boolean[][] {
    const c = this.walkablePemainCache;
    if (c && c.dasar === this.walkable && c.kursi === this.seats.length) return c.m;
    const m = buildWalkableForActor(this.walkable, this.seats, "player");
    this.walkablePemainCache = { dasar: this.walkable, kursi: this.seats.length, m };
    return m;
  }

  private faceTowardsStation(station: RoomStation): void {
    const centerCol = station.col + (station.widthTiles - 1) / 2;
    const centerRow = station.row + (station.heightTiles - 1) / 2;
    const dx = centerCol - this.player.x;
    const dy = centerRow - this.player.y;
    if (Math.abs(dy) >= Math.abs(dx)) {
      this.player.facing = dy < 0 ? "up" : "down";
    } else {
      this.player.facing = dx < 0 ? "left" : "right";
    }
  }

  private findStationAt(col: number, row: number): RoomStation | null {
    for (const st of this.layout.stations) {
      if (
        col >= st.col &&
        col < st.col + st.widthTiles &&
        row >= st.row &&
        row < st.row + st.heightTiles
      ) {
        return st;
      }
    }

    // Ergonomi layar sentuh: ketukan tepat pada plakat nama di atas stasiun (row - 1)
    const highlighted = new Set(this.targetSaatIni());
    for (const st of this.layout.stations) {
      const onLabelBand =
        row === st.row - 1 && col >= st.col && col < st.col + st.widthTiles;
      if (
        onLabelBand &&
        (!isWalkableTile(this.walkable, col, row) || highlighted.has(st.id))
      ) {
        return st;
      }
    }

    return null;
  }

  private isTutorialInteractionAllowed(stationId: string): boolean {
    if (!this.tutorial) return true;
    if (this.tutorial.izinkanInteraksi(stationId)) return true;
    this.showToast(ambilTeks(this.locale).tutorial.toastIkutiPetunjuk);
    return false;
  }

  private interactWithStation(station: RoomStation): void {
    if (!this.isTutorialInteractionAllowed(station.id)) return;
    playGameSfx("pickup", this.getSfxVolume());

    // Telepon berdering: angkat (animasi), lalu dialog muncul setelah gagang di telinga
    if (station.id === this.phoneStation?.id && this.phone.status !== "diam") {
      if (this.phone.status === "berdering") {
        this.answerPhone();
        this.emitTutorialEvent("interaksi", station.id);
        this.emitHudSnapshot();
      }
      return;
    }
    if (station.kind === "lab") {
      const permintaan = this.roleController.getPermintaanRacik?.() ?? null;
      if (!permintaan) {
        this.showToast(ambilTeks(this.locale).lab.toastTidakAdaRacikan);
      } else {
        this.sesiLab += 1;
        this.labRacik = {
          kode: permintaan.kode,
          resepId: permintaan.resepId,
          pemesan: permintaan.pemesan,
          kali: kaliAman(permintaan.kali ?? 1),
          sesi: this.sesiLab,
          mulaiDetik: this.detikBermain,
        };
      }
      this.emitTutorialEvent("interaksi", station.id);
      this.emitHudSnapshot();
      return;
    }
    if (station.kind === "library") {
      this.bukuResep = { mode: "lengkap" };
      this.emitTutorialEvent("interaksi", station.id);
      this.emitHudSnapshot();
      return;
    }
    if (station.id === "pantry") {
      this.pantryModalOpen = true;
      // Beritahu role controller (mis. Ruang Packing me-reset PPE saat masuk Pantri)
      this.roleController.onStationInteract(
        station.id,
        station.labelKey,
        this.controllerCallbacks,
      );
      this.emitHudSnapshot();
      return;
    }

    this.roleController.onStationInteract(
      station.id,
      station.labelKey,
      this.controllerCallbacks,
    );
    this.emitTutorialEvent("interaksi", station.id);
    this.prosesPeristiwaResep();
    this.evaluasiCutscenePengenalan();
    this.checkAndHandleGameOver();
    this.emitHudSnapshot();
  }

  private adaModalKerjaAktif(): boolean {
    if (
      this.activeRandomEvent ||
      this.pantryModalOpen ||
      this.labRacik ||
      this.bukuResep
    ) {
      return true;
    }
    return this.roleController.getActiveModal().kind !== "none";
  }

  private evaluasiCutscenePengenalan(): void {
    const k = this.roleController.getOnboardingContext?.() ?? {
      stage: "default",
      hasOrder: this.roleController.getQueuedCount() > 0,
    };
    const baruTampil = this.pengenalan.evaluasi({
      role: this.role,
      ruangPemain: this.ruangPemain,
      stats: this.stats,
      phoneStatus: this.phone.status,
      pantryOpen: this.pantryModalOpen,
      libraryOpen: this.bukuResep?.mode === "lengkap",
      servedCount: this.servedCount,
      antreanMenunggu: this.roleController.getQueuedCount(),
      konteksPeran: k,
      adaModalLain: this.adaModalKerjaAktif() || this.phone.mengunciGerak,
    });
    if (baruTampil) {
      this.player.path = [];
      this.player.pendingStation = null;
      this.player.pendingCustomAction = null;
      this.player.moving = false;
      this.keyboardInput.clearAll();
      this.forceNextHudSync = true;
    }
  }

  private speakerDisplayName(id: ChibiCharacterId): string {
    const g = ambilTeks(this.locale).gameplay;
    return isStaffCharacter(id) ? g.namaStaf[id] : g.namaPasien[id];
  }

  private resolveTopActiveModal(): ActiveGameplayModal {
    if (this.activeRandomEvent) {
      return {
        kind: "random_event",
        event: this.activeRandomEvent,
        speakerId: this.potretEventAktif?.id ?? this.activeEventSpeaker,
        speakerName: this.potretEventAktif
          ? NAMA_POTRET_TAMU[this.potretEventAktif.id]
          : this.speakerDisplayName(this.activeEventSpeaker),
        speakerEkspresi: this.potretEventAktif?.ekspresi ?? "biasa",
        keterangan: this.keteranganEvent,
        remainingSeconds: Math.ceil(this.eventDecisionRemainingSeconds),
        totalSeconds: this.eventDecisionTotalSeconds,
      };
    }
    if (this.pantryModalOpen) {
      return {
        kind: "pantry",
        cooldownRemainingSeconds: Math.ceil(this.pantryCooldownSeconds),
      };
    }
    if (this.labRacik) {
      return {
        kind: "lab_racik",
        kode: this.labRacik.kode,
        resepId: this.labRacik.resepId,
        pemesan: this.labRacik.pemesan,
        kali: this.labRacik.kali,
        sesi: this.labRacik.sesi,
        resepTerbuka: this.daftarResepTerbuka(),
      };
    }
    if (this.bukuResep) {
      return {
        kind: "buku_resep",
        mode: this.bukuResep.mode,
        resepTerbuka: this.daftarResepTerbuka(),
        resepAktif: this.roleController.getPermintaanRacik?.()?.resepId ?? null,
      };
    }
    const roleModal = this.roleController.getActiveModal();
    if (roleModal.kind !== "none") {
      return roleModal;
    }
    if (this.pengenalan.sedangTampil()) {
      const cutscene = this.pengenalan.buatModal(
        ambilTeks(this.locale),
        (id) => this.speakerDisplayName(id),
      );
      if (cutscene) return cutscene;
    }
    return { kind: "none" };
  }

  private emitHudSnapshot(): void {
    const dict = ambilTeks(this.locale);
    const carried = this.roleController.getCarriedItemBadge();
    const permintaanRacik = this.roleController.getPermintaanRacik?.() ?? null;
    this.onHudSnapshot({
      clockMinutes: Math.floor(this.clockMinutes),
      tenaga: Math.round(this.stats.tenaga),
      stamina: Math.round(this.stats.stamina),
      moral: Math.round(this.stats.moral),
      uang: Math.round(this.stats.uang),
      kacau: Math.round(this.stats.kacau),
      served: this.servedCount,
      mistakes: this.mistakeCount,
      queuedCount: this.roleController.getQueuedCount(),
      currentTaskText:
        this.phone.status === "berdering" && this.phone.sumber !== "peran"
          ? dict.telepon.tugasAngkat
          : this.roleController.getCurrentTaskText(),
      activeOrderChip: this.roleController.getActiveOrderChip(),
      carriedItemLabel: carried ? carried.label : null,
      activeModal: this.resolveTopActiveModal(),
      toastText: this.toastText,
      paused: this.paused,
      recap: this.recapData,
      adaLabRacik: this.layout.stations.some((s) => s.kind === "lab"),
      resepBaru: this.resepBaruBelumDilihat,
      tutorial:
        this.tutorial && !this.tutorialEnded
          ? this.tutorial.buatTampilan(dict)
          : null,
      tupoksi: this.pengenalan.daftarTupoksiHud(this.role, dict),
      resepAktifRacik: permintaanRacik
        ? {
            kode: permintaanRacik.kode,
            resepId: permintaanRacik.resepId,
            kali: kaliAman(permintaanRacik.kali ?? 1),
          }
        : null,
      resepTerbuka: this.daftarResepTerbuka(),
      panduanOtomatisAktif: this.pengenalan.apakahPanduanOtomatisHidup(),
    });
  }

  private drawAtlas(
    ctx: CanvasRenderingContext2D,
    key: AtlasSpriteKey,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void {
    const reg = OWNER_SPRITE_ATLAS[key];
    const dict = ambilTeks(this.locale);
    drawAtlasRegionOrPlaceholder(
      ctx,
      this.assets,
      reg.assetId,
      reg.sx,
      reg.sy,
      reg.sw,
      reg.sh,
      dx,
      dy,
      dw,
      dh,
      formatTeks(dict.stations.missingAssetPlaceholder, { id: key }),
    );
  }

  /**
   * Perabot memanjang (meja, konter, meja pantri): ujung kiri & kanan sprite digambar dengan
   * skala yang sama dengan tingginya, bagian tengah diulang/direntang. Kaki meja tidak ikut
   * melebar dan sprite tidak tampak terpotong saat perabot dibuat 2–4 tile.
   */
  private drawAtlasMelebar(
    ctx: CanvasRenderingContext2D,
    key: AtlasSpriteKey,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void {
    const reg = OWNER_SPRITE_ATLAS[key];
    const entri = this.assets.get(reg.assetId);
    const skala = dh / reg.sh;
    const ujungSumber = Math.floor(reg.sw * PERABOT_MELEBAR.rasioUjung);
    const ujung = Math.round(ujungSumber * skala);
    if (!entri?.image || dw <= reg.sw * skala * 1.05 || dw < ujung * 2 + 4) {
      this.drawAtlas(ctx, key, dx, dy, dw, dh);
      return;
    }
    const img = entri.image;
    const tengahSumber = reg.sw - ujungSumber * 2;
    // Ujung kiri
    ctx.drawImage(img, reg.sx, reg.sy, ujungSumber, reg.sh, snapPiksel(dx), snapPiksel(dy), ujung, snapPiksel(dh));
    // Tengah: direntang (tekstur meja polos sehingga tidak ada pola yang patah)
    ctx.drawImage(
      img,
      reg.sx + ujungSumber,
      reg.sy,
      tengahSumber,
      reg.sh,
      snapPiksel(dx + ujung),
      snapPiksel(dy),
      snapPiksel(dw - ujung * 2) + 0.5,
      snapPiksel(dh),
    );
    // Ujung kanan
    ctx.drawImage(
      img,
      reg.sx + reg.sw - ujungSumber,
      reg.sy,
      ujungSumber,
      reg.sh,
      snapPiksel(dx + dw - ujung),
      snapPiksel(dy),
      ujung,
      snapPiksel(dh),
    );
  }

  /** Barang atlas yang berdiri di atas meja/perabot: bayangan kontak di permukaan lalu barangnya. */
  private drawAtlasDiAtas(
    ctx: CanvasRenderingContext2D,
    key: AtlasSpriteKey,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void {
    gambarBayanganDiPermukaan(ctx, dx + dw / 2, dy + dh - 2, dw);
    this.drawAtlas(ctx, key, dx, dy, dw, dh);
  }

  /** Item 32 px (frame berpadding) yang berdiri di atas meja: bayangan kontak lalu item. */
  private drawItemDiAtas(
    ctx: CanvasRenderingContext2D,
    assetId: string,
    frame: number,
    dx: number,
    dy: number,
    ukuran: number,
    placeholder: string,
  ): void {
    gambarBayanganDiPermukaan(ctx, dx + ukuran / 2, dy + ukuran * PAKET_VISUAL.alasDalamFrame, ukuran * 0.8);
    drawSpriteFrameOrPlaceholder(ctx, this.assets, assetId, frame, 0, dx, dy, ukuran, ukuran, placeholder);
  }

  private isPhaseOnSeat(phase?: PatientPhase): boolean {
    return phase === "sitting" || phase === "seated" || phase === "standing";
  }

  /**
   * Bayangan perabot sebuah ruangan (stasiun, props, kursi). Meja/konter/rak memakai satu
   * bayangan kapsul selebar alasnya yang jatuh sedikit ke kanan-bawah (arah cahaya),
   * sehingga tidak ada lagi deretan elips kecil yang tampak melayang di sudut meja.
   */
  private bayanganPerabot(
    layout: RoleRoomLayout,
    seats: readonly WaitingSeat[],
  ): ShadowSpec[] {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { lightOffsetX, lightOffsetY, radii, perabot } = SHADOW_BALANCE;
    const list: ShadowSpec[] = [];
    const push = (ax: number, ay: number, rx: number, ry: number, tag: string, inti = 0): void => {
      list.push({
        x: Math.round(ax + lightOffsetX),
        y: Math.round(ay + lightOffsetY),
        rx,
        ry,
        anchorX: Math.round(ax),
        anchorY: Math.round(ay),
        tag,
        inti,
      });
    };
    for (const st of layout.stations) {
      const x = st.col * tileSize;
      const w = st.widthTiles * tileSize;
      const alasY = gridOffsetY + (st.row + st.heightTiles) * tileSize - perabot.naikDariAlas;
      if (st.kind === "trolley") {
        const count = Math.max(1, Math.floor(w / 52));
        for (let i = 0; i < count; i += 1) {
          push(x + 6 + i * 50 + 21, alasY, radii.trolley.rx, radii.trolley.ry, `st:${st.id}:${i}`);
        }
        continue;
      }
      const inti = Math.max(0, w / 2 - perabot.rx - perabot.insetSisi);
      push(x + w / 2, alasY, perabot.rx, perabot.ry, `st:${st.id}`, inti);
    }
    for (const prop of layout.props) {
      const px = prop.col * tileSize;
      const py = gridOffsetY + prop.row * tileSize + (prop.offsetY ?? 0);
      const pw = prop.widthTiles * tileSize;
      const ph = prop.heightTiles * tileSize;
      const rx = Math.max(8, Math.min(perabot.rx, Math.round(pw * 0.3)));
      const inti = Math.max(0, pw * 0.36 - rx);
      push(px + pw / 2, py + ph - perabot.naikDariAlas, rx, radii.propUnit.ry, `prop:${prop.id}`, inti);
    }
    for (const seat of seats) {
      const cx = (seat.tile.col + 0.5) * tileSize;
      const footY = gridOffsetY + seat.tile.row * tileSize + 40;
      const isBenchHalf =
        seat.style === "hospitalBenchRed" || seat.style === "hospitalBenchBlue";
      const rad = isBenchHalf ? radii.benchHalf : radii.chairSingle;
      push(cx, footY, rad.rx, rad.ry, `seat:${seat.id}`);
    }
    return list;
  }

  private collectAllShadows(
    visualNpcs: readonly QueuedVisualNpc[],
  ): ShadowSpec[] {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { lightOffsetX, lightOffsetY, radii } = SHADOW_BALANCE;
    const list: ShadowSpec[] = [];

    const pushShadow = (
      anchorX: number,
      anchorY: number,
      rx: number,
      ry: number,
      tag?: string,
    ): void => {
      list.push({
        x: Math.round(anchorX + lightOffsetX),
        y: Math.round(anchorY + lightOffsetY),
        rx,
        ry,
        anchorX: Math.round(anchorX),
        anchorY: Math.round(anchorY),
        tag,
      });
    };

    // 1–3. Perabot statis: stasiun, props, & kursi tunggu
    list.push(...this.bayanganPerabot(this.layout, this.seats));

    // 4. Staf (bergerak sesuai rutinitas) & mobil drive-thru
    const { gridCols, gridRows } = CANVAS_BALANCE;
    for (const sv of this.stafDigambar()) {
      if (sv.col < -1 || sv.col > gridCols || sv.row < -1 || sv.row > gridRows) continue;
      const baseX = sv.col * tileSize;
      const baseY = gridOffsetY + sv.row * tileSize;
      if (sv.assetId === "npc-drive-thru-car") {
        pushShadow(
          baseX + 24,
          baseY + 42,
          radii.car.rx,
          radii.car.ry,
          `car:${sv.id}`,
        );
      } else {
        pushShadow(
          baseX + tileSize / 2,
          baseY + tileSize - 5,
          radii.humanChibi.rx,
          radii.humanChibi.ry,
          `staff:${sv.id}`,
        );
      }
    }

    // 5. Pasien latar (ketika duduk, bayangan berada di bawah kursi, tidak melayang di samping kursi)
    for (const pt of this.ambientPatients) {
      const rad = radii.humanChibi;
      if (
        (pt.seatPhase === "seated" ||
          pt.seatPhase === "sitting" ||
          pt.seatPhase === "standing") &&
        pt.seatRow !== null
      ) {
        const seatX = (Math.round(pt.x) + 0.5) * tileSize;
        const underChairY = gridOffsetY + pt.seatRow * tileSize + 40;
        pushShadow(seatX, underChairY, rad.rx, rad.ry, `amb-sit:${pt.id}`);
      } else {
        const cx = pt.x * tileSize + tileSize / 2;
        const footY = gridOffsetY + pt.y * tileSize + tileSize - 5;
        pushShadow(cx, footY, rad.rx, rad.ry, `amb:${pt.id}`);
      }
    }

    // 6. Pasien antrean peran (ketika duduk, bayangan tetap di bawah kursi)
    for (const qNpc of visualNpcs) {
      const rad = radii.humanChibi;
      if (this.isPhaseOnSeat(qNpc.phase) && qNpc.seatRow !== undefined) {
        const seatX = (Math.round(qNpc.x) + 0.5) * tileSize;
        const underChairY = gridOffsetY + qNpc.seatRow * tileSize + 40;
        pushShadow(seatX, underChairY, rad.rx, rad.ry, `q-sit:${qNpc.id}`);
      } else {
        const cx = qNpc.x * tileSize + tileSize / 2;
        const footY = gridOffsetY + qNpc.y * tileSize + tileSize - 5;
        pushShadow(cx, footY, rad.rx, rad.ry, `q:${qNpc.id}`);
      }
    }

    // 6b. Pemandu tutorial (apoteker senior)
    if (this.tutorial && !this.tutorialEnded) {
      pushShadow(
        this.tutorialGuide.col * tileSize + tileSize / 2,
        gridOffsetY + this.tutorialGuide.row * tileSize + tileSize - 5,
        radii.humanChibi.rx,
        radii.humanChibi.ry,
        "tutorial-guide",
      );
    }

    // 7. Pemain (Doc Susi) — elips kontak konstan di titik kaki, tidak berubah selama siklus jalan
    const playerCx = this.player.x * tileSize + tileSize / 2;
    const playerFootY =
      gridOffsetY + this.player.y * tileSize + tileSize - 5;
    pushShadow(
      playerCx,
      playerFootY,
      radii.humanChibi.rx,
      radii.humanChibi.ry,
      "player",
    );

    return list;
  }

  /** Lapisan statis (lantai & dinding) di kanvas offscreen; dibangun ulang hanya saat ukuran/DPR/aset berubah. */
  private lapisanStatis: {
    lantai: HTMLCanvasElement;
    dinding: HTMLCanvasElement;
    kunci: string;
  } | null = null;
  private frameSejakUkur = 0;

  private gambarLapisanStatis(
    ctx: CanvasRenderingContext2D,
    jenis: "lantai" | "dinding",
  ): void {
    const { x0, y0, x1, y1 } = this.rectCache;
    const r = Math.min(this.skalaRender, CAMERA_BALANCE.skalaCacheMaks);
    const kunci = `${x0},${y0},${x1},${y1}@${r.toFixed(3)}:${this.assets.size}`;
    if (!this.lapisanStatis || this.lapisanStatis.kunci !== kunci) {
      const buat = (gambar: (c: CanvasRenderingContext2D) => void) => {
        const kanvas = document.createElement("canvas");
        kanvas.width = Math.max(1, Math.ceil((x1 - x0) * r));
        kanvas.height = Math.max(1, Math.ceil((y1 - y0) * r));
        const c = kanvas.getContext("2d");
        if (c) {
          c.setTransform(r, 0, 0, r, -x0 * r, -y0 * r);
          c.imageSmoothingEnabled = false;
          gambar(c);
        }
        return kanvas;
      };
      // Pencahayaan tiap ruangan "dipanggang" ke cache: biaya per frame tetap dua drawImage.
      this.lapisanStatis = {
        lantai: buat((c) => {
          this.renderRoomInteriorFloors(c);
          this.panggangCahaya(c);
        }),
        dinding: buat((c) => {
          this.renderRoomWallsAndBorders(c);
          if (this.petaDunia) this.gambarSekatRuang(c, this.role);
          this.panggangCahaya(c);
          if (!this.petaDunia) this.gambarGelapLuar(c);
        }),
        kunci,
      };
    }
    const kanvas = this.lapisanStatis[jenis];
    ctx.drawImage(kanvas, x0, y0, kanvas.width / r, kanvas.height / r);
  }

  /**
   * Terapkan tint (multiply) + kolam cahaya (screen) hanya pada piksel yang sudah ada
   * di kanvas cache (dimasker dengan salinan aslinya agar area transparan tetap transparan).
   */
  private panggangCahaya(c: CanvasRenderingContext2D): void {
    const kanvas = c.canvas;
    if (kanvas.width === 0 || kanvas.height === 0) return;
    const salinan = document.createElement("canvas");
    salinan.width = kanvas.width;
    salinan.height = kanvas.height;
    salinan.getContext("2d")?.drawImage(kanvas, 0, 0);
    c.save();
    c.globalCompositeOperation = "multiply";
    this.gambarTintCahaya(c);
    c.globalCompositeOperation = "screen";
    this.gambarPendarCahaya(c);
    c.globalCompositeOperation = "destination-in";
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(salinan, 0, 0);
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // Peta gabungan (Fase G): ruangan unit lain di sekitar ruangan aktif
  // ---------------------------------------------------------------------------

  /** Jalur pemain: di peta gabungan melewati pintu antar-ruangan. */
  private jalurPemain(
    walkableLokal: readonly (readonly boolean[])[],
    dari: GridPoint,
    ke: GridPoint,
  ): GridPoint[] {
    if (this.petaDunia) return cariJalurDunia(this.petaDunia, dari, ke);
    return findPathAStar(walkableLokal, dari, ke);
  }

  /** Klik/ketuk di ruangan unit lain: jalan ke stasiunnya (lalu cek akses) atau ke lantai. */
  private klikRuangLain(col: number, row: number, dari: GridPoint): void {
    const peta = this.petaDunia;
    if (!peta) return;
    const r = ruangDiTile(peta, col, row);
    if (!r || r.aktif) return;
    const lokalCol = col - r.ox;
    const lokalRow = row - r.oy;
    const st = r.layout.stations.find(
      (s) =>
        lokalCol >= s.col &&
        lokalCol < s.col + s.widthTiles &&
        lokalRow >= s.row - 1 &&
        lokalRow < s.row + s.heightTiles,
    );
    const tujuanStasiun = st ? geserStasiun(st, r) : null;
    const tujuan = tujuanStasiun ? tujuanStasiun.interactTile : { col, row };
    if (tujuanStasiun && dari.col === tujuan.col && dari.row === tujuan.row) {
      this.player.path = [];
      this.interaksiTetangga({ st: tujuanStasiun, pemilik: r.role });
      return;
    }
    const jalur = cariJalurDunia(peta, dari, tujuan);
    if (jalur.length === 0) return;
    const akhir = jalur[jalur.length - 1];
    this.player.path = jalur;
    this.player.pendingStation = null;
    this.player.pendingCustomAction = null;
    this.tetanggaTertunda = tujuanStasiun ? { st: tujuanStasiun, pemilik: r.role } : null;
    if (akhir) this.targetMarker = { col: akhir.col, row: akhir.row, pulse: 0 };
  }

  /**
   * Stasiun di ruangan unit lain: dipakai hanya bila sesuai tupoksi unit ini dan memang
   * dibutuhkan untuk tugas saat ini (lihat `periksaAksesStasiun`). Selain itu notifikasi.
   */
  private interaksiTetangga(t: { st: RoomStation; pemilik: RoleId }): void {
    this.faceTowardsStation(t.st);
    const hasil = periksaAksesStasiun(t.st, t.pemilik, this.layout, this.targetSaatIni());
    if (hasil.boleh) {
      this.interactWithStation(hasil.stasiunSendiri);
      return;
    }
    const dict = ambilTeks(this.locale);
    playGameSfx("mistake", this.getSfxVolume());
    this.showToast(
      formatTeks(dict.petaGabungan.aksesUnitLain, { unit: dict.roles[hasil.pemilik].name }),
    );
    this.emitHudSnapshot();
  }

  /** Stasiun ruangan lain yang tile interaksinya bersebelahan dengan pemain. */
  private cariStasiunTetanggaDekat(): { st: RoomStation; pemilik: RoleId } | null {
    const peta = this.petaDunia;
    if (!peta) return null;
    const col = Math.round(this.player.x);
    const row = Math.round(this.player.y);
    const r = ruangDiTile(peta, col, row);
    if (!r || r.aktif) return null;
    let terbaik: { st: RoomStation; pemilik: RoleId } | null = null;
    let jarakTerbaik = Infinity;
    for (const asli of r.layout.stations) {
      const st = geserStasiun(asli, r);
      const d = Math.abs(st.interactTile.col - this.player.x) + Math.abs(st.interactTile.row - this.player.y);
      if (d <= 1.05 && d < jarakTerbaik) {
        jarakTerbaik = d;
        terbaik = { st, pemilik: r.role };
      }
    }
    return terbaik;
  }

  /** Entitas sementara untuk petunjuk tombol [E] di atas stasiun ruangan lain. */
  private entitasTetanggaDekat(): InteractableEntity | null {
    const t = this.tetanggaDekat;
    if (!t) return null;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { st } = t;
    const x = st.col * tileSize;
    const y = gridOffsetY + st.row * tileSize;
    return {
      id: st.id as InteractableEntity["id"],
      bisaDiinteraksi: true,
      jangkauan: 1,
      bounds: { x, y, width: st.widthTiles * tileSize, height: st.heightTiles * tileSize },
      tileBounds: { col: st.col, row: st.row, widthTiles: st.widthTiles, heightTiles: st.heightTiles },
      interactTile: st.interactTile,
      promptAnchor: { x: Math.round(x + (st.widthTiles * tileSize) / 2), y: Math.round(y - 26) },
    };
  }

  /** Notifikasi singkat saat pemain memasuki ruangan unit lain. */
  private perbaruiRuangPemain(): void {
    const peta = this.petaDunia;
    if (!peta) return;
    const r = ruangDiTile(peta, Math.round(this.player.x), Math.round(this.player.y));
    const kini = r?.role ?? null;
    if (kini === this.ruangPemain) return;
    this.ruangPemain = kini;
    if (r && !r.aktif) {
      const dict = ambilTeks(this.locale);
      this.showToast(formatTeks(dict.petaGabungan.masukRuang, { unit: dict.roles[r.role].name }));
    }
  }

  /** Dinding sekat samping/bawah tiap ruangan (3/4, bervolume) dengan celah pintu ke ruangan tetangga. */
  private gambarSekatRuang(c: CanvasRenderingContext2D, role: RoleId): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const pintu = tilePintuRuang(role);
    const yAtas = gridOffsetY + 2 * tileSize;
    // Pintu tembus di dinding utara: dinding diganti lantai + kusen
    const kolomAtas = pintu.filter((p) => p.sisi === "atas" && p.row === 0).map((p) => p.col);
    if (kolomAtas.length > 0) {
      for (const col of kolomAtas) {
        const tema = this.resolveTileFloorTheme(col, 2);
        for (let r = -1; r < 2; r += 1) {
          this.gambarTileLantai(c, tema, col * tileSize, gridOffsetY + r * tileSize);
        }
      }
      const kiri = Math.min(...kolomAtas) * tileSize;
      const kanan = (Math.max(...kolomAtas) + 1) * tileSize;
      // Ambang atas (lintel) di atas daun pintu, setinggi sisa dinding utara
      const yLintel = yAtas - TEMBOK_BALANCE.tinggiPintuUtara;
      c.fillStyle = WARNA_TEMBOK.depan;
      c.fillRect(kiri, gridOffsetY, kanan - kiri, yLintel - gridOffsetY);
      c.fillStyle = WARNA_TEMBOK.tepiAtas;
      c.fillRect(kiri, gridOffsetY, kanan - kiri, 2);
      c.fillStyle = WARNA_TEMBOK.alas;
      c.fillRect(kiri, yLintel - 4, kanan - kiri, 4);
      c.fillStyle = "#1E2638";
      c.fillRect(kiri - 4, 0, 4, yAtas);
      c.fillRect(kanan, 0, 4, yAtas);
    }
    gambarTembokRuang(c, role);
  }

  private gambarTileLantai(c: CanvasRenderingContext2D, tema: FloorTheme, x: number, y: number): void {
    const { tileSize } = CANVAS_BALANCE;
    if (tema === "asphalt") {
      c.fillStyle = "#2D3648";
      c.fillRect(x, y, tileSize, tileSize);
      return;
    }
    const kunci: AtlasSpriteKey =
      tema === "wood"
        ? "floorParquetWood"
        : tema === "cream"
          ? "floorCreamTile"
          : tema === "sterile"
            ? "floorSterileGrey"
            : "floorAquaTile";
    this.drawAtlas(c, kunci, x, y, tileSize, tileSize);
  }

  /** Gambar ruangan unit lain yang terlihat (cache statis per ruangan, dibuat saat pertama terlihat). */
  private gambarRuangTetangga(ctx: CanvasRenderingContext2D): void {
    const peta = this.petaDunia;
    if (!peta || typeof document === "undefined") return;
    const { tileSize, gridOffsetY, gridRows, logicalWidth } = CANVAS_BALANCE;
    const tinggi = gridOffsetY + gridRows * tileSize;
    const vx0 = -this.viewOffsetX;
    const vy0 = -this.viewOffsetY;
    const vx1 = vx0 + this.viewLogicalW;
    const vy1 = vy0 + this.viewLogicalH;
    const skala = Math.min(this.skalaRender, CAMERA_BALANCE.skalaCacheTetanggaMaks);
    const kunci = `${skala.toFixed(3)}:${this.assets.size}:${this.locale}`;
    let sudahMembangun = false;
    for (const r of peta.ruang) {
      if (r.aktif) continue;
      const x = r.ox * tileSize;
      const y = r.oy * tileSize;
      if (x >= vx1 || x + logicalWidth <= vx0 || y >= vy1 || y + tinggi <= vy0) continue;
      let cache = this.lapisanTetangga.get(r.role);
      if ((!cache || cache.kunci !== kunci) && !sudahMembangun) {
        // Paling banyak satu ruangan dibangun per frame agar tidak ada jeda panjang
        sudahMembangun = true;
        cache = { kanvas: this.bangunKanvasTetangga(r, skala), kunci };
        this.lapisanTetangga.set(r.role, cache);
      }
      if (cache) {
        ctx.drawImage(cache.kanvas, x, y, logicalWidth, tinggi);
        this.gambarStafTetangga(ctx, r, skala);
      } else {
        ctx.fillStyle = "#3A4258";
        ctx.fillRect(x, y, logicalWidth, tinggi);
      }
    }
  }

  /**
   * Staf hidup di ruangan tetangga. Tiap staf digambar ke kanvas kecil bersama potongan
   * perabot yang berada di depannya (urutan-Y), lalu disinari dengan tint & pendar yang sama
   * seperti cache ruangan itu, sehingga warnanya menyatu dengan ruangan yang dipanggang.
   */
  private gambarStafTetangga(
    ctx: CanvasRenderingContext2D,
    r: RuangDunia,
    skala: number,
  ): void {
    const pengatur = this.stafTetangga.get(r.role);
    if (!pengatur || typeof document === "undefined") return;
    const { tileSize, gridOffsetY, logicalWidth, gridRows } = CANVAS_BALANCE;
    const { lebar, tinggi, kiri, atas } = KOTAK_STAF_TETANGGA;
    const urut = pengatur.staf.filter((s) => !s.dipinjamLuar).sort((a, b) => a.sv.row - b.sv.row);
    const kanvas = (this.kanvasStafTetangga ??= document.createElement("canvas"));
    const salinan = (this.salinanStafTetangga ??= document.createElement("canvas"));
    const w = Math.max(1, Math.ceil(lebar * skala));
    const h = Math.max(1, Math.ceil(tinggi * skala));
    if (kanvas.width !== w || kanvas.height !== h) {
      kanvas.width = w;
      kanvas.height = h;
      salinan.width = w;
      salinan.height = h;
    }
    const c = kanvas.getContext("2d");
    const cs = salinan.getContext("2d");
    if (!c || !cs) return;
    const layoutAsli = this.layout;
    const rectAsli = this.rectCache;
    this.layout = r.layout;
    this.rectCache = { x0: 0, y0: 0, x1: logicalWidth, y1: gridOffsetY + gridRows * tileSize };
    try {
      for (const staf of urut) {
        const x0 = Math.round(staf.sv.col * tileSize) + kiri;
        const y0 = gridOffsetY + Math.round(staf.sv.row * tileSize) + atas;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = "source-over";
        c.clearRect(0, 0, w, h);
        c.setTransform(skala, 0, 0, skala, -x0 * skala, -y0 * skala);
        c.imageSmoothingEnabled = false;
        this.renderChibiStaff(c, staf.sv, staf.bergerak, staf);
        this.gambarPenutupStaf(c, r, staf, x0, y0);
        // Sinari isi kanvas kecil persis seperti panggangCahaya pada cache ruangan
        cs.setTransform(1, 0, 0, 1, 0, 0);
        cs.clearRect(0, 0, w, h);
        cs.drawImage(kanvas, 0, 0);
        c.save();
        c.globalCompositeOperation = "multiply";
        this.gambarTintCahaya(c);
        c.globalCompositeOperation = "screen";
        this.gambarPendarCahaya(c);
        c.globalCompositeOperation = "destination-in";
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(salinan, 0, 0);
        c.restore();
        ctx.drawImage(
          kanvas,
          r.ox * tileSize + x0,
          r.oy * tileSize + y0,
          lebar,
          tinggi,
        );
      }
    } finally {
      this.layout = layoutAsli;
      this.rectCache = rectAsli;
    }
  }

  /** Perabot ruangan tetangga yang berada di depan staf (urutan-Y) dan menumpuk kotaknya. */
  private gambarPenutupStaf(
    c: CanvasRenderingContext2D,
    r: RuangDunia,
    staf: StafHidup,
    x0: number,
    y0: number,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { lebar, tinggi } = KOTAK_STAF_TETANGGA;
    const ySort = (staf.sv.row + 0.85) * tileSize;
    const menumpuk = (col: number, row: number, wT: number, hT: number) => {
      const ax = col * tileSize;
      const bx = (col + wT) * tileSize;
      // Sprite perabot tinggi bisa menjulang sampai dua ubin di atas petaknya
      const ay = gridOffsetY + (row - 2) * tileSize;
      const by = gridOffsetY + (row + hT) * tileSize;
      return ax < x0 + lebar && bx > x0 && ay < y0 + tinggi && by > y0;
    };
    const isi: Array<{ y: number; gambar: () => void }> = [];
    for (const st of r.layout.stations) {
      const y = (st.row + st.heightTiles) * tileSize;
      if (y > ySort && menumpuk(st.col, st.row, st.widthTiles, st.heightTiles)) {
        isi.push({ y, gambar: () => this.renderStationSpriteOnly(c, st) });
      }
    }
    for (const prop of r.layout.props) {
      const y = (prop.row + prop.heightTiles) * tileSize;
      if (y > ySort && menumpuk(prop.col, prop.row, prop.widthTiles, prop.heightTiles)) {
        isi.push({ y, gambar: () => this.renderProp(c, prop) });
      }
    }
    isi.sort((a, b) => a.y - b.y);
    for (const it of isi) it.gambar();
  }

  private lapisanBayanganTetangga: HTMLCanvasElement | null = null;

  /** Bayangan perabot ruangan tetangga ikut dipanggang ke cache-nya (sama seperti ruangan aktif). */
  private gambarBayanganPerabotTetangga(c: CanvasRenderingContext2D, layout: RoleRoomLayout): void {
    const { tileSize, gridOffsetY, gridCols, gridRows, logicalWidth, logicalHeight } = CANVAS_BALANCE;
    const lapisan = (this.lapisanBayanganTetangga ??= document.createElement("canvas"));
    if (lapisan.width !== logicalWidth || lapisan.height !== logicalHeight) {
      lapisan.width = logicalWidth;
      lapisan.height = logicalHeight;
    }
    const kursi: WaitingSeat[] = (layout.seats ?? []).map((cfg) => ({
      ...cfg,
      state: "free" as const,
      occupantId: undefined,
    }));
    renderShadows(
      c,
      lapisan,
      this.bayanganPerabot(layout, kursi),
      {
        x: tileSize,
        y: gridOffsetY + 2 * tileSize,
        width: (gridCols - 2) * tileSize,
        height: (gridRows - 3) * tileSize,
      },
      SHADOW_BALANCE.globalAlpha,
    );
  }

  private bangunKanvasTetangga(r: RuangDunia, skala: number): HTMLCanvasElement {
    const { tileSize, gridOffsetY, gridRows, logicalWidth } = CANVAS_BALANCE;
    const tinggi = gridOffsetY + gridRows * tileSize;
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.max(1, Math.ceil(logicalWidth * skala));
    kanvas.height = Math.max(1, Math.ceil(tinggi * skala));
    const c = kanvas.getContext("2d");
    if (!c) return kanvas;
    c.setTransform(skala, 0, 0, skala, 0, 0);
    c.imageSmoothingEnabled = false;
    const layoutAsli = this.layout;
    const rectAsli = this.rectCache;
    this.layout = r.layout;
    this.rectCache = { x0: 0, y0: 0, x1: logicalWidth, y1: tinggi };
    try {
      this.renderRoomInteriorFloors(c);
      this.renderRoomWallsAndBorders(c);
      this.gambarSekatRuang(c, r.role);
      this.gambarBayanganPerabotTetangga(c, r.layout);
      const isi: Array<{ y: number; gambar: () => void }> = [];
      for (const st of r.layout.stations) {
        isi.push({ y: (st.row + st.heightTiles) * tileSize, gambar: () => this.renderStationSpriteOnly(c, st) });
      }
      for (const prop of r.layout.props) {
        isi.push({ y: (prop.row + prop.heightTiles) * tileSize, gambar: () => this.renderProp(c, prop) });
      }
      for (const cfg of r.layout.seats ?? []) {
        const seat: WaitingSeat = { ...cfg, state: "free", occupantId: undefined };
        isi.push({ y: (seat.tile.row + 0.15) * tileSize, gambar: () => this.renderSeatDudukan(c, seat) });
        isi.push({ y: (seat.tile.row + 0.5) * tileSize, gambar: () => this.renderSeatSandaran(c, seat) });
      }
      const stafHidup = this.stafTetangga.has(r.role);
      for (const sv of r.layout.staffAndVehicles) {
        // Staf yang punya rutinitas digambar hidup tiap frame (gambarStafTetangga), bukan dipanggang
        if (stafHidup && ID_ASET_KE_TOKOH[sv.assetId]) continue;
        isi.push({ y: (sv.row + 0.85) * tileSize, gambar: () => this.renderStaffOrVehicle(c, sv) });
      }
      isi.sort((a, b) => a.y - b.y);
      for (const item of isi) item.gambar();
      this.panggangCahaya(c);
      this.gambarPlakatRuang(c, r);
    } finally {
      this.layout = layoutAsli;
      this.rectCache = rectAsli;
    }
    return kanvas;
  }

  /** Papan nama unit di dinding utara + plakat stasiun (dipanggang ke cache tetangga). */
  private gambarPlakatRuang(c: CanvasRenderingContext2D, r: RuangDunia): void {
    const { tileSize, gridOffsetY, logicalWidth } = CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    const pil = (teks: string, cx: number, cy: number, ukuran: number, aksen: string) => {
      c.font = fontKanvas(ukuran);
      const w = Math.ceil(c.measureText(teks).width + 16);
      const h = ukuran + 7;
      const x = Math.round(cx - w / 2);
      const y = Math.round(cy - h / 2);
      c.fillStyle = "#214056";
      c.fillRect(x, y, w, h);
      c.strokeStyle = aksen;
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, w - 2, h - 2);
      c.fillStyle = "#F2F4F7";
      c.fillText(teks, cx, cy + 0.5);
    };
    pil(dict.roles[r.role].name, logicalWidth / 2, gridOffsetY + 64, 14, "#E4B03E");
    for (const st of r.layout.stations) {
      pil(
        dict.stations[st.labelKey],
        (st.col + st.widthTiles / 2) * tileSize,
        gridOffsetY + st.row * tileSize - 10,
        12,
        st.accentHex,
      );
    }
    c.restore();
  }

  /** Lapisan tint (multiply): tiap ruangan/zona lantai punya warna cahaya sendiri. */
  private gambarTintCahaya(c: CanvasRenderingContext2D): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { x0, y0, x1, y1 } = this.rectCache;
    const { tema, kekuatanTint } = LIGHTING_BALANCE;
    c.fillStyle = "#ffffff";
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.globalAlpha = kekuatanTint;
    c.fillStyle = tema[this.layout.defaultFloor].tint;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (const z of this.layout.zones) {
      c.fillStyle = tema[z.theme].tint;
      c.fillRect(
        z.col * tileSize,
        gridOffsetY + z.row * tileSize,
        z.widthTiles * tileSize,
        z.heightTiles * tileSize,
      );
    }
    c.globalAlpha = 1;
  }

  /** Kolam cahaya lembut di tengah tiap ruangan (digambar dengan mode "screen"). */
  private gambarPendarCahaya(c: CanvasRenderingContext2D): void {
    const { tileSize, gridOffsetY, gridCols, gridRows } = CANVAS_BALANCE;
    const { tema } = LIGHTING_BALANCE;
    const kolam = (cx: number, cy: number, rad: number, warna: string) => {
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, warna);
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = g;
      c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    };
    // Lampu ruang utama (lorong/area umum)
    kolam(
      (gridCols * tileSize) / 2,
      gridOffsetY + (gridRows * tileSize) / 2,
      gridRows * tileSize * 0.75,
      tema[this.layout.defaultFloor].pendar,
    );
    for (const z of this.layout.zones) {
      const w = z.widthTiles * tileSize;
      const h = z.heightTiles * tileSize;
      kolam(
        z.col * tileSize + w / 2,
        gridOffsetY + z.row * tileSize + h / 2,
        Math.max(w, h) * 0.6,
        tema[z.theme].pendar,
      );
    }
  }

  /** Area di luar dinding peta digelapkan bertahap (anak tangga piksel), di dalam tetap terang. */
  private gambarGelapLuar(c: CanvasRenderingContext2D): void {
    const { logicalWidth, logicalHeight } = CANVAS_BALANCE;
    const { x0, y0, x1, y1 } = this.rectCache;
    const { warnaLuarRgb, alphaLuar, lebarTepiLuar, langkahTepi } = LIGHTING_BALANCE;
    const langkah = lebarTepiLuar / langkahTepi;
    for (let k = langkahTepi; k >= 0; k -= 1) {
      const e = k * langkah;
      const alpha = k === langkahTepi ? alphaLuar : (alphaLuar * (k + 1)) / (langkahTepi + 1);
      c.beginPath();
      if (k === langkahTepi) {
        c.rect(x0, y0, x1 - x0, y1 - y0);
      } else {
        const e2 = e + langkah;
        c.rect(-e2, -e2, logicalWidth + e2 * 2, logicalHeight + e2 * 2);
      }
      c.rect(-e, -e, logicalWidth + e * 2, logicalHeight + e * 2);
      c.fillStyle = `rgba(${warnaLuarRgb}, ${alpha.toFixed(3)})`;
      c.fill("evenodd");
    }
  }

  /** Titik tujuan langkah saat ini: penanda tutorial, atau stasiun target terdekat. */
  private tujuanPemandu(): GridPoint | null {
    if (this.tutorialMarker) return this.tutorialMarker;
    if (!this.petunjukTujuanTampil()) return null;
    const ids = this.targetSaatIni();
    let terbaik: GridPoint | null = null;
    let jarakTerbaik = Infinity;
    for (const id of ids) {
      const st = this.layout.stations.find((s) => s.id === id);
      if (!st) continue;
      const d =
        Math.abs(st.interactTile.col - this.player.x) +
        Math.abs(st.interactTile.row - this.player.y);
      if (d < jarakTerbaik) {
        jarakTerbaik = d;
        terbaik = st.interactTile;
      }
    }
    return terbaik;
  }

  /** Garis bantu cahaya lembut (titik berpendar) dari pemain ke tujuan; jalur di-cache per tile. */
  private renderGarisBantu(ctx: CanvasRenderingContext2D): void {
    const tujuan = this.tujuanPemandu();
    if (!tujuan) {
      this.pemandu.titik = [];
      return;
    }
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const tile = { col: Math.round(this.player.x), row: Math.round(this.player.y) };
    const kunci = `${tujuan.col},${tujuan.row}|${tile.col},${tile.row}`;
    if (kunci !== this.pemandu.kunci) {
      this.pemandu.kunci = kunci;
      this.pemandu.jalur = this.jalurPemain(
        this.walkablePemain(),
        tile,
        tujuan,
      );
    }
    if (this.pemandu.jalur.length === 0) {
      this.pemandu.titik = [];
      return;
    }
    const awal = {
      x: this.player.x * tileSize + tileSize / 2,
      y: gridOffsetY + this.player.y * tileSize + tileSize / 2,
    };
    const titik = titikSepanjangJalur(awal, this.pemandu.jalur);
    this.pemandu.titik = titik;
    if (titik.length === 0) return;

    const sprite = this.ambilSpritePendar();
    const tenang = this.hintSystem.isReducedMotion();
    const { radiusPendar, radiusInti } = GUIDE_BALANCE;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < titik.length; i += 1) {
      const t = titik[i]!;
      ctx.globalAlpha = alphaTitik(i, titik.length, this.worldAnimSeconds, tenang);
      if (sprite) {
        ctx.drawImage(sprite, t.x - radiusPendar, t.y - radiusPendar, radiusPendar * 2, radiusPendar * 2);
      }
      ctx.fillStyle = "#fff6d8";
      ctx.fillRect(Math.round(t.x - radiusInti / 2), Math.round(t.y - radiusInti / 2), radiusInti, radiusInti);
    }
    ctx.restore();
  }

  /** Sprite pendar kecil (dibuat sekali, beresolusi rendah → tepi berpiksel). */
  private ambilSpritePendar(): HTMLCanvasElement | null {
    if (this.spritePendar) return this.spritePendar;
    if (typeof document === "undefined") return null;
    const ukuran = GUIDE_BALANCE.radiusPendar * 2;
    const kanvas = document.createElement("canvas");
    kanvas.width = ukuran;
    kanvas.height = ukuran;
    const c = kanvas.getContext("2d");
    if (!c) return null;
    const g = c.createRadialGradient(ukuran / 2, ukuran / 2, 0, ukuran / 2, ukuran / 2, ukuran / 2);
    g.addColorStop(0, "rgba(255, 240, 190, 0.95)");
    g.addColorStop(0.45, "rgba(255, 214, 120, 0.45)");
    g.addColorStop(1, "rgba(255, 200, 90, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, ukuran, ukuran);
    this.spritePendar = kanvas;
    return kanvas;
  }

  private render(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // Ukur ulang kanvas hanya sesekali (resize ditangani event); hindari baca layout tiap frame
    this.frameSejakUkur += 1;
    if (this.frameSejakUkur >= 30) {
      this.frameSejakUkur = 0;
      this.syncCanvasResolution();
    }
    this.perbaruiKamera(this.dtRender);
    this.terapkanTransformDunia(ctx);
    aturSkalaPiksel(this.skalaRender);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = this.petaDunia
      ? `rgb(${LIGHTING_BALANCE.warnaLuarRgb})`
      : "#D5C9B1";
    ctx.fillRect(
      -this.viewOffsetX,
      -this.viewOffsetY,
      this.viewLogicalW,
      this.viewLogicalH,
    );
    this.gambarRuangTetangga(ctx);

    const visualNpcs = this.roleController.getVisualNpcs();
    const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;

    // 1. Lantai dalam ruangan terlebih dahulu (dari cache offscreen)
    this.gambarLapisanStatis(ctx, "lantai");

    // 2. Lintasan tunggal bayangan offscreen (setelah lantai, sebelum dinding/perabot/aktor)
    const shadows = this.collectAllShadows(visualNpcs);
    const floorClip: FloorClipBounds = {
      x: tileSize,
      y: gridOffsetY + 2 * tileSize,
      width: (gridCols - 2) * tileSize,
      height: (gridRows - 3) * tileSize,
    };
    renderShadows(
      ctx,
      this.shadowLayerCanvas,
      shadows,
      floorClip,
      SHADOW_BALANCE.globalAlpha,
    );

    // 3. Dinding utara, bingkai ruangan luar, dan pintu masuk (dari cache offscreen)
    this.gambarLapisanStatis(ctx, "dinding");

    // 4. Sorotan lantai stasiun & jejak langkah
    this.renderHighlightedStations(ctx);
    this.renderTutorialMarker(ctx);
    this.renderPathPreview(ctx);
    this.renderGarisBantu(ctx);

    // 5. Urutan-Y seluruh perabot, kursi terpisah (dudukan vs sandaran), NPC, dan pemain
    // Memakai kolam objek yang sama setiap frame (tanpa alokasi objek/closure per frame).
    this.urutanGambar.length = 0;
    this.jumlahGambar = 0;

    for (const st of this.layout.stations) {
      this.tambahGambar((st.row + st.heightTiles) * tileSize, JENIS_GAMBAR.stasiun, st);
    }

    for (const prop of this.layout.props) {
      this.tambahGambar((prop.row + prop.heightTiles) * tileSize, JENIS_GAMBAR.prop, prop);
    }

    // Pecah setiap kursi tunggu menjadi 2 drawable: `dudukan` (selalu di bawah aktor duduk)
    // dan `sandaran` (untuk `facing: "up"`, urutan-Y = tepi bawah kursi sehingga menutup punggung
    // pasien duduk namun tetap berada di bawah NPC yang berjalan di selatannya!)
    for (const seat of this.seats) {
      this.tambahGambar((seat.tile.row + 0.15) * tileSize, JENIS_GAMBAR.dudukan, seat);
      const sandaranSortOffset =
        seat.facing === "up"
          ? 0.96
          : seat.facing === "down"
            ? 0.08
            : 0.12;
      this.tambahGambar((seat.tile.row + sandaranSortOffset) * tileSize, JENIS_GAMBAR.sandaran, seat);
    }

    for (const sv of this.stafDigambar()) {
      this.tambahGambar((sv.row + 0.85) * tileSize, JENIS_GAMBAR.staf, sv);
    }

    // Paket di atas meja: diurutkan tepat setelah meja di bawahnya (tepi bawah tile + sedikit)
    if (this.pengaturStaf) {
      for (const tp of this.pengaturStaf.tumpukanPaket.values()) {
        this.tambahGambar((tp.row + 1) * tileSize + 0.01, JENIS_GAMBAR.paket, tp);
      }
    }
    for (const tp of this.roleController.getTumpukanPaket?.() ?? []) {
      this.tambahGambar((tp.row + 1) * tileSize + 0.01, JENIS_GAMBAR.paket, tp);
    }

    for (const pt of this.ambientPatients) {
      const onSeat =
        (pt.seatPhase === "sitting" ||
          pt.seatPhase === "seated" ||
          pt.seatPhase === "standing") &&
        pt.seatRow !== null;
      const sortY = onSeat
        ? (pt.seatRow! + 0.55) * tileSize
        : (pt.y + 0.88) * tileSize;
      this.tambahGambar(sortY, JENIS_GAMBAR.pasienLatar, pt);
    }

    for (const qNpc of visualNpcs) {
      const onSeat =
        this.isPhaseOnSeat(qNpc.phase) && qNpc.seatRow !== undefined;
      const sortY = onSeat
        ? (qNpc.seatRow! + 0.55) * tileSize
        : (qNpc.y + 0.89) * tileSize;
      this.tambahGambar(sortY, JENIS_GAMBAR.antrean, qNpc);
    }

    this.tambahGambar((this.player.y + 0.9) * tileSize, JENIS_GAMBAR.pemain, null);
    this.tambahDaunPintu(visualNpcs);

    if (this.tutorial && !this.tutorialEnded) {
      const guide = this.tutorialGuide;
      this.tambahGambar((guide.row + 0.85) * tileSize, JENIS_GAMBAR.staf, guide);
    }

    this.urutanGambar.sort(bandingkanUrutanY);
    for (const item of this.urutanGambar) {
      this.gambarItemUrut(ctx, item);
      item.obj = null;
    }

    this.gambarAnimasiLab(ctx);
    this.gambarCahayaDinamis(ctx);

    const dict = ambilTeks(this.locale);
    const visualHintsOn = this.getVisualHintsEnabled();
    const allowObjPulse = this.allowStationObjectivePulse();
    const objectives = this.targetSaatIni();

    this.renderPhoneRingWaves(ctx);
    this.renderTutorialGuideBubble(ctx);
    this.gambarGelembungStaf(ctx);
    this.renderStationLabels(ctx);

    // 6. Kilau bintang halus tingkat 1 pada objek interaktif & petunjuk tombol `[E]` saat pemain di dekatnya
    this.hintSystem.renderSparkles(ctx, this.assets, visualHintsOn);
    if (
      !this.paused &&
      !this.shiftEnded &&
      !this.isExternalOverlayOpen() &&
      this.resolveTopActiveModal().kind === "none"
    ) {
      this.hintSystem.renderNearbyKeyPrompt(
        ctx,
        this.nearbyInteractable ?? this.entitasTetanggaDekat(),
        dict.hud.interactKeyBadge,
        this.worldAnimSeconds,
        this.nearbyInteractable ? this.resolveKeyPromptAnchor() : null,
      );
    }

    // 7. Overlay diagnostik `?debug=1` (anchor kaki, elips bayangan, status kursi, batas objek interaktif, & targetSaatIni)
    if (this.debugMode) {
      renderShadowAndSeatDebug(ctx, shadows, this.seats);
      this.hintSystem.renderDebugOverlay(
        ctx,
        visualHintsOn,
        allowObjPulse,
        objectives,
      );
    }
  }

  private drawSplitAtlasChair(
    ctx: CanvasRenderingContext2D,
    key: AtlasSpriteKey,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    topRatio: number,
    part: "top" | "bottom",
  ): void {
    const reg = OWNER_SPRITE_ATLAS[key];
    const dict = ambilTeks(this.locale);
    const topSrcH = Math.max(1, Math.round(reg.sh * topRatio));
    const topDstH = Math.max(1, Math.round(dh * (topSrcH / reg.sh)));

    if (part === "top") {
      drawAtlasRegionOrPlaceholder(
        ctx,
        this.assets,
        reg.assetId,
        reg.sx,
        reg.sy,
        reg.sw,
        topSrcH,
        Math.round(dx),
        Math.round(dy),
        Math.round(dw),
        topDstH,
        formatTeks(dict.stations.missingAssetPlaceholder, { id: key }),
      );
    } else {
      drawAtlasRegionOrPlaceholder(
        ctx,
        this.assets,
        reg.assetId,
        reg.sx,
        reg.sy + topSrcH,
        reg.sw,
        Math.max(1, reg.sh - topSrcH),
        Math.round(dx),
        Math.round(dy + topDstH),
        Math.round(dw),
        Math.max(1, Math.round(dh) - topDstH),
        formatTeks(dict.stations.missingAssetPlaceholder, { id: key }),
      );
    }
  }

  private resolveSingleChairAtlasKey(seat: WaitingSeat): AtlasSpriteKey {
    if (seat.facing === "up") {
      if (seat.style === "woodGrey") return "chairWoodGreyUp";
      if (seat.style === "clinicTeal" || seat.style === "armchairBlue") {
        return "chairClinicTealUp";
      }
      if (seat.style === "armchairBrown") return "chairWoodWalnutUp";
      return "chairWoodOakUp";
    }
    if (seat.facing === "down") {
      if (seat.style === "armchairBlue") return "armchairBlueFront";
      if (seat.style === "armchairBrown") return "armchairBrownFront";
      if (seat.style === "clinicTeal") return "chairClinicTealDown";
      if (seat.style === "woodGrey") return "chairWoodBluePad";
      return "chairModernOak";
    }
    if (seat.facing === "left") {
      if (seat.style === "armchairBlue") return "armchairBlueLeft";
      if (seat.style === "armchairBrown") return "armchairBrownLeft";
      return "chairWoodLeft";
    }
    if (seat.style === "armchairBlue") return "armchairBlueRight";
    if (seat.style === "armchairBrown") return "armchairBrownRight";
    return "chairWoodRight";
  }

  private readonly kolamGambar: ItemGambarUrut[] = [];
  private readonly urutanGambar: ItemGambarUrut[] = [];
  private jumlahGambar = 0;

  /** Gelembung naik dari labu dan uap tipis di atas meja Lab Racik (lebih ramai saat jadi target). */
  private gambarAnimasiLab(ctx: CanvasRenderingContext2D): void {
    if (this.hintSystem.isReducedMotion()) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const L = LAB_ANIM_BALANCE;
    const target = this.targetSaatIni();
    for (const st of this.layout.stations) {
      if (st.labelKey !== "labRacik") continue;
      const aktif = target.includes(st.id);
      const laju = aktif ? L.kecepatanAktif : L.kecepatan;
      const t = this.worldAnimSeconds;
      const x0 = Math.round((st.col + st.widthTiles * 0.3) * tileSize);
      const y0 = Math.round(gridOffsetY + st.row * tileSize + 6);
      ctx.save();
      ctx.fillStyle = L.warnaGelembung;
      for (let k = 0; k < L.gelembung; k += 1) {
        const fase = (t * laju + k / L.gelembung) % 1;
        ctx.globalAlpha = 0.9 * (1 - fase);
        const x = x0 + Math.round(Math.sin(t * 3 + k * 2.1) * 2) + k * 3;
        const y = y0 - Math.round(fase * L.tinggi);
        const ukuran = fase < 0.5 ? 3 : 2;
        ctx.fillRect(x, y, ukuran, ukuran);
      }
      ctx.fillStyle = L.warnaUap;
      for (let k = 0; k < L.uap; k += 1) {
        const fase = (t * L.kecepatanUap + k / L.uap) % 1;
        ctx.globalAlpha = (aktif ? 0.45 : 0.3) * Math.sin(fase * Math.PI);
        const x = x0 + 14 + Math.round(Math.sin(t * 1.3 + k * 3) * 3);
        const y = y0 - 4 - Math.round(fase * L.tinggiUap);
        ctx.fillRect(x, y, 5 + Math.round(fase * 3), 3);
      }
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // Cahaya dinamis: pendar sumber cahaya stasiun + siklus pagi → sore (backlog)
  // ---------------------------------------------------------------------------

  private readonly spriteCahaya = new Map<JenisSumberCahaya, HTMLCanvasElement>();
  private siklusTersimpan: { menit: number; gaya: string; alpha: number; faktorSore: number } | null = null;

  /** Sprite pendar radial per jenis sumber, dibuat sekali (bukan gradien baru tiap frame). */
  private ambilSpriteCahaya(jenis: JenisSumberCahaya): HTMLCanvasElement | null {
    const ada = this.spriteCahaya.get(jenis);
    if (ada) return ada;
    if (typeof document === "undefined") return null;
    const { rgb } = DYNAMIC_LIGHT_BALANCE.sumber[jenis];
    const k = document.createElement("canvas");
    k.width = 64;
    k.height = 64;
    const c = k.getContext("2d");
    if (!c) return null;
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 1)`);
    g.addColorStop(0.45, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.45)`);
    g.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    this.spriteCahaya.set(jenis, k);
    return k;
  }

  /** Warna siklus hari dihitung ulang hanya saat menit-game berganti (tanpa string baru tiap frame). */
  private siklusSaatIni(): { gaya: string; alpha: number; faktorSore: number } {
    const menit = Math.floor(this.clockMinutes);
    if (!this.siklusTersimpan || this.siklusTersimpan.menit !== menit) {
      const w = warnaSiklusHari(menit);
      this.siklusTersimpan = { menit, gaya: `rgb(${w.r}, ${w.g}, ${w.b})`, alpha: w.alpha, faktorSore: w.faktorSore };
    }
    return this.siklusTersimpan;
  }

  private gambarCahayaDinamis(ctx: CanvasRenderingContext2D): void {
    if (this.isTutorial) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const siklus = this.siklusSaatIni();
    const penguat = 1 + DYNAMIC_LIGHT_BALANCE.penguatSore * siklus.faktorSore;
    const t = this.worldAnimSeconds * DYNAMIC_LIGHT_BALANCE.kecepatanKedip;
    const suasana = this.suasana;

    // Hanya area yang tampak di layar (bukan seluruh dunia) agar ringan di ponsel
    const b = this.batasDunia;
    const x0 = Math.max(b.x0, -this.viewOffsetX - 1);
    const y0 = Math.max(b.y0, -this.viewOffsetY - 1);
    const x1 = Math.min(b.x1, -this.viewOffsetX + this.pandang.lebar + 1);
    const y1 = Math.min(b.y1, -this.viewOffsetY + this.pandang.tinggi + 1);
    const adaArea = x1 > x0 && y1 > y0;

    // 1) Siklus hari: satu lapisan multiply di atas seluruh area dunia yang tampak
    if (siklus.alpha > 0 && adaArea) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = siklus.alpha;
      ctx.fillStyle = siklus.gaya;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.restore();
    }

    // 2) Suasana event yang menutupi ruangan (gelap + senter, rona waspada, terang inspeksi)
    if (suasana && adaArea) this.gambarSuasanaRuang(ctx, suasana, x0, y0, x1, y1);

    // 3) Pendar sumber cahaya stasiun (layar berkedip halus, lampu meja menguat saat sore)
    const diam = this.hintSystem.isReducedMotion();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const stasiun = this.layout.stations;
    for (let i = 0; i < stasiun.length; i += 1) {
      const st = stasiun[i];
      if (!st) continue;
      const jenis = jenisSumberCahaya(st.labelKey);
      if (!jenis) continue;
      const cx = (st.col + st.widthTiles / 2) * tileSize;
      const cy = gridOffsetY + (st.row + st.heightTiles * 0.4) * tileSize;
      const pengali = pengaliSumberCahaya(suasana, jenis);
      const sprite = this.ambilSpriteCahaya(jenis);
      if (sprite && pengali > 0.01) {
        const cfg = DYNAMIC_LIGHT_BALANCE.sumber[jenis];
        const kedip = cfg.kedip > 0 ? cfg.kedip * Math.sin(t + i * 1.7) : 0;
        ctx.globalAlpha = Math.min(0.5, (cfg.alpha + kedip) * penguat * pengali);
        const r = cfg.radius;
        ctx.drawImage(sprite, cx - r, cy - r, r * 2, r * 2);
      }
      if (!suasana) continue;
      if (suasana.jenis === "layar_gangguan" && jenis === "layar") {
        // Layar yang macet berkedip kuning-jingga tidak teratur
        const L = SUASANA_BALANCE.layarGangguan;
        const g = this.ambilSpriteWarna("gangguan", L.warna);
        const kedip = diam ? 0.6 : Math.abs(Math.sin(this.worldAnimSeconds * L.kecepatan + i * 2.3) * Math.sin(this.worldAnimSeconds * 3.1 + i));
        if (g) {
          ctx.globalAlpha = L.alpha * suasana.kekuatan * (0.25 + 0.75 * kedip);
          ctx.drawImage(g, cx - L.radius, cy - L.radius, L.radius * 2, L.radius * 2);
        }
      } else if (suasana.jenis === "alarm_dingin" && jenis === "dingin") {
        const L = SUASANA_BALANCE.alarmDingin;
        const g = this.ambilSpriteWarna("alarm", L.warna);
        if (g) {
          ctx.globalAlpha = L.alpha * suasana.kekuatan * denyut(this.worldAnimSeconds, L.kecepatan, diam);
          ctx.drawImage(g, cx - L.radius, cy - L.radius, L.radius * 2, L.radius * 2);
        }
      }
    }
    ctx.restore();
  }

  private readonly spriteSuasana = new Map<string, HTMLCanvasElement>();

  /** Sprite pendar radial berwarna untuk suasana (dibuat sekali per warna). */
  private ambilSpriteWarna(kunci: string, rgb: readonly number[]): HTMLCanvasElement | null {
    const ada = this.spriteSuasana.get(kunci);
    if (ada) return ada;
    if (typeof document === "undefined") return null;
    const k = document.createElement("canvas");
    k.width = 64;
    k.height = 64;
    const c = k.getContext("2d");
    if (!c) return null;
    const [r, g, bl] = rgb;
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 1)`);
    grad.addColorStop(0.45, `rgba(${r}, ${g}, ${bl}, 0.45)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
    this.spriteSuasana.set(kunci, k);
    return k;
  }

  /**
   * Lubang sorot senter: tengah bening, makin ke tepi makin gelap sampai sama pekat dengan
   * lapisan gelap di sekitarnya, sehingga sambungannya tidak terlihat.
   */
  private ambilSpriteSenter(): HTMLCanvasElement | null {
    const ada = this.spriteSuasana.get("senter");
    if (ada) return ada;
    if (typeof document === "undefined") return null;
    const P = SUASANA_BALANCE.padam;
    const k = document.createElement("canvas");
    k.width = 128;
    k.height = 128;
    const c = k.getContext("2d");
    if (!c) return null;
    const [r, g, bl] = P.warnaGelap;
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0)`);
    grad.addColorStop(P.intiTerang, `rgba(${r}, ${g}, ${bl}, 0)`);
    grad.addColorStop(0.75, `rgba(${r}, ${g}, ${bl}, 0.7)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 1)`);
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    this.spriteSuasana.set("senter", k);
    return k;
  }

  /** Vinyet waspada: tengah bening, tepi layar berwarna (dibuat sekali per warna). */
  private ambilSpriteVinyet(kunci: string, rgb: readonly number[]): HTMLCanvasElement | null {
    const nama = `vinyet-${kunci}`;
    const ada = this.spriteSuasana.get(nama);
    if (ada) return ada;
    if (typeof document === "undefined") return null;
    const k = document.createElement("canvas");
    k.width = 128;
    k.height = 128;
    const c = k.getContext("2d");
    if (!c) return null;
    const [r, g, bl] = rgb;
    const grad = c.createRadialGradient(64, 64, 20, 64, 64, 92);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${bl}, 0.25)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 1)`);
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    this.spriteSuasana.set(nama, k);
    return k;
  }

  private gambarSuasanaRuang(
    ctx: CanvasRenderingContext2D,
    k: KeadaanSuasana,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): void {
    const diam = this.hintSystem.isReducedMotion();
    const waktu = this.worldAnimSeconds;
    const lebar = x1 - x0;
    const tinggi = y1 - y0;
    ctx.save();
    switch (k.jenis) {
      case "padam": {
        const P = SUASANA_BALANCE.padam;
        const { tileSize, gridOffsetY } = CANVAS_BALANCE;
        const arah = this.player.facing;
        const maju = P.majuSorotTile * tileSize;
        const dx = arah === "left" ? -maju : arah === "right" ? maju : 0;
        const dy = arah === "up" ? -maju : arah === "down" ? maju : 0;
        const pusatX = (this.player.x + 0.5) * tileSize + dx;
        const pusatY = gridOffsetY + (this.player.y + 0.5) * tileSize - 10 + dy;
        const kedip = diam ? 0 : P.kedipSenter * Math.sin(waktu * P.kecepatanKedipSenter);
        const r = Math.round(P.radiusSenterTile * tileSize * (1 + kedip));
        const lx = Math.round(pusatX - r);
        const ly = Math.round(pusatY - r);
        const sisi = r * 2;
        const [gr, gg, gb] = P.warnaGelap;
        ctx.globalAlpha = P.kegelapan * k.kekuatan;
        ctx.fillStyle = `rgb(${gr}, ${gg}, ${gb})`;
        // Empat persegi gelap di sekitar lubang sorot, lalu lubangnya sendiri
        const atasB = Math.min(Math.max(ly, y0), y1);
        const bawahA = Math.max(Math.min(ly + sisi, y1), y0);
        if (atasB > y0) ctx.fillRect(x0, y0, lebar, atasB - y0);
        if (y1 > bawahA) ctx.fillRect(x0, bawahA, lebar, y1 - bawahA);
        if (bawahA > atasB) {
          const kiriB = Math.min(Math.max(lx, x0), x1);
          const kananA = Math.max(Math.min(lx + sisi, x1), x0);
          if (kiriB > x0) ctx.fillRect(x0, atasB, kiriB - x0, bawahA - atasB);
          if (x1 > kananA) ctx.fillRect(kananA, atasB, x1 - kananA, bawahA - atasB);
        }
        const lubang = this.ambilSpriteSenter();
        if (lubang) ctx.drawImage(lubang, lx, ly, sisi, sisi);
        // Cahaya hangat senter
        const sorot = this.ambilSpriteWarna("sorot", P.warnaSorot);
        if (sorot) {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = P.alphaSorot * k.kekuatan;
          ctx.drawImage(sorot, lx, ly, sisi, sisi);
        }
        break;
      }
      case "tegang":
      case "darurat":
      case "alarm_dingin": {
        const V =
          k.jenis === "alarm_dingin"
            ? { warna: SUASANA_BALANCE.alarmDingin.warna, alphaMaks: SUASANA_BALANCE.alarmDingin.vinyet, kecepatan: SUASANA_BALANCE.alarmDingin.kecepatan }
            : SUASANA_BALANCE[k.jenis];
        const v = this.ambilSpriteVinyet(k.jenis, V.warna);
        if (v) {
          ctx.globalAlpha = V.alphaMaks * k.kekuatan * (0.4 + 0.6 * denyut(waktu, V.kecepatan, diam));
          ctx.drawImage(v, -this.viewOffsetX, -this.viewOffsetY, this.pandang.lebar, this.pandang.tinggi);
        }
        break;
      }
      case "inspeksi":
      case "sambutan": {
        const W = SUASANA_BALANCE[k.jenis];
        const [r, g, bl] = W.warna;
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = W.alpha * k.kekuatan;
        ctx.fillStyle = `rgb(${r}, ${g}, ${bl})`;
        ctx.fillRect(x0, y0, lebar, tinggi);
        break;
      }
      case "layar_gangguan":
        // Efeknya ada pada layar stasiun (lihat pendar sumber cahaya)
        break;
    }
    ctx.restore();
  }

  private tambahGambar(sortY: number, jenis: JenisGambar, obj: unknown): void {
    let item = this.kolamGambar[this.jumlahGambar];
    if (!item) {
      item = { sortY: 0, jenis: JENIS_GAMBAR.pemain, obj: null };
      this.kolamGambar.push(item);
    }
    item.sortY = sortY;
    item.jenis = jenis;
    item.obj = obj;
    this.jumlahGambar += 1;
    this.urutanGambar.push(item);
  }

  private gambarItemUrut(ctx: CanvasRenderingContext2D, item: ItemGambarUrut): void {
    switch (item.jenis) {
      case JENIS_GAMBAR.stasiun:
        this.renderStation(ctx, item.obj as RoomStation);
        return;
      case JENIS_GAMBAR.prop:
        this.renderProp(ctx, item.obj as RoomPropPlacement);
        return;
      case JENIS_GAMBAR.dudukan:
        this.renderSeatDudukan(ctx, item.obj as WaitingSeat);
        return;
      case JENIS_GAMBAR.sandaran:
        this.renderSeatSandaran(ctx, item.obj as WaitingSeat);
        return;
      case JENIS_GAMBAR.staf:
        this.renderStaffOrVehicle(ctx, item.obj as StaffOrVehiclePlacement);
        return;
      case JENIS_GAMBAR.pasienLatar:
        this.renderAmbientPatient(ctx, item.obj as MutableAmbientPatient);
        return;
      case JENIS_GAMBAR.antrean:
        this.renderRoleQueueNpc(ctx, item.obj as QueuedVisualNpc);
        return;
      case JENIS_GAMBAR.pemain:
        this.renderPlayer(ctx);
        return;
      case JENIS_GAMBAR.paket:
        this.renderTumpukanPaket(ctx, item.obj as TumpukanPaket);
        return;
      case JENIS_GAMBAR.daunPintu:
        this.gambarDaun(ctx, item.obj as DaunPintu);
        return;
    }
  }

  /** Daun pintu antar ruangan (dua daun untuk celah 2 tile, satu untuk celah 1 tile). */
  private bangunDaunPintu(peta: PetaDunia): DaunPintu[] {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    this.pintuDunia = bangunPintuDunia(peta);
    const hasil: DaunPintu[] = [];
    for (const pintu of this.pintuDunia) {
      const awal = pintu.awal * tileSize;
      const akhir = pintu.akhir * tileSize;
      const ganda = pintu.akhir - pintu.awal >= 2;
      const panjang = (akhir - awal) / (ganda ? 2 : 1);
      if (pintu.arah === "datar") {
        const x = pintu.garis * tileSize;
        const tinggi = TEMBOK_BALANCE.tinggi;
        hasil.push({ pintu, engselX: x, engselY: gridOffsetY + awal, tutupX: 0, tutupY: 1, panjang, tinggi });
        if (ganda) hasil.push({ pintu, engselX: x, engselY: gridOffsetY + akhir, tutupX: 0, tutupY: -1, panjang, tinggi });
      } else {
        const y = gridOffsetY + pintu.garis * tileSize;
        // Pintu luar di tembok bawah yang rendah: daun setinggi tembok itu
        const tinggi = pintu.luar ? TEMBOK_BALANCE.tinggi : TEMBOK_BALANCE.tinggiPintuUtara;
        hasil.push({ pintu, engselX: awal, engselY: y, tutupX: 1, tutupY: 0, panjang, tinggi });
        if (ganda) hasil.push({ pintu, engselX: akhir, engselY: y, tutupX: -1, tutupY: 0, panjang, tinggi });
      }
    }
    return hasil;
  }

  /** Engsel daun di pintu sekat berada di muka tembok sisi bukaannya, agar daun tidak menembus tembok. */
  private engselDaun(d: DaunPintu): { x: number; y: number } {
    if (d.pintu.arah !== "datar") return { x: d.engselX, y: d.engselY };
    const geser = TEMBOK_BALANCE.tebal - TEMBOK_BALANCE.tebalDaun / 2;
    return { x: d.engselX + d.pintu.sisi * geser, y: d.engselY };
  }

  /** Arah daun saat ini: berputar dari arah tertutup menuju sisi buka pintu. */
  private arahDaun(d: DaunPintu): { x: number; y: number } {
    const sudut = sudutDaun(d.pintu.bukaan);
    const cos = Math.cos(sudut);
    const sin = Math.sin(sudut);
    return d.pintu.arah === "datar"
      ? { x: d.pintu.sisi * sin, y: d.tutupY * cos }
      : { x: d.tutupX * cos, y: d.pintu.sisi * sin };
  }

  /** Perbarui buka-tutup pintu dari posisi semua aktor, lalu masukkan daunnya ke urutan-Y. */
  private tambahDaunPintu(visualNpcs: readonly QueuedVisualNpc[]): void {
    if (this.daunPintu.length === 0) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const aktor = this.titikAktor;
    let n = 0;
    const tambah = (x: number, y: number) => {
      let t = aktor[n];
      if (!t) {
        t = { x: 0, y: 0 };
        aktor.push(t);
      }
      t.x = x;
      t.y = y;
      n += 1;
    };
    tambah(this.player.x, this.player.y);
    for (const q of visualNpcs) tambah(q.x, q.y);
    for (const pt of this.ambientPatients) tambah(pt.x, pt.y);
    for (const sv of this.stafDigambar()) tambah(sv.col, sv.row);
    if (this.petaDunia) {
      for (const r of this.petaDunia.ruang) {
        const pengatur = this.stafTetangga.get(r.role);
        if (!pengatur) continue;
        for (const s of pengatur.staf) if (!s.dipinjamLuar) tambah(s.sv.col + r.ox, s.sv.row + r.oy);
      }
    }
    aktor.length = n;
    perbaruiPintu(this.pintuDunia, aktor, this.dtRender);
    for (const d of this.daunPintu) {
      const arah = this.arahDaun(d);
      const alasY = Math.max(d.engselY, d.engselY + arah.y * d.panjang) + TEMBOK_BALANCE.tebalDaun / 2;
      // Daun di dinding utara selalu di belakang aktor yang melewatinya saat tertutup
      this.tambahGambar(alasY - gridOffsetY - (d.pintu.arah === "tegak" ? tileSize * 0.05 : 0), JENIS_GAMBAR.daunPintu, d);
    }
  }

  private gambarDaun(ctx: CanvasRenderingContext2D, d: DaunPintu): void {
    gambarDaunPintu(ctx, this.engselDaun(d), this.arahDaun(d), d.panjang, d.tinggi);
  }

  /** Tumpukan kotak paket di atas meja, dengan bayangan kontak di permukaan meja (D-42). */
  private renderTumpukanPaket(ctx: CanvasRenderingContext2D, tp: TumpukanPaket): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const { ukuranPx } = PAKET_VISUAL;
    const cx = tp.col * tileSize + tileSize / 2;
    const alas = gridOffsetY + tp.row * tileSize + tileSize * PAKET_VISUAL.alasDiMeja;
    gambarBayanganDiPermukaan(ctx, cx, alas - 1, ukuranPx);
    for (let i = 0; i < tp.jumlah; i++) {
      const geser = i % 2 === 0 ? 0 : 3;
      this.gambarKotakPaket(ctx, cx + geser, alas - i * PAKET_VISUAL.tinggiTumpukPx);
    }
  }

  /** Satu kotak paket dengan tepi bawahnya di `alasY`. */
  private gambarKotakPaket(ctx: CanvasRenderingContext2D, pusatX: number, alasY: number): void {
    const { ukuranPx, alasDalamFrame } = PAKET_VISUAL;
    drawSpriteFrameOrPlaceholder(
      ctx,
      this.assets,
      "item-parcel-box",
      0,
      0,
      Math.round(pusatX - ukuranPx / 2),
      Math.round(alasY - ukuranPx * alasDalamFrame),
      ukuranPx,
      ukuranPx,
      "",
    );
  }

  /** Apakah kurir sedang aktif memegang paket di tangannya (termasuk paruh dekat-tangan saat ambil/taruh). */
  private sedangPegangPaket(paket: PaketDibawa | undefined): boolean {
    if (!paket) return false;
    if (paket.gerak) {
      return paket.gerak.ambil ? paket.gerak.t >= 0.45 : paket.gerak.t <= 0.55;
    }
    return paket.bawa;
  }

  /** Baris pada sheet `npc-ezra-carry` (0=idle, 1=down, 2=up, 3=left, 4=right). */
  private ezraCarryRow(facing: FacingDirection, moving: boolean): number {
    if (!moving && facing === "down") return 0;
    if (facing === "down") return 1;
    if (facing === "up") return 2;
    if (facing === "left") return 3;
    return 4;
  }

  /** Genggaman sarung tangan & jari kurir di tepi kotak paket saat paket dipegang di depan/samping badan. */
  private gambarTanganPegangPaket(
    ctx: CanvasRenderingContext2D,
    tanganX: number,
    tanganY: number,
    facing: FacingDirection,
  ): void {
    const cx = Math.round(tanganX);
    const by = Math.round(tanganY);
    if (facing === "down") {
      // Tangan kiri & kanan mencengkeram sisi kiri-kanan bawah kotak paket
      ctx.fillStyle = "#1E2230";
      ctx.fillRect(cx - 11, by - 7, 5, 6);
      ctx.fillRect(cx + 6, by - 7, 5, 6);
      ctx.fillStyle = "#6E412A";
      ctx.fillRect(cx - 10, by - 6, 2, 2);
      ctx.fillRect(cx + 8, by - 6, 2, 2);
      ctx.fillStyle = "#FADAC3";
      ctx.fillRect(cx - 9, by - 5, 3, 3);
      ctx.fillRect(cx + 6, by - 5, 3, 3);
      return;
    }
    if (facing === "right") {
      ctx.fillStyle = "#1E2230";
      ctx.fillRect(cx - 7, by - 5, 9, 5);
      ctx.fillStyle = "#6E412A";
      ctx.fillRect(cx - 6, by - 4, 3, 3);
      ctx.fillStyle = "#FADAC3";
      ctx.fillRect(cx - 3, by - 4, 4, 3);
      return;
    }
    if (facing === "left") {
      ctx.fillStyle = "#1E2230";
      ctx.fillRect(cx - 2, by - 5, 9, 5);
      ctx.fillStyle = "#6E412A";
      ctx.fillRect(cx + 3, by - 4, 3, 3);
      ctx.fillStyle = "#FADAC3";
      ctx.fillRect(cx - 1, by - 4, 4, 3);
    }
  }

  /**
   * Paket yang dibawa karakter. Saat diam menghadap atas paket ada di balik badan (`depan` false);
   * selain itu di depan badan. Saat diambil/ditaruh, paket melengkung dari permukaan meja ke tangan
   * atau sebaliknya dan selalu digambar di depan.
   */
  private gambarPaketDibawa(
    ctx: CanvasRenderingContext2D,
    paket: PaketDibawa | undefined,
    pusatX: number,
    kakiY: number,
    facing: FacingDirection,
    depan: boolean,
  ): void {
    if (!paket || (!paket.bawa && !paket.gerak)) return;
    const diDepan = paket.gerak !== null || facing !== "up";
    if (diDepan !== depan) return;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const tanganX = pusatX + (facing === "left" ? -PAKET_VISUAL.tanganSampingPx : facing === "right" ? PAKET_VISUAL.tanganSampingPx : 0);
    const tanganY = kakiY - (facing === "up" ? PAKET_VISUAL.tanganAtasPx : PAKET_VISUAL.tanganPx);
    const g = paket.gerak;
    if (!g) {
      this.gambarKotakPaket(ctx, tanganX, tanganY);
      if (facing !== "up") {
        this.gambarTanganPegangPaket(ctx, tanganX, tanganY, facing);
      }
      return;
    }
    const mejaX = g.meja.col * tileSize + tileSize / 2;
    const mejaY = gridOffsetY + g.meja.row * tileSize + tileSize * PAKET_VISUAL.alasDiMeja;
    const t = Math.max(0, Math.min(1, g.t));
    const p = t * t * (3 - 2 * t);
    const [ax, ay, bx, by] = g.ambil ? [mejaX, mejaY, tanganX, tanganY] : [tanganX, tanganY, mejaX, mejaY];
    const lengkung = Math.sin(Math.PI * p) * PAKET_VISUAL.lengkungPx;
    this.gambarKotakPaket(ctx, ax + (bx - ax) * p, ay + (by - ay) * p - lengkung);
  }

  private renderSeatDudukan(
    ctx: CanvasRenderingContext2D,
    seat: WaitingSeat,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    const tx = seat.tile.col * tileSize;
    const ty = gridOffsetY + seat.tile.row * tileSize;

    // Bangku tunggu rumah sakit 2-dudukan (Merah / Biru)
    if (
      seat.style === "hospitalBenchRed" ||
      seat.style === "hospitalBenchBlue"
    ) {
      if (seat.facing === "up") {
        const colOffset = seat.style === "hospitalBenchBlue" ? 64 : 0;
        const halfOffset = seat.benchPart === "rightHalf" ? 32 : 0;
        const sw = seat.benchPart === "single" ? 64 : 32;
        drawAtlasRegionOrPlaceholder(
          ctx,
          this.assets,
          "item-benches-up",
          colOffset + halfOffset,
          0, // Row 0 = Dudukan + kaki depan
          sw,
          32,
          tx,
          ty + 4,
          tileSize,
          40,
          formatTeks(dict.stations.missingAssetPlaceholder, {
            id: "bench-up-seat",
          }),
        );
        return;
      }

      // Bangku menghadap bawah (asli tiles-hospital)
      const reg =
        OWNER_SPRITE_ATLAS[
          seat.style === "hospitalBenchBlue"
            ? "benchHospitalBlue"
            : "benchHospitalRed"
        ];
      const halfW = Math.floor(reg.sw / 2);
      const sx =
        reg.sx + (seat.benchPart === "rightHalf" ? halfW : 0);
      const sw = seat.benchPart === "single" ? reg.sw : halfW;
      const topH = 10;
      drawAtlasRegionOrPlaceholder(
        ctx,
        this.assets,
        reg.assetId,
        sx,
        reg.sy + topH,
        sw,
        reg.sh - topH,
        tx,
        ty + 22,
        tileSize,
        22,
        formatTeks(dict.stations.missingAssetPlaceholder, {
          id: "bench-down-seat",
        }),
      );
      return;
    }

    const key = this.resolveSingleChairAtlasKey(seat);
    const dx = tx + 4;
    const dy = seat.facing === "left" || seat.facing === "right" ? ty - 6 : ty + 2;
    const dw = 40;
    const dh = seat.facing === "left" || seat.facing === "right" ? 50 : 44;

    if (seat.facing === "up") {
      // Menghadap atas: dudukan berada di belahan utara (top)
      this.drawSplitAtlasChair(ctx, key, dx, dy, dw, dh, 0.43, "top");
    } else {
      // Menghadap bawah/kiri/kanan: dudukan & kaki berada di belahan bawah (bottom)
      this.drawSplitAtlasChair(ctx, key, dx, dy, dw, dh, 0.45, "bottom");
    }
  }

  private renderSeatSandaran(
    ctx: CanvasRenderingContext2D,
    seat: WaitingSeat,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    const tx = seat.tile.col * tileSize;
    const ty = gridOffsetY + seat.tile.row * tileSize;

    if (
      seat.style === "hospitalBenchRed" ||
      seat.style === "hospitalBenchBlue"
    ) {
      if (seat.facing === "up") {
        const colOffset = seat.style === "hospitalBenchBlue" ? 64 : 0;
        const halfOffset = seat.benchPart === "rightHalf" ? 32 : 0;
        const sw = seat.benchPart === "single" ? 64 : 32;
        drawAtlasRegionOrPlaceholder(
          ctx,
          this.assets,
          "item-benches-up",
          colOffset + halfOffset,
          32, // Row 1 = Sandaran selatan (menutup punggung bawah pasien duduk!)
          sw,
          32,
          tx,
          ty + 12,
          tileSize,
          38,
          formatTeks(dict.stations.missingAssetPlaceholder, {
            id: "bench-up-back",
          }),
        );
        return;
      }

      const reg =
        OWNER_SPRITE_ATLAS[
          seat.style === "hospitalBenchBlue"
            ? "benchHospitalBlue"
            : "benchHospitalRed"
        ];
      const halfW = Math.floor(reg.sw / 2);
      const sx =
        reg.sx + (seat.benchPart === "rightHalf" ? halfW : 0);
      const sw = seat.benchPart === "single" ? reg.sw : halfW;
      const topH = 10;
      drawAtlasRegionOrPlaceholder(
        ctx,
        this.assets,
        reg.assetId,
        sx,
        reg.sy,
        sw,
        topH,
        tx,
        ty + 6,
        tileSize,
        16,
        formatTeks(dict.stations.missingAssetPlaceholder, {
          id: "bench-down-back",
        }),
      );
      return;
    }

    const key = this.resolveSingleChairAtlasKey(seat);
    const dx = tx + 4;
    const dy = seat.facing === "left" || seat.facing === "right" ? ty - 6 : ty + 2;
    const dw = 40;
    const dh = seat.facing === "left" || seat.facing === "right" ? 50 : 44;

    if (seat.facing === "up") {
      // Menghadap atas: sandaran kayu/klinis berada di sisi selatan (bottom)
      this.drawSplitAtlasChair(ctx, key, dx, dy, dw, dh, 0.43, "bottom");
    } else {
      // Menghadap bawah/kiri/kanan: sandaran berada di belahan atas (top)
      this.drawSplitAtlasChair(ctx, key, dx, dy, dw, dh, 0.45, "top");
    }
  }

  private renderHighlightedStations(ctx: CanvasRenderingContext2D): void {
    if (!this.petunjukTujuanTampil()) return;
    const highlighted = this.targetSaatIni();
    if (highlighted.length === 0) return;

    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const alpha =
      0.35 +
      0.22 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 1.4 * this.worldAnimSeconds));

    ctx.save();
    for (const stId of highlighted) {
      const st = this.layout.stations.find((s) => s.id === stId);
      if (!st) continue;

      const ax = st.interactTile.col * tileSize;
      const ay = gridOffsetY + st.interactTile.row * tileSize;
      ctx.strokeStyle = `rgba(228, 176, 62, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(ax + 7, ay + 7, tileSize - 14, tileSize - 14);
    }
    ctx.restore();
  }

  private resolveTileFloorTheme(col: number, row: number): FloorTheme {
    for (const zone of this.layout.zones) {
      if (
        col >= zone.col &&
        col < zone.col + zone.widthTiles &&
        row >= zone.row &&
        row < zone.row + zone.heightTiles
      ) {
        return zone.theme;
      }
    }
    return this.layout.defaultFloor;
  }

  private renderRoomInteriorFloors(ctx: CanvasRenderingContext2D): void {
    const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;
    const { x0, x1, y1 } = this.rectCache;
    const padCols = Math.ceil(Math.max(-x0, x1 - gridCols * tileSize) / tileSize) + 2;
    const padRows =
      Math.ceil(Math.max(0, y1 - gridOffsetY - gridRows * tileSize) / tileSize) + 2;

    for (let r = 2; r <= gridRows - 1 + padRows; r += 1) {
      const sampleRow = Math.max(2, Math.min(gridRows - 2, r));
      for (let c = -padCols; c <= gridCols - 1 + padCols; c += 1) {
        const sampleCol = Math.max(1, Math.min(gridCols - 2, c));
        const x = c * tileSize;
        const y = gridOffsetY + r * tileSize;

        const theme = this.resolveTileFloorTheme(sampleCol, sampleRow);
        if (theme === "asphalt") {
          ctx.fillStyle = (c + r) % 2 === 0 ? "#2D3648" : "#283040";
          ctx.fillRect(x, y, tileSize, tileSize);
          if (r === 8 && c >= 1 && c < gridCols - 1 && c % 2 === 0) {
            ctx.fillStyle = "#F59E0B";
            ctx.fillRect(x + 8, y + tileSize - 6, 28, 4);
          }
          continue;
        }

        const floorKey: AtlasSpriteKey =
          theme === "wood"
            ? "floorParquetWood"
            : theme === "cream"
              ? "floorCreamTile"
              : theme === "sterile"
                ? "floorSterileGrey"
                : "floorAquaTile";

        this.drawAtlas(ctx, floorKey, x, y, tileSize, tileSize);
      }
    }
  }

  private renderRoomWallsAndBorders(ctx: CanvasRenderingContext2D): void {
    const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;
    const padCols =
      Math.ceil(Math.max(-this.rectCache.x0, this.rectCache.x1 - gridCols * tileSize) / tileSize) + 2;
    const dict = ambilTeks(this.locale);

    const drawWallUpperExtension = (key: AtlasSpriteKey, dx: number): void => {
      const reg = OWNER_SPRITE_ATLAS[key];
      const srcOffY = key === "wallRoomWood" ? 16 : 4;
      const srcH = 20;
      const stepH = 30;
      for (
        let ey = gridOffsetY + 18 - stepH;
        ey > this.rectCache.y0 - stepH;
        ey -= stepH
      ) {
        drawAtlasRegionOrPlaceholder(
          ctx,
          this.assets,
          reg.assetId,
          reg.sx,
          reg.sy + srcOffY,
          reg.sw,
          srcH,
          Math.round(dx),
          Math.round(ey),
          tileSize,
          stepH,
          formatTeks(dict.stations.missingAssetPlaceholder, { id: key }),
        );
      }
    };

    const mainWallExtKey: AtlasSpriteKey =
      this.layout.wallStyle === "hospitalMint"
        ? "wallHospitalMint"
        : this.layout.wallStyle === "roomAqua"
          ? "wallRoomAqua"
          : "wallRoomSlate";

    for (let c = -padCols; c <= gridCols - 1 + padCols; c += 1) {
      const x = c * tileSize;
      const y = gridOffsetY;
      const isWoodWall = c <= 3;

      if (isWoodWall) {
        drawWallUpperExtension("wallRoomWood", x);
        this.drawAtlas(ctx, "wallRoomWood", x, y, tileSize, tileSize * 2);
      } else {
        drawWallUpperExtension(mainWallExtKey, x);
        if (this.layout.wallStyle === "hospitalMint") {
          const key: AtlasSpriteKey =
            c === 5 || c === 13 ? "wallHospitalWindowMint" : "wallHospitalMint";
          this.drawAtlas(ctx, key, x, y, tileSize, tileSize * 2);
        } else if (this.layout.wallStyle === "roomAqua") {
          this.drawAtlas(ctx, "wallRoomAqua", x, y, tileSize, tileSize * 2);
        } else {
          this.drawAtlas(ctx, "wallRoomSlate", x, y, tileSize, tileSize * 2);
        }
      }
    }

    this.drawAtlas(
      ctx,
      "doorBrownWood",
      2 * tileSize + 2,
      gridOffsetY + 46,
      44,
      50,
    );
    this.drawAtlas(
      ctx,
      "signRedCross",
      9 * tileSize + 6,
      gridOffsetY + 14,
      36,
      36,
    );
    this.drawAtlas(
      ctx,
      "signHospitalH",
      10 * tileSize + 6,
      gridOffsetY + 14,
      36,
      36,
    );
    this.drawAtlas(
      ctx,
      "doorElevator",
      18 * tileSize - 2,
      gridOffsetY + 46,
      44,
      50,
    );

    // Lis lantai kayu tipis sebagai penanda area langkah dalam ruangan (tanpa pintu melayang di selatan)
    ctx.save();
    ctx.strokeStyle = "rgba(122, 78, 50, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      tileSize + 1,
      gridOffsetY + 2 * tileSize + 1,
      (gridCols - 2) * tileSize - 2,
      (gridRows - 3) * tileSize - 2,
    );
    ctx.restore();
  }

  private renderPathPreview(ctx: CanvasRenderingContext2D): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;

    if (this.player.path.length > 0) {
      for (const node of this.player.path) {
        const cx = node.col * tileSize + tileSize / 2;
        const cy = gridOffsetY + node.row * tileSize + tileSize / 2;
        ctx.fillStyle = "rgba(253, 224, 71, 0.6)";
        ctx.fillRect(Math.round(cx - 4), Math.round(cy - 4), 8, 8);
      }
    }

    if (this.targetMarker) {
      const tx = this.targetMarker.col * tileSize;
      const ty = gridOffsetY + this.targetMarker.row * tileSize;
      const inset = 4 + Math.round(Math.sin(this.targetMarker.pulse) * 2);
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = 3;
      ctx.strokeRect(
        tx + inset,
        ty + inset,
        tileSize - inset * 2,
        tileSize - inset * 2,
      );
    }
  }

  private renderProp(
    ctx: CanvasRenderingContext2D,
    prop: RoomPropPlacement,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const x = prop.col * tileSize;
    const y = gridOffsetY + prop.row * tileSize + (prop.offsetY ?? 0);
    const w = prop.widthTiles * tileSize;
    const h = prop.heightTiles * tileSize;

    this.drawAtlas(ctx, prop.sprite, x, y, w, h);
  }

  private renderStation(
    ctx: CanvasRenderingContext2D,
    st: RoomStation,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const ix = st.interactTile.col * tileSize;
    const iy = gridOffsetY + st.interactTile.row * tileSize;
    // Penanda titik berdiri: empat siku kecil di pojok tile (bukan kotak penuh yang terbaca seperti bayangan)
    ctx.fillStyle = "rgba(91, 179, 147, 0.55)";
    const m = 9;
    const p = 6;
    const kiri = ix + m;
    const kanan = ix + tileSize - m;
    const atas = iy + m;
    const bawah = iy + tileSize - m;
    ctx.fillRect(kiri, atas, p, 2);
    ctx.fillRect(kiri, atas, 2, p);
    ctx.fillRect(kanan - p, atas, p, 2);
    ctx.fillRect(kanan - 2, atas, 2, p);
    ctx.fillRect(kiri, bawah - 2, p, 2);
    ctx.fillRect(kiri, bawah - p, 2, p);
    ctx.fillRect(kanan - p, bawah - 2, p, 2);
    ctx.fillRect(kanan - 2, bawah - p, 2, p);

    this.renderStationSpriteOnly(ctx, st);

    // Gambar overlay siluet bertepi piksel (Tingkat 2: kedip stasiun tujuan atau terang saat hover mouse)
    this.hintSystem.renderEntityHighlightOverlay(
      ctx,
      st.id,
      this.worldAnimSeconds,
      this.getVisualHintsEnabled(),
      this.allowStationObjectivePulse(),
      this.targetSaatIni(),
      this.hoveredEntityId,
    );
  }

  private renderStationSpriteOnly(
    ctx: CanvasRenderingContext2D,
    st: RoomStation,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    const x = st.col * tileSize;
    const y = gridOffsetY + st.row * tileSize;
    const w = st.widthTiles * tileSize;
    const h = st.heightTiles * tileSize;

    if (st.kind === "counter" || st.kind === "window") {
      const counterKey: AtlasSpriteKey =
        st.id === "counter2" ? "counterWood" : "counterWhiteBlue";
      this.drawAtlasMelebar(ctx, counterKey, x, y + 4, w, h - 2);
      this.drawAtlasDiAtas(ctx, "monitorDesktop", x + 16, y - 10, 32, 26);
      if (w >= 140) {
        this.drawAtlasDiAtas(ctx, "phoneHospital", x + w - 44, y - 6, 26, 26);
      }
      return;
    }

    if (st.kind === "shelf") {
      const halfW = Math.floor(w * 0.58);
      this.drawAtlas(ctx, "shelfPharmacyWhite", x, y - 22, halfW, h + 22);
      this.drawAtlas(
        ctx,
        "apothecaryDrawers",
        x + halfW + 2,
        y - 18,
        w - halfW - 2,
        h + 18,
      );
      return;
    }

    if (st.kind === "fridge") {
      this.drawAtlas(ctx, "cabinetMedicineGlass", x + 2, y - 28, 46, 76);
      this.drawAtlas(ctx, "fridgeHospitalTall", x + 50, y - 28, 46, 76);
      if (w > 100) {
        this.drawAtlas(ctx, "drawerMedicalGrey", x + 98, y - 18, 42, 66);
      }
      return;
    }

    if (st.kind === "pantry") {
      this.drawAtlasMelebar(ctx, "tablePantryWood", x, y, w, h);
      this.drawAtlasDiAtas(ctx, "pantryCoffee", x + 14, y - 10, 32, 32);
      this.drawAtlasDiAtas(ctx, "pantrySnack", x + 56, y - 10, 32, 32);
      if (w >= 130) {
        this.drawAtlasDiAtas(ctx, "crateWood", x + w - 38, y + 6, 34, 34);
      }
      return;
    }

    if (st.kind === "desk" || st.kind === "phone") {
      const deskKey: AtlasSpriteKey =
        st.kind === "phone" ? "deskWoodWarm" : "deskBlueClinical";
      this.drawAtlasMelebar(ctx, deskKey, x, y + 4, w, h - 4);
      if (st.kind === "phone") {
        // Getar kecil ±1–2 px saat berdering (dibulatkan ke piksel logis)
        this.drawAtlasDiAtas(
          ctx,
          "phoneHospital",
          Math.round(x + w / 2 - 14 + this.phoneShakeDx()),
          Math.round(y - 8 + this.phoneShakeDy()),
          28,
          28,
        );
      } else {
        this.drawAtlasDiAtas(ctx, "monitorDesktop", x + 12, y - 10, 34, 26);
        this.drawItemDiAtas(
          ctx,
          "item-rx-slip",
          0,
          x + w - 42,
          y + 2,
          28,
          formatTeks(dict.stations.missingAssetPlaceholder, { id: "rx" }),
        );
      }
      return;
    }

    if (st.kind === "trolley") {
      const count = Math.max(1, Math.floor(w / 52));
      for (let i = 0; i < count; i += 1) {
        this.drawAtlas(
          ctx,
          "cartMedicineBlue",
          x + 6 + i * 50,
          y - 18,
          42,
          66,
        );
      }
      return;
    }

    if (st.kind === "sink") {
      this.drawAtlasMelebar(ctx, "deskBlueClinical", x, y + 8, w, h - 8);
      this.drawAtlasDiAtas(ctx, "sinkHospital", x + 10, y - 8, 36, 36);
      for (let i = 0; i < 3; i += 1) {
        this.drawItemDiAtas(
          ctx,
          "item-ppe-kit",
          i,
          x + 56 + i * 38,
          y + 2,
          30,
          formatTeks(dict.stations.missingAssetPlaceholder, { id: "ppe" }),
        );
      }
      return;
    }

    if (st.kind === "dock" || st.kind === "pallets") {
      this.drawAtlasMelebar(ctx, "tablePantryWood", x, y + 6, w, h - 6);
      const count = Math.max(1, Math.floor(w / 46));
      for (let i = 0; i < count; i += 1) {
        this.drawAtlasDiAtas(ctx, "crateWood", x + 6 + i * 44, y - 8, 36, 36);
      }
      return;
    }

    if (st.kind === "lab") {
      // Lab Racik: rak bahan di belakang, meja klinis dengan wadah racikan di depan (sprite atlas pemilik)
      this.drawAtlas(ctx, "rackPharmacySingle", x + 2, y - 26, 42, 52);
      this.drawAtlasMelebar(ctx, "deskBlueClinical", x, y + 6, w, h - 6);
      this.drawItemDiAtas(
        ctx,
        "item-drug-boxes",
        0,
        x + w - 40,
        y - 4,
        30,
        formatTeks(dict.stations.missingAssetPlaceholder, { id: "lab" }),
      );
      return;
    }

    if (st.kind === "library") {
      // Perpustakaan: lemari buku kayu penuh (sprite atlas pemilik)
      this.drawAtlas(ctx, "shelfStockedWoodA", x, y - 30, w, h + 30);
      return;
    }

    if (st.kind === "waiting") {
      this.drawAtlas(ctx, "benchHospitalRed", x, y + 6, w / 2 - 4, h - 8);
      this.drawAtlas(
        ctx,
        "benchHospitalBlue",
        x + w / 2 + 4,
        y + 6,
        w / 2 - 4,
        h - 8,
      );
    }
  }

  private resolveSeatedSheetCol(
    pose: SeatedActionKind,
    animTime: number,
  ): number {
    if (pose === "half_sit") return 0;
    if (pose === "turn_left") return 3;
    if (pose === "turn_right") return 4;
    if (pose === "phone") return 5 + (Math.floor(animTime * 3.5) % 2);
    if (pose === "fidget") return 7 + (Math.floor(animTime * 6.0) % 2);
    return 1 + (Math.floor(animTime * 2.2) % 2);
  }

  private drawPatientCharacterSprite(
    ctx: CanvasRenderingContext2D,
    patientId: ChibiCharacterId,
    xTile: number,
    yTile: number,
    facing: FacingDirection,
    moving: boolean,
    animTime: number,
    idlePose: "idle" | "phone" | "sit3",
    seatedPose?: SeatedActionKind,
    carryingPackage = false,
  ): { topY: number; centerX: number } {
    const { tileSize, gridOffsetY, npcAnimFps, playerWalkAnimFps } =
      CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    const px = xTile * tileSize;
    const py = gridOffsetY + yTile * tileSize;
    const centerX = px + tileSize / 2;

    // Seluruh pasien memakai sprite chibi milik pemilik (8 frame 176px + sheet duduk 9×4)
    const renderSize = 66;
    const drawX = snapPiksel(px + (tileSize - renderSize) / 2);

    if (seatedPose !== undefined) {
      const sitRow =
        facing === "up"
          ? 0
          : facing === "down"
            ? 1
            : facing === "left"
              ? 2
              : 3;
      const sitCol = this.resolveSeatedSheetCol(seatedPose, animTime);
      const drawY = snapPiksel(py + tileSize - renderSize - 1);

      drawSpriteFrameOrPlaceholder(
        ctx,
        this.assets,
        `patient-${patientId}-sit`,
        sitCol,
        sitRow,
        drawX,
        drawY,
        renderSize,
        renderSize,
        formatTeks(dict.stations.missingAssetPlaceholder, {
          id: `${patientId}-sit`,
        }),
      );
      return { topY: drawY + 4, centerX };
    }

    const useEzraCarry = carryingPackage && patientId === "ezra";
    const assetId = useEzraCarry
      ? "npc-ezra-carry"
      : getChibiPatientAssetId(patientId, facing, moving);
    const sheetRow = useEzraCarry ? this.ezraCarryRow(facing, moving) : 0;
    const fps = moving ? playerWalkAnimFps * 0.85 : npcAnimFps;
    // Diam menghadap atas/samping (mis. ke arah apoteker) = frame berdiri statis
    const frameIndex =
      !moving && facing !== "down" ? 0 : Math.floor(animTime * fps) % 8;
    const idleBob = moving ? 0 : Math.round(Math.sin(animTime * 4.5) * 1);
    const drawY = snapPiksel(py + tileSize - renderSize + 3 + idleBob);

    drawSpriteFrameOrPlaceholder(
      ctx,
      this.assets,
      assetId,
      frameIndex,
      sheetRow,
      drawX,
      drawY,
      renderSize,
      renderSize,
      formatTeks(dict.stations.missingAssetPlaceholder, {
        id: patientId,
      }),
    );
    return { topY: drawY + 2, centerX };
  }

  private renderAmbientPatient(
    ctx: CanvasRenderingContext2D,
    pt: MutableAmbientPatient,
  ): void {
    const onSeat =
      pt.seatPhase === "sitting" ||
      pt.seatPhase === "seated" ||
      pt.seatPhase === "standing";
    this.drawPatientCharacterSprite(
      ctx,
      pt.patientId,
      pt.x,
      pt.y,
      pt.facing,
      pt.moving,
      pt.animTime,
      pt.idlePose,
      onSeat ? pt.seatedPose : undefined,
    );
  }

  private renderRoleQueueNpc(
    ctx: CanvasRenderingContext2D,
    qNpc: QueuedVisualNpc,
  ): void {
    const idleBob = qNpc.moving ? 0 : Math.round(Math.sin(qNpc.animTime * 4.5) * 1);
    const kakiNpcY =
      CANVAS_BALANCE.gridOffsetY + (qNpc.y + 1) * CANVAS_BALANCE.tileSize + idleBob;
    const pusatNpcX = (qNpc.x + 0.5) * CANVAS_BALANCE.tileSize;
    const pegangPaket = this.sedangPegangPaket(qNpc.paket);
    this.gambarPaketDibawa(ctx, qNpc.paket, pusatNpcX, kakiNpcY, qNpc.facing, false);
    const { topY, centerX } = this.drawPatientCharacterSprite(
      ctx,
      qNpc.patientId,
      qNpc.x,
      qNpc.y,
      qNpc.facing,
      qNpc.moving,
      qNpc.animTime,
      "idle",
      qNpc.seatedPose,
      pegangPaket,
    );
    this.gambarPaketDibawa(ctx, qNpc.paket, pusatNpcX, kakiNpcY, qNpc.facing, true);

    // Bar kesabaran pasien di atas kepala
    if (qNpc.patienceRatio >= 0) {
      const ratio = Math.max(0, Math.min(1, qNpc.patienceRatio));
      const barW = 30;
      const barH = 5;
      const bx = Math.round(centerX - barW / 2);
      const by = Math.round(topY - 8);

      ctx.fillStyle = "#121526";
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle =
        ratio > 0.5 ? "#5BB393" : ratio > 0.25 ? "#E4B03E" : "#C83E37";
      ctx.fillRect(bx, by, Math.round(barW * ratio), barH);
    }

    // Badge aksi mengambang (mis. Rx-101 / DISPENS!)
    if (qNpc.overheadBadge) {
      const bounce = Math.round(Math.sin(this.worldAnimSeconds * 6) * 2);
      ctx.save();
      ctx.font = fontKanvas(12);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tw = Math.ceil(ctx.measureText(qNpc.overheadBadge).width + 10);
      const bx = Math.round(centerX - tw / 2);
      const by = Math.round(topY - 24 + bounce);

      ctx.fillStyle = "#121526";
      ctx.fillRect(bx, by, tw, 14);
      ctx.strokeStyle = qNpc.overheadColorHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, tw - 2, 12);
      ctx.fillStyle = "#F2F4F7";
      ctx.fillText(qNpc.overheadBadge, centerX, by + 7);
      ctx.restore();
    }
  }

  private renderStaffOrVehicle(
    ctx: CanvasRenderingContext2D,
    sv: StaffOrVehiclePlacement,
  ): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    const baseX = sv.col * tileSize;
    const baseY = gridOffsetY + sv.row * tileSize;

    if (sv.assetId === "npc-drive-thru-car") {
      drawSpriteFrameOrPlaceholder(
        ctx,
        this.assets,
        sv.assetId,
        sv.variantCol ?? 0,
        0,
        baseX - 16,
        baseY - 4,
        80,
        60,
        formatTeks(dict.stations.missingAssetPlaceholder, { id: "car" }),
      );
      return;
    }

    // Staf bernama (Doc Don, Doc Towa, Suster Ciel & Sooda, Kurir Ezra) — sprite chibi pemilik
    if (sv === this.tutorialGuide) {
      this.renderChibiStaff(ctx, sv, this.tutorialGuideMoving, null);
      return;
    }
    const staf =
      this.tamuJauh.find((t) => t.staf.sv === sv)?.staf ??
      (this.pengantar?.staf.sv === sv ? this.pengantar.staf : null) ??
      this.pengaturStaf?.stafDari(sv) ??
      null;
    this.renderChibiStaff(ctx, sv, staf?.bergerak ?? false, staf);
  }

  /** Staf chibi bernama — strip 8 frame milik pemilik (idle menghadap depan + jalan 4 arah). */
  private renderChibiStaff(
    ctx: CanvasRenderingContext2D,
    sv: StaffOrVehiclePlacement,
    moving: boolean,
    staf: StafHidup | null,
  ): void {
    const { tileSize, gridOffsetY, playerWalkAnimFps, playerIdleAnimFps } =
      CANVAS_BALANCE;
    const facing: FacingDirection =
      sv.facingRow === 1
        ? "left"
        : sv.facingRow === 2
          ? "right"
          : sv.facingRow === 3
            ? "up"
            : "down";
    const t = this.worldAnimSeconds;
    // Diam menghadap depan = animasi idle; diam menghadap arah lain = frame berdiri sheet jalan
    const base = sv.assetId;
    const assetId =
      !moving && facing === "down" ? `${base}-idle` : `${base}-${facing}`;
    const frame = moving
      ? Math.floor(t * playerWalkAnimFps) % 8
      : facing === "down"
        ? Math.floor(t * playerIdleAnimFps) % 8
        : 0;
    const renderSize = 68;
    const px = sv.col * tileSize;
    const py = gridOffsetY + sv.row * tileSize;
    const bob = moving ? 0 : Math.round(Math.sin(t * 4.2) * 1);
    const paket = staf && (staf.bawaPaket || staf.paketGerak) ? this.paketStaf(staf) : undefined;
    const useEzraCarry = base === "npc-ezra" && this.sedangPegangPaket(paket);
    const resolvedAssetId = useEzraCarry ? "npc-ezra-carry" : assetId;
    const sheetRow = useEzraCarry ? this.ezraCarryRow(facing, moving) : 0;
    const pusatX = px + tileSize / 2;
    const kakiY = py + tileSize + bob;
    this.gambarPaketDibawa(ctx, paket, pusatX, kakiY, facing, false);
    drawSpriteFrameOrPlaceholder(
      ctx,
      this.assets,
      resolvedAssetId,
      frame,
      sheetRow,
      Math.round(px + (tileSize - renderSize) / 2),
      Math.round(py + tileSize - renderSize + 3 + bob),
      renderSize,
      renderSize,
      formatTeks(ambilTeks(this.locale).stations.missingAssetPlaceholder, {
        id: sv.id,
      }),
    );
    this.gambarPaketDibawa(ctx, paket, pusatX, kakiY, facing, true);
  }

  /** Objek paket staf yang dipakai ulang tiap frame (tanpa alokasi per frame). */
  private readonly paketStafSementara: { bawa: boolean; gerak: StafHidup["paketGerak"] } = { bawa: false, gerak: null };
  private paketStaf(staf: StafHidup): PaketDibawa {
    this.paketStafSementara.bawa = staf.bawaPaket;
    this.paketStafSementara.gerak = staf.paketGerak;
    return this.paketStafSementara;
  }

  /** HP piksel kecil di tangan karakter; `p` 0..1 = tangan → depan wajah. */
  private gambarPonselDiTangan(
    ctx: CanvasRenderingContext2D,
    drawX: number,
    drawY: number,
    renderSize: number,
    p: number,
  ): void {
    const { lebar, tinggi, tangan, wajah } = PONSEL_BALANCE.gambar;
    const ax = tangan.x + (wajah.x - tangan.x) * p;
    const ay = tangan.y + (wajah.y - tangan.y) * p;
    const x = Math.round(drawX + renderSize * ax - lebar / 2);
    const y = Math.round(drawY + renderSize * ay - tinggi / 2);
    ctx.save();
    ctx.fillStyle = "#121526";
    ctx.fillRect(x, y, lebar, tinggi);
    ctx.fillStyle = p > 0.6 ? "#B9F3E4" : "#5E6B8C";
    ctx.fillRect(x + 2, y + 2, lebar - 4, tinggi - 5);
    ctx.fillStyle = "#F2C94C";
    ctx.fillRect(x + Math.floor(lebar / 2) - 1, y + tinggi - 2, 2, 1);
    if (p > 0.6) {
      // Pendar layar ke wajah
      ctx.globalAlpha = 0.18 * p;
      ctx.fillStyle = "#B9F3E4";
      ctx.fillRect(x - 3, y - 5, lebar + 6, 5);
    }
    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const { tileSize, gridOffsetY, playerWalkAnimFps, playerIdleAnimFps } =
      CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);

    const px = this.player.x * tileSize;
    const py = gridOffsetY + this.player.y * tileSize;

    const assetId = getCharacterAssetId(
      this.spriteKarakter,
      this.player.facing,
      this.player.moving,
    );
    const fps = this.player.moving ? playerWalkAnimFps : playerIdleAnimFps;
    const frameIndex = Math.floor(this.player.animTime * fps) % 8;
    const idleBob = this.player.moving
      ? 0
      : Math.round(Math.sin(this.player.animTime * 5) * 1);

    const renderSize = 68;
    const drawX = snapPiksel(px + (tileSize - renderSize) / 2);
    const drawY = snapPiksel(py + tileSize - renderSize + 3 + idleBob);

    drawSpriteFrameOrPlaceholder(
      ctx,
      this.assets,
      assetId,
      frameIndex,
      0,
      drawX,
      drawY,
      renderSize,
      renderSize,
      formatTeks(dict.stations.missingAssetPlaceholder, {
        id: this.character,
      }),
    );

    // Gagang telepon: tangan → telinga (angkat), di telinga (bicara), telinga → tangan (menaruh)
    if (this.phone.gagangDiangkat) {
      const p = this.phone.progresGagang();
      const { drawSizePx, handAnchor, earAnchor } = PHONE_BALANCE.handset;
      const ax = handAnchor.x + (earAnchor.x - handAnchor.x) * p;
      const ay = handAnchor.y + (earAnchor.y - handAnchor.y) * p;
      const frame = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      drawSpriteFrameOrPlaceholder(
        ctx,
        this.assets,
        "item-phone-handset",
        frame,
        0,
        Math.round(drawX + renderSize * ax - drawSizePx / 2),
        Math.round(drawY + renderSize * ay - drawSizePx / 2),
        drawSizePx,
        drawSizePx,
        "tel",
      );
    }

    // HP dalam game: dari tangan naik ke depan wajah, layar menyala biru muda
    const pPonsel = this.progresPonsel();
    if (pPonsel > 0) this.gambarPonselDiTangan(ctx, drawX, drawY, renderSize, pPonsel);

    // Indikator kotak obat yang sedang dibawa Doc Susi
    const carried = this.roleController.getCarriedItemBadge();
    if (carried) {
      const cx = px + tileSize / 2;
      const by = drawY - 12;
      ctx.save();
      ctx.font = fontKanvas(12);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const pillW = Math.ceil(ctx.measureText(carried.label).width + 14);
      const bx = Math.round(cx - pillW / 2);

      ctx.fillStyle = "#F2F4F7";
      ctx.fillRect(bx, by, pillW, 15);
      ctx.fillStyle = carried.colorHex;
      ctx.fillRect(bx, by, pillW, 4);
      ctx.strokeStyle = "#121526";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, pillW - 2, 13);
      ctx.fillStyle = "#121526";
      ctx.fillText(carried.label, cx, by + 9);
      ctx.restore();
    }
  }

  /** Kotak kepala-badan sprite pemain dalam koordinat logis (untuk menghindari tumpang-tindih UI kanvas). */
  private playerBodyRect(): { x0: number; y0: number; x1: number; y1: number } {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const drawX = this.player.x * tileSize + (tileSize - 68) / 2;
    const drawY = gridOffsetY + this.player.y * tileSize + tileSize - 68 + 3;
    return { x0: drawX + 14, y0: drawY + 4, x1: drawX + 54, y1: drawY + 64 };
  }

  /**
   * Bila pemain berdiri di belakang (utara) objek, petunjuk [E] dipindah ke samping kepala pemain
   * supaya tidak menimpa wajah karakter.
   */
  private resolveKeyPromptAnchor(): { x: number; y: number } | null {
    const near = this.nearbyInteractable;
    if (!near) return null;
    if (this.player.y + 0.5 >= near.tileBounds.row) return null;
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const drawY = gridOffsetY + this.player.y * tileSize + tileSize - 68 + 3;
    this.promptAnchorScratch.x = Math.round(this.player.x * tileSize + tileSize / 2 + 30);
    this.promptAnchorScratch.y = Math.round(drawY + 16);
    return this.promptAnchorScratch;
  }

  /** Panah piksel memantul + teks singkat di atas plakat stasiun tujuan (bantuan mode Mudah). */
  private gambarPanahBantuan(
    ctx: CanvasRenderingContext2D,
    cx: number,
    atasPlakatY: number,
    teks: string,
  ): void {
    const { panahJarakPx, panahPantulPx, panahSiklusPerDetik } = BANTUAN_MUDAH_BALANCE;
    const pantul = this.hintSystem.isReducedMotion()
      ? 0
      : Math.round(
          panahPantulPx *
            (0.5 + 0.5 * Math.sin(2 * Math.PI * panahSiklusPerDetik * this.worldAnimSeconds)),
        );
    const ujungY = Math.round(atasPlakatY - panahJarakPx - pantul);
    const x = Math.round(cx);
    ctx.fillStyle = "#121526";
    ctx.fillRect(x - 6, ujungY - 9, 13, 5);
    ctx.fillRect(x - 4, ujungY - 4, 9, 2);
    ctx.fillRect(x - 2, ujungY - 2, 5, 2);
    ctx.fillStyle = "#F4C76B";
    ctx.fillRect(x - 5, ujungY - 8, 11, 3);
    ctx.fillRect(x - 3, ujungY - 5, 7, 2);
    ctx.fillRect(x - 1, ujungY - 3, 3, 2);
    const lebar = Math.ceil(ctx.measureText(teks).width + 10);
    const ty = ujungY - 22;
    ctx.fillStyle = "#121526";
    ctx.fillRect(Math.round(x - lebar / 2), ty, lebar, 13);
    ctx.fillStyle = "#F4C76B";
    ctx.fillText(teks, x, ty + 7);
  }

  private renderStationLabels(ctx: CanvasRenderingContext2D): void {
    const { tileSize, gridOffsetY } = CANVAS_BALANCE;
    const dict = ambilTeks(this.locale);
    const showObjectivePlaque = this.petunjukTujuanTampil();
    const bantuan = this.bantuanSetengahWaktuAktif();
    const teksPanah = this.roleController.getCarriedItemBadge()
      ? dict.gameplay.bantuanAntarKeSini
      : dict.gameplay.bantuanAmbilDiSini;
    const highlighted = new Set(this.targetSaatIni());
    const body = this.playerBodyRect();

    ctx.save();
    ctx.font = fontKanvas(12);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    this.plakatTerpasang.length = 0;

    for (const st of this.layout.stations) {
      const text = dict.stations[st.labelKey];
      const cx = (st.col + st.widthTiles / 2) * tileSize;
      const cy = gridOffsetY + st.row * tileSize - 10;
      const metrics = ctx.measureText(text);
      const pillW = Math.ceil(metrics.width + 14);
      const pillH = 17;
      const px = Math.round(cx - pillW / 2);
      let py = Math.round(cy - pillH / 2);
      // Plakat yang bertumpuk dengan plakat lain digeser ke atas supaya tidak saling menimpa
      for (let coba = 0; coba < 3; coba += 1) {
        let tabrak = false;
        for (let i = 0; i < this.plakatTerpasang.length; i += 4) {
          const ox = this.plakatTerpasang[i] ?? 0;
          const oy = this.plakatTerpasang[i + 1] ?? 0;
          const ow = this.plakatTerpasang[i + 2] ?? 0;
          const oh = this.plakatTerpasang[i + 3] ?? 0;
          if (px < ox + ow + 2 && px + pillW + 2 > ox && py < oy + oh && py + pillH > oy) {
            tabrak = true;
            break;
          }
        }
        if (!tabrak) break;
        py -= pillH + 2;
      }
      this.plakatTerpasang.push(px, py, pillW, pillH);
      const isTarget = showObjectivePlaque && highlighted.has(st.id);
      // Plakat memudar saat menimpa karakter (pemain atau staf yang berdiri di belakang loket)
      const overlapsPlayer =
        px < body.x1 && px + pillW > body.x0 && py < body.y1 && py + pillH > body.y0;
      let overlapsStaff = false;
      for (const sv of this.stafDigambar()) {
        if (sv.assetId === "npc-drive-thru-car") continue;
        const sx0 = sv.col * tileSize + (tileSize - 68) / 2 + 14;
        const sy0 = gridOffsetY + sv.row * tileSize + tileSize - 68 + 7;
        if (px < sx0 + 40 && px + pillW > sx0 && py < sy0 + 60 && py + pillH > sy0) {
          overlapsStaff = true;
          break;
        }
      }
      ctx.globalAlpha = overlapsPlayer || overlapsStaff ? 0.28 : 1;

      ctx.fillStyle = isTarget ? "#121526" : "#214056";
      ctx.fillRect(px, py, pillW, pillH);
      ctx.strokeStyle = isTarget ? "#E4B03E" : st.accentHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, pillW - 2, pillH - 2);
      ctx.fillStyle = isTarget ? "#F4C76B" : "#F2F4F7";
      ctx.fillText(text, cx, cy + 0.5);
      if (isTarget && bantuan) this.gambarPanahBantuan(ctx, cx, py, teksPanah);
    }

    ctx.restore();
  }
}
