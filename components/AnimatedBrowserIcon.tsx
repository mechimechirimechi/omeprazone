"use client";

import { useEffect } from "react";

const FRAME_COUNT = 8;
const FRAME_SIZE = 64;
const BLINK_STEP_MS = 95;
const IDLE_BETWEEN_BLINKS_MS = 4200;

/**
 * Menghidupkan animasi kedip 8-frame asli pemilik (`FARM ASSET/icon game/icon game.png`
 * -> `/assets/ui/game-icon-strip.png`) langsung pada ikon tab browser (`<link rel="icon">`).
 * Seluruh 8 data-URL dibuat satu kali setelah interaksi pertama pemain (bukan saat halaman
 * dibuka, agar tidak membebani CPU awal; D-28); diam pada frame 0 bila tab tersembunyi
 * atau `prefers-reduced-motion` aktif.
 */
export function AnimatedBrowserIcon() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return;

    let cancelled = false;
    let timerId = 0;

    const setFaviconHref = (href: string) => {
      let links = Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]'),
      ).filter((el) => el.rel !== "apple-touch-icon");

      if (links.length === 0) {
        const created = document.createElement("link");
        created.rel = "icon";
        created.type = "image/png";
        document.head.appendChild(created);
        links = [created];
      }

      for (const link of links) {
        link.type = "image/png";
        link.href = href;
      }
    };

    const img = new window.Image();
    img.decoding = "async";
    const mulai = () => {
      window.removeEventListener("pointerdown", mulai);
      window.removeEventListener("keydown", mulai);
      if (cancelled || img.src) return;
      img.src = "/assets/ui/game-icon-strip.png?v=2";
    };
    window.addEventListener("pointerdown", mulai, { passive: true });
    window.addEventListener("keydown", mulai);

    img.onload = () => {
      if (cancelled) return;
      const frames: string[] = [];
      const canvas = document.createElement("canvas");
      canvas.width = FRAME_SIZE;
      canvas.height = FRAME_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      for (let i = 0; i < FRAME_COUNT; i += 1) {
        ctx.clearRect(0, 0, FRAME_SIZE, FRAME_SIZE);
        ctx.drawImage(
          img,
          i * FRAME_SIZE,
          0,
          FRAME_SIZE,
          FRAME_SIZE,
          0,
          0,
          FRAME_SIZE,
          FRAME_SIZE,
        );
        frames.push(canvas.toDataURL("image/png"));
      }

      if (frames[0]) {
        setFaviconHref(frames[0]);
      }

      let frameIndex = 0;
      const step = () => {
        if (cancelled) return;
        if (document.visibilityState === "hidden") {
          timerId = window.setTimeout(step, IDLE_BETWEEN_BLINKS_MS);
          return;
        }

        frameIndex = (frameIndex + 1) % FRAME_COUNT;
        const url = frames[frameIndex];
        if (url) {
          setFaviconHref(url);
        }

        const delay =
          frameIndex === 0 ? IDLE_BETWEEN_BLINKS_MS : BLINK_STEP_MS;
        timerId = window.setTimeout(step, delay);
      };

      timerId = window.setTimeout(step, 2200);
    };

    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", mulai);
      window.removeEventListener("keydown", mulai);
      window.clearTimeout(timerId);
    };
  }, []);

  return null;
}
