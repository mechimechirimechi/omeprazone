"use client";

import { fontKanvas } from "@/lib/game/font-kanvas";
import { useEffect, useRef } from "react";
import { CANVAS_BALANCE, DIORAMA_BALANCE, SHADOW_BALANCE } from "@/lib/game/balance";
import { gambarBayanganDiPermukaan, renderShadows, type ShadowSpec } from "@/lib/game/shadows";
import {
  type AtlasSpriteKey,
  OWNER_SPRITE_ATLAS,
} from "@/lib/game/sprites-atlas";

export type DioramaFocusMode = "splash" | "menu" | "setup";

interface LobbyDioramaCanvasProps {
  mode: DioramaFocusMode;
  className?: string;
}

const TOKOH_DIORAMA = [
  "susi",
  "don",
  "towa",
  "ciel",
  "sooda",
  "ezra",
  "miko",
  "kaf",
  "sekai",
] as const;

const IMAGE_CACHE = new Map<string, HTMLImageElement>();
const BITMAP_CACHE = new Map<string, ImageBitmap>();
const BITMAP_QUEUED = new Set<string>();
/**
 * Gambar yang bitmap-nya gagal dibuat (mis. Safari/Firefox lama menolak `createImageBitmap`
 * dengan potongan, atau `decode()` macet) memakai HTMLImageElement biasa. Tanpa ini gambar
 * tidak pernah tampil di browser tersebut.
 */
const BITMAP_GAGAL = new Set<string>();
const BITMAP_ANTRE_SEJAK = new Map<string, number>();
/** Lama menunggu bitmap sebelum memakai HTMLImageElement langsung. */
const BATAS_TUNGGU_BITMAP_MS = 1500;
const decodeQueue: Array<{ src: string; img: HTMLImageElement }> = [];
let activeDecodes = 0;
const MAX_CONCURRENT_DECODES = 1;

const ASSET_URL_BY_ID: Readonly<Record<string, string>> = {
  "tiles-hospital": "/assets/tiles/hospital-tileset.webp",
  "tiles-pharmacy-extras": "/assets/tiles/pharmacy-extras.webp",
  "item-benches-up": "/assets/items/hospital-benches-up.png",
  "item-drug-boxes": "/assets/items/drug-boxes.png",
  "item-rx-slip": "/assets/items/prescription-slip.png",
  "ui-hint-sparkle": "/assets/ui/hint-sparkle.png",
};

function pumpDecodeQueue(): void {
  if (typeof createImageBitmap !== "function") return;
  if (activeDecodes >= MAX_CONCURRENT_DECODES || decodeQueue.length === 0) return;
  const next = decodeQueue.shift()!;
  activeDecodes += 1;
  // decode() memaksa dekode WebP/PNG di ThreadPool sebelum createImageBitmap,
  // sehingga ctx.drawImage tidak memicu Decode Image sinkron di main thread.
  // Untuk sheet *-sit.webp (1584x704), diorama hanya memakai baris 0 (tinggi 176 px) sehingga
  // pemotongan sejak createImageBitmap menghemat ~13,5 MB unggahan tekstur GPU saat Commit.
  const decoded = typeof next.img.decode === "function" ? next.img.decode() : Promise.resolve();
  void decoded
    .catch(() => {})
    .then(() => {
      if (next.src.includes("-sit.") && next.img.naturalHeight > 176) {
        return createImageBitmap(next.img, 0, 0, next.img.naturalWidth, 176);
      }
      return createImageBitmap(next.img);
    })
    .then((bmp) => {
      BITMAP_CACHE.set(next.src, bmp);
    })
    .catch(() => {
      // Bitmap gagal: getCachedImage memakai HTMLImageElement yang sudah termuat
      BITMAP_GAGAL.add(next.src);
    })
    .finally(() => {
      activeDecodes -= 1;
      if (decodeQueue.length > 0) {
        window.setTimeout(pumpDecodeQueue, 64);
      }
    });
}

function scheduleBitmapDecode(src: string, img: HTMLImageElement): void {
  if (typeof createImageBitmap !== "function") return;
  if (BITMAP_CACHE.has(src) || BITMAP_QUEUED.has(src)) return;
  BITMAP_QUEUED.add(src);
  BITMAP_ANTRE_SEJAK.set(src, performance.now());
  decodeQueue.push({ src, img });
  pumpDecodeQueue();
}

function getCachedImage(src: string): CanvasImageSource | null {
  if (typeof window === "undefined") return null;
  const bmp = BITMAP_CACHE.get(src);
  if (bmp) return bmp;
  const existing = IMAGE_CACHE.get(src);
  if (existing) {
    if (existing.complete && existing.naturalWidth > 0) {
      if (typeof createImageBitmap === "function" && !BITMAP_GAGAL.has(src)) {
        scheduleBitmapDecode(src, existing);
        const sejak = BITMAP_ANTRE_SEJAK.get(src);
        // Bitmap belum siap terlalu lama (decode macet di sebagian browser): pakai gambar biasa
        if (sejak === undefined || performance.now() - sejak < BATAS_TUNGGU_BITMAP_MS) return null;
      }
      return existing;
    }
    return null;
  }
  const img = new window.Image();
  img.decoding = "async";
  img.onload = () => {
    if (typeof createImageBitmap === "function" && img.naturalWidth > 0) {
      scheduleBitmapDecode(src, img);
    }
  };
  img.src = src;
  IMAGE_CACHE.set(src, img);
  return null;
}

interface PatrolWalker {
  id: string;
  charId: string;
  waypoints: readonly {
    x: number;
    y: number;
    holdSec: number;
    holdFacing: "up" | "down" | "left" | "right";
    badge?: string;
    badgeHex?: string;
  }[];
  speed: number;
  wpIndex: number;
  x: number;
  y: number;
  facing: "up" | "down" | "left" | "right";
  moving: boolean;
  holdTimer: number;
  animTime: number;
}

interface SeatedLobbyActor {
  charId: "kahoca" | "rime" | "haru" | "koko";
  col: number;
  row: number;
  phaseOffset: number;
}

