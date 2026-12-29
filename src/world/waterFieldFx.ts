import type { GameState } from '../types';

export interface WaterFxContext {
  game: GameState;
  MICRO_HABITATS: Record<string, Record<string, { rect: { minX: number; maxX: number; minZ: number; maxZ: number } }>>;
  GROTTO_WHIRLPOOL_POS: { x: number; z: number };
  Audio: {
    playWaterSignCue?: (kind: string, dist: number, pan: number) => void;
    playWaterWakeWash?: (pan: number, strength: number, floaterHit: boolean) => void;
  };
  isCanyon: () => boolean;
  isSanctuary: () => boolean;
  isCelestialGrotto: () => boolean;
  isOctopusArena: () => boolean;
  isSailingBoat: () => boolean;
  getCamYaw: () => number;
  injectWaterFieldImpulse: (x: number, z: number, strength: number, radius: number) => void;
  stepFloatingBodyPhysics: (
    body: Record<string, unknown>,
    dt: number,
    t: number,
    opts: Record<string, unknown>,
  ) => { bob: number; roll: number; pitch: number; boatHit?: boolean };
  getWaterStructures: (biome: string) => Array<{ x: number; z: number; r: number }>;
  sampleWaterCurrent: (biome: string, x: number, z: number, t: number) => { vx: number; vz: number; strength: number };
  isSanctuarySpotBlocked: (x: number, z: number, r: number) => boolean;
  collectAmbientFloater: (fl: Record<string, unknown>) => void;
  spawnSplashBurst: (
    x: number,
    y: number,
    z: number,
    count?: number,
    tint?: number[],
    vyBase?: number,
    kind?: string,
  ) => void;
  getTrailPebbles: () => Array<{
    x: number;
    y: number;
    z: number;
    cd: number;
    velX: number;
    velZ: number;
    tiltX: number;
    tiltZ: number;
    hopY: number;
  }>;
}

export interface AmbientFloaterPreset {
  id: string;
  x: number;
  z: number;
  kind: string;
  mass: number;
  rot: number;
  decorative?: boolean;
  scale?: number;
  radius?: number;
  tint?: [number, number, number];
}

