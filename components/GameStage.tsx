"use client";

import { useCallback, useEffect, useRef } from "react";
import type { AssetRegistry } from "@/lib/game/assets";
import { TUTORIAL_BALANCE } from "@/lib/game/balance";
import { PharmacyGameEngine } from "@/lib/game/engine";
import type { GameplayModalAction } from "@/lib/game/gameplay-types";
import { fetchShiftSessionToken } from "@/lib/game/leaderboard-client";
import { useGameStore } from "@/lib/store/game-store";
import { siapkanFontKanvas } from "@/lib/game/font-kanvas";
import { lepasWakeLock, mintaWakeLock } from "@/lib/game/perangkat";
import { GameHud } from "./GameHud";
import { HpModal } from "./HpModal";
import { TouchControls } from "./TouchControls";

export type ModalKeyCodeHandler = (
  code: string,
  event: KeyboardEvent,
) => boolean;

interface GameStageProps {
  assetRegistry: AssetRegistry;
}

export function GameStage({ assetRegistry }: GameStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PharmacyGameEngine | null>(null);
  const modalKeyHandlerRef = useRef<ModalKeyCodeHandler | null>(null);

  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const selectedRole = useGameStore((s) => s.selectedRole);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const selectedShiftLength = useGameStore((s) => s.selectedShiftLength);
  const sessionRunId = useGameStore((s) => s.sessionRunId);
  const locale = useGameStore((s) => s.locale);
  const setHudSnapshot = useGameStore((s) => s.setHudSnapshot);
  const persistShiftOutcome = useGameStore((s) => s.persistShiftOutcome);
  const startShiftSession = useGameStore((s) => s.startShiftSession);
  const tutorialMode = useGameStore((s) => s.tutorialMode);
  const startTutorial = useGameStore((s) => s.startTutorial);
  const finishTutorial = useGameStore((s) => s.finishTutorial);
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const storeSnapshot = useGameStore.getState();
    const engine = new PharmacyGameEngine({
      canvas,
      assets: assetRegistry,
      character: selectedCharacter,
      role: tutorialMode ? TUTORIAL_BALANCE.role : selectedRole,
      difficulty: tutorialMode
        ? TUTORIAL_BALANCE.difficulty
        : selectedDifficulty,
      shiftLength: tutorialMode
        ? TUTORIAL_BALANCE.shiftLength
        : selectedShiftLength,
      isTutorial: tutorialMode,
      onTutorialFinished: finishTutorial,
      locale: storeSnapshot.locale,
      unlockedBadges: storeSnapshot.unlockedBadges,
      completedRolesHistory: storeSnapshot.completedRolesHistory,
      progresResep: storeSnapshot.progresResep,
      onProgresResep: (p) => useGameStore.getState().setProgresResep(p),
      getSfxVolume: () => {
        const s = useGameStore.getState();
        return s.isMuted ? 0 : s.sfxVolume;
      },
      getVisualHintsEnabled: () => useGameStore.getState().visualHintsEnabled,
      isExternalOverlayOpen: () => {
        const s = useGameStore.getState();
        return s.activeModal !== "none" || s.hpOpen;
      },
      onToggleHowToPlay: () => {
        const s = useGameStore.getState();
        if (s.hpOpen) {
          s.setHpOpen(false);
          return;
        }
        s.setActiveModal(
          s.activeModal === "how_to_play" ? "none" : "how_to_play",
        );
      },
      onToggleHp: () => {
        useGameStore.getState().toggleHpOpen();
      },
      onToggleMute: () => useGameStore.getState().toggleMute(),
      onModalKeyCode: (code, event) =>
        modalKeyHandlerRef.current
          ? modalKeyHandlerRef.current(code, event)
          : false,
      onPersistOutcome: persistShiftOutcome,
      onHudSnapshot: setHudSnapshot,
    });

    engineRef.current = engine;
    let dibatalkan = false;
    // Teks kanvas memakai font UI; tunggu font termuat sebelum frame pertama digambar
    void siapkanFontKanvas().then(() => {
      if (!dibatalkan) engine.start();
    });

    if (!tutorialMode) {
      void fetchShiftSessionToken(
        selectedRole,
        selectedDifficulty,
        selectedShiftLength,
      );
    }

    const handleResize = () => {
      engine.syncCanvasResolution();
    };
    // Wake Lock saat bermain; diminta ulang ketika tab kembali terlihat
    void mintaWakeLock();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void mintaWakeLock();
      else engine.releaseAnalogMove();
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    window.visualViewport?.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      dibatalkan = true;
      void lepasWakeLock();
      engine.stop();
      engineRef.current = null;
    };
  }, [
    assetRegistry,
    selectedCharacter,
    selectedRole,
    selectedDifficulty,
    selectedShiftLength,
    sessionRunId,
    tutorialMode,
    finishTutorial,
    persistShiftOutcome,
    setHudSnapshot,
  ]);

  useEffect(() => {
    engineRef.current?.setLocale(locale);
  }, [locale]);

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPaused(!engine.isPaused());
  }, []);

  const handleModalAction = useCallback((action: GameplayModalAction) => {
    engineRef.current?.dispatchModalAction(action);
  }, []);

  const handleTutorialLanjut = useCallback(() => {
    engineRef.current?.tutorialLanjut();
  }, []);

  const handleTutorialUlangi = useCallback(() => {
    engineRef.current?.tutorialUlangiPetunjuk();
  }, []);

  const handleTutorialLewati = useCallback(() => {
    engineRef.current?.tutorialLewati();
  }, []);

  const handleRegisterModalKeyHandler = useCallback(
    (handler: ModalKeyCodeHandler | null) => {
      modalKeyHandlerRef.current = handler;
    },
    [],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      engineRef.current?.handlePointerInput(e.clientX, e.clientY);
    },
    [],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType !== "mouse") return;
      engineRef.current?.handlePointerMove(e.clientX, e.clientY);
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    engineRef.current?.handlePointerLeave();
  }, []);

  const hudPaused = useGameStore((s) => s.hud.paused);
  const hudHasRecap = useGameStore((s) => s.hud.recap !== null);
  const hudModalOpen = useGameStore((s) => s.hud.activeModal.kind !== "none");
  const menuModalOpen = useGameStore((s) => s.activeModal !== "none");
  const hpOpen = useGameStore((s) => s.hpOpen);
  const setHpOpen = useGameStore((s) => s.setHpOpen);
  const toggleHpOpen = useGameStore((s) => s.toggleHpOpen);
  const activeModal = useGameStore((s) => s.hud.activeModal);
  const dialogTutorial = useGameStore((s) => s.hud.tutorial?.butuhKlikLanjut ?? false);
  const kontrolTersembunyi =
    hudPaused || hudHasRecap || hudModalOpen || menuModalOpen || hpOpen || dialogTutorial;

  const handleAnalog = useCallback((x: number, y: number) => {
    engineRef.current?.setAnalogMove(x, y);
  }, []);
  const handleRelease = useCallback(() => {
    engineRef.current?.releaseAnalogMove();
  }, []);
  const handleAction = useCallback(() => {
    engineRef.current?.triggerAction();
  }, []);
  const handleTap = useCallback((x: number, y: number) => {
    engineRef.current?.handlePointerInput(x, y);
  }, []);
  const adaLabRacik = useGameStore((s) => s.hud.adaLabRacik);
  const resepBaru = useGameStore((s) => s.hud.resepBaru);
  const handleRecipeBook = useCallback(() => {
    engineRef.current?.dispatchModalAction({ type: "buka_buku_resep" });
  }, []);
  const handleHowToPlay = useCallback(() => {
    useGameStore.getState().setActiveModal("how_to_play");
  }, []);

  return (
    <div className="area-main relative h-full w-full overflow-hidden bg-[#D5C9B1]">
      <GameHud
        onTogglePause={handleTogglePause}
        onRestartShift={tutorialMode ? startTutorial : startShiftSession}
        onChangeSetup={() => setScreen("setup")}
        onExitToMenu={() => setScreen("menu")}
        onModalAction={handleModalAction}
        onRegisterModalKeyHandler={handleRegisterModalKeyHandler}
        onTutorialLanjut={handleTutorialLanjut}
        onTutorialUlangi={handleTutorialUlangi}
        onTutorialLewati={handleTutorialLewati}
      />

      {/* Kanvas layar penuh penuh-tepi tanpa ruang biru; dinding & lantai ruangan membentang sampai batas jendela */}
      <main className="absolute inset-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="pixel-art block h-full w-full touch-none"
          onContextMenu={(e) => e.preventDefault()}
        />
      </main>

      <TouchControls
        hidden={kontrolTersembunyi}
        onAnalog={handleAnalog}
        onRelease={handleRelease}
        onAction={handleAction}
        onTap={handleTap}
        onPause={handleTogglePause}
        onHowToPlay={handleHowToPlay}
        onOpenHp={toggleHpOpen}
        onRecipeBook={adaLabRacik ? handleRecipeBook : undefined}
        recipeGlow={resepBaru}
      />

      <HpModal
        open={hpOpen}
        onClose={() => setHpOpen(false)}
        onModalAction={handleModalAction}
        labResepOverride={
          activeModal.kind === "lab_racik"
            ? { resepId: activeModal.resepId, kali: activeModal.kali }
            : null
        }
      />
    </div>
  );
}
