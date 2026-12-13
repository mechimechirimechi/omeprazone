import { describe, expect, it } from "vitest";
import { CANVAS_BALANCE, ROLE_IDS, type RoleId } from "@/lib/game/balance";
import { batasKamera } from "@/lib/game/kamera";
import { isWalkableTile } from "@/lib/game/pathfinding";
import {
  bangunPetaDunia,
  bisaDipijakDunia,
  cariJalurDunia,
  DENAH_GABUNGAN,
  geserStasiun,
  periksaAksesStasiun,
  PINTU_GABUNGAN,
  ruangDiTile,
} from "@/lib/game/peta-dunia";
import { buildWalkableMatrix, getRoleRoomLayout } from "@/lib/game/roles";

const { gridCols, gridRows } = CANVAS_BALANCE;

describe("peta gabungan", () => {
  it("ruangan aktif tetap di tile (0,0) dan denah memuat kelima unit", () => {
    for (const role of ROLE_IDS) {
      const peta = bangunPetaDunia(role);
      const aktif = peta.ruang.find((r) => r.aktif);
      expect(aktif?.role).toBe(role);
      expect(aktif?.ox).toBe(0);
      expect(aktif?.oy).toBe(0);
      expect(peta.ruang).toHaveLength(5);
      expect(peta.cols).toBe(3 * gridCols);
      expect(peta.rows).toBe(2 * gridRows);
    }
  });

  it("tidak ada dua ruangan yang bertumpuk di denah", () => {
    const kunci = Object.values(DENAH_GABUNGAN).map((p) => `${p.col},${p.row}`);
    expect(new Set(kunci).size).toBe(kunci.length);
  });

  it("tiap pintu bisa dilalui di kedua sisinya", () => {
    for (const p of PINTU_GABUNGAN) {
      const a = buildWalkableMatrix(getRoleRoomLayout(p.a));
      const b = buildWalkableMatrix(getRoleRoomLayout(p.b));
      for (const v of p.posisi) {
        if (p.arah === "datar") {
          expect(isWalkableTile(a, gridCols - 2, v), `${p.a} sisi kanan baris ${v}`).toBe(true);
          expect(isWalkableTile(b, 1, v), `${p.b} sisi kiri baris ${v}`).toBe(true);
        } else {
          expect(isWalkableTile(a, v, gridRows - 2), `${p.a} sisi bawah kolom ${v}`).toBe(true);
          expect(isWalkableTile(b, v, 2), `${p.b} sisi atas kolom ${v}`).toBe(true);
        }
      }
    }
  });

  it("semua ruangan terhubung: dari ruangan aktif bisa berjalan ke titik awal tiap unit", () => {
    for (const aktif of ROLE_IDS) {
      const peta = bangunPetaDunia(aktif);
      const awal = getRoleRoomLayout(aktif).spawn;
      for (const r of peta.ruang) {
        if (r.aktif) continue;
        const tujuan = { col: r.layout.spawn.col + r.ox, row: r.layout.spawn.row + r.oy };
        const jalur = cariJalurDunia(peta, awal, tujuan);
        expect(jalur.length, `${aktif} → ${r.role}`).toBeGreaterThan(0);
        expect(jalur.at(-1)).toEqual(tujuan);
        for (const t of jalur) expect(bisaDipijakDunia(peta, t.col, t.row)).toBe(true);
      }
    }
  });

  it("pintu ruangan aktif tidak mengubah matriks NPC (pasien tetap di ruangannya)", () => {
    const peta = bangunPetaDunia("kasir");
    const lokal = buildWalkableMatrix(getRoleRoomLayout("kasir"));
    expect(isWalkableTile(lokal, gridCols - 1, 3)).toBe(false);
    expect(bisaDipijakDunia(peta, gridCols - 1, 3)).toBe(true);
  });

  it("ruangDiTile mengenali ruangan tetangga dan area kosong", () => {
    const peta = bangunPetaDunia("kasir");
    expect(ruangDiTile(peta, 5, 5)?.role).toBe("kasir");
    expect(ruangDiTile(peta, -5, 5)?.role).toBe("gudang");
    expect(ruangDiTile(peta, 25, 5)?.role).toBe("rawat_inap");
    expect(ruangDiTile(peta, 5, 15)?.role).toBe("vas");
    // Petak kosong di kanan-bawah denah
    expect(ruangDiTile(peta, 25, 15)).toBeNull();
  });
});

describe("akses stasiun ruangan lain (tupoksi)", () => {
  const ruangDari = (aktif: RoleId, pemilik: RoleId) => {
    const r = bangunPetaDunia(aktif).ruang.find((x) => x.role === pemilik);
    if (!r) throw new Error("ruang tidak ada");
    return r;
  };
  const stasiun = (aktif: RoleId, pemilik: RoleId, labelKey: string) => {
    const r = ruangDari(aktif, pemilik);
    const st = r.layout.stations.find((s) => s.labelKey === labelKey);
    if (!st) throw new Error(`stasiun ${labelKey} tidak ada`);
    return geserStasiun(st, r);
  };

  it("pantri unit lain boleh dipakai (makan/minum adalah kebutuhan semua unit)", () => {
    const hasil = periksaAksesStasiun(stasiun("kasir", "gudang", "pantry"), "gudang", getRoleRoomLayout("kasir"), []);
    expect(hasil.boleh).toBe(true);
  });

  it("stasiun yang bukan tupoksi unit ini ditolak dengan nama unit pemiliknya", () => {
    const hasil = periksaAksesStasiun(stasiun("kasir", "gudang", "dock"), "gudang", getRoleRoomLayout("kasir"), []);
    expect(hasil).toEqual({ boleh: false, pemilik: "gudang" });
  });

  it("rak unit lain hanya boleh bila rak memang sedang dibutuhkan tugas", () => {
    const layout = getRoleRoomLayout("kasir");
    const rak = stasiun("kasir", "rawat_inap", "shelf");
    const rakSendiri = layout.stations.find((s) => s.labelKey === "shelf");
    expect(periksaAksesStasiun(rak, "rawat_inap", layout, []).boleh).toBe(false);
    const hasil = periksaAksesStasiun(rak, "rawat_inap", layout, [rakSendiri!.id]);
    expect(hasil.boleh).toBe(true);
    if (hasil.boleh) expect(hasil.stasiunSendiri.id).toBe(rakSendiri!.id);
  });

  it("Lab Racik ruangan lain hanya untuk unit yang memang meracik", () => {
    const labPacking = stasiun("kasir", "packing", "labRacik");
    expect(periksaAksesStasiun(labPacking, "packing", getRoleRoomLayout("kasir"), []).boleh).toBe(true);
    const labDariGudang = stasiun("gudang", "packing", "labRacik");
    expect(periksaAksesStasiun(labDariGudang, "packing", getRoleRoomLayout("gudang"), []).boleh).toBe(false);
  });
});

describe("kamera di peta gabungan", () => {
  it("batas kamera meluas ke seluruh denah", () => {
    const pandang = { skala: 1, lebar: 800, tinggi: 432 };
    const dunia = { x0: -960, y0: 0, x1: 1920, y1: 1062 };
    const b = batasKamera(pandang, { atas: 0, bawah: 0 }, dunia);
    expect(b.x).toEqual([-960, 1120]);
    expect(b.y).toEqual([0, 630]);
  });
});
