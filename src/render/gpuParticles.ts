import type { GlMesh, RenderContext } from './webglHelpers';

export const GPU_PARTICLE_FLOATS = 13; // 3 origin + 3 vel + 4 meta (spawnT, life, size, kind) + 3 color
const STRIDE_BYTES = GPU_PARTICLE_FLOATS * 4;

export const GPU_MOTE_COUNT = 100;
export const GPU_RAIN_COUNT = 120;
export const GPU_FIREFLY_COUNT = 40;
export const GPU_DUST_COUNT = 64;
export const GPU_AMBIENT_COUNT = GPU_MOTE_COUNT + GPU_RAIN_COUNT + GPU_FIREFLY_COUNT + GPU_DUST_COUNT;
export const GPU_BURST_CAPACITY = 256;
export const GPU_TOTAL_PARTICLES = GPU_AMBIENT_COUNT + GPU_BURST_CAPACITY;

export interface GpuParticleState {
  vbo: WebGLBuffer | null;
  data: Float32Array;
  burstHead: number;
  dirty: boolean;
}

export interface GpuParticleBurstOpts {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  spread?: number;
  count?: number;
  life?: number;
  size?: number;
  time: number;
  color?: [number, number, number];
}

export interface GpuParticleFrame {
  viewMat: ArrayLike<number>;
  projMat: ArrayLike<number>;
  camPos: [number, number, number];
  time: number;
  windParams: [number, number, number];
  planetCurve: number;
  curveCenter: [number, number];
  ps1Snap: number;
  dither: number;
  fogColor: [number, number, number];
  fogStart: number;
  fogEnd: number;
  rainAlpha: number;
  moteAlpha: number;
  fireflyAlpha: number;
  pathDustAlpha?: number;
}

const _gpuStateMap = new WeakMap<WebGLRenderingContext, GpuParticleState>();

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createInitialGpuParticleBuffer(): Float32Array {
  const data = new Float32Array(GPU_TOTAL_PARTICLES * GPU_PARTICLE_FLOATS);
  let idx = 0;

  // 0..99: Ambient canyon wind motes (kind = 0)
  for (let i = 0; i < GPU_MOTE_COUNT; i++, idx++) {
    const b = idx * GPU_PARTICLE_FLOATS;
    data[b + 0] = (seededRand(i * 3 + 1) - 0.5) * 28.0;
    data[b + 1] = seededRand(i * 3 + 2) * 5.2;
    data[b + 2] = (seededRand(i * 3 + 3) - 0.5) * 28.0;
    data[b + 3] = seededRand(i * 5 + 11);
    data[b + 4] = seededRand(i * 5 + 12);
    data[b + 5] = seededRand(i * 5 + 13);
    data[b + 6] = 0;
    data[b + 7] = 1;
    data[b + 8] = 0.14 + seededRand(i * 7 + 4) * 0.12;
    data[b + 9] = 0; // kind 0 = wind mote
    data[b + 10] = 1.0;
    data[b + 11] = 0.86;
    data[b + 12] = 0.58;
  }

  // 100..219: Rain / Ether-Rain streaks (kind = 1)
  for (let i = 0; i < GPU_RAIN_COUNT; i++, idx++) {
    const b = idx * GPU_PARTICLE_FLOATS;
    data[b + 0] = (seededRand(1000 + i * 3 + 1) - 0.5) * 26.0;
    data[b + 1] = seededRand(1000 + i * 3 + 2) * 14.0;
    data[b + 2] = (seededRand(1000 + i * 3 + 3) - 0.5) * 26.0;
    data[b + 3] = seededRand(1000 + i * 5 + 1);
    data[b + 4] = 0;
    data[b + 5] = 0;
    data[b + 6] = 0;
    data[b + 7] = 1;
    data[b + 8] = 0.16 + seededRand(1000 + i * 7 + 4) * 0.08;
    data[b + 9] = 1; // kind 1 = rain streak
    data[b + 10] = 0.72;
    data[b + 11] = 0.88;
    data[b + 12] = 1.0;
  }

  // 220..259: Dusk/Night fireflies & ether wisps (kind = 2)
  for (let i = 0; i < GPU_FIREFLY_COUNT; i++, idx++) {
    const b = idx * GPU_PARTICLE_FLOATS;
    data[b + 0] = (seededRand(2000 + i * 3 + 1) - 0.5) * 24.0;
    data[b + 1] = 0.75 + seededRand(2000 + i * 3 + 2) * 2.4;
    data[b + 2] = (seededRand(2000 + i * 3 + 3) - 0.5) * 24.0;
    data[b + 3] = seededRand(2000 + i * 5 + 1);
    data[b + 4] = seededRand(2000 + i * 5 + 2);
    data[b + 5] = seededRand(2000 + i * 5 + 3);
    data[b + 6] = seededRand(2000 + i * 7 + 1);
    data[b + 7] = 1;
    data[b + 8] = 0.18 + seededRand(2000 + i * 7 + 4) * 0.12;
    data[b + 9] = 2; // kind 2 = firefly
    data[b + 10] = 0.65;
    data[b + 11] = 1.0;
    data[b + 12] = 0.52;
  }

  // 260..323: Camp plateau & trail low-lying wind dust (kind = 4)
  for (let i = 0; i < GPU_DUST_COUNT; i++, idx++) {
    const b = idx * GPU_PARTICLE_FLOATS;
    data[b + 0] = 4.9 + seededRand(3000 + i * 3 + 1) * 13.6;
    data[b + 1] = 1.36 + seededRand(3000 + i * 3 + 2) * 0.34;
    data[b + 2] = -6.0 + seededRand(3000 + i * 3 + 3) * 13.2;
    data[b + 3] = seededRand(3000 + i * 5 + 1);
    data[b + 4] = seededRand(3000 + i * 5 + 2);
    data[b + 5] = seededRand(3000 + i * 5 + 3);
    data[b + 6] = 0;
    data[b + 7] = 1;
    data[b + 8] = 0.34 + seededRand(3000 + i * 7 + 4) * 0.32;
    data[b + 9] = 4; // kind 4 = camp path ground dust
    data[b + 10] = 0.92;
    data[b + 11] = 0.78;
    data[b + 12] = 0.59;
  }

  // Ballistic burst ring buffer (kind = 3, initially expired spawnTime = -999)
  for (let i = 0; i < GPU_BURST_CAPACITY; i++, idx++) {
    const b = idx * GPU_PARTICLE_FLOATS;
    data[b + 6] = -999;
    data[b + 7] = 0.5;
    data[b + 8] = 0.2;
    data[b + 9] = 3; // kind 3 = ballistic burst
  }

  return data;
}

