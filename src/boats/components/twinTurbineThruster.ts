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
  /** Stern condenser pressure governor flywheel angle (radians) */
  flywheelAngle: number;
  /** Smoothed normalized longitudinal acceleration */
  accelNorm: number;
  /** Previous frame speed for acceleration delta */
  prevSpeed: number;
  /** Timer for twin exhaust water impulses & white-aqua spray droplets */
  jetTimer: number;
  /** Timer for gentle at-rest contact ripples */
  idleRippleTimer: number;
  /** Cooldown timestamp (s) for acceleration surge rev */
  lastBoostTime: number;
  /** Previous powered state for start/stop sound transitions */
  wasRunning: boolean;
  /** Whether continuous turbine audio loop is currently active */
  audioLoopActive: boolean;
}

export interface TwinTurbineThrusterOptions {
  portNacelleX?: number;
  starboardNacelleX?: number;
  nacelleY?: number;
  intakeZ?: number;
  exhaustZ?: number;
  governorPos?: [number, number, number];
  idleRpm?: number;
  maxRpm?: number;
  idleAudioGain?: number;
  maxAudioGain?: number;
  baseFreq?: number;
  maxFreq?: number;
}

/**
 * Exclusive propulsion component for Boat 02 (Wild Arms 2 Twin-Rear-Turbine Vessel).
 * Controls symmetrical rear counter-rotating 8-blade rotors, stern governor flywheel,
 * smooth acceleration/speed-linked RPM spooling, converging twin water wakes,
 * restrained internal energy glow, and dual-engine spatial audio transitions.
 */
