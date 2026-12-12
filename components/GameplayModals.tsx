"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { playUiSfx } from "@/lib/game/audio";
import { ROLE_WORKFLOW_BALANCE } from "@/lib/game/balance";
import type {
  ActiveGameplayModal,
  GameplayModalAction,
} from "@/lib/game/gameplay-types";
import { isConfirmCode, parseDigitCode } from "@/lib/game/input";
import type { TutorialHudView } from "@/lib/game/tutorial";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { BukuResepModal } from "./BukuResep";
import { type CutsceneTypingControl, EventCutscene } from "./EventCutscene";
import type { ModalKeyCodeHandler } from "./GameStage";
import { LabRacikModal } from "./LabRacikModal";
import {
  DrugBoxSprite,
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  PixelSegmentedBar,
} from "./ui/PixelUI";

interface GameplayModalsProps {
  modal: ActiveGameplayModal;
  /** Langkah tutorial aktif: teks langkah ditampilkan sebagai strip di atas modal. */
  tutorial?: TutorialHudView | null;
  onAction: (action: GameplayModalAction) => void;
  onRegisterKeyHandler?: (handler: ModalKeyCodeHandler | null) => void;
}

function getModalIdentityKey(modal: ActiveGameplayModal): string {
  switch (modal.kind) {
    case "none":
      return "none";
    case "prescription":
      return `rx:${modal.ticketCode}`;
    case "shelf":
      return `shelf:${modal.ticketCode}`;
    case "counseling":
      return `counsel:${modal.ticketCode}`;
    case "pantry":
      return "pantry";
    case "random_event":
      return `ev:${modal.event.id}`;
    case "gudang_fefo":
      return `fefo:${modal.orderCode}`;
    case "rawat_inap_order":
      return `ri:${modal.orderCode}`;
    case "vas_verify":
      return `vas:${modal.orderCode}`;
    case "packing_count":
      return `pack:${modal.orderCode}`;
    case "lab_racik":
      return `lab:${modal.sesi}`;
    case "buku_resep":
      return `buku:${modal.mode}`;
  }
}

