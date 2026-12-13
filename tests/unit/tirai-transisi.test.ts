import { afterEach, describe, expect, it, vi } from "vitest";
import { TUTORIAL_BALANCE } from "@/lib/game/balance";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("akhir tutorial tidak langsung patah ke pemilihan shift", () => {
  it("tirai menutup, layar berganti di balik tirai, lalu tirai membuka dan hilang", async () => {
    vi.useFakeTimers();
    const data = new Map<string, string>();
    vi.stubGlobal("window", {
      setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
      localStorage: {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, v),
        removeItem: (k: string) => void data.delete(k),
      },
    });
    const { useGameStore } = await import("@/lib/store/game-store");
    useGameStore.setState({ screen: "playing", tutorialMode: true });
    useGameStore.getState().finishTutorial(true);
    const { tutupMs, tahanMs, bukaMs } = TUTORIAL_BALANCE.transisiKeLobby;

    let s = useGameStore.getState();
    expect(s.tiraiTransisi).toEqual({ jenis: "tutorial_selesai", fase: "tutup" });
    expect(s.screen).toBe("playing");
    expect(data.get("fc_tutorial_status_v1")).toBe("selesai");

    vi.advanceTimersByTime(tutupMs);
    s = useGameStore.getState();
    expect(s.screen).toBe("setup");
    expect(s.tutorialMode).toBe(false);
    expect(s.tiraiTransisi?.fase).toBe("tutup");

    vi.advanceTimersByTime(tahanMs);
    expect(useGameStore.getState().tiraiTransisi?.fase).toBe("buka");

    vi.advanceTimersByTime(bukaMs);
    expect(useGameStore.getState().tiraiTransisi).toBeNull();
  });
});