const AMBIENT_FLOATER_PRESETS: Record<string, AmbientFloaterPreset[]> = {
  canyon: [
    // Collectible resource floaters (preserve exact original behavior)
    { id: 'c_wf_log', x: -4.4, z: -6.9, kind: 'driftwood', mass: 0.9, rot: 0.45 },
    { id: 'c_cove_plank', x: -6.8, z: 6.1, kind: 'plank', mass: 1.15, rot: 1.85 },
    { id: 'c_ruin_log', x: -12.0, z: -1.6, kind: 'driftwood', mass: 1.0, rot: -0.75 },
    // Decorative wave-riding logs (distinct from collectibles)
    { id: 'd_log_north', x: -3.6, z: -14.8, kind: 'driftwood', mass: 1.25, rot: 1.1, decorative: true, scale: 0.88, radius: 0.48, tint: [0.84, 0.78, 0.68] },
    { id: 'd_log_south', x: -8.6, z: 14.5, kind: 'driftwood', mass: 1.35, rot: -0.5, decorative: true, scale: 0.94, radius: 0.50, tint: [0.80, 0.74, 0.66] },
    { id: 'd_log_west', x: -29.8, z: -9.2, kind: 'driftwood', mass: 1.3, rot: 2.35, decorative: true, scale: 0.92, radius: 0.50, tint: [0.78, 0.76, 0.72] },
    // Decorative fallen dry leaves riding coves and eddies
    { id: 'd_leaf_1', x: -2.1, z: -12.8, kind: 'leaf', mass: 0.25, rot: 0.4, decorative: true, scale: 0.95, radius: 0.24, tint: [0.96, 0.72, 0.44] },
    { id: 'd_leaf_2', x: -2.9, z: -13.6, kind: 'leaf', mass: 0.24, rot: 2.1, decorative: true, scale: 0.85, radius: 0.24, tint: [0.88, 0.62, 0.40] },
    { id: 'd_leaf_3', x: -1.9, z: 8.6, kind: 'leaf', mass: 0.25, rot: -1.2, decorative: true, scale: 0.92, radius: 0.24, tint: [0.95, 0.76, 0.46] },
    { id: 'd_leaf_4', x: -2.6, z: 9.7, kind: 'leaf', mass: 0.22, rot: 1.5, decorative: true, scale: 0.82, radius: 0.24, tint: [0.82, 0.68, 0.42] },
    { id: 'd_leaf_5', x: -15.9, z: 4.5, kind: 'leaf', mass: 0.24, rot: 0.8, decorative: true, scale: 0.90, radius: 0.24, tint: [0.92, 0.70, 0.44] },
    { id: 'd_leaf_6', x: -7.9, z: 15.2, kind: 'leaf', mass: 0.25, rot: -2.4, decorative: true, scale: 0.88, radius: 0.24, tint: [0.96, 0.74, 0.48] },
    // Decorative small floating twigs & reed debris
    { id: 'd_deb_1', x: -2.4, z: -7.6, kind: 'debris', mass: 0.42, rot: 0.9, decorative: true, scale: 0.90, radius: 0.30, tint: [0.86, 0.76, 0.62] },
    { id: 'd_deb_2', x: -1.8, z: 4.4, kind: 'debris', mass: 0.40, rot: -0.7, decorative: true, scale: 0.86, radius: 0.30, tint: [0.82, 0.74, 0.60] },
    { id: 'd_deb_3', x: -14.2, z: -3.4, kind: 'debris', mass: 0.45, rot: 1.7, decorative: true, scale: 0.92, radius: 0.30, tint: [0.84, 0.74, 0.62] },
    { id: 'd_deb_4', x: -21.8, z: -8.6, kind: 'debris', mass: 0.44, rot: -1.9, decorative: true, scale: 0.88, radius: 0.30, tint: [0.80, 0.74, 0.64] },
    // Decorative detached aquatic blossoms bobbing softly on waves
    { id: 'd_lotus_1', x: -2.4, z: -13.1, kind: 'lotus_flower', mass: 0.32, rot: 0.3, decorative: true, scale: 0.95, radius: 0.28, tint: [1.0, 0.90, 0.94] },
    { id: 'd_lotus_2', x: -1.7, z: 9.2, kind: 'lotus_flower', mass: 0.32, rot: 1.4, decorative: true, scale: 0.90, radius: 0.28, tint: [0.92, 0.98, 1.0] },
    { id: 'd_lotus_3', x: -2.7, z: 14.4, kind: 'lotus_flower', mass: 0.34, rot: 2.2, decorative: true, scale: 0.96, radius: 0.28, tint: [1.0, 0.92, 0.95] },
    { id: 'd_lotus_4', x: -15.4, z: 3.9, kind: 'lotus_flower', mass: 0.32, rot: -0.9, decorative: true, scale: 0.94, radius: 0.28, tint: [0.88, 1.0, 0.96] },
    { id: 'd_lotus_5', x: -20.9, z: 3.4, kind: 'lotus_flower', mass: 0.32, rot: 0.7, decorative: true, scale: 0.90, radius: 0.28, tint: [0.90, 0.98, 1.0] },
    { id: 'd_lotus_6', x: -9.5, z: 14.7, kind: 'lotus_flower', mass: 0.34, rot: -1.5, decorative: true, scale: 0.92, radius: 0.28, tint: [1.0, 0.92, 0.96] },
  ],
  sunken_bell: [
    { id: 's_isle_log', x: 3.8, z: 6.4, kind: 'driftwood', mass: 1.0, rot: 0.65 },
    { id: 's_arch_plank', x: -4.2, z: -13.4, kind: 'plank', mass: 1.2, rot: 2.15 },
    { id: 's_col_log', x: -14.6, z: 4.6, kind: 'driftwood', mass: 0.95, rot: -1.15 },
    { id: 's_decor_lotus_1', x: -1.5, z: -5.4, kind: 'lotus_flower', mass: 0.32, rot: 0.5, decorative: true, scale: 0.9, radius: 0.28, tint: [0.84, 0.98, 0.96] },
  ],
  celestial_grotto: [
    { id: 'g_south_log', x: 2.4, z: 5.4, kind: 'driftwood', mass: 1.0, rot: 0.35 },
    { id: 'g_fac_plank', x: 1.2, z: -3.2, kind: 'plank', mass: 1.15, rot: 1.4 },
    { id: 'g_whirl_log', x: -6.4, z: 6.8, kind: 'driftwood', mass: 0.9, rot: -0.85 },
  ],
};

