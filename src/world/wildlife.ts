import type { GameState, TimePhase } from '../types';

export type WildlifeKind = 'wolf' | 'rabbit' | 'hawk';

export type WildlifePoint = [number, number, number];

export interface WildlifeRouteDef {
  id: string;
  useTerrainY?: boolean;
  points: WildlifePoint[];
}

export const WOLF_ROUTES: WildlifeRouteDef[] = [
  {
    id: 'north_west_ridge',
    points: [
      [-34.0, 3.41, -21.8],
      [-27.0, 3.41, -22.3],
      [-19.5, 3.41, -21.7],
      [-12.0, 3.41, -22.2],
    ],
  },
  {
    id: 'north_east_ridge',
    points: [
      [3.5, 4.21, -22.3],
      [9.5, 4.21, -22.8],
      [15.5, 4.21, -22.2],
      [19.5, 4.21, -22.7],
    ],
  },
  {
    id: 'east_frontier_pass',
    useTerrainY: true,
    points: [
      [19.4, 1.31, -2.4],
      [21.6, 1.31, -0.8],
      [23.6, 1.31, 0.8],
      [21.4, 1.31, 2.5],
      [19.3, 1.31, 1.4],
    ],
  },
];

export const RABBIT_ROUTES: WildlifeRouteDef[] = [
  {
    id: 'camp_north_brush',
    useTerrainY: true,
    points: [
      [6.4, 1.31, -8.8],
      [9.6, 1.31, -9.2],
      [14.4, 1.31, -8.4],
      [17.8, 1.31, -6.2],
      [15.2, 1.31, -3.4],
    ],
  },
  {
    id: 'camp_sw_edge',
    useTerrainY: true,
    points: [
      [5.8, 1.31, 9.4],
      [8.8, 1.31, 9.8],
      [11.4, 1.31, 9.2],
      [10.6, 1.31, 4.6],
    ],
  },
  {
    id: 'camp_east_meadow',
    useTerrainY: true,
    points: [
      [16.6, 1.31, -1.2],
      [18.6, 1.31, 0.6],
      [18.8, 1.31, -3.2],
      [15.4, 1.31, -5.8],
    ],
  },
];

export const HAWK_ORBITS = [
  { cx: -17.5, cz: -1.0, rad: 12.5, radZ: 9.5, yMin: 9.5, yMax: 11.8 },
  { cx: -9.5, cz: -12.5, rad: 10.5, radZ: 7.0, yMin: 10.0, yMax: 12.2 },
];

export interface WildlifeEntity {
  kind: WildlifeKind;
  dir: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  phase: number;
  life: number;
  dustT?: number;
  maxX?: number;
  minX?: number;
  cx?: number;
  cz?: number;
  rad?: number;
  radZ?: number;
  ang?: number;
  spd?: number;
  routeId?: string;
  route?: WildlifePoint[];
  wpIdx?: number;
  wpStep?: number;
  speed?: number;
  pauseT?: number;
  useTerrainY?: boolean;
}

export interface WildlifeContext {
  game: GameState;
  BUCKET_POS: { x: number; y: number; z: number };
  Audio: {
    playDistantWolfHowl?: (pan: number) => void;
    playFlyingGolemEcho?: (pan: number) => void;
    playBirdWarn: () => void;
    playBirdScared: () => void;
    playBirdSteal: () => void;
  };
  isCanyon: () => boolean;
  isSanctuary: () => boolean;
  isModalOpen: () => boolean;
  getTimePhase: () => TimePhase;
  getTerrainY?: (x: number, z: number) => number;
  showBanner: (txt: string, sec?: number) => void;
  flashVignette: (color: string, sec?: number) => void;
  spawnSplashBurst: (
    x: number,
    y: number,
    z: number,
    count?: number,
    tint?: number[],
    vyBase?: number,
    kind?: string,
  ) => void;
  saveProgress: () => void;
  updateHUD: () => void;
}

