import { lerpAngle, wrapAngleRad } from '../core/mathUtils';

export interface LakeObstacle {
  x: number;
  z: number;
  r: number;
  label?: string;
}

export interface MinnowFish {
  id: number;
  schoolId: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  speed: number;
  baseSpeed: number;
  scale: number;
  phase: number;
  depthOffset: number;
  visAlpha: number;
  fleeTimer: number;
  lodAccum: number;
  tint: [number, number, number];
}

export interface MinnowSchoolAnchor {
  id: number;
  cx: number;
  cz: number;
  homeX: number;
  homeZ: number;
  roamRadX: number;
  roamRadZ: number;
  y: number;
  phase: number;
  roamSpeed: number;
  lodAccum: number;
}

export interface SurfaceFishLeap {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  dur: number;
  scale: number;
  yaw: number;
  pitch: number;
  exitSplashed: boolean;
}

export interface LakeCrabCritter {
  id: number;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  rx: number;
  rz: number;
  spd: number;
  ph: number;
  yaw: number;
  pauseTimer: number;
  fleeTimer: number;
  visAlpha: number;
  lodAccum: number;
}

export interface NocturnalWaterCreature {
  id: number;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  rad: number;
  spd: number;
  ph: number;
  submerged: boolean;
  scale: number;
  visAlpha: number;
  lodAccum: number;
  tint: [number, number, number];
}

export interface ShorePerchedBird {
  id: number;
  hx: number;
  hy: number;
  hz: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  state: 'PERCHED' | 'FLYING';
  flyT: number;
  ph: number;
  tint: [number, number, number];
  visAlpha: number;
}

export interface SkyTransitBird {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  ph: number;
  scale: number;
  tint: [number, number, number];
  active: boolean;
  cooldown: number;
}

export interface LakeEcosystemState {
  initialized: boolean;
  schools: MinnowSchoolAnchor[];
  minnows: MinnowFish[];
  surfaceLeaps: SurfaceFishLeap[];
  leapCooldown: number;
  crabs: LakeCrabCritter[];
  nocturnalSprites: NocturnalWaterCreature[];
  shoreBirds: ShorePerchedBird[];
  skyTransitBirds: SkyTransitBird[];
  lodTick: number;
  _rngState: number;
}

export interface LakeEcosystemUpdateInput {
  dt: number;
  time: number;
  isCanyon: boolean;
  isTitle: boolean;
  timePhase: string;
  focusX: number;
  focusZ: number;
  boatX: number;
  boatZ: number;
  boatVx: number;
  boatVz: number;
  inBoat: boolean;
  playerX: number;
  playerZ: number;
  obstacles: readonly LakeObstacle[];
  sampleLakebedY: (x: number, z: number) => number;
  onLeapStart?: (x: number, z: number, distToFocus: number) => void;
  onLeapLand?: (x: number, z: number, distToFocus: number) => void;
  onBirdScare?: (x: number, z: number, distToFocus: number) => void;
}

const LAKE_BOUNDS = { minX: -34.2, maxX: -0.45, minZ: -18.4, maxZ: 18.4 };

function nextRand(state: LakeEcosystemState): number {
  state._rngState = (state._rngState * 1664525 + 1013904223) >>> 0;
  return state._rngState / 4294967296;
}

export function smoothstepFade(dist: number, nearDist: number, farDist: number): number {
  if (dist <= nearDist) return 1;
  if (dist >= farDist) return 0;
  const k = (dist - nearDist) / Math.max(0.001, farDist - nearDist);
  return 1 - k * k * (3 - 2 * k);
}

