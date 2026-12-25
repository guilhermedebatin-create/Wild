import { describe, it, expect, beforeAll } from 'vitest';
import { FISH_SOUND_CFG } from '../src/audio/fishSignatures';
import { mapHeroColor } from '../src/render/textures/heroSkins';
import type { RewardSkinDef, Species } from '../src/types';

let species: Species[] = [];
let rewardSkins: RewardSkinDef[] = [];

beforeAll(async () => {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
  (globalThis as unknown as { WildApp: Record<string, unknown> }).WildApp = {};
  // @ts-expect-error legacy IIFE script
  await import('../prototype/data.js');
  const data = (globalThis as unknown as { WildApp: { Data: { buildSpecies: (t: Record<string, unknown>) => Species[]; REWARD_SKINS: RewardSkinDef[] } } }).WildApp.Data;
  species = data.buildSpecies({});
  rewardSkins = data.REWARD_SKINS;
});

describe('Audio fishSignatures & Texture heroSkins', () => {
  it('defines a sound signature config for every species', () => {
    for (const sp of species) {
      expect(FISH_SOUND_CFG[sp.id]).toBeDefined();
      expect(FISH_SOUND_CFG[sp.id].gain).toBeGreaterThan(0);
    }
  });

  it('maps hero hat, shirt, pants, and shoes colors according to equipped outfit', () => {
    const outfit = {
      hat: 'hat_canyon',
      shirt: 'shirt_leyline',
      pants: 'pants_abyss',
      shoes: 'shoes_gold',
    };
    expect(mapHeroColor('#5c2c16', outfit, true, rewardSkins)).toBe('#991b1b');
    expect(mapHeroColor('#1e3a5f', outfit, false, rewardSkins)).toBe('#0f766e');
    expect(mapHeroColor('#25334a', outfit, false, rewardSkins)).toBe('#164e63');
    expect(mapHeroColor('#5c2c16', outfit, false, rewardSkins)).toBe('#1c1917');
    expect(mapHeroColor('#ffffff', outfit, false, rewardSkins)).toBe('#ffffff');
  });
});
