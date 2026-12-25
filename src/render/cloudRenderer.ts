import type { GlMesh, RenderContext } from './webglHelpers';

export interface CloudParams {
  coverage: number;
  density: number;
  windSpeed: number;
  nightK: number;
  alpha: number;
}

export interface RaymarchedCloudFrame {
  viewMat: ArrayLike<number>;
  projMat: ArrayLike<number>;
  camPos: [number, number, number];
  time: number;
  ps1Snap: number;
  dither: number;
  watercolor: number;
  windParams: [number, number, number];
  sunDir: [number, number, number];
  sunColor: [number, number, number];
  ambientColor: [number, number, number];
  skyBounceColor: [number, number, number];
  fogColor: [number, number, number];
  cloudTint: [number, number, number];
  weatherType: string;
  phase: string;
  quality?: number;
}

/**
 * Computes volumetric cloud coverage, density, wind speed, and night blend factor
 * from weather, wind strength, and time-of-day phase.
 */
export function resolveCloudParams(
  weatherType: string,
  windStrength: number,
  phase: string,
): CloudParams {
  const isRain = weatherType === 'RAIN' || weatherType === 'ETHER_RAIN';
  const isNight = phase === 'NIGHT';
  const isDawnOrDusk = phase === 'DAWN' || phase === 'DUSK';
  const coverage = isRain ? 0.74 : (isDawnOrDusk ? 0.56 : (isNight ? 0.44 : 0.50));
  const density = isRain ? 1.18 : (isNight ? 0.72 : 0.92);
  const windSpeed = 0.65 + Math.max(0, windStrength) * 1.45;
  const nightK = isNight ? 1.0 : (isDawnOrDusk ? 0.22 : 0.0);
  const alpha = isNight ? 0.62 : (isRain ? 0.92 : 0.85);
  return { coverage, density, windSpeed, nightK, alpha };
}

/**
 * Renders volumetric raymarched clouds onto the skyDome mesh using FS_CLOUDS.
 * Returns true if rendered via cloudProg, false if caller should fall back to billboard clouds.
 */
export function drawRaymarchedClouds(
  ctx: RenderContext,
  skyDome: GlMesh | undefined,
  modelMat: ArrayLike<number>,
  frame: RaymarchedCloudFrame,
): boolean {
  const { gl, mainProg, cloudProg, cloudLoc } = ctx;
  if (!skyDome || !cloudProg || !cloudLoc) return false;

  const cp = resolveCloudParams(frame.weatherType, frame.windParams[0], frame.phase);

  gl.useProgram(cloudProg);
  gl.uniformMatrix4fv(cloudLoc.uModel, false, modelMat as Float32Array);
  if (cloudLoc.uView) gl.uniformMatrix4fv(cloudLoc.uView, false, frame.viewMat as Float32Array);
  if (cloudLoc.uProj) gl.uniformMatrix4fv(cloudLoc.uProj, false, frame.projMat as Float32Array);
  if (cloudLoc.uCamPos) gl.uniform3f(cloudLoc.uCamPos, frame.camPos[0], frame.camPos[1], frame.camPos[2]);
  if (cloudLoc.uTime) gl.uniform1f(cloudLoc.uTime, frame.time);
  if (cloudLoc.uPs1Snap) gl.uniform1f(cloudLoc.uPs1Snap, frame.ps1Snap);
  if (cloudLoc.uDither) gl.uniform1f(cloudLoc.uDither, frame.dither);
  if (cloudLoc.uWatercolor) gl.uniform1f(cloudLoc.uWatercolor, frame.watercolor);
  if (cloudLoc.uPlanetCurve) gl.uniform1f(cloudLoc.uPlanetCurve, 0.0);
  gl.uniform1f(cloudLoc.uWaveAmp, 0.0);
  gl.uniform2f(cloudLoc.uUvOffset, 0.0, 0.0);
  if (cloudLoc.uWindParams) gl.uniform3f(cloudLoc.uWindParams, frame.windParams[0], frame.windParams[1], frame.windParams[2]);
  if (cloudLoc.uSunDir) gl.uniform3f(cloudLoc.uSunDir, frame.sunDir[0], frame.sunDir[1], frame.sunDir[2]);
  if (cloudLoc.uSunColor) gl.uniform3f(cloudLoc.uSunColor, frame.sunColor[0], frame.sunColor[1], frame.sunColor[2]);
  if (cloudLoc.uAmbientColor) gl.uniform3f(cloudLoc.uAmbientColor, frame.ambientColor[0], frame.ambientColor[1], frame.ambientColor[2]);
  if (cloudLoc.uSkyBounceColor) gl.uniform3f(cloudLoc.uSkyBounceColor, frame.skyBounceColor[0], frame.skyBounceColor[1], frame.skyBounceColor[2]);
  if (cloudLoc.uFogColor) gl.uniform3f(cloudLoc.uFogColor, frame.fogColor[0], frame.fogColor[1], frame.fogColor[2]);
  gl.uniform3f(cloudLoc.uTintColor, frame.cloudTint[0], frame.cloudTint[1], frame.cloudTint[2]);
  gl.uniform1f(cloudLoc.uAlpha, cp.alpha);
  if (cloudLoc.uCloudParams) {
    gl.uniform4f(cloudLoc.uCloudParams, cp.coverage, cp.density, cp.windSpeed, cp.nightK);
  }
  if (cloudLoc.uCloudQuality) {
    gl.uniform1f(cloudLoc.uCloudQuality, frame.quality ?? 1.0);
  }

  const bind = (b: WebGLBuffer, l: number, s: number) => {
    if (l < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
  };
  bind(skyDome.vboPos, cloudLoc.aPos, 3);
  bind(skyDome.vboNorm, cloudLoc.aNormal, 3);
  bind(skyDome.vboUv, cloudLoc.aUv, 2);
  bind(skyDome.vboEm, cloudLoc.aEmissive, 1);
  if (cloudLoc.aWind !== undefined && cloudLoc.aWind >= 0) {
    gl.disableVertexAttribArray(cloudLoc.aWind);
    gl.vertexAttrib1f(cloudLoc.aWind, 0.0);
  }
  if (cloudLoc.aAo !== undefined && cloudLoc.aAo >= 0) {
    gl.disableVertexAttribArray(cloudLoc.aAo);
    gl.vertexAttrib1f(cloudLoc.aAo, 1.0);
  }
  if (cloudLoc.aColor !== undefined && cloudLoc.aColor >= 0) {
    gl.disableVertexAttribArray(cloudLoc.aColor);
    gl.vertexAttrib3f(cloudLoc.aColor, 1.0, 1.0, 1.0);
  }
  if (cloudLoc.aFishFlex !== undefined && cloudLoc.aFishFlex >= 0) {
    gl.disableVertexAttribArray(cloudLoc.aFishFlex);
    gl.vertexAttrib1f(cloudLoc.aFishFlex, 0.0);
  }

  gl.drawArrays(gl.TRIANGLES, 0, skyDome.count);
  gl.useProgram(mainProg);
  return true;
}
