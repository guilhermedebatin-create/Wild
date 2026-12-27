import { resolvePbrMaterial, type PbrMaterialName, type PbrMaterialVec } from './pbrMaterials';
import { drawMesh, type GlMesh, type RenderContext } from './webglHelpers';

export const FLOATS_PER_INSTANCE = 19; // 16 (mat4) + 3 (rgb tint)
const STRIDE_BYTES = FLOATS_PER_INSTANCE * 4;

export interface InstanceData {
  mat: ArrayLike<number>;
  tint?: [number, number, number];
}

export interface InstancedBatchOptions {
  alpha?: number;
  alphaTest?: number;
  wave?: number;
  uvOff?: [number, number];
  pbr?: PbrMaterialName | PbrMaterialVec | null;
}

export interface InstancedFrameUniforms {
  viewMat: ArrayLike<number>;
  projMat: ArrayLike<number>;
  camPos: [number, number, number];
  time: number;
  ps1Snap: number;
  dither: number;
  watercolor: number;
  realismLevel: number;
  planetCurve: number;
  curveCenter: [number, number];
  windParams: [number, number, number];
  windGust: number;
  playerPush?: [number, number, number, number];
  sunDir: [number, number, number];
  sunColor: [number, number, number];
  ambientColor: [number, number, number];
  skyBounceColor: [number, number, number];
  groundBounceColor: [number, number, number];
  fogColor: [number, number, number];
  fogStart: number;
  fogEnd: number;
  lanternPos: [number, number, number];
  lanternColor: [number, number, number];
  campfirePos: [number, number, number];
  campfireColor: [number, number, number];
  extraLightPos?: Float32Array;
  extraLightColor?: Float32Array;
  shadowTexUnit?: number;
  lightVP?: ArrayLike<number> | null;
  shadowStrength?: number;
}

interface BatchBufferEntry {
  vbo: WebGLBuffer;
  data: Float32Array;
  capacity: number;
}

const _batchCache = new WeakMap<WebGLRenderingContext, Map<string, BatchBufferEntry>>();

function getBatchMap(gl: WebGLRenderingContext): Map<string, BatchBufferEntry> {
  let map = _batchCache.get(gl);
  if (!map) {
    map = new Map();
    _batchCache.set(gl, map);
  }
  return map;
}

/**
 * Packs per-instance 4x4 column-major matrices and RGB tints into a tight Float32Array.
 * Reuses `existing` if its capacity is already >= `instances.length * FLOATS_PER_INSTANCE`.
 */
export function packInstanceBuffer(
  instances: readonly InstanceData[],
  existing?: Float32Array,
): Float32Array {
  const needed = instances.length * FLOATS_PER_INSTANCE;
  let out = existing;
  if (!out || out.length < needed) {
    let cap = Math.max(16, out ? out.length / FLOATS_PER_INSTANCE : 16);
    while (cap < instances.length) cap *= 2;
    out = new Float32Array(cap * FLOATS_PER_INSTANCE);
  }
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    const base = i * FLOATS_PER_INSTANCE;
    const m = inst.mat;
    for (let k = 0; k < 16; k++) {
      out[base + k] = m[k] ?? 0;
    }
    const t = inst.tint;
    if (t) {
      out[base + 16] = t[0];
      out[base + 17] = t[1];
      out[base + 18] = t[2];
    } else {
      out[base + 16] = 1;
      out[base + 17] = 1;
      out[base + 18] = 1;
    }
  }
  return out;
}

/**
 * Uploads shared frame/lighting/camera uniforms to the instanced shader program once per frame.
 */
