import { describe, expect, it } from "vitest";
import { arahHadap, caraNpcMenghubungi, PengaturStaf, sudahSampai, unitAsalPenelepon, UNIT_TUGAS_STAF } from "@/lib/game/kesadaran-npc";
import { buildWalkableMatrix, type RoleRoomLayout } from "@/lib/game/roles/types";
import { RANDOM_EVENTS, PEMBICARA_EVENT } from "@/lib/game/events";
import { KASIR_ROOM_LAYOUT as kasirLayout } from "@/lib/game/roles/kasir";
import { RAWAT_INAP_ROOM_LAYOUT as rawatInapLayout } from "@/lib/game/roles/rawat-inap";
import { VAS_ROOM_LAYOUT as vasLayout } from "@/lib/game/roles/vas";

const dasar = { pembicara: "towa" as const, stafDiRuangPemain: true, pemainDiRuangTugas: true, adaTelepon: true };

describe("kesadaran NPC", () => {
  it("staf di ruangan yang sama mendatangi karakter", () => {
    expect(caraNpcMenghubungi({}, dasar)).toBe("datang");
  });
  it("staf dari unit lain menelepon ruangan tugas karakter", () => {
    expect(caraNpcMenghubungi({}, { ...dasar, pembicara: "don", stafDiRuangPemain: false })).toBe("telepon");
  });
  it("pemain sedang di ruangan lain: staf menelepon, bukan menyusul lintas ruangan", () => {
    expect(caraNpcMenghubungi({}, { ...dasar, pemainDiRuangTugas: false })).toBe("telepon");
  });
  it("tanpa telepon di ruangan: cutscene langsung", () => {
    expect(caraNpcMenghubungi({}, { ...dasar, stafDiRuangPemain: false, adaTelepon: false })).toBe("langsung");
  });
  it("event telepon tetap lewat telepon; pasien tetap langsung", () => {
    expect(caraNpcMenghubungi({ viaTelepon: true }, dasar)).toBe("telepon");
    expect(caraNpcMenghubungi({}, { ...dasar, pembicara: "pasien" })).toBe("langsung");
    expect(unitAsalPenelepon("pasien")).toBeNull();
    expect(unitAsalPenelepon("don")).toBe("rawat_inap");
  });
  it("unit tugas staf cocok dengan penempatan staf di layout ruangan", () => {
    const layout = { kasir: kasirLayout, rawat_inap: rawatInapLayout, vas: vasLayout } as const;
    for (const [staf, unit] of Object.entries(UNIT_TUGAS_STAF)) {
      const l = layout[unit as keyof typeof layout];
      expect(l.staffAndVehicles.some((sv) => sv.assetId === `npc-${staf}`), staf).toBe(true);
    }
  });
  it("setiap pembicara event punya cara yang terdefinisi", () => {
    for (const ev of RANDOM_EVENTS) expect(PEMBICARA_EVENT[ev.id], ev.id).toBeDefined();
  });
  it("jarak sampai dan arah hadap", () => {
    expect(sudahSampai(3, 3, 4, 3, 1.15)).toBe(true);
    expect(sudahSampai(3, 3, 5, 3, 1.15)).toBe(false);
    expect(arahHadap(3, 3, 5, 3)).toBe(2);
    expect(arahHadap(3, 3, 1, 3)).toBe(1);
    expect(arahHadap(3, 3, 3, 1)).toBe(3);
    expect(arahHadap(3, 3, 3, 6)).toBe(0);
  });
});


function pengatur(layout: RoleRoomLayout, acak = () => 0.3) {
  return new PengaturStaf(layout, buildWalkableMatrix(layout), acak);
}
const evStaf = RANDOM_EVENTS.find((e) => !e.viaTelepon)!;

function jalankan(p: PengaturStaf, detik: number, pemain: { x: number; y: number }) {
  for (let t = 0; t < detik; t += 1 / 60) {
    const h = p.update(1 / 60, pemain, true);
    if (h) return h;
  }
  return null;
}

