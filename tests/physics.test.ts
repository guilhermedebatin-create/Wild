import { describe, it, expect } from 'vitest';
import {
  LURE_PHYSICS_PROFILES,
  clampDt,
  computeLineCatenary,
  sampleWhirlpoolField,
} from '../src/physics/waterSim';

describe('Physics waterSim', () => {
  it('clamps delta time safely to [0, 0.05]', () => {
    expect(clampDt(-1)).toBe(0);
    expect(clampDt(NaN)).toBe(0);
    expect(clampDt(0.016)).toBeCloseTo(0.016, 5);
    expect(clampDt(0.25)).toBe(0.05);
  });

  it('defines physics profiles for all 7 lure types', () => {
    expect(Object.keys(LURE_PHYSICS_PROFILES)).toEqual([
      'popper',
      'minnow',
      'jigger',
      'silk_veil',
      'bright_rapids',
      'bronze_bell',
      'rune',
    ]);
    expect(LURE_PHYSICS_PROFILES.popper.targetY).toBeLessThan(0);
    expect(LURE_PHYSICS_PROFILES.jigger.targetY).toBeNull();
  });

  it('computes Rankine whirlpool field without singularity at center or outside radius', () => {
    const center = sampleWhirlpoolField(0, 0, 5, 3, 1.5, 0, 0);
    expect(center.inCore).toBe(true);
    expect(center.strength).toBe(1);

    const outside = sampleWhirlpoolField(0, 0, 5, 3, 1.5, 6, 0);
    expect(outside.strength).toBe(0);
    expect(outside.vx).toBe(0);

    const rim = sampleWhirlpoolField(0, 0, 5, 3, 1.5, 2, 0);
    expect(rim.strength).toBeGreaterThan(0);
    expect(Math.hypot(rim.vx, rim.vz)).toBeGreaterThan(0);
  });

  it('computes line catenary with endpoints preserved and less sag when taut', () => {
    const loose = computeLineCatenary([0, 2, 0], [4, 0, 0], { taut: false, tension: 0, segs: 6 });
    const taut = computeLineCatenary([0, 2, 0], [4, 0, 0], { taut: true, tension: 80, segs: 6 });
    expect(loose.points).toHaveLength(7);
    expect(loose.points[0]).toEqual([0, 2, 0]);
    expect(loose.points[6]).toEqual([4, 0, 0]);
    expect(Math.abs(taut.sag)).toBeLessThan(Math.abs(loose.sag));
  });
});
