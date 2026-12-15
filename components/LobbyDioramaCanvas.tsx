"use client";

import { useEffect, useRef } from "react";
import {
  type DioramaFocusMode,
  muatSheetJalanDiorama,
  mulaiDiorama,
} from "@/lib/game/diorama-lobi";

export type { DioramaFocusMode } from "@/lib/game/diorama-lobi";

interface LobbyDioramaCanvasProps {
  mode: DioramaFocusMode;
  className?: string;
}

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
  // layar pembuka; sebelum siap, pejalan digambar dengan sheet diam.
  const lewatPembuka = mode !== "splash";
  useEffect(() => {
    if (!lewatPembuka) return;
    const idleHandle =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(muatSheetJalanDiorama, { timeout: 1500 })
        : window.setTimeout(muatSheetJalanDiorama, 300);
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
    return mulaiDiorama(canvas, alas, () => modeRef.current);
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
