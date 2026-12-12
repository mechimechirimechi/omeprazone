import { describe, expect, it } from "vitest";
import {
  apakahPasswordUmum,
  emailSintetis,
  kekuatanPassword,
  validasiPassword,
  validasiUsername,
} from "@/lib/auth/aturan";

describe("aturan username", () => {
  it("menerima 3–20 karakter [a-z0-9_] dan menormalkan huruf besar", () => {
    expect(validasiUsername("Apoteker_01")).toEqual({ ok: true, username: "apoteker_01" });
    expect(validasiUsername("abc")).toMatchObject({ ok: true });
    expect(validasiUsername("a".repeat(20))).toMatchObject({ ok: true });
  });

  it.each([
    ["", "kosong"],
    ["ab", "pendek"],
    ["a".repeat(21), "panjang"],
    ["nama spasi", "karakter"],
    ["<script>", "karakter"],
    ["héllo", "karakter"],
    ["admin", "cadangan"],
    ["omeprazone", "cadangan"],
  ])("menolak %j (%s)", (u, alasan) => {
    expect(validasiUsername(u)).toEqual({ ok: false, alasan });
  });

  it("menolak nama kasar termasuk variasi leetspeak", () => {
    const r = validasiUsername("anj1ng_x");
    expect(r.ok).toBe(false);
  });

  it("email sintetis memakai domain .invalid yang tidak bisa menerima email", () => {
    expect(emailSintetis("susi_01")).toBe("susi_01@users.omeprazone.invalid");
  });
});

describe("aturan password", () => {
  it("minimal 10 karakter dan maksimal 72 byte", () => {
    expect(validasiPassword("Pendek1!", "susi")).toEqual({ ok: false, alasan: "pendek" });
    expect(validasiPassword("é".repeat(40), "susi")).toEqual({ ok: false, alasan: "panjang" });
    expect(validasiPassword("frasa panjang sekali 42", "susi")).toEqual({ ok: true });
  });

  it("menolak password umum, berulang, berurutan, dan yang memuat username", () => {
    expect(apakahPasswordUmum("password123")).toBe(true);
    expect(validasiPassword("password123", "susi")).toEqual({ ok: false, alasan: "umum" });
    expect(validasiPassword("aaaaaaaaaaaa", "susi")).toMatchObject({ ok: false });
    expect(validasiPassword("1234567890", "susi")).toMatchObject({ ok: false });
    expect(validasiPassword("apoteker_susi_2026", "apoteker_susi")).toEqual({ ok: false, alasan: "sama_username" });
  });

  it("meter kekuatan naik dengan panjang & variasi", () => {
    const lemah = kekuatanPassword("abcabcabca");
    const kuat = kekuatanPassword("Kopi-Pahit di Apotek 7!");
    expect(lemah).toBeLessThan(kuat);
    expect(kuat).toBeGreaterThanOrEqual(3);
  });
});
