"use client";

import { useEffect, useState } from "react";
import { m } from "framer-motion";
import { playUiSfx } from "@/lib/game/audio";
import { spritePemain } from "@/lib/game/balance";
import type { ShiftRecapData } from "@/lib/game/gameplay-types";
import {
  getSavedPlayerName,
  sanitizeClientPlayerName,
  submitLeaderboardScore,
} from "@/lib/game/leaderboard-client";
import { formatTemplate, getDictionary } from "@/lib/i18n";
import { totalBintang, totalSkor } from "@/lib/game/kampanye";
import { useGameStore } from "@/lib/store/game-store";
import { useKampanyeStore } from "@/lib/store/kampanye-store";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
} from "./ui/PixelUI";
import { TalkingBust } from "./TalkingBust";

interface ShiftRecapModalProps {
  recap: ShiftRecapData;
  onPlayAgain: () => void;
  onChangeSetup: () => void;
  onBackToMenu: () => void;
}

export function ShiftRecapModal({
  recap,
  onPlayAgain,
  onChangeSetup,
  onBackToMenu,
}: ShiftRecapModalProps) {
  const dict = getDictionary();
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const openLeaderboardFromRecap = useGameStore(
    (s) => s.openLeaderboardFromRecap,
  );

  const username = useGameStore((s) => s.username);
  const sudahMasuk = useGameStore((s) => s.statusAkun === "masuk");
  const [playerName, setPlayerName] = useState<string>(() =>
    getSavedPlayerName(),
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<
    | { status: "idle" }
    | { status: "error"; message: string }
    | { status: "done"; mode: "online" | "local"; perluMasuk: boolean }
  >({ status: "idle" });

  const hasilHari = useKampanyeStore((s) => s.hasilTerakhir);
  const k = dict.kampanye;
  const labelUtama = !hasilHari
    ? dict.recap.playAgainBtn
    : hasilHari.tamat
      ? k.rekap.tamat
      : hasilHari.lulus
        ? formatTemplate(k.rekap.lanjut, { n: hasilHari.hari + 1 })
        : formatTemplate(k.rekap.ulangi, { n: hasilHari.hari });
  const aksiUtama = hasilHari?.tamat ? onChangeSetup : onPlayAgain;

  const sb = recap.scoreBreakdown;
  const isGameOver = recap.earlyGameOverReason !== null;

  useEffect(() => {
    playUiSfx(isGameOver ? "error" : "reward", sfxVolume);
  }, [isGameOver, sfxVolume]);

  const title =
    recap.earlyGameOverReason === "tenaga_habis"
      ? dict.recap.titleGameOverTenaga
      : recap.earlyGameOverReason === "moral_habis"
        ? dict.recap.titleGameOverMoral
        : recap.earlyGameOverReason === "kacau_penuh"
          ? dict.recap.titleGameOverKacau
          : dict.recap.titleSuccess;

  const unlockedBadgeItems = dict.badges.previewList.filter((b) =>
    recap.newlyUnlockedBadges.includes(b.id as never),
  );

  const handleScoreSubmit = async () => {
    const clean = sudahMasuk && username ? username : sanitizeClientPlayerName(playerName);
    if (clean.length < 1 || clean.length > 20) {
      playUiSfx("error", sfxVolume);
      setSubmitState({
        status: "error",
        message: dict.recap.submitNameError,
      });
      return;
    }

    setSubmitting(true);
    setSubmitState({ status: "idle" });

    const res = await submitLeaderboardScore({
      player_name: clean,
      character_id: selectedCharacter,
      role: recap.role,
      difficulty: recap.difficulty,
      shift_length: recap.shiftLength,
      score: sb.finalScore,
      served: recap.served,
      mistakes: recap.mistakes,
      rincian: {
        benar: recap.correctAnswers,
        pertanyaan: recap.totalQuestions,
        stat: recap.finalStats,
        akhir_dini: recap.earlyGameOverReason,
        detik_main: recap.logAksi.detikMain,
        waktu_layani: recap.logAksi.waktuLayani,
        waktu_salah: recap.logAksi.waktuSalah,
      },
    }, sudahMasuk);

    setSubmitting(false);

    if (!res.ok) {
      playUiSfx("error", sfxVolume);
      setSubmitState({
        status: "error",
        message: res.errorMessage ?? dict.recap.submitNameError,
      });
      return;
    }

    playUiSfx("reward", sfxVolume);
    setSubmitState({ status: "done", mode: res.mode, perluMasuk: Boolean(res.perluMasuk) });
  };

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={PIXEL_STEP_TRANSITION}
      data-ui-modal="true"
          className="px-safe-pad fixed inset-0 z-(--z-buku) flex items-center justify-center overflow-y-auto bg-[var(--px-ink)]/90 p-2 sm:p-3"
    >
      <m.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={PIXEL_STEP_TRANSITION}
        className="grid max-h-full w-full max-w-4xl gap-2 overflow-y-auto text-left sm:grid-cols-12"
      >
        {/* KOLOM KIRI (5 kolom): Stempel Hasil, Bintang Pixel, Skor Akhir, & Stat Akhir */}
        <section className="px-panel-slate flex flex-col justify-between space-y-2 p-3 text-[var(--px-paper)] sm:col-span-5 sm:p-3">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`border-2 border-[var(--px-ink)] px-2 py-0.5 text-xs font-bold ${
                  isGameOver
                    ? "bg-[var(--px-red)] text-[var(--px-paper)]"
                    : "bg-[var(--px-mint)] text-[var(--px-ink)]"
                }`}
              >
                {isGameOver
                  ? dict.recap.earlyGameOverBadge
                  : dict.recap.shiftCompleteBadge}
              </span>

              {recap.isNewPersonalBest ? (
                <span className="border-2 border-[var(--px-ink)] bg-[var(--px-gold)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]">
                  {dict.recap.personalBestTag}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <TalkingBust
                id={spritePemain(selectedCharacter, recap.role)}
                size={56}
                talking={false}
                ekspresi={isGameOver ? "kesal" : "biasa"}
                className="max-sm:hidden"
              />
              <h2 className="min-w-0 text-lg font-bold leading-snug text-[var(--px-paper)] sm:text-xl">
                {title}
              </h2>
            </div>
            <p className="text-sm font-bold text-[var(--px-mint-hi)]">
              {formatTemplate(dict.recap.subtitleSummary, {
                role: dict.roles[recap.role].name,
                difficulty: dict.difficulties[recap.difficulty].name,
                length: dict.shiftLengths[recap.shiftLength].name,
              })}
            </p>

            {/* Plakat Bintang Pixel & Skor Utama */}
            <div className="px-inset-dark flex items-center justify-between p-2.5">
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((idx) => (
                  <PixelIcon
                    key={idx}
                    name={idx <= sb.stars ? "star-full" : "star-empty"}
                    size={32}
                  />
                ))}
              </div>
              <div className="text-right">
                <div className="text-xs font-bold tracking-wider text-[var(--px-sterile-shad)]">
                  {dict.recap.totalScoreLabel}
                </div>
                <div className="font-pixel-num text-2xl font-bold text-[var(--px-gold)]">
                  {sb.finalScore}
                </div>
              </div>
            </div>
          </div>

          {/* Stat Akhir Shift */}
          <div className="px-inset-dark space-y-1 p-2.5 text-xs">
            <div className="mb-1 text-xs font-bold tracking-wider text-[var(--px-mint-hi)]">
              {dict.recap.finalStatsTitle}
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--px-sterile)]">{dict.hud.tenaga}</span>
              <span className="font-pixel-num font-bold text-[var(--px-paper)]">
                {recap.finalStats.tenaga}/100
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--px-sterile)]">{dict.hud.stamina}</span>
              <span className="font-pixel-num font-bold text-[var(--px-paper)]">
                {recap.finalStats.stamina}/100
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--px-sterile)]">{dict.hud.moral}</span>
              <span className="font-pixel-num font-bold text-[var(--px-paper)]">
                {recap.finalStats.moral}/100
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--px-sterile)]">{dict.hud.uang}</span>
              <span className="font-pixel-num font-bold text-[var(--px-gold)]">
                {recap.finalStats.uang}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--px-sterile)]">{dict.hud.kacau}</span>
              <span className="font-pixel-num font-bold text-[var(--px-paper)]">
                {recap.finalStats.kacau}/100
              </span>
            </div>
          </div>
        </section>

        {/* KOLOM KANAN (7 kolom): Buku Besar Kinerja, Kirim Skor Leaderboard, Lencana, & Aksi */}
        <section className="px-panel-clinical flex flex-col justify-between space-y-2.5 p-3 text-[var(--px-ink)] sm:col-span-7 sm:p-3">
          <div className="space-y-2.5">
            {/* Ringkasan Kinerja Pelayanan */}
            <div className="px-inset p-2 text-xs">
              <h3 className="mb-1 text-xs font-bold tracking-wider text-[var(--px-slate)]">
                {dict.recap.metricsTitle}
              </h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.servedLabel}
                  </span>
                  <span className="font-pixel-num font-bold text-[var(--px-ink)]">
                    {recap.served}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.mistakesLabel}
                  </span>
                  <span className="font-pixel-num font-bold text-[var(--px-red)]">
                    {recap.mistakes}
                  </span>
                </div>
                {recap.totalQuestions > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-[var(--px-ink-muted)]">
                      {dict.recap.counselingLabel}
                    </span>
                    <span className="font-pixel-num font-bold text-[var(--px-ink)]">
                      {recap.correctAnswers}/{recap.totalQuestions}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.accuracyLabel}
                  </span>
                  <span className="font-pixel-num font-bold text-[var(--px-ink)]">
                    {sb.accuracyPercent}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.walkoutsLabel}
                  </span>
                  <span className="font-pixel-num font-bold text-[var(--px-ink)]">
                    {recap.walkouts}
                  </span>
                </div>
              </div>
            </div>

            {/* Rincian Perhitungan Skor */}
            <div className="px-inset space-y-0.5 p-2 text-xs">
              <h3 className="mb-1 text-xs font-bold tracking-wider text-[var(--px-slate)]">
                {dict.recap.scoreBreakdownTitle}
              </h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.scoreServedRow}
                  </span>
                  <span className="font-pixel-num font-bold">
                    +{sb.servedPoints}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.scoreCounselingRow}
                  </span>
                  <span className="font-pixel-num font-bold">
                    +{sb.counselingPoints}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.scoreAccuracyRow}
                  </span>
                  <span className="font-pixel-num font-bold">
                    +{sb.accuracyBonus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.scoreRemainingStatsRow}
                  </span>
                  <span className="font-pixel-num font-bold">
                    +{sb.remainingStatsPoints}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.scoreMoneyRow}
                  </span>
                  <span className="font-pixel-num font-bold">
                    +{sb.moneyPoints}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--px-ink-muted)]">
                    {dict.recap.scorePenaltyRow}
                  </span>
                  <span className="font-pixel-num font-bold text-[var(--px-red)]">
                    -{sb.mistakePenalty}
                  </span>
                </div>
              </div>
              <div className="flex justify-between border-t border-[var(--px-sterile-shad)] pt-1">
                <span className="text-[var(--px-ink-muted)]">
                  {dict.recap.scoreMultiplierRow}
                </span>
                <span className="font-pixel-num font-bold text-[var(--px-slate)]">
                  ×{sb.difficultyMultiplier} · ×{sb.shiftLengthMultiplier}
                  {sb.earlyGameOverApplied
                    ? ` · ${dict.recap.scoreEarlyPenaltyNote}`
                    : ""}
                </span>
              </div>
            </div>

            {/* Lencana Baru */}
            <div className="px-panel-rx p-2">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[var(--px-ink)]">
                <PixelIcon name="medal" size={20} />
                <span>{dict.recap.newBadgesTitle}</span>
              </div>
              {unlockedBadgeItems.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {unlockedBadgeItems.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1.5 border-2 border-[var(--px-ink)] bg-[var(--px-gold)] px-2 py-0.5 text-xs font-bold text-[var(--px-ink)]"
                    >
                      <PixelIcon name="medal" size={16} />
                      <span>{b.title}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--px-ink-muted)]">
                  {dict.recap.noNewBadgesNote}
                </p>
              )}
            </div>

            {/* Formulir Pengiriman Skor ke Papan Peringkat (Fase 4: 1-20 Karakter -> POST /api/scores + Fallback Lokal) */}
            <div className="px-inset space-y-2 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--px-slate-shad)]">
                <PixelIcon name="trophy" size={16} />
                <span>{dict.recap.submitBoxTitle}</span>
              </div>

              {submitState.status === "done" ? (
                <div className="space-y-2">
                  <div
                    data-ui="hasil-kirim-skor"
                    data-mode={submitState.mode}
                    className="border-2 border-[var(--px-ink)] bg-[var(--px-mint)] px-2.5 py-1.5 text-xs font-bold text-[var(--px-ink)]"
                  >
                    {submitState.mode === "online"
                      ? dict.recap.submittedOnlineNotice
                      : dict.recap.submittedLocalNotice}
                  </div>
                  {submitState.perluMasuk ? (
                    <p data-ui="skor-perlu-masuk" className="text-xs font-bold text-[var(--px-slate-shad)]">
                      {dict.akun.skorPerluMasuk}
                    </p>
                  ) : null}
                  <PixelButton
                    variant="secondary"
                    sfxCue="panel_open"
                    align="left"
                    onClick={() =>
                      openLeaderboardFromRecap(
                        recap.role,
                        recap.difficulty,
                        recap.shiftLength,
                      )
                    }
                    className="w-full text-xs"
                  >
                    <PixelIcon name="trophy" size={16} />
                    <span>{dict.recap.viewLeaderboardBtn}</span>
                  </PixelButton>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {sudahMasuk && username ? (
                    <p data-ui="skor-sebagai" className="text-xs font-bold text-[var(--px-slate-shad)]">
                      {formatTemplate(dict.akun.skorSebagai, { username })}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--px-ink-muted)]">{dict.akun.skorPerluMasuk}</p>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    {sudahMasuk && username ? null : (
                    <input
                      type="text"
                      maxLength={20}
                      value={playerName}
                      placeholder={dict.recap.playerNamePlaceholder}
                      onChange={(e) => setPlayerName(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Enter" && !submitting) {
                          void handleScoreSubmit();
                        }
                      }}
                      className="px-text-input flex-1 px-2 text-xs sm:text-sm"
                    />
                    )}
                    <PixelButton
                      variant="secondary"
                      sfxCue="confirm"
                      disabled={submitting}
                      onClick={() => void handleScoreSubmit()}
                      className="shrink-0 text-xs"
                    >
                      <PixelIcon name="trophy" size={16} />
                      <span>
                        {submitting
                          ? dict.recap.submittingScoreBtn
                          : dict.recap.submitScoreBtn}
                      </span>
                    </PixelButton>
                  </div>

                  {submitState.status === "error" ? (
                    <p className="text-sm font-bold text-[var(--px-red)]">
                      {submitState.message}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {hasilHari ? <RekapKampanye /> : null}

          {/* Baris Tombol: 1 Aksi Utama (Main Shift Lagi / Lanjut Hari) + 2 Aksi Sekunder */}
          <div className="space-y-2 border-t-2 border-[var(--px-sterile-shad)] pt-2">
            <PixelButton
              variant="primary"
              sfxCue="confirm"
              align="between"
              onClick={aksiUtama}
              data-ui="rekap-aksi-utama"
              className="w-full text-sm"
            >
              <span className="flex items-center gap-2">
                <PixelIcon name="play" size={20} />
                <span>{labelUtama}</span>
              </span>
              <PixelIcon name="arrow-right" size={20} />
            </PixelButton>

            <div className="grid grid-cols-12 gap-2">
              <PixelButton
                variant="secondary"
                sfxCue="click"
                align="left"
                onClick={onChangeSetup}
                className="col-span-7 text-xs"
              >
                <PixelIcon name="gear" size={16} />
                <span>{dict.recap.changeUnitBtn}</span>
              </PixelButton>

              <PixelButton
                variant="slate"
                sfxCue="cancel"
                align="left"
                onClick={onBackToMenu}
                className="col-span-5 text-xs"
              >
                <PixelIcon name="arrow-left" size={16} />
                <span>{dict.recap.backToMenuBtn}</span>
              </PixelButton>
            </div>
          </div>
        </section>
      </m.div>
    </m.div>
  );
}

