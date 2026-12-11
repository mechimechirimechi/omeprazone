"use client";

import { type MutableRefObject, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ActiveGameplayModal } from "@/lib/game/gameplay-types";
import type { TutorialHudView } from "@/lib/game/tutorial";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { TalkingBust } from "./TalkingBust";
import { PixelButton, PixelSegmentedBar } from "./ui/PixelUI";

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
  const urgent = modal.remainingSeconds <= 5;

  return (
    <motion.div
      key="event-cutscene"
      role="dialog"
      aria-modal="true"
      aria-label={`${modal.speakerName}: ${modal.event.title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      className="fixed inset-0 z-30 overflow-hidden bg-[#121526]/55"
    >
      {/* Letterbox sinematik */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? false : { y: "-100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.22 }}
        className="absolute inset-x-0 top-0 h-[7vh] bg-[#0B0D18]"
      />
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? false : { y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.22 }}
        className="absolute inset-x-0 bottom-0 h-[7vh] bg-[#0B0D18]"
      />

      {/* Batas waktu keputusan & catatan tutorial di pita atas */}
      <div className="absolute inset-x-0 top-0 flex h-[7vh] items-center justify-between gap-3 px-4">
        <span className="truncate text-xs font-bold text-[#F4C76B]">
          {tutorial
            ? `${formatTeks(dict.tutorial.langkahLabel, { n: tutorial.bagian, total: tutorial.totalBagian })} · ${tutorial.judul}`
            : modal.event.badge}
        </span>
        <div className="flex w-56 shrink-0 items-center gap-2">
          <span
            className={`font-pixel-num shrink-0 text-xs font-bold ${urgent ? "text-[#DF5952]" : "text-[#F2F4F7]"}`}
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
              fillHex="#C83E37"
              hiHex="#DF5952"
              critical={urgent}
              heightPx={6}
            />
          </div>
        </div>
      </div>

      <div className="absolute inset-x-2 bottom-[calc(7vh+8px)] mx-auto max-w-[1000px]">
        {/* Pembicara setengah badan */}
        <motion.div
          initial={reduceMotion ? false : { x: -60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.26 }}
          className="pointer-events-none absolute bottom-1 left-2 z-10"
        >
          <TalkingBust
            id={modal.speakerId}
            size={200}
            talking={!done}
            className="hidden drop-shadow-[4px_0_0_#121526] sm:inline-block"
          />
          <TalkingBust
            id={modal.speakerId}
            size={120}
            talking={!done}
            className="sm:hidden"
          />
        </motion.div>

        {/* Pilihan muncul setelah kalimat selesai */}
        {done ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute right-2 bottom-[calc(100%+10px)] z-20 flex w-[min(600px,calc(100%-140px))] flex-col gap-1.5 sm:w-[min(600px,calc(100%-230px))]"
          >
            {modal.event.choices.map((ch, idx) => (
              <PixelButton
                key={ch.id}
                variant="secondary"
                selected={highlightedIdx === idx}
                sfxCue="confirm"
                align="left"
                onClick={() => onChoose(ch.id)}
                className="w-full text-xs sm:text-sm"
              >
                <span className="font-pixel-num shrink-0 border border-[#121526] bg-[#325D79] px-1.5 py-0.5 text-xs font-bold text-[#F2F4F7]">
                  {idx + 1}
                </span>
                <span className="leading-snug">{ch.label}</span>
              </PixelButton>
            ))}
          </motion.div>
        ) : null}

        {/* Kotak dialog */}
        <div
          onClick={finish}
          className="relative cursor-pointer border-4 border-[#121526] bg-[#1D2236]/95 shadow-[0_0_0_2px_#E4B03E,6px_6px_0_#121526] pl-[128px] sm:pl-[214px]"
        >
          <div className="absolute -top-4 left-[136px] flex items-center gap-1.5 sm:left-[222px]">
            <span className="border-2 border-[#121526] bg-[#E4B03E] px-2 py-0.5 text-xs font-bold text-[#121526] shadow-[2px_2px_0_#121526]">
              {modal.speakerName}
            </span>
            <span className="border-2 border-[#121526] bg-[#962823] px-1.5 py-0.5 text-[10px] font-bold text-[#F4C76B]">
              {modal.event.badge}
            </span>
          </div>
          <div className="px-3 pt-5 pb-3 text-left sm:px-4">
            <h2 className="text-sm leading-snug font-bold text-[#F4C76B] sm:text-base">
              {modal.event.title}
            </h2>
            <p
              className="mt-1 min-h-[3.2em] text-xs leading-relaxed text-[#F2F4F7] sm:text-sm"
              aria-label={fullText}
            >
              {fullText.slice(0, shown)}
              {done ? (
                <span
                  aria-hidden="true"
                  className={`ml-1 inline-block text-[#F4C76B] ${reduceMotion ? "" : "px-blink-critical"}`}
                >
                  ▼
                </span>
              ) : null}
            </p>
            <p className="mt-1 text-right text-[10px] font-bold text-[#C3CCD6]">
              {done ? dict.gameplay.eventChoiceHint : dict.tutorial.klikUntukLanjut}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
