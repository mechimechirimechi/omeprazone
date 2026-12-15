import {
  type DifficultyId,
  KASIR_BALANCE,
  LAB_BALANCE,
  ROLE_WORKFLOW_BALANCE,
} from "@/lib/game/balance";
import { e2ePaksaRacikan } from "@/lib/game/e2e";
import { ambilResep, pilihResepAcak } from "@/lib/game/recipes";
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
  PermintaanRacik,
  QueuedVisualNpc,
  RoleControllerCallbacks,
  RoleSessionController,
  ShelfOptionView,
} from "@/lib/game/gameplay-types";
import { formatTemplate, getDictionary } from "@/lib/i18n";
import type { RoleRoomLayout, StationLabelKey } from "./types";

export const PACKING_ROOM_LAYOUT: RoleRoomLayout = {
  role: "packing",
  spawn: { col: 9, row: 5 },
  defaultFloor: "sterile",
  wallStyle: "roomSlate",
  zones: [{ col: 1, row: 2, widthTiles: 3, heightTiles: 3, theme: "wood" }],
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
      id: "sinkPpe",
      labelKey: "sinkPpe",
      kind: "sink",
      col: 6,
      row: 2,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 8, row: 3 },
      solid: true,
      accentHex: "#325D79",
    },
    {
      id: "shelf",
      labelKey: "shelf",
      kind: "shelf",
      col: 12,
      row: 2,
      widthTiles: 6,
      heightTiles: 1,
      interactTile: { col: 15, row: 3 },
      solid: true,
      accentHex: "#3A5BA0",
    },
    {
      id: "packTable",
      labelKey: "packTable",
      kind: "desk",
      col: 5,
      row: 6,
      widthTiles: 5,
      heightTiles: 1,
      interactTile: { col: 7, row: 5 },
      solid: true,
      accentHex: "#B68952",
    },
    {
      id: "readyTray",
      labelKey: "readyTray",
      kind: "counter",
      col: 13,
      row: 6,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 15, row: 5 },
      solid: true,
      accentHex: "#5BB393",
    },
    {
      id: "labRacik",
      labelKey: "labRacik",
      kind: "lab",
      col: 4,
      row: 2,
      widthTiles: 2,
      heightTiles: 1,
      interactTile: { col: 5, row: 3 },
      solid: true,
      accentHex: "#7A5BA0",
    },
    {
      id: "perpustakaan",
      labelKey: "perpustakaan",
      kind: "library",
      col: 18,
      row: 2,
      widthTiles: 1,
      heightTiles: 1,
      interactTile: { col: 18, row: 3 },
      solid: true,
      accentHex: "#8A5A3C",
    },
  ],
  props: [
    {
      id: "pk-chair-1",
      sprite: "chairSwivelBlack",
      col: 6,
      row: 7,
      widthTiles: 0.8,
      heightTiles: 0.8,
      solid: true,
      offsetY: 4,
    },
    {
      id: "pk-chair-2",
      sprite: "chairSwivelBlack",
      col: 8,
      row: 7,
      widthTiles: 0.8,
      heightTiles: 0.8,
      solid: true,
      offsetY: 4,
    },
    {
      id: "pk-sofa",
      sprite: "sofaModernGrey",
      col: 2,
      row: 8,
      widthTiles: 3,
      heightTiles: 1.15,
      solid: true,
      offsetY: -6,
    },
    {
      id: "pk-lockers",
      sprite: "lockersWhite",
      col: 10,
      row: 2,
      widthTiles: 1,
      heightTiles: 1.2,
      solid: true,
      offsetY: -8,
    },
  ],
  seats: [
    {
      id: "packing-seat-1",
      tile: { col: 11, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 11, row: 7 },
      style: "hospitalBenchBlue",
      benchPart: "leftHalf",
    },
    {
      id: "packing-seat-2",
      tile: { col: 12, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 12, row: 7 },
      style: "hospitalBenchBlue",
      benchPart: "rightHalf",
    },
  ],
  // Pasien hanya menunggu di ruang tunggu Kasir; ruangan ini tidak punya pasien latar
  patients: [],
  staffAndVehicles: [],
};

