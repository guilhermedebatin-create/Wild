import type { BoatPrefabDef } from '../boatTypes';
import { createTwinTurbineThrusterComponent } from '../components/twinTurbineThruster';

/**
 * Prefab Independente — Barco 02 (Wild Arms 2 Redesign):
 * Embarcação avançada de exploração em madeira escura artesanal e engenharia steampunk
 * (aço escovado, latão envelhecido, cobre oxidado e runas antigas sutis),
 * com proa hidrodinâmica, convés central amplo para pesca e duas turbinas traseiras simétricas.
 */
export const TWIN_TURBINE_BOAT_PREFAB: BoatPrefabDef = {
  id: 'twin_turbine',
  name: 'Barco Escalador de Duas Turbinas',
  shortName: 'Barco 02 • Turbinas',
  icon: '🚀',
  description:
    'Embarcação avançada de Filgaia em madeira escura, latão e cobre oxidado com duas turbinas traseiras de Éter.',

  isUnlocked: (game) => {
    const installed = (
      game as unknown as { pastFragments?: { installed?: unknown[] } }
    ).pastFragments?.installed;
    return Array.isArray(installed) && installed.length >= 10;
  },

  movement: {
    maxSpeed: 6.95,
    accelRate: 3.25,
    decelRate: 2.55,
    lateralGrip: 6.2,
    turnSpeed: 6.2,
    turnBankGain: 0.026,
    collisionRadius: 1.22,
    canClimbWaterfall: true,
  },

  floatation: {
    baseWaterlineY: 0.08,
    deckHeightLocal: 0.16,
    centerOfMassOffset: [0.0, -0.02, 0.08],
    buoyancyPoints: {
      bow: { x: 0.0, z: -1.66, weight: 1.1 },
      stern: { x: 0.0, z: 1.28, weight: 1.25 },
      port: { x: -0.90, z: 0.18, weight: 1.2 },
      starboard: { x: 0.90, z: 0.18, weight: 1.2 },
      extra: [
        { x: -0.58, z: -0.92, weight: 0.85 },
        { x: 0.58, z: -0.92, weight: 0.85 },
      ],
    },
    // Higher stability & firmer damping than Boat 01 while preserving natural wave response
    bobIntensity: 0.70,
    waveFieldGain: 0.68,
    pitchGain: 0.34,
    rollGain: 0.38,
    attitudeStiffness: 8.8,
    maxPitch: 0.13,
    maxRoll: 0.135,
    anchoredDamping: 8.6,
    anchoredMaxTilt: 0.018,
    fishingBobScale: 0.48,
  },

  water: {
    wakeIntensity: 1.32,
    wakeIntervalBase: 0.16,
    wakeIntervalMin: 0.075,
    impulseOffsets: {
      bowZ: -1.66,
      sternZ: 1.30,
      flankX: 0.86,
    },
    bowImpulseStrength: 0.36,
    sternImpulseStrength: 0.28,
    flankImpulseStrength: 0.18,
    spraySpeedThreshold: 0.82,
    sideSpraySpeedThreshold: 1.48,
    sprayCount: 3,
    sprayVelocity: 1.78,
    sprayColor: [0.76, 0.97, 1.0],
    waterWakeMode: 2,
  },

  audio: {
    referenceDistance: 7.5,
    maxDistance: 28.0,
    hullLap: {
      enabled: true,
      volume: 0.90,
      pitch: 0.86,
      idleInterval: 1.9,
      moveInterval: 0.50,
    },
    woodCreak: {
      enabled: true,
      volume: 0.48,
      pitch: 0.82,
      idleInterval: 6.8,
      stressInterval: 3.1,
    },
    riggingTap: {
      enabled: true,
      volume: 0.60,
      pitch: 1.24,
      idleInterval: 6.0,
      moveInterval: 2.5,
    },
    oarStroke: {
      enabled: false,
      minSpeed: 99,
    },
    engineLoop: {
      enabled: true,
      idleGain: 0.008,
      maxGain: 0.030,
      baseFreq: 58,
      maxFreq: 172,
    },
    accelBurst: {
      enabled: true,
      accelThreshold: 2.9,
      volume: 0.80,
    },
  },

  animation: {
    oarRollAmp: 0,
    speedTrimPitchGain: 0.0045,
    maxSpeedTrimPitch: 0.028,
    oars: {
      enabled: false,
      phaseRate: 0,
      stowedYaw: 0,
      stowedDip: 0,
      rowYawBase: 0,
      rowYawSweep: 0,
      rowDipBase: 0,
      rowDipSweep: 0,
    },
    rudder: {
      enabled: true,
      pivot: [0, 0.22, 1.32],
      yawRateGain: 0.46,
      maxAngle: 0.56,
      idleSwayAmp: 0.032,
      idleSwayFreq: 0.95,
    },
    hangingAccessory: {
      enabled: false,
      pivot: [0, 0.68, -1.70],
      pitchSwingGain: 0,
      rollSwingGain: 0,
      maxSwing: 0,
      idleSwayAmp: 0,
    },
  },

  visual: {
    shadowFootprint: [2.25, 3.45, 0.62],
    lightAnchorLocal: [0.0, 0.72, -1.72],
    lightColor: [0.92, 0.92, 0.86],
    lightRadius: 8.6,
    parts: [
      {
        id: 'turbine_hull',
        meshKey: 'turbineBoatHull',
        textureKey: 'turbineHullWc',
        fallbackTextureKey: 'boatWoodWc',
        material: 'wood',
        surfaceEffect: 'peeling_paint',
        tintMode: 'hull',
        baseTint: [0.96, 0.95, 0.94],
        reflectInWater: true,
        castShadow: true,
      },
      {
        id: 'turbine_nacelles',
        meshKey: 'turbineBoatNacelles',
        textureKey: 'turbineMetalTex',
        fallbackTextureKey: 'ralineMetal',
        material: 'metal',
        tintMode: 'neutral',
        baseTint: [0.94, 0.98, 1.02],
        reflectInWater: true,
        castShadow: true,
      },
      {
        id: 'turbine_bronzework',
        meshKey: 'turbineBoatBronzework',
        textureKey: 'ancientBronze',
        material: 'brass',
        tintMode: 'trim',
        reflectInWater: true,
      },
      {
        id: 'turbine_copper_manifolds',
        meshKey: 'turbineBoatCopper',
        textureKey: 'turbineCopperTex',
        fallbackTextureKey: 'ancientBronze',
        material: 'brass',
        tintMode: 'neutral',
        baseTint: [0.98, 0.98, 0.96],
        reflectInWater: true,
      },
      {
        id: 'turbine_aether_core',
        meshKey: 'turbineBoatCore',
        textureKey: 'robotCore',
        material: 'crystal',
        tintMode: 'core_pulse',
        baseTint: [0.44, 0.96, 1.06],
      },
      {
        id: 'turbine_rudder',
        meshKey: 'turbineBoatRudder',
        textureKey: 'ancientBronze',
        material: 'brass',
        tintMode: 'trim',
        articulation: 'rudder',
        pivot: [0, 0.22, 1.32],
      },
      {
        id: 'turbine_headlamp',
        meshKey: 'turbineBoatHeadlamp',
        textureKey: 'lantern',
        material: 'brass',
        tintMode: 'lantern',
        baseTint: [1.04, 1.02, 0.94],
        articulation: 'fixed_lamp',
        pivot: [0, 0.68, -1.70],
      },
    ],
    pennant: {
      enabled: true,
      textureKey: 'turbinePennantTex',
      fallbackTextureKey: 'boatPennantTex',
      mastTopLocal: [0.52, 1.08, 1.22],
      cols: 5,
      rows: 3,
      width: 0.60,
      height: 0.25,
      gravity: -2.0,
      turbulenceBase: 2.5,
    },
  },

  createComponents: () => [createTwinTurbineThrusterComponent()],
};
