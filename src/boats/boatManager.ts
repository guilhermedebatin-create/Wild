import type { GameState } from '../types';
import {
  buildBoatWorldMatrix,
  createInitialBoatAnimationState,
  renderBoatInstance,
  updateBoatAnimation,
} from './boatAnimation';
import {
  createInitialBoatAudioState,
  stopBoatAudio,
  updateBoatAudio,
} from './boatAudio';
import {
  computeHeroDeckWorldY,
  stepBoatFloatationAndMotion,
  type BoatFloatationPose,
  type BoatFloatationStepOutput,
  type WaterCurrentResult,
  type WaterSamplePointResult,
} from './boatFloatation';
import {
  getBoatPrefab,
  hasBoatPrefab,
  listAvailableBoatPrefabs,
  listBoatPrefabs,
  registerBoatPrefab,
} from './boatRegistry';
import type {
  BoatComponentEntry,
  BoatId,
  BoatInstance,
  BoatPrefabDef,
  BoatRenderBridge,
  BoatRuntimeSnapshot,
  BoatSystemContext,
} from './boatTypes';
import {
  resolveBoatWaterShaderParams,
  updateBoatWaterInteraction,
  type BoatWaterWakeShaderParams,
} from './boatWaterInteraction';
import type { TwinTurbineThrusterState } from './components/twinTurbineThruster';

/**
 * Resolves which boat ID should be active for a given game state,
 * preserving backwards compatibility with saves created prior to selectedBoatId.
 */
export function resolveDesiredBoatId(
  game: GameState,
  allowLockedOverride = false,
): BoatId {
  const explicit = (game as unknown as { selectedBoatId?: string | null }).selectedBoatId;
  if (explicit && hasBoatPrefab(explicit)) {
    const prefab = getBoatPrefab(explicit);
    if (allowLockedOverride || prefab.isUnlocked(game) || explicit === 'wood_starter') {
      return prefab.id;
    }
  }
  const turbinePrefab = getBoatPrefab('twin_turbine');
  if (turbinePrefab.isUnlocked(game)) {
    return 'twin_turbine';
  }
  return 'wood_starter';
}

export function createBoatInstance(
  boatId: BoatId,
  ctx?: BoatSystemContext,
): BoatInstance {
  const prefab = getBoatPrefab(boatId);
  const rawComps = prefab.createComponents ? prefab.createComponents() : [];
  const components: BoatComponentEntry[] = rawComps.map((comp) => {
    const state = comp.createState() as Record<string, unknown>;
    if (ctx && comp.onActivate) {
      comp.onActivate(state, ctx);
    }
    return { component: comp, state };
  });

  return {
    boatId: prefab.id,
    prefab,
    anim: createInitialBoatAnimationState(),
    audio: createInitialBoatAudioState(),
    water: {
      wakeTimer: 0,
      shoreRippleTimer: 0,
      propulsionTimer: 0,
    },
    components,
  };
}

export function destroyBoatInstance(
  instance: BoatInstance | null,
  ctx: BoatSystemContext,
): void {
  if (!instance) return;
  for (const entry of instance.components) {
    entry.component.onDeactivate?.(entry.state, ctx);
  }
  stopBoatAudio(ctx.audio, instance.audio);
}

/**
 * Central modular vessel manager (BoatManager).
 * Handles instantiation, clean switching (zero residual audio/rotors/state),
 * querying active vessel capabilities, and delegating floatation, water,
 * audio, and animation updates.
 */
export class BoatManager {
  private activeInstance: BoatInstance | null = null;
  private allowLockedDebugSelection = false;

  getActiveInstance(ctx: BoatSystemContext): BoatInstance {
    const desiredId = resolveDesiredBoatId(ctx.game, this.allowLockedDebugSelection);
    if (!this.activeInstance || this.activeInstance.boatId !== desiredId) {
      this.switchTo(desiredId, ctx);
    }
    return this.activeInstance!;
  }

  getActivePrefab(ctx: BoatSystemContext): BoatPrefabDef {
    return this.getActiveInstance(ctx).prefab;
  }

  getActiveBoatId(ctx: BoatSystemContext): BoatId {
    return this.getActiveInstance(ctx).boatId;
  }

  getAllPrefabs(): BoatPrefabDef[] {
    return listBoatPrefabs();
  }

  getAvailablePrefabs(game: GameState): BoatPrefabDef[] {
    return listAvailableBoatPrefabs(game);
  }

  /**
   * Switches the active vessel cleanly, deactivating any exclusive components
   * and continuous audio loops on the previous vessel before activating the new one.
   */
  selectBoat(
    boatId: BoatId,
    ctx: BoatSystemContext,
    opts: { forceUnlockForDebug?: boolean } = {},
  ): BoatInstance | null {
    if (!hasBoatPrefab(boatId)) return null;
    const targetPrefab = getBoatPrefab(boatId);
    const force = Boolean(opts.forceUnlockForDebug);
    if (!force && !targetPrefab.isUnlocked(ctx.game) && boatId !== 'wood_starter') {
      return null;
    }
    this.allowLockedDebugSelection = force;
    (ctx.game as unknown as { selectedBoatId: BoatId }).selectedBoatId = targetPrefab.id;
    return this.switchTo(targetPrefab.id, ctx);
  }

