"use client";

import { useEffect, useState } from "react";
import { m } from "framer-motion";
import { GAME_TITLE } from "@/lib/config";
import { ROLE_IDS } from "@/lib/game/balance";
import { hasBrowserShortcutModifier } from "@/lib/game/input";
import { aturLewatiSemuaPengenalan, simpanStatusPengenalan } from "@/lib/game/pengenalan-cutscene";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks } from "@/lib/teks";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  type PixelIconName,
} from "./ui/PixelUI";

interface HowToPlayBookProps {
  onClose: () => void;
  onStartTutorial: () => void;
}

type TabRingkas = "unit" | "fitur" | "kontrol";

/**
 * Kartu Aksi Visual Ringkas (pengganti buku teks pasif 13 halaman):
 * Icon-first, 1–3 kata per label, tanpa paragraf dinding teks, plus pemicu ulang Cutscene Prolog.
 */
export function HowToPlayBook({ onClose, onStartTutorial }: HowToPlayBookProps) {
  const dict = ambilTeks();
  const [tab, setTab] = useState<TabRingkas>("unit");
  const [resetNotif, setResetNotif] = useState(false);
  const screen = useGameStore((s) => s.screen);
  const startShiftSession = useGameStore((s) => s.startShiftSession);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hasBrowserShortcutModifier(e)) return;
      if (e.code === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const aktifkanUlangCutscene = () => {
    simpanStatusPengenalan({ lewatiSemua: false, sudahDilihat: [] });
    aturLewatiSemuaPengenalan(false);
    setResetNotif(true);
    if (screen === "playing") {
      onClose();
      startShiftSession();
    }
  };

  return (
    <m.div
      key="how-to-play-cards"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={PIXEL_STEP_TRANSITION}
      data-ui-modal="true"
      data-ui="panduan-visual"
      className="px-safe-pad fixed inset-0 z-(--z-buku) flex items-center justify-center bg-[var(--px-ink)]/85 p-2 sm:p-3"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={dict.panduan.ariaBuku}
        onClick={(e) => e.stopPropagation()}
        className="px-panel-clinical flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden text-left text-[var(--px-ink)]"
      >
        {/* Header ringkas */}
        <div className="px-titlebar shrink-0">
          <div className="flex items-center gap-2 text-sm font-bold sm:text-base">
            <PixelIcon name="book" size={24} />
            <span>{dict.panduan.judulSampul} · {GAME_TITLE}</span>
          </div>
          <PixelButton
            variant="secondary"
            sfxCue="panel_close"
            aria-label={dict.panduan.tutup}
            onClick={onClose}
            className="min-h-11 min-w-11"
          >
            <PixelIcon name="close" size={16} />
          </PixelButton>
        </div>

        {/* Tab Icon-First */}
        <div className="flex flex-wrap gap-1.5 border-b-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] p-2">
          <PixelButton
            variant={tab === "unit" ? "primary" : "slate"}
            selected={tab === "unit"}
            onClick={() => setTab("unit")}
            className="min-h-11 flex-1 text-xs"
          >
            <PixelIcon name="rx" size={16} />
            <span>5 Tupoksi Unit</span>
          </PixelButton>
          <PixelButton
            variant={tab === "fitur" ? "primary" : "slate"}
            selected={tab === "fitur"}
            onClick={() => setTab("fitur")}
            className="min-h-11 flex-1 text-xs"
          >
            <PixelIcon name="phone" size={16} />
            <span>HP & Lab Racik</span>
          </PixelButton>
          <PixelButton
            variant={tab === "kontrol" ? "primary" : "slate"}
            selected={tab === "kontrol"}
            onClick={() => setTab("kontrol")}
            className="min-h-11 flex-1 text-xs"
          >
            <PixelIcon name="gear" size={16} />
            <span>Kontrol & Stat</span>
          </PixelButton>
        </div>

        {/* Isi kartu berbasis ikon tanpa paragraf panjang */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === "unit" ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {ROLE_IDS.map((role) => (
                <div
                  key={role}
                  className="px-inset flex flex-col gap-1.5 p-2.5 text-[var(--px-ink)]"
                >
                  <div className="text-xs font-bold text-[var(--px-slate-shad)]">
                    {dict.roles[role].name}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {dict.pengenalan.tupoksiUnit[role].map((step, i) => (
                      <span key={step.id} className="flex items-center gap-1">
                        {i > 0 ? <PixelIcon name="arrow-right" size={16} /> : null}
                        <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-paper)] px-1.5 py-0.5 text-xs font-bold">
                          <PixelIcon name={step.icon as PixelIconName} size={16} />
                          <span>{step.label}</span>
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {tab === "fitur" ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                {
                  title: "HP Buku Resep [B]",
                  steps: [
                    { icon: "phone" as const, label: "Buka HP" },
                    { icon: "book" as const, label: "Cari Resep" },
                    { icon: "check" as const, label: "Lihat Takaran" },
                  ],
                },
                {
                  title: "Lab Racik 4 Langkah",
                  steps: [
                    { icon: "box" as const, label: "1. Ambil" },
                    { icon: "pill" as const, label: "2. Takar" },
                    { icon: "rotate" as const, label: "3. Aduk" },
                    { icon: "star-full" as const, label: "4. Kemas" },
                  ],
                },
                {
                  title: "Keamanan Obat",
                  steps: [
                    { icon: "alert" as const, label: "Cek LASA" },
                    { icon: "cold" as const, label: "2–8°C Dingin" },
                    { icon: "clock" as const, label: "FEFO Valid" },
                  ],
                },
                {
                  title: "Pantri & Telepon",
                  steps: [
                    { icon: "coffee" as const, label: "Kopi +5m" },
                    { icon: "meal" as const, label: "Makan +15m" },
                    { icon: "phone" as const, label: "Angkat Cepat" },
                  ],
                },
              ].map((card) => (
                <div key={card.title} className="px-inset space-y-1.5 p-2.5">
                  <div className="text-xs font-bold text-[var(--px-slate-shad)]">
                    {card.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {card.steps.map((s) => (
                      <span
                        key={s.label}
                        className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-paper)] px-1.5 py-0.5 text-xs font-bold"
                      >
                        <PixelIcon name={s.icon} size={16} />
                        <span>{s.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {tab === "kontrol" ? (
            <div className="space-y-2">
              <div className="grid gap-1.5 sm:grid-cols-2">
                {dict.controlsSummary.rows.map((r) => (
                  <div
                    key={r.keys}
                    className="px-inset flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-sterile)] px-1.5 py-0.5 font-bold">
                      {r.keys}
                    </span>
                    <span className="font-bold text-[var(--px-ink-muted)]">
                      {r.action}
                    </span>
                  </div>
                ))}
              </div>
              <div className="px-inset flex flex-wrap items-center gap-2 p-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1 text-[var(--px-red-shad)]">
                  <PixelIcon name="alert" size={16} />
                  <span>Gagal Dini:</span>
                </span>
                <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-paper)] px-1.5 py-0.5">
                  <PixelIcon name="tenaga" size={16} /> Tenaga 0
                </span>
                <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-paper)] px-1.5 py-0.5">
                  <PixelIcon name="moral" size={16} /> Moral 0
                </span>
                <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-paper)] px-1.5 py-0.5">
                  <PixelIcon name="kacau" size={16} /> Kacau 100
                </span>
              </div>
            </div>
          ) : null}

          {resetNotif ? (
            <p className="mt-2 border-2 border-[var(--px-ink)] bg-[var(--px-mint)] px-2.5 py-1.5 text-xs font-bold text-[var(--px-ink)]">
              Cutscene pengenalan diaktifkan ulang untuk semua unit!
            </p>
          ) : null}
        </div>

        {/* Footer aksi */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] p-2.5">
          <PixelButton
            variant="secondary"
            sfxCue="confirm"
            onClick={aktifkanUlangCutscene}
            className="min-h-11 text-xs"
          >
            <PixelIcon name="rotate" size={16} />
            <span>Reset Cutscene Fitur</span>
          </PixelButton>
          <PixelButton
            variant="primary"
            sfxCue="confirm"
            onClick={onStartTutorial}
            className="min-h-11 text-xs"
          >
            <PixelIcon name="play" size={16} />
            <span>{dict.panduan.mulaiTutorial}</span>
          </PixelButton>
        </div>
      </div>
    </m.div>
  );
}
