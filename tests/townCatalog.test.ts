import { describe, expect, it } from 'vitest';
import {
  TOWN_BUILDING_CATALOG,
  checkBuildingCost,
  checkBuildingUnlock,
  getBuildingDef,
  getBuildingLevel,
  getBuildingWorldPose,
  getDynamicTownInteractPoints,
  getTownGraceBonus,
  getTownLureAttractBonus,
  getTownLureDiscount,
  setTownBuildingLevel,
  syncAllTownCatalogBuildings,
  upgradeTownBuilding,
} from '../src/world/townCatalog';
import {
  createInitialTownGridState,
  getDynamicBuildingColliders,
  hydrateTownState,
  serializeTownState,
} from '../src/world/townGrid';
import { resolveInteractPrompt } from '../src/data/interactRegistry';

import type { GameState } from '../src/types';

interface MockGameState extends Partial<GameState> {
  coins: number;
  oldWood: number;
  grottoCrystals: number;
  grottoIron: number;
  woodBoatRepaired: boolean;
  storyStep: number;
  rankLv: number;
  materials: Record<string, number>;
  player: GameState['player'];
  townState: ReturnType<typeof createInitialTownGridState>;
}

function makeMockGame(overrides: Record<string, unknown> = {}): MockGameState {
  const playerOverride = overrides.player as Partial<GameState['player']> | undefined;
  return {
    coins: 0,
    oldWood: 0,
    grottoCrystals: 0,
    grottoIron: 0,
    woodBoatRepaired: false,
    storyStep: 0,
    rankLv: 1,
    materials: {
      frontier_herbs: 0,
      ether_salt: 0,
    },
    townState: createInitialTownGridState(),
    ...overrides,
    player: {
      x: 16.0,
      y: 1.31,
      z: -3.44,
      facing: 0,
      dirX: 0,
      dirZ: 1,
      viewDir: 'FRONT',
      rodEquipped: false,
      rodDrawTimer: 0,
      missReactTimer: 0,
      techPoseTimer: 0,
      techPose: null,
      jumpCritPoseTimer: 0,
      battleLean: 0,
      castElapsed: 0,
      ...(playerOverride || {}),
    } as GameState['player'],
  };
}