export function syncInstancedUniforms(
  ctx: RenderContext,
  u: InstancedFrameUniforms,
): void {
  const { gl, mainProg, instProg, instLoc } = ctx;
  if (!instProg || !instLoc) return;
  gl.useProgram(instProg);
  if (instLoc.uView) gl.uniformMatrix4fv(instLoc.uView, false, u.viewMat as Float32Array);
  if (instLoc.uProj) gl.uniformMatrix4fv(instLoc.uProj, false, u.projMat as Float32Array);
  if (instLoc.uCamPos) gl.uniform3f(instLoc.uCamPos, u.camPos[0], u.camPos[1], u.camPos[2]);
  if (instLoc.uTime) gl.uniform1f(instLoc.uTime, u.time);
  if (instLoc.uPs1Snap) gl.uniform1f(instLoc.uPs1Snap, u.ps1Snap);
  if (instLoc.uDither) gl.uniform1f(instLoc.uDither, u.dither);
  if (instLoc.uWatercolor) gl.uniform1f(instLoc.uWatercolor, u.watercolor);
  if (instLoc.uRealismLevel) gl.uniform1f(instLoc.uRealismLevel, u.realismLevel);
  if (instLoc.uPlanetCurve) gl.uniform1f(instLoc.uPlanetCurve, u.planetCurve);
  if (instLoc.uCurveCenter) gl.uniform2f(instLoc.uCurveCenter, u.curveCenter[0], u.curveCenter[1]);
  if (instLoc.uWindParams) gl.uniform3f(instLoc.uWindParams, u.windParams[0], u.windParams[1], u.windParams[2]);
  if (instLoc.uWindGust) gl.uniform1f(instLoc.uWindGust, u.windGust);
  if (instLoc.uPlayerPush && u.playerPush) {
    gl.uniform4f(instLoc.uPlayerPush, u.playerPush[0], u.playerPush[1], u.playerPush[2], u.playerPush[3]);
  }
  if (instLoc.uSunDir) gl.uniform3f(instLoc.uSunDir, u.sunDir[0], u.sunDir[1], u.sunDir[2]);
  if (instLoc.uSunColor) gl.uniform3f(instLoc.uSunColor, u.sunColor[0], u.sunColor[1], u.sunColor[2]);
  if (instLoc.uAmbientColor) gl.uniform3f(instLoc.uAmbientColor, u.ambientColor[0], u.ambientColor[1], u.ambientColor[2]);
  if (instLoc.uSkyBounceColor) gl.uniform3f(instLoc.uSkyBounceColor, u.skyBounceColor[0], u.skyBounceColor[1], u.skyBounceColor[2]);
  if (instLoc.uGroundBounceColor) gl.uniform3f(instLoc.uGroundBounceColor, u.groundBounceColor[0], u.groundBounceColor[1], u.groundBounceColor[2]);
  if (instLoc.uFogColor) gl.uniform3f(instLoc.uFogColor, u.fogColor[0], u.fogColor[1], u.fogColor[2]);
  if (instLoc.uFogStart) gl.uniform1f(instLoc.uFogStart, u.fogStart);
  if (instLoc.uFogEnd) gl.uniform1f(instLoc.uFogEnd, u.fogEnd);
  if (instLoc.uLanternPos) gl.uniform3f(instLoc.uLanternPos, u.lanternPos[0], u.lanternPos[1], u.lanternPos[2]);
  if (instLoc.uLanternColor) gl.uniform3f(instLoc.uLanternColor, u.lanternColor[0], u.lanternColor[1], u.lanternColor[2]);
  if (instLoc.uCampfirePos) gl.uniform3f(instLoc.uCampfirePos, u.campfirePos[0], u.campfirePos[1], u.campfirePos[2]);
  if (instLoc.uCampfireColor) gl.uniform3f(instLoc.uCampfireColor, u.campfireColor[0], u.campfireColor[1], u.campfireColor[2]);
  if (instLoc.uExtraLightPos && u.extraLightPos) gl.uniform3fv(instLoc.uExtraLightPos, u.extraLightPos);
  if (instLoc.uExtraLightColor && u.extraLightColor) gl.uniform4fv(instLoc.uExtraLightColor, u.extraLightColor);
  if (instLoc.uShadowTex && u.shadowTexUnit !== undefined) gl.uniform1i(instLoc.uShadowTex, u.shadowTexUnit);
  if (instLoc.uLightVP && u.lightVP) gl.uniformMatrix4fv(instLoc.uLightVP, false, u.lightVP as Float32Array);
  if (instLoc.uShadowStrength !== undefined && instLoc.uShadowStrength !== null) {
    gl.uniform1f(instLoc.uShadowStrength, u.shadowStrength ?? 0.0);
  }
  if (instLoc.uClipY) gl.uniform1f(instLoc.uClipY, -999.0);
  if (instLoc.uSurfaceMode) gl.uniform1f(instLoc.uSurfaceMode, 0.0);
  gl.useProgram(mainProg);
}

/**
 * Draws an array of mesh instances in a single GPU instanced draw call using ANGLE_instanced_arrays.
 * Falls back transparently to standard `drawMesh` calls if instancing is unavailable.
 */
