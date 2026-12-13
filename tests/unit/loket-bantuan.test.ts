import { describe, expect, it } from "vitest";
import { TITIK_LOKET2_STAF } from "@/lib/game/roles/kasir";
import { GUDANG_ROOM_LAYOUT } from "@/lib/game/roles/gudang";
import { PACKING_ROOM_LAYOUT } from "@/lib/game/roles/packing";
import { RAWAT_INAP_ROOM_LAYOUT } from "@/lib/game/roles/rawat-inap";
import { VAS_ROOM_LAYOUT } from "@/lib/game/roles/vas";
import { KASIR_ROOM_LAYOUT } from "@/lib/game/roles/kasir";

describe("pasien hanya di ruang tunggu", () => {
  it("hanya Kasir (ruang tunggu) yang punya pasien latar", () => {
    expect(KASIR_ROOM_LAYOUT.patients.length).toBeGreaterThan(0);
    for (const l of [GUDANG_ROOM_LAYOUT, PACKING_ROOM_LAYOUT, RAWAT_INAP_ROOM_LAYOUT, VAS_ROOM_LAYOUT]) {
      expect(l.patients).toHaveLength(0);
    }
  });
});

interface KasirDalam {
  queue: { id: string; phase: string }[];
  pasienLoket2: { id: string; phase: string } | null;
  departingNpcs: { id: string }[];
  loket2Dibuka: boolean;
}

describe("Doc Towa membuka loket 2 saat antrean ramai (D-41)", () => {
  it("antrean mencapai ambang: Towa ke loket 2, melayani satu pasien, pasien keluar", async () => {
    const { buatEngineHeadless } = await import("../support/headless");
    const h = await buatEngineHeadless({ role: "kasir", difficulty: "mudah", shiftLength: "pendek" });
    const e = h.engine as unknown as {
      roleController: KasirDalam;
      pengaturStaf: { staf: { tokoh: string; sv: { col: number; row: number } }[] };
      eventSpawnTimerSeconds: number;
      activeRandomEvent: unknown;
    };
    const k = e.roleController;
    const towa = e.pengaturStaf.staf.find((s) => s.tokoh === "towa")!;
    let dilayani: string | null = null;
    let pernahDiLoket = false;
    for (let i = 0; i < 1800 && !dilayani; i += 1) {
      // Matikan event acak agar Towa tidak dipanggil menyampaikan pesan
      e.eventSpawnTimerSeconds = 9999;
      h.advance(0.1);
      if (towa.sv.col === TITIK_LOKET2_STAF.col && towa.sv.row === TITIK_LOKET2_STAF.row) pernahDiLoket = true;
      if (k.pasienLoket2) {
        const id = k.pasienLoket2.id;
        // Tunggu sampai selesai dilayani
        for (let j = 0; j < 400 && k.pasienLoket2; j += 1) {
          e.eventSpawnTimerSeconds = 9999;
          h.advance(0.1);
        }
        if (!k.pasienLoket2 && k.departingNpcs.some((d) => d.id === id)) dilayani = id;
      }
    }
    expect(pernahDiLoket).toBe(true);
    expect(dilayani).not.toBeNull();
    expect(k.queue.some((q) => q.id === dilayani)).toBe(false);
  });
});
