"use client";

import { create } from "zustand";
import type { BadgeId } from "@/lib/game/badges";
import {
  type CharacterId,
  type DifficultyId,
  ROLE_IDS,
  type RoleId,
  SHIFT_CLOCK_BALANCE,
  type ShiftLengthId,
  STAT_BALANCE,
  TUTORIAL_BALANCE,
} from "@/lib/game/balance";
import type {
  ActiveGameplayModal,
  ActiveOrderHudChip,
  ShiftRecapData,
  TupoksiHudItem,
} from "@/lib/game/gameplay-types";
import { enterGameFullscreen } from "@/lib/game/fullscreen";
import { clearLocalLeaderboardStorage } from "@/lib/game/leaderboard-client";
import { ambilAkun, keluarAkun, muatProgresAkun, simpanProgresAkun } from "@/lib/auth/klien";
import {
  gabungProgres,
  KUNCI_PROGRES_RESEP,
  muatProgresLokal,
  normalisasiProgres,
  progresKosong,
  type ProgresResep,
  simpanProgresLokal,
} from "@/lib/game/resep-progress";
import type { EarlyGameOverReason } from "@/lib/game/stats";
import type { TutorialHudView } from "@/lib/game/tutorial";
import type { Locale } from "@/lib/i18n";
import { pembukaRoleDefaultTasks } from "@/lib/i18n/id-pembuka";
import { useKampanyeStore } from "./kampanye-store";

export type AppScreen = "loading" | "menu" | "setup" | "playing";
export type LobbySpotlightId =
  | "susi"
  | "don"
  | "towa"
  | "ciel"
  | "sooda"
  | "ezra";
export type MenuModalId =
  | "none"
  | "how_to_play"
  | "leaderboard"
  | "badges"
  | "settings"
  | "tutorial_offer"
  | "akun"
  /** HP dalam game: bukan modal menu biasa, digambar oleh `PonselGame` di atas panggung. */
  | "ponsel";

/** Status akun: memuat (cek sesi), tamu, atau masuk dengan username. */
export type StatusAkun = "memuat" | "tamu" | "masuk";

/** Status tutorial tersimpan: belum pernah, selesai dimainkan, atau sengaja dilewati. */
export type TutorialStatus = "belum" | "selesai" | "dilewati";

export interface HudSnapshot {
  clockMinutes: number;
  tenaga: number;
  stamina: number;
  moral: number;
  uang: number;
  kacau: number;
  served: number;
  mistakes: number;
  queuedCount: number;
  currentTaskText: string;
  activeOrderChip: ActiveOrderHudChip | null;
  carriedItemLabel: string | null;
  activeModal: ActiveGameplayModal;
  toastText: string | null;
  paused: boolean;
  recap: ShiftRecapData | null;
  /** Ruangan ini punya Lab Racik (tombol buku resep saku tampil di HUD). */
  adaLabRacik: boolean;
  /** Ada resep baru yang belum dilihat di buku resep saku (kilau di tombol). */
  resepBaru: boolean;
  /** Langkah tutorial aktif (null di permainan biasa). */
  tutorial: TutorialHudView | null;
  /** Daftar tupoksi unit aktif (icon-first + centang progres). */
  tupoksi?: readonly TupoksiHudItem[];
  /** Pesanan racikan aktif saat ini agar otomatis dipin di Buku Resep HP. */
  resepAktifRacik?: { kode: string; resepId: string; kali: number } | null;
  /** Id resep yang sudah terbuka lewat pencapaian (Buku Resep di HP terbuka bertahap). */
  resepTerbuka?: readonly string[];
  /** Status cutscene panduan otomatis (true = hidup, false = dilewati). */
  panduanOtomatisAktif?: boolean;
}

let kunciHudTerakhir = "";

/** Progres akun dikirim paling sering sekali per 2 detik (server juga membatasi per akun). */
let pewaktuProgresAkun: ReturnType<typeof setTimeout> | null = null;
function jadwalkanSimpanProgresAkun(progres: ProgresResep): void {
  if (pewaktuProgresAkun) clearTimeout(pewaktuProgresAkun);
  pewaktuProgresAkun = setTimeout(() => {
    pewaktuProgresAkun = null;
    void simpanProgresAkun(progres);
  }, 2000);
}

const STORAGE_KEYS = {
  musicVolume: "fc_music_vol_v1",
  sfxVolume: "fc_sfx_vol_v1",
  muted: "fc_muted_v1",
  visualHints: "fc_visual_hints_v1",
  bestScores: "fc_best_scores_v1",
  badges: "fc_badges_v1",
  completedRoles: "fc_completed_roles_v1",
  tutorialStatus: "fc_tutorial_status_v1",
} as const;