export function createLakeEcosystemState(): LakeEcosystemState {
  const state: LakeEcosystemState = {
    initialized: false,
    schools: [],
    minnows: [],
    surfaceLeaps: [
      { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, dur: 0.7, scale: 1, yaw: 0, pitch: 0, exitSplashed: false },
      { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, dur: 0.7, scale: 1, yaw: 0, pitch: 0, exitSplashed: false },
    ],
    leapCooldown: 2.8,
    crabs: [],
    nocturnalSprites: [],
    shoreBirds: [],
    skyTransitBirds: [],
    lodTick: 0,
    _rngState: 31415927,
  };

  const schoolDefs = [
    { homeX: -3.2, homeZ: 2.2, roamRadX: 2.1, roamRadZ: 2.4, y: -0.42, count: 6, phase: 0.2, roamSpeed: 0.22 },
    { homeX: -14.8, homeZ: 5.2, roamRadX: 2.8, roamRadZ: 2.4, y: -0.48, count: 6, phase: 1.5, roamSpeed: -0.19 },
    { homeX: -6.8, homeZ: -14.0, roamRadX: 2.4, roamRadZ: 2.2, y: -0.62, count: 5, phase: 2.8, roamSpeed: 0.21 },
    { homeX: -11.4, homeZ: 10.2, roamRadX: 2.6, roamRadZ: 2.3, y: -0.52, count: 6, phase: 4.0, roamSpeed: -0.17 },
    { homeX: -2.4, homeZ: -9.8, roamRadX: 1.9, roamRadZ: 2.6, y: -0.38, count: 5, phase: 5.1, roamSpeed: 0.24 },
    { homeX: -24.5, homeZ: -3.2, roamRadX: 2.7, roamRadZ: 2.9, y: -0.56, count: 6, phase: 3.4, roamSpeed: -0.18 },
  ];

  let fishId = 0;
  schoolDefs.forEach((def, si) => {
    state.schools.push({
      id: si,
      cx: def.homeX,
      cz: def.homeZ,
      homeX: def.homeX,
      homeZ: def.homeZ,
      roamRadX: def.roamRadX,
      roamRadZ: def.roamRadZ,
      y: def.y,
      phase: def.phase,
      roamSpeed: def.roamSpeed,
      lodAccum: 0,
    });
    for (let i = 0; i < def.count; i++) {
      const ang = (i / def.count) * Math.PI * 2 + nextRand(state) * 0.9;
      const rad = 0.55 + nextRand(state) * 0.95;
      const x = def.homeX + Math.cos(ang) * rad;
      const z = def.homeZ + Math.sin(ang) * rad;
      const heading = wrapAngleRad(ang + Math.PI * 0.5 + (nextRand(state) - 0.5) * 0.6);
      const baseSpeed = 0.92 + nextRand(state) * 0.42;
      const tintBoost = 0.88 + nextRand(state) * 0.18;
      state.minnows.push({
        id: fishId++,
        schoolId: si,
        x,
        y: def.y,
        z,
        vx: Math.cos(heading) * baseSpeed,
        vy: 0,
        vz: Math.sin(heading) * baseSpeed,
        heading,
        speed: baseSpeed,
        baseSpeed,
        scale: 0.86 + nextRand(state) * 0.34,
        phase: nextRand(state) * Math.PI * 2,
        depthOffset: (nextRand(state) - 0.5) * 0.16,
        visAlpha: 1,
        fleeTimer: 0,
        lodAccum: 0,
        tint: [0.84 * tintBoost, 0.96 * tintBoost, 1.0 * tintBoost],
      });
    }
  });

  const crabDefs = [
    [ -2.2,  3.4, 0.95, 0.65, 0.24, 0.2],
    [ -1.8, -6.2, 0.80, 0.72, 0.21, 1.5],
    [-15.4,  2.6, 0.85, 0.70, 0.26, 2.8],
    [-20.8,  1.4, 0.90, 0.75, 0.22, 0.9],
    [-11.8,  8.8, 1.05, 0.82, 0.19, 3.6],
    [-12.2, -9.8, 0.90, 0.78, 0.25, 4.3],
    [ -5.5, 13.8, 0.95, 0.68, 0.23, 5.1],
    [ -3.1, -14.2, 0.85, 0.65, 0.22, 1.1],
    [-26.2,  8.8, 0.95, 0.80, 0.20, 2.2],
  ];
  crabDefs.forEach(([x0, z0, rx, rz, spd, ph], ci) => {
    state.crabs.push({
      id: ci,
      x: x0,
      y: -0.75,
      z: z0,
      homeX: x0,
      homeZ: z0,
      rx,
      rz,
      spd,
      ph,
      yaw: ph,
      pauseTimer: 0,
      fleeTimer: 0,
      visAlpha: 1,
      lodAccum: 0,
    });
  });

  // Discrete nocturnal luminous water wisps / glowing plankton sprites around shallow coves, lotus pads & submerged ruins
  const nocturnalSpots: Array<[number, number, number, boolean]> = [
    [-2.4, -13.4, 1.3, false], [-1.9, -12.6, 1.0, true], [-1.8, 8.8, 1.4, false],
    [-2.8, 14.2, 1.3, true], [-9.2, 14.6, 1.5, false], [-15.2, 4.2, 1.1, false],
    [-16.4, -0.6, 1.2, true], [-20.6, 3.8, 1.2, false], [-22.4, -8.1, 1.3, true],
    [-25.8, 11.4, 1.4, false], [-11.2, 0.2, 1.6, true], [-11.6, 0.8, 1.2, true],
    [-7.2, -5.6, 1.3, true], [-31.4, -10.8, 1.4, false], [-29.2, 3.8, 1.3, true],
    [-3.8, -0.6, 1.1, false], [-5.2, -16.2, 1.3, true], [-19.4, -8.6, 1.1, false],
  ];
  nocturnalSpots.forEach(([hx, hz, rad, submerged], ni) => {
    const ph = ni * 1.17 + nextRand(state) * 0.8;
    state.nocturnalSprites.push({
      id: ni,
      x: hx,
      y: submerged ? -0.22 : 0.14,
      z: hz,
      homeX: hx,
      homeZ: hz,
      rad,
      spd: 0.42 + nextRand(state) * 0.34,
      ph,
      submerged,
      scale: 0.24 + nextRand(state) * 0.14,
      visAlpha: 1,
      lodAccum: 0,
      tint: submerged ? [0.42, 0.96, 0.88] : [0.76, 1.0, 0.72],
    });
  });

  // Perched shoreline birds on pier pilings, Moonflow Islet, and shallow coastal ruin stones
  const shoreBirdDefs: Array<[number, number, number, [number, number, number]]> = [
    [0.12, 1.18, -1.68, [0.98, 0.92, 0.82]], // Pier post left
    [-2.45, 1.12, 1.68, [0.92, 0.88, 0.78]], // Pier outer piling
    [-18.2, 1.16, 2.35, [0.88, 0.94, 0.98]], // Moonflow Islet edge stone
    [-5.85, 2.68, 18.65, [0.96, 0.86, 0.74]], // South Portal left pillar shoulder
    [-2.1, 1.24, -17.6, [0.94, 0.90, 0.80]], // North reed cove boulder
    [3.85, 1.56, 7.65, [0.95, 0.84, 0.70]],  // Cliff rim south-east post
  ];
  shoreBirdDefs.forEach(([hx, hy, hz, tint], bi) => {
    state.shoreBirds.push({
      id: bi,
      hx,
      hy,
      hz,
      x: hx,
      y: hy,
      z: hz,
      vx: 0,
      vy: 0,
      vz: 0,
      state: 'PERCHED',
      flyT: 0,
      ph: bi * 1.45 + 0.3,
      tint,
      visAlpha: 1,
    });
  });

  // Occasional sky-crossing canyon birds gliding cleanly from one cliff horizon to the other
  for (let si = 0; si < 4; si++) {
    state.skyTransitBirds.push({
      id: si,
      x: -28 + si * 14,
      y: 9.2 + si * 1.15,
      z: -18 + si * 9,
      vx: 3.1,
      vz: 1.4,
      speed: 3.3 + si * 0.35,
      ph: si * 1.8,
      scale: 0.95 + (si % 2) * 0.25,
      tint: [0.92, 0.90, 0.86],
      active: si < 2,
      cooldown: si * 4.5 + 1.5,
    });
  }

  state.initialized = true;
  return state;
}

