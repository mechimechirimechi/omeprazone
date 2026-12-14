import { fontKanvas } from "./font-kanvas";
import { CANVAS_BALANCE, SHADOW_BALANCE } from "./balance";
import type { WaitingSeat } from "./roles/types";

export interface ShadowSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  anchorX: number;
  anchorY: number;
  tag?: string;
  /**
   * Setengah lebar bagian lurus (piksel) untuk bayangan perabot berbentuk kapsul: satu bayangan
   * menyatu selebar alas meja/rak, bukan deretan elips kecil per tile.
   */
  inti?: number;
}

export interface FloorClipBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

const lctxCache = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();
const stampElipsCache = new Map<string, HTMLCanvasElement>();

/**
 * Menggambar elips piksel bertepi tegas (tanpa blur anti-aliasing dan tanpa ctx.shadowBlur)
 * dalam warna hitam solid ke kanvas layer bayangan offscreen.
 */
function fillPixelCrispEllipse(
  lctx: CanvasRenderingContext2D,
  cxFloat: number,
  cyFloat: number,
  rxFloat: number,
  ryFloat: number,
  intiFloat = 0,
): void {
  const cx = Math.round(cxFloat);
  const cy = Math.round(cyFloat);
  const inti = Math.max(0, Math.round(intiFloat));
  const rx = Math.max(2, Math.round(rxFloat)) + inti;
  const ry = Math.max(1, Math.round(ryFloat));
  const rxUjung = rx - inti;

  if (typeof document !== "undefined") {
    const kunci = `${rx}x${ry}:${inti}`;
    let stamp = stampElipsCache.get(kunci);
    if (!stamp) {
      stamp = document.createElement("canvas");
      stamp.width = rx * 2;
      stamp.height = ry * 2 + 1;
      const sctx = stamp.getContext("2d");
      if (sctx) {
        sctx.fillStyle = "#000000";
        const ryDenom = ry + 0.35;
        for (let dy = -ry; dy <= ry; dy += 1) {
          const norm = (dy * dy) / (ryDenom * ryDenom);
          if (norm >= 1) continue;
          const halfSpan = inti + Math.max(1, Math.round(rxUjung * Math.sqrt(1 - norm)));
          sctx.fillRect(rx - halfSpan, ry + dy, halfSpan * 2, 1);
        }
        stampElipsCache.set(kunci, stamp);
      }
    }
    if (stampElipsCache.has(kunci)) {
      lctx.drawImage(stamp, cx - rx, cy - ry);
      return;
    }
  }

  const ryDenom = ry + 0.35;
  for (let dy = -ry; dy <= ry; dy += 1) {
    const norm = (dy * dy) / (ryDenom * ryDenom);
    if (norm >= 1) continue;
    const halfSpan = inti + Math.max(1, Math.round(rxUjung * Math.sqrt(1 - norm)));
    lctx.fillRect(cx - halfSpan, cy + dy, halfSpan * 2, 1);
  }
}

/**
 * Bayangan kontak untuk barang yang berdiri di atas permukaan perabot (bukan lantai).
 * Lapisan bayangan lantai digambar sebelum perabot sehingga tertutup meja; barang di atas meja
 * memakai bayangan ini, digambar tepat sebelum barangnya, dengan arah cahaya yang sama.
 */
export function gambarBayanganDiPermukaan(
  ctx: CanvasRenderingContext2D,
  pusatX: number,
  alasY: number,
  lebarBarang: number,
): void {
  const { lightOffsetX, lightOffsetY, permukaan } = SHADOW_BALANCE;
  ctx.save();
  ctx.globalAlpha = permukaan.alpha;
  ctx.fillStyle = "#000000";
  fillPixelCrispEllipse(
    ctx,
    pusatX + lightOffsetX,
    alasY + lightOffsetY,
    Math.max(permukaan.rxMin, lebarBarang * permukaan.rasioLebar),
    permukaan.ry,
  );
  ctx.restore();
}

/**
 * Lintasan bayangan tunggal:
 * 1. Merender seluruh elips kontak kaki/perabot dengan warna hitam solid (#000) ke kanvas offscreen.
 * 2. Menggabungkan (composite) satu kali ke kanvas utama dengan globalAlpha ~0.28 dan clip ke lantai ruangan,
 *    sehingga bayangan yang bertumpang-tindih tidak pernah menggelap dua kali dan tidak pernah menimpa dinding/sprite.
 */
