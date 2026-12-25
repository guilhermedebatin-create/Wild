import type { GameState } from '../types';

export interface BossTentacle {
  id: number;
  cut: boolean;
  baseX: number;
  x: number;
  y: number;
  z: number;
  telegraph: number;
  movePhase: number;
}

export interface BossInkBolt {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}

export interface BossState {
  active: boolean;
  phase: 'ATTACKING' | 'TIRED' | 'REELING_TENTACLE' | 'VICTORY' | 'DEFEAT';
  hp: number;
  maxHp: number;
  boatX: number;
  boatZ: number;
  tentacles: BossTentacle[];
  inkBolts: BossInkBolt[];
  shotsLeft: number;
  shotTimer: number;
  tiredTimer: number;
  hookedIdx: number;
  reelProgress: number;
  inkSplashTimer: number;
  hitFlash: number;
  victoryTimer: number;
  defeatTimer: number;
}

export interface BossContext {
  game: GameState;
  keys: Record<string, boolean>;
  Audio: {
    setBattleMusic?: (active: boolean) => void;
    setOctopusBossMusic?: (active: boolean, tired?: boolean) => void;
    playHookSet?: () => void;
    playSplash: (big?: boolean) => void;
    playInkLaunch?: () => void;
    playBossTired?: () => void;
    playReelTick?: (norm: number, state: string) => void;
    playTentacleCut?: () => void;
    playBossVictory?: () => void;
    playInkHit?: () => void;
  };
  isModalOpen: () => boolean;
  closeModal: () => void;
  exitPlayerHouse: () => void;
  travelToBiome: (biome: string, instant?: boolean) => void;
  showBanner: (txt: string, sec?: number) => void;
  updateHUD: () => void;
  grantXp: (amount: number, source?: string) => void;
  saveProgress: () => void;
  spawnSplashBurst: (
    x: number,
    y: number,
    z: number,
    count?: number,
    tint?: number[],
    vyBase?: number,
    kind?: string,
  ) => void;
  getCamRay: (cx: number, cy: number) => { ex: number; ey: number; ez: number; dx: number; dy: number; dz: number } | null;
  raycastWater: (cx: number, cy: number) => { x: number; z: number } | null;
  setBossCamera: () => void;
}

export function isOctopusArena(game: GameState): boolean {
  const b = game.boss as BossState | undefined;
  return game.biome === 'octopus_arena' || Boolean(b && b.active);
}

export function buildBossTentacles(): BossTentacle[] {
  const xs = [-5.6, -4.1, -2.5, -1.0, 1.0, 2.5, 4.1, 5.6];
  return xs.map((bx, i) => ({
    id: i,
    cut: false,
    baseX: bx,
    x: bx,
    y: 1.2,
    z: -2.2 + Math.abs(bx) * 0.22,
    telegraph: 0,
    movePhase: i * 0.9,
  }));
}

export function updateBossHUD(game: GameState): void {
  if (typeof document === 'undefined') return;
  const hud = document.getElementById('bossHud');
  if (!hud) return;
  if (!isOctopusArena(game)) {
    hud.classList.add('hidden');
    return;
  }
  hud.classList.remove('hidden');
  const b = game.boss as BossState;
  const badge = document.getElementById('bossPhaseBadge');
  if (badge) {
    badge.className =
      'boss-phase-badge' +
      (b.phase === 'TIRED' ? ' is-tired' : b.phase === 'REELING_TENTACLE' ? ' is-reel' : '');
    badge.innerText =
      b.phase === 'TIRED'
        ? 'CANSADO — ARREMESSE [ESPAÇO]!'
        : b.phase === 'REELING_TENTACLE'
          ? 'PUXE O TENTÁCULO [ESPAÇO]!'
          : b.phase === 'VICTORY'
            ? 'VITÓRIA!'
            : b.phase === 'DEFEAT'
              ? 'DERROTADO!'
              : 'DESVIE DA TINTA [A/D]';
  }
  const hpRow = document.getElementById('bossHpRow');
  if (hpRow) {
    hpRow.innerHTML = Array.from(
      { length: b.maxHp },
      (_, i) => `<span class="boss-hp-pip ${i >= b.hp ? 'is-lost' : ''}" title="Vida"></span>`,
    ).join('');
  }
  const tRow = document.getElementById('bossTentaclesRow');
  if (tRow) {
    tRow.innerHTML = b.tentacles
      .map((tn) => `<span class="boss-tentacle-pip ${tn.cut ? 'is-cut' : ''}"></span>`)
      .join('');
  }
  const reelWrap = document.getElementById('bossReelWrap');
  const reelFill = document.getElementById('bossReelFill');
  if (reelWrap && reelFill) {
    const showR = b.phase === 'REELING_TENTACLE';
    reelWrap.classList.toggle('hidden', !showR);
    reelFill.style.width = `${Math.max(0, Math.min(100, b.reelProgress))}%`;
  }
  const splash = document.getElementById('bossInkSplash');
  if (splash) splash.classList.toggle('is-active', b.inkSplashTimer > 0);
}

