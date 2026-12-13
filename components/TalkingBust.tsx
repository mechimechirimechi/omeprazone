"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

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
  className?: string;
}

/** Potret setengah badan karakter dengan animasi bicara 8-frame asli pemilik. */
export function TalkingBust({
  id,
  size,
  talking,
  className = "",
}: TalkingBustProps) {
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const [step, setStep] = useState(0);

  const animate = talking && !reduceMotion;

  useEffect(() => {
    if (!animate) return;
    const timer = window.setInterval(() => {
      setStep((s) => s + 1);
    }, TALK_FRAME_MS);
    return () => window.clearInterval(timer);
  }, [animate]);

  const frame = !animate ? 0 : step % OWNER_TALK_FRAMES;
  const src = `/assets/portraits/${id}-talk.webp`;

  return (
    <span
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url("${src}")`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${size * OWNER_TALK_FRAMES}px ${size}px`,
        backgroundPosition: `-${frame * size}px 0px`,
      }}
    />
  );
}