const SEATED_WAITING_ACTORS: readonly SeatedLobbyActor[] = [
  { charId: "kahoca", col: 5, row: 7, phaseOffset: 0.2 },
  { charId: "rime", col: 6, row: 7, phaseOffset: 1.9 },
  { charId: "haru", col: 10, row: 7, phaseOffset: 3.4 },
  { charId: "koko", col: 11, row: 7, phaseOffset: 5.1 },
];

const SPARKLE_SPOTS: readonly { x: number; y: number; period: number; phase: number }[] = [
  { x: 342, y: 108, period: 3.4, phase: 0.2 },
  { x: 470, y: 114, period: 3.9, phase: 1.5 },
  { x: 560, y: 106, period: 3.6, phase: 2.3 },
  { x: 454, y: 242, period: 3.2, phase: 0.9 },
  { x: 262, y: 244, period: 4.1, phase: 2.9 },
  { x: 112, y: 118, period: 3.8, phase: 1.8 },
];

function createInitialWalkers(): PatrolWalker[] {
  // Seluruh rute berada di zona terbuka cols 1.8..12.8 & rows 3.1..6.4
  // sehingga TIDAK PERNAH tertutup panel menu kanan maupun bar bawah Splash Screen!
  return [
    {
      id: "susi-pharmacist",
      charId: "susi",
      speed: 2.1,
      wpIndex: 1,
      x: 9.5,
      y: 4.1,
      facing: "down",
      moving: false,
      holdTimer: 2.4,
      animTime: 0.1,
      waypoints: [
        { x: 8.4, y: 3.15, holdSec: 2.0, holdFacing: "up", badge: "LASA OK", badgeHex: "#31A2F2" },
        { x: 9.5, y: 4.15, holdSec: 3.2, holdFacing: "down", badge: "Rx-101", badgeHex: "#5BB393" },
        { x: 10.6, y: 3.15, holdSec: 1.8, holdFacing: "up", badge: "FEFO OK", badgeHex: "#5BB393" },
        { x: 9.5, y: 4.15, holdSec: 3.0, holdFacing: "down", badge: "COUNSEL", badgeHex: "#E4B03E" },
      ],
    },
    {
      id: "don-doctor",
      charId: "don",
      speed: 1.75,
      wpIndex: 0,
      x: 5.3,
      y: 4.15,
      facing: "down",
      moving: false,
      holdTimer: 2.8,
      animTime: 0.8,
      waypoints: [
        { x: 5.3, y: 4.15, holdSec: 3.1, holdFacing: "down", badge: "STAT Rx", badgeHex: "#E4B03E" },
        { x: 6.7, y: 3.2, holdSec: 2.4, holdFacing: "up" },
      ],
    },
    {
      id: "towa-doctor",
      charId: "towa",
      speed: 1.75,
      wpIndex: 0,
      x: 10.7,
      y: 4.15,
      facing: "down",
      moving: false,
      holdTimer: 1.9,
      animTime: 1.4,
      waypoints: [
        { x: 10.7, y: 4.15, holdSec: 3.2, holdFacing: "down" },
        { x: 11.2, y: 3.2, holdSec: 2.5, holdFacing: "up" },
      ],
    },
    {
      id: "ciel-nurse",
      charId: "ciel",
      speed: 2.0,
      wpIndex: 0,
      x: 3.2,
      y: 5.8,
      facing: "left",
      moving: false,
      holdTimer: 1.6,
      animTime: 2.1,
      waypoints: [
        { x: 3.2, y: 5.8, holdSec: 2.6, holdFacing: "left", badge: "UNIT DOSE", badgeHex: "#5BB393" },
        { x: 4.9, y: 5.9, holdSec: 2.4, holdFacing: "up" },
      ],
    },
    {
      id: "sooda-pantry",
      charId: "sooda",
      speed: 1.5,
      wpIndex: 0,
      x: 2.1,
      y: 3.25,
      facing: "up",
      moving: false,
      holdTimer: 3.4,
      animTime: 0.5,
      waypoints: [
        { x: 2.1, y: 3.25, holdSec: 3.5, holdFacing: "up" },
        { x: 3.3, y: 3.5, holdSec: 2.5, holdFacing: "down" },
      ],
    },
    {
      id: "ezra-courier",
      charId: "ezra",
      speed: 2.0,
      wpIndex: 0,
      x: 11.7,
      y: 3.7,
      facing: "left",
      moving: false,
      holdTimer: 1.4,
      animTime: 1.7,
      waypoints: [
        { x: 11.7, y: 3.7, holdSec: 2.5, holdFacing: "down", badge: "FEFO", badgeHex: "#B68952" },
        { x: 11.1, y: 3.35, holdSec: 2.1, holdFacing: "up" },
      ],
    },
    {
      id: "miko-counter-patient",
      charId: "miko",
      speed: 1.8,
      wpIndex: 0,
      x: 9.2,
      y: 5.95,
      facing: "up",
      moving: false,
      holdTimer: 4.0,
      animTime: 0.9,
      waypoints: [
        { x: 9.2, y: 5.95, holdSec: 4.5, holdFacing: "up" },
        { x: 10.1, y: 5.95, holdSec: 2.4, holdFacing: "up" },
      ],
    },
    {
      id: "kaf-corridor",
      charId: "kaf",
      speed: 1.7,
      wpIndex: 0,
      x: 4.6,
      y: 6.25,
      facing: "right",
      moving: true,
      holdTimer: 0,
      animTime: 2.6,
      waypoints: [
        { x: 7.5, y: 6.25, holdSec: 2.4, holdFacing: "up" },
        { x: 4.4, y: 6.25, holdSec: 2.6, holdFacing: "up" },
      ],
    },
    {
      id: "sekai-corridor",
      charId: "sekai",
      speed: 1.6,
      wpIndex: 0,
      x: 8.2,
      y: 6.3,
      facing: "right",
      moving: true,
      holdTimer: 0,
      animTime: 1.2,
      waypoints: [
        { x: 9.8, y: 6.3, holdSec: 2.6, holdFacing: "up" },
        { x: 7.9, y: 6.3, holdSec: 2.8, holdFacing: "up" },
      ],
    },
  ];
}

