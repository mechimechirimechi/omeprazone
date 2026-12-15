import type { FacingDirection } from "./assets";
import type { BadgeId } from "./badges";
import type {
  DifficultyId,
  ChibiCharacterId,
  RoleId,
  ShiftLengthId,
  StaffCharacterId,
} from "./balance";
import type { DrugEntry } from "./drugs";
import type { EkspresiPotret, PotretTamuId } from "./potret";
import type { RandomGameEvent } from "./events";
import type { RingkasanRacik } from "./racik";
import type { BentukSediaan } from "./recipes";
import type { GridPoint } from "./pathfinding";
import type { PaketDibawa, StationLabelKey, TitikKerjaStaf, TumpukanPaket, WaitingSeat } from "./roles/types";
import type { ScoreBreakdown } from "./scoring";
import type { NamaEventTutorial } from "./tutorial";
import type { EarlyGameOverReason, ShiftStats } from "./stats";

export type PatientPhase =
  | "arriving"
  | "toSeat"
  | "sitting"
  | "seated"
  | "standing"
  | "toCounter"
  | "served"
  | "leaving";

export type SeatedActionKind =
  | "half_sit"
  | "idle"
  | "turn_left"
  | "turn_right"
  | "phone"
  | "fidget";

export interface QueuedVisualNpc {
  id: string;
  /** Pasien atau staf bernama (mis. kurir Ezra yang datang ke dock Gudang). */
  patientId: ChibiCharacterId;
  x: number;
  y: number;
  facing: FacingDirection;
  moving: boolean;
  animTime: number;
  patienceRatio: number; // 0..1 (1 = penuh, < 0 tidak tampil bar)
  overheadBadge: string | null;
  overheadColorHex: string;
  phase?: PatientPhase;
  seatRow?: number;
  seatedPose?: SeatedActionKind;
  /** Paket di tangan (kurir), termasuk animasi mengambil/menaruhnya (D-42). */
  paket?: PaketDibawa;
}

export interface ShelfOptionView {
  drug: DrugEntry;
  disabled: boolean;
}

export interface CounselingOptionView {
  index: number;
  text: string;
}

export interface GudangBatchOptionView {
  id: string;
  batchCode: string;
  expiryLabel: string;
  isExpired: boolean;
  isEarliestValidFefo: boolean;
  disabled: boolean;
}

export type OnboardingIconId =
  | "tenaga"
  | "stamina"
  | "moral"
  | "uang"
  | "kacau"
  | "clock"
  | "rx"
  | "pill"
  | "cold"
  | "trolley"
  | "box"
  | "ppe"
  | "coffee"
  | "meal"
  | "star-full"
  | "star-empty"
  | "trophy"
  | "medal"
  | "book"
  | "gear"
  | "play"
  | "pause"
  | "close"
  | "arrow-left"
  | "arrow-right"
  | "check"
  | "alert"
  | "phone"
  | "car"
  | "rotate"
  | "lock"
  | "sound";

export interface OnboardingVisualStep {
  icon: OnboardingIconId;
  label: string;
}

export interface TupoksiHudItem {
  id: string;
  icon: OnboardingIconId;
  label: string;
  done: boolean;
}

export interface OnboardingRoleContext {
  stage: string;
  hasOrder: boolean;
  requiresColdChain?: boolean;
  isCompounding?: boolean;
  isWholesaleCompounding?: boolean;
  isStatOrder?: boolean;
  channel?: "drive_thru" | "mail_rx" | null;
  loket2Active?: boolean;
  ppeReady?: boolean;
}