export interface GameUiState {
  screen: AppScreen;
  activeModal: MenuModalId;
  /** HP karakter (Buku Resep Perpustakaan Online & Daftar Tupoksi) — bisa dibuka kapan saja saat bermain, termasuk di dalam Lab Racik. */
  hpOpen: boolean;
  setHpOpen: (open: boolean) => void;
  toggleHpOpen: () => void;
  loadProgress: number;
  assetsReady: boolean;
  portraitDismissed: boolean;

  locale: Locale;
  musicVolume: number;
  sfxVolume: number;
  isMuted: boolean;
  visualHintsEnabled: boolean;
  tutorialStatus: TutorialStatus;
  /** true saat sesi bermain yang sedang berjalan adalah tutorial Kasir. */
  tutorialMode: boolean;
  /**
   * Tirai transisi layar penuh: `tutup` saat menutup layar lama, `buka` saat membuka layar baru.
   * Dipakai agar akhir tutorial tidak langsung "patah" ke pemilihan shift.
   */
  tiraiTransisi: { jenis: "tutorial_selesai" | "tutorial_dilewati"; fase: "tutup" | "buka" } | null;

  selectedCharacter: CharacterId;
  lobbySpotlightId: LobbySpotlightId;
  selectedRole: RoleId;
  selectedDifficulty: DifficultyId;
  selectedShiftLength: ShiftLengthId;
  sessionRunId: number;

  localBestScores: Partial<Record<RoleId, number>>;
  unlockedBadges: string[];
  completedRolesHistory: RoleId[];
  /** Progres buku resep Lab Racik (tamu: localStorage; akun: disinkronkan ke server). */
  progresResep: ProgresResep;
  setProgresResep: (progres: ProgresResep) => void;
  statusAkun: StatusAkun;
  username: string | null;
  /** Cek sesi di server (cookie HttpOnly) lalu sinkronkan progres bila masuk. */
  muatAkun: () => Promise<void>;
  /** Dipanggil setelah login/daftar berhasil: gabungkan progres lokal dengan progres akun. */
  setAkunMasuk: (username: string) => Promise<void>;
  keluarDariAkun: () => Promise<void>;
  leaderboardFilterPreset: {
    role: RoleId;
    difficulty: DifficultyId;
    shiftLength: ShiftLengthId;
  };

  hud: HudSnapshot;

  hydrateFromStorage: () => void;
  setLoadProgress: (percent: number, ready?: boolean) => void;
  dismissPortraitWarning: () => void;
  setScreen: (screen: AppScreen) => void;
  setActiveModal: (modal: MenuModalId) => void;
  /** Modal menu yang dibuka dari HP: saat ditutup, HP terbuka lagi. */
  ponselKembali: boolean;
  bukaDariPonsel: (modal: Exclude<MenuModalId, "none" | "ponsel">) => void;
  setLeaderboardFilterPreset: (filter: {
    role: RoleId;
    difficulty: DifficultyId;
    shiftLength: ShiftLengthId;
  }) => void;
  openLeaderboardFromRecap: (
    role: RoleId,
    difficulty: DifficultyId,
    shiftLength: ShiftLengthId,
  ) => void;
  setMusicVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
  toggleMute: () => boolean;
  setVisualHintsEnabled: (enabled: boolean) => void;
  resetLocalData: () => void;

  setSelectedCharacter: (character: CharacterId) => void;
  setLobbySpotlightId: (id: LobbySpotlightId) => void;
  setSelectedRole: (role: RoleId) => void;
  setSelectedDifficulty: (difficulty: DifficultyId) => void;
  setSelectedShiftLength: (shiftLength: ShiftLengthId) => void;
  startShiftSession: () => void;
  /** Tombol MULAI MAIN: tawarkan tutorial bila belum pernah dimainkan/dilewati. */
  requestStartPlay: () => void;
  startTutorial: () => void;
  /** Tutorial selesai (true) atau dilewati (false) → simpan penanda & menuju pemilihan shift. */
  finishTutorial: (completed: boolean) => void;
  /** Tombol "Lewati" pada tawaran tutorial. */
  skipTutorialOffer: () => void;
  setHudSnapshot: (snapshot: HudSnapshot) => void;
  persistShiftOutcome: (
    role: RoleId,
    finalScore: number,
    earlyGameOverReason: EarlyGameOverReason | null,
    newBadges: readonly BadgeId[],
  ) => boolean;
}

