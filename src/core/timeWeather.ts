import type { GameState, TimePhase, WeatherType } from '../types';

export interface TimePhaseInfo {
  icon: string;
  label: string;
  faunaHint?: string;
  badgeCls?: string;
}

export interface TimeWeatherContext {
  game: GameState;
  TIME_PHASES: readonly TimePhase[];
  TIME_PHASE_INFO: Record<string, TimePhaseInfo>;
  Audio: {
    setWeatherAudio?: (weather: WeatherType) => void;
  };
  flashVignette: (color: string, sec?: number) => void;
  showBanner: (txt: string, sec?: number) => void;
}

export function getTimePhase(ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASE_INFO'>): TimePhase {
  return ctx.TIME_PHASE_INFO[ctx.game.timePhase] ? ctx.game.timePhase : 'DAY';
}

export function getTimePhaseInfo(
  ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASE_INFO'>,
  phase: TimePhase = getTimePhase(ctx),
): TimePhaseInfo {
  return ctx.TIME_PHASE_INFO[phase] || ctx.TIME_PHASE_INFO.DAY;
}

export function getTimePhaseBadge(ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASE_INFO'>): string {
  const info = getTimePhaseInfo(ctx);
  return `${info.icon} ${info.label}`;
}

export function getPhaseFaunaHint(
  ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASE_INFO'>,
  phase: TimePhase = getTimePhase(ctx),
): string {
  return getTimePhaseInfo(ctx, phase).faunaHint || '';
}

export function syncTimeBadge(ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASE_INFO'>): void {
  if (typeof document === 'undefined') return;
  const tb = document.getElementById('timeBadge');
  if (!tb) return;
  const tpInfo = getTimePhaseInfo(ctx);
  tb.innerText = `${tpInfo.icon} ${tpInfo.label}`;
  tb.title = tpInfo.faunaHint || '';
  tb.className = `badge${tpInfo.badgeCls ? ' ' + tpInfo.badgeCls : ''}`;
}

export function setTimePhase(
  ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASE_INFO'>,
  phase: string,
  instant = false,
): TimePhase {
  const next: TimePhase = ctx.TIME_PHASE_INFO[phase] ? (phase as TimePhase) : 'DAY';
  ctx.game.timePhase = next;
  ctx.game.lightSnap = Boolean(instant);
  syncTimeBadge(ctx);
  return next;
}

export function advanceTimePhase(
  ctx: Pick<TimeWeatherContext, 'game' | 'TIME_PHASES' | 'TIME_PHASE_INFO'>,
): TimePhase {
  ctx.game.collectedBranches = [];
  const idx = ctx.TIME_PHASES.indexOf(getTimePhase(ctx));
  const next = ctx.TIME_PHASES[(idx + 1) % ctx.TIME_PHASES.length];
  setTimePhase(ctx, next, false);
  return next;
}

export function setWeather(
  ctx: Pick<TimeWeatherContext, 'game' | 'Audio' | 'flashVignette' | 'showBanner'>,
  type: string,
  duration = 75,
): WeatherType {
  const valid: WeatherType = (['CLEAR', 'WIND', 'RAIN', 'ETHER_RAIN'] as const).includes(type as WeatherType)
    ? (type as WeatherType)
    : 'CLEAR';
  const w = ctx.game.weather;
  w.type = valid;
  w.timer = duration;
  w.dropTimer = 0;
  ctx.Audio.setWeatherAudio?.(valid);
  if (typeof document !== 'undefined') {
    const wMap: Record<WeatherType, string> = {
      CLEAR: '🌤️ Limpo',
      WIND: '🍃 Vento',
      RAIN: '🌧️ Chuva',
      ETHER_RAIN: '✨ Chuva de Éter',
    };
    const wb = document.getElementById('weatherBadge');
    if (wb) wb.innerText = wMap[valid] || '🌤️ Limpo';
  }
  if (valid === 'ETHER_RAIN') {
    ctx.flashVignette('#22d3ee', 0.35);
    ctx.showBanner('✨ CHUVA DE ÉTER! +25% atração & Lendários 2x mais rápidos!', 2.4);
  } else if (valid === 'RAIN') {
    ctx.showBanner('🌧️ Chuva leve no cânion — peixes raros mais ativos!', 2.0);
  } else if (valid === 'WIND') {
    ctx.showBanner('🍃 Vento forte no cânion!', 1.8);
  }
  return valid;
}

export function updateWeatherSystem(
  ctx: Pick<TimeWeatherContext, 'game' | 'Audio' | 'flashVignette' | 'showBanner'>,
  dt: number,
): void {
  const w = ctx.game.weather;
  w.timer -= dt;
  if (w.timer <= 0) {
    const r = Math.random();
    const nextT: WeatherType = r < 0.48 ? 'CLEAR' : r < 0.72 ? 'WIND' : r < 0.88 ? 'RAIN' : 'ETHER_RAIN';
    setWeather(ctx, nextT, nextT === 'ETHER_RAIN' ? 75 : 55 + Math.random() * 40);
  }
  if (w.type === 'RAIN' || w.type === 'ETHER_RAIN') {
    const isEther = w.type === 'ETHER_RAIN';
    w.dropTimer -= dt;
    if (w.dropTimer <= 0) {
      w.dropTimer = isEther ? 0.05 : 0.06;
      const particles = ctx.game.particles as Array<Record<string, unknown>>;
      const extraRings = ctx.game.extraRings as Array<Record<string, unknown>>;
      for (let i = 0; i < 2; i++) {
        const ethGold = isEther && Math.random() < 0.4;
        particles.push({
          x: -15.5 + Math.random() * 20.0,
          y: 4.5 + Math.random() * 2.0,
          z: -8.5 + Math.random() * 16.5,
          vx: isEther ? -0.6 : -1.2,
          vy: isEther ? -6.2 : -9.5,
          vz: 0.3,
          life: isEther ? 0.75 : 0.55,
          maxLife: isEther ? 0.75 : 0.55,
          rain: true,
          star: isEther,
          tint: isEther ? (ethGold ? [1.0, 0.88, 0.34] : [0.28, 0.98, 0.95]) : [0.72, 0.88, 1.0],
        });
      }
      if (Math.random() < (isEther ? 0.4 : 0.25)) {
        extraRings.push({
          x: -14.8 + Math.random() * 14.0,
          z: -8.0 + Math.random() * 16.0,
          life: 0.48,
          decay: 1.8,
          tint: isEther ? [0.35, 0.98, 0.95] : [0.68, 0.88, 1.0],
        });
      }
    }
  }
}