export function createTwinTurbineThrusterComponent(
  opts: TwinTurbineThrusterOptions = {},
): BoatExclusiveComponent<TwinTurbineThrusterState> {
  const portX = opts.portNacelleX ?? -0.88;
  const stbdX = opts.starboardNacelleX ?? 0.88;
  const nacY = opts.nacelleY ?? 0.44;
  const intakeZ = opts.intakeZ ?? 0.34;
  const exhaustZ = opts.exhaustZ ?? 1.40;
  const govPos: [number, number, number] = opts.governorPos ?? [0, 0.63, 1.02];
  const idleRpm = opts.idleRpm ?? 3.6;
  const maxRpm = opts.maxRpm ?? 28.5;
  const idleGain = opts.idleAudioGain ?? 0.008;
  const maxGain = opts.maxAudioGain ?? 0.030;
  const baseFreq = opts.baseFreq ?? 58;
  const maxFreq = opts.maxFreq ?? 172;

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
        flywheelAngle: 0,
        accelNorm: 0,
        prevSpeed: 0,
        jetTimer: 0.08,
        idleRippleTimer: 0.45,
        lastBoostTime: -10,
        wasRunning: false,
        audioLoopActive: false,
      };
    },

    onActivate(state) {
      state.jetTimer = 0.06;
      state.idleRippleTimer = 0.35;
      state.wasRunning = false;
    },

    onDeactivate(state, ctx) {
      state.poweredOn = false;
      state.wasRunning = false;
      state.intensity = 0;
      state.rpmRadPerSec = 0;
      state.accelNorm = 0;
      if (state.audioLoopActive) {
        ctx.audio?.stopBoatEngineLoop?.();
        state.audioLoopActive = false;
      }
    },

    update(
      state: TwinTurbineThrusterState,
      dt: number,
      time: number,
      runtime: BoatRuntimeSnapshot,
      ctx: BoatSystemContext,
    ): void {
      const safeDt = Math.max(0, Math.min(0.05, dt));
      const spdNorm = Math.min(1.25, runtime.speed / Math.max(0.5, runtime.maxSpeed));

      const rawAccel = safeDt > 1e-4 ? (runtime.speed - state.prevSpeed) / safeDt : 0;
      state.prevSpeed = runtime.speed;
      const targetAccelNorm = Math.max(-0.5, Math.min(1.0, rawAccel / 4.2));
      state.accelNorm += (targetAccelNorm - state.accelNorm) * (1 - Math.exp(-7.5 * safeDt));

      const shouldRun =
        state.manualOverride !== null
          ? state.manualOverride && runtime.sailing
          : runtime.sailing;

      state.poweredOn = shouldRun;

      const targetIntensity = !shouldRun
        ? 0
        : runtime.anchored
          ? 0.14
          : Math.min(
              1.25,
              0.22 +
                Math.max(spdNorm, runtime.throttle * 0.82) * 0.86 +
                Math.max(0, state.accelNorm) * 0.22,
            );

      const spoolRate = targetIntensity > state.intensity ? 4.2 : 1.95;
      state.intensity += (targetIntensity - state.intensity) * (1 - Math.exp(-spoolRate * safeDt));
      if (state.intensity < 0.004) state.intensity = 0;

      // Smoothly relate turbine rotor RPM to speed, throttle & acceleration
      const targetRpm = shouldRun
        ? idleRpm + (maxRpm - idleRpm) * Math.min(1.22, state.intensity)
        : 0;
      const rpmRate = targetRpm > state.rpmRadPerSec ? 5.2 : 2.3;
      state.rpmRadPerSec += (targetRpm - state.rpmRadPerSec) * (1 - Math.exp(-rpmRate * safeDt));
      if (state.rpmRadPerSec < 0.02) state.rpmRadPerSec = 0;

      state.rotorAngleL = (state.rotorAngleL + state.rpmRadPerSec * safeDt) % (Math.PI * 2);
      state.rotorAngleR = (state.rotorAngleR - state.rpmRadPerSec * safeDt) % (Math.PI * 2);
      state.flywheelAngle =
        (state.flywheelAngle + state.rpmRadPerSec * 0.58 * safeDt) % (Math.PI * 2);

      const fwdX = -Math.sin(runtime.yaw);
      const fwdZ = -Math.cos(runtime.yaw);
      const rightX = Math.cos(runtime.yaw);
      const rightZ = -Math.sin(runtime.yaw);

      // Twin independent rear-turbine wakes converging progressively behind the hull
      if (shouldRun && !runtime.anchored && (runtime.speed > 0.25 || runtime.throttle > 0.16)) {
        state.jetTimer -= safeDt;
        if (state.jetTimer <= 0) {
          state.jetTimer = Math.max(0.065, 0.16 - Math.min(1, state.intensity) * 0.085);
          for (const nx of [portX, stbdX]) {
            const wx = runtime.x + rightX * nx - fwdX * (exhaustZ + 0.14);
            const wz = runtime.z + rightZ * nx - fwdZ * (exhaustZ + 0.14);
            ctx.injectWaterFieldImpulse?.(
              wx,
              wz,
              -(0.20 + state.intensity * 0.26),
              0.66,
            );
            // Secondary converging wake sample ~1.25m aft, blending left/right streams toward center
            const convX = runtime.x + rightX * (nx * 0.42) - fwdX * (exhaustZ + 1.25);
            const convZ = runtime.z + rightZ * (nx * 0.42) - fwdZ * (exhaustZ + 1.25);
            ctx.injectWaterFieldImpulse?.(
              convX,
              convZ,
              -(0.11 + state.intensity * 0.15),
              0.92,
            );
            // Clean white-aqua water spray droplets (no fire or smoke)
            if (state.intensity > 0.28) {
              ctx.spawnSplashBurst?.(
                wx,
                0.08,
                wz,
                state.intensity > 0.85 ? 2 : 1,
                [0.74, 0.96, 0.99],
                1.10 + state.intensity * 0.88,
                'drop',
              );
            }
          }
        }
      } else if (runtime.sailing) {
        // At rest: gentle low-amplitude waterline contact ripples only
        state.idleRippleTimer -= safeDt;
        if (state.idleRippleTimer <= 0) {
          state.idleRippleTimer = 1.05 + Math.random() * 0.45;
          for (const nx of [portX * 0.85, stbdX * 0.85]) {
            const wx = runtime.x + rightX * nx - fwdX * (exhaustZ * 0.72);
            const wz = runtime.z + rightZ * nx - fwdZ * (exhaustZ * 0.72);
            ctx.injectWaterFieldImpulse?.(wx, wz, -0.06, 0.55);
          }
        }
      }

      // Spatial dual-engine audio transitions & continuous stereo loop
      const audioCfg = {
        referenceDistance: 7.5,
        maxDistance: 28.0,
        hullLap: { enabled: false, volume: 0, pitch: 1, idleInterval: 1, moveInterval: 1 },
        woodCreak: { enabled: false, volume: 0, pitch: 1, idleInterval: 1, stressInterval: 1 },
        riggingTap: { enabled: false, volume: 0, pitch: 1, idleInterval: 1, moveInterval: 1 },
        oarStroke: { enabled: false, minSpeed: 1 },
        engineLoop: { enabled: true, idleGain, maxGain, baseFreq, maxFreq },
        accelBurst: { enabled: false, accelThreshold: 1, volume: 0 },
      };
      const { attenuation, pan } = computeBoatSpatialMix(audioCfg, runtime);

      if (shouldRun && !state.wasRunning && attenuation > 0.04) {
        ctx.audio?.playTurbineTransition?.('start', 0.72 * attenuation, pan);
      } else if (!shouldRun && state.wasRunning && attenuation > 0.04) {
        ctx.audio?.playTurbineTransition?.('stop', 0.65 * attenuation, pan);
      } else if (
        shouldRun &&
        !runtime.anchored &&
        state.accelNorm > 0.56 &&
        time - state.lastBoostTime > 1.4 &&
        attenuation > 0.05
      ) {
        state.lastBoostTime = time;
        ctx.audio?.playTurbineTransition?.('boost', 0.68 * attenuation, pan);
      }
      state.wasRunning = shouldRun;

      if (state.intensity > 0.015 && attenuation > 0.02 && runtime.sailing) {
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
          dualEngine: true,
          dualDetune: 0.028,
          dualStereoSpread: 0.20,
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
      const rotorMesh = meshes.turbineBoatRotor || meshes.tbStage7Rotor;
      if (!rotorMesh) return;

      const idleSpinL = bridge.docked ? 0.28 : state.rotorAngleL;
      const idleSpinR = bridge.docked ? -0.28 : state.rotorAngleR;
      const rotorTex = tex.turbineMetalTex || tex.ancientBronze || tex.wood;
      const rotorTint: [number, number, number] = [
        1.04 * shadeMul,
        0.96 * shadeMul,
        0.84 * shadeMul,
      ];

      // Port & Starboard sculpted 8-blade front intake rotors inside deep cowls
      const portFrontMat = M.mul(
        boatMat,
        M.mul(
          M.tr(portX, nacY, intakeZ + 0.06),
          M.mul(M.rz(idleSpinL), M.sc(0.92, 0.92, 0.95)),
        ),
      );
      const stbdFrontMat = M.mul(
        boatMat,
        M.mul(
          M.tr(stbdX, nacY, intakeZ + 0.06),
          M.mul(M.rz(idleSpinR), M.sc(0.92, 0.92, 0.95)),
        ),
      );
      drawMesh(rotorMesh, rotorTex, portFrontMat, 1, 0, 0, [0, 0], rotorTint, 0, null, 'metal');
      drawMesh(rotorMesh, rotorTex, stbdFrontMat, 1, 0, 0, [0, 0], rotorTint, 0, null, 'metal');

      // Rear exhaust rotors + restrained internal energy pulse (zero neon overload)
      const pulse = bridge.docked
        ? 0.56
        : 0.68 + Math.min(0.45, state.intensity * 0.36) + Math.sin(time * 6.5) * 0.08;
      const rearTint: [number, number, number] = [
        0.48 * pulse,
        0.96 * pulse,
        1.08 * pulse,
      ];
      const portRearMat = M.mul(
        boatMat,
        M.mul(
          M.tr(portX, nacY, exhaustZ - 0.12),
          M.mul(M.rz(-idleSpinL * 1.15), M.sc(0.84, 0.84, 0.88)),
        ),
      );
      const stbdRearMat = M.mul(
        boatMat,
        M.mul(
          M.tr(stbdX, nacY, exhaustZ - 0.12),
          M.mul(M.rz(-idleSpinR * 1.15), M.sc(0.84, 0.84, 0.88)),
        ),
      );
      drawMesh(
        rotorMesh,
        tex.ancientBronze || rotorTex,
        portRearMat,
        1,
        0,
        0,
        [0, 0],
        rearTint,
        0,
        null,
        'brass',
      );
      drawMesh(
        rotorMesh,
        tex.ancientBronze || rotorTex,
        stbdRearMat,
        1,
        0,
        0,
        [0, 0],
        rearTint,
        0,
        null,
        'brass',
      );

      // Stern condenser pressure governor flywheel rotating smoothly in sync with RPM
      if (meshes.turbineBoatGovernor) {
        const govSpin = bridge.docked ? 0.35 : state.flywheelAngle;
        const govMat = M.mul(
          boatMat,
          M.mul(
            M.tr(govPos[0], govPos[1], govPos[2]),
            M.mul(M.ry(Math.PI * 0.5), M.rz(govSpin)),
          ),
        );
        drawMesh(
          meshes.turbineBoatGovernor,
          tex.ancientBronze || rotorTex,
          govMat,
          1,
          0,
          0,
          [0, 0],
          [1.02 * shadeMul, 0.92 * shadeMul, 0.72 * shadeMul],
          0,
          null,
          'brass',
        );
      }
    },
  };
}
