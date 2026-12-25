import type { GameState, TimePhase } from '../types';

export type WildlifeKind = 'wolf' | 'rabbit' | 'hawk';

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
  ang?: number;
  spd?: number;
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

export function spawnWildlife(ctx: WildlifeContext, kind: WildlifeKind = 'wolf'): WildlifeEntity | null {
  if (!ctx.isCanyon()) return null;
  const wildlife = ctx.game.wildlife as WildlifeEntity[];

  if (kind === 'wolf') {
    const fromNorth = Math.random() < 0.6;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const w: WildlifeEntity = {
      kind: 'wolf',
      dir,
      x: dir > 0 ? (fromNorth ? -14.5 : 13.5) : fromNorth ? 12.0 : 21.8,
      y: fromNorth ? 3.41 : 1.31,
      z: fromNorth ? -11.6 + (Math.random() - 0.5) * 0.8 : 0.2 + (Math.random() - 0.5) * 0.7,
      vx: dir * (2.6 + Math.random() * 0.8),
      vz: 0,
      phase: Math.random() * 6.28,
      life: 14.0,
      dustT: 0.25,
      maxX: fromNorth ? 14.5 : 23.0,
      minX: fromNorth ? -16.5 : 12.5,
    };
    wildlife.push(w);
    if (ctx.getTimePhase() === 'NIGHT' && ctx.Audio.playDistantWolfHowl) {
      ctx.Audio.playDistantWolfHowl(fromNorth ? (dir > 0 ? -0.45 : 0.45) : 0.55);
    }
    return w;
  }

  if (kind === 'rabbit') {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const rx = 14.0 + Math.random() * 4.0;
    const rz = (Math.random() < 0.5 ? -8.5 : 8.5) + (Math.random() - 0.5) * 1.4;
    const r: WildlifeEntity = {
      kind: 'rabbit',
      dir,
      x: rx,
      y: 1.31,
      z: rz,
      vx: dir * (1.25 + Math.random() * 0.5),
      vz: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * 6.28,
      life: 12.0,
      dustT: 0.4,
    };
    wildlife.push(r);
    return r;
  }

  if (kind === 'hawk') {
    const cx = -3.5 + (Math.random() - 0.5) * 8.0;
    const cz = -3.0 + (Math.random() - 0.5) * 6.0;
    const rad = 7.5 + Math.random() * 5.0;
    const ang = Math.random() * Math.PI * 2;
    const h: WildlifeEntity = {
      kind: 'hawk',
      dir: 1,
      cx,
      cz,
      rad,
      ang,
      spd: (0.2 + Math.random() * 0.14) * (Math.random() < 0.5 ? 1 : -1),
      y: 8.8 + Math.random() * 2.4,
      x: cx + Math.cos(ang) * rad,
      z: cz + Math.sin(ang) * rad,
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
  fg.x = (fg.dir as number) > 0 ? -24.5 : 22.5;
  fg.y = 6.8;
  fg.z = -11.5;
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
      spawnWildlife(ctx, Math.random() < 0.55 ? 'wolf' : 'rabbit');
    }
  }
  ctx.game.wildlifeTimer = wildlifeTimer;

  for (let i = wildlife.length - 1; i >= 0; i--) {
    const w = wildlife[i];
    w.phase += dt * (w.kind === 'rabbit' ? 9.5 : w.kind === 'wolf' ? 8.0 : 4.2);
    if (w.kind === 'hawk') {
      const prevX = w.x;
      w.ang = (w.ang ?? 0) + (w.spd ?? 0) * dt;
      w.x = (w.cx ?? 0) + Math.cos(w.ang) * (w.rad ?? 8);
      w.z = (w.cz ?? 0) + Math.sin(w.ang) * (w.rad ?? 8);
      w.dir = w.x - prevX >= 0 ? 1 : -1;
      continue;
    }
    w.life -= dt;
    w.x += w.vx * dt;
    w.z += w.vz * dt;
    if (w.kind === 'wolf' || w.kind === 'rabbit') {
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
    if (w.life <= 0 || (w.kind === 'wolf' && (w.x > (w.maxX || 24) || w.x < (w.minX || -18)))) {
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
    fg.y = 6.8 + Math.sin(t * 0.9) * 0.42;
    if (!fg.echoPlayed && Math.abs(fg.x + 2.0) < 3.0) {
      fg.echoPlayed = true;
      ctx.Audio.playFlyingGolemEcho?.(0);
    }
    if (fg.x > 26.5 || fg.x < -28.5) {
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
        bt.startZ = -3.8;
        bt.x = bt.startX;
        bt.y = bt.startY;
        bt.z = bt.startZ;
        ctx.Audio.playBirdWarn();
        ctx.showBanner('🦅 ALERTA! Pássaro voando p/ roubar o balde! Aproxime-se!', 2.6);
      }
    } else if (bucket.length <= 3 || distPB <= 2.4) {
      bt.cooldown = Math.max(bt.cooldown, 4.0);
    }
  } else if (bt.state === 'SWOOPING') {
    if (bucket.length === 0) {
      bt.state = 'FLEEING';
      bt.t = 2.4;
      bt.vx = -2.2;
      bt.vy = 2.6;
      bt.vz = -1.8;
      return;
    }
    if (distPB < 2.25) {
      bt.state = 'FLEEING';
      bt.t = 2.5;
      bt.vx = -2.6;
      bt.vy = 2.8;
      bt.vz = -1.8;
      bt.cooldown = 18 + Math.random() * 10;
      ctx.Audio.playBirdScared();
      ctx.flashVignette('#34d399', 0.25);
      ctx.spawnSplashBurst(bt.x, bt.y, bt.z, 8, [0.95, 0.85, 0.65], 1.6);
      ctx.showBanner('🛡️ Você espantou o pássaro e protegeu o balde!', 1.8);
      return;
    }
    bt.t += dt / bt.dur;
    const p = Math.min(1, bt.t);
    bt.x = bt.startX + (B.x - bt.startX) * p;
    bt.z = bt.startZ + (B.z - bt.startZ) * p;
    bt.y = bt.startY + (B.y + 0.32 - bt.startY) * p + Math.sin(p * Math.PI) * 0.45;
    if (p >= 1) {
      const stolen = bucket.pop() || null;
      bt.stolenFish = stolen;
      bt.state = 'ESCAPING';
      bt.t = 3.6;
      bt.vx = -2.4;
      bt.vy = 2.1;
      bt.vz = -1.6;
      bt.cooldown = 20 + Math.random() * 10;
      ctx.Audio.playBirdSteal();
      ctx.flashVignette('#f43f5e', 0.38);
      ctx.spawnSplashBurst(B.x, B.y + 0.3, B.z, 10, [1.0, 0.85, 0.55], 2.0);
      ctx.saveProgress();
      ctx.updateHUD();
      ctx.showBanner(`🦅 Um pássaro roubou ${stolen?.sp?.name || 'um peixe'} do balde!`, 2.4);
    }
  } else if (bt.state === 'FLEEING' || bt.state === 'ESCAPING') {
    bt.x += bt.vx * dt;
    bt.y += bt.vy * dt;
    bt.z += bt.vz * dt;
    bt.t -= dt;
    if (bt.t <= 0 || bt.y > 9.0) {
      bt.state = 'IDLE';
      bt.stolenFish = null;
    }
  }
}
