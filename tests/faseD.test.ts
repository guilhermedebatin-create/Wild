import { describe, expect, it } from 'vitest';
import { solveFabrikChain, type Vec3 } from '../src/physics/ikFabrik';
import { generateFractalLightning } from '../src/render/fractalLightning';
import { generateVoronoiShards, spawnVoronoiFracture } from '../src/physics/voronoiFracture';

describe('Fase D: IK, Fractal Lightning & Voronoi Fracture', () => {
  it('solves 3D FABRIK chain preserving segment lengths while reaching reachable target', () => {
    const joints: Vec3[] = [
      [0, 0, 0],
      [0, 1, 0],
      [0, 2, 0],
      [0, 3, 0],
      [0, 4, 0],
    ];
    const lengths = [1, 1, 1, 1];
    const target: Vec3 = [2.2, 2.0, 1.1];
    const solved = solveFabrikChain(joints, target, lengths, 10);

    // Base stays pinned
    expect(solved[0]).toEqual([0, 0, 0]);

    // End effector reaches close to target
    const tip = solved[solved.length - 1];
    const err = Math.hypot(tip[0] - target[0], tip[1] - target[1], tip[2] - target[2]);
    expect(err).toBeLessThan(0.05);

    // Segment lengths are preserved
    for (let i = 0; i < lengths.length; i++) {
      const d = Math.hypot(
        solved[i + 1][0] - solved[i][0],
        solved[i + 1][1] - solved[i][1],
        solved[i + 1][2] - solved[i][2],
      );
      expect(d).toBeCloseTo(lengths[i], 3);
    }
  });

  it('generates branched 3D fractal lightning segments between start and end', () => {
    const segs = generateFractalLightning([0, 2, 0], [5, 0, -2], {
      generations: 3,
      displacement: 0.45,
      branchChance: 0.5,
      seed: 42,
    });
    expect(segs.length).toBeGreaterThanOrEqual(8);
    expect(segs[0].a).toEqual([0, 2, 0]);
  });

  it('generates polygonal Voronoi fracture shards with outward ballistic velocities', () => {
    const shards = generateVoronoiShards([1.0, 1.5, -2.0], { count: 12, speed: 4.0 });
    expect(shards.length).toBe(12);
    for (const s of shards) {
      expect(Math.hypot(s.vx, s.vz)).toBeGreaterThan(0.5);
      expect(s.vy).toBeGreaterThan(0);
    }

    const key = {};
    expect(spawnVoronoiFracture(key, [0, 1, 0], { count: 8 })).toBe(8);
  });
});
