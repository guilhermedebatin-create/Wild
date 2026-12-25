export type WaterBiomeMode = 'canyon' | 'sunken_bell' | 'celestial_grotto';

/**
 * Spectral absorption coefficients (sigma_R, sigma_G, sigma_B) per meter.
 * Red wavelengths attenuate fastest, green intermediate, blue penetrates deepest.
 */
export const WATER_ABSORPTION_SIGMA: Record<WaterBiomeMode, readonly [number, number, number]> = {
  canyon: [1.18, 0.48, 0.28],
  sunken_bell: [1.25, 0.42, 0.20],
  celestial_grotto: [1.45, 0.58, 0.18],
};

/**
 * Computes optical path length through water given vertical depth and view vector Y component.
 */
export function computeOpticalDepth(verticalDepth: number, viewDirY: number, minCos = 0.24): number {
  const d = Math.max(0, verticalDepth);
  const cosTheta = Math.max(Math.abs(viewDirY), minCos);
  return d / cosTheta;
}

/**
 * Computes Beer-Lambert RGB transmittance: T = exp(-sigma * opticalDepth).
 */
export function computeBeerLambertTransmittance(
  opticalDepth: number,
  sigma: readonly [number, number, number] = WATER_ABSORPTION_SIGMA.canyon,
  densityScale = 0.55,
): [number, number, number] {
  const k = Math.max(0, opticalDepth) * densityScale;
  return [
    Math.exp(-sigma[0] * k),
    Math.exp(-sigma[1] * k),
    Math.exp(-sigma[2] * k),
  ];
}
