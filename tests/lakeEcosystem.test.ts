import { describe, expect, it } from 'vitest';
import {
  createLakeEcosystemState,
  smoothstepFade,
  updateLakeEcosystem,
} from '../src/world/lakeEcosystem';
import {
  getAmbientFloaters,
  updateAmbientFloaters,
  type WaterFxContext,
} from '../src/world/waterFieldFx';
import type { GameState } from '../src/types';

const TEST_OBSTACLES = [
  { x: -18.0, z: 2.0, r: 2.85, label: 'Ilhota' },
  { x: -24.5, z: -9.5, r: 1.05, label: 'Pilar N1' },
  { x: -33.0, z: -11.5, r: 1.85, label: 'Barco Encalhado' },
];

function makeWaterFxMock(): { ctx: WaterFxContext; collectedIds: string[] } {
  const collectedIds: string[] = [];
  const game = {
    biome: 'canyon',
    titleScreen: false,
    woodBoatRepaired: true,
    boat: { x: -2.1, z: -12.8, speed: 1.2, yaw: 0 },
    floatingPlanks: [],
    extraRings: [],
    waterImpulses: [],
    ambientFloaters: {},
  } as unknown as GameState;

  const ctx: WaterFxContext = {
    game,
    MICRO_HABITATS: {},
    GROTTO_WHIRLPOOL_POS: { x: 0, z: 0 },
    Audio: {},
    isCanyon: () => true,
    isSanctuary: () => false,
    isCelestialGrotto: () => false,
    isOctopusArena: () => false,
    isSailingBoat: () => true,
    getCamYaw: () => 0,
    injectWaterFieldImpulse: () => {},
    stepFloatingBodyPhysics: (fl) => ({
      bob: Math.sin(((fl.phase as number) || 0) + 1.2) * 0.04,
      roll: 0.03,
      pitch: 0.02,
      boatHit: false,
    }),
    getWaterStructures: () => [],
    sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
    isSanctuarySpotBlocked: () => false,
    collectAmbientFloater: (fl) => {
      fl.collected = true;
      collectedIds.push(fl.id as string);
    },
    spawnSplashBurst: () => {},
    getTrailPebbles: () => [],
  };
  return { ctx, collectedIds };
}

