import { describe, expect, it } from 'vitest';
import {
  SURFACE_MODE_ID,
  resolveSurfaceMode,
  sampleAtmosphericScattering,
} from '../src/render/surfaceEffects';

describe('Fase C Surface Effects & Atmospheric Scattering', () => {
  it('resolves named and numeric surface modes cleanly', () => {
    expect(resolveSurfaceMode('terrain_splat')).toBe(SURFACE_MODE_ID.terrain_splat);
    expect(resolveSurfaceMode('peeling_paint')).toBe(2);
    expect(resolveSurfaceMode('interior_mapping')).toBe(3);
    expect(resolveSurfaceMode('displacement')).toBe(4);
    expect(resolveSurfaceMode('sky_scattering')).toBe(5);
    expect(resolveSurfaceMode('horizon_layer')).toBe(6);
    expect(resolveSurfaceMode('horizon_layer')).toBe(SURFACE_MODE_ID.horizon_layer);
    expect(resolveSurfaceMode(null)).toBe(0);
  });

  it('produces warmer horizon scattering at twilight and stronger forward Mie halo near the sun', () => {
    const zenith = sampleAtmosphericScattering(0.95, 0.0, 0.6);
    const horizon = sampleAtmosphericScattering(0.08, 0.0, 0.12);
    const towardSun = sampleAtmosphericScattering(0.35, 0.96, 0.45);
    const awaySun = sampleAtmosphericScattering(0.35, -0.8, 0.45);

    // Zenith day sky is bluer than red
    expect(zenith[2]).toBeGreaterThan(zenith[0]);
    // Horizon twilight has warm red/amber boost
    expect(horizon[0]).toBeGreaterThan(zenith[0]);
    // Looking toward sun produces brighter Mie halo than looking away
    expect(towardSun[0] + towardSun[1]).toBeGreaterThan(awaySun[0] + awaySun[1]);
  });
});
