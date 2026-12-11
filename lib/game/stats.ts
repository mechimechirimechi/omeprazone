import { type DifficultyId, STAT_BALANCE } from "./balance";

export interface ShiftStats {
  tenaga: number;
  stamina: number;
  moral: number;
  uang: number;
  kacau: number;
}

export type EarlyGameOverReason = "tenaga_habis" | "moral_habis" | "kacau_penuh";

export function createInitialStats(): ShiftStats {
  return {
    tenaga: STAT_BALANCE.initial.tenaga,
    stamina: STAT_BALANCE.initial.stamina,
    moral: STAT_BALANCE.initial.moral,
    uang: STAT_BALANCE.initial.uang,
    kacau: STAT_BALANCE.initial.kacau,
  };
}

export function clampMeter(value: number): number {
  return Math.max(STAT_BALANCE.min, Math.min(STAT_BALANCE.max, value));
}

export function applyStatDelta(
  stats: ShiftStats,
  delta: Partial<ShiftStats>,
): void {
  if (delta.tenaga !== undefined) {
    stats.tenaga = clampMeter(stats.tenaga + delta.tenaga);
  }
  if (delta.stamina !== undefined) {
    stats.stamina = clampMeter(stats.stamina + delta.stamina);
  }
  if (delta.moral !== undefined) {
    stats.moral = clampMeter(stats.moral + delta.moral);
  }
  if (delta.uang !== undefined) {
    stats.uang = Math.max(0, Math.round(stats.uang + delta.uang));
  }
  if (delta.kacau !== undefined) {
    stats.kacau = clampMeter(stats.kacau + delta.kacau);
  }
}

export function applyPassiveStatTick(
  stats: ShiftStats,
  dtSeconds: number,
  isWalking: boolean,
  queuedCount: number,
  difficulty: DifficultyId,
): void {
  const drainMult = STAT_BALANCE.difficultyDrainMultiplier[difficulty];
  const tenagaDrain =
    (STAT_BALANCE.rates.tenagaPassiveDrainPerSecond +
      (isWalking ? STAT_BALANCE.rates.tenagaWalkDrainPerSecond : 0)) *
    drainMult *
    dtSeconds;

  stats.tenaga = clampMeter(stats.tenaga - tenagaDrain);

  if (!isWalking) {
    stats.stamina = clampMeter(
      stats.stamina +
        STAT_BALANCE.rates.staminaPassiveRecoveryPerSecond * dtSeconds,
    );
  }

  const extraQueue = Math.max(
    0,
    queuedCount - STAT_BALANCE.rates.queueCrowdThreshold,
  );
  if (extraQueue > 0) {
    stats.kacau = clampMeter(
      stats.kacau +
        extraQueue *
          STAT_BALANCE.rates.kacauPerExtraQueuedPerSecond *
          drainMult *
          dtSeconds,
    );
    stats.moral = clampMeter(
      stats.moral -
        STAT_BALANCE.rates.moralDrainLongQueuePerSecond * drainMult * dtSeconds,
    );
  }
}

export function applyPantryRecovery(
  stats: ShiftStats,
  mode: "quickDrink" | "fullMeal",
): number {
  const cfg = STAT_BALANCE.pantry[mode];
  applyStatDelta(stats, {
    tenaga: cfg.tenagaGain,
    stamina: cfg.staminaGain,
    moral: cfg.moralGain,
    kacau: -cfg.kacauDrop,
  });
  return cfg.gameMinutesCost;
}

export function checkEarlyGameOver(
  stats: ShiftStats,
): EarlyGameOverReason | null {
  if (stats.tenaga <= STAT_BALANCE.gameOver.minTenaga) return "tenaga_habis";
  if (stats.moral <= STAT_BALANCE.gameOver.minMoral) return "moral_habis";
  if (stats.kacau >= STAT_BALANCE.gameOver.maxKacau) return "kacau_penuh";
  return null;
}
