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