describe("staf bekerja di ruangannya", () => {
  it("setiap titik kerja bisa dilalui dan staf tidak diam di meja", () => {
    for (const l of [kasirLayout, rawatInapLayout, vasLayout]) {
      const w = buildWalkableMatrix(l);
      for (const [id, titik] of Object.entries(l.rutinitasStaf ?? {})) {
        expect(l.staffAndVehicles.some((sv) => sv.id === id), id).toBe(true);
        for (const t of titik) expect(w[t.row]?.[t.col], `${id} ${t.col},${t.row}`).toBe(true);
      }
    }
    const p = pengatur(rawatInapLayout);
    const awal = p.staf.map((s) => `${s.sv.col},${s.sv.row}`);
    jalankan(p, 30, { x: 18, y: 9 });
    const akhir = p.staf.map((s) => `${s.sv.col},${s.sv.row}`);
    expect(akhir).not.toEqual(awal);
  });

  it("staf datang sendiri ke karakter lalu kembali bekerja setelah bicara", () => {
    const p = pengatur(kasirLayout);
    expect(p.mintaDatang(evStaf, "towa")).toBe(true);
    expect(p.adaTugasPesan()).toBe(true);
    const h = jalankan(p, 12, { x: 10, y: 4 });
    expect(h).toMatchObject({ pembawa: "towa", atasNama: "towa" });
    const towa = p.staf[0]!;
    expect(Math.hypot(towa.sv.col - 10, towa.sv.row - 4)).toBeLessThanOrEqual(1.2);
    p.selesaiBicara();
    expect(p.adaTugasPesan()).toBe(false);
  });

  it("staf yang sibuk melayani menitip pesan ke rekan yang senggang", () => {
    const p = pengatur(rawatInapLayout);
    const ciel = p.staf.find((s) => s.tokoh === "ciel")!;
    const sooda = p.staf.find((s) => s.tokoh === "sooda")!;
    const don = p.staf.find((s) => s.tokoh === "don")!;
    ciel.sibuk = true;
    ciel.aktivitas = "melayani";
    don.sibuk = true;
    expect(p.mintaDatang(evStaf, "ciel")).toBe(true);
    expect(sooda.tugas?.jenis).toBe("temui_rekan");
    const h = jalankan(p, 15, { x: 9, y: 4 });
    expect(h).toMatchObject({ pembawa: "sooda", atasNama: "ciel", aktivitasAtasNama: "melayani" });
    expect(ciel.tugas).toBeNull();
  });

  it("staf yang tidak ada di ruangan tidak bisa datang", () => {
    expect(pengatur(kasirLayout).mintaDatang(evStaf, "don")).toBe(false);
  });
});

describe("staf menunggu saat karakter sibuk di layar lain", () => {
  it("tidak membuka cutscene sampai boleh bicara", () => {
    const p = pengatur(kasirLayout);
    p.mintaDatang(evStaf, "towa");
    let h = null;
    for (let t = 0; t < 15 && !h; t += 1 / 60) h = p.update(1 / 60, { x: 10, y: 4 }, true, false);
    expect(h).toBeNull();
    expect(p.update(1 / 60, { x: 10, y: 4 }, true, true)).toMatchObject({ pembawa: "towa" });
  });
});

describe("staf ruangan tetangga di peta gabungan", () => {
  it("staf ruangan lain ikut bekerja (berpindah dari meja), tidak hanya staf ruangan aktif", async () => {
    const { buatEngineHeadless } = await import("../support/headless");
    const h = await buatEngineHeadless({ role: "gudang", difficulty: "mudah", shiftLength: "pendek" });
    const dalam = h.engine as unknown as {
      stafTetangga: Map<string, PengaturStaf>;
    };
    expect(dalam.stafTetangga.size).toBeGreaterThan(0);
    const semua = [...dalam.stafTetangga.values()].flatMap((p) => p.staf);
    expect(semua.length).toBeGreaterThan(0);
    const awal = semua.map((s) => `${s.sv.col},${s.sv.row}`);
    let pernahPindah = false;
    for (let i = 0; i < 40 && !pernahPindah; i += 1) {
      h.advance(1);
      pernahPindah = semua.some((s, j) => `${s.sv.col},${s.sv.row}` !== awal[j]);
    }
    expect(pernahPindah).toBe(true);
  });
});
