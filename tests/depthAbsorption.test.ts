import { describe, expect, it } from 'vitest';
import {
  WATER_ABSORPTION_SIGMA,
  computeBeerLambertTransmittance,
  computeOpticalDepth,
} from '../src/render/depthAbsorption';

describe('Beer-Lambert Depth Absorption', () => {
  it('increases optical path length at grazing viewing angles', () => {
    const straightDown = computeOpticalDepth(2.0, 1.0);
    const grazing = computeOpticalDepth(2.0, 0.3);
    expect(straightDown).toBeCloseTo(2.0, 5);
    expect(grazing).toBeGreaterThan(straightDown);
    // Clamped to minCos = 0.24 so horizontal views stay bounded
    expect(computeOpticalDepth(2.0, 0.0)).toBeCloseTo(2.0 / 0.24, 5);
  });

  it('attenuates red fastest and blue slowest as depth increases', () => {
    const shallow = computeBeerLambertTransmittance(0.2, WATER_ABSORPTION_SIGMA.canyon);
    const deep = computeBeerLambertTransmittance(3.0, WATER_ABSORPTION_SIGMA.canyon);

    // Zero depth = full transmission
    expect(computeBeerLambertTransmittance(0)).toEqual([1, 1, 1]);

    // Deeper water absorbs more light across all channels
    expect(deep[0]).toBeLessThan(shallow[0]);
    expect(deep[1]).toBeLessThan(shallow[1]);
    expect(deep[2]).toBeLessThan(shallow[2]);

    // Spectral ordering: T_red < T_green < T_blue
    expect(deep[0]).toBeLessThan(deep[1]);
    expect(deep[1]).toBeLessThan(deep[2]);
  });
});
