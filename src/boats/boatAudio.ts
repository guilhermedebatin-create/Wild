import type {
  BoatAudioApiBridge,
  BoatAudioConfig,
  BoatAudioState,
  BoatInstance,
  BoatRuntimeSnapshot,
} from './boatTypes';

export function createInitialBoatAudioState(): BoatAudioState {
  return {
    lapTimer: 0.9,
    creakTimer: 2.2,
    rigTapTimer: 2.8,
    lastOarIdx: 0,
    prevSpeed: 0,
    engineLoopRunning: false,
  };
}

/**
 * Computes distance attenuation [0..1] and stereo pan [-0.85..+0.85]
 * between the camera listener and the boat.
 */
export function computeBoatSpatialMix(
  cfg: BoatAudioConfig,
  runtime: BoatRuntimeSnapshot,
): { attenuation: number; pan: number } {
  if (!runtime.camPos) {
    return { attenuation: 1.0, pan: 0.0 };
  }
  const dx = runtime.x - runtime.camPos[0];
  const dy = runtime.y - runtime.camPos[1];
  const dz = runtime.z - runtime.camPos[2];
  const dist = Math.hypot(dx, dy, dz);
  let attenuation = 1.0;
  if (dist > cfg.referenceDistance) {
    const span = Math.max(1.0, cfg.maxDistance - cfg.referenceDistance);
    attenuation = Math.max(0, 1 - (dist - cfg.referenceDistance) / span);
  }
  let pan = 0.0;
  if (typeof runtime.camYaw === 'number' && Number.isFinite(runtime.camYaw)) {
    const rx = Math.cos(runtime.camYaw);
    const rz = -Math.sin(runtime.camYaw);
    const horizD = Math.max(1.2, Math.hypot(dx, dz));
    pan = Math.max(-0.85, Math.min(0.85, (dx * rx + dz * rz) / horizD));
  }
  return { attenuation, pan };
}

/**
 * Immediately stops any continuous boat engine loop and resets transient audio state.
 * Called automatically when disembarking or switching boat prefabs so zero residual audio remains.
 */
export function stopBoatAudio(
  audioApi: BoatAudioApiBridge | undefined,
  state?: BoatAudioState,
): void {
  audioApi?.stopBoatEngineLoop?.();
  if (state) {
    state.engineLoopRunning = false;
    state.prevSpeed = 0;
  }
}

/**
 * Shared reusable BoatAudio system.
 * Coordinates hull water lapping, timber creaking, rigging/component taps,
 * oar strokes, acceleration/deceleration bursts, and continuous engine loops
 * according to each vessel's BoatAudioConfig.
 */
