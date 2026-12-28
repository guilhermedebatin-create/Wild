import { describe, expect, it, vi } from 'vitest';
import {
  BoatManager,
  TWIN_TURBINE_BOAT_PREFAB,
  WOOD_STARTER_BOAT_PREFAB,
  computeHeroDeckWorldY,
  getBoatPrefab,
  listBoatPrefabs,
  registerBoatPrefab,
  type BoatAudioApiBridge,
  type BoatPrefabDef,
  type BoatRenderBridge,
  type BoatRuntimeSnapshot,
  type BoatSystemContext,
  type TwinTurbineThrusterState,
} from '../src/boats';
import type { GameState } from '../src/types';

function makeMockGame(overrides: Record<string, unknown> = {}): GameState {
  return {
    biome: 'canyon',
    canyonBoatMode: true,
    selectedBoatId: 'wood_starter',
    woodBoatRepaired: true,
    pastFragments: { installed: new Array(10).fill('frag') },
    timePhase: 'DAY',
    lightSnap: false,
    gfxMode: 'HD_RETRO',
    ps1Filter: true,
    showSonar: false,
    coins: 500,
    xp: 0,
    rankLv: 1,
    trophyTokens: 0,
    unlockedSkins: [],
    equippedSkins: {
      hat: null,
      shirt: null,
      pants: null,
      shoes: null,
      rod: null,
      lure: null,
      boat: null,
    },
    houseCollectibles: [],
    ownedArtifacts: [],
    rodArtifacts: {},
    equippedRod: { id: 'r0', name: 'Rod', tier: 1, price: 0, power: 1, artifactSlots: 0 },
    equippedLure: { id: 'l0', name: 'Lure', price: 0 },
    rods: [],
    lures: [],
    rodEquipped: false,
    state: 'IDLE',
    titleScreen: false,
    player: {
      x: -5,
      y: 0.24,
      z: 2,
      facing: 1,
      dirX: 0,
      dirZ: -1,
      viewDir: 'SIDE',
      activePose: 'IDLE0',
      walkPhase: 0,
      moving: false,
      vx: 0,
      vz: 0,
      speed: 0,
    },
    boat: {
      x: -5,
      y: 0.08,
      z: 2,
      vx: 0,
      vz: 0,
      speed: 0,
      yaw: 0,
    },
    weather: { type: 'CLEAR', timer: 10, dropTimer: 0 },
    upgrades: {},
    bestiary: {},
    bucket: [],
    ...overrides,
  } as unknown as GameState;
}

function makeMockCtx(game = makeMockGame()) {
  const engineCalls: Array<Record<string, unknown>> = [];
  let stopEngineCalls = 0;
  let oarStrokes = 0;
  let hullLaps = 0;
  let accelBursts = 0;
  const turbineTransitions: Array<string> = [];
  const impulses: Array<{ x: number; z: number; strength: number; radius: number }> = [];
  const splashes: Array<{ x: number; y: number; z: number; count: number }> = [];

  const audio: BoatAudioApiBridge = {
    playBoatOarStroke: () => {
      oarStrokes++;
    },
    playBoatHullLap: () => {
      hullLaps++;
    },
    playBoatWoodCreak: () => {},
    playBoatRiggingTap: () => {},
    playBoatAccelBurst: () => {
      accelBursts++;
    },
    playTurbineTransition: (phase) => {
      turbineTransitions.push(phase);
    },
    setBoatEngineLoop: (params) => {
      engineCalls.push(params as unknown as Record<string, unknown>);
    },
    stopBoatEngineLoop: () => {
      stopEngineCalls++;
    },
  };

  const ctx: BoatSystemContext = {
    game,
    audio,
    injectWaterFieldImpulse: (x, z, strength, radius) => {
      impulses.push({ x, z, strength, radius });
    },
    spawnSplashBurst: (x, y, z, count = 1) => {
      splashes.push({ x, y, z, count });
    },
  };

  return {
    ctx,
    stats: {
      engineCalls,
      getStopEngineCalls: () => stopEngineCalls,
      getOarStrokes: () => oarStrokes,
      getHullLaps: () => hullLaps,
      getAccelBursts: () => accelBursts,
      turbineTransitions,
      impulses,
      splashes,
    },
  };
}

