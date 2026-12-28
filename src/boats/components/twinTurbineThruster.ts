import { computeBoatSpatialMix } from '../boatAudio';
import type {
  BoatExclusiveComponent,
  BoatRenderBridge,
  BoatRuntimeSnapshot,
  BoatSystemContext,
} from '../boatTypes';

export interface TwinTurbineThrusterState {
  /** Whether the dual turbines are powered ON */
  poweredOn: boolean;
  /** Manual power override (null = automatic when sailing) */
  manualOverride: boolean | null;
  /** Normalized operating intensity [0..1.25] */
  intensity: number;
  /** Current angular velocity (rad/s) */
  rpmRadPerSec: number;
  /** Port rotor angle (radians) */
  rotorAngleL: number;
  /** Starboard counter-rotating rotor angle (radians) */
  rotorAngleR: number;
  /** Timer for twin exhaust water impulses & cyan bubble bursts */
  jetTimer: number;
  /** Whether continuous turbine audio loop is currently active */
  audioLoopActive: boolean;
}

export interface TwinTurbineThrusterOptions {
  portNacelleX?: number;
  starboardNacelleX?: number;
  nacelleY?: number;
  intakeZ?: number;
  exhaustZ?: number;
  idleRpm?: number;
  maxRpm?: number;
  idleAudioGain?: number;
  maxAudioGain?: number;
  baseFreq?: number;
  maxFreq?: number;
}

/**
 * Exclusive propulsion component for Boat 02 (Twin-Turbine Waterfall Climber).
 * Controls dual counter-rotating rotors, on/off state, spool-up intensity,
 * twin nozzle water jets/bubbles, and synchronized mechanical turbine audio.
 * Completely independent from Boat 01 and shared boat systems.
 */
