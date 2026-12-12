"use client";

import { m } from "framer-motion";
import { useState } from "react";
import { percepatAsetTertunda } from "@/lib/game/assets";
import { enterGameFullscreen } from "@/lib/game/fullscreen";
import {
  CHARACTER_IDS,
  DIFFICULTY_IDS,
  DIFFICULTY_SCORE_MULTIPLIER,
  getEstimatedShiftRealMinutes,
  ROLE_IDS,
  SHIFT_LENGTH_IDS,
} from "@/lib/game/balance";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { CharacterSpritePreview } from "./CharacterSpritePreview";
import { TalkingBust } from "./TalkingBust";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  RoleAssetSprite,
} from "./ui/PixelUI";

export function ShiftSetup() {
  const locale = useGameStore((s) => s.locale);
  const setScreen = useGameStore((s) => s.setScreen);

  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const selectedRole = useGameStore((s) => s.selectedRole);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const selectedShiftLength = useGameStore((s) => s.selectedShiftLength);

  const setSelectedCharacter = useGameStore((s) => s.setSelectedCharacter);
  const setSelectedRole = useGameStore((s) => s.setSelectedRole);
  const setSelectedDifficulty = useGameStore((s) => s.setSelectedDifficulty);
  const setSelectedShiftLength = useGameStore((s) => s.setSelectedShiftLength);
  const startShiftSession = useGameStore((s) => s.startShiftSession);
  const [menyiapkan, setMenyiapkan] = useState(false);
  const mulaiShift = () => {
    if (menyiapkan) return;
    // Layar penuh wajib diminta langsung di gestur klik (sebelum menunggu sprite)
    enterGameFullscreen();
    setMenyiapkan(true);
    void percepatAsetTertunda().then(() => {
      setMenyiapkan(false);
      startShiftSession();
    });
  };

  const dict = ambilTeks(locale);
  const activeRoleInfo = dict.roles[selectedRole];
  const activeMult = DIFFICULTY_SCORE_MULTIPLIER[selectedDifficulty];
  const activeEstMin = getEstimatedShiftRealMinutes(
    selectedDifficulty,
    selectedShiftLength,
  );

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-3 sm:p-5">
      <m.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={PIXEL_STEP_TRANSITION}
        className="grid max-h-[94vh] w-full max-w-5xl gap-3 overflow-y-auto text-left sm:grid-cols-12 sm:gap-4"
      >
        {/* KOLOM KIRI (4 kolom): ID Card Apoteker Bertugas + Ringkasan & Satu Aksi Utama */}
        <aside className="px-panel-slate flex flex-col justify-between p-3 sm:col-span-4">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#121526] pb-2">
              <PixelButton
                variant="slate"
                sfxCue="cancel"
                align="left"
                onClick={() => setScreen("menu")}
                className="text-xs"
              >
                <PixelIcon name="arrow-left" size={16} />
                <span>{dict.common.back}</span>
              </PixelButton>
              <span className="font-pixel-num text-xs font-bold text-[#E4B03E]">
                08:00–17:00
              </span>
            </div>

            <div className="mb-2 text-xs font-bold tracking-wider text-[#78C9AC]">
              {dict.setup.stepCharacter}
            </div>

            {CHARACTER_IDS.map((charId) => {
              const info = dict.characters[charId];
              const isSel = selectedCharacter === charId;
              return (
                <div
                  key={charId}
                  onClick={() => setSelectedCharacter(charId)}
                  className="px-inset-dark mb-3 p-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="border-2 border-[#121526] bg-[#5BB393] p-1 shadow-[inset_0_0_0_2px_#E4B03E]">
                      <TalkingBust id={charId} size={64} talking={false} />
                    </div>
                    <CharacterSpritePreview spriteId={charId} sizePx={60} />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-center gap-1.5 text-base font-bold text-[#F2F4F7]">
                      {isSel ? <PixelIcon name="check" size={16} /> : null}
                      <span>{info.name}</span>
                    </div>
                    <div className="text-xs font-bold text-[#E4B03E]">
                      {info.title}
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#DDE3EA]">
                    {info.bio}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Ringkasan Tugas & Satu-satunya Tombol Aksi Utama (Mulai Shift) */}
          <div className="space-y-2.5">
            <div className="px-inset-dark space-y-1 p-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#C3CCD6]">Unit:</span>
                <span className="font-bold text-[#5BB393]">
                  {activeRoleInfo.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#C3CCD6]">
                  {dict.setup.difficultyLabel}:
                </span>
                <span className="font-pixel-num font-bold text-[#E4B03E]">
                  {dict.difficulties[selectedDifficulty].name} (×{activeMult})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#C3CCD6]">Estimasi:</span>
                <span className="font-pixel-num font-bold text-[#F2F4F7]">
                  {formatTeks(dict.setup.estimatedRealTime, {
                    minutes: activeEstMin,
                  })}
                </span>
              </div>
            </div>

            <PixelButton
              variant="primary"
              sfxCue="confirm"
              align="between"
              onClick={mulaiShift}
              aria-busy={menyiapkan || undefined}
              className="min-h-14 w-full text-base"
            >
              <span className="flex items-center gap-2">
                <PixelIcon name="play" size={20} />
                <span>{menyiapkan ? dict.setup.preparingSprites : dict.setup.startShiftButton}</span>
              </span>
              <PixelIcon name="arrow-right" size={20} />
            </PixelButton>
          </div>
        </aside>

        {/* KOLOM KANAN (8 kolom): Papan Klip Penugasan Unit & Parameter Shift */}
        <section className="px-panel-rx flex flex-col justify-between space-y-3.5 p-3 sm:col-span-8 sm:p-4">
          {/* 1. Pemilihan Unit Farmasi dengan Sprite Aset Khas Tiap Unit */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#121526] sm:text-lg">
                <PixelIcon name="rx" size={20} />
                <span>{dict.setup.chooseRoleTitle}</span>
              </h2>
              <span className="border-2 border-[#121526] bg-[#325D79] px-2 py-0.5 text-xs font-bold text-[#F2F4F7]">
                {selectedRole === "kasir"
                  ? dict.setup.phaseNoticeKasir
                  : dict.setup.phaseNoticeSimple}
              </span>
            </div>

            {/* Tombol Sakelar 5 Unit (3 atas + 2 bawah asimetris, 5-state) */}
            <div className="mb-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ROLE_IDS.map((roleId) => {
                const info = dict.roles[roleId];
                const selected = selectedRole === roleId;
                return (
                  <PixelButton
                    key={roleId}
                    variant="secondary"
                    selected={selected}
                    align="left"
                    onClick={() => setSelectedRole(roleId)}
                    className="text-xs sm:text-sm"
                  >
                    <RoleAssetSprite role={roleId} />
                    <span className="truncate">{info.name}</span>
                  </PixelButton>
                );
              })}
            </div>

            {/* Detail SOP Unit Terpilih (Inset Kertas Klinis) */}
            <div className="px-inset flex items-start gap-3 p-2.5">
              <RoleAssetSprite role={selectedRole} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#121526]">
                    {activeRoleInfo.name}
                  </span>
                  <span className="border border-[#121526] bg-[#5BB393] px-2 py-0.5 text-xs font-bold text-[#121526]">
                    {activeRoleInfo.badge}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#273043]">
                  {activeRoleInfo.desc}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Baris Asimetris 7:5 — Tingkat Kesulitan & Durasi Shift */}
          <div className="grid gap-3 border-t-2 border-[#C3CCD6] pt-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#214056]">
                <PixelIcon name="kacau" size={16} />
                <span>{dict.setup.difficultyLabel}</span>
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {DIFFICULTY_IDS.map((diffId) => {
                  const info = dict.difficulties[diffId];
                  const selected = selectedDifficulty === diffId;
                  const mult = DIFFICULTY_SCORE_MULTIPLIER[diffId];
                  return (
                    <PixelButton
                      key={diffId}
                      variant="secondary"
                      selected={selected}
                      onClick={() => setSelectedDifficulty(diffId)}
                      className="text-xs"
                    >
                      <span className="flex flex-col items-start leading-tight">
                        <span>{info.name}</span>
                        <span className="font-pixel-num text-xs text-[#7A4E32]">
                          ×{mult}
                        </span>
                      </span>
                    </PixelButton>
                  );
                })}
              </div>
              <p className="mt-1.5 text-sm text-[#273043]">
                {dict.difficulties[selectedDifficulty].desc}
              </p>
            </div>

            <div className="sm:col-span-5">
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#214056]">
                <PixelIcon name="clock" size={16} />
                <span>{dict.setup.durationLabel}</span>
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {SHIFT_LENGTH_IDS.map((lenId) => {
                  const info = dict.shiftLengths[lenId];
                  const selected = selectedShiftLength === lenId;
                  const estMin = getEstimatedShiftRealMinutes(
                    selectedDifficulty,
                    lenId,
                  );
                  return (
                    <PixelButton
                      key={lenId}
                      variant="secondary"
                      selected={selected}
                      onClick={() => setSelectedShiftLength(lenId)}
                      className="text-xs"
                    >
                      <span className="flex flex-col items-start leading-tight">
                        <span>{info.name}</span>
                        <span className="font-pixel-num text-xs text-[#325D79]">
                          ~{estMin}m
                        </span>
                      </span>
                    </PixelButton>
                  );
                })}
              </div>
              <p className="mt-1.5 text-sm text-[#273043]">
                {dict.shiftLengths[selectedShiftLength].desc}
              </p>
            </div>
          </div>
        </section>
      </m.div>
    </div>
  );
}