export function spawnWildlife(
  ctx: WildlifeContext,
  kind: WildlifeKind = 'wolf',
  routeIdx?: number,
): WildlifeEntity | null {
  if (!ctx.isCanyon()) return null;
  const wildlife = ctx.game.wildlife as WildlifeEntity[];

  if (kind === 'wolf') {
    const idx =
      routeIdx !== undefined
        ? ((routeIdx % WOLF_ROUTES.length) + WOLF_ROUTES.length) % WOLF_ROUTES.length
        : Math.floor(Math.random() * WOLF_ROUTES.length);
    const routeDef = WOLF_ROUTES[idx];
    const forward = Math.random() < 0.5;
    const pts = routeDef.points;
    const startIdx = forward ? 0 : pts.length - 1;
    const nextIdx = forward ? 1 : pts.length - 2;
    const start = pts[startIdx];
    const next = pts[nextIdx];
    const w: WildlifeEntity = {
      kind: 'wolf',
      routeId: routeDef.id,
      route: pts,
      wpIdx: nextIdx,
      wpStep: forward ? 1 : -1,
      speed: 2.3 + Math.random() * 0.6,
      pauseT: 0,
      useTerrainY: routeDef.useTerrainY,
      dir: next[0] >= start[0] ? 1 : -1,
      x: start[0],
      y: routeDef.useTerrainY && ctx.getTerrainY ? ctx.getTerrainY(start[0], start[2]) : start[1],
      z: start[2],
      vx: 0,
      vz: 0,
      phase: Math.random() * 6.28,
      life: 28.0,
      dustT: 0.28,
    };
    wildlife.push(w);
    if (ctx.getTimePhase() === 'NIGHT' && ctx.Audio.playDistantWolfHowl) {
      const pan = routeDef.id === 'north_west_ridge' ? -0.45 : routeDef.id === 'north_east_ridge' ? 0.35 : 0.6;
      ctx.Audio.playDistantWolfHowl(pan);
    }
    return w;
  }

  if (kind === 'rabbit') {
    const idx =
      routeIdx !== undefined
        ? ((routeIdx % RABBIT_ROUTES.length) + RABBIT_ROUTES.length) % RABBIT_ROUTES.length
        : Math.floor(Math.random() * RABBIT_ROUTES.length);
    const routeDef = RABBIT_ROUTES[idx];
    const forward = Math.random() < 0.5;
    const pts = routeDef.points;
    const startIdx = forward ? 0 : pts.length - 1;
    const nextIdx = forward ? 1 : pts.length - 2;
    const start = pts[startIdx];
    const next = pts[nextIdx];
    const r: WildlifeEntity = {
      kind: 'rabbit',
      routeId: routeDef.id,
      route: pts,
      wpIdx: nextIdx,
      wpStep: forward ? 1 : -1,
      speed: 1.45 + Math.random() * 0.45,
      pauseT: 0,
      useTerrainY: true,
      dir: next[0] >= start[0] ? 1 : -1,
      x: start[0],
      y: ctx.getTerrainY ? ctx.getTerrainY(start[0], start[2]) : start[1],
      z: start[2],
      vx: 0,
      vz: 0,
      phase: Math.random() * 6.28,
      life: 24.0,
      dustT: 0.45,
    };
    wildlife.push(r);
    return r;
  }

  if (kind === 'hawk') {
    const existing = wildlife.filter((w) => w.kind === 'hawk').length;
    const orbit = HAWK_ORBITS[existing % HAWK_ORBITS.length];
    const ang = Math.random() * Math.PI * 2;
    const h: WildlifeEntity = {
      kind: 'hawk',
      dir: 1,
      cx: orbit.cx,
      cz: orbit.cz,
      rad: orbit.rad,
      radZ: orbit.radZ,
      ang,
      spd: (0.16 + Math.random() * 0.08) * (existing % 2 === 0 ? 1 : -1),
      y: orbit.yMin + Math.random() * (orbit.yMax - orbit.yMin),
      x: orbit.cx + Math.cos(ang) * orbit.rad,
      z: orbit.cz + Math.sin(ang) * orbit.radZ,
      vx: 0,
      vz: 0,
      phase: Math.random() * 6.28,
      life: 999,
    };
    wildlife.push(h);
    return h;
  }

  return null;
}

export function spawnFlyingGolem(ctx: WildlifeContext): boolean {
  if (!ctx.isCanyon()) return false;
  const fg = ctx.game.flyingGolem as Record<string, unknown>;
  fg.active = true;
  fg.dir = Math.random() < 0.5 ? 1 : -1;
  fg.x = (fg.dir as number) > 0 ? -28.5 : 22.5;
  fg.y = 7.4;
  fg.z = -12.5;
  fg.spd = 2.35;
  fg.echoPlayed = false;
  fg.phase = 0;
  ctx.Audio.playFlyingGolemEcho?.((fg.dir as number) > 0 ? -0.6 : 0.6);
  ctx.showBanner('✨ Uma sombra colossal desliza sobre o cânion... Um Golem Antigo cruza o céu!', 3.2);
  return true;
}

