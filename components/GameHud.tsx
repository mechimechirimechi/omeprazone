"use client";

import { AnimatePresence, m } from "framer-motion";
import {
  SHIFT_CLOCK_BALANCE,
  STAT_BALANCE,
  TUTORIAL_BALANCE,
} from "@/lib/game/balance";
import type { GameplayModalAction } from "@/lib/game/gameplay-types";
import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  isGameFullscreen,
  subscribeFullscreen,
  toggleGameFullscreen,
} from "@/lib/game/fullscreen";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks } from "@/lib/teks";
import { GameplayModals } from "./GameplayModals";
import type { ModalKeyCodeHandler } from "./GameStage";
import { ShiftRecapModal } from "./ShiftRecapModal";
import { TutorialPanel, tutorialSorotClass } from "./TutorialPanel";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  type PixelIconName,
  PixelSegmentedBar,
} from "./ui/PixelUI";

interface GameHudProps {
  onTogglePause: () => void;
  onRestartShift: () => void;
  onChangeSetup: () => void;
  onExitToMenu: () => void;
  onModalAction: (action: GameplayModalAction) => void;
  onRegisterModalKeyHandler: (handler: ModalKeyCodeHandler | null) => void;
  onTutorialLanjut?: () => void;
  onTutorialUlangi?: () => void;
  onTutorialLewati?: () => void;
}

function formatClock(totalMinutes: number): string {
  const clamped = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/**
 * Mengukur tinggi HUD atas & bawah lalu menulisnya ke variabel CSS `--hud-atas` / `--hud-bawah`
 * sehingga kontrol sentuh tidak pernah menutupi HUD (tanpa setState React).
 */
function HudUkur({
  atasRef,
  bawahRef,
}: {
  atasRef: React.RefObject<HTMLDivElement | null>;
  bawahRef: React.RefObject<HTMLDivElement | null>;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const tulis = () => {
      const a = atasRef.current?.getBoundingClientRect().height ?? 64;
      const b = bawahRef.current?.getBoundingClientRect().height ?? 0;
      root.style.setProperty("--hud-atas", `${Math.ceil(a) + 6}px`);
      root.style.setProperty("--hud-bawah", `${Math.max(44, Math.ceil(b) + 6)}px`);
    };
    tulis();
    const ro = new ResizeObserver(tulis);
    if (atasRef.current) ro.observe(atasRef.current);
    if (bawahRef.current) ro.observe(bawahRef.current);
    return () => ro.disconnect();
  });
  return null;
}