export function spawnWaterSign(
  ctx: WaterFxContext,
  x: number,
  z: number,
  kind = 'prism',
  opts: { life?: number; sz?: number; tint?: number[]; alpha?: number } = {},
): void {
  const signs = ctx.game.waterSigns as Array<Record<string, unknown>>;
  if (signs.length >= 42) signs.shift();
  const life = opts.life || 0.85;
  signs.push({
    x,
    z,
    kind,
    life,
    maxLife: life,
    sz: opts.sz || 0.34,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 2.2,
    tint: opts.tint || [0.72, 0.94, 1.0],
    alpha: opts.alpha || 0.85,
  });
  if (!ctx.game.titleScreen && ctx.Audio.playWaterSignCue) {
    const dx = x - ctx.game.player.x;
    const dz = z - ctx.game.player.z;
    const d = Math.hypot(dx, dz);
    if (d < 10.5) {
      const yawNow = ctx.getCamYaw();
      const rx = Math.cos(yawNow);
      const rz = -Math.sin(yawNow);
      const pan = Math.max(-0.88, Math.min(0.88, (dx * rx + dz * rz) / Math.max(0.65, d)));
      ctx.Audio.playWaterSignCue(kind, d, pan);
    }
  }
}

export function calcWaterPan(ctx: WaterFxContext, x: number, z: number): number {
  const sailing = ctx.isSailingBoat();
  const fx = sailing ? ctx.game.boat.x : ctx.game.player.x;
  const fz = sailing ? ctx.game.boat.z : ctx.game.player.z;
  const dx = x - fx;
  const dz = z - fz;
  const d = Math.hypot(dx, dz);
  if (d < 0.2) return 0;
  const yawNow = ctx.getCamYaw();
  const rx = Math.cos(yawNow);
  const rz = -Math.sin(yawNow);
  return Math.max(-0.85, Math.min(0.85, (dx * rx + dz * rz) / Math.max(0.8, d)));
}

export function pushWaterImpulse(
  ctx: WaterFxContext,
  x: number,
  z: number,
  strength = 0.75,
  speed = 1.15,
): void {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  ctx.injectWaterFieldImpulse(x, z, strength * 0.85, 1.45);
  if (!Array.isArray(ctx.game.waterImpulses)) ctx.game.waterImpulses = [];
  const impulses = ctx.game.waterImpulses as Array<{
    x: number;
    z: number;
    age: number;
    speed: number;
    strength: number;
  }>;
  for (let i = 0; i < impulses.length; i++) {
    const im = impulses[i];
    if (im.age < 0.14 && Math.hypot(im.x - x, im.z - z) < 0.38) {
      im.strength = Math.min(1.35, Math.max(im.strength, strength));
      return;
    }
  }
  if (impulses.length >= 8) {
    let oldestIdx = 0;
    for (let i = 1; i < impulses.length; i++) {
      if (impulses[i].age > impulses[oldestIdx].age) oldestIdx = i;
    }
    impulses.splice(oldestIdx, 1);
  }
  impulses.push({
    x,
    z,
    age: 0,
    speed: Math.max(0.45, Math.min(2.6, speed || 1.15)),
    strength: Math.max(0.12, Math.min(1.35, strength || 0.75)),
  });
}

export function stepWaterImpulses(ctx: WaterFxContext, dt: number): void {
  const impulses = ctx.game.waterImpulses as Array<{ age: number; speed: number }> | undefined;
  if (!Array.isArray(impulses) || !impulses.length) return;
  for (let i = impulses.length - 1; i >= 0; i--) {
    const im = impulses[i];
    im.age += dt * im.speed;
    if (im.age >= 1.0) impulses.splice(i, 1);
  }
}

export function getAmbientFloaters(
  ctx: WaterFxContext,
  biome: string = ctx.game.biome,
): Array<Record<string, unknown>> {
  const b = biome || 'canyon';
  if (!ctx.game.ambientFloaters || typeof ctx.game.ambientFloaters !== 'object') {
    ctx.game.ambientFloaters = {};
  }
  const map = ctx.game.ambientFloaters as Record<string, Array<Record<string, unknown>>>;
  if (!Array.isArray(map[b])) {
    const defs = AMBIENT_FLOATER_PRESETS[b] || [];
    map[b] = defs.map((d, idx) => ({
      id: d.id,
      x: d.x,
      z: d.z,
      anchorX: d.x,
      anchorZ: d.z,
      vx: 0,
      vz: 0,
      rot: d.rot || 0,
      angVel: 0,
      phase: idx * 1.9 + 0.6,
      mass: d.mass || 1.0,
      radius: d.radius ?? 0.44,
      scale: d.scale ?? 1.0,
      tint: d.tint ?? null,
      decorative: !!d.decorative,
      kind: d.kind || 'driftwood',
      bob: 0,
      roll: 0,
      pitch: 0,
      hitCooldown: 0,
    }));
  }
  return map[b];
}

