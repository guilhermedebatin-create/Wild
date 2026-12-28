import type {
  BoatBuoyancyPoint,
  BoatFloatationConfig,
  BoatMovementConfig,
} from './boatTypes';

export interface WaterSamplePointResult {
  h: number;
  v?: number;
}

export interface WaterCurrentResult {
  vx: number;
  vz: number;
  strength: number;
}

export interface BoatFloatationPose {
  x: number;
  y?: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  yaw: number;
  yawRate?: number;
  physPitch?: number;
  physRoll?: number;
  physBob?: number;
  rudderAngle?: number;
  lanternSwingX?: number;
  lanternSwingZ?: number;
}

export interface BoatFloatationStepInput {
  boat: BoatFloatationPose;
  floatation: BoatFloatationConfig;
  movement: BoatMovementConfig;
  wantX?: number;
  wantZ?: number;
  wantMag?: number;
  anchored?: boolean;
  maxSpeedOverride?: number;
  dt: number;
  time: number;
  wind?: { strength?: number; gust?: number };
  sampleWaterField: (wx: number, wz: number) => WaterSamplePointResult;
  sampleWaterCurrent: (wx: number, wz: number, time: number) => WaterCurrentResult;
  clampPosition?: (nx: number, nz: number, collisionRadius: number) => { x: number; z: number };
}

export interface BoatFloatationStepOutput {
  speed: number;
  pitch: number;
  roll: number;
  bob: number;
  yawRate: number;
  current: WaterCurrentResult;
}

const TWO_PI = Math.PI * 2;

function safeNum(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, lo: number, hi: number): number {
  const n = safeNum(v, lo);
  return n < lo ? lo : n > hi ? hi : n;
}

