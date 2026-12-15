import type { FacingDirection } from "@/lib/game/assets";
import {
  CANVAS_BALANCE,
  type DifficultyId,
  KASIR_BALANCE,
  LAB_BALANCE,
  MOVEMENT_BALANCE,
  PATIENT_CHARACTER_IDS,
  type PatientCharacterId,
  SEAT_ANIM_BALANCE,
} from "@/lib/game/balance";
import {
  buildShelfSelectionPool,
  type DrugEntry,
  DRUGS,
} from "@/lib/game/drugs";
import type {
  ActiveGameplayModal,
  ActiveOrderHudChip,
  BuatRuteLuarGedung,
  CounselingOptionView,
  GameplayModalAction,
  PatientPhase,
  PermintaanRacik,
  QueuedVisualNpc,
  RoleControllerCallbacks,
  RoleSessionController,
  SeatedActionKind,
  ShelfOptionView,
} from "@/lib/game/gameplay-types";
import { e2ePaksaRacikan } from "@/lib/game/e2e";
import { findPathAStar, type GridPoint } from "@/lib/game/pathfinding";
import { ambilResep, pilihResepAcak } from "@/lib/game/recipes";
import { formatTemplate, getDictionary } from "@/lib/i18n";
import {
  buildWalkableForActor,
  type RoleRoomLayout,
  type StationLabelKey,
  type TitikKerjaStaf,
  type WaitingSeat,
} from "./types";

export const KASIR_ROOM_LAYOUT: RoleRoomLayout = {
  role: "kasir",
  spawn: { col: 10, row: 4 },
  defaultFloor: "mint",
  wallStyle: "hospitalMint",
  zones: [
    { col: 1, row: 2, widthTiles: 4, heightTiles: 3, theme: "wood" },
    { col: 1, row: 7, widthTiles: 18, heightTiles: 3, theme: "cream" },
  ],
  stations: [
    {
      id: "pantry",
      labelKey: "pantry",
      kind: "pantry",
      col: 1,
      row: 2,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 2, row: 3 },
      solid: true,
      accentHex: "#B68952",
    },
    {
      id: "shelf",
      labelKey: "shelf",
      kind: "shelf",
      col: 6,
      row: 2,
      widthTiles: 7,
      heightTiles: 1,
      interactTile: { col: 9, row: 3 },
      solid: true,
      accentHex: "#3A5BA0",
    },
    {
      id: "fridge",
      labelKey: "fridge",
      kind: "fridge",
      col: 15,
      row: 2,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 16, row: 3 },
      solid: true,
      accentHex: "#325D79",
    },
    {
      id: "phone",
      labelKey: "phone",
      kind: "phone",
      col: 5,
      row: 4,
      widthTiles: 2,
      heightTiles: 1,
      interactTile: { col: 6, row: 5 },
      solid: true,
      accentHex: "#E4B03E",
    },
    {
      id: "screening",
      labelKey: "screening",
      kind: "desk",
      col: 3,
      row: 6,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 4, row: 5 },
      solid: true,
      accentHex: "#325D79",
    },
    {
      id: "counter1",
      labelKey: "counter1",
      kind: "counter",
      col: 8,
      row: 6,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 10, row: 5 },
      solid: true,
      accentHex: "#5BB393",
    },
    {
      id: "counter2",
      labelKey: "counter2",
      kind: "counter",
      col: 14,
      row: 6,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 16, row: 5 },
      solid: true,
      accentHex: "#325D79",
    },
    {
      id: "labRacik",
      labelKey: "labRacik",
      kind: "lab",
      col: 13,
      row: 2,
      widthTiles: 2,
      heightTiles: 1,
      interactTile: { col: 14, row: 3 },
      solid: true,
      accentHex: "#7A5BA0",
    },
    {
      id: "perpustakaan",
      labelKey: "perpustakaan",
      kind: "library",
      col: 4,
      row: 2,
      widthTiles: 1,
      heightTiles: 1,
      interactTile: { col: 4, row: 3 },
      solid: true,
      accentHex: "#8A5A3C",
    },
  ],
  props: [
    {
      id: "staff-chair-1",
      sprite: "chairSwivelBlack",
      col: 4,
      row: 5,
      widthTiles: 0.75,
      heightTiles: 0.75,
      solid: false,
      offsetY: 8,
    },
    {
      id: "pantry-chair-1",
      sprite: "chairWoodRound",
      col: 1,
      row: 3,
      widthTiles: 0.75,
      heightTiles: 1.05,
      solid: false,
      offsetY: -4,
    },
    {
      id: "pantry-chair-2",
      sprite: "chairWoodStool",
      col: 3,
      row: 3,
      widthTiles: 0.75,
      heightTiles: 1.05,
      solid: false,
      offsetY: -4,
    },
    {
      id: "wait-arm-blue",
      sprite: "armchairBlueLeft",
      col: 17,
      row: 8,
      widthTiles: 0.9,
      heightTiles: 0.9,
      solid: true,
      offsetY: 4,
    },
    {
      id: "wait-wheelchair",
      sprite: "wheelchairHospital",
      col: 2,
      row: 9,
      widthTiles: 0.9,
      heightTiles: 0.9,
      solid: true,
      offsetY: 2,
    },
    {
      id: "plant-1",
      sprite: "plantTall",
      col: 7,
      row: 6,
      widthTiles: 0.85,
      heightTiles: 0.9,
      solid: true,
      offsetY: 2,
    },
    {
      id: "plant-2",
      sprite: "plantBonsai",
      col: 13,
      row: 6,
      widthTiles: 0.85,
      heightTiles: 0.9,
      solid: true,
      offsetY: 2,
    },
    {
      id: "plant-3",
      sprite: "plantFlowers",
      col: 18,
      row: 6,
      widthTiles: 0.75,
      heightTiles: 0.8,
      solid: true,
      offsetY: 6,
    },
  ],
  seats: [
    {
      id: "kasir-seat-1",
      tile: { col: 7, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 7, row: 7 },
      style: "hospitalBenchRed",
      benchPart: "rightHalf",
    },
    {
      id: "kasir-seat-2",
      tile: { col: 6, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 6, row: 7 },
      style: "hospitalBenchRed",
      benchPart: "leftHalf",
    },
    {
      id: "kasir-seat-3",
      tile: { col: 12, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 12, row: 7 },
      style: "hospitalBenchBlue",
      benchPart: "leftHalf",
    },
    {
      id: "kasir-seat-4",
      tile: { col: 13, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 13, row: 7 },
      style: "hospitalBenchBlue",
      benchPart: "rightHalf",
    },
    {
      id: "kasir-seat-5",
      tile: { col: 4, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 4, row: 7 },
      style: "clinicTeal",
      benchPart: "single",
    },
    {
      id: "kasir-seat-6",
      tile: { col: 15, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 15, row: 7 },
      style: "woodGrey",
      benchPart: "single",
    },
    {
      id: "kasir-seat-7",
      tile: { col: 3, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 3, row: 7 },
      style: "woodOak",
      benchPart: "single",
    },
  ],
  // Pasien latar koridor selatan (berjalan di selatan baris kursi 8 sehingga menguji urutan-Y sandaran)
  patients: [
    {
      id: "ambient-haru",
      patientId: "haru",
      spawn: { col: 16, row: 9 },
      waypoints: [
        { col: 16, row: 9 },
        { col: 12, row: 9 },
      ],
      defaultFacing: "up",
      idlePose: "phone",
    },
    {
      id: "ambient-miko",
      patientId: "miko",
      spawn: { col: 4, row: 9 },
      waypoints: [
        { col: 4, row: 9 },
        { col: 7, row: 9 },
      ],
      defaultFacing: "up",
      idlePose: "idle",
    },
  ],
  // Doc Towa — rekan kerja apoteker yang berjaga di belakang loket DISPENSING 2
  staffAndVehicles: [
    { id: "towa", assetId: "npc-towa", col: 18, row: 5, facingRow: 0 },
  ],
  rutinitasStaf: {
    // Doc Towa: melayani pasien di loket 2, mengambil obat dingin dan stok rak
    towa: [
      { col: 17, row: 5, hadap: 0, aktivitas: "melayani", sibuk: true },
      { col: 17, row: 3, hadap: 3, aktivitas: "stok", sibuk: false },
      { col: 12, row: 3, hadap: 3, aktivitas: "stok", sibuk: false },
    ],
  },
};

const COUNTER_FRONT_SLOT: GridPoint = { col: 10, row: 7 };
const OVERFLOW_STANDING_SLOTS: readonly GridPoint[] = [
  { col: 11, row: 7 },
  { col: 8, row: 7 },
  { col: 14, row: 7 },
  { col: 16, row: 7 },
];

/** Loket DISPENSING 2: tempat pasien berdiri dan tempat Doc Towa melayani saat antrean ramai (D-41). */
const COUNTER2_FRONT_SLOT: GridPoint = { col: 15, row: 7 };
export const TITIK_LOKET2_STAF: TitikKerjaStaf = {
  col: 15,
  row: 5,
  hadap: 0,
  aktivitas: "melayani",
  sibuk: true,
};

const ENTRANCE_TILE: GridPoint = { col: 9, row: 9 };
const EXIT_TILE: GridPoint = { col: 10, row: 9 };
/**
 * Di peta gabungan pasien datang dari luar gedung (pintu luar Unit VAS) dan masuk ke ruang tunggu
 * lewat pintu bawah ke Unit VAS (kolom 12–13). Tile tepat di dalam pintu itu: tempat tiba & pulang.
 */
const UBIN_PINTU_DALAM: GridPoint = { col: 12, row: 9 };
const UBIN_PINTU_DALAM_2: GridPoint = { col: 13, row: 9 };
const COUNTER_INTERACT_TILE: GridPoint = { col: 10, row: 5 };
const MIN_SEATED_BEFORE_CALL_SECONDS = 1.1;
const RANDOM_SEATED_ACTIONS: readonly SeatedActionKind[] = [
  "phone",
  "turn_left",
  "turn_right",
];

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

