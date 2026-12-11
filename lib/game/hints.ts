import {
  type AssetRegistry,
  drawSpriteFrameOrPlaceholder,
  type FacingDirection,
} from "./assets";
import { CANVAS_BALANCE, MOVEMENT_BALANCE } from "./balance";
import type { GridPoint } from "./pathfinding";
import type { RoomStation } from "./roles/types";

export type EntityId = string;
export type HintState = "none" | "interactable" | "objective";

/**
 * Seluruh konstanta visual sistem petunjuk objek interaktif.
 * Warna diambil langsung dari palet resmi `docs/STYLE_GUIDE.md` (§3.1 & §3.2):
 * - `#F7F9FC` (putih jas klinis), `#F4C76B` (emas-krem pin Doc Susi), `#E4B03E` (kuning-emas aksen bingkai RS).
 * - Frekuensi denyut <= 2 Hz (1.4 Hz sinus halus) demi aksesibilitas fotosensitif.
 */
export const HINT = {
  kilau: {
    jedaMin: 2.0,
    jedaMaks: 4.5,
    durasi: 0.8,
    maksBersamaan: 6,
    warna: "#F4C76B",
    warnaInti: "#F7F9FC",
    ukuranPx: 16,
  },
  target: {
    frekuensiHz: 1.4,
    alphaMin: 0.26,
    alphaMaks: 0.88,
    alphaTanpaKedip: 0.68,
    warna: "#E4B03E",
    warnaTepi: "#F4C76B",
  },
  hover: {
    alpha: 0.24,
  },
  cachePadPx: 4,
  alphaMaskThreshold: 130,
} as const;

export function alphaTarget(waktuDetik: number, kurangiGerak = false): number {
  if (kurangiGerak) {
    return HINT.target.alphaTanpaKedip;
  }
  const { frekuensiHz, alphaMin, alphaMaks } = HINT.target;
  const gelombang =
    0.5 + 0.5 * Math.sin(2 * Math.PI * frekuensiHz * waktuDetik);
  return alphaMin + (alphaMaks - alphaMin) * gelombang;
}

export interface InteractableEntity {
  id: EntityId;
  bisaDiinteraksi: boolean;
  jangkauan: number;
  bounds: { x: number; y: number; width: number; height: number };
  tileBounds: {
    col: number;
    row: number;
    widthTiles: number;
    heightTiles: number;
  };
  interactTile: GridPoint;
  promptAnchor: { x: number; y: number };
}

interface CachedEntityVisual {
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  silhouetteCanvas: HTMLCanvasElement;
  /** Pasangan koordinat lokal `[x0, y0, x1, y1, ...]` piksel objek yang tidak transparan */
  opaquePixels: Uint16Array;
}

