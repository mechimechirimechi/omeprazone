import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findNearestWalkable, findPathAStar, isWalkableTile } from "@/lib/game/pathfinding";

const grid = (rows: string[]) => rows.map((r) => [...r].map((c) => c === "."));

describe("pathfinding A*", () => {
  it("mencari jalur memutari dinding", () => {
    const g = grid([".....", ".###.", "....."]);
    const p = findPathAStar(g, { col: 0, row: 1 }, { col: 4, row: 1 });
    expect(p.at(-1)).toEqual({ col: 4, row: 1 });
    for (const n of p) expect(isWalkableTile(g, n.col, n.row)).toBe(true);
  });
  it("mengembalikan [] bila sudah di tujuan atau tak terjangkau", () => {
    const g = grid([".#.", ".#.", ".#."]);
    expect(findPathAStar(g, { col: 0, row: 0 }, { col: 0, row: 0 })).toEqual([]);
    expect(findPathAStar([], { col: 0, row: 0 }, { col: 1, row: 1 })).toEqual([]);
  });
  it("tujuan tak bisa dilalui diganti tile terdekat", () => {
    const g = grid(["...", ".#.", "..."]);
    expect(findNearestWalkable(g, { col: 1, row: 1 }, { col: 0, row: 0 })).not.toBeNull();
  });
  it("properti: setiap langkah bertetangga 4-arah dan dapat dilalui", () => {
    fc.assert(
      fc.property(
        fc.array(fc.array(fc.boolean(), { minLength: 6, maxLength: 6 }), { minLength: 6, maxLength: 6 }),
        fc.nat(5), fc.nat(5), fc.nat(5), fc.nat(5),
        (g, c0, r0, c1, r1) => {
          g[r0]![c0] = true;
          let prev = { col: c0, row: r0 };
          for (const n of findPathAStar(g, prev, { col: c1, row: r1 })) {
            expect(Math.abs(n.col - prev.col) + Math.abs(n.row - prev.row)).toBe(1);
            expect(isWalkableTile(g, n.col, n.row)).toBe(true);
            prev = n;
          }
        },
      ),
    );
  });
});