export function updateTrailPebbles(ctx: WaterFxContext, dt: number): void {
  if (!ctx.isCanyon() || ctx.game.inHouse) return;
  const pebbles = ctx.getTrailPebbles();
  const px = ctx.game.player.x;
  const pz = ctx.game.player.z;
  const onFoot = !ctx.isSailingBoat() && ctx.game.player.y >= 1.15;
  const pMoving = onFoot && (ctx.game.player.moving || (ctx.game.player.speed || 0) > 0.25);
  const particles = ctx.game.particles as Array<Record<string, unknown>> | undefined;

  for (let i = 0; i < pebbles.length; i++) {
    const p = pebbles[i];
    if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
    if (pMoving && p.cd <= 0) {
      const dx = p.x - px;
      const dz = p.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.56) {
        const inv = dist > 0.02 ? 1 / dist : 1;
        const nx = dist > 0.02 ? dx * inv : 1;
        const nz = dist > 0.02 ? dz * inv : 0;
        p.velX += nz * 11.5 + (Math.random() - 0.5) * 4.0;
        p.velZ += -nx * 11.5 + (Math.random() - 0.5) * 4.0;
        p.hopY = 0.026;
        p.cd = 0.34;
        if (particles && particles.length < 220) {
          particles.push({
            x: p.x,
            y: p.y + 0.05,
            z: p.z,
            vx: nx * 0.45 + (Math.random() - 0.5) * 0.4,
            vy: 0.45 + Math.random() * 0.35,
            vz: nz * 0.45 + (Math.random() - 0.5) * 0.4,
            life: 0.26,
            maxLife: 0.26,
            drop: false,
            tint: [0.85, 0.68, 0.5],
          });
        }
      }
    }
    const kSpring = 64.0;
    const damp = 9.5;
    p.velX += (-kSpring * p.tiltX - damp * p.velX) * dt;
    p.velZ += (-kSpring * p.tiltZ - damp * p.velZ) * dt;
    p.tiltX = Math.max(-0.55, Math.min(0.55, p.tiltX + p.velX * dt));
    p.tiltZ = Math.max(-0.55, Math.min(0.55, p.tiltZ + p.velZ * dt));
    if (p.hopY > 0) p.hopY = Math.max(0, p.hopY - 0.16 * dt);
  }
}

export function updateAmbientFloaters(ctx: WaterFxContext, dt: number, t: number): void {
  if (ctx.isOctopusArena()) return;
  const sailing = ctx.isSailingBoat();
  const extraRings = ctx.game.extraRings as Array<Record<string, unknown>>;

  if (ctx.isCanyon() && !ctx.game.woodBoatRepaired && Array.isArray(ctx.game.floatingPlanks)) {
    const planks = ctx.game.floatingPlanks as Array<Record<string, unknown>>;
    planks.forEach((p) => {
      if (p.anchorX === undefined) {
        p.anchorX = p.x;
        p.anchorZ = p.z;
      }
      const st = ctx.stepFloatingBodyPhysics(p, dt, t, {
        biome: 'canyon',
        boat: ctx.game.boat,
        sailing,
        canDrift: true,
        anchorPos: { x: p.anchorX, z: p.anchorZ },
        maxDriftRadius: 0.72,
      });
      p.bob = st.bob;
      p.roll = st.roll;
      p.pitch = st.pitch;
    });
  }

  const list = getAmbientFloaters(ctx, ctx.game.biome);
  for (let i = 0; i < list.length; i++) {
    const fl = list[i];
    if (fl.collected) continue;
    const isDecor = !!fl.decorative;
    if (
      !isDecor &&
      sailing &&
      !ctx.game.titleScreen &&
      Math.hypot(ctx.game.boat.x - (fl.x as number), ctx.game.boat.z - (fl.z as number)) <= 2.1
    ) {
      ctx.collectAmbientFloater(fl);
      continue;
    }
    const st = ctx.stepFloatingBodyPhysics(fl, dt, t, {
      biome: ctx.game.biome,
      boat: ctx.game.boat,
      sailing,
      canDrift: true,
      anchorPos: { x: fl.anchorX, z: fl.anchorZ },
      maxDriftRadius: isDecor ? 1.85 : 2.35,
    });
    fl.bob = st.bob;
    fl.roll = st.roll;
    fl.pitch = st.pitch;
    if (st.boatHit) {
      const fx = fl.x as number;
      const fz = fl.z as number;
      const isTiny = fl.kind === 'leaf' || fl.kind === 'lotus_flower';
      pushWaterImpulse(ctx, fx, fz, isTiny ? 0.24 : 0.58, 1.35);
      extraRings.push({
        x: fx,
        z: fz,
        life: isTiny ? 0.45 : 0.65,
        decay: isTiny ? 1.25 : 1.05,
        scale: isTiny ? 0.42 : 0.74,
        alpha: isTiny ? 0.36 : 0.58,
        tint: [0.84, 0.98, 1.0],
      });
      if (!isTiny) {
        ctx.spawnSplashBurst(fx, 0.06, fz, 3, [0.88, 0.98, 1.0], 1.25, 'drop');
        ctx.Audio.playWaterWakeWash?.(calcWaterPan(ctx, fx, fz), 0.55, true);
      }
    }
  }
}

