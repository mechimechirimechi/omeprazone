"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import type { GameplayModalAction } from "@/lib/game/gameplay-types";
import { hasBrowserShortcutModifier, isEditableElementFocused } from "@/lib/game/input";
import { CUTSCENE_PER_UNIT } from "@/lib/game/pengenalan-cutscene";
import {
  type BahanId,
   type BentukSediaan,
  namaBahan,
  RESEP,
  type Resep,
  WADAH_BENTUK,
  type WadahSediaan,
} from "@/lib/game/recipes";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks } from "@/lib/teks";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  type PixelIconName,
} from "./ui/PixelUI";

type FilterBentuk = "semua" | "cair" | "salep" | "serbuk";
type TabHp = "resep" | "tupoksi";

export function ikonBahanKimia(id: BahanId): PixelIconName {
  if (
    id === "purified_water" ||
    id === "glycerin" ||
    id === "propylene_glycol" ||
    id === "liquid_paraffin"
  ) {
    return "cold";
  }
  if (
    id === "white_soft_paraffin" ||
    id === "emulsifying_ointment" ||
    id === "emulsifying_wax"
  ) {
    return "box";
  }
  return "pill";
}

export function ikonBentukSediaan(bentuk: BentukSediaan): PixelIconName {
  if (bentuk === "syrup" || bentuk === "solution" || bentuk === "lotion") {
    return "cold";
  }
  if (bentuk === "ointment" || bentuk === "cream") {
    return "box";
  }
  return "rx";
}

export function ikonWadahSediaan(wadah: WadahSediaan): PixelIconName {
  if (wadah === "botol") return "cold";
  if (wadah === "pot") return "box";
  return "rx";
}

function cocokFilter(resep: Resep, filter: FilterBentuk): boolean {
  if (filter === "semua") return true;
  if (filter === "cair") {
    return (
      resep.bentuk === "syrup" ||
      resep.bentuk === "solution" ||
      resep.bentuk === "lotion"
    );
  }
  if (filter === "salep") {
    return resep.bentuk === "ointment" || resep.bentuk === "cream";
  }
  return resep.bentuk === "powder";
}

interface HpModalProps {
  open: boolean;
  onClose: () => void;
  onModalAction: (action: GameplayModalAction) => void;
  /** Resep aktif dari Lab Racik (bila HP dibuka di atas layar Lab Racik). */
  labResepOverride?: { resepId: string; kali: number } | null;
}

/**
 * SusiPhone (HP In-Game Karakter):
 * - Aplikasi 1: Buku Resep (Perpustakaan Online) — ringkas, berbasis ikon bahan & hasil obat,
 *   lengkap dengan pencarian instan, filter bentuk sediaan, & pin otomatis resep tugas aktif.
 * - Aplikasi 2: Daftar Tupoksi Unit & Putar Ulang Event Cutscene fitur.
 * Bisa dibuka kapan saja selama bermain (termasuk di atas layar Lab Racik).
 */
