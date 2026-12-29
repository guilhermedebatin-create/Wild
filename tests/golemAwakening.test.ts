import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { solveFabrikChain, type Vec3 } from '../src/physics/ikFabrik';
import { resolveInteractPrompt } from '../src/data/interactRegistry';

interface GolemEventState {
  phase: string;
  t: number;
  leverAngle: number;
  doorOpen: number;
  riseT: number;
  runeGlow: number;
  dustTimer: number;
  gearAngle?: number;
  energySeq?: number;
  energyProgress?: number;
  headLift?: number;
  eyeGlow?: number;
  corePulse?: number;
  poseT?: number;
  waterTimer?: number;
  boltTimer?: number;
  _fractured?: boolean;
  _fractured2?: boolean;
  _revealBolt?: boolean;
}

interface SystemsApi {
  activateWaterfallLever: () => void;
  saveProgress: () => void;
  loadProgress: () => void;
  resetSaveProgress: () => void;
}

interface AudioApi {
  playLeverActivate: () => void;
  playMechanismGears: (intensity?: number) => void;
  playAncientEnergyPulse: (stage?: number) => void;
  playGolemWaterSurge: (intensity?: number) => void;
  playGolemAwaken: () => void;
}

let Data: Record<string, any>;
let Audio: AudioApi;
let SystemsFactory: { createSystems: (ctx: Record<string, any>) => SystemsApi };

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
}

function makeFreshGame() {
  return {
    coins: 0,
    xp: 0,
    rankLv: 1,
    storyStep: 0,
    claimedMilestones: [],
    isNight: false,
    timePhase: 'DAY',
    weather: { type: 'CLEAR', timer: 30 },
    gfxMode: 'watercolor',
    biome: 'canyon',
    canyonBoatMode: true,
    camRestoreTimer: 0,
    shakeTimer: 0,
    shakePower: 0,
    state: 'IDLE',
    reeling: false,
    perfectCast: false,
    fakeBite: { fish: null, timer: 0, cooldown: 0 },
    boat: {
      x: -15.6,
      y: 0.1,
      z: -13.9,
      moveTarget: { x: -12, z: -10 },
      pendingInteract: 'canyon_lever',
    },
    player: {
      x: -15.6,
      y: 0.24,
      z: -13.9,
      moveTarget: { x: -12, z: -10 },
      pendingInteract: null,
    },
    order: { id: 'c5_golem', prog: 0, goal: 1, done: false },
    golemEvent: {
      phase: 'DORMANT',
      t: 0,
      leverAngle: -0.58,
      doorOpen: 0,
      riseT: 0,
      runeGlow: 0.15,
      dustTimer: 0,
      gearAngle: 0,
      energySeq: 0,
      energyProgress: 0,
      headLift: 0,
      eyeGlow: 0.06,
      corePulse: 0.12,
      poseT: 0,
      waterTimer: 0,
      boltTimer: 0,
      _fractured: false,
      _fractured2: false,
      _revealBolt: false,
    } as GolemEventState,
    bellEvent: { phase: 'IDLE', t: 0, swayAmp: 0, cooldown: 0, ringPulseTimer: 0 },
    campaign: {},
    pastFragments: { found: [], installed: [], lastDeliveredId: null },
    sonarUnlocked: false,
    bestiary: {},
    caughtCount: 0,
    totalCaught: 0,
    biggestKg: 0,
    rods: [{ id: 'r0', owned: true }],
    equippedRod: { id: 'r0', owned: true },
    lures: [{ id: 'l0', owned: true }],
    equippedLure: { id: 'l0', owned: true },
    ownedArtifacts: [],
    rodArtifacts: {},
    trophyTokens: 0,
    unlockedSkins: [],
    equippedSkins: { hat: null, shirt: null, pants: null, shoes: null, rod: null, lure: null, boat: null },
    houseCollectibles: [],
    materials: {},
    pantry: {},
    campBuff: null,
    bucket: [],
    floatingPlanks: [],
    houseLv: 0,
    upgrades: { line: 0, sonar: 0 },
    arkIntroDone: false,
    woodBoatRepaired: false,
    woodPlanks: 0,
    oldWood: 0,
    collectedWoodSpots: [],
  };
}

