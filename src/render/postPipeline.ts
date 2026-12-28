import type { GlMesh, RenderContext } from './webglHelpers';

export interface FboTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  depthRb: WebGLRenderbuffer | null;
  width: number;
  height: number;
  complete: boolean;
}

export interface PostPipelineState {
  sceneFbo: FboTarget;
  reflFbo: FboTarget;
  shadowFbo: FboTarget;
  bloomFboA: FboTarget;
  bloomFboB: FboTarget;
  quadVbo: WebGLBuffer;
  width: number;
  height: number;
}

export interface BloomGodRayOptions {
  sunScreenPos: [number, number];
  wfScreenPos: [number, number];
  sunColor: [number, number, number];
  threshold: number;
  godRayStrength: number;
  wfShaftStrength: number;
  bloomStrength: number;
  nightK: number;
}

const _pipelineMap = new WeakMap<WebGLRenderingContext, PostPipelineState>();

export function createFboTarget(
  gl: WebGLRenderingContext,
  width: number,
  height: number,
  withDepth: boolean,
): FboTarget | null {
  const fbo = gl.createFramebuffer();
  const tex = gl.createTexture();
  if (!fbo || !tex) return null;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

  let depthRb: WebGLRenderbuffer | null = null;
  if (withDepth) {
    depthRb = gl.createRenderbuffer();
    if (depthRb) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
    }
  }

  let complete = true;
  if (typeof gl.checkFramebufferStatus === 'function') {
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    complete = status === gl.FRAMEBUFFER_COMPLETE;
    if (!complete) {
      console.warn('[PostPipeline] Incomplete FBO:', status, width, height, withDepth);
    }
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  if (!complete) {
    if (typeof gl.deleteFramebuffer === 'function') gl.deleteFramebuffer(fbo);
    if (typeof gl.deleteTexture === 'function') gl.deleteTexture(tex);
    if (depthRb && typeof gl.deleteRenderbuffer === 'function') gl.deleteRenderbuffer(depthRb);
    return null;
  }
  return { fbo, tex, depthRb, width, height, complete };
}

export function ensurePostPipeline(
  gl: WebGLRenderingContext,
  width: number,
  height: number,
): PostPipelineState | null {
  const w = Math.max(64, Math.floor(width));
  const h = Math.max(64, Math.floor(height));
  const existing = _pipelineMap.get(gl);
  if (existing && existing.width === w && existing.height === h) {
    return existing;
  }

  const halfW = Math.max(32, Math.floor(w / 2));
  const halfH = Math.max(32, Math.floor(h / 2));

  const sceneFbo = createFboTarget(gl, w, h, true);
  const reflFbo = createFboTarget(gl, halfW, halfH, true);
  const shadowFbo = createFboTarget(gl, 1024, 1024, true);
  const bloomFboA = createFboTarget(gl, halfW, halfH, false);
  const bloomFboB = createFboTarget(gl, halfW, halfH, false);
  const quadVbo = existing?.quadVbo ?? gl.createBuffer();

  if (!sceneFbo || !reflFbo || !shadowFbo || !bloomFboA || !bloomFboB || !quadVbo) {
    return null;
  }

  if (!existing) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
  }

  const state: PostPipelineState = {
    sceneFbo,
    reflFbo,
    shadowFbo,
    bloomFboA,
    bloomFboB,
    quadVbo,
    width: w,
    height: h,
  };
  _pipelineMap.set(gl, state);
  return state;
}

/**
 * Returns true when a 3D world position lies in front of the camera clip plane.
 */
export function isWorldPointInFront(
  pos: readonly [number, number, number],
  vpMat: ArrayLike<number>,
): boolean {
  const cw = vpMat[3] * pos[0] + vpMat[7] * pos[1] + vpMat[11] * pos[2] + vpMat[15];
  return cw > 0.05;
}

/**
 * Projects a 3D world position to normalized [0..1] screen coordinates.
 */
export function projectWorldToScreen(
  pos: readonly [number, number, number],
  vpMat: ArrayLike<number>,
): [number, number] {
  const x = pos[0];
  const y = pos[1];
  const z = pos[2];
  const cx = vpMat[0] * x + vpMat[4] * y + vpMat[8] * z + vpMat[12];
  const cy = vpMat[1] * x + vpMat[5] * y + vpMat[9] * z + vpMat[13];
  const cw = vpMat[3] * x + vpMat[7] * y + vpMat[11] * z + vpMat[15];
  if (Math.abs(cw) < 0.0001) return [0.5, 0.5];
  return [(cx / cw) * 0.5 + 0.5, (cy / cw) * 0.5 + 0.5];
}

/**
 * Draws a mesh into the active shadow map FBO using shadowProg.
 */