const LEAP_ZONES: ReadonlyArray<[number, number]> = [
  [-6.8, -5.4],
  [-8.4, 5.2],
  [-13.2, -2.4],
  [-14.6, 11.4],
  [-4.6, -12.6],
  [-22.8, 7.6],
  [-27.2, -2.5],
];

function findFreeLeapSpot(
  state: LakeEcosystemState,
  obstacles: readonly LakeObstacle[],
  focusX: number,
  focusZ: number,
): [number, number] | null {
  for (let attempt = 0; attempt < 5; attempt++) {
    const pick = LEAP_ZONES[Math.floor(nextRand(state) * LEAP_ZONES.length)];
    const x = pick[0] + (nextRand(state) - 0.5) * 4.2;
    const z = pick[1] + (nextRand(state) - 0.5) * 4.2;
    if (x < LAKE_BOUNDS.minX + 1.2 || x > LAKE_BOUNDS.maxX - 1.2) continue;
    if (z < LAKE_BOUNDS.minZ + 1.2 || z > LAKE_BOUNDS.maxZ - 1.2) continue;
    if (Math.hypot(x - focusX, z - focusZ) > 25) continue;
    let blocked = false;
    for (let oi = 0; oi < obstacles.length; oi++) {
      const o = obstacles[oi];
      if (Math.hypot(x - o.x, z - o.z) < o.r + 1.15) {
        blocked = true;
        break;
      }
    }
    if (!blocked) return [x, z];
  }
  return null;
}

