import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASSET_MANIFEST, isCriticalAsset } from "@/lib/game/assets";

/**
 * Anggaran ukuran aset (Fase G): sprite karakter, potret, & tileset disimpan sebagai WebP lossless
 * (piksel identik dengan PNG asli). Tahap 1 (sebelum tombol SAYA SUDAH SIAP) harus tetap kecil.
 * Angka sebelum Fase G: tahap 1 = 376,1 KB (21 berkas), tahap 2 = 3.891,5 KB (106 berkas).
 * Backlog kecepatan (D-28): sprite tokoh & strip ikon pindah ke tahap 2, tahap 1 tinggal ±20 KB.
 * Skin pemain (Doc Sensei, VAS Susi, VAS Sensei) menambah 15 strip & 3 potret di tahap 2 (±800 KB),
 * Sprite & potret lalu dipalet ulang (≤256 warna, WebP lossless) sehingga total turun ke ±2.000 KB;
 * anggaran total kembali ke 3.600 KB. Tahap 1 tetap 40 KB.
 * Pasangan pasien Riel & Rein serta pose angkat paket Kurir Ezra ditambahkan, dipalet ulang dengan cara yang sama.
 */
const ANGGARAN_KB = { tahap1: 40, total: 3600 } as const;

const ukuran = (src: string) => statSync(`public${src}`).size;

describe("anggaran aset", () => {
  it("semua berkas di manifest ada; sprite/potret/tileset memakai WebP", () => {
    for (const def of ASSET_MANIFEST) {
      expect(ukuran(def.src), def.src).toBeGreaterThan(0);
      if (/\/assets\/(characters|portraits|tiles)\//.test(def.src)) {
        expect(def.src.endsWith(".webp"), def.src).toBe(true);
      }
    }
  });

  it("ukuran tahap 1 & total di bawah anggaran", () => {
    const kritis = ASSET_MANIFEST.filter(isCriticalAsset);
    const tertunda = ASSET_MANIFEST.filter((d) => !isCriticalAsset(d));
    const kb = (daftar: typeof kritis) => daftar.reduce((a, d) => a + ukuran(d.src), 0) / 1024;
    const hasil = {
      tahap1: { berkas: kritis.length, kb: Math.round(kb(kritis) * 10) / 10 },
      tahap2: { berkas: tertunda.length, kb: Math.round(kb(tertunda) * 10) / 10 },
    };
    mkdirSync("reports/perf", { recursive: true });
    writeFileSync("reports/perf/aset.json", JSON.stringify(hasil, null, 2));
    expect(hasil.tahap1.kb).toBeLessThanOrEqual(ANGGARAN_KB.tahap1);
    expect(hasil.tahap1.kb + hasil.tahap2.kb).toBeLessThanOrEqual(ANGGARAN_KB.total);
  });
});

describe("pembulatan posisi sprite ke piksel perangkat", () => {
  it("skala 2,5: posisi dibulatkan ke kelipatan 0,4 piksel logis, bukan ke piksel logis utuh", async () => {
    const { aturSkalaPiksel, snapPiksel } = await import("@/lib/game/assets");
    aturSkalaPiksel(2.5);
    expect(snapPiksel(10.3)).toBeCloseTo(10.4, 5);
    expect(snapPiksel(10.1)).toBeCloseTo(10.0, 5);
    // gerak 0,5 px logis per frame tetap terlihat bergeser (tidak tertahan seperti pembulatan logis)
    const a = snapPiksel(100);
    const b = snapPiksel(100.5);
    expect(b - a).toBeGreaterThan(0);
    aturSkalaPiksel(Number.NaN);
    expect(snapPiksel(3.4)).toBe(3);
    aturSkalaPiksel(1);
  });
});
