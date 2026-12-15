import { adalahKahoca } from "@/lib/game/kahoca";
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
  GameplayModalAction,
  QueuedVisualNpc,
  RoleControllerCallbacks,
  RoleSessionController,
  ShelfOptionView,
} from "@/lib/game/gameplay-types";
import { formatTemplate, getDictionary } from "@/lib/i18n";
import type { RoleRoomLayout, StationLabelKey } from "./types";

export const VAS_ROOM_LAYOUT: RoleRoomLayout = {
  role: "vas",
  spawn: { col: 9, row: 5 },
  defaultFloor: "mint",
  wallStyle: "roomAqua",
  zones: [
    { col: 1, row: 2, widthTiles: 3, heightTiles: 3, theme: "wood" },
    { col: 1, row: 8, widthTiles: 18, heightTiles: 2, theme: "asphalt" },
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
      widthTiles: 6,
      heightTiles: 1,
      interactTile: { col: 9, row: 3 },
      solid: true,
      accentHex: "#3A5BA0",
    },
    {
      id: "fridge",
      labelKey: "fridge",
      kind: "fridge",
      col: 14,
      row: 2,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 15, row: 3 },
      solid: true,
      accentHex: "#325D79",
    },
    {
      id: "postDesk",
      labelKey: "postDesk",
      kind: "dock",
      col: 3,
      row: 6,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 5, row: 5 },
      solid: true,
      accentHex: "#E4B03E",
    },
    {
      id: "driveThru",
      labelKey: "driveThru",
      kind: "window",
      col: 11,
      row: 7,
      widthTiles: 5,
      heightTiles: 1,
      interactTile: { col: 13, row: 6 },
      solid: true,
      accentHex: "#5BB393",
    },
  ],
  props: [
    {
      id: "v-plant",
      sprite: "plantTall",
      col: 17,
      row: 6,
      widthTiles: 0.85,
      heightTiles: 0.9,
      solid: true,
      offsetY: 2,
    },
  ],
  seats: [
    {
      id: "vas-seat-1",
      tile: { col: 8, row: 6 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 8, row: 5 },
      style: "hospitalBenchRed",
      benchPart: "leftHalf",
    },
    {
      id: "vas-seat-2",
      tile: { col: 9, row: 6 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 9, row: 5 },
      style: "hospitalBenchRed",
      benchPart: "rightHalf",
    },
  ],
  // Pasien hanya menunggu di ruang tunggu Kasir; ruangan ini tidak punya pasien latar
  patients: [],
  staffAndVehicles: [
    {
      id: "car1",
      assetId: "npc-drive-thru-car",
      col: 13,
      row: 8,
      facingRow: 0,
      variantCol: 0,
    },
    // Kurir Ezra menunggu paket di meja MAIL RX
    { id: "ezra", assetId: "npc-ezra", col: 2, row: 7, facingRow: 3 },
  ],
  rutinitasStaf: {
    // Kurir Ezra (D-42): ambil paket obat siap kirim di rak, taruh di meja MAIL RX untuk disortir,
    // ambil paket dari meja MAIL RX lalu serahkan ke mobil di drive-thru
    ezra: [
      { col: 7, row: 3, hadap: 3, aktivitas: "stok", sibuk: false, paket: "ambil" },
      { col: 5, row: 7, hadap: 3, aktivitas: "antar", sibuk: false, paket: "taruh", simpanPaket: true },
      { col: 4, row: 7, hadap: 3, aktivitas: "stok", sibuk: false, paket: "ambil" },
      { col: 14, row: 6, hadap: 0, aktivitas: "antar", sibuk: true, paket: "taruh" },
    ],
  },
};

type VasStage = "pick_drug" | "verify_handover";

interface VasServiceOrder {
  id: string;
  orderCode: string;
  channel: "drive_thru" | "mail_rx";
  patientName: string;
  mismatchSpeakerName: string;
  identityMatches: boolean;
  drug: DrugEntry;
  patienceRemaining: number;
  patienceMax: number;
}

const COLD_CHAIN_DRUGS: readonly DrugEntry[] = DRUGS.filter(
  (d) => d.requiresColdChain,
);
const ROOM_TEMP_DRUGS: readonly DrugEntry[] = DRUGS.filter(
  (d) => !d.requiresColdChain,
);

export class VasRoleController implements RoleSessionController {
  private readonly difficulty: DifficultyId;
  private readonly orders: VasServiceOrder[] = [];
  private spawnTimerSeconds: number =
    ROLE_WORKFLOW_BALANCE.initialSpawnDelaySeconds;
  private orderSequence = 0;

  private stage: VasStage = "pick_drug";
  private shelfModalOpen = false;
  private shelfOptions: ShelfOptionView[] = [];
  private shelfErrorBanner: string | null = null;

  private verifyModalOpen = false;
  private verifyErrorBanner: string | null = null;

  constructor(difficulty: DifficultyId) {
    this.difficulty = difficulty;
  }