describe('Modular Boat Architecture — Shared Systems & Independent Prefabs', () => {
  it('defines Boat 01 and Boat 02 with completely independent 3D mesh hierarchies and configs', () => {
    const boat1Meshes = new Set(WOOD_STARTER_BOAT_PREFAB.visual.parts.map((p) => p.meshKey));
    const boat2Meshes = new Set(TWIN_TURBINE_BOAT_PREFAB.visual.parts.map((p) => p.meshKey));

    expect(boat1Meshes.size).toBeGreaterThanOrEqual(6);
    expect(boat2Meshes.size).toBeGreaterThanOrEqual(5);

    // Zero shared mesh keys between Boat 01 and Boat 02 hierarchies
    for (const key of boat1Meshes) {
      expect(boat2Meshes.has(key)).toBe(false);
    }

    expect(TWIN_TURBINE_BOAT_PREFAB.movement.maxSpeed).toBeGreaterThan(
      WOOD_STARTER_BOAT_PREFAB.movement.maxSpeed,
    );
    expect(WOOD_STARTER_BOAT_PREFAB.movement.canClimbWaterfall).toBe(false);
    expect(TWIN_TURBINE_BOAT_PREFAB.movement.canClimbWaterfall).toBe(true);
  });

  it('attaches TwinTurbineThruster exclusively to Boat 02 and never to Boat 01', () => {
    const mgr = new BoatManager();
    const { ctx } = makeMockCtx();

    mgr.selectBoat('wood_starter', ctx);
    expect(mgr.getActiveBoatId(ctx)).toBe('wood_starter');
    expect(mgr.getComponentState(ctx, 'twin_turbine_thruster')).toBeNull();
    expect(mgr.setTurbinePowerOverride(ctx, false)).toBe(false);

    mgr.selectBoat('twin_turbine', ctx);
    expect(mgr.getActiveBoatId(ctx)).toBe('twin_turbine');
    const turb = mgr.getComponentState<TwinTurbineThrusterState>(
      ctx,
      'twin_turbine_thruster',
    );
    expect(turb).not.toBeNull();
    expect(turb?.rotorAngleL).toBe(0);
    expect(turb?.rotorAngleR).toBe(0);
  });

  it('steps floatation, counter-rotating turbine rotors, water jets, and engine audio on Boat 02', () => {
    const mgr = new BoatManager();
    const { ctx, stats } = makeMockCtx(makeMockGame({ selectedBoatId: 'twin_turbine' }));

    for (let i = 0; i < 45; i++) {
      const t = i * 0.02;
      const hydro = mgr.stepHydrodynamics(
        ctx,
        ctx.game.boat as never,
        { wantX: 0, wantZ: -1, wantMag: 1, anchored: false },
        0.02,
        t,
        {
          wind: { strength: 0.9, gust: 0.1 },
          sampleWaterField: (wx, wz) => ({ h: Math.sin(wx * 0.4 + wz * 0.3) * 0.03 }),
          sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
        },
      );

      const snap: BoatRuntimeSnapshot = {
        x: ctx.game.boat.x,
        y: ctx.game.boat.y,
        z: ctx.game.boat.z,
        vx: ctx.game.boat.vx,
        vz: ctx.game.boat.vz,
        speed: hydro.speed,
        maxSpeed: TWIN_TURBINE_BOAT_PREFAB.movement.maxSpeed,
        throttle: 1.0,
        yaw: ctx.game.boat.yaw,
        yawRate: hydro.yawRate,
        pitch: hydro.pitch,
        roll: hydro.roll,
        bob: hydro.bob,
        anchored: false,
        sailing: true,
        inCanyonShore: false,
      };
      mgr.updateGameplaySystems(ctx, 0.02, t, snap, false);
    }

    const turb = mgr.getComponentState<TwinTurbineThrusterState>(
      ctx,
      'twin_turbine_thruster',
    )!;
    expect(turb.poweredOn).toBe(true);
    expect(turb.intensity).toBeGreaterThan(0.4);
    expect(turb.rotorAngleL).toBeGreaterThan(0);
    expect(turb.rotorAngleR).toBeLessThan(0);
    expect(stats.engineCalls.length).toBeGreaterThan(0);
    expect(stats.impulses.length).toBeGreaterThan(0);
    // Boat 02 has oars disabled, so zero oar strokes should play
    expect(stats.getOarStrokes()).toBe(0);

    // Toggling turbine power OFF immediately silences engine loop and zeros intensity
    expect(mgr.setTurbinePowerOverride(ctx, false)).toBe(true);
    expect(turb.poweredOn).toBe(false);
    expect(turb.intensity).toBe(0);
    expect(stats.getStopEngineCalls()).toBeGreaterThanOrEqual(1);
  });

  it('cleans up active turbine audio and exclusive state with zero residual leaks when switching to Boat 01', () => {
    const mgr = new BoatManager();
    const { ctx, stats } = makeMockCtx(makeMockGame({ selectedBoatId: 'twin_turbine' }));

    // Spin up Boat 02 first
    const snap2: BoatRuntimeSnapshot = {
      x: -4,
      y: 0.08,
      z: 2,
      vx: 0,
      vz: -5,
      speed: 5.0,
      maxSpeed: 6.85,
      throttle: 1.0,
      yaw: 0,
      yawRate: 0,
      pitch: 0.03,
      roll: 0,
      bob: 0.01,
      anchored: false,
      sailing: true,
      inCanyonShore: false,
    };
    mgr.stepHydrodynamics(
      ctx,
      ctx.game.boat as never,
      { wantX: 0, wantZ: -1, wantMag: 1, anchored: false },
      0.02,
      1.0,
      {
        sampleWaterField: () => ({ h: 0 }),
        sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
      },
    );
    mgr.updateGameplaySystems(ctx, 0.02, 1.0, snap2, false);
    expect(stats.engineCalls.length).toBeGreaterThan(0);

    const stopsBefore = stats.getStopEngineCalls();
    // Switch live to Boat 01 (Wooden Fishing Boat)
    mgr.selectBoat('wood_starter', ctx);
    expect(mgr.getActiveBoatId(ctx)).toBe('wood_starter');
    expect(stats.getStopEngineCalls()).toBeGreaterThan(stopsBefore);
    expect(mgr.getComponentState(ctx, 'twin_turbine_thruster')).toBeNull();

    // Run Boat 01 for several frames: oars row & stroke, zero engine loop calls occur
    const engineCallsBeforeBoat1 = stats.engineCalls.length;
    for (let i = 0; i < 60; i++) {
      const t = 2 + i * 0.03;
      const h1 = mgr.stepHydrodynamics(
        ctx,
        ctx.game.boat as never,
        { wantX: 0, wantZ: -1, wantMag: 1, anchored: false },
        0.03,
        t,
        {
          sampleWaterField: () => ({ h: 0.01 }),
          sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
        },
      );
      mgr.updateGameplaySystems(
        ctx,
        0.03,
        t,
        {
          ...snap2,
          speed: h1.speed,
          maxSpeed: 5.4,
        },
        false,
      );
    }
    expect(stats.engineCalls.length).toBe(engineCallsBeforeBoat1);
    expect(stats.getOarStrokes()).toBeGreaterThan(0);
    expect(
      computeHeroDeckWorldY(WOOD_STARTER_BOAT_PREFAB.floatation, 0.02, true),
    ).toBeCloseTo(0.24 + 0.02 * 0.65, 4);
  });

  it('allows registering a 3rd boat prefab with custom components without modifying core systems', () => {
    const customRenderSpy = vi.fn();
    const thirdBoat: BoatPrefabDef = {
      ...WOOD_STARTER_BOAT_PREFAB,
      id: 'wind_sail_skiff',
      name: 'Escuna a Vela de Filgaia',
      shortName: 'Barco 03 • Vela',
      icon: '⛵',
      isUnlocked: () => true,
      movement: {
        ...WOOD_STARTER_BOAT_PREFAB.movement,
        maxSpeed: 6.1,
      },
      createComponents: () => [
        {
          id: 'wind_sail_rig',
          createState: () => ({ billow: 0 }),
          update: (st, dt, _t, rt) => {
            st.billow = Math.min(1, st.billow + dt + rt.speed * 0.1);
          },
          render: (st) => {
            customRenderSpy(st.billow);
          },
        },
      ],
    };

    registerBoatPrefab(thirdBoat);
    expect(getBoatPrefab('wind_sail_skiff').name).toBe('Escuna a Vela de Filgaia');
    expect(listBoatPrefabs().some((b) => b.id === 'wind_sail_skiff')).toBe(true);

    const mgr = new BoatManager();
    const { ctx } = makeMockCtx();
    mgr.selectBoat('wind_sail_skiff', ctx);

    mgr.stepHydrodynamics(
      ctx,
      ctx.game.boat as never,
      { wantX: 1, wantZ: 0, wantMag: 1, anchored: false },
      0.02,
      0.5,
      {
        sampleWaterField: () => ({ h: 0 }),
        sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
      },
    );

    const ident = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const mockBridge: BoatRenderBridge = {
      meshes: { boatHull: {} },
      tex: { boatWoodWc: {} },
      M: {
        id: () => ident,
        tr: () => ident,
        sc: () => ident,
        rx: () => ident,
        ry: () => ident,
        rz: () => ident,
        mul: () => ident,
      },
      drawMesh: () => {},
      shadeMul: 1,
      time: 0.5,
      wind: { strength: 1.0 },
    };
    mgr.renderBoat(ctx, ident, [1, 1, 1], mockBridge, { speed: 3.2 });
    expect(customRenderSpy).toHaveBeenCalledTimes(1);
    expect(customRenderSpy.mock.calls[0][0]).toBeGreaterThan(0);
  });

  it('validates Boat 02 Wild Arms 2 redesign: higher stability, converging twin wake mode, flywheel, and dual-engine audio transitions', () => {
    expect(TWIN_TURBINE_BOAT_PREFAB.water.waterWakeMode).toBe(2);
    expect(TWIN_TURBINE_BOAT_PREFAB.floatation.bobIntensity).toBeLessThan(
      WOOD_STARTER_BOAT_PREFAB.floatation.bobIntensity,
    );
    expect(TWIN_TURBINE_BOAT_PREFAB.floatation.anchoredMaxTilt).toBeLessThan(
      WOOD_STARTER_BOAT_PREFAB.floatation.anchoredMaxTilt,
    );
    expect(
      TWIN_TURBINE_BOAT_PREFAB.visual.parts.some(
        (p) => p.meshKey === 'turbineBoatCopper' && p.textureKey === 'turbineCopperTex',
      ),
    ).toBe(true);

    const mgr = new BoatManager();
    const { ctx, stats } = makeMockCtx(makeMockGame({ selectedBoatId: 'twin_turbine' }));
    const inst = mgr.getActiveInstance(ctx);
    const shaderWake = mgr.getWaterShaderWakeParams(ctx, {
      sailing: true,
      mooredInCanyon: false,
      boatX: -5,
      boatZ: 2,
      boatYaw: 0,
      boatSpeed: 4.5,
      mooredX: -0.08,
      mooredZ: 5.35,
    });
    expect(shaderWake.activeFlag).toBe(2);

    // Step sailing for startup transition + dualEngine loop + flywheel rotation
    for (let i = 0; i < 30; i++) {
      const t = 1.0 + i * 0.02;
      const hydro = mgr.stepHydrodynamics(
        ctx,
        ctx.game.boat as never,
        { wantX: 0, wantZ: -1, wantMag: 1, anchored: false },
        0.02,
        t,
        {
          sampleWaterField: () => ({ h: 0 }),
          sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
        },
      );
      mgr.updateGameplaySystems(
        ctx,
        0.02,
        t,
        {
          x: ctx.game.boat.x,
          y: ctx.game.boat.y,
          z: ctx.game.boat.z,
          vx: ctx.game.boat.vx,
          vz: ctx.game.boat.vz,
          speed: hydro.speed,
          maxSpeed: inst.prefab.movement.maxSpeed,
          throttle: 1.0,
          yaw: ctx.game.boat.yaw,
          yawRate: hydro.yawRate,
          pitch: hydro.pitch,
          roll: hydro.roll,
          bob: hydro.bob,
          anchored: false,
          sailing: true,
          inCanyonShore: false,
        },
        false,
      );
    }

    const turb = mgr.getComponentState<TwinTurbineThrusterState>(ctx, 'twin_turbine_thruster')!;
    expect(turb.flywheelAngle).toBeGreaterThan(0);
    expect(stats.turbineTransitions).toContain('start');
    expect(stats.engineCalls.some((c) => c.dualEngine === true && Number(c.dualStereoSpread) > 0)).toBe(true);

    // Anchor / power off: coast-down transition fires and zero spray droplets spawn at rest
    const splashesBeforeRest = stats.splashes.length;
    mgr.setTurbinePowerOverride(ctx, false);
    for (let i = 0; i < 12; i++) {
      const t = 2.0 + i * 0.05;
      const hydroA = mgr.stepHydrodynamics(
        ctx,
        ctx.game.boat as never,
        { wantX: 0, wantZ: 0, wantMag: 0, anchored: true },
        0.05,
        t,
        {
          sampleWaterField: () => ({ h: 0 }),
          sampleWaterCurrent: () => ({ vx: 0, vz: 0, strength: 0 }),
        },
      );
      mgr.updateGameplaySystems(
        ctx,
        0.05,
        t,
        {
          x: ctx.game.boat.x,
          y: ctx.game.boat.y,
          z: ctx.game.boat.z,
          vx: ctx.game.boat.vx,
          vz: ctx.game.boat.vz,
          speed: hydroA.speed,
          maxSpeed: inst.prefab.movement.maxSpeed,
          throttle: 0,
          yaw: ctx.game.boat.yaw,
          yawRate: hydroA.yawRate,
          pitch: hydroA.pitch,
          roll: hydroA.roll,
          bob: hydroA.bob,
          anchored: true,
          sailing: true,
          inCanyonShore: false,
        },
        false,
      );
    }
    expect(stats.turbineTransitions).toContain('stop');
    expect(stats.splashes.length).toBe(splashesBeforeRest);
  });
});
