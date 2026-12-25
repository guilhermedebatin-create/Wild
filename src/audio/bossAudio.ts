export interface BossAudioContext {
  audioOn: boolean;
  audioCtx: AudioContext | null;
  getBus: (kind: string) => AudioNode;
  getNoiseBuf: () => AudioBuffer | null;
  ensureAudioCtx: (tryResume?: boolean) => void;
  playBattleDrum: (type: 'K' | 'S' | 'H') => void;
}

const OCTO_BASS = [
  73.42, 0, 146.83, 0, 73.42, 0, 146.83, 110.0, 73.42, 0, 146.83, 0, 87.31, 0, 98.0, 103.83,
  58.27, 0, 116.54, 0, 58.27, 0, 116.54, 0, 55.0, 0, 110.0, 0, 65.41, 0, 69.3, 73.42,
  98.0, 0, 196.0, 0, 98.0, 0, 196.0, 146.83, 65.41, 0, 130.81, 0, 73.42, 0, 82.41, 87.31,
  58.27, 0, 116.54, 0, 65.41, 0, 130.81, 0, 55.0, 0, 110.0, 0, 103.83, 0, 110.0, 69.3,
];
const OCTO_LEAD = [
  587.33, 0, 523.25, 493.88, 523.25, 0, 440.0, 0, 349.23, 392.0, 440.0, 0, 554.37, 0, 587.33, 0,
  466.16, 0, 587.33, 0, 554.37, 0, 440.0, 0, 329.63, 0, 440.0, 392.0, 349.23, 0, 329.63, 0,
  392.0, 440.0, 466.16, 0, 587.33, 0, 523.25, 0, 523.25, 0, 659.25, 0, 698.46, 0, 659.25, 587.33,
  587.33, 0, 466.16, 0, 523.25, 0, 392.0, 0, 440.0, 0, 554.37, 0, 698.46, 659.25, 554.37, 0,
];
const OCTO_STABS = [
  [293.66, 349.23, 440.0],
  [233.08, 293.66, 349.23],
  [196.0, 233.08, 293.66],
  [220.0, 277.18, 392.0],
];

let octopusBossMusicOn = false;
let octopusBossTired = false;
let octopusBossStep = 0;
let octopusBossTimer: number | null = null;

function playOctoBassNote(ctx: BossAudioContext, freq: number, dur: number, tired: boolean): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx || !freq) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('music');
    const osc = audioCtx.createOscillator();
    const sub = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    sub.frequency.setValueAtTime(freq, now);
    lp.type = 'lowpass';
    const cutoff = tired ? 340 : 880;
    lp.frequency.setValueAtTime(cutoff * 1.45, now);
    lp.frequency.exponentialRampToValueAtTime(cutoff * 0.55, now + dur);
    lp.Q.value = tired ? 1.4 : 2.6;
    const vol = tired ? 0.068 : 0.088;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(lp);
    sub.connect(lp);
    lp.connect(g);
    g.connect(out);
    osc.start(now);
    sub.start(now);
    osc.stop(now + dur + 0.02);
    sub.stop(now + dur + 0.02);
  } catch {}
}

function playOctoLeadNote(ctx: BossAudioContext, freq: number, dur: number, tired: boolean): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx || !freq) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('music');
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    o1.type = 'square';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, now);
    o2.frequency.setValueAtTime(freq * (tired ? 0.996 : 1.005), now);
    if (tired) {
      o1.frequency.exponentialRampToValueAtTime(freq * 0.985, now + dur);
    }
    lp.type = 'lowpass';
    const topF = tired ? 980 : 2850;
    lp.frequency.setValueAtTime(topF, now);
    lp.frequency.exponentialRampToValueAtTime(tired ? 420 : 1250, now + dur);
    lp.Q.value = tired ? 1.2 : 2.1;
    const vol = tired ? 0.026 : 0.036;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.setValueAtTime(vol * 0.78, Math.max(now + 0.015, now + dur * 0.65));
    g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    o1.connect(lp);
    o2.connect(lp);
    lp.connect(g);
    g.connect(out);
    o1.start(now);
    o2.start(now);
    o1.stop(now + dur + 0.02);
    o2.stop(now + dur + 0.02);
  } catch {}
}

