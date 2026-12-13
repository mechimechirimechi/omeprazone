"use client";

import {
  type ButtonHTMLAttributes,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { playUiSfx, type UiSfxCue } from "@/lib/game/audio";
import type { RoleId } from "@/lib/game/balance";
import { useGameStore } from "@/lib/store/game-store";

export type PixelIconName =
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

const ICON_INDEX: Record<PixelIconName, number> = {
  tenaga: 0,
  stamina: 1,
  moral: 2,
  uang: 3,
  kacau: 4,
  clock: 5,
  rx: 6,
  pill: 7,
  cold: 8,
  trolley: 9,
  box: 10,
  ppe: 11,
  coffee: 12,
  meal: 13,
  "star-full": 14,
  "star-empty": 15,
  trophy: 16,
  medal: 17,
  book: 18,
  gear: 19,
  play: 20,
  pause: 21,
  close: 22,
  "arrow-left": 23,
  "arrow-right": 24,
  check: 25,
  alert: 26,
  phone: 27,
  car: 28,
  rotate: 29,
  lock: 30,
  sound: 31,
};

export function PixelIcon({
  name,
  size = 24,
  className = "",
}: {
  name: PixelIconName;
  size?: 16 | 20 | 24 | 32 | 40 | 48;
  className?: string;
}) {
  const idx = ICON_INDEX[name];
  const col = idx % 8;
  const row = Math.floor(idx / 8);

  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: 'url("/assets/ui/ui-icons.png")',
        backgroundRepeat: "no-repeat",
        backgroundSize: `${size * 8}px ${size * 4}px`,
        backgroundPosition: `-${col * size}px -${row * size}px`,
      }}
    />
  );
}

export function DrugBoxSprite({
  colorIndex,
  size = 32,
  className = "",
}: {
  colorIndex: 0 | 1 | 2 | 3 | 4 | 5;
  size?: 24 | 32 | 40 | 48;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: 'url("/assets/items/drug-boxes.png")',
        backgroundRepeat: "no-repeat",
        backgroundSize: `${size * 6}px ${size}px`,
        backgroundPosition: `-${colorIndex * size}px 0px`,
      }}
    />
  );
}

/**
 * Emblem papan tanda rumah sakit asli (`+` Merah atau `H` Biru) dari `tilesethospital-4.png`
 * pada skala piksel bulat (`1x = 30px` atau `2x = 60px`).
 */
export function HospitalCrestSprite({
  kind,
  scale = 1,
  className = "",
}: {
  kind: "cross" | "h";
  scale?: 1 | 2;
  className?: string;
}) {
  const size = 30 * scale;
  const sheetPx = 512 * scale;
  const sx = (kind === "cross" ? 256 : 288) * scale;
  const sy = 256 * scale;

  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: 'url("/assets/tiles/hospital-tileset.webp")',
        backgroundRepeat: "no-repeat",
        backgroundSize: `${sheetPx}px ${sheetPx}px`,
        backgroundPosition: `-${sx}px -${sy}px`,
      }}
    />
  );
}

/**
 * Sprite item khas tiap unit instalasi farmasi (`Rx`, Kardus FEFO, Troli Bangsal, Mobil Drive-Thru, APD).
 */
