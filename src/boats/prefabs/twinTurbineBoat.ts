import type { BoatPrefabDef } from '../boatTypes';
import { createTwinTurbineThrusterComponent } from '../components/twinTurbineThruster';

/**
 * Prefab Independente — Barco 02: Embarcação Aprimorada de Duas Turbinas
 * Casco reforçado de cedro fóssil e aço Raline, proa rompe-cachoeira em bronze,
 * duas naceles laterais com rotores metálicos contrarrotativos, núcleo de Éter
 * e componente exclusivo TwinTurbineThruster.
 */
export const TWIN_TURBINE_BOAT_PREFAB: BoatPrefabDef = {
  id: 'twin_turbine',
  name: 'Barco Escalador de Duas Turbinas',
  shortName: 'Barco 02 • Turbinas',
  icon: '🚀',
  description:
    'Embarcação reforçada de Filgaia equipada com duas turbinas de Éter contrarrotativas capaz de escalar cachoeiras.',

  isUnlocked: (game) => {
    const installed = (
      game as unknown as { pastFragments?: { installed?: unknown[] } }
    ).pastFragments?.installed;
    return Array.isArray(installed) && installed.length >= 10;
  },

  movement: {
    maxSpeed: 6.85,
    accelRate: 3.35,
    decelRate: 2.65,
    lateralGrip: 5.8,
    turnSpeed: 6.4,
    turnBankGain: 0.022,
    collisionRadius: 1.14,
    canClimbWaterfall: true,
  },

  floatation: {
    baseWaterlineY: 0.08,
    deckHeightLocal: 0.16,
    centerOfMassOffset: [0.0, -0.02, 0.06],
    buoyancyPoints: {
      bow: { x: 0.0, z: -1.44, weight: 1.1 },
      stern: { x: 0.0, z: 1.12, weight: 1.2 },
      port: { x: -0.86, z: 0.12, weight: 1.15 },
      starboard: { x: 0.86, z: 0.12, weight: 1.15 },
      extra: [
        { x: -0.52, z: -0.78, weight: 0.8 },
        { x: 0.52, z: -0.78, weight: 0.8 },
      ],
    },
    bobIntensity: 0.82,
    waveFieldGain: 0.72,
    pitchGain: 0.36,
    rollGain: 0.44,
    attitudeStiffness: 7.6,
    maxPitch: 0.15,
    maxRoll: 0.16,
    anchoredDamping: 7.8,
    anchoredMaxTilt: 0.024,
    fishingBobScale: 0.55,
  },

  water: {
    wakeIntensity: 1.28,
    wakeIntervalBase: 0.17,
    wakeIntervalMin: 0.08,
    impulseOffsets: {
      bowZ: -1.42,
      sternZ: 1.08,
      flankX: 0.84,
    },
    bowImpulseStrength: 0.34,
    sternImpulseStrength: 0.30,
    flankImpulseStrength: 0.20,
    spraySpeedThreshold: 0.85,
    sideSpraySpeedThreshold: 1.55,
    sprayCount: 3,
    sprayVelocity: 1.85,
    sprayColor: [0.46, 0.98, 1.0],
  },

  audio: {
    referenceDistance: 7.5,
    maxDistance: 28.0,
    hullLap: {
      enabled: true,
      volume: 0.92,
      pitch: 0.88,
      idleInterval: 1.85,
      moveInterval: 0.52,
    },
    woodCreak: {
      enabled: true,
      volume: 0.58,
      pitch: 0.84,
      idleInterval: 6.2,
      stressInterval: 2.9,
    },
    riggingTap: {
      enabled: true,
      volume: 0.65,
      pitch: 1.28,
      idleInterval: 5.8,
      moveInterval: 2.4,
    },
    oarStroke: {
      enabled: false,
      minSpeed: 99,
    },
    engineLoop: {
      enabled: true,
      idleGain: 0.008,
      maxGain: 0.032,
      baseFreq: 60,
      maxFreq: 176,
    },
    accelBurst: {
      enabled: true,
      accelThreshold: 3.1,
      volume: 0.85,
    },
  },

  animation: {
    oarRollAmp: 0,
    speedTrimPitchGain: 0.0075,
    maxSpeedTrimPitch: 0.044,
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
      pivot: [0, 0.22, 1.10],
      yawRateGain: 0.46,
      maxAngle: 0.56,
      idleSwayAmp: 0.035,
      idleSwayFreq: 0.95,
    },
    hangingAccessory: {
      enabled: false,
      pivot: [0, 0.58, -1.38],
      pitchSwingGain: 0,
      rollSwingGain: 0,
      maxSwing: 0,
      idleSwayAmp: 0,
    },
  },

  visual: {
    shadowFootprint: [2.05, 2.95, 0.60],
    lightAnchorLocal: [0.0, 0.60, -1.42],
    lightColor: [0.82, 0.95, 1.0],
    lightRadius: 8.2,
    parts: [
      {
        id: 'turbine_hull',
        meshKey: 'turbineBoatHull',
        textureKey: 'turbineHullWc',
        fallbackTextureKey: 'boatWoodWc',
        material: 'wood',
        surfaceEffect: 'peeling_paint',
        tintMode: 'hull',
        baseTint: [0.96, 0.98, 1.02],
        reflectInWater: true,
        castShadow: true,
      },
      {
        id: 'turbine_nacelles',
        meshKey: 'turbineBoatNacelles',
        textureKey: 'ralineMetal',
        fallbackTextureKey: 'stone',
        material: 'metal',
        tintMode: 'neutral',
        baseTint: [0.92, 1.0, 1.05],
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
        id: 'turbine_aether_core',
        meshKey: 'turbineBoatCore',
        textureKey: 'robotCore',
        material: 'crystal',
        tintMode: 'core_pulse',
        baseTint: [0.34, 1.38, 1.65],
      },
      {
        id: 'turbine_rudder',
        meshKey: 'turbineBoatRudder',
        textureKey: 'ancientBronze',
        material: 'brass',
        tintMode: 'trim',
        articulation: 'rudder',
        pivot: [0, 0.22, 1.10],
      },
      {
        id: 'turbine_headlamp',
        meshKey: 'turbineBoatHeadlamp',
        textureKey: 'lantern',
        material: 'brass',
        tintMode: 'lantern',
        baseTint: [1.05, 1.08, 1.02],
        articulation: 'fixed_lamp',
        pivot: [0, 0.54, -1.38],
      },
    ],
    pennant: {
      enabled: true,
      textureKey: 'turbinePennantTex',
      fallbackTextureKey: 'boatPennantTex',
      mastTopLocal: [0.44, 0.98, 0.96],
      cols: 5,
      rows: 3,
      width: 0.58,
      height: 0.24,
      gravity: -2.0,
      turbulenceBase: 2.5,
    },
  },

  createComponents: () => [createTwinTurbineThrusterComponent()],
};
