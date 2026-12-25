import { describe, expect, it, vi } from 'vitest';
import { drawRaymarchedClouds, resolveCloudParams } from '../src/render/cloudRenderer';
import type { GlMesh, RenderContext } from '../src/render/webglHelpers';

describe('Raymarched Volumetric Clouds', () => {
  it('increases coverage and density during rain and softens at night', () => {
    const clearDay = resolveCloudParams('CLEAR', 0.4, 'DAY');
    const rainDay = resolveCloudParams('RAIN', 0.9, 'DAY');
    const clearNight = resolveCloudParams('CLEAR', 0.2, 'NIGHT');

    expect(rainDay.coverage).toBeGreaterThan(clearDay.coverage);
    expect(rainDay.density).toBeGreaterThan(clearDay.density);
    expect(rainDay.windSpeed).toBeGreaterThan(clearDay.windSpeed);
    expect(clearNight.nightK).toBe(1);
    expect(clearDay.nightK).toBe(0);
    expect(clearNight.alpha).toBeLessThan(clearDay.alpha);
  });

  it('draws skyDome with cloudProg and restores mainProg', () => {
    const useProgram = vi.fn();
    const drawArrays = vi.fn();
    const uniform4f = vi.fn();
    const gl = {
      ARRAY_BUFFER: 0x8892,
      FLOAT: 0x1406,
      TRIANGLES: 0x0004,
      useProgram,
      uniformMatrix4fv: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      uniform4f,
      bindBuffer: vi.fn(),
      enableVertexAttribArray: vi.fn(),
      disableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      vertexAttrib1f: vi.fn(),
      vertexAttrib3f: vi.fn(),
      drawArrays,
    } as unknown as WebGLRenderingContext;

    const mainProg = { id: 'main' } as unknown as WebGLProgram;
    const cloudProg = { id: 'cloud' } as unknown as WebGLProgram;
    const ctx = {
      gl,
      mainProg,
      waterProg: null,
      cloudProg,
      loc: { uModel: 0, uAlpha: 1, uWaveAmp: 2, uUvOffset: 3, uTintColor: 4, uTex: 5, aPos: 0, aNormal: 1, aUv: 2, aEmissive: 3 },
      waterLoc: null,
      cloudLoc: {
        uModel: 0,
        uAlpha: 1,
        uWaveAmp: 2,
        uUvOffset: 3,
        uTintColor: 4,
        uTex: 5,
        uCloudParams: 6,
        aPos: 0,
        aNormal: 1,
        aUv: 2,
        aEmissive: 3,
      },
    } as unknown as RenderContext;

    const skyDome: GlMesh = {
      vboPos: {} as WebGLBuffer,
      vboNorm: {} as WebGLBuffer,
      vboUv: {} as WebGLBuffer,
      vboEm: {} as WebGLBuffer,
      count: 192,
    };

    const ok = drawRaymarchedClouds(ctx, skyDome, new Float32Array(16), {
      viewMat: new Float32Array(16),
      projMat: new Float32Array(16),
      camPos: [0, 3, 10],
      time: 12.5,
      ps1Snap: 0,
      dither: 0,
      watercolor: 1,
      windParams: [0.5, -0.8, 0.5],
      sunDir: [0.4, 0.7, -0.5],
      sunColor: [1, 0.95, 0.85],
      ambientColor: [0.5, 0.55, 0.65],
      skyBounceColor: [0.6, 0.75, 0.9],
      fogColor: [0.7, 0.75, 0.8],
      cloudTint: [1, 0.98, 0.92],
      weatherType: 'CLEAR',
      phase: 'DAY',
    });

    expect(ok).toBe(true);
    expect(useProgram).toHaveBeenNthCalledWith(1, cloudProg);
    expect(uniform4f).toHaveBeenCalledWith(6, 0.5, 0.92, 0.65 + 0.5 * 1.45, 0);
    expect(drawArrays).toHaveBeenCalledWith(gl.TRIANGLES, 0, 192);
    expect(useProgram).toHaveBeenLastCalledWith(mainProg);
  });
});
