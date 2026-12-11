"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { GAME_TITLE } from "@/lib/config";
import { playUiSfx, unlockWebAudio } from "@/lib/game/audio";
import { toggleGameFullscreen } from "@/lib/game/fullscreen";
import { hasBrowserShortcutModifier } from "@/lib/game/input";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { TalkingBust } from "./TalkingBust";
import {
  GameIconBadge,
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  PixelSegmentedBar,
} from "./ui/PixelUI";

export function LoadingScreen() {
  const locale = useGameStore((s) => s.locale);
  const loadProgress = useGameStore((s) => s.loadProgress);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const setScreen = useGameStore((s) => s.setScreen);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));

  const [tipIndex, setTipIndex] = useState(0);
  const [shiftPrepared, setShiftPrepared] = useState(false);

  const dict = ambilTeks(locale);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % dict.loading.tips.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [dict.loading.tips.length]);

  useEffect(() => {
    if (!assetsReady) return;
    const timer = window.setTimeout(() => {
      setShiftPrepared(true);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [assetsReady]);

  const enterLobby = useCallback(() => {
    unlockWebAudio();
    playUiSfx("confirm", sfxVolume);
    setScreen("menu");
  }, [setScreen, sfxVolume]);

  useEffect(() => {
    if (!shiftPrepared) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || hasBrowserShortcutModifier(e)) return;
      if (
        e.code === "Enter" ||
        e.code === "NumpadEnter" ||
        e.code === "Space"
      ) {
        e.preventDefault();
        enterLobby();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shiftPrepared, enterLobby]);

  const cycleTip = () => {
    setTipIndex((prev) => (prev + 1) % dict.loading.tips.length);
    playUiSfx("click", sfxVolume);
  };

  const statusText = !assetsReady
    ? formatTeks(dict.loading.loadingAssets, { percent: loadProgress })
    : dict.loading.preparingShift;

  const currentTip = dict.loading.tips[tipIndex] ?? dict.loading.tips[0] ?? "";

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto p-3 sm:p-5">
      {/* ======================================================================
          BAGIAN ATAS: PLAKAT JUDUL RINGKAS + TOMBOL SUARA / LAYAR PENUH
         ====================================================================== */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={PIXEL_STEP_TRANSITION}
          className="px-panel-slate flex items-center gap-3 px-3.5 py-2 text-left sm:px-4 sm:py-2.5"
        >
          <div className="flex items-center border-2 border-[#121526] bg-[#1D2236] px-1 pt-0.5 shadow-[inset_0_0_0_2px_#E4B03E]">
            <GameIconBadge size={40} />
          </div>

          <div>
            <h1
              className="text-2xl font-bold tracking-wider text-[#F2F4F7] sm:text-4xl"
              style={{ textShadow: "3px 3px 0 #121526" }}
            >
              {GAME_TITLE}
            </h1>
            <p className="mt-0.5 max-w-md text-[11px] font-bold leading-snug text-[#DDE3EA]">
              {dict.common.gameSubtitle}
            </p>
          </div>
        </motion.header>

        <div className="flex items-center gap-2">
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

      {/* JENDELA TENGAH TERBUKA KE INSTALASI FARMASI HIDUP */}
      <div className="pointer-events-none min-h-8 flex-1" />

      {/* ======================================================================
          BAGIAN BAWAH: SATU PANEL TUNGGAL MENYATU & SIMPLE (TIDAK DIPISAH 2 KOTAK)
          Kiri: Potret bicara Doc Susi + Tips Klinis (klik untuk ganti tip)
          Kanan: Bar muat aset -> berganti langsung menjadi tombol SAYA SUDAH SIAP!
         ====================================================================== */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={PIXEL_STEP_TRANSITION}
        className="px-panel-slate mx-auto flex w-full max-w-4xl flex-col gap-3 p-3 text-left text-[#F2F4F7] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:py-3"
      >
        {/* Kiri: Doc Susi + Tips Farmasi Klinis */}
        <button
          type="button"
          onClick={cycleTip}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <div className="shrink-0 border-2 border-[#121526] bg-[#5BB393] p-0.5 shadow-[inset_0_0_0_2px_#E4B03E]">
            <TalkingBust id="susi" size={56} talking={!shiftPrepared} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-0.5 flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-wider text-[#F4C76B] uppercase">
                {dict.characters.susi.name} · {dict.loading.tipsLabel}
              </span>
              <span className="font-pixel-num border border-[#121526] bg-[#1D2236] px-1.5 py-0.5 text-[9px] font-bold text-[#78C9AC]">
                {tipIndex + 1}/{dict.loading.tips.length}
              </span>
            </div>
            <p className="text-xs leading-snug text-[#F2F4F7]">
              {currentTip}
            </p>
          </div>
        </button>

        {/* Kanan: Bar Pemuatan ATAU Satu Tombol Aksi Utama */}
        <div className="shrink-0 border-t-2 border-[#121526] pt-2.5 sm:w-64 sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pl-4">
          {shiftPrepared ? (
            <div className="space-y-1">
              <PixelButton
                variant="primary"
                sfxCue="confirm"
                align="between"
                onClick={enterLobby}
                className="min-h-12 w-full text-sm sm:text-base"
              >
                <span className="flex items-center gap-2">
                  <PixelIcon name="play" size={20} />
                  <span>{dict.loading.readyButton}</span>
                </span>
                <PixelIcon name="arrow-right" size={16} />
              </PixelButton>
              <div className="text-[10px] font-bold text-[#C3CCD6]">
                {dict.loading.pressEnterHint}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#78C9AC]">
                <span>{statusText}</span>
                <span className="font-pixel-num text-[#E4B03E]">
                  {loadProgress}%
                </span>
              </div>
              <PixelSegmentedBar
                value={loadProgress}
                max={100}
                segments={14}
                fillHex="#5BB393"
                hiHex="#78C9AC"
                heightPx={10}
              />
            </div>
          )}
        </div>
      </motion.section>
    </div>
  );
}