export function updateWaterStructures(ctx: WaterFxContext, dt: number, t: number): void {
  if (ctx.isOctopusArena() || ctx.game.titleScreen) return;
  if (!ctx.game.waterStructCd || typeof ctx.game.waterStructCd !== 'object') {
    ctx.game.waterStructCd = {};
  }
  const cdMap = ctx.game.waterStructCd as Record<string, number>;
  const list = ctx.getWaterStructures(ctx.game.biome);
  if (!list.length) return;

  const sailing = ctx.isSailingBoat();
  const bSpd = sailing ? ctx.game.boat.speed || 0 : 0;
  const wind = ctx.game.wind as { strength?: number; gust?: number } | undefined;
  const windStr = wind ? (wind.strength || 0) + (wind.gust || 0) * 0.6 : 0.4;
  const extraRings = ctx.game.extraRings as Array<Record<string, unknown>>;

  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    const key = `${ctx.game.biome}_${i}`;
    const cd = Math.max(0, (cdMap[key] || 0) - dt);
    cdMap[key] = cd;
    if (cd > 0) continue;

    const cur = ctx.sampleWaterCurrent(ctx.game.biome, s.x, s.z, t);
    const dBoat = sailing ? Math.hypot(s.x - ctx.game.boat.x, s.z - ctx.game.boat.z) : 99;
    const boatWash = sailing && bSpd > 0.95 && dBoat < s.r + 3.1 ? Math.min(1.0, (bSpd - 0.6) / 3.8) : 0;
    if (boatWash > 0.18) {
      cdMap[key] = 0.48 + Math.random() * 0.2;
      const wx = s.x + (ctx.game.boat.x - s.x) * (s.r / Math.max(0.4, dBoat));
      const wz = s.z + (ctx.game.boat.z - s.z) * (s.r / Math.max(0.4, dBoat));
      pushWaterImpulse(ctx, wx, wz, 0.42 + boatWash * 0.36, 1.35);
      extraRings.push({
        x: wx,
        z: wz,
        life: 0.68,
        decay: 1.05,
        scale: 0.72 + boatWash * 0.35,
        alpha: 0.56,
        tint: [0.86, 0.98, 1.0],
      });
      if (boatWash > 0.32) {
        ctx.Audio.playWaterWakeWash?.(calcWaterPan(ctx, wx, wz), boatWash * 0.75, false);
      }
    } else if (cur.strength > 0.16 || windStr > 0.65) {
      cdMap[key] = 1.65 + Math.random() * 1.45;
      const fLen = Math.hypot(cur.vx, cur.vz) || 1;
      const off = s.r * 0.85;
      const ex = s.x + (cur.vx / fLen) * off;
      const ez = s.z + (cur.vz / fLen) * off;
      extraRings.push({
        x: ex,
        z: ez,
        vx: cur.vx * 0.55,
        vz: cur.vz * 0.55,
        life: 0.78,
        decay: 0.92,
        scale: Math.max(0.48, Math.min(1.1, s.r * 0.85)),
        alpha: 0.36 + cur.strength * 0.2,
        tint: [0.8, 0.97, 1.0],
      });
    }
  }
}