export function drawShadowCaster(
  ctx: RenderContext,
  mesh: GlMesh | undefined,
  mat: ArrayLike<number>,
  lightVP: ArrayLike<number>,
  texImg?: WebGLTexture,
  alphaTest = 0,
): void {
  const { gl, shadowProg, shadowLoc } = ctx;
  if (!mesh || !shadowProg || !shadowLoc) return;

  gl.uniformMatrix4fv(shadowLoc.uModel, false, mat as Float32Array);
  if (shadowLoc.uLightVP) gl.uniformMatrix4fv(shadowLoc.uLightVP, false, lightVP as Float32Array);
  if (shadowLoc.uAlphaTest !== undefined && shadowLoc.uAlphaTest !== null) {
    gl.uniform1f(shadowLoc.uAlphaTest, alphaTest);
  }
  if (texImg && shadowLoc.uTex) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texImg);
    gl.uniform1i(shadowLoc.uTex, 0);
  }
  if (shadowLoc.aPos >= 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboPos);
    gl.enableVertexAttribArray(shadowLoc.aPos);
    gl.vertexAttribPointer(shadowLoc.aPos, 3, gl.FLOAT, false, 0, 0);
  }
  if (shadowLoc.aUv >= 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboUv);
    gl.enableVertexAttribArray(shadowLoc.aUv);
    gl.vertexAttribPointer(shadowLoc.aUv, 2, gl.FLOAT, false, 0, 0);
  }
  gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
}

/**
 * Executes Bright-Pass + Volumetric God Rays -> Separable Blur H/V -> Final Composite to Screen.
 */
export function runBloomAndGodRaysPass(
  ctx: RenderContext,
  pipe: PostPipelineState,
  opts: BloomGodRayOptions,
): boolean {
  const { gl, mainProg, brightProg, brightLoc, blurProg, blurLoc, compositeProg, compositeLoc } = ctx;
  if (!brightProg || !brightLoc || !blurProg || !blurLoc || !compositeProg || !compositeLoc) {
    return false;
  }

  gl.disable(gl.DEPTH_TEST);
  gl.depthMask(false);
  gl.disable(gl.BLEND);

  const bindQuad = (posLoc: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, pipe.quadVbo);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  };

  // 1. Bright-pass + Volumetric God Rays -> bloomFboA
  gl.bindFramebuffer(gl.FRAMEBUFFER, pipe.bloomFboA.fbo);
  gl.viewport(0, 0, pipe.bloomFboA.width, pipe.bloomFboA.height);
  gl.useProgram(brightProg);
  bindQuad(brightLoc.aPos);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pipe.sceneFbo.tex);
  if (brightLoc.uSceneTex) gl.uniform1i(brightLoc.uSceneTex, 0);
  if (brightLoc.uPostParams) {
    gl.uniform4f(
      brightLoc.uPostParams,
      opts.threshold,
      opts.godRayStrength,
      opts.wfShaftStrength,
      opts.nightK,
    );
  }
  if (brightLoc.uSunScreenPos) gl.uniform2f(brightLoc.uSunScreenPos, opts.sunScreenPos[0], opts.sunScreenPos[1]);
  if (brightLoc.uWfScreenPos) gl.uniform2f(brightLoc.uWfScreenPos, opts.wfScreenPos[0], opts.wfScreenPos[1]);
  if (brightLoc.uSunColor) gl.uniform3f(brightLoc.uSunColor, opts.sunColor[0], opts.sunColor[1], opts.sunColor[2]);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // 2. Horizontal Gaussian Blur -> bloomFboB
  gl.bindFramebuffer(gl.FRAMEBUFFER, pipe.bloomFboB.fbo);
  gl.useProgram(blurProg);
  bindQuad(blurLoc.aPos);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pipe.bloomFboA.tex);
  if (blurLoc.uTex) gl.uniform1i(blurLoc.uTex, 0);
  if (blurLoc.uBlurDir) gl.uniform2f(blurLoc.uBlurDir, 1.0 / pipe.bloomFboA.width, 0.0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // 3. Vertical Gaussian Blur -> bloomFboA
  gl.bindFramebuffer(gl.FRAMEBUFFER, pipe.bloomFboA.fbo);
  gl.bindTexture(gl.TEXTURE_2D, pipe.bloomFboB.tex);
  if (blurLoc.uBlurDir) gl.uniform2f(blurLoc.uBlurDir, 0.0, 1.0 / pipe.bloomFboA.height);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // 4. Composite Scene + Bloom/GodRays to Default Framebuffer
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, pipe.width, pipe.height);
  gl.useProgram(compositeProg);
  bindQuad(compositeLoc.aPos);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pipe.sceneFbo.tex);
  if (compositeLoc.uSceneTex) gl.uniform1i(compositeLoc.uSceneTex, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, pipe.bloomFboA.tex);
  if (compositeLoc.uBloomTex) gl.uniform1i(compositeLoc.uBloomTex, 1);
  if (compositeLoc.uBloomStrength) gl.uniform1f(compositeLoc.uBloomStrength, opts.bloomStrength);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  gl.activeTexture(gl.TEXTURE0);
  gl.depthMask(true);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(mainProg);
  return true;
}