/** Blok rekap kampanye: hasil hari, simpan manual/otomatis, atau ringkasan tamat. */
function RekapKampanye() {
  const dict = getDictionary();
  const k = dict.kampanye;
  const r = k.rekap;
  const hasil = useKampanyeStore((s) => s.hasilTerakhir);
  const kampanye = useKampanyeStore((s) => s.kampanye);
  const akunMasuk = useKampanyeStore((s) => s.akunMasuk);
  const statusSimpan = useKampanyeStore((s) => s.statusSimpan);
  const belumDisimpan = useKampanyeStore((s) => s.belumDisimpan);
  const simpanSekarang = useKampanyeStore((s) => s.simpanSekarang);
  if (!hasil) return null;

  const statusTeks =
    statusSimpan === "menyimpan"
      ? r.menyimpan
      : statusSimpan === "gagal"
        ? r.gagalSimpan
        : !belumDisimpan
          ? hasil.disimpanOtomatis
            ? r.autoTersimpan
            : r.tersimpan
          : null;

  return (
    <div
      data-ui="rekap-kampanye"
      data-lulus={hasil.lulus ? "true" : "false"}
      className={`space-y-1.5 border-2 border-[var(--px-ink)] p-2 text-sm text-[var(--px-ink)] ${hasil.lulus ? "bg-[var(--px-mint-hi)]" : "bg-[var(--px-red-tint)]"}`}
    >
      <p className="font-bold">
        {formatTemplate(hasil.lulus ? r.lulus : r.gagal, { n: hasil.hari })}
      </p>
      {!hasil.lulus ? <p className="text-xs">{formatTemplate(r.gagalTeks, { n: hasil.hari })}</p> : null}
      {hasil.tamat && kampanye ? (
        <p className="text-xs">
          {formatTemplate(k.tamatTeks, { skor: totalSkor(kampanye), bintang: totalBintang(kampanye) })}
        </p>
      ) : null}
      {hasil.lulus ? (
        akunMasuk ? (
          <div className="flex flex-wrap items-center gap-2">
            {belumDisimpan || statusSimpan === "gagal" ? (
              <PixelButton
                variant="secondary"
                sfxCue="confirm"
                disabled={statusSimpan === "menyimpan"}
                onClick={() => void simpanSekarang()}
                data-ui="rekap-simpan"
                className="text-xs"
              >
                <PixelIcon name="check" size={16} />
                <span>{r.simpan}</span>
              </PixelButton>
            ) : null}
            {statusTeks ? (
              <span role="status" className="text-xs font-bold">
                {statusTeks}
              </span>
            ) : null}
          </div>
        ) : (
          <p className="text-xs font-bold text-[var(--px-slate-shad)]">{r.perluMasuk}</p>
        )
      ) : null}
    </div>
  );
}
