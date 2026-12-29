// @ts-expect-error Vitest runs under Node without @types/node in tsconfig.
import { readFileSync } from 'node:fs';
// @ts-expect-error Vitest runs under Node without @types/node in tsconfig.
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { TOWN_BUILDING_CATALOG } from '../src/world/townCatalog';

type Point = [number, number, number, ...number[]];
type CanyonData = {
  CANYON_CAMP_TREES: Point[];
  CANYON_CAMP_CACTI: Point[];
  OLD_WOOD_SPOTS: Point[];
  TREE_BRANCH_SPOTS: Point[];
  HOUSE_LOT: { minX: number; maxX: number; minZ: number; maxZ: number };
};

const context = { window: { WildApp: {} as { Data: CanyonData } } };
runInNewContext(readFileSync(new URL('../prototype/data.js', import.meta.url), 'utf8'), context);
const data = context.window.WildApp.Data;

describe('Canyon camp placement', () => {
  it('keeps vegetation and collectible resources outside the fully upgraded shop and house lot', () => {
    const shop = TOWN_BUILDING_CATALOG.bait_shop;
    const { width, depth } = shop.levels[shop.maxLevel].dimensions;
    const shopBounds = {
      minX: shop.position.x - width / 2, maxX: shop.position.x + width / 2,
      minZ: shop.position.z - depth / 2, maxZ: shop.position.z + depth / 2,
    };
    const points = [
      ...data.CANYON_CAMP_TREES, ...data.CANYON_CAMP_CACTI,
      ...data.OLD_WOOD_SPOTS, ...data.TREE_BRANCH_SPOTS,
    ];
    for (const [x, , z] of points) {
      for (const bounds of [shopBounds, data.HOUSE_LOT]) {
        const inside = x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;
        expect(inside, `Unexpected object at (${x}, ${z})`).toBe(false);
      }
    }
  });
});
