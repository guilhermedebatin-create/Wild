export interface FishSoundConfig {
  kind: string;
  f0: number;
  f1: number;
  gain: number;
}

export interface FishAudioContext {
  audioOn: boolean;
  audioCtx: AudioContext | null;
  getBus: (kind: string) => AudioNode;
  getNoiseBuf: () => AudioBuffer | null;
}

export const FISH_SOUND_CFG: Record<string, FishSoundConfig> = {
  lambari: { kind: 'splash_high', f0: 760, f1: 1120, gain: 0.07 },
  riscafio: { kind: 'blade_zip', f0: 980, f1: 520, gain: 0.08 },
  trout: { kind: 'wet_snap', f0: 320, f1: 190, gain: 0.085 },
  cascudo_campanario: { kind: 'bronze_bell', f0: 215, f1: 162, gain: 0.11 },
  tilapia: { kind: 'wet_snap', f0: 280, f1: 210, gain: 0.075 },
  bass: { kind: 'jaw_clack', f0: 390, f1: 145, gain: 0.095 },
  rebitado_usina: { kind: 'rivet_clack', f0: 540, f1: 310, gain: 0.09 },
  lascazul: { kind: 'crystal_pin', f0: 1180, f1: 1620, gain: 0.085 },
  carp: { kind: 'brass_coin', f0: 660, f1: 990, gain: 0.095 },
  lucio_vidralume: { kind: 'prism_whip', f0: 880, f1: 1480, gain: 0.095 },
  catfish: { kind: 'deep_croak', f0: 132, f1: 88, gain: 0.11 },
  raia_veu_cinzento: { kind: 'veil_whoosh', f0: 240, f1: 380, gain: 0.09 },
  dorado: { kind: 'brass_coin', f0: 520, f1: 840, gain: 0.105 },
  prisma_caverna: { kind: 'crystal_chord', f0: 740, f1: 1110, gain: 0.1 },
  carapaca_valvula: { kind: 'steam_valve', f0: 420, f1: 195, gain: 0.1 },
  sand_trout: { kind: 'stone_click', f0: 480, f1: 270, gain: 0.095 },
  coroa_de_ambar: { kind: 'amber_harp', f0: 587, f1: 880, gain: 0.11 },
  rune_eel: { kind: 'rune_zap', f0: 690, f1: 1340, gain: 0.105 },
  pirarucu: { kind: 'armor_drum', f0: 112, f1: 68, gain: 0.13 },
  ether_manta: { kind: 'ether_glide', f0: 494, f1: 740, gain: 0.105 },
  bronze_nautilus: { kind: 'clock_gear', f0: 360, f1: 240, gain: 0.105 },
  abyss_lantern: { kind: 'abyss_chime', f0: 311, f1: 466, gain: 0.11 },
  automato_escamado: { kind: 'golem_steam', f0: 185, f1: 420, gain: 0.115 },
  leviathan: { kind: 'solar_horn', f0: 294, f1: 440, gain: 0.13 },
  stone_guardian: { kind: 'golem_rock', f0: 96, f1: 58, gain: 0.14 },
  soberano_sino_afogado: { kind: 'drowned_bell', f0: 138, f1: 92, gain: 0.15 },
  leviata_fenda: { kind: 'rift_turbine', f0: 110, f1: 220, gain: 0.15 },
};

let lastFishSigAt = 0;
let lastFishThrashAt = 0;

