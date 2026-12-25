import type { Species } from '../types';

export interface CatchRollLike {
  scaleMult?: number;
}

export function getRarityIndex(sp: (Species & { type?: string }) | null | undefined): number {
  if (!sp) return 0;
  if (sp.type === 'LENDÁRIO') return 3;
  if (sp.type === 'ÚNICO') return 2;
  if (sp.type === 'RARO') return 1;
  return 0;
}

export function getFishSizeFactor(
  sp: (Species & { baseCm?: number }) | null | undefined,
  catchRoll: CatchRollLike | null | undefined,
): number {
  const gradeScale = catchRoll ? catchRoll.scaleMult || 1.0 : 1.0;
  const bodyScale = Math.pow(Math.max(0.6, ((sp && sp.baseCm) || 35) / 40), 0.22);
  return gradeScale * bodyScale;
}

export function computeBattleRounds(
  sp: (Species & { type?: string; baseCm?: number }) | null | undefined,
  wDist: number,
  catchRoll: CatchRollLike | null | undefined,
): number {
  const rIdx = getRarityIndex(sp);
  const rarityBase = [1.0, 1.45, 1.95, 2.45][rIdx] || 1.0;
  const distScale = Math.pow(Math.max(0.45, (wDist || 4.0) / 4.2), 0.72);
  const sizeScale = getFishSizeFactor(sp, catchRoll);
  return Math.max(2, Math.round(rarityBase * (0.65 + 0.55 * distScale) * sizeScale));
}

export function getReactionWindow(
  sp: (Species & { type?: string; speed?: number; baseCm?: number }) | null | undefined,
  catchRoll: CatchRollLike | null | undefined,
  lineLv = 0,
): number {
  const rIdx = getRarityIndex(sp);
  const base = [0.58, 0.45, 0.35, 0.27][rIdx] || 0.5;
  const spd = (sp && sp.speed) || 1.0;
  const sizeScale = getFishSizeFactor(sp, catchRoll);
  const raw = base / ((0.85 + 0.15 * spd) * Math.pow(sizeScale, 0.35)) + lineLv * 0.04;
  return Math.max(0.22, Math.min(0.68, raw));
}

export function getDirChangeInterval(
  sp: (Species & { type?: string; speed?: number; baseCm?: number }) | null | undefined,
  catchRoll: CatchRollLike | null | undefined,
  round = 1,
): number {
  const rIdx = getRarityIndex(sp);
  const spd = (sp && sp.speed) || 1.0;
  const sizeScale = getFishSizeFactor(sp, catchRoll);
  const roundHeat = 1 + Math.max(0, round - 1) * 0.1;
  const agi = spd * (1 + rIdx * 0.22) * (0.9 + 0.12 * sizeScale) * roundHeat;
  return Math.max(0.62, (1.35 + Math.random() * 0.9) / agi);
}

export function getRoundTargetDist(
  totalRounds: number,
  round: number,
  startDist: number,
): number {
  const tot = Math.max(1, totalRounds || 1);
  const r = Math.min(tot, round || 1);
  if (r >= tot) return 0.4;
  const startD = Math.max(3.6, startDist || 8.0);
  return Math.max(0.55, +(startD * (1 - r / tot)).toFixed(2));
}