/**
 * Kanvas Diorama Instalasi Farmasi Rumah Sakit 60fps yang hidup di latar Splash Screen,
 * Menu Lobi/Dashboard, dan Persiapan Shift — memaksimalkan seluruh aset karakter & tileset pemilik.
 */
export function LobbyDioramaCanvas({
  mode,
  className = "",
}: LobbyDioramaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  /** Kanvas alas statis (lantai, dinding, bayangan perabot) di bawah kanvas animasi. */
  const alasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<DioramaFocusMode>(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Sheet jalan 4 arah (36 berkas, ±1,5 MB) baru diunduh setelah pemain meninggalkan
  // layar pembuka; sebelum siap, pejalan digambar dengan sheet diam (backlog kecepatan, D-28).
  const lewatPembuka = mode !== "splash";
  useEffect(() => {
    if (!lewatPembuka) return;
    const muatSheetJalan = () => {
      for (const ch of TOKOH_DIORAMA) {
        for (const arah of ["up", "down", "left", "right"] as const) {
          getCachedImage(`/assets/characters/${ch}-walk-${arah}.webp`);
        }
      }
    };
    const idleHandle =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(muatSheetJalan, { timeout: 1500 })
        : window.setTimeout(muatSheetJalan, 300);
    return () => {
      if (typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleHandle);
      } else {
        window.clearTimeout(idleHandle);
      }
    };
  }, [lewatPembuka]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const alas = alasRef.current;
    if (!canvas || !alas) return;
    const ctx = canvas.getContext("2d");
    const alasCtx = alas.getContext("2d");
    if (!ctx || !alasCtx) return;

    // Pre-warm gambar tile utama segera; 13 sheet karakter disusul dalam 2 gelombang bertahap
    // agar unduhan, dekode, dan unggahan tekstur Commit tidak menumpuk dalam satu frame.
    for (const url of Object.values(ASSET_URL_BY_ID)) {
      getCachedImage(url);
    }
    let dibatalkan = false;
    let tPrewarmGelombang2 = 0;
    const tPrewarmKarakter = window.setTimeout(() => {
      if (dibatalkan) return;
      for (let i = 0; i < 6; i += 1) {
        const ch = TOKOH_DIORAMA[i];
        if (ch) getCachedImage(`/assets/characters/${ch}-idle.webp`);
      }
      tPrewarmGelombang2 = window.setTimeout(() => {
        if (dibatalkan) return;
        for (let i = 6; i < TOKOH_DIORAMA.length; i += 1) {
          getCachedImage(`/assets/characters/${TOKOH_DIORAMA[i]}-idle.webp`);
        }
        for (const seated of SEATED_WAITING_ACTORS) {
          getCachedImage(`/assets/characters/${seated.charId}-sit.webp`);
        }
      }, 180);
    }, 60);
    const shadowLayer = document.createElement("canvas");
    shadowLayer.width = CANVAS_BALANCE.logicalWidth;
    shadowLayer.height = CANVAS_BALANCE.logicalHeight;
    const staticShadowLayer = document.createElement("canvas");
    staticShadowLayer.width = CANVAS_BALANCE.logicalWidth;
    staticShadowLayer.height = CANVAS_BALANCE.logicalHeight;

    const walkers = createInitialWalkers();
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let dpr = 1;
    let viewLogicalW: number = CANVAS_BALANCE.logicalWidth;
    let viewLogicalH: number = CANVAS_BALANCE.logicalHeight;
    let viewOffsetX = 0;
    let viewOffsetY = 0;

    const applyBoxSize = (cssWRaw: number, cssHRaw: number) => {
      const nextDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const cssW = Math.max(1, cssWRaw || window.innerWidth || CANVAS_BALANCE.logicalWidth);
      const cssH = Math.max(1, cssHRaw || window.innerHeight || CANVAS_BALANCE.logicalHeight);
      const cssScale = Math.min(
        cssW / CANVAS_BALANCE.logicalWidth,
        cssH / CANVAS_BALANCE.logicalHeight,
      );
      viewLogicalW = Math.max(
        CANVAS_BALANCE.logicalWidth,
        Math.ceil(cssW / cssScale),
      );
      viewLogicalH = Math.max(
        CANVAS_BALANCE.logicalHeight,
        Math.ceil(cssH / cssScale),
      );
      viewOffsetX = Math.round(
        (viewLogicalW - CANVAS_BALANCE.logicalWidth) / 2,
      );
      viewOffsetY = Math.round(
        (viewLogicalH - CANVAS_BALANCE.logicalHeight) / 2,
      );
      // Resolusi kanvas mengikuti piksel layar yang benar-benar tampil: di ponsel potret
      // diorama 960 px logis diperkecil ±0,4×, jadi menggambar pada 960 × dpr membuang
      // >5× piksel. Di layar besar (perbesaran ≥ 1) tetap 1 px logis × dpr seperti dulu.
      dpr = nextDpr * Math.min(1, cssScale);
      const targetW = Math.round(viewLogicalW * dpr);
      const targetH = Math.round(viewLogicalH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (alas.width !== targetW || alas.height !== targetH) {
        alas.width = targetW;
        alas.height = targetH;
      }
    };
    const syncResolution = () => {
      const rect = canvas.getBoundingClientRect();
      applyBoxSize(rect.width, rect.height);
    };
    // Gunakan ukuran viewport awal tanpa memaksa reflow sinkron; ResizeObserver menyempurnakan ukuran.
    applyBoxSize(window.innerWidth, window.innerHeight);
    window.addEventListener("resize", syncResolution);
    const resizeObs =
      typeof ResizeObserver === "function"
        ? new ResizeObserver((entries) => {
            const box = entries[0]?.contentRect;
            if (box) applyBoxSize(box.width, box.height);
          })
        : null;
    resizeObs?.observe(canvas);

    /** Barang di atas meja/konter: bayangan kontak di permukaan, lalu barangnya. */
    const drawAtlasDiAtas = (key: AtlasSpriteKey, dx: number, dy: number, dw: number, dh: number) => {
      gambarBayanganDiPermukaan(ctx, dx + dw / 2, dy + dh - 2, dw);
      drawAtlas(key, dx, dy, dw, dh);
    };
    const itemDiAtas = (img: CanvasImageSource, sx: number, dx: number, dy: number, ukuran: number) => {
      gambarBayanganDiPermukaan(ctx, dx + ukuran / 2, dy + ukuran * 0.84, ukuran * 0.8);
      ctx.drawImage(img, sx, 0, 32, 32, dx, dy, ukuran, ukuran);
    };
    const drawAtlas = (
      key: AtlasSpriteKey,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
      target: CanvasRenderingContext2D = ctx,
    ) => {
      const reg = OWNER_SPRITE_ATLAS[key];
      const url = ASSET_URL_BY_ID[reg.assetId];
      const img = url ? getCachedImage(url) : null;
      if (!img) return;
      target.drawImage(
        img,
        reg.sx,
        reg.sy,
        reg.sw,
        reg.sh,
        Math.round(dx),
        Math.round(dy),
        Math.round(dw),
        Math.round(dh),
      );
    };

    const drawBenchHalf = (
      col: number,
      row: number,
      isBlue: boolean,
      isRightHalf: boolean,
      part: "dudukan" | "sandaran",
    ) => {
      const img = getCachedImage(ASSET_URL_BY_ID["item-benches-up"]!);
      if (!img) return;
      const { tileSize, gridOffsetY } = CANVAS_BALANCE;
      const tx = col * tileSize;
      const ty = gridOffsetY + row * tileSize;
      const sx = (isBlue ? 64 : 0) + (isRightHalf ? 32 : 0);
      if (part === "dudukan") {
        ctx.drawImage(img, sx, 0, 32, 32, tx, ty + 4, tileSize, 40);
      } else {
        ctx.drawImage(img, sx, 32, 32, 32, tx, ty + 12, tileSize, 38);
      }
    };

    const drawSingleUpChairPart = (
      key: AtlasSpriteKey,
      col: number,
      row: number,
      part: "dudukan" | "sandaran",
    ) => {
      const reg = OWNER_SPRITE_ATLAS[key];
      const url = ASSET_URL_BY_ID[reg.assetId];
      const img = url ? getCachedImage(url) : null;
      if (!img) return;
      const { tileSize, gridOffsetY } = CANVAS_BALANCE;
      const dx = col * tileSize + 4;
      const dy = gridOffsetY + row * tileSize + 2;
      const dw = 40;
      const dh = 44;
      const topSrcH = Math.max(1, Math.round(reg.sh * 0.43));
      const topDstH = Math.max(1, Math.round(dh * (topSrcH / reg.sh)));
      if (part === "dudukan") {
        ctx.drawImage(img, reg.sx, reg.sy, reg.sw, topSrcH, dx, dy, dw, topDstH);
      } else {
        ctx.drawImage(
          img,
          reg.sx,
          reg.sy + topSrcH,
          reg.sw,
          reg.sh - topSrcH,
          dx,
          dy + topDstH,
          dw,
          dh - topDstH,
        );
      }
    };

    let rafId = 0;
    let lastTs: number | null = null;
    let worldTime = 0;

    const stepWalkers = (dt: number) => {
      if (reducedMotion) return;
      for (const w of walkers) {
        w.animTime += dt;
        const target = w.waypoints[w.wpIndex];
        if (!target) continue;

        const dx = target.x - w.x;
        const dy = target.y - w.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 0.04) {
          w.x = target.x;
          w.y = target.y;
          w.moving = false;
          w.facing = target.holdFacing;
          w.holdTimer -= dt;
          if (w.holdTimer <= 0) {
            w.wpIndex = (w.wpIndex + 1) % w.waypoints.length;
            const nextWp = w.waypoints[w.wpIndex];
            w.holdTimer = nextWp ? nextWp.holdSec : 2.0;
          }
          continue;
        }

        w.moving = true;
        if (Math.abs(dx) >= Math.abs(dy)) {
          w.facing = dx < 0 ? "left" : "right";
        } else {
          w.facing = dy < 0 ? "up" : "down";
        }
        const step = w.speed * dt;
        if (dist <= step) {
          w.x = target.x;
          w.y = target.y;
          w.moving = false;
          w.facing = target.holdFacing;
          w.holdTimer = target.holdSec;
        } else {
          w.x += (dx / dist) * step;
          w.y += (dy / dist) * step;
        }
      }
    };

    /** Kunci ukuran saat alas statis terakhir digambar ("" = belum). */
    let kunciAlas = "";
    /** Tahap panggang alas: 0 belum, 1 lantai selesai, 2 bayangan statis selesai, 3 dinding selesai. */
    let kunciAlasTarget = "";
    let tahapAlas: 0 | 1 | 2 | 3 = 0;
    const polaCache = new Map<string, CanvasPattern>();
    const ambilPolaUbin = (
      c: CanvasRenderingContext2D,
      id: string,
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      dw: number,
      dh: number,
      srcUrl: string,
    ): CanvasPattern | null => {
      const ada = polaCache.get(id);
      if (ada) return ada;
      const img = getCachedImage(srcUrl);
      if (!img) return null;
      const tile = document.createElement("canvas");
      tile.width = dw;
      tile.height = dh;
      const tc = tile.getContext("2d");
      if (!tc) return null;
      tc.imageSmoothingEnabled = false;
      tc.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      const pola = c.createPattern(tile, "repeat");
      if (pola) polaCache.set(id, pola);
      return pola;
    };
    const fillAtlasTiled = (
      c: CanvasRenderingContext2D,
      key: AtlasSpriteKey,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
      tileW: number,
      tileH: number,
    ) => {
      if (dw <= 0 || dh <= 0) return;
      const reg = OWNER_SPRITE_ATLAS[key];
      const url = ASSET_URL_BY_ID[reg.assetId];
      if (!url) return;
      const pola = ambilPolaUbin(
        c,
        `${key}:${tileW}x${tileH}`,
        reg.sx,
        reg.sy,
        reg.sw,
        reg.sh,
        tileW,
        tileH,
        url,
      );
      if (!pola) return;
      c.save();
      c.translate(Math.round(dx), Math.round(dy));
      c.fillStyle = pola;
      c.fillRect(0, 0, Math.round(dw), Math.round(dh));
      c.restore();
    };
    /**
     * Lencana status staf dipanggang sekali per teks/warna/dpr: mengatur font dan mengukur
     * teks di kanvas tiap frame mahal. Cache dikosongkan saat font web selesai dimuat.
     */
    const cacheLencana = new Map<string, { kanvas: HTMLCanvasElement; lebar: number }>();
    const ukurLencanaCtx = document.createElement("canvas").getContext("2d");
    const kosongkanLencana = () => cacheLencana.clear();
    document.fonts?.addEventListener?.("loadingdone", kosongkanLencana);
    let lencanaBaruFrame = 0;
    const lencana = (teks: string, warna: string) => {
      const kunci = `${teks}|${warna}|${dpr}`;
      const ada = cacheLencana.get(kunci);
      if (ada) return ada;
      if (lencanaBaruFrame >= 1) return null;
      lencanaBaruFrame += 1;
      const ukur = ukurLencanaCtx;
      if (!ukur) return null;
      ukur.font = fontKanvas(12);
      const lebar = Math.ceil(ukur.measureText(teks).width + 10);
      const k = document.createElement("canvas");
      k.width = Math.ceil(lebar * dpr);
      k.height = Math.ceil(13 * dpr);
      const c = k.getContext("2d");
      if (!c) return null;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#121526";
      c.fillRect(0, 0, lebar, 13);
      c.strokeStyle = warna;
      c.lineWidth = 1.5;
      c.strokeRect(1, 1, lebar - 2, 11);
      c.font = fontKanvas(12);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#F2F4F7";
      c.fillText(teks, lebar / 2, 6.5);
      const hasil = { kanvas: k, lebar };
      cacheLencana.set(kunci, hasil);
      return hasil;
    };
    const specBayangan = (ax: number, ay: number, rx: number, ry: number): ShadowSpec => ({
      x: Math.round(ax + SHADOW_BALANCE.lightOffsetX),
      y: Math.round(ay + SHADOW_BALANCE.lightOffsetY),
      rx,
      ry,
      anchorX: Math.round(ax),
      anchorY: Math.round(ay),
    });
    const klipLantai = () => {
      const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;
      return {
        x: tileSize,
        y: gridOffsetY + 2 * tileSize,
        width: (gridCols - 2) * tileSize,
        height: (gridRows - 3) * tileSize,
      };
    };
    const shadowStatis: ShadowSpec[] = [];
    for (const col of [1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17]) {
      shadowStatis.push(specBayangan((col + 0.5) * CANVAS_BALANCE.tileSize, CANVAS_BALANCE.gridOffsetY + 3 * CANVAS_BALANCE.tileSize - 4, 15, 5));
    }
    for (const col of [4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16]) {
      shadowStatis.push(specBayangan((col + 0.5) * CANVAS_BALANCE.tileSize, CANVAS_BALANCE.gridOffsetY + 6 * CANVAS_BALANCE.tileSize - 4, 16, 5));
    }
    // Troli bangsal (kolom 2) dan tanaman pemisah (kolom 7, 12, 17) di baris 5
    for (const col of [2, 7, 12, 17]) {
      shadowStatis.push(
        specBayangan(
          (col + 0.5) * CANVAS_BALANCE.tileSize,
          CANVAS_BALANCE.gridOffsetY + 6 * CANVAS_BALANCE.tileSize - 4,
          col === 2 ? SHADOW_BALANCE.radii.trolley.rx : 13,
          5,
        ),
      );
    }
    // Sudut ruang tunggu: sofa, kursi roda, dan tanaman tinggi
    {
      const { tileSize: t, gridOffsetY: oy } = CANVAS_BALANCE;
      shadowStatis.push(specBayangan(1 * t + 2 + 44, oy + 7 * t + 4 + 44 - 4, 34, 6));
      shadowStatis.push(specBayangan(1 * t + 8 + 21, oy + 8 * t + 6 + 40 - 4, 16, 5));
      shadowStatis.push(specBayangan(17 * t + 4 + 20, oy + 7 * t + 2 + 44 - 4, 13, 5));
    }
    for (const col of [3, 5, 6, 10, 11, 12]) {
      shadowStatis.push(
        specBayangan(
          (col + 0.5) * CANVAS_BALANCE.tileSize,
          CANVAS_BALANCE.gridOffsetY + 7 * CANVAS_BALANCE.tileSize + 40,
          col === 3 || col === 12 ? 13 : 22,
          6,
        ),
      );
    }
    /** Latar dan ubin lantai (statis, diisi dengan pattern agar cepat). */
    const gambarLantai = (
      c: CanvasRenderingContext2D,
      padCols: number,
      padRows: number,
    ) => {
      const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;
      // Latar dasar krem lantai hangat (tanpa ruang biru gelap)
      c.fillStyle = "#D5C9B1";
      c.fillRect(-viewOffsetX, -viewOffsetY, viewLogicalW, viewLogicalH);

      // 1. Lantai interior instalasi farmasi penuh sampai tepi layar dengan fillRect pattern
      const leftX = -padCols * tileSize;
      const rightX = (gridCols + padCols) * tileSize;
      const topY = gridOffsetY + 2 * tileSize;
      const row5Y = gridOffsetY + 5 * tileSize;
      const row6Y = gridOffsetY + 6 * tileSize;
      const bottomY = gridOffsetY + (gridRows + padRows) * tileSize;
      const woodSplitX = 4 * tileSize;

      // Aqua latar utama (baris 2..5) lalu timpa zona kayu (cols <= 3, rows <= 4) & krem (baris >= 6)
      fillAtlasTiled(c, "floorAquaTile", leftX, topY, rightX - leftX, row6Y - topY, tileSize, tileSize);
      fillAtlasTiled(c, "floorParquetWood", leftX, topY, woodSplitX - leftX, row5Y - topY, tileSize, tileSize);
      fillAtlasTiled(c, "floorCreamTile", leftX, row6Y, rightX - leftX, bottomY - row6Y, tileSize, tileSize);
    };

    const gambarBayanganStatis = (c: CanvasRenderingContext2D) => {
      renderShadows(c, staticShadowLayer, shadowStatis, klipLantai(), SHADOW_BALANCE.globalAlpha);
    };

    /** Dinding utara + pintu + papan tanda: statis, dipanggang ke cache pada frame terpisah. */
    const gambarDinding = (c: CanvasRenderingContext2D, padCols: number) => {
      const { tileSize, gridCols, gridOffsetY } = CANVAS_BALANCE;
      const leftX = -padCols * tileSize;
      const rightX = (gridCols + padCols) * tileSize;
      const woodEndX = 4 * tileSize;
      const extBottom = gridOffsetY + 18;
      const extTop = -viewOffsetY - 30;
      const extH = Math.max(0, extBottom - extTop);

      const drawExtStrip = (key: AtlasSpriteKey, dx: number, dw: number) => {
        if (extH <= 0 || dw <= 0) return;
        const reg = OWNER_SPRITE_ATLAS[key];
        const url = ASSET_URL_BY_ID[reg.assetId];
        if (!url) return;
        const srcOffY = key === "wallRoomWood" ? 16 : 4;
        const pola = ambilPolaUbin(c, `ext:${key}`, reg.sx, reg.sy + srcOffY, reg.sw, 20, tileSize, 30, url);
        if (!pola) return;
        // Mulai pola sejajar tepi bawah ekstensi agar sambungan ke dinding di bawahnya persis sama
        const startY = extBottom - Math.ceil(extH / 30) * 30;
        c.save();
        c.beginPath();
        c.rect(Math.round(dx), Math.round(extTop), Math.round(dw), Math.round(extBottom - extTop));
        c.clip();
        c.translate(Math.round(dx), Math.round(startY));
        c.fillStyle = pola;
        c.fillRect(0, 0, Math.round(dw), Math.round(extBottom - startY));
        c.restore();
      };

      drawExtStrip("wallRoomWood", leftX, woodEndX - leftX);
      drawExtStrip("wallHospitalMint", woodEndX, rightX - woodEndX);

      for (let kol = -padCols; kol <= gridCols - 1 + padCols; kol += 1) {
        const x = kol * tileSize;
        if (kol <= 3) {
          drawAtlas("wallRoomWood", x, gridOffsetY, tileSize, tileSize * 2, c);
        } else {
          const isWin = kol === 5 || kol === 13 || kol === 16;
          drawAtlas(
            isWin ? "wallHospitalWindowMint" : "wallHospitalMint",
            x,
            gridOffsetY,
            tileSize,
            tileSize * 2,
            c,
          );
        }
      }
      drawAtlas("doorBrownWood", 2 * tileSize + 2, gridOffsetY + 46, 44, 50, c);
      drawAtlas("signRedCross", 9 * tileSize + 6, gridOffsetY + 14, 36, 36, c);
      drawAtlas("signHospitalH", 10 * tileSize + 6, gridOffsetY + 14, 36, 36, c);
      drawAtlas("doorElevator", 18 * tileSize - 2, gridOffsetY + 46, 44, 50, c);
    };

    const walkerShadows: ShadowSpec[] = walkers.map(() => ({
      x: 0,
      y: 0,
      rx: 13,
      ry: 5,
      anchorX: 0,
      anchorY: 0,
    }));

    const renderScene = () => {
      lencanaBaruFrame = 0;
      const { tileSize, gridOffsetY } = CANVAS_BALANCE;
      const padCols = Math.ceil(viewOffsetX / tileSize) + 2;
      const padRows = Math.ceil((viewOffsetY + gridOffsetY) / tileSize) + 2;

      // Panggang alas statis dalam 3 frame kecil terpisah agar tidak ada frame pertama >10 ms.
      const kunciCache = `${canvas.width}x${canvas.height}x${dpr}x${viewOffsetX}x${viewOffsetY}`;
      const lantaiSiap =
        getCachedImage(ASSET_URL_BY_ID["tiles-pharmacy-extras"]!) !== null &&
        getCachedImage(ASSET_URL_BY_ID["tiles-hospital"]!) !== null;
      if (kunciCache !== kunciAlasTarget) {
        kunciAlasTarget = kunciCache;
        tahapAlas = 0;
        kunciAlas = "";
      }
      if (kunciAlas !== kunciCache && lantaiSiap) {
        alasCtx.setTransform(dpr, 0, 0, dpr, dpr * viewOffsetX, dpr * viewOffsetY);
        alasCtx.imageSmoothingEnabled = false;
        if (tahapAlas === 0) {
          gambarLantai(alasCtx, padCols, padRows);
          tahapAlas = 1;
          return;
        } else if (tahapAlas === 1) {
          gambarBayanganStatis(alasCtx);
          tahapAlas = 2;
          return;
        } else if (tahapAlas === 2) {
          gambarDinding(alasCtx, padCols);
          tahapAlas = 3;
          kunciAlas = kunciCache;
          return;
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(
        dpr,
        0,
        0,
        dpr,
        dpr * viewOffsetX,
        dpr * viewOffsetY,
      );
      ctx.imageSmoothingEnabled = false;

      // Bayangan pejalan (bergerak) digambar tiap frame tanpa alokasi array/objek baru
      for (let i = 0; i < walkers.length; i += 1) {
        const w = walkers[i]!;
        const s = walkerShadows[i]!;
        const ax = Math.round(w.x * tileSize + tileSize / 2);
        const ay = Math.round(gridOffsetY + w.y * tileSize + tileSize - 5);
        s.x = ax + SHADOW_BALANCE.lightOffsetX;
        s.y = ay + SHADOW_BALANCE.lightOffsetY;
        s.anchorX = ax;
        s.anchorY = ay;
      }
      renderShadows(ctx, shadowLayer, walkerShadows, klipLantai(), SHADOW_BALANCE.globalAlpha);

      // 4. Y-Sorted Perabot Farmasi, Kursi Tunggu Terpisah (Dudukan/Sandaran), & 13 Karakter Chibi
      interface DrawItem {
        sortY: number;
        draw: () => void;
      }
      const items: DrawItem[] = [];

      // Baris 2: Pantri, Rak Obat Lengkap, Lemari Kaca & Kulkas Cold Chain
      items.push({
        sortY: 3 * tileSize,
        draw: () => {
          const y = gridOffsetY + 2 * tileSize;
          // Pantri Staf
          drawAtlas("tablePantryWood", 1 * tileSize, y, 3 * tileSize, tileSize);
          drawAtlasDiAtas("pantryCoffee", 1 * tileSize + 14, y - 10, 32, 32);
          drawAtlasDiAtas("pantrySnack", 1 * tileSize + 56, y - 10, 32, 32);
          drawAtlasDiAtas("crateWood", 3 * tileSize + 6, y + 6, 34, 34);

          // Drug Shelf & Apothecary Drawers
          drawAtlas("shelfPharmacyWhite", 6 * tileSize, y - 22, 192, 70);
          drawAtlas("apothecaryDrawers", 10 * tileSize + 2, y - 18, 142, 66);

          // Cold Chain 2-8C & Glass Medicine Cabinets
          drawAtlas("cabinetMedicineGlass", 15 * tileSize + 2, y - 28, 46, 76);
          drawAtlas("fridgeHospitalTall", 16 * tileSize + 2, y - 28, 46, 76);
          drawAtlas("drawerMedicalGrey", 17 * tileSize + 4, y - 18, 42, 66);
        },
      });

      // Baris 5: Troli Bangsal, Meja Screening, Konter Utama Dispensing 1 & Konter Konsultasi 2
      items.push({
        sortY: 6 * tileSize,
        draw: () => {
          const y = gridOffsetY + 5 * tileSize;
          const rxImg = getCachedImage(ASSET_URL_BY_ID["item-rx-slip"]!);
          const boxImg = getCachedImage(ASSET_URL_BY_ID["item-drug-boxes"]!);

          // Ward Trolley di sayap kiri
          drawAtlas("cartMedicineBlue", 2 * tileSize + 4, y - 16, 42, 66);

          // Meja Rx Screening & Telepon Klinis
          drawAtlas("deskBlueClinical", 4 * tileSize, y + 4, 3 * tileSize, tileSize - 4);
          drawAtlasDiAtas("monitorDesktop", 4 * tileSize + 14, y - 10, 34, 26);
          drawAtlasDiAtas("phoneHospital", 5 * tileSize + 16, y - 8, 26, 26);
          if (rxImg) itemDiAtas(rxImg, 0, 6 * tileSize + 8, y + 2, 28);

          // Tanaman pemisah
          drawAtlas("plantTall", 7 * tileSize + 4, y + 2, 40, 44);

          // Konter Utama Dispensing 1
          drawAtlas("counterWhiteBlue", 8 * tileSize, y + 4, 4 * tileSize, tileSize - 2);
          drawAtlasDiAtas("monitorDesktop", 8 * tileSize + 16, y - 10, 32, 26);
          if (boxImg) {
            itemDiAtas(boxImg, 0, 9 * tileSize + 22, y - 6, 26);
            itemDiAtas(boxImg, 64, 10 * tileSize + 4, y - 6, 26);
          }
          drawAtlasDiAtas("phoneHospital", 11 * tileSize + 4, y - 6, 26, 26);

          // Bonsai & Konter Kayu Layanan VAS / Konseling
          drawAtlas("plantBonsai", 12 * tileSize + 4, y + 2, 40, 44);
          drawAtlas("counterWood", 13 * tileSize, y + 4, 4 * tileSize, tileSize - 2);
          drawAtlasDiAtas("monitorDesktop", 13 * tileSize + 16, y - 10, 32, 26);
          if (rxImg) itemDiAtas(rxImg, 0, 15 * tileSize + 6, y - 2, 26);
          drawAtlas("plantFlowers", 17 * tileSize + 8, y + 6, 36, 38);
        },
      });

      // Perabot sudut ruang tunggu farmasi (sofa cokelat RS, kursi roda, tanaman, & kursi kayu)
      items.push({
        sortY: 9.2 * tileSize,
        draw: () => {
          drawAtlas(
            "sofaBrownHospital",
            1 * tileSize + 2,
            gridOffsetY + 7 * tileSize + 4,
            88,
            44,
          );
          drawAtlas(
            "wheelchairHospital",
            1 * tileSize + 8,
            gridOffsetY + 8 * tileSize + 6,
            42,
            40,
          );
          drawAtlas(
            "plantTall",
            17 * tileSize + 4,
            gridOffsetY + 7 * tileSize + 2,
            40,
            44,
          );
        },
      });

      // Kursi Tunggu Menghadap Atas (baris 7, cols 3..12 agar 100% bebas dari panel menu kanan termasuk layar 4:3)
      for (const seatCol of [3, 12]) {
        const key: AtlasSpriteKey =
          seatCol === 3 ? "chairClinicTealUp" : "chairWoodOakUp";
        items.push({
          sortY: 7.15 * tileSize,
          draw: () => drawSingleUpChairPart(key, seatCol, 7, "dudukan"),
        });
        items.push({
          sortY: 7.96 * tileSize,
          draw: () => drawSingleUpChairPart(key, seatCol, 7, "sandaran"),
        });
      }
      for (const b of [
        { col: 5, blue: false, right: false },
        { col: 6, blue: false, right: true },
        { col: 10, blue: true, right: false },
        { col: 11, blue: true, right: true },
      ]) {
        items.push({
          sortY: 7.15 * tileSize,
          draw: () => drawBenchHalf(b.col, 7, b.blue, b.right, "dudukan"),
        });
        items.push({
          sortY: 7.96 * tileSize,
          draw: () => drawBenchHalf(b.col, 7, b.blue, b.right, "sandaran"),
        });
      }

      // 4 Pasien Duduk Menghadap Atas (Kahoca, Rime, Haru, Koko)
      for (const s of SEATED_WAITING_ACTORS) {
        items.push({
          sortY: (s.row + 0.55) * tileSize,
          draw: () => {
            const img = getCachedImage(`/assets/characters/${s.charId}-sit.webp`);
            if (!img) return;
            const localT = worldTime + s.phaseOffset;
            const cycle = localT % 7.5;
            // Variasi gerakan duduk alami: bernapas, melihat ponsel, atau menoleh
            const colFrame = reducedMotion
              ? 1
              : cycle > 5.8
                ? 5 + (Math.floor(localT * 3) % 2)
                : cycle > 4.6
                  ? 3 + (Math.floor(s.phaseOffset) % 2)
                  : 1 + (Math.floor(localT * 2.2) % 2);
            const renderSize = 66;
            const px = s.col * tileSize;
            const py = gridOffsetY + s.row * tileSize - 10;
            const dx = Math.round(px + (tileSize - renderSize) / 2);
            const dy = Math.round(py + tileSize - renderSize - 1);
            ctx.drawImage(
              img,
              colFrame * 176,
              0, // Row 0 = menghadap atas (punggung)
              176,
              176,
              dx,
              dy,
              renderSize,
              renderSize,
            );
          },
        });
      }

      // 9 Staf & Pasien Berjalan / Bertugas
      for (const w of walkers) {
        items.push({
          sortY: (w.y + 0.89) * tileSize,
          draw: () => {
            // Di layar pembuka sheet jalan belum diunduh: pakai sheet diam saja
            const sheetUrl = w.moving && modeRef.current !== "splash"
              ? `/assets/characters/${w.charId}-walk-${w.facing}.webp`
              : `/assets/characters/${w.charId}-idle.webp`;
            const img =
              getCachedImage(sheetUrl) ??
              getCachedImage(`/assets/characters/${w.charId}-idle.webp`);
            if (!img) return;
            const fps = w.moving ? 9.5 : 6.2;
            const frame = reducedMotion
              ? 0
              : Math.floor(w.animTime * fps) % 8;
            const bob =
              w.moving || reducedMotion
                ? 0
                : Math.round(Math.sin(w.animTime * 4.8) * 1);
            const renderSize = w.charId === "susi" ? 68 : 66;
            const px = w.x * tileSize;
            const py = gridOffsetY + w.y * tileSize;
            const dx = Math.round(px + (tileSize - renderSize) / 2);
            const dy = Math.round(py + tileSize - renderSize + 3 + bob);

            ctx.drawImage(
              img,
              frame * 176,
              0,
              176,
              176,
              dx,
              dy,
              renderSize,
              renderSize,
            );

            // Badge status kecil saat staf berhenti melayani stasiun (hanya di Splash / Menu)
            const wp = w.waypoints[w.wpIndex];
            if (!w.moving && wp?.badge && modeRef.current !== "setup") {
              const l = lencana(wp.badge, wp.badgeHex ?? "#5BB393");
              if (l) {
                const cx = Math.round(px + tileSize / 2);
                const bx = Math.round(cx - l.lebar / 2);
                ctx.drawImage(l.kanvas, bx, dy - 10, l.lebar, 13);
              }
            }
          },
        });
      }

      items.sort((a, b) => a.sortY - b.sortY);
      for (const it of items) {
        it.draw();
      }

      // 5. Kilau bintang piksel halus pada rak obat & konter
      const sparkleImg = getCachedImage(ASSET_URL_BY_ID["ui-hint-sparkle"]!);
      if (sparkleImg && !reducedMotion) {
        ctx.save();
        for (const sp of SPARKLE_SPOTS) {
          const cycle = (worldTime + sp.phase) % sp.period;
          if (cycle > 0.85) continue;
          const p = cycle / 0.85;
          const alpha = Math.sin(Math.PI * p) * 0.88;
          const frame = Math.min(3, Math.floor(p * 4));
          ctx.globalAlpha = alpha;
          ctx.drawImage(sparkleImg, frame * 16, 0, 16, 16, sp.x - 8, sp.y - 8, 16, 16);
        }
        ctx.restore();
      }

      // 6. Penyesuaian kontras ringan hanya pada layar Persiapan Shift (Splash & Menu terang penuh)
      const activeMode = modeRef.current;
      if (activeMode === "setup") {
        ctx.fillStyle = "rgba(24, 24, 24, 0.22)";
        ctx.fillRect(-viewOffsetX, -viewOffsetY, viewLogicalW, viewLogicalH);
      }
    };

    // Diorama latar cukup 30 fps: separuh kerja CPU dibanding 60 fps, gerak tetap halus.
    const jedaFrameMs = 1000 / DIORAMA_BALANCE.fpsMaks;
    let akumulasiMs = 0;
    const tick = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const selisihMs = Math.max(0, ts - lastTs);
      lastTs = ts;
      akumulasiMs += selisihMs;
      if (akumulasiMs + 1 >= jedaFrameMs) {
        const dt = Math.min(0.05, akumulasiMs / 1000);
        akumulasiMs = 0;
        worldTime += dt;
        stepWalkers(dt);
        renderScene();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      dibatalkan = true;
      window.clearTimeout(tPrewarmKarakter);
      window.clearTimeout(tPrewarmGelombang2);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncResolution);
      resizeObs?.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", kosongkanLencana);
    };
  }, []);

  return (
    <>
      <canvas
        ref={alasRef}
        aria-hidden="true"
        className={`pixel-art pointer-events-none absolute inset-0 block h-full w-full ${className}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pixel-art pointer-events-none absolute inset-0 block h-full w-full ${className}`}
      />
    </>
  );
}