export function getGpuParticleState(gl: WebGLRenderingContext): GpuParticleState {
  let state = _gpuStateMap.get(gl);
  if (!state) {
    state = {
      vbo: null,
      data: createInitialGpuParticleBuffer(),
      burstHead: 0,
      dirty: true,
    };
    _gpuStateMap.set(gl, state);
  }
  return state;
}

/**
 * Emits ballistic GPU particles into the ring buffer without CPU per-frame simulation.
 */
export function emitGpuParticleBurst(
  gl: WebGLRenderingContext,
  opts: GpuParticleBurstOpts,
): number {
  const state = getGpuParticleState(gl);
  const count = Math.max(1, Math.min(64, opts.count ?? 8));
  const spread = opts.spread ?? 1.8;
  const life = opts.life ?? 0.65;
  const size = opts.size ?? 0.22;
  const col = opts.color ?? [0.82, 0.96, 1.0];

  for (let i = 0; i < count; i++) {
    const slot = GPU_AMBIENT_COUNT + state.burstHead;
    state.burstHead = (state.burstHead + 1) % GPU_BURST_CAPACITY;
    const b = slot * GPU_PARTICLE_FLOATS;
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const spd = spread * (0.45 + Math.random() * 0.75);
    state.data[b + 0] = opts.x + (Math.random() - 0.5) * 0.14;
    state.data[b + 1] = opts.y + Math.random() * 0.10;
    state.data[b + 2] = opts.z + (Math.random() - 0.5) * 0.14;
    state.data[b + 3] = (opts.vx ?? 0) + Math.cos(ang) * spd;
    state.data[b + 4] = (opts.vy ?? 2.2) + Math.random() * 1.4;
    state.data[b + 5] = (opts.vz ?? 0) + Math.sin(ang) * spd;
    state.data[b + 6] = opts.time;
    state.data[b + 7] = life * (0.8 + Math.random() * 0.4);
    state.data[b + 8] = size * (0.75 + Math.random() * 0.5);
    state.data[b + 9] = 3;
    state.data[b + 10] = col[0];
    state.data[b + 11] = col[1];
    state.data[b + 12] = col[2];
  }
  state.dirty = true;
  return count;
}

/**
 * Draws all ambient, weather, firefly, and burst GPU particles in a single instanced draw call.
 */
