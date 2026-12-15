"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { type EkspresiPotret, srcPotret } from "@/lib/game/potret";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mq =
    typeof window !== "undefined" ? window.matchMedia?.(REDUCED_MOTION_QUERY) : null;
  if (!mq) return () => {};
  mq.addEventListener?.("change", onChange);
  return () => mq.removeEventListener?.("change", onChange);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return Boolean(window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches);
}

function getReducedMotionServerSnapshot() {
  return false;
}

/**
 * Seluruh 13 karakter bernama (6 staf RS + 7 pasien) menggunakan sprite bicara asli milik pemilik
 * (`FARM ASSET/<KARAKTER>/<nama> talk.png` → `/assets/portraits/{id}-talk.webp`, 8 frame @ 176×176).
 * Potret buatan (`*-bust.png`) tidak lagi dipakai.
 */
const OWNER_TALK_FRAMES = 8;
const TALK_FRAME_MS = 95;

interface TalkingBustProps {
  id: string;
  size: number;
  /** Mulut bergerak selama teks sedang "diucapkan". */
  talking: boolean;
  /** "kesal" memakai potret `-talk-emotion` bila ada; Kahoca selalu memakai wajah biasa. */
  ekspresi?: EkspresiPotret;
  className?: string;
}

/** Potret setengah badan karakter dengan animasi bicara 8-frame asli pemilik. */
export function TalkingBust({
  id,
  size,
  talking,
  ekspresi = "biasa",
  className = "",
}: TalkingBustProps) {
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const animate = talking && !reduceMotion;
  const src = srcPotret(id, ekspresi);
  // Mulut digerakkan animasi CSS bertangga (steps), bukan setState tiap 95 ms: tidak ada render
  // React berulang selama layar pembuka/dialog terbuka (D-47).
  const gaya: CSSProperties & Record<"--bicara-jarak", string> = {
    width: `${size}px`,
    height: `${size}px`,
    backgroundImage: `url("${src}")`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${size * OWNER_TALK_FRAMES}px ${size}px`,
    backgroundPosition: "0px 0px",
    "--bicara-jarak": `-${size * OWNER_TALK_FRAMES}px`,
    animation: animate
      ? `px-bicara ${TALK_FRAME_MS * OWNER_TALK_FRAMES}ms steps(${OWNER_TALK_FRAMES}) infinite`
      : undefined,
  };

  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 ${className}`}
      style={gaya}
    />
  );
}
