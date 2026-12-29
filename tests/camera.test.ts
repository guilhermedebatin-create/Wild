import { describe, it, expect } from 'vitest';
import { getCameraPose, raySphere } from '../src/core/camera';
import type { GameState } from '../src/types';

function makeGame(inHouse = false): GameState {
  return {
    biome: 'canyon',
    canyonBoatMode: false,
    inHouse,
    timePhase: 'DAY',
    lightSnap: false,
    gfxMode: 'HD_RETRO',
    ps1Filter: true,
    showSonar: false,
    coins: 0,
    xp: 0,
    rankLv: 1,
    trophyTokens: 0,
    unlockedSkins: [],
    equippedSkins: { hat: null, shirt: null, pants: null, shoes: null, rod: null, lure: null, boat: null },
    houseCollectibles: [],
    ownedArtifacts: [],
    rodArtifacts: {},
    equippedRod: { id: 'rod_1', name: 'Vara', tier: 1, price: 0, power: 1, artifactSlots: 0 },
    equippedLure: { id: 'lure_1', name: 'Isca', price: 0 },
    rods: [],
    lures: [],
    rodEquipped: false,
    state: 'IDLE',
    titleScreen: false,
    player: { x: 2, y: 1.3, z: 3, facing: 1, dirX: -1, dirZ: 0, viewDir: 'SIDE', activePose: 'IDLE0', walkPhase: 0, moving: false, vx: 0, vz: 0, speed: 0 },
    boat: { x: 0, y: 0, z: 0, vx: 0, vz: 0, speed: 0, yaw: 0 },
    weather: { type: 'CLEAR', timer: 60, dropTimer: 0 },
    upgrades: {},
    bestiary: {},
    bucket: [],
  };
}

describe('Core camera & raySphere', () => {
  it('computes house interior camera pose and 3rd-person pose', () => {
    const mockCtx = {
      game: makeGame(true),
      cam: { camYaw: 0, camPitch: 0.4, camDist: 12, camTarget: [0, 1, 0] as [number, number, number], fpMode: false, fpYaw: 0, fpPitch: 0 },
      canvas: { width: 1280, height: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) } as unknown as HTMLCanvasElement,
      isSanctuary: () => false,
      isCelestialGrotto: () => false,
      isSailingBoat: () => false,
      getBiomeCfg: () => ({ waterBounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 } }),
      clampToRiver: (x: number, z: number) => ({ x, z }),
    };
    const housePose = getCameraPose(mockCtx);
    expect(housePose.ey).toBeCloseTo(4.45, 2);

    mockCtx.game.inHouse = false;
    const thirdPose = getCameraPose(mockCtx);
    expect(thirdPose.ez).toBeGreaterThan(5);
  });

  it('intersects spheres along ray and returns null on miss', () => {
    const hit = raySphere({ ex: 0, ey: 0, ez: 10, dx: 0, dy: 0, dz: -1 }, 0, 0, 0, 1);
    expect(hit).toBeCloseTo(9, 4);
    const miss = raySphere({ ex: 0, ey: 5, ez: 10, dx: 0, dy: 0, dz: -1 }, 0, 0, 0, 1);
    expect(miss).toBeNull();
  });

  it('pulls 3rd-person camp camera forward when a camp building occludes the player', () => {
    const game = makeGame(false);
    game.houseLv = 2;
    const mockCtx = {
      game,
      cam: {
        camYaw: 0,
        camPitch: 0.20,
        camDist: 8.5,
        camTarget: [15.5, 2.0, 1.5] as [number, number, number],
        fpMode: false,
        fpYaw: 0,
        fpPitch: 0,
      },
      canvas: { width: 1280, height: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) } as unknown as HTMLCanvasElement,
      isSanctuary: () => false,
      isCelestialGrotto: () => false,
      isSailingBoat: () => false,
      getBiomeCfg: () => ({ waterBounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 } }),
      clampToRiver: (x: number, z: number) => ({ x, z }),
    };
    const pose = getCameraPose(mockCtx);
    expect(pose.ez).toBeLessThan(3.4);
    expect(pose.ey).toBeGreaterThanOrEqual(2.05);

    mockCtx.cam = {
      camYaw: -0.92,
      camPitch: 0.44,
      camDist: 16.5,
      camTarget: [9.8, 2.0, 1.0],
      fpMode: false,
      fpYaw: 0,
      fpPitch: 0,
    };
    const overviewPose = getCameraPose(mockCtx);
    const dist = Math.hypot(overviewPose.ex - 9.8, overviewPose.ey - 2.0, overviewPose.ez - 1.0);
    expect(dist).toBeGreaterThan(15.5);
  });
});
