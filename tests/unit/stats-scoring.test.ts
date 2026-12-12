import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DIFFICULTY_IDS, ROLE_IDS, SHIFT_LENGTH_IDS, computeMaxPlausibleMetrics, getGameMinutesPerRealSecond, SCORING_BALANCE, STAT_BALANCE } from "@/lib/game/balance";
import { calculateShiftScoreBreakdown } from "@/lib/game/scoring";
import { applyPantryRecovery, applyPassiveStatTick, applyStatDelta, checkEarlyGameOver, createInitialStats, type ShiftStats } from "@/lib/game/stats";

const meter = (s: ShiftStats) => [s.tenaga, s.stamina, s.moral, s.kacau];
const delta = fc.record({
  tenaga: fc.option(fc.double({ min: -500, max: 500, noNaN: true }), { nil: undefined }),
  stamina: fc.option(fc.double({ min: -500, max: 500, noNaN: true }), { nil: undefined }),
  moral: fc.option(fc.double({ min: -500, max: 500, noNaN: true }), { nil: undefined }),
  uang: fc.option(fc.double({ min: -500, max: 500, noNaN: true }), { nil: undefined }),
  kacau: fc.option(fc.double({ min: -500, max: 500, noNaN: true }), { nil: undefined }),
});

describe("stats", () => {
  it("properti: stat selalu 0–100 dan tidak NaN", () => {
    fc.assert(
      fc.property(fc.array(delta, { maxLength: 40 }), fc.constantFrom(...DIFFICULTY_IDS), fc.double({ min: 0, max: 5, noNaN: true }), fc.nat(30), fc.boolean(),
        (ds, diff, dt, q, walk) => {
          const s = createInitialStats();
          for (const d of ds) {
            applyStatDelta(s, d);
            applyPassiveStatTick(s, dt, walk, q, diff);
            for (const v of meter(s)) {
              expect(Number.isNaN(v)).toBe(false);
              expect(v).toBeGreaterThanOrEqual(STAT_BALANCE.min);
              expect(v).toBeLessThanOrEqual(STAT_BALANCE.max);
            }
            expect(s.uang).toBeGreaterThanOrEqual(0);
          }
        }),
    );
  });
  it("game over dini untuk ketiga kondisi", () => {
    const s = createInitialStats();
    expect(checkEarlyGameOver(s)).toBeNull();
    expect(checkEarlyGameOver({ ...s, tenaga: 0 })).toBe("tenaga_habis");
    expect(checkEarlyGameOver({ ...s, moral: 0 })).toBe("moral_habis");
    expect(checkEarlyGameOver({ ...s, kacau: 100 })).toBe("kacau_penuh");
  });
  it("pantri memulihkan tenaga dan memakan waktu", () => {
    const s = createInitialStats();
    applyStatDelta(s, { tenaga: -50 });
    const before = s.tenaga;
    expect(applyPantryRecovery(s, "fullMeal")).toBeGreaterThan(0);
    expect(s.tenaga).toBeGreaterThan(before);
  });
});

describe("scoring", () => {
  const input = fc.record({
    served: fc.nat(500), correctAnswers: fc.nat(500), totalQuestions: fc.nat(500), mistakes: fc.nat(500),
    finalStats: fc.record({ tenaga: fc.double({ min: 0, max: 100, noNaN: true }), stamina: fc.double({ min: 0, max: 100, noNaN: true }), moral: fc.double({ min: 0, max: 100, noNaN: true }), uang: fc.nat(100000), kacau: fc.double({ min: 0, max: 100, noNaN: true }) }),
    difficulty: fc.constantFrom(...DIFFICULTY_IDS), shiftLength: fc.constantFrom(...SHIFT_LENGTH_IDS),
    earlyGameOverReason: fc.constantFrom(null, "tenaga_habis" as const, "moral_habis" as const, "kacau_penuh" as const),
  });
  it("properti: skor dalam batas, integer, tanpa NaN; akurasi 0–100", () => {
    fc.assert(fc.property(input, (i) => {
      const b = calculateShiftScoreBreakdown(i);
      expect(Number.isInteger(b.finalScore)).toBe(true);
      expect(b.finalScore).toBeGreaterThanOrEqual(0);
      expect(b.finalScore).toBeLessThanOrEqual(SCORING_BALANCE.maxPossibleScoreHardCap);
      expect(b.accuracyPercent).toBeGreaterThanOrEqual(0);
      expect(b.accuracyPercent).toBeLessThanOrEqual(100);
      expect([0, 1, 2, 3]).toContain(b.stars);
    }));
  });
  it("game over dini memotong skor", () => {
    const base = { served: 10, correctAnswers: 10, totalQuestions: 10, mistakes: 0, finalStats: createInitialStats(), difficulty: "sedang" as const, shiftLength: "sedang" as const };
    expect(calculateShiftScoreBreakdown({ ...base, earlyGameOverReason: "moral_habis" }).finalScore)
      .toBeLessThan(calculateShiftScoreBreakdown({ ...base, earlyGameOverReason: null }).finalScore);
  });
});

describe("balance", () => {
  it("laju jam positif dan batas kewajaran masuk akal untuk semua kombinasi", () => {
    for (const r of ROLE_IDS) for (const d of DIFFICULTY_IDS) for (const l of SHIFT_LENGTH_IDS) {
      expect(getGameMinutesPerRealSecond(d, l)).toBeGreaterThan(0);
      const m = computeMaxPlausibleMetrics(r, d, l);
      expect(m.maxServed).toBeGreaterThan(0);
      expect(m.maxScore).toBeGreaterThan(0);
      expect(m.maxScore).toBeLessThanOrEqual(SCORING_BALANCE.maxPossibleScoreHardCap);
    }
  });
  it("batas bintang naik", () => {
    const t = SCORING_BALANCE.starThresholds;
    expect(t.oneStar).toBeLessThan(t.twoStars);
    expect(t.twoStars).toBeLessThan(t.threeStars);
  });
});