export function updateLakeEcosystem(
  state: LakeEcosystemState,
  input: LakeEcosystemUpdateInput,
): void {
  if (!state.initialized || !input.isCanyon) return;

  const dt = Math.min(0.05, Math.max(0.001, input.dt));
  const t = input.time;
  const {
    focusX,
    focusZ,
    boatX,
    boatZ,
    boatVx,
    boatVz,
    inBoat,
    playerX,
    playerZ,
    obstacles,
    sampleLakebedY,
  } = input;

  state.lodTick = (state.lodTick + 1) % 3;
  const boatSpd = Math.hypot(boatVx, boatVz);
  const boatActive = inBoat || boatSpd > 0.15;

  // 1. Update anchor wander paths
  for (let si = 0; si < state.schools.length; si++) {
    const an = state.schools[si];
    const distAnchor = Math.hypot(an.homeX - focusX, an.homeZ - focusZ);
    const far = distAnchor > 20.5;
    if (far) {
      an.lodAccum += dt;
      if (state.lodTick !== (si % 3)) continue;
    }
    const stepDt = far ? an.lodAccum : dt;
    an.lodAccum = 0;
    const u = t * an.roamSpeed + an.phase;
    an.cx = an.homeX + Math.sin(u) * an.roamRadX + Math.cos(u * 0.63) * (an.roamRadX * 0.35);
    an.cz = an.homeZ + Math.cos(u * 0.87) * an.roamRadZ + Math.sin(u * 0.51) * (an.roamRadZ * 0.3);
    void stepDt;
  }

  // 2. Boids update per minnow with rock/obstacle avoidance, boat proximity scatter, visibility fade, and LOD throttling
  const fishList = state.minnows;
  for (let fi = 0; fi < fishList.length; fi++) {
    const f = fishList[fi];
    const camDist = Math.hypot(f.x - focusX, f.z - focusZ);
    f.visAlpha = smoothstepFade(camDist, 22.0, 33.0);

    const isFar = camDist > 19.5;
    if (isFar) {
      f.lodAccum += dt;
      if ((fi + state.lodTick) % 3 !== 0) {
        // Light dead-reckoning between LOD ticks so motion stays seamless
        f.x += f.vx * dt;
        f.z += f.vz * dt;
        continue;
      }
    }
    const stepDt = isFar ? Math.min(0.14, f.lodAccum) : dt;
    f.lodAccum = 0;

    const anchor = state.schools[f.schoolId];
    // Individual organic meander target near school anchor
    const wanderAngle = t * (0.48 + (f.id % 5) * 0.06) + f.phase;
    const targetX = anchor.cx + Math.cos(wanderAngle) * 0.65;
    const targetZ = anchor.cz + Math.sin(wanderAngle * 0.91) * 0.65;

    let steerX = (targetX - f.x) * 0.72;
    let steerZ = (targetZ - f.z) * 0.72;

    // Boids separation + gentle alignment inside same school
    let alignX = 0;
    let alignZ = 0;
    let alignCount = 0;
    for (let oi = 0; oi < fishList.length; oi++) {
      if (oi === fi) continue;
      const other = fishList[oi];
      const dx = f.x - other.x;
      const dz = f.z - other.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.0001 && dSq < 0.34) {
        // Strong short-range separation to avoid overlaps
        const d = Math.sqrt(dSq);
        const push = ((0.58 - d) / 0.58) * 2.6;
        steerX += (dx / d) * push;
        steerZ += (dz / d) * push;
      }
      if (other.schoolId === f.schoolId && dSq < 3.6) {
        alignX += Math.cos(other.heading);
        alignZ += Math.sin(other.heading);
        alignCount++;
      }
    }
    if (alignCount > 0) {
      steerX += (alignX / alignCount) * 0.55;
      steerZ += (alignZ / alignCount) * 0.55;
    }

    // Obstacle / rock / islet repulsion
    for (let bi = 0; bi < obstacles.length; bi++) {
      const obs = obstacles[bi];
      const dx = f.x - obs.x;
      const dz = f.z - obs.z;
      const d = Math.hypot(dx, dz);
      const safeR = obs.r + 0.85;
      if (d < safeR && d > 0.001) {
        const rep = ((safeR - d) / safeR) * 4.8;
        steerX += (dx / d) * rep;
        steerZ += (dz / d) * rep;
      }
    }

    // Lake boundary soft containment
    if (f.x < LAKE_BOUNDS.minX) steerX += (LAKE_BOUNDS.minX - f.x) * 3.5;
    if (f.x > LAKE_BOUNDS.maxX) steerX -= (f.x - LAKE_BOUNDS.maxX) * 3.5;
    if (f.z < LAKE_BOUNDS.minZ) steerZ += (LAKE_BOUNDS.minZ - f.z) * 3.5;
    if (f.z > LAKE_BOUNDS.maxZ) steerZ -= (f.z - LAKE_BOUNDS.maxZ) * 3.5;

    // Boat proximity scatter / flee reaction
    const bdx = f.x - boatX;
    const bdz = f.z - boatZ;
    const boatDist = Math.hypot(bdx, bdz);
    const fleeRadius = boatActive ? (3.8 + Math.min(2.2, boatSpd * 0.55)) : 2.2;
    if (boatDist < fleeRadius && boatDist > 0.01) {
      const k = (fleeRadius - boatDist) / fleeRadius;
      const tangentSign = (f.id % 2 === 0 ? 1 : -1) * 0.45;
      const nx = bdx / boatDist;
      const nz = bdz / boatDist;
      steerX += (nx - nz * tangentSign) * (4.2 + k * 4.5);
      steerZ += (nz + nx * tangentSign) * (4.2 + k * 4.5);
      f.fleeTimer = Math.max(f.fleeTimer, 0.75 + k * 0.85);
    } else if (f.fleeTimer > 0) {
      f.fleeTimer = Math.max(0, f.fleeTimer - stepDt);
    }

    // Smooth angular heading turn (prevents snappy instant direction flips)
    const desiredHeading = Math.atan2(steerZ, steerX);
    const turnAlpha = Math.min(1, stepDt * (f.fleeTimer > 0 ? 5.2 : 2.45));
    f.heading = lerpAngle(f.heading, desiredHeading, turnAlpha);

    const targetSpd = f.baseSpeed * (f.fleeTimer > 0 ? 2.15 : (0.86 + 0.22 * Math.sin(t * 1.15 + f.phase)));
    f.speed += (targetSpd - f.speed) * Math.min(1, stepDt * 4.0);
    f.vx = Math.cos(f.heading) * f.speed;
    f.vz = Math.sin(f.heading) * f.speed;
    f.x += f.vx * stepDt;
    f.z += f.vz * stepDt;

    // Hard obstacle push-out fallback so individual fish never intersect rock geometry
    for (let bi = 0; bi < obstacles.length; bi++) {
      const obs = obstacles[bi];
      const dx = f.x - obs.x;
      const dz = f.z - obs.z;
      const d = Math.hypot(dx, dz);
      const minClear = obs.r + 0.35;
      if (d < minClear && d > 0.0001) {
        f.x = obs.x + (dx / d) * minClear;
        f.z = obs.z + (dz / d) * minClear;
      }
    }
    f.x = Math.max(LAKE_BOUNDS.minX - 0.3, Math.min(LAKE_BOUNDS.maxX + 0.2, f.x));
    f.z = Math.max(LAKE_BOUNDS.minZ - 0.3, Math.min(LAKE_BOUNDS.maxZ + 0.3, f.z));

    const bedY = sampleLakebedY(f.x, f.z);
    const targetY = Math.min(-0.14, Math.max(bedY + 0.24, anchor.y + f.depthOffset + Math.sin(t * 1.85 + f.phase) * 0.07));
    f.y += (targetY - f.y) * Math.min(1, stepDt * 5.0);
  }

  // 3. Occasional non-catchable surface fish leaps
  if (!input.isTitle) {
    state.leapCooldown -= dt;
    if (state.leapCooldown <= 0) {
      state.leapCooldown = 3.4 + nextRand(state) * 5.2;
      const slot = state.surfaceLeaps.find((lp) => !lp.active);
      if (slot) {
        const spot = findFreeLeapSpot(state, obstacles, focusX, focusZ);
        if (spot) {
          const ang = nextRand(state) * Math.PI * 2;
          const horizSpd = 1.4 + nextRand(state) * 1.1;
          const dur = 0.56 + nextRand(state) * 0.24;
          slot.active = true;
          slot.t = 0;
          slot.dur = dur;
          slot.x = spot[0];
          slot.z = spot[1];
          slot.y = -0.10;
          slot.vx = Math.cos(ang) * horizSpd;
          slot.vz = Math.sin(ang) * horizSpd;
          slot.vy = 2.6 + nextRand(state) * 0.9;
          slot.scale = 0.85 + nextRand(state) * 0.32;
          slot.yaw = Math.atan2(-slot.vz, slot.vx);
          slot.pitch = 0.65;
          slot.exitSplashed = false;
          if (input.onLeapStart) {
            input.onLeapStart(slot.x, slot.z, Math.hypot(slot.x - focusX, slot.z - focusZ));
          }
        }
      }
    }
  }
  for (let li = 0; li < state.surfaceLeaps.length; li++) {
    const lp = state.surfaceLeaps[li];
    if (!lp.active) continue;
    lp.t += dt;
    lp.x += lp.vx * dt;
    lp.z += lp.vz * dt;
    lp.vy -= 9.6 * dt;
    lp.y += lp.vy * dt;
    const hSpd = Math.max(0.05, Math.hypot(lp.vx, lp.vz));
    lp.pitch = Math.atan2(lp.vy, hSpd);
    if (!lp.exitSplashed && lp.t > 0.16 && lp.y <= 0.0) {
      lp.exitSplashed = true;
      if (input.onLeapLand) {
        input.onLeapLand(lp.x, lp.z, Math.hypot(lp.x - focusX, lp.z - focusZ));
      }
    }
    if (lp.t >= lp.dur || lp.y < -0.24) {
      lp.active = false;
    }
  }

  // 4. Underwater benthic crabs (pauses, obstacle clearance, startle scurry when boat is close, LOD & fade)
  for (let ci = 0; ci < state.crabs.length; ci++) {
    const cr = state.crabs[ci];
    const camDist = Math.hypot(cr.x - focusX, cr.z - focusZ);
    cr.visAlpha = smoothstepFade(camDist, 22.0, 32.0);
    const far = camDist > 19.0;
    if (far) {
      cr.lodAccum += dt;
      if ((ci + state.lodTick) % 3 !== 0) continue;
    }
    const stepDt = far ? Math.min(0.14, cr.lodAccum) : dt;
    cr.lodAccum = 0;

    const pauseWave = Math.sin(t * cr.spd * 2.1 + cr.ph);
    const bDist = Math.hypot(cr.x - boatX, cr.z - boatZ);
    const speedMul = bDist < 3.0 ? 2.1 : (pauseWave > 0.5 ? 0.18 : 1.0);
    cr.ph += cr.spd * speedMul * stepDt;
    const nx = cr.homeX + Math.cos(cr.ph) * cr.rx;
    const nz = cr.homeZ + Math.sin(cr.ph * 0.85) * cr.rz;
    const dx = nx - cr.x;
    const dz = nz - cr.z;
    cr.x = nx;
    cr.z = nz;
    cr.y = sampleLakebedY(cr.x, cr.z) + 0.03;
    if (Math.hypot(dx, dz) > 0.0005) {
      cr.yaw = lerpAngle(cr.yaw, Math.atan2(-dz, dx) + 1.57, Math.min(1, stepDt * 6.0));
    }
  }

  // 5. Nocturnal water wisps / luminous creatures (visible DUSK/NIGHT, avoid approaching boat, LOD throttled)
  const nightVis = input.timePhase === 'NIGHT' ? 1.0 : (input.timePhase === 'DUSK' ? 0.55 : 0.0);
  if (nightVis > 0) {
    for (let ni = 0; ni < state.nocturnalSprites.length; ni++) {
      const sp = state.nocturnalSprites[ni];
      const camDist = Math.hypot(sp.homeX - focusX, sp.homeZ - focusZ);
      sp.visAlpha = smoothstepFade(camDist, 23.0, 34.0) * nightVis;
      if (sp.visAlpha <= 0.01) continue;
      const far = camDist > 20.0;
      if (far) {
        sp.lodAccum += dt;
        if ((ni + state.lodTick) % 3 !== 0) continue;
      }
      const stepDt = far ? Math.min(0.14, sp.lodAccum) : dt;
      sp.lodAccum = 0;

      const u = t * sp.spd + sp.ph;
      let tx = sp.homeX + Math.cos(u) * sp.rad;
      let tz = sp.homeZ + Math.sin(u * 1.13) * sp.rad * 0.85;
      const bd = Math.hypot(tx - boatX, tz - boatZ);
      if (bd < 3.4 && bd > 0.02) {
        const push = (3.4 - bd) * 0.55;
        tx += ((tx - boatX) / bd) * push;
        tz += ((tz - boatZ) / bd) * push;
      }
      sp.x += (tx - sp.x) * Math.min(1, stepDt * 3.5);
      sp.z += (tz - sp.z) * Math.min(1, stepDt * 3.5);
      const baseY = sp.submerged ? -0.22 + Math.sin(t * 1.7 + sp.ph) * 0.08 : 0.14 + Math.sin(t * 2.4 + sp.ph) * 0.10;
      sp.y += (baseY - sp.y) * Math.min(1, stepDt * 4.0);
    }
  }

  // 6. Perched shoreline birds & sky-crossing canyon birds (DAY/DAWN/DUSK)
  if (input.timePhase !== 'NIGHT') {
    for (let bi = 0; bi < state.shoreBirds.length; bi++) {
      const b = state.shoreBirds[bi];
      const camDist = Math.hypot(b.x - focusX, b.z - focusZ);
      b.visAlpha = smoothstepFade(camDist, 26.0, 38.0);
      const dP = Math.hypot(playerX - b.hx, playerZ - b.hz);
      const dB = Math.hypot(boatX - b.hx, boatZ - b.hz);
      const nearestDist = Math.min(dP, inBoat ? dB : 999);
      if (b.state === 'PERCHED') {
        b.x = b.hx;
        b.y = b.hy;
        b.z = b.hz;
        if (!input.isTitle && nearestDist < 3.3) {
          b.state = 'FLYING';
          b.flyT = 0;
          const srcX = dB < dP && inBoat ? boatX : playerX;
          const srcZ = dB < dP && inBoat ? boatZ : playerZ;
          const dLen = Math.max(0.1, Math.hypot(b.hx - srcX, b.hz - srcZ));
          b.vx = ((b.hx - srcX) / dLen) * 2.6 + Math.cos(b.ph) * 0.85;
          b.vy = 2.4 + (b.ph % 1) * 0.9;
          b.vz = ((b.hz - srcZ) / dLen) * 2.6 + Math.sin(b.ph) * 0.85;
          if (input.onBirdScare) {
            input.onBirdScare(b.x, b.z, camDist);
          }
        }
      } else {
        b.flyT += dt;
        if (b.flyT < 5.5 || nearestDist < 4.8) {
          const swirl = b.flyT * 1.45 + b.ph;
          b.vx = b.vx * (1 - 0.75 * dt) + Math.cos(swirl) * 2.2 * dt;
          b.vz = b.vz * (1 - 0.75 * dt) + Math.sin(swirl) * 2.2 * dt;
          b.vy = Math.max(-0.3, Math.min(2.4, b.vy - 0.85 * dt + Math.sin(b.flyT * 3.0) * 0.55 * dt));
          b.x += b.vx * dt;
          b.y = Math.min(7.8, Math.max(b.hy + 0.45, b.y + b.vy * dt));
          b.z += b.vz * dt;
        } else {
          const dx = b.hx - b.x;
          const dy = b.hy - b.y;
          const dz = b.hz - b.z;
          const dh = Math.hypot(dx, dy, dz);
          if (dh < 0.22) {
            b.state = 'PERCHED';
            b.x = b.hx;
            b.y = b.hy;
            b.z = b.hz;
            b.vx = 0;
            b.vy = 0;
            b.vz = 0;
          } else {
            const retSpd = Math.min(3.6, 1.7 + dh * 0.5);
            b.x += (dx / dh) * retSpd * dt;
            b.y += (dy / dh) * retSpd * dt;
            b.z += (dz / dh) * retSpd * dt;
          }
        }
      }
    }

    // Sky-crossing canyon birds soaring cleanly across the valley
    for (let si = 0; si < state.skyTransitBirds.length; si++) {
      const sb = state.skyTransitBirds[si];
      if (!sb.active) {
        sb.cooldown -= dt;
        if (sb.cooldown <= 0) {
          sb.active = true;
          const fromWest = nextRand(state) < 0.5;
          const zStart = (nextRand(state) - 0.5) * 32;
          const zEnd = (nextRand(state) - 0.5) * 32;
          sb.x = fromWest ? -44 : 26;
          sb.z = zStart;
          sb.y = 8.4 + nextRand(state) * 5.2;
          const tx = fromWest ? 26 : -44;
          const dx = tx - sb.x;
          const dz = zEnd - zStart;
          const len = Math.max(1, Math.hypot(dx, dz));
          sb.speed = 3.1 + nextRand(state) * 1.4;
          sb.vx = (dx / len) * sb.speed;
          sb.vz = (dz / len) * sb.speed;
        }
        continue;
      }
      sb.x += sb.vx * dt;
      sb.z += sb.vz * dt;
      if (sb.x < -46 || sb.x > 28 || Math.abs(sb.z) > 40) {
        sb.active = false;
        sb.cooldown = 4.5 + nextRand(state) * 9.0;
      }
    }
  }
}
