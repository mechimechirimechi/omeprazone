"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import type { TutorialHudView } from "@/lib/game/tutorial";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { TalkingBust } from "./TalkingBust";
import { PIXEL_STEP_TRANSITION, PixelButton, PixelIcon } from "./ui/PixelUI";

interface TutorialPanelProps {
  view: TutorialHudView;
  /** Dialog disembunyikan saat modal gameplay terbuka (teks langkah tampil di strip modal). */
  modalOpen: boolean;
  onLanjut: () => void;
  onUlangi: () => void;
  onLewati: () => void;
}

const TYPE_CHARS_PER_TICK = 2;
const TYPE_TICK_MS = 16;

/**
 * Dialog tutorial bergaya cutscene visual novel: Doc Don tampil besar di kiri bawah dengan
 * kotak dialog bertuliskan teks mengetik. Langkah aksi dapat ditutup ("Mengerti") menjadi
 * pita tujuan kecil sehingga permainan tetap lapang.
 */
export function TutorialPanel({
  view,
  modalOpen,
  onLanjut,
  onUlangi,
  onLewati,
}: TutorialPanelProps) {
  const dict = ambilTeks();
  const t = dict.tutorial;
  const reduceMotion = useReducedMotion() ?? false;
  const petunjukKey = `${view.langkahId}:${view.versiPetunjuk}`;
  const [hiddenKey, setHiddenKey] = useState<string | null>(null);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [typing, setTyping] = useState<{ key: string; chars: number }>({
    key: "",
    chars: 0,
  });
  const hidden = hiddenKey === petunjukKey;
  const fullText = view.isi;
  const shownChars = reduceMotion
    ? fullText.length
    : typing.key === petunjukKey
      ? Math.min(fullText.length, typing.chars)
      : 0;
  const typingDone = shownChars >= fullText.length;
  const dialogVisible = !hidden && !modalOpen;

  const langkahLabel = formatTeks(t.langkahLabel, {
    n: view.bagian,
    total: view.totalBagian,
  });

  // Efek mengetik (animasi UI, bukan state per frame game)
  useEffect(() => {
    if (reduceMotion || !dialogVisible) return;
    const id = window.setInterval(() => {
      setTyping((prev) => {
        const base = prev.key === petunjukKey ? prev.chars : 0;
        if (base >= fullText.length) return prev;
        return { key: petunjukKey, chars: base + TYPE_CHARS_PER_TICK };
      });
    }, TYPE_TICK_MS);
    return () => window.clearInterval(id);
  }, [petunjukKey, fullText.length, reduceMotion, dialogVisible]);

  const finishTyping = () =>
    setTyping({ key: petunjukKey, chars: fullText.length });

  const advance = () => {
    if (!typingDone) {
      finishTyping();
      return;
    }
    if (view.butuhKlikLanjut) {
      onLanjut();
    } else {
      setHiddenKey(petunjukKey);
    }
  };

  // Enter/Spasi: selesaikan ketikan dulu; pada langkah aksi, tutup dialog (Mengerti).
  // Capture phase agar berjalan sebelum pusat input engine.
  useEffect(() => {
    if (!dialogVisible || confirmSkip) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code !== "Enter" && e.code !== "NumpadEnter" && e.code !== "Space") {
        return;
      }
      if (document.activeElement?.tagName === "BUTTON") return;
      if (!typingDone) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setTyping({ key: petunjukKey, chars: fullText.length });
        return;
      }
      if (!view.butuhKlikLanjut) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setHiddenKey(petunjukKey);
      }
      // Langkah klik-lanjut: biarkan engine yang memajukan langkah
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [
    dialogVisible,
    confirmSkip,
    typingDone,
    view.butuhKlikLanjut,
    petunjukKey,
    fullText.length,
  ]);

  if (modalOpen && !confirmSkip) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-(--z-tutorial) flex justify-center px-2 pb-2">
      <AnimatePresence mode="wait">
        {confirmSkip ? (
          <m.div
            key="skip-confirm"
            role="alertdialog"
            aria-modal="false"
            aria-label={t.konfirmasiLewatiJudul}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={PIXEL_STEP_TRANSITION}
            className="px-panel-alert pointer-events-auto w-full max-w-md p-2.5 text-left text-[var(--px-ink)]"
          >
            <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-[var(--px-red-shad)]">
              <PixelIcon name="alert" size={20} />
              <span>{t.konfirmasiLewatiJudul}</span>
            </div>
            <p className="mb-2 text-sm leading-relaxed">{t.konfirmasiLewatiIsi}</p>
            <div className="flex flex-wrap justify-end gap-1.5">
              <PixelButton
                variant="secondary"
                sfxCue="cancel"
                onClick={() => setConfirmSkip(false)}
                className="text-xs"
                autoFocus
              >
                <span>{t.konfirmasiLewatiBatal}</span>
              </PixelButton>
              <PixelButton
                variant="danger"
                sfxCue="confirm"
                onClick={() => {
                  setConfirmSkip(false);
                  onLewati();
                }}
                className="text-xs"
              >
                <span>{t.konfirmasiLewatiYa}</span>
              </PixelButton>
            </div>
          </m.div>
        ) : hidden ? (
          /* Pita tujuan ringkas: permainan tetap lapang, petunjuk selalu bisa dibuka lagi */
          <m.div
            key={`goal-${petunjukKey}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={PIXEL_STEP_TRANSITION}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex max-w-2xl items-center gap-2 border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)]/95 py-1 pr-1 pl-1 text-left shadow-[3px_3px_0_var(--px-ink)]"
          >
            <TalkingBust
              id="don"
              size={32}
              talking={false}
              className="border-2 border-[var(--px-ink)] bg-[var(--px-mint)]"
            />
            <span className="font-pixel-num shrink-0 border border-[var(--px-ink)] bg-[var(--px-gold)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-ink)]">
              {langkahLabel}
            </span>
            <span className="min-w-0 text-xs leading-snug font-bold text-[var(--px-paper)]">
              {view.tujuan || view.judul}
            </span>
            <PixelButton
              variant="slate"
              sfxCue="panel_open"
              onClick={onUlangi}
              aria-label={t.tombolUlangi}
              className="shrink-0 text-xs"
            >
              <PixelIcon name="book" size={16} />
              <span className="hidden sm:inline">{t.tombolPetunjuk}</span>
            </PixelButton>
          </m.div>
        ) : (
          /* Cutscene dialog visual novel */
          <m.section
            key={petunjukKey}
            role="dialog"
            aria-modal="false"
            aria-label={`${t.hudLabel} · ${langkahLabel} · ${view.judul}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.22 }}
            className="pointer-events-auto relative w-full max-w-[980px]"
          >
            {/* Doc Don setengah badan di kiri; mulut bergerak selama teks diketik */}
            <m.div
              aria-hidden="true"
              initial={reduceMotion ? false : { x: -40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.28 }}
              className="pointer-events-none absolute bottom-1 left-1 z-10 hidden sm:block"
            >
              <TalkingBust
                id="don"
                size={150}
                talking={!typingDone}
                className="drop-shadow-[4px_0_0_var(--px-ink)]"
              />
            </m.div>

            <div
              onClick={advance}
              className="relative cursor-pointer border-4 border-[var(--px-ink)] bg-[var(--px-ink-dark)]/95 shadow-[0_0_0_2px_var(--px-gold),6px_6px_0_var(--px-ink)] sm:pl-[150px]"
            >
              {/* Papan nama */}
              <div className="absolute -top-4 left-3 flex items-center gap-1.5 sm:left-[158px]">
                <span className="border-2 border-[var(--px-ink)] bg-[var(--px-gold)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)] shadow-[2px_2px_0_var(--px-ink)]">
                  {t.pemanduNama}
                </span>
                <span className="font-pixel-num border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                  {langkahLabel}
                </span>
              </div>

              <div className="px-3 pt-5 pb-2 text-left sm:px-4">
                <h2 className="text-sm leading-snug font-bold text-[var(--px-gold-hi)] sm:text-base">
                  {view.judul}
                </h2>
                <p
                  className="mt-1 min-h-[3.2em] text-sm leading-relaxed text-[var(--px-paper)] sm:text-sm"
                  aria-label={fullText}
                >
                  {fullText.slice(0, shownChars)}
                  {typingDone ? (
                    <span
                      aria-hidden="true"
                      className={`ml-1 inline-block text-[var(--px-gold-hi)] ${reduceMotion ? "" : "px-blink-critical"}`}
                    >
                      ▼
                    </span>
                  ) : null}
                </p>

                {view.catatan ? (
                  <p className="mt-1.5 border-2 border-[var(--px-ink)] bg-[var(--px-red-tint)] px-2 py-1 text-sm leading-relaxed font-bold text-[var(--px-red-shad)]">
                    {view.catatan}
                  </p>
                ) : null}

                <div
                  className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--px-slate)] pt-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-wrap items-center gap-1">
                    {view.butuhKlikLanjut ? (
                      <PixelButton
                        variant="slate"
                        sfxCue="panel_close"
                        onClick={() => setHiddenKey(petunjukKey)}
                        className="text-xs"
                      >
                        <span>{t.tombolSembunyikan}</span>
                      </PixelButton>
                    ) : null}
                    <PixelButton
                      variant="slate"
                      sfxCue="click"
                      onClick={() => setConfirmSkip(true)}
                      className="text-xs"
                    >
                      <span>{t.tombolLewati}</span>
                    </PixelButton>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="hidden text-xs font-bold text-[var(--px-sterile-shad)] sm:inline">
                      {t.klikUntukLanjut}
                    </span>
                    <PixelButton
                      variant="primary"
                      sfxCue="confirm"
                      onClick={(e) => {
                        // Lepas fokus agar Enter/Spasi berikutnya ditangani pusat input engine
                        e.currentTarget.blur();
                        advance();
                      }}
                      className="text-xs"
                    >
                      <span>
                        {view.butuhKlikLanjut ? view.labelTombol : t.tombolMengerti}
                      </span>
                      <PixelIcon name="arrow-right" size={16} />
                    </PixelButton>
                  </div>
                </div>
              </div>
            </div>
          </m.section>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Kelas cincin sorot UI (HUD/panel) untuk langkah tutorial. */
export function tutorialSorotClass(
  view: TutorialHudView | null | undefined,
  id: string,
): string {
  return view?.sorot.includes(id) ? "px-tutorial-sorot" : "";
}
