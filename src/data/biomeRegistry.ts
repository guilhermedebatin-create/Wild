import type { BiomeId } from '../types';

export interface FloaterPreset {
  id: string;
  x: number;
  z: number;
  kind: 'driftwood' | 'plank';
  mass: number;
  rot: number;
}

export interface BiomeDef {
  id: BiomeId;
  shortName: string;
  hudIcon: string;
  alwaysBoat: boolean;
  hiddenRoutes: Record<string, Array<[number, number]>>;
  floaterPresets: FloaterPreset[];
}

export const BIOME_REGISTRY: Record<string, BiomeDef> = {
  canyon: {
    id: 'canyon',
    shortName: '1.0 Cânion',
    hudIcon: '⛵',
    alwaysBoat: false,
    hiddenRoutes: {
      ruins_abyss: [[-14.6, -2.5], [-12.2, 0.4], [-14.2, 3.8], [-15.2, 0.8]],
      golem_pool: [[-5.8, -8.2], [-9.4, -7.8], [-10.4, -5.6], [-6.8, -6.2]],
      south_cove: [[-4.8, 6.2], [-7.6, 7.6], [-10.2, 6.8], [-6.4, 5.2]],
    },
    floaterPresets: [
      { id: 'c_wf_log', x: -4.4, z: -6.9, kind: 'driftwood', mass: 0.9, rot: 0.45 },
      { id: 'c_cove_plank', x: -6.8, z: 6.1, kind: 'plank', mass: 1.15, rot: 1.85 },
      { id: 'c_ruin_log', x: -12.0, z: -1.6, kind: 'driftwood', mass: 1.0, rot: -0.75 },
    ],
  },
  sunken_bell: {
    id: 'sunken_bell',
    shortName: '1.1 Santuário',
    hudIcon: '⛵',
    alwaysBoat: true,
    hiddenRoutes: {
      colonnade: [[-19.8, -11.5], [-16.5, -6.0], [-19.4, 1.5], [-15.8, 4.8]],
      arch_under: [[2.2, -13.8], [6.8, -14.8], [9.5, -11.2], [4.5, -9.4]],
      bell_trench: [[-12.8, -12.5], [-6.2, -12.2], [-5.8, -5.2], [-12.6, -5.4]],
    },
    floaterPresets: [
      { id: 's_isle_log', x: 3.8, z: 6.4, kind: 'driftwood', mass: 1.0, rot: 0.65 },
      { id: 's_arch_plank', x: -4.2, z: -13.4, kind: 'plank', mass: 1.2, rot: 2.15 },
      { id: 's_col_log', x: -14.6, z: 4.6, kind: 'driftwood', mass: 0.95, rot: -1.15 },
    ],
  },
  celestial_grotto: {
    id: 'celestial_grotto',
    shortName: '2.0 Gruta',
    hudIcon: '💎',
    alwaysBoat: true,
    hiddenRoutes: {
      reactor_edge: [[3.5, -11.8], [9.8, -11.5], [10.6, -4.5], [4.2, -4.2]],
      whirl_rim: [[-15.2, -11.5], [-8.2, -11.8], [-7.4, -4.5], [-14.8, -4.2]],
      crystal_nook: [[9.8, -4.8], [14.2, 0.8], [13.4, 6.8], [9.6, 4.2]],
    },
    floaterPresets: [
      { id: 'g_south_log', x: 2.4, z: 5.4, kind: 'driftwood', mass: 1.0, rot: 0.35 },
      { id: 'g_fac_plank', x: 1.2, z: -3.2, kind: 'plank', mass: 1.15, rot: 1.4 },
      { id: 'g_whirl_log', x: -6.4, z: 6.8, kind: 'driftwood', mass: 0.9, rot: -0.85 },
    ],
  },
  octopus_arena: {
    id: 'octopus_arena',
    shortName: 'Oráculo',
    hudIcon: '🐙',
    alwaysBoat: true,
    hiddenRoutes: {},
    floaterPresets: [],
  },
};

export function getBiomeDef(biomeId: string): BiomeDef {
  return BIOME_REGISTRY[biomeId] || BIOME_REGISTRY.canyon;
}

export function isBoatNavigationBiome(biomeId: string, canyonBoatMode: boolean): boolean {
  const def = getBiomeDef(biomeId);
  return def.alwaysBoat || Boolean(canyonBoatMode);
}