export function enterOctopusArena(ctx: BossContext): void {
  const { game } = ctx;
  if (ctx.isModalOpen()) ctx.closeModal();
  if (game.inHouse) ctx.exitPlayerHouse();
  game.biome = 'octopus_arena';
  game.state = 'IDLE';
  game.reeling = false;
  game.rodEquipped = true;
  game.canyonBoatMode = true;
  const b = game.boss as BossState;
  b.active = true;
  b.phase = 'ATTACKING';
  b.hp = 3;
  b.maxHp = 3;
  b.boatX = 0;
  b.boatZ = 6.4;
  b.tentacles = buildBossTentacles();
  b.inkBolts = [];
  b.shotsLeft = 3;
  b.shotTimer = 1.25;
  b.tiredTimer = 0;
  b.hookedIdx = -1;
  b.reelProgress = 0;
  b.inkSplashTimer = 0;
  b.hitFlash = 0;
  b.victoryTimer = 0;
  b.defeatTimer = 0;
  game.boat.x = 0;
  game.boat.z = 6.4;
  game.boat.yaw = 0;
  game.player.x = 0;
  game.player.y = 0.24;
  game.player.z = 6.4;
  ctx.setBossCamera();
  ctx.Audio.setBattleMusic?.(false);
  ctx.Audio.setOctopusBossMusic?.(true, false);
  if (typeof document !== 'undefined') {
    document.body.classList.add('boss-arena-active');
    document.getElementById('banner')?.classList.remove('show');
  }
  ctx.showBanner('🐙 ORÁCULO DA FENDA! Desvie da tinta com [A/D] até ele se cansar!', 3.2);
  updateBossHUD(game);
  ctx.updateHUD();
}

export function exitOctopusArena(ctx: BossContext, victory = false): void {
  const { game } = ctx;
  const b = game.boss as BossState;
  b.active = false;
  b.inkBolts = [];
  b.inkSplashTimer = 0;
  b.hookedIdx = -1;
  game.reeling = false;
  if (typeof document !== 'undefined') {
    document.body.classList.remove('boss-arena-active');
    document.getElementById('bossHud')?.classList.add('hidden');
    document.getElementById('bossInkSplash')?.classList.remove('is-active');
  }
  ctx.Audio.setOctopusBossMusic?.(false);
  ctx.travelToBiome('canyon', true);
  if (victory) {
    ctx.showBanner('🏆 ORÁCULO DERROTADO! +800G • +450 XP • Troféu Único ganho & rota do Mundo 2 liberada!', 4.2);
  } else {
    ctx.showBanner('💦 Atingido 3× pela tinta! Você retornou à Área 1.0 (Cânion de Filgaia).', 3.2);
  }
  ctx.updateHUD();
}

export function getBossTargetTentacle(
  ctx: BossContext,
  fromPointer = false,
  clickX: number | null = null,
  clickY: number | null = null,
): BossTentacle | null {
  const b = ctx.game.boss as BossState;
  const alive = b.tentacles.filter((tn) => !tn.cut);
  if (!alive.length) return null;
  if (fromPointer && clickX !== null && clickY !== null) {
    const ray = ctx.getCamRay(clickX, clickY);
    if (ray && Math.abs(ray.dz) > 0.05) {
      let best: BossTentacle | null = null;
      let bestScore = Infinity;
      for (const tn of alive) {
        const tHit = (tn.z - ray.ez) / ray.dz;
        if (tHit <= 0) continue;
        const wx = ray.ex + ray.dx * tHit;
        const wy = ray.ey + ray.dy * tHit;
        const score = Math.hypot((wx - tn.x) * 1.15, (wy - tn.y) * 0.55);
        if (score < bestScore) {
          bestScore = score;
          best = tn;
        }
      }
      if (best) return best;
    }
    const wHit = ctx.raycastWater(clickX, clickY);
    if (wHit) {
      alive.sort((a, c) => Math.abs(a.x - wHit.x) - Math.abs(c.x - wHit.x));
      return alive[0];
    }
  }
  alive.sort((a, c) => Math.abs(a.x - b.boatX) - Math.abs(c.x - b.boatX));
  return alive[0];
}