export function RoleAssetSprite({
  role,
  className = "",
}: {
  role: RoleId;
  className?: string;
}) {
  if (role === "kasir") {
    return (
      <span
        aria-hidden="true"
        className={`pixel-art inline-block h-8 w-8 shrink-0 bg-no-repeat ${className}`}
        style={{
          backgroundImage: 'url("/assets/items/prescription-slip.png")',
          backgroundSize: "32px 32px",
        }}
      />
    );
  }
  if (role === "gudang") {
    return (
      <span
        aria-hidden="true"
        className={`pixel-art inline-block h-8 w-8 shrink-0 bg-no-repeat ${className}`}
        style={{
          backgroundImage: 'url("/assets/items/parcel-box.png")',
          backgroundSize: "64px 32px",
          backgroundPosition: "0px 0px",
        }}
      />
    );
  }
  if (role === "rawat_inap") {
    return (
      <span
        aria-hidden="true"
        className={`pixel-art inline-block h-8 w-8 shrink-0 bg-no-repeat ${className}`}
        style={{
          backgroundImage: 'url("/assets/items/pharmacy-trolley.png")',
          backgroundSize: "64px 32px",
          backgroundPosition: "-32px 0px",
        }}
      />
    );
  }
  if (role === "vas") {
    return (
      <span
        aria-hidden="true"
        className={`pixel-art inline-block h-8 w-10 shrink-0 bg-no-repeat ${className}`}
        style={{
          backgroundImage: 'url("/assets/npc/drive-thru-car.png")',
          backgroundSize: "128px 32px",
          backgroundPosition: "0px 0px",
        }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block h-8 w-8 shrink-0 bg-no-repeat ${className}`}
      style={{
        backgroundImage: 'url("/assets/items/ppe-kit.png")',
        backgroundSize: "128px 32px",
        backgroundPosition: "-32px 0px",
      }}
    />
  );
}

export type PixelButtonVariant =
  | "primary"
  | "secondary"
  | "slate"
  | "warn"
  | "danger";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
  selected?: boolean;
  sfxCue?: UiSfxCue;
  align?: "left" | "center" | "between";
  children: ReactNode;
}

export function PixelButton({
  variant = "secondary",
  selected = false,
  sfxCue = "click",
  align = "center",
  className = "",
  disabled,
  onClick,
  onPointerEnter,
  children,
  ...rest
}: PixelButtonProps) {
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));

  const variantClass =
    variant === "primary"
      ? "px-btn-primary"
      : variant === "slate"
        ? "px-btn-slate"
        : variant === "warn"
          ? "px-btn-warn"
          : variant === "danger"
            ? "px-btn-danger"
            : "px-btn-secondary";

  const alignClass =
    align === "left"
      ? "justify-start text-left"
      : align === "between"
        ? "justify-between text-left"
        : "justify-center text-center";

  return (
    <button
      type="button"
      disabled={disabled}
      data-selected={selected ? "true" : "false"}
      data-sfx={sfxCue}
      aria-pressed={selected || undefined}
      onPointerEnter={(e) => {
        if (!disabled) {
          playUiSfx("hover", sfxVolume);
        }
        onPointerEnter?.(e);
      }}
      onClick={(e) => {
        if (!disabled) {
          playUiSfx(sfxCue, sfxVolume);
        }
        onClick?.(e);
      }}
      className={`px-btn ${variantClass} ${className}`}
      {...rest}
    >
      <span className={`px-btn-inner ${alignClass}`}>{children}</span>
    </button>
  );
}

export function PixelSegmentedBar({
  value,
  max = 100,
  segments = 10,
  fillHex,
  hiHex,
  critical = false,
  heightPx = 12,
}: {
  value: number;
  max?: number;
  segments?: number;
  fillHex: string;
  hiHex: string;
  critical?: boolean;
  heightPx?: number;
}) {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const litCount = ratio <= 0 ? 0 : Math.max(1, Math.round(ratio * segments));

  return (
    <div
      className={`px-bar-frame flex w-full items-stretch gap-[2px] ${
        critical ? "px-blink-critical" : ""
      }`}
      style={{ height: `${heightPx + 12}px` }}
    >
      {Array.from({ length: segments }).map((_, idx) => {
        const active = idx < litCount;
        return (
          <span
            key={idx}
            className="relative flex-1"
            style={{
              backgroundColor: active ? fillHex : "var(--px-ink)",
            }}
          >
            {active ? (
              <span
                className="block h-[2px] w-full"
                style={{ backgroundColor: hiHex }}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/**
 * Kontrol volume pixel-art 10-segmen interaktif + tombol [-] / [+] 9-slice (>= 48px),
 * menggantikan <input type="range"> native browser sepenuhnya.
 */
export function PixelVolumeControl({
  value,
  onChange,
  decreaseLabel,
  increaseLabel,
}: {
  value: number;
  onChange: (next: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
}) {
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const litBlocks = Math.round(clamped / 10);

  const commit = (next: number) => {
    const safe = Math.max(0, Math.min(100, next));
    onChange(safe);
    playUiSfx("click", Math.max(0.2, safe / 100, sfxVolume));
  };

  return (
    <div className="flex items-center gap-2">
      <PixelButton
        variant="slate"
        sfxCue="click"
        aria-label={decreaseLabel}
        disabled={clamped <= 0}
        onClick={() => commit(clamped - 10)}
        className="font-pixel-num px-2 text-sm"
      >
        <span>-</span>
      </PixelButton>

      <div
        role="group"
        className="px-bar-frame flex min-h-12 flex-1 items-stretch gap-1"
      >
        {Array.from({ length: 10 }).map((_, idx) => {
          const stepVal = (idx + 1) * 10;
          const active = idx < litBlocks;
          return (
            <button
              key={stepVal}
              type="button"
              data-sfx="click"
              aria-label={`${stepVal}%`}
              aria-pressed={clamped === stepVal}
              onClick={() => commit(stepVal)}
              className="relative flex-1 cursor-pointer border border-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-gold)]"
              style={{
                backgroundColor: active ? "var(--px-mint)" : "var(--px-ink-dark)",
              }}
            >
              {active ? (
                <span className="block h-1 w-full bg-[var(--px-mint-hi)]" />
              ) : null}
            </button>
          );
        })}
      </div>

      <PixelButton
        variant="slate"
        sfxCue="click"
        aria-label={increaseLabel}
        disabled={clamped >= 100}
        onClick={() => commit(clamped + 10)}
        className="font-pixel-num px-2 text-sm"
      >
        <span>+</span>
      </PixelButton>
    </div>
  );
}

/**
 * Lencana ikon game resmi dari `FARM ASSET/icon game/icon game.png`
 * (`/assets/ui/game-icon-strip.png`, 8 frame kedip @ 64×64).
 */
export function GameIconBadge({
  size = 44,
  className = "",
}: {
  size?: 32 | 40 | 44 | 48 | 64;
  className?: string;
}) {
  const [frame, setFrame] = useState(0);
  const [stripSiap, setStripSiap] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let timer = 0;
    let dibatalkan = false;
    let current = 0;
    const tick = () => {
      if (dibatalkan) return;
      current = (current + 1) % 8;
      setFrame(current);
      timer = window.setTimeout(tick, current === 0 ? 3800 : 95);
    };
    // Pakai icon-64.png (sudah di-cache sebagai favicon) pada frame 0 agar halaman pembuka
    // tidak berebut mengunduh strip 60 KB pada prioritas High sebelum JS siap.
    const tPreload = window.setTimeout(() => {
      if (dibatalkan) return;
      const img = new window.Image();
      img.onload = () => {
        if (dibatalkan) return;
        setStripSiap(true);
        timer = window.setTimeout(tick, 600);
      };
      img.src = "/assets/ui/game-icon-strip.png?v=2";
    }, 2400);
    return () => {
      dibatalkan = true;
      window.clearTimeout(tPreload);
      window.clearTimeout(timer);
    };
  }, []);

  const pakaiStrip = stripSiap && frame > 0;
  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: pakaiStrip
          ? 'url("/assets/ui/game-icon-strip.png?v=2")'
          : 'url("/assets/ui/icon-64.png?v=2")',
        backgroundRepeat: "no-repeat",
        backgroundSize: pakaiStrip ? `${size * 8}px ${size}px` : `${size}px ${size}px`,
        backgroundPosition: pakaiStrip ? `-${frame * size}px 0px` : "0px 0px",
      }}
    />
  );
}

/**
 * Easing stepped 3-langkah (120ms, rentang 80-200ms) sesuai estetika pixel art.
 */
export const PIXEL_STEP_TRANSITION = {
  duration: 0.12,
  ease: (t: number) => Math.floor(t * 3) / 3,
};