export type ActiveGameplayModal =
  | { kind: "none" }
  | {
      kind: "prescription";
      ticketCode: string;
      patientName: string;
      drug: DrugEntry;
      queueCount: number;
      /** Diisi bila resep ini racikan: obat diganti sediaan yang harus dibuat di Lab Racik. */
      racikan?: { resepId: string; nama: string; bentuk: BentukSediaan } | null;
    }
  | {
      kind: "shelf";
      ticketCode: string;
      requesterLabel: string;
      targetDrug: DrugEntry;
      isColdChainStation: boolean;
      options: readonly ShelfOptionView[];
      errorBanner: string | null;
      /** Hanya diisi di mode tutorial: kotak obat yang benar disorot. Tidak pernah di permainan biasa. */
      tutorialHighlightDrugId?: string | null;
    }
  | {
      kind: "counseling";
      ticketCode: string;
      patientName: string;
      drug: DrugEntry;
      question: string;
      options: readonly CounselingOptionView[];
      remainingSeconds: number;
      totalSeconds: number;
    }
  | {
      kind: "pantry";
      cooldownRemainingSeconds: number;
    }
  | {
      kind: "random_event";
      event: RandomGameEvent;
      /** Pembicara cutscene (potret setengah badan) & namanya. */
      speakerId: ChibiCharacterId | PotretTamuId;
      speakerName: string;
      /** Ekspresi potret pembicara (wajah kesal hanya bila potretnya punya varian ekspresi). */
      speakerEkspresi: EkspresiPotret;
      /** Cara staf menghubungi karakter (datang, titip pesan lewat rekan, atau telepon); null bila langsung. */
      keterangan: string | null;
      remainingSeconds: number;
      totalSeconds: number;
      /** Cutscene pengenalan fitur (waktu shift & kesabaran dibekukan, tanpa timer merah). */
      isOnboardingCutscene?: boolean;
      /** Alur ikon visual ringkas (icon-first, 1–3 kata per langkah). */
      visualSteps?: readonly OnboardingVisualStep[];
      /** Menampilkan tombol Lewati Panduan (Skip Cutscene). */
      canSkipAll?: boolean;
      /** Info urutan slide prolog (mis. "1/2"). */
      cutsceneStepInfo?: string | null;
    }
  | {
      kind: "gudang_fefo";
      orderCode: string;
      unitName: string;
      drug: DrugEntry;
      batches: readonly GudangBatchOptionView[];
      errorBanner: string | null;
    }
  | {
      kind: "rawat_inap_order";
      orderCode: string;
      wardName: string;
      isStatOrder: boolean;
      drug: DrugEntry;
      requiredDoses24h: number;
    }
  | {
      kind: "vas_verify";
      orderCode: string;
      channel: "drive_thru" | "mail_rx";
      patientName: string;
      claimedSpeakerText: string;
      identityMatches: boolean;
      drug: DrugEntry;
      errorBanner: string | null;
    }
  | {
      kind: "packing_count";
      orderCode: string;
      drug: DrugEntry;
      targetCount: number;
      currentCount: number;
      errorBanner: string | null;
    }
  | {
      kind: "lab_racik";
      kode: string;
      resepId: string;
      pemesan: string;
      /** Kelipatan batch (1 = biasa, 2–3 = grosir). */
      kali: number;
      /** Bertambah tiap kali lab dibuka; dipakai UI untuk me-reset mini-game. */
      sesi: number;
      resepTerbuka: readonly string[];
    }
  | {
      kind: "buku_resep";
      mode: "saku" | "lengkap";
      resepTerbuka: readonly string[];
      /** Resep pesanan racikan yang sedang dikerjakan (untuk dibuka pertama), bila ada. */
      resepAktif: string | null;
    };

export type GameplayModalAction =
  | { type: "close_modal" }
  | { type: "accept_rx" }
  | { type: "pick_shelf_drug"; drugId: string }
  | { type: "answer_counseling"; optionIndex: number }
  | { type: "choose_pantry"; mode: "quickDrink" | "fullMeal" }
  | { type: "choose_random_event"; choiceId: string }
  | { type: "pick_fefo_batch"; batchId: string }
  | { type: "accept_inpatient_order" }
  | {
      type: "resolve_vas_check";
      decision: "approve_handover" | "flag_issue";
    }
  | { type: "adjust_packing_count"; delta: number }
  | { type: "submit_packing_pouch" }
  | { type: "selesai_racik"; ringkasan: RingkasanRacik }
  | { type: "tinggalkan_racik" }
  | { type: "buka_buku_resep" }
  | { type: "skip_all_onboarding" }
  | { type: "replay_onboarding"; id?: string };

/** Pesanan racikan yang sedang menunggu dibuat di Lab Racik. */
export interface PermintaanRacik {
  kode: string;
  resepId: string;
  pemesan: string;
  /** Kelipatan batch racikan grosir (Ruang Packing); tidak ada = 1. */
  kali?: number;
}

export interface ActiveOrderHudChip {
  code: string;
  title: string;
  subtitle: string;
  accentHex: string;
}

export interface ShiftRecapData {
  role: RoleId;
  difficulty: DifficultyId;
  shiftLength: ShiftLengthId;
  endedAtClockMinutes: number;
  earlyGameOverReason: EarlyGameOverReason | null;
  served: number;
  mistakes: number;
  correctAnswers: number;
  totalQuestions: number;
  lasaTrapsHit: number;
  walkouts: number;
  finalStats: ShiftStats;
  scoreBreakdown: ScoreBreakdown;
  newlyUnlockedBadges: readonly BadgeId[];
  isNewPersonalBest: boolean;
  /** Log aksi untuk validasi skor di server: detik bermain & waktu tiap layanan/kesalahan (D-35). */
  logAksi: {
    detikMain: number;
    waktuLayani: readonly number[];
    waktuSalah: readonly number[];
  };
}

