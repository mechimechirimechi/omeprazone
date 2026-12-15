"use client";

import { type MutableRefObject, useEffect, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import type { ActiveGameplayModal } from "@/lib/game/gameplay-types";
import type { TutorialHudView } from "@/lib/game/tutorial";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { TalkingBust } from "./TalkingBust";
import {
  PixelButton,
  PixelIcon,
  type PixelIconName,
  PixelSegmentedBar,
} from "./ui/PixelUI";

type RandomEventModal = Extract<ActiveGameplayModal, { kind: "random_event" }>;

/** Dipakai pusat input modal: Enter/angka saat teks masih diketik → tampilkan teks penuh dulu. */
export interface CutsceneTypingControl {
  typing: boolean;
  finish: () => void;
}

interface EventCutsceneProps {
  modal: RandomEventModal;
  highlightedIdx: number;
  tutorial: TutorialHudView | null;
  controlRef: MutableRefObject<CutsceneTypingControl>;
  onChoose: (choiceId: string) => void;
}

const TYPE_CHARS_PER_TICK = 2;
const TYPE_TICK_MS = 18;

/**
 * Event acak sebagai cutscene visual novel: layar dipotong (letterbox), pembicara muncul
 * setengah badan dengan mulut bergerak selama teks diketik, lalu pilihan muncul di atas
 * kotak dialog. Batas waktu keputusan tetap berjalan (diatur engine).
 */
export function EventCutscene({
  modal,
  highlightedIdx,
  tutorial,
  controlRef,
  onChoose,
}: EventCutsceneProps) {
  const dict = ambilTeks();
  const reduceMotion = useReducedMotion() ?? false;
  const key = modal.event.id;
  const fullText = modal.event.description;
  const [typing, setTyping] = useState<{ key: string; chars: number }>({
    key: "",
    chars: 0,
  });
  const shown = reduceMotion
    ? fullText.length
    : typing.key === key
      ? Math.min(fullText.length, typing.chars)
      : 0;
  const done = shown >= fullText.length;

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => {
      setTyping((prev) => {
        const base = prev.key === key ? prev.chars : 0;
        if (base >= fullText.length) return prev;
        return { key, chars: base + TYPE_CHARS_PER_TICK };
      });
    }, TYPE_TICK_MS);
    return () => window.clearInterval(id);
  }, [key, fullText.length, reduceMotion]);

  // Beri tahu pusat input apakah teks masih diketik
  useEffect(() => {
    controlRef.current = {
      typing: !done,
      finish: () => setTyping({ key, chars: fullText.length }),
    };
  }, [controlRef, done, key, fullText.length]);

  const finish = () => setTyping({ key, chars: fullText.length });
  const isOnboarding = Boolean(modal.isOnboardingCutscene);
  const urgent = !isOnboarding && modal.remainingSeconds <= 5;

  return (
    <m.div
      key="event-cutscene"
      role="dialog"
      aria-modal="true"
      aria-label={`${modal.keterangan ? `${modal.keterangan}. ` : ""}${modal.speakerName}: ${modal.event.title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      data-ui-modal="true"
      data-ui="event-cutscene"
      data-onboarding={isOnboarding ? "true" : "false"}
      className="fixed inset-0 z-(--z-modal) overflow-hidden bg-[var(--px-ink)]/55"
    >
      {/* Letterbox sinematik */}
      <m.div
        aria-hidden="true"
        initial={reduceMotion ? false : { y: "-100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.22 }}
        className="absolute inset-x-0 top-0 h-14 bg-[#0B0D18]"
      />
      <m.div
        aria-hidden="true"
        initial={reduceMotion ? false : { y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.22 }}
        className="absolute inset-x-0 bottom-0 h-[7vh] bg-[#0B0D18]"
      />

      {/* Pita atas: lencana cutscene + tombol Skip Cutscene (pengenalan) atau timer (event acak) */}
      <div className="absolute inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
        <span className="truncate text-xs font-bold text-[var(--px-gold-hi)]">
          {tutorial
            ? `${formatTeks(dict.tutorial.langkahLabel, { n: tutorial.bagian, total: tutorial.totalBagian })} · ${tutorial.judul}`
            : modal.event.badge}
        </span>
        {isOnboarding && modal.canSkipAll ? (
          <PixelButton
            variant="slate"
            sfxCue="panel_close"
            data-ui="tombol-lewati-cutscene"
            onClick={() => onChoose("onboarding_skip_all")}
            className="min-h-11 shrink-0 text-xs"
          >
            <PixelIcon name="close" size={16} />
            <span>{dict.pengenalan.tombolLewatiSemua}</span>
          </PixelButton>
        ) : !isOnboarding ? (
          <div className="flex w-56 shrink-0 items-center gap-2">
            <span
              className={`font-pixel-num shrink-0 text-xs font-bold ${urgent ? "text-[var(--px-red-hi)]" : "text-[var(--px-paper)]"}`}
            >
              {formatTeks(dict.gameplay.eventModalTimer, {
                seconds: modal.remainingSeconds,
              })}
            </span>
            <div className="min-w-0 flex-1">
              <PixelSegmentedBar
                value={modal.remainingSeconds}
                max={Math.max(1, modal.totalSeconds)}
                segments={10}
                fillHex="var(--px-red)"
                hiHex="var(--px-red-hi)"
                critical={urgent}
                heightPx={6}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Kolom bawah: pilihan (bisa digulir di layar pendek) di atas kotak dialog, tidak pernah melewati pita atas */}
      <div className="absolute inset-x-2 top-[calc(7vh+8px)] bottom-[calc(7vh+8px)] mx-auto flex max-w-[1000px] flex-col justify-end">
        {/* Pembicara setengah badan */}
        <m.div
          initial={reduceMotion ? false : { x: -60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.26 }}
          className="pointer-events-none absolute bottom-1 left-2 z-10"
        >
          <TalkingBust
            id={modal.speakerId}
            ekspresi={modal.speakerEkspresi}
            size={200}
            talking={!done}
            className="hidden drop-shadow-[4px_0_0_var(--px-ink)] sm:inline-block"
          />
          <TalkingBust
            id={modal.speakerId}
            ekspresi={modal.speakerEkspresi}
            size={120}
            talking={!done}
            className="sm:hidden"
          />
        </m.div>

        {/* Pilihan muncul setelah kalimat selesai */}
        {done ? (
          <m.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            data-ui="pilihan-event"
            className="relative z-20 mr-2 mb-[10px] flex min-h-0 w-[min(600px,calc(100%-140px))] shrink flex-col gap-1.5 self-end overflow-x-hidden overflow-y-auto p-0.5 pr-1.5 pb-1.5 sm:w-[min(600px,calc(100%-230px))]"
          >
            {modal.event.choices.map((ch, idx) => (
              <PixelButton
                key={ch.id}
                variant={isOnboarding && idx === 0 ? "primary" : "secondary"}
                selected={highlightedIdx === idx}
                sfxCue="confirm"
                align="left"
                data-ui={isOnboarding && idx === 0 ? "tombol-lanjut-cutscene" : undefined}
                onClick={() => onChoose(ch.id)}
                className="min-h-11 w-full text-xs sm:text-sm"
              >
                <span className="font-pixel-num shrink-0 border border-[var(--px-ink)] bg-[var(--px-slate)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-paper)]">
                  {idx + 1}
                </span>
                <span className="leading-snug">{ch.label}</span>
                {isOnboarding && idx === 0 ? (
                  <PixelIcon name="arrow-right" size={16} className="ml-auto" />
                ) : null}
              </PixelButton>
            ))}
          </m.div>
        ) : null}

        {/* Kotak dialog */}
        <div
          onClick={finish}
          className="relative shrink-0 cursor-pointer border-4 border-[var(--px-ink)] bg-[var(--px-ink-dark)]/95 shadow-[0_0_0_2px_var(--px-gold),6px_6px_0_var(--px-ink)] pl-[128px] sm:pl-[214px]"
        >
          <div className="absolute -top-4 left-[136px] flex items-center gap-1.5 sm:left-[222px]">
            <span className="border-2 border-[var(--px-ink)] bg-[var(--px-gold)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)] shadow-[2px_2px_0_var(--px-ink)]">
              {modal.speakerName}
            </span>
            <span className="border-2 border-[var(--px-ink)] bg-[var(--px-red-shad)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-gold-hi)]">
              {modal.event.badge}
            </span>
          </div>
          <div className="px-3 pt-5 pb-3 text-left sm:px-4">
            {modal.keterangan ? (
              <p
                data-ui="keterangan-npc"
                className="mb-0.5 text-xs leading-snug font-bold text-[var(--px-mint-hi)]"
              >
                {modal.keterangan}
              </p>
            ) : null}
            <h2 className="text-sm leading-snug font-bold text-[var(--px-gold-hi)] sm:text-base">
              {modal.event.title}
            </h2>
            {modal.visualSteps && modal.visualSteps.length > 0 ? (
              <div
                data-ui="cutscene-ikon-strip"
                className="mt-1.5 flex flex-wrap items-center gap-1.5"
              >
                {modal.visualSteps.map((step, idx) => (
                  <span key={`${step.icon}-${step.label}`} className="flex items-center gap-1">
                    {idx > 0 ? (
                      <PixelIcon name="arrow-right" size={16} />
                    ) : null}
                    <span className="inline-flex items-center gap-1.5 border-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)] px-2 py-1 text-xs font-bold text-[var(--px-paper)]">
                      <PixelIcon name={step.icon as PixelIconName} size={16} />
                      <span>{step.label}</span>
                    </span>
                  </span>
                ))}
              </div>
            ) : null}
            <p
              className="mt-1.5 min-h-[2.4em] text-sm leading-relaxed text-[var(--px-paper)] sm:text-sm"
              aria-label={fullText}
            >
              {fullText.slice(0, shown)}
              {done ? (
                <span
                  aria-hidden="true"
                  className={`ml-1 inline-block text-[var(--px-gold-hi)] ${reduceMotion ? "" : "px-blink-critical"}`}
                >
                  ▼
                </span>
              ) : null}
            </p>
            <p className="mt-1 text-right text-sm font-bold text-[var(--px-sterile-shad)]">
              {done ? dict.gameplay.eventChoiceHint : dict.tutorial.klikUntukLanjut}
            </p>
          </div>
        </div>
      </div>
    </m.div>
  );
}
