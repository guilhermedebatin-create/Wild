import type { GameState, Species, TimePhase } from '../types';

export interface HotspotLegendaryContext {
  game: GameState;
  MAX_ACTIVE_FISH: number;
  GROTTO_WHIRLPOOL_POS: { x: number; z: number };
  BELL_TOWER_POS: { x: number; z: number };
  LEGEND_ZONES: Record<string, { minX: number; maxX: number; minZ: number; maxZ: number }>;
  Audio: {
    playMuffledBellEcho: (freq: number, dur: number, vol: number) => void;
    playSunkenBellToll: (freq: number, dur: number, vol: number) => void;
    playLegendaryStir: () => void;
  };
  isModalOpen: () => boolean;
  isSanctuary: () => boolean;
  isCelestialGrotto: () => boolean;
  getTimePhase: () => TimePhase;
  getBiomeSpeciesPool: (legendaryOnly: boolean) => Species[];
  pickWeightedSpecies: (pool: Species[]) => Species;
  clampToRiver: (x: number, z: number) => { x: number; z: number };
  pickSpawnPoint: (isLeg: boolean) => { x: number; z: number };
  showBanner: (txt: string, sec?: number) => void;
}

export function updateLegendarySystem(ctx: HotspotLegendaryContext, dt: number): void {
  const { game } = ctx;
  if (game.state === 'FIGHTING' || game.state === 'SHOWCASE' || ctx.isModalOpen()) return;
  const fishes = game.fishes as Array<Record<string, unknown>>;
  const extraRings = game.extraRings as Array<Record<string, unknown>>;
  const particles = game.particles as Array<Record<string, unknown>>;
  const legendary = game.legendary as { cooldown: number; rippleTimer: number };

  const lf = fishes.find((f) => f.isLegendary);
  if (lf) {
    lf.fadeAlpha = Math.min(1, ((lf.fadeAlpha as number) ?? 0.2) + dt * 0.8);
    if (game.state !== 'BITE' && game.state !== 'FAKE_BITE') {
      lf.stayTimer = (lf.stayTimer as number) - dt;
      legendary.rippleTimer -= dt;
      const sp = lf.sp as Species & { heavyWake?: boolean };
      if (legendary.rippleTimer <= 0) {
        if (sp.heavyWake) {
          legendary.rippleTimer = 2.3;
          extraRings.push({ x: lf.x, z: lf.z, life: 1.12, decay: 0.52, scale: 1.78, alpha: 0.88, tint: [0.22, 0.78, 0.88] });
          extraRings.push({
            x: (lf.x as number) + 0.34,
            z: (lf.z as number) - 0.24,
            life: 1.18,
            decay: 0.5,
            scale: 1.92,
            alpha: 0.72,
            tint: [0.35, 0.92, 1.0],
          });
          for (let bi = 0; bi < 2; bi++) {
            particles.push({
              x: (lf.x as number) + (Math.random() - 0.5) * 0.65,
              y: (lf.y as number) + 0.15,
              z: (lf.z as number) + (Math.random() - 0.5) * 0.65,
              vx: 0,
              vy: 0.72 + Math.random() * 0.25,
              vz: 0,
              life: 1.9,
              maxLife: 1.9,
              bubble: true,
              drop: true,
              ph: Math.random() * 6,
              tint: [0.42, 0.92, 0.98],
              ringTint: [0.48, 0.94, 1.0],
            });
          }
        } else {
          legendary.rippleTimer = 4.2;
          extraRings.push({ x: lf.x, z: lf.z, life: 1.0, decay: 0.7, scale: 1.15, tint: [0.22, 0.78, 0.88] });
        }
      }
      if (sp.id === 'soberano_sino_afogado') {
        lf.bellEchoTimer = ((lf.bellEchoTimer as number) ?? 6.5) - dt;
        if ((lf.bellEchoTimer as number) <= 0) {
          lf.bellEchoTimer = 10.5 + Math.random() * 3.0;
          ctx.Audio.playMuffledBellEcho(98.0, 2.9, 0.048);
          extraRings.push({ x: lf.x, z: lf.z, life: 1.25, decay: 0.48, scale: 1.95, alpha: 0.9, tint: [0.28, 0.86, 0.98] });
          extraRings.push({
            x: (lf.x as number) - 0.25,
            z: (lf.z as number) + 0.2,
            life: 1.08,
            decay: 0.56,
            scale: 1.45,
            alpha: 0.8,
            tint: [0.92, 0.74, 0.34],
          });
        }
      }
      if ((lf.stayTimer as number) <= 0) {
        game.fishes = fishes.filter((f) => f !== lf);
        const phNow = ctx.getTimePhase();
        legendary.cooldown = (phNow === 'NIGHT' || phNow === 'DUSK' ? 15 : 21) + Math.random() * 14;
        extraRings.push({ x: lf.x, z: lf.z, life: 1.0, decay: 0.75, scale: sp.heavyWake ? 1.55 : 1.0, tint: [0.22, 0.78, 0.88] });
        ctx.showBanner('🌫️ A sombra ancestral mergulhou nas profundezas...', 1.8);
      }
    }
    return;
  }

  const wSpd = game.weather.type === 'ETHER_RAIN' ? 2.0 : game.weather.type === 'RAIN' ? 1.35 : 1.0;
  const lureObj = game.lure as { y: number };
  const bellBoost =
    game.state === 'FISHING' && game.equippedLure && game.equippedLure.id === 'bronze_bell' && lureObj.y <= -0.75
      ? 1.22
      : 1.0;
  legendary.cooldown -= dt * wSpd * bellBoost;
  if (legendary.cooldown <= 0) {
    const cands = ctx.getBiomeSpeciesPool(true);
    if (!cands.length) return;
    const sp = ctx.pickWeightedSpecies(cands) as Species & { zone?: string; y?: number; heavyWake?: boolean };
    const fight = game.fight as { fish?: unknown };
    if (fishes.length >= ctx.MAX_ACTIVE_FISH) {
      const idx = fishes.findIndex((f) => !f.isLegendary && f !== fight.fish);
      if (idx >= 0) fishes.splice(idx, 1);
    }
    let sx: number;
    let sz: number;
    if (ctx.isCelestialGrotto()) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 4.6 + Math.random() * 1.8;
      const clL = ctx.clampToRiver(
        ctx.GROTTO_WHIRLPOOL_POS.x + Math.cos(ang) * rad,
        ctx.GROTTO_WHIRLPOOL_POS.z + Math.sin(ang) * rad,
      );
      sx = clL.x;
      sz = clL.z;
    } else if (ctx.isSanctuary()) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 4.9 + Math.random() * 2.1;
      const clL = ctx.clampToRiver(ctx.BELL_TOWER_POS.x + Math.cos(ang) * rad, ctx.BELL_TOWER_POS.z + Math.sin(ang) * rad);
      sx = clL.x;
      sz = clL.z;
    } else {
      const zn = (sp.zone && ctx.LEGEND_ZONES[sp.zone]) || ctx.LEGEND_ZONES.ruins_abyss;
      sx = zn.minX + Math.random() * (zn.maxX - zn.minX);
      sz = zn.minZ + Math.random() * (zn.maxZ - zn.minZ);
    }
    fishes.push({
      sp,
      x: sx,
      y: sp.y,
      z: sz,
      dir: Math.random() < 0.5 ? 1 : -1,
      isLegendary: true,
      fadeAlpha: 0.05,
      stayTimer: 44 + Math.random() * 16,
      bellEchoTimer: sp.id === 'soberano_sino_afogado' ? 6.5 : 99,
      techOk: false,
      interest: 0,
      wasChasing: false,
      disinterestTimer: 0,
      phase: Math.random() * 6,
    });
    legendary.rippleTimer = sp.heavyWake ? 2.3 : 3.5;
    if (sp.id === 'soberano_sino_afogado') {
      extraRings.push({ x: sx, z: sz, life: 1.25, decay: 0.48, scale: 1.65, alpha: 0.9, tint: [0.24, 0.86, 0.98] });
      extraRings.push({ x: sx + 0.32, z: sz - 0.25, life: 1.32, decay: 0.48, scale: 1.95, alpha: 0.85, tint: [0.95, 0.78, 0.34] });
      extraRings.push({ x: sx - 0.28, z: sz + 0.22, life: 1.15, decay: 0.62, scale: 1.3, alpha: 0.8, tint: [0.35, 0.94, 0.98] });
      if (ctx.isSanctuary()) ctx.Audio.playSunkenBellToll(110.0, 3.0, 0.095);
      else ctx.Audio.playMuffledBellEcho(98.0, 3.0, 0.055);
    } else {
      extraRings.push({ x: sx, z: sz, life: 1.2, decay: 0.65, tint: [0.22, 0.92, 0.88] });
      extraRings.push({ x: sx + 0.3, z: sz - 0.25, life: 1.0, decay: 0.75, tint: [0.95, 0.88, 0.35] });
      if (ctx.isSanctuary()) ctx.Audio.playSunkenBellToll(130.81, 2.8, 0.095);
      else ctx.Audio.playLegendaryStir();
    }
    const legBanner = ctx.isCelestialGrotto()
      ? '🌀 Uma sombra cristalina orbita o Redemoinho da Gruta Celestial...'
      : sp.id === 'soberano_sino_afogado'
        ? ctx.isSanctuary()
          ? '🔔 O Sino Afogado ressoa sob as águas! O Soberano despertou!'
          : '🔔 Um som grave de sino ecoa do Abismo das Ruínas...'
        : sp.zone === 'golem_pool'
          ? '🌊 As águas sob o Golem agitam-se profundamente...'
          : '🌊 Uma sombra ancestral surgiu no Abismo das Ruínas...';
    ctx.showBanner(legBanner, 2.2);
  }
}

