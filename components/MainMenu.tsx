"use client";

import { useEffect, useRef, useState } from "react";
import { GAME_TITLE } from "@/lib/config";
import { ROLE_IDS } from "@/lib/game/balance";
import { hariBerjalan } from "@/lib/game/kampanye";
import { toggleGameFullscreen } from "@/lib/game/fullscreen";
import { useGameStore } from "@/lib/store/game-store";
import { useKampanyeStore } from "@/lib/store/kampanye-store";
import { pembukaMenuControl } from "@/lib/i18n/id-pembuka";
import { ambilTeks, formatTeks } from "@/lib/teks";
import {
  GameIconBadge,
  PixelButton,
  PixelIcon,
} from "./ui/PixelUI";

export function MainMenu() {
  const locale = useGameStore((s) => s.locale);
  const requestStartPlay = useGameStore((s) => s.requestStartPlay);
  const startTutorial = useGameStore((s) => s.startTutorial);
  const tutorialStatus = useGameStore((s) => s.tutorialStatus);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const localBestScores = useGameStore((s) => s.localBestScores);
  const unlockedBadges = useGameStore((s) => s.unlockedBadges);
  const completedRolesHistory = useGameStore((s) => s.completedRolesHistory);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const username = useGameStore((s) => s.username);
  const statusAkun = useGameStore((s) => s.statusAkun);
  const activeModal = useGameStore((s) => s.activeModal);

  const dict = ambilTeks(locale);

  // Masuk akun dari dashboard: panel Akun ditutup otomatis supaya pilihan
  // Lanjutkan Game / Game Baru langsung terlihat.
  const statusSebelumnya = useRef(statusAkun);
  useEffect(() => {
    const sebelum = statusSebelumnya.current;
    statusSebelumnya.current = statusAkun;
    if (sebelum !== "masuk" && statusAkun === "masuk" && activeModal === "akun") {
      const t = window.setTimeout(() => {
        if (useGameStore.getState().activeModal === "akun") setActiveModal("none");
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [statusAkun, activeModal, setActiveModal]);

  const totalBestScore = ROLE_IDS.reduce(
    (acc, r) => acc + (localBestScores[r] ?? 0),
    0,
  );

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto p-2.5 sm:p-3">
      {/* ======================================================================
          1. BARIS ATAS RINGKAS: Plakat Judul di Kiri Atas + Utilitas Kanan Atas
             (Hanya berada di atas dinding utara sehingga tidak menutupi karakter)
         ====================================================================== */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <header
          className="px-panel-slate px-masuk-turun flex items-center gap-2 px-3.5 py-2 text-left text-[var(--px-paper)]"
        >
          <div className="flex items-center border-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-1 pt-0.5 shadow-[inset_0_0_0_2px_var(--px-gold)]">
            <GameIconBadge size={40} />
          </div>

          <div>
            <h1
              className="font-judul text-xl font-bold tracking-wider text-[var(--px-paper)] sm:text-3xl"
              style={{ textShadow: "2px 2px 0 var(--px-ink)" }}
            >
              {GAME_TITLE}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="flex items-center gap-1 text-[var(--px-gold)]">
                <PixelIcon name="trophy" size={16} />
                <span className="font-pixel-num">{totalBestScore}</span>
              </span>
              <span className="text-[var(--px-steel)]">·</span>
              <span className="flex items-center gap-1 text-[var(--px-mint)]">
                <PixelIcon name="check" size={16} />
                <span className="font-pixel-num">
                  {completedRolesHistory.length}/{ROLE_IDS.length}
                </span>
              </span>
              <span className="text-[var(--px-steel)]">·</span>
              <span className="flex items-center gap-1 text-[var(--px-gold-hi)]">
                <PixelIcon name="medal" size={16} />
                <span className="font-pixel-num">
                  {unlockedBadges.length}/{dict.badges.previewList.length}
                </span>
              </span>
            </div>
          </div>
        </header>

        <div className="flex items-center gap-2">
          <PixelButton
            variant={username ? "secondary" : "slate"}
            sfxCue="panel_open"
            aria-label={dict.akun.judul}
            data-ui="tombol-akun"
            onClick={() => setActiveModal("akun")}
            className="max-w-[11rem] text-xs"
          >
            <PixelIcon name="lock" size={20} />
            <span className="truncate">{username ?? dict.akun.tombolMenu}</span>
          </PixelButton>

          <PixelButton
            variant={isMuted ? "warn" : "slate"}
            sfxCue="click"
            aria-label={dict.menu.muteAria}
            onClick={() => toggleMute()}
            className="text-xs"
          >
            <PixelIcon name="sound" size={20} />
            <span className="font-pixel-num hidden sm:inline">
              {isMuted ? "OFF" : "ON"}
            </span>
          </PixelButton>

          <PixelButton
            variant="slate"
            sfxCue="click"
            aria-label={dict.menu.fullscreenAria}
            onClick={toggleGameFullscreen}
            className="px-1.5"
          >
            <PixelIcon name="rotate" size={20} />
          </PixelButton>
        </div>
      </div>

      {/* ======================================================================
          2. PANGGUNG TERBUKA (~72% KIRI-TENGAH) + SATU KARTU MENU RAMPING DI KANAN
             Seluruh karakter staf & pasien di kanvas latar terlihat utuh tanpa tertutup!
         ====================================================================== */}
      <div className="my-auto flex w-full items-center justify-center sm:justify-end">
        <nav
          aria-label={pembukaMenuControl.menuUtamaAria}
          className="px-panel-clinical px-masuk-kanan flex w-full max-w-[320px] flex-col gap-2.5 p-3.5 text-left"
        >
          {/* Aksi utama: tamu langsung main (atau masuk akun); akun memilih Lanjutkan Game / Game Baru */}
          {statusAkun === "masuk" ? (
            <PilihanSimpanan onMulai={requestStartPlay} />
          ) : (
            <>
              <PixelButton
                variant="primary"
                sfxCue="confirm"
                align="between"
                onClick={requestStartPlay}
                className="min-h-14 w-full text-base sm:text-lg"
              >
                <span className="flex items-center gap-2.5">
                  <PixelIcon name="play" size={24} />
                  <span>{dict.menu.startPlay}</span>
                </span>
                <PixelIcon name="arrow-right" size={20} />
              </PixelButton>
              <PixelButton
                variant="slate"
                sfxCue="panel_open"
                align="left"
                data-ui="tombol-punya-akun"
                onClick={() => setActiveModal("akun")}
                className="w-full text-xs sm:text-sm"
              >
                <PixelIcon name="lock" size={20} />
                <span>{dict.menu.sudahPunyaAkun}</span>
              </PixelButton>
            </>
          )}

          <PixelButton
            variant="secondary"
            sfxCue="confirm"
            align="between"
            onClick={startTutorial}
            className="w-full text-xs sm:text-sm"
          >
            <span className="flex items-center gap-2">
              <PixelIcon name="rx" size={20} />
              <span>{dict.tutorial.menuButton}</span>
            </span>
            <span
              className={`border border-[var(--px-ink)] px-1.5 py-0.5 text-xs font-bold ${
                tutorialStatus === "selesai"
                  ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                  : "bg-[var(--px-gold)] text-[var(--px-ink)]"
              }`}
            >
              {tutorialStatus === "selesai"
                ? dict.menu.tutorialDoneTag
                : dict.menu.tutorialNewTag}
            </span>
          </PixelButton>

          <PixelButton
            variant="secondary"
            sfxCue="panel_open"
            align="between"
            onClick={() => setActiveModal("how_to_play")}
            className="w-full text-xs sm:text-sm"
          >
            <span className="flex items-center gap-2">
              <PixelIcon name="book" size={20} />
              <span>{dict.menu.howToPlay}</span>
            </span>
            <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-slate)] px-1.5 py-0.5 text-xs font-bold text-[var(--px-paper)]">
              [H]
            </span>
          </PixelButton>

          <div className="grid grid-cols-2 gap-2">
            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              align="left"
              onClick={() => setActiveModal("leaderboard")}
              className="text-xs"
            >
              <PixelIcon name="trophy" size={16} />
              <span>{dict.menu.leaderboard}</span>
            </PixelButton>

            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              align="left"
              onClick={() => setActiveModal("badges")}
              className="text-xs"
            >
              <PixelIcon name="medal" size={16} />
              <span>{dict.menu.badges}</span>
            </PixelButton>
          </div>

          <PixelButton
            variant="slate"
            sfxCue="panel_open"
            align="left"
            onClick={() => setActiveModal("settings")}
            className="w-full text-xs sm:text-sm"
          >
            <PixelIcon name="gear" size={20} />
            <span>{dict.menu.settings}</span>
          </PixelButton>

          <p className="border-t-2 border-[var(--px-sterile-shad)] pt-1.5 text-sm leading-snug text-[var(--px-ink-muted)]">
            {dict.common.educationalDisclaimer}
          </p>
        </nav>
      </div>

      <div className="pointer-events-none h-1" />
    </div>
  );
}

/** Dashboard setelah masuk akun: Lanjutkan Game (simpanan kampanye) atau Game Baru. */
function PilihanSimpanan({ onMulai }: { onMulai: () => void }) {
  const locale = useGameStore((s) => s.locale);
  const t = ambilTeks(locale).menu;
  const kampanye = useKampanyeStore((s) => s.kampanye);
  const disisihkan = useKampanyeStore((s) => s.simpananDisisihkan);
  const memuat = useKampanyeStore((s) => s.memuatSimpanan);
  const muatGame = useKampanyeStore((s) => s.muatGame);
  const siapkanGameBaru = useKampanyeStore((s) => s.siapkanGameBaru);
  const [konfirmasi, setKonfirmasi] = useState(false);

  const simpanan = kampanye ?? disisihkan;
  const hari = simpanan ? hariBerjalan(simpanan) : null;
  const adaProgres = simpanan !== null && simpanan.riwayat.length > 0;
  const bisaLanjut = simpanan !== null && hari !== null;

  const lanjutkan = () => {
    muatGame();
    onMulai();
  };
  const gameBaru = () => {
    if (adaProgres && hari !== null && !konfirmasi) {
      setKonfirmasi(true);
      return;
    }
    setKonfirmasi(false);
    siapkanGameBaru();
    onMulai();
  };

  const keterangan = memuat
    ? t.memuatSimpanan
    : bisaLanjut
      ? formatTeks(t.loadGameHari, { n: hari })
      : simpanan
        ? t.loadGameTamat
        : t.belumAdaSimpanan;

  return (
    <div className="flex flex-col gap-2" data-ui="pilihan-simpanan">
      <PixelButton
        variant="primary"
        sfxCue="confirm"
        align="between"
        data-ui="tombol-load-game"
        disabled={!bisaLanjut || memuat}
        onClick={lanjutkan}
        className="min-h-14 w-full text-base sm:text-lg"
      >
        <span className="flex items-center gap-2.5">
          <PixelIcon name="play" size={24} />
          <span className="flex flex-col items-start leading-tight">
            <span>{t.loadGame}</span>
            <span className="text-xs font-bold opacity-80" data-ui="keterangan-simpanan">
              {keterangan}
            </span>
          </span>
        </span>
        <PixelIcon name="arrow-right" size={20} />
      </PixelButton>

      {konfirmasi ? (
        <div
          className="flex flex-col gap-2 border-2 border-[var(--px-ink)] bg-[var(--px-paper)] p-2 text-sm text-[var(--px-ink)]"
          data-ui="konfirmasi-game-baru"
        >
          <p>{formatTeks(t.konfirmasiGameBaru, { n: hari ?? 1 })}</p>
          <div className="grid grid-cols-2 gap-2">
            <PixelButton variant="danger" sfxCue="confirm" onClick={gameBaru} className="text-xs">
              {t.yaGameBaru}
            </PixelButton>
            <PixelButton variant="secondary" sfxCue="click" onClick={() => setKonfirmasi(false)} className="text-xs">
              {t.batalGameBaru}
            </PixelButton>
          </div>
        </div>
      ) : (
        <PixelButton
          variant={bisaLanjut ? "secondary" : "primary"}
          sfxCue="confirm"
          align="between"
          data-ui="tombol-new-game"
          disabled={memuat}
          onClick={gameBaru}
          className="w-full text-sm sm:text-base"
        >
          <span className="flex items-center gap-2">
            <PixelIcon name="star-full" size={20} />
            <span>{t.newGame}</span>
          </span>
          <PixelIcon name="arrow-right" size={16} />
        </PixelButton>
      )}
    </div>
  );
}