beforeAll(async () => {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
  (globalThis as unknown as { WildApp: Record<string, unknown> }).WildApp = {};
  // @ts-expect-error legacy IIFE script
  await import('../prototype/data.js');
  // @ts-expect-error legacy IIFE script
  await import('../prototype/audio.js');
  // @ts-expect-error legacy IIFE script
  await import('../prototype/systems.js');

  const wildApp = (globalThis as unknown as {
    WildApp: {
      Data: Record<string, any>;
      Audio: AudioApi;
      Systems: { createSystems: (ctx: Record<string, any>) => SystemsApi };
    };
  }).WildApp;

  Data = wildApp.Data;
  Audio = wildApp.Audio;
  SystemsFactory = wildApp.Systems;
});

beforeEach(() => {
  (globalThis as unknown as { localStorage: ReturnType<typeof createMemoryStorage> }).localStorage =
    createMemoryStorage();
  (globalThis as unknown as { document: { getElementById: () => null } }).document = {
    getElementById: () => null,
  };
});

function bindSystems(game: ReturnType<typeof makeFreshGame>) {
  return SystemsFactory.createSystems({
    game,
    Audio,
    tex: {},
    Data,
    SPECIES: Data.SPECIES || [],
    isCanyon: () => game.biome === 'canyon',
    isSanctuary: () => game.biome === 'sunken_bell',
    isCelestialGrotto: () => game.biome === 'celestial_grotto',
    isSailingBoat: () => game.canyonBoatMode,
    Core: {
      initGameAudio: vi.fn(),
      getTimePhase: () => game.timePhase,
      getTimePhaseInfo: () => ({}),
      getTimePhaseBadge: () => '',
      getPhaseFaunaHint: () => '',
      setTimePhase: vi.fn(),
      advanceTimePhase: vi.fn(),
      setWeather: vi.fn(),
      applyGfxMode: vi.fn(),
      updateHUD: vi.fn(),
      showBanner: vi.fn(),
      hideBanner: vi.fn(),
      flashVignette: vi.fn(),
      triggerImpactFlash: vi.fn(),
      spawnSplashBurst: vi.fn(),
      saveCamSnapshot: vi.fn(),
      startGameFromTitle: vi.fn(),
      travelToBiome: vi.fn(),
      enterOctopusArena: vi.fn(),
      getFishAsset: vi.fn(),
    },
    Physics: {
      getTerrainY: () => 0,
      getMicroHabitat: () => 'LAKE',
      clampPlayerPos: (x: number, z: number) => ({ x, z }),
      clampToRiver: (x: number, z: number) => ({ x, z }),
      isSanctuarySpotBlocked: () => false,
      updateAimReqPower: vi.fn(),
    },
    Fishing: {
      resetTechState: vi.fn(),
      spawnFishes: vi.fn(),
    },
  });
}

