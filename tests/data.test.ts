import { describe, it, expect, beforeAll } from 'vitest';
import type { HouseCollectibleDef, RewardSkinDef, RodDef, Species } from '../src/types';

interface LoadedDataModule {
  buildSpecies: (tex?: Record<string, unknown>) => Species[];
  RODS: RodDef[];
  REWARD_SKINS: RewardSkinDef[];
  HOUSE_COLLECTIBLES: HouseCollectibleDef[];
}

let data: LoadedDataModule;

beforeAll(async () => {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
  (globalThis as unknown as { WildApp: Record<string, unknown> }).WildApp = {};
  // @ts-expect-error legacy IIFE script
  await import('../prototype/data.js');
  data = (globalThis as unknown as { WildApp: { Data: LoadedDataModule } }).WildApp.Data;
});

describe('WildApp.Data catalogs', () => {
  it('defines 27 valid species with min/max size goals', () => {
    const species = data.buildSpecies({});
    expect(species).toHaveLength(27);
    for (const sp of species) {
      expect(sp.id).toBeTruthy();
      expect(sp.name).toBeTruthy();
      expect(sp.goalMinCm).toBeGreaterThan(0);
      expect(sp.goalMaxCm).toBeGreaterThan(sp.goalMinCm);
      expect(sp.tokenReward).toBeGreaterThanOrEqual(1);
    }
  });

  it('defines 21 reward skins (3 per slot) and 4 house collectibles', () => {
    expect(data.REWARD_SKINS).toHaveLength(21);
    const counts: Record<string, number> = {};
    for (const skin of data.REWARD_SKINS) {
      expect(skin.cost).toBeGreaterThan(0);
      counts[skin.slot] = (counts[skin.slot] || 0) + 1;
    }
    expect(counts).toEqual({
      hat: 3,
      shirt: 3,
      pants: 3,
      shoes: 3,
      rod: 3,
      lure: 3,
      boat: 3,
    });
    expect(data.HOUSE_COLLECTIBLES).toHaveLength(4);
  });

  it('defines rods with 0 slots for starter rods and up to 3 for top rods', () => {
    expect(data.RODS.length).toBeGreaterThanOrEqual(3);
    expect(data.RODS[0].artifactSlots).toBe(0);
    const maxSlots = Math.max(...data.RODS.map((r) => r.artifactSlots || 0));
    expect(maxSlots).toBeLessThanOrEqual(3);
    expect(maxSlots).toBeGreaterThanOrEqual(2);
  });
});
