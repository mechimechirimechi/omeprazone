import { beforeAll, describe, expect, it } from "vitest";
import { NPC_SADAR_BALANCE, type RoleId, type StaffCharacterId } from "@/lib/game/balance";
import {
  arahHadap,
  caraNpcMenghubungi,
  PengaturStaf,
  perantaraKeluhanPasien,
  type StafHidup,
  sudahSampai,
  unitAsalPenelepon,
  UNIT_TUGAS_STAF,
} from "@/lib/game/kesadaran-npc";
import { buildWalkableMatrix, type RoleRoomLayout, type StaffOrVehiclePlacement } from "@/lib/game/roles/types";
import { RANDOM_EVENTS, PEMBICARA_EVENT, type RandomGameEvent } from "@/lib/game/events";
import { KASIR_ROOM_LAYOUT as kasirLayout } from "@/lib/game/roles/kasir";
import { RAWAT_INAP_ROOM_LAYOUT as rawatInapLayout } from "@/lib/game/roles/rawat-inap";
import { VAS_ROOM_LAYOUT as vasLayout } from "@/lib/game/roles/vas";
import { pasangWindowPalsu } from "../support/headless";

beforeAll(() => {
  pasangWindowPalsu("?e2e=1&events=0");
});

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
  it("tanpa telepon di ruangan: langsung bila tidak ada tetangga, datang_jauh bila staf ada di ruangan tetangga", () => {
    expect(caraNpcMenghubungi({}, { ...dasar, stafDiRuangPemain: false, adaTelepon: false })).toBe("langsung");
    expect(
      caraNpcMenghubungi({}, { ...dasar, pembicara: "don", stafDiRuangPemain: false, adaTelepon: false, stafDiRuangTetangga: true }),
    ).toBe("datang_jauh");
    expect(perantaraKeluhanPasien("gudang")).toBe("towa");
    expect(perantaraKeluhanPasien("packing")).toBe("ezra");
    // Pasien hanya di ruang tunggu Kasir (D-41): di tempat lain keluhannya dibawa staf (D-48)
    expect(perantaraKeluhanPasien("kasir")).toBeNull();
    expect(perantaraKeluhanPasien("kasir", false)).toBe("towa");
    expect(perantaraKeluhanPasien("vas")).toBe("ezra");
    expect(perantaraKeluhanPasien("rawat_inap")).toBe("sooda");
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

interface EngineKesadaranInternal {
  activeRandomEvent: RandomGameEvent | null;
  player: { x: number; y: number };
  stafTetangga: Map<RoleId, PengaturStaf>;
  sampaikanEvent(ev: RandomGameEvent): void;
  stafDigambar(): readonly StaffOrVehiclePlacement[];
}

async function ujiDatangJauhDanPulang(opsi: {
  role: RoleId;
  eventId: string;
  tokohHarapan: StaffCharacterId;
  keteranganMemuat: string;
}) {
  const { buatEngineHeadless } = await import("../support/headless");
  const h = await buatEngineHeadless({
    role: opsi.role,
    difficulty: "mudah",
    shiftLength: "penuh",
  });
  const dalam = h.engine as unknown as EngineKesadaranInternal;
  const ev = RANDOM_EVENTS.find((e) => e.id === opsi.eventId)!;
  const ruangAsal = UNIT_TUGAS_STAF[opsi.tokohHarapan];
  const pengaturAsal = dalam.stafTetangga.get(ruangAsal)!;
  const staf = pengaturAsal.staf.find((s): s is StafHidup => s.tokoh === opsi.tokohHarapan)!;
  const mejaAsal = { col: staf.meja.col, row: staf.meja.row };

  dalam.sampaikanEvent(ev);
  // Tepat setelah sampaikanEvent, cutscene belum boleh langsung terbuka
  expect(dalam.activeRandomEvent).toBeNull();
  expect(staf.dipinjamLuar).toBe(true);
  expect(dalam.stafDigambar()).toContain(staf.sv);

  const posAwal = { col: staf.sv.col, row: staf.sv.row };
  h.advance(1);
  expect(`${staf.sv.col},${staf.sv.row}`).not.toBe(`${posAwal.col},${posAwal.row}`);

  let waktuTiba = 1;
  while (!dalam.activeRandomEvent && waktuTiba < 25) {
    const langkah = Math.min(0.1, 25 - waktuTiba);
    h.advance(langkah);
    waktuTiba += langkah;
  }

  expect(dalam.activeRandomEvent?.id).toBe(ev.id);
  expect(waktuTiba).toBeLessThanOrEqual(25);
  const jarak = Math.hypot(staf.sv.col - dalam.player.x, staf.sv.row - dalam.player.y);
  expect(jarak).toBeLessThanOrEqual(NPC_SADAR_BALANCE.jarakSampaiTile);

  const modal = h.modal();
  expect(modal.kind).toBe("random_event");
  if (modal.kind === "random_event") {
    expect(modal.speakerId).toBe(opsi.tokohHarapan);
    expect(modal.keterangan ?? "").toContain(opsi.keteranganMemuat);
  }

  // Tutup cutscene -> staf berjalan pulang lewat pintu dan kembali ke ruangan asalnya
  h.aksi({ type: "choose_random_event", choiceId: ev.choices[0]!.id });
  expect(dalam.activeRandomEvent).toBeNull();

  let waktuPulang = 0;
  while (staf.dipinjamLuar && waktuPulang < 30) {
    h.advance(0.2);
    waktuPulang += 0.2;
  }
  expect(staf.dipinjamLuar).toBe(false);
  expect(dalam.stafDigambar()).not.toContain(staf.sv);
  expect(staf.sv.col).toBe(mejaAsal.col);
  expect(staf.sv.row).toBe(mejaAsal.row);
  expect(pengaturAsal.staf).toContain(staf);
}

describe("kedatangan staf lintas ruangan (datang_jauh, D-39)", () => {
  it("Gudang: Don berjalan dari Rawat Inap ke pemain sebelum cutscene doctor_stat_order lalu pulang", async () => {
    await ujiDatangJauhDanPulang({
      role: "gudang",
      eventId: "doctor_stat_order",
      tokohHarapan: "don",
      keteranganMemuat: "Doc Don menghampirimu",
    });
  });

  it("Ruang Packing: Don berjalan lintas ruangan ke pemain sebelum cutscene lalu kembali ke Rawat Inap", async () => {
    await ujiDatangJauhDanPulang({
      role: "packing",
      eventId: "doctor_stat_order",
      tokohHarapan: "don",
      keteranganMemuat: "Doc Don menghampirimu",
    });
  });

  it("Unit VAS: Don berjalan dari Rawat Inap ke pemain sebelum cutscene lalu kembali ke Rawat Inap", async () => {
    await ujiDatangJauhDanPulang({
      role: "vas",
      eventId: "doctor_stat_order",
      tokohHarapan: "don",
      keteranganMemuat: "Doc Don menghampirimu",
    });
  });

  it("keluhan pasien: di Gudang disampaikan Towa, di Packing disampaikan Ezra (D-39)", async () => {
    await ujiDatangJauhDanPulang({
      role: "gudang",
      eventId: "angry_patient",
      tokohHarapan: "towa",
      keteranganMemuat: "menyampaikan keluhan pasien",
    });

    await ujiDatangJauhDanPulang({
      role: "packing",
      eventId: "incomplete_rx_signature",
      tokohHarapan: "ezra",
      keteranganMemuat: "menyampaikan keluhan pasien",
    });

  });

  it("keluhan pasien di Unit VAS & Rawat Inap dibawa staf seruangan yang berjalan mendekat (D-48)", async () => {
    const { buatEngineHeadless } = await import("../support/headless");
    for (const [role, tokoh] of [
      ["vas", "ezra"],
      ["rawat_inap", "sooda"],
    ] as const) {
      const h = await buatEngineHeadless({ role, difficulty: "mudah", shiftLength: "penuh" });
      const dalam = h.engine as unknown as EngineKesadaranInternal;
      const evPasien = RANDOM_EVENTS.find((e) => e.id === "angry_patient")!;
      dalam.sampaikanEvent(evPasien);
      // Tidak ada pasien yang tiba-tiba bicara: staf berjalan dulu
      expect(dalam.activeRandomEvent).toBeNull();
      let t = 0;
      while (!dalam.activeRandomEvent && t < 30) {
        h.advance(0.1);
        t += 0.1;
      }
      expect(dalam.activeRandomEvent?.id).toBe("angry_patient");
      const modal = h.modal();
      expect(modal.kind).toBe("random_event");
      if (modal.kind === "random_event") {
        expect(modal.speakerId).toBe(tokoh);
        expect(modal.keterangan ?? "").toContain("menyampaikan keluhan pasien");
      }
    }
  });

  it("menghitung ulang jalur saat pemain pindah posisi, dan fallback langsung bila jalur terputus", async () => {
    const { buatEngineHeadless } = await import("../support/headless");
    const h = await buatEngineHeadless({
      role: "gudang",
      difficulty: "mudah",
      shiftLength: "penuh",
    });
    const dalam = h.engine as unknown as EngineKesadaranInternal & {
      petaDunia: { walkable: boolean[][] };
    };
    const ev = RANDOM_EVENTS.find((e) => e.id === "slow_his_computer")!;
    const towa = dalam.stafTetangga.get("kasir")!.staf.find((s) => s.tokoh === "towa")!;

    dalam.sampaikanEvent(ev);
    expect(dalam.activeRandomEvent).toBeNull();

    // Pemain berpindah ke sudut kiri-bawah Gudang saat Towa sedang berjalan
    h.advance(1.5);
    dalam.player.x = 3;
    dalam.player.y = 7;

    let t = 1.5;
    while (!dalam.activeRandomEvent && t < 25) {
      h.advance(0.1);
      t += 0.1;
    }
    expect(dalam.activeRandomEvent?.id).toBe("slow_his_computer");
    expect(Math.hypot(towa.sv.col - 3, towa.sv.row - 7)).toBeLessThanOrEqual(
      NPC_SADAR_BALANCE.jarakSampaiTile,
    );
    h.aksi({ type: "choose_random_event", choiceId: ev.choices[0]!.id });
    for (let k = 0; k < 150 && towa.dipinjamLuar; k += 1) h.advance(0.2);
    expect(towa.dipinjamLuar).toBe(false);

    // Fallback jalur kosong: semua tile ditutup -> cutscene langsung terbuka tanpa meminjam staf
    for (const baris of dalam.petaDunia.walkable) baris.fill(false);
    const ev2 = RANDOM_EVENTS.find((e) => e.id === "doctor_stat_order")!;
    const don = dalam.stafTetangga.get("rawat_inap")!.staf.find((s) => s.tokoh === "don")!;
    dalam.sampaikanEvent(ev2);
    expect(dalam.activeRandomEvent?.id).toBe("doctor_stat_order");
    expect(don.dipinjamLuar).toBe(false);
  });
});
