import { describe, it, expect } from 'vitest';
import { ClothGrid } from '../src/physics/clothSim';

describe('Verlet ClothGrid simulation', () => {
  it('keeps pinned left-edge particles fixed while unpinned particles respond to gravity and wind', () => {
    const cloth = new ClothGrid({
      cols: 4,
      rows: 3,
      width: 0.9,
      height: 0.4,
      origin: [0, 2, 0],
      pinLeftEdge: true,
      gravity: -8.0,
    });

    for (let i = 0; i < 20; i++) {
      cloth.step({ dt: 0.016, time: i * 0.016, windX: 6.0, windZ: 2.5 });
    }

    // Top-left pinned vertex stays at origin
    expect(cloth.pos[0]).toBeCloseTo(0, 5);
    expect(cloth.pos[1]).toBeCloseTo(2, 5);
    expect(cloth.pos[2]).toBeCloseTo(0, 5);

    // Far-right tip moved with windZ and sagged with gravity without exploding
    const tipIdx = 3 * 3;
    expect(cloth.pos[tipIdx + 2]).toBeGreaterThan(0.01);
    expect(cloth.pos[tipIdx + 1]).toBeLessThan(2.0);
    expect(Number.isFinite(cloth.pos[tipIdx])).toBe(true);
  });

  it('maintains structural constraint distances within tolerance', () => {
    const cloth = new ClothGrid({
      cols: 5,
      rows: 2,
      width: 1.0,
      height: 0.25,
      origin: [1, 1, 1],
      pinLeftEdge: true,
    });

    for (let i = 0; i < 30; i++) {
      cloth.step({ dt: 0.016, time: i * 0.016, windX: 4.5, windZ: -3.0 });
    }

    const dx = cloth.pos[3] - cloth.pos[0];
    const dy = cloth.pos[4] - cloth.pos[1];
    const dz = cloth.pos[5] - cloth.pos[2];
    const segLen = Math.hypot(dx, dy, dz);
    expect(segLen).toBeCloseTo(0.25, 1);
  });
});