export function HpModal({
  open,
  onClose,
  onModalAction,
  labResepOverride = null,
}: HpModalProps) {
  const dict = ambilTeks();
  const h = dict.hp;
  const tLab = dict.lab;
  const selectedRole = useGameStore((s) => s.selectedRole);
  const hud = useGameStore((s) => s.hud);

  const [tab, setTab] = useState<TabHp>("resep");
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<FilterBentuk>("semua");

  const tugasRacik = labResepOverride ?? hud.resepAktifRacik ?? null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (hasBrowserShortcutModifier(e)) return;
      if (e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.code === "KeyB" && !isEditableElementFocused(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  const daftarResep = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const tersaring = RESEP.filter((r) => {
      if (!cocokFilter(r, filter)) return false;
      if (!q) return true;
      if (r.nama.toLowerCase().includes(q)) return true;
      if (tLab.bentuk[r.bentuk].toLowerCase().includes(q)) return true;
      return r.bahan.some((b) => namaBahan(b.id).toLowerCase().includes(q));
    });
    if (!tugasRacik) return tersaring;
    return [...tersaring].sort((a, b) => {
      const aPin = a.id === tugasRacik.resepId ? -1 : 0;
      const bPin = b.id === tugasRacik.resepId ? -1 : 0;
      return aPin - bPin;
    });
  }, [cari, filter, tLab.bentuk, tugasRacik]);

  const cutscenesUnit = CUTSCENE_PER_UNIT[selectedRole] ?? [];
  const tupoksiList = hud.tupoksi ?? [];
  const panduanHidup = hud.panduanOtomatisAktif ?? true;

  return (
    <AnimatePresence>
      {open ? (
        <m.div
          key="hp-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={PIXEL_STEP_TRANSITION}
          data-ui-modal="true"
          data-ui="hp-modal"
          className="px-safe-pad fixed inset-0 z-(--z-buku) flex items-center justify-center bg-[var(--px-ink)]/80 p-2 sm:p-3"
          onClick={onClose}
        >
          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={h.judulHp}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={PIXEL_STEP_TRANSITION}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden border-4 border-[var(--px-ink)] bg-[#1A2234] text-left text-[var(--px-paper)] shadow-[0_0_0_2px_var(--px-mint),8px_8px_0_var(--px-ink)]"
          >
            {/* Bezel Atas HP */}
            <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[#0F1422] px-3 py-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <PixelIcon name="phone" size={20} />
                <span className="truncate text-sm font-bold text-[var(--px-mint-hi)]">
                  {h.judulHp}
                </span>
                <span className="border border-[var(--px-ink)] bg-[var(--px-mint)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                  {h.sinyal}
                </span>
              </div>
              <PixelButton
                variant="slate"
                sfxCue="panel_close"
                aria-label={h.tutupAria}
                data-ui="tombol-tutup-hp"
                onClick={onClose}
                className="min-h-11 min-w-11"
              >
                <PixelIcon name="close" size={16} />
              </PixelButton>
            </div>

            {/* Menu Aplikasi HP: Buku Resep Online vs Tupoksi */}
            <div className="grid grid-cols-2 gap-1.5 border-b-2 border-[var(--px-ink)] bg-[#141B2B] p-2">
              <PixelButton
                variant={tab === "resep" ? "primary" : "slate"}
                selected={tab === "resep"}
                data-ui="hp-tab-resep"
                onClick={() => setTab("resep")}
                className="min-h-11 text-xs"
              >
                <PixelIcon name="book" size={16} />
                <span>{h.tabResep}</span>
              </PixelButton>
              <PixelButton
                variant={tab === "tupoksi" ? "primary" : "slate"}
                selected={tab === "tupoksi"}
                data-ui="hp-tab-tupoksi"
                onClick={() => setTab("tupoksi")}
                className="min-h-11 text-xs"
              >
                <PixelIcon name="rx" size={16} />
                <span>{h.tabTupoksi}</span>
              </PixelButton>
            </div>

            {tab === "resep" ? (
              <>
                {/* Bilah Cari & Filter Bentuk Icon-First */}
                <div className="space-y-1.5 border-b-2 border-[var(--px-ink)] bg-[#1F2940] p-2">
                  <input
                    type="search"
                    value={cari}
                    onChange={(e) => setCari(e.currentTarget.value)}
                    placeholder={h.cariPlaceholder}
                    aria-label={h.cariPlaceholder}
                    data-ui="hp-cari-resep"
                    className="min-h-11 w-full border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-2.5 py-1.5 text-xs font-bold text-[var(--px-ink)] placeholder:text-[var(--px-ink-muted)]"
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ["semua", "star-full", h.filterSemua],
                        ["cair", "cold", h.filterCair],
                        ["salep", "box", h.filterSalep],
                        ["serbuk", "rx", h.filterSerbuk],
                      ] as const
                    ).map(([id, icon, label]) => (
                      <PixelButton
                        key={id}
                        variant={filter === id ? "secondary" : "slate"}
                        selected={filter === id}
                        onClick={() => setFilter(id)}
                        className="min-h-11 px-1.5 text-xs"
                      >
                        <PixelIcon name={icon} size={16} />
                        <span className="truncate">{label}</span>
                      </PixelButton>
                    ))}
                  </div>
                </div>

                {/* Daftar Kartu Resep Icon-First (Perpustakaan Online) */}
                <div
                  data-ui="hp-daftar-resep"
                  className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5"
                >
                  {daftarResep.length === 0 ? (
                    <p className="border-2 border-[var(--px-ink)] bg-[var(--px-paper)] p-3 text-center text-xs font-bold text-[var(--px-ink-muted)]">
                      {h.kosongCari}
                    </p>
                  ) : (
                    daftarResep.map((resep) => {
                      const isTugas = tugasRacik?.resepId === resep.id;
                      const kali = isTugas ? Math.max(1, tugasRacik.kali) : 1;
                      const wadah = WADAH_BENTUK[resep.bentuk];
                      return (
                        <article
                          key={resep.id}
                          data-ui="hp-kartu-resep"
                          data-resep={resep.id}
                          data-aktif={isTugas ? "true" : "false"}
                          className={`space-y-1.5 border-2 border-[var(--px-ink)] p-2.5 text-[var(--px-ink)] ${
                            isTugas
                              ? "bg-[#FFF6D6] shadow-[0_0_0_2px_var(--px-gold)]"
                              : "bg-[var(--px-paper)]"
                          }`}
                        >
                          {/* Baris Hasil Sediaan + Wadah */}
                          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[var(--px-sterile-shad)] pb-1.5">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <PixelIcon
                                name={ikonBentukSediaan(resep.bentuk)}
                                size={20}
                              />
                              <h3 className="text-sm font-bold text-[var(--px-ink)]">
                                {resep.nama}
                              </h3>
                              {kali > 1 ? (
                                <span className="border border-[var(--px-ink)] bg-[var(--px-gold)] px-1 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                                  ×{kali}
                                </span>
                              ) : null}
                              {isTugas ? (
                                <span className="border border-[var(--px-ink)] bg-[var(--px-mint)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                                  {h.sedangTugas}
                                </span>
                              ) : null}
                            </div>
                            <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-sterile)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                              <PixelIcon name={ikonWadahSediaan(wadah)} size={16} />
                              <span>{tLab.wadah[wadah]}</span>
                            </span>
                          </div>

                          {/* Deret Ikon Bahan & Takaran Berurutan */}
                          <div className="flex flex-wrap items-center gap-1">
                            {resep.bahan.map((b, idx) => (
                              <span key={b.id} className="flex items-center gap-1">
                                {idx > 0 ? (
                                  <PixelIcon name="arrow-right" size={16} />
                                ) : null}
                                <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-white px-1.5 py-1 text-xs font-bold text-[var(--px-ink)]">
                                  <span className="font-pixel-num bg-[var(--px-ink)] px-1 text-xs text-[var(--px-gold-hi)]">
                                    #{idx + 1}
                                  </span>
                                  <PixelIcon name={ikonBahanKimia(b.id)} size={16} />
                                  <span>{namaBahan(b.id)}</span>
                                  <span className="font-pixel-num border-l border-[var(--px-sterile-shad)] pl-1 text-[#4E3A6E]">
                                    {b.target * kali}
                                  </span>
                                </span>
                              </span>
                            ))}
                          </div>

                          {/* Tag Jebakan Mirip & Peringatan Ringkas */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs">
                            {resep.jebakan.length > 0 ? (
                              <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[#FCE2DE] px-1.5 py-0.5 font-bold text-[#6E1A14]">
                                <PixelIcon name="alert" size={16} />
                                <span>
                                  {h.jebakanLabel}:{" "}
                                  {resep.jebakan.map((j) => namaBahan(j)).join(", ")}
                                </span>
                              </span>
                            ) : null}
                            {resep.peringatan.map((p) => (
                              <span
                                key={p}
                                className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-sterile)] px-1.5 py-0.5 font-bold text-[var(--px-ink)]"
                              >
                                <span>{h.peringatanSingkat[p]}</span>
                              </span>
                            ))}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              /* Aplikasi 2: Daftar Tupoksi Unit & Putar Ulang Cutscene */
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold text-[var(--px-mint-hi)]">
                    {h.tupoksiJudul} · {dict.roles[selectedRole].name}
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {tupoksiList.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center gap-2 border-2 border-[var(--px-ink)] px-2.5 py-2 text-xs font-bold text-[var(--px-ink)] ${
                          item.done ? "bg-[var(--px-mint)]" : "bg-[var(--px-paper)]"
                        }`}
                      >
                        <PixelIcon
                          name={item.done ? "check" : (item.icon as PixelIconName)}
                          size={16}
                        />
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[var(--px-gold-hi)]">
                      {h.panduanJudul}
                    </h3>
                    <PixelButton
                      variant={panduanHidup ? "secondary" : "slate"}
                      onClick={() =>
                        onModalAction({
                          type: "replay_onboarding",
                          id: "toggle_auto",
                        })
                      }
                      className="min-h-11 text-xs"
                    >
                      <span>
                        {panduanHidup ? h.aktifkanPanduan : h.matikanPanduan}
                      </span>
                    </PixelButton>
                  </div>

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    <PixelButton
                      variant="primary"
                      sfxCue="confirm"
                      align="left"
                      onClick={() => {
                        onClose();
                        onModalAction({ type: "replay_onboarding", id: "prolog" });
                      }}
                      className="min-h-11 text-xs"
                    >
                      <PixelIcon name="play" size={16} />
                      <span>{h.putarProlog}</span>
                    </PixelButton>
                    {cutscenesUnit.map((cid) => {
                      const c = dict.pengenalan.cutscenes[cid];
                      if (!c) return null;
                      return (
                        <PixelButton
                          key={cid}
                          variant="secondary"
                          sfxCue="confirm"
                          align="left"
                          onClick={() => {
                            onClose();
                            onModalAction({ type: "replay_onboarding", id: cid });
                          }}
                          className="min-h-11 text-xs"
                        >
                          <PixelIcon
                            name={(c.steps[0]?.icon ?? "book") as PixelIconName}
                            size={16}
                          />
                          <span className="truncate">{c.title}</span>
                        </PixelButton>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
