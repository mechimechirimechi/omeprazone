import {
  BADGE_BALANCE,
  type DifficultyId,
  ROLE_IDS,
  type RoleId,
} from "./balance";
import type { EarlyGameOverReason, ShiftStats } from "./stats";

export const BADGE_IDS = [
  "zero_mistake",
  "counselor_ace",
  "hard_survivor",
  "lasa_hawk",
  "calm_ward",
  "high_morale",
  "speed_counter",
  "all_rounder",
] as const;

export type BadgeId = (typeof BADGE_IDS)[number];

export interface BadgeEvaluationContext {
  role: RoleId;
  difficulty: DifficultyId;
  served: number;
  mistakes: number;
  lasaTrapsHit: number;
  walkouts: number;
  maxCounselingStreak: number;
  finalStats: ShiftStats;
  earlyGameOverReason: EarlyGameOverReason | null;
  completedRolesHistory: readonly RoleId[];
}

export function evaluateNewlyUnlockedBadges(
  ctx: BadgeEvaluationContext,
  alreadyUnlocked: readonly string[],
): BadgeId[] {
  if (ctx.earlyGameOverReason !== null) {
    return [];
  }

  const existing = new Set(alreadyUnlocked);
  const newlyUnlocked: BadgeId[] = [];

  const grant = (id: BadgeId) => {
    if (!existing.has(id)) {
      existing.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (
    ctx.served >= BADGE_BALANCE.minServedForZeroMistake &&
    ctx.mistakes === 0
  ) {
    grant("zero_mistake");
  }

  if (ctx.maxCounselingStreak >= BADGE_BALANCE.counselorStreakTarget) {
    grant("counselor_ace");
  }

  if (ctx.difficulty === "sulit" && ctx.served >= 1) {
    grant("hard_survivor");
  }

  if (
    ctx.served >= BADGE_BALANCE.minServedForZeroMistake &&
    ctx.lasaTrapsHit === 0
  ) {
    grant("lasa_hawk");
  }

  if (ctx.served >= 1 && ctx.finalStats.kacau < BADGE_BALANCE.calmWardMaxKacau) {
    grant("calm_ward");
  }

  if (ctx.served >= 1 && ctx.finalStats.moral >= BADGE_BALANCE.highMoraleMin) {
    grant("high_morale");
  }

  if (
    ctx.served >= BADGE_BALANCE.fastCounterMinServed &&
    ctx.walkouts === 0
  ) {
    grant("speed_counter");
  }

  const rolesSet = new Set<RoleId>([...ctx.completedRolesHistory, ctx.role]);
  if (ROLE_IDS.every((r) => rolesSet.has(r))) {
    grant("all_rounder");
  }

  return newlyUnlocked;
}
