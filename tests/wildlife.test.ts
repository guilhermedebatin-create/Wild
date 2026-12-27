import { describe, expect, it } from 'vitest';
import {
  RABBIT_ROUTES,
  WOLF_ROUTES,
  spawnWildlife,
  updateWildlife,
  type WildlifeContext,
  type WildlifeEntity,
} from '../src/world/wildlife';
import type { GameState } from '../src/types';

function makeMockCtx(): WildlifeContext {
  const game = {
    wildlife: [] as WildlifeEntity[],
    wildlifeTimer: 999,
    particles: [],
    titleScreen: false,
    flyingGolem: {
      active: false,
      phase: 0,
      x: 0,
      y: 7.4,
      dir: 1,
      spd: 2.35,
      echoPlayed: false,
      cooldown: 999,
    },
  } as unknown as GameState;

  return {
    game,
    BUCKET_POS: { x: 2.4, y: 0.54, z: -2.0 },
    Audio: {
      playBirdWarn: () => {},
      playBirdScared: () => {},
      playBirdSteal: () => {},
    },
    isCanyon: () => true,
    isSanctuary: () => false,
    isModalOpen: () => false,
    getTimePhase: () => 'DAY',
    getTerrainY: () => 1.31,
    showBanner: () => {},
    flashVignette: () => {},
    spawnSplashBurst: () => {},
    saveProgress: () => {},
    updateHUD: () => {},
  };
}

function inExpandedWater(x: number, z: number): boolean {
  return x >= -36.0 && x <= 0.35 && z >= -20.0 && z <= 20.0;
}

function inHouseLot(x: number, z: number): boolean {
  return x >= 13.2 && x <= 18.2 && z >= 3.2 && z <= 8.2;
}

describe('wildlife terrain-aware waypoint routes', () => {
  it('keeps wolves strictly outside expanded water bounds on every route', () => {
    for (let r = 0; r < WOLF_ROUTES.length; r++) {
      const ctx = makeMockCtx();
      const w = spawnWildlife(ctx, 'wolf', r);
      expect(w).not.toBeNull();
      const startX = w!.x;
      const startZ = w!.z;
      let moved = false;

      for (let step = 0; step < 500; step++) {
        updateWildlife(ctx, 0.05, step * 0.05);
        for (const e of ctx.game.wildlife as WildlifeEntity[]) {
          if (e.kind !== 'wolf') continue;
          expect(inExpandedWater(e.x, e.z)).toBe(false);
          if (Math.hypot(e.x - startX, e.z - startZ) > 0.5) moved = true;
        }
      }
      expect(moved).toBe(true);
    }
  });

  it('keeps rabbits on dry camp plateau outside water and house lot while advancing along waypoints', () => {
    for (let r = 0; r < RABBIT_ROUTES.length; r++) {
      const ctx = makeMockCtx();
      const rb = spawnWildlife(ctx, 'rabbit', r);
      expect(rb).not.toBeNull();
      let moved = false;
      const sx = rb!.x;
      const sz = rb!.z;

      for (let step = 0; step < 480; step++) {
        updateWildlife(ctx, 0.05, step * 0.05);
        for (const e of ctx.game.wildlife as WildlifeEntity[]) {
          if (e.kind !== 'rabbit') continue;
          expect(e.x).toBeGreaterThanOrEqual(4.5);
          expect(Math.abs(e.y - 1.31)).toBeLessThan(0.05);
          expect(inExpandedWater(e.x, e.z)).toBe(false);
          expect(inHouseLot(e.x, e.z)).toBe(false);
          if (Math.hypot(e.x - sx, e.z - sz) > 0.5) moved = true;
        }
      }
      expect(moved).toBe(true);
    }
  });

  it('orbits hawks smoothly over the expanded lagoon with finite coordinates', () => {
    const ctx = makeMockCtx();
    updateWildlife(ctx, 0.05, 0);
    updateWildlife(ctx, 0.05, 0.05);
    const hawks = (ctx.game.wildlife as WildlifeEntity[]).filter((e) => e.kind === 'hawk');
    expect(hawks.length).toBeGreaterThanOrEqual(2);
    for (let step = 0; step < 200; step++) {
      updateWildlife(ctx, 0.05, step * 0.05);
    }
    for (const h of hawks) {
      expect(Number.isFinite(h.x)).toBe(true);
      expect(Number.isFinite(h.y)).toBe(true);
      expect(Number.isFinite(h.z)).toBe(true);
      expect(h.y).toBeGreaterThan(8.5);
    }
  });
});
