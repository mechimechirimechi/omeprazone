import { describe, expect, it } from "vitest";
import { bangunPetaDunia } from "@/lib/game/peta-dunia";
import { bangunPintuDunia, perbaruiPintu, sudutDaun } from "@/lib/game/pintu-ruang";
import { segmenTembokGlobal } from "@/lib/game/tembok-ruang";

describe("pintu antar ruangan", () => {
  it("setiap sambungan denah punya satu pintu", () => {
    const pintu = bangunPintuDunia(bangunPetaDunia("kasir"));
    expect(pintu).toHaveLength(6);
    expect(pintu.filter((p) => p.luar)).toHaveLength(1);
    expect(pintu.every((p) => p.bukaan === 0)).toBe(true);
  });

  it("membuka saat aktor mendekat dan menutup lagi setelah sepi", () => {
    const pintu = bangunPintuDunia(bangunPetaDunia("kasir"));
    const kiri = pintu.find((p) => p.id === "gudang-kasir")!;
    // Aktor di ruangan kasir tepat di sebelah timur pintu
    for (let i = 0; i < 10; i += 1) perbaruiPintu(pintu, [{ x: 0, y: 4 }], 0.05);
    expect(kiri.bukaan).toBe(1);
    // Didorong dari timur, daun membuka ke barat
    expect(kiri.sisi).toBe(-1);
    for (let i = 0; i < 40; i += 1) perbaruiPintu(pintu, [{ x: 10, y: 6 }], 0.05);
    expect(kiri.bukaan).toBe(0);
  });

  it("aktor yang tidak sejajar celah tidak membuka pintu", () => {
    const pintu = bangunPintuDunia(bangunPetaDunia("kasir"));
    perbaruiPintu(pintu, [{ x: 0, y: 9 }], 0.5);
    expect(pintu.find((p) => p.id === "gudang-kasir")!.bukaan).toBe(0);
  });

  it("sudut daun 0 saat tertutup dan tegak lurus saat terbuka penuh", () => {
    expect(sudutDaun(0)).toBe(0);
    expect(sudutDaun(1)).toBeCloseTo(Math.PI / 2);
  });
});

describe("tembok sekat", () => {
  it("tidak menutup celah pintu dan punya tinggi positif", () => {
    const segmen = segmenTembokGlobal();
    expect(segmen.length).toBeGreaterThan(5);
    for (const s of segmen) {
      expect(s.x1).toBeGreaterThan(s.x0);
      expect(s.y1).toBeGreaterThan(s.y0);
    }
    // Sekat gudang|kasir terpotong di baris pintu (4–5): ada dua segmen tegak di x = 960
    const sekat = segmen.filter((s) => s.arah === "tegak" && s.x0 < 960 && s.x1 > 960 && s.y1 <= 534);
    expect(sekat).toHaveLength(2);
  });
});
