import { describe, expect, it, vi } from 'vitest';
import {
  ensurePostPipeline,
  isWorldPointInFront,
  projectWorldToScreen,
  runBloomAndGodRaysPass,
} from '../src/render/postPipeline';
import type { RenderContext } from '../src/render/webglHelpers';

describe('Post-Processing & FBO Pipeline', () => {
  it('projects 3D world coordinates to normalized [0..1] screen UVs', () => {
    const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    expect(projectWorldToScreen([0, 0, 0], id)).toEqual([0.5, 0.5]);
    expect(projectWorldToScreen([1, -1, 0], id)).toEqual([1, 0]);
    const persp = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -1, 0];
    expect(isWorldPointInFront([0, 0, -5], persp)).toBe(true);
    expect(isWorldPointInFront([0, 0, 5], persp)).toBe(false);
  });

  it('creates all 5 FBO targets and executes bright+godrays, blur H/V, and composite passes', () => {
    const drawArrays = vi.fn();
    const bindFramebuffer = vi.fn();
    const useProgram = vi.fn();
    const gl = {
      TEXTURE_2D: 0x0de1,
      TEXTURE0: 0x84c0,
      TEXTURE1: 0x84c1,
      FRAMEBUFFER: 0x8d40,
      RENDERBUFFER: 0x8d41,
      COLOR_ATTACHMENT0: 0x8ce0,
      DEPTH_ATTACHMENT: 0x8d00,
      DEPTH_COMPONENT16: 0x81a5,
      RGBA: 0x1908,
      UNSIGNED_BYTE: 0x1401,
      LINEAR: 0x2601,
      CLAMP_TO_EDGE: 0x812f,
      ARRAY_BUFFER: 0x8892,
      STATIC_DRAW: 0x88e4,
      FLOAT: 0x1406,
      TRIANGLES: 0x0004,
      DEPTH_TEST: 0x0b71,
      BLEND: 0x0be2,
      createFramebuffer: vi.fn(() => ({} as WebGLFramebuffer)),
      createTexture: vi.fn(() => ({} as WebGLTexture)),
      createRenderbuffer: vi.fn(() => ({} as WebGLRenderbuffer)),
      createBuffer: vi.fn(() => ({} as WebGLBuffer)),
      bindTexture: vi.fn(),
      texParameteri: vi.fn(),
      texImage2D: vi.fn(),
      bindFramebuffer,
      framebufferTexture2D: vi.fn(),
      bindRenderbuffer: vi.fn(),
      renderbufferStorage: vi.fn(),
      framebufferRenderbuffer: vi.fn(),
      bindBuffer: vi.fn(),
      bufferData: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      depthMask: vi.fn(),
      viewport: vi.fn(),
      useProgram,
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      activeTexture: vi.fn(),
      uniform1i: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      uniform4f: vi.fn(),
      drawArrays,
    } as unknown as WebGLRenderingContext;

    const pipe = ensurePostPipeline(gl, 800, 450);
    expect(pipe).not.toBeNull();
    expect(pipe?.shadowFbo.width).toBe(1024);
    expect(pipe?.shadowFbo.height).toBe(1024);
    expect(pipe?.reflFbo.width).toBe(400);
    expect(pipe?.bloomFboA.height).toBe(225);

    const ctx = {
      gl,
      mainProg: { id: 'main' } as unknown as WebGLProgram,
      waterProg: null,
      brightProg: { id: 'bright' } as unknown as WebGLProgram,
      blurProg: { id: 'blur' } as unknown as WebGLProgram,
      compositeProg: { id: 'comp' } as unknown as WebGLProgram,
      loc: { uModel: 0, uAlpha: 1, uWaveAmp: 2, uUvOffset: 3, uTintColor: 4, uTex: 5, aPos: 0, aNormal: 1, aUv: 2, aEmissive: 3 },
      waterLoc: null,
      brightLoc: { aPos: 0, uSceneTex: 1, uPostParams: 2, uSunScreenPos: 3, uWfScreenPos: 4, uSunColor: 5 },
      blurLoc: { aPos: 0, uTex: 1, uBlurDir: 2 },
      compositeLoc: { aPos: 0, uSceneTex: 1, uBloomTex: 2, uBloomStrength: 3 },
    } as unknown as RenderContext;

    const ok = runBloomAndGodRaysPass(ctx, pipe!, {
      sunScreenPos: [0.65, 0.78],
      wfScreenPos: [0.42, 0.62],
      sunColor: [1, 0.9, 0.75],
      threshold: 0.68,
      godRayStrength: 0.42,
      wfShaftStrength: 0.25,
      bloomStrength: 0.55,
      nightK: 0,
    });

    expect(ok).toBe(true);
    expect(drawArrays).toHaveBeenCalledTimes(4); // Bright+GodRays, BlurH, BlurV, Composite
    expect(bindFramebuffer).toHaveBeenLastCalledWith(gl.FRAMEBUFFER, null);
    expect(useProgram).toHaveBeenLastCalledWith(ctx.mainProg);
  });
});
