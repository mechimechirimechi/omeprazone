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
}

export interface FloorClipBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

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
): void {
  const cx = Math.round(cxFloat);
  const cy = Math.round(cyFloat);
  const rx = Math.max(2, Math.round(rxFloat));
  const ry = Math.max(1, Math.round(ryFloat));

  const ryDenom = ry + 0.35;
  for (let dy = -ry; dy <= ry; dy += 1) {
    const norm = (dy * dy) / (ryDenom * ryDenom);
    if (norm >= 1) continue;
    const halfSpan = Math.max(1, Math.round(rx * Math.sqrt(1 - norm)));
    lctx.fillRect(cx - halfSpan, cy + dy, halfSpan * 2, 1);
  }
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
  const lctx = layer.getContext("2d");
  if (!lctx) return;

  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.imageSmoothingEnabled = false;
  lctx.clearRect(0, 0, layer.width, layer.height);
  lctx.fillStyle = "#000000";

  for (const s of shadows) {
    fillPixelCrispEllipse(lctx, s.x, s.y, s.rx, s.ry);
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
  ctx.drawImage(
    layer,
    0,
    0,
    CANVAS_BALANCE.logicalWidth,
    CANVAS_BALANCE.logicalHeight,
  );
  ctx.restore();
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
