import { beforeAll, describe, expect, it } from 'vitest';
import { getCameraPose } from '../src/core/camera';
import { resolveInteractPrompt } from '../src/data/interactRegistry';
import { BoatManager } from '../src/boats/boatManager';

let Data: Record<string, any>;
let phys: {
  clampBoatPos: (x: number, z: number, customRadius?: number) => { x: number; z: number };
};
let gameMock: Record<string, any>;

beforeAll(async () => {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
  (globalThis as unknown as { WildApp: Record<string, unknown> }).WildApp = {};
  // @ts-expect-error legacy IIFE script
  await import('../prototype/data.js');
  // @ts-expect-error legacy IIFE script
  await import('../prototype/physics.js');

  const wildApp = (globalThis as unknown as {
    WildApp: {
      Data: Record<string, any>;
      Physics: { createPhysics: (ctx: Record<string, unknown>) => typeof phys };
    };
  }).WildApp;
  Data = wildApp.Data;
  gameMock = {
    biome: 'canyon',
    canyonBoatMode: true,
    weather: { type: 'CLEAR' },
    wind: { strength: 0.4, dirX: -0.7, dirZ: 0.4, gust: 0 },
    player: { x: -4.2, y: 0.24, z: 16.0 },
    boat: { x: -4.2, y: 0.08, z: 16.0, yaw: 0 },
  };
  phys = wildApp.Physics.createPhysics({
    game: gameMock,
    Data,
    isSanctuary: () => false,
    isCelestialGrotto: () => false,
    isSailingBoat: () => true,
  });
});

describe('Canyon South Portal & Waterfall Passages', () => {
  it('keeps camera eye in front of waterfall cliff face and clear of canyon walls', () => {
    const camCtx = {
      canvas: { width: 1280, height: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) } as HTMLCanvasElement,
      game: { titleScreen: false, inHouse: false, rodEquipped: false, houseLv: 1 } as any,
      cam: {
        fpMode: false,
        fpYaw: 0,
        fpPitch: 0,
        camTarget: [-5.2, 1.2, -17.5] as [number, number, number],
        camYaw: Math.PI,
        camPitch: 0.24,
        camDist: 11.5,
      },
      isSanctuary: () => false,
      isCelestialGrotto: () => false,
      isSailingBoat: () => true,
      getBiomeCfg: () => Data.BIOMES.canyon,
      clampToRiver: (x: number, z: number) => ({ x, z }),
    };

    const poseNorth = getCameraPose(camCtx);
    expect(poseNorth.ez).toBeGreaterThanOrEqual(-18.35);
    expect(poseNorth.ey).toBeGreaterThanOrEqual(1.85);

    camCtx.cam.camTarget = [-33.5, 1.1, 0];
    camCtx.cam.camYaw = -Math.PI / 2;
    const poseWest = getCameraPose(camCtx);
    expect(poseWest.ex).toBeGreaterThanOrEqual(-34.6);

    camCtx.cam.camTarget = [-18.0, 1.1, 18.0];
    camCtx.cam.camYaw = 0;
    const poseSouthFlank = getCameraPose(camCtx);
    expect(poseSouthFlank.ez).toBeLessThanOrEqual(20.6);
  });

  it('shows accurate prompts for South Passage and locked vs unlocked boats at the waterfall', () => {
    const southPrompt = resolveInteractPrompt('canyon_south_passage', {
      game: {} as never,
      PAST_FRAGMENTS: [],
      WOOD_PLANKS_NEEDED: 4,
      HOUSE_OLD_WOOD_NEEDED: 6,
      carryCnt: 0,
      boatStageNow: 0,
      isCelestialGrotto: false,
    });
    expect(southPrompt).toContain('Área 1.1');

    const lockedStarter = resolveInteractPrompt('waterfall_ascent', {
      game: { selectedBoatId: 'wood_starter' } as never,
      PAST_FRAGMENTS: [],
      WOOD_PLANKS_NEEDED: 4,
      HOUSE_OLD_WOOD_NEEDED: 6,
      carryCnt: 0,
      boatStageNow: 10,
      isCelestialGrotto: false,
    });
    expect(lockedStarter).toContain('Barco 02: Turbinas');

    const lockedIncomplete = resolveInteractPrompt('waterfall_ascent', {
      game: { selectedBoatId: 'twin_turbine' } as never,
      PAST_FRAGMENTS: [],
      WOOD_PLANKS_NEEDED: 4,
      HOUSE_OLD_WOOD_NEEDED: 6,
      carryCnt: 0,
      boatStageNow: 6,
      isCelestialGrotto: false,
    });
    expect(lockedIncomplete).toContain('6/10');

    const unlocked = resolveInteractPrompt('waterfall_ascent', {
      game: { selectedBoatId: 'twin_turbine', octopusBossDefeated: false } as never,
      PAST_FRAGMENTS: [],
      WOOD_PLANKS_NEEDED: 4,
      HOUSE_OLD_WOOD_NEEDED: 6,
      carryCnt: 0,
      boatStageNow: 10,
      isCelestialGrotto: false,
    });
    expect(unlocked).toContain('Subir Cachoeira');
  });

  it('preserves central boat channel at South Portal and unobstructed frontal/lateral waterfall approaches for both boats', () => {
    const south = Data.CANYON_SOUTH_PASSAGE;
    const wf = Data.WATERFALL_POS;

    for (const radius of [1.08, 1.22]) {
      // Central south channel remains completely free all the way to the portal line for both boats
      const cSouth = phys.clampBoatPos(south.x, south.z, radius);
      expect(Math.abs(cSouth.x - south.x)).toBeLessThan(0.05);
      expect(Math.abs(cSouth.z - south.z)).toBeLessThan(0.05);

      // Pillars themselves remain solid barriers when approached from the lake
      const cWestPillar = phys.clampBoatPos(south.x - 1.65, south.z - 0.85, radius);
      expect(Math.hypot(cWestPillar.x - (south.x - 1.65), cWestPillar.z - south.z)).toBeGreaterThanOrEqual(
        radius + 0.42 - 0.05,
      );

      // Frontal & lateral waterfall approach points remain inside 4.8m trigger envelope
      const frontal = phys.clampBoatPos(wf.x, wf.z + 2.2, radius);
      const latLeft = phys.clampBoatPos(wf.x - 3.2, wf.z + 2.4, radius);
      const latRight = phys.clampBoatPos(wf.x + 3.2, wf.z + 2.4, radius);
      expect(Math.hypot(frontal.x - wf.x, frontal.z - (wf.z + 2.0))).toBeLessThanOrEqual(4.8);
      expect(Math.hypot(latLeft.x - wf.x, latLeft.z - (wf.z + 2.0))).toBeLessThanOrEqual(4.8);
      expect(Math.hypot(latRight.x - wf.x, latRight.z - (wf.z + 2.0))).toBeLessThanOrEqual(4.8);
    }

    const mgr = new BoatManager();
    const lockedGame: Record<string, any> = {
      woodBoatRepaired: true,
      selectedBoatId: null,
      pastFragments: { installed: [] },
      boat: { x: 0, z: 0 },
    };
    expect(mgr.getActivePrefab({ game: lockedGame as never }).movement.canClimbWaterfall).toBe(false);

    const unlockedGame: Record<string, any> = {
      woodBoatRepaired: true,
      selectedBoatId: 'twin_turbine',
      pastFragments: { installed: Array.from({ length: 10 }, (_, i) => `f${i}`) },
      boat: { x: 0, z: 0 },
    };
    expect(mgr.getActivePrefab({ game: unlockedGame as never }).movement.canClimbWaterfall).toBe(true);
  });
});
