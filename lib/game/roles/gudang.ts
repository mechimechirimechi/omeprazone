import type { FacingDirection } from "@/lib/game/assets";
import {
  type DifficultyId,
  MOVEMENT_BALANCE,
  NPC_SADAR_BALANCE,
  PASANGAN_KERJA_BALANCE,
  ROLE_WORKFLOW_BALANCE,
} from "@/lib/game/balance";
import { findPathAStar, type GridPoint } from "@/lib/game/pathfinding";
import { DRUGS, type DrugEntry } from "@/lib/game/drugs";
import type {
  ActiveGameplayModal,
  ActiveOrderHudChip,
  GameplayModalAction,
  GudangBatchOptionView,
  KirimanLintasRuang,
  QueuedVisualNpc,
  RoleControllerCallbacks,
  RoleSessionController,
} from "@/lib/game/gameplay-types";
import { formatTemplate, getDictionary } from "@/lib/i18n";
import type { PaketDibawa, RoleRoomLayout, StationLabelKey, TitikKerjaStaf, TumpukanPaket } from "./types";

export const GUDANG_ROOM_LAYOUT: RoleRoomLayout = {
  role: "gudang",
  spawn: { col: 9, row: 4 },
  defaultFloor: "sterile",
  wallStyle: "roomSlate",
  zones: [
    { col: 1, row: 2, widthTiles: 3, heightTiles: 3, theme: "wood" },
    { col: 14, row: 7, widthTiles: 5, heightTiles: 3, theme: "mint" },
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
      id: "computer",
      labelKey: "computer",
      kind: "desk",
      col: 4,
      row: 5,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 5, row: 6 },
      solid: true,
      accentHex: "#325D79",
    },
    {
      id: "bulk",
      labelKey: "bulk",
      kind: "pallets",
      col: 9,
      row: 5,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 10, row: 6 },
      solid: true,
      accentHex: "#B68952",
    },
    {
      id: "exitDoor",
      labelKey: "exitDoor",
      kind: "trolley",
      col: 2,
      row: 8,
      widthTiles: 3,
      heightTiles: 1,
      interactTile: { col: 3, row: 7 },
      solid: true,
      accentHex: "#5BB393",
    },
    {
      id: "dock",
      labelKey: "dock",
      kind: "dock",
      col: 14,
      row: 8,
      widthTiles: 4,
      heightTiles: 1,
      interactTile: { col: 15, row: 7 },
      solid: true,
      accentHex: "#E4B03E",
    },
  ],
  props: [
    {
      id: "g-chair-1",
      sprite: "chairSwivelBlack",
      col: 5,
      row: 4,
      widthTiles: 0.75,
      heightTiles: 0.75,
      solid: false,
      offsetY: 8,
    },
    {
      id: "g-sofa",
      sprite: "sofaBrownHospital",
      col: 7,
      row: 8,
      widthTiles: 2,
      heightTiles: 0.9,
      solid: true,
      offsetY: 4,
    },
    {
      id: "g-lockers",
      sprite: "lockersWhite",
      col: 18,
      row: 2,
      widthTiles: 1,
      heightTiles: 1.2,
      solid: true,
      offsetY: -8,
    },
  ],
  seats: [
    {
      id: "gudang-seat-1",
      tile: { col: 10, row: 8 },
      facing: "up",
      seatOffset: { x: 0, y: -10 },
      approachTile: { col: 10, row: 7 },
      style: "woodOak",
      benchPart: "single",
    },
    {
      id: "gudang-seat-2",
      tile: { col: 11, row: 8 },
      facing: "down",
      seatOffset: { x: 0, y: -2 },
      approachTile: { col: 11, row: 9 },
      style: "clinicTeal",
      benchPart: "single",
    },
  ],
  // Pasien hanya menunggu di ruang tunggu Kasir; ruangan ini tidak punya pasien latar
  patients: [],
  staffAndVehicles: [
  ],
};

