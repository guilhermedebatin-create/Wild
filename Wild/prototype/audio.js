window.WildApp = window.WildApp || {};

(function () {
  let audioCtx = null;
  let audioOn = true;
  let waterfallGain = null;
  let musicStarted = false;
  let lastReelTick = 0;

  function initAudio(isNightGetter) {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!musicStarted) {
      musicStarted = true;
      startWaterfallAmbience();
      startGuitarLoop(isNightGetter);
    }
  }

  function startWaterfallAmbience() {
    if (!audioCtx) return;
    try {
      const bufSize = audioCtx.sampleRate * 2;
      const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = audioCtx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.value = 650;

      waterfallGain = audioCtx.createGain();
      waterfallGain.gain.value = audioOn ? 0.14 : 0.0;

      src.connect(bp);
      bp.connect(waterfallGain);
      waterfallGain.connect(audioCtx.destination);
      src.start();
    } catch (e) {}
  }

  function playSplash(heavy = false) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const dur = heavy ? 0.45 : 0.28;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);

      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const f = audioCtx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(heavy ? 1100 : 1400, now);
      f.frequency.exponentialRampToValueAtTime(320, now + dur);

      const g = audioCtx.createGain();
      g.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(f); f.connect(g); g.connect(audioCtx.destination);
      src.start(now);

      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(heavy ? 240 : 340, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 95 : 140, now + 0.18);
      og.gain.setValueAtTime(0.12, now + 0.02);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(og); og.connect(audioCtx.destination);
      osc.start(now + 0.02); osc.stop(now + 0.2);
    } catch (e) {}
  }

  function playPluck(freq, dur = 0.8, vol = 0.04) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const f = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1350, now);
      f.frequency.exponentialRampToValueAtTime(300, now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(f); f.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + dur);
    } catch (e) {}
  }

  function playHookSound() {
    playSplash(true);
    playPluck(523.25, 0.2, 0.09);
    setTimeout(() => playPluck(783.99, 0.3, 0.09), 65);
  }

  function playJumpExitSound() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.17);
      playSplash(false);
    } catch (e) {}
  }

  function playReelTick() {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastReelTick > 0.1) {
      lastReelTick = now;
      playPluck(660 + Math.random() * 90, 0.05, 0.025);
    }
  }

  function startGuitarLoop(isNightGetter) {
    const day = [[146.83,220,293.66,369.99],[196,246.94,293.66,392],[110,220,277.18,329.63]];
    const night = [[146.83,220,293.66,349.23],[130.81,196,261.63,329.63],[116.54,174.61,233.08,293.66]];
    let step = 0;
    setInterval(() => {
      if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
      const isNight = isNightGetter ? isNightGetter() : false;
      const ch = (isNight ? night : day)[Math.floor(step / 4) % 3];
      playPluck(ch[step % 4], 1.2, 0.026);
      step++;
    }, 540);
  }

  function toggleAudio() {
    audioOn = !audioOn;
    if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.14 : 0.0;
    return audioOn;
  }

  window.WildApp.Audio = {
    initAudio,
    playSplash,
    playPluck,
    playHookSound,
    playJumpExitSound,
    playReelTick,
    toggleAudio
  };
})();
