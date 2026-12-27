import { describe, expect, it } from 'vitest';
// @ts-expect-error vitest runs under Node without @types/node in tsconfig
import fs from 'node:fs';
// @ts-expect-error vitest runs under Node without @types/node in tsconfig
import path from 'node:path';
import { parseGlbGeometry } from '../src/render/glbLoader';

const cwd = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();
const MODELS_DIR = path.resolve(cwd, 'public/assets/models');

function readModel(file: string): Uint8Array {
  return new Uint8Array(fs.readFileSync(path.join(MODELS_DIR, file)));
}

describe('glbLoader', () => {
  it('parses Rock_1.glb upright with unit normals, base y=0, centered XZ, and neutral gray_rock colors', () => {
    const geom = parseGlbGeometry(readModel('Rock_1.glb'), {
      paletteMap: 'gray_rock',
      targetHeight: 1.0,
      windStrength: 0,
    });
    expect(geom.count).toBeGreaterThan(0);
    expect(geom.count % 3).toBe(0);
    expect(Math.abs(geom.bounds.minY)).toBeLessThan(1e-4);
    expect(Math.abs(geom.bounds.maxY - 1.0)).toBeLessThan(1e-4);
    expect(Math.abs((geom.bounds.minX + geom.bounds.maxX) * 0.5)).toBeLessThan(1e-4);
    expect(Math.abs((geom.bounds.minZ + geom.bounds.maxZ) * 0.5)).toBeLessThan(1e-4);

    for (let i = 0; i < geom.count; i++) {
      const nLen = Math.hypot(geom.norm[i * 3], geom.norm[i * 3 + 1], geom.norm[i * 3 + 2]);
      expect(Math.abs(nLen - 1)).toBeLessThan(1e-3);
      const r = geom.color[i * 3];
      const g = geom.color[i * 3 + 1];
      const b = geom.color[i * 3 + 2];
      const span = Math.max(r, g, b) - Math.min(r, g, b);
      expect(span).toBeLessThan(0.08);
      expect(r).toBeGreaterThan(0.55);
      expect(r).toBeLessThan(0.95);
      expect(geom.wind[i]).toBe(0);
    }
  });

  it('bakes Quaternius Z-up rotation on Cactus_1.glb and computes height-based wind weights', () => {
    const geom = parseGlbGeometry(readModel('Cactus_1.glb'), {
      paletteMap: 'cactus',
      targetHeight: 1.8,
      windStrength: 0.35,
      windExp: 1.6,
    });
    expect(geom.count).toBeGreaterThan(0);
    expect(Math.abs(geom.bounds.minY)).toBeLessThan(1e-4);
    expect(Math.abs(geom.bounds.maxY - 1.8)).toBeLessThan(1e-4);

    let sawBaseZero = false;
    let sawTopWind = false;
    for (let i = 0; i < geom.count; i++) {
      const y = geom.pos[i * 3 + 1];
      if (y < 0.01) {
        expect(geom.wind[i]).toBeLessThan(1e-4);
        sawBaseZero = true;
      }
      if (y > 1.7) {
        expect(geom.wind[i]).toBeGreaterThan(0.1);
        sawTopWind = true;
      }
    }
    expect(sawBaseZero).toBe(true);
    expect(sawTopWind).toBe(true);
  });

  it('preserves bright flower accents on CactusFlowers_5.glb and handles Bush_1 & Plant_1', () => {
    const cf = parseGlbGeometry(readModel('CactusFlowers_5.glb'), {
      paletteMap: 'cactus',
      targetHeight: 1.35,
      windStrength: 0.28,
    });
    let sawFlower = false;
    for (let i = 0; i < cf.count; i++) {
      const r = cf.color[i * 3];
      const g = cf.color[i * 3 + 1];
      if (r > g * 1.15) sawFlower = true;
    }
    expect(sawFlower).toBe(true);

    const bush = parseGlbGeometry(readModel('Bush_1.glb'), { paletteMap: 'dry_bush', targetHeight: 0.9, windStrength: 0.5 });
    const plant = parseGlbGeometry(readModel('Plant_1.glb'), { paletteMap: 'xerophyte', targetHeight: 0.75, windStrength: 0.6 });
    expect(bush.count).toBeGreaterThan(0);
    expect(plant.count).toBeGreaterThan(0);
  });
});
