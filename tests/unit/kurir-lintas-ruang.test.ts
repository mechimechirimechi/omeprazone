import { beforeAll, describe, expect, it } from "vitest";
import type { AssetRegistry } from "@/lib/game/assets";
import type { RoleId } from "@/lib/game/balance";
import type { StafHidup } from "@/lib/game/kesadaran-npc";
import { denahDenganRekan, idSpriteRekan, PASANGAN_KERJA, pilihPengantar, rekanSiap } from "@/lib/game/pasangan-kerja";
import { ruangDiTile, type PetaDunia } from "@/lib/game/peta-dunia";
import { VAS_ROOM_LAYOUT } from "@/lib/game/roles/vas";
import { buatEngineHeadless, pasangWindowPalsu } from "../support/headless";

beforeAll(() => {
  pasangWindowPalsu("?e2e=1&events=0");
});

interface Dalam {
  stafDigambar(): readonly { assetId: string }[];
  pengantar: { staf: StafHidup; fase: string } | null;
  stafTetangga: Map<RoleId, { staf: StafHidup[] }>;
  petaDunia: PetaDunia;
  roleController: {
    getTumpukanPaket(): { jumlah: number }[];
    getVisualNpcs(): { patientId: string }[];
    getCurrentTaskText(): string;
  };
}

/** Posisi dunia (koordinat ruangan aktif) dari satu tokoh, dan di berapa tempat ia terlihat. */
function lacak(d: Dalam, tokoh: string): { tempat: number; x: number; y: number } {
  let tempat = 0;
  let x = Number.NaN;
  let y = Number.NaN;
  for (const [role, pengatur] of d.stafTetangga) {
    const ruang = d.petaDunia.ruang.find((r) => r.role === role)!;
    for (const s of pengatur.staf) {
      if (s.tokoh !== tokoh || s.dipinjamLuar) continue;
      tempat += 1;
      x = s.sv.col + ruang.ox;
      y = s.sv.row + ruang.oy;
    }
  }
  if (d.pengantar?.staf.tokoh === tokoh) {
    tempat += 1;
    x = d.pengantar.staf.sv.col;
    y = d.pengantar.staf.sv.row;
  }
  tempat += d.roleController.getVisualNpcs().filter((n) => n.patientId === tokoh).length;
  return { tempat, x, y };
}

function asetRekanTermuat(): AssetRegistry {
  const m: AssetRegistry = new Map();
  for (const p of PASANGAN_KERJA) {
    for (const id of idSpriteRekan(p.rekan)) {
      m.set(id, { def: { id } as never, image: null, status: "loaded" });
    }
  }
  return m;
}

describe("kurir berjalan sungguhan antar ruangan (tidak kembar, tidak menghilang)", () => {
  it("di Gudang, Ezra datang dari Unit VAS lewat pintu, menaruh kiriman, lalu pulang", async () => {
    const h = await buatEngineHeadless({ role: "gudang", difficulty: "mudah", shiftLength: "penuh" });
    const d = h.engine as unknown as Dalam;
    // Gudang tidak lagi punya kurir Ezra sendiri
    expect(d.roleController.getVisualNpcs()).toHaveLength(0);

    let sebelum = lacak(d, "ezra");
    expect(sebelum.tempat).toBe(1);
    const ruangDilewati = new Set<string>();
    let pernahAntar = false;
    let sampaiDock = false;
    let pulangLagi = false;
    for (let i = 0; i < 20 * 180 && !pulangLagi; i += 1) {
      h.advance(0.05);
      const kini = lacak(d, "ezra");
      // Selalu tepat satu Ezra, dan tidak pernah melompat (berjalan, bukan berpindah seketika)
      expect(kini.tempat).toBe(1);
      expect(Math.hypot(kini.x - sebelum.x, kini.y - sebelum.y)).toBeLessThan(0.6);
      sebelum = kini;
      if (d.pengantar) {
        pernahAntar = true;
        const r = ruangDiTile(d.petaDunia, Math.round(kini.x), Math.round(kini.y));
        if (r) ruangDilewati.add(r.role);
      }
      if (d.pengantar?.fase === "pulang") sampaiDock = true;
      if (sampaiDock && !d.pengantar) pulangLagi = true;
    }
    expect(pernahAntar).toBe(true);
    expect(sampaiDock).toBe(true);
    expect(pulangLagi).toBe(true);
    // Dari Unit VAS ke Gudang pasti melewati ruangan di antaranya
    expect(ruangDilewati.has("vas")).toBe(true);
    expect(ruangDilewati.has("gudang")).toBe(true);
    expect(ruangDilewati.size).toBeGreaterThanOrEqual(3);
  });

  it("kiriman baru bisa diperiksa setelah benar-benar ada di RECEIVING DOCK", async () => {
    const h = await buatEngineHeadless({ role: "gudang", difficulty: "mudah", shiftLength: "penuh" });
    const d = h.engine as unknown as Dalam;
    // Kiriman pagi sudah ada di dock saat shift mulai
    expect(d.roleController.getTumpukanPaket()[0]?.jumlah).toBe(1);
    (d.roleController as unknown as { kirimanDiDock: number }).kirimanDiDock = 0;
    for (let i = 0; i < 400 && d.roleController.getCurrentTaskText().includes("Tunggu sebentar") === false; i += 1) {
      h.advance(0.05);
    }
    expect(d.roleController.getCurrentTaskText()).toContain("Kurir sedang membawa kiriman");
    h.stasiun("dock");
    expect(d.roleController.getCurrentTaskText()).toContain("Kurir sedang membawa kiriman");
    for (let i = 0; i < 20 * 120 && d.roleController.getTumpukanPaket().length === 0; i += 1) h.advance(0.05);
    expect(d.roleController.getTumpukanPaket().length).toBeGreaterThan(0);
    h.stasiun("dock");
    expect(d.roleController.getCurrentTaskText()).not.toContain("RECEIVING DOCK");
  });

  it("bila sprite Edmin sudah ada, Edmin yang mengantar dan Ezra tetap bekerja di Unit VAS", async () => {
    const h = await buatEngineHeadless({
      role: "gudang",
      difficulty: "mudah",
      shiftLength: "penuh",
      assets: asetRekanTermuat(),
    });
    const d = h.engine as unknown as Dalam;
    const vas = d.stafTetangga.get("vas")!;
    expect(vas.staf.some((s) => s.tokoh === "edmin")).toBe(true);
    let kurirMengantar = false;
    for (let i = 0; i < 20 * 120; i += 1) {
      h.advance(0.05);
      if (d.pengantar?.staf.tokoh === "edmin") kurirMengantar = true;
      expect(vas.staf.find((s) => s.tokoh === "ezra")!.dipinjamLuar).toBe(false);
      expect(lacak(d, "edmin").tempat).toBe(1);
      expect(lacak(d, "ezra").tempat).toBe(1);
    }
    expect(kurirMengantar).toBe(true);
  });
});