interface KasirPatientOrder {
  id: string;
  ticketCode: string;
  patientName: string;
  spriteId: PatientCharacterId;
  drug: DrugEntry;
  patienceRemaining: number;
  patienceMax: number;
  x: number;
  y: number;
  facing: FacingDirection;
  moving: boolean;
  path: GridPoint[];
  targetSlot: GridPoint;
  animTime: number;
  phase: PatientPhase;
  seatId: string | null;
  seatTileRow: number | null;
  seatFacing: FacingDirection;
  approachTile: GridPoint | null;
  seatAnchorPos: { x: number; y: number } | null;
  transitionFrom: { x: number; y: number };
  transitionTo: { x: number; y: number };
  transitionProgress: number;
  seatedDuration: number;
  seatedPose: SeatedActionKind | undefined;
  nextRandomActionTimer: number;
  activeRandomActionRemaining: number;
  postStandDestination: "counter" | "exit";
  /** Id resep bila pesanan ini racikan (dibuat di Lab Racik), selain itu null. */
  racikanId: string | null;
  /** Id order pasangan bila pasien datang berpasangan (Riel & Rein), selain itu null. */
  partnerOrderId: string | null;
  /** Menunggu pasangan selesai di loket sebelum keluar pintu berdampingan. */
  waitingForPartnerExit?: boolean;
  /** Baru selesai dari loket obat dan sedang berjalan menghampiri pasangan kembali. */
  returningFromCounter?: boolean;
  /** Titik pintu keluar khusus agar pasangan berjalan keluar berdampingan. */
  exitTargetTile?: GridPoint;
  /** Sedang berjalan dari luar gedung ke ruang tunggu (kesabaran belum berkurang). */
  masukGedung?: boolean;
  /** Sedang berjalan keluar gedung lewat pintu luar; hilang setelah rutenya habis. */
  keluarGedung?: boolean;
  /** Rute luar gedung saat datang (untuk berbalik bila sudah dilayani sebelum sampai). */
  ruteDatang?: readonly GridPoint[];
}

const PAIR_OVERFLOW_STANDING_PAIRS: readonly (readonly [GridPoint, GridPoint])[] = [
  [
    { col: 8, row: 7 },
    { col: 9, row: 7 },
  ],
  [
    { col: 11, row: 7 },
    { col: 12, row: 7 },
  ],
];
const PAIR_REJOIN_WAIT_TILE: GridPoint = { col: 9, row: 8 };

function isPairedPatientSprite(id: PatientCharacterId): boolean {
  return (KASIR_BALANCE.pasanganPasien.anggota as readonly string[]).includes(
    id,
  );
}

type KasirWorkflowStage =
  | "waiting_rx"
  | "picking_drug"
  | "delivering_drug"
  | "counseling"
  | "compounding"
  | "delivering_compound";

export class KasirRoleController implements RoleSessionController {
  private difficulty: DifficultyId;
  private queue: KasirPatientOrder[] = [];
  private departingNpcs: KasirPatientOrder[] = [];
  private nextTicketNumber = 101;
  private spawnTimerSeconds: number = KASIR_BALANCE.initialSpawnDelaySeconds;
  private spawnedTotal = 0;
  private spriteCycleIdx = 0;

  private lastWalkable: readonly (readonly boolean[])[] | null = null;
  private lastSeats: WaitingSeat[] = [];

  private stage: KasirWorkflowStage = "waiting_rx";
  private detikBerjalan = 0;
  /** Bintang racikan yang sedang dibawa pemain (tahap delivering_compound). */
  private racikanBintang: 1 | 2 | 3 | null = null;
  private activePatientId: string | null = null;
  private carriedDrug: DrugEntry | null = null;

  private shelfOptions: ShelfOptionView[] = [];
  private shelfErrorBanner: string | null = null;

  private counselingOptions: CounselingOptionView[] = [];
  private counselingCorrectIdx = 0;
  private counselingRemainingSeconds = 0;
  private counselingTotalSeconds = 0;

  private modalKind: "none" | "prescription" | "shelf" | "counseling" = "none";

  // Mode tutorial: tanpa spawn otomatis, kesabaran & timer counseling beku, salah obat tanpa penalti
  private tutorialMode = false;
  private tutorialDrugId: string | null = null;
  private tutorialSpawnPending = false;

  // Loket 2 dibuka rekan apoteker saat antrean ramai (D-41)
  private pembantuLoketSiap = false;
  private pasienLoket2: KasirPatientOrder | null = null;
  private sisaLayanLoket2 = 0;
  private loket2Dibuka = false;

  /**
   * Rute dari luar gedung ke ruang tunggu (peta gabungan). `solo` dipakai pasien sendiri & Riel,
   * `rein` berjalan satu tile di belakang Riel. null = pasien muncul di ruang tunggu (tutorial).
   */
  private ruteLuar: { solo: readonly GridPoint[]; rein: readonly GridPoint[] } | null = null;

  constructor(difficulty: DifficultyId) {
    this.difficulty = difficulty;
  }

  public configureTutorial(config: { drugId: string }): void {
    this.tutorialMode = true;
    this.tutorialDrugId = config.drugId;
  }

  public aturRuteLuarGedung(buatRute: BuatRuteLuarGedung): void {
    const solo = buatRute(UBIN_PINTU_DALAM);
    const rein = buatRute(UBIN_PINTU_DALAM_2, [UBIN_PINTU_DALAM]);
    const awalRein = rein[0];
    if (solo.length < 2 || rein.length < 2 || !awalRein) {
      this.ruteLuar = null;
      return;
    }
    this.ruteLuar = {
      solo,
      rein: [{ col: awalRein.col, row: awalRein.row + 1 }, ...rein],
    };
  }

  /** Tile tiba di ruang tunggu (Riel & pasien sendiri). */
  private get ubinTiba(): GridPoint {
    return this.ruteLuar ? UBIN_PINTU_DALAM : ENTRANCE_TILE;
  }

  /** Tile tiba di ruang tunggu untuk Rein (di samping Riel). */
  private get ubinTibaRein(): GridPoint {
    return this.ruteLuar ? UBIN_PINTU_DALAM_2 : EXIT_TILE;
  }

  /** Tile pulang pasien sendiri. */
  private get ubinPulang(): GridPoint {
    return this.ruteLuar ? UBIN_PINTU_DALAM : EXIT_TILE;
  }

  public tutorialSpawnPatient(): void {
    if (!this.tutorialMode) return;
    this.tutorialSpawnPending = true;
  }

  public update(
    dt: number,
    walkable: readonly (readonly boolean[])[],
    callbacks: RoleControllerCallbacks,
    seats: WaitingSeat[] = [],
  ): void {
    this.lastWalkable = walkable;
    this.lastSeats = seats;
    this.detikBerjalan += dt;

    // 1. Spawn pasien baru ke ruang tunggu (tutorial: hanya saat diminta langkah tutorial)
    if (this.tutorialMode) {
      if (this.tutorialSpawnPending) {
        this.tutorialSpawnPending = false;
        this.spawnPatient(walkable, seats);
        callbacks.requestHudSync();
      }
    } else if (this.queue.length < KASIR_BALANCE.maxQueueSize) {
      this.spawnTimerSeconds -= dt;
      if (this.spawnTimerSeconds <= 0) {
        const spawnedCount = this.spawnPatient(walkable, seats);
        if (spawnedCount > 0) {
          const wasFirstBatch = this.spawnedTotal === 0;
          this.spawnedTotal += spawnedCount;
          this.spawnTimerSeconds = wasFirstBatch
            ? KASIR_BALANCE.secondPatientSpawnDelaySeconds
            : KASIR_BALANCE.spawnIntervalSeconds[this.difficulty];
          callbacks.requestHudSync();
        } else {
          this.spawnTimerSeconds =
            KASIR_BALANCE.pasanganPasien.jedaTungguSlotUnikDetik;
        }
      }
    }

    // 2. Bila ada pasien overflow berdiri (semua kursi sempat penuh) dan kursi kosong tersedia, arahkan ke kursi
    for (let i = 1; i < this.queue.length; i += 1) {
      const pt = this.queue[i];
      if (!pt || pt.phase !== "arriving" || pt.seatId !== null || pt.masukGedung) continue;
      if (pt.partnerOrderId !== null) {
        const partner = this.queue.find(
          (other, idx) =>
            idx > 0 &&
            other.id === pt.partnerOrderId &&
            other.phase === "arriving" &&
            other.seatId === null &&
            !other.masukGedung,
        );
        if (partner) {
          const [leftPt, rightPt] =
            pt.spriteId === "riel" ? [pt, partner] : [partner, pt];
          this.tryAssignPairedSeats(leftPt, rightPt, walkable, seats);
        }
        continue;
      }
      this.tryAssignFreeSeat(pt, walkable, seats);
    }

    // 3. Panggil pasien urutan terdepan (queue[0]) dari kursi tunggu menuju loket bila loket siap
    this.maybePromoteFrontPatientToCounter(walkable, seats);

    // 4. Update mesin status 8-fase & kesabaran setiap pasien dalam antrean
    const dict = getDictionary();
    const walkoutsToProcess: KasirPatientOrder[] = [];

    for (let i = 0; i < this.queue.length; i += 1) {
      const pt = this.queue[i];
      if (!pt) continue;

      this.stepPatientStateMachine(pt, i, dt, walkable, seats);

      // Jangan kurangi kesabaran saat pasien sedang dalam sesi counseling aktif
      const isInCounseling =
        this.stage === "counseling" && this.activePatientId === pt.id;
      // Kesabaran mulai berkurang setelah pasien masuk ke ruang tunggu
      if (!isInCounseling && !this.tutorialMode && !pt.masukGedung) {
        pt.patienceRemaining = Math.max(0, pt.patienceRemaining - dt);
        if (pt.patienceRemaining <= 0) {
          walkoutsToProcess.push(pt);
        }
      }
    }

    for (const walkoutPt of walkoutsToProcess) {
      this.handlePatientWalkout(walkoutPt, walkable, seats, callbacks, dict);
    }

    // 4b. Loket 2: rekan apoteker melayani satu pasien saat antrean ramai
    this.updateLoket2(dt, walkable, seats, callbacks, dict);

    // 5. Update NPC yang sedang berdiri keluar / menunggu pasangan / berjalan keluar pintu
    const sampaiPintu = new Set<string>();
    for (const dep of [...this.departingNpcs]) {
      this.stepDepartingPatient(dep, dt, walkable, seats);
      if (
        !dep.waitingForPartnerExit &&
        dep.phase === "leaving" &&
        !dep.moving &&
        dep.path.length === 0
      ) {
        sampaiPintu.add(dep.id);
      }
    }
    // Pasangan (Riel & Rein) keluar bersamaan: yang sampai duluan menunggu di pintu sampai
    // pasangannya juga sampai, atau pasangannya sudah tidak ada di ruangan. Di peta gabungan
    // mereka lalu berjalan keluar gedung lewat pintu luar dan baru hilang setelah sampai di luar.
    if (sampaiPintu.size > 0) {
      const masihDiRuangan = (id: string) =>
        this.queue.some((q) => q.id === id) ||
        this.departingNpcs.some((d) => d.id === id && !d.keluarGedung);
      this.departingNpcs = this.departingNpcs.filter((dep) => {
        if (!sampaiPintu.has(dep.id)) return true;
        const mitra = dep.partnerOrderId;
        if (dep.keluarGedung) {
          // Menunggu pasangan di luar gedung (tak terlihat) agar keduanya hilang bersamaan
          return Boolean(
            mitra &&
              !sampaiPintu.has(mitra) &&
              this.departingNpcs.some((d) => d.id === mitra && d.keluarGedung),
          );
        }
        if (mitra && !sampaiPintu.has(mitra) && masihDiRuangan(mitra)) return true;
        return this.mulaiKeluarGedung(dep);
      });
    }

    // 6. Countdown pertanyaan Patient Counseling
    if (
      this.stage === "counseling" &&
      this.modalKind === "counseling" &&
      !this.tutorialMode
    ) {
      this.counselingRemainingSeconds = Math.max(
        0,
        this.counselingRemainingSeconds - dt,
      );
      if (this.counselingRemainingSeconds <= 0) {
        this.finishCounseling(false, true, walkable, callbacks);
      }
    }
  }

