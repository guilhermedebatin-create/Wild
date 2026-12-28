import type {
  BoatAnimationState,
  BoatInstance,
  BoatRenderBridge,
  BoatRuntimeSnapshot,
  BoatSystemContext,
} from './boatTypes';

export function createInitialBoatAnimationState(): BoatAnimationState {
  return {
    oarPhase: 0,
    rudderAngle: 0,
    lanternSwingX: 0,
    lanternSwingZ: 0,
    vibrationX: 0,
    vibrationY: 0,
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function transformBoatLocalPoint(
  mat: ArrayLike<number>,
  lx: number,
  ly: number,
  lz: number,
): [number, number, number] {
  return [
    mat[0] * lx + mat[4] * ly + mat[8] * lz + mat[12],
    mat[1] * lx + mat[5] * ly + mat[9] * lz + mat[13],
    mat[2] * lx + mat[6] * ly + mat[10] * lz + mat[14],
  ];
}

/**
 * Shared reusable BoatAnimation coordinator.
 * Steps common hull & accessory animations (oars, rudder, pendulum lantern/headlamp)
 * and dispatches per-frame updates to any exclusive vessel components.
 */
export function updateBoatAnimation(
  instance: BoatInstance,
  dt: number,
  time: number,
  runtime: BoatRuntimeSnapshot,
  ctx: BoatSystemContext,
): void {
  const cfg = instance.prefab.animation;
  const anim = instance.anim;
  const safeDt = Math.max(0, Math.min(0.05, dt));
  const secAlpha = 1 - Math.exp(-5.4 * safeDt);

  // 1. Oar rowing phase
  if (cfg.oars.enabled && runtime.sailing && !runtime.anchored && runtime.speed > 0.02) {
    anim.oarPhase += runtime.speed * safeDt * cfg.oars.phaseRate;
  }

  // 2. Rudder deflection synced with turn yawRate or gentle water sway when idle
  if (cfg.rudder.enabled) {
    const targetRudder =
      runtime.sailing && !runtime.anchored && runtime.speed > 0.15
        ? clamp(
            -runtime.yawRate * cfg.rudder.yawRateGain,
            -cfg.rudder.maxAngle,
            cfg.rudder.maxAngle,
          )
        : Math.sin(time * cfg.rudder.idleSwayFreq) * cfg.rudder.idleSwayAmp;
    anim.rudderAngle += (targetRudder - anim.rudderAngle) * secAlpha;
  } else {
    anim.rudderAngle = 0;
  }

  // 3. Hanging lantern / accessory pendulum response
  if (cfg.hangingAccessory.enabled) {
    const maxSw = cfg.hangingAccessory.maxSwing;
    const idleAmp = cfg.hangingAccessory.idleSwayAmp;
    const targetX = clamp(
      -runtime.pitch * cfg.hangingAccessory.pitchSwingGain + Math.sin(time * 2.3) * idleAmp,
      -maxSw,
      maxSw,
    );
    const targetZ = clamp(
      -runtime.roll * cfg.hangingAccessory.rollSwingGain -
        runtime.yawRate * runtime.speed * 0.032 +
        Math.cos(time * 1.95) * (idleAmp * 1.15),
      -maxSw,
      maxSw,
    );
    anim.lanternSwingX += (targetX - anim.lanternSwingX) * secAlpha;
    anim.lanternSwingZ += (targetZ - anim.lanternSwingZ) * secAlpha;
  } else {
    anim.lanternSwingX = 0;
    anim.lanternSwingZ = 0;
  }

  // Reset per-frame vibration before exclusive components add any mechanical micro-tremor
  anim.vibrationX = 0;
  anim.vibrationY = 0;

  // 4. Exclusive vessel components (e.g. TwinTurbineThruster on Boat 02)
  for (const entry of instance.components) {
    entry.component.update(entry.state, safeDt, time, runtime, ctx);
  }
}

/**
 * Computes the world-space boat transform matrix incorporating wave bob,
 * pitch/roll attitude, oar/trim posture, and optional mechanical micro-vibration.
 */
export function buildBoatWorldMatrix(
  instance: BoatInstance,
  M: BoatRenderBridge['M'],
  pose: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    baseBob: number;
    basePitch: number;
    baseRoll: number;
    physBob?: number;
    physPitch?: number;
    physRoll?: number;
    speed: number;
  },
): Float32Array | number[] {
  const animCfg = instance.prefab.animation;
  const anim = instance.anim;

  const oarRoll =
    animCfg.oars.enabled && pose.speed > 0.25
      ? Math.sin(anim.oarPhase) * animCfg.oarRollAmp
      : 0;
  // Positive rx lifts the bow (-Z), matching realistic planing squat during speed/acceleration
  const speedPitch = Math.min(
    animCfg.maxSpeedTrimPitch,
    pose.speed * animCfg.speedTrimPitchGain,
  );

  const totalRoll = pose.baseRoll + (pose.physRoll ?? 0) + oarRoll;
  const totalPitch = pose.basePitch + (pose.physPitch ?? 0) + speedPitch;
  const liveY =
    pose.y + (pose.physBob !== undefined ? pose.physBob : pose.baseBob) + anim.vibrationY;

  return M.mul(
    M.tr(pose.x + anim.vibrationX, liveY, pose.z),
    M.mul(M.ry(pose.yaw), M.mul(M.rx(totalPitch), M.rz(totalRoll))),
  );
}

/**
 * Renders the independent 3D visual hierarchy, articulated accessories,
 * Verlet cloth pennant, and exclusive components of a boat instance.
 */
export function renderBoatInstance(
  instance: BoatInstance,
  boatMat: ArrayLike<number>,
  lanternTint: [number, number, number],
  bridge: BoatRenderBridge,
  motionState?: { speed?: number; yaw?: number; vx?: number; vz?: number },
): void {
  const prefab = instance.prefab;
  const anim = instance.anim;
  const { meshes, tex, M, drawMesh, shadeMul, time } = bridge;

  const boatSkin =
    bridge.equippedBoatSkinId && bridge.rewardSkins
      ? bridge.rewardSkins.find((s) => s.id === bridge.equippedBoatSkinId)
      : null;
  const hSk = boatSkin?.hullTint ? boatSkin.hullTint : [1, 1, 1];
  const tSk = boatSkin?.trimTint ? boatSkin.trimTint : [1, 1, 1];

  const spd = bridge.docked ? 0 : (motionState?.speed ?? 0);
  const bYaw = motionState?.yaw ?? 0;
  const bVx = bridge.docked ? 0 : (motionState?.vx ?? 0);
  const bVz = bridge.docked ? 0 : (motionState?.vz ?? 0);

  const oarCfg = prefab.animation.oars;
  const rowK = oarCfg.enabled ? Math.min(1, Math.max(0, (spd - 0.12) / 0.55)) : 0;
  const rudAng = bridge.docked
    ? Math.sin(time * prefab.animation.rudder.idleSwayFreq) * prefab.animation.rudder.idleSwayAmp
    : anim.rudderAngle;
  const lgtX = bridge.docked
    ? Math.sin(time * 1.9) * prefab.animation.hangingAccessory.idleSwayAmp
    : anim.lanternSwingX;
  const lgtZ = bridge.docked
    ? Math.cos(time * 1.6) * (prefab.animation.hangingAccessory.idleSwayAmp * 1.15)
    : anim.lanternSwingZ;

  // 1. Render independent visual hierarchy parts declared by the prefab
  for (const part of prefab.visual.parts) {
    const meshObj = meshes[part.meshKey];
    if (!meshObj) continue;
    const texImg =
      tex[part.textureKey] ||
      (part.fallbackTextureKey ? tex[part.fallbackTextureKey] : null) ||
      tex.wood;

    let tint: [number, number, number];
    const bt = part.baseTint ?? [1, 1, 1];
    if (part.tintMode === 'hull') {
      tint = [
        bt[0] * hSk[0] * shadeMul,
        bt[1] * hSk[1] * shadeMul,
        bt[2] * hSk[2] * shadeMul,
      ];
    } else if (part.tintMode === 'trim') {
      tint = [
        bt[0] * tSk[0] * shadeMul,
        bt[1] * tSk[1] * shadeMul,
        bt[2] * tSk[2] * shadeMul,
      ];
    } else if (part.tintMode === 'lantern') {
      tint = [
        lanternTint[0] * bt[0],
        lanternTint[1] * bt[1],
        lanternTint[2] * bt[2],
      ];
    } else if (part.tintMode === 'core_pulse') {
      const glowP = 0.78 + 0.14 * Math.sin(time * 5.0);
      tint = [bt[0] * glowP, bt[1] * glowP, bt[2] * glowP];
    } else {
      tint = [bt[0] * shadeMul, bt[1] * shadeMul, bt[2] * shadeMul];
    }

    let partMat: ArrayLike<number> = boatMat;
    const piv = part.pivot ?? [0, 0, 0];
    const art = part.articulation ?? 'static';

    if (art === 'rudder') {
      partMat = M.mul(boatMat, M.mul(M.tr(piv[0], piv[1], piv[2]), M.ry(rudAng)));
    } else if (art === 'oar_left' || art === 'oar_right') {
      const sign = art === 'oar_left' ? -1 : 1;
      const oarYaw =
        sign *
        (oarCfg.stowedYaw +
          rowK * (oarCfg.rowYawBase + Math.cos(anim.oarPhase) * oarCfg.rowYawSweep));
      const oarDipX =
        oarCfg.stowedDip +
        rowK * (oarCfg.rowDipBase + Math.sin(anim.oarPhase) * oarCfg.rowDipSweep);
      partMat = M.mul(
        boatMat,
        M.mul(M.tr(piv[0], piv[1], piv[2]), M.mul(M.ry(oarYaw), M.rx(oarDipX))),
      );
    } else if (art === 'hanging_accessory') {
      partMat = M.mul(
        boatMat,
        M.mul(M.tr(piv[0], piv[1], piv[2]), M.mul(M.rx(lgtX), M.rz(lgtZ))),
      );
    } else if (art === 'fixed_lamp') {
      partMat = M.mul(boatMat, M.tr(piv[0], piv[1], piv[2]));
    }

    drawMesh(
      meshObj,
      texImg,
      partMat,
      1,
      0,
      0,
      [0, 0],
      tint,
      0,
      null,
      part.material ?? null,
      part.surfaceEffect ?? null,
    );
  }

  // 2. Render Verlet cloth pennant if configured on the prefab
  const pen = prefab.visual.pennant;
  if (pen && pen.enabled && bridge.stepAndDrawCloth) {
    const penTex =
      tex[pen.textureKey] ||
      (pen.fallbackTextureKey ? tex[pen.fallbackTextureKey] : null);
    if (penTex) {
      const mastTopWorld = transformBoatLocalPoint(
        boatMat,
        pen.mastTopLocal[0],
        pen.mastTopLocal[1],
        pen.mastTopLocal[2],
      );
      const wMul = Math.max(0.55, bridge.wind.strength ?? 0.9);
      const astX = Math.sin(bYaw);
      const astZ = Math.cos(bYaw);
      const wDx = bridge.wind.dirX ?? -0.7;
      const wDz = bridge.wind.dirZ ?? 0.4;
      let pdX = astX * (0.55 + spd * 0.18) + wDx * 0.65;
      let pdZ = astZ * (0.55 + spd * 0.18) + wDz * 0.65;
      const pdL = Math.hypot(pdX, pdZ) || 1;
      pdX /= pdL;
      pdZ /= pdL;

      const clothKey = bridge.docked
        ? `boatPennant_${prefab.id}_docked`
        : `boatPennant_${prefab.id}_sailing`;

      bridge.stepAndDrawCloth(clothKey, penTex, {
        cols: pen.cols,
        rows: pen.rows,
        width: pen.width,
        height: pen.height,
        origin: mastTopWorld,
        dirX: pdX,
        dirZ: pdZ,
        windX: wDx * 11 * wMul - bVx * 2.4,
        windZ: wDz * 11 * wMul - bVz * 2.4,
        turbulence: pen.turbulenceBase * wMul + spd * 0.45,
        gravity: pen.gravity,
        tNow: time,
        alphaTest: 1,
      });
    }
  }

  // 3. Render exclusive vessel components (e.g., spinning turbine rotors on Boat 02)
  for (const entry of instance.components) {
    entry.component.render?.(entry.state, boatMat, bridge);
  }
}
