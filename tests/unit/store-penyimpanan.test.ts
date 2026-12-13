import { afterEach, describe, expect, it, vi } from "vitest";

/** localStorage palsu di lingkungan node. */
function pasangPenyimpanan(isi: Record<string, string>) {
  const data = new Map(Object.entries(isi));
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("hydrateFromStorage (AUD-24)", () => {
  it("satu nilai rusak tidak mereset pengaturan lain", async () => {
    pasangPenyimpanan({
      fc_music_vol_v1: "40",
      fc_sfx_vol_v1: "bukan-angka",
      fc_muted_v1: "1",
      fc_best_scores_v1: "{rusak",
      fc_badges_v1: JSON.stringify(["a", 3, "b"]),
      fc_completed_roles_v1: JSON.stringify(["kasir", "peran-palsu"]),
      fc_tutorial_status_v1: "selesai",
    });
    const { useGameStore } = await import("@/lib/store/game-store");
    useGameStore.getState().hydrateFromStorage();
    const s = useGameStore.getState();
    expect(s.musicVolume).toBe(40);
    expect(s.sfxVolume).toBe(85);
    expect(s.isMuted).toBe(true);
    expect(s.localBestScores).toEqual({});
    expect(s.unlockedBadges).toEqual(["a", "b"]);
    expect(s.completedRolesHistory).toEqual(["kasir"]);
    expect(s.tutorialStatus).toBe("selesai");
  });

  it("skor terbaik hanya menerima peran dikenal dan angka", async () => {
    pasangPenyimpanan({
      fc_best_scores_v1: JSON.stringify({ kasir: 1200, gudang: "x", hacker: 9 }),
    });
    const { useGameStore } = await import("@/lib/store/game-store");
    useGameStore.getState().hydrateFromStorage();
    expect(useGameStore.getState().localBestScores).toEqual({ kasir: 1200 });
  });
});
