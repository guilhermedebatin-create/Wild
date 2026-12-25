export interface GerstnerWaveDef {
  dirX: number;
  dirZ: number;
  steepness: number;
  wavelength: number;
  speedMul: number;
}

export const GERSTNER_WAVES: readonly GerstnerWaveDef[] = [
  { dirX: 0.82, dirZ: 0.57, steepness: 0.16, wavelength: 5.4, speedMul: 1.05 },
  { dirX: -0.60, dirZ: 0.80, steepness: 0.13, wavelength: 3.6, speedMul: 1.25 },
  { dirX: 0.35, dirZ: -0.94, steepness: 0.10, wavelength: 2.3, speedMul: 1.45 },
  { dirX: -0.91, dirZ: -0.41, steepness: 0.08, wavelength: 1.5, speedMul: 1.70 },
];

export interface GerstnerSample {
  dx: number;
  dy: number;
  dz: number;
}

/**
 * Computes 4-wave trochoidal Gerstner displacement matching the GLSL water vertex shader.
 */
export function sampleGerstnerWave(
  x: number,
  z: number,
  time: number,
  windStrength = 0.4,
  isPs1 = false,
): GerstnerSample {
  const windAmp = (0.55 + Math.max(0, Math.min(2.0, windStrength)) * 0.65) * (isPs1 ? 0.42 : 1.0);
  let dx = 0;
  let dy = 0;
  let dz = 0;

  for (let i = 0; i < GERSTNER_WAVES.length; i++) {
    const w = GERSTNER_WAVES[i];
    const k = (Math.PI * 2) / w.wavelength;
    const c = Math.sqrt(9.8 / k) * w.speedMul;
    const f = k * (w.dirX * x + w.dirZ * z - c * time * 0.55);
    const a = (w.steepness / k) * 0.28 * windAmp;
    const cosF = Math.cos(f);
    const sinF = Math.sin(f);
    dx += w.dirX * (a * cosF);
    dy += a * sinF;
    dz += w.dirZ * (a * cosF);
  }

  return { dx, dy, dz };
}