type PackingStage = "pick_bulk" | "count_tablets" | "deliver_tray" | "racik";

interface PackingOrder {
  id: string;
  orderCode: string;
  drug: DrugEntry;
  targetCount: number;
  currentCount: number;
  patienceRemaining: number;
  patienceMax: number;
  /** Id resep bila order ini racikan (dibuat di Lab Racik), selain itu null. */
  racikanId: string | null;
  /** Kelipatan batch racikan (1 = biasa, 2–3 = racikan grosir). */
  racikanKali: number;
  racikanBintang: 1 | 2 | 3 | null;
}

const PREPACK_CANDIDATE_DRUGS: readonly DrugEntry[] = DRUGS.filter(
  (d) => !d.requiresColdChain,
);

export class PackingRoleController implements RoleSessionController {
  private readonly difficulty: DifficultyId;
  private readonly orders: PackingOrder[] = [];
  private spawnTimerSeconds: number =
    ROLE_WORKFLOW_BALANCE.initialSpawnDelaySeconds;
  private orderSequence = 0;
  private detikBerjalan = 0;

  private ppeReady = false;
  private stage: PackingStage = "pick_bulk";

  private shelfModalOpen = false;
  private shelfOptions: ShelfOptionView[] = [];
  private shelfErrorBanner: string | null = null;

  private countModalOpen = false;
  private countErrorBanner: string | null = null;

  constructor(difficulty: DifficultyId) {
    this.difficulty = difficulty;
  }