export function createTwinTurbineThrusterComponent(
  opts: TwinTurbineThrusterOptions = {},
): BoatExclusiveComponent<TwinTurbineThrusterState> {
  const portX = opts.portNacelleX ?? -0.84;
  const stbdX = opts.starboardNacelleX ?? 0.84;
  const nacY = opts.nacelleY ?? 0.27;
  const intakeZ = opts.intakeZ ?? -0.33;
  const exhaustZ = opts.exhaustZ ?? 0.85;
  const idleRpm = opts.idleRpm ?? 3.4;
  const maxRpm = opts.maxRpm ?? 26.0;
  const idleGain = opts.idleAudioGain ?? 0.008;
  const maxGain = opts.maxAudioGain ?? 0.032;
  const baseFreq = opts.baseFreq ?? 60;
  const maxFreq = opts.maxFreq ?? 176;

  return {
    id: 'twin_turbine_thruster',
    controlsEngineAudio: true,

    createState(): TwinTurbineThrusterState {
      return {
        poweredOn: false,
        manualOverride: null,
        intensity: 0,
        rpmRadPerSec: 0,
        rotorAngleL: 0,
        rotorAngleR: 0,
        jetTimer: 0.08,
        audioLoopActive: false,
      };
    },

    onActivate(state) {
      state.jetTimer = 0.06;
    },

    onDeactivate(state, ctx) {
      state.poweredOn = false;
      state.intensity = 0;
      state.rpmRadPerSec = 0;
      if (state.audioLoopActive) {
        ctx.audio?.stopBoatEngineLoop?.();
        state.audioLoopActive = false;
      }
    },

    update(
      state: TwinTurbineThrusterState,
      dt: number,
      _time: number,
      runtime: BoatRuntimeSnapshot,
      ctx: BoatSystemContext,
    ): void {
      const safeDt = Math.max(0, Math.min(0.05, dt));
      const spdNorm = Math.min(1.25, runtime.speed / Math.max(0.5, runtime.maxSpeed));

      const shouldRun =
        state.manualOverride !== null
          ? state.manualOverride && runtime.sailing
          : runtime.sailing;

      state.poweredOn = shouldRun;

      const targetIntensity = !shouldRun
        ? 0
        : runtime.anchored
          ? 0.14
          : Math.min(1.25, 0.22 + Math.max(spdNorm, runtime.throttle * 0.85) * 0.95);

      const spoolRate = targetIntensity > state.intensity ? 4.6 : 3.2;
      state.intensity += (targetIntensity - state.intensity) * (1 - Math.exp(-spoolRate * safeDt));
      if (state.intensity < 0.004) state.intensity = 0;

      // Synchronize turbine rotor angular velocity with operating intensity & boat speed
      const targetRpm = shouldRun
        ? idleRpm + (maxRpm - idleRpm) * Math.min(1.2, state.intensity)
        : 0;
      state.rpmRadPerSec += (targetRpm - state.rpmRadPerSec) * (1 - Math.exp(-6.0 * safeDt));
      if (state.rpmRadPerSec < 0.02) state.rpmRadPerSec = 0;

      state.rotorAngleL = (state.rotorAngleL + state.rpmRadPerSec * safeDt) % (Math.PI * 2);
      state.rotorAngleR = (state.rotorAngleR - state.rpmRadPerSec * safeDt) % (Math.PI * 2);

      // Twin exhaust water propulsion wash & cyan-white bubble stream
      if (shouldRun && !runtime.anchored && (runtime.speed > 0.28 || runtime.throttle > 0.2)) {
        state.jetTimer -= safeDt;
        if (state.jetTimer <= 0) {
          state.jetTimer = Math.max(0.065, 0.15 - Math.min(1, state.intensity) * 0.075);
          const fwdX = -Math.sin(runtime.yaw);
          const fwdZ = -Math.cos(runtime.yaw);
          const rightX = Math.cos(runtime.yaw);
          const rightZ = -Math.sin(runtime.yaw);

          for (const nx of [portX, stbdX]) {
            const wx = runtime.x + rightX * nx - fwdX * (exhaustZ + 0.12);
            const wz = runtime.z + rightZ * nx - fwdZ * (exhaustZ + 0.12);
            ctx.injectWaterFieldImpulse?.(
              wx,
              wz,
              -(0.22 + state.intensity * 0.30),
              0.68,
            );
            if (state.intensity > 0.32) {
              ctx.spawnSplashBurst?.(
                wx,
                0.09,
                wz,
                state.intensity > 0.85 ? 2 : 1,
                [0.44, 0.98, 1.0],
                1.15 + state.intensity * 0.95,
                'drop',
              );
            }
          }
        }
      }

      // Continuous mechanical turbine audio loop with spatial attenuation
      const audioCfg = {
        referenceDistance: 7.0,
        maxDistance: 28.0,
      };
      const { attenuation, pan } = computeBoatSpatialMix(
        {
          ...audioCfg,
          hullLap: { enabled: false, volume: 0, pitch: 1, idleInterval: 1, moveInterval: 1 },
          woodCreak: { enabled: false, volume: 0, pitch: 1, idleInterval: 1, stressInterval: 1 },
          riggingTap: { enabled: false, volume: 0, pitch: 1, idleInterval: 1, moveInterval: 1 },
          oarStroke: { enabled: false, minSpeed: 1 },
          engineLoop: { enabled: true, idleGain, maxGain, baseFreq, maxFreq },
          accelBurst: { enabled: false, accelThreshold: 1, volume: 0 },
        },
        runtime,
      );

      if (shouldRun && state.intensity > 0.02 && attenuation > 0.02) {
        const gainScale =
          idleGain + (maxGain - idleGain) * Math.min(1.15, state.intensity);
        ctx.audio?.setBoatEngineLoop?.({
          active: true,
          intensity: state.intensity,
          speedNorm: spdNorm,
          baseFreq,
          maxFreq,
          gainScale,
          pan,
          attenuation,
        });
        state.audioLoopActive = true;
      } else if (state.audioLoopActive) {
        ctx.audio?.stopBoatEngineLoop?.();
        state.audioLoopActive = false;
      }
    },

    render(
      state: TwinTurbineThrusterState,
      boatMat: ArrayLike<number>,
      bridge: BoatRenderBridge,
    ): void {
      const { meshes, tex, M, drawMesh, shadeMul, time } = bridge;
      const rotorMesh = meshes.tbStage7Rotor;
      if (!rotorMesh) return;

      const idleSpinL = bridge.docked ? 0.25 : state.rotorAngleL;
      const idleSpinR = bridge.docked ? -0.25 : state.rotorAngleR;
      const rotorTint: [number, number, number] = [
        1.05 * shadeMul,
        0.96 * shadeMul,
        0.78 * shadeMul,
      ];

      // Port & Starboard front intake rotors
      const portFrontMat = M.mul(
        boatMat,
        M.mul(
          M.tr(portX, nacY, intakeZ),
          M.mul(M.rz(idleSpinL), M.sc(0.76, 0.76, 0.85)),
        ),
      );
      const stbdFrontMat = M.mul(
        boatMat,
        M.mul(
          M.tr(stbdX, nacY, intakeZ),
          M.mul(M.rz(idleSpinR), M.sc(0.76, 0.76, 0.85)),
        ),
      );
      drawMesh(
        rotorMesh,
        tex.ancientBronze || tex.wood,
        portFrontMat,
        1,
        0,
        0,
        [0, 0],
        rotorTint,
        0,
        null,
        'brass',
      );
      drawMesh(
        rotorMesh,
        tex.ancientBronze || tex.wood,
        stbdFrontMat,
        1,
        0,
        0,
        [0, 0],
        rotorTint,
        0,
        null,
        'brass',
      );

      // Rear turbine exhaust spinners + dynamic Aether thruster glow modulation
      const glowBoost = bridge.docked
        ? 0.55
        : 0.75 + state.intensity * 0.75 + Math.sin(time * 11.0) * 0.12;
      const rearTint: [number, number, number] = [
        0.38 * glowBoost,
        1.32 * glowBoost,
        1.65 * glowBoost,
      ];
      const portRearMat = M.mul(
        boatMat,
        M.mul(
          M.tr(portX, nacY, exhaustZ - 0.05),
          M.mul(M.rz(-idleSpinL * 1.2), M.sc(0.62, 0.62, 0.7)),
        ),
      );
      const stbdRearMat = M.mul(
        boatMat,
        M.mul(
          M.tr(stbdX, nacY, exhaustZ - 0.05),
          M.mul(M.rz(-idleSpinR * 1.2), M.sc(0.62, 0.62, 0.7)),
        ),
      );
      drawMesh(
        rotorMesh,
        tex.robotCore || tex.ancientBronze,
        portRearMat,
        1,
        0,
        0,
        [0, 0],
        rearTint,
        0,
        null,
        'crystal',
      );
      drawMesh(
        rotorMesh,
        tex.robotCore || tex.ancientBronze,
        stbdRearMat,
        1,
        0,
        0,
        [0, 0],
        rearTint,
        0,
        null,
        'crystal',
      );
    },
  };
}
