export type SurfaceModeName =
  | 'standard'
  | 'terrain_splat'
  | 'peeling_paint'
  | 'interior_mapping'
  | 'displacement'
  | 'sky_scattering'
  | 'horizon_layer';

export const SURFACE_MODE_ID: Record<SurfaceModeName, number> = {
  standard: 0,
  terrain_splat: 1,
  peeling_paint: 2,
  interior_mapping: 3,
  displacement: 4,
  sky_scattering: 5,
  horizon_layer: 6,
};

export function resolveSurfaceMode(mode?: SurfaceModeName | number | null): number {
  if (typeof mode === 'number') return mode;
  if (mode && mode in SURFACE_MODE_ID) return SURFACE_MODE_ID[mode];
  return 0;
}

/**
 * Computes Rayleigh + Mie atmospheric scattering RGB sample for unit tests and CPU sky sync.
 */
export function sampleAtmosphericScattering(
  viewDirY: number,
  cosSun: number,
  sunDirY: number,
): [number, number, number] {
  const mu = Math.max(0.04, viewDirY);
  const airMass = 1.0 / (mu + 0.14);
  const dayFactor = Math.max(0, Math.min(1, (sunDirY + 0.12) / 0.65));
  const twilight = Math.max(0, 1 - Math.abs(sunDirY - 0.12) * 3.2);

  // Rayleigh wavelength scattering (blue penetrates sky, warm amber at horizon/twilight)
  const rayR = Math.min(1, 0.22 * airMass * (0.35 + twilight * 1.45) * dayFactor + 0.04);
  const rayG = Math.min(1, 0.34 * airMass * (0.45 + twilight * 0.65) * dayFactor + 0.05);
  const rayB = Math.min(1, 0.56 * Math.pow(airMass, 0.65) * (0.75 - twilight * 0.30) * dayFactor + 0.08);

  // Mie forward sun halo
  const g = 0.72;
  const mie = ((1 - g * g) / Math.pow(Math.max(0.08, 1 + g * g - 2 * g * cosSun), 1.5)) * 0.09 * dayFactor;

  return [
    Math.min(1, rayR + mie * 1.15),
    Math.min(1, rayG + mie * 0.92),
    Math.min(1, rayB + mie * 0.68),
  ];
}
