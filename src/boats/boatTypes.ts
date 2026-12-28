import type { GameState, RewardSkinDef } from '../types';

export type BoatId = 'wood_starter' | 'twin_turbine' | (string & {});

export interface BoatBuoyancyPoint {
  /** Local X offset (+starboard, -port) */
  x: number;
  /** Local Z offset (-bow, +stern) */
  z: number;
  /** Relative weight in average waterline calculation (default 1.0) */
  weight?: number;
}

export interface BoatMovementConfig {
  maxSpeed: number;
  /** Longitudinal acceleration responsiveness (1/s) */
  accelRate: number;
  /** Longitudinal braking/coasting drag when throttle is released (1/s) */
  decelRate: number;
  /** Lateral keel/hull resistance to side-slip (1/s) */
  lateralGrip: number;
  /** Heading alignment rate (1/s) */
  turnSpeed: number;
  /** Roll lean factor during turns */
  turnBankGain: number;
  /** Hull collision radius against shorelines & obstacles */
  collisionRadius: number;
  /** Whether this vessel has enough thrust to climb the Area 1.0 waterfall */
  canClimbWaterfall: boolean;
}

export interface BoatFloatationConfig {
  /** Base waterline Y coordinate in world space */
  baseWaterlineY: number;
  /** Hero standing deck Y offset in local boat space */
  deckHeightLocal: number;
  /** Local center-of-mass bias [x, y, z] influencing static & wave trim */
  centerOfMassOffset: [number, number, number];
  /** Multi-point hull buoyancy sensors in local boat space */
  buoyancyPoints: {
    bow: BoatBuoyancyPoint;
    stern: BoatBuoyancyPoint;
    port: BoatBuoyancyPoint;
    starboard: BoatBuoyancyPoint;
    extra?: BoatBuoyancyPoint[];
  };
  /** Vertical wave bobbing amplitude multiplier */
  bobIntensity: number;
  /** Coupling factor to the dynamic 2D heightfield water simulation */
  waveFieldGain: number;
  /** Pitch slope sensitivity to bow-stern water height difference */
  pitchGain: number;
  /** Roll slope sensitivity to starboard-port water height difference */
  rollGain: number;
  /** Exponential smoothing stiffness for pitch/roll while sailing */
  attitudeStiffness: number;
  /** Maximum pitch angle (radians) while sailing */
  maxPitch: number;
  /** Maximum roll angle (radians) while sailing */
  maxRoll: number;
  /** Velocity damping rate when anchored for fishing */
  anchoredDamping: number;
  /** Maximum pitch/roll tilt (radians) when anchored so fishing stays steady */
  anchoredMaxTilt: number;
  /** Hero vertical bob multiplier while rod is equipped or fighting a fish */
  fishingBobScale: number;
}

export interface BoatWaterConfig {
  /** Multiplier applied to water shader wake speed/foam intensity */
  wakeIntensity: number;
  /** Interval (s) between heightfield wake impulses at rest vs max speed */
  wakeIntervalBase: number;
  wakeIntervalMin: number;
  /** Local hull contact positions for heightfield displacement impulses */
  impulseOffsets: {
    bowZ: number;
    sternZ: number;
    flankX: number;
  };
  bowImpulseStrength: number;
  sternImpulseStrength: number;
  flankImpulseStrength: number;
  /** Minimum speed (m/s) before bow spray droplets appear */
  spraySpeedThreshold: number;
  /** Minimum speed (m/s) before flank spray droplets appear */
  sideSpraySpeedThreshold: number;
  sprayCount: number;
  sprayVelocity: number;
  sprayColor: [number, number, number];
  /** Optional shader wake mode (1 = standard hull, 2 = twin rear turbine converging wakes) */
  waterWakeMode?: number;
  /** Optional propulsion exhaust wash / bubble stream */
  propulsionWash?: {
    enabled: boolean;
    /** Local-space exhaust points [x, y, z] */
    nozzles: Array<[number, number, number]>;
    bubbleColor: [number, number, number];
    impulseStrength: number;
    particleCount: number;
  };
}