function createDefaultHud(role: RoleId = "kasir"): HudSnapshot {
  return {
    clockMinutes: SHIFT_CLOCK_BALANCE.startMinutes,
    tenaga: STAT_BALANCE.initial.tenaga,
    stamina: STAT_BALANCE.initial.stamina,
    moral: STAT_BALANCE.initial.moral,
    uang: STAT_BALANCE.initial.uang,
    kacau: STAT_BALANCE.initial.kacau,
    served: 0,
    mistakes: 0,
    queuedCount: 0,
    currentTaskText: pembukaRoleDefaultTasks[role],
    activeOrderChip: null,
    carriedItemLabel: null,
    activeModal: { kind: "none" },
    toastText: null,
    paused: false,
    recap: null,
    adaLabRacik: false,
    resepBaru: false,
    tutorial: null,
    tupoksi: [],
    resepAktifRacik: null,
    panduanOtomatisAktif: true,
  };
}

function saveTutorialStatus(status: TutorialStatus): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.tutorialStatus, status);
  } catch {
    // noop
  }
}

export const useGameStore = create<GameUiState>((set, get) => ({
  screen: "loading",
  activeModal: "none",
  hpOpen: false,
  setHpOpen: (hpOpen) => set({ hpOpen }),
  toggleHpOpen: () => set((s) => ({ hpOpen: !s.hpOpen })),
  loadProgress: 0,
  assetsReady: false,
  portraitDismissed: false,

  locale: "id",
  musicVolume: 70,
  sfxVolume: 85,
  isMuted: false,
  visualHintsEnabled: true,
  tutorialStatus: "belum",
  tutorialMode: false,
  tiraiTransisi: null,

  selectedCharacter: "susi",
  lobbySpotlightId: "susi",
  selectedRole: "kasir",
  selectedDifficulty: "sedang",
  selectedShiftLength: "pendek",
  sessionRunId: 0,

  localBestScores: {},
  unlockedBadges: [],
  completedRolesHistory: [],
  progresResep: progresKosong(),
  setProgresResep: (progresResep) => {
    set({ progresResep });
    simpanProgresLokal(progresResep);
    if (get().statusAkun === "masuk") jadwalkanSimpanProgresAkun(progresResep);
  },
  statusAkun: "memuat",
  username: null,
  muatAkun: async () => {
    const r = await ambilAkun();
    if (r.ok && r.username) {
      await get().setAkunMasuk(r.username);
    } else {
      set({ statusAkun: "tamu", username: null });
    }
  },
  setAkunMasuk: async (username) => {
    set({ statusAkun: "masuk", username });
    void useKampanyeStore.getState().sinkronAkunMasuk();
    const server = await muatProgresAkun();
    const gabung = gabungProgres(get().progresResep, normalisasiProgres(server));
    set({ progresResep: gabung });
    simpanProgresLokal(gabung);
    const tersimpan = await simpanProgresAkun(gabung);
    if (tersimpan) set({ progresResep: gabungProgres(gabung, normalisasiProgres(tersimpan)) });
  },
  keluarDariAkun: async () => {
    await keluarAkun();
    set({ statusAkun: "tamu", username: null });
    useKampanyeStore.getState().akunKeluar();
  },
  leaderboardFilterPreset: {
    role: "kasir",
    difficulty: "sedang",
    shiftLength: "pendek",
  },

  hud: createDefaultHud("kasir"),

  hydrateFromStorage: () => {
    if (typeof window === "undefined") return;
    try {
      const savedMusic = window.localStorage.getItem(STORAGE_KEYS.musicVolume);
      const savedSfx = window.localStorage.getItem(STORAGE_KEYS.sfxVolume);
      const savedMuted = window.localStorage.getItem(STORAGE_KEYS.muted);
      const savedVisualHints = window.localStorage.getItem(
        STORAGE_KEYS.visualHints,
      );
      const savedScores = window.localStorage.getItem(STORAGE_KEYS.bestScores);
      const savedBadges = window.localStorage.getItem(STORAGE_KEYS.badges);
      const savedRoles = window.localStorage.getItem(
        STORAGE_KEYS.completedRoles,
      );
      const savedTutorial = window.localStorage.getItem(
        STORAGE_KEYS.tutorialStatus,
      );

      // Tiap kunci dibaca terpisah: satu nilai rusak tidak boleh mereset pengaturan lain (AUD-24).
      const volume = (mentah: string | null, bawaan: number) => {
        const n = mentah === null ? NaN : Number(mentah);
        return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : bawaan;
      };
      const jsonAman = (mentah: string | null): unknown => {
        if (!mentah) return null;
        try {
          return JSON.parse(mentah) as unknown;
        } catch {
          return null;
        }
      };
      const daftarTeks = (v: unknown): string[] =>
        Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
      const skorTersimpan = jsonAman(savedScores);
      const skorBersih: Partial<Record<RoleId, number>> = {};
      if (skorTersimpan && typeof skorTersimpan === "object" && !Array.isArray(skorTersimpan)) {
        for (const [k, v] of Object.entries(skorTersimpan as Record<string, unknown>)) {
          if ((ROLE_IDS as readonly string[]).includes(k) && typeof v === "number" && Number.isFinite(v)) {
            skorBersih[k as RoleId] = v;
          }
        }
      }

      set({
        locale: "id",
        musicVolume: volume(savedMusic, 70),
        sfxVolume: volume(savedSfx, 85),
        isMuted: savedMuted === "1",
        visualHintsEnabled:
          savedVisualHints !== null ? savedVisualHints !== "0" : true,
        localBestScores: skorBersih,
        unlockedBadges: daftarTeks(jsonAman(savedBadges)),
        completedRolesHistory: daftarTeks(jsonAman(savedRoles)).filter(
          (r): r is RoleId => (ROLE_IDS as readonly string[]).includes(r),
        ),
        tutorialStatus:
          savedTutorial === "selesai" || savedTutorial === "dilewati"
            ? savedTutorial
            : "belum",
        progresResep: muatProgresLokal(),
      });
    } catch {
      // Abaikan jika localStorage diblokir
    }
  },

  setLoadProgress: (percent, ready = false) => {
    const nextPct = Math.max(0, Math.min(100, percent));
    const nextReady = ready || percent >= 100;
    const cur = get();
    if (cur.loadProgress === nextPct && cur.assetsReady === nextReady) return;
    set({
      loadProgress: nextPct,
      assetsReady: nextReady,
    });
  },

  dismissPortraitWarning: () => set({ portraitDismissed: true }),

  setScreen: (screen) =>
    set((s) => ({
      screen,
      activeModal: "none",
      ponselKembali: false,
      tutorialMode: screen === "playing" ? s.tutorialMode : false,
    })),

  setActiveModal: (activeModal) => {
    const s = get();
    if (activeModal === "none" && s.ponselKembali && s.activeModal !== "ponsel" && s.screen === "playing") {
      set({ activeModal: "ponsel", ponselKembali: false });
      return;
    }
    set({ activeModal, ponselKembali: false });
  },
  ponselKembali: false,
  bukaDariPonsel: (activeModal) => set({ activeModal, ponselKembali: true }),

  setLeaderboardFilterPreset: (leaderboardFilterPreset) =>
    set({ leaderboardFilterPreset }),

  openLeaderboardFromRecap: (role, difficulty, shiftLength) =>
    set({
      screen: "menu",
      activeModal: "leaderboard",
      leaderboardFilterPreset: { role, difficulty, shiftLength },
    }),

  setMusicVolume: (volume) => {
    const clamped = Math.max(0, Math.min(100, Math.round(volume)));
    set((s) => ({
      musicVolume: clamped,
      isMuted: clamped > 0 ? false : s.isMuted,
    }));
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEYS.musicVolume, String(clamped));
        if (clamped > 0) {
          window.localStorage.setItem(STORAGE_KEYS.muted, "0");
        }
      } catch {
        // noop
      }
    }
  },

  setSfxVolume: (volume) => {
    const clamped = Math.max(0, Math.min(100, Math.round(volume)));
    set((s) => ({
      sfxVolume: clamped,
      isMuted: clamped > 0 ? false : s.isMuted,
    }));
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEYS.sfxVolume, String(clamped));
        if (clamped > 0) {
          window.localStorage.setItem(STORAGE_KEYS.muted, "0");
        }
      } catch {
        // noop
      }
    }
  },

  toggleMute: () => {
    const nextMuted = !get().isMuted;
    set({ isMuted: nextMuted });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEYS.muted, nextMuted ? "1" : "0");
      } catch {
        // noop
      }
    }
    return nextMuted;
  },

  setVisualHintsEnabled: (enabled) => {
    set({ visualHintsEnabled: enabled });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.visualHints,
          enabled ? "1" : "0",
        );
      } catch {
        // noop
      }
    }
  },

  resetLocalData: () => {
    set({
      localBestScores: {},
      unlockedBadges: [],
      completedRolesHistory: [],
      progresResep: progresKosong(),
    });
    clearLocalLeaderboardStorage();
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEYS.bestScores);
        window.localStorage.removeItem(STORAGE_KEYS.badges);
        window.localStorage.removeItem(STORAGE_KEYS.completedRoles);
        window.localStorage.removeItem(KUNCI_PROGRES_RESEP);
      } catch {
        // noop
      }
    }
  },

  setSelectedCharacter: (selectedCharacter) => set({ selectedCharacter }),
  setLobbySpotlightId: (lobbySpotlightId) => set({ lobbySpotlightId }),
  setSelectedRole: (selectedRole) => set({ selectedRole }),
  setSelectedDifficulty: (selectedDifficulty) => set({ selectedDifficulty }),
  setSelectedShiftLength: (selectedShiftLength) => set({ selectedShiftLength }),

  startShiftSession: () => {
    // Dipanggil dari klik pemain (gestur) → aman meminta layar penuh
    enterGameFullscreen();
    set((state) => ({
      screen: "playing",
      activeModal: "none",
      hpOpen: false,
      ponselKembali: false,
      tutorialMode: false,
      sessionRunId: state.sessionRunId + 1,
      hud: createDefaultHud(state.selectedRole),
    }));
  },

  requestStartPlay: () => {
    // Pengenalan fitur kini disampaikan natural via Event Cutscene 2 tahap langsung di setiap level
    set({ screen: "setup", activeModal: "none", hpOpen: false, tutorialMode: false });
  },

  startTutorial: () => {
    enterGameFullscreen();
    set((state) => ({
      screen: "playing",
      activeModal: "none",
      hpOpen: false,
      ponselKembali: false,
      tutorialMode: true,
      sessionRunId: state.sessionRunId + 1,
      hud: createDefaultHud("kasir"),
    }));
  },

  finishTutorial: (completed) => {
    const status: TutorialStatus = completed
      ? "selesai"
      : get().tutorialStatus === "selesai"
        ? "selesai"
        : "dilewati";
    saveTutorialStatus(status);
    const keSetup = () =>
      set((state) => ({
        tutorialStatus: status,
        tutorialMode: false,
        screen: "setup",
        activeModal: "none",
        hud: createDefaultHud(state.selectedRole),
      }));
    if (typeof window === "undefined") {
      keSetup();
      return;
    }
    // Tirai menutup permainan yang membeku, layar berganti di balik tirai, lalu tirai membuka
    // ke lobi. Dengan prefers-reduced-motion, CSS meniadakan animasinya tetapi urutannya sama.
    const { tutupMs, tahanMs, bukaMs } = TUTORIAL_BALANCE.transisiKeLobby;
    const jenis = completed ? "tutorial_selesai" : "tutorial_dilewati";
    set({ tiraiTransisi: { jenis, fase: "tutup" } });
    window.setTimeout(keSetup, tutupMs);
    window.setTimeout(() => set({ tiraiTransisi: { jenis, fase: "buka" } }), tutupMs + tahanMs);
    window.setTimeout(() => set({ tiraiTransisi: null }), tutupMs + tahanMs + bukaMs);
  },

  skipTutorialOffer: () => {
    saveTutorialStatus("dilewati");
    set({
      tutorialStatus: "dilewati",
      tutorialMode: false,
      screen: "setup",
      activeModal: "none",
    });
  },

  // HUD tidak re-render bila snapshot identik (snapshot datang ~6–7×/detik dari engine)
  setHudSnapshot: (hud) => {
    const kunci = JSON.stringify(hud);
    if (kunci === kunciHudTerakhir && get().hud !== hud && JSON.stringify(get().hud) === kunci) return;
    kunciHudTerakhir = kunci;
    set({ hud });
  },

  persistShiftOutcome: (role, finalScore, earlyGameOverReason, newBadges) => {
    const state = get();
    const prevBest = state.localBestScores[role];
    const isNewBest = prevBest === undefined || finalScore > prevBest;

    const nextBestScores: Partial<Record<RoleId, number>> = {
      ...state.localBestScores,
      [role]: isNewBest ? finalScore : prevBest,
    };

    const mergedBadges = Array.from(
      new Set([...state.unlockedBadges, ...newBadges]),
    );

    const nextRolesHistory =
      earlyGameOverReason === null
        ? Array.from(new Set([...state.completedRolesHistory, role]))
        : state.completedRolesHistory;

    set({
      localBestScores: nextBestScores,
      unlockedBadges: mergedBadges,
      completedRolesHistory: nextRolesHistory,
    });

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.bestScores,
          JSON.stringify(nextBestScores),
        );
        window.localStorage.setItem(
          STORAGE_KEYS.badges,
          JSON.stringify(mergedBadges),
        );
        window.localStorage.setItem(
          STORAGE_KEYS.completedRoles,
          JSON.stringify(nextRolesHistory),
        );
      } catch {
        // noop
      }
    }

    return isNewBest;
  },
}));