export function playFishSignature(
  ctx: FishAudioContext,
  speciesId: string,
  context: 'showcase' | 'jump' | string = 'showcase',
): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx) return;
  const now = audioCtx.currentTime;
  const minCd = context === 'showcase' ? 0.12 : 0.3;
  if (now - lastFishSigAt < minCd) return;
  lastFishSigAt = now;
  try {
    const cfg = FISH_SOUND_CFG[speciesId] || { kind: 'wet_snap', f0: 360, f1: 220, gain: 0.08 };
    const out = ctx.getBus('sfx');
    const vScale = context === 'showcase' ? 1.0 : context === 'jump' ? 0.85 : 0.92;
    const vol = cfg.gain * vScale;
    const nb = ctx.getNoiseBuf();

    const tone = (type: OscillatorType, fA: number, fB: number, dur: number, delay: number, v: number) => {
      const t0 = now + delay;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(fA, t0);
      if (fB !== fA) o.frequency.exponentialRampToValueAtTime(Math.max(25, fB), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + Math.min(0.03, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
      o.connect(g);
      g.connect(out);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    };

    const noiseBurst = (bpFreq0: number, bpFreq1: number, dur: number, delay: number, v: number, q = 2.0) => {
      if (!nb) return;
      const t0 = now + delay;
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      const f = audioCtx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(bpFreq0, t0);
      f.frequency.exponentialRampToValueAtTime(Math.max(80, bpFreq1), t0 + dur);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(out);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    };

    switch (cfg.kind) {
      case 'splash_high':
        noiseBurst(1600, 900, 0.16, 0, vol * 1.1, 1.4);
        tone('sine', cfg.f0, cfg.f1, 0.12, 0.02, vol * 0.7);
        break;
      case 'blade_zip':
        tone('triangle', cfg.f0, cfg.f1, 0.18, 0, vol * 0.85);
        noiseBurst(2200, 700, 0.14, 0.02, vol * 0.9, 2.2);
        break;
      case 'wet_snap':
        noiseBurst(950, 420, 0.16, 0, vol * 1.0, 1.5);
        tone('triangle', cfg.f0, cfg.f1, 0.14, 0.01, vol * 0.75);
        break;
      case 'jaw_clack':
        noiseBurst(1200, 320, 0.08, 0, vol * 1.2, 3.0);
        tone('square', cfg.f0, cfg.f1, 0.09, 0.0, vol * 0.45);
        tone('triangle', cfg.f0 * 0.7, cfg.f1 * 0.7, 0.1, 0.09, vol * 0.45);
        break;
      case 'bronze_bell':
        tone('triangle', cfg.f0, cfg.f0 * 0.98, 0.55, 0, vol * 0.85);
        tone('sine', cfg.f0 * 2.41, cfg.f0 * 2.38, 0.42, 0, vol * 0.35);
        noiseBurst(520, 260, 0.12, 0.01, vol * 0.55, 2.0);
        break;
      case 'rivet_clack':
        tone('square', cfg.f0, cfg.f0 * 0.85, 0.06, 0, vol * 0.4);
        tone('square', cfg.f0 * 1.18, cfg.f0 * 0.95, 0.06, 0.08, vol * 0.38);
        noiseBurst(1400, 650, 0.14, 0.04, vol * 0.6, 2.8);
        break;
      case 'crystal_pin':
      case 'crystal_chord':
        tone('sine', cfg.f0, cfg.f0, 0.45, 0, vol * 0.65);
        tone('sine', cfg.f1, cfg.f1, 0.52, 0.05, vol * 0.55);
        if (cfg.kind === 'crystal_chord') tone('triangle', cfg.f0 * 1.5, cfg.f0 * 1.5, 0.6, 0.1, vol * 0.45);
        break;
      case 'brass_coin':
        tone('triangle', cfg.f0, cfg.f0 * 1.02, 0.32, 0, vol * 0.65);
        tone('sine', cfg.f1, cfg.f1, 0.38, 0.04, vol * 0.5);
        noiseBurst(1100, 520, 0.14, 0, vol * 0.65, 1.5);
        break;
      case 'prism_whip':
        tone('sawtooth', cfg.f0, cfg.f1, 0.16, 0, vol * 0.42);
        tone('sine', cfg.f1 * 1.25, cfg.f1 * 1.25, 0.34, 0.04, vol * 0.55);
        noiseBurst(2400, 900, 0.14, 0.02, vol * 0.75, 2.2);
        break;
      case 'deep_croak':
        tone('sawtooth', cfg.f0, cfg.f1, 0.24, 0, vol * 0.55);
        tone('sine', cfg.f0 * 0.6, cfg.f1 * 0.65, 0.28, 0.03, vol * 0.75);
        noiseBurst(380, 180, 0.22, 0, vol * 0.65, 1.6);
        break;
      case 'veil_whoosh':
      case 'ether_glide':
        noiseBurst(750, 1850, 0.42, 0, vol * 0.85, 2.4);
        tone('sine', cfg.f0, cfg.f1, 0.46, 0.02, vol * 0.6);
        tone('triangle', cfg.f1, cfg.f1 * 1.25, 0.42, 0.08, vol * 0.45);
        break;
      case 'steam_valve':
        noiseBurst(2800, 1400, 0.28, 0, vol * 0.95, 2.2);
        tone('triangle', cfg.f0, cfg.f1, 0.14, 0.0, vol * 0.55);
        tone('sine', 180, 130, 0.22, 0.08, vol * 0.6);
        break;
      case 'stone_click':
        noiseBurst(1100, 380, 0.1, 0, vol * 1.0, 2.8);
        tone('triangle', cfg.f0, cfg.f1, 0.11, 0.06, vol * 0.65);
        noiseBurst(900, 320, 0.09, 0.09, vol * 0.9, 2.8);
        break;
      case 'amber_harp':
        [1, 1.25, 1.5, 2.0].forEach((m, idx) => tone('sine', cfg.f0 * m, cfg.f0 * m, 0.68, idx * 0.06, vol * 0.42));
        break;
      case 'rune_zap':
        tone('sawtooth', cfg.f0, cfg.f1, 0.16, 0, vol * 0.45);
        tone('sine', cfg.f1, cfg.f0 * 0.8, 0.24, 0.05, vol * 0.55);
        noiseBurst(2600, 1100, 0.18, 0.02, vol * 0.7, 3.2);
        break;
      case 'armor_drum':
        tone('sine', cfg.f0, cfg.f1, 0.36, 0, vol * 0.95);
        tone('triangle', cfg.f0 * 1.5, cfg.f1, 0.28, 0.02, vol * 0.55);
        noiseBurst(420, 160, 0.2, 0, vol * 0.75, 1.8);
        break;
      case 'clock_gear':
        [0, 0.09, 0.18, 0.27].forEach((d, i) => {
          tone('square', cfg.f0 * (i % 2 ? 1.18 : 1.0), cfg.f1, 0.045, d, vol * 0.38);
          noiseBurst(1600, 800, 0.04, d, vol * 0.5, 3.5);
        });
        break;
      case 'abyss_chime':
        tone('sine', cfg.f0, cfg.f0 * 0.96, 0.65, 0, vol * 0.65);
        tone('sine', cfg.f1, cfg.f1 * 1.02, 0.62, 0.06, vol * 0.5);
        tone('sine', cfg.f0 * 0.5, cfg.f0 * 0.48, 0.7, 0, vol * 0.55);
        break;
      case 'golem_steam':
        tone('sawtooth', cfg.f0, cfg.f1, 0.35, 0, vol * 0.42);
        noiseBurst(2400, 1200, 0.32, 0.04, vol * 0.85, 2.2);
        tone('sine', 120, 95, 0.38, 0, vol * 0.65);
        break;
      case 'solar_horn':
        tone('sawtooth', cfg.f0, cfg.f0 * 1.02, 0.48, 0, vol * 0.42);
        tone('triangle', cfg.f1, cfg.f1, 0.56, 0.08, vol * 0.55);
        tone('sine', cfg.f0 * 2.0, cfg.f0 * 2.0, 0.56, 0.14, vol * 0.48);
        break;
      case 'golem_rock':
        tone('sine', cfg.f0, cfg.f1, 0.55, 0, vol * 0.9);
        noiseBurst(260, 110, 0.48, 0.02, vol * 0.95, 1.3);
        tone('triangle', 293.66, 293.66, 0.62, 0.12, vol * 0.42);
        break;
      case 'drowned_bell':
        tone('sine', cfg.f0, cfg.f0 * 0.985, 1.45, 0, vol * 0.85);
        tone('triangle', cfg.f0 * 2.0, cfg.f0 * 1.98, 1.15, 0, vol * 0.48);
        tone('sine', cfg.f0 * 2.756, cfg.f0 * 2.73, 0.95, 0.01, vol * 0.35);
        tone('sine', cfg.f0 * 0.5, cfg.f0 * 0.49, 1.5, 0, vol * 0.72);
        break;
      case 'rift_turbine':
        tone('sawtooth', cfg.f0, cfg.f1, 0.72, 0, vol * 0.42);
        tone('sine', cfg.f0 * 0.5, cfg.f0 * 0.75, 0.88, 0, vol * 0.85);
        noiseBurst(680, 1420, 0.65, 0.04, vol * 0.78, 2.0);
        tone('sine', 659.25, 659.25, 0.72, 0.14, vol * 0.42);
        break;
    }
  } catch {}
}

export function playFishThrash(ctx: FishAudioContext, speciesId: string): void {
  if (!ctx.audioOn || !ctx.audioCtx) return;
  const now = ctx.audioCtx.currentTime;
  if (now - lastFishThrashAt < 0.45) return;
  lastFishThrashAt = now;
  playFishSignature(ctx, speciesId, 'jump');
}