export function tryHookBossTentacle(
  ctx: BossContext,
  fromPointer = false,
  clickX: number | null = null,
  clickY: number | null = null,
): boolean {
  const { game } = ctx;
  const b = game.boss as BossState;
  if (!isOctopusArena(game) || b.phase !== 'TIRED') return false;
  const target = getBossTargetTentacle(ctx, fromPointer, clickX, clickY);
  if (!target) return false;
  b.hookedIdx = target.id;
  b.phase = 'REELING_TENTACLE';
  b.reelProgress = 24;
  const lure = game.lure as { x: number; y: number; z: number };
  lure.x = target.x;
  lure.y = target.y + 0.5;
  lure.z = target.z;
  if (ctx.Audio.playHookSet) ctx.Audio.playHookSet();
  else ctx.Audio.playSplash(true);
  ctx.spawnSplashBurst(target.x, 0.35, target.z, 12, [1.0, 0.9, 0.35], 2.6, 'star');
  ctx.showBanner('⚡ FISGADO! Segure ou toque rápido [ESPAÇO / Clique] para puxar!', 2.2);
  updateBossHUD(game);
  ctx.updateHUD();
  return true;
}

export function updateOctopusBoss(ctx: BossContext, dt: number, t: number): void {
  const { game, keys } = ctx;
  if (!isOctopusArena(game)) return;
  const b = game.boss as BossState;
  b.inkSplashTimer = Math.max(0, b.inkSplashTimer - dt);
  b.hitFlash = Math.max(0, b.hitFlash - dt);

  let moveDir = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) moveDir -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) moveDir += 1;
  if (b.phase !== 'VICTORY' && b.phase !== 'DEFEAT') {
    b.boatX = Math.max(-6.4, Math.min(6.4, b.boatX + moveDir * 7.2 * dt));
    game.boat.x = b.boatX;
    game.boat.z = b.boatZ;
    game.player.x = b.boatX;
    game.player.z = b.boatZ;
    game.player.y = 0.24;
  }

  const alive = b.tentacles.filter((tn) => !tn.cut);
  const lastTwoMoving = alive.length <= 2;

  b.tentacles.forEach((tn) => {
    if (tn.cut) return;
    tn.telegraph = Math.max(0, tn.telegraph - dt);
    tn.movePhase += dt * (lastTwoMoving ? 2.8 : 1.3);
    const swayAmp = lastTwoMoving ? 2.2 : 0.45;
    const isHooked = b.phase === 'REELING_TENTACLE' && b.hookedIdx === tn.id;
    const pullK = isHooked ? b.reelProgress / 100 : 0;
    tn.x = Math.max(
      -6.6,
      Math.min(6.6, tn.baseX + Math.sin(tn.movePhase) * swayAmp + (isHooked ? Math.sin(t * 36) * 0.14 : 0)),
    );
    tn.y = 1.35 + Math.sin(tn.movePhase * 1.4) * 0.25 - pullK * 0.55;
    tn.z = -2.2 + Math.abs(tn.baseX) * 0.22 + pullK * 1.15;
  });

  if (b.phase === 'ATTACKING') {
    b.shotTimer -= dt;
    if (b.shotTimer <= 0 && alive.length > 0) {
      const shooter = alive[Math.floor(Math.random() * alive.length)];
      shooter.telegraph = 0.65;
      const speed = 7.4 + (8 - alive.length) * 0.45;
      const dx = b.boatX - shooter.x;
      const dz = b.boatZ - shooter.z;
      const len = Math.hypot(dx, dz) || 1;
      b.inkBolts.push({
        x: shooter.x,
        y: 1.25,
        z: shooter.z + 0.35,
        vx: (dx / len) * speed,
        vz: (dz / len) * speed,
        life: 3.5,
      });
      ctx.Audio.playInkLaunch?.();
      b.shotsLeft -= 1;
      if (b.shotsLeft <= 0) {
        b.phase = 'TIRED';
        b.tiredTimer = 7.5;
        ctx.Audio.playBossTired?.();
        ctx.Audio.setOctopusBossMusic?.(true, true);
        ctx.showBanner('😮‍💨 O Polvo cansou! Clique num tentáculo ou pressione [ESPAÇO]!', 2.8);
        ctx.updateHUD();
      } else {
        b.shotTimer = Math.max(0.75, 1.35 - (8 - alive.length) * 0.06);
      }
    }
  } else if (b.phase === 'TIRED') {
    b.tiredTimer -= dt;
    if (b.tiredTimer <= 0) {
      b.phase = 'ATTACKING';
      b.shotsLeft = Math.min(5, 3 + Math.floor((8 - alive.length) / 3));
      b.shotTimer = 0.95;
      ctx.Audio.setOctopusBossMusic?.(true, false);
      ctx.updateHUD();
    }
  } else if (b.phase === 'REELING_TENTACLE') {
    const tn = b.tentacles.find((x) => x.id === b.hookedIdx);
    if (!tn || tn.cut) {
      b.phase = 'TIRED';
      b.hookedIdx = -1;
      ctx.updateHUD();
    } else {
      const pulling = Boolean(keys['Space'] || game.reeling);
      b.reelProgress += (pulling ? 72 : -8) * dt;
      const lure = game.lure as { x: number; y: number; z: number };
      lure.x = tn.x;
      lure.y = tn.y + 0.65;
      lure.z = tn.z;
      if (pulling) ctx.Audio.playReelTick?.(b.reelProgress / 100, 'aligned');
      if (b.reelProgress >= 100) {
        tn.cut = true;
        b.hookedIdx = -1;
        b.reelProgress = 0;
        game.reeling = false;
        game.hitstopTimer = 0.06;
        game.shakeTimer = 0.25;
        game.shakePower = 0.22;
        ctx.Audio.playTentacleCut?.();
        ctx.spawnSplashBurst(tn.x, 0.35, tn.z, 16, [0.85, 0.45, 1.0], 3.2, 'star');
        const remain = b.tentacles.filter((x) => !x.cut).length;
        if (remain === 0) {
          b.phase = 'VICTORY';
          b.victoryTimer = 2.6;
          game.octopusBossDefeated = true;
          game.coins += 800;
          ctx.grantXp(450, 'boss');
          ctx.saveProgress();
          ctx.Audio.setOctopusBossMusic?.(false);
          ctx.Audio.playBossVictory?.();
          ctx.showBanner('🏆 TODOS OS 8 TENTÁCULOS CORTADOS! VITÓRIA ÉPICA!', 3.2);
        } else {
          b.phase = 'ATTACKING';
          b.shotsLeft = Math.min(5, 3 + Math.floor((8 - remain) / 3));
          b.shotTimer = 1.05;
          ctx.Audio.setOctopusBossMusic?.(true, false);
          ctx.showBanner(`⚔️ Tentáculo cortado! Restam ${remain}/8.`, 1.6);
        }
        ctx.updateHUD();
      } else if (b.reelProgress <= 0) {
        b.hookedIdx = -1;
        b.phase = 'TIRED';
        ctx.updateHUD();
      }
    }
  } else if (b.phase === 'VICTORY') {
    b.victoryTimer -= dt;
    if (b.victoryTimer <= 0) exitOctopusArena(ctx, true);
  } else if (b.phase === 'DEFEAT') {
    b.defeatTimer -= dt;
    if (b.defeatTimer <= 0) exitOctopusArena(ctx, false);
  }

  for (let i = b.inkBolts.length - 1; i >= 0; i--) {
    const bolt = b.inkBolts[i];
    bolt.life -= dt;
    bolt.x += bolt.vx * dt;
    bolt.z += bolt.vz * dt;
    if (
      bolt.z >= b.boatZ - 0.55 &&
      bolt.z <= b.boatZ + 0.85 &&
      Math.abs(bolt.x - b.boatX) < 1.05 &&
      b.phase !== 'DEFEAT' &&
      b.phase !== 'VICTORY'
    ) {
      b.inkBolts.splice(i, 1);
      b.hp -= 1;
      b.inkSplashTimer = 1.8;
      b.hitFlash = 0.35;
      game.shakeTimer = 0.25;
      game.shakePower = 0.25;
      ctx.Audio.playInkHit?.();
      if (b.hp <= 0) {
        b.phase = 'DEFEAT';
        b.defeatTimer = 2.0;
        b.inkBolts = [];
        ctx.updateHUD();
      }
      continue;
    }
    if (bolt.life <= 0 || bolt.z > 10.5) b.inkBolts.splice(i, 1);
  }

  updateBossHUD(game);
}
