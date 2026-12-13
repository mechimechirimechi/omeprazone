import { describe, expect, it } from "vitest";
import { PengaturStaf } from "@/lib/game/kesadaran-npc";
import { GUDANG_ROOM_LAYOUT, GudangRoleController } from "@/lib/game/roles/gudang";
import { buildWalkableMatrix } from "@/lib/game/roles/types";
import { VAS_ROOM_LAYOUT } from "@/lib/game/roles/vas";

function acakTetap(benih: number): () => number {
  let x = benih;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

describe("Kurir Ezra membawa paket (D-42)", () => {
  it("di Unit VAS Ezra mengambil, membawa, dan menaruh paket di meja MAIL RX", () => {
    const pengatur = new PengaturStaf(VAS_ROOM_LAYOUT, buildWalkableMatrix(VAS_ROOM_LAYOUT), acakTetap(7));
    const ezra = pengatur.staf.find((s) => s.tokoh === "ezra")!;
    expect(ezra).toBeDefined();
    expect(pengatur.tumpukanPaket.get("5,6")?.jumlah).toBe(1);

    let pernahBawa = false;
    let pernahTaruh = false;
    let pernahAmbilAnim = false;
    for (let i = 0; i < 60 * 240; i++) {
      pengatur.update(1 / 60, { x: 1, y: 9 }, false);
      if (ezra.bawaPaket) {
        pernahBawa = true;
        // Saat membawa paket Ezra hanya menuju titik untuk menaruh paket
        if (ezra.bergerak) expect(ezra.titikKini.paket).toBe("taruh");
      }
      if (ezra.paketGerak?.ambil) pernahAmbilAnim = true;
      if (ezra.paketGerak && !ezra.paketGerak.ambil) pernahTaruh = true;
      const tumpuk = pengatur.tumpukanPaket.get("5,6")?.jumlah ?? 0;
      expect(tumpuk).toBeLessThanOrEqual(3);
    }
    expect(pernahBawa).toBe(true);
    expect(pernahAmbilAnim).toBe(true);
    expect(pernahTaruh).toBe(true);
  });

  it("di Gudang Ezra datang membawa paket kiriman lalu menaruhnya di RECEIVING DOCK", () => {
    const g = new GudangRoleController("mudah");
    const walkable = buildWalkableMatrix(GUDANG_ROOM_LAYOUT);
    const panggilan = new Proxy({}, { get: () => () => {} }) as never;
    let datangBawa = false;
    let diDock = false;
    for (let i = 0; i < 60 * 60 && !diDock; i++) {
      g.update(1 / 60, walkable, panggilan);
      const kurir = g.getVisualNpcs()[0];
      if (kurir?.paket?.bawa && kurir.moving) datangBawa = true;
      diDock = g.getTumpukanPaket().length > 0;
    }
    expect(datangBawa).toBe(true);
    expect(diDock).toBe(true);
  });
});
