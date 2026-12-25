import { describe, expect, it } from 'vitest';
import { GERSTNER_WAVES, sampleGerstnerWave } from '../src/physics/gerstnerWaves';

describe('Gerstner Waves', () => {
  it('produces bounded trochoidal XYZ displacement that scales with wind and dampens in PS1 mode', () => {
    const calm = sampleGerstnerWave(2.5, -1.2, 4.0, 0.2, false);
    const windy = sampleGerstnerWave(2.5, -1.2, 4.0, 1.4, false);
    const ps1 = sampleGerstnerWave(2.5, -1.2, 4.0, 1.4, true);

    expect(GERSTNER_WAVES.length).toBe(4);
    expect(Math.abs(windy.dy)).toBeGreaterThan(Math.abs(calm.dy));
    expect(Math.abs(ps1.dy)).toBeLessThan(Math.abs(windy.dy));
    expect(Math.abs(windy.dy)).toBeLessThan(0.25);
  });

  it('varies smoothly over time and space', () => {
    const a = sampleGerstnerWave(0, 0, 1.0, 0.6, false);
    const b = sampleGerstnerWave(0, 0, 1.5, 0.6, false);
    expect(a.dy).not.toBeCloseTo(b.dy, 4);
    expect(a.dx).not.toBeCloseTo(b.dx, 4);
  });
});
