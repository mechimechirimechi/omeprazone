import { describe, expect, it, vi } from "vitest";
import { arahGerak, isInteractCode, isPauseCode, parseDigitCode } from "@/lib/game/input";
import { LANGKAH_TUTORIAL, TutorialDirector } from "@/lib/game/tutorial";
import { ambilTeks } from "@/lib/teks";

describe("pemetaan input keyboard", () => {
  it("WASD/Panah ternormalisasi", () => {
    expect(arahGerak(new Set(["KeyD"]))).toEqual({ x: 1, y: 0 });
    const d = arahGerak(new Set(["KeyW", "KeyD"]));
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
    expect(arahGerak(new Set(["KeyA", "KeyD"]))).toEqual({ x: 0, y: 0 });
  });
  it("tombol interaksi, jeda, angka", () => {
    expect(isInteractCode("KeyE")).toBe(true);
    expect(isPauseCode("Escape")).toBe(true);
    expect(parseDigitCode("Digit3")).toBe(3);
    expect(parseDigitCode("Numpad9")).toBe(9);
    expect(parseDigitCode("Digit0")).toBeNull();
  });
});

describe("mesin tutorial", () => {
  it("dapat diselesaikan dari awal sampai tamat", () => {
    const onSelesai = vi.fn();
    const stations = new Set(LANGKAH_TUTORIAL.flatMap((l) => l.sorot ?? []));
    const t = new TutorialDirector(stations, { onMasukLangkah: () => {}, onSelesai });
    t.mulai();
    for (let guard = 0; guard < 100 && !t.sudahTamat(); guard += 1) {
      const s = t.langkahAktif().selesaiKetika;
      if (s.jenis === "klik-lanjut") t.lanjutKlik();
      else t.terimaEvent(s.nama, s.target);
    }
    expect(t.sudahTamat()).toBe(true);
    expect(onSelesai).toHaveBeenCalledOnce();
    expect(t.izinkanInteraksi("counter1")).toBe(false);
  });
  it("tampilan tutorial memakai teks yang ada", () => {
    const t = new TutorialDirector(new Set(), { onMasukLangkah: () => {}, onSelesai: () => {} });
    t.mulai();
    const v = t.buatTampilan(ambilTeks("id"));
    expect(v.judul.length).toBeGreaterThan(0);
    expect(v.totalBagian).toBeGreaterThan(1);
  });
});
