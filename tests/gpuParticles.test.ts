import { describe, expect, it, vi } from 'vitest';
import {
  GPU_AMBIENT_COUNT,
  GPU_BURST_CAPACITY,
  GPU_PARTICLE_FLOATS,
  GPU_TOTAL_PARTICLES,
  drawGpuParticles,
  emitGpuParticleBurst,
  getGpuParticleState,
} from '../src/render/gpuParticles';
import type { GlMesh, RenderContext } from '../src/render/webglHelpers';

describe('GPU Particle System', () => {
  it('initializes ambient particles and writes ballistic bursts into the ring buffer', () => {
    const gl = {} as WebGLRenderingContext;
    const state = getGpuParticleState(gl);

    expect(state.data.length).toBe(GPU_TOTAL_PARTICLES * GPU_PARTICLE_FLOATS);
    expect(state.dirty).toBe(true);

    const emitted = emitGpuParticleBurst(gl, {
      x: 2,
      y: 0.5,
      z: -3,
      count: 10,
      time: 12.5,
      color: [1, 0.8, 0.2],
    });
    expect(emitted).toBe(10);
    expect(state.burstHead).toBe(10 % GPU_BURST_CAPACITY);

    const firstBurstBase = GPU_AMBIENT_COUNT * GPU_PARTICLE_FLOATS;
    expect(state.data[firstBurstBase + 6]).toBeCloseTo(12.5, 5);
    expect(state.data[firstBurstBase + 9]).toBe(3); // kind 3 = ballistic burst
    expect(state.data[firstBurstBase + 10]).toBeCloseTo(1, 5);
    expect(state.data[firstBurstBase + 11]).toBeCloseTo(0.8, 5);
    expect(state.data[firstBurstBase + 12]).toBeCloseTo(0.2, 5);
  });

  it('draws all GPU particles in a single drawArraysInstancedANGLE call and resets divisors', () => {
    const drawArraysInstancedANGLE = vi.fn();
    const vertexAttribDivisorANGLE = vi.fn();
    const gl = {
      ARRAY_BUFFER: 0x8892,
      DYNAMIC_DRAW: 0x88e8,
      FLOAT: 0x1406,
      TRIANGLES: 0x0004,
      useProgram: vi.fn(),
      createBuffer: vi.fn(() => ({} as WebGLBuffer)),
      bufferData: vi.fn(),
      bufferSubData: vi.fn(),
      bindBuffer: vi.fn(),
      enableVertexAttribArray: vi.fn(),
      disableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      uniformMatrix4fv: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      uniform4f: vi.fn(),
    } as unknown as WebGLRenderingContext;

    const mainProg = { id: 'main' } as unknown as WebGLProgram;
    const gpuParticleProg = { id: 'gpuP' } as unknown as WebGLProgram;

    const ctx = {
      gl,
      mainProg,
      waterProg: null,
      gpuParticleProg,
      loc: { uModel: 0, uAlpha: 1, uWaveAmp: 2, uUvOffset: 3, uTintColor: 4, uTex: 5, aPos: 0, aNormal: 1, aUv: 2, aEmissive: 3 },
      waterLoc: null,
      gpuParticleLoc: {
        uModel: 0,
        uAlpha: 1,
        uWaveAmp: 2,
        uUvOffset: 3,
        uTintColor: 4,
        uTex: 5,
        uGpuPWeather: 6,
        aPos: 0,
        aNormal: 1,
        aUv: 2,
        aEmissive: 3,
        aPOrigin: 4,
        aPVel: 5,
        aPMeta: 6,
        aPColor: 7,
      },
      instExt: {
        drawArraysInstancedANGLE,
        vertexAttribDivisorANGLE,
      } as unknown as ANGLE_instanced_arrays,
    } as unknown as RenderContext;

    const quad: GlMesh = {
      vboPos: {} as WebGLBuffer,
      vboNorm: {} as WebGLBuffer,
      vboUv: {} as WebGLBuffer,
      vboEm: {} as WebGLBuffer,
      count: 6,
    };

    const ok = drawGpuParticles(ctx, quad, {
      viewMat: new Float32Array(16),
      projMat: new Float32Array(16),
      camPos: [0, 3, 10],
      time: 5.0,
      windParams: [0.5, -0.8, 0.5],
      planetCurve: 0.00825,
      curveCenter: [0, 0],
      ps1Snap: 0,
      dither: 0,
      fogColor: [0.7, 0.75, 0.8],
      fogStart: 22,
      fogEnd: 82,
      rainAlpha: 0.0,
      moteAlpha: 0.65,
      fireflyAlpha: 0.0,
      pathDustAlpha: 0.42,
    });

    expect(ok).toBe(true);
    expect(gl.uniform4f).toHaveBeenCalledWith(6, 0.0, 0.65, 0.0, 0.42);
    expect(drawArraysInstancedANGLE).toHaveBeenCalledTimes(1);
    expect(drawArraysInstancedANGLE).toHaveBeenCalledWith(gl.TRIANGLES, 0, 6, GPU_TOTAL_PARTICLES);
    expect(vertexAttribDivisorANGLE).toHaveBeenCalledWith(4, 1);
    expect(vertexAttribDivisorANGLE).toHaveBeenCalledWith(4, 0);
  });
});