function playOctoOrganStab(ctx: BossAudioContext, freqs: number[], dur: number, tired: boolean): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx || !freqs) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('music');
    const lp = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    lp.type = 'lowpass';
    lp.frequency.value = tired ? 680 : 1650;
    const vol = tired ? 0.014 : 0.022;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    lp.connect(g);
    g.connect(out);
    freqs.forEach((f) => {
      const osc = audioCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  } catch {}
}

function tickOctopusBossStep(ctx: BossAudioContext): void {
  if (!octopusBossMusicOn || !ctx.audioOn || !ctx.audioCtx || ctx.audioCtx.state !== 'running') return;
  const s = octopusBossStep % 64;
  const m = s % 16;
  const bar = Math.floor(s / 16) % 4;
  const tired = octopusBossTired;

  if (OCTO_BASS[s]) playOctoBassNote(ctx, OCTO_BASS[s], tired ? 0.14 : 0.11, tired);
  if (OCTO_LEAD[s]) {
    const longNote = m === 0 || m === 6 || m === 14;
    playOctoLeadNote(ctx, OCTO_LEAD[s], longNote ? (tired ? 0.24 : 0.19) : tired ? 0.13 : 0.1, tired);
  }
  if (m === 2 || m === 6 || m === 10 || m === 14) {
    playOctoOrganStab(ctx, OCTO_STABS[bar], tired ? 0.095 : 0.075, tired);
  }

  if (!tired && s >= 60) {
    ctx.playBattleDrum('S');
    if (s === 60 || s === 62) ctx.playBattleDrum('K');
  } else {
    if (m === 0 || m === 4 || m === 8 || m === 10 || (!tired && m === 14)) ctx.playBattleDrum('K');
    if (m === 4 || m === 12) ctx.playBattleDrum('S');
    if (m % 2 === 1 && (!tired || m % 4 === 1)) ctx.playBattleDrum('H');
  }
  octopusBossStep = (octopusBossStep + 1) % 64;
}

export function setOctopusBossMusic(ctx: BossAudioContext, active: boolean, tired = false): void {
  const wantActive = Boolean(active);
  const wantTired = Boolean(tired);
  if (wantActive) {
    ctx.ensureAudioCtx(true);
    const stepMs = wantTired ? 117 : 101;
    if (octopusBossMusicOn && octopusBossTired === wantTired && octopusBossTimer !== null) return;
    octopusBossTired = wantTired;
    if (octopusBossTimer !== null) {
      window.clearInterval(octopusBossTimer);
      octopusBossTimer = null;
    }
    if (!octopusBossMusicOn) {
      octopusBossMusicOn = true;
      octopusBossStep = 0;
      tickOctopusBossStep(ctx);
    }
    octopusBossTimer = window.setInterval(() => tickOctopusBossStep(ctx), stepMs);
  } else {
    octopusBossMusicOn = false;
    octopusBossTired = false;
    if (octopusBossTimer !== null) {
      window.clearInterval(octopusBossTimer);
      octopusBossTimer = null;
    }
  }
}

export function playInkLaunch(ctx: BossAudioContext): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('sfx');
    const nb = ctx.getNoiseBuf();
    if (nb) {
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      src.loop = true;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, now);
      bp.frequency.exponentialRampToValueAtTime(260, now + 0.24);
      bp.Q.value = 2.4;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now);
      src.stop(now + 0.28);
    }
    const pop = audioCtx.createOscillator();
    const pg = audioCtx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(215, now);
    pop.frequency.exponentialRampToValueAtTime(52, now + 0.13);
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.18, now + 0.008);
    pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
    pop.connect(pg);
    pg.connect(out);
    pop.start(now);
    pop.stop(now + 0.16);
  } catch {}
}

export function playInkHit(ctx: BossAudioContext): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('sfx');
    const nb = ctx.getNoiseBuf();
    if (nb) {
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      src.loop = true;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.06);
      bp.frequency.exponentialRampToValueAtTime(250, now + 0.22);
      bp.Q.value = 1.8;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now);
      src.stop(now + 0.26);
    }
    const sq = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    sq.type = 'triangle';
    sq.frequency.setValueAtTime(160, now);
    sq.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.2, now + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);
    sq.connect(sg);
    sg.connect(out);
    sq.start(now);
    sq.stop(now + 0.22);
  } catch {}
}