/** Berapa kali setiap staf bernama terlihat di seluruh peta (ruangan aktif, tetangga, tamu, pengantar). */
function hitungTerlihat(d: Dalam): Map<string, number> {
  const jumlah = new Map<string, number>();
  const tambah = (k: string) => jumlah.set(k, (jumlah.get(k) ?? 0) + 1);
  for (const sv of d.stafDigambar()) {
    if (sv.assetId.startsWith("npc-")) tambah(sv.assetId.slice(4));
  }
  for (const pengatur of d.stafTetangga.values()) {
    for (const s of pengatur.staf) if (!s.dipinjamLuar) tambah(s.tokoh);
  }
  for (const n of d.roleController.getVisualNpcs()) {
    for (const t of TOKOH) if (n.patientId.includes(t)) tambah(t);
  }
  return jumlah;
}

const TOKOH = ["don", "towa", "ciel", "sooda", "ezra", "edmin"] as const;
const SEMUA_RUANG: RoleId[] = ["gudang", "kasir", "rawat_inap", "packing", "vas"];

describe("Ezra dan Edmin tidak pernah kembar", () => {
  for (const role of SEMUA_RUANG) {
    it(`dari ruangan ${role}: Ezra dan Edmin masing-masing tepat satu, staf lain paling banyak satu`, async () => {
      const h = await buatEngineHeadless({
        role,
        difficulty: "mudah",
        shiftLength: "penuh",
        assets: asetRekanTermuat(),
      });
      const d = h.engine as unknown as Dalam;
      for (let i = 0; i < 20 * 45; i += 1) {
        h.advance(0.05);
        const n = hitungTerlihat(d);
        expect(n.get("ezra") ?? 0).toBe(1);
        expect(n.get("edmin") ?? 0).toBe(1);
        for (const t of TOKOH) expect(n.get(t) ?? 0).toBeLessThanOrEqual(1);
      }
    });
  }

  it("tanpa sprite Edmin, Edmin tidak muncul sama sekali dan Ezra tetap satu", async () => {
    const h = await buatEngineHeadless({ role: "vas", difficulty: "mudah", shiftLength: "penuh" });
    const d = h.engine as unknown as Dalam;
    for (let i = 0; i < 20 * 30; i += 1) {
      h.advance(0.05);
      const n = hitungTerlihat(d);
      expect(n.get("edmin") ?? 0).toBe(0);
      expect(n.get("ezra") ?? 0).toBe(1);
    }
  });
});

describe("kerja berpasangan", () => {
  it("Edmin hanya ikut bila semua sprite-nya termuat", () => {
    const p = PASANGAN_KERJA[0]!;
    expect(rekanSiap(p.rekan, () => false)).toBe(false);
    expect(rekanSiap(p.rekan, () => true)).toBe(true);
    expect(pilihPengantar(p, false)).toBe("ezra");
    expect(pilihPengantar(p, true)).toBe("edmin");
  });

  it("rekan ditambahkan ke denah ruangannya dengan rutinitas yang sama dengan Ezra", () => {
    expect(denahDenganRekan(VAS_ROOM_LAYOUT, "vas", [])).toBe(VAS_ROOM_LAYOUT);
    const denah = denahDenganRekan(VAS_ROOM_LAYOUT, "vas", ["edmin"]);
    expect(denah.staffAndVehicles.some((sv) => sv.assetId === "npc-edmin")).toBe(true);
    expect(denah.rutinitasStaf?.edmin).toEqual(VAS_ROOM_LAYOUT.rutinitasStaf?.ezra);
    // Ruangan lain tidak berubah
    expect(denahDenganRekan(VAS_ROOM_LAYOUT, "gudang", ["edmin"])).toBe(VAS_ROOM_LAYOUT);
  });
});
