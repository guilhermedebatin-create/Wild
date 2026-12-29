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

  it('sculpts shallow shelves, sandbars, crevices, and deep basins with synced shader depth', async () => {
    (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
    (globalThis as unknown as { WildApp: Record<string, unknown> }).WildApp = {};
    // @ts-expect-error legacy IIFE script
    await import('../prototype/world3d.js');
    // @ts-expect-error legacy IIFE script
    await import('../prototype/shaders.js');

    const wa = (globalThis as unknown as {
      WildApp: {
        World: {
          sampleCanyonLakebedY: (x: number, z: number) => number;
          sampleSanctuaryLakebedY?: (x: number, z: number) => number;
          sampleGrottoLakebedY?: (x: number, z: number) => number;
        };
        Shaders: { FS_SOURCE: string; FS_WATER: string };
      };
    }).WildApp;

    const shoreline = wa.World.sampleCanyonLakebedY(0.4, 0.0);
    const shallowPier = wa.World.sampleCanyonLakebedY(-1.2, 0.0);
    const sandbar = wa.World.sampleCanyonLakebedY(-8.6, -5.0);
    const deepAbyss = wa.World.sampleCanyonLakebedY(-27.8, -1.0);
    const waterfallPool = wa.World.sampleCanyonLakebedY(-5.2, -15.8);
    const crevice = wa.World.sampleCanyonLakebedY(-12.3, -11.3);
    const shoulderA = wa.World.sampleCanyonLakebedY(-11.2, -12.6);
    const shoulderB = wa.World.sampleCanyonLakebedY(-13.4, -10.0);

    expect(shoreline).toBeGreaterThan(-1.25);
    expect(shoreline).toBeGreaterThan(shallowPier);
    expect(shallowPier).toBeGreaterThan(-1.75);
    expect(sandbar).toBeGreaterThan(-1.95);
    expect(deepAbyss).toBeLessThan(-4.75);
    expect(waterfallPool).toBeLessThan(-4.35);
    expect(crevice).toBeLessThan(0.5 * (shoulderA + shoulderB) - 0.30);
    expect(Math.max(shoreline, shallowPier, sandbar, deepAbyss, waterfallPool)).toBeLessThanOrEqual(-0.80);

    if (typeof wa.World.sampleSanctuaryLakebedY === 'function') {
      const sShallow = wa.World.sampleSanctuaryLakebedY(6.2, 0.2);
      const sAbyss = wa.World.sampleSanctuaryLakebedY(-9.5, -8.5);
      expect(sShallow).toBeGreaterThan(-1.6);
      expect(sAbyss).toBeLessThan(-4.4);
    }
    if (typeof wa.World.sampleGrottoLakebedY === 'function') {
      const gShallow = wa.World.sampleGrottoLakebedY(14.5, 13.5);
      const gAbyss = wa.World.sampleGrottoLakebedY(-10.5, -7.2);
      expect(gShallow).toBeGreaterThan(-1.4);
      expect(gAbyss).toBeLessThan(-4.4);
    }

    const gfxApi = (globalThis as unknown as {
      WildApp: { Gfx?: { initWebGL?: unknown } };
    }).WildApp.Gfx;
    expect(typeof gfxApi?.initWebGL).toBe('function');
  });
});
