import { describe, expect, it } from "vitest";
import { BANTUAN_MUDAH_BALANCE, SHIFT_CLOCK_BALANCE } from "@/lib/game/balance";
import { bantuanSetengahWaktu } from "@/lib/game/pemandu";

const { startMinutes, endMinutes, totalGameMinutes } = SHIFT_CLOCK_BALANCE;
const setengah = endMinutes - totalGameMinutes * BANTUAN_MUDAH_BALANCE.sisaWaktuRasio;

describe("bantuan mode Mudah saat sisa waktu setengah (D-46)", () => {
  it("mati di awal shift, menyala tepat saat sisa waktu setengah", () => {
    expect(bantuanSetengahWaktu("mudah", startMinutes, false)).toBe(false);
    expect(bantuanSetengahWaktu("mudah", setengah - 1, false)).toBe(false);
    expect(bantuanSetengahWaktu("mudah", setengah, false)).toBe(true);
    expect(bantuanSetengahWaktu("mudah", endMinutes - 5, false)).toBe(true);
  });

  it("tidak berlaku di Sedang, Sulit, atau tutorial", () => {
    expect(bantuanSetengahWaktu("sedang", endMinutes - 5, false)).toBe(false);
    expect(bantuanSetengahWaktu("sulit", endMinutes - 5, false)).toBe(false);
    expect(bantuanSetengahWaktu("mudah", endMinutes - 5, true)).toBe(false);
  });
});

describe("engine: bantuan setengah waktu (D-46)", () => {
  it("toast muncul sekali dan jalur tujuan dipaksa tampil walau petunjuk visual mati", async () => {
    const { buatEngineHeadless } = await import("../support/headless");
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "mudah", shiftLength: "penuh" });
    const dalam = h.engine as unknown as {
      clockMinutes: number;
      getVisualHintsEnabled: () => boolean;
      tujuanPemandu: () => unknown;
      bantuanSetengahWaktuAktif: () => boolean;
    };
    dalam.getVisualHintsEnabled = () => false;
    h.advance(1);
    expect(dalam.bantuanSetengahWaktuAktif()).toBe(false);

    dalam.clockMinutes = setengah;
    h.advance(0.1);
    expect(dalam.bantuanSetengahWaktuAktif()).toBe(true);
    expect(h.hud()?.toastText ?? "").toContain("Waktu tinggal setengah");
    // Ada target (pasien di loket) → tujuan jalur cahaya tersedia walau petunjuk visual mati
    h.advance(8);
    expect(dalam.tujuanPemandu()).not.toBeNull();
  });
});
