import {
  type DifficultyId,
  KASIR_BALANCE,
  ROLE_WORKFLOW_BALANCE,
} from "@/lib/game/balance";
import {
  buildShelfSelectionPool,
  DRUGS,
  type DrugEntry,
  getDrugById,
} from "@/lib/game/drugs";
import type {
  ActiveGameplayModal,
  ActiveOrderHudChip,
  CounselingOptionView,
  GameplayModalAction,
  QueuedVisualNpc,
  RoleControllerCallbacks,
  RoleSessionController,
  ShelfOptionView,
} from "@/lib/game/gameplay-types";
import { formatTemplate, getDictionary } from "@/lib/i18n";
import type { RoleRoomLayout, StationLabelKey } from "./types";

export const RAWAT_INAP_ROOM_LAYOUT: RoleRoomLayout = {
  role: "rawat_inap",
  spawn: { col: 9, row: 5 },
  defaultFloor: "mint",
  wallStyle: "hospitalMint",
  zones: [
    { col: 1, row: 2, widthTiles: 3, heightTiles: 3, theme: "wood" },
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
      id: "phone",
      labelKey: "phone",
      kind: "phone",
      col: 15,
      row: 2,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 16, row: 3 },
      solid: true,
      accentHex: "#E4B03E",
    },
    {
      id: "wardTrolley",
      labelKey: "wardTrolley",
      kind: "trolley",
      col: 4,
      row: 6,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 6, row: 5 },
      solid: true,
      accentHex: "#3A5BA0",
    },
    {
      id: "nurseDesk",
      labelKey: "nurseDesk",
      kind: "counter",
      col: 12,
      row: 6,
      widthTiles: 5,
      heightTiles: 1,
      interactTile: { col: 14, row: 5 },
      solid: true,
      accentHex: "#5BB393",
    },
  ],
  props: [
    {
      id: "w-bed-1",
      sprite: "bedHospitalBlue",
      col: 2,
      row: 8,
      widthTiles: 1.1,
      heightTiles: 1.6,
      solid: true,
      offsetY: -14,
    },
    {
      id: "w-iv-1",
      sprite: "ivStand",
      col: 3,
      row: 8,
      widthTiles: 0.55,
      heightTiles: 1.5,
      solid: true,
      offsetY: -14,
    },
  ],
  seats: [
    {
      id: "ri-seat-1",
      tile: { col: 7, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 7, row: 7 },
      style: "hospitalBenchBlue",
      benchPart: "leftHalf",
    },
    {
      id: "ri-seat-2",
      tile: { col: 8, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 8, row: 7 },
      style: "hospitalBenchBlue",
      benchPart: "rightHalf",
    },
    {
      id: "ri-seat-3",
      tile: { col: 10, row: 8 },
      facing: "left",
      seatOffset: { x: 2, y: -3 },
      approachTile: { col: 9, row: 8 },
      style: "armchairBrown",
      benchPart: "single",
    },
  ],
  patients: [
    {
      id: "w-rime",
      patientId: "rime",
      spawn: { col: 8, row: 7 },
      waypoints: [
        { col: 8, row: 7 },
        { col: 11, row: 7 },
        { col: 6, row: 9 },
      ],
      defaultFacing: "up",
    },
    {
      id: "w-kahoca",
      patientId: "kahoca",
      spawn: { col: 5, row: 9 },
      waypoints: [
        { col: 5, row: 9 },
        { col: 9, row: 9 },
      ],
      defaultFacing: "up",
    },
  ],
  staffAndVehicles: [
    // Suster Ciel & Suster Sooda — dua perawat yang selalu bersama di INPATIENT DESK
    { id: "ciel", assetId: "npc-ciel", col: 12, row: 7, facingRow: 3 },
    { id: "sooda", assetId: "npc-sooda", col: 13, row: 7, facingRow: 3 },
    { id: "d1", assetId: "npc-don", col: 15, row: 8, facingRow: 3 },
  ],
  rutinitasStaf: {
    // Suster Ciel: periksa pasien di ranjang, siapkan troli obat, ambil stok bangsal
    ciel: [
      { col: 1, row: 8, hadap: 2, aktivitas: "melayani", sibuk: true },
      { col: 5, row: 7, hadap: 3, aktivitas: "stok", sibuk: false },
      { col: 11, row: 3, hadap: 3, aktivitas: "stok", sibuk: false },
    ],
    // Suster Sooda: periksa pasien yang menunggu dan pasien ranjang, siapkan troli
    sooda: [
      { col: 9, row: 7, hadap: 0, aktivitas: "melayani", sibuk: true },
      { col: 4, row: 9, hadap: 1, aktivitas: "melayani", sibuk: true },
      { col: 6, row: 7, hadap: 3, aktivitas: "stok", sibuk: false },
    ],
    // Doc Don: visite pasien ranjang dan pasien di kursi tunggu
    d1: [
      { col: 2, row: 7, hadap: 0, aktivitas: "melayani", sibuk: true },
      { col: 9, row: 9, hadap: 3, aktivitas: "melayani", sibuk: true },
      { col: 16, row: 7, hadap: 0, aktivitas: "catat", sibuk: false },
    ],
  },
};

