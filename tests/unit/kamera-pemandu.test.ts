import { describe, expect, it } from "vitest";
import { CAMERA_BALANCE, CANVAS_BALANCE, GUIDE_BALANCE } from "@/lib/game/balance";
import {
  batasKamera,
  hitungUkuranPandang,
  langkahKamera,
  layarKeDunia,
  targetKamera,
} from "@/lib/game/kamera";
import { alphaTitik, titikSepanjangJalur } from "@/lib/game/pemandu";

const { logicalWidth: W, logicalHeight: H, tileSize, gridOffsetY } = CANVAS_BALANCE;

describe("kamera: ukuran pandang", () => {
  it("ponsel lanskap 851x393: peta diperbesar, tinggi terlihat = tinggiPandangLogis", () => {
    const p = hitungUkuranPandang(851, 393);
    expect(p.tinggi).toBeCloseTo(CAMERA_BALANCE.tinggiPandangLogis, 5);
    expect(p.skala).toBeGreaterThan(Math.min(851 / W, 393 / H));
    expect(p.lebar).toBeLessThan(W);
  });

  it("tidak pernah memperkecil di bawah ukuran pas-layar", () => {
    // Layar sangat lebar & pendek: pas-layar sudah lebih besar dari zoom target
    const p = hitungUkuranPandang(3000, 300, 100000);
    expect(p.skala).toBeCloseTo(Math.min(3000 / W, 300 / H), 6);
  });

  it("desktop 1280x720 juga mengikuti pemain (lebar terlihat < peta)", () => {
    const p = hitungUkuranPandang(1280, 720);
    expect(p.lebar).toBeLessThan(W);
    expect(p.tinggi).toBeLessThan(H);
  });
});

describe("kamera: batas & target", () => {
  const pandang = hitungUkuranPandang(851, 393);
  const inset = { atas: 50, bawah: 45 };

  it("tepi peta boleh bergeser keluar dari bawah HUD", () => {
    const b = batasKamera(pandang, inset);
    expect(b.y[0]).toBe(-inset.atas);
    expect(b.y[1]).toBeCloseTo(H - pandang.tinggi + inset.bawah, 6);
    expect(b.x).toEqual([0, W - pandang.lebar]);
  });

  it("pemain di pojok kiri atas → rak atas terlihat di bawah HUD (kamera dijepit)", () => {
    const t = targetKamera(0, 0, pandang, inset);
    expect(t).toEqual({ x: 0, y: -inset.atas });
  });

  it("pemain di tengah → berada di tengah area yang tidak tertutup HUD", () => {
    const fx = W / 2, fy = H / 2;
    const t = targetKamera(fx, fy, pandang, inset);
    const tengahBersih = inset.atas + (pandang.tinggi - inset.atas - inset.bawah) / 2;
    expect(fy - t.y).toBeCloseTo(tengahBersih, 6);
    expect(fx - t.x).toBeCloseTo(pandang.lebar / 2, 6);
  });

  it("pandangan lebih besar dari peta → dipusatkan (tidak bergeser)", () => {
    const besar = { skala: 1, lebar: W + 200, tinggi: H + 100 };
    const a = targetKamera(0, 0, besar, { atas: 0, bawah: 0 });
    const b = targetKamera(W, H, besar, { atas: 0, bawah: 0 });
    expect(a).toEqual(b);
    expect(a.x).toBe(-100);
  });
});

