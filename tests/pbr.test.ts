import { describe, it, expect } from 'vitest';
import { PBR_MATERIALS, resolvePbrMaterial } from '../src/render/pbrMaterials';

describe('Stylized PBR materials', () => {
  it('defines valid [roughness, metallic, specStrength, wetness] presets', () => {
    for (const [name, vec] of Object.entries(PBR_MATERIALS)) {
      expect(vec, name).toHaveLength(4);
      expect(vec[0]).toBeGreaterThanOrEqual(0.08);
      expect(vec[0]).toBeLessThanOrEqual(0.98);
      expect(vec[1]).toBeGreaterThanOrEqual(0);
      expect(vec[1]).toBeLessThanOrEqual(1);
    }
    expect(PBR_MATERIALS.metal[1]).toBeGreaterThan(0.8);
    expect(PBR_MATERIALS.fish[3]).toBeGreaterThan(0.5);
  });

  it('resolves presets by name, custom tuple, or fallback default', () => {
    expect(resolvePbrMaterial('brass')).toEqual(PBR_MATERIALS.brass);
    expect(resolvePbrMaterial([0.3, 0.5, 0.9, 0.2])).toEqual([0.3, 0.5, 0.9, 0.2]);
    expect(resolvePbrMaterial(null)).toEqual(PBR_MATERIALS.default);
  });
});
