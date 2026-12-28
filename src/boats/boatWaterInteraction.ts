import type {
  BoatInstance,
  BoatRuntimeSnapshot,
  BoatSystemContext,
  BoatWaterConfig,
} from './boatTypes';

export interface BoatWaterWakeShaderParams {
  posX: number;
  posZ: number;
  fwdX: number;
  fwdZ: number;
  speedNorm: number;
  activeFlag: number;
}

/**
 * Shared reusable BoatWaterInteraction system.
 * Drives dynamic heightfield impulses, shoreline contact ripples, bow/flank spray droplets,
 * and propulsion bubble wash while reusing the project's existing water shader & GPU particles.
 */
export function updateBoatWaterInteraction(
  instance: BoatInstance,
  dt: number,
  runtime: BoatRuntimeSnapshot,
  ctx: BoatSystemContext,
): void {
  const cfg: BoatWaterConfig = instance.prefab.water;
  const state = instance.water;
  const safeDt = Math.max(0, Math.min(0.05, dt));

  if (state.shoreRippleTimer > 0) {
    state.shoreRippleTimer = Math.max(0, state.shoreRippleTimer - safeDt);
  }
  if (state.propulsionTimer > 0) {
    state.propulsionTimer = Math.max(0, state.propulsionTimer - safeDt);
  }

  if (!runtime.sailing || runtime.anchored || runtime.speed <= 0.05) {
    return;
  }

  const spd = runtime.speed;
  const spdNorm = Math.min(1.25, spd / Math.max(0.5, runtime.maxSpeed));
  const fwdX = -Math.sin(runtime.yaw);
  const fwdZ = -Math.cos(runtime.yaw);
  const rightX = Math.cos(runtime.yaw);
  const rightZ = -Math.sin(runtime.yaw);

  state.wakeTimer -= safeDt;
  if (spd > 0.25 && state.wakeTimer <= 0) {
    const intervalSpan = Math.max(0, cfg.wakeIntervalBase - cfg.wakeIntervalMin);
    state.wakeTimer = Math.max(
      0.06,
      cfg.wakeIntervalBase - Math.min(1, spdNorm) * intervalSpan,
    );

    const bowDist = -cfg.impulseOffsets.bowZ;
    const sternDist = cfg.impulseOffsets.sternZ;
    const flankDist = cfg.impulseOffsets.flankX;

    const bowX = runtime.x + fwdX * bowDist;
    const bowZ = runtime.z + fwdZ * bowDist;
    const sternX = runtime.x - fwdX * sternDist;
    const sternZ = runtime.z - fwdZ * sternDist;
    const portX = runtime.x - rightX * flankDist;
    const portZ = runtime.z - rightZ * flankDist;
    const stbdX = runtime.x + rightX * flankDist;
    const stbdZ = runtime.z + rightZ * flankDist;

    if (ctx.injectWaterFieldImpulse) {
      const k = cfg.wakeIntensity;
      ctx.injectWaterFieldImpulse(
        bowX,
        bowZ,
        (cfg.bowImpulseStrength + spdNorm * 0.32) * k,
        0.86,
      );
      ctx.injectWaterFieldImpulse(
        sternX,
        sternZ,
        -(cfg.sternImpulseStrength + spdNorm * 0.30) * k,
        1.06,
      );
      ctx.injectWaterFieldImpulse(
        portX,
        portZ,
        (cfg.flankImpulseStrength + spdNorm * 0.16) * k,
        0.74,
      );
      ctx.injectWaterFieldImpulse(
        stbdX,
        stbdZ,
        (cfg.flankImpulseStrength + spdNorm * 0.16) * k,
        0.74,
      );
    }

    if (ctx.spawnSplashBurst && spd >= cfg.spraySpeedThreshold) {
      ctx.spawnSplashBurst(
        bowX + rightX * 0.34,
        0.08,
        bowZ + rightZ * 0.34,
        cfg.sprayCount,
        cfg.sprayColor,
        cfg.sprayVelocity,
        'drop',
      );
      ctx.spawnSplashBurst(
        bowX - rightX * 0.34,
        0.08,
        bowZ - rightZ * 0.34,
        cfg.sprayCount,
        cfg.sprayColor,
        cfg.sprayVelocity,
        'drop',
      );
      if (spd >= cfg.sideSpraySpeedThreshold) {
        ctx.spawnSplashBurst(
          portX,
          0.07,
          portZ,
          1,
          cfg.sprayColor,
          cfg.sprayVelocity * 0.72,
          'drop',
        );
        ctx.spawnSplashBurst(
          stbdX,
          0.07,
          stbdZ,
          1,
          cfg.sprayColor,
          cfg.sprayVelocity * 0.72,
          'drop',
        );
      }
    }

    if (runtime.inCanyonShore && state.shoreRippleTimer <= 0) {
      state.shoreRippleTimer = 0.42;
      const shX = runtime.x + rightX * (flankDist + 0.14);
      const shZ = runtime.z + rightZ * (flankDist + 0.14);
      ctx.injectWaterFieldImpulse?.(shX, shZ, 0.34 * cfg.wakeIntensity, 1.15);
    }
  }

  // Generic propulsion wash stream (if configured on the prefab and not overridden)
  const wash = cfg.propulsionWash;
  if (wash && wash.enabled && wash.nozzles.length > 0 && state.propulsionTimer <= 0) {
    if (spd > 0.35 || runtime.throttle > 0.2) {
      state.propulsionTimer = Math.max(0.07, 0.16 - Math.min(1, spdNorm) * 0.08);
      for (const [nx, ny, nz] of wash.nozzles) {
        const wx = runtime.x + rightX * nx - fwdX * nz;
        const wz = runtime.z + rightZ * nx - fwdZ * nz;
        ctx.injectWaterFieldImpulse?.(
          wx,
          wz,
          -wash.impulseStrength * (0.45 + spdNorm * 0.55),
          0.65,
        );
        if (wash.particleCount > 0) {
          ctx.spawnSplashBurst?.(
            wx,
            ny,
            wz,
            wash.particleCount,
            wash.bubbleColor,
            1.1 + spdNorm * 0.85,
            'drop',
          );
        }
      }
    }
  }
}

/**
 * Computes water shader wake uniforms (uWaterWake / uWaterWakeMeta) for either
 * the actively sailing boat or the moored boat at the pier.
 */
export function resolveBoatWaterShaderParams(
  instance: BoatInstance,
  opts: {
    sailing: boolean;
    mooredInCanyon: boolean;
    boatX: number;
    boatZ: number;
    boatYaw: number;
    boatSpeed: number;
    mooredX: number;
    mooredZ: number;
    mooredYaw?: number;
  },
): BoatWaterWakeShaderParams {
  const cfg = instance.prefab.water;
  const mooredYaw = opts.mooredYaw ?? 0.06;
  const yaw = opts.sailing ? opts.boatYaw : mooredYaw;
  const posX = opts.sailing ? opts.boatX : opts.mooredX;
  const posZ = opts.sailing ? opts.boatZ : opts.mooredZ;
  const maxRef = Math.max(1.0, instance.prefab.movement.maxSpeed);
  const rawSpdNorm = opts.sailing ? opts.boatSpeed / maxRef : 0;
  const speedNorm = opts.sailing
    ? Math.min(1.45, rawSpdNorm * cfg.wakeIntensity)
    : 0.0;

  return {
    posX,
    posZ,
    fwdX: -Math.sin(yaw),
    fwdZ: -Math.cos(yaw),
    speedNorm,
    activeFlag: opts.sailing || opts.mooredInCanyon ? (cfg.waterWakeMode ?? 1.0) : 0.0,
  };
}