type InpatientStage =
  | "phone_consult"
  | "check_order"
  | "pick_drug"
  | "load_trolley";

interface InpatientWardOrder {
  id: string;
  orderCode: string;
  wardName: string;
  drug: DrugEntry;
  isStatOrder: boolean;
  requiresPhoneConsult: boolean;
  phoneConsultDone: boolean;
  patienceRemaining: number;
  patienceMax: number;
}

function buildShuffledCounselingChoices(drug: DrugEntry): {
  options: CounselingOptionView[];
  correctOptionIndex: number;
} {
  const entries = [
    { text: drug.correctAnswer.id, isCorrect: true },
    { text: drug.wrongAnswers.id[0], isCorrect: false },
    { text: drug.wrongAnswers.id[1], isCorrect: false },
  ];
  for (let i = entries.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = entries[i];
    const b = entries[j];
    if (a && b) {
      entries[i] = b;
      entries[j] = a;
    }
  }
  let correctOptionIndex = 0;
  const options: CounselingOptionView[] = entries.map((item, idx) => {
    if (item.isCorrect) {
      correctOptionIndex = idx;
    }
    return { index: idx, text: item.text };
  });
  return { options, correctOptionIndex };
}

export class RawatInapRoleController implements RoleSessionController {
  private readonly difficulty: DifficultyId;
  private readonly orders: InpatientWardOrder[] = [];
  private spawnTimerSeconds: number =
    ROLE_WORKFLOW_BALANCE.initialSpawnDelaySeconds;
  private orderSequence = 0;

  private stage: InpatientStage = "check_order";
  private orderModalOpen = false;
  private shelfModalOpen = false;
  private shelfOptions: ShelfOptionView[] = [];
  private shelfErrorBanner: string | null = null;

  private phoneModalOpen = false;
  private phoneOptions: CounselingOptionView[] = [];
  private phoneCorrectIndex = 0;
  private phoneRemainingSeconds = 0;
  private phoneTotalSeconds = 0;

  constructor(difficulty: DifficultyId) {
    this.difficulty = difficulty;
  }

