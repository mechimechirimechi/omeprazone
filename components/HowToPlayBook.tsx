"use client";

import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { GAME_TITLE } from "@/lib/config";
import { getDrugById } from "@/lib/game/drugs";
import { hasBrowserShortcutModifier } from "@/lib/game/input";
import {
  CONTOH_LASA_PANDUAN,
  HALAMAN_PANDUAN,
  halamanPertamaBab,
  type KunciBabPanduan,
  URUTAN_BAB_PANDUAN,
} from "@/lib/game/panduan";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { CharacterSpritePreview } from "./CharacterSpritePreview";
import {
  DrugBoxSprite,
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
} from "./ui/PixelUI";

interface HowToPlayBookProps {
  onClose: () => void;
  onStartTutorial: () => void;
}

type FlipState = { dir: 1 | -1; from: number; to: number };

const SPREAD_QUERY = "(min-width: 900px) and (min-height: 500px)";
const FLIP_TRANSITION = { duration: 0.62, ease: [0.45, 0.05, 0.25, 1] as const };
const BAB_WARNA: Record<KunciBabPanduan, string> = {
  isi: "var(--px-gold)",
  dasar: "var(--px-mint)",
  kasir: "var(--px-blue-hi)",
  lanjutan: "var(--px-red)",
  tutorial: "var(--px-oak)",
};