export interface RoleControllerCallbacks {
  applyStats: (delta: Partial<ShiftStats>) => void;
  showToast: (message: string) => void;
  recordServed: () => void;
  recordMistake: (isLasaTrap?: boolean) => void;
  recordWalkout: () => void;
  recordCounselingResult: (correct: boolean) => void;
  requestHudSync: () => void;
  /** Event engine untuk mesin langkah tutorial (diabaikan di permainan biasa). */
  emitTutorialEvent?: (nama: NamaEventTutorial, target?: string) => void;
}

export interface RoleSessionController {
  update(
    dt: number,
    walkable: readonly (readonly boolean[])[],
    callbacks: RoleControllerCallbacks,
    seats?: WaitingSeat[],
  ): void;
  onStationInteract(
    stationId: string,
    stationLabelKey: StationLabelKey,
    callbacks: RoleControllerCallbacks,
  ): void;
  onNpcClicked(
    col: number,
    row: number,
  ): { stationId: string; interactTile: GridPoint } | null;
  handleModalAction(
    action: GameplayModalAction,
    callbacks: RoleControllerCallbacks,
  ): void;
  getCurrentTaskText(): string;
  getActiveModal(): ActiveGameplayModal;
  getActiveOrderChip(): ActiveOrderHudChip | null;
  getQueuedCount(): number;
  getHighlightedStationIds(): readonly string[];
  getCarriedItemBadge(): { label: string; colorHex: string } | null;
  getVisualNpcs(): readonly QueuedVisualNpc[];
  /** Opsional: mode tutorial (saat ini hanya Kasir). */
  configureTutorial?(config: { drugId: string }): void;
  tutorialSpawnPatient?(): void;
  /** Opsional: peran meminta telepon berdering (mis. order telepon Rawat Inap). */
  isPhoneCallPending?(): boolean;
  /** Opsional: telepon peran tidak diangkat sampai batas waktu. */
  onPhoneCallMissed?(callbacks: RoleControllerCallbacks): void;
  /** Opsional (Kasir & Packing): pesanan racikan yang menunggu dibuat di Lab Racik. */
  getPermintaanRacik?(): PermintaanRacik | null;
  /** Opsional: racikan selesai di Lab Racik dan dibawa pemain. */
  onRacikSelesai?(
    hasil: { kode: string; resepId: string; bintang: 1 | 2 | 3 },
    callbacks: RoleControllerCallbacks,
  ): void;
  /**
   * Opsional (Kasir): antrean ramai sehingga rekan apoteker perlu membuka loket di sebelah
   * (`titik` = tempat rekan berdiri melayani, koordinat ruangan). null bila tidak perlu.
   */
  getBantuanLoket?(): { tokoh: StaffCharacterId; titik: TitikKerjaStaf } | null;
  /** Opsional (Kasir): engine memberi tahu apakah rekan sudah berdiri di loket bantuan. */
  setPembantuLoketSiap?(siap: boolean): void;
  /** Paket yang terlihat di permukaan ruangan ini (mis. kiriman kurir di RECEIVING DOCK). */
  getTumpukanPaket?(): readonly TumpukanPaket[];
  /** Konteks tahap aktif peran untuk pemicu cutscene pengenalan fitur kontekstual & daftar tupoksi. */
  getOnboardingContext?(): OnboardingRoleContext;
  /**
   * Opsional (Gudang): kiriman diantar kurir yang benar-benar berjalan dari ruangan lain lewat pintu
   * (peta gabungan). Setelah diaktifkan, ruangan ini tidak lagi memunculkan kurirnya sendiri.
   */
  aktifkanKurirLintasRuang?(): void;
  /** Kebutuhan kiriman saat ini, atau null bila kurir lintas ruang tidak aktif. */
  getKirimanLintasRuang?(): KirimanLintasRuang | null;
  /** Kurir selesai menaruh satu paket kiriman di permukaan tujuan. */
  terimaKirimanLintasRuang?(): void;
  /**
   * Opsional (Kasir, peta gabungan): pasien datang dari luar gedung lewat pintu luar lalu masuk ke
   * ruang tunggu, dan pulang lewat jalan yang sama. `buatRute` memberi rute dari titik muncul di luar
   * gedung ke `tujuan` (koordinat ruangan aktif), atau kosong bila tak terjangkau.
   */
  aturRuteLuarGedung?(buatRute: BuatRuteLuarGedung): void;
}

/** Rute dari luar gedung ke `tujuan`; `hindari` ikut diblokir (koordinat ruangan aktif). */
export type BuatRuteLuarGedung = (
  tujuan: GridPoint,
  hindari?: readonly GridPoint[],
) => GridPoint[];

/** Permintaan antar barang ke ruangan aktif (koordinat ruangan aktif). */
export interface KirimanLintasRuang {
  /** Masih perlu paket tambahan diantar. */
  butuh: boolean;
  /** Tempat kurir berdiri saat menaruh paket, menghadap permukaannya. */
  titikTaruh: TitikKerjaStaf;
  /** Permukaan tempat paket ditaruh. */
  permukaan: GridPoint;
}