describe("kamera: gerak", () => {
  it("mengejar target secara halus dan tidak melewati target", () => {
    let c = { x: 0, y: 0 };
    const target = { x: 100, y: 50 };
    for (let i = 0; i < 5; i += 1) {
      const n = langkahKamera(c, target, 1 / 60);
      expect(n.x).toBeGreaterThan(c.x);
      expect(n.x).toBeLessThanOrEqual(target.x);
      c = n;
    }
    for (let i = 0; i < 600; i += 1) c = langkahKamera(c, target, 1 / 60);
    expect(c).toEqual(target);
  });

  it("tidak bergantung FPS: 2 langkah 1/60 ≈ 1 langkah 1/30", () => {
    const t = { x: 100, y: 0 };
    const dua = langkahKamera(langkahKamera({ x: 0, y: 0 }, t, 1 / 60), t, 1 / 60);
    const satu = langkahKamera({ x: 0, y: 0 }, t, 1 / 30);
    expect(dua.x).toBeCloseTo(satu.x, 6);
  });

  it("gerak dikurangi / lompatan jauh → langsung di target", () => {
    expect(langkahKamera({ x: 0, y: 0 }, { x: 10, y: 10 }, 1 / 60, true)).toEqual({ x: 10, y: 10 });
    const jauh = CAMERA_BALANCE.jarakLompat + 1;
    expect(langkahKamera({ x: 0, y: 0 }, { x: jauh, y: 0 }, 1 / 60)).toEqual({ x: jauh, y: 0 });
  });

  it("titik layar → dunia memperhitungkan posisi kamera dan skala", () => {
    expect(layarKeDunia(100, 50, 2, { x: 30, y: -10 })).toEqual({ x: 80, y: 15 });
  });
});

describe("garis bantu cahaya", () => {
  const pusat = (col: number, row: number) => ({
    x: col * tileSize + tileSize / 2,
    y: gridOffsetY + row * tileSize + tileSize / 2,
  });

  it("titik berjarak sama sepanjang jalur dan berakhir di tujuan", () => {
    const awal = pusat(2, 5);
    const jalur = [2, 3, 4, 5, 6].map((d) => ({ col: 2 + d, row: 5 }));
    const titik = titikSepanjangJalur(awal, jalur);
    const jarak = GUIDE_BALANCE.jarakTitikTile * tileSize;
    expect(titik.length).toBeGreaterThan(5);
    for (let i = 1; i < titik.length; i += 1) {
      expect(titik[i]!.x - titik[i - 1]!.x).toBeCloseTo(jarak, 6);
    }
    // titik pertama tidak menimpa karakter
    expect(titik[0]!.x - awal.x).toBeGreaterThanOrEqual(GUIDE_BALANCE.lewatiAwalTile * tileSize - 1e-6);
    // titik terakhir tidak melewati tujuan
    expect(titik.at(-1)!.x).toBeLessThanOrEqual(pusat(8, 5).x + 1e-6);
  });

  it("mengikuti belokan jalur (tetap di jalur, tidak memotong dinding)", () => {
    const awal = pusat(1, 1);
    const jalur = [{ col: 2, row: 1 }, { col: 3, row: 1 }, { col: 3, row: 2 }, { col: 3, row: 3 }];
    const titik = titikSepanjangJalur(awal, jalur);
    for (const t of titik) {
      const diBarisAtas = Math.abs(t.y - pusat(0, 1).y) < 1e-6;
      const diKolomBelok = Math.abs(t.x - pusat(3, 0).x) < 1e-6;
      expect(diBarisAtas || diKolomBelok).toBe(true);
    }
  });

  it("jalur kosong → tidak ada titik; jumlah titik dibatasi", () => {
    expect(titikSepanjangJalur(pusat(0, 0), [])).toEqual([]);
    const panjang = Array.from({ length: 400 }, (_, i) => ({ col: i, row: 0 }));
    expect(titikSepanjangJalur(pusat(0, 0), panjang).length).toBe(GUIDE_BALANCE.titikMaks);
  });

  it("kecerahan lembut: selalu di rentang min..maks dan tetap saat gerak dikurangi", () => {
    for (let t = 0; t < 3; t += 0.1) {
      for (let i = 0; i < 10; i += 1) {
        const a = alphaTitik(i, 10, t, false);
        expect(a).toBeGreaterThanOrEqual(GUIDE_BALANCE.alphaMin - 1e-9);
        expect(a).toBeLessThanOrEqual(GUIDE_BALANCE.alphaMaks + 1e-9);
      }
    }
    expect(alphaTitik(3, 10, 0, true)).toBe(alphaTitik(3, 10, 5, true));
    expect(GUIDE_BALANCE.alphaMaks).toBeLessThanOrEqual(0.6);
  });
});
