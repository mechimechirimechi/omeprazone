import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ASSET_MANIFEST } from "@/lib/game/assets";
import type { RoleControllerCallbacks } from "@/lib/game/gameplay-types";
import { KASIR_ROOM_LAYOUT, KasirRoleController } from "@/lib/game/roles/kasir";
import { buildWalkableMatrix, type WaitingSeat } from "@/lib/game/roles/types";
import { pasangWindowPalsu } from "../support/headless";

beforeAll(() => {
  pasangWindowPalsu("?e2e=1");
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Acak berbenih (mulberry32) agar urutan kedatangan pasien sama di setiap run tes. */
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

describe("Pasangan pasien Riel & Rein + anti-duplikasi NPC + kurir angkat paket", () => {
  it("aset sprite duduk Riel & Rein serta sheet kurir angkat paket terdaftar lengkap", () => {
    for (const id of [
      "patient-riel-idle",
      "patient-riel-sit",
      "patient-rein-idle",
      "patient-rein-sit",
      "portrait-riel-talk",
      "portrait-rein-talk",
      "npc-ezra-carry",
    ]) {
      const found = ASSET_MANIFEST.find((a) => a.id === id);
      expect(found, id).toBeDefined();
    }
    const ezraCarry = ASSET_MANIFEST.find((a) => a.id === "npc-ezra-carry")!;
    expect(ezraCarry.columns).toBe(8);
    expect(ezraCarry.rows).toBe(5);
  });

  it("tidak pernah ada karakter pasien yang muncul ganda di layar (termasuk saat Loket 2 Doc Towa aktif)", () => {
    const controller = new KasirRoleController("sulit");
    controller.setPembantuLoketSiap(true);
    const walkable = buildWalkableMatrix(KASIR_ROOM_LAYOUT);
    const seats = buatKursiKasir();
    const cb = buatCallbacksKosong();
    const ambientSprites = KASIR_ROOM_LAYOUT.patients.map((p) => p.patientId);

    // Simulasikan 240 detik shift padat (langkah 100 ms = 2.400 frame) termasuk Loket 2 & walkout
    for (let tick = 0; tick < 2400; tick += 1) {
      controller.update(0.1, walkable, cb, seats);
      const visuals = controller.getVisualNpcs();
      const seen = new Set<string>(ambientSprites);
      for (const v of visuals) {
        expect(
          seen.has(v.patientId),
          `Karakter pasien double terdeteksi pada tick ${tick}: ${v.patientId}`,
        ).toBe(false);
        seen.add(v.patientId);
      }
    }
  });

  it("Riel & Rein selalu datang bersamaan, duduk berdampingan, dan berdekatan kecuali saat antre/dilayani obat di loket", () => {
    pasangAcakBerbenih(Number(process.env.BENIH_PASANGAN ?? 20261216));
    const controller = new KasirRoleController("mudah");
    const walkable = buildWalkableMatrix(KASIR_ROOM_LAYOUT);
    const seats = buatKursiKasir();
    const cb = buatCallbacksKosong();

    let pairSpawnObserved = false;
    let adjacentSeatVerified = false;
    let counterSeparationObserved = false;
    let reunitedBeforeExitVerified = false;

    const internal = controller as unknown as {
      queue: { spriteId: string; phase: string; returningFromCounter?: boolean }[];
      departingNpcs: { spriteId: string; phase: string; returningFromCounter?: boolean }[];
    };

    for (let tick = 0; tick < 3600; tick += 1) {
      controller.update(0.1, walkable, cb, seats);
      const visuals = controller.getVisualNpcs();
      const riel = visuals.find((v) => v.patientId === "riel");
      const rein = visuals.find((v) => v.patientId === "rein");

      // Keduanya selalu muncul & keluar layar bersama (tidak pernah salah satu sendirian di layar)
      expect(Boolean(riel)).toBe(Boolean(rein));

      if (riel && rein) {
        pairSpawnObserved = true;

        // Jika keduanya sedang duduk, kursinya wajib bersebelahan di baris yang sama (|colA - colB| === 1)
        const rielSeat = seats.find((s) => s.occupantId === riel.id);
        const reinSeat = seats.find((s) => s.occupantId === rein.id);
        if (rielSeat && reinSeat) {
          expect(rielSeat.tile.row).toBe(reinSeat.tile.row);
          expect(Math.abs(rielSeat.tile.col - reinSeat.tile.col)).toBe(1);
          adjacentSeatVerified = true;
        }

        const rielOrder =
          internal.queue.find((q) => q.spriteId === "riel") ??
          internal.departingNpcs.find((q) => q.spriteId === "riel");
        const reinOrder =
          internal.queue.find((q) => q.spriteId === "rein") ??
          internal.departingNpcs.find((q) => q.spriteId === "rein");

        // Selama tidak ada yang sedang antre/dilayani obat di loket (maupun dalam perjalanan balik dari loket),
        // jarak keduanya selalu berdekatan.
        const anyInCounterFlow =
          riel.phase === "toCounter" ||
          riel.phase === "served" ||
          rein.phase === "toCounter" ||
          rein.phase === "served" ||
          riel.phase === "standing" ||
          rein.phase === "standing" ||
          Boolean(rielOrder?.returningFromCounter) ||
          Boolean(reinOrder?.returningFromCounter);

        const dist = Math.hypot(riel.x - rein.x, riel.y - rein.y);
        if (anyInCounterFlow && dist > 2.2) {
          counterSeparationObserved = true;
        }
        if (!anyInCounterFlow) {
          expect(dist).toBeLessThanOrEqual(2.2);
          if (riel.phase === "leaving" && rein.phase === "leaving") {
            reunitedBeforeExitVerified = true;
          }
        }
      }
    }

    expect(pairSpawnObserved).toBe(true);
    expect(adjacentSeatVerified).toBe(true);
    expect(counterSeparationObserved).toBe(true);
    expect(reunitedBeforeExitVerified).toBe(true);
  });
});
