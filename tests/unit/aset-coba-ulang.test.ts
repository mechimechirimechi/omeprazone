import { afterEach, describe, expect, it } from "vitest";

const gagalSekali = new Set<string>();
const sudahGagal = new Set<string>();
const selaluGagal = new Set<string>();

class GambarPalsu {
  decoding = "";
  naturalWidth = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(v: string) {
    const dasar = v.split("?")[0]!;
    setTimeout(() => {
      const gagal = selaluGagal.has(dasar) || (gagalSekali.has(dasar) && !sudahGagal.has(dasar));
      if (gagal) {
        sudahGagal.add(dasar);
        this.onerror?.();
      } else {
        this.naturalWidth = 32;
        this.onload?.();
      }
    }, 0);
  }
}

describe("pemuatan aset dicoba ulang saat gagal (aset kadang tidak muncul di sebagian browser)", () => {
  const asli = (globalThis as { window?: unknown }).window;
  afterEach(() => {
    (globalThis as { window?: unknown }).window = asli;
  });

  it("gagal sekali lalu berhasil → status loaded; gagal terus → error", async () => {
    (globalThis as { window?: unknown }).window = {
      Image: GambarPalsu,
      setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
      addEventListener: () => {},
    };
    gagalSekali.add("/assets/items/parcel-box.png");
    selaluGagal.add("/assets/items/prescription-slip.png");
    const { preloadAllAssets } = await import("@/lib/game/assets");
    const reg = await preloadAllAssets();
    expect(reg.get("item-parcel-box")?.status).toBe("loaded");
    expect(reg.get("item-rx-slip")?.status).toBe("error");
  }, 10000);
});