interface SparkleSlot {
  active: boolean;
  entityIndex: number;
  x: number;
  y: number;
  elapsed: number;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function computeStationVisualTopOverhang(kind: RoomStation["kind"]): number {
  if (kind === "fridge") return 28;
  if (kind === "shelf") return 22;
  if (kind === "trolley") return 18;
  if (kind === "counter" || kind === "window" || kind === "pantry") return 10;
  return 8;
}

/**
 * Membangun registri entitas yang bisa diinteraksi untuk ruangan aktif.
 * Dekorasi statis (kursi tunggu, tanaman, loker, ranjang) tidak masuk daftar `bisaDiinteraksi`
 * sehingga tidak pernah memunculkan kilau, kedip, ataupun kursor pointer.
 */
export function buildRoomInteractableRegistry(
  stations: readonly RoomStation[],
): InteractableEntity[] {
  const { tileSize, gridOffsetY } = CANVAS_BALANCE;
  return stations.map((st) => {
    const overhangTop = computeStationVisualTopOverhang(st.kind);
    const x = st.col * tileSize;
    const y = gridOffsetY + st.row * tileSize - overhangTop;
    const width = st.widthTiles * tileSize;
    const height = st.heightTiles * tileSize + overhangTop;

    return {
      id: st.id,
      bisaDiinteraksi: true,
      jangkauan: MOVEMENT_BALANCE.interactRangeTiles,
      bounds: { x, y, width, height },
      tileBounds: {
        col: st.col,
        row: st.row,
        widthTiles: st.widthTiles,
        heightTiles: st.heightTiles,
      },
      interactTile: st.interactTile,
      promptAnchor: {
        x: Math.round(x + width / 2),
        y: Math.round(gridOffsetY + st.row * tileSize - 26),
      },
    };
  });
}

function facingUnitVector(facing: FacingDirection): { x: number; y: number } {
  if (facing === "up") return { x: 0, y: -1 };
  if (facing === "down") return { x: 0, y: 1 };
  if (facing === "left") return { x: -1, y: 0 };
  return { x: 1, y: 0 };
}

/**
 * Mencari objek `bisaDiinteraksi` terdekat dalam jangkauan pemain,
 * dengan prioritas utama pada objek yang berada di depan arah hadap karakter.
 */
export function findBestInteractableInRange(
  entities: readonly InteractableEntity[],
  playerX: number,
  playerY: number,
  playerFacing: FacingDirection,
): InteractableEntity | null {
  const fVec = facingUnitVector(playerFacing);
  let bestEntity: InteractableEntity | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const ent of entities) {
    if (!ent.bisaDiinteraksi) continue;

    // Jarak ke titik terdekat pada jejak tile stasiun atau interactTile-nya
    const clampedCol = Math.max(
      ent.tileBounds.col,
      Math.min(
        playerX,
        ent.tileBounds.col + Math.max(0, ent.tileBounds.widthTiles - 1),
      ),
    );
    const clampedRow = Math.max(
      ent.tileBounds.row,
      Math.min(
        playerY,
        ent.tileBounds.row + Math.max(0, ent.tileBounds.heightTiles - 1),
      ),
    );
    const distToBody = Math.hypot(clampedCol - playerX, clampedRow - playerY);
    const distToInteract = Math.hypot(
      ent.interactTile.col - playerX,
      ent.interactTile.row - playerY,
    );
    const dist = Math.min(distToBody, distToInteract + 0.35);

    if (dist > ent.jangkauan) continue;

    // Hitung keselarasan arah hadap karakter menuju pusat stasiun
    const centerCol =
      ent.tileBounds.col + (ent.tileBounds.widthTiles - 1) * 0.5;
    const centerRow =
      ent.tileBounds.row + (ent.tileBounds.heightTiles - 1) * 0.5;
    const toDx = centerCol - playerX;
    const toDy = centerRow - playerY;
    const toLen = Math.hypot(toDx, toDy);
    const dot =
      toLen > 0.001 ? (toDx / toLen) * fVec.x + (toDy / toLen) * fVec.y : 1;

    // Objek di depan arah hadap mendapat pengurang skor jarak (diutamakan)
    const facingBonus =
      dot > 0.2 ? dot * MOVEMENT_BALANCE.interactFacingBiasTiles : 0;
    const score = dist - facingBonus;

    if (score < bestScore) {
      bestScore = score;
      bestEntity = ent;
    }
  }

  return bestEntity;
}