  private switchTo(boatId: BoatId, ctx: BoatSystemContext): BoatInstance {
    if (this.activeInstance) {
      destroyBoatInstance(this.activeInstance, ctx);
    }
    this.activeInstance = createBoatInstance(boatId, ctx);
    (ctx.game as unknown as { selectedBoatId: BoatId }).selectedBoatId =
      this.activeInstance.boatId;
    return this.activeInstance;
  }

  /**
   * Silences continuous loops & deactivates runtime effects when disembarking or resetting.
   */
  stopRuntimeEffects(ctx: BoatSystemContext): void {
    if (!this.activeInstance) {
      ctx.audio?.stopBoatEngineLoop?.();
      return;
    }
    for (const entry of this.activeInstance.components) {
      entry.component.onDeactivate?.(entry.state, ctx);
    }
    stopBoatAudio(ctx.audio, this.activeInstance.audio);
  }

  /**
   * Steps floatation, buoyancy, and hydrodynamic motion using the active vessel's config.
   */
  stepHydrodynamics(
    ctx: BoatSystemContext,
    boat: BoatFloatationPose,
    input: {
      wantX?: number;
      wantZ?: number;
      wantMag?: number;
      anchored?: boolean;
      maxSpeed?: number;
    },
    dt: number,
    time: number,
    hooks: {
      wind?: { strength?: number; gust?: number };
      sampleWaterField: (wx: number, wz: number) => WaterSamplePointResult;
      sampleWaterCurrent: (wx: number, wz: number, time: number) => WaterCurrentResult;
      clampPosition?: (nx: number, nz: number, radius: number) => { x: number; z: number };
    },
  ): BoatFloatationStepOutput {
    const inst = this.getActiveInstance(ctx);
    const out = stepBoatFloatationAndMotion({
      boat,
      floatation: inst.prefab.floatation,
      movement: inst.prefab.movement,
      wantX: input.wantX,
      wantZ: input.wantZ,
      wantMag: input.wantMag,
      anchored: input.anchored,
      maxSpeedOverride: input.maxSpeed,
      dt,
      time,
      wind: hooks.wind,
      sampleWaterField: hooks.sampleWaterField,
      sampleWaterCurrent: hooks.sampleWaterCurrent,
      clampPosition: hooks.clampPosition,
    });

    // Mirror secondary articulation values onto legacy boat state fields for compatibility
    const runtimeSnap: BoatRuntimeSnapshot = {
      x: boat.x,
      y: boat.y ?? inst.prefab.floatation.baseWaterlineY,
      z: boat.z,
      vx: boat.vx,
      vz: boat.vz,
      speed: out.speed,
      maxSpeed: inst.prefab.movement.maxSpeed,
      throttle: input.wantMag ?? 0,
      yaw: boat.yaw,
      yawRate: out.yawRate,
      pitch: out.pitch,
      roll: out.roll,
      bob: out.bob,
      anchored: Boolean(input.anchored),
      sailing: true,
      inCanyonShore: false,
    };
    updateBoatAnimation(inst, dt, time, runtimeSnap, ctx);
    boat.rudderAngle = inst.anim.rudderAngle;
    boat.lanternSwingX = inst.anim.lanternSwingX;
    boat.lanternSwingZ = inst.anim.lanternSwingZ;

    return out;
  }

  /**
   * Steps water interaction, audio, and exclusive components during gameplay ticks.
   */
  updateGameplaySystems(
    ctx: BoatSystemContext,
    dt: number,
    _time: number,
    runtime: BoatRuntimeSnapshot,
    pausedOrModal = false,
  ): void {
    const inst = this.getActiveInstance(ctx);
    // Keep boat.oarPhase synced with shared BoatAnimation state
    const gameBoat = ctx.game.boat as unknown as {
      oarPhase?: number;
      rudderAngle?: number;
      lanternSwingX?: number;
      lanternSwingZ?: number;
    };
    gameBoat.oarPhase = inst.anim.oarPhase;
    gameBoat.rudderAngle = inst.anim.rudderAngle;
    gameBoat.lanternSwingX = inst.anim.lanternSwingX;
    gameBoat.lanternSwingZ = inst.anim.lanternSwingZ;

    updateBoatWaterInteraction(inst, dt, runtime, ctx);
    updateBoatAudio(inst, dt, runtime, ctx.audio, pausedOrModal);
  }

  buildWorldMatrix(
    ctx: BoatSystemContext,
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
    const inst = this.getActiveInstance(ctx);
    return buildBoatWorldMatrix(inst, M, pose);
  }

