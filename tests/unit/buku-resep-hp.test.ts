import { describe, expect, it } from "vitest";
import { RESEP } from "@/lib/game/recipes";
import { susunResepHp } from "@/lib/game/resep-progress";

describe("Buku Resep di HP terbuka bertahap", () => {
  it("tanpa pencapaian, semua resep terkunci", () => {
    const daftar = susunResepHp({ terbuka: [], tugasId: null });
    expect(daftar).toHaveLength(RESEP.length);
    expect(daftar.every((e) => !e.terbuka)).toBe(true);
  });

  it("resep terbuka tampil di atas resep terkunci, urutan resmi terjaga", () => {
    const a = RESEP[3]!.id;
    const b = RESEP[1]!.id;
    const daftar = susunResepHp({ terbuka: [a, b], tugasId: null });
    expect(daftar.slice(0, 2).map((e) => e.resep.id)).toEqual([b, a]);
    expect(daftar.slice(2).every((e) => !e.terbuka)).toBe(true);
  });

  it("resep tugas aktif selalu terbaca dan paling atas walau belum terbuka", () => {
    const tugas = RESEP[RESEP.length - 1]!.id;
    const daftar = susunResepHp({ terbuka: [RESEP[0]!.id], tugasId: tugas });
    expect(daftar[0]).toMatchObject({ terbuka: true, tugas: true });
    expect(daftar[0]!.resep.id).toBe(tugas);
    expect(daftar[1]!.resep.id).toBe(RESEP[0]!.id);
  });

  it("filter cocok menerima status terbuka", () => {
    const terbuka = RESEP[0]!.id;
    const daftar = susunResepHp({
      terbuka: [terbuka],
      tugasId: null,
      cocok: (_r, t) => t,
    });
    expect(daftar.map((e) => e.resep.id)).toEqual([terbuka]);
  });
});
