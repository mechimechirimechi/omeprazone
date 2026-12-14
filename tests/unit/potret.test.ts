import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PEMBICARA_EVENT, RANDOM_EVENTS } from "@/lib/game/events";
import { POTRET_BEREKSPRESI, POTRET_EVENT, srcPotret } from "@/lib/game/potret";

const publik = (src: string) => join(process.cwd(), "public", src);

describe("potret bicara & ekspresi", () => {
  it("Kahoca tidak pernah memakai potret kesal", () => {
    expect(srcPotret("kahoca", "kesal")).toBe("/assets/portraits/kahoca-talk.webp");
  });

  it("potret berekspresi punya berkas biasa dan berkas emosi", () => {
    for (const id of POTRET_BEREKSPRESI) {
      expect(existsSync(publik(srcPotret(id, "biasa")))).toBe(true);
      expect(existsSync(publik(srcPotret(id, "kesal")))).toBe(true);
      expect(srcPotret(id, "kesal")).toContain("-emotion");
    }
  });

  it("karakter tanpa varian emosi tetap memakai potret biasa", () => {
    expect(srcPotret("ezra", "kesal")).toBe("/assets/portraits/ezra-talk.webp");
  });

  it("tiap event berpotret tamu ada di daftar event dan punya pembicara NPC", () => {
    for (const id of Object.keys(POTRET_EVENT)) {
      expect(RANDOM_EVENTS.some((ev) => ev.id === id)).toBe(true);
      expect(PEMBICARA_EVENT[id]).toBeDefined();
      expect(existsSync(publik(srcPotret(POTRET_EVENT[id]!.id, POTRET_EVENT[id]!.ekspresi)))).toBe(true);
    }
  });
});