export function GameHud({
  onTogglePause,
  onRestartShift,
  onChangeSetup,
  onExitToMenu,
  onModalAction,
  onRegisterModalKeyHandler,
  onTutorialLanjut,
  onTutorialUlangi,
  onTutorialLewati,
}: GameHudProps) {
  const hudAtasRef = useRef<HTMLDivElement | null>(null);
  const hudBawahRef = useRef<HTMLDivElement | null>(null);
  const locale = useGameStore((s) => s.locale);
  const selectedRole = useGameStore((s) => s.selectedRole);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const hud = useGameStore((s) => s.hud);
  const fullscreen = useSyncExternalStore(
    subscribeFullscreen,
    isGameFullscreen,
    () => false,
  );
  const visualHintsEnabled = useGameStore((s) => s.visualHintsEnabled);
  const tutorialView = hud.tutorial;
  const sorot = (id: string) => {
    const cls = tutorialSorotClass(tutorialView, id);
    return cls && !visualHintsEnabled ? "px-tutorial-sorot px-tutorial-sorot-static" : cls;
  };

  const dict = ambilTeks(locale);

  const sessionLabel =
    hud.clockMinutes < SHIFT_CLOCK_BALANCE.morningEndMinutes
      ? dict.hud.sessionMorning
      : hud.clockMinutes < SHIFT_CLOCK_BALANCE.afternoonEndMinutes
        ? dict.hud.sessionAfternoon
        : hud.clockMinutes < SHIFT_CLOCK_BALANCE.closingSoonMinutes
          ? dict.hud.sessionLate
          : dict.hud.sessionClosing;

  const vitalBars: readonly {
    id: PixelIconName;
    label: string;
    value: number;
    fillHex: string;
    hiHex: string;
    critical: boolean;
  }[] = [
    {
      id: "tenaga",
      label: dict.hud.tenaga,
      value: hud.tenaga,
      fillHex: "var(--px-gold)",
      hiHex: "var(--px-gold-hi)",
      critical: hud.tenaga <= STAT_BALANCE.warningThresholdLow,
    },
    {
      id: "stamina",
      label: dict.hud.stamina,
      value: hud.stamina,
      fillHex: "var(--px-blue-hi)",
      hiHex: "var(--px-white)",
      critical: hud.stamina <= STAT_BALANCE.warningThresholdLow,
    },
    {
      id: "moral",
      label: dict.hud.moral,
      value: hud.moral,
      fillHex: "var(--px-mint)",
      hiHex: "var(--px-mint-hi)",
      critical: hud.moral <= STAT_BALANCE.warningThresholdLow,
    },
    {
      id: "kacau",
      label: dict.hud.kacau,
      value: hud.kacau,
      fillHex: "var(--px-red)",
      hiHex: "var(--px-red-hi)",
      critical: hud.kacau >= STAT_BALANCE.warningThresholdChaos,
    },
  ];

  return (
    <>
      <HudUkur atasRef={hudAtasRef} bawahRef={hudBawahRef} />
      {/* DEK HUD ATAS ASIMETRIS: Jam RS (kiri) · 4 Vitalitas + Register Uang (tengah) · Ledger & Jeda 48px (kanan) */}
      {/* HUD melayang di atas kanvas layar penuh: ukuran kanvas tidak lagi berubah saat teks tugas membungkus */}
      <div ref={hudAtasRef} data-ui="hud-atas" className="pointer-events-none absolute inset-x-0 top-0 z-(--z-hud) flex flex-col">
      <header className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2 max-lg:flex-nowrap max-lg:gap-1.5 max-lg:py-1 border-b-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)] px-2.5 py-1.5 text-left text-[var(--px-paper)]">
        {/* Klaster Kiri: Jam Dinding & Unit */}
        <div className="flex items-center gap-2">
          <div className="px-inset-dark flex items-center gap-1.5 px-2 py-0.5">
            <PixelIcon name="clock" size={20} />
            <span className="font-pixel-num text-sm font-bold text-[var(--px-paper)] sm:text-base">
              {formatClock(hud.clockMinutes)}
            </span>
          </div>
          <div className="hidden leading-tight lg:block">
            <div className="text-xs font-bold text-[var(--px-mint-hi)]">
              {tutorialView
                ? `${dict.tutorial.hudLabel} · ${dict.roles.kasir.name}`
                : `${dict.roles[selectedRole].name} · ${sessionLabel}`}
            </div>
            <div className="text-xs text-[var(--px-sterile)]">
              {tutorialView
                ? dict.difficulties[TUTORIAL_BALANCE.difficulty].name
                : dict.difficulties[selectedDifficulty].name}{" "}
              ·{" "}
              {dict.hud.shiftEndsAt}
            </div>
          </div>
        </div>

        {/* Klaster Tengah: 4 Bar Vitalitas Segmented + Kas Uang */}
        <div className="flex flex-wrap items-center gap-1.5 max-lg:min-w-0 max-lg:flex-nowrap max-lg:gap-1">
          {vitalBars.map((m) => (
            <div
              key={m.id}
              className={`flex min-w-[54px] flex-col border-2 lg:min-w-[74px] bg-[var(--px-ink-dark)] px-1.5 py-1 ${sorot(`hud:${m.id}`)} ${
                m.critical
                  ? "px-blink-bingkai border-[var(--px-red)]"
                  : "border-[var(--px-ink)]"
              }`}
            >
              <div className="mb-0.5 flex items-center justify-between gap-1 text-xs font-bold">
                <span className="flex items-center gap-1 text-[var(--px-sterile)]">
                  <PixelIcon name={m.id} size={16} />
                  <span className="hidden lg:inline">{m.label}</span>
                </span>
                <span className="font-pixel-num text-xs text-[var(--px-paper)]">
                  {m.value}
                </span>
              </div>
              <PixelSegmentedBar
                value={m.value}
                max={100}
                segments={5}
                fillHex={m.fillHex}
                hiHex={m.hiHex}
                heightPx={4}
              />
            </div>
          ))}

          {/* Register Uang (Asimetris tanpa bar persentase) */}
          <div
            className={`flex items-center gap-1.5 border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-2 py-1.5 ${sorot("hud:uang")}`}
          >
            <PixelIcon name="uang" size={20} />
            <div className="leading-none">
              <div className="hidden text-xs font-bold text-[var(--px-sterile-shad)] lg:block">
                {dict.hud.uang}
              </div>
              <div className="font-pixel-num text-xs font-bold text-[var(--px-gold)]">
                {hud.uang}
              </div>
            </div>
          </div>
        </div>

        {/* Klaster Kanan: Catatan Loket & Tombol Jeda (>= 48px) */}
        <div className="flex shrink-0 items-center gap-2 max-lg:gap-1">
          <div className="hidden items-center gap-2 border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-2 py-1 text-xs font-bold xl:flex">
            <span className="text-[var(--px-sterile)]">
              {dict.hud.servedShort}:{" "}
              <strong className="font-pixel-num text-[var(--px-mint)]">
                {hud.served}
              </strong>
            </span>
            <span className="text-[var(--px-steel)]">|</span>
            <span className="text-[var(--px-sterile)]">
              {dict.hud.queueShort}:{" "}
              <strong className="font-pixel-num text-[var(--px-gold)]">
                {hud.queuedCount}
              </strong>
            </span>
            <span className="text-[var(--px-steel)]">|</span>
            <span className="text-[var(--px-sterile)]">
              {dict.hud.mistakesShort}:{" "}
              <strong className="font-pixel-num text-[var(--px-red)]">
                {hud.mistakes}
              </strong>
            </span>
          </div>

          

          {hud.adaLabRacik ? (
            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              data-ui="tombol-buku-saku"
              data-baru={hud.resepBaru ? "true" : "false"}
              aria-label={
                hud.resepBaru
                  ? `${dict.lab.buku.tombolBuka}. ${dict.lab.buku.ariaBaru}`
                  : dict.lab.buku.tombolBuka
              }
              title={dict.lab.buku.tombolBuka}
              onClick={(e) => {
                e.currentTarget.blur();
                onModalAction({ type: "buka_buku_resep" });
              }}
              className={`hidden text-xs md:inline-flex ${hud.resepBaru ? "px-kilau" : ""}`}
            >
              <PixelIcon name="book" size={16} />
              <span className="hidden xl:inline">{dict.lab.buku.tombolBuka}</span>
            </PixelButton>
          ) : null}

          {tutorialView ? null : (
            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              data-ui="tombol-ponsel"
              aria-label={dict.ponsel.tombolAria}
              title={dict.ponsel.tombolAria}
              onClick={(e) => {
                e.currentTarget.blur();
                useGameStore.getState().setActiveModal("ponsel");
              }}
              className="text-xs"
            >
              <PixelIcon name="phone" size={16} />
              <span className="hidden lg:inline">{dict.ponsel.tombol}</span>
            </PixelButton>
          )}

          <PixelButton
            variant="primary"
            sfxCue={hud.paused ? "confirm" : "panel_open"}
            onClick={onTogglePause}
            aria-label={hud.paused ? dict.hud.resume : dict.hud.pause}
            title={hud.paused ? dict.hud.resume : dict.hud.pause}
            className="text-xs"
          >
            <PixelIcon name={hud.paused ? "play" : "pause"} size={16} />
            <span className="hidden lg:inline">{hud.paused ? dict.hud.resume : dict.hud.pause}</span>
          </PixelButton>

          <PixelButton
            variant="slate"
            sfxCue="click"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleGameFullscreen();
            }}
            aria-label={fullscreen ? dict.hud.fullscreenOff : dict.hud.fullscreenOn}
            title={fullscreen ? dict.hud.fullscreenOff : dict.hud.fullscreenOn}
            className="text-xs"
          >
            <PixelIcon name="rotate" size={16} />
            <span className="hidden xl:inline">
              {fullscreen ? dict.hud.fullscreenOff : dict.hud.fullscreenOn}
            </span>
          </PixelButton>
        </div>
      </header>
      </div>

      {/* BARIS PAPAN KLIP TUGAS & TIKET AKTIF — di bawah layar (di atas dinding bawah ruangan) agar tidak menutupi plakat stasiun.
          Disembunyikan saat tutorial karena dialog/pita tujuan Doc Don sudah memandu. */}
      {tutorialView ? null : (
      <div ref={hudBawahRef} data-ui="hud-bawah" className="pointer-events-none absolute inset-x-0 bottom-0 z-(--z-hud) flex flex-wrap items-end justify-between gap-2 px-2.5 pb-1.5 text-left">
        <div className="flex max-w-[min(56rem,68vw)] min-w-0 flex-wrap items-center gap-1.5">
          <div
            className="px-strip-thin flex min-w-0 items-center gap-2 px-1.5 py-0.5 text-[var(--px-ink)]"
            title={hud.currentTaskText}
          >
            <PixelIcon name="rx" size={20} />
            <div className="min-w-0 truncate leading-snug">
              <span className="mr-2 border border-[var(--px-ink)] bg-[var(--px-oak)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                {dict.hud.currentTask}
              </span>
              <span className="text-xs font-bold text-[var(--px-ink)]">
                {hud.currentTaskText}
              </span>
            </div>
          </div>

          {hud.tupoksi && hud.tupoksi.length > 0 ? (
            <div
              data-ui="hud-tupoksi"
              className="hidden items-center gap-1 border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)]/95 px-1.5 py-0.5 lg:flex"
            >
              {hud.tupoksi.map((tp) => (
                <span
                  key={tp.id}
                  className={`inline-flex items-center gap-1 border border-[var(--px-ink)] px-1.5 py-0.5 text-xs font-bold ${
                    tp.done
                      ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                      : "bg-[var(--px-slate-shad)] text-[var(--px-paper)]"
                  }`}
                >
                  <PixelIcon
                    name={tp.done ? "check" : (tp.icon as PixelIconName)}
                    size={16}
                  />
                  <span>{tp.label}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {hud.activeOrderChip ? (
          <div className="px-ticket-thin flex items-center gap-2 px-2 py-0.5 text-left text-[var(--px-paper)]">
            <span
              aria-hidden="true"
              className="h-6 w-1.5 shrink-0 border border-[var(--px-ink)]"
              style={{ backgroundColor: hud.activeOrderChip.accentHex }}
            />
            <div>
              <div className="font-pixel-num text-xs font-bold text-[var(--px-gold)]">
                {hud.activeOrderChip.code} · {hud.activeOrderChip.title}
              </div>
              <div className="text-xs font-bold text-[var(--px-sterile)]">
                {hud.activeOrderChip.subtitle}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      )}

      {/* TOAST UMPAN BALIK BAWAH KIRI (9-slice tipis panel-ticket-thin) */}
      <div className="pointer-events-none absolute bottom-14 left-3 z-(--z-toast) flex max-w-md flex-col items-start gap-1">
        <AnimatePresence>
          {hud.toastText ? (
            <m.div
              key={hud.toastText}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={PIXEL_STEP_TRANSITION}
              className="px-ticket-thin px-2.5 py-1 text-left text-xs font-bold text-[var(--px-gold-hi)]"
            >
              {hud.toastText}
            </m.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Modal Interaksi Gameplay */}
      {!hud.paused && hud.recap === null ? (
        <GameplayModals
          modal={hud.activeModal}
          tutorial={tutorialView}
          onAction={onModalAction}
          onRegisterKeyHandler={onRegisterModalKeyHandler}
        />
      ) : null}

      {/* Panel pemandu tutorial (langkah aktif dari mesin langkah di engine) */}
      {tutorialView && !hud.paused && onTutorialLanjut && onTutorialUlangi && onTutorialLewati ? (
        <TutorialPanel
          view={tutorialView}
          modalOpen={hud.activeModal.kind !== "none"}
          onLanjut={onTutorialLanjut}
          onUlangi={onTutorialUlangi}
          onLewati={onTutorialLewati}
        />
      ) : null}

      {/* Modal Jeda 9-Slice + Ringkasan Kontrol */}
      <AnimatePresence>
        {hud.paused && hud.recap === null ? (
          <m.div
            key="pause-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={PIXEL_STEP_TRANSITION}
            data-ui-modal="true"
          className="px-safe-pad fixed inset-0 z-(--z-modal) flex items-center justify-center bg-[var(--px-ink)]/85 p-2 sm:p-3"
          >
            <div className="px-panel-slate max-h-full w-full max-w-2xl overflow-y-auto p-3 text-left text-[var(--px-paper)] sm:p-3">
              <div className="mb-2.5 flex items-center gap-2 border-b-2 border-[var(--px-ink)] pb-2">
                <PixelIcon name="pause" size={24} />
                <h2 className="text-lg font-bold text-[var(--px-paper)]">
                  {dict.hud.pausedTitle}
                </h2>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-[var(--px-sterile)]">
                {dict.hud.pausedAutoHint}
              </p>

              <div className="grid gap-2 sm:grid-cols-12">
                {/* Kolom Kiri (6): Aksi Jeda */}
                <div className="space-y-2 sm:col-span-6">
                  {/* Satu Aksi Utama: Lanjutkan */}
                  <PixelButton
                    variant="primary"
                    sfxCue="confirm"
                    align="left"
                    onClick={onTogglePause}
                    className="w-full text-sm"
                  >
                    <PixelIcon name="play" size={20} />
                    <span>{dict.hud.resume}</span>
                  </PixelButton>

                  <div className="grid grid-cols-2 gap-1.5">
                    <PixelButton
                      variant="slate"
                      sfxCue="panel_open"
                      align="left"
                      onClick={() => setActiveModal("how_to_play")}
                      className="w-full text-xs"
                    >
                      <PixelIcon name="book" size={16} />
                      <span>{dict.hud.openHowToPlayButton}</span>
                    </PixelButton>

                    <PixelButton
                      variant="slate"
                      sfxCue="panel_open"
                      align="left"
                      onClick={() => setActiveModal("settings")}
                      className="w-full text-xs"
                    >
                      <PixelIcon name="gear" size={16} />
                      <span>{dict.settings.title}</span>
                    </PixelButton>
                  </div>

                  <PixelButton
                    variant="slate"
                    sfxCue="click"
                    align="left"
                    onClick={onRestartShift}
                    className="w-full text-xs"
                  >
                    <PixelIcon name="clock" size={16} />
                    <span>{dict.hud.restartShift}</span>
                  </PixelButton>

                  <PixelButton
                    variant="slate"
                    sfxCue="click"
                    align="left"
                    onClick={onChangeSetup}
                    className="w-full text-xs"
                  >
                    <PixelIcon name="gear" size={16} />
                    <span>{dict.hud.changeRoleButton}</span>
                  </PixelButton>

                  <PixelButton
                    variant="danger"
                    sfxCue="cancel"
                    align="left"
                    onClick={onExitToMenu}
                    className="w-full text-xs"
                  >
                    <PixelIcon name="arrow-left" size={16} />
                    <span>{dict.hud.returnToMenu}</span>
                  </PixelButton>
                </div>

                {/* Kolom Kanan (6): Ringkasan Kontrol Keyboard & Mouse */}
                <div className="px-inset-dark space-y-1.5 p-2.5 sm:col-span-6">
                  <div className="border-b border-[var(--px-slate)] pb-1 text-xs font-bold text-[var(--px-gold-hi)]">
                    {dict.controlsSummary.title}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {dict.controlsSummary.rows.map((row) => (
                      <div
                        key={row.keys}
                        className="flex flex-wrap items-baseline justify-between gap-1 border-b border-[var(--px-slate)]/40 pb-1 last:border-b-0 last:pb-0"
                      >
                        <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-slate)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-paper)]">
                          {row.keys}
                        </span>
                        <span className="text-right text-[var(--px-sterile)]">
                          {row.action}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>

      {/* Layar Rekap Shift / Game Over Dini */}
      {hud.recap !== null ? (
        <ShiftRecapModal
          recap={hud.recap}
          onPlayAgain={onRestartShift}
          onChangeSetup={onChangeSetup}
          onBackToMenu={onExitToMenu}
        />
      ) : null}
    </>
  );
}