  public onStationInteract(
    stationId: string,
    _stationLabelKey: StationLabelKey,
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();

    // Loket / Meja Resep
    if (
      stationId === "counter1" ||
      stationId === "counter2" ||
      stationId === "screening"
    ) {
      const front = this.queue[0];
      if (!front) {
        callbacks.showToast(dict.gameplay.toastNoPatientYet);
        return;
      }

      // Bila pemain langsung memanggil di loket saat pasien terdepan masih duduk/menuju kursi, segera panggil ke loket
      if (
        front.phase === "seated" ||
        front.phase === "sitting" ||
        front.phase === "toSeat" ||
        front.phase === "arriving"
      ) {
        this.promotePatientToCounterNow(
          front,
          this.lastWalkable,
          this.lastSeats,
        );
      }

      if (this.stage === "waiting_rx") {
        this.activePatientId = front.id;
        this.modalKind = "prescription";
        callbacks.emitTutorialEvent?.("buka-resep", stationId);
        callbacks.requestHudSync();
        return;
      }

      if (this.stage === "picking_drug") {
        // Buka ulang kartu Rx bila pemain ingin mengecek ulang resep
        this.modalKind = "prescription";
        callbacks.requestHudSync();
        return;
      }

      if (this.stage === "delivering_drug" && this.carriedDrug) {
        this.beginCounselingForFrontPatient(front, callbacks);
        return;
      }

      if (this.stage === "compounding") {
        // Buka ulang kartu Rx racikan; pembuatan tetap di Lab Racik
        this.modalKind = "prescription";
        callbacks.showToast(
          formatTemplate(dict.lab.toastPakaiLab, { kode: front.ticketCode }),
        );
        callbacks.requestHudSync();
        return;
      }

      if (this.stage === "delivering_compound" && this.racikanBintang) {
        this.serahkanRacikan(front, this.racikanBintang, callbacks);
        return;
      }

      if (this.stage === "counseling") {
        this.modalKind = "counseling";
        callbacks.requestHudSync();
      }
      return;
    }

    // Rak Obat Suhu Ruang vs Kulkas Cold Chain 2-8°C
    if (stationId === "shelf" || stationId === "fridge") {
      const activePt = this.getActivePatient();
      if (!activePt || this.stage === "waiting_rx") {
        callbacks.showToast(dict.gameplay.toastNeedRxFirst);
        return;
      }

      if (this.stage === "compounding" || this.stage === "delivering_compound") {
        callbacks.showToast(this.getCurrentTaskText());
        return;
      }

      if (this.stage === "delivering_drug") {
        callbacks.showToast(
          formatTemplate(dict.gameplay.taskDeliverToCounter, {
            drug: activePt.drug.nameWithStrength,
            patient: activePt.patientName,
          }),
        );
        return;
      }

      if (this.stage !== "picking_drug") return;

      const isColdStation = stationId === "fridge";
      if (activePt.drug.requiresColdChain && !isColdStation) {
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastNeedColdChain, {
            drug: activePt.drug.nameWithStrength,
          }),
        );
        return;
      }
      if (!activePt.drug.requiresColdChain && isColdStation) {
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastNeedRegularShelf, {
            drug: activePt.drug.nameWithStrength,
          }),
        );
        return;
      }

      if (this.shelfOptions.length === 0) {
        const pool = buildShelfSelectionPool(
          activePt.drug.id,
          KASIR_BALANCE.shelfGridSize,
        );
        this.shelfOptions = pool.map((d) => ({ drug: d, disabled: false }));
      }
      this.shelfErrorBanner = null;
      this.modalKind = "shelf";
      callbacks.requestHudSync();
    }
  }

  public onNpcClicked(
    col: number,
    row: number,
  ): { stationId: string; interactTile: GridPoint } | null {
    const hit = this.queue.some(
      (pt) => Math.abs(pt.x - col) <= 0.65 && Math.abs(pt.y - row) <= 0.65,
    );
    if (hit) {
      return {
        stationId: "counter1",
        interactTile: COUNTER_INTERACT_TILE,
      };
    }
    return null;
  }

  public handleModalAction(
    action: GameplayModalAction,
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();

    if (action.type === "close_modal") {
      // Sesi counseling berbatas waktu tidak boleh ditutup tanpa menjawab
      if (this.modalKind === "counseling") return;
      this.modalKind = "none";
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "accept_rx") {
      const pt = this.getActivePatient();
      if (!pt) {
        this.modalKind = "none";
        return;
      }
      if (this.stage === "waiting_rx" && pt.racikanId) {
        const resep = ambilResep(pt.racikanId);
        this.stage = "compounding";
        callbacks.applyStats({
          stamina: -KASIR_BALANCE.penalties.acceptRxStaminaCost,
        });
        callbacks.showToast(
          formatTemplate(dict.lab.taskRacik, {
            nama: resep?.nama ?? pt.racikanId,
            pemesan: pt.patientName,
          }),
        );
      } else if (this.stage === "waiting_rx") {
        this.stage = "picking_drug";
        this.shelfOptions = buildShelfSelectionPool(
          pt.drug.id,
          KASIR_BALANCE.shelfGridSize,
        ).map((d) => ({ drug: d, disabled: false }));
        this.shelfErrorBanner = null;
        callbacks.applyStats({
          stamina: -KASIR_BALANCE.penalties.acceptRxStaminaCost,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastRxAccepted, {
            code: pt.ticketCode,
            drug: pt.drug.nameWithStrength,
          }),
        );
        callbacks.emitTutorialEvent?.("terima-resep");
      }
      this.modalKind = "none";
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "pick_shelf_drug") {
      const pt = this.getActivePatient();
      if (!pt || this.stage !== "picking_drug") return;

      const pickedEntry = this.shelfOptions.find(
        (opt) => opt.drug.id === action.drugId,
      );
      if (!pickedEntry || pickedEntry.disabled) return;

      if (pickedEntry.drug.id === pt.drug.id) {
        // Obat tepat!
        this.carriedDrug = pickedEntry.drug;
        this.stage = "delivering_drug";
        this.modalKind = "none";
        this.shelfErrorBanner = null;
        callbacks.applyStats({
          stamina: -KASIR_BALANCE.penalties.pickDrugStaminaCost,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastDrugPicked, {
            drug: pickedEntry.drug.nameWithStrength,
          }),
        );
        callbacks.emitTutorialEvent?.("ambil-obat", pickedEntry.drug.id);
        callbacks.requestHudSync();
        return;
      }

      // Salah ambil obat (cek apakah jebakan LASA)
      pickedEntry.disabled = true;

      // Tutorial: penjelasan ramah tanpa penalti lalu minta mengulang
      if (this.tutorialMode) {
        this.shelfErrorBanner = formatTemplate(dict.tutorial.bannerObatSalah, {
          picked: pickedEntry.drug.nameWithStrength,
          target: pt.drug.nameWithStrength,
        });
        callbacks.emitTutorialEvent?.("ambil-obat-salah", pickedEntry.drug.id);
        callbacks.requestHudSync();
        return;
      }
      const isLasaTrap = pickedEntry.drug.id === pt.drug.lookAlikeTrapId;
      callbacks.recordMistake(isLasaTrap);

      if (isLasaTrap) {
        callbacks.applyStats({
          moral: -KASIR_BALANCE.penalties.wrongLasaMoral,
          kacau: KASIR_BALANCE.penalties.wrongLasaKacau,
        });
        this.shelfErrorBanner = formatTemplate(
          dict.gameplay.toastLasaTrapError,
          {
            picked: pickedEntry.drug.nameWithStrength,
            target: pt.drug.nameWithStrength,
          },
        );
      } else {
        callbacks.applyStats({
          moral: -KASIR_BALANCE.penalties.wrongGenericMoral,
          kacau: KASIR_BALANCE.penalties.wrongGenericKacau,
        });
        this.shelfErrorBanner = formatTemplate(
          dict.gameplay.toastWrongDrugError,
          {
            picked: pickedEntry.drug.nameWithStrength,
            target: pt.drug.nameWithStrength,
          },
        );
      }
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "answer_counseling") {
      if (this.stage !== "counseling") return;
      const isCorrect = action.optionIndex === this.counselingCorrectIdx;
      this.finishCounseling(isCorrect, false, this.lastWalkable, callbacks);
    }
  }

  public getCurrentTaskText(): string {
    const dict = getDictionary();
    const front = this.queue[0];
    if (!front) {
      return dict.roles.kasir.defaultTask;
    }

    if (this.stage === "waiting_rx") {
      return formatTemplate(dict.gameplay.taskClickCounterForRx, {
        patient: front.patientName,
      });
    }

    const pt = this.getActivePatient() ?? front;
    if (this.stage === "compounding" || this.stage === "delivering_compound") {
      const nama = ambilResep(pt.racikanId ?? "")?.nama ?? dict.lab.rxRacikanLabel;
      return formatTemplate(
        this.stage === "compounding" ? dict.lab.taskRacik : dict.lab.taskSerahKasir,
        { nama, pemesan: pt.patientName },
      );
    }
    if (this.stage === "picking_drug") {
      const tpl = pt.drug.requiresColdChain
        ? dict.gameplay.taskPickDrugColdChain
        : dict.gameplay.taskPickDrugShelf;
      return formatTemplate(tpl, { drug: pt.drug.nameWithStrength });
    }

    if (this.stage === "delivering_drug") {
      return formatTemplate(dict.gameplay.taskDeliverToCounter, {
        drug: pt.drug.nameWithStrength,
        patient: pt.patientName,
      });
    }

    return formatTemplate(dict.gameplay.taskAnswerCounseling, {
      patient: pt.patientName,
    });
  }

  public getActiveModal(): ActiveGameplayModal {
    const pt = this.getActivePatient() ?? this.queue[0];
    if (!pt || this.modalKind === "none") {
      return { kind: "none" };
    }

    if (this.modalKind === "prescription") {
      return {
        kind: "prescription",
        ticketCode: pt.ticketCode,
        patientName: pt.patientName,
        drug: pt.drug,
        queueCount: this.queue.length,
        racikan: this.infoRacikan(pt),
      };
    }

    if (this.modalKind === "shelf") {
      return {
        kind: "shelf",
        ticketCode: pt.ticketCode,
        requesterLabel: pt.patientName,
        targetDrug: pt.drug,
        isColdChainStation: pt.drug.requiresColdChain,
        options: this.shelfOptions,
        errorBanner: this.shelfErrorBanner,
        tutorialHighlightDrugId: this.tutorialMode ? pt.drug.id : null,
      };
    }

    if (this.modalKind === "counseling") {
      return {
        kind: "counseling",
        ticketCode: pt.ticketCode,
        patientName: pt.patientName,
        drug: pt.drug,
        question: pt.drug.question.id,
        options: this.counselingOptions,
        remainingSeconds: Math.ceil(this.counselingRemainingSeconds),
        totalSeconds: this.counselingTotalSeconds,
      };
    }

    return { kind: "none" };
  }

  public getActiveOrderChip(): ActiveOrderHudChip | null {
    const pt = this.getActivePatient();
    if (!pt || this.stage === "waiting_rx") return null;

    const racikan = this.infoRacikan(pt);
    if (racikan) {
      return {
        code: pt.ticketCode,
        title: racikan.nama,
        subtitle: `${pt.patientName} · ${getDictionary().lab.chipRacikan}`,
        accentHex: "#7A5BA0",
      };
    }
    return {
      code: pt.ticketCode,
      title: pt.drug.nameWithStrength,
      subtitle: `${pt.patientName} · ${pt.drug.requiresColdChain ? "COLD CHAIN 2-8°C" : "DRUG SHELF"}`,
      accentHex: pt.drug.boxBandHex,
    };
  }

  public getQueuedCount(): number {
    return this.queue.length;
  }

  public getHighlightedStationIds(): readonly string[] {
    const front = this.queue[0];
    if (!front) return [];
    if (
      this.stage === "waiting_rx" ||
      this.stage === "delivering_drug" ||
      this.stage === "delivering_compound"
    ) {
      return ["counter1"];
    }
    if (this.stage === "compounding") return ["labRacik"];
    if (this.stage === "picking_drug") {
      const pt = this.getActivePatient() ?? front;
      return [pt.drug.requiresColdChain ? "fridge" : "shelf"];
    }
    return ["counter1"];
  }

  public getCarriedItemBadge(): { label: string; colorHex: string } | null {
    if (this.stage === "delivering_compound" && this.racikanBintang) {
      return {
        label: `${getDictionary().lab.badgeBawa} ${"★".repeat(this.racikanBintang)}`,
        colorHex: "#7A5BA0",
      };
    }
    if (!this.carriedDrug) return null;
    const shortLabel = this.carriedDrug.nameWithStrength.split(" ")[0] ?? "Rx";
    return {
      label: shortLabel,
      colorHex: this.carriedDrug.boxBandHex,
    };
  }

  public getVisualNpcs(): readonly QueuedVisualNpc[] {
    const list: QueuedVisualNpc[] = [];

    for (let i = 0; i < this.queue.length; i += 1) {
      const pt = this.queue[i];
      if (!pt) continue;
      const isFront = i === 0;
      let badge: string | null = null;
      let color = "#5BB393";

      if (isFront) {
        if (this.stage === "waiting_rx") {
          badge = pt.ticketCode;
          color = "#E4B03E";
        } else if (this.stage === "delivering_drug") {
          badge = "DISPENS!";
          color = "#5BB393";
        } else if (this.stage === "counseling") {
          badge = "TANYA?";
          color = "#3A5BA0";
        } else if (
          this.stage === "compounding" ||
          this.stage === "delivering_compound"
        ) {
          badge = getDictionary().lab.badgeRacik;
          color = "#7A5BA0";
        }
      }

      const onChairPhase =
        pt.phase === "sitting" ||
        pt.phase === "seated" ||
        pt.phase === "standing";

      list.push({
        id: pt.id,
        patientId: pt.spriteId,
        x: pt.x,
        y: pt.y,
        facing: pt.facing,
        moving: pt.moving,
        animTime: pt.animTime,
        patienceRatio: pt.patienceRemaining / pt.patienceMax,
        overheadBadge: badge,
        overheadColorHex: color,
        phase: pt.phase,
        seatRow:
          onChairPhase && pt.seatTileRow !== null ? pt.seatTileRow : undefined,
        seatedPose: onChairPhase ? pt.seatedPose : undefined,
      });
    }

    const p2 = this.pasienLoket2;
    if (p2) {
      const diKursi = p2.phase === "standing" || p2.phase === "sitting" || p2.phase === "seated";
      list.push({
        id: p2.id,
        patientId: p2.spriteId,
        x: p2.x,
        y: p2.y,
        facing: p2.facing,
        moving: p2.moving,
        animTime: p2.animTime,
        patienceRatio: -1,
        overheadBadge: p2.phase === "served" ? getDictionary().gameplay.badgeLoket2 : null,
        overheadColorHex: "#325D79",
        phase: p2.phase,
        seatRow: diKursi && p2.seatTileRow !== null ? p2.seatTileRow : undefined,
        seatedPose: diKursi ? p2.seatedPose : undefined,
      });
    }

    for (const dep of this.departingNpcs) {
      const onChairPhase = dep.phase === "standing" || dep.phase === "sitting";
      list.push({
        id: dep.id,
        patientId: dep.spriteId,
        x: dep.x,
        y: dep.y,
        facing: dep.facing,
        moving: dep.moving,
        animTime: dep.animTime,
        patienceRatio: -1,
        overheadBadge: null,
        overheadColorHex: "#5BB393",
        phase: dep.phase,
        seatRow:
          onChairPhase && dep.seatTileRow !== null
            ? dep.seatTileRow
            : undefined,
        seatedPose: onChairPhase ? dep.seatedPose : undefined,
      });
    }

    return list;
  }

  private getActivePatient(): KasirPatientOrder | undefined {
    if (!this.activePatientId) return undefined;
    return this.queue.find((p) => p.id === this.activePatientId);
  }

  private isSeatInFreeAdjacentPair(
    seat: WaitingSeat,
    seats: WaitingSeat[],
  ): boolean {
    if (seat.state !== "free") return false;
    return seats.some(
      (other) =>
        other.id !== seat.id &&
        other.state === "free" &&
        other.tile.row === seat.tile.row &&
        other.facing === seat.facing &&
        Math.abs(other.tile.col - seat.tile.col) === 1,
    );
  }

  private findAdjacentFreeSeatPair(
    fromTile: GridPoint,
    seats: WaitingSeat[],
  ): [WaitingSeat, WaitingSeat] | null {
    let bestPair: [WaitingSeat, WaitingSeat] | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const left of seats) {
      if (left.state !== "free") continue;
      for (const right of seats) {
        if (right.state !== "free" || right.id === left.id) continue;
        if (
          left.tile.row !== right.tile.row ||
          left.facing !== right.facing ||
          left.tile.col + 1 !== right.tile.col
        ) {
          continue;
        }
        const dist =
          Math.abs(left.approachTile.col - fromTile.col) +
          Math.abs(left.approachTile.row - fromTile.row) +
          Math.abs(right.approachTile.col - fromTile.col) +
          Math.abs(right.approachTile.row - fromTile.row);
        // Prioritaskan bangku rumah sakit sewarna (merah/biru) sebelum dua kursi terpisah berdampingan
        const styleBonus = left.style === right.style ? -50 : 0;
        const score = dist + styleBonus;
        if (score < bestScore) {
          bestScore = score;
          bestPair = [left, right];
        }
      }
    }
    return bestPair;
  }

  private reserveNearestFreeSeat(
    patientId: string,
    fromTile: GridPoint,
    seats: WaitingSeat[],
  ): WaitingSeat | null {
    let bestSeat: WaitingSeat | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const seat of seats) {
      if (seat.state !== "free") continue;
      const dist =
        Math.abs(seat.approachTile.col - fromTile.col) +
        Math.abs(seat.approachTile.row - fromTile.row);
      // Pasien tunggal memprioritaskan kursi tunggal / bangku yang sudah terisi separuh
      // agar pasangan bangku utuh tetap tersedia bagi Riel & Rein.
      const pairPenalty = this.isSeatInFreeAdjacentPair(seat, seats) ? 100 : 0;
      const score = dist + pairPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestSeat = seat;
      }
    }

    if (bestSeat) {
      bestSeat.state = "reserved";
      bestSeat.occupantId = patientId;
    }
    return bestSeat;
  }

  private releasePatientSeat(pt: KasirPatientOrder, seats: WaitingSeat[]): void {
    if (!pt.seatId) return;
    const seat = seats.find((s) => s.id === pt.seatId);
    if (seat && (seat.occupantId === pt.id || seat.occupantId === undefined)) {
      seat.state = "free";
      seat.occupantId = undefined;
    }
    pt.seatId = null;
    pt.seatTileRow = null;
    pt.seatAnchorPos = null;
  }

  private pickOverflowStandingSlot(ptId: string): GridPoint {
    for (const slot of OVERFLOW_STANDING_SLOTS) {
      const taken = this.queue.some(
        (other) =>
          other.id !== ptId &&
          other.seatId === null &&
          other.targetSlot.col === slot.col &&
          other.targetSlot.row === slot.row,
      );
      if (!taken) return slot;
    }
    return OVERFLOW_STANDING_SLOTS[OVERFLOW_STANDING_SLOTS.length - 1]!;
  }

  private pickPairedOverflowSlots(
    leftId: string,
    rightId: string,
  ): readonly [GridPoint, GridPoint] {
    for (const pair of PAIR_OVERFLOW_STANDING_PAIRS) {
      const [slotA, slotB] = pair;
      const taken = this.queue.some(
        (other) =>
          other.id !== leftId &&
          other.id !== rightId &&
          other.seatId === null &&
          ((other.targetSlot.col === slotA.col &&
            other.targetSlot.row === slotA.row) ||
            (other.targetSlot.col === slotB.col &&
              other.targetSlot.row === slotB.row)),
      );
      if (!taken) return pair;
    }
    return PAIR_OVERFLOW_STANDING_PAIRS[0]!;
  }

  private assignPatientToReservedSeat(
    pt: KasirPatientOrder,
    reserved: WaitingSeat,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): void {
    const startTile: GridPoint = {
      col: Math.round(pt.x),
      row: Math.round(pt.y),
    };
    const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
    const path = findPathAStar(actorWalkable, startTile, reserved.approachTile);

    pt.seatId = reserved.id;
    pt.seatTileRow = reserved.tile.row;
    pt.seatFacing = reserved.facing;
    pt.approachTile = reserved.approachTile;
    pt.seatAnchorPos = {
      x: reserved.tile.col + reserved.seatOffset.x / CANVAS_BALANCE.tileSize,
      y: reserved.tile.row + reserved.seatOffset.y / CANVAS_BALANCE.tileSize,
    };
    pt.targetSlot = reserved.approachTile;
    pt.path = path;
    pt.moving = path.length > 0;
    pt.phase = "toSeat";
  }

  private tryAssignPairedSeats(
    leftPt: KasirPatientOrder,
    rightPt: KasirPatientOrder,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): boolean {
    const startTile: GridPoint = {
      col: Math.round(leftPt.x),
      row: Math.round(leftPt.y),
    };
    const pair = this.findAdjacentFreeSeatPair(startTile, seats);
    if (!pair) return false;
    const [leftSeat, rightSeat] = pair;
    leftSeat.state = "reserved";
    leftSeat.occupantId = leftPt.id;
    rightSeat.state = "reserved";
    rightSeat.occupantId = rightPt.id;

    this.assignPatientToReservedSeat(leftPt, leftSeat, walkable, seats);
    this.assignPatientToReservedSeat(rightPt, rightSeat, walkable, seats);
    return true;
  }

  private tryAssignFreeSeat(
    pt: KasirPatientOrder,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): boolean {
    const startTile: GridPoint = {
      col: Math.round(pt.x),
      row: Math.round(pt.y),
    };
    const reserved = this.reserveNearestFreeSeat(pt.id, startTile, seats);
    if (!reserved) return false;
    this.assignPatientToReservedSeat(pt, reserved, walkable, seats);
    return true;
  }

  /** Seluruh sprite pasien yang sedang tampil di layar (antrean, Loket 2 Doc Towa, pulang, & pasien latar). */
  private getOnScreenPatientSprites(): Set<PatientCharacterId> {
    const onScreen = new Set<PatientCharacterId>();
    for (const q of this.queue) onScreen.add(q.spriteId);
    if (this.pasienLoket2) onScreen.add(this.pasienLoket2.spriteId);
    for (const d of this.departingNpcs) onScreen.add(d.spriteId);
    for (const p of KASIR_ROOM_LAYOUT.patients) onScreen.add(p.patientId);
    return onScreen;
  }

  private createPatientOrder(
    ticketNum: number,
    spriteId: PatientCharacterId,
    spawnTile: GridPoint,
    partnerOrderId: string | null,
    exitTargetTile?: GridPoint,
  ): KasirPatientOrder {
    const dict = getDictionary();
    const patientName = dict.gameplay.namaPasien[spriteId];
    const tutorialDrug = this.tutorialDrugId
      ? DRUGS.find((d) => d.id === this.tutorialDrugId)
      : undefined;
    const drug =
      tutorialDrug ??
      DRUGS[Math.floor(Math.random() * DRUGS.length)] ??
      DRUGS[0]!;
    const racikanId = this.tentukanRacikan();
    const patienceMax =
      KASIR_BALANCE.patientPatienceSeconds[this.difficulty] +
      (racikanId ? LAB_BALANCE.bonusKesabaranDetik[this.difficulty] : 0);

    return {
      id: `kasir-pt-${ticketNum}`,
      ticketCode: `Rx-${ticketNum}`,
      patientName,
      spriteId,
      drug,
      patienceRemaining: patienceMax,
      patienceMax,
      x: spawnTile.col,
      y: spawnTile.row,
      facing: "up",
      moving: false,
      path: [],
      targetSlot: spawnTile,
      animTime: (ticketNum % 5) * 0.35,
      phase: "arriving",
      seatId: null,
      seatTileRow: null,
      seatFacing: "up",
      approachTile: null,
      seatAnchorPos: null,
      transitionFrom: { x: spawnTile.col, y: spawnTile.row },
      transitionTo: { x: spawnTile.col, y: spawnTile.row },
      transitionProgress: 0,
      seatedDuration: 0,
      seatedPose: undefined,
      nextRandomActionTimer: randomBetween(
        SEAT_ANIM_BALANCE.randomActionMinSeconds,
        SEAT_ANIM_BALANCE.randomActionMaxSeconds,
      ),
      activeRandomActionRemaining: 0,
      postStandDestination: "counter",
      racikanId,
      partnerOrderId,
      exitTargetTile,
    };
  }

  private spawnPairedPatients(
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): number {
    const ticketRiel = this.nextTicketNumber;
    const ticketRein = this.nextTicketNumber + 1;
    this.nextTicketNumber += 2;

    const idRiel = `kasir-pt-${ticketRiel}`;
    const idRein = `kasir-pt-${ticketRein}`;
    const tibaRiel = this.ubinTiba;
    const tibaRein = this.ubinTibaRein;
    const rielPt = this.createPatientOrder(
      ticketRiel,
      "riel",
      tibaRiel,
      idRein,
      tibaRiel,
    );
    const reinPt = this.createPatientOrder(
      ticketRein,
      "rein",
      tibaRein,
      idRiel,
      tibaRein,
    );
    // Samakan kesabaran maksimal pasangan agar mereka selaras saat menunggu bersama
    const sharedPatience = Math.max(rielPt.patienceMax, reinPt.patienceMax);
    rielPt.patienceMax = sharedPatience;
    rielPt.patienceRemaining = sharedPatience;
    reinPt.patienceMax = sharedPatience;
    reinPt.patienceRemaining = sharedPatience;

    const assigned = this.tryAssignPairedSeats(rielPt, reinPt, walkable, seats);
    if (!assigned) {
      const [slotL, slotR] = this.pickPairedOverflowSlots(rielPt.id, reinPt.id);
      const walkL = buildWalkableForActor(walkable, seats, rielPt.id);
      const walkR = buildWalkableForActor(walkable, seats, reinPt.id);
      rielPt.targetSlot = slotL;
      rielPt.path = findPathAStar(walkL, tibaRiel, slotL);
      rielPt.moving = rielPt.path.length > 0;
      rielPt.phase = "arriving";

      reinPt.targetSlot = slotR;
      reinPt.path = findPathAStar(walkR, tibaRein, slotR);
      reinPt.moving = reinPt.path.length > 0;
      reinPt.phase = "arriving";
    }

    this.mulaiMasukGedung(rielPt, this.ruteLuar?.solo);
    this.mulaiMasukGedung(reinPt, this.ruteLuar?.rein);
    this.queue.push(rielPt, reinPt);
    return 2;
  }

  private spawnPatient(
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): number {
    const onScreen = this.getOnScreenPatientSprites();
    const canSpawnPair =
      !this.tutorialMode &&
      !onScreen.has("riel") &&
      !onScreen.has("rein") &&
      this.queue.length + 2 <= KASIR_BALANCE.maxQueueSize;
    const hasAdjacentPairFree =
      this.findAdjacentFreeSeatPair(this.ubinTiba, seats) !== null;
    const hasAvailableSolo = PATIENT_CHARACTER_IDS.some(
      (id) => !isPairedPatientSprite(id) && !onScreen.has(id),
    );

    let chosenSolo: PatientCharacterId | null = null;
    const totalIds = PATIENT_CHARACTER_IDS.length;

    for (let i = 0; i < totalIds; i += 1) {
      const candidate =
        PATIENT_CHARACTER_IDS[(this.spriteCycleIdx + i) % totalIds];
      if (!candidate) continue;

      if (isPairedPatientSprite(candidate)) {
        // Riel & Rein wajib datang bersamaan dan diutamakan saat ada sepasang kursi berdampingan kosong
        if (canSpawnPair && (hasAdjacentPairFree || !hasAvailableSolo)) {
          this.spriteCycleIdx += i + 2;
          return this.spawnPairedPatients(walkable, seats);
        }
        continue;
      }

      if (!onScreen.has(candidate)) {
        chosenSolo = candidate;
        this.spriteCycleIdx += i + 1;
        break;
      }
    }

    if (!chosenSolo) {
      if (canSpawnPair) {
        this.spriteCycleIdx += 2;
        return this.spawnPairedPatients(walkable, seats);
      }
      // Seluruh karakter pasien unik masih berada di layar — tunda spawn agar tidak pernah double
      return 0;
    }

    const ticketNum = this.nextTicketNumber;
    this.nextTicketNumber += 1;
    const tiba = this.ubinTiba;
    const pt = this.createPatientOrder(ticketNum, chosenSolo, tiba, null);

    // Prioritas utama: pilih kursi free terdekat & tandai reserved seketika
    const assigned = this.tryAssignFreeSeat(pt, walkable, seats);
    if (!assigned) {
      // Jika seluruh kursi penuh, pasien berdiri mengantre di slot overflow
      const overflowSlot = this.pickOverflowStandingSlot(pt.id);
      const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
      const path = findPathAStar(actorWalkable, tiba, overflowSlot);
      pt.targetSlot = overflowSlot;
      pt.path = path;
      pt.moving = path.length > 0;
      pt.phase = "arriving";
    }

    this.mulaiMasukGedung(pt, this.ruteLuar?.solo);
    this.queue.push(pt);
    return 1;
  }

  /**
   * Pindahkan pasien yang baru dibuat ke titik muncul di luar gedung. Tujuannya di ruang tunggu
   * (kursi, slot berdiri, atau loket) sudah ditetapkan dan dilanjutkan setelah ia masuk.
   */
  private mulaiMasukGedung(
    pt: KasirPatientOrder,
    rute: readonly GridPoint[] | undefined,
  ): void {
    const awal = rute?.[0];
    if (!rute || !awal) return;
    pt.ruteDatang = rute;
    pt.masukGedung = true;
    pt.x = awal.col;
    pt.y = awal.row;
    pt.transitionFrom = { x: awal.col, y: awal.row };
    pt.transitionTo = { x: awal.col, y: awal.row };
    pt.path = rute.slice(1);
    pt.moving = pt.path.length > 0;
    pt.facing = "up";
  }

  /** Berjalan dari luar gedung ke ruang tunggu, lalu lanjut ke tujuan yang sudah ditetapkan. */
  private langkahMasukGedung(
    pt: KasirPatientOrder,
    dt: number,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): void {
    this.stepNpcPathMovement(pt, dt * KASIR_BALANCE.pintuLuar.kaliKecepatanJalan, "up");
    if (pt.moving || pt.path.length > 0) return;
    pt.masukGedung = false;
    const dari: GridPoint = { col: Math.round(pt.x), row: Math.round(pt.y) };
    const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
    pt.path = findPathAStar(actorWalkable, dari, pt.targetSlot);
    pt.moving = pt.path.length > 0;
  }

  /**
   * Pasien yang sampai di pintu dalam ruang tunggu berjalan keluar gedung lewat pintu luar.
   * Mengembalikan false bila tidak ada rute (pasien langsung hilang seperti sebelumnya).
   */
  private mulaiKeluarGedung(dep: KasirPatientOrder): boolean {
    const rute = this.ruteLuar
      ? dep.spriteId === "rein"
        ? this.ruteLuar.rein
        : this.ruteLuar.solo
      : null;
    const ujung = rute?.at(-1);
    if (
      !rute ||
      !ujung ||
      Math.round(dep.x) !== ujung.col ||
      Math.round(dep.y) !== ujung.row
    ) {
      return false;
    }
    dep.keluarGedung = true;
    dep.waitingForPartnerExit = false;
    dep.path = rute.slice(0, -1).reverse();
    dep.moving = dep.path.length > 0;
    return dep.moving;
  }

  private maybePromoteFrontPatientToCounter(
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): void {
    const front = this.queue[0];
    if (!front) return;

    // Sudah dalam rangkaian menuju/berada di loket
    if (
      front.phase === "standing" ||
      front.phase === "toCounter" ||
      front.phase === "served"
    ) {
      return;
    }

    // Jika duduk di kursi, tunggu sebentar (±1.1 detik) supaya transisi duduk terlihat jelas sebelum dipanggil ke loket
    if (
      front.phase === "seated" &&
      front.seatedDuration >= MIN_SEATED_BEFORE_CALL_SECONDS
    ) {
      this.promotePatientToCounterNow(front, walkable, seats);
      return;
    }

    // Jika kursi penuh sehingga pasien terdepan berdiri mengantre (overflow) dan sudah tiba di titik tunggu
    if (
      front.phase === "arriving" &&
      front.seatId === null &&
      !front.moving &&
      front.path.length === 0
    ) {
      this.promotePatientToCounterNow(front, walkable, seats);
    }
  }

  private promotePatientToCounterNow(
    pt: KasirPatientOrder,
    walkable: readonly (readonly boolean[])[] | null,
    seats: WaitingSeat[],
    slot: GridPoint = COUNTER_FRONT_SLOT,
  ): void {
    if (
      pt.phase === "standing" ||
      pt.phase === "toCounter" ||
      pt.phase === "served"
    ) {
      return;
    }

    // Masih berjalan dari luar gedung: tujuan diganti ke loket, rute masuk tetap dilanjutkan
    if (pt.masukGedung) {
      this.releasePatientSeat(pt, seats);
      pt.approachTile = null;
      pt.seatedPose = undefined;
      pt.phase = "toCounter";
      pt.targetSlot = slot;
      return;
    }

    // Bila sedang duduk atau setengah duduk, jalankan animasi transisi berdiri (0.3 detik) dulu
    if (
      (pt.phase === "seated" || pt.phase === "sitting") &&
      pt.approachTile !== null
    ) {
      pt.phase = "standing";
      pt.postStandDestination = "counter";
      pt.targetSlot = slot;
      pt.transitionFrom = { x: pt.x, y: pt.y };
      pt.transitionTo = {
        x: pt.approachTile.col,
        y: pt.approachTile.row,
      };
      pt.transitionProgress = 0;
      pt.moving = false;
      pt.facing = pt.seatFacing;
      pt.seatedPose = "idle";
      return;
    }

    // Bila belum sempat duduk (masih toSeat / arriving), langsung bebaskan reservasi kursi dan jalan ke loket
    this.releasePatientSeat(pt, seats);
    pt.seatedPose = undefined;
    pt.phase = "toCounter";
    pt.targetSlot = slot;
    const startTile: GridPoint = {
      col: Math.round(pt.x),
      row: Math.round(pt.y),
    };
    if (walkable) {
      const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
      pt.path = findPathAStar(actorWalkable, startTile, slot);
    } else {
      pt.path = [slot];
    }
    pt.moving = pt.path.length > 0;
    if (!pt.moving && pt.path.length === 0) {
      pt.phase = "served";
      pt.facing = "up";
    }
  }

  private stepPatientStateMachine(
    pt: KasirPatientOrder,
    queueIndex: number,
    dt: number,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): void {
    pt.animTime += dt;

    if (pt.masukGedung) {
      this.langkahMasukGedung(pt, dt, walkable, seats);
      return;
    }

    if (pt.phase === "toSeat") {
      this.stepNpcPathMovement(pt, dt, pt.seatFacing);
      if (!pt.moving && pt.path.length === 0) {
        const seat = pt.seatId
          ? seats.find((s) => s.id === pt.seatId)
          : undefined;
        if (seat && pt.seatAnchorPos) {
          pt.phase = "sitting";
          pt.transitionFrom = { x: pt.x, y: pt.y };
          pt.transitionTo = {
            x: pt.seatAnchorPos.x,
            y: pt.seatAnchorPos.y,
          };
          pt.transitionProgress = 0;
          pt.facing = seat.facing;
          pt.seatedPose = undefined;
        } else {
          pt.phase = "arriving";
        }
      }
      return;
    }

    if (pt.phase === "sitting") {
      const dur = Math.max(0.08, SEAT_ANIM_BALANCE.sitTransitionSeconds);
      pt.transitionProgress = Math.min(1, pt.transitionProgress + dt / dur);
      const t = pt.transitionProgress;
      pt.x =
        pt.transitionFrom.x + (pt.transitionTo.x - pt.transitionFrom.x) * t;
      pt.y =
        pt.transitionFrom.y + (pt.transitionTo.y - pt.transitionFrom.y) * t;
      pt.moving = false;
      pt.facing = pt.seatFacing;
      // Stepped pixel transition: berdiri -> setengah duduk -> duduk penuh
      pt.seatedPose = t < 0.25 ? undefined : t < 0.72 ? "half_sit" : "idle";

      if (pt.transitionProgress >= 1) {
        pt.phase = "seated";
        pt.seatedDuration = 0;
        pt.seatedPose = "idle";
        const seat = pt.seatId
          ? seats.find((s) => s.id === pt.seatId)
          : undefined;
        if (seat) {
          seat.state = "occupied";
          seat.occupantId = pt.id;
        }
      }
      return;
    }

    if (pt.phase === "seated") {
      pt.moving = false;
      pt.facing = pt.seatFacing;
      pt.seatedDuration += dt;
      if (pt.seatAnchorPos) {
        pt.x = pt.seatAnchorPos.x;
        pt.y = pt.seatAnchorPos.y;
      }

      const patienceRatio = pt.patienceRemaining / pt.patienceMax;
      if (patienceRatio <= SEAT_ANIM_BALANCE.impatientPatienceRatio) {
        pt.seatedPose = "fidget";
        return;
      }

      if (pt.activeRandomActionRemaining > 0) {
        pt.activeRandomActionRemaining -= dt;
        if (pt.activeRandomActionRemaining <= 0) {
          pt.seatedPose = "idle";
          pt.nextRandomActionTimer = randomBetween(
            SEAT_ANIM_BALANCE.randomActionMinSeconds,
            SEAT_ANIM_BALANCE.randomActionMaxSeconds,
          );
        }
      } else {
        pt.nextRandomActionTimer -= dt;
        if (pt.nextRandomActionTimer <= 0) {
          const picked =
            RANDOM_SEATED_ACTIONS[
              Math.floor(Math.random() * RANDOM_SEATED_ACTIONS.length)
            ] ?? "phone";
          pt.seatedPose = picked;
          pt.activeRandomActionRemaining =
            SEAT_ANIM_BALANCE.randomActionDurationSeconds;
        } else {
          pt.seatedPose = "idle";
        }
      }
      return;
    }

    if (pt.phase === "standing") {
      const dur = Math.max(0.08, SEAT_ANIM_BALANCE.standTransitionSeconds);
      pt.transitionProgress = Math.min(1, pt.transitionProgress + dt / dur);
      const t = pt.transitionProgress;
      pt.x =
        pt.transitionFrom.x + (pt.transitionTo.x - pt.transitionFrom.x) * t;
      pt.y =
        pt.transitionFrom.y + (pt.transitionTo.y - pt.transitionFrom.y) * t;
      pt.moving = false;
      pt.facing = pt.seatFacing;
      // Stepped reverse transition: duduk -> setengah duduk -> berdiri
      pt.seatedPose = t < 0.28 ? "idle" : t < 0.75 ? "half_sit" : undefined;

      if (pt.transitionProgress >= 1) {
        const approach = pt.approachTile ?? {
          col: Math.round(pt.x),
          row: Math.round(pt.y),
        };
        pt.x = approach.col;
        pt.y = approach.row;
        pt.seatedPose = undefined;
        this.releasePatientSeat(pt, seats);

        pt.phase = "toCounter";
        const slot = pt.targetSlot;
        const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
        pt.path = findPathAStar(actorWalkable, approach, slot);
        pt.moving = pt.path.length > 0;
        if (!pt.moving && pt.path.length === 0) {
          pt.phase = "served";
          pt.facing = "up";
        }
      }
      return;
    }

    if (pt.phase === "toCounter") {
      this.stepNpcPathMovement(pt, dt, "up");
      if (!pt.moving && pt.path.length === 0) {
        pt.phase = "served";
        pt.facing = "up";
      }
      return;
    }

    if (pt.phase === "served") {
      // Pastikan tetap berada di depan loket menghadap atas
      if (
        queueIndex === 0 &&
        (Math.round(pt.x) !== COUNTER_FRONT_SLOT.col ||
          Math.round(pt.y) !== COUNTER_FRONT_SLOT.row) &&
        pt.path.length === 0
      ) {
        const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
        pt.path = findPathAStar(
          actorWalkable,
          { col: Math.round(pt.x), row: Math.round(pt.y) },
          COUNTER_FRONT_SLOT,
        );
      }
      this.stepNpcPathMovement(pt, dt, "up");
      return;
    }

    // Fase "arriving" (pasien overflow berdiri saat semua kursi penuh)
    this.stepNpcPathMovement(pt, dt, "up");
  }

  private isPatientInCounterQueueOrService(pt: KasirPatientOrder): boolean {
    return (
      pt.phase === "toCounter" ||
      pt.phase === "served" ||
      (pt.phase === "standing" && pt.postStandDestination === "counter")
    );
  }

  private findLivePartner(pt: KasirPatientOrder): KasirPatientOrder | undefined {
    if (!pt.partnerOrderId) return undefined;
    const inQueue = this.queue.find((q) => q.id === pt.partnerOrderId);
    if (inQueue) return inQueue;
    if (this.pasienLoket2?.id === pt.partnerOrderId) return this.pasienLoket2;
    return this.departingNpcs.find((d) => d.id === pt.partnerOrderId);
  }

  private isPartnerStillActiveInRoom(
    pt: KasirPatientOrder,
  ): KasirPatientOrder | undefined {
    if (!pt.partnerOrderId) return undefined;
    const inQueue = this.queue.find((q) => q.id === pt.partnerOrderId);
    if (inQueue) return inQueue;
    if (this.pasienLoket2?.id === pt.partnerOrderId) return this.pasienLoket2;
    return undefined;
  }

  private remainingPathDistance(pt: KasirPatientOrder): number {
    if (pt.path.length === 0) return 0;
    let total = 0;
    let cx = pt.x;
    let cy = pt.y;
    for (const node of pt.path) {
      total += Math.hypot(node.col - cx, node.row - cy);
      cx = node.col;
      cy = node.row;
    }
    return total;
  }

  /**
   * Jaga Riel & Rein tetap berjalan berdampingan (kecuali saat salah satu sedang antre/dilayani obat di loket).
   */
  private getPartnerWalkSpeedFactor(pt: KasirPatientOrder): number {
    if (!pt.partnerOrderId || this.isPatientInCounterQueueOrService(pt)) {
      return 1;
    }
    const partner = this.findLivePartner(pt);
    if (!partner || this.isPatientInCounterQueueOrService(partner)) {
      return 1;
    }
    const partnerWalkingOrStanding =
      partner.moving ||
      partner.path.length > 0 ||
      partner.phase === "standing";
    if (!partnerWalkingOrStanding) return 1;

    const dist = Math.hypot(pt.x - partner.x, pt.y - partner.y);
    const maxDist = KASIR_BALANCE.pasanganPasien.jarakJalanBersamaMaksTile;
    if (dist <= maxDist * 0.8) return 1;

    const myRem = this.remainingPathDistance(pt);
    const partnerRem =
      this.remainingPathDistance(partner) +
      (partner.phase === "standing" ? 0.6 : 0);
    const isAhead =
      myRem + 0.05 < partnerRem ||
      (Math.abs(myRem - partnerRem) <= 0.05 && pt.spriteId === "riel");
    if (!isAhead) return 1;

    return dist >= maxDist ? 0 : 0.35;
  }

  private resolvePartnerWaitTile(activePartner: KasirPatientOrder): GridPoint {
    if (this.isPatientInCounterQueueOrService(activePartner)) {
      return activePartner.targetSlot.col >= 14
        ? { col: 14, row: 8 }
        : PAIR_REJOIN_WAIT_TILE;
    }
    if (activePartner.approachTile) {
      return activePartner.approachTile;
    }
    return PAIR_REJOIN_WAIT_TILE;
  }

  private stepDepartingPatient(
    dep: KasirPatientOrder,
    dt: number,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
  ): void {
    dep.animTime += dt;

    if (dep.returningFromCounter) {
      const livePartner = this.findLivePartner(dep);
      if (
        !livePartner ||
        Math.hypot(dep.x - livePartner.x, dep.y - livePartner.y) <=
          KASIR_BALANCE.pasanganPasien.jarakJalanBersamaMaksTile
      ) {
        dep.returningFromCounter = false;
      }
    }

    if (dep.phase === "standing") {
      const dur = Math.max(0.08, SEAT_ANIM_BALANCE.standTransitionSeconds);
      dep.transitionProgress = Math.min(1, dep.transitionProgress + dt / dur);
      const t = dep.transitionProgress;
      dep.x =
        dep.transitionFrom.x + (dep.transitionTo.x - dep.transitionFrom.x) * t;
      dep.y =
        dep.transitionFrom.y + (dep.transitionTo.y - dep.transitionFrom.y) * t;
      dep.moving = false;
      dep.facing = dep.seatFacing;
      dep.seatedPose = t < 0.28 ? "idle" : t < 0.75 ? "half_sit" : undefined;

      if (dep.transitionProgress >= 1) {
        const approach = dep.approachTile ?? {
          col: Math.round(dep.x),
          row: Math.round(dep.y),
        };
        dep.x = approach.col;
        dep.y = approach.row;
        dep.seatedPose = undefined;
        this.releasePatientSeat(dep, seats);
        dep.phase = "leaving";
        const activePartner = this.isPartnerStillActiveInRoom(dep);
        dep.waitingForPartnerExit = activePartner !== undefined;
        const dest = activePartner
          ? this.resolvePartnerWaitTile(activePartner)
          : (dep.exitTargetTile ?? this.ubinPulang);
        const actorWalkable = buildWalkableForActor(walkable, seats, dep.id);
        dep.path = findPathAStar(actorWalkable, approach, dest);
        dep.moving = dep.path.length > 0;
      }
      return;
    }

    if (dep.waitingForPartnerExit) {
      const activePartner = this.isPartnerStillActiveInRoom(dep);
      if (!activePartner) {
        dep.waitingForPartnerExit = false;
        const startTile: GridPoint = {
          col: Math.round(dep.x),
          row: Math.round(dep.y),
        };
        const exitDest = dep.exitTargetTile ?? this.ubinPulang;
        const actorWalkable = buildWalkableForActor(walkable, seats, dep.id);
        dep.path = findPathAStar(actorWalkable, startTile, exitDest);
        dep.moving = dep.path.length > 0;
      } else {
        this.stepNpcPathMovement(dep, dt, "up");
        return;
      }
    }

    const kali = dep.keluarGedung ? KASIR_BALANCE.pintuLuar.kaliKecepatanJalan : 1;
    this.stepNpcPathMovement(dep, dt * kali, "down");
  }

  private stepNpcPathMovement(
    pt: KasirPatientOrder,
    dt: number,
    arrivalFacing: FacingDirection,
  ): void {
    if (pt.path.length === 0) {
      pt.moving = false;
      pt.facing = arrivalFacing;
      return;
    }

    const next = pt.path[0];
    if (!next) {
      pt.moving = false;
      return;
    }

    const speedFactor = this.getPartnerWalkSpeedFactor(pt);
    if (speedFactor <= 0) {
      pt.moving = false;
      return;
    }

    const dx = next.col - pt.x;
    const dy = next.row - pt.y;
    const dist = Math.hypot(dx, dy);

    if (Math.abs(dx) > Math.abs(dy)) {
      pt.facing = dx < 0 ? "left" : "right";
    } else if (Math.abs(dy) > 0.001) {
      pt.facing = dy < 0 ? "up" : "down";
    }

    const speed =
      MOVEMENT_BALANCE.patientWalkSpeedTilesPerSecond * dt * speedFactor;
    if (dist <= speed) {
      pt.x = next.col;
      pt.y = next.row;
      pt.path.shift();
      if (pt.path.length === 0) {
        pt.moving = false;
        pt.facing = arrivalFacing;
      } else {
        pt.moving = true;
      }
    } else {
      pt.x += (dx / dist) * speed;
      pt.y += (dy / dist) * speed;
      pt.moving = true;
    }
  }

  private beginCounselingForFrontPatient(
    pt: KasirPatientOrder,
    callbacks: RoleControllerCallbacks,
  ): void {
    const fastBonus =
      pt.patienceRemaining / pt.patienceMax >=
      KASIR_BALANCE.rewards.fastServePatienceRatio
        ? KASIR_BALANCE.rewards.fastServeMoneyBonus
        : 0;

    callbacks.applyStats({
      uang: KASIR_BALANCE.rewards.dispenseMoney + fastBonus,
      kacau: -KASIR_BALANCE.rewards.dispenseKacauRelief,
    });

    this.carriedDrug = null;
    this.stage = "counseling";

    // Bangun 3 pilihan jawaban teracak (1 benar + 2 salah)
    const rawChoices = [
      { text: pt.drug.correctAnswer.id, isCorrect: true },
      { text: pt.drug.wrongAnswers.id[0], isCorrect: false },
      { text: pt.drug.wrongAnswers.id[1], isCorrect: false },
    ];
    for (let i = rawChoices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = rawChoices[i];
      const swap = rawChoices[j];
      if (tmp && swap) {
        rawChoices[i] = swap;
        rawChoices[j] = tmp;
      }
    }

    this.counselingOptions = rawChoices.map((c, idx) => ({
      index: idx,
      text: c.text,
    }));
    this.counselingCorrectIdx = Math.max(
      0,
      rawChoices.findIndex((c) => c.isCorrect),
    );
    const limit = KASIR_BALANCE.counselingTimeLimitSeconds[this.difficulty];
    this.counselingTotalSeconds = limit;
    this.counselingRemainingSeconds = limit;
    this.modalKind = "counseling";
    callbacks.emitTutorialEvent?.("serah-obat", "counter1");
    callbacks.requestHudSync();
  }

  private finishCounseling(
    isCorrect: boolean,
    timedOut: boolean,
    walkable: readonly (readonly boolean[])[] | null,
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();
    const pt = this.getActivePatient() ?? this.queue[0];

    callbacks.recordCounselingResult(isCorrect);
    callbacks.recordServed();

    if (isCorrect) {
      callbacks.applyStats({
        moral: KASIR_BALANCE.rewards.counselingCorrectMoral,
        uang: KASIR_BALANCE.rewards.counselingCorrectMoney,
        kacau: -KASIR_BALANCE.rewards.counselingCorrectKacauRelief,
      });
      callbacks.showToast(
        formatTemplate(dict.gameplay.toastCounselingCorrect, {
          patient: pt?.patientName ?? "Pasien",
        }),
      );
    } else {
      callbacks.recordMistake(false);
      callbacks.applyStats({
        moral: -KASIR_BALANCE.penalties.counselingWrongMoral,
        kacau: KASIR_BALANCE.penalties.counselingWrongKacau,
      });
      if (timedOut) {
        callbacks.showToast(dict.gameplay.toastCounselingTimeout);
      } else {
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastCounselingWrong, {
            correctHint: pt?.drug.correctAnswer.id ?? "",
          }),
        );
      }
    }

    if (pt) {
      this.removeAndSendPatientToExit(pt, walkable, this.lastSeats);
    }
    this.resetActiveWorkflow();
    callbacks.emitTutorialEvent?.("jawab-pertanyaan", isCorrect ? "benar" : "salah");
    callbacks.requestHudSync();
  }

  private handlePatientWalkout(
    pt: KasirPatientOrder,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
    callbacks: RoleControllerCallbacks,
    dict: ReturnType<typeof getDictionary>,
  ): void {
    callbacks.recordWalkout();
    callbacks.recordMistake(false);
    callbacks.applyStats({
      moral: -KASIR_BALANCE.penalties.patientWalkoutMoral,
      kacau: KASIR_BALANCE.penalties.patientWalkoutKacau,
    });
    callbacks.showToast(
      formatTemplate(
        pt.spriteId === "kahoca"
          ? dict.gameplay.toastPatientWalkoutKahoca
          : dict.gameplay.toastPatientWalkout,
        { patient: pt.patientName },
      ),
    );

    const wasActive = this.activePatientId === pt.id;
    this.removeAndSendPatientToExit(pt, walkable, seats);
    if (wasActive) {
      this.resetActiveWorkflow();
    }
    callbacks.requestHudSync();
  }

  private removeAndSendPatientToExit(
    pt: KasirPatientOrder,
    walkable: readonly (readonly boolean[])[] | null,
    seats: WaitingSeat[],
  ): void {
    const wasAtCounter = this.isPatientInCounterQueueOrService(pt);
    const idx = this.queue.findIndex((q) => q.id === pt.id);
    if (idx >= 0) {
      this.queue.splice(idx, 1);
    }
    pt.returningFromCounter = wasAtCounter;

    // Sudah dilayani sebelum sampai di ruang tunggu: berbalik keluar gedung lewat jalan datangnya
    if (pt.masukGedung) {
      const rute = pt.ruteDatang ?? [];
      pt.masukGedung = false;
      this.releasePatientSeat(pt, seats);
      pt.seatedPose = undefined;
      pt.phase = "leaving";
      pt.waitingForPartnerExit = false;
      pt.keluarGedung = true;
      pt.path = rute.slice(0, Math.max(0, rute.length - pt.path.length)).reverse();
      pt.moving = pt.path.length > 0;
      this.departingNpcs.push(pt);
      return;
    }

    // Jika sedang duduk di kursi saat walkout, berdiri dulu (±0.3 detik) lalu jalan keluar / tunggu pasangan
    if (
      (pt.phase === "seated" || pt.phase === "sitting") &&
      pt.approachTile !== null
    ) {
      pt.phase = "standing";
      pt.postStandDestination = "exit";
      pt.transitionFrom = { x: pt.x, y: pt.y };
      pt.transitionTo = {
        x: pt.approachTile.col,
        y: pt.approachTile.row,
      };
      pt.transitionProgress = 0;
      pt.moving = false;
      this.departingNpcs.push(pt);
      return;
    }

    this.releasePatientSeat(pt, seats);
    pt.seatedPose = undefined;
    pt.phase = "leaving";
    const activePartner = this.isPartnerStillActiveInRoom(pt);
    pt.waitingForPartnerExit = activePartner !== undefined;
    const dest = activePartner
      ? this.resolvePartnerWaitTile(activePartner)
      : (pt.exitTargetTile ?? this.ubinPulang);
    const startTile: GridPoint = {
      col: Math.round(pt.x),
      row: Math.round(pt.y),
    };
    if (walkable) {
      const actorWalkable = buildWalkableForActor(walkable, seats, pt.id);
      pt.path = findPathAStar(actorWalkable, startTile, dest);
    } else {
      pt.path = [dest];
    }
    pt.moving = pt.path.length > 0;
    this.departingNpcs.push(pt);
  }

  /** Tentukan apakah pasien baru membawa resep racikan (peluang & batas di LAB_BALANCE). */
  private tentukanRacikan(): string | null {
    if (this.tutorialMode) return null;
    const paksa = e2ePaksaRacikan();
    if (!paksa) {
      if (this.detikBerjalan < LAB_BALANCE.jedaAwalDetik) return null;
      const menunggu = this.queue.filter((q) => q.racikanId !== null).length;
      if (menunggu >= LAB_BALANCE.maksRacikanAntre) return null;
      if (Math.random() >= LAB_BALANCE.peluangRacikan[this.difficulty]) return null;
    }
    return pilihResepAcak(this.difficulty).id;
  }

  private infoRacikan(
    pt: KasirPatientOrder,
  ): { resepId: string; nama: string; bentuk: NonNullable<ReturnType<typeof ambilResep>>["bentuk"] } | null {
    if (!pt.racikanId) return null;
    const resep = ambilResep(pt.racikanId);
    if (!resep) return null;
    return { resepId: resep.id, nama: resep.nama, bentuk: resep.bentuk };
  }

  public getPermintaanRacik(): PermintaanRacik | null {
    if (this.stage !== "compounding") return null;
    const pt = this.getActivePatient();
    if (!pt?.racikanId) return null;
    return { kode: pt.ticketCode, resepId: pt.racikanId, pemesan: pt.patientName };
  }

  public onRacikSelesai(
    hasil: { kode: string; resepId: string; bintang: 1 | 2 | 3 },
    callbacks: RoleControllerCallbacks,
  ): void {
    const pt = this.getActivePatient();
    if (
      this.stage !== "compounding" ||
      !pt ||
      pt.ticketCode !== hasil.kode ||
      pt.racikanId !== hasil.resepId
    ) {
      return;
    }
    this.racikanBintang = hasil.bintang;
    this.stage = "delivering_compound";
    callbacks.requestHudSync();
  }

  private serahkanRacikan(
    pt: KasirPatientOrder,
    bintang: 1 | 2 | 3,
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();
    const efek = LAB_BALANCE.efek[bintang];
    callbacks.recordServed();
    if (bintang === 1) callbacks.recordMistake(false);
    callbacks.applyStats({
      moral: efek.moral,
      uang: efek.uang,
      kacau: efek.kacau,
      stamina: efek.stamina,
    });
    callbacks.showToast(
      formatTemplate(
        bintang === 1 && pt.spriteId === "kahoca"
          ? dict.lab.toastDiserahkanKahoca1
          : dict.lab.toastDiserahkan[bintang],
        {
          pemesan: pt.patientName,
          nama: ambilResep(pt.racikanId ?? "")?.nama ?? "",
        },
      ),
    );
    this.removeAndSendPatientToExit(pt, this.lastWalkable, this.lastSeats);
    this.resetActiveWorkflow();
    callbacks.requestHudSync();
  }

  public getBantuanLoket(): { tokoh: "towa"; titik: TitikKerjaStaf } | null {
    return this.loket2Dibuka ? { tokoh: "towa", titik: TITIK_LOKET2_STAF } : null;
  }

  public setPembantuLoketSiap(siap: boolean): void {
    this.pembantuLoketSiap = siap;
  }

  /**
   * Loket 2 dibuka saat antrean mencapai ambang dan ditutup lagi setelah antrean reda dan
   * pasien terakhirnya selesai. Rekan hanya memanggil pasien bila ia sudah berdiri di loket;
   * pasien yang dilayaninya keluar tanpa mengubah stat atau skor pemain.
   */
  private updateLoket2(
    dt: number,
    walkable: readonly (readonly boolean[])[],
    seats: WaitingSeat[],
    callbacks: RoleControllerCallbacks,
    dict: ReturnType<typeof getDictionary>,
  ): void {
    const b = KASIR_BALANCE.bantuanLoket;
    if (this.tutorialMode) {
      this.loket2Dibuka = false;
      return;
    }
    const ambang = b.ambangAntrean[this.difficulty];
    if (!this.loket2Dibuka && this.queue.length >= ambang) {
      this.loket2Dibuka = true;
      callbacks.showToast(dict.gameplay.toastLoket2Dibuka);
      callbacks.requestHudSync();
    } else if (
      this.loket2Dibuka &&
      this.pasienLoket2 === null &&
      this.queue.length < Math.max(2, ambang - 1)
    ) {
      this.loket2Dibuka = false;
    }

    const p2 = this.pasienLoket2;
    if (p2) {
      this.stepPatientStateMachine(p2, -1, dt, walkable, seats);
      if (p2.phase === "served" && !p2.moving && p2.path.length === 0) {
        p2.facing = "up";
        // Rekan dipanggil pergi (mis. menyampaikan pesan): pasien menunggu di loket
        if (this.pembantuLoketSiap) this.sisaLayanLoket2 -= dt;
        if (this.sisaLayanLoket2 <= 0) {
          this.pasienLoket2 = null;
          this.removeAndSendPatientToExit(p2, walkable, seats);
          callbacks.showToast(
            formatTemplate(dict.gameplay.toastLoket2Selesai, { patient: p2.patientName }),
          );
          callbacks.requestHudSync();
        }
      }
      return;
    }

    if (!this.loket2Dibuka || !this.pembantuLoketSiap) return;
    // Pasien kedua di antrean (pasien terdepan tetap untuk pemain) yang sudah menunggu
    for (let i = 1; i < this.queue.length; i += 1) {
      const pt = this.queue[i];
      if (!pt || pt.id === this.activePatientId) continue;
      const siapDipanggil =
        (pt.phase === "seated" && pt.seatedDuration >= MIN_SEATED_BEFORE_CALL_SECONDS) ||
        (pt.phase === "arriving" && pt.seatId === null && !pt.moving && pt.path.length === 0);
      if (!siapDipanggil) continue;
      this.queue.splice(i, 1);
      this.pasienLoket2 = pt;
      this.sisaLayanLoket2 = b.lamaLayanDetik[this.difficulty];
      this.promotePatientToCounterNow(pt, walkable, seats, COUNTER2_FRONT_SLOT);
      callbacks.requestHudSync();
      return;
    }
  }

  public getOnboardingContext(): ReturnType<
    NonNullable<RoleSessionController["getOnboardingContext"]>
  > {
    const pt = this.getActivePatient() ?? this.queue[0];
    const frontReady =
      pt !== undefined &&
      (pt.phase === "served" || pt.phase === "toCounter" || pt.phase === "standing");
    return {
      stage: this.stage,
      hasOrder: this.stage === "waiting_rx" ? frontReady : pt !== undefined,
      requiresColdChain: Boolean(pt?.drug.requiresColdChain && !pt.racikanId),
      isCompounding: this.stage === "compounding",
      isWholesaleCompounding: false,
      loket2Active: this.loket2Dibuka,
    };
  }

  private resetActiveWorkflow(): void {
    this.racikanBintang = null;
    this.stage = "waiting_rx";
    this.activePatientId = null;
    this.carriedDrug = null;
    this.shelfOptions = [];
    this.shelfErrorBanner = null;
    this.counselingOptions = [];
    this.modalKind = "none";
  }
}
