"use client";

import { m } from "framer-motion";
import { useEffect, useState } from "react";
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
import { aturanHari, hariBerjalan, totalBintang, totalSkor } from "@/lib/game/kampanye";
import { useGameStore } from "@/lib/store/game-store";
import { useKampanyeStore } from "@/lib/store/kampanye-store";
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
  const [konfirmasiBaru, setKonfirmasiBaru] = useState(false);
  const statusAkun = useGameStore((s) => s.statusAkun);
  const modeMain = useKampanyeStore((s) => s.modeMain);
  const kampanye = useKampanyeStore((s) => s.kampanye);
  const setModeMain = useKampanyeStore((s) => s.setModeMain);
  const mulaiKampanyeBaru = useKampanyeStore((s) => s.mulaiKampanyeBaru);
  const modeKampanye = modeMain === "kampanye";
  const hariKini = kampanye ? hariBerjalan(kampanye) : 1;
  const tamat = modeKampanye && kampanye !== null && hariKini === null;
  // Tingkat awal dikunci begitu kampanye punya hari yang selesai.
  const tingkatTerkunci = modeKampanye && kampanye !== null && kampanye.riwayat.length > 0;
  const tingkatDasar = tingkatTerkunci && kampanye ? kampanye.tingkatDasar : selectedDifficulty;
  const aturanKini = modeKampanye && hariKini !== null ? aturanHari(tingkatDasar, hariKini) : null;
  const tingkatShift = aturanKini?.tingkat ?? selectedDifficulty;

  useEffect(() => {
    if (tingkatTerkunci && kampanye && selectedDifficulty !== kampanye.tingkatDasar) {
      setSelectedDifficulty(kampanye.tingkatDasar);
    }
  }, [tingkatTerkunci, kampanye, selectedDifficulty, setSelectedDifficulty]);

  const mulaiShift = () => {
    if (menyiapkan || tamat) return;
    if (modeKampanye && (!kampanye || (kampanye.riwayat.length === 0 && kampanye.tingkatDasar !== selectedDifficulty))) {
      mulaiKampanyeBaru(selectedDifficulty);
    }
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
  const k = dict.kampanye;
  const activeMult = DIFFICULTY_SCORE_MULTIPLIER[tingkatShift];
  const activeEstMin = getEstimatedShiftRealMinutes(
    tingkatShift,
    selectedShiftLength,
  );

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-2.5 sm:p-3">
      <m.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={PIXEL_STEP_TRANSITION}
        className="grid max-h-[94vh] w-full max-w-5xl items-start gap-2 overflow-y-auto text-left sm:grid-cols-12 sm:gap-3"
      >
        {/* KOLOM KIRI (4 kolom): ID Card Apoteker Bertugas + Ringkasan & Satu Aksi Utama */}
        <aside className="px-panel-slate flex flex-col gap-2.5 p-2.5 sm:col-span-4">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] pb-2">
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
              <span className="font-pixel-num text-xs font-bold text-[var(--px-gold)]">
                08:00–17:00
              </span>
            </div>

            <div className="mb-2 text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
              {dict.setup.stepCharacter}
            </div>

            {CHARACTER_IDS.map((charId) => {
              const info = dict.characters[charId];
              const isSel = selectedCharacter === charId;
              return (
                <div
                  key={charId}
                  onClick={() => setSelectedCharacter(charId)}
                  className="px-inset-dark flex items-start gap-2.5 p-2"
                >
                  <div className="shrink-0 border-2 border-[var(--px-ink)] bg-[var(--px-mint)] p-1 shadow-[inset_0_0_0_2px_var(--px-gold)]">
                    <TalkingBust id={charId} size={48} talking={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--px-paper)]">
                      {isSel ? <PixelIcon name="check" size={16} /> : null}
                      <span>{info.name}</span>
                    </div>
                    <div className="text-xs font-bold text-[var(--px-gold)]">
                      {info.title}
                    </div>
                    <p className="mt-1 text-xs leading-snug text-[var(--px-sterile)]">
                      {info.bio}
                    </p>
                  </div>
                  <CharacterSpritePreview spriteId={charId} sizePx={44} className="shrink-0 max-lg:hidden" />
                </div>
              );
            })}
          </div>

          {/* Ringkasan Tugas & Satu-satunya Tombol Aksi Utama (Mulai Shift) */}
          <div className="space-y-2.5">
            <div className="px-inset-dark space-y-1 p-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--px-sterile-shad)]">Unit:</span>
                <span className="font-bold text-[var(--px-mint)]">
                  {activeRoleInfo.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--px-sterile-shad)]">
                  {dict.setup.difficultyLabel}:
                </span>
                <span className="font-pixel-num font-bold text-[var(--px-gold)]">
                  {dict.difficulties[tingkatShift].name} (×{activeMult})
                </span>
              </div>
              {modeKampanye ? (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--px-sterile-shad)]">{k.modeKampanye}:</span>
                  <span className="font-pixel-num font-bold text-[var(--px-paper)]">
                    {hariKini ? formatTeks(k.hariDari, { n: hariKini }) : k.tamatJudul}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between">
                <span className="text-[var(--px-sterile-shad)]">Estimasi:</span>
                <span className="font-pixel-num font-bold text-[var(--px-paper)]">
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
              disabled={tamat}
              data-ui="tombol-mulai-shift"
              aria-busy={menyiapkan || undefined}
              className="min-h-14 w-full text-base"
            >
              <span className="flex items-center gap-2">
                <PixelIcon name="play" size={20} />
                <span>
                  {menyiapkan
                    ? dict.setup.preparingSprites
                    : modeKampanye && hariKini
                      ? formatTeks(k.lanjutkanHari, { n: hariKini })
                      : modeKampanye
                        ? k.tamatJudul
                        : dict.setup.startShiftButton}
                </span>
              </span>
              <PixelIcon name="arrow-right" size={20} />
            </PixelButton>
          </div>
        </aside>

        {/* KOLOM KANAN (8 kolom): Papan Klip Penugasan Unit & Parameter Shift */}
        <section className="px-panel-rx flex flex-col gap-2.5 p-2.5 sm:col-span-8">
          {/* 1. Pemilihan Unit Farmasi dengan Sprite Aset Khas Tiap Unit */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--px-ink)] sm:text-lg">
                <PixelIcon name="rx" size={20} />
                <span>{dict.setup.chooseRoleTitle}</span>
              </h2>
              <span className="border-2 border-[var(--px-ink)] bg-[var(--px-slate)] px-2 py-0.5 text-xs font-bold text-[var(--px-paper)]">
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
                    className="text-xs leading-tight max-lg:flex-col max-lg:items-center max-lg:gap-1 max-lg:px-1.5 max-lg:text-center sm:text-sm"
                  >
                    <RoleAssetSprite role={roleId} />
                    <span className="min-w-0 break-words whitespace-normal">{info.name}</span>
                  </PixelButton>
                );
              })}
            </div>

            {/* Detail SOP Unit Terpilih (Inset Kertas Klinis) */}
            <div className="px-inset flex items-start gap-2 p-2.5">
              <RoleAssetSprite role={selectedRole} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--px-ink)]">
                    {activeRoleInfo.name}
                  </span>
                  <span className="border border-[var(--px-ink)] bg-[var(--px-mint)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                    {activeRoleInfo.badge}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--px-ink-muted)]">
                  {activeRoleInfo.desc}
                </p>
              </div>
            </div>
          </div>

          {/* Mode main: Shift Bebas atau 7 Hari di Apotek */}
          <div className="border-t-2 border-[var(--px-sterile-shad)] pt-3" data-ui="pilih-mode">
            <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--px-slate-shad)]">
              <PixelIcon name="star-full" size={16} />
              <span>{k.pilihMode}</span>
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              <PixelButton
                variant="secondary"
                selected={!modeKampanye}
                data-mode="bebas"
                onClick={() => setModeMain("bebas")}
                className="text-xs"
              >
                {k.modeBebas}
              </PixelButton>
              <PixelButton
                variant="secondary"
                selected={modeKampanye}
                data-mode="kampanye"
                onClick={() => setModeMain("kampanye")}
                className="text-xs"
              >
                {k.modeKampanye}
              </PixelButton>
            </div>

            {modeKampanye ? (
              <div className="mt-2 space-y-1.5 border-2 border-[var(--px-ink)] bg-[var(--px-paper)] p-2 text-sm text-[var(--px-ink)]" data-ui="panel-kampanye">
                {tamat && kampanye ? (
                  <>
                    <p className="font-bold">{k.tamatJudul}</p>
                    <p>{formatTeks(k.tamatTeks, { skor: totalSkor(kampanye), bintang: totalBintang(kampanye) })}</p>
                  </>
                ) : aturanKini && hariKini ? (
                  <>
                    <p className="font-bold">
                      {formatTeks(k.hariDari, { n: hariKini })} · {k.hari[hariKini - 1]!.nama}
                    </p>
                    <p className="text-xs">{k.hari[hariKini - 1]!.ringkas}</p>
                    <p className="text-xs">
                      <strong>{k.tingkatHariIni}:</strong> {dict.difficulties[aturanKini.tingkat].name} ·{" "}
                      <strong>{k.eventHariIni}:</strong>{" "}
                      {formatTeks(k.sekitarJam, {
                        jam: `${String(Math.floor(aturanKini.jamEventKhusus / 60)).padStart(2, "0")}:${String(aturanKini.jamEventKhusus % 60).padStart(2, "0")}`,
                      })}
                    </p>
                  </>
                ) : null}
                <p className="text-xs text-[var(--px-ink-muted)]">
                  {tingkatDasar === "sulit" ? k.sulitMakinBerat : k.naikTingkat}
                </p>
                {tingkatTerkunci ? <p className="text-xs text-[var(--px-ink-muted)]">{k.tingkatTerkunci}</p> : null}
                {statusAkun !== "masuk" ? <p className="text-xs font-bold text-[var(--px-red)]">{k.tamuCatatan}</p> : null}
                {kampanye && kampanye.riwayat.length > 0 ? (
                  konfirmasiBaru ? (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span>{k.konfirmasiBaru}</span>
                      <PixelButton
                        variant="danger"
                        onClick={() => {
                          mulaiKampanyeBaru(selectedDifficulty);
                          setKonfirmasiBaru(false);
                        }}
                        className="text-xs"
                      >
                        {k.ya}
                      </PixelButton>
                      <PixelButton variant="secondary" onClick={() => setKonfirmasiBaru(false)} className="text-xs">
                        {k.batal}
                      </PixelButton>
                    </div>
                  ) : (
                    <PixelButton variant="warn" onClick={() => setKonfirmasiBaru(true)} className="text-xs">
                      {k.mulaiBaru}
                    </PixelButton>
                  )
                ) : null}
              </div>
            ) : null}
          </div>

          {/* 2. Baris Asimetris 7:5 — Tingkat Kesulitan & Durasi Shift */}
          <div className="grid gap-2 border-t-2 border-[var(--px-sterile-shad)] pt-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--px-slate-shad)]">
                <PixelIcon name="kacau" size={16} />
                <span>{modeKampanye ? k.tingkatAwal : dict.setup.difficultyLabel}</span>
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
                      disabled={tingkatTerkunci && !selected}
                      onClick={() => setSelectedDifficulty(diffId)}
                      className="text-xs"
                    >
                      <span className="flex flex-col items-start leading-tight">
                        <span>{info.name}</span>
                        <span className="font-pixel-num text-xs text-[var(--px-wood)]">
                          ×{mult}
                        </span>
                      </span>
                    </PixelButton>
                  );
                })}
              </div>
              <p className="mt-1.5 text-sm text-[var(--px-ink-muted)]">
                {dict.difficulties[selectedDifficulty].desc}
              </p>
            </div>

            <div className="sm:col-span-5">
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--px-slate-shad)]">
                <PixelIcon name="clock" size={16} />
                <span>{dict.setup.durationLabel}</span>
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {SHIFT_LENGTH_IDS.map((lenId) => {
                  const info = dict.shiftLengths[lenId];
                  const selected = selectedShiftLength === lenId;
                  const estMin = getEstimatedShiftRealMinutes(
                    tingkatShift,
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
                        <span className="font-pixel-num text-xs text-[var(--px-slate)]">
                          ~{estMin}m
                        </span>
                      </span>
                    </PixelButton>
                  );
                })}
              </div>
              <p className="mt-1.5 text-sm text-[var(--px-ink-muted)]">
                {dict.shiftLengths[selectedShiftLength].desc}
              </p>
            </div>
          </div>
        </section>
      </m.div>
    </div>
  );
}