export function drawInstancedBatch(
  ctx: RenderContext,
  key: string,
  mesh: GlMesh,
  texImg: WebGLTexture,
  instances: readonly InstanceData[],
  opts: InstancedBatchOptions = {},
): number {
  const count = instances.length;
  if (count <= 0) return 0;

  const alpha = opts.alpha ?? 1;
  const alphaTest = opts.alphaTest ?? 0;
  const wave = opts.wave ?? 0;
  const uvOff = opts.uvOff ?? [0, 0];

  const { gl, mainProg, instProg, instLoc, instExt } = ctx;
  if (!instExt || !instProg || !instLoc) {
    for (let i = 0; i < count; i++) {
      const inst = instances[i];
      drawMesh(
        ctx,
        mesh,
        texImg,
        inst.mat as number[],
        alpha,
        alphaTest,
        wave,
        uvOff,
        inst.tint ?? [1, 1, 1],
        0,
        null,
        opts.pbr,
      );
    }
    return count;
  }

  gl.useProgram(instProg);
  gl.uniform1f(instLoc.uAlpha, alpha);
  if (instLoc.uAlphaTest !== undefined && instLoc.uAlphaTest !== null) {
    gl.uniform1f(instLoc.uAlphaTest, alphaTest);
  }
  gl.uniform1f(instLoc.uWaveAmp, wave);
  gl.uniform2f(instLoc.uUvOffset, uvOff[0], uvOff[1]);
  gl.uniform3f(instLoc.uTintColor, 1, 1, 1);
  if (instLoc.uMatPbr !== undefined && instLoc.uMatPbr !== null) {
    const pv = resolvePbrMaterial(opts.pbr);
    gl.uniform4f(instLoc.uMatPbr, pv[0], pv[1], pv[2], pv[3]);
  }

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texImg);
  gl.uniform1i(instLoc.uTex, 0);

  const bindVert = (b: WebGLBuffer, l: number, s: number) => {
    if (l < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
  };
  bindVert(mesh.vboPos, instLoc.aPos, 3);
  bindVert(mesh.vboNorm, instLoc.aNormal, 3);
  bindVert(mesh.vboUv, instLoc.aUv, 2);
  bindVert(mesh.vboEm, instLoc.aEmissive, 1);
  if (instLoc.aWind !== undefined && instLoc.aWind >= 0) {
    if (mesh.vboWind) bindVert(mesh.vboWind, instLoc.aWind, 1);
    else {
      gl.disableVertexAttribArray(instLoc.aWind);
      gl.vertexAttrib1f(instLoc.aWind, 0.0);
    }
  }
  if (instLoc.aAo !== undefined && instLoc.aAo >= 0) {
    if (mesh.vboAo) bindVert(mesh.vboAo, instLoc.aAo, 1);
    else {
      gl.disableVertexAttribArray(instLoc.aAo);
      gl.vertexAttrib1f(instLoc.aAo, 1.0);
    }
  }
  if (instLoc.aColor !== undefined && instLoc.aColor >= 0) {
    if (mesh.vboColor) bindVert(mesh.vboColor, instLoc.aColor, 3);
    else {
      gl.disableVertexAttribArray(instLoc.aColor);
      gl.vertexAttrib3f(instLoc.aColor, 1.0, 1.0, 1.0);
    }
  }
  if (instLoc.aFishFlex !== undefined && instLoc.aFishFlex >= 0) {
    gl.disableVertexAttribArray(instLoc.aFishFlex);
    gl.vertexAttrib1f(instLoc.aFishFlex, 0.0);
  }

  // Pack and upload instance buffer
  const map = getBatchMap(gl);
  let entry = map.get(key);
  const packed = packInstanceBuffer(instances, entry?.data);
  const newCap = packed.length / FLOATS_PER_INSTANCE;
  if (!entry) {
    const vbo = gl.createBuffer();
    if (!vbo) {
      gl.useProgram(mainProg);
      return 0;
    }
    entry = { vbo, data: packed, capacity: newCap };
    map.set(key, entry);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.DYNAMIC_DRAW);
  } else {
    gl.bindBuffer(gl.ARRAY_BUFFER, entry.vbo);
    if (newCap > entry.capacity) {
      entry.data = packed;
      entry.capacity = newCap;
      gl.bufferData(gl.ARRAY_BUFFER, packed, gl.DYNAMIC_DRAW);
    } else {
      entry.data = packed;
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, packed.subarray(0, count * FLOATS_PER_INSTANCE));
    }
  }

  const instAttribs: Array<[number | undefined, number, number]> = [
    [instLoc.aInstCol0, 4, 0],
    [instLoc.aInstCol1, 4, 16],
    [instLoc.aInstCol2, 4, 32],
    [instLoc.aInstCol3, 4, 48],
    [instLoc.aInstTint, 3, 64],
  ];

  for (let i = 0; i < instAttribs.length; i++) {
    const [locIdx, size, offset] = instAttribs[i];
    if (locIdx !== undefined && locIdx >= 0) {
      gl.enableVertexAttribArray(locIdx);
      gl.vertexAttribPointer(locIdx, size, gl.FLOAT, false, STRIDE_BYTES, offset);
      instExt.vertexAttribDivisorANGLE(locIdx, 1);
    }
  }

  instExt.drawArraysInstancedANGLE(gl.TRIANGLES, 0, mesh.count, count);

  // Reset divisors and disable instanced attributes so regular drawMesh stays clean
  for (let i = 0; i < instAttribs.length; i++) {
    const locIdx = instAttribs[i][0];
    if (locIdx !== undefined && locIdx >= 0) {
      instExt.vertexAttribDivisorANGLE(locIdx, 0);
      gl.disableVertexAttribArray(locIdx);
    }
  }

  gl.useProgram(mainProg);
  return 1;
}