export function updateBoatAudio(
  instance: BoatInstance,
  dt: number,
  runtime: BoatRuntimeSnapshot,
  audioApi: BoatAudioApiBridge | undefined,
  pausedOrModal = false,
): void {
  const cfg = instance.prefab.audio;
  const state = instance.audio;
  const safeDt = Math.max(0, Math.min(0.05, dt));

  if (!runtime.sailing || pausedOrModal) {
    if (state.engineLoopRunning) {
      stopBoatAudio(audioApi, state);
    }
    return;
  }

  const { attenuation, pan } = computeBoatSpatialMix(cfg, runtime);
  const spd = runtime.speed;
  const spdNorm = Math.min(1.2, spd / Math.max(0.5, runtime.maxSpeed));

  // Check whether an exclusive component manages continuous engine audio itself
  const externalEngineCtrl = instance.components.some(
    (entry) => entry.component.controlsEngineAudio,
  );

  // 1. Anchored ambient soundscape (gentle water lapping + sparse hull creak)
  if (runtime.anchored) {
    if (!externalEngineCtrl && cfg.engineLoop.enabled) {
      if (cfg.engineLoop.idleGain > 0.0005) {
        audioApi?.setBoatEngineLoop?.({
          active: true,
          intensity: 0.08,
          speedNorm: 0,
          baseFreq: cfg.engineLoop.baseFreq,
          maxFreq: cfg.engineLoop.maxFreq,
          gainScale: cfg.engineLoop.idleGain,
          pan,
          attenuation,
        });
        state.engineLoopRunning = true;
      } else if (state.engineLoopRunning) {
        stopBoatAudio(audioApi, state);
      }
    }

    if (cfg.hullLap.enabled && attenuation > 0.05) {
      state.lapTimer -= safeDt;
      if (state.lapTimer <= 0) {
        state.lapTimer = cfg.hullLap.idleInterval * (0.85 + Math.random() * 0.45);
        audioApi?.playBoatHullLap?.(
          0.10 + Math.random() * 0.08,
          pan + (Math.random() - 0.5) * 0.25,
          cfg.hullLap.pitch,
          cfg.hullLap.volume * attenuation,
        );
      }
    }

    if (cfg.woodCreak.enabled && attenuation > 0.05) {
      state.creakTimer -= safeDt;
      if (state.creakTimer <= 0) {
        state.creakTimer = cfg.woodCreak.idleInterval * (1.25 + Math.random() * 0.75);
        audioApi?.playBoatWoodCreak?.(
          0.18,
          pan + (Math.random() - 0.5) * 0.22,
          cfg.woodCreak.pitch,
          cfg.woodCreak.volume * attenuation,
        );
      }
    }
    state.prevSpeed = 0;
    return;
  }

  // 2. Active sailing soundscape
  if (cfg.oarStroke.enabled && spd >= cfg.oarStroke.minSpeed) {
    const oarIdx = Math.floor(instance.anim.oarPhase / Math.PI);
    if (oarIdx !== state.lastOarIdx) {
      state.lastOarIdx = oarIdx;
      if (attenuation > 0.08) {
        audioApi?.playBoatOarStroke?.();
      }
    }
  } else {
    state.lastOarIdx = Math.floor(instance.anim.oarPhase / Math.PI);
  }

  // Acceleration / deceleration mechanical or hydrodynamic burst
  if (cfg.accelBurst.enabled && safeDt > 1e-4 && attenuation > 0.08) {
    const accel = (spd - state.prevSpeed) / safeDt;
    if (accel >= cfg.accelBurst.accelThreshold && runtime.throttle > 0.25) {
      audioApi?.playBoatAccelBurst?.(
        Math.min(1.2, cfg.accelBurst.volume * (0.65 + spdNorm * 0.45) * attenuation),
        false,
        pan,
      );
    } else if (-accel >= cfg.accelBurst.accelThreshold * 1.15 && state.prevSpeed > 1.8) {
      audioApi?.playBoatAccelBurst?.(
        Math.min(1.0, cfg.accelBurst.volume * 0.6 * attenuation),
        true,
        pan,
      );
    }
  }
  state.prevSpeed = spd;

  // Continuous propulsion loop (when not delegated to an exclusive component)
  if (!externalEngineCtrl) {
    if (cfg.engineLoop.enabled && attenuation > 0.02) {
      const throttleMix = Math.max(spdNorm, runtime.throttle * 0.75);
      const gainScale =
        cfg.engineLoop.idleGain +
        (cfg.engineLoop.maxGain - cfg.engineLoop.idleGain) * Math.min(1.15, throttleMix);
      audioApi?.setBoatEngineLoop?.({
        active: gainScale > 0.0003,
        intensity: throttleMix,
        speedNorm: spdNorm,
        baseFreq: cfg.engineLoop.baseFreq,
        maxFreq: cfg.engineLoop.maxFreq,
        gainScale,
        pan,
        attenuation,
      });
      state.engineLoopRunning = gainScale > 0.0003;
    } else if (state.engineLoopRunning) {
      stopBoatAudio(audioApi, state);
    }
  }

  const turnStress = Math.abs(runtime.yawRate) > 0.48;
  const rollStress = Math.abs(runtime.roll) > 0.055;
  const stressBoost = turnStress || rollStress ? 0.38 : 0.0;

  if (cfg.woodCreak.enabled && attenuation > 0.05) {
    state.creakTimer -= safeDt * (1 + stressBoost * 2.2);
    if (state.creakTimer <= 0) {
      const baseInt = turnStress || rollStress ? cfg.woodCreak.stressInterval : cfg.woodCreak.idleInterval;
      state.creakTimer = baseInt * (0.85 + Math.random() * 0.65);
      audioApi?.playBoatWoodCreak?.(
        0.28 + spdNorm * 0.34 + stressBoost,
        pan + (Math.random() - 0.5) * 0.28,
        cfg.woodCreak.pitch,
        cfg.woodCreak.volume * attenuation,
      );
    }
  }

  if (cfg.riggingTap.enabled && attenuation > 0.05) {
    state.rigTapTimer -= safeDt * (1 + spdNorm * 0.9 + stressBoost * 1.6);
    if (state.rigTapTimer <= 0) {
      const baseTap = spd > 0.5 || turnStress ? cfg.riggingTap.moveInterval : cfg.riggingTap.idleInterval;
      state.rigTapTimer = baseTap * (0.85 + Math.random() * 0.65);
      audioApi?.playBoatRiggingTap?.(
        0.22 + spdNorm * 0.30 + stressBoost * 0.7,
        pan + (Math.random() - 0.5) * 0.35,
        cfg.riggingTap.pitch,
        cfg.riggingTap.volume * attenuation,
      );
    }
  }

  if (cfg.hullLap.enabled && attenuation > 0.05) {
    state.lapTimer -= safeDt * (0.75 + spdNorm * 1.65);
    if (state.lapTimer <= 0) {
      const baseLap = spd > 0.35 ? cfg.hullLap.moveInterval : cfg.hullLap.idleInterval;
      state.lapTimer = baseLap * (0.82 + Math.random() * 0.45);
      audioApi?.playBoatHullLap?.(
        0.14 + spdNorm * 0.86,
        pan + (Math.random() - 0.5) * 0.40,
        cfg.hullLap.pitch,
        cfg.hullLap.volume * attenuation,
      );
    }
  }
}
