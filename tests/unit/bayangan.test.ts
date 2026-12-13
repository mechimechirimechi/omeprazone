import { describe, expect, it } from "vitest";
import { kotakBayangan, type ShadowSpec } from "@/lib/game/shadows";

const spec = (x: number, y: number, rx: number, ry: number): ShadowSpec => ({
  x,
  y,
  rx,
  ry,
  anchorX: x,
  anchorY: y,
});

describe("kotakBayangan (area kotor layer bayangan)", () => {
  it("kosong bila tidak ada bayangan", () => {
    expect(kotakBayangan([], 960, 540)).toBeNull();
  });

  it("mencakup seluruh elips dengan margin", () => {
    const k = kotakBayangan([spec(100, 200, 13, 5), spec(300, 250, 16, 5)], 960, 540)!;
    expect(k.x).toBeLessThanOrEqual(100 - 13);
    expect(k.y).toBeLessThanOrEqual(200 - 5);
    expect(k.x + k.w).toBeGreaterThanOrEqual(300 + 16);
    expect(k.y + k.h).toBeGreaterThanOrEqual(250 + 5);
  });

  it("dijepit ke ukuran layer dan kosong bila di luar layer", () => {
    const k = kotakBayangan([spec(2, 2, 13, 5)], 960, 540)!;
    expect(k.x).toBe(0);
    expect(k.y).toBe(0);
    expect(kotakBayangan([spec(2000, 2000, 10, 4)], 960, 540)).toBeNull();
  });
});