describe('Ancient Golem awakening rework', () => {
  it('solves Golem arm IK chains symmetrically across reveal poses without stretching segments', () => {
    const armLens = [0.88, 0.94];
    for (const side of [-1, 1] as const) {
      for (const poseT of [0, 0.5, 1]) {
        const shoulder: Vec3 = [side * 1.24, 2.22, 0.04];
        const elbowGuess: Vec3 = [side * (1.42 + 0.18 * poseT), 1.56, -0.08];
        const target: Vec3 = [
          side * (1.18 + 0.4 * poseT),
          1.12 - 0.18 * poseT,
          0.36 + 0.12 * poseT,
        ];
        const solved = solveFabrikChain([shoulder, elbowGuess, target], target, armLens, 6);

        expect(solved[0]).toEqual(shoulder);
        const d0 = Math.hypot(
          solved[1][0] - solved[0][0],
          solved[1][1] - solved[0][1],
          solved[1][2] - solved[0][2],
        );
        const d1 = Math.hypot(
          solved[2][0] - solved[1][0],
          solved[2][1] - solved[1][1],
          solved[2][2] - solved[1][2],
        );
        expect(d0).toBeCloseTo(armLens[0], 2);
        expect(d1).toBeCloseTo(armLens[1], 2);
      }
    }
  });

  it('activates from DORMANT into LEVER_PULL, clears autopilot targets, and prevents duplicate re-trigger', () => {
    const game = makeFreshGame();
    const sys = bindSystems(game);

    const leverPrompt = resolveInteractPrompt('canyon_lever', {
      game: game as never,
      PAST_FRAGMENTS: [],
      WOOD_PLANKS_NEEDED: 5,
      HOUSE_OLD_WOOD_NEEDED: 5,
      carryCnt: 0,
      boatStageNow: 0,
      isCelestialGrotto: false,
    });
    expect(leverPrompt).toContain('Alavanca Antiga');
    sys.activateWaterfallLever();

    expect(game.golemEvent.phase).toBe('LEVER_PULL');
    expect(game.golemEvent.energySeq).toBe(0);
    expect(game.golemEvent._fractured).toBe(false);
    expect(game.boat.moveTarget).toBeNull();
    expect(game.boat.pendingInteract).toBeNull();
    expect(game.player.moveTarget).toBeNull();
    expect(game.order.done).toBe(true);
    expect(game.order.prog).toBe(1);

    // Calling again once active must not reset or replay the sequence
    game.golemEvent.phase = 'RISING';
    game.golemEvent.riseT = 0.65;
    sys.activateWaterfallLever();
    expect(game.golemEvent.phase).toBe('RISING');
    expect(game.golemEvent.riseT).toBe(0.65);
  });

  it('persists golemAwakened across save/load and restores full awakened pose & resets cleanly', () => {
    const game = makeFreshGame();
    const sys = bindSystems(game);

    sys.activateWaterfallLever();
    sys.saveProgress();

    const reloadedGame = makeFreshGame();
    const reloadedSys = bindSystems(reloadedGame);
    reloadedSys.loadProgress();

    expect(reloadedGame.golemEvent.phase).toBe('AWAKENED');
    expect(reloadedGame.golemEvent.leverAngle).toBeCloseTo(0.58, 3);
    expect(reloadedGame.golemEvent.doorOpen).toBe(1);
    expect(reloadedGame.golemEvent.riseT).toBe(1);
    expect(reloadedGame.golemEvent.headLift).toBe(1);
    expect(reloadedGame.golemEvent.eyeGlow).toBe(1);
    expect(reloadedGame.golemEvent.poseT).toBe(1);
    expect(reloadedGame.golemEvent.energySeq).toBe(4);
    expect(reloadedGame.golemEvent._fractured).toBe(true);
    expect(reloadedGame.golemEvent._fractured2).toBe(true);
    expect(reloadedGame.golemEvent._revealBolt).toBe(true);

    reloadedSys.resetSaveProgress();
    expect(reloadedGame.golemEvent.phase).toBe('DORMANT');
    expect(reloadedGame.golemEvent.riseT).toBe(0);
    expect(reloadedGame.golemEvent.energySeq).toBe(0);
    expect(reloadedGame.golemEvent._fractured).toBe(false);
  });

  it('exports synchronized lever, gear, energy conduit, water surge, and awaken audio cues', () => {
    expect(() => Audio.playLeverActivate()).not.toThrow();
    expect(() => Audio.playMechanismGears(0.75)).not.toThrow();
    expect(() => Audio.playAncientEnergyPulse(2)).not.toThrow();
    expect(() => Audio.playGolemWaterSurge(0.9)).not.toThrow();
    expect(() => Audio.playGolemAwaken()).not.toThrow();
  });
});
