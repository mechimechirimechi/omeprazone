"use client";

import { useEffect, useState } from "react";
import { m } from "framer-motion";
import {
  ambilResep,
  type BahanId,
  namaBahan,
  RESEP,
  type Resep,
  WADAH_BENTUK,
} from "@/lib/game/recipes";
import { ambilTeks, formatTeks } from "@/lib/teks";
import type { ModalKeyCodeHandler } from "./GameStage";
import { PIXEL_STEP_TRANSITION, PixelButton, PixelIcon } from "./ui/PixelUI";

interface KartuResepProps {
  resep: Resep;
  /** Resep boleh dibaca penuh (takaran terlihat). */
  terbuka: boolean;
  /** Bahan yang sudah dimasukkan (checklist tercentang otomatis saat meracik). */
  centang?: readonly BahanId[];
  ringkas?: boolean;
}

/** Satu halaman resep. Resep terkunci tidak menampilkan takaran, hanya syarat pembukanya. */
export function KartuResep({
  resep,
  terbuka,
  centang = [],
  ringkas = false,
}: KartuResepProps) {
  const t = ambilTeks().lab;
  return (
    <article
      data-ui="kartu-resep"
      data-resep={resep.id}
      data-terkunci={terbuka ? "false" : "true"}
      className="px-inset space-y-2 p-2.5 text-[var(--px-ink)]"
    >
      <header className="flex items-start justify-between gap-2 border-b border-[var(--px-sterile-shad)] pb-1.5">
        <div>
          <h3 className="text-base font-bold">{resep.nama}</h3>
          <p className="text-xs font-bold text-[var(--px-slate)]">
            {t.buku.bentuk}: {t.bentuk[resep.bentuk]} · {t.buku.wadah}:{" "}
            {t.wadah[WADAH_BENTUK[resep.bentuk]]}
          </p>
        </div>
        {!terbuka ? (
          <span className="flex shrink-0 items-center gap-1 border border-[var(--px-ink)] bg-[var(--px-sterile)] px-1.5 py-0.5 text-xs font-bold">
            <PixelIcon name="lock" size={16} />
            {t.buku.terkunci}
          </span>
        ) : null}
      </header>

      {terbuka ? (
        <>
          <section>
            <h4 className="text-xs font-bold text-[var(--px-ink-muted)]">
              {t.buku.bahanJudul}
            </h4>
            <ol className="mt-1 space-y-1">
              {resep.bahan.map((b, i) => {
                const sudah = centang.includes(b.id);
                return (
                  <li
                    key={b.id}
                    data-ui="bahan-resep"
                    data-centang={sudah ? "true" : "false"}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-5 w-5 items-center justify-center border border-[var(--px-ink)] ${
                          sudah ? "bg-[var(--px-mint)]" : "bg-[var(--px-paper)]"
                        }`}
                      >
                        {sudah ? <PixelIcon name="check" size={16} /> : null}
                      </span>
                      <span className={sudah ? "line-through opacity-70" : ""}>
                        {i + 1}. {namaBahan(b.id)}
                      </span>
                    </span>
                    <span className="font-pixel-num text-xs font-bold text-[var(--px-slate)]">
                      {formatTeks(t.buku.target, {
                        nilai: b.target,
                        toleransi: b.toleransi,
                      })}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
          {!ringkas ? (
            <section>
              <h4 className="text-xs font-bold text-[var(--px-ink-muted)]">
                {t.buku.langkahJudul}
              </h4>
              <ol className="mt-1 list-inside list-decimal space-y-0.5 text-sm">
                {resep.langkah.map((l) => (
                  <li key={l}>{t.langkah[l]}</li>
                ))}
              </ol>
            </section>
          ) : null}
          <section>
            <h4 className="text-xs font-bold text-[var(--px-red-shad)]">
              {t.buku.peringatanJudul}
            </h4>
            <ul className="mt-1 space-y-0.5 text-sm">
              {resep.peringatan.map((p) => (
                <li key={p} className="flex items-start gap-1">
                  <PixelIcon name="alert" size={16} />
                  <span>{t.peringatan[p]}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <p className="text-sm font-bold text-[var(--px-ink-muted)]">
          {formatTeks(t.buku.syaratBuka, {
            syarat: t.pencapaian[resep.achievementId],
          })}
        </p>
      )}
    </article>
  );
}

interface BukuResepModalProps {
  mode: "saku" | "lengkap";
  resepTerbuka: readonly string[];
  resepAktif: string | null;
  onClose: () => void;
  kunciRef: { current: ModalKeyCodeHandler | null };
}

/** Buku resep: "lengkap" (Perpustakaan, semua resep terbaca) atau "saku" (hanya yang terbuka lewat pencapaian). */
export function BukuResepModal({
  mode,
  resepTerbuka,
  resepAktif,
  onClose,
  kunciRef,
}: BukuResepModalProps) {
  const t = ambilTeks().lab;
  const awal = Math.max(
    0,
    RESEP.findIndex((r) => r.id === resepAktif),
  );
  const [halaman, setHalaman] = useState(awal);
  const total = RESEP.length;
  const resep = RESEP[halaman] ?? RESEP[0]!;
  const terbuka = mode === "lengkap" || resepTerbuka.includes(resep.id);
  const adaYangTerbuka = mode === "lengkap" || resepTerbuka.length > 0;

  const geser = (d: number) => setHalaman((h) => (h + d + total) % total);

  useEffect(() => {
    kunciRef.current = (code) => {
      if (code === "ArrowLeft" || code === "KeyA") {
        geser(-1);
        return true;
      }
      if (code === "ArrowRight" || code === "KeyD") {
        geser(1);
        return true;
      }
      return false;
    };
    return () => {
      kunciRef.current = null;
    };
  });

  return (
    <m.div
      key={`buku-resep-${mode}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={PIXEL_STEP_TRANSITION}
      data-ui-modal="true"
      data-ui="buku-resep"
      data-mode={mode}
      className="px-safe-pad fixed inset-0 z-(--z-modal) flex items-center justify-center bg-[var(--px-ink)]/85 p-3 sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "lengkap" ? t.buku.judulLengkap : t.buku.judulSaku}
        className="px-panel-rx flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden text-left"
      >
        <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-wood)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
          <div className="flex min-w-0 items-center gap-2">
            <PixelIcon name="book" size={24} />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold">
                {mode === "lengkap" ? t.buku.judulLengkap : t.buku.judulSaku}
              </h2>
              <p className="truncate text-xs text-[var(--px-sterile-shad)]">
                {mode === "lengkap" ? t.buku.sublLengkap : t.buku.sublSaku}
              </p>
            </div>
          </div>
          <PixelButton
            variant="slate"
            sfxCue="panel_close"
            aria-label={t.buku.tutup}
            onClick={onClose}
          >
            <PixelIcon name="close" size={16} />
          </PixelButton>
        </div>

        <div className="space-y-2 overflow-y-auto p-3">
          {!adaYangTerbuka ? (
            <p className="px-inset p-2 text-sm font-bold text-[var(--px-ink-muted)]">
              {t.buku.kosong}
            </p>
          ) : null}
          <KartuResep resep={resep} terbuka={terbuka} />
          {resepAktif === resep.id ? (
            <p className="text-xs font-bold text-[#7A5BA0]">
              {t.buku.sedangDiracik}
            </p>
          ) : null}
          <p className="text-xs text-[var(--px-ink-muted)]">{t.disclaimer}</p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-3 py-2">
          <PixelButton
            variant="secondary"
            aria-label={t.buku.sebelumnya}
            onClick={() => geser(-1)}
            className="min-h-11 min-w-11"
          >
            <PixelIcon name="arrow-left" size={20} />
          </PixelButton>
          <span className="font-pixel-num text-sm font-bold text-[var(--px-paper)]">
            {formatTeks(t.buku.halaman, { n: halaman + 1, total })}
          </span>
          <PixelButton
            variant="secondary"
            aria-label={t.buku.berikutnya}
            onClick={() => geser(1)}
            className="min-h-11 min-w-11"
          >
            <PixelIcon name="arrow-right" size={20} />
          </PixelButton>
        </div>
      </div>
    </m.div>
  );
}

/** Panel buku resep saku di dalam Lab Racik: resep pesanan aktif + checklist otomatis. */
export function PanelBukuSaku({
  resepId,
  resepTerbuka,
  diambil,
}: {
  resepId: string;
  resepTerbuka: readonly string[];
  diambil: readonly BahanId[];
}) {
  const resep = ambilResep(resepId);
  if (!resep) return null;
  return (
    <div data-ui="panel-saku" className="space-y-1.5">
      <h3 className="flex items-center gap-1.5 text-xs font-bold text-[var(--px-paper)]">
        <PixelIcon name="book" size={16} />
        {ambilTeks().lab.buku.judulSaku}
      </h3>
      <KartuResep
        resep={resep}
        terbuka={resepTerbuka.includes(resep.id)}
        centang={diambil}
        ringkas
      />
    </div>
  );
}