export function updateWaterSigns(ctx: WaterFxContext, dt: number): void {
  const signs = ctx.game.waterSigns as Array<{ life: number; rot: number; spin: number }>;
  for (let i = 0; i < signs.length; i++) {
    const s = signs[i];
    s.life -= dt;
    s.rot += s.spin * dt;
  }
  ctx.game.waterSigns = signs.filter((s) => s.life > 0);
  if (ctx.game.titleScreen || ctx.isOctopusArena()) return;

  ctx.game.waterSignT = (ctx.game.waterSignT as number) - dt;
  if ((ctx.game.waterSignT as number) <= 0) {
    ctx.game.waterSignT = 1.8 + Math.random() * 0.8;
    const extraRings = ctx.game.extraRings as Array<Record<string, unknown>>;
    const particles = ctx.game.particles as Array<Record<string, unknown>>;
    const order = ctx.game.order as { id?: string; done?: boolean } | undefined;

    if (ctx.isCelestialGrotto()) {
      const sh = ctx.MICRO_HABITATS.celestial_grotto.SHALLOWS.rect;
      spawnWaterSign(
        ctx,
        sh.minX + Math.random() * (sh.maxX - sh.minX),
        sh.minZ + Math.random() * (sh.maxZ - sh.minZ),
        'prism',
        { tint: [0.42, 0.96, 1.0], sz: 0.36, life: 1.05, alpha: 0.88 },
      );
      const angW = Math.random() * Math.PI * 2;
      const radW = 4.2 + Math.random() * 3.0;
      extraRings.push({
        x: ctx.GROTTO_WHIRLPOOL_POS.x + Math.cos(angW) * radW,
        z: ctx.GROTTO_WHIRLPOOL_POS.z + Math.sin(angW) * radW,
        life: 0.95,
        decay: 0.65,
        scale: 1.25,
        alpha: 0.48,
        tint: [0.42, 0.92, 1.0],
      });
    } else if (ctx.isCanyon()) {
      if (order && order.id === 'c8_vidralume' && !order.done) {
        const px = -6.8 + Math.random() * 4.0;
        const pz = -6.2 + Math.random() * 3.8;
        spawnWaterSign(ctx, px, pz, 'prism', { tint: [0.68, 0.9, 1.0], sz: 0.4, life: 1.0, alpha: 0.92 });
      }
      if (Math.random() < 0.55) {
        const rk = ctx.MICRO_HABITATS.canyon.ROCKY.rect;
        const bx = rk.minX + Math.random() * (rk.maxX - rk.minX);
        const bz = rk.minZ + Math.random() * (rk.maxZ - rk.minZ);
        particles.push({
          x: bx,
          y: -0.78,
          z: bz,
          vx: 0,
          vy: 0.58 + Math.random() * 0.25,
          vz: 0,
          life: 1.8,
          maxLife: 1.8,
          bubble: true,
          drop: true,
          ph: Math.random() * 6,
          tint: [0.68, 0.88, 0.96],
          ringTint: [0.76, 0.94, 0.98],
        });
      } else {
        const ab = ctx.MICRO_HABITATS.canyon.ABYSS.rect;
        const ax = ab.minX + Math.random() * (ab.maxX - ab.minX);
        const az = ab.minZ + Math.random() * (ab.maxZ - ab.minZ);
        extraRings.push({ x: ax, z: az, life: 0.92, decay: 0.65, scale: 1.25, alpha: 0.44, tint: [0.45, 0.78, 0.95] });
      }
    } else if (ctx.isSanctuary()) {
      if (order && order.id === 'c8_vidralume' && !order.done) {
        const ar = ctx.MICRO_HABITATS.sanctuary.SHALLOWS.rect;
        spawnWaterSign(
          ctx,
          ar.minX + Math.random() * (ar.maxX - ar.minX),
          ar.minZ + Math.random() * (ar.maxZ - ar.minZ),
          'prism',
          { tint: [0.68, 0.9, 1.0], sz: 0.4, life: 1.0, alpha: 0.92 },
        );
      }
      const hb = ctx.MICRO_HABITATS.sanctuary.ABYSS.rect;
      const ax = hb.minX + Math.random() * (hb.maxX - hb.minX);
      const az = hb.minZ + Math.random() * (hb.maxZ - hb.minZ);
      if (!ctx.isSanctuarySpotBlocked(ax, az, 0.6)) {
        extraRings.push({ x: ax, z: az, life: 0.92, decay: 0.65, scale: 1.25, alpha: 0.44, tint: [0.45, 0.84, 0.96] });
      }
    }
  }
}