describe('Progressive Town Building Catalog — Bait Shop (Loja de Iscas)', () => {
  it('resolves the vendor position from the catalog for each active level', () => {
    const def = getBuildingDef('bait_shop')!;
    expect(getBuildingWorldPose(def, 0).npcWorldPos).toBeNull();
    expect(getBuildingWorldPose(def, 1).npcWorldPos).toEqual({ x: 16, y: 1.31, z: -4.86 });
    expect(getBuildingWorldPose(def, 2).npcWorldPos).toEqual({ x: 16.54, y: 1.51, z: -4.86 });
    expect(getBuildingWorldPose(def, 3).npcWorldPos).toEqual({ x: 16.58, y: 1.55, z: -4.86 });
  });

  it('defines bait_shop on lot_northeast_plaza (H3, I3) with levels 0..3 and Talia NPC', () => {
    const def = getBuildingDef('bait_shop')!;
    expect(def).toBeTruthy();
    expect(def.id).toBe('bait_shop');
    expect(def.plotId).toBe('lot_northeast_plaza');
    expect(def.cells).toEqual(['H3', 'I3']);
    expect(def.maxLevel).toBe(3);
    expect(def.levels).toHaveLength(4);
    expect(def.npc?.activeFromLevel).toBe(1);

    const pose = getBuildingWorldPose(def);
    expect(pose.position).toEqual({ x: 16.0, y: 1.31, z: -5.0 });
    expect(pose.rotationY).toBe(0);
    expect(pose.interactWorldPos).toEqual({ x: 16.0, y: 1.31, z: -3.44 });
    expect(Object.keys(TOWN_BUILDING_CATALOG)).toContain('bait_shop');
  });

  it('starts at Level 0 with no active collider and walkable interior lot', () => {
    const game = makeMockGame();
    syncAllTownCatalogBuildings(game);
    expect(getBuildingLevel(game, 'bait_shop')).toBe(0);
    expect(game.townState.placedBuildings.bait_shop).toBeUndefined();

    const cols = getDynamicBuildingColliders(game);
    expect(cols.some((c) => c.x === 16.0 && c.z === -5.0)).toBe(false);
    expect(getTownLureDiscount(game)).toBe(0);
    expect(getTownLureAttractBonus(game)).toBe(1.0);
    expect(getTownGraceBonus(game)).toBe(0);
  });

  it('validates resources, unlock gates, resource deductions, and full Lv.0 -> 3 progression', () => {
    const game = makeMockGame({
      coins: 50,
      oldWood: 2,
      player: { x: 16.0, y: 1.31, z: -5.0 },
    });

    // Insufficient resources for Lv.1 (needs 80G + 3 wood)
    expect(checkBuildingCost(game, 'bait_shop', 1).affordable).toBe(false);
    const fail1 = upgradeTownBuilding(game, 'bait_shop');
    expect(fail1.ok).toBe(false);
    expect(getBuildingLevel(game, 'bait_shop')).toBe(0);

    // Grant resources and upgrade to Lv.1 -> player inside footprint nudges safely to front apron
    game.coins = 850;
    game.oldWood = 15;
    game.materials.frontier_herbs = 2;
    game.materials.ether_salt = 1;

    const up1 = upgradeTownBuilding(game, 'bait_shop');
    expect(up1.ok).toBe(true);
    expect(up1.level).toBe(1);
    expect(game.coins).toBe(770);
    expect(game.oldWood).toBe(12);
    expect(game.player.z).toBeCloseTo(-3.44, 2);
    expect(getTownLureDiscount(game)).toBe(0.05);

    // Lv.2 requires woodBoatRepaired
    expect(checkBuildingUnlock(game, 'bait_shop', 2).unlocked).toBe(false);
    expect(upgradeTownBuilding(game, 'bait_shop').ok).toBe(false);

    game.woodBoatRepaired = true;
    expect(checkBuildingUnlock(game, 'bait_shop', 2).unlocked).toBe(true);
    const up2 = upgradeTownBuilding(game, 'bait_shop');
    expect(up2.ok).toBe(true);
    expect(up2.level).toBe(2);
    expect(game.coins).toBe(550);
    expect(game.oldWood).toBe(7);
    expect(game.materials.frontier_herbs).toBe(1);
    expect(getTownLureDiscount(game)).toBe(0.10);
    expect(getTownLureAttractBonus(game)).toBe(1.10);

    // Lv.3 requires storyStep >= 4
    expect(checkBuildingUnlock(game, 'bait_shop', 3).unlocked).toBe(false);
    expect(upgradeTownBuilding(game, 'bait_shop').ok).toBe(false);

    game.storyStep = 4;
    const up3 = upgradeTownBuilding(game, 'bait_shop');
    expect(up3.ok).toBe(true);
    expect(up3.level).toBe(3);
    expect(game.coins).toBe(70);
    expect(game.oldWood).toBe(1);
    expect(game.materials.ether_salt).toBe(0);
    expect(getTownLureDiscount(game)).toBe(0.15);
    expect(getTownLureAttractBonus(game)).toBe(1.10);
    expect(getTownGraceBonus(game)).toBe(0.10);

    // Max level guard
    expect(upgradeTownBuilding(game, 'bait_shop').ok).toBe(false);
  });

  it('expands dynamic colliders per level and updates interact prompts + save persistence', () => {
    const game = makeMockGame();

    const readBaitCollider = () =>
      getDynamicBuildingColliders(game).find((c) => c.x === 16.0 && c.z === -5.0);

    setTownBuildingLevel(game, 'bait_shop', 1);
    expect(readBaitCollider()).toMatchObject({ shape: 'box', hx: 1.48, hz: 0.84 });

    setTownBuildingLevel(game, 'bait_shop', 2);
    expect(readBaitCollider()).toMatchObject({ shape: 'box', hx: 1.74, hz: 0.96 });

    setTownBuildingLevel(game, 'bait_shop', 3);
    expect(readBaitCollider()).toMatchObject({ shape: 'box', hx: 1.92, hz: 1.08 });

    const dynPts = getDynamicTownInteractPoints(game);
    const pt = dynPts.find((p) => p.interactId === 'town_building:bait_shop')!;
    expect(pt).toBeTruthy();
    expect(pt.level).toBe(3);
    expect(pt.prompt).toContain('Nv.3 MÁX');

    const resolved = resolveInteractPrompt('town_building:bait_shop', {
      game: game as never,
      PAST_FRAGMENTS: [],
      WOOD_PLANKS_NEEDED: 4,
      HOUSE_OLD_WOOD_NEEDED: 3,
      carryCnt: 0,
      boatStageNow: 0,
      isCelestialGrotto: false,
    });
    expect(resolved).toContain('Empório Rúnico de Iscas');

    // Save -> Load roundtrip preserves level, placedBuildings entry, collider & discount
    const serialized = serializeTownState(game);
    const reloaded = makeMockGame({ townState: hydrateTownState(serialized) });
    syncAllTownCatalogBuildings(reloaded);

    expect(getBuildingLevel(reloaded, 'bait_shop')).toBe(3);
    expect(reloaded.townState.placedBuildings.bait_shop?.name).toBe('Empório Rúnico de Latão e Éter');
    expect(getTownLureDiscount(reloaded)).toBe(0.15);
    expect(
      getDynamicBuildingColliders(reloaded).find((c) => c.x === 16.0 && c.z === -5.0),
    ).toMatchObject({ shape: 'box', hx: 1.92, hz: 1.08 });
  });
});