export function updateWildlife(ctx: WildlifeContext, dt: number, t: number): void {
  if (!ctx.isCanyon()) return;
  const wildlife = ctx.game.wildlife as WildlifeEntity[];
  const particles = ctx.game.particles as Array<Record<string, unknown>>;

  const hawkCount = wildlife.filter((w) => w.kind === 'hawk').length;
  if (hawkCount < 2) spawnWildlife(ctx, 'hawk');

  let wildlifeTimer = (ctx.game.wildlifeTimer as number) - dt;
  if (wildlifeTimer <= 0) {
    wildlifeTimer = 9.0 + Math.random() * 9.0;
    const groundCount = wildlife.filter((w) => w.kind !== 'hawk').length;
    if (groundCount < 3) {
      spawnWildlife(ctx, Math.random() < 0.52 ? 'wolf' : 'rabbit');
    }
  }
  ctx.game.wildlifeTimer = wildlifeTimer;

  for (let i = wildlife.length - 1; i >= 0; i--) {
    const w = wildlife[i];
    if (w.kind === 'hawk') {
      w.phase += dt * 4.2;
      const prevX = w.x;
      w.ang = (w.ang ?? 0) + (w.spd ?? 0) * dt;
      w.x = (w.cx ?? -17.5) + Math.cos(w.ang) * (w.rad ?? 12.5);
      w.z = (w.cz ?? -1.0) + Math.sin(w.ang) * (w.radZ ?? w.rad ?? 9.5);
      w.dir = w.x - prevX >= 0 ? 1 : -1;
      continue;
    }

    w.life -= dt;
    if ((w.pauseT ?? 0) > 0) {
      w.pauseT = Math.max(0, (w.pauseT ?? 0) - dt);
      w.vx = 0;
      w.vz = 0;
      if (w.life <= 0) wildlife.splice(i, 1);
      continue;
    }

    w.phase += dt * (w.kind === 'rabbit' ? 9.5 : 8.0);
    if (w.route && w.route.length > 0 && w.wpIdx !== undefined) {
      const target = w.route[w.wpIdx];
      const dx = target[0] - w.x;
      const dz = target[2] - w.z;
      const dist = Math.hypot(dx, dz);
      const spd = w.speed ?? (w.kind === 'wolf' ? 2.4 : 1.5);
      if (dist <= Math.max(0.18, spd * dt)) {
        w.x = target[0];
        w.z = target[2];
        w.y = w.useTerrainY && ctx.getTerrainY ? ctx.getTerrainY(w.x, w.z) : target[1];
        const nextIdx = w.wpIdx + (w.wpStep ?? 1);
        if (nextIdx < 0 || nextIdx >= w.route.length) {
          wildlife.splice(i, 1);
          continue;
        }
        w.wpIdx = nextIdx;
        if (Math.random() < 0.45) {
          w.pauseT = 0.7 + Math.random() * 1.1;
          w.vx = 0;
          w.vz = 0;
        }
      } else {
        const inv = 1 / dist;
        w.vx = dx * inv * spd;
        w.vz = dz * inv * spd;
        w.x += w.vx * dt;
        w.z += w.vz * dt;
        if (Math.abs(w.vx) > 0.02) w.dir = w.vx >= 0 ? 1 : -1;
        w.y = w.useTerrainY && ctx.getTerrainY ? ctx.getTerrainY(w.x, w.z) : target[1];
      }
    } else {
      w.x += w.vx * dt;
      w.z += w.vz * dt;
    }

    if ((w.kind === 'wolf' || w.kind === 'rabbit') && (w.pauseT ?? 0) <= 0) {
      w.dustT = (w.dustT ?? 0) - dt;
      if (w.dustT <= 0) {
        w.dustT = w.kind === 'wolf' ? 0.35 : 0.55;
        particles.push({
          x: w.x - w.dir * 0.22,
          y: w.y + 0.08,
          z: w.z,
          vx: (Math.random() - 0.5) * 0.18,
          vy: 0.25 + Math.random() * 0.15,
          vz: (Math.random() - 0.5) * 0.18,
          life: 0.55,
          decay: 1.0,
          sz: 0.24,
          tint: [0.85, 0.72, 0.52],
        });
      }
    }
    if (w.life <= 0) {
      wildlife.splice(i, 1);
    }
  }

  const fg = ctx.game.flyingGolem as {
    active: boolean;
    phase: number;
    x: number;
    y: number;
    dir: number;
    spd: number;
    echoPlayed: boolean;
    cooldown: number;
  };
  if (fg.active) {
    fg.phase += dt;
    fg.x += fg.dir * fg.spd * dt;
    fg.y = 7.4 + Math.sin(t * 0.9) * 0.42;
    if (!fg.echoPlayed && Math.abs(fg.x + 2.0) < 3.0) {
      fg.echoPlayed = true;
      ctx.Audio.playFlyingGolemEcho?.(0);
    }
    if (fg.x > 26.5 || fg.x < -34.5) {
      fg.active = false;
      fg.cooldown = 160 + Math.random() * 140;
    }
  } else if (!ctx.game.titleScreen) {
    fg.cooldown -= dt;
    if (fg.cooldown <= 0) spawnFlyingGolem(ctx);
  }
}

