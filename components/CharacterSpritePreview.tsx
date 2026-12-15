"use client";

import { useEffect, useState } from "react";

export type ChibiSpriteId =
  | "susi"
  | "sensei"
  | "vas-susi"
  | "vas-sensei"
  | "don"
  | "towa"
  | "ciel"
  | "sooda"
  | "ezra"
  | "kahoca"
  | "rime"
  | "kaf"
  | "koko"
  | "sekai"
  | "haru"
  | "miko"
  | "riel"
  | "rein";

export type ChibiPreviewMotion =
  | "idle"
  | "walk-down"
  | "walk-up"
  | "walk-left"
  | "walk-right";

interface CharacterSpritePreviewProps {
  spriteId: ChibiSpriteId;
  sizePx?: number;
  phaseOffset?: number;
  motion?: ChibiPreviewMotion;
  className?: string;
}

/**
 * Menampilkan animasi 8-frame asli karakter chibi beserta bayangan kontak piksel tegas di bawah kaki.
 */
export function CharacterSpritePreview({
  spriteId,
  sizePx = 88,
  phaseOffset = 0,
  motion = "idle",
  className = "",
}: CharacterSpritePreviewProps) {
  const [frame, setFrame] = useState(phaseOffset % 8);

  useEffect(() => {
    const intervalMs = motion === "idle" ? 150 : 115;
    const timer = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % 8);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [motion]);

  const src =
    motion === "idle"
      ? `/assets/characters/${spriteId}-idle.webp`
      : `/assets/characters/${spriteId}-${motion}.webp`;
  const bgPosPercent = (frame / 7) * 100;
  const bobOffset = motion === "idle" ? (frame % 4 < 2 ? 0 : -2) : 0;
  const shadowWidth = Math.round(sizePx * 0.42);

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-end ${className}`}
      style={{ width: `${sizePx}px`, height: `${sizePx + 8}px` }}
    >
      <div
        role="img"
        aria-label={spriteId}
        className="pixel-art relative z-10 shrink-0 bg-no-repeat"
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
          backgroundImage: `url("${src}")`,
          backgroundSize: "800% 100%",
          backgroundPosition: `${bgPosPercent}% 0%`,
          transform: `translateY(${bobOffset}px)`,
        }}
      />
      {/* Bayangan elips piksel konstan di titik kaki (tanpa blur) */}
      <div
        aria-hidden="true"
        className="pointer-events-none -mt-2 bg-[var(--px-ink)]/40"
        style={{
          width: `${shadowWidth}px`,
          height: `${Math.max(6, Math.round(sizePx * 0.1))}px`,
          clipPath:
            "polygon(4px 0, calc(100% - 4px) 0, 100% 2px, 100% calc(100% - 2px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 2px), 0 2px)",
        }}
      />
    </div>
  );
}
