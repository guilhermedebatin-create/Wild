import { describe, it, expect } from 'vitest';
import {
  computeBattleRounds,
  getDirChangeInterval,
  getRarityIndex,
  getReactionWindow,
  getRoundTargetDist,
} from '../src/fishing/battleMath';
import type { Species } from '../src/types';

function makeSp(type: string, speed = 1.0, baseCm = 40): Species & { type: string; speed: number; baseCm: number } {
  return {
    id: 'test',
    name: 'Test',
    rarity: type,
    type,
    speed,
    baseCm,
    minCm: 20,
    maxCm: 60,
    goalMinCm: 24,
    goalMaxCm: 55,
    tokenReward: 1,
    baseKg: 1.0,
    val: 20,
  };
}

describe('Fishing battleMath', () => {
  it('maps rarity types to indices 0..3', () => {
    expect(getRarityIndex(makeSp('COMUM'))).toBe(0);
    expect(getRarityIndex(makeSp('RARO'))).toBe(1);
    expect(getRarityIndex(makeSp('ÚNICO'))).toBe(2);
    expect(getRarityIndex(makeSp('LENDÁRIO'))).toBe(3);
  });

  it('scales battle rounds with rarity and distance', () => {
    const commonShort = computeBattleRounds(makeSp('COMUM'), 3.0, null);
    const legendFar = computeBattleRounds(makeSp('LENDÁRIO'), 10.0, { scaleMult: 1.3 });
    expect(commonShort).toBeGreaterThanOrEqual(2);
    expect(legendFar).toBeGreaterThan(commonShort);
  });

  it('clamps reaction window and decreases round target distance toward 0.4', () => {
    const rw0 = getReactionWindow(makeSp('LENDÁRIO', 1.4), null, 0);
    const rw3 = getReactionWindow(makeSp('LENDÁRIO', 1.4), null, 3);
    expect(rw0).toBeGreaterThanOrEqual(0.22);
    expect(rw3).toBeGreaterThan(rw0);
    expect(getDirChangeInterval(makeSp('RARO', 1.2), null, 2)).toBeGreaterThanOrEqual(0.62);

    expect(getRoundTargetDist(4, 1, 8)).toBe(6);
    expect(getRoundTargetDist(4, 4, 8)).toBe(0.4);
  });
});