export function renderShadows(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  shadows: readonly ShadowSpec[],
  floorClip: FloorClipBounds,
  alpha: number = SHADOW_BALANCE.globalAlpha,
): void {
  let lctx = lctxCache.get(layer);
  if (!lctx) {
    const got = layer.getContext("2d");
    if (!got) return;
    lctx = got;
    lctxCache.set(layer, lctx);
  }

  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.imageSmoothingEnabled = false;
  // Hanya area yang berubah yang dibersihkan & digabung (bukan seluruh layer tiap frame):
  // hasil gambar sama persis, kerja piksel jauh lebih sedikit.
  const kini = kotakBayangan(shadows, layer.width, layer.height);
  const lalu = kotakTerakhir.get(layer);
  const bersih = gabungKotak(lalu ?? null, kini);
  if (bersih) lctx.clearRect(bersih.x, bersih.y, bersih.w, bersih.h);
  if (kini) kotakTerakhir.set(layer, kini);
  else kotakTerakhir.delete(layer);
  if (!kini) return;
  lctx.fillStyle = "#000000";

  for (const s of shadows) {
    fillPixelCrispEllipse(lctx, s.x, s.y, s.rx, s.ry, s.inti);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(
    Math.round(floorClip.x),
    Math.round(floorClip.y),
    Math.round(floorClip.width),
    Math.round(floorClip.height),
  );
  ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  // Layer berukuran logis: piksel layer dipetakan 1:1 ke koordinat logis kanvas tujuan
  const skalaX = CANVAS_BALANCE.logicalWidth / layer.width;
  const skalaY = CANVAS_BALANCE.logicalHeight / layer.height;
  ctx.drawImage(
    layer,
    kini.x,
    kini.y,
    kini.w,
    kini.h,
    kini.x * skalaX,
    kini.y * skalaY,
    kini.w * skalaX,
    kini.h * skalaY,
  );
  ctx.restore();
}

interface KotakPiksel {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Kotak terakhir yang terisi bayangan per layer, untuk dibersihkan pada panggilan berikutnya. */
const kotakTerakhir = new WeakMap<HTMLCanvasElement, KotakPiksel>();

/** Kotak pembatas semua elips (dengan sedikit margin), dijepit ke ukuran layer. */
export function kotakBayangan(
  shadows: readonly ShadowSpec[],
  lebar: number,
  tinggi: number,
): KotakPiksel | null {
  if (shadows.length === 0) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const s of shadows) {
    const rx = Math.max(2, Math.round(s.rx)) + Math.round(s.inti ?? 0) + 2;
    const ry = Math.max(1, Math.round(s.ry)) + 2;
    const cx = Math.round(s.x);
    const cy = Math.round(s.y);
    x0 = Math.min(x0, cx - rx);
    y0 = Math.min(y0, cy - ry);
    x1 = Math.max(x1, cx + rx);
    y1 = Math.max(y1, cy + ry);
  }
  const x = Math.max(0, Math.floor(x0));
  const y = Math.max(0, Math.floor(y0));
  const kanan = Math.min(lebar, Math.ceil(x1));
  const bawah = Math.min(tinggi, Math.ceil(y1));
  if (kanan <= x || bawah <= y) return null;
  return { x, y, w: kanan - x, h: bawah - y };
}

function gabungKotak(a: KotakPiksel | null, b: KotakPiksel | null): KotakPiksel | null {
  if (!a) return b;
  if (!b) return a;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}

/**
 * Overlay diagnostik saat URL memuat `?debug=1`:
 * Menampilkan garis batas elips bayangan, titik silang anchor kaki (+), dan status kursi tunggu.
 */
export function renderShadowAndSeatDebug(
  ctx: CanvasRenderingContext2D,
  shadows: readonly ShadowSpec[],
  seats: readonly WaitingSeat[],
): void {
  const { tileSize, gridOffsetY } = CANVAS_BALANCE;
  ctx.save();

  // 1. Area bayangan (cyan) & titik anchor kaki (merah-magenta)
  for (const s of shadows) {
    const cx = Math.round(s.x);
    const cy = Math.round(s.y);
    ctx.strokeStyle = "#31A2F2";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.round(s.rx), Math.round(s.ry), 0, 0, Math.PI * 2);
    ctx.stroke();

    const ax = Math.round(s.anchorX);
    const ay = Math.round(s.anchorY);
    ctx.fillStyle = "#C83E37";
    ctx.fillRect(ax - 3, ay, 7, 1);
    ctx.fillRect(ax, ay - 3, 1, 7);
  }

  // 2. Titik duduk & status kursi (free / reserved / occupied)
  ctx.font = fontKanvas(12);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const seat of seats) {
    const tx = seat.tile.col * tileSize;
    const ty = gridOffsetY + seat.tile.row * tileSize;
    const seatPxX = Math.round(tx + tileSize / 2 + seat.seatOffset.x);
    const seatPxY = Math.round(ty + tileSize / 2 + seat.seatOffset.y);

    ctx.strokeStyle =
      seat.state === "free"
        ? "#5BB393"
        : seat.state === "reserved"
          ? "#E4B03E"
          : "#C83E37";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);

    ctx.fillStyle = "#E4B03E";
    ctx.fillRect(seatPxX - 2, seatPxY - 2, 4, 4);

    const tag = `${seat.facing.toUpperCase()}:${seat.state[0]?.toUpperCase() ?? "F"}`;
    ctx.fillStyle = "#121526";
    ctx.fillRect(seatPxX - 16, ty + tileSize - 11, 32, 10);
    ctx.fillStyle = "#F2F4F7";
    ctx.fillText(tag, seatPxX, ty + tileSize - 6);
  }

  ctx.restore();
}
