import { describe, expect, it, vi } from 'vitest';
import { FLOATS_PER_INSTANCE, drawInstancedBatch, packInstanceBuffer } from '../src/render/instancedRenderer';
import type { GlMesh, RenderContext } from '../src/render/webglHelpers';

function makeMockMesh(): GlMesh {
  return {
    vboPos: {} as WebGLBuffer,
    vboNorm: {} as WebGLBuffer,
    vboUv: {} as WebGLBuffer,
    vboEm: {} as WebGLBuffer,
    count: 36,
  };
}

describe('GPU Instancing (instancedRenderer)', () => {
  it('packs 4x4 matrices and RGB tints tightly with default white tint', () => {
    const id = [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      3, 4, 5, 1,
    ];
    const buf = packInstanceBuffer([
      { mat: id },
      { mat: id, tint: [0.25, 0.5, 0.75] },
    ]);

    expect(buf.length).toBeGreaterThanOrEqual(2 * FLOATS_PER_INSTANCE);
    // Instance 0: translation (3,4,5), default tint (1,1,1)
    expect(buf[12]).toBe(3);
    expect(buf[13]).toBe(4);
    expect(buf[14]).toBe(5);
    expect(buf[16]).toBe(1);
    expect(buf[17]).toBe(1);
    expect(buf[18]).toBe(1);
    // Instance 1: custom tint (0.25, 0.5, 0.75)
    expect(buf[FLOATS_PER_INSTANCE + 16]).toBeCloseTo(0.25, 5);
    expect(buf[FLOATS_PER_INSTANCE + 17]).toBeCloseTo(0.5, 5);
    expect(buf[FLOATS_PER_INSTANCE + 18]).toBeCloseTo(0.75, 5);
  });

  it('draws all instances in a single drawArraysInstancedANGLE call when supported', () => {
    const drawArraysInstancedANGLE = vi.fn();
    const vertexAttribDivisorANGLE = vi.fn();
    const drawArrays = vi.fn();

    const gl = {
      TEXTURE0: 0x84c0,
      TEXTURE_2D: 0x0de1,
      ARRAY_BUFFER: 0x8892,
      DYNAMIC_DRAW: 0x88e8,
      FLOAT: 0x1406,
      TRIANGLES: 0x0004,
      useProgram: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      uniform4f: vi.fn(),
      uniform1i: vi.fn(),
      activeTexture: vi.fn(),
      bindTexture: vi.fn(),
      bindBuffer: vi.fn(),
      enableVertexAttribArray: vi.fn(),
      disableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      vertexAttrib1f: vi.fn(),
      vertexAttrib3f: vi.fn(),
      createBuffer: vi.fn(() => ({} as WebGLBuffer)),
      bufferData: vi.fn(),
      bufferSubData: vi.fn(),
      drawArrays,
    } as unknown as WebGLRenderingContext;

    const ctx = {
      gl,
      mainProg: {} as WebGLProgram,
      waterProg: null,
      instProg: {} as WebGLProgram,
      loc: { uModel: 0, uAlpha: 1, uWaveAmp: 2, uUvOffset: 3, uTintColor: 4, uTex: 5, aPos: 0, aNormal: 1, aUv: 2, aEmissive: 3 },
      waterLoc: null,
      instLoc: {
        uModel: null,
        uAlpha: 1,
        uWaveAmp: 2,
        uUvOffset: 3,
        uTintColor: 4,
        uTex: 5,
        aPos: 0,
        aNormal: 1,
        aUv: 2,
        aEmissive: 3,
        aInstCol0: 4,
        aInstCol1: 5,
        aInstCol2: 6,
        aInstCol3: 7,
        aInstTint: 8,
      },
      instExt: {
        drawArraysInstancedANGLE,
        vertexAttribDivisorANGLE,
      } as unknown as ANGLE_instanced_arrays,
    } as unknown as RenderContext;

    const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const calls = drawInstancedBatch(
      ctx,
      'testBatch',
      makeMockMesh(),
      {} as WebGLTexture,
      [{ mat: id }, { mat: id }, { mat: id }],
      { pbr: 'stone' },
    );

    expect(calls).toBe(1);
    expect(drawArraysInstancedANGLE).toHaveBeenCalledTimes(1);
    expect(drawArraysInstancedANGLE).toHaveBeenCalledWith(gl.TRIANGLES, 0, 36, 3);
    // Divisors set to 1 before draw, reset to 0 after draw
    expect(vertexAttribDivisorANGLE).toHaveBeenCalledWith(4, 1);
    expect(vertexAttribDivisorANGLE).toHaveBeenCalledWith(4, 0);
    expect(drawArrays).not.toHaveBeenCalled();
  });

  it('falls back to standard drawMesh calls when ANGLE_instanced_arrays is unavailable', () => {
    const drawArrays = vi.fn();
    const gl = {
      TEXTURE0: 0x84c0,
      TEXTURE_2D: 0x0de1,
      ARRAY_BUFFER: 0x8892,
      FLOAT: 0x1406,
      TRIANGLES: 0x0004,
      useProgram: vi.fn(),
      uniformMatrix4fv: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      uniform1i: vi.fn(),
      activeTexture: vi.fn(),
      bindTexture: vi.fn(),
      bindBuffer: vi.fn(),
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      drawArrays,
    } as unknown as WebGLRenderingContext;

    const ctx = {
      gl,
      mainProg: {} as WebGLProgram,
      waterProg: null,
      instProg: null,
      loc: { uModel: 0, uAlpha: 1, uWaveAmp: 2, uUvOffset: 3, uTintColor: 4, uTex: 5, aPos: 0, aNormal: 1, aUv: 2, aEmissive: 3 },
      waterLoc: null,
      instLoc: null,
      instExt: null,
    } as unknown as RenderContext;

    const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const calls = drawInstancedBatch(
      ctx,
      'fallbackBatch',
      makeMockMesh(),
      {} as WebGLTexture,
      [{ mat: id }, { mat: id }],
    );

    expect(calls).toBe(2);
    expect(drawArrays).toHaveBeenCalledTimes(2);
  });
});
