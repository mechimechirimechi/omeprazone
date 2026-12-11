import {
  DIFFICULTY_SCORE_MULTIPLIER,
  type DifficultyId,
  SCORING_BALANCE,
  SHIFT_LENGTH_SCORE_MULTIPLIER,
  type ShiftLengthId,
} from "./balance";
import type { EarlyGameOverReason, ShiftStats } from "./stats";

export interface ScoreInput {
  served: number;
  correctAnswers: number;
  totalQuestions: number;
  mistakes: number;
  finalStats: ShiftStats;
  difficulty: DifficultyId;
  shiftLength: ShiftLengthId;
  earlyGameOverReason: EarlyGameOverReason | null;
}

export interface ScoreBreakdown {
  servedPoints: number;
  counselingPoints: number;
  accuracyPercent: number;
  accuracyBonus: number;
  remainingStatsPoints: number;
  moneyPoints: number;
  mistakePenalty: number;
  difficultyMultiplier: number;
  shiftLengthMultiplier: number;
  earlyGameOverApplied: boolean;
  finalScore: number;
  stars: 0 | 1 | 2 | 3;
}

export function calculateShiftScoreBreakdown(input: ScoreInput): ScoreBreakdown {
  const servedPoints = input.served * SCORING_BALANCE.pointsPerServed;
  const counselingPoints =
    input.correctAnswers * SCORING_BALANCE.pointsPerCorrectAnswer;

  const totalAttempts = Math.max(input.served + input.mistakes, input.totalQuestions);
  const accuracyPercent =
    totalAttempts > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((totalAttempts - input.mistakes) / totalAttempts) * 100,
            ),
          ),
        )
      : input.served > 0 && input.mistakes === 0
        ? 100
        : 0;

  const accuracyBonus =
    input.served >= 3 && input.mistakes === 0
      ? SCORING_BALANCE.accuracyPerfectBonus
      : 0;

  const remainingVitality =
    Math.max(0, Math.round(input.finalStats.tenaga)) +
    Math.max(0, Math.round(input.finalStats.stamina)) +
    Math.max(0, Math.round(input.finalStats.moral)) +
    Math.max(0, Math.round(100 - input.finalStats.kacau));

  const remainingStatsPoints =
    remainingVitality * SCORING_BALANCE.pointsPerRemainingStatUnit;
  const moneyPoints =
    Math.max(0, Math.round(input.finalStats.uang)) *
    SCORING_BALANCE.pointsPerMoneyUnit;
  const mistakePenalty = input.mistakes * SCORING_BALANCE.penaltyPerMistake;

  const rawScore = Math.max(
    0,
    servedPoints +
      counselingPoints +
      accuracyBonus +
      remainingStatsPoints +
      moneyPoints -
      mistakePenalty,
  );

  const difficultyMultiplier = DIFFICULTY_SCORE_MULTIPLIER[input.difficulty];
  const shiftLengthMultiplier =
    SHIFT_LENGTH_SCORE_MULTIPLIER[input.shiftLength];
  const earlyMult = input.earlyGameOverReason
    ? SCORING_BALANCE.earlyGameOverMultiplier
    : 1;

  const finalScore = Math.min(
    SCORING_BALANCE.maxPossibleScoreHardCap,
    Math.max(
      0,
      Math.round(
        rawScore * difficultyMultiplier * shiftLengthMultiplier * earlyMult,
      ),
    ),
  );

  let stars: 0 | 1 | 2 | 3 = 0;
  if (!input.earlyGameOverReason) {
    if (finalScore >= SCORING_BALANCE.starThresholds.threeStars) {
      stars = 3;
    } else if (finalScore >= SCORING_BALANCE.starThresholds.twoStars) {
      stars = 2;
    } else if (finalScore >= SCORING_BALANCE.starThresholds.oneStar) {
      stars = 1;
    }
  } else if (finalScore >= SCORING_BALANCE.starThresholds.twoStars) {
    stars = 1;
  }

  return {
    servedPoints,
    counselingPoints,
    accuracyPercent,
    accuracyBonus,
    remainingStatsPoints,
    moneyPoints,
    mistakePenalty,
    difficultyMultiplier,
    shiftLengthMultiplier,
    earlyGameOverApplied: input.earlyGameOverReason !== null,
    finalScore,
    stars,
  };
}

export function calculateShiftScore(input: ScoreInput): number {
  return calculateShiftScoreBreakdown(input).finalScore;
}