// Pintu masuk (bawah tengah) & titik tunggu kurir di samping RECEIVING DOCK
const COURIER_ENTRY: GridPoint = { col: 9, row: 9 };
const COURIER_WAIT: GridPoint = { col: 18, row: 7 };
/** Ujung kanan meja RECEIVING DOCK tempat kurir menaruh paket kiriman (D-42). */
const DOCK_PAKET: GridPoint = { col: 17, row: 8 };
/** Tempat kurir lintas ruangan berdiri saat menaruh paket di DOCK_PAKET (menghadap bawah). */
const TITIK_TARUH_KIRIMAN: TitikKerjaStaf = {
  col: 17,
  row: 7,
  hadap: 0,
  aktivitas: "antar",
  sibuk: false,
  paket: "taruh",
  simpanPaket: true,
};

type GudangStage = "receive_dock" | "pick_fefo" | "deliver_exit";

interface GudangIndentOrder {
  id: string;
  orderCode: string;
  unitName: string;
  drug: DrugEntry;
  patienceRemaining: number;
  patienceMax: number;
  batches: GudangBatchOptionView[];
}

const EXPIRED_MONTH_LABELS = ["05/2025", "08/2025", "10/2025", "11/2025"] as const;
const EARLIEST_VALID_LABELS = ["03/2027", "04/2027", "05/2027", "06/2027"] as const;
const LATER_VALID_LABELS = ["09/2028", "10/2028", "11/2028", "12/2028"] as const;

function buildFefoBatchOptions(seq: number): GudangBatchOptionView[] {
  const prefix = String.fromCharCode(65 + (seq % 26));
  const expiredLabel =
    EXPIRED_MONTH_LABELS[seq % EXPIRED_MONTH_LABELS.length] ?? "08/2025";
  const earliestLabel =
    EARLIEST_VALID_LABELS[(seq + 1) % EARLIEST_VALID_LABELS.length] ??
    "04/2027";
  const laterLabel =
    LATER_VALID_LABELS[(seq + 2) % LATER_VALID_LABELS.length] ?? "10/2028";

  const raw: GudangBatchOptionView[] = [
    {
      id: `batch-exp-${seq}`,
      batchCode: `${prefix}25-${110 + ((seq * 7) % 80)}`,
      expiryLabel: expiredLabel,
      isExpired: true,
      isEarliestValidFefo: false,
      disabled: false,
    },
    {
      id: `batch-fefo-${seq}`,
      batchCode: `${prefix}27-${210 + ((seq * 13) % 75)}`,
      expiryLabel: earliestLabel,
      isExpired: false,
      isEarliestValidFefo: true,
      disabled: false,
    },
    {
      id: `batch-late-${seq}`,
      batchCode: `${prefix}28-${320 + ((seq * 17) % 70)}`,
      expiryLabel: laterLabel,
      isExpired: false,
      isEarliestValidFefo: false,
      disabled: false,
    },
  ];

  for (let i = raw.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = raw[i];
    const b = raw[j];
    if (a && b) {
      raw[i] = b;
      raw[j] = a;
    }
  }

  return raw.slice(0, ROLE_WORKFLOW_BALANCE.gudangBatchOptionsCount);
}

export class GudangRoleController implements RoleSessionController {
  private readonly difficulty: DifficultyId;
  private readonly orders: GudangIndentOrder[] = [];
  private spawnTimerSeconds: number =
    ROLE_WORKFLOW_BALANCE.initialSpawnDelaySeconds;
  private orderSequence = 0;

  private stage: GudangStage = "receive_dock";
  private fefoModalOpen = false;