describe('ambient lake ecosystem simulation', () => {
  it('simulates boids minnow schools with obstacle avoidance, boat scatter, and desynchronized headings', () => {
    const eco = createLakeEcosystemState();
    expect(eco.minnows.length).toBeGreaterThanOrEqual(24);
    expect(eco.crabs.length).toBeGreaterThanOrEqual(8);
    expect(eco.nocturnalSprites.length).toBeGreaterThanOrEqual(12);
    expect(eco.shoreBirds.length).toBeGreaterThanOrEqual(5);

    for (let i = 0; i < 60; i++) {
      updateLakeEcosystem(eco, {
        dt: 0.04,
        time: i * 0.04,
        isCanyon: true,
        isTitle: false,
        timePhase: 'DAY',
        focusX: -4,
        focusZ: 2,
        boatX: -3.2,
        boatZ: 2.2,
        boatVx: 2.4,
        boatVz: 0.5,
        inBoat: true,
        playerX: -3.2,
        playerZ: 2.2,
        obstacles: TEST_OBSTACLES,
        sampleLakebedY: () => -1.5,
      });
    }

    // Nearby school scatters away from boat
    const nearMinnows = eco.minnows.filter((m) => m.schoolId === 0);
    expect(nearMinnows.some((m) => m.fleeTimer > 0)).toBe(true);

    // Individuals have non-synchronized headings
    const headings = new Set(eco.minnows.map((m) => Math.round(m.heading * 10)));
    expect(headings.size).toBeGreaterThan(8);

    // Minnows respect obstacle clearance and lakebed depth
    for (const m of eco.minnows) {
      expect(m.y).toBeGreaterThanOrEqual(-1.27);
      expect(m.y).toBeLessThanOrEqual(-0.13);
      for (const obs of TEST_OBSTACLES) {
        expect(Math.hypot(m.x - obs.x, m.z - obs.z)).toBeGreaterThanOrEqual(obs.r + 0.30);
      }
    }
  });

  it('applies smooth camera visibility fade and triggers ambient surface leaps', () => {
    expect(smoothstepFade(10, 22, 33)).toBe(1);
    expect(smoothstepFade(27.5, 22, 33)).toBeGreaterThan(0.1);
    expect(smoothstepFade(27.5, 22, 33)).toBeLessThan(0.9);
    expect(smoothstepFade(36, 22, 33)).toBe(0);

    const eco = createLakeEcosystemState();
    let leapStarts = 0;
    let leapLands = 0;
    for (let i = 0; i < 240; i++) {
      updateLakeEcosystem(eco, {
        dt: 0.05,
        time: i * 0.05,
        isCanyon: true,
        isTitle: false,
        timePhase: 'DAY',
        focusX: -12,
        focusZ: 0,
        boatX: 8,
        boatZ: 10,
        boatVx: 0,
        boatVz: 0,
        inBoat: false,
        playerX: 8,
        playerZ: 10,
        obstacles: TEST_OBSTACLES,
        sampleLakebedY: () => -1.8,
        onLeapStart: () => { leapStarts++; },
        onLeapLand: () => { leapLands++; },
      });
    }
    expect(leapStarts).toBeGreaterThanOrEqual(1);
    expect(leapLands).toBeGreaterThanOrEqual(1);
  });

  it('keeps decorative floaters riding waves without triggering resource collection', () => {
    const { ctx, collectedIds } = makeWaterFxMock();
    const list = getAmbientFloaters(ctx, 'canyon');
    const decorItems = list.filter((fl) => fl.decorative);
    const collectItems = list.filter((fl) => !fl.decorative);
    expect(decorItems.length).toBeGreaterThanOrEqual(12);
    expect(collectItems.length).toBe(3);

    // Position boat directly over decorative leaf (-2.1, -12.8) — must NOT collect!
    updateAmbientFloaters(ctx, 0.04, 1.5);
    expect(collectedIds.length).toBe(0);
    expect(decorItems.some((fl) => Math.abs((fl.bob as number) || 0) > 0)).toBe(true);

    // Now steer boat over collectible c_wf_log (-4.4, -6.9) — MUST collect collectible item
    ctx.game.boat.x = -4.4;
    ctx.game.boat.z = -6.9;
    updateAmbientFloaters(ctx, 0.04, 1.6);
    expect(collectedIds).toEqual(['c_wf_log']);
  });

  it('updates shore birds on boat approach and activates nocturnal wisps at night', () => {
    const eco = createLakeEcosystemState();
    let scared = 0;
    const firstBird = eco.shoreBirds[0];
    updateLakeEcosystem(eco, {
      dt: 0.04,
      time: 1.0,
      isCanyon: true,
      isTitle: false,
      timePhase: 'NIGHT',
      focusX: firstBird.hx,
      focusZ: firstBird.hz,
      boatX: firstBird.hx,
      boatZ: firstBird.hz,
      boatVx: 0.5,
      boatVz: 0,
      inBoat: true,
      playerX: 10,
      playerZ: 0,
      obstacles: TEST_OBSTACLES,
      sampleLakebedY: () => -1.5,
      onBirdScare: () => { scared++; },
    });
    expect(eco.nocturnalSprites.some((sp) => sp.visAlpha > 0.3)).toBe(true);
    expect(scared).toBe(0); // shore birds rest at NIGHT

    updateLakeEcosystem(eco, {
      dt: 0.04,
      time: 2.0,
      isCanyon: true,
      isTitle: false,
      timePhase: 'DAY',
      focusX: firstBird.hx,
      focusZ: firstBird.hz,
      boatX: firstBird.hx + 0.8,
      boatZ: firstBird.hz,
      boatVx: 1.0,
      boatVz: 0,
      inBoat: true,
      playerX: 10,
      playerZ: 0,
      obstacles: TEST_OBSTACLES,
      sampleLakebedY: () => -1.5,
      onBirdScare: () => { scared++; },
    });
    expect(scared).toBeGreaterThanOrEqual(1);
    expect(firstBird.state).toBe('FLYING');
  });
});