function angleDiff(a: number, b: number): number {
  let d = (safeNum(b, 0) - safeNum(a, 0)) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

function lerpAngle(a: number, b: number, alpha: number): number {
  const t = clamp(alpha, 0, 1);
  return safeNum(a, 0) + angleDiff(a, b) * t;
}

/**
 * Transforms a local hull buoyancy sensor (lx = +starboard, lz = -bow / +stern)
 * into world XZ coordinates using the project's boat heading convention:
 * forward (-Z local) = (-sin(yaw), -cos(yaw)), right (+X local) = (cos(yaw), -sin(yaw)).
 */
export function localHullToWorldXZ(
  boatX: number,
  boatZ: number,
  yaw: number,
  pt: BoatBuoyancyPoint,
): [number, number] {
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = -fwdZ;
  const rightZ = fwdX;
  // Local -Z is bow (+forward), +Z is stern (-forward)
  const forwardDist = -pt.z;
  return [
    boatX + rightX * pt.x + fwdX * forwardDist,
    boatZ + rightZ * pt.x + fwdZ * forwardDist,
  ];
}

/**
 * Shared reusable floatation & hydrodynamics solver (BoatFloatation).
 * Evaluates each prefab's custom buoyancy sensors, center-of-mass trim,
 * wave heightfield slope, anisotropic water drag, and anchored fishing stability.
 */
export function stepBoatFloatationAndMotion(
  params: BoatFloatationStepInput,
): BoatFloatationStepOutput {
  const { boat, floatation, movement } = params;
  const safeDt = clamp(safeNum(params.dt, 0), 0, 0.05);
  const safeT = safeNum(params.time, 0);

  boat.x = safeNum(boat.x, 0);
  boat.z = safeNum(boat.z, 0);
  boat.vx = safeNum(boat.vx, 0);
  boat.vz = safeNum(boat.vz, 0);
  boat.yaw = safeNum(boat.yaw, 0);
  boat.physPitch = safeNum(boat.physPitch, 0);
  boat.physRoll = safeNum(boat.physRoll, 0);
  boat.physBob = safeNum(boat.physBob, 0);
  boat.yawRate = safeNum(boat.yawRate, 0);

  const wx = safeNum(params.wantX, 0);
  const wz = safeNum(params.wantZ, 0);
  const wMag = clamp(safeNum(params.wantMag, 0), 0, 1);
  const vMax = Math.max(
    0.5,
    safeNum(params.maxSpeedOverride, movement.maxSpeed),
  );

  const current = params.sampleWaterCurrent(boat.x, boat.z, safeT);
  const windWaveK = params.wind
    ? safeNum(params.wind.strength, 0.3) * 0.014 + safeNum(params.wind.gust, 0) * 0.012
    : 0;
  const waveBob =
    Math.sin(safeT * 2.15 + boat.x * 0.25 + boat.z * 0.22) *
    (0.022 + current.strength * 0.014 + windWaveK) *
    floatation.bobIntensity;

  // Multi-point buoyancy sampling in world space from prefab's hull sensors
  const bp = floatation.buoyancyPoints;
  const [bowWx, bowWz] = localHullToWorldXZ(boat.x, boat.z, boat.yaw, bp.bow);
  const [sternWx, sternWz] = localHullToWorldXZ(boat.x, boat.z, boat.yaw, bp.stern);
  const [portWx, portWz] = localHullToWorldXZ(boat.x, boat.z, boat.yaw, bp.port);
  const [stbdWx, stbdWz] = localHullToWorldXZ(boat.x, boat.z, boat.yaw, bp.starboard);

  const wfBow = params.sampleWaterField(bowWx, bowWz);
  const wfStern = params.sampleWaterField(sternWx, sternWz);
  const wfPort = params.sampleWaterField(portWx, portWz);
  const wfStbd = params.sampleWaterField(stbdWx, stbdWz);

  let weightedSumH =
    wfBow.h * (bp.bow.weight ?? 1) +
    wfStern.h * (bp.stern.weight ?? 1) +
    wfPort.h * (bp.port.weight ?? 1) +
    wfStbd.h * (bp.starboard.weight ?? 1);
  let totalWeight =
    (bp.bow.weight ?? 1) +
    (bp.stern.weight ?? 1) +
    (bp.port.weight ?? 1) +
    (bp.starboard.weight ?? 1);

  if (bp.extra && bp.extra.length > 0) {
    for (const ep of bp.extra) {
      const [ewx, ewz] = localHullToWorldXZ(boat.x, boat.z, boat.yaw, ep);
      const wSample = params.sampleWaterField(ewx, ewz);
      const w = ep.weight ?? 1;
      weightedSumH += wSample.h * w;
      totalWeight += w;
    }
  }

  const wfAvgH = totalWeight > 0 ? weightedSumH / totalWeight : 0;
  const comPitchBias = -floatation.centerOfMassOffset[2] * 0.045;
  const comRollBias = floatation.centerOfMassOffset[0] * 0.055;

  const wfWavePitch = clamp(
    (wfBow.h - wfStern.h) * floatation.pitchGain + comPitchBias,
    -floatation.maxPitch,
    floatation.maxPitch,
  );
  const wfWaveRoll = clamp(
    (wfStbd.h - wfPort.h) * floatation.rollGain + comRollBias,
    -floatation.maxRoll,
    floatation.maxRoll,
  );

  if (params.anchored) {
    const kd = Math.exp(-floatation.anchoredDamping * safeDt);
    boat.vx *= kd;
    boat.vz *= kd;
    let spd = Math.hypot(boat.vx, boat.vz);
    if (spd < 0.03) {
      boat.vx = 0;
      boat.vz = 0;
      spd = 0;
    }
    boat.speed = spd;
    const attAlphaIdle = 1 - Math.exp(-5.0 * safeDt);
    const maxIdleTilt = floatation.anchoredMaxTilt;
    const idlePitch = clamp(
      Math.sin(safeT * 1.55 + boat.x * 0.2) * 0.010 * floatation.bobIntensity +
        wfWavePitch * 0.30,
      -maxIdleTilt,
      maxIdleTilt,
    );
    const idleRoll = clamp(
      Math.cos(safeT * 1.35 + boat.z * 0.22) * 0.014 * floatation.bobIntensity +
        wfWaveRoll * 0.32,
      -maxIdleTilt,
      maxIdleTilt,
    );
    boat.physPitch += (idlePitch - boat.physPitch) * attAlphaIdle;
    boat.physRoll += (idleRoll - boat.physRoll) * attAlphaIdle;
    boat.physBob = waveBob * 0.55 + wfAvgH * (floatation.waveFieldGain * 0.42);
    boat.yawRate *= Math.exp(-6.0 * safeDt);

    return {
      speed: boat.speed,
      current,
      pitch: boat.physPitch,
      roll: boat.physRoll,
      bob: boat.physBob,
      yawRate: boat.yawRate,
    };
  }

  const fwdX = -Math.sin(boat.yaw);
  const fwdZ = -Math.cos(boat.yaw);
  const rightX = -fwdZ;
  const rightZ = fwdX;

  const prevSpeed = Math.hypot(boat.vx, boat.vz);
  const vWaterX = current.vx * 0.38;
  const vWaterZ = current.vz * 0.38;

  const relX = boat.vx - vWaterX;
  const relZ = boat.vz - vWaterZ;
  const relLong = relX * fwdX + relZ * fwdZ;
  const relLat = relX * rightX + relZ * rightZ;

  const kLong = wMag > 0.01 ? movement.accelRate : movement.decelRate;
  const kLat = movement.lateralGrip + Math.min(2.6, prevSpeed * 0.65);

  const dampedLong = relLong * Math.exp(-kLong * safeDt);
  const dampedLat = relLat * Math.exp(-kLat * safeDt);

  boat.vx = vWaterX + dampedLong * fwdX + dampedLat * rightX;
  boat.vz = vWaterZ + dampedLong * fwdZ + dampedLat * rightZ;

  if (wMag > 0.001) {
    const wLen = Math.hypot(wx, wz);
    if (wLen > 1e-4) {
      const thrustGain = vMax * wMag * (1 - Math.exp(-kLong * safeDt));
      boat.vx += (wx / wLen) * thrustGain;
      boat.vz += (wz / wLen) * thrustGain;
    }
  }

  let spd = Math.hypot(boat.vx, boat.vz);
  if (wMag < 0.01 && current.strength < 0.02 && spd < 0.04) {
    boat.vx = 0;
    boat.vz = 0;
    spd = 0;
  }

  if (spd > 0.001 && safeDt > 0) {
    const nx = boat.x + boat.vx * safeDt;
    const nz = boat.z + boat.vz * safeDt;
    if (params.clampPosition) {
      const cl = params.clampPosition(nx, nz, movement.collisionRadius);
      if (Math.abs(cl.x - nx) > 1e-4) boat.vx = 0;
      if (Math.abs(cl.z - nz) > 1e-4) boat.vz = 0;
      boat.x = cl.x;
      boat.z = cl.z;
      spd = Math.hypot(boat.vx, boat.vz);
    } else {
      boat.x = nx;
      boat.z = nz;
    }
  }

  const prevYaw = boat.yaw;
  if (spd > 0.14 || wMag > 0.05) {
    const steerX = spd > 0.25 ? boat.vx : boat.vx + wx * 0.55;
    const steerZ = spd > 0.25 ? boat.vz : boat.vz + wz * 0.55;
    if (Math.hypot(steerX, steerZ) > 0.05) {
      const targetYaw = Math.atan2(-steerX, -steerZ);
      boat.yaw = lerpAngle(
        boat.yaw,
        targetYaw,
        1 - Math.exp(-movement.turnSpeed * safeDt),
      );
    }
  }

  const yawDelta = angleDiff(prevYaw, boat.yaw);
  const yawRateRaw = safeDt > 1e-4 ? yawDelta / safeDt : 0;
  boat.yawRate += (yawRateRaw - boat.yawRate) * (1 - Math.exp(-8.0 * safeDt));

  const speedRatio = clamp(spd / vMax, 0, 1.25);
  const accelLong = safeDt > 1e-4 ? (spd - prevSpeed) / safeDt : 0;

  const targetPitch = clamp(
    0.048 * speedRatio +
      clamp(accelLong * 0.018, -0.045, 0.065) +
      Math.sin(safeT * 1.85 + boat.x * 0.2) * 0.012 * floatation.bobIntensity +
      wfWavePitch,
    -floatation.maxPitch,
    floatation.maxPitch * 1.12,
  );
  const targetRoll = clamp(
    boat.yawRate * spd * movement.turnBankGain +
      Math.cos(safeT * 1.65 + boat.z * 0.22) *
        (0.014 + current.strength * 0.008) *
        floatation.bobIntensity +
      wfWaveRoll,
    -floatation.maxRoll,
    floatation.maxRoll,
  );

  const attAlpha = 1 - Math.exp(-floatation.attitudeStiffness * safeDt);
  boat.physPitch += (targetPitch - boat.physPitch) * attAlpha;
  boat.physRoll += (targetRoll - boat.physRoll) * attAlpha;
  boat.physBob =
    waveBob +
    wfAvgH * floatation.waveFieldGain +
    Math.sin(safeT * 5.2 + spd * 0.6) * 0.010 * speedRatio * floatation.bobIntensity;
  boat.speed = spd;

  return {
    speed: boat.speed,
    current,
    pitch: boat.physPitch,
    roll: boat.physRoll,
    bob: boat.physBob,
    yawRate: boat.yawRate,
  };
}

/**
 * Computes hero vertical deck height so the character's feet stay planted
 * cleanly on the vessel's deck during navigation, casting, and fish battles.
 */
export function computeHeroDeckWorldY(
  floatation: BoatFloatationConfig,
  liveBob: number,
  isFishingOrActiveState: boolean,
): number {
  const baseDeckWorldY = floatation.baseWaterlineY + floatation.deckHeightLocal;
  const bobScale = isFishingOrActiveState ? floatation.fishingBobScale : 1.0;
  return baseDeckWorldY + liveBob * bobScale;
}