export function updateHotspotSystem(ctx: HotspotLegendaryContext, dt: number): void {
  const { game } = ctx;
  const hs = game.hotspot as { active: boolean; x: number; z: number; timer: number; pulseTimer: number };
  const extraRings = game.extraRings as Array<Record<string, unknown>>;
  const particles = game.particles as Array<Record<string, unknown>>;
  const step = !hs.active && game.weather.type === 'WIND' ? dt * 1.25 : dt;
  hs.timer -= step;
  if (!hs.active) {
    if (hs.timer <= 0) {
      hs.active = true;
      if (ctx.isSanctuary() || ctx.isCelestialGrotto()) {
        const ptH = ctx.pickSpawnPoint(false);
        hs.x = ptH.x;
        hs.z = ptH.z;
      } else {
        hs.x = -11.0 + Math.random() * 9.4;
        hs.z = -3.4 + Math.random() * 10.6;
      }
      hs.timer = 26 + Math.random() * 10;
      hs.pulseTimer = 0;
      extraRings.push({ x: hs.x, z: hs.z, life: 0.9, tint: [0.65, 0.98, 1.0] });
    }
    return;
  }
  hs.pulseTimer -= dt;
  if (hs.pulseTimer <= 0) {
    hs.pulseTimer = 0.48;
    extraRings.push({
      x: hs.x + (Math.random() - 0.5) * 0.45,
      z: hs.z + (Math.random() - 0.5) * 0.45,
      life: 0.65,
      decay: 1.1,
      tint: [0.72, 0.98, 1.0],
    });
    particles.push({
      x: hs.x + (Math.random() - 0.5) * 0.5,
      y: 0.06,
      z: hs.z + (Math.random() - 0.5) * 0.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: 1.1 + Math.random() * 0.6,
      vz: (Math.random() - 0.5) * 0.3,
      life: 0.42,
      maxLife: 0.42,
      tint: [0.78, 0.98, 1.0],
    });
  }
  if (hs.timer <= 0) {
    hs.active = false;
    hs.timer = 28 + Math.random() * 18;
  }
}