export function drawGpuParticles(
  ctx: RenderContext,
  quadMesh: GlMesh | undefined,
  frame: GpuParticleFrame,
): boolean {
  const { gl, mainProg, gpuParticleProg, gpuParticleLoc, instExt } = ctx;
  if (!quadMesh || !gpuParticleProg || !gpuParticleLoc || !instExt) return false;

  const state = getGpuParticleState(gl);
  if (!state.vbo) {
    state.vbo = gl.createBuffer();
    if (!state.vbo) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, state.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, state.data, gl.DYNAMIC_DRAW);
    state.dirty = false;
  } else if (state.dirty) {
    gl.bindBuffer(gl.ARRAY_BUFFER, state.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.data);
    state.dirty = false;
  }

  gl.useProgram(gpuParticleProg);
  if (gpuParticleLoc.uView) gl.uniformMatrix4fv(gpuParticleLoc.uView, false, frame.viewMat as Float32Array);
  if (gpuParticleLoc.uProj) gl.uniformMatrix4fv(gpuParticleLoc.uProj, false, frame.projMat as Float32Array);
  if (gpuParticleLoc.uCamPos) gl.uniform3f(gpuParticleLoc.uCamPos, frame.camPos[0], frame.camPos[1], frame.camPos[2]);
  if (gpuParticleLoc.uTime) gl.uniform1f(gpuParticleLoc.uTime, frame.time);
  if (gpuParticleLoc.uWindParams) gl.uniform3f(gpuParticleLoc.uWindParams, frame.windParams[0], frame.windParams[1], frame.windParams[2]);
  if (gpuParticleLoc.uPlanetCurve) gl.uniform1f(gpuParticleLoc.uPlanetCurve, frame.planetCurve);
  if (gpuParticleLoc.uCurveCenter) gl.uniform2f(gpuParticleLoc.uCurveCenter, frame.curveCenter[0], frame.curveCenter[1]);
  if (gpuParticleLoc.uPs1Snap) gl.uniform1f(gpuParticleLoc.uPs1Snap, frame.ps1Snap);
  if (gpuParticleLoc.uDither) gl.uniform1f(gpuParticleLoc.uDither, frame.dither);
  if (gpuParticleLoc.uFogColor) gl.uniform3f(gpuParticleLoc.uFogColor, frame.fogColor[0], frame.fogColor[1], frame.fogColor[2]);
  if (gpuParticleLoc.uFogStart) gl.uniform1f(gpuParticleLoc.uFogStart, frame.fogStart);
  if (gpuParticleLoc.uFogEnd) gl.uniform1f(gpuParticleLoc.uFogEnd, frame.fogEnd);
  gl.uniform1f(gpuParticleLoc.uAlpha, 1.0);
  if (gpuParticleLoc.uGpuPWeather) {
    gl.uniform4f(
      gpuParticleLoc.uGpuPWeather,
      frame.rainAlpha,
      frame.moteAlpha,
      frame.fireflyAlpha,
      frame.pathDustAlpha ?? 0.0,
    );
  }

  // Bind quad vertex geometry
  if (gpuParticleLoc.aPos >= 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadMesh.vboPos);
    gl.enableVertexAttribArray(gpuParticleLoc.aPos);
    gl.vertexAttribPointer(gpuParticleLoc.aPos, 3, gl.FLOAT, false, 0, 0);
  }
  if (gpuParticleLoc.aUv >= 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadMesh.vboUv);
    gl.enableVertexAttribArray(gpuParticleLoc.aUv);
    gl.vertexAttribPointer(gpuParticleLoc.aUv, 2, gl.FLOAT, false, 0, 0);
  }

  // Bind per-instance GPU particle buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, state.vbo);
  const instAttribs: Array<[number | undefined, number, number]> = [
    [gpuParticleLoc.aPOrigin, 3, 0],
    [gpuParticleLoc.aPVel, 3, 12],
    [gpuParticleLoc.aPMeta, 4, 24],
    [gpuParticleLoc.aPColor, 3, 40],
  ];
  for (let i = 0; i < instAttribs.length; i++) {
    const [locIdx, size, offset] = instAttribs[i];
    if (locIdx !== undefined && locIdx >= 0) {
      gl.enableVertexAttribArray(locIdx);
      gl.vertexAttribPointer(locIdx, size, gl.FLOAT, false, STRIDE_BYTES, offset);
      instExt.vertexAttribDivisorANGLE(locIdx, 1);
    }
  }

  instExt.drawArraysInstancedANGLE(gl.TRIANGLES, 0, quadMesh.count, GPU_TOTAL_PARTICLES);

  for (let i = 0; i < instAttribs.length; i++) {
    const locIdx = instAttribs[i][0];
    if (locIdx !== undefined && locIdx >= 0) {
      instExt.vertexAttribDivisorANGLE(locIdx, 0);
      gl.disableVertexAttribArray(locIdx);
    }
  }

  gl.useProgram(mainProg);
  return true;
}
