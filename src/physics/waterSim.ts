export const MAX_DT = 0.05;
export const TWO_PI = Math.PI * 2;

export function safeNum(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function clamp(v: unknown, lo: number, hi: number): number {
  const n = safeNum(v, lo);
  return n < lo ? lo : n > hi ? hi : n;
}

export function clampDt(dt: unknown): number {
  return typeof dt === 'number' && Number.isFinite(dt) ? Math.max(0, Math.min(MAX_DT, dt)) : 0;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const u = clamp((safeNum(x, edge0) - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

export function angleDiff(a: number, b: number): number {
  let d = (safeNum(b, 0) - safeNum(a, 0)) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

export function lerpAngle(a: number, b: number, alpha: number): number {
  const t = clamp(alpha, 0, 1);
  return safeNum(a, 0) + angleDiff(a, b) * t;
}

export interface LurePhysicsProfile {
  targetY: number | null;
  buoyancy: number;
  sinkRate: number;
  reelLift: number;
  waterDrag: number;
  currentScale: number;
  bobAmp: number;
  bobFreq: number;
  entryDamp: number;
}

export const LURE_PHYSICS_PROFILES: Readonly<Record<string, Readonly<LurePhysicsProfile>>> = Object.freeze({
  popper: Object.freeze({
    targetY: -0.04,
    buoyancy: 8.5,
    sinkRate: 0.0,
    reelLift: 1.4,
    waterDrag: 3.6,
    currentScale: 0.85,
    bobAmp: 0.045,
    bobFreq: 3.8,
    entryDamp: 0.32,
  }),
  minnow: Object.freeze({
    targetY: -0.52,
    buoyancy: 3.8,
    sinkRate: 0.35,
    reelLift: -0.95,
    waterDrag: 3.2,
    currentScale: 0.58,
    bobAmp: 0.03,
    bobFreq: 3.1,
    entryDamp: 0.45,
  }),
  jigger: Object.freeze({
    targetY: null,
    buoyancy: 0.0,
    sinkRate: 2.85,
    reelLift: 2.4,
    waterDrag: 2.9,
    currentScale: 0.32,
    bobAmp: 0.015,
    bobFreq: 1.9,
    entryDamp: 0.62,
  }),
  silk_veil: Object.freeze({
    targetY: -0.76,
    buoyancy: 2.2,
    sinkRate: 0.42,
    reelLift: 1.15,
    waterDrag: 4.4,
    currentScale: 0.62,
    bobAmp: 0.028,
    bobFreq: 2.2,
    entryDamp: 0.42,
  }),
  bright_rapids: Object.freeze({
    targetY: -0.32,
    buoyancy: 4.8,
    sinkRate: 0.45,
    reelLift: 1.45,
    waterDrag: 3.1,
    currentScale: 0.5,
    bobAmp: 0.032,
    bobFreq: 4.4,
    entryDamp: 0.48,
  }),
  bronze_bell: Object.freeze({
    targetY: null,
    buoyancy: 0.0,
    sinkRate: 3.65,
    reelLift: 1.95,
    waterDrag: 2.6,
    currentScale: 0.24,
    bobAmp: 0.012,
    bobFreq: 1.6,
    entryDamp: 0.68,
  }),
  rune: Object.freeze({
    targetY: -0.58,
    buoyancy: 2.4,
    sinkRate: 0.48,
    reelLift: 1.55,
    waterDrag: 3.0,
    currentScale: 0.38,
    bobAmp: 0.026,
    bobFreq: 3.0,
    entryDamp: 0.5,
  }),
});

export interface WhirlpoolSample {
  vx: number;
  vz: number;
  strength: number;
  inCore: boolean;
}

export function sampleWhirlpoolField(
  cx: number,
  cz: number,
  radius: number,
  swirlSpd: number,
  pullSpd: number,
  x: number,
  z: number,
): WhirlpoolSample {
  const rMax = safeNum(radius, 0);
  if (rMax <= 1e-4) return { vx: 0, vz: 0, strength: 0, inCore: false };
  const dx = safeNum(x, 0) - safeNum(cx, 0);
  const dz = safeNum(z, 0) - safeNum(cz, 0);
  const dist = Math.hypot(dx, dz);
  if (!Number.isFinite(dist) || dist >= rMax) return { vx: 0, vz: 0, strength: 0, inCore: false };
  const rNorm = dist / rMax;
  const inCore = dist < rMax * 0.24;
  const edgeFade = 1 - smoothstep(0.0, 1.0, rNorm);
  if (dist < 1e-4) return { vx: 0, vz: 0, strength: clamp(edgeFade, 0, 1), inCore: true };
  const invD = 1 / dist;
  const rx = dx * invD;
  const rz = dz * invD;
  const tx = -rz;
  const tz = rx;
  const swirlRamp = smoothstep(0.0, 0.22, rNorm);
  const pullRamp = Math.min(1, rNorm / 0.14);
  const vSwirl = safeNum(swirlSpd, 0) * edgeFade * swirlRamp;
  const vPull = safeNum(pullSpd, 0) * edgeFade * pullRamp;
  return {
    vx: safeNum(tx * vSwirl - rx * vPull, 0),
    vz: safeNum(tz * vSwirl - rz * vPull, 0),
    strength: clamp(edgeFade, 0, 1),
    inCore,
  };
}

export interface CatenaryOpts {
  taut?: boolean;
  tension?: number;
  lineVib?: number;
  current?: { vx?: number; vz?: number } | null;
  tNow?: number;
  segs?: number;
}

export interface CatenaryResult {
  points: Array<[number, number, number]>;
  sag: number;
  slackFactor: number;
}

export function computeLineCatenary(
  tip: [number, number, number],
  lure: [number, number, number],
  opts: CatenaryOpts = {},
): CatenaryResult {
  const tx = safeNum(tip?.[0], 0);
  const ty = safeNum(tip?.[1], 0);
  const tz = safeNum(tip?.[2], 0);
  const lx = safeNum(lure?.[0], 0);
  const ly = safeNum(lure?.[1], 0);
  const lz = safeNum(lure?.[2], 0);

  const { taut = false, tension = 0, lineVib = 0, current = null, tNow = 0, segs = 8 } = opts || {};

  const nSegs = Math.max(2, Math.min(32, Math.round(safeNum(segs, 8))));
  const tensVal = clamp(safeNum(tension, 0), 0, 100);
  const tensNorm = tensVal / 100;
  const vibIn = Math.max(0, safeNum(lineVib, 0));
  const timeNow = safeNum(tNow, 0);

  const dx = lx - tx;
  const dy = ly - ty;
  const dz = lz - tz;
  const span = Math.hypot(dx, dz);

  const maxLooseSag = -Math.min(0.56, 0.14 + span * 0.04);
  const tensionTightness = Math.pow(1 - tensNorm, 1.7);
  const slackFactor = taut ? 0.16 * tensionTightness : tensionTightness;
  const sag = maxLooseSag * slackFactor;

  const curVx = current && Number.isFinite(current.vx) ? (current.vx as number) : 0;
  const curVz = current && Number.isFinite(current.vz) ? (current.vz as number) : 0;
  const bowX = slackFactor * curVx * 0.22;
  const bowZ = slackFactor * curVz * 0.22;

  let vibAmp = 0;
  if (vibIn > 0 || tensVal >= 50) {
    const tensVib = tensVal >= 50 ? ((tensVal - 50) / 50) * 0.024 : 0;
    vibAmp = Math.min(0.065, tensVib + Math.min(0.055, vibIn * 0.032));
  }
  const perpX = span > 1e-4 ? -dz / span : 1;
  const perpZ = span > 1e-4 ? dx / span : 0;

  const points: Array<[number, number, number]> = new Array(nSegs + 1);
  points[0] = [tx, ty, tz];
  for (let i = 1; i < nSegs; i++) {
    const u = i / nSegs;
    const belly = 4 * u * (1 - u);
    const wave = vibAmp > 0 ? Math.sin(u * Math.PI) * Math.sin(timeNow * 58 + u * 9.4) * vibAmp : 0;
    points[i] = [
      tx + dx * u + bowX * belly + perpX * wave,
      ty + dy * u + sag * belly + wave * 0.65,
      tz + dz * u + bowZ * belly + perpZ * wave,
    ];
  }
  points[nSegs] = [lx, ly, lz];

  return { points, sag, slackFactor };
}