export function GameplayModals({
  modal,
  tutorial = null,
  onAction,
  onRegisterKeyHandler,
}: GameplayModalsProps) {
  const dict = ambilTeks();
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));
  const prevKindRef = useRef<ActiveGameplayModal["kind"]>("none");
  const cutsceneCtl = useRef<CutsceneTypingControl>({
    typing: false,
    finish: () => {},
  });
  const modalIdentity = getModalIdentityKey(modal);
  // Modal Lab Racik & buku resep menangani tombolnya sendiri lewat ref ini.
  const kunciSubModal = useRef<ModalKeyCodeHandler | null>(null);

  // Sorotan keyboard per-modal (tanpa setState di dalam useEffect; hanya berubah saat pemain menekan tombol arah)
  const [highlightState, setHighlightState] = useState<{
    key: string;
    index: number;
  }>({ key: "none", index: 0 });

  const highlightedIdx =
    highlightState.key === modalIdentity ? highlightState.index : 0;

  const setHighlightedIdx = useCallback(
    (nextIndex: number) => {
      setHighlightState({ key: modalIdentity, index: nextIndex });
      playUiSfx("hover", sfxVolume);
    },
    [modalIdentity, sfxVolume],
  );

  // Titik SFX otomatis saat panel gameplay dibuka/ditutup
  useEffect(() => {
    const prev = prevKindRef.current;
    if (prev === "none" && modal.kind !== "none") {
      playUiSfx("panel_open", sfxVolume);
    } else if (prev !== "none" && modal.kind === "none") {
      playUiSfx("panel_close", sfxVolume);
    }
    prevKindRef.current = modal.kind;
  }, [modal.kind, sfxVolume]);

  // Handler navigasi keyboard modal (dipanggil oleh pusat input tunggal `lib/game/input.ts`)
  useEffect(() => {
    if (!onRegisterKeyHandler) return;
    if (modal.kind === "none") {
      onRegisterKeyHandler(null);
      return;
    }

    const handleCode: ModalKeyCodeHandler = (code, event) => {
      if (modal.kind === "lab_racik" || modal.kind === "buku_resep") {
        return kunciSubModal.current?.(code, event) ?? false;
      }
      const digit = parseDigitCode(code);
      const isUp = code === "ArrowUp" || code === "KeyW";
      const isDown = code === "ArrowDown" || code === "KeyS";
      const isLeft = code === "ArrowLeft" || code === "KeyA";
      const isRight = code === "ArrowRight" || code === "KeyD";
      const isConfirm = isConfirmCode(code);

      if (modal.kind === "prescription") {
        if (isConfirm || digit === 1) {
          playUiSfx("confirm", sfxVolume);
          onAction({ type: "accept_rx" });
          return true;
        }
        return false;
      }

      if (modal.kind === "rawat_inap_order") {
        if (isConfirm || digit === 1) {
          playUiSfx("confirm", sfxVolume);
          onAction({ type: "accept_inpatient_order" });
          return true;
        }
        return false;
      }

      if (modal.kind === "counseling") {
        const count = modal.options.length;
        if (count === 0) return false;
        if (digit !== null && digit >= 1 && digit <= count) {
          const picked = modal.options[digit - 1];
          if (picked) {
            playUiSfx("click", sfxVolume);
            onAction({ type: "answer_counseling", optionIndex: picked.index });
            return true;
          }
        }
        if (isUp || isDown) {
          const delta = isUp ? -1 : 1;
          setHighlightedIdx((highlightedIdx + delta + count) % count);
          return true;
        }
        if (isConfirm) {
          const picked = modal.options[highlightedIdx] ?? modal.options[0];
          if (picked) {
            playUiSfx("click", sfxVolume);
            onAction({ type: "answer_counseling", optionIndex: picked.index });
            return true;
          }
        }
        return false;
      }

      if (modal.kind === "random_event") {
        const count = modal.event.choices.length;
        if (count === 0) return false;
        // Cutscene: selama kalimat masih diketik, Enter/angka menampilkan teks penuh dulu
        if (cutsceneCtl.current.typing && (isConfirm || digit !== null)) {
          cutsceneCtl.current.finish();
          return true;
        }
        if (digit !== null && digit >= 1 && digit <= count) {
          const picked = modal.event.choices[digit - 1];
          if (picked) {
            playUiSfx("confirm", sfxVolume);
            onAction({ type: "choose_random_event", choiceId: picked.id });
            return true;
          }
        }
        if (isUp || isDown) {
          const delta = isUp ? -1 : 1;
          setHighlightedIdx((highlightedIdx + delta + count) % count);
          return true;
        }
        if (isConfirm) {
          const picked =
            modal.event.choices[highlightedIdx] ?? modal.event.choices[0];
          if (picked) {
            playUiSfx("confirm", sfxVolume);
            onAction({ type: "choose_random_event", choiceId: picked.id });
            return true;
          }
        }
        return false;
      }

      if (modal.kind === "shelf") {
        const count = modal.options.length;
        if (count === 0) return false;
        if (digit !== null && digit >= 1 && digit <= count) {
          const opt = modal.options[digit - 1];
          if (opt && !opt.disabled) {
            playUiSfx(
              opt.drug.id === modal.targetDrug.id ? "confirm" : "error",
              sfxVolume,
            );
            onAction({ type: "pick_shelf_drug", drugId: opt.drug.id });
            return true;
          }
        }
        if (isLeft || isRight || isUp || isDown) {
          const cols = 3;
          const step = isLeft ? -1 : isRight ? 1 : isUp ? -cols : cols;
          setHighlightedIdx((highlightedIdx + step + count * cols) % count);
          return true;
        }
        if (isConfirm) {
          const opt = modal.options[highlightedIdx];
          if (opt && !opt.disabled) {
            playUiSfx(
              opt.drug.id === modal.targetDrug.id ? "confirm" : "error",
              sfxVolume,
            );
            onAction({ type: "pick_shelf_drug", drugId: opt.drug.id });
            return true;
          }
        }
        return false;
      }

      if (modal.kind === "pantry") {
        if (modal.cooldownRemainingSeconds > 0) return false;
        const modes = ["quickDrink", "fullMeal"] as const;
        if (digit === 1 || digit === 2) {
          playUiSfx("reward", sfxVolume);
          onAction({ type: "choose_pantry", mode: modes[digit - 1]! });
          return true;
        }
        if (isUp || isDown) {
          setHighlightedIdx((highlightedIdx + 1) % 2);
          return true;
        }
        if (isConfirm) {
          playUiSfx("reward", sfxVolume);
          onAction({
            type: "choose_pantry",
            mode: modes[highlightedIdx % 2] ?? "quickDrink",
          });
          return true;
        }
        return false;
      }

      if (modal.kind === "gudang_fefo") {
        const count = modal.batches.length;
        if (count === 0) return false;
        if (digit !== null && digit >= 1 && digit <= count) {
          const b = modal.batches[digit - 1];
          if (b && !b.disabled) {
            playUiSfx(b.isEarliestValidFefo ? "confirm" : "error", sfxVolume);
            onAction({ type: "pick_fefo_batch", batchId: b.id });
            return true;
          }
        }
        if (isUp || isDown) {
          const delta = isUp ? -1 : 1;
          setHighlightedIdx((highlightedIdx + delta + count) % count);
          return true;
        }
        if (isConfirm) {
          const b = modal.batches[highlightedIdx];
          if (b && !b.disabled) {
            playUiSfx(b.isEarliestValidFefo ? "confirm" : "error", sfxVolume);
            onAction({ type: "pick_fefo_batch", batchId: b.id });
            return true;
          }
        }
        return false;
      }

      if (modal.kind === "vas_verify") {
        const decisions = ["approve_handover", "flag_issue"] as const;
        if (digit === 1 || digit === 2) {
          playUiSfx("confirm", sfxVolume);
          onAction({
            type: "resolve_vas_check",
            decision: decisions[digit - 1]!,
          });
          return true;
        }
        if (isUp || isDown) {
          setHighlightedIdx((highlightedIdx + 1) % 2);
          return true;
        }
        if (isConfirm) {
          playUiSfx("confirm", sfxVolume);
          onAction({
            type: "resolve_vas_check",
            decision: decisions[highlightedIdx % 2] ?? "approve_handover",
          });
          return true;
        }
        return false;
      }

      if (modal.kind === "packing_count") {
        const steps = ROLE_WORKFLOW_BALANCE.packingStepButtons;
        if (digit !== null && digit >= 1 && digit <= steps.length) {
          playUiSfx("click", sfxVolume);
          onAction({ type: "adjust_packing_count", delta: steps[digit - 1]! });
          return true;
        }
        if (digit === 4) {
          playUiSfx("cancel", sfxVolume);
          onAction({
            type: "adjust_packing_count",
            delta: -modal.currentCount,
          });
          return true;
        }
        if (isRight || isUp) {
          playUiSfx("click", sfxVolume);
          onAction({ type: "adjust_packing_count", delta: isUp ? 5 : 1 });
          return true;
        }
        if (isLeft || isDown) {
          playUiSfx("click", sfxVolume);
          onAction({ type: "adjust_packing_count", delta: -1 });
          return true;
        }
        if (isConfirm) {
          playUiSfx("confirm", sfxVolume);
          onAction({ type: "submit_packing_pouch" });
          return true;
        }
        return false;
      }

      return false;
    };

    onRegisterKeyHandler(handleCode);
    return () => {
      onRegisterKeyHandler(null);
    };
  }, [
    modal,
    highlightedIdx,
    onAction,
    onRegisterKeyHandler,
    setHighlightedIdx,
    sfxVolume,
  ]);

  const panelClass =
    modal.kind === "prescription" ||
    modal.kind === "rawat_inap_order" ||
    modal.kind === "pantry"
      ? "px-panel-rx"
      : modal.kind === "shelf"
        ? "px-panel-slate"
        : "px-panel-clinical";

  // Cincin sorot tutorial pada panel modal yang sedang dijelaskan
  const tutorialPanelId =
    modal.kind === "prescription"
      ? "panel:resep"
      : modal.kind === "counseling"
        ? "panel:konseling"
        : modal.kind === "random_event"
          ? "panel:event"
          : null;
  const tutorialPanelSorot =
    tutorial && tutorialPanelId && tutorial.sorot.includes(tutorialPanelId)
      ? "px-tutorial-sorot"
      : "";

  return (
    <AnimatePresence>
      {modal.kind === "random_event" ? (
        <EventCutscene
          key={`event-cutscene-${modal.event.id}`}
          modal={modal}
          highlightedIdx={highlightedIdx}
          tutorial={tutorial}
          controlRef={cutsceneCtl}
          onChoose={(choiceId) =>
            onAction({ type: "choose_random_event", choiceId })
          }
        />
      ) : modal.kind === "lab_racik" ? (
        <LabRacikModal
          key={`lab-${modal.sesi}`}
          modal={modal}
          onAction={onAction}
          kunciRef={kunciSubModal}
        />
      ) : modal.kind === "buku_resep" ? (
        <BukuResepModal
          key={`buku-${modal.mode}`}
          mode={modal.mode}
          resepTerbuka={modal.resepTerbuka}
          resepAktif={modal.resepAktif}
          onClose={() => onAction({ type: "close_modal" })}
          kunciRef={kunciSubModal}
        />
      ) : modal.kind !== "none" ? (
        <m.div
          key="gameplay-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={PIXEL_STEP_TRANSITION}
          data-ui-modal="true"
          className="px-safe-pad fixed inset-0 z-(--z-modal) flex items-center justify-center bg-[var(--px-ink)]/85 p-3 sm:p-5"
        >
          <m.div
            key={modal.kind}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={PIXEL_STEP_TRANSITION}
            className={`${panelClass} ${tutorialPanelSorot} flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden text-left`}
          >
            {/* Strip langkah tutorial (hanya di mode tutorial) */}
            {tutorial ? (
              <div
                role="note"
                className="shrink-0 border-b-2 border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-3 py-1.5 text-left text-[var(--px-ink)]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-gold)] px-1.5 py-0.5 text-xs">
                    {formatTeks(dict.tutorial.langkahLabel, {
                      n: tutorial.bagian,
                      total: tutorial.totalBagian,
                    })}
                  </span>
                  <span>{tutorial.judul}</span>
                </div>
                <p className="mt-0.5 text-sm leading-snug">{tutorial.isi}</p>
                {tutorial.catatan ? (
                  <p className="mt-0.5 text-sm leading-snug font-bold text-[var(--px-red-shad)]">
                    {tutorial.catatan}
                  </p>
                ) : null}
              </div>
            ) : null}
            {/* 1. PRESCRIPTION (RX) SLIP — Papan Klip Kayu Asimetris */}
            {modal.kind === "prescription" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-wood)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon name="rx" size={24} />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                      {dict.gameplay.rxModalBadge}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-gold)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                      {modal.ticketCode}
                    </span>
                    <PixelButton
                      variant="slate"
                      sfxCue="panel_close"
                      aria-label={dict.common.close}
                      onClick={() => onAction({ type: "close_modal" })}
                    >
                      <PixelIcon name="close" size={16} />
                    </PixelButton>
                  </div>
                </div>

                <div className="space-y-3 overflow-y-auto p-3 sm:p-4">
                  <div className="grid gap-3 sm:grid-cols-12">
                    {/* Kolom Kiri (4): Identitas Pasien & Antrean */}
                    <div className="px-inset flex flex-col justify-between p-2.5 sm:col-span-4">
                      <div>
                        <div className="text-xs font-bold text-[var(--px-ink-muted)]">
                          {dict.gameplay.rxPatientLabel}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-[var(--px-ink)]">
                          {modal.patientName}
                        </div>
                      </div>
                      <div className="mt-3 border-t border-[var(--px-sterile-shad)] pt-2 text-xs font-bold text-[var(--px-slate)]">
                        {formatTeks(dict.gameplay.rxQueueWaiting, {
                          count: modal.queueCount,
                        })}
                      </div>
                    </div>

                    {/* Kolom Kanan (8): Isi Resep Obat + Sprite Kotak Obat */}
                    <div className="px-inset space-y-2.5 p-2.5 sm:col-span-8">
                      {modal.racikan ? (
                        <div
                          data-ui="rx-racikan"
                          data-resep={modal.racikan.resepId}
                          className="space-y-1.5"
                        >
                          <span className="inline-flex items-center gap-1 border border-[var(--px-ink)] bg-[#7A5BA0] px-1.5 py-0.5 text-xs font-bold text-[var(--px-paper)]">
                            <PixelIcon name="book" size={16} />
                            {dict.lab.rxRacikanLabel}
                          </span>
                          <div className="text-base font-bold text-[var(--px-ink)]">
                            {modal.racikan.nama}
                          </div>
                          <div className="text-xs font-bold text-[var(--px-slate)]">
                            {dict.lab.bentuk[modal.racikan.bentuk]}
                          </div>
                          <p className="border-2 border-[var(--px-ink)] bg-[#E9E1F4] px-2.5 py-1.5 text-xs font-bold text-[#4E3A6E]">
                            {dict.lab.rxRacikanPetunjuk}
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start gap-2.5 border-b border-[var(--px-sterile-shad)] pb-2">
                            <DrugBoxSprite
                              colorIndex={modal.drug.boxColorIndex}
                              size={40}
                            />
                            <div>
                              <div className="text-xs font-bold text-[var(--px-ink-muted)]">
                                {dict.gameplay.rxDrugLabel}
                              </div>
                              <div className="text-base font-bold text-[var(--px-ink)]">
                                {modal.drug.nameWithStrength}
                              </div>
                              <div className="text-xs font-bold text-[var(--px-slate)]">
                                {modal.drug.therapeuticClass}
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-bold text-[var(--px-ink-muted)]">
                              {dict.gameplay.rxDosageLabel}
                            </div>
                            <div className="text-xs font-bold text-[var(--px-ink)]">
                              {modal.drug.dosageInstruction.id}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 border-2 border-[var(--px-ink)] bg-[var(--px-sterile)] px-2.5 py-1.5 text-xs font-bold text-[var(--px-slate-shad)]">
                            <PixelIcon
                              name={
                                modal.drug.requiresColdChain ? "cold" : "pill"
                              }
                              size={20}
                            />
                            <span>
                              {modal.drug.requiresColdChain
                                ? dict.gameplay.rxStorageCold
                                : dict.gameplay.rxStorageShelf}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Satu Aksi Utama */}
                  <PixelButton
                    variant="primary"
                    sfxCue="confirm"
                    align="between"
                    onClick={() => onAction({ type: "accept_rx" })}
                    className="w-full text-sm sm:text-base"
                  >
                    <span className="flex items-center gap-2">
                      <PixelIcon name="check" size={20} />
                      <span>{dict.gameplay.rxAcceptButton}</span>
                    </span>
                    <PixelIcon name="arrow-right" size={20} />
                  </PixelButton>
                </div>
              </>
            )}

            {/* 2. LEMARI RAK OBAT 3x3 (WASPADA LASA) */}
            {modal.kind === "shelf" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon
                      name={modal.isColdChainStation ? "cold" : "pill"}
                      size={24}
                    />
                    <div>
                      <div className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                        {modal.isColdChainStation
                          ? dict.gameplay.shelfModalColdBadge
                          : dict.gameplay.shelfModalBadge}
                      </div>
                      <div className="text-xs font-bold text-[var(--px-sterile)]">
                        {modal.requesterLabel} ·{" "}
                        <span className="font-pixel-num text-[var(--px-gold)]">
                          {modal.ticketCode}
                        </span>
                      </div>
                    </div>
                  </div>
                  <PixelButton
                    variant="slate"
                    sfxCue="panel_close"
                    aria-label={dict.common.close}
                    onClick={() => onAction({ type: "close_modal" })}
                  >
                    <PixelIcon name="close" size={16} />
                  </PixelButton>
                </div>

                <div className="space-y-2.5 overflow-y-auto p-3">
                  {/* Slip Catatan Target di Atas Rak (9-slice tipis panel-strip-thin) */}
                  <div className="px-strip-thin px-2 py-1 text-xs font-bold text-[var(--px-ink)]">
                    {formatTeks(dict.gameplay.shelfTargetHint, {
                      drug: modal.targetDrug.nameWithStrength,
                      dosage: modal.targetDrug.dosageInstruction.id,
                    })}
                  </div>

                  {modal.errorBanner ? (
                    <div className="px-panel-alert flex items-start gap-2 p-2 text-xs font-bold text-[var(--px-red-shad)]">
                      <PixelIcon name="alert" size={20} />
                      <span>{modal.errorBanner}</span>
                    </div>
                  ) : null}

                  {/* Rak Lemari Obat 3x3 dengan Sprite Kotak Obat Asli */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {modal.options.map((opt, idx) => (
                      <PixelButton
                        key={opt.drug.id}
                        variant="secondary"
                        selected={highlightedIdx === idx}
                        disabled={opt.disabled}
                        sfxCue={
                          opt.drug.id === modal.targetDrug.id
                            ? "confirm"
                            : "error"
                        }
                        align="left"
                        onClick={() =>
                          onAction({
                            type: "pick_shelf_drug",
                            drugId: opt.drug.id,
                          })
                        }
                        className={`w-full ${
                          modal.tutorialHighlightDrugId === opt.drug.id
                            ? "px-tutorial-sorot"
                            : ""
                        }`}
                      >
                        <DrugBoxSprite
                          colorIndex={opt.drug.boxColorIndex}
                          size={32}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-snug text-[var(--px-ink)]">
                            <span className="font-pixel-num mr-1 text-xs text-[var(--px-slate)]">
                              [{idx + 1}]
                            </span>
                            {opt.drug.nameWithStrength}
                          </span>
                          <span className="block truncate text-xs font-bold text-[var(--px-slate)]">
                            {opt.drug.therapeuticClass}
                          </span>
                        </span>
                      </PixelButton>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 3. PATIENT COUNSELING / KONSULTASI TELEPON DOSIS (3 OPSI BERWAKTU) */}
            {modal.kind === "counseling" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon name="moral" size={24} />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                      {dict.gameplay.counselingModalBadge} · {modal.patientName}
                    </span>
                  </div>
                  <span className="font-pixel-num border-2 border-[var(--px-ink)] bg-[var(--px-gold)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                    {formatTeks(dict.gameplay.counselingTimerLabel, {
                      seconds: modal.remainingSeconds,
                    })}
                  </span>
                </div>

                <div className="space-y-3 overflow-y-auto p-3 sm:p-4">
                  <PixelSegmentedBar
                    value={modal.remainingSeconds}
                    max={Math.max(1, modal.totalSeconds)}
                    segments={14}
                    fillHex="var(--px-gold)"
                    hiHex="var(--px-gold-hi)"
                    critical={modal.remainingSeconds <= 5}
                    heightPx={8}
                  />

                  <div className="px-panel-rx flex items-start gap-3 p-2.5">
                    <DrugBoxSprite
                      colorIndex={modal.drug.boxColorIndex}
                      size={32}
                    />
                    <div>
                      <div className="text-xs font-bold text-[var(--px-wood)]">
                        {modal.drug.nameWithStrength}
                      </div>
                      <p className="mt-0.5 text-sm font-bold leading-relaxed text-[var(--px-ink)]">
                        {modal.question}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {modal.options.map((opt, idx) => (
                      <PixelButton
                        key={opt.index}
                        variant="secondary"
                        selected={highlightedIdx === idx}
                        sfxCue="click"
                        align="left"
                        onClick={() =>
                          onAction({
                            type: "answer_counseling",
                            optionIndex: opt.index,
                          })
                        }
                        className="w-full text-xs sm:text-sm"
                      >
                        <span className="font-pixel-num shrink-0 border border-[var(--px-ink)] bg-[var(--px-slate)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-paper)]">
                          {idx + 1}·{String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-snug">{opt.text}</span>
                      </PixelButton>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 4. MODAL PANTRI & ISTIRAHAT */}
            {modal.kind === "pantry" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-wood)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon name="coffee" size={24} />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-gold-hi)]">
                      {dict.gameplay.pantryModalBadge}
                    </span>
                  </div>
                  <PixelButton
                    variant="slate"
                    sfxCue="panel_close"
                    aria-label={dict.common.close}
                    onClick={() => onAction({ type: "close_modal" })}
                  >
                    <PixelIcon name="close" size={16} />
                  </PixelButton>
                </div>

                <div className="space-y-3 p-3 sm:p-4">
                  <div>
                    <h3 className="text-base font-bold text-[var(--px-ink)]">
                      {dict.gameplay.pantryModalTitle}
                    </h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-[var(--px-ink-muted)]">
                      {dict.gameplay.pantryModalDesc}
                    </p>
                  </div>

                  {modal.cooldownRemainingSeconds > 0 ? (
                    <div className="px-inset p-3 text-xs font-bold text-[var(--px-wood)]">
                      {formatTeks(dict.gameplay.pantryCooldownNotice, {
                        seconds: modal.cooldownRemainingSeconds,
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Satu Aksi Utama: Minum Cepat */}
                      <PixelButton
                        variant="primary"
                        selected={highlightedIdx % 2 === 0}
                        sfxCue="reward"
                        align="left"
                        onClick={() =>
                          onAction({
                            type: "choose_pantry",
                            mode: "quickDrink",
                          })
                        }
                        className="w-full"
                      >
                        <PixelIcon name="coffee" size={24} />
                        <span>
                          <span className="block text-sm font-bold text-[var(--px-ink)]">
                            [1] {dict.gameplay.pantryQuickTitle}
                          </span>
                          <span className="block text-xs font-bold text-[var(--px-slate-shad)]">
                            {dict.gameplay.pantryQuickEffect}
                          </span>
                        </span>
                      </PixelButton>

                      {/* Aksi Sekunder: Makan Penuh */}
                      <PixelButton
                        variant="secondary"
                        selected={highlightedIdx % 2 === 1}
                        sfxCue="reward"
                        align="left"
                        onClick={() =>
                          onAction({ type: "choose_pantry", mode: "fullMeal" })
                        }
                        className="w-full"
                      >
                        <PixelIcon name="meal" size={24} />
                        <span>
                          <span className="block text-sm font-bold text-[var(--px-ink)]">
                            [2] {dict.gameplay.pantryMealTitle}
                          </span>
                          <span className="block text-xs font-bold text-[var(--px-slate)]">
                            {dict.gameplay.pantryMealEffect}
                          </span>
                        </span>
                      </PixelButton>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 6. GUDANG: SELEKSI BATCH FEFO */}
            {modal.kind === "gudang_fefo" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon name="box" size={24} />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                      {dict.gameplay.gudangFefoBadge} · {modal.orderCode}
                    </span>
                  </div>
                  <PixelButton
                    variant="slate"
                    sfxCue="panel_close"
                    aria-label={dict.common.close}
                    onClick={() => onAction({ type: "close_modal" })}
                  >
                    <PixelIcon name="close" size={16} />
                  </PixelButton>
                </div>

                <div className="space-y-3 p-3 sm:p-4">
                  <div className="px-inset flex items-start gap-2.5 p-2.5">
                    <DrugBoxSprite
                      colorIndex={modal.drug.boxColorIndex}
                      size={32}
                    />
                    <div>
                      <h3 className="text-sm font-bold text-[var(--px-ink)]">
                        {formatTeks(dict.gameplay.gudangFefoTitle, {
                          unit: modal.unitName,
                        })}
                      </h3>
                      <p className="mt-0.5 text-sm text-[var(--px-ink-muted)]">
                        <strong className="text-[var(--px-slate)]">
                          {modal.drug.nameWithStrength}
                        </strong>{" "}
                        — {dict.gameplay.gudangFefoHint}
                      </p>
                    </div>
                  </div>

                  {modal.errorBanner ? (
                    <div className="px-panel-alert flex items-start gap-2 p-2 text-xs font-bold text-[var(--px-red-shad)]">
                      <PixelIcon name="alert" size={20} />
                      <span>{modal.errorBanner}</span>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    {modal.batches.map((b, idx) => (
                      <PixelButton
                        key={b.id}
                        variant="secondary"
                        selected={highlightedIdx === idx}
                        disabled={b.disabled}
                        sfxCue={b.isEarliestValidFefo ? "confirm" : "error"}
                        align="between"
                        onClick={() =>
                          onAction({ type: "pick_fefo_batch", batchId: b.id })
                        }
                        className="w-full text-xs sm:text-sm"
                      >
                        <span className="font-bold text-[var(--px-ink)]">
                          [{idx + 1}] Batch {b.batchCode}
                        </span>
                        <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-sterile)] px-2 py-0.5 text-xs font-bold text-[var(--px-slate-shad)]">
                          Exp: {b.expiryLabel}
                        </span>
                      </PixelButton>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 7. RAWAT INAP: SLIP ORDER BANGSAL / STAT */}
            {modal.kind === "rawat_inap_order" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-wood)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon name="trolley" size={24} />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                      {dict.gameplay.inpatientModalBadge} · {modal.orderCode}
                    </span>
                  </div>
                  <PixelButton
                    variant="slate"
                    sfxCue="panel_close"
                    aria-label={dict.common.close}
                    onClick={() => onAction({ type: "close_modal" })}
                  >
                    <PixelIcon name="close" size={16} />
                  </PixelButton>
                </div>

                <div className="space-y-3 p-3 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[var(--px-ink)]">
                      {modal.wardName}
                    </h3>
                    <span
                      className={`border-2 border-[var(--px-ink)] px-2 py-0.5 text-xs font-bold ${
                        modal.isStatOrder
                          ? "bg-[var(--px-red)] text-[var(--px-paper)]"
                          : "bg-[var(--px-slate)] text-[var(--px-paper)]"
                      }`}
                    >
                      {modal.isStatOrder
                        ? dict.gameplay.inpatientStatTag
                        : dict.gameplay.inpatientRoutineTag}
                    </span>
                  </div>

                  <div className="px-inset flex items-start gap-3 p-3">
                    <DrugBoxSprite
                      colorIndex={modal.drug.boxColorIndex}
                      size={40}
                    />
                    <div className="space-y-1">
                      <div className="text-base font-bold text-[var(--px-ink)]">
                        {modal.drug.nameWithStrength}
                      </div>
                      <div className="text-xs text-[var(--px-ink-muted)]">
                        {modal.drug.dosageInstruction.id}
                      </div>
                      <div className="inline-block border border-[var(--px-ink)] bg-[var(--px-mint)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                        {formatTeks(dict.gameplay.inpatientDosesLabel, {
                          doses: modal.requiredDoses24h,
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Satu Aksi Utama */}
                  <PixelButton
                    variant="primary"
                    sfxCue="confirm"
                    align="between"
                    onClick={() => onAction({ type: "accept_inpatient_order" })}
                    className="w-full text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <PixelIcon name="check" size={20} />
                      <span>{dict.gameplay.inpatientAcceptButton}</span>
                    </span>
                    <PixelIcon name="arrow-right" size={20} />
                  </PixelButton>
                </div>
              </>
            )}

            {/* 8. UNIT VAS: VERIFIKASI DRIVE-THRU & MAIL RX */}
            {modal.kind === "vas_verify" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon
                      name={modal.channel === "drive_thru" ? "car" : "box"}
                      size={24}
                    />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                      {modal.channel === "drive_thru"
                        ? dict.gameplay.vasModalDriveThruBadge
                        : dict.gameplay.vasModalMailBadge}{" "}
                      · {modal.orderCode}
                    </span>
                  </div>
                  <PixelButton
                    variant="slate"
                    sfxCue="panel_close"
                    aria-label={dict.common.close}
                    onClick={() => onAction({ type: "close_modal" })}
                  >
                    <PixelIcon name="close" size={16} />
                  </PixelButton>
                </div>

                <div className="space-y-3 p-3 sm:p-4">
                  <div className="px-panel-rx space-y-2 p-2.5">
                    <div className="flex items-center gap-2.5 border-b border-[var(--px-sterile-shad)] pb-2">
                      <DrugBoxSprite
                        colorIndex={modal.drug.boxColorIndex}
                        size={32}
                      />
                      <div>
                        <div className="text-xs font-bold text-[var(--px-wood)]">
                          {dict.gameplay.vasOrderPatientLabel}
                        </div>
                        <div className="text-sm font-bold text-[var(--px-ink)]">
                          {modal.patientName} — {modal.drug.nameWithStrength}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[var(--px-ink-muted)]">
                        {dict.gameplay.vasSpeakerLabel}
                      </div>
                      <p className="mt-0.5 text-sm font-bold leading-relaxed text-[var(--px-ink)]">
                        {modal.claimedSpeakerText}
                      </p>
                    </div>
                  </div>

                  {modal.errorBanner ? (
                    <div className="px-panel-alert flex items-start gap-2 p-2 text-xs font-bold text-[var(--px-red-shad)]">
                      <PixelIcon name="alert" size={20} />
                      <span>{modal.errorBanner}</span>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    {/* Aksi Utama Setujui vs Aksi Tahan/Peringatan */}
                    <PixelButton
                      variant="primary"
                      selected={highlightedIdx % 2 === 0}
                      sfxCue="confirm"
                      align="left"
                      onClick={() =>
                        onAction({
                          type: "resolve_vas_check",
                          decision: "approve_handover",
                        })
                      }
                      className="w-full text-xs sm:text-sm"
                    >
                      <PixelIcon name="check" size={20} />
                      <span>
                        [1]{" "}
                        {modal.channel === "drive_thru"
                          ? dict.gameplay.vasApproveDriveThruBtn
                          : dict.gameplay.vasApproveMailBtn}
                      </span>
                    </PixelButton>

                    <PixelButton
                      variant="warn"
                      selected={highlightedIdx % 2 === 1}
                      sfxCue="click"
                      align="left"
                      onClick={() =>
                        onAction({
                          type: "resolve_vas_check",
                          decision: "flag_issue",
                        })
                      }
                      className="w-full text-xs sm:text-sm"
                    >
                      <PixelIcon name="alert" size={20} />
                      <span>
                        [2]{" "}
                        {modal.channel === "drive_thru"
                          ? dict.gameplay.vasRejectDriveThruBtn
                          : dict.gameplay.vasRejectMailBtn}
                      </span>
                    </PixelButton>
                  </div>
                </div>
              </>
            )}

            {/* 9. RUANG PACKING: PENGHITUNG UNIT TABLET */}
            {modal.kind === "packing_count" && (
              <>
                <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[var(--px-slate-shad)] px-3 py-2 text-[var(--px-paper)]">
                  <div className="flex items-center gap-2">
                    <PixelIcon name="ppe" size={24} />
                    <span className="text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
                      {dict.gameplay.packingModalBadge} · {modal.orderCode}
                    </span>
                  </div>
                  <PixelButton
                    variant="slate"
                    sfxCue="panel_close"
                    aria-label={dict.common.close}
                    onClick={() => onAction({ type: "close_modal" })}
                  >
                    <PixelIcon name="close" size={16} />
                  </PixelButton>
                </div>

                <div className="space-y-3 p-3 sm:p-4">
                  <div className="flex items-center gap-2.5">
                    <DrugBoxSprite
                      colorIndex={modal.drug.boxColorIndex}
                      size={32}
                    />
                    <div>
                      <h3 className="text-base font-bold text-[var(--px-ink)]">
                        {modal.drug.nameWithStrength}
                      </h3>
                      <p className="text-sm text-[var(--px-ink-muted)]">
                        {modal.drug.dosageInstruction.id}
                      </p>
                    </div>
                  </div>

                  {/* Layar Digital Penghitung Tablet Asimetris */}
                  <div className="grid grid-cols-12 gap-2.5">
                    <div className="px-inset col-span-5 p-2.5">
                      <div className="text-xs font-bold text-[var(--px-ink-muted)]">
                        {dict.gameplay.packingTargetLabel}
                      </div>
                      <div className="font-pixel-num mt-1 text-xl font-bold text-[var(--px-slate)]">
                        {modal.targetCount}{" "}
                        <span className="font-pixel-ui text-xs">
                          {dict.gameplay.packingUnitWord}
                        </span>
                      </div>
                    </div>

                    <div className="px-inset-dark col-span-7 p-2.5">
                      <div className="text-xs font-bold text-[var(--px-sterile-shad)]">
                        {dict.gameplay.packingCurrentLabel}
                      </div>
                      <div
                        className={`font-pixel-num mt-1 text-2xl font-bold ${
                          modal.currentCount === modal.targetCount
                            ? "text-[var(--px-mint)]"
                            : "text-[var(--px-gold)]"
                        }`}
                      >
                        {modal.currentCount}{" "}
                        <span className="font-pixel-ui text-xs text-[var(--px-sterile)]">
                          {dict.gameplay.packingUnitWord}
                        </span>
                      </div>
                    </div>
                  </div>

                  {modal.errorBanner ? (
                    <div className="px-panel-alert flex items-start gap-2 p-2 text-xs font-bold text-[var(--px-red-shad)]">
                      <PixelIcon name="alert" size={20} />
                      <span>{modal.errorBanner}</span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-4 gap-2">
                    {ROLE_WORKFLOW_BALANCE.packingStepButtons.map((step) => (
                      <PixelButton
                        key={step}
                        variant="secondary"
                        sfxCue="click"
                        onClick={() =>
                          onAction({
                            type: "adjust_packing_count",
                            delta: step,
                          })
                        }
                        className="font-pixel-num text-sm"
                      >
                        <span>{step > 0 ? `+${step}` : step}</span>
                      </PixelButton>
                    ))}
                    <PixelButton
                      variant="slate"
                      sfxCue="cancel"
                      onClick={() =>
                        onAction({
                          type: "adjust_packing_count",
                          delta: -modal.currentCount,
                        })
                      }
                      className="text-xs"
                    >
                      <span>{dict.gameplay.packingResetBtn}</span>
                    </PixelButton>
                  </div>

                  {/* Satu Aksi Utama: Segel Kemasan */}
                  <PixelButton
                    variant="primary"
                    sfxCue="confirm"
                    align="between"
                    onClick={() => onAction({ type: "submit_packing_pouch" })}
                    className="w-full text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <PixelIcon name="check" size={20} />
                      <span>{dict.gameplay.packingSealBtn}</span>
                    </span>
                    <PixelIcon name="arrow-right" size={20} />
                  </PixelButton>
                </div>
              </>
            )}

            {/* Strip Petunjuk Pintasan Keyboard PC */}
            <div className="hidden border-t-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-3 py-1.5 text-xs font-bold text-[var(--px-sterile-shad)] sm:block">
              {dict.hud.modalKeyboardFooter}
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
