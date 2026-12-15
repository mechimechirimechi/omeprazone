"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GAME_TITLE } from "@/lib/config";
import { playUiSfx, unlockWebAudio } from "@/lib/game/audio";
import { toggleGameFullscreen } from "@/lib/game/fullscreen";
import { hasBrowserShortcutModifier } from "@/lib/game/input";
import {
  formatPembuka,
  pembukaLoading,
  pembukaMenuControl,
} from "@/lib/i18n/id-pembuka";
import { ambilTandaDariPembuka } from "@/lib/pembuka/sinyal";
import { useGameStore } from "@/lib/store/game-store";
import { TalkingBust } from "./TalkingBust";
import {
  GameIconBadge,
  PixelButton,
  PixelIcon,
  PixelSegmentedBar,
} from "./ui/PixelUI";

export function LoadingScreen() {
  const loadProgress = useGameStore((s) => s.loadProgress);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const setScreen = useGameStore((s) => s.setScreen);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));

  const [tipIndex, setTipIndex] = useState(0);
  // Tombol siap muncul langsung saat aset siap (satu render, bukan dua; TTI menu, D-47).
  const shiftPrepared = assetsReady;

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % pembukaLoading.tips.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  const enterLobby = useCallback(() => {
    unlockWebAudio();
    playUiSfx("confirm", sfxVolume);
    setScreen("menu");
  }, [setScreen, sfxVolume]);

  // Pemain yang sudah menekan SIAP di layar pembuka statis langsung masuk menu begitu aset
  // siap; layar ini menjadi layar memuat selama jeda itu, tanpa meminta SIAP kedua kali.
  const dariPembuka = useRef<boolean | null>(null);
  useEffect(() => {
    if (dariPembuka.current === null) dariPembuka.current = ambilTandaDariPembuka();
    if (shiftPrepared && dariPembuka.current) {
      dariPembuka.current = false;
      setScreen("menu");
    }
  }, [shiftPrepared, setScreen]);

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
    setTipIndex((prev) => (prev + 1) % pembukaLoading.tips.length);
    playUiSfx("click", sfxVolume);
  };

  const statusText = !assetsReady
    ? formatPembuka(pembukaLoading.loadingAssets, { percent: loadProgress })
    : pembukaLoading.preparingShift;

  const currentTip = pembukaLoading.tips[tipIndex] ?? pembukaLoading.tips[0] ?? "";

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto p-2 sm:p-3">
      {/* ======================================================================
          BAGIAN ATAS: PLAKAT JUDUL RINGKAS + TOMBOL SUARA / LAYAR PENUH
         ====================================================================== */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <header
          className="px-panel-slate px-masuk-turun-tampak flex items-center gap-2 px-3 py-2 text-left sm:px-4 sm:py-2"
        >
          <div className="flex items-center border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-1 pt-1 shadow-[inset_0_0_0_2px_var(--px-gold)]">
            <GameIconBadge size={40} />
          </div>

          <div>
            <h1
              className="font-judul text-2xl font-bold tracking-wider text-[var(--px-paper)] sm:text-4xl"
              style={{ textShadow: "3px 3px 0 var(--px-ink)" }}
            >
              {GAME_TITLE}
            </h1>
          </div>
        </header>

        <div className="flex items-center gap-2">
          <PixelButton
            variant={isMuted ? "warn" : "slate"}
            sfxCue="click"
            aria-label={pembukaMenuControl.muteAria}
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
            aria-label={pembukaMenuControl.fullscreenAria}
            onClick={toggleGameFullscreen}
            className="px-1"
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
      <section
        className="px-panel-slate px-masuk-naik-tampak mx-auto flex w-full max-w-4xl flex-col gap-2 p-3 text-left text-[var(--px-paper)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:py-3"
      >
        {/* Kiri: Doc Susi + Tips Farmasi Klinis */}
        <button
          type="button"
          onClick={cycleTip}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
        >
          <div className="shrink-0 border-2 border-[var(--px-ink)] bg-[var(--px-mint)] p-1 shadow-[inset_0_0_0_2px_var(--px-gold)]">
            <TalkingBust id="susi" size={56} talking={!shiftPrepared} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-xs font-bold tracking-wider text-[var(--px-gold-hi)]">
                {pembukaMenuControl.susiName} · {pembukaLoading.tipsLabel}
              </span>
              <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-1 py-1 text-xs font-bold text-[var(--px-mint-hi)]">
                {tipIndex + 1}/{pembukaLoading.tips.length}
              </span>
            </div>
            <p className="text-sm leading-snug text-[var(--px-paper)]">
              {currentTip}
            </p>
          </div>
        </button>

        {/* Kanan: Bar Pemuatan ATAU Satu Tombol Aksi Utama */}
        <div className="shrink-0 border-t-2 border-[var(--px-ink)] pt-2 sm:w-64 sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pl-4">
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
                  <span>{pembukaLoading.readyButton}</span>
                </span>
                <PixelIcon name="arrow-right" size={16} />
              </PixelButton>
              <div className="text-xs font-bold text-[var(--px-sterile-shad)]">
                {pembukaLoading.pressEnterHint}
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--px-mint-hi)]">
                <span>{statusText}</span>
                <span className="font-pixel-num text-[var(--px-gold)]">
                  {loadProgress}%
                </span>
              </div>
              <PixelSegmentedBar
                value={loadProgress}
                max={100}
                segments={14}
                fillHex="var(--px-mint)"
                hiHex="var(--px-mint-hi)"
                heightPx={10}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