export function playBossTired(ctx: BossAudioContext): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('sfx');
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.72);
    lp.Q.value = 2.0;
    const master = audioCtx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.11, now + 0.06);
    master.gain.setValueAtTime(0.085, now + 0.34);
    master.gain.exponentialRampToValueAtTime(0.0006, now + 0.78);
    lp.connect(master);
    master.connect(out);

    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(340, now);
    o1.frequency.exponentialRampToValueAtTime(128, now + 0.72);
    o2.frequency.setValueAtTime(336, now);
    o2.frequency.exponentialRampToValueAtTime(124, now + 0.72);
    o1.connect(lp);
    o2.connect(lp);
    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.8);
    o2.stop(now + 0.8);

    const nb = ctx.getNoiseBuf();
    if (nb) {
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      src.loop = true;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(860, now + 0.04);
      bp.frequency.exponentialRampToValueAtTime(240, now + 0.68);
      bp.Q.value = 1.6;
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.0001, now + 0.04);
      ng.gain.linearRampToValueAtTime(0.075, now + 0.14);
      ng.gain.exponentialRampToValueAtTime(0.0005, now + 0.72);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      src.start(now + 0.04);
      src.stop(now + 0.76);
    }
  } catch {}
}

export function playTentacleCut(ctx: BossAudioContext): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('sfx');
    const nb = ctx.getNoiseBuf();
    if (nb) {
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      src.loop = true;
      const hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1600, now);
      hp.frequency.exponentialRampToValueAtTime(4200, now + 0.12);
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(out);
      src.start(now);
      src.stop(now + 0.2);
    }
    const snap = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(480, now);
    snap.frequency.exponentialRampToValueAtTime(92, now + 0.12);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.18, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    snap.connect(sg);
    sg.connect(out);
    snap.start(now);
    snap.stop(now + 0.15);

    [1046.5, 1567.98].forEach((freq, i) => {
      const t0 = now + 0.02 + i * 0.035;
      const chime = audioCtx.createOscillator();
      const cg = audioCtx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq, t0);
      cg.gain.setValueAtTime(0.0001, t0);
      cg.gain.linearRampToValueAtTime(0.075, t0 + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.38);
      chime.connect(cg);
      cg.connect(out);
      chime.start(t0);
      chime.stop(t0 + 0.4);
    });
  } catch {}
}

export function playBossVictory(ctx: BossAudioContext): void {
  const { audioOn, audioCtx } = ctx;
  if (!audioOn || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const out = ctx.getBus('sfx');
    const seq: Array<[number, number, number, number]> = [
      [293.66, 0.0, 0.13, 0.08],
      [369.99, 0.11, 0.13, 0.08],
      [440.0, 0.22, 0.13, 0.08],
      [587.33, 0.33, 0.22, 0.095],
      [440.0, 0.54, 0.12, 0.075],
      [587.33, 0.66, 0.16, 0.095],
      [739.99, 0.8, 0.92, 0.09],
      [880.0, 0.8, 0.92, 0.08],
      [1174.66, 0.8, 0.98, 0.065],
    ];
    seq.forEach(([freq, dt, dur, vol]) => {
      const t0 = now + dt;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(freq, t0);
      o2.frequency.setValueAtTime(freq * 1.003, t0);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, t0);
      lp.frequency.exponentialRampToValueAtTime(980, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      g.gain.setValueAtTime(vol * 0.82, Math.max(t0 + 0.02, t0 + dur * 0.62));
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      g.connect(out);
      o1.start(t0);
      o2.start(t0);
      o1.stop(t0 + dur + 0.04);
      o2.stop(t0 + dur + 0.04);
    });
    const bass = audioCtx.createOscillator();
    const bg = audioCtx.createGain();
    bass.type = 'triangle';
    bass.frequency.setValueAtTime(146.83, now + 0.8);
    bg.gain.setValueAtTime(0.0001, now + 0.8);
    bg.gain.linearRampToValueAtTime(0.14, now + 0.82);
    bg.gain.exponentialRampToValueAtTime(0.0006, now + 1.72);
    bass.connect(bg);
    bg.connect(out);
    bass.start(now + 0.8);
    bass.stop(now + 1.76);
  } catch {}
}
