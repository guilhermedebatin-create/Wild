import { describe, it, expect, vi } from 'vitest';
import { getBiomeDef, isBoatNavigationBiome } from '../src/data/biomeRegistry';
import { resolveInteractPrompt } from '../src/data/interactRegistry';
import { gameEvents } from '../src/data/eventBus';
import type { GameState } from '../src/types';

function makeMinGame(): GameState {
  return {
    biome: 'canyon',
    canyonBoatMode: false,
    arkIntroDone: true,
    woodBoatRepaired: false,
    woodPlanks: 0,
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

describe('Data-driven registries & eventBus', () => {
  it('resolves biome definitions and boat navigation flags', () => {
    expect(getBiomeDef('canyon').shortName).toBe('1.0 Cânion');
    expect(getBiomeDef('unknown_biome').id).toBe('canyon');
    expect(isBoatNavigationBiome('canyon', false)).toBe(false);
    expect(isBoatNavigationBiome('canyon', true)).toBe(true);
    expect(isBoatNavigationBiome('sunken_bell', false)).toBe(true);
  });

  it('resolves static and prefix-based interact prompts', () => {
    const game = makeMinGame();
    const ctx = {
      game,
      PAST_FRAGMENTS: [{ id: 'frag_turb_l', name: 'Turbina Esquerda', icon: '⚙️' }],
      WOOD_PLANKS_NEEDED: 5,
      HOUSE_OLD_WOOD_NEEDED: 10,
      carryCnt: 0,
      boatStageNow: 0,
      isCelestialGrotto: false,
    };

    expect(resolveInteractPrompt(null, ctx)).toBeNull();
    expect(resolveInteractPrompt('hi_chest', ctx)).toBe('🪞 [E] Provador de Skins & Estante');
    expect(resolveInteractPrompt('old_wood:1', ctx)).toContain('Madeira Velha');
    expect(resolveInteractPrompt('grotto_res:2', ctx)).toContain('Cristal');
  });

  it('supports typed subscribe/emit/unsubscribe on gameEvents', () => {
    const handler = vi.fn();
    const unsub = gameEvents.on('biome:changed', handler);
    gameEvents.emit('biome:changed', { biome: 'sunken_bell' });
    expect(handler).toHaveBeenCalledWith({ biome: 'sunken_bell' });
    unsub();
    gameEvents.emit('biome:changed', { biome: 'canyon' });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
