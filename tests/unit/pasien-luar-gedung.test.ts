import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CANVAS_BALANCE } from "@/lib/game/balance";
import type { RoleControllerCallbacks } from "@/lib/game/gameplay-types";
import { bangunPetaDunia, bisaDipijakDunia, PINTU_LUAR, ruteDariLuarGedung } from "@/lib/game/peta-dunia";
import { KASIR_ROOM_LAYOUT, KasirRoleController } from "@/lib/game/roles/kasir";
import { buildWalkableMatrix, type WaitingSeat } from "@/lib/game/roles/types";
import { pasangWindowPalsu } from "../support/headless";

beforeAll(() => {
  pasangWindowPalsu("?e2e=1");
});

afterEach(() => {
  vi.restoreAllMocks();
});

function pasangAcakBerbenih(benih: number): void {
  let a = benih >>> 0;
  vi.spyOn(Math, "random").mockImplementation(() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
}

function buatKursiKasir(): WaitingSeat[] {
  return (KASIR_ROOM_LAYOUT.seats ?? []).map((s) => ({
    ...s,
    state: "free" as const,
    occupantId: undefined,
  }));
}

function buatCallbacksKosong(): RoleControllerCallbacks {
  return {
    applyStats: () => {},
    recordServed: () => {},
    recordMistake: () => {},
    recordWalkout: () => {},
    recordCounselingResult: () => {},
    showToast: () => {},
    requestHudSync: () => {},
  };
}

describe("Pasien Kasir datang dari luar gedung lewat pintu Unit VAS", () => {
  const { gridRows } = CANVAS_BALANCE;
  const peta = bangunPetaDunia("kasir");
  const vas = peta.ruang.find((r) => r.role === PINTU_LUAR.role)!;
  const barisPintu = vas.oy + gridRows - 1;
  const kolomPintu = new Set(PINTU_LUAR.posisi.map((c) => c + vas.ox));

  /** Tile yang boleh dilewati pasien di luar ruang Kasir: lantai Unit VAS, pintu luar, dan luar gedung. */
  function bolehDilewati(col: number, row: number): boolean {
    if (row > barisPintu) return kolomPintu.has(col);
    if (row === barisPintu && kolomPintu.has(col)) return true;
    return bisaDipijakDunia(peta, col, row);
  }

  function buatController(kesulitan: "mudah" | "sulit"): KasirRoleController {
    const controller = new KasirRoleController(kesulitan);
    controller.aturRuteLuarGedung((tujuan, hindari) =>
      ruteDariLuarGedung(peta, PINTU_LUAR.posisi[0]!, tujuan, hindari),
    );
    return controller;
  }

  it("rute luar gedung dimulai di luar tembok, lewat pintu luar, dan berakhir di ruang tunggu Kasir", () => {
    const rute = ruteDariLuarGedung(peta, PINTU_LUAR.posisi[0]!, { col: 12, row: 9 });
    expect(rute.length).toBeGreaterThan(10);
    expect(rute[0]!.row).toBeGreaterThan(barisPintu);
    expect(rute.at(-1)).toEqual({ col: 12, row: 9 });
    expect(rute.some((t) => t.row === barisPintu && kolomPintu.has(t.col))).toBe(true);
    for (let i = 0; i < rute.length; i += 1) {
      const t = rute[i]!;
      expect(bolehDilewati(t.col, t.row) || t.row < gridRows, `${t.col},${t.row}`).toBe(true);
      if (i > 0) {
        const p = rute[i - 1]!;
        expect(Math.abs(p.col - t.col) + Math.abs(p.row - t.row)).toBe(1);
      }
    }
    // Pemain tetap tidak bisa keluar gedung lewat pintu luar
    for (const c of kolomPintu) expect(bisaDipijakDunia(peta, c, barisPintu)).toBe(false);
  });

  it("pasien muncul di luar gedung, tidak menembus tembok, masuk ruang tunggu, lalu pulang lewat pintu luar", () => {
    pasangAcakBerbenih(20261215);
    const controller = buatController("sulit");
    controller.setPembantuLoketSiap(true);
    const walkable = buildWalkableMatrix(KASIR_ROOM_LAYOUT);
    const seats = buatKursiKasir();
    const cb = buatCallbacksKosong();
    const ambient = new Set(KASIR_ROOM_LAYOUT.patients.map((p) => p.patientId));

    const sudahTerlihat = new Set<string>();
    let munculDiLuar = 0;
    let munculDiDalam = 0;
    let masukRuangKasir = 0;
    let keluarLewatLuar = 0;
    const diLuarSaatPulang = new Set<string>();

    for (let tick = 0; tick < 3000; tick += 1) {
      controller.update(0.1, walkable, cb, seats);
      const visuals = controller.getVisualNpcs();
      const seen = new Set<string>(ambient);
      for (const v of visuals) {
        expect(seen.has(v.patientId), `karakter ganda ${v.patientId} @${tick}`).toBe(false);
        seen.add(v.patientId);
        const col = Math.round(v.x);
        const row = Math.round(v.y);
        if (!sudahTerlihat.has(v.id)) {
          sudahTerlihat.add(v.id);
          if (row > barisPintu) munculDiLuar += 1;
          else munculDiDalam += 1;
        }
        if (row >= gridRows) {
          expect(bolehDilewati(col, row), `menembus tembok di ${col},${row} (tick ${tick})`).toBe(true);
        } else if (v.phase === "sitting" || v.phase === "seated" || v.phase === "served") {
          masukRuangKasir += 1;
        }
        if (v.phase === "leaving" && row > barisPintu) diLuarSaatPulang.add(v.id);
      }
      keluarLewatLuar = diLuarSaatPulang.size;
    }

    expect(munculDiLuar).toBeGreaterThan(3);
    expect(munculDiDalam).toBe(0);
    expect(masukRuangKasir).toBeGreaterThan(0);
    expect(keluarLewatLuar).toBeGreaterThan(0);
  });

  it("Riel & Rein tetap datang bersama dari luar gedung dan duduk berdampingan", () => {
    pasangAcakBerbenih(Number(process.env.BENIH_PASANGAN ?? 20261216));
    const controller = buatController("mudah");
    const walkable = buildWalkableMatrix(KASIR_ROOM_LAYOUT);
    const seats = buatKursiKasir();
    const cb = buatCallbacksKosong();

    let pasanganTerlihat = false;
    let dudukBerdampingan = false;
    for (let tick = 0; tick < 3600; tick += 1) {
      controller.update(0.1, walkable, cb, seats);
      const visuals = controller.getVisualNpcs();
      const riel = visuals.find((v) => v.patientId === "riel");
      const rein = visuals.find((v) => v.patientId === "rein");
      expect(Boolean(riel)).toBe(Boolean(rein));
      if (!riel || !rein) continue;
      pasanganTerlihat = true;
      const diLoket = [riel, rein].some((v) =>
        ["toCounter", "served", "standing"].includes(v.phase ?? ""),
      );
      if (!diLoket && riel.phase === "arriving" && rein.phase === "arriving") {
        expect(Math.hypot(riel.x - rein.x, riel.y - rein.y)).toBeLessThanOrEqual(2.2);
      }
      const kursiRiel = seats.find((s) => s.occupantId === riel.id);
      const kursiRein = seats.find((s) => s.occupantId === rein.id);
      if (kursiRiel && kursiRein && riel.phase === "seated" && rein.phase === "seated") {
        expect(kursiRiel.tile.row).toBe(kursiRein.tile.row);
        expect(Math.abs(kursiRiel.tile.col - kursiRein.tile.col)).toBe(1);
        dudukBerdampingan = true;
      }
    }
    expect(pasanganTerlihat).toBe(true);
    expect(dudukBerdampingan).toBe(true);
  });
});
