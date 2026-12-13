import { describe, expect, it } from "vitest";
import { DYNAMIC_LIGHT_BALANCE, SHIFT_CLOCK_BALANCE } from "@/lib/game/balance";
import { jenisSumberCahaya, warnaSiklusHari } from "@/lib/game/cahaya";

describe("cahaya dinamis", () => {
  it("siklus hari: siang paling terang, menjelang tutup paling pekat dan hangat", () => {
    const pagi = warnaSiklusHari(SHIFT_CLOCK_BALANCE.startMinutes);
    const siang = warnaSiklusHari(10 * 60 + 30);
    const tutup = warnaSiklusHari(SHIFT_CLOCK_BALANCE.endMinutes);
    expect(siang.alpha).toBe(0);
    expect(pagi.b).toBeGreaterThan(pagi.r); // pagi sedikit sejuk
    expect(tutup.alpha).toBeGreaterThan(pagi.alpha);
    expect(tutup.r).toBeGreaterThan(tutup.b); // sore hangat
    expect(pagi.faktorSore).toBe(0);
    expect(tutup.faktorSore).toBe(1);
  });

  it("siklus berubah mulus (tidak ada lompatan besar antar menit)", () => {
    let sebelum = warnaSiklusHari(SHIFT_CLOCK_BALANCE.startMinutes);
    for (let m = SHIFT_CLOCK_BALANCE.startMinutes + 1; m <= SHIFT_CLOCK_BALANCE.endMinutes; m += 1) {
      const kini = warnaSiklusHari(m);
      expect(Math.abs(kini.alpha - sebelum.alpha)).toBeLessThan(0.01);
      expect(Math.abs(kini.r - sebelum.r)).toBeLessThanOrEqual(2);
      sebelum = kini;
    }
  });

  it("di luar jam shift memakai titik ujung", () => {
    expect(warnaSiklusHari(0).alpha).toBe(DYNAMIC_LIGHT_BALANCE.siklus[0].alpha);
    expect(warnaSiklusHari(24 * 60).alpha).toBe(DYNAMIC_LIGHT_BALANCE.siklus.at(-1)!.alpha);
  });

  it("jenis sumber cahaya stasiun", () => {
    expect(jenisSumberCahaya("computer")).toBe("layar");
    expect(jenisSumberCahaya("labRacik")).toBe("lampu");
    expect(jenisSumberCahaya("fridge")).toBe("dingin");
    expect(jenisSumberCahaya("shelf")).toBeNull();
  });
});
