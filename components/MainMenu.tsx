"use client";

import { m } from "framer-motion";
import { GAME_TITLE } from "@/lib/config";
import { ROLE_IDS } from "@/lib/game/balance";
import { toggleGameFullscreen } from "@/lib/game/fullscreen";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks } from "@/lib/teks";
import {
  GameIconBadge,
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
} from "./ui/PixelUI";

export function MainMenu() {
  const locale = useGameStore((s) => s.locale);
  const requestStartPlay = useGameStore((s) => s.requestStartPlay);
  const startTutorial = useGameStore((s) => s.startTutorial);
  const tutorialStatus = useGameStore((s) => s.tutorialStatus);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const localBestScores = useGameStore((s) => s.localBestScores);
  const unlockedBadges = useGameStore((s) => s.unlockedBadges);
  const completedRolesHistory = useGameStore((s) => s.completedRolesHistory);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const username = useGameStore((s) => s.username);

  const dict = ambilTeks(locale);

  const totalBestScore = ROLE_IDS.reduce(
    (acc, r) => acc + (localBestScores[r] ?? 0),
    0,
  );

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto p-2.5 sm:p-3">
      {/* ======================================================================
          1. BARIS ATAS RINGKAS: Plakat Judul di Kiri Atas + Utilitas Kanan Atas
             (Hanya berada di atas dinding utara sehingga tidak menutupi karakter)
         ====================================================================== */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <m.header
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={PIXEL_STEP_TRANSITION}
          className="px-panel-slate flex items-center gap-2 px-3.5 py-2 text-left text-[var(--px-paper)]"
        >
          <div className="flex items-center border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-1 pt-0.5 shadow-[inset_0_0_0_2px_var(--px-gold)]">
            <GameIconBadge size={40} />
          </div>

          <div>
            <h1
              className="font-judul text-xl font-bold tracking-wider text-[var(--px-paper)] sm:text-3xl"
              style={{ textShadow: "2px 2px 0 var(--px-ink)" }}
            >
              {GAME_TITLE}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="flex items-center gap-1 text-[var(--px-gold)]">
                <PixelIcon name="trophy" size={16} />
                <span className="font-pixel-num">{totalBestScore}</span>
              </span>
              <span className="text-[var(--px-steel)]">·</span>
              <span className="flex items-center gap-1 text-[var(--px-mint)]">
                <PixelIcon name="check" size={16} />
                <span className="font-pixel-num">
                  {completedRolesHistory.length}/{ROLE_IDS.length}
                </span>
              </span>
              <span className="text-[var(--px-steel)]">·</span>
              <span className="flex items-center gap-1 text-[var(--px-gold-hi)]">
                <PixelIcon name="medal" size={16} />
                <span className="font-pixel-num">
                  {unlockedBadges.length}/{dict.badges.previewList.length}
                </span>
              </span>
            </div>
          </div>
        </m.header>

        <div className="flex items-center gap-2">
          <PixelButton
            variant={username ? "secondary" : "slate"}
            sfxCue="panel_open"
            aria-label={dict.akun.judul}
            data-ui="tombol-akun"
            onClick={() => setActiveModal("akun")}
            className="max-w-[11rem] text-xs"
          >
            <PixelIcon name="lock" size={20} />
            <span className="truncate">{username ?? dict.akun.tombolMenu}</span>
          </PixelButton>

          <PixelButton
            variant={isMuted ? "warn" : "slate"}
            sfxCue="click"
            aria-label={dict.menu.muteAria}
            onClick={() => toggleMute()}
            className="text-xs"
          >
            <PixelIcon name="sound" size={20} />
            <span className="font-pixel-num hidden sm:inline">
              {isMuted ? "OFF" : "ON"}
            </span>
          </PixelButton>

          <PixelButton
            variant="slate"
            sfxCue="click"
            aria-label={dict.menu.fullscreenAria}
            onClick={toggleGameFullscreen}
            className="px-1.5"
          >
            <PixelIcon name="rotate" size={20} />
          </PixelButton>
        </div>
      </div>

      {/* ======================================================================
          2. PANGGUNG TERBUKA (~72% KIRI-TENGAH) + SATU KARTU MENU RAMPING DI KANAN
             Seluruh karakter staf & pasien di kanvas latar terlihat utuh tanpa tertutup!
         ====================================================================== */}
      <div className="my-auto flex w-full items-center justify-center sm:justify-end">
        <m.nav
          aria-label="Menu Utama"
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={PIXEL_STEP_TRANSITION}
          className="px-panel-clinical flex w-full max-w-[320px] flex-col gap-2.5 p-3.5 text-left"
        >
          {/* Satu-satunya Aksi Utama */}
          <PixelButton
            variant="primary"
            sfxCue="confirm"
            align="between"
            onClick={requestStartPlay}
            className="min-h-14 w-full text-base sm:text-lg"
          >
            <span className="flex items-center gap-2.5">
              <PixelIcon name="play" size={24} />
              <span>{dict.menu.startPlay}</span>
            </span>
            <PixelIcon name="arrow-right" size={20} />
          </PixelButton>

          <PixelButton
            variant="secondary"
            sfxCue="confirm"
            align="between"
            onClick={startTutorial}
            className="w-full text-xs sm:text-sm"
          >
            <span className="flex items-center gap-2">
              <PixelIcon name="rx" size={20} />
              <span>{dict.tutorial.menuButton}</span>
            </span>
            <span
              className={`border border-[var(--px-ink)] px-1.5 py-0.5 text-xs font-bold ${
                tutorialStatus === "selesai"
                  ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                  : "bg-[var(--px-gold)] text-[var(--px-ink)]"
              }`}
            >
              {tutorialStatus === "selesai"
                ? dict.menu.tutorialDoneTag
                : dict.menu.tutorialNewTag}
            </span>
          </PixelButton>

          <PixelButton
            variant="secondary"
            sfxCue="panel_open"
            align="between"
            onClick={() => setActiveModal("how_to_play")}
            className="w-full text-xs sm:text-sm"
          >
            <span className="flex items-center gap-2">
              <PixelIcon name="book" size={20} />
              <span>{dict.menu.howToPlay}</span>
            </span>
            <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-slate)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-paper)]">
              [H]
            </span>
          </PixelButton>

          <div className="grid grid-cols-2 gap-2">
            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              align="left"
              onClick={() => setActiveModal("leaderboard")}
              className="text-xs"
            >
              <PixelIcon name="trophy" size={16} />
              <span>{dict.menu.leaderboard}</span>
            </PixelButton>

            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              align="left"
              onClick={() => setActiveModal("badges")}
              className="text-xs"
            >
              <PixelIcon name="medal" size={16} />
              <span>{dict.menu.badges}</span>
            </PixelButton>
          </div>

          <PixelButton
            variant="slate"
            sfxCue="panel_open"
            align="left"
            onClick={() => setActiveModal("settings")}
            className="w-full text-xs sm:text-sm"
          >
            <PixelIcon name="gear" size={20} />
            <span>{dict.menu.settings}</span>
          </PixelButton>

          <p className="border-t-2 border-[var(--px-sterile-shad)] pt-1.5 text-sm leading-snug text-[var(--px-ink-muted)]">
            {dict.common.educationalDisclaimer}
          </p>
        </m.nav>
      </div>

      <div className="pointer-events-none h-1" />
    </div>
  );
}