  // Kurir Ezra: datang ke RECEIVING DOCK saat ada kiriman, pergi setelah kiriman diterima
  private courier: {
    phase: "absent" | "arriving" | "waiting" | "leaving";
    x: number;
    y: number;
    path: GridPoint[];
    facing: FacingDirection;
    moving: boolean;
    animTime: number;
    /** Paket kiriman dibawa dari kendaraan di luar pintu, lalu ditaruh di dock. */
    paket: PaketDibawa;
    paketDiDock: boolean;
  } = {
    phase: "absent",
    x: COURIER_ENTRY.col,
    y: COURIER_ENTRY.row,
    path: [],
    facing: "up",
    moving: false,
    animTime: 0,
    paket: { bawa: false, gerak: null },
    paketDiDock: false,
  };
  private fefoErrorBanner: string | null = null;
  /** Kiriman diantar kurir yang berjalan dari Unit VAS (peta gabungan), bukan kurir milik ruangan ini. */
  private kurirLintasRuang = false;
  /** Paket kiriman yang sudah ditaruh kurir lintas ruangan di RECEIVING DOCK. */
  private kirimanDiDock = 0;

  constructor(difficulty: DifficultyId) {
    this.difficulty = difficulty;
  }

  public aktifkanKurirLintasRuang(): void {
    this.kurirLintasRuang = true;
    // Kiriman pagi sudah ditaruh sebelum shift mulai; kiriman berikutnya diantar kurir dari Unit VAS
    this.kirimanDiDock = 1;
    this.courier.phase = "absent";
    this.courier.paket = { bawa: false, gerak: null };
    this.courier.paketDiDock = false;
  }

  /** Order yang kirimannya belum diterima di dock (order aktif dihitung bila masih tahap dock). */
  private kirimanBelumDiterima(): number {
    if (this.orders.length === 0) return 0;
    return this.stage === "receive_dock" ? this.orders.length : this.orders.length - 1;
  }

  public getKirimanLintasRuang(): KirimanLintasRuang | null {
    if (!this.kurirLintasRuang) return null;
    return {
      butuh:
        this.kirimanDiDock < PASANGAN_KERJA_BALANCE.maksPaketDiDock &&
        this.kirimanDiDock < this.kirimanBelumDiterima(),
      titikTaruh: TITIK_TARUH_KIRIMAN,
      permukaan: DOCK_PAKET,
    };
  }

  public terimaKirimanLintasRuang(): void {
    this.kirimanDiDock = Math.min(PASANGAN_KERJA_BALANCE.maksPaketDiDock, this.kirimanDiDock + 1);
  }

