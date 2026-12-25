import { describe, it, expect, vi } from 'vitest';
import { lerpAngle, resolveHeroViewDir, wrapAngleRad } from '../src/core/mathUtils';
import { advanceTimePhase, setTimePhase, setWeather } from '../src/core/timeWeather';
import { buildBossTentacles, isOctopusArena } from '../src/world/bossOctopus';
import type { GameState } from '../src/types';

function makeMockGame(): GameState {
  return {
    biome: 'canyon',
    canyonBoatMode: false,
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
    player: { x: 0, y: 0, z: 0, facing: 1, dirX: -1, dirZ: 0, viewDir: 'SIDE', activePose: 'IDLE0', walkPhase: 0, moving: false, vx: 0, vz: 0, speed: 0 },
    boat: { x: 0, y: 0, z: 0, vx: 0, vz: 0, speed: 0, yaw: 0 },
    weather: { type: 'CLEAR', timer: 60, dropTimer: 0 },
    upgrades: {},
    bestiary: {},
    bucket: [],
  };
}

describe('Core mathUtils', () => {
  it('wraps angles into [-PI, PI]', () => {
    expect(wrapAngleRad(Math.PI * 3)).toBeCloseTo(Math.PI, 5);
    expect(wrapAngleRad(-Math.PI * 3)).toBeCloseTo(-Math.PI, 5);
  });

  it('lerps across the +/-PI wrap boundary', () => {
    const res = lerpAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    expect(Math.abs(res)).toBeCloseTo(Math.PI, 4);
  });

  it('resolves hero view direction relative to camera billboard', () => {
    expect(resolveHeroViewDir(0, 1, 0).viewDir).toBe('FRONT');
    expect(resolveHeroViewDir(0, -1, 0).viewDir).toBe('BACK');
    expect(resolveHeroViewDir(1, 0, 0)).toEqual({ viewDir: 'SIDE', scaleX: -1 });
  });
});

describe('Core timeWeather & bossOctopus', () => {
  it('cycles time phases and sets weather cleanly', () => {
    const game = makeMockGame();
    const TIME_PHASES = ['DAWN', 'DAY', 'DUSK', 'NIGHT'] as const;
    const TIME_PHASE_INFO = {
      DAWN: { icon: '🌅', label: 'Alvorada' },
      DAY: { icon: '☀️', label: 'Dia' },
      DUSK: { icon: '🌇', label: 'Entardecer' },
      NIGHT: { icon: '🌙', label: 'Noite' },
    };
    const ctx = {
      game,
      TIME_PHASES,
      TIME_PHASE_INFO,
      Audio: { setWeatherAudio: vi.fn() },
      flashVignette: vi.fn(),
      showBanner: vi.fn(),
    };

    expect(setTimePhase(ctx, 'NIGHT', true)).toBe('NIGHT');
    expect(game.lightSnap).toBe(true);
    expect(advanceTimePhase(ctx)).toBe('DAWN');

    expect(setWeather(ctx, 'ETHER_RAIN', 50)).toBe('ETHER_RAIN');
    expect(ctx.flashVignette).toHaveBeenCalled();
    expect(ctx.Audio.setWeatherAudio).toHaveBeenCalledWith('ETHER_RAIN');
  });

  it('builds 8 boss tentacles and detects octopus arena', () => {
    const game = makeMockGame();
    expect(isOctopusArena(game)).toBe(false);
    game.biome = 'octopus_arena';
    expect(isOctopusArena(game)).toBe(true);
    const tentacles = buildBossTentacles();
    expect(tentacles).toHaveLength(8);
    expect(tentacles.every((t) => !t.cut)).toBe(true);
  });
});
