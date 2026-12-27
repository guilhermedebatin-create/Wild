import { beforeAll, describe, expect, it } from 'vitest';

interface BoatState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  yaw: number;
  yawRate?: number;
  rudderAngle?: number;
  lanternSwingX?: number;
  lanternSwingZ?: number;
  physPitch?: number;
  physRoll?: number;
  physBob?: number;
}

interface ObstacleDef {
  x: number;
  z: number;
  r: number;
}

interface DataApi {
  BOAT_POS: { x: number; y: number; z: number };
  CANYON_LAKE_OBSTACLES: ObstacleDef[];
  [key: string]: unknown;
}

interface PhysicsInstance {
  clampBoatPos: (x: number, z: number) => { x: number; z: number };
  stepBoatHydrodynamics: (
    boat: BoatState,
    input: { wantX?: number; wantZ?: number; wantMag?: number; anchored?: boolean; maxSpeed?: number },
    dt: number,
    t: number,
  ) => {
    speed: number;
    pitch: number;
    roll: number;
    bob: number;
    yawRate?: number;
  };
}

interface AudioApi {
  playBoatWoodCreak: (intensity?: number, pan?: number) => void;
  playBoatRiggingTap: (intensity?: number, pan?: number) => void;
  playBoatHullLap: (speedNorm?: number, pan?: number) => void;
}

let Data: DataApi;
let Audio: AudioApi;
let phys: PhysicsInstance;
let gameMock: Record<string, unknown>;

beforeAll(async () => {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
  (globalThis as unknown as { WildApp: Record<string, unknown> }).WildApp = {};
  // @ts-expect-error legacy IIFE script
  await import('../prototype/data.js');
  // @ts-expect-error legacy IIFE script
  await import('../prototype/physics.js');
  // @ts-expect-error legacy IIFE script
  await import('../prototype/audio.js');

  const wildApp = (globalThis as unknown as {
    WildApp: {
      Data: DataApi;
      Physics: { createPhysics: (ctx: Record<string, unknown>) => PhysicsInstance };
      Audio: AudioApi;
    };
  }).WildApp;

  Data = wildApp.Data;
  Audio = wildApp.Audio;
  gameMock = {
    biome: 'canyon',
    canyonBoatMode: true,
    weather: { type: 'CLEAR' },
    wind: { strength: 0.9, dirX: -0.7, dirZ: 0.4, gust: 0 },
    player: { x: -6.5, y: 0.24, z: 2.0 },
  };
  phys = wildApp.Physics.createPhysics({
    game: gameMock,
    Data,
    isSanctuary: () => false,
    isCelestialGrotto: () => false,
    isSailingBoat: () => true,
  });
});

describe('Starter fishing boat rework (+35% artisanal hull)', () => {
  it('places BOAT_POS clear of South Pier boarding step', () => {
    expect(Data.BOAT_POS.x).toBeLessThanOrEqual(-0.06);
    expect(Data.BOAT_POS.y).toBeCloseTo(0.08, 3);
    expect(Data.BOAT_POS.z).toBeCloseTo(5.35, 3);
  });

  it('prevents clipping South Pier and keeps boat outside Canyon lake obstacles', () => {
    const pierAttempt = phys.clampBoatPos(0.75, 5.35);
    expect(pierAttempt.x).toBeLessThanOrEqual(-0.06);

    for (const obs of Data.CANYON_LAKE_OBSTACLES) {
      const clamped = phys.clampBoatPos(obs.x, obs.z - 0.3);
      const dist = Math.hypot(clamped.x - obs.x, clamped.z - obs.z);
      expect(dist).toBeGreaterThanOrEqual(obs.r + 0.95);
    }
  });

  it('updates rudder, lantern pendulum, and yawRate smoothly across 100 sailing ticks with finite values', () => {
    const boat: BoatState = {
      x: -8.0,
      y: 0.08,
      z: 2.5,
      vx: 0,
      vz: 0,
      speed: 0,
      yaw: 0,
      yawRate: 0,
      rudderAngle: 0,
      lanternSwingX: 0,
      lanternSwingZ: 0,
      physPitch: 0,
      physRoll: 0,
      physBob: 0,
    };

    let sawYaw = false;
    let sawRudder = false;
    let sawLantern = false;

    for (let i = 0; i < 100; i++) {
      const wantX = i < 50 ? -0.85 : 0.72;
      const wantZ = i < 50 ? -0.52 : -0.69;
      const res = phys.stepBoatHydrodynamics(
        boat,
        { wantX, wantZ, wantMag: 1.0, anchored: false, maxSpeed: 5.4 },
        0.016,
        i * 0.016,
      );
      expect(Number.isFinite(boat.x)).toBe(true);
      expect(Number.isFinite(boat.z)).toBe(true);
      expect(Number.isFinite(res.speed)).toBe(true);
      expect(Number.isFinite(boat.yawRate ?? NaN)).toBe(true);
      expect(Number.isFinite(boat.rudderAngle ?? NaN)).toBe(true);
      expect(Number.isFinite(boat.lanternSwingX ?? NaN)).toBe(true);
      expect(Number.isFinite(boat.lanternSwingZ ?? NaN)).toBe(true);

      if (Math.abs(boat.yawRate ?? 0) > 0.08) sawYaw = true;
      if (Math.abs(boat.rudderAngle ?? 0) > 0.05) sawRudder = true;
      if (Math.abs(boat.lanternSwingX ?? 0) > 0.01 || Math.abs(boat.lanternSwingZ ?? 0) > 0.01) sawLantern = true;
    }

    expect(sawYaw).toBe(true);
    expect(sawRudder).toBe(true);
    expect(sawLantern).toBe(true);
  });

  it('dampens pitch, roll, and bob gently when anchored for stable deck fishing', () => {
    const boat: BoatState = {
      x: -7.5,
      y: 0.08,
      z: 3.0,
      vx: 2.2,
      vz: -1.4,
      speed: 2.6,
      yaw: 0.4,
      yawRate: 0.8,
      rudderAngle: 0.3,
      lanternSwingX: 0.2,
      lanternSwingZ: -0.2,
      physPitch: 0.14,
      physRoll: 0.18,
      physBob: 0.08,
    };

    for (let i = 0; i < 100; i++) {
      phys.stepBoatHydrodynamics(boat, { anchored: true }, 0.03, i * 0.03);
    }

    expect(Math.abs(boat.physPitch ?? 1)).toBeLessThanOrEqual(0.04);
    expect(Math.abs(boat.physRoll ?? 1)).toBeLessThanOrEqual(0.04);
    expect(Math.abs(boat.physBob ?? 1)).toBeLessThanOrEqual(0.04);
    expect(boat.speed).toBe(0);
  });

  it('exports wooden boat SFX helpers and invokes safely without an AudioContext', () => {
    expect(typeof Audio.playBoatWoodCreak).toBe('function');
    expect(typeof Audio.playBoatRiggingTap).toBe('function');
    expect(typeof Audio.playBoatHullLap).toBe('function');

    expect(() => Audio.playBoatWoodCreak(0.6, -0.2)).not.toThrow();
    expect(() => Audio.playBoatRiggingTap(0.5, 0.2)).not.toThrow();
    expect(() => Audio.playBoatHullLap(0.4, 0.0)).not.toThrow();
  });
});