  renderBoat(
    ctx: BoatSystemContext,
    boatMat: ArrayLike<number>,
    lanternTint: [number, number, number],
    bridge: BoatRenderBridge,
    motionState?: { speed?: number; yaw?: number; vx?: number; vz?: number },
  ): void {
    const inst = this.getActiveInstance(ctx);
    renderBoatInstance(inst, boatMat, lanternTint, bridge, motionState);
  }

  renderPlanarReflection(
    ctx: BoatSystemContext,
    reflBoatMat: ArrayLike<number>,
    bridge: Pick<BoatRenderBridge, 'meshes' | 'tex' | 'drawMesh'>,
  ): void {
    const inst = this.getActiveInstance(ctx);
    for (const part of inst.prefab.visual.parts) {
      if (!part.reflectInWater) continue;
      const meshObj = bridge.meshes[part.meshKey];
      if (!meshObj) continue;
      const texImg =
        bridge.tex[part.textureKey] ||
        (part.fallbackTextureKey ? bridge.tex[part.fallbackTextureKey] : null) ||
        bridge.tex.wood;
      bridge.drawMesh(
        meshObj,
        texImg,
        reflBoatMat,
        1,
        0,
        0,
        [0, 0],
        part.baseTint ?? [1, 1, 1],
        0,
        null,
        part.material ?? 'wood',
      );
    }
  }

  renderShadowCasters(
    ctx: BoatSystemContext,
    shBoatMat: ArrayLike<number>,
    meshes: Record<string, unknown>,
    drawCaster: (mesh: unknown, mat: ArrayLike<number>) => void,
  ): void {
    const inst = this.getActiveInstance(ctx);
    for (const part of inst.prefab.visual.parts) {
      if (!part.castShadow) continue;
      const meshObj = meshes[part.meshKey];
      if (meshObj) drawCaster(meshObj, shBoatMat);
    }
  }

  getLightWorldPos(
    ctx: BoatSystemContext,
    boatX: number,
    boatY: number,
    boatZ: number,
    boatYaw: number,
    liveBob = 0,
  ): { x: number; y: number; z: number; color: [number, number, number]; radius: number } {
    const prefab = this.getActivePrefab(ctx);
    const [lx, ly, lz] = prefab.visual.lightAnchorLocal;
    const c = Math.cos(boatYaw);
    const s = Math.sin(boatYaw);
    return {
      x: boatX + lx * c + lz * s,
      y: boatY + ly + liveBob,
      z: boatZ - lx * s + lz * c,
      color: prefab.visual.lightColor,
      radius: prefab.visual.lightRadius,
    };
  }

  getHeroDeckWorldY(
    ctx: BoatSystemContext,
    liveBob: number,
    isFishingOrActiveState: boolean,
  ): number {
    const prefab = this.getActivePrefab(ctx);
    const boatY = (ctx.game as unknown as { boat?: { y?: number } }).boat?.y;
    const climbDelta =
      typeof boatY === 'number' && Number.isFinite(boatY)
        ? Math.max(0, boatY - prefab.floatation.baseWaterlineY)
        : 0;
    return computeHeroDeckWorldY(prefab.floatation, liveBob, isFishingOrActiveState) + climbDelta;
  }

  getWaterShaderWakeParams(
    ctx: BoatSystemContext,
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
    const inst = this.getActiveInstance(ctx);
    return resolveBoatWaterShaderParams(inst, opts);
  }

  /**
   * Returns a specific exclusive component state on the active boat (if present),
   * e.g., `'twin_turbine_thruster'` on Boat 02 (`null` on Boat 01).
   */
  getComponentState<T = Record<string, unknown>>(
    ctx: BoatSystemContext,
    componentId: string,
  ): T | null {
    const inst = this.getActiveInstance(ctx);
    const found = inst.components.find((c) => c.component.id === componentId);
    return found ? (found.state as unknown as T) : null;
  }

  /**
   * Allows gameplay or debug inspector to toggle Boat 02's turbines on/off
   * (no-op returning false if the active boat has no TwinTurbineThruster component).
   */
  setTurbinePowerOverride(
    ctx: BoatSystemContext,
    override: boolean | null,
  ): boolean {
    const st = this.getComponentState<TwinTurbineThrusterState>(
      ctx,
      'twin_turbine_thruster',
    );
    if (!st) return false;
    st.manualOverride = override;
    if (override === false) {
      st.poweredOn = false;
      st.intensity = 0;
      ctx.audio?.stopBoatEngineLoop?.();
      st.audioLoopActive = false;
    }
    return true;
  }
}

export const boatManager = new BoatManager();

export {
  registerBoatPrefab,
  getBoatPrefab,
  hasBoatPrefab,
  listBoatPrefabs,
  listAvailableBoatPrefabs,
};