export interface BoatAudioConfig {
  /** Maximum camera distance for full boat audio volume */
  referenceDistance: number;
  maxDistance: number;
  hullLap: {
    enabled: boolean;
    volume: number;
    pitch: number;
    idleInterval: number;
    moveInterval: number;
  };
  woodCreak: {
    enabled: boolean;
    volume: number;
    pitch: number;
    idleInterval: number;
    stressInterval: number;
  };
  riggingTap: {
    enabled: boolean;
    volume: number;
    pitch: number;
    idleInterval: number;
    moveInterval: number;
  };
  oarStroke: {
    enabled: boolean;
    minSpeed: number;
  };
  engineLoop: {
    enabled: boolean;
    idleGain: number;
    maxGain: number;
    baseFreq: number;
    maxFreq: number;
  };
  accelBurst: {
    enabled: boolean;
    accelThreshold: number;
    volume: number;
  };
}

export interface BoatAnimationConfig {
  /** Subtle rowing micro-roll & speed bow trim */
  oarRollAmp: number;
  speedTrimPitchGain: number;
  maxSpeedTrimPitch: number;
  oars: {
    enabled: boolean;
    phaseRate: number;
    stowedYaw: number;
    stowedDip: number;
    rowYawBase: number;
    rowYawSweep: number;
    rowDipBase: number;
    rowDipSweep: number;
  };
  rudder: {
    enabled: boolean;
    pivot: [number, number, number];
    yawRateGain: number;
    maxAngle: number;
    idleSwayAmp: number;
    idleSwayFreq: number;
  };
  hangingAccessory: {
    enabled: boolean;
    pivot: [number, number, number];
    pitchSwingGain: number;
    rollSwingGain: number;
    maxSwing: number;
    idleSwayAmp: number;
  };
}

export type BoatPartArticulation =
  | 'static'
  | 'rudder'
  | 'oar_left'
  | 'oar_right'
  | 'hanging_accessory'
  | 'fixed_lamp';

export type BoatPartTintMode = 'hull' | 'trim' | 'neutral' | 'lantern' | 'core_pulse';

export interface BoatVisualPartDef {
  id: string;
  meshKey: string;
  textureKey: string;
  fallbackTextureKey?: string;
  material?: string | null;
  surfaceEffect?: string | null;
  tintMode: BoatPartTintMode;
  baseTint?: [number, number, number];
  articulation?: BoatPartArticulation;
  /** Local pivot [x, y, z] used when articulation !== 'static' */
  pivot?: [number, number, number];
  /** Whether to draw this sub-mesh in the planar water reflection pass */
  reflectInWater?: boolean;
  /** Whether to draw this sub-mesh in the directional shadow map pass */
  castShadow?: boolean;
}

export interface BoatPennantDef {
  enabled: boolean;
  textureKey: string;
  fallbackTextureKey?: string;
  mastTopLocal: [number, number, number];
  cols: number;
  rows: number;
  width: number;
  height: number;
  gravity: number;
  turbulenceBase: number;
}

export interface BoatVisualConfig {
  /** Contact shadow oval [widthX, lengthZ, alpha] */
  shadowFootprint: [number, number, number];
  /** Bow lantern / headlamp point light local offset [x, y, z] */
  lightAnchorLocal: [number, number, number];
  /** Point light RGB color and radius */
  lightColor: [number, number, number];
  lightRadius: number;
  /** Independent sub-mesh hierarchy for this vessel */
  parts: BoatVisualPartDef[];
  pennant?: BoatPennantDef;
}

export interface BoatAudioApiBridge {
  playBoatOarStroke?: () => void;
  playBoatWoodCreak?: (intensity?: number, pan?: number, pitchMul?: number, volMul?: number) => void;
  playBoatRiggingTap?: (intensity?: number, pan?: number, pitchMul?: number, volMul?: number) => void;
  playBoatHullLap?: (speedNorm?: number, pan?: number, pitchMul?: number, volMul?: number) => void;
  setBoatEngineLoop?: (params: {
    active: boolean;
    intensity?: number;
    speedNorm?: number;
    baseFreq?: number;
    maxFreq?: number;
    gainScale?: number;
    pan?: number;
    attenuation?: number;
    dualEngine?: boolean;
    dualDetune?: number;
    dualStereoSpread?: number;
  }) => void;
  stopBoatEngineLoop?: () => void;
  playBoatAccelBurst?: (intensity?: number, isDecel?: boolean, pan?: number) => void;
  playTurbineTransition?: (phase: 'start' | 'stop' | 'boost', intensity?: number, pan?: number) => void;
}

