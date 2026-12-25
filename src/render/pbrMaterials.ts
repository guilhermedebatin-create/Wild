/**
 * Stylized PBR Material Presets: [roughness, metallic, specStrength, wetness/iridescence]
 */
export type PbrMaterialVec = readonly [number, number, number, number];

export type PbrMaterialName =
  | 'default'
  | 'metal'
  | 'brass'
  | 'crystal'
  | 'fish'
  | 'wood'
  | 'stone'
  | 'foliage'
  | 'cloth';

export const PBR_MATERIALS: Readonly<Record<PbrMaterialName, PbrMaterialVec>> = Object.freeze({
  default: [0.78, 0.0, 0.32, 0.0],
  metal: [0.24, 0.88, 0.85, 0.0],
  brass: [0.28, 0.82, 0.8, 0.0],
  crystal: [0.14, 0.15, 1.15, 0.85],
  fish: [0.22, 0.1, 0.95, 0.78],
  wood: [0.64, 0.0, 0.42, 0.25],
  stone: [0.82, 0.0, 0.24, 0.12],
  foliage: [0.88, 0.0, 0.18, 0.0],
  cloth: [0.92, 0.0, 0.14, 0.0],
});

export function resolvePbrMaterial(
  mat?: PbrMaterialName | PbrMaterialVec | number[] | null,
): PbrMaterialVec {
  if (!mat) return PBR_MATERIALS.default;
  if (typeof mat === 'string') {
    return PBR_MATERIALS[mat] || PBR_MATERIALS.default;
  }
  if (Array.isArray(mat) && mat.length >= 4) {
    return [mat[0], mat[1], mat[2], mat[3]];
  }
  return PBR_MATERIALS.default;
}