  public update(
    dt: number,
    _walkable: readonly (readonly boolean[])[],
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();

    // Hitung mundur timer konsultasi telepon dosis klinis bila sedang terbuka
    if (this.phoneModalOpen && this.orders[0]) {
      this.phoneRemainingSeconds = Math.max(0, this.phoneRemainingSeconds - dt);
      if (this.phoneRemainingSeconds <= 0) {
        const active = this.orders[0];
        this.phoneModalOpen = false;
        active.phoneConsultDone = true;
        this.stage = "check_order";
        this.orderModalOpen = true;
        callbacks.recordCounselingResult(false);
        callbacks.recordMistake(false);
        callbacks.applyStats({
          moral: -KASIR_BALANCE.penalties.counselingWrongMoral,
          kacau: KASIR_BALANCE.penalties.counselingWrongKacau,
        });
        callbacks.showToast(dict.gameplay.toastCounselingTimeout);
        callbacks.requestHudSync();
      }
      return;
    }

    // Spawn order bangsal baru secara berkala
    if (this.orders.length < ROLE_WORKFLOW_BALANCE.maxPendingOrders) {
      this.spawnTimerSeconds -= dt;
      if (this.spawnTimerSeconds <= 0) {
        const wasEmpty = this.orders.length === 0;
        this.spawnWardOrder();
        if (wasEmpty) {
          this.syncStageForFrontOrder();
        }
        this.spawnTimerSeconds =
          ROLE_WORKFLOW_BALANCE.spawnIntervalSeconds[this.difficulty];
        callbacks.requestHudSync();
      }
    }

    const modalBusy =
      this.orderModalOpen || this.shelfModalOpen || this.phoneModalOpen;

    for (let i = this.orders.length - 1; i >= 0; i -= 1) {
      const ord = this.orders[i];
      if (!ord) continue;
      if (i === 0 && modalBusy) continue;

      ord.patienceRemaining -= dt;
      if (ord.patienceRemaining <= 0) {
        this.orders.splice(i, 1);
        if (i === 0) {
          this.resetActiveModalState();
          this.syncStageForFrontOrder();
        }
        callbacks.recordWalkout();
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.expiredOrderMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.expiredOrderKacau,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastOrderExpired, {
            code: ord.orderCode,
            target: ord.wardName,
          }),
        );
        callbacks.requestHudSync();
      }
    }
  }

  public onStationInteract(
    stationId: string,
    _stationLabelKey: StationLabelKey,
    callbacks: RoleControllerCallbacks,
  ): void {
    if (stationId === "pantry") return;
    const dict = getDictionary();
    const active = this.orders[0];

    if (!active) {
      callbacks.showToast(dict.gameplay.toastNoActiveOrderYet);
      return;
    }

    if (this.stage === "phone_consult") {
      if (stationId === "phone") {
        const built = buildShuffledCounselingChoices(active.drug);
        this.phoneOptions = built.options;
        this.phoneCorrectIndex = built.correctOptionIndex;
        const limit = KASIR_BALANCE.counselingTimeLimitSeconds[this.difficulty];
        this.phoneTotalSeconds = limit;
        this.phoneRemainingSeconds = limit;
        this.phoneModalOpen = true;
        callbacks.requestHudSync();
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
      return;
    }

    if (this.stage === "check_order") {
      if (stationId === "nurseDesk" || stationId === "phone") {
        this.orderModalOpen = true;
        callbacks.requestHudSync();
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
      return;
    }

    if (this.stage === "pick_drug") {
      if (stationId === "shelf") {
        const pool = buildShelfSelectionPool(
          active.drug.id,
          KASIR_BALANCE.shelfGridSize,
        );
        this.shelfOptions = pool.map((drug) => ({ drug, disabled: false }));
        this.shelfErrorBanner = null;
        this.shelfModalOpen = true;
        callbacks.requestHudSync();
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
      return;
    }

    if (this.stage === "load_trolley") {
      if (stationId === "wardTrolley") {
        const finished = active;
        this.orders.shift();
        this.resetActiveModalState();
        this.syncStageForFrontOrder();

        const moneyGain =
          ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoney +
          (finished.isStatOrder
            ? ROLE_WORKFLOW_BALANCE.rewards.statBonusMoney
            : 0);

        callbacks.applyStats({
          stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
          uang: moneyGain,
          moral: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoral,
          kacau: -ROLE_WORKFLOW_BALANCE.rewards.taskCompleteKacauRelief,
        });
        callbacks.recordServed();
        callbacks.showToast(
          formatTemplate(dict.gameplay.inpatientToastDelivered, {
            ward: finished.wardName,
          }),
        );
        callbacks.requestHudSync();
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
    }
  }

  public onNpcClicked(): null {
    return null;
  }

  public handleModalAction(
    action: GameplayModalAction,
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();
    const active = this.orders[0];

    if (action.type === "close_modal") {
      this.orderModalOpen = false;
      this.shelfModalOpen = false;
      this.shelfErrorBanner = null;
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "answer_counseling" && this.phoneModalOpen && active) {
      this.phoneModalOpen = false;
      active.phoneConsultDone = true;
      const isCorrect = action.optionIndex === this.phoneCorrectIndex;

      if (isCorrect) {
        callbacks.recordCounselingResult(true);
        callbacks.applyStats({
          moral: KASIR_BALANCE.rewards.counselingCorrectMoral,
          uang: KASIR_BALANCE.rewards.counselingCorrectMoney,
          kacau: -KASIR_BALANCE.rewards.counselingCorrectKacauRelief,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastCounselingCorrect, {
            patient: active.wardName,
          }),
        );
      } else {
        callbacks.recordCounselingResult(false);
        callbacks.recordMistake(false);
        callbacks.applyStats({
          moral: -KASIR_BALANCE.penalties.counselingWrongMoral,
          kacau: KASIR_BALANCE.penalties.counselingWrongKacau,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastCounselingWrong, {
            correctHint: active.drug.correctAnswer.id,
          }),
        );
      }

      // Lanjut otomatis membuka slip order bangsal seusai telepon klinis
      this.stage = "check_order";
      this.orderModalOpen = true;
      callbacks.requestHudSync();
      return;
    }

    if (
      action.type === "accept_inpatient_order" &&
      this.orderModalOpen &&
      active
    ) {
      this.orderModalOpen = false;
      this.stage = "pick_drug";
      callbacks.applyStats({
        stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
      });
      callbacks.showToast(
        formatTemplate(dict.gameplay.inpatientToastOrderAccepted, {
          code: active.orderCode,
          doses: active.drug.unitDose24h,
          drug: active.drug.nameWithStrength,
          ward: active.wardName,
        }),
      );
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "pick_shelf_drug" && this.shelfModalOpen && active) {
      const opt = this.shelfOptions.find((o) => o.drug.id === action.drugId);
      if (!opt || opt.disabled) return;

      if (opt.drug.id === active.drug.id) {
        this.shelfModalOpen = false;
        this.shelfErrorBanner = null;
        this.stage = "load_trolley";
        callbacks.applyStats({
          stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.inpatientTaskLoadTrolley, {
            drug: active.drug.nameWithStrength,
            doses: active.drug.unitDose24h,
          }),
        );
        callbacks.requestHudSync();
        return;
      }

      opt.disabled = true;
      const trapDrug = getDrugById(active.drug.lookAlikeTrapId);
      const isLasa =
        opt.drug.id === active.drug.lookAlikeTrapId ||
        active.drug.id === opt.drug.lookAlikeTrapId ||
        trapDrug?.id === opt.drug.id;

      const errMsg = formatTemplate(
        isLasa
          ? dict.gameplay.toastLasaTrapError
          : dict.gameplay.toastWrongDrugError,
        {
          picked: opt.drug.nameWithStrength,
          target: active.drug.nameWithStrength,
        },
      );
      this.shelfErrorBanner = errMsg;
      callbacks.recordMistake(isLasa);
      callbacks.applyStats({
        moral: -(isLasa
          ? KASIR_BALANCE.penalties.wrongLasaMoral
          : KASIR_BALANCE.penalties.wrongGenericMoral),
        kacau: isLasa
          ? KASIR_BALANCE.penalties.wrongLasaKacau
          : KASIR_BALANCE.penalties.wrongGenericKacau,
      });
      callbacks.showToast(errMsg);
      callbacks.requestHudSync();
    }
  }

  public getCurrentTaskText(): string {
    const dict = getDictionary();
    const active = this.orders[0];
    if (!active) {
      return dict.roles.rawat_inap.defaultTask;
    }
    if (this.stage === "phone_consult") {
      return formatTemplate(dict.gameplay.inpatientTaskPhoneConsult, {
        ward: active.wardName,
        code: active.orderCode,
      });
    }
    if (this.stage === "check_order") {
      return formatTemplate(dict.gameplay.inpatientTaskCheckOrder, {
        station: dict.stations.nurseDesk,
        ward: active.wardName,
      });
    }
    if (this.stage === "pick_drug") {
      return formatTemplate(dict.gameplay.inpatientTaskPickDrug, {
        drug: active.drug.nameWithStrength,
        storage: dict.stations.shelf,
        ward: active.wardName,
      });
    }
    return formatTemplate(dict.gameplay.inpatientTaskLoadTrolley, {
      drug: active.drug.nameWithStrength,
      doses: active.drug.unitDose24h,
    });
  }

  public getActiveModal(): ActiveGameplayModal {
    const active = this.orders[0];
    if (!active) return { kind: "none" };

    if (this.phoneModalOpen) {
      return {
        kind: "counseling",
        ticketCode: active.orderCode,
        patientName: active.wardName,
        drug: active.drug,
        question: active.drug.question.id,
        options: this.phoneOptions,
        remainingSeconds: Math.ceil(this.phoneRemainingSeconds),
        totalSeconds: this.phoneTotalSeconds,
      };
    }

    if (this.orderModalOpen) {
      return {
        kind: "rawat_inap_order",
        orderCode: active.orderCode,
        wardName: active.wardName,
        isStatOrder: active.isStatOrder,
        drug: active.drug,
        requiredDoses24h: active.drug.unitDose24h,
      };
    }

    if (this.shelfModalOpen) {
      return {
        kind: "shelf",
        ticketCode: active.orderCode,
        requesterLabel: active.wardName,
        targetDrug: active.drug,
        isColdChainStation: active.drug.requiresColdChain,
        options: this.shelfOptions,
        errorBanner: this.shelfErrorBanner,
      };
    }

    return { kind: "none" };
  }

  public getActiveOrderChip(): ActiveOrderHudChip | null {
    const active = this.orders[0];
    if (!active) return null;
    return {
      code: active.isStatOrder ? `${active.orderCode} · STAT` : active.orderCode,
      title: `${active.drug.nameWithStrength} (${active.drug.unitDose24h}×/24h)`,
      subtitle: active.wardName,
      accentHex: active.isStatOrder ? "#C83E37" : active.drug.boxBandHex,
    };
  }

  public getQueuedCount(): number {
    return this.orders.length;
  }

  public getHighlightedStationIds(): readonly string[] {
    const active = this.orders[0];
    if (!active) return [];
    if (this.stage === "phone_consult") return ["phone"];
    if (this.stage === "check_order") return ["nurseDesk"];
    if (this.stage === "pick_drug") return ["shelf"];
    return ["wardTrolley"];
  }

  public getCarriedItemBadge(): { label: string; colorHex: string } | null {
    const active = this.orders[0];
    if (!active || this.stage !== "load_trolley") return null;
    return {
      label: `UD ${active.drug.unitDose24h}× ${active.orderCode}`,
      colorHex: active.drug.boxBandHex,
    };
  }

  public getVisualNpcs(): readonly QueuedVisualNpc[] {
    return [];
  }

  public isPhoneCallPending(): boolean {
    return (
      this.stage === "phone_consult" &&
      !this.phoneModalOpen &&
      this.orders.length > 0
    );
  }

  public onPhoneCallMissed(callbacks: RoleControllerCallbacks): void {
    const active = this.orders[0];
    if (!active || this.stage !== "phone_consult") return;
    // Konsultasi terlewat: order tetap lanjut ke cek slip, tercatat sebagai kesalahan
    active.phoneConsultDone = true;
    this.stage = "check_order";
    callbacks.recordCounselingResult(false);
    callbacks.recordMistake(false);
    callbacks.requestHudSync();
  }

  private resetActiveModalState(): void {
    this.orderModalOpen = false;
    this.shelfModalOpen = false;
    this.shelfOptions = [];
    this.shelfErrorBanner = null;
    this.phoneModalOpen = false;
  }

  private syncStageForFrontOrder(): void {
    const front = this.orders[0];
    if (!front) {
      this.stage = "check_order";
      return;
    }
    this.stage =
      front.requiresPhoneConsult && !front.phoneConsultDone
        ? "phone_consult"
        : "check_order";
  }

  private spawnWardOrder(): void {
    const dict = getDictionary();
    this.orderSequence += 1;
    const seq = this.orderSequence;
    const drug =
      DRUGS[Math.floor(Math.random() * DRUGS.length)] ?? DRUGS[0];
    if (!drug) return;

    const wards = dict.gameplay.wardNames;
    const wardName =
      wards[Math.floor(Math.random() * wards.length)] ??
      "Inpatient Ward 2A (Internal Medicine)";
    const isIcu = wardName.includes("STAT") || wardName.includes("ICU");
    const isStatOrder =
      isIcu ||
      Math.random() < ROLE_WORKFLOW_BALANCE.rawatInapStatProbability;
    const requiresPhoneConsult =
      seq % ROLE_WORKFLOW_BALANCE.rawatInapPhoneOrderEveryN === 0;

    const basePatience =
      ROLE_WORKFLOW_BALANCE.orderPatienceSeconds[this.difficulty];
    const maxPatience = Math.round(
      basePatience *
        (isStatOrder ? ROLE_WORKFLOW_BALANCE.statOrderPatienceFactor : 1),
    );

    this.orders.push({
      id: `ri-order-${seq}`,
      orderCode: `RI-${String(seq).padStart(2, "0")}`,
      wardName,
      drug,
      isStatOrder,
      requiresPhoneConsult,
      phoneConsultDone: false,
      patienceRemaining: maxPatience,
      patienceMax: maxPatience,
    });
  }
}
