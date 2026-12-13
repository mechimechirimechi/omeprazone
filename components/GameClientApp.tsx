"use client";

import { LazyMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { type AssetRegistry, mulaiAsetGame, preloadAllAssets } from "@/lib/game/assets";
import { syncBackgroundMusic, unlockWebAudio } from "@/lib/game/audio";
import {
  hasBrowserShortcutModifier,
  isEditableElementFocused,
} from "@/lib/game/input";
import { useGameStore } from "@/lib/store/game-store";
import { AnimatedBrowserIcon } from "./AnimatedBrowserIcon";
import { LoadingScreen } from "./LoadingScreen";
import { LobbyDioramaCanvas } from "./LobbyDioramaCanvas";
import { MainMenu } from "./MainMenu";
import { OrientationGuard } from "./OrientationGuard";

// Fitur animasi dimuat asinkron agar tidak membebani JS awal menu
const muatFiturAnimasi = () => import("@/lib/motion-features").then((x) => x.default);

// Dimuat malas: hanya layar loading & menu yang masuk JS awal
const GameStage = dynamic(() => import("./GameStage").then((x) => x.GameStage), { ssr: false });
const MenuModals = dynamic(() => import("./MenuModals").then((x) => x.MenuModals), { ssr: false });
const ShiftSetup = dynamic(() => import("./ShiftSetup").then((x) => x.ShiftSetup), { ssr: false });

export function GameClientApp() {
  const screen = useGameStore((s) => s.screen);
  const activeModal = useGameStore((s) => s.activeModal);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const isMuted = useGameStore((s) => s.isMuted);
  const paused = useGameStore((s) => s.hud.paused);
  const hasRecap = useGameStore((s) => s.hud.recap !== null);
  const hydrateFromStorage = useGameStore((s) => s.hydrateFromStorage);
  const setLoadProgress = useGameStore((s) => s.setLoadProgress);

  const [assetRegistry, setAssetRegistry] = useState<AssetRegistry>(
    () => new Map(),
  );
  const [tabHidden, setTabHidden] = useState(false);
  const startedPreloadRef = useRef(false);

  useEffect(() => {
    hydrateFromStorage();
    void useGameStore.getState().muatAkun();
  }, [hydrateFromStorage]);

  useEffect(() => {
    if (startedPreloadRef.current) return;
    startedPreloadRef.current = true;

    // Persentase diperbarui per langkah 10% saja: tiap pembaruan store memicu render ulang
    // layar pembuka, dan puluhan render kecil saat halaman baru dimuat menunda waktu interaktif.
    let persenTerakhir = -1;
    void preloadAllAssets((percent) => {
      if (percent < 100 && percent - persenTerakhir < 10) return;
      persenTerakhir = percent;
      setLoadProgress(percent, false);
    }).then((registry) => {
      setAssetRegistry(registry);
      setLoadProgress(100, true);
    });
  }, [setLoadProgress]);

  // Sprite karakter & potret baru diunduh setelah pemain meninggalkan layar pembuka,
  // dan Service Worker (yang mem-precache ikon) baru didaftarkan saat itu juga,
  // supaya unduhan & kerja CPU halaman pertama tetap ringan (backlog kecepatan, D-28).
  const sudahLewatPembuka = screen !== "loading";
  useEffect(() => {
    if (!sudahLewatPembuka) return;
    mulaiAsetGame();
    if (
      process.env.NODE_ENV === "production" &&
      typeof window !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [sudahLewatPembuka]);

  // Buka kunci AudioContext, pantau visibilitas tab, & dukung pintasan H / M / Esc di layar Splash, Menu, & Setup
  useEffect(() => {
    const handleGesture = () => {
      unlockWebAudio();
    };
    const handleVisibility = () => {
      setTabHidden(document.visibilityState === "hidden");
    };
    const handleNonPlayingShortcuts = (e: KeyboardEvent) => {
      unlockWebAudio();
      const state = useGameStore.getState();
      if (state.screen === "playing") return;
      if (e.repeat || hasBrowserShortcutModifier(e)) return;
      if (isEditableElementFocused(e.target)) return;

      if (e.code === "KeyM") {
        state.toggleMute();
        return;
      }
      if (state.screen === "loading") return;

      if (e.code === "KeyH") {
        state.setActiveModal(
          state.activeModal === "how_to_play" ? "none" : "how_to_play",
        );
        return;
      }
      if (e.code === "Escape" && state.activeModal !== "none") {
        state.setActiveModal("none");
      }
    };

    window.addEventListener("pointerdown", handleGesture, { passive: true });
    window.addEventListener("keydown", handleNonPlayingShortcuts);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pointerdown", handleGesture);
      window.removeEventListener("keydown", handleNonPlayingShortcuts);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Sinkronkan musik latar (BGM) chiptune Web Audio dengan layar aktif, status mute (M), & volume Pengaturan
  useEffect(() => {
    const bgmActive =
      !tabHidden &&
      !isMuted &&
      (screen === "loading" ||
        screen === "menu" ||
        screen === "setup" ||
        (screen === "playing" &&
          !paused &&
          !hasRecap &&
          activeModal === "none"));
    syncBackgroundMusic({
      active: bgmActive,
      musicVolumePercent: isMuted ? 0 : musicVolume,
    });
  }, [screen, activeModal, musicVolume, isMuted, paused, hasRecap, tabHidden]);

  const dioramaMode =
    screen === "loading" ? "splash" : screen === "menu" ? "menu" : "setup";

  return (
    <LazyMotion features={muatFiturAnimasi} strict>
    <div className="relative h-dvh w-screen overflow-hidden bg-[#D5C9B1]">
      <AnimatedBrowserIcon />
      <OrientationGuard />

      {/* Panorama Kanvas Instalasi Farmasi Hidup — menyatu mulus dari Splash -> Lobi -> Setup.
          Batas Suspense memecah hidrasi awal menjadi beberapa tugas kecil (bukan satu tugas panjang). */}
      {screen !== "playing" && (
        <Suspense fallback={null}>
          <LobbyDioramaCanvas mode={dioramaMode} />
        </Suspense>
      )}

      {screen === "loading" && (
        <Suspense fallback={null}>
          <LoadingScreen />
        </Suspense>
      )}
      {screen === "menu" && (
        <Suspense fallback={null}>
          <MainMenu />
        </Suspense>
      )}
      {screen === "setup" && <ShiftSetup />}
      {screen === "playing" && <GameStage assetRegistry={assetRegistry} />}
      {screen !== "loading" && activeModal !== "none" && <MenuModals />}
    </div>
    </LazyMotion>
  );
}