  public update(
    dt: number,
    _walkable: readonly (readonly boolean[])[],
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();
    this.detikBerjalan += dt;

    if (this.orders.length < ROLE_WORKFLOW_BALANCE.maxPendingOrders) {
      this.spawnTimerSeconds -= dt;
      if (this.spawnTimerSeconds <= 0) {
        this.spawnPackingOrder();
        this.spawnTimerSeconds =
          ROLE_WORKFLOW_BALANCE.spawnIntervalSeconds[this.difficulty];
        callbacks.requestHudSync();
      }
    }

    const modalBusy = this.shelfModalOpen || this.countModalOpen;
    for (let i = this.orders.length - 1; i >= 0; i -= 1) {
      const ord = this.orders[i];
      if (!ord) continue;
      if (i === 0 && modalBusy) continue;

      ord.patienceRemaining -= dt;
      if (ord.patienceRemaining <= 0) {
        this.orders.splice(i, 1);
        if (i === 0) {
          this.stage = this.tahapAwal();
          this.resetModals();
        }
        callbacks.recordWalkout();
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.expiredOrderMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.expiredOrderKacau,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastOrderExpired, {
            code: ord.orderCode,
            target: ord.drug.nameWithStrength,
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
    const dict = getDictionary();

    // Masuk Pantri mewajibkan cuci tangan & pemakaian PPE ulang sebelum mengemas lagi
    if (stationId === "pantry") {
      if (this.ppeReady) {
        this.ppeReady = false;
        this.resetModals();
        callbacks.showToast(dict.gameplay.packingToastPpeReset);
        callbacks.requestHudSync();
      }
      return;
    }

    if (stationId === "sinkPpe") {
      this.ppeReady = true;
      callbacks.applyStats({
        stamina: -Math.max(
          1,
          Math.round(ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost * 0.5),
        ),
      });
      callbacks.showToast(dict.gameplay.packingToastPpeReady);
      callbacks.requestHudSync();
      return;
    }

    if (!this.ppeReady) {
      callbacks.showToast(dict.gameplay.packingTaskSanitize);
      callbacks.requestHudSync();
      return;
    }

    const active = this.orders[0];
    if (!active) {
      callbacks.showToast(dict.gameplay.toastNoActiveOrderYet);
      return;
    }

    if (this.stage === "racik") {
      callbacks.showToast(
        formatTemplate(dict.lab.toastPakaiLab, { kode: active.orderCode }),
      );
      return;
    }

    if (this.stage === "pick_bulk") {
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

    if (this.stage === "count_tablets") {
      if (stationId === "packTable") {
        this.countErrorBanner = null;
        this.countModalOpen = true;
        callbacks.requestHudSync();
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
      return;
    }

    if (this.stage === "deliver_tray") {
      if (stationId === "readyTray") {
        const finished = active;
        this.orders.shift();
        this.stage = this.tahapAwal();
        this.resetModals();

        if (finished.racikanId && finished.racikanBintang) {
          const bintang = finished.racikanBintang;
          const efek = LAB_BALANCE.efek[bintang];
          const bonusGrosir =
            bintang >= 2
              ? (finished.racikanKali - 1) * LAB_BALANCE.grosir.bonusUangPerKali
              : 0;
          callbacks.recordServed();
          if (bintang === 1) callbacks.recordMistake(false);
          callbacks.applyStats({
            moral: efek.moral,
            uang: efek.uang + bonusGrosir,
            kacau: efek.kacau,
            stamina: efek.stamina,
          });
          callbacks.showToast(
            formatTemplate(dict.lab.toastDiserahkan[bintang], {
              pemesan: finished.orderCode,
              nama: ambilResep(finished.racikanId)?.nama ?? "",
            }),
          );
          callbacks.requestHudSync();
          return;
        }

        callbacks.applyStats({
          stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
          uang: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoney,
          moral: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoral,
          kacau: -ROLE_WORKFLOW_BALANCE.rewards.taskCompleteKacauRelief,
        });
        callbacks.recordServed();
        callbacks.showToast(
          formatTemplate(dict.gameplay.packingToastDelivered, {
            code: finished.orderCode,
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
        active.currentCount = 0;
        this.stage = "count_tablets";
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
      action.type === "adjust_packing_count" &&
      this.countModalOpen &&
      active
    ) {
      active.currentCount = Math.max(
        0,
        Math.min(99, active.currentCount + action.delta),
      );
      this.countErrorBanner = null;
      callbacks.requestHudSync();
      return;
    }

    if (
      action.type === "submit_packing_pouch" &&
      this.countModalOpen &&
      active
    ) {
      if (active.currentCount !== active.targetCount) {
        const errMsg = formatTemplate(dict.gameplay.packingErrorMismatch, {
          current: active.currentCount,
          target: active.targetCount,
        });
        this.countErrorBanner = errMsg;
        callbacks.recordMistake(false);
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.mistakeMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.mistakeKacau,
        });
        callbacks.showToast(errMsg);
        callbacks.requestHudSync();
        return;
      }

      this.countModalOpen = false;
      this.countErrorBanner = null;
      this.stage = "deliver_tray";
      callbacks.applyStats({
        stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
      });
      callbacks.showToast(
        formatTemplate(dict.gameplay.packingTaskDeliverTray, {
          code: active.orderCode,
          drug: active.drug.nameWithStrength,
        }),
      );
      callbacks.requestHudSync();
    }
  }

  public getCurrentTaskText(): string {
    const dict = getDictionary();
    if (!this.ppeReady) {
      return dict.gameplay.packingTaskSanitize;
    }
    const active = this.orders[0];
    if (!active) {
      return dict.roles.packing.defaultTask;
    }
    if (active.racikanId) {
      const nama = ambilResep(active.racikanId)?.nama ?? active.racikanId;
      if (this.stage === "racik") {
        return formatTemplate(
          active.racikanKali > 1 ? dict.lab.taskRacikGrosir : dict.lab.taskRacik,
          { nama, pemesan: active.orderCode, kali: active.racikanKali },
        );
      }
      return formatTemplate(dict.lab.taskSerahPacking, {
        kode: active.orderCode,
      });
    }
    if (this.stage === "pick_bulk") {
      return formatTemplate(dict.gameplay.packingTaskPickBulk, {
        drug: active.drug.nameWithStrength,
        storage: dict.stations.shelf,
        code: active.orderCode,
      });
    }
    if (this.stage === "count_tablets") {
      return formatTemplate(dict.gameplay.packingTaskCountTablets, {
        count: active.targetCount,
        drug: active.drug.nameWithStrength,
      });
    }
    return formatTemplate(dict.gameplay.packingTaskDeliverTray, {
      code: active.orderCode,
      drug: active.drug.nameWithStrength,
    });
  }

  public getActiveModal(): ActiveGameplayModal {
    const active = this.orders[0];
    if (!active) return { kind: "none" };

    if (this.shelfModalOpen) {
      return {
        kind: "shelf",
        ticketCode: active.orderCode,
        requesterLabel: active.orderCode,
        targetDrug: active.drug,
        isColdChainStation: false,
        options: this.shelfOptions,
        errorBanner: this.shelfErrorBanner,
      };
    }

    if (this.countModalOpen) {
      return {
        kind: "packing_count",
        orderCode: active.orderCode,
        drug: active.drug,
        targetCount: active.targetCount,
        currentCount: active.currentCount,
        errorBanner: this.countErrorBanner,
      };
    }

    return { kind: "none" };
  }

  public getActiveOrderChip(): ActiveOrderHudChip | null {
    const active = this.orders[0];
    if (!active) return null;
    const ppeTag = this.ppeReady ? "PPE OK" : "WAJIB PPE";
    if (active.racikanId) {
      return {
        code: `${active.orderCode} · ${ppeTag}`,
        title: ambilResep(active.racikanId)?.nama ?? active.racikanId,
        subtitle:
          active.racikanKali > 1
            ? formatTemplate(getDictionary().lab.chipRacikanGrosir, {
                kali: active.racikanKali,
              })
            : getDictionary().lab.chipRacikan,
        accentHex: "#7A5BA0",
      };
    }
    return {
      code: `${active.orderCode} · ${ppeTag}`,
      title: active.drug.nameWithStrength,
      subtitle: `Target Kemas: ${active.targetCount} unit`,
      accentHex: this.ppeReady ? "#B68952" : "#E4B03E",
    };
  }

  public getQueuedCount(): number {
    return this.orders.length;
  }

  public getHighlightedStationIds(): readonly string[] {
    if (!this.ppeReady) {
      return ["sinkPpe"];
    }
    const active = this.orders[0];
    if (!active) return [];
    if (this.stage === "racik") return ["labRacik"];
    if (this.stage === "pick_bulk") return ["shelf"];
    if (this.stage === "count_tablets") return ["packTable"];
    return ["readyTray"];
  }

  public getCarriedItemBadge(): { label: string; colorHex: string } | null {
    const active = this.orders[0];
    if (!active) return null;
    if (this.stage === "count_tablets") {
      return {
        label: `BULK ${active.orderCode}`,
        colorHex: active.drug.boxBandHex,
      };
    }
    if (this.stage === "deliver_tray" && active.racikanBintang) {
      return {
        label: `${getDictionary().lab.badgeBawa} ${"★".repeat(active.racikanBintang)}`,
        colorHex: "#7A5BA0",
      };
    }
    if (this.stage === "deliver_tray") {
      return {
        label: `POUCH ${active.orderCode} (${active.targetCount})`,
        colorHex: "#B68952",
      };
    }
    return null;
  }

  public getVisualNpcs(): readonly QueuedVisualNpc[] {
    return [];
  }

  private resetModals(): void {
    this.shelfModalOpen = false;
    this.shelfOptions = [];
    this.shelfErrorBanner = null;
    this.countModalOpen = false;
    this.countErrorBanner = null;
  }

  private spawnPackingOrder(): void {
    this.orderSequence += 1;
    const seq = this.orderSequence;

    const pool =
      PREPACK_CANDIDATE_DRUGS.length > 0 ? PREPACK_CANDIDATE_DRUGS : DRUGS;
    const drug = pool[Math.floor(Math.random() * pool.length)] ?? DRUGS[0];
    if (!drug) return;

    const quantities = ROLE_WORKFLOW_BALANCE.packingTargetQuantities;
    const targetCount =
      quantities[Math.floor(Math.random() * quantities.length)] ?? 20;
    const racikan = this.tentukanRacikan();
    const racikanId = racikan?.id ?? null;
    const racikanKali = racikan?.kali ?? 1;
    const maxPatience =
      ROLE_WORKFLOW_BALANCE.orderPatienceSeconds[this.difficulty] +
      (racikanId
        ? LAB_BALANCE.bonusKesabaranDetik[this.difficulty] +
          (racikanKali - 1) * LAB_BALANCE.grosir.tambahKesabaranPerKali
        : 0);

    this.orders.push({
      id: `pk-order-${seq}`,
      orderCode: `PK-${String(seq).padStart(2, "0")}`,
      drug,
      targetCount,
      currentCount: 0,
      patienceRemaining: maxPatience,
      patienceMax: maxPatience,
      racikanId,
      racikanKali,
      racikanBintang: null,
    });
    if (this.orders.length === 1) {
      this.stage = this.tahapAwal();
    }
  }

  private tahapAwal(): PackingStage {
    return this.orders[0]?.racikanId ? "racik" : "pick_bulk";
  }

  /**
   * Ruang Packing memakai tingkat resep & peluang racikan sendiri (lebih sulit dari Kasir)
   * dan bisa memesan racikan grosir (batch ×2/×3). Mode e2e selalu batch biasa.
   */
  private tentukanRacikan(): { id: string; kali: number } | null {
    const paksa = e2ePaksaRacikan();
    if (!paksa) {
      if (this.detikBerjalan < LAB_BALANCE.jedaAwalDetik) return null;
      const menunggu = this.orders.filter((o) => o.racikanId !== null).length;
      if (menunggu >= LAB_BALANCE.maksRacikanAntre) return null;
      if (Math.random() >= LAB_BALANCE.packing.peluangRacikan[this.difficulty]) {
        return null;
      }
    }
    const id = pilihResepAcak(
      this.difficulty,
      Math.random,
      LAB_BALANCE.packing.kesulitanResepMaks[this.difficulty],
    ).id;
    return { id, kali: paksa ? 1 : this.tentukanKaliGrosir() };
  }

  private tentukanKaliGrosir(): number {
    const g = LAB_BALANCE.grosir;
    if (Math.random() >= g.peluang[this.difficulty]) return 1;
    const maks = g.kaliMaks[this.difficulty];
    return 2 + Math.floor(Math.random() * (maks - 1));
  }

  public getPermintaanRacik(): PermintaanRacik | null {
    const active = this.orders[0];
    if (this.stage !== "racik" || !active?.racikanId) return null;
    return {
      kode: active.orderCode,
      resepId: active.racikanId,
      pemesan: active.orderCode,
      kali: active.racikanKali,
    };
  }

  public onRacikSelesai(
    hasil: { kode: string; resepId: string; bintang: 1 | 2 | 3 },
    callbacks: RoleControllerCallbacks,
  ): void {
    const active = this.orders[0];
    if (
      this.stage !== "racik" ||
      !active ||
      active.orderCode !== hasil.kode ||
      active.racikanId !== hasil.resepId
    ) {
      return;
    }
    active.racikanBintang = hasil.bintang;
    this.stage = "deliver_tray";
    callbacks.requestHudSync();
  }

  public getOnboardingContext(): ReturnType<
    NonNullable<RoleSessionController["getOnboardingContext"]>
  > {
    const active = this.orders[0];
    return {
      stage: this.stage,
      hasOrder: active !== undefined,
      isCompounding: this.stage === "racik" && Boolean(active?.racikanId),
      isWholesaleCompounding:
        this.stage === "racik" && Boolean(active && active.racikanKali > 1),
      ppeReady: this.ppeReady,
    };
  }
}