export function updateBirdThief(ctx: WildlifeContext, dt: number): void {
  if (ctx.isModalOpen() || ctx.isSanctuary()) return;
  const bt = ctx.game.birdThief as {
    state: string;
    cooldown: number;
    t: number;
    dur: number;
    stolenFish: { sp?: { name?: string } } | null;
    startX: number;
    startY: number;
    startZ: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
  };
  const B = ctx.BUCKET_POS;
  const distPB = Math.hypot(ctx.game.player.x - B.x, ctx.game.player.z - B.z);
  const bucket = ctx.game.bucket as Array<{ sp?: { name?: string } }>;

  if (bt.state === 'IDLE') {
    if (bucket.length > 3 && distPB > 2.8 && ctx.game.state === 'IDLE') {
      bt.cooldown -= dt;
      if (bt.cooldown <= 0) {
        bt.state = 'SWOOPING';
        bt.t = 0;
        bt.dur = 4.2;
        bt.stolenFish = null;
        bt.startX = -5.2;
        bt.startY = 5.4;
        bt.startZ = -4.0;
        bt.x = bt.startX;
        bt.y = bt.startY;
        bt.z = bt.startZ;
        ctx.Audio.playBirdWarn();
        ctx.showBanner('⚠️ Uma ave do cânion está mergulhando no seu balde! Corra até o balde!', 2.2);
      }
    }
  } else if (bt.state === 'SWOOPING') {
    bt.t += dt;
    const p = Math.min(1, bt.t / bt.dur);
    bt.x = bt.startX + (B.x - bt.startX) * p;
    bt.z = bt.startZ + (B.z - bt.startZ) * p;
    bt.y = bt.startY + (B.y + 0.55 - bt.startY) * (p * p);
    if (distPB < 2.2 && !ctx.isModalOpen()) {
      bt.state = 'SCARED';
      bt.vx = -2.2;
      bt.vy = 2.8;
      bt.vz = -1.5;
      ctx.Audio.playBirdScared();
      ctx.showBanner('✨ Você espantou a ave a tempo! Seu balde está seguro.', 1.8);
      ctx.spawnSplashBurst(bt.x, bt.y, bt.z, 8, [0.95, 0.72, 0.35], 1.6, 'drop');
    } else if (p >= 1) {
      if (bucket.length > 0) {
        const stolen = bucket.pop() ?? null;
        bt.stolenFish = stolen;
        bt.state = 'FLEEING';
        bt.vx = -2.8;
        bt.vy = 2.1;
        bt.vz = -1.9;
        ctx.Audio.playBirdSteal();
        ctx.flashVignette('rgba(239, 68, 68, 0.32)', 0.45);
        ctx.showBanner(`⚠️ A ave roubou ${stolen?.sp?.name || 'um peixe'} do balde!`, 2.6);
        ctx.saveProgress();
        ctx.updateHUD();
      } else {
        bt.state = 'IDLE';
        bt.cooldown = 36 + Math.random() * 24;
      }
    }
  } else if (bt.state === 'SCARED' || bt.state === 'FLEEING') {
    bt.x += bt.vx * dt;
    bt.y += bt.vy * dt;
    bt.z += bt.vz * dt;
    if (bt.y > 7.5 || Math.abs(bt.x) > 16 || Math.abs(bt.z) > 16) {
      bt.state = 'IDLE';
      bt.stolenFish = null;
      bt.cooldown = 42 + Math.random() * 34;
    }
  }
}