const OUTLINE_OFFSETS_8: readonly [number, number][] = [
  [-2, 0],
  [2, 0],
  [0, -2],
  [0, 2],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

/**
 * Sistem Petunjuk Visual 2-Tingkat bebas alokasi per frame:
 * - Meng-cache mask piksel tidak transparan (`Uint16Array`) & siluet bertepi piksel (`HTMLCanvasElement`) satu kali.
 * - Memakai pool tetap `maksBersamaan` (6) untuk kilau bintang halus.
 * - Menghormati `prefers-reduced-motion` dan pengaturan pemain.
 */
export class VisualHintSystem {
  private readonly entities: readonly InteractableEntity[];
  private readonly caches: (CachedEntityVisual | null)[];
  private readonly cooldowns: Float32Array;
  private readonly sparklePool: SparkleSlot[];
  private reducedMotion = false;
  private mediaQuery: MediaQueryList | null = null;

  constructor(
    entities: readonly InteractableEntity[],
    renderEntitySpriteOnly: (
      ctx: CanvasRenderingContext2D,
      entityId: EntityId,
    ) => void,
  ) {
    this.entities = entities;
    this.caches = entities.map((ent) =>
      this.buildEntityCache(ent, renderEntitySpriteOnly),
    );
    this.cooldowns = new Float32Array(entities.length);
    for (let i = 0; i < entities.length; i += 1) {
      // Stagger awal agar kilau pertama muncul bergantian secara alami
      this.cooldowns[i] = 0.35 + (i * 0.67) % 2.8;
    }

    this.sparklePool = Array.from(
      { length: HINT.kilau.maksBersamaan },
      () => ({
        active: false,
        entityIndex: -1,
        x: 0,
        y: 0,
        elapsed: 0,
      }),
    );

    if (typeof window !== "undefined" && "matchMedia" in window) {
      this.mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reducedMotion = this.mediaQuery.matches;
      this.mediaQuery.addEventListener("change", this.handleMotionPrefChange);
    }
  }

  public destroy(): void {
    if (this.mediaQuery) {
      this.mediaQuery.removeEventListener(
        "change",
        this.handleMotionPrefChange,
      );
      this.mediaQuery = null;
    }
  }

  public isReducedMotion(): boolean {
    return this.reducedMotion;
  }

  public getEntities(): readonly InteractableEntity[] {
    return this.entities;
  }

  public findEntityAtLogicalPoint(
    logicalX: number,
    logicalY: number,
  ): InteractableEntity | null {
    for (let i = this.entities.length - 1; i >= 0; i -= 1) {
      const ent = this.entities[i];
      if (!ent || !ent.bisaDiinteraksi) continue;
      const b = ent.bounds;
      if (
        logicalX >= b.x &&
        logicalX <= b.x + b.width &&
        logicalY >= b.y &&
        logicalY <= b.y + b.height
      ) {
        return ent;
      }
    }
    return null;
  }

  public resolveEntityHintState(
    entityIndex: number,
    visualHintsEnabled: boolean,
    allowStationObjectivePulse: boolean,
    objectiveIds: readonly EntityId[],
  ): HintState {
    const ent = this.entities[entityIndex];
    if (!ent || !ent.bisaDiinteraksi || !visualHintsEnabled) {
      return "none";
    }
    if (allowStationObjectivePulse && objectiveIds.includes(ent.id)) {
      // Jika memenuhi keduanya, tampilkan HANYA tingkat 2 (objective)
      return "objective";
    }
    return "interactable";
  }

  public update(
    dt: number,
    visualHintsEnabled: boolean,
    allowStationObjectivePulse: boolean,
    objectiveIds: readonly EntityId[],
  ): void {
    // 1. Majukan umur kilau aktif
    let activeCount = 0;
    for (let s = 0; s < this.sparklePool.length; s += 1) {
      const slot = this.sparklePool[s]!;
      if (!slot.active) continue;

      const entState = this.resolveEntityHintState(
        slot.entityIndex,
        visualHintsEnabled,
        allowStationObjectivePulse,
        objectiveIds,
      );
      // Hentikan kilau tingkat 1 bila objek beralih menjadi target tingkat 2 atau fitur dimatikan
      if (entState !== "interactable") {
        slot.active = false;
        continue;
      }

      slot.elapsed += dt;
      if (slot.elapsed >= HINT.kilau.durasi) {
        slot.active = false;
      } else {
        activeCount += 1;
      }
    }

    if (!visualHintsEnabled) return;

    // 2. Hitung mundur jeda acak tiap entitas tingkat 1 yang tampak di layar
    for (let i = 0; i < this.entities.length; i += 1) {
      const ent = this.entities[i];
      if (!ent || !this.isEntityOnScreen(ent)) continue;

      const state = this.resolveEntityHintState(
        i,
        visualHintsEnabled,
        allowStationObjectivePulse,
        objectiveIds,
      );
      if (state !== "interactable") continue;

      const nextCd = (this.cooldowns[i] ?? 2.0) - dt;
      if (nextCd > 0) {
        this.cooldowns[i] = nextCd;
        continue;
      }

      // Jadwalkan jeda acak berikutnya (2.0 - 4.5 detik)
      this.cooldowns[i] = randomBetween(
        HINT.kilau.jedaMin,
        HINT.kilau.jedaMaks,
      );

      if (activeCount >= HINT.kilau.maksBersamaan) continue;

      const cache = this.caches[i];
      if (!cache || cache.opaquePixels.length < 2) continue;

      const freeSlot = this.findFreeSparkleSlot();
      if (!freeSlot) continue;

      const pairCount = cache.opaquePixels.length >> 1;
      const pickIdx = Math.floor(Math.random() * pairCount) * 2;
      const localX = cache.opaquePixels[pickIdx] ?? 0;
      const localY = cache.opaquePixels[pickIdx + 1] ?? 0;

      freeSlot.active = true;
      freeSlot.entityIndex = i;
      freeSlot.x = cache.offsetX + localX;
      freeSlot.y = cache.offsetY + localY;
      freeSlot.elapsed = 0;
      activeCount += 1;
    }
  }

  /**
   * Menggambar efek siluet kedip tingkat 2 (`objective`) atau terang halus saat `hover`
   * tepat di atas sprite stasiun yang bersangkutan. Tanpa `ctx.filter` dan tanpa `ctx.shadowBlur`.
   */
  public renderEntityHighlightOverlay(
    ctx: CanvasRenderingContext2D,
    entityId: EntityId,
    worldSeconds: number,
    visualHintsEnabled: boolean,
    allowStationObjectivePulse: boolean,
    objectiveIds: readonly EntityId[],
    hoveredEntityId: EntityId | null,
  ): void {
    const idx = this.entities.findIndex((e) => e.id === entityId);
    if (idx < 0) return;
    const ent = this.entities[idx];
    const cache = this.caches[idx];
    if (!ent || !cache || !this.isEntityOnScreen(ent)) return;

    const state = this.resolveEntityHintState(
      idx,
      visualHintsEnabled,
      allowStationObjectivePulse,
      objectiveIds,
    );
    const isHovered = hoveredEntityId === entityId && ent.bisaDiinteraksi;

    let overlayAlpha = 0;
    if (state === "objective") {
      overlayAlpha = alphaTarget(worldSeconds, this.reducedMotion);
      if (isHovered) {
        overlayAlpha = Math.min(1, overlayAlpha + 0.12);
      }
    } else if (isHovered) {
      overlayAlpha = HINT.hover.alpha;
    }

    if (overlayAlpha <= 0.01) return;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = overlayAlpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      cache.silhouetteCanvas,
      cache.offsetX,
      cache.offsetY,
      cache.width,
      cache.height,
    );
    ctx.restore();
  }

  /**
   * Menggambar kilau bintang piksel halus tingkat 1 (`interactable`) di titik piksel objek yang valid.
   */
  public renderSparkles(
    ctx: CanvasRenderingContext2D,
    assets: AssetRegistry,
    visualHintsEnabled: boolean,
  ): void {
    if (!visualHintsEnabled) return;

    const size = HINT.kilau.ukuranPx;
    const half = size / 2;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (let s = 0; s < this.sparklePool.length; s += 1) {
      const slot = this.sparklePool[s]!;
      if (!slot.active) continue;

      const progress = Math.max(
        0,
        Math.min(1, slot.elapsed / HINT.kilau.durasi),
      );
      // Fade masuk-keluar halus membentuk kurva lonceng sin(pi * t)
      const alpha = Math.sin(Math.PI * progress) * 0.9;
      if (alpha <= 0.03) continue;

      const frameCol = this.reducedMotion
        ? 1
        : Math.min(3, Math.floor(progress * 4));

      ctx.globalAlpha = alpha;
      drawSpriteFrameOrPlaceholder(
        ctx,
        assets,
        "ui-hint-sparkle",
        frameCol,
        0,
        Math.round(slot.x - half),
        Math.round(slot.y - half),
        size,
        size,
        "*",
      );
    }

    ctx.restore();
  }

  /**
   * Menampilkan petunjuk tombol kecil `[E]` di atas objek terdekat yang siap diinteraksi dengan keyboard.
   */
  public renderNearbyKeyPrompt(
    ctx: CanvasRenderingContext2D,
    nearbyEntity: InteractableEntity | null,
    keyLabel: string,
    worldSeconds: number,
    /** Posisi pengganti (mis. di samping kepala pemain bila label objek tertutup karakter). */
    anchorOverride?: { x: number; y: number } | null,
  ): void {
    if (!nearbyEntity) return;

    const bob = this.reducedMotion
      ? 0
      : Math.round(Math.sin(worldSeconds * 5) * 1.5);
    const anchor = anchorOverride ?? nearbyEntity.promptAnchor;
    const cx = anchor.x;
    const cy = Math.max(14, anchor.y + bob);
    const pixelFont =
      (typeof document !== "undefined" &&
        getComputedStyle(document.body).fontFamily) ||
      "monospace";

    ctx.save();
    ctx.font = `bold 10px ${pixelFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const boxW = Math.max(24, Math.ceil(ctx.measureText(keyLabel).width + 10));
    const boxH = 15;
    const bx = Math.round(cx - boxW / 2);
    const by = Math.round(cy - boxH / 2);

    // Kotak piksel kontras tinggi sesuai palet STYLE_GUIDE (#121526 + emas #E4B03E)
    ctx.fillStyle = "#121526";
    ctx.fillRect(bx - 1, by - 1, boxW + 2, boxH + 2);
    ctx.fillStyle = "#E4B03E";
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = "#F4C76B";
    ctx.fillRect(bx, by, boxW, 2);
    ctx.fillStyle = "#121526";
    ctx.fillText(keyLabel, cx, cy + 0.5);
    ctx.restore();
  }

  /**
   * Overlay diagnostik `?debug=1`: batas area objek `bisaDiinteraksi`, `HintState`, dan daftar `targetSaatIni`.
   */
  public renderDebugOverlay(
    ctx: CanvasRenderingContext2D,
    visualHintsEnabled: boolean,
    allowStationObjectivePulse: boolean,
    objectiveIds: readonly EntityId[],
  ): void {
    ctx.save();
    ctx.font = "bold 9px monospace";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    for (let i = 0; i < this.entities.length; i += 1) {
      const ent = this.entities[i];
      if (!ent || !ent.bisaDiinteraksi) continue;

      const state = this.resolveEntityHintState(
        i,
        visualHintsEnabled,
        allowStationObjectivePulse,
        objectiveIds,
      );
      const b = ent.bounds;
      ctx.strokeStyle =
        state === "objective"
          ? "#E4B03E"
          : state === "interactable"
            ? "#5BB393"
            : "#6B7888";
      ctx.lineWidth = state === "objective" ? 2 : 1;
      ctx.setLineDash(state === "objective" ? [] : [3, 2]);
      ctx.strokeRect(
        Math.round(b.x) + 0.5,
        Math.round(b.y) + 0.5,
        Math.round(b.width) - 1,
        Math.round(b.height) - 1,
      );
      ctx.setLineDash([]);

      const tag = `${ent.id}:${state}`;
      const tw = Math.ceil(ctx.measureText(tag).width + 6);
      ctx.fillStyle = "rgba(18, 21, 38, 0.85)";
      ctx.fillRect(Math.round(b.x), Math.round(b.y), tw, 12);
      ctx.fillStyle = state === "objective" ? "#F4C76B" : "#78C9AC";
      ctx.fillText(tag, Math.round(b.x) + 3, Math.round(b.y) + 2);
    }

    // Panel ringkas daftar targetSaatIni() di pojok kiri atas kanvas
    const targetLabel = `targetSaatIni: [${objectiveIds.join(", ") || "-"}] | petunjukStasiun: ${
      allowStationObjectivePulse ? "ON" : "OFF"
    }`;
    const panelW = Math.ceil(ctx.measureText(targetLabel).width + 14);
    ctx.fillStyle = "rgba(18, 21, 38, 0.9)";
    ctx.fillRect(8, 10, panelW, 16);
    ctx.strokeStyle = "#E4B03E";
    ctx.lineWidth = 1;
    ctx.strokeRect(8.5, 10.5, panelW - 1, 15);
    ctx.fillStyle = "#F4C76B";
    ctx.fillText(targetLabel, 15, 13);

    ctx.restore();
  }

  private handleMotionPrefChange = (ev: MediaQueryListEvent): void => {
    this.reducedMotion = ev.matches;
  };

  private isEntityOnScreen(ent: InteractableEntity): boolean {
    const b = ent.bounds;
    return (
      b.x + b.width >= 0 &&
      b.x <= CANVAS_BALANCE.logicalWidth &&
      b.y + b.height >= 0 &&
      b.y <= CANVAS_BALANCE.logicalHeight
    );
  }

  private findFreeSparkleSlot(): SparkleSlot | null {
    for (let i = 0; i < this.sparklePool.length; i += 1) {
      const slot = this.sparklePool[i]!;
      if (!slot.active) return slot;
    }
    return null;
  }

  private buildEntityCache(
    ent: InteractableEntity,
    renderEntitySpriteOnly: (
      ctx: CanvasRenderingContext2D,
      entityId: EntityId,
    ) => void,
  ): CachedEntityVisual | null {
    if (typeof document === "undefined" || !ent.bisaDiinteraksi) {
      return null;
    }

    const pad = HINT.cachePadPx;
    const offsetX = Math.round(ent.bounds.x - pad);
    const offsetY = Math.round(ent.bounds.y - pad);
    const width = Math.max(8, Math.round(ent.bounds.width + pad * 2));
    const height = Math.max(8, Math.round(ent.bounds.height + pad * 2));

    // 1. Render sprite asli objek ke kanvas sementara (1x saat inisialisasi ruangan)
    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = width;
    srcCanvas.height = height;
    const sctx = srcCanvas.getContext("2d");
    if (!sctx) return null;

    sctx.imageSmoothingEnabled = false;
    sctx.save();
    sctx.translate(-offsetX, -offsetY);
    renderEntitySpriteOnly(sctx, ent.id);
    sctx.restore();

    // 2. Ekstrak mask piksel tidak transparan untuk sampling titik kilau bintang
    const imgData = sctx.getImageData(0, 0, width, height).data;
    const coords: number[] = [];
    // Sampling grid 2px agar hemat memori & selaras piksel seni 2x
    for (let y = pad; y < height - pad; y += 2) {
      for (let x = pad; x < width - pad; x += 2) {
        const alpha = imgData[(y * width + x) * 4 + 3] ?? 0;
        if (alpha >= HINT.alphaMaskThreshold) {
          coords.push(x, y);
        }
      }
    }
    const opaquePixels = new Uint16Array(coords);

    // 3. Buat kanvas siluet bertepi piksel (8-arah shift + warna aksen STYLE_GUIDE) satu kali di cache
    const silhouetteCanvas = document.createElement("canvas");
    silhouetteCanvas.width = width;
    silhouetteCanvas.height = height;
    const octx = silhouetteCanvas.getContext("2d");
    if (!octx) return null;

    octx.imageSmoothingEnabled = false;

    // 3a. Garis tepi luar piksel 8-arah berwarna emas-krem terang (#F4C76B)
    for (const [dx, dy] of OUTLINE_OFFSETS_8) {
      octx.drawImage(srcCanvas, dx, dy);
    }
    octx.globalCompositeOperation = "source-in";
    octx.fillStyle = HINT.target.warnaTepi;
    octx.fillRect(0, 0, width, height);

    // 3b. Siluet bagian dalam lembut (#E4B03E pada opasitas rendah) agar isi sprite tetap tajam terbaca
    const innerTint = document.createElement("canvas");
    innerTint.width = width;
    innerTint.height = height;
    const ictx = innerTint.getContext("2d");
    if (ictx) {
      ictx.imageSmoothingEnabled = false;
      ictx.drawImage(srcCanvas, 0, 0);
      ictx.globalCompositeOperation = "source-in";
      ictx.fillStyle = HINT.target.warna;
      ictx.fillRect(0, 0, width, height);

      // Lubangi pusat siluet lama lalu isi dengan tint lembut supaya tepi luar tetap paling kontras
      octx.globalCompositeOperation = "destination-out";
      octx.drawImage(srcCanvas, 0, 0);
      octx.globalCompositeOperation = "source-over";
      octx.globalAlpha = 0.34;
      octx.drawImage(innerTint, 0, 0);
      octx.globalAlpha = 1;
    }

    return {
      offsetX,
      offsetY,
      width,
      height,
      silhouetteCanvas,
      opaquePixels,
    };
  }
}