export interface BoatRuntimeSnapshot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  maxSpeed: number;
  throttle: number;
  yaw: number;
  yawRate: number;
  pitch: number;
  roll: number;
  bob: number;
  anchored: boolean;
  sailing: boolean;
  inCanyonShore: boolean;
  camPos?: [number, number, number];
  camYaw?: number;
}

export interface BoatSystemContext {
  game: GameState;
  audio?: BoatAudioApiBridge;
  injectWaterFieldImpulse?: (x: number, z: number, strength: number, radius: number) => void;
  spawnSplashBurst?: (
    x: number,
    y: number,
    z: number,
    count?: number,
    tint?: [number, number, number],
    vyBase?: number,
    kind?: string,
  ) => void;
}

export interface BoatRenderBridge {
  meshes: Record<string, unknown>;
  tex: Record<string, unknown>;
  M: {
    id: () => Float32Array | number[];
    tr: (x: number, y: number, z: number) => Float32Array | number[];
    sc: (x: number, y: number, z: number) => Float32Array | number[];
    rx: (r: number) => Float32Array | number[];
    ry: (r: number) => Float32Array | number[];
    rz: (r: number) => Float32Array | number[];
    mul: (a: ArrayLike<number>, b: ArrayLike<number>) => Float32Array | number[];
  };
  drawMesh: (
    mesh: unknown,
    texImg: unknown,
    mat: ArrayLike<number>,
    alpha?: number,
    alphaTest?: number,
    waterMode?: number,
    uvOff?: [number, number],
    tint?: [number, number, number],
    surfMode?: number,
    extra?: unknown,
    pbrMat?: string | null,
    surfFx?: string | null,
  ) => void;
  stepAndDrawCloth?: (
    key: string,
    texImg: unknown,
    opts: {
      cols: number;
      rows: number;
      width: number;
      height: number;
      origin: [number, number, number];
      dirX: number;
      dirZ: number;
      windX: number;
      windZ: number;
      turbulence: number;
      gravity: number;
      tNow: number;
      alphaTest: number;
    },
  ) => void;
  shadeMul: number;
  time: number;
  wind: { strength?: number; dirX?: number; dirZ?: number; gust?: number };
  rewardSkins?: RewardSkinDef[];
  equippedBoatSkinId?: string | null;
  docked?: boolean;
}

export interface BoatExclusiveComponent<TState = Record<string, unknown>> {
  readonly id: string;
  createState: () => TState;
  onActivate?: (state: TState, ctx: BoatSystemContext) => void;
  onDeactivate?: (state: TState, ctx: BoatSystemContext) => void;
  update: (
    state: TState,
    dt: number,
    time: number,
    runtime: BoatRuntimeSnapshot,
    ctx: BoatSystemContext,
  ) => void;
  render?: (
    state: TState,
    boatMatrix: ArrayLike<number>,
    bridge: BoatRenderBridge,
  ) => void;
  /** Whether this component manages the boat's continuous engine audio loop itself */
  controlsEngineAudio?: boolean;
}

export interface BoatPrefabDef {
  id: BoatId;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  movement: BoatMovementConfig;
  floatation: BoatFloatationConfig;
  water: BoatWaterConfig;
  audio: BoatAudioConfig;
  animation: BoatAnimationConfig;
  visual: BoatVisualConfig;
  /** Predicate checking whether the player has unlocked/repaired this vessel */
  isUnlocked: (game: GameState) => boolean;
  /** Factory for optional exclusive components (e.g., TwinTurbineThruster on Boat 02) */
  createComponents?: () => BoatExclusiveComponent<any>[];
}

export interface BoatAnimationState {
  oarPhase: number;
  rudderAngle: number;
  lanternSwingX: number;
  lanternSwingZ: number;
  vibrationX: number;
  vibrationY: number;
}

export interface BoatAudioState {
  lapTimer: number;
  creakTimer: number;
  rigTapTimer: number;
  lastOarIdx: number;
  prevSpeed: number;
  engineLoopRunning: boolean;
}

export interface BoatWaterState {
  wakeTimer: number;
  shoreRippleTimer: number;
  propulsionTimer: number;
}

export interface BoatComponentEntry {
  component: BoatExclusiveComponent<any>;
  state: Record<string, unknown>;
}

export interface BoatInstance {
  readonly boatId: BoatId;
  readonly prefab: BoatPrefabDef;
  readonly anim: BoatAnimationState;
  readonly audio: BoatAudioState;
  readonly water: BoatWaterState;
  readonly components: BoatComponentEntry[];
}