  public update(
    dt: number,
    _walkable: readonly (readonly boolean[])[],
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();

    if (this.orders.length < ROLE_WORKFLOW_BALANCE.maxPendingOrders) {
      this.spawnTimerSeconds -= dt;
      if (this.spawnTimerSeconds <= 0) {
        this.spawnVasOrder();
        this.spawnTimerSeconds =
          ROLE_WORKFLOW_BALANCE.spawnIntervalSeconds[this.difficulty];
        callbacks.requestHudSync();
      }
    }

    const modalBusy = this.shelfModalOpen || this.verifyModalOpen;
    for (let i = this.orders.length - 1; i >= 0; i -= 1) {
      const ord = this.orders[i];
      if (!ord) continue;
      if (i === 0 && modalBusy) continue;

      ord.patienceRemaining -= dt;
      if (ord.patienceRemaining <= 0) {
        this.orders.splice(i, 1);
        if (i === 0) {
          this.stage = "pick_drug";
          this.resetModals();
        }
        callbacks.recordWalkout();
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.expiredOrderMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.expiredOrderKacau,
        });
        callbacks.showToast(
          formatTemplate(
            adalahKahoca(ord.patientName)
              ? dict.gameplay.toastOrderExpiredKahoca
              : dict.gameplay.toastOrderExpired,
            { code: ord.orderCode, target: ord.patientName },
          ),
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

    if (this.stage === "pick_drug") {
      const targetStorage = active.drug.requiresColdChain ? "fridge" : "shelf";
      if (stationId === targetStorage) {
        const pool = buildShelfSelectionPool(
          active.drug.id,
          KASIR_BALANCE.shelfGridSize,
        );
        this.shelfOptions = pool.map((drug) => ({ drug, disabled: false }));
        this.shelfErrorBanner = null;
        this.shelfModalOpen = true;
        callbacks.requestHudSync();
      } else if (stationId === "shelf" && active.drug.requiresColdChain) {
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastNeedColdChain, {
            drug: active.drug.nameWithStrength,
          }),
        );
      } else if (stationId === "fridge" && !active.drug.requiresColdChain) {
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastNeedRegularShelf, {
            drug: active.drug.nameWithStrength,
          }),
        );
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
      return;
    }

    if (this.stage === "verify_handover") {
      const targetDesk =
        active.channel === "drive_thru" ? "driveThru" : "postDesk";
      if (stationId === targetDesk) {
        this.verifyErrorBanner = null;
        this.verifyModalOpen = true;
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
      this.resetModals();
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "pick_shelf_drug" && this.shelfModalOpen && active) {
      const opt = this.shelfOptions.find((o) => o.drug.id === action.drugId);
      if (!opt || opt.disabled) return;

      if (opt.drug.id === active.drug.id) {
        this.shelfModalOpen = false;
        this.shelfErrorBanner = null;
        this.stage = "verify_handover";
        callbacks.applyStats({
          stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
        });
        callbacks.showToast(this.getCurrentTaskText());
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
      return;
    }

    if (
      action.type === "resolve_vas_check" &&
      this.verifyModalOpen &&
      active
    ) {
      const expectedDecision: "approve_handover" | "flag_issue" =
        active.channel === "drive_thru"
          ? active.identityMatches
            ? "approve_handover"
            : "flag_issue"
          : active.drug.requiresColdChain
            ? "flag_issue"
            : "approve_handover";

      if (action.decision !== expectedDecision) {
        this.verifyErrorBanner = dict.gameplay.vasErrorWrongDecision;
        callbacks.recordMistake(false);
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.mistakeMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.mistakeKacau,
        });
        callbacks.showToast(dict.gameplay.vasErrorWrongDecision);
        callbacks.requestHudSync();
        return;
      }

      const finished = active;
      this.orders.shift();
      this.stage = "pick_drug";
      this.resetModals();

      callbacks.applyStats({
        stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
        uang: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoney,
        moral: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoral,
        kacau: -ROLE_WORKFLOW_BALANCE.rewards.taskCompleteKacauRelief,
      });
      callbacks.recordServed();
      callbacks.showToast(
        formatTemplate(dict.gameplay.vasToastSuccess, {
          code: finished.orderCode,
        }),
      );
      callbacks.requestHudSync();
    }
  }

  public getCurrentTaskText(): string {
    const dict = getDictionary();
    const active = this.orders[0];
    if (!active) {
      return dict.roles.vas.defaultTask;
    }
    if (this.stage === "pick_drug") {
      const storage = active.drug.requiresColdChain
        ? dict.stations.fridge
        : dict.stations.shelf;
      const channelLabel =
        active.channel === "drive_thru"
          ? dict.stations.driveThru
          : dict.stations.postDesk;
      return formatTemplate(dict.gameplay.vasTaskPickOrderDrug, {
        drug: active.drug.nameWithStrength,
        storage,
        channel: channelLabel,
        patient: active.patientName,
      });
    }
    if (active.channel === "drive_thru") {
      return formatTemplate(dict.gameplay.vasTaskVerifyDriveThru, {
        patient: active.patientName,
      });
    }
    return formatTemplate(dict.gameplay.vasTaskVerifyMail, {
      drug: active.drug.nameWithStrength,
    });
  }

  public getActiveModal(): ActiveGameplayModal {
    const dict = getDictionary();
    const active = this.orders[0];
    if (!active) return { kind: "none" };

    if (this.shelfModalOpen) {
      return {
        kind: "shelf",
        ticketCode: active.orderCode,
        requesterLabel: active.patientName,
        targetDrug: active.drug,
        isColdChainStation: active.drug.requiresColdChain,
        options: this.shelfOptions,
        errorBanner: this.shelfErrorBanner,
      };
    }

    if (this.verifyModalOpen) {
      const claimedSpeakerText =
        active.channel === "drive_thru"
          ? active.identityMatches
            ? formatTemplate(dict.gameplay.vasSpeakerMatch, {
                name: active.patientName,
              })
            : formatTemplate(dict.gameplay.vasSpeakerMismatch, {
                wrongName: active.mismatchSpeakerName,
              })
          : active.drug.requiresColdChain
            ? formatTemplate(dict.gameplay.vasMailColdChainNote, {
                drug: active.drug.nameWithStrength,
              })
            : formatTemplate(dict.gameplay.vasMailRegularNote, {
                drug: active.drug.nameWithStrength,
              });

      return {
        kind: "vas_verify",
        orderCode: active.orderCode,
        channel: active.channel,
        patientName: active.patientName,
        claimedSpeakerText,
        identityMatches: active.identityMatches,
        drug: active.drug,
        errorBanner: this.verifyErrorBanner,
      };
    }

    return { kind: "none" };
  }

  public getActiveOrderChip(): ActiveOrderHudChip | null {
    const dict = getDictionary();
    const active = this.orders[0];
    if (!active) return null;
    const channelBadge =
      active.channel === "drive_thru"
        ? dict.stations.driveThru
        : dict.stations.postDesk;
    return {
      code: `${active.orderCode} · ${channelBadge}`,
      title: active.drug.nameWithStrength,
      subtitle: active.patientName,
      accentHex: active.channel === "drive_thru" ? "#5BB393" : "#E4B03E",
    };
  }

  public getQueuedCount(): number {
    return this.orders.length;
  }

  public getHighlightedStationIds(): readonly string[] {
    const active = this.orders[0];
    if (!active) return [];
    if (this.stage === "pick_drug") {
      return [active.drug.requiresColdChain ? "fridge" : "shelf"];
    }
    return [active.channel === "drive_thru" ? "driveThru" : "postDesk"];
  }

  public getCarriedItemBadge(): { label: string; colorHex: string } | null {
    const active = this.orders[0];
    if (!active || this.stage !== "verify_handover") return null;
    return {
      label:
        active.channel === "drive_thru"
          ? `DT ${active.orderCode}`
          : `MAIL ${active.orderCode}`,
      colorHex: active.drug.boxBandHex,
    };
  }

  public getVisualNpcs(): readonly QueuedVisualNpc[] {
    return [];
  }

  private resetModals(): void {
    this.shelfModalOpen = false;
    this.shelfOptions = [];
    this.shelfErrorBanner = null;
    this.verifyModalOpen = false;
    this.verifyErrorBanner = null;
  }

  private spawnVasOrder(): void {
    const dict = getDictionary();
    this.orderSequence += 1;
    const seq = this.orderSequence;

    const channel: "drive_thru" | "mail_rx" =
      seq % 2 === 1 ? "drive_thru" : "mail_rx";

    let drug: DrugEntry | undefined;
    if (channel === "mail_rx" && COLD_CHAIN_DRUGS.length > 0) {
      const useColdChain =
        Math.random() < ROLE_WORKFLOW_BALANCE.vasMailColdChainProbability;
      const pool = useColdChain ? COLD_CHAIN_DRUGS : ROOM_TEMP_DRUGS;
      drug = pool[Math.floor(Math.random() * pool.length)] ?? DRUGS[0];
    } else {
      drug = DRUGS[Math.floor(Math.random() * DRUGS.length)] ?? DRUGS[0];
    }
    if (!drug) return;

    const names = dict.gameplay.patientNames;
    const patientIdx = (seq * 3) % names.length;
    const patientName = names[patientIdx] ?? "Kahoca";
    const mismatchSpeakerName =
      names[(patientIdx + 2) % names.length] ?? "Rime";

    const identityMatches =
      channel === "drive_thru"
        ? Math.random() < ROLE_WORKFLOW_BALANCE.vasDriveThruMatchProbability
        : true;

    const maxPatience =
      ROLE_WORKFLOW_BALANCE.orderPatienceSeconds[this.difficulty];

    this.orders.push({
      id: `vas-order-${seq}`,
      orderCode: `VS-${String(seq).padStart(2, "0")}`,
      channel,
      patientName,
      mismatchSpeakerName,
      identityMatches,
      drug,
      patienceRemaining: maxPatience,
      patienceMax: maxPatience,
    });
  }

  public getOnboardingContext(): ReturnType<
    NonNullable<RoleSessionController["getOnboardingContext"]>
  > {
    const active = this.orders[0];
    return {
      stage: this.stage,
      hasOrder: active !== undefined,
      requiresColdChain: Boolean(active?.drug.requiresColdChain),
      channel: active?.channel ?? null,
    };
  }
}
