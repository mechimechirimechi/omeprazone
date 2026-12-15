"use client";

import dynamic from "next/dynamic";
import { memo, Suspense, useEffect, useRef, useState } from "react";
import type { AssetRegistry } from "@/lib/game/assets";
import { syncBackgroundMusic, unlockWebAudio } from "@/lib/game/audio";
import {
  hasBrowserShortcutModifier,
  isEditableElementFocused,
} from "@/lib/game/input";
import { useGameStore } from "@/lib/store/game-store";
import { AnimatedBrowserIcon } from "./AnimatedBrowserIcon";
import { LoadingScreen } from "./LoadingScreen";
import { LobbyDioramaCanvas } from "./LobbyDioramaCanvas";
import { OrientationGuard } from "./OrientationGuard";
import { PenjagaGalat, TandaMemuat } from "./PenjagaGalat";
import { TiraiTransisi } from "./TiraiTransisi";

// Dimuat malas: hanya layar pembuka & kanvas latar yang masuk JS awal untuk hidrasi cepat;
// MainMenu, ShiftSetup, MenuModals, GameStage, dan framer-motion menyusul sesudah pembuka tampil.
// Unduhan kode yang gagal (jaringan HP putus-sambung) dicoba sekali lagi sebelum diserahkan ke
// PenjagaGalat; selama diunduh tampil tanda "Memuat…" alih-alih layar kosong.
function denganUlang<T>(muat: () => Promise<T>): () => Promise<T> {
  return () =>
    muat().catch(
      () =>
        new Promise<T>((ok, gagal) =>
          setTimeout(() => muat().then(ok, gagal), 800),
        ),
    );
}
const MainMenu = dynamic(
  denganUlang(() => import("./MainMenu").then((x) => x.MainMenu)),
  {
    ssr: false,
    loading: () => <TandaMemuat />,
  },
);
const MotionHost = dynamic(
  denganUlang(() => import("./MotionHost").then((x) => x.MotionHost)),
  { ssr: false },
);
const GameStage = dynamic(
  denganUlang(() => import("./GameStage").then((x) => x.GameStage)),
  {
    ssr: false,
    loading: () => <TandaMemuat />,
  },
);
const MenuModals = dynamic(
  denganUlang(() => import("./MenuModals").then((x) => x.MenuModals)),
  { ssr: false },
);
const ShiftSetup = dynamic(
  denganUlang(() => import("./ShiftSetup").then((x) => x.ShiftSetup)),
  {
    ssr: false,
    loading: () => <TandaMemuat />,
  },
);

// Latar diorama tidak ikut dirender ulang setiap kali komponen akar berubah (TTI menu, D-47).
const DioramaLatar = memo(LobbyDioramaCanvas);

export function GameClientApp() {
  const screen = useGameStore((s) => s.screen);
  const activeModal = useGameStore((s) => s.activeModal);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const isMuted = useGameStore((s) => s.isMuted);
  const paused = useGameStore((s) => s.hud.paused);
  const hasRecap = useGameStore((s) => s.hud.recap !== null);
  const hydrateFromStorage = useGameStore((s) => s.hydrateFromStorage);
  const setLoadProgress = useGameStore((s) => s.setLoadProgress);

  // Registry & status siap diset dalam satu callback sehingga React menggabungkannya menjadi satu
  // render; diorama di-memo sehingga render itu ringan (TTI menu, D-47).
  const [assetRegistry, setAssetRegistry] = useState<AssetRegistry>(
    () => new Map(),
  );
  const [siapKanvas, setSiapKanvas] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const startedPreloadRef = useRef(false);

  useEffect(() => {
    const tHydrate = window.setTimeout(() => {
      hydrateFromStorage();
    }, 0);
    const tKanvas = window.requestAnimationFrame(() => {
      setSiapKanvas(true);
    });
    const tAkun = window.setTimeout(() => {
      void useGameStore.getState().muatAkun();
      void import("./MainMenu");
    }, 1200);
    return () => {
      window.clearTimeout(tHydrate);
      window.cancelAnimationFrame(tKanvas);
      window.clearTimeout(tAkun);
    };
  }, [hydrateFromStorage]);

  useEffect(() => {
    if (startedPreloadRef.current) return;
    startedPreloadRef.current = true;

    // Tunda start preload 220 ms agar hidrasi awal React dan pemanggangan kanvas 3-tahap
    // selesai lebih dulu tanpa re-render progres menumpuk di jendela interaktif.
    let persenTerakhir = -1;
    let dibatalkan = false;
    const tPreload = window.setTimeout(() => {
      if (dibatalkan) return;
      void import("@/lib/game/assets").then(({ preloadAllAssets }) => {
        if (dibatalkan) return;
        void preloadAllAssets((percent) => {
          if (dibatalkan) return;
          // Progres dikirim per 20% dan 100% ditangani di bawah, supaya kerja React selama
          // unduhan tetap sedikit (TTI menu, D-47).
          if (percent >= 100 || percent - persenTerakhir < 20) return;
          persenTerakhir = percent;
          setLoadProgress(percent, false);
        }).then((registry) => {
          if (dibatalkan) return;
          setAssetRegistry(registry);
          setLoadProgress(100, true);
        });
      });
    }, 220);
    return () => {
      dibatalkan = true;
      window.clearTimeout(tPreload);
    };
  }, [setLoadProgress]);

  // Sprite karakter & potret baru diunduh setelah pemain meninggalkan layar pembuka,
  // dan Service Worker (yang mem-precache ikon) baru didaftarkan saat itu juga,
  // supaya unduhan & kerja CPU halaman pertama tetap ringan (backlog kecepatan, D-28).
  const sudahLewatPembuka = screen !== "loading";
  useEffect(() => {
    if (!sudahLewatPembuka) return;
    void import("@/lib/game/assets").then(({ mulaiAsetGame }) =>
      mulaiAsetGame(),
    );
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
          (activeModal === "none" || activeModal === "ponsel")));
    syncBackgroundMusic({
      active: bgmActive,
      musicVolumePercent: isMuted ? 0 : musicVolume,
    });
  }, [screen, activeModal, musicVolume, isMuted, paused, hasRecap, tabHidden]);

  const dioramaMode =
    screen === "loading" ? "splash" : screen === "menu" ? "menu" : "setup";
  const perluMotion =
    screen === "setup" ||
    screen === "playing" ||
    (screen !== "loading" && activeModal !== "none");

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#D5C9B1]">
      {siapKanvas && <AnimatedBrowserIcon />}
      <OrientationGuard />

      {/* Panorama Kanvas Instalasi Farmasi Hidup — menyatu mulus dari Splash -> Lobi -> Setup.
          Dipasang setelah frame hidrasi awal agar tugas utama React tetap ringan (<12 ms). */}
      {siapKanvas && screen !== "playing" && (
        <Suspense fallback={null}>
          <DioramaLatar mode={dioramaMode} />
        </Suspense>
      )}

      <PenjagaGalat
        onPulihkan={() => {
          const s = useGameStore.getState();
          s.setActiveModal("none");
          s.setScreen("menu");
        }}
      >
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
        {perluMotion ? (
          <MotionHost>
            {screen === "setup" && <ShiftSetup />}
            {screen === "playing" && (
              <GameStage assetRegistry={assetRegistry} />
            )}
            {activeModal !== "none" && activeModal !== "ponsel" && (
              <MenuModals />
            )}
          </MotionHost>
        ) : null}
      </PenjagaGalat>
      <TiraiTransisi />
    </div>
  );
}