  public update(
    dt: number,
    walkable: readonly (readonly boolean[])[],
    callbacks: RoleControllerCallbacks,
  ): void {
    const dict = getDictionary();
    if (!this.kurirLintasRuang) this.updateCourier(dt, walkable);

    // Spawn order indent baru secara berkala
    if (this.orders.length < ROLE_WORKFLOW_BALANCE.maxPendingOrders) {
      this.spawnTimerSeconds -= dt;
      if (this.spawnTimerSeconds <= 0) {
        this.spawnIndentOrder();
        this.spawnTimerSeconds =
          ROLE_WORKFLOW_BALANCE.spawnIntervalSeconds[this.difficulty];
        callbacks.requestHudSync();
      }
    }

    // Hitung mundur batas waktu tunggu indent unit
    for (let i = this.orders.length - 1; i >= 0; i -= 1) {
      const ord = this.orders[i];
      if (!ord) continue;
      if (i === 0 && this.fefoModalOpen) {
        continue;
      }

      ord.patienceRemaining -= dt;
      if (ord.patienceRemaining <= 0) {
        this.orders.splice(i, 1);
        if (i === 0) {
          this.stage = "receive_dock";
          this.fefoModalOpen = false;
          this.fefoErrorBanner = null;
        }
        callbacks.recordWalkout();
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.expiredOrderMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.expiredOrderKacau,
        });
        callbacks.showToast(
          formatTemplate(dict.gameplay.toastOrderExpired, {
            code: ord.orderCode,
            target: ord.unitName,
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

    if (stationId === "computer") {
      if (!active) {
        callbacks.showToast(dict.gameplay.toastNoActiveOrderYet);
      } else {
        callbacks.showToast(
          formatTemplate(dict.gameplay.gudangToastComputerStatus, {
            count: this.orders.length,
            code: active.orderCode,
            drug: active.drug.nameWithStrength,
            unit: active.unitName,
          }),
        );
      }
      callbacks.requestHudSync();
      return;
    }

    if (!active) {
      callbacks.showToast(dict.gameplay.toastNoActiveOrderYet);
      return;
    }

    if (this.stage === "receive_dock") {
      if (stationId === "dock" && this.kurirLintasRuang && this.kirimanDiDock === 0) {
        // Kiriman baru bisa diperiksa setelah kurir benar-benar menaruhnya di dock
        callbacks.showToast(dict.gameplay.gudangToastKirimanBelumTiba);
        return;
      }
      if (stationId === "dock") {
        if (this.kurirLintasRuang) this.kirimanDiDock -= 1;
        callbacks.applyStats({
          stamina: -ROLE_WORKFLOW_BALANCE.penalties.heavyStepStaminaCost,
        });
        this.stage = "pick_fefo";
        callbacks.showToast(dict.gameplay.gudangToastDockReceived);
        callbacks.requestHudSync();
      } else {
        callbacks.showToast(this.getCurrentTaskText());
      }
      return;
    }

    if (this.stage === "pick_fefo") {
      const targetStation = active.drug.requiresColdChain ? "fridge" : "shelf";
      if (stationId === targetStation) {
        this.fefoErrorBanner = null;
        this.fefoModalOpen = true;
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

    if (this.stage === "deliver_exit") {
      if (stationId === "exitDoor") {
        const finished = active;
        this.orders.shift();
        this.stage = "receive_dock";
        this.fefoModalOpen = false;
        this.fefoErrorBanner = null;

        callbacks.applyStats({
          stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
          uang: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoney,
          moral: ROLE_WORKFLOW_BALANCE.rewards.taskCompleteMoral,
          kacau: -ROLE_WORKFLOW_BALANCE.rewards.taskCompleteKacauRelief,
        });
        callbacks.recordServed();
        callbacks.showToast(
          formatTemplate(dict.gameplay.gudangToastDispatched, {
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
      this.fefoModalOpen = false;
      this.fefoErrorBanner = null;
      callbacks.requestHudSync();
      return;
    }

    if (action.type === "pick_fefo_batch" && this.fefoModalOpen && active) {
      const picked = active.batches.find((b) => b.id === action.batchId);
      if (!picked || picked.disabled) return;

      if (picked.isExpired) {
        picked.disabled = true;
        const msg = formatTemplate(dict.gameplay.gudangErrorExpired, {
          batch: `${picked.batchCode} (${picked.expiryLabel})`,
        });
        this.fefoErrorBanner = msg;
        callbacks.recordMistake(false);
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.mistakeMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.mistakeKacau,
        });
        callbacks.showToast(msg);
        callbacks.requestHudSync();
        return;
      }

      if (!picked.isEarliestValidFefo) {
        picked.disabled = true;
        this.fefoErrorBanner = dict.gameplay.gudangErrorNotEarliest;
        callbacks.recordMistake(false);
        callbacks.applyStats({
          moral: -ROLE_WORKFLOW_BALANCE.penalties.mistakeMoral,
          kacau: ROLE_WORKFLOW_BALANCE.penalties.mistakeKacau,
        });
        callbacks.showToast(dict.gameplay.gudangErrorNotEarliest);
        callbacks.requestHudSync();
        return;
      }

      // Batch FEFO valid paling dekat berhasil dipilih
      this.fefoModalOpen = false;
      this.fefoErrorBanner = null;
      this.stage = "deliver_exit";
      callbacks.applyStats({
        stamina: -ROLE_WORKFLOW_BALANCE.penalties.stepStaminaCost,
      });
      callbacks.showToast(
        formatTemplate(dict.gameplay.gudangTaskDeliverExit, {
          code: active.orderCode,
          drug: active.drug.nameWithStrength,
        }),
      );
      callbacks.requestHudSync();
    }
  }

  public getCurrentTaskText(): string {
    const dict = getDictionary();
    const active = this.orders[0];
    if (!active) {
      return dict.roles.gudang.defaultTask;
    }
    if (this.stage === "receive_dock") {
      const teks = !this.kurirLintasRuang
        ? dict.gameplay.gudangTaskReceiveDock
        : this.kirimanDiDock > 0
          ? dict.gameplay.gudangTaskKirimanTiba
          : dict.gameplay.gudangTaskTungguKurir;
      return formatTemplate(teks, { code: active.orderCode });
    }
    if (this.stage === "pick_fefo") {
      const storage = active.drug.requiresColdChain
        ? dict.stations.fridge
        : dict.stations.shelf;
      return formatTemplate(dict.gameplay.gudangTaskPickFefo, {
        storage,
        unit: active.unitName,
        drug: active.drug.nameWithStrength,
      });
    }
    return formatTemplate(dict.gameplay.gudangTaskDeliverExit, {
      code: active.orderCode,
      drug: active.drug.nameWithStrength,
    });
  }

  public getActiveModal(): ActiveGameplayModal {
    const active = this.orders[0];
    if (this.fefoModalOpen && active) {
      return {
        kind: "gudang_fefo",
        orderCode: active.orderCode,
        unitName: active.unitName,
        drug: active.drug,
        batches: active.batches,
        errorBanner: this.fefoErrorBanner,
      };
    }
    return { kind: "none" };
  }

  public getActiveOrderChip(): ActiveOrderHudChip | null {
    const active = this.orders[0];
    if (!active) return null;
    return {
      code: active.orderCode,
      title: active.drug.nameWithStrength,
      subtitle: active.unitName,
      accentHex: active.drug.boxBandHex,
    };
  }

  public getQueuedCount(): number {
    return this.orders.length;
  }

  public getHighlightedStationIds(): readonly string[] {
    const active = this.orders[0];
    if (!active) return [];
    if (this.stage === "receive_dock") return ["dock"];
    if (this.stage === "pick_fefo") {
      return [active.drug.requiresColdChain ? "fridge" : "shelf"];
    }
    return ["exitDoor"];
  }

  public getCarriedItemBadge(): { label: string; colorHex: string } | null {
    const active = this.orders[0];
    if (!active) return null;
    if (this.stage === "pick_fefo") {
      return {
        label: `BOX ${active.orderCode}`,
        colorHex: "#E4B03E",
      };
    }
    if (this.stage === "deliver_exit") {
      return {
        label: `FEFO ${active.orderCode}`,
        colorHex: "#5BB393",
      };
    }
    return null;
  }

  public getVisualNpcs(): readonly QueuedVisualNpc[] {
    const c = this.courier;
    if (this.kurirLintasRuang || c.phase === "absent") return [];
    return [
      {
        id: "courier-ezra",
        patientId: "ezra",
        x: c.x,
        y: c.y,
        facing: c.facing,
        moving: c.moving,
        animTime: c.animTime,
        patienceRatio: -1,
        overheadBadge:
          c.phase === "waiting" ? getDictionary().gameplay.courierBadge : null,
        overheadColorHex: "#E4B03E",
        paket: c.paket,
      },
    ];
  }

  public getTumpukanPaket(): readonly TumpukanPaket[] {
    if (this.kurirLintasRuang) {
      return this.kirimanDiDock > 0 ? [{ col: DOCK_PAKET.col, row: DOCK_PAKET.row, jumlah: this.kirimanDiDock }] : [];
    }
    return this.courier.paketDiDock ? [{ col: DOCK_PAKET.col, row: DOCK_PAKET.row, jumlah: 1 }] : [];
  }

  private updateCourier(
    dt: number,
    walkable: readonly (readonly boolean[])[],
  ): void {
    const c = this.courier;
    c.animTime += dt;
    const g = c.paket.gerak;
    if (g) {
      g.t += dt / NPC_SADAR_BALANCE.lamaGerakPaketDetik;
      if (g.t >= 1) {
        c.paket.gerak = null;
        c.paketDiDock = true;
      }
    }
    const wantPresent = this.stage === "receive_dock" && this.orders.length > 0;
    const from: GridPoint = { col: Math.round(c.x), row: Math.round(c.y) };

    if (c.phase === "absent" && wantPresent) {
      c.x = COURIER_ENTRY.col;
      c.y = COURIER_ENTRY.row;
      c.path = findPathAStar(walkable, COURIER_ENTRY, COURIER_WAIT);
      if (c.path.length === 0) {
        c.x = COURIER_WAIT.col;
        c.y = COURIER_WAIT.row;
      }
      c.phase = "arriving";
      c.paket = { bawa: true, gerak: null };
      c.paketDiDock = false;
    } else if ((c.phase === "arriving" || c.phase === "waiting") && !wantPresent) {
      // Kiriman sudah diterima karakter: paket diangkat dari dock
      c.paket = { bawa: false, gerak: null };
      c.paketDiDock = false;
      c.path = findPathAStar(walkable, from, COURIER_ENTRY);
      c.phase = "leaving";
    }

    // Gerak di sepanjang jalur A*
    const next = c.path[0];
    if (next) {
      const dx = next.col - c.x;
      const dy = next.row - c.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > Math.abs(dy)) c.facing = dx < 0 ? "left" : "right";
      else if (Math.abs(dy) > 0.001) c.facing = dy < 0 ? "up" : "down";
      const step = MOVEMENT_BALANCE.patientWalkSpeedTilesPerSecond * dt;
      if (dist <= step) {
        c.x = next.col;
        c.y = next.row;
        c.path.shift();
      } else {
        c.x += (dx / dist) * step;
        c.y += (dy / dist) * step;
      }
      c.moving = true;
      return;
    }

    c.moving = false;
    if (c.phase === "arriving") {
      c.phase = "waiting";
      if (c.paket.bawa) {
        c.paket = { bawa: false, gerak: { t: 0, ambil: false, meja: DOCK_PAKET, simpan: true } };
      }
    }
    if (c.phase === "waiting") {
      // Menghadap pemain di sisi dock
      c.facing = "left";
    } else if (c.phase === "leaving") {
      c.phase = "absent";
    }
  }

  public getOnboardingContext(): ReturnType<
    NonNullable<RoleSessionController["getOnboardingContext"]>
  > {
    const active = this.orders[0];
    return {
      stage: this.stage,
      hasOrder: active !== undefined,
      requiresColdChain: Boolean(active?.drug.requiresColdChain),
    };
  }

  private spawnIndentOrder(): void {
    const dict = getDictionary();
    this.orderSequence += 1;
    const seq = this.orderSequence;
    const drug =
      DRUGS[Math.floor(Math.random() * DRUGS.length)] ?? DRUGS[0];
    if (!drug) return;

    const unitList = dict.gameplay.unitNames;
    const unitName =
      unitList[(seq - 1) % unitList.length] ?? "Outpatient Dispensary";
    const maxPatience =
      ROLE_WORKFLOW_BALANCE.orderPatienceSeconds[this.difficulty];

    this.orders.push({
      id: `gd-order-${seq}`,
      orderCode: `GD-${String(seq).padStart(2, "0")}`,
      unitName,
      drug,
      patienceRemaining: maxPatience,
      patienceMax: maxPatience,
      batches: buildFefoBatchOptions(seq),
    });
  }
}