function subscribeSpread(onChange: () => void): () => void {
  const mq = window.matchMedia(SPREAD_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function useSpreadLayout(): boolean {
  return useSyncExternalStore(
    subscribeSpread,
    () => window.matchMedia(SPREAD_QUERY).matches,
    () => true,
  );
}

const FOCUSABLE =
  'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Doc Don, apoteker senior pemandu tutorial (animasi idle milik pemilik). */
function GuideSprite() {
  return <CharacterSpritePreview spriteId="don" sizePx={96} />;
}

/** Strip 4 frame kilau bintang (`ui/hint-sparkle.png`, 64×16). */
function SparkleStrip() {
  return (
    <span
      aria-hidden="true"
      className="pixel-art inline-block shrink-0 border-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)]"
      style={{
        width: "128px",
        height: "32px",
        backgroundImage: 'url("/assets/ui/hint-sparkle.png")',
        backgroundRepeat: "no-repeat",
        backgroundSize: "128px 32px",
      }}
    />
  );
}

function stop(e: MouseEvent) {
  e.stopPropagation();
}

interface BookPageProps {
  index: number;
  side: "left" | "right" | "single";
  onJump: (index: number) => void;
  onStartTutorial: () => void;
}

function BookPage({ index, side, onJump, onStartTutorial }: BookPageProps) {
  const dict = ambilTeks();
  const p = dict.panduan;
  const halaman = HALAMAN_PANDUAN[index];

  if (!halaman) {
    return <div className={`px-book-page px-book-page-${side} h-full w-full`} />;
  }

  const teks = p.halaman[halaman.id];
  const baris: readonly { label: string; isi: string }[] = teks.baris;

  let body: ReactNode;
  if (halaman.jenis === "sampul") {
    body = (
      <>
        <div className="mb-4 border-b-4 border-double border-[var(--px-oak)] pb-4 text-center">
          <PixelIcon name="book" size={40} className="mx-auto mb-2 block" />
          <h2 className="text-3xl font-bold tracking-wide text-[var(--px-ink)]">
            {p.judulSampul}
          </h2>
          <div className="mt-1 text-base font-bold text-[var(--px-wood)]">
            {GAME_TITLE}
          </div>
        </div>
        <h3 className="mb-2 text-sm font-bold text-[var(--px-slate-shad)]">
          {p.daftarIsi}
        </h3>
        <ol className="space-y-1">
          {HALAMAN_PANDUAN.map((h, i) =>
            i === 0 ? null : (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onJump(i);
                  }}
                  className="flex w-full items-baseline gap-2 px-1 py-0.5 text-left text-xs font-bold text-[var(--px-ink-muted)] hover:bg-[var(--px-gold-hi)]/40 focus-visible:bg-[var(--px-gold-hi)]/40 focus-visible:outline-2 focus-visible:outline-[var(--px-gold)]"
                >
                  <PixelIcon name={h.ikon} size={16} />
                  <span className="flex-1">{p.halaman[h.id].judul}</span>
                  <span className="font-pixel-num text-[var(--px-wood)]">{i + 1}</span>
                </button>
              </li>
            ),
          )}
        </ol>
      </>
    );
  } else {
    body = (
      <>
        <div className="mb-2 flex items-center gap-2 border-b-2 border-[var(--px-sterile-shad)] pb-1.5">
          <PixelIcon name={halaman.ikon} size={24} />
          <h2 className="text-lg leading-tight font-bold text-[var(--px-ink)]">
            {teks.judul}
          </h2>
        </div>

        {halaman.ilustrasi === "karakter" ? (
          <div className="float-right ml-2">
            <CharacterSpritePreview spriteId="susi" sizePx={72} />
          </div>
        ) : null}

        {teks.pembuka ? (
          <p className="mb-2 text-sm leading-relaxed text-[var(--px-ink-muted)]">
            {teks.pembuka}
          </p>
        ) : null}

        {halaman.ilustrasi === "kilau" ? (
          <div className="mb-2 flex items-center gap-2">
            <SparkleStrip />
            <span className="border-2 border-[var(--px-ink)] bg-[var(--px-ink)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-gold-hi)] outline-2 outline-[var(--px-gold)]">
              {dict.hud.interactKeyBadge}
            </span>
          </div>
        ) : null}

        {baris.length > 0 ? (
          <ul className="clear-both space-y-1.5">
            {baris.map((row, i) => {
              const lasaPair =
                halaman.ilustrasi === "lasa" ? CONTOH_LASA_PANDUAN[i] : null;
              const ikon = halaman.ikonBaris?.[i];
              return (
                <li
                  key={row.label}
                  className="flex items-start gap-2 border-b border-[var(--px-sterile-shad)]/80 pb-1.5 last:border-b-0"
                >
                  {lasaPair ? (
                    <span className="flex shrink-0 gap-0.5">
                      <DrugBoxSprite
                        colorIndex={getDrugById(lasaPair[0])?.boxColorIndex ?? 0}
                        size={24}
                      />
                      <DrugBoxSprite
                        colorIndex={getDrugById(lasaPair[1])?.boxColorIndex ?? 1}
                        size={24}
                      />
                    </span>
                  ) : ikon ? (
                    <PixelIcon name={ikon} size={20} />
                  ) : null}
                  <span className="min-w-0 flex-1 text-xs leading-snug">
                    <span className="font-pixel-num mr-1 inline-block border border-[var(--px-ink)] bg-[var(--px-sterile)] px-1 text-xs font-bold text-[var(--px-ink)]">
                      {row.label}
                    </span>
                    <span className="text-[var(--px-ink-muted)]">{row.isi}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}

        {teks.penutup ? (
          <p className="mt-2 border-l-4 border-[var(--px-gold)] bg-[var(--px-gold-hi)]/25 px-2 py-1 text-sm leading-relaxed font-bold text-[var(--px-slate-shad)]">
            {teks.penutup}
          </p>
        ) : null}

        {halaman.jenis === "akhir" ? (
          <div className="mt-4 flex flex-col items-center gap-3">
            <GuideSprite />
            <PixelButton
              variant="primary"
              sfxCue="confirm"
              onClick={(e) => {
                e.stopPropagation();
                onStartTutorial();
              }}
              className="text-sm"
            >
              <PixelIcon name="play" size={20} />
              <span>{p.mulaiTutorial}</span>
            </PixelButton>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div className={`px-book-page px-book-page-${side} relative h-full w-full`}>
      <div className="h-full overflow-y-auto px-4 pt-4 pb-7 sm:px-5">{body}</div>
      <span className="font-pixel-num pointer-events-none absolute bottom-1.5 left-0 w-full text-center text-xs font-bold text-[var(--px-steel)]">
        {index + 1}
      </span>
      <span
        aria-hidden="true"
        className={side === "left" ? "px-book-curl-left" : "px-book-curl"}
      />
    </div>
  );
}

export function HowToPlayBook({ onClose, onStartTutorial }: HowToPlayBookProps) {
  const dict = ambilTeks();
  const p = dict.panduan;
  const spread = useSpreadLayout();
  const reduceMotion = useReducedMotion() ?? false;
  const perView = spread ? 2 : 1;
  const total = HALAMAN_PANDUAN.length;

  const [rawPos, setRawPos] = useState(0);
  const [flip, setFlip] = useState<FlipState | null>(null);
  const pos = spread ? rawPos - (rawPos % 2) : rawPos;

  const dialogRef = useRef<HTMLDivElement | null>(null);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (flip) return;
      const to = pos + dir * perView;
      if (to < 0 || to >= total) return;
      if (reduceMotion) {
        setRawPos(to);
        return;
      }
      setFlip({ dir, from: pos, to });
    },
    [flip, pos, perView, total, reduceMotion],
  );

  const jump = useCallback(
    (index: number) => {
      if (flip) return;
      setRawPos(Math.max(0, Math.min(total - 1, index)));
    },
    [flip, total],
  );

  const finishFlip = useCallback(() => {
    if (!flip) return;
    setRawPos(flip.to);
    setFlip(null);
  }, [flip]);

  // Fokus masuk ke buku saat dibuka & kembali ke elemen sebelumnya saat ditutup
  useEffect(() => {
    const previous =
      typeof document !== "undefined"
        ? (document.activeElement as HTMLElement | null)
        : null;
    dialogRef.current?.focus();
    return () => {
      previous?.focus?.();
    };
  }, []);

  // Keyboard: ←/→ atau A/D membalik halaman, Esc menutup, Tab terkunci di dalam buku
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hasBrowserShortcutModifier(e)) return;
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        if (!e.repeat) go(1);
        return;
      }
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        if (!e.repeat) go(-1);
        return;
      }
      if (e.code === "Escape") {
        onClose();
        return;
      }
      if (e.code === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(FOCUSABLE),
        ).filter((el) => el.offsetParent !== null);
        if (items.length === 0) {
          e.preventDefault();
          root.focus();
          return;
        }
        const first = items[0]!;
        const last = items[items.length - 1]!;
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === root)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        } else if (!root.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const renderPage = (index: number, side: BookPageProps["side"]) => (
    <BookPage
      index={index}
      side={side}
      onJump={jump}
      onStartTutorial={onStartTutorial}
    />
  );

  const shownPos = flip ? flip.to : pos;
  const pageLabel = spread
    ? shownPos + 1 < total
      ? `${shownPos + 1}–${shownPos + 2}`
      : `${shownPos + 1}`
    : `${shownPos + 1}`;
  const activeBab = HALAMAN_PANDUAN[shownPos]?.bab ?? "isi";

  // ---- Isi buku (hanya halaman tampil + lembar yang sedang dibalik) ----
  let pagesContent: ReactNode;
  if (spread) {
    let leftIdx = pos;
    let rightIdx = pos + 1;
    let leaf: ReactNode = null;
    if (flip) {
      if (flip.dir === 1) {
        leftIdx = flip.from;
        rightIdx = flip.from + 3;
        leaf = (
          <m.div
            key={`leaf-${flip.from}-f`}
            className="absolute top-0 left-1/2 h-full w-1/2"
            style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: -180 }}
            transition={FLIP_TRANSITION}
            onAnimationComplete={finishFlip}
          >
            <div className="px-book-face absolute inset-0">
              {renderPage(flip.from + 1, "right")}
            </div>
            <div className="px-book-face px-book-face-back absolute inset-0">
              {renderPage(flip.from + 2, "left")}
            </div>
          </m.div>
        );
      } else {
        leftIdx = flip.from - 2;
        rightIdx = flip.from + 1;
        leaf = (
          <m.div
            key={`leaf-${flip.from}-b`}
            className="absolute top-0 left-0 h-full w-1/2"
            style={{ transformOrigin: "right center", transformStyle: "preserve-3d" }}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: 180 }}
            transition={FLIP_TRANSITION}
            onAnimationComplete={finishFlip}
          >
            <div className="px-book-face absolute inset-0">
              {renderPage(flip.from, "left")}
            </div>
            <div className="px-book-face px-book-face-back absolute inset-0">
              {renderPage(flip.from - 1, "right")}
            </div>
          </m.div>
        );
      }
    }

    const staticSpread = (
      <div className="absolute inset-0 flex">
        <div
          className="h-full w-1/2 cursor-pointer"
          onClick={() => go(-1)}
          aria-hidden={flip ? true : undefined}
        >
          {renderPage(leftIdx, "left")}
        </div>
        <div
          className="h-full w-1/2 cursor-pointer"
          onClick={() => go(1)}
          aria-hidden={flip ? true : undefined}
        >
          {renderPage(rightIdx, "right")}
        </div>
      </div>
    );

    pagesContent = reduceMotion ? (
      <AnimatePresence initial={false}>
        <m.div
          key={`spread-${pos}`}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {staticSpread}
        </m.div>
      </AnimatePresence>
    ) : (
      <>
        {staticSpread}
        {leaf}
        <div className="px-book-spine pointer-events-none absolute top-0 left-1/2 h-full" />
      </>
    );
  } else {
    let staticIdx = pos;
    let leaf: ReactNode = null;
    if (flip) {
      staticIdx = flip.dir === 1 ? flip.from + 1 : flip.from;
      const leafIdx = flip.dir === 1 ? flip.from : flip.from - 1;
      leaf = (
        <m.div
          key={`leaf-single-${flip.from}-${flip.dir}`}
          className="absolute inset-0"
          style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }}
          initial={{ rotateY: flip.dir === 1 ? 0 : -180 }}
          animate={{ rotateY: flip.dir === 1 ? -180 : 0 }}
          transition={FLIP_TRANSITION}
          onAnimationComplete={finishFlip}
        >
          <div className="px-book-face absolute inset-0">
            {renderPage(leafIdx, "single")}
          </div>
          <div className="px-book-face px-book-face-back px-book-page absolute inset-0" />
        </m.div>
      );
    }

    const staticSingle = (
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          go(e.clientX - rect.left < rect.width * 0.35 ? -1 : 1);
        }}
      >
        {renderPage(staticIdx, "single")}
      </div>
    );

    pagesContent = reduceMotion ? (
      <AnimatePresence initial={false}>
        <m.div
          key={`single-${pos}`}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {staticSingle}
        </m.div>
      </AnimatePresence>
    ) : (
      <>
        {staticSingle}
        {leaf}
      </>
    );
  }

  return (
    <m.div
      key="how-to-play-book"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={PIXEL_STEP_TRANSITION}
      data-ui-modal="true"
          className="px-safe-pad fixed inset-0 z-(--z-buku) flex items-center justify-center bg-[var(--px-ink)]/85 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={p.ariaBuku}
        tabIndex={-1}
        onClick={stop}
        className="relative flex w-full max-w-[1000px] flex-col items-stretch gap-2 outline-none"
      >
        {/* Penanda bab (bookmark) di sisi atas buku */}
        <nav
          aria-label={p.penandaBab}
          className="flex items-end justify-between gap-2 px-3"
        >
          <div className="flex flex-wrap items-end gap-1">
            {URUTAN_BAB_PANDUAN.map((bab) => {
              const active = bab === activeBab;
              return (
                <button
                  key={bab}
                  type="button"
                  onClick={() => jump(halamanPertamaBab(bab))}
                  aria-current={active ? "page" : undefined}
                  className={`border-2 border-b-0 border-[var(--px-ink)] px-2 text-xs font-bold text-[var(--px-ink)] transition-[padding] focus-visible:outline-2 focus-visible:outline-[var(--px-gold-hi)] ${
                    active ? "pt-2 pb-1.5" : "pt-1 pb-0.5 opacity-85 hover:pt-1.5"
                  }`}
                  style={{ backgroundColor: BAB_WARNA[bab] }}
                >
                  {p.bab[bab]}
                </button>
              );
            })}
          </div>
          <PixelButton
            variant="slate"
            sfxCue="panel_close"
            aria-label={p.tutup}
            onClick={onClose}
            className="px-1"
          >
            <PixelIcon name="close" size={16} />
          </PixelButton>
        </nav>

        {/* Buku: sampul kayu, tumpukan kertas, punggung di tengah */}
        <div
          className="px-book-cover relative mx-auto w-full"
          style={{
            height: spread
              ? "min(calc(100dvh - 10rem), 620px)"
              : "min(calc(100dvh - 7.5rem), 680px)",
            maxWidth: spread ? "1000px" : "560px",
          }}
        >
          <div
            className="relative h-full w-full"
            style={{ perspective: "2000px" }}
          >
            {pagesContent}
          </div>
        </div>

        {/* Navigasi bawah */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <PixelButton
            variant="secondary"
            sfxCue="click"
            disabled={pos <= 0 || flip !== null}
            onClick={() => go(-1)}
            className="text-xs"
          >
            <PixelIcon name="arrow-left" size={16} />
            <span>{p.sebelumnya}</span>
          </PixelButton>

          <div className="flex flex-col items-center text-center">
            <span
              aria-live="polite"
              className="font-pixel-num border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]"
            >
              {formatTeks(p.halamanDari, { n: pageLabel, total })}
            </span>
            <span className="mt-0.5 hidden text-xs font-bold text-[var(--px-sterile-shad)] md:block">
              {p.petunjukBalik}
            </span>
          </div>

          <PixelButton
            variant="primary"
            sfxCue="click"
            disabled={pos + perView >= total || flip !== null}
            onClick={() => go(1)}
            className="text-xs"
          >
            <span>{p.selanjutnya}</span>
            <PixelIcon name="arrow-right" size={16} />
          </PixelButton>
        </div>
      </div>
    </m.div>
  );
}
