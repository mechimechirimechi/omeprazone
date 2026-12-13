"use client";

import { pembukaTransisi } from "@/lib/i18n/id-pembuka";
import { useGameStore } from "@/lib/store/game-store";

/**
 * Tirai layar penuh berwarna lantai lobi untuk pergantian layar yang besar (akhir tutorial →
 * pemilihan shift). Menutup permainan yang membeku, menahan sebentar dengan pesan, lalu membuka
 * ke lobi, jadi tidak ada potongan mendadak. Animasi CSS bertangga (gaya piksel), ringan, dan
 * dimatikan oleh prefers-reduced-motion.
 */
export function TiraiTransisi() {
  const tirai = useGameStore((s) => s.tiraiTransisi);
  if (!tirai) return null;
  const judul =
    tirai.jenis === "tutorial_selesai" ? pembukaTransisi.tutorialSelesai : pembukaTransisi.tutorialDilewati;
  return (
    <div
      className={`px-tirai ${tirai.fase === "tutup" ? "px-tirai-tutup" : "px-tirai-buka"}`}
      role="status"
      aria-live="polite"
      data-testid="tirai-transisi"
    >
      <div className="px-panel-clinical px-tirai-kartu font-pixel-ui">
        <p className="text-base font-bold">{judul}</p>
        <p className="mt-1 text-xs opacity-80">{pembukaTransisi.menyiapkanShift}</p>
      </div>
    </div>
  );
}
