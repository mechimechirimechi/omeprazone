"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  DIFFICULTY_IDS,
  type DifficultyId,
  ROLE_IDS,
  type RoleId,
  SHIFT_LENGTH_IDS,
  type ShiftLengthId,
} from "@/lib/game/balance";
import {
  fetchLeaderboardScores,
  type LeaderboardEntry,
} from "@/lib/game/leaderboard-client";
import { useGameStore } from "@/lib/store/game-store";
import { HowToPlayBook } from "./HowToPlayBook";
import { ambilTeks, formatTeks } from "@/lib/teks";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  PixelVolumeControl,
} from "./ui/PixelUI";
import { TouchSettingsPanel } from "./TouchSettingsPanel";
import { AkunPanel } from "./AkunPanel";

export function MenuModals() {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const locale = useGameStore((s) => s.locale);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const isMuted = useGameStore((s) => s.isMuted);
  const visualHintsEnabled = useGameStore((s) => s.visualHintsEnabled);
  const setMusicVolume = useGameStore((s) => s.setMusicVolume);
  const setSfxVolume = useGameStore((s) => s.setSfxVolume);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setVisualHintsEnabled = useGameStore((s) => s.setVisualHintsEnabled);
  const resetLocalData = useGameStore((s) => s.resetLocalData);
  const startTutorial = useGameStore((s) => s.startTutorial);
  const skipTutorialOffer = useGameStore((s) => s.skipTutorialOffer);
  const unlockedBadges = useGameStore((s) => s.unlockedBadges);
  const leaderboardFilterPreset = useGameStore(
    (s) => s.leaderboardFilterPreset,
  );
  const setLeaderboardFilterPreset = useGameStore(
    (s) => s.setLeaderboardFilterPreset,
  );

  const lbRole = leaderboardFilterPreset.role;
  const lbDiff = leaderboardFilterPreset.difficulty;
  const lbLen = leaderboardFilterPreset.shiftLength;

  const [refreshNonce, setRefreshNonce] = useState(0);
  const [lbData, setLbData] = useState<{
    key: string;
    mode: "online" | "local";
    scores: LeaderboardEntry[];
  } | null>(null);

  const [resetDoneNotice, setResetDoneNotice] = useState(false);

  const dict = ambilTeks(locale);
  const activeQueryKey = `${lbRole}|${lbDiff}|${lbLen}|${refreshNonce}`;
  const lbLoading = activeModal === "leaderboard" && lbData?.key !== activeQueryKey;
  const lbScores = lbData?.scores ?? [];
  const lbMode = lbData?.mode ?? "local";

  const refreshLeaderboard = useCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, []);

  const setLbRole = (role: RoleId) =>
    setLeaderboardFilterPreset({ ...leaderboardFilterPreset, role });
  const setLbDiff = (difficulty: DifficultyId) =>
    setLeaderboardFilterPreset({ ...leaderboardFilterPreset, difficulty });
  const setLbLen = (shiftLength: ShiftLengthId) =>
    setLeaderboardFilterPreset({ ...leaderboardFilterPreset, shiftLength });

  useEffect(() => {
    if (activeModal !== "leaderboard") return;
    let cancelled = false;
    void fetchLeaderboardScores(lbRole, lbDiff, lbLen).then((res) => {
      if (cancelled) return;
      setLbData({
        key: activeQueryKey,
        scores: res.scores,
        mode: res.mode,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeModal, lbRole, lbDiff, lbLen, activeQueryKey]);

  const closeModal = () => {
    setResetDoneNotice(false);
    setActiveModal("none");
  };

  return (
    <AnimatePresence>
      {activeModal === "how_to_play" ? (
        <HowToPlayBook
          key="how-to-play-book"
          onClose={closeModal}
          onStartTutorial={startTutorial}
        />
      ) : activeModal !== "none" ? (
        <m.div
          key="menu-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={PIXEL_STEP_TRANSITION}
          data-ui-modal="true"
          className="px-safe-pad fixed inset-0 z-(--z-buku) flex items-center justify-center bg-[#121526]/85 p-3 sm:p-5"
          onClick={closeModal}
        >
          <m.div
            key={activeModal}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={PIXEL_STEP_TRANSITION}
            onClick={(e) => e.stopPropagation()}
            className="px-panel-clinical flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden text-left text-[#121526]"
          >
            {/* Header Konter Slate */}
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#121526] bg-[#214056] px-3 py-2 text-[#F2F4F7]">
              <div className="flex items-center gap-2 text-base font-bold">
                {activeModal === "tutorial_offer" && (
                  <>
                    <PixelIcon name="play" size={24} />
                    <span>{dict.tutorial.tawaranJudul}</span>
                  </>
                )}
                {activeModal === "leaderboard" && (
                  <>
                    <PixelIcon name="trophy" size={24} />
                    <span>{dict.leaderboard.title}</span>
                  </>
                )}
                {activeModal === "badges" && (
                  <>
                    <PixelIcon name="medal" size={24} />
                    <span>{dict.badges.title}</span>
                  </>
                )}
                {activeModal === "settings" && (
                  <>
                    <PixelIcon name="gear" size={24} />
                    <span>{dict.settings.title}</span>
                  </>
                )}
                {activeModal === "akun" && (
                  <>
                    <PixelIcon name="lock" size={24} />
                    <span>{dict.akun.judul}</span>
                  </>
                )}
              </div>

              <PixelButton
                variant="slate"
                sfxCue="panel_close"
                aria-label={dict.common.close}
                onClick={closeModal}
                className="px-1"
              >
                <PixelIcon name="close" size={16} />
              </PixelButton>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-3 text-sm sm:p-4">
              {activeModal === "tutorial_offer" && (
                <div className="space-y-3">
                  <div className="px-panel-rx flex items-start gap-3 p-3">
                    <span
                      aria-hidden="true"
                      className="pixel-art inline-block shrink-0 border-2 border-[#121526] bg-[#5BB393]"
                      style={{
                        width: "64px",
                        height: "64px",
                        backgroundImage: 'url("/assets/characters/don-idle.webp")',
                        backgroundRepeat: "no-repeat",
                        backgroundSize: "512px 64px",
                        backgroundPosition: "0px 0px",
                      }}
                    />
                    <p className="text-sm leading-relaxed text-[#121526]">
                      {dict.tutorial.tawaranIsi}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <PixelButton
                      variant="secondary"
                      sfxCue="click"
                      onClick={skipTutorialOffer}
                      className="text-sm"
                    >
                      <span>{dict.tutorial.tawaranLewati}</span>
                    </PixelButton>
                    <PixelButton
                      variant="primary"
                      sfxCue="confirm"
                      onClick={startTutorial}
                      className="text-sm"
                      autoFocus
                    >
                      <PixelIcon name="play" size={20} />
                      <span>{dict.tutorial.tawaranMulai}</span>
                    </PixelButton>
                  </div>
                </div>
              )}

              {activeModal === "leaderboard" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#273043]">
                      {dict.leaderboard.subtitle}
                    </p>
                    <div className="flex items-center gap-2">
                      <span
                        className={`border-2 border-[#121526] px-2 py-0.5 text-xs font-bold ${
                          lbMode === "online"
                            ? "bg-[#5BB393] text-[#121526]"
                            : "bg-[#E4B03E] text-[#121526]"
                        }`}
                      >
                        {lbMode === "online"
                          ? dict.leaderboard.onlineModeBadge
                          : dict.leaderboard.localModeBadge}
                      </span>
                      <PixelButton
                        variant="secondary"
                        sfxCue="click"
                        disabled={lbLoading}
                        onClick={refreshLeaderboard}
                        className="text-xs"
                      >
                        <span>{dict.leaderboard.refreshBtn}</span>
                      </PixelButton>
                    </div>
                  </div>

                  {/* Filter Unit */}
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_IDS.map((r) => (
                      <PixelButton
                        key={r}
                        variant="secondary"
                        selected={lbRole === r}
                        onClick={() => setLbRole(r)}
                        className="text-xs"
                      >
                        <span>{dict.roles[r].name}</span>
                      </PixelButton>
                    ))}
                  </div>

                  {/* Filter Kesulitan & Durasi */}
                  <div className="flex flex-wrap gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {DIFFICULTY_IDS.map((d) => (
                        <PixelButton
                          key={d}
                          variant="secondary"
                          selected={lbDiff === d}
                          onClick={() => setLbDiff(d)}
                          className="text-xs"
                        >
                          <span>{dict.difficulties[d].name}</span>
                        </PixelButton>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SHIFT_LENGTH_IDS.map((len) => (
                        <PixelButton
                          key={len}
                          variant="secondary"
                          selected={lbLen === len}
                          onClick={() => setLbLen(len)}
                          className="text-xs"
                        >
                          <span>{dict.shiftLengths[len].name}</span>
                        </PixelButton>
                      ))}
                    </div>
                  </div>

                  {/* Buku Tabel Top 20 Skor */}
                  <div className="px-inset p-0">
                    <div className="grid grid-cols-12 border-b-2 border-[#121526] bg-[#325D79] px-3 py-2 text-xs font-bold text-[#F2F4F7]">
                      <span className="col-span-2 sm:col-span-1">
                        {dict.leaderboard.colRank}
                      </span>
                      <span className="col-span-4 sm:col-span-5">
                        {dict.leaderboard.colPlayer}
                      </span>
                      <span className="col-span-2 text-right">
                        {dict.leaderboard.colScore}
                      </span>
                      <span className="col-span-2 text-right">
                        {dict.leaderboard.colServed}
                      </span>
                      <span className="col-span-2 text-right">
                        {dict.leaderboard.colMistakes}
                      </span>
                    </div>

                    {lbLoading ? (
                      <div className="p-4 text-left text-xs font-bold text-[#325D79]">
                        {dict.leaderboard.loadingState}
                      </div>
                    ) : lbScores.length === 0 ? (
                      <div className="p-4 text-left text-xs text-[#273043]">
                        {dict.leaderboard.emptyState}
                      </div>
                    ) : (
                      <div className="divide-y divide-[#C3CCD6]">
                        {lbScores.map((row, idx) => {
                          const rank = idx + 1;
                          const isTop3 = rank <= 3;
                          return (
                            <div
                              key={row.id}
                              className={`grid grid-cols-12 items-center px-3 py-2 text-xs ${
                                rank === 1
                                  ? "bg-[#F4C76B]/35"
                                  : idx % 2 === 1
                                    ? "bg-[#F2F4F7]"
                                    : "bg-[#DDE3EA]"
                              }`}
                            >
                              <span className="font-pixel-num col-span-2 font-bold sm:col-span-1">
                                <span
                                  className={`inline-block border border-[#121526] px-1.5 py-0.5 text-xs ${
                                    rank === 1
                                      ? "bg-[#E4B03E] text-[#121526]"
                                      : isTop3
                                        ? "bg-[#5BB393] text-[#121526]"
                                        : "bg-[#C3CCD6] text-[#273043]"
                                  }`}
                                >
                                  {rank}
                                </span>
                              </span>
                              <span className="col-span-4 truncate font-bold text-[#121526] sm:col-span-5">
                                {row.player_name}
                              </span>
                              <span className="font-pixel-num col-span-2 text-right font-bold text-[#214056]">
                                {row.score}
                              </span>
                              <span className="font-pixel-num col-span-2 text-right font-bold text-[#469679]">
                                {row.served}
                              </span>
                              <span className="font-pixel-num col-span-2 text-right font-bold text-[#C83E37]">
                                {row.mistakes}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeModal === "badges" && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#273043]">
                      {dict.badges.subtitle}
                    </p>
                    <span className="font-pixel-num border-2 border-[#121526] bg-[#E4B03E] px-2 py-0.5 text-xs font-bold text-[#121526]">
                      {formatTeks(dict.badges.progressCounter, {
                        unlocked: unlockedBadges.length,
                        total: dict.badges.previewList.length,
                      })}
                    </span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {dict.badges.previewList.map((badge) => {
                      const unlocked = unlockedBadges.includes(badge.id);
                      return (
                        <div
                          key={badge.id}
                          className="px-inset flex items-start gap-2.5 p-2"
                        >
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#121526] ${
                              unlocked ? "bg-[#5BB393]" : "bg-[#C3CCD6]"
                            }`}
                          >
                            <PixelIcon
                              name={unlocked ? "medal" : "lock"}
                              size={24}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <h4 className="truncate text-xs font-bold text-[#121526]">
                                {badge.title}
                              </h4>
                              <span
                                className={`shrink-0 border border-[#121526] px-1.5 py-0.5 text-xs font-bold ${
                                  unlocked
                                    ? "bg-[#E4B03E] text-[#121526]"
                                    : "bg-[#C3CCD6] text-[#273043]"
                                }`}
                              >
                                {unlocked
                                  ? dict.badges.unlockedLabel
                                  : dict.badges.lockedLabel}
                              </span>
                            </div>
                            <p className="mt-1 text-sm leading-snug text-[#273043]">
                              {badge.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeModal === "akun" && <AkunPanel />}

              {activeModal === "settings" && (
                <div className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-12">
                    {/* Kolom Kiri (7): Suara & Efek Kilau/Kedip */}
                    <div className="space-y-3 sm:col-span-7">
                      <div className="px-inset space-y-3 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C3CCD6] pb-2">
                          <div className="text-xs font-bold text-[#121526]">
                            <span>{dict.settings.muteShortcutLabel}: </span>
                            <span
                              className={
                                isMuted ? "text-[#C83E37]" : "text-[#469679]"
                              }
                            >
                              {isMuted
                                ? dict.settings.muteStateMuted
                                : dict.settings.muteStateActive}
                            </span>
                          </div>
                          <PixelButton
                            variant={isMuted ? "warn" : "secondary"}
                            sfxCue="click"
                            onClick={() => toggleMute()}
                            className="text-xs"
                          >
                            <PixelIcon name="sound" size={16} />
                            <span>
                              {isMuted
                                ? dict.settings.toggleMuteButtonOn
                                : dict.settings.toggleMuteButtonOff}
                            </span>
                          </PixelButton>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#121526]">
                            <span className="flex items-center gap-1.5">
                              <PixelIcon name="sound" size={16} />
                              <span>{dict.settings.musicVolumeLabel}</span>
                            </span>
                            <span className="font-pixel-num text-[#325D79]">
                              {isMuted ? 0 : musicVolume}%
                            </span>
                          </div>
                          <PixelVolumeControl
                            value={musicVolume}
                            onChange={setMusicVolume}
                            decreaseLabel={`${dict.settings.decreaseVolumeAria} ${dict.settings.musicVolumeLabel}`}
                            increaseLabel={`${dict.settings.increaseVolumeAria} ${dict.settings.musicVolumeLabel}`}
                          />
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#121526]">
                            <span className="flex items-center gap-1.5">
                              <PixelIcon name="sound" size={16} />
                              <span>{dict.settings.sfxVolumeLabel}</span>
                            </span>
                            <span className="font-pixel-num text-[#325D79]">
                              {isMuted ? 0 : sfxVolume}%
                            </span>
                          </div>
                          <PixelVolumeControl
                            value={sfxVolume}
                            onChange={setSfxVolume}
                            decreaseLabel={`${dict.settings.decreaseVolumeAria} ${dict.settings.sfxVolumeLabel}`}
                            increaseLabel={`${dict.settings.increaseVolumeAria} ${dict.settings.sfxVolumeLabel}`}
                          />
                        </div>
                      </div>

                      {/* Aksesibilitas: Efek Kilau & Kedip */}
                      <div className="px-inset space-y-2 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#121526]">
                            <PixelIcon name="star-full" size={16} />
                            <span>{dict.settings.visualHintsLabel}</span>
                          </div>
                          <div className="flex gap-1.5">
                            <PixelButton
                              variant="secondary"
                              selected={visualHintsEnabled}
                              sfxCue="click"
                              onClick={() => setVisualHintsEnabled(true)}
                              className="text-xs"
                            >
                              <span>{dict.settings.visualHintsOn}</span>
                            </PixelButton>
                            <PixelButton
                              variant="secondary"
                              selected={!visualHintsEnabled}
                              sfxCue="click"
                              onClick={() => setVisualHintsEnabled(false)}
                              className="text-xs"
                            >
                              <span>{dict.settings.visualHintsOff}</span>
                            </PixelButton>
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed text-[#273043]">
                          {dict.settings.visualHintsDesc}
                        </p>
                      </div>
                    </div>

                    {/* Kolom Kanan (5): Ringkasan Kontrol PC & Sentuh */}
                    <div className="px-inset space-y-2 p-3 sm:col-span-5">
                      <div className="border-b border-[#C3CCD6] pb-1.5 text-xs font-bold text-[#214056]">
                        {dict.controlsSummary.title}
                      </div>
                      <div className="space-y-2 text-xs">
                        {dict.controlsSummary.rows.map((row) => (
                          <div
                            key={row.keys}
                            className="border-b border-[#C3CCD6]/70 pb-1.5 last:border-b-0 last:pb-0"
                          >
                            <span className="font-pixel-num inline-block border border-[#121526] bg-[#325D79] px-1.5 py-0.5 text-xs font-bold text-[#F2F4F7]">
                              {row.keys}
                            </span>
                            <div className="mt-0.5 text-xs text-[#273043]">
                              {row.action}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <TouchSettingsPanel />

                  {/* Ulangi tutorial Kasir yang dipandu */}
                  <div className="px-inset flex flex-wrap items-center justify-between gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#121526]">
                        <PixelIcon name="play" size={16} />
                        <span>{dict.tutorial.pengaturanJudul}</span>
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#273043]">
                        {dict.tutorial.pengaturanDesc}
                      </p>
                    </div>
                    <PixelButton
                      variant="secondary"
                      sfxCue="confirm"
                      onClick={startTutorial}
                      className="text-xs"
                    >
                      <span>{dict.tutorial.pengaturanTombol}</span>
                    </PixelButton>
                  </div>

                  <div className="px-panel-alert flex flex-wrap items-center justify-between gap-3 p-2.5">
                    <div>
                      <div className="text-xs font-bold tracking-wide text-[#962823]">
                        {dict.settings.resetLocalDataLabel}
                      </div>
                      {resetDoneNotice ? (
                        <p className="mt-0.5 text-sm font-bold text-[#469679]">
                          {dict.settings.resetConfirmDone}
                        </p>
                      ) : null}
                    </div>
                    <PixelButton
                      variant="danger"
                      sfxCue="error"
                      onClick={() => {
                        resetLocalData();
                        setResetDoneNotice(true);
                      }}
                      className="text-xs"
                    >
                      <span>{dict.settings.resetLocalDataButton}</span>
                    </PixelButton>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Satu Aksi Tutup */}
            <div className="flex justify-end border-t-2 border-[#C3CCD6] bg-[#DDE3EA] px-3 py-2">
              <PixelButton
                variant="primary"
                sfxCue="panel_close"
                onClick={closeModal}
                className="text-xs"
              >
                <span>{dict.common.close}</span>
              </PixelButton>
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
