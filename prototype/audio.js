window.WildApp = window.WildApp || {};

(function () {
  let audioCtx = null;
  let audioOn = true;
  let waterfallGain = null;
  let weatherGain = null;
  let weatherFilter = null;
  let currentWeather = 'CLEAR';
  let musicStarted = false;
  let lastReelTick = 0;
  let lastDragClick = 0;
  let lastTensionWarn = 0;
  let lastHeartbeat = 0;
  let tensionOsc1 = null;
  let tensionOsc2 = null;
  let tensionFilter = null;
  let tensionGain = null;
  let chargeOsc1 = null;
  let chargeOsc2 = null;
  let chargeFilter = null;
  let chargeGain = null;
  let chargeNoiseSrc = null;
  let chargeNoiseFilter = null;
  let chargeNoiseGain = null;
  let battleMusicOn = false;
  let battleTimer = null;
  let battleStep = 0;
  let battleIsBoss = false;
  let battleIsLegendary = false;
  let battleTension = 0;
  let titleMusicOn = false;
  let titleTimer = null;
  let titleStep = 0;
  let guitarLoopStarted = false;
  let noiseBuf = null;
  let lastRumble = 0;

  function getNoiseBuf() {
    if (!audioCtx) return null;
    if (!noiseBuf) {
      const len = Math.floor(audioCtx.sampleRate * 0.2);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function ensureAudioCtx(tryResume = true) {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (tryResume && audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (e) {}
    }
    if (!tensionGain && audioCtx) setupTensionSynth();
    if (!chargeGain && audioCtx) setupCastChargeSynth();
    if (!musicStarted && audioCtx) {
      musicStarted = true;
      startWaterfallAmbience();
    }
    return audioCtx;
  }

  function initAudio(isNightGetter) {
    ensureAudioCtx(true);
    if (!guitarLoopStarted && audioCtx) {
      guitarLoopStarted = true;
      startGuitarLoop(isNightGetter);
    }
  }

  function setupTensionSynth() {
    if (!audioCtx || tensionGain) return;
    try {
      tensionOsc1 = audioCtx.createOscillator();
      tensionOsc2 = audioCtx.createOscillator();
      tensionFilter = audioCtx.createBiquadFilter();
      tensionGain = audioCtx.createGain();

      tensionOsc1.type = 'sawtooth';
      tensionOsc1.frequency.value = 140;
      tensionOsc2.type = 'triangle';
      tensionOsc2.frequency.value = 144;

      tensionFilter.type = 'bandpass';
      tensionFilter.frequency.value = 550;
      tensionFilter.Q.value = 4.0;

      tensionGain.gain.value = 0.0;

      tensionOsc1.connect(tensionFilter);
      tensionOsc2.connect(tensionFilter);
      tensionFilter.connect(tensionGain);
      tensionGain.connect(audioCtx.destination);
      tensionOsc1.start();
      tensionOsc2.start();
    } catch (e) {}
  }

  function updateLineTensionAudio(active, tension, isStraining = false, isRelieving = false) {
    if (!audioCtx || !tensionGain) return;
    try {
      const now = audioCtx.currentTime;
      if (!active || !audioOn || audioCtx.state !== 'running') {
        tensionGain.gain.setTargetAtTime(0.0, now, 0.04);
        return;
      }
      const tNorm = Math.max(0, Math.min(100, tension)) / 100;
      const baseFreq = 135 + tension * 3.6 + (isStraining ? 45 : 0);
      tensionOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      tensionOsc2.frequency.setTargetAtTime(baseFreq * 1.03 + (isStraining ? 10 : 0), now, 0.05);
      tensionFilter.frequency.setTargetAtTime(500 + tension * 16 + (isStraining ? 250 : 0), now, 0.05);
      const mult = isStraining ? 1.35 : (isRelieving ? 0.65 : 1.0);
      const targetVol = (0.012 + tNorm * 0.065) * mult;
      tensionGain.gain.setTargetAtTime(targetVol, now, 0.05);
    } catch (e) {}
  }

  function setupCastChargeSynth() {
    if (!audioCtx || chargeGain) return;
    try {
      chargeOsc1 = audioCtx.createOscillator();
      chargeOsc2 = audioCtx.createOscillator();
      chargeFilter = audioCtx.createBiquadFilter();
      chargeGain = audioCtx.createGain();

      chargeOsc1.type = 'triangle';
      chargeOsc1.frequency.value = 120;
      chargeOsc2.type = 'sawtooth';
      chargeOsc2.frequency.value = 122;

      chargeFilter.type = 'bandpass';
      chargeFilter.frequency.value = 300;
      chargeFilter.Q.value = 3.5;

      chargeGain.gain.value = 0.0;

      chargeOsc1.connect(chargeFilter);
      chargeOsc2.connect(chargeFilter);
      chargeFilter.connect(chargeGain);
      chargeGain.connect(audioCtx.destination);
      chargeOsc1.start();
      chargeOsc2.start();

      const nBuf = getNoiseBuf();
      if (nBuf) {
        chargeNoiseSrc = audioCtx.createBufferSource();
        chargeNoiseSrc.buffer = nBuf;
        chargeNoiseSrc.loop = true;
        chargeNoiseFilter = audioCtx.createBiquadFilter();
        chargeNoiseFilter.type = 'bandpass';
        chargeNoiseFilter.frequency.value = 800;
        chargeNoiseFilter.Q.value = 4.2;
        chargeNoiseGain = audioCtx.createGain();
        chargeNoiseGain.gain.value = 0.0;
        chargeNoiseSrc.connect(chargeNoiseFilter);
        chargeNoiseFilter.connect(chargeNoiseGain);
        chargeNoiseGain.connect(audioCtx.destination);
        chargeNoiseSrc.start();
      }
    } catch (e) {}
  }

  function updateCastChargeAudio(active, power = 0, zone = 'YELLOW') {
    if (!audioCtx || !chargeGain) return;
    try {
      const now = audioCtx.currentTime;
      if (!active || !audioOn || audioCtx.state !== 'running') {
        chargeGain.gain.setTargetAtTime(0.0, now, 0.03);
        if (chargeNoiseGain) chargeNoiseGain.gain.setTargetAtTime(0.0, now, 0.03);
        return;
      }
      const p = Math.max(0, Math.min(1, power));
      const baseFreq = 115 + p * 355 + (zone === 'RED' ? 48 : 0);
      const secRatio = zone === 'GREEN' ? 1.5 : (zone === 'RED' ? 1.04 : 1.018);
      chargeOsc1.frequency.setTargetAtTime(baseFreq, now, 0.035);
      chargeOsc2.frequency.setTargetAtTime(baseFreq * secRatio, now, 0.035);
      chargeFilter.frequency.setTargetAtTime(280 + p * 2000 + (zone === 'GREEN' ? 280 : 0), now, 0.04);
      chargeFilter.Q.setTargetAtTime(3.0 + p * 3.8, now, 0.04);
      const zoneGainBoost = zone === 'GREEN' ? 1.15 : (zone === 'RED' ? 1.22 : 1.0);
      chargeGain.gain.setTargetAtTime((0.010 + p * 0.060) * zoneGainBoost, now, 0.035);
      if (chargeNoiseFilter && chargeNoiseGain) {
        chargeNoiseFilter.frequency.setTargetAtTime(700 + p * 2600, now, 0.04);
        chargeNoiseGain.gain.setTargetAtTime(0.004 + p * 0.018, now, 0.035);
      }
    } catch (e) {}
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
      waterfallGain.gain.value = audioOn ? 0.105 : 0.0;

      src.connect(bp);
      bp.connect(waterfallGain);
      waterfallGain.connect(audioCtx.destination);
      src.start();

      // Weather ambience channel (wind / rain)
      const wSrc = audioCtx.createBufferSource();
      wSrc.buffer = buf;
      wSrc.loop = true;
      weatherFilter = audioCtx.createBiquadFilter();
      weatherFilter.type = 'bandpass';
      weatherFilter.frequency.value = 1400;
      weatherFilter.Q.value = 0.85;
      weatherGain = audioCtx.createGain();
      weatherGain.gain.value = 0.0;
      wSrc.connect(weatherFilter);
      weatherFilter.connect(weatherGain);
      weatherGain.connect(audioCtx.destination);
      wSrc.start();
      setWeatherAudio(currentWeather);
    } catch (e) {}
  }

  function setWeatherAudio(type) {
    currentWeather = type || 'CLEAR';
    if (!audioCtx || !weatherGain || !weatherFilter) return;
    try {
      const now = audioCtx.currentTime;
      if (!audioOn) {
        weatherGain.gain.setTargetAtTime(0.0, now, 0.08);
        return;
      }
      if (currentWeather === 'RAIN') {
        weatherFilter.frequency.setTargetAtTime(1650, now, 0.2);
        weatherGain.gain.setTargetAtTime(0.06, now, 0.35);
      } else if (currentWeather === 'WIND') {
        weatherFilter.frequency.setTargetAtTime(420, now, 0.2);
        weatherGain.gain.setTargetAtTime(0.026, now, 0.35);
      } else {
        weatherGain.gain.setTargetAtTime(0.0, now, 0.35);
      }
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

  function playLureSplash(lureId = 'minnow') {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (lureId === 'popper') {
        playSplash(false);
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.065);
        g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.095);
      } else if (lureId === 'jigger') {
        playSplash(true);
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);
        g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.24);
      } else if (lureId === 'rune') {
        playSplash(false);
        [1046.5, 1318.5].forEach((fr, idx) => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(fr, now + idx * 0.04);
          g.gain.setValueAtTime(0.055, now + idx * 0.04);
          g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.04 + 0.32);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(now + idx * 0.04); osc.stop(now + idx * 0.04 + 0.34);
        });
      } else if (lureId === 'silk_veil') {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
        g.gain.setValueAtTime(0.028, now); g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.17);
      } else if (lureId === 'bright_rapids') {
        playSplash(false);
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
        g.gain.setValueAtTime(0.048, now); g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.17);
      } else if (lureId === 'bronze_bell') {
        playSplash(true);
        const lpf = audioCtx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(720, now);
        lpf.frequency.exponentialRampToValueAtTime(220, now + 0.65);
        lpf.connect(audioCtx.destination);
        [[196.0, 0.065], [392.0, 0.028]].forEach(([fr, v]) => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(fr, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(v, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
          osc.connect(g); g.connect(lpf);
          osc.start(now); osc.stop(now + 0.68);
        });
      } else {
        playSplash(false);
      }
    } catch (e) {}
  }

  function playLureAction(lureId = 'minnow', subtlePulse = false) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (lureId === 'bronze_bell') {
        const dur = subtlePulse ? 0.42 : 0.24;
        const vol = subtlePulse ? 0.022 : 0.055;
        const lpf = audioCtx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(580, now);
        lpf.frequency.exponentialRampToValueAtTime(180, now + dur);
        lpf.connect(audioCtx.destination);
        [[164.8, 1.0], [329.6, 0.35]].forEach(([fr, wt]) => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(fr, now);
          osc.frequency.exponentialRampToValueAtTime(fr * 0.79, now + dur);
          g.gain.setValueAtTime(vol * wt, now);
          g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
          osc.connect(g); g.connect(lpf);
          osc.start(now); osc.stop(now + dur + 0.04);
        });
        return;
      }
      const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      if (lureId === 'popper') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.045);
        g.gain.setValueAtTime(0.055, now);
      } else if (lureId === 'jigger') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
        g.gain.setValueAtTime(0.05, now);
      } else if (lureId === 'silk_veil') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(510, now + 0.08);
        g.gain.setValueAtTime(0.022, now);
      } else if (lureId === 'bright_rapids') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.exponentialRampToValueAtTime(1280, now + 0.075);
        g.gain.setValueAtTime(0.042, now);
      } else if (lureId === 'rune') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1174.66, now);
        osc.frequency.exponentialRampToValueAtTime(1567.98, now + 0.08);
        g.gain.setValueAtTime(0.036, now);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.045);
        g.gain.setValueAtTime(0.035, now);
      }
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.095);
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
    if (audioOn && audioCtx) {
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(155, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.18);
        g.gain.setValueAtTime(0.15, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.2);
      } catch (e) {}
    }
    playPluck(523.25, 0.20, 0.09);
    setTimeout(() => playPluck(783.99, 0.24, 0.09), 50);
    setTimeout(() => playPluck(1046.5, 0.30, 0.08), 95);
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

  function playReelTick(progressBoost = 0) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastReelTick > 0.1) {
      lastReelTick = now;
      playPluck(640 + progressBoost * 240 + Math.random() * 60, 0.05, 0.025);
    }
  }

  function playDragClick(tension = 20) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    const interval = Math.max(0.055, 0.11 - (tension / 100) * 0.055);
    if (now - lastDragClick < interval) return;
    lastDragClick = now;
    try {
      const osc = audioCtx.createOscillator();
      const hp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1150 + tension * 6 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.03);
      hp.type = 'highpass';
      hp.frequency.value = 900;
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(hp); hp.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.038);
    } catch (e) {}
  }

  function playCastZoneCue(zone) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (zone === 'GREEN') {
        playPluck(660, 0.12, 0.045);
        setTimeout(() => playPluck(990, 0.18, 0.045), 45);
      } else if (zone === 'RED') {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.085);
      }
    } catch (e) {}
  }

  function playCastWhoosh(zone) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const dur = 0.18;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(400, now);
      bp.frequency.exponentialRampToValueAtTime(1800, now + dur);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
      src.start(now);
      playPluck(zone === 'GREEN' ? 523 : 290, 0.22, 0.05);
    } catch (e) {}
  }

  function playCounterSuccess() {
    if (!audioOn || !audioCtx) return;
    playPluck(587.33, 0.07, 0.045);
    setTimeout(() => playPluck(880, 0.12, 0.045), 45);
  }

  function playTechBeat(level = 0, quality = 'GOOD') {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (quality === 'SPAM') {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(135, now + 0.07);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.08);
        return;
      }
      if (quality === 'REPEAT') {
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
        lp.type = 'lowpass'; lp.frequency.value = 540;
        g.gain.setValueAtTime(0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.10);
        return;
      }
      const freqs = [440, 523.25, 659.25, 783.99, 1046.5];
      const f = freqs[Math.max(0, Math.min(4, level))];
      if (quality === 'VARIED') {
        playPluck(f, 0.14, 0.055);
        playPluck(f * 1.5, 0.16, 0.032);
        setTimeout(() => playPluck(f * 2.0, 0.14, 0.024), 45);
        return;
      }
      playPluck(f, 0.12, quality === 'PERFECT' ? 0.05 : 0.036);
      if (quality === 'PERFECT' && level >= 3) {
        playPluck(f * 1.5, 0.14, 0.025);
      }
    } catch (e) {}
  }

  function playTechLevelUp(newLv) {
    if (!audioOn || !audioCtx) return;
    try {
      if (newLv === 4) {
        playPluck(783.99, 0.14, 0.05);
        setTimeout(() => playPluck(1046.5, 0.16, 0.05), 45);
        setTimeout(() => playPluck(1318.5, 0.22, 0.05), 90);
      } else if (newLv === 2 || newLv === 3) {
        const base = 523.25 + newLv * 65;
        playPluck(base, 0.12, 0.045);
        setTimeout(() => playPluck(base * 1.25, 0.16, 0.045), 45);
      } else if (newLv === 1) {
        playPluck(587.33, 0.12, 0.038);
      }
    } catch (e) {}
  }

  function playTechSpecial(styleKey) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (styleKey === 'TWITCHING') {
        // Electric lightning snap: dual jagged crackle + high spark tail
        [0, 0.045].forEach((off, idx) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(idx === 0 ? 1180 : 1480, now + off);
          osc.frequency.exponentialRampToValueAtTime(420, now + off + 0.075);
          g.gain.setValueAtTime(0.055, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.085);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(now + off); osc.stop(now + off + 0.09);
        });
        playPluck(1568, 0.11, 0.035);
      } else if (styleKey === 'PULO_DUPLO') {
        // Double upward leap: ascending dual bounce + airy splash
        [0, 0.07].forEach((off, idx) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'triangle';
          const f0 = idx === 0 ? 420 : 620;
          osc.frequency.setValueAtTime(f0, now + off);
          osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + off + 0.11);
          g.gain.setValueAtTime(0.06, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(now + off); osc.stop(now + off + 0.13);
        });
        setTimeout(() => playSplash(false), 75);
      } else if (styleKey === 'QUEDA_FUNDO') {
        // Deep abyssal drop boom + resonant underwater thud
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.28);
        lp.type = 'lowpass'; lp.frequency.value = 340;
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
        osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.32);

        const sub = audioCtx.createOscillator();
        const sg = audioCtx.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(110, now + 0.05);
        sub.frequency.exponentialRampToValueAtTime(52, now + 0.26);
        sg.gain.setValueAtTime(0.065, now + 0.05);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        sub.connect(sg); sg.connect(audioCtx.destination);
        sub.start(now + 0.05); sub.stop(now + 0.29);
      } else if (styleKey === 'ONDA_TRIPLA') {
        // Crystalline 3-note Wild ARMs rune chord arpeggio + swirling shimmer
        const notes = [523.25, 659.25, 987.77, 1318.51];
        notes.forEach((freq, idx) => {
          const t0 = now + idx * 0.045;
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.04, t0 + 0.22);
          g.gain.setValueAtTime(0.055, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(t0); osc.stop(t0 + 0.25);
        });
      }
    } catch (e) {}
  }

  function playFishLoseInterest() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.16);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.175);
    } catch (e) {}
  }

  function playLegendaryStir() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.linearRampToValueAtTime(138, now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.68);
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      g.gain.setValueAtTime(0.005, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.70);
      osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.72);
      playPluck(220, 0.35, 0.03);
    } catch (e) {}
  }

  function playTensionWarn() {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastTensionWarn < 0.38) return;
    lastTensionWarn = now;
    try {
      const osc = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.12);
      lp.type = 'lowpass';
      lp.frequency.value = 480;
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.125);
    } catch (e) {}
  }

  function playTensionHeartbeat(tension = 80) {
    if (!audioOn || !audioCtx || tension < 80) return;
    const now = audioCtx.currentTime;
    const interval = Math.max(0.28, 0.50 - ((tension - 80) / 20) * 0.22);
    if (now - lastHeartbeat < interval) return;
    lastHeartbeat = now;
    try {
      [
        [62, 42, 0.0, 0.08],
        [54, 38, 0.11, 0.06]
      ].forEach(([f0, f1, off, vol]) => {
        const t0 = now + off;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, t0);
        osc.frequency.exponentialRampToValueAtTime(f1, t0 + 0.08);
        g.gain.setValueAtTime(vol, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.09);
      });
    } catch (e) {}
  }

  function playRodToggle(equipped) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(equipped ? 280 : 480, now);
      osc.frequency.exponentialRampToValueAtTime(equipped ? 520 : 240, now + 0.11);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.125);
    } catch (e) {}
  }

  function playFootstep(onWood) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const nb = getNoiseBuf();
      if (onWood) {
        // Hollow wooden pier thump + sharp deck knock + subtle wood grain
        const thump = audioCtx.createOscillator();
        const tg = audioCtx.createGain();
        thump.type = 'triangle';
        thump.frequency.setValueAtTime(148 + Math.random() * 24, now);
        thump.frequency.exponentialRampToValueAtTime(64, now + 0.072);
        tg.gain.setValueAtTime(0.095, now);
        tg.gain.exponentialRampToValueAtTime(0.001, now + 0.078);
        thump.connect(tg); tg.connect(audioCtx.destination);
        thump.start(now); thump.stop(now + 0.082);

        const knock = audioCtx.createOscillator();
        const kg = audioCtx.createGain();
        knock.type = 'sine';
        knock.frequency.setValueAtTime(360 + Math.random() * 55, now);
        knock.frequency.exponentialRampToValueAtTime(195, now + 0.032);
        kg.gain.setValueAtTime(0.055, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
        knock.connect(kg); kg.connect(audioCtx.destination);
        knock.start(now); knock.stop(now + 0.04);

        if (nb) {
          const src = audioCtx.createBufferSource();
          src.buffer = nb;
          const bp = audioCtx.createBiquadFilter();
          bp.type = 'bandpass'; bp.frequency.value = 820 + Math.random() * 140; bp.Q.value = 2.2;
          const ng = audioCtx.createGain();
          ng.gain.setValueAtTime(0.038, now);
          ng.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          src.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
          src.start(now); src.stop(now + 0.04);
        }
      } else {
        // Dry desert sand/gravel crunch + soft dusty heel strike
        const dur = 0.082;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          const k = i / d.length;
          const grain = (Math.sin(k * Math.PI) * 0.8 + (k < 0.35 ? 0.55 : 0.25));
          d[i] = (Math.random() * 2 - 1) * (1 - k) * grain;
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1750 + Math.random() * 420;
        bp.Q.value = 1.1;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.088, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
        src.start(now);

        const heel = audioCtx.createOscillator();
        const hg = audioCtx.createGain();
        heel.type = 'sine';
        heel.frequency.setValueAtTime(88 + Math.random() * 14, now);
        heel.frequency.exponentialRampToValueAtTime(44, now + 0.045);
        hg.gain.setValueAtTime(0.042, now);
        hg.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        heel.connect(hg); hg.connect(audioCtx.destination);
        heel.start(now); heel.stop(now + 0.055);
      }
    } catch (e) {}
  }

  function playUiBlip(freq = 740) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.055);
    } catch (e) {}
  }

  function playErrorBeep() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [220, 165].forEach((fr, idx) => {
        const t0 = now + idx * 0.07;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(fr, t0);
        g.gain.setValueAtTime(0.04, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.065);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.07);
      });
    } catch (e) {}
  }

  function playRobotTalk() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [420, 630, 525].forEach((fr, idx) => {
        const t0 = now + idx * 0.055;
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(fr, t0);
        lp.type = 'lowpass';
        lp.frequency.value = 1400;
        g.gain.setValueAtTime(0.032, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.048);
        osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.05);
      });
    } catch (e) {}
  }

  function playRobotReaction(kind = 'greet') {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const notes = kind === 'cheer' ? [523.25, 659.25, 783.99, 1046.5] : [392, 523.25, 440];
      notes.forEach((fr, idx) => {
        const t0 = now + idx * 0.055;
        const osc = audioCtx.createOscillator(), lp = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fr, t0);
        lp.type = 'lowpass'; lp.frequency.value = 1800;
        g.gain.setValueAtTime(0.045, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
        osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.085);
      });
    } catch (e) {}
  }

  function playArkSteam(dist = 4.0) {
    if (!audioOn || !audioCtx || dist > 16) return;
    try {
      const now = audioCtx.currentTime;
      const att = Math.max(0.06, Math.min(1.0, 1 - dist / 16));
      // Metallic valve latch click
      const vOsc = audioCtx.createOscillator();
      const vg = audioCtx.createGain();
      vOsc.type = 'triangle';
      vOsc.frequency.setValueAtTime(1480, now);
      vOsc.frequency.exponentialRampToValueAtTime(680, now + 0.028);
      vg.gain.setValueAtTime(0.032 * att, now);
      vg.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
      vOsc.connect(vg); vg.connect(audioCtx.destination);
      vOsc.start(now); vOsc.stop(now + 0.036);

      // Steampunk pressurized steam hiss burst
      const dur = 0.42;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const k = i / d.length;
        const burst = Math.exp(-k * 5.2) + 0.35 * Math.exp(-Math.pow((k - 0.35) * 4.5, 2));
        d[i] = (Math.random() * 2 - 1) * burst;
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 950;
      const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2900, now);
      bp.frequency.exponentialRampToValueAtTime(1150, now + dur);
      bp.Q.value = 1.25;
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.075 * att, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      src.connect(hp); hp.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
      src.start(now + 0.015);
    } catch (e) {}
  }

  function playUpgradeBuy() {
    if (!audioOn || !audioCtx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => {
      setTimeout(() => playPluck(fr, 0.35, 0.065), i * 65);
    });
  }

  function playCampfireCrackle(dist = 2) {
    if (!audioOn || !audioCtx || dist >= 5.5) return;
    try {
      const now = audioCtx.currentTime;
      const dur = 0.028;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2400;
      const vol = 0.032 * Math.max(0.1, 1 - dist / 5.5);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp); hp.connect(g); g.connect(audioCtx.destination);
      src.start(now);
    } catch (e) {}
  }

  function playNibblePlop() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.07);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.08);
    } catch (e) {}
  }

  function playFakeBiteTug() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(250, now);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.13);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.145);

      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(750, now);
        bp.frequency.exponentialRampToValueAtTime(260, now + 0.14);
        bp.Q.value = 1.6;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.08, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        src.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
        src.start(now); src.stop(now + 0.15);
      }
    } catch (e) {}
  }

  function playStrikeAlert(isHard = false) {
    if (!audioOn || !audioCtx) return;
    try {
      playSplash(false);
      playPluck(isHard ? 659.25 : 587.33, 0.22, 0.085);
      const now = audioCtx.currentTime;
      [880.0, 1174.66].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const st = now + idx * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.075, st + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(st); osc.stop(st + 0.15);
      });
    } catch (e) {}
  }

  function playFishEscape() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.24);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.26);

      const dur = 0.26;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1200, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + dur);
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.13, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
      src.start(now);
    } catch (e) {}
  }

  function playCritStrike() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1650;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.14, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
        src.start(now); src.stop(now + 0.085);
      }
      playPluck(587.33, 0.16, 0.085);
      setTimeout(() => playPluck(880.0, 0.18, 0.085), 55);
      setTimeout(() => playPluck(1174.66, 0.28, 0.095), 110);
    } catch (e) {}
  }

  function playBattleBass(freq, dur = 0.14) {
    if (!audioOn || !audioCtx || !freq) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const sub = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(freq, now);
      sub.type = 'triangle'; sub.frequency.setValueAtTime(freq, now);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(480, now);
      lp.frequency.exponentialRampToValueAtTime(190, now + dur);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(lp); sub.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      osc.start(now); sub.start(now); osc.stop(now + dur + 0.01); sub.stop(now + dur + 0.01);
    } catch (e) {}
  }

  function playBattleLead(freq, dur = 0.24, boost = false) {
    if (!audioOn || !audioCtx || !freq) return;
    try {
      const now = audioCtx.currentTime;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq, now);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 1.006, now);
      lp.type = 'lowpass'; lp.Q.value = 3.0;
      lp.frequency.setValueAtTime(boost ? 2800 : 2100, now);
      lp.frequency.exponentialRampToValueAtTime(900, now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(boost ? 0.056 : 0.045, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      o1.start(now); o2.start(now); o1.stop(now + dur + 0.01); o2.stop(now + dur + 0.01);
    } catch (e) {}
  }

  function playBattleGuitar(freqs, dur = 0.11) {
    if (!audioOn || !audioCtx || !freqs) return;
    try {
      const now = audioCtx.currentTime;
      const bp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 1250; bp.Q.value = 1.4;
      g.gain.setValueAtTime(0.024, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      bp.connect(g); g.connect(audioCtx.destination);
      freqs.forEach(fr => {
        const osc = audioCtx.createOscillator();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(fr, now);
        osc.connect(bp); osc.start(now); osc.stop(now + dur + 0.01);
      });
    } catch (e) {}
  }

  function playBattleDrum(type) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (type === 'K') {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.1);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.115);
      } else if (type === 'S') {
        const nb = getNoiseBuf();
        if (nb) {
          const src = audioCtx.createBufferSource(); src.buffer = nb;
          const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
          const g = audioCtx.createGain();
          g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
          src.start(now); src.stop(now + 0.095);
        }
        const osc = audioCtx.createOscillator();
        const og = audioCtx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);
        og.gain.setValueAtTime(0.055, now); og.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(og); og.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.055);
      } else if (type === 'H') {
        const nb = getNoiseBuf();
        if (!nb) return;
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6800;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.032, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        src.connect(hp); hp.connect(g); g.connect(audioCtx.destination);
        src.start(now); src.stop(now + 0.035);
      }
    } catch (e) {}
  }

  const WA_BASS = [
    73.42,0,73.42,146.83, 73.42,0,73.42,146.83, 73.42,0,73.42,110.00, 73.42,0,87.31,98.00,
    58.27,0,58.27,116.54, 58.27,0,58.27,116.54, 58.27,0,58.27,116.54, 55.00,0,58.27,65.41,
    65.41,0,65.41,130.81, 65.41,0,65.41,130.81, 87.31,0,87.31,174.61, 98.00,0,98.00,196.00,
    55.00,0,55.00,110.00, 55.00,0,55.00,110.00, 55.00,0,69.30,0, 82.41,0,110.00,0
  ];
  const WA_LEAD = [
    293.66,0,0,0, 440.00,0,392.00,0, 349.23,0,329.63,0, 349.23,392.00,440.00,0,
    466.16,0,0,0, 440.00,0,392.00,0, 349.23,0,440.00,0, 329.63,0,0,0,
    523.25,0,0,0, 587.33,0,523.25,0, 466.16,0,440.00,0, 392.00,440.00,466.16,0,
    440.00,0,466.16,0, 554.37,0,587.33,0, 659.25,0,587.33,0, 554.37,0,440.00,0
  ];
  const WA_CHORDS = [
    [293.66, 349.23, 440.00],
    [233.08, 293.66, 349.23],
    [261.63, 329.63, 392.00],
    [220.00, 277.18, 392.00]
  ];

  const WA_TENSION_ARP = [587.33, 698.46, 880.00, 1046.50, 880.00, 698.46, 587.33, 466.16];

  function setBattleTension(tNorm = 0) {
    battleTension = Math.max(0, Math.min(1, tNorm || 0));
  }

  function tickBattleStep() {
    if (!battleMusicOn || !audioOn || !audioCtx || audioCtx.state !== 'running') return;
    const s = battleStep % 64;
    const m = s % 16;
    const highTens = battleTension > 0.52 || battleIsBoss || battleIsLegendary;
    const critTens = battleTension > 0.72 || battleIsLegendary;

    if (WA_BASS[s]) {
      playBattleBass(WA_BASS[s], highTens ? 0.16 : 0.14);
      if ((highTens && (m === 0 || m === 4 || m === 8 || m === 12)) || battleIsLegendary) {
        playBattleBass(WA_BASS[s] * 0.5, 0.22);
      }
    } else if (critTens && m % 4 === 2) {
      // Driving off-beat bass chug during peak tension
      const root = WA_BASS[Math.floor(s / 16) * 16] || 73.42;
      playBattleBass(root * 1.5, 0.08);
    }

    if (WA_LEAD[s]) {
      const longNote = (m === 0 || m === 12);
      playBattleLead(WA_LEAD[s], longNote ? 0.34 : 0.19, highTens);
      if (highTens && (m === 0 || m === 4 || (critTens && m === 8))) {
        playBattleLead(WA_LEAD[s] * 1.5, 0.20, true);
      }
      if (battleIsLegendary && (m === 0 || m === 8)) {
        playBattleLead(WA_LEAD[s] * 0.75, 0.28, true);
      }
    } else if (critTens && (s % 2 === 1)) {
      // Urgent trembling high synth arp when line tension > 72% or legendary
      playBattleLead(WA_TENSION_ARP[s % 8], 0.075, true);
    }

    if (m === 2 || m === 6 || m === 10 || m === 14) {
      playBattleGuitar(WA_CHORDS[Math.floor(s / 16)], 0.11);
    }

    if (s >= 60) {
      playBattleDrum('S');
      if (highTens) playBattleDrum('K');
    } else {
      if (m === 0 || m === 3 || m === 8 || m === 11 || (highTens && m === 6)) playBattleDrum('K');
      if (m === 4 || m === 12 || (critTens && m === 14)) playBattleDrum('S');
      if (m % 2 === 1 || highTens) playBattleDrum('H');
    }
    battleStep = (battleStep + 1) % 64;
  }

  function setBattleMusic(active, isBoss = false, isLegendary = false) {
    if (active) {
      if (battleMusicOn && battleIsBoss === isBoss && battleIsLegendary === isLegendary) return;
      if (battleTimer) clearInterval(battleTimer);
      battleMusicOn = true;
      battleIsBoss = isBoss;
      battleIsLegendary = isLegendary;
      battleTension = isLegendary ? 0.65 : (isBoss ? 0.45 : 0.25);
      battleStep = 0;
      if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.045 : 0.0;
      tickBattleStep();
      battleTimer = setInterval(tickBattleStep, isLegendary ? 72 : (isBoss ? 78 : 84));
    } else {
      battleMusicOn = false;
      battleIsBoss = false;
      battleIsLegendary = false;
      battleTension = 0;
      if (battleTimer) { clearInterval(battleTimer); battleTimer = null; }
      if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.105 : 0.0;
    }
  }

  function playVictoryFanfare() {
    if (!audioOn || !audioCtx) return;
    [
      [293.66, 0, 0.18], [349.23, 85, 0.18], [440.00, 170, 0.18], [587.33, 255, 0.32],
      [523.25, 410, 0.15], [587.33, 500, 0.15], [659.25, 590, 0.15], [698.46, 680, 0.45]
    ].forEach(([fr, ms, dur]) => {
      setTimeout(() => playBattleLead(fr, dur, true), ms);
    });
    setTimeout(() => {
      playPluck(293.66, 0.85, 0.055);
      playPluck(440.00, 0.85, 0.055);
      playPluck(587.33, 0.85, 0.06);
    }, 680);
  }

  function playRecordChime() {
    if (!audioOn || !audioCtx) return;
    try {
      [
        [587.33, 0, 0.9, 0.030],
        [783.99, 70, 0.9, 0.032],
        [880.00, 140, 1.0, 0.034],
        [1174.66, 220, 1.15, 0.038],
        [1479.98, 320, 1.35, 0.040]
      ].forEach(([fr, ms, dur, vol]) => {
        setTimeout(() => playStarBell(fr, dur, vol), ms);
      });
      setTimeout(() => {
        playPluck(587.33, 0.95, 0.045);
        playPluck(880.00, 0.95, 0.045);
        playPluck(1174.66, 1.05, 0.05);
      }, 240);
    } catch (e) {}
  }

  function playBoatOarStroke() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const f = audioCtx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(420 + Math.random() * 70, now);
        f.frequency.exponentialRampToValueAtTime(210, now + 0.19);
        f.Q.value = 1.9;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.048, now + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        src.connect(f); f.connect(g); g.connect(audioCtx.destination);
        src.start(now); src.stop(now + 0.23);
      }
      const osc = audioCtx.createOscillator();
      const gWood = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
      gWood.gain.setValueAtTime(0.0001, now);
      gWood.gain.linearRampToValueAtTime(0.024, now + 0.015);
      gWood.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gWood); gWood.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.13);
    } catch (e) {}
  }

  function playSunkenBellToll(freq = 146.83, dur = 2.6, vol = 0.09) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const lpf = audioCtx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(980, now);
      lpf.frequency.exponentialRampToValueAtTime(290, now + dur);
      lpf.connect(audioCtx.destination);
      [
        [1.0, 1.0, dur],
        [2.0, 0.55, dur * 0.85],
        [2.41, 0.42, dur * 0.65],
        [3.17, 0.26, dur * 0.48]
      ].forEach(([ratio, weight, tail]) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = ratio > 2.2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * ratio, now);
        osc.frequency.exponentialRampToValueAtTime(freq * ratio * 0.992, now + tail);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * weight, now + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, now + tail);
        osc.connect(g); g.connect(lpf);
        osc.start(now); osc.stop(now + tail + 0.04);
      });
    } catch (e) {}
  }

  function playMuffledBellEcho(freq = 104.0, dur = 3.1, vol = 0.055) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const lpf = audioCtx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(460, now);
      lpf.frequency.exponentialRampToValueAtTime(150, now + dur);
      lpf.connect(audioCtx.destination);
      const emitHit = (startAt, gainScale, hitDur) => {
        [
          [1.0, 1.0],
          [1.98, 0.45],
          [2.41, 0.25]
        ].forEach(([ratio, weight]) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * ratio, startAt);
          osc.frequency.exponentialRampToValueAtTime(freq * ratio * 0.992, startAt + hitDur);
          g.gain.setValueAtTime(0.0001, startAt);
          g.gain.linearRampToValueAtTime(vol * gainScale * weight, startAt + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, startAt + hitDur);
          osc.connect(g); g.connect(lpf);
          osc.start(startAt); osc.stop(startAt + hitDur + 0.05);
        });
      };
      emitHit(now, 1.0, dur);
      emitHit(now + 0.58, 0.44, dur * 0.78);
    } catch (e) {}
  }

  function playLeverActivate() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.26);

      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 640;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.11, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        src.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
        src.start(now); src.stop(now + 0.17);
      }
      setTimeout(() => playPluck(392.0, 0.45, 0.06), 120);
      setTimeout(() => playPluck(587.33, 0.55, 0.065), 220);
    } catch (e) {}
  }

  function playStoneRumble(intensity = 0.7) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastRumble < 0.26) return;
    lastRumble = now;
    try {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(52 + Math.random() * 14, now);
      osc.frequency.linearRampToValueAtTime(42, now + 0.28);
      g.gain.setValueAtTime(0.09 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.3);

      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.12 * intensity, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        src.connect(lp); lp.connect(ng); ng.connect(audioCtx.destination);
        src.start(now); src.stop(now + 0.23);
      }
    } catch (e) {}
  }

  function playGolemAwaken() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [73.42, 110.0, 146.83, 174.61].forEach((fr, idx) => {
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(fr, now);
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(420 + idx * 180, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
        osc.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 2.25);
      });
      setTimeout(() => playPluck(440.0, 1.4, 0.065), 180);
      setTimeout(() => playPluck(587.33, 1.6, 0.06), 360);
    } catch (e) {}
  }

  function playBirdWarn() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [0, 0.17].forEach(off => {
        const t0 = now + off;
        const osc = audioCtx.createOscillator();
        const bp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1380, t0);
        osc.frequency.exponentialRampToValueAtTime(920, t0 + 0.11);
        bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 3.2;
        g.gain.setValueAtTime(0.075, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        osc.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.13);
      });
    } catch (e) {}
  }

  function playBirdScared() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [0, 0.065, 0.13].forEach(off => {
        const t0 = now + off;
        const dur = 0.05;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 950;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
        src.start(t0);
      });
      const osc = audioCtx.createOscillator();
      const g2 = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(1340, now + 0.14);
      g2.gain.setValueAtTime(0.06, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g2); g2.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.16);
    } catch (e) {}
  }

  function playBirdSteal() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [
        [1680, 1120, 0.0],
        [1540, 980, 0.14],
        [1420, 820, 0.28]
      ].forEach(([f0, f1, off]) => {
        const t0 = now + off;
        const osc = audioCtx.createOscillator();
        const bp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f0, t0);
        osc.frequency.exponentialRampToValueAtTime(f1, t0 + 0.11);
        bp.type = 'bandpass'; bp.frequency.value = 1450; bp.Q.value = 2.8;
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        osc.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.125);
      });
      // Mischievous getaway slide whistle
      const sw = audioCtx.createOscillator();
      const gs = audioCtx.createGain();
      sw.type = 'sine';
      sw.frequency.setValueAtTime(1180, now + 0.42);
      sw.frequency.exponentialRampToValueAtTime(440, now + 0.68);
      gs.gain.setValueAtTime(0.07, now + 0.42);
      gs.gain.exponentialRampToValueAtTime(0.001, now + 0.70);
      sw.connect(gs); gs.connect(audioCtx.destination);
      sw.start(now + 0.42); sw.stop(now + 0.72);
    } catch (e) {}
  }

  function playAcousticGuitar(freq, dur = 1.15, vol = 0.036, bright = 1.0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(freq * 2, now);
      const g2 = audioCtx.createGain();
      g2.gain.value = 0.24;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1700 * bright, now);
      lp.frequency.exponentialRampToValueAtTime(380, now + Math.min(dur, 0.7));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      o1.connect(lp); o2.connect(g2); g2.connect(lp);
      lp.connect(g); g.connect(audioCtx.destination);
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.03); o2.stop(now + dur + 0.03);
    } catch (e) {}
  }

  function playWarmBass(freq, dur = 1.2, vol = 0.032) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, now);
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq, now);
      const g2 = audioCtx.createGain();
      g2.gain.value = 0.35;
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      o1.connect(lp); o2.connect(g2); g2.connect(lp);
      lp.connect(g); g.connect(audioCtx.destination);
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.04); o2.stop(now + dur + 0.04);
    } catch (e) {}
  }

  function playFrontierWhistle(freq, dur = 0.85, vol = 0.028, glideFrom = null) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      if (glideFrom && glideFrom > 0) {
        osc.frequency.setValueAtTime(glideFrom, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);
      } else {
        osc.frequency.setValueAtTime(freq, now);
      }
      lfo.type = 'sine';
      lfo.frequency.value = 5.3;
      lfoGain.gain.value = 4.5;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.06);
      g.gain.setValueAtTime(vol * 0.88, Math.max(now + 0.07, now + dur - 0.18));
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      osc.connect(g); g.connect(audioCtx.destination);
      lfo.start(now); osc.start(now);
      lfo.stop(now + dur + 0.03); osc.stop(now + dur + 0.03);

      const nBuf = getNoiseBuf();
      if (nBuf) {
        const nSrc = audioCtx.createBufferSource();
        const bp = audioCtx.createBiquadFilter();
        const ng = audioCtx.createGain();
        nSrc.buffer = nBuf;
        nSrc.loop = true;
        bp.type = 'bandpass';
        bp.frequency.value = freq * 1.4;
        bp.Q.value = 6.0;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(vol * 0.16, now + 0.06);
        ng.gain.exponentialRampToValueAtTime(0.0002, now + dur * 0.9);
        nSrc.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
        nSrc.start(now); nSrc.stop(now + dur + 0.02);
      }
    } catch (e) {}
  }

  function playNightPad(freqs, dur = 2.6, vol = 0.015) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const lp = audioCtx.createBiquadFilter();
      const master = audioCtx.createGain();
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(vol, now + 0.45);
      master.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      lp.connect(master); master.connect(audioCtx.destination);
      freqs.forEach(f => {
        const o1 = audioCtx.createOscillator();
        const o2 = audioCtx.createOscillator();
        o1.type = 'triangle'; o1.frequency.setValueAtTime(f, now);
        o2.type = 'sine'; o2.frequency.setValueAtTime(f * 1.003, now);
        o1.connect(lp); o2.connect(lp);
        o1.start(now); o2.start(now);
        o1.stop(now + dur + 0.05); o2.stop(now + dur + 0.05);
      });
    } catch (e) {}
  }

  function playStarBell(freq, dur = 1.6, vol = 0.016) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const g1 = audioCtx.createGain();
      const g2 = audioCtx.createGain();
      o1.type = 'sine'; o1.frequency.setValueAtTime(freq, now);
      o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, now);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(vol, now + 0.012);
      g1.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(vol * 0.35, now + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0004, now + dur * 0.65);
      o1.connect(g1); g1.connect(audioCtx.destination);
      o2.connect(g2); g2.connect(audioCtx.destination);
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.04); o2.stop(now + dur + 0.04);
    } catch (e) {}
  }

  function startGuitarLoop(isNightGetter) {
    // Day: Rusty Frontier (Dm9 -> Cmaj7 -> Bbmaj7 -> A7sus4)
    const dayChords = [
      { bass: 73.42, arp: [146.83, 220.00, 293.66, 329.63] },
      { bass: 65.41, arp: [130.81, 196.00, 246.94, 329.63] },
      { bass: 58.27, arp: [116.54, 174.61, 220.00, 293.66] },
      { bass: 55.00, arp: [110.00, 164.81, 220.00, 293.66] }
    ];
    const dayArpPat = [0, 2, 1, 3, 2, 3, 1, 2];
    const dayWhistle = {
      0: [587.33, 0.95, 523.25],
      3: [659.25, 0.65, null],
      4: [698.46, 1.15, 659.25],
      8: [659.25, 0.90, null],
      10: [587.33, 0.65, null],
      12: [523.25, 1.25, null],
      16: [587.33, 0.85, 523.25],
      19: [659.25, 0.65, null],
      20: [783.99, 1.15, 698.46],
      24: [659.25, 0.95, 698.46],
      28: [554.37, 1.35, 587.33]
    };

    // Night: Ruins Under the Stars (Dm9 -> Bbmaj7 -> Gm7 -> A7)
    const nightChords = [
      { bass: 73.42, pad: [146.83, 220.00, 261.63, 329.63], arp: [146.83, 220.00, 261.63, 329.63] },
      { bass: 58.27, pad: [116.54, 174.61, 220.00, 293.66], arp: [116.54, 174.61, 220.00, 293.66] },
      { bass: 98.00, pad: [146.83, 174.61, 233.08, 293.66], arp: [146.83, 174.61, 233.08, 293.66] },
      { bass: 55.00, pad: [110.00, 164.81, 220.00, 277.18], arp: [110.00, 164.81, 220.00, 277.18] }
    ];
    const nightBells = {
      2: 880.00,
      6: 698.46,
      10: 1046.50,
      14: 880.00,
      18: 783.99,
      22: 698.46,
      26: 659.25,
      30: 554.37
    };

    let step = 0;
    setInterval(() => {
      if (!audioOn || !audioCtx || audioCtx.state !== 'running' || battleMusicOn || titleMusicOn) return;
      const isNight = isNightGetter ? isNightGetter() : false;
      const bar = Math.floor(step / 8) % 4;
      const sub = step % 8;
      const stepInPhrase = step % 32;
      const phraseNum = Math.floor(step / 32);

      if (!isNight) {
        const ch = dayChords[bar];
        const arpFreq = ch.arp[dayArpPat[sub]];
        playAcousticGuitar(arpFreq, 1.05, sub === 0 ? 0.038 : 0.026, sub === 0 ? 1.12 : 0.92);
        if (sub === 0 || sub === 4) {
          playWarmBass(ch.bass, sub === 0 ? 1.35 : 0.95, sub === 0 ? 0.032 : 0.022);
        }
        if (phraseNum % 2 === 0 && dayWhistle[stepInPhrase]) {
          const [wf, wDur, wGlide] = dayWhistle[stepInPhrase];
          playFrontierWhistle(wf, wDur, 0.026, wGlide);
        }
      } else {
        const ch = nightChords[bar];
        if (sub === 0) {
          playNightPad(ch.pad, 2.65, 0.014);
          playWarmBass(ch.bass, 1.8, 0.026);
        }
        if (sub % 2 === 0) {
          const nIdx = (sub / 2) % ch.arp.length;
          playAcousticGuitar(ch.arp[nIdx], 1.45, sub === 0 ? 0.028 : 0.020, 0.72);
        }
        if (nightBells[stepInPhrase]) {
          playStarBell(nightBells[stepInPhrase], 1.75, 0.015);
        }
      }
      step++;
    }, 340);
  }

  // Wild Waters Opening Theme ("Tema Assobiado de Filgaia")
  function playThemeWhistle(freq, dur = 0.85, vol = 0.048, glideFrom = null) {
    if (!audioOn || !audioCtx || !freq) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const over = audioCtx.createOscillator();
      const overGain = audioCtx.createGain();
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();

      osc.type = 'sine';
      over.type = 'triangle';
      if (glideFrom && glideFrom > 0) {
        osc.frequency.setValueAtTime(glideFrom, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.075);
        over.frequency.setValueAtTime(glideFrom * 2, now);
        over.frequency.exponentialRampToValueAtTime(freq * 2, now + 0.075);
      } else {
        osc.frequency.setValueAtTime(freq, now);
        over.frequency.setValueAtTime(freq * 2, now);
      }

      lfo.type = 'sine';
      lfo.frequency.value = 5.6;
      lfoGain.gain.setValueAtTime(0.4, now);
      lfoGain.gain.linearRampToValueAtTime(Math.max(3.2, freq * 0.0085), now + Math.min(0.22, dur * 0.45));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      lp.type = 'lowpass';
      lp.frequency.value = Math.min(4800, freq * 3.4);
      overGain.gain.value = 0.09;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.045);
      g.gain.setValueAtTime(vol * 0.88, Math.max(now + 0.06, now + dur - 0.14));
      g.gain.exponentialRampToValueAtTime(0.0005, now + dur);

      osc.connect(lp);
      over.connect(overGain);
      overGain.connect(lp);
      lp.connect(g);
      g.connect(audioCtx.destination);
      lfo.start(now); osc.start(now); over.start(now);
      lfo.stop(now + dur + 0.03); osc.stop(now + dur + 0.03); over.stop(now + dur + 0.03);

      const nBuf = getNoiseBuf();
      if (nBuf) {
        const nSrc = audioCtx.createBufferSource();
        const bp = audioCtx.createBiquadFilter();
        const ng = audioCtx.createGain();
        nSrc.buffer = nBuf;
        nSrc.loop = true;
        bp.type = 'bandpass';
        bp.frequency.value = freq * 1.45;
        bp.Q.value = 5.5;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(vol * 0.22, now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.0002, now + dur * 0.85);
        nSrc.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
        nSrc.start(now); nSrc.stop(now + dur + 0.02);
      }
    } catch (e) {}
  }

  // 64-step original Wild ARMs-inspired frontier whistled melody (D minor / Dorian)
  const THEME_CHORDS = [
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] }, // Dm7
    { bass: 65.41,  arp: [130.81, 196.00, 261.63, 329.63] }, // C
    { bass: 58.27,  arp: [116.54, 174.61, 233.08, 293.66] }, // BbMaj7
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 277.18] }, // A7
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] }, // Dm7
    { bass: 87.31,  arp: [174.61, 220.00, 261.63, 349.23] }, // F
    { bass: 98.00,  arp: [196.00, 233.08, 293.66, 349.23] }, // Gm7
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 293.66] }, // A7sus4
    { bass: 58.27,  arp: [116.54, 174.61, 233.08, 329.63] }, // BbMaj7
    { bass: 65.41,  arp: [130.81, 196.00, 261.63, 329.63] }, // C
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] }, // Dm
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 261.63] }, // Am
    { bass: 98.00,  arp: [196.00, 233.08, 293.66, 349.23] }, // Gm7
    { bass: 65.41,  arp: [130.81, 196.00, 261.63, 329.63] }, // C
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 277.18] }, // A7
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] }  // Dm
  ];
  const THEME_WHISTLE = {
    0:  [587.33, 0.72, 523.25],  // D5 <- C5
    3:  [659.25, 0.34, null],    // E5
    4:  [698.46, 0.78, 659.25],  // F5 <- E5
    7:  [659.25, 0.34, null],    // E5
    8:  [587.33, 0.52, null],    // D5
    10: [523.25, 0.45, null],    // C5
    12: [440.00, 0.96, 493.88],  // A4
    16: [587.33, 0.65, 523.25],  // D5
    19: [659.25, 0.34, null],    // E5
    20: [698.46, 0.56, null],    // F5
    22: [783.99, 0.58, 698.46],  // G5
    24: [880.00, 0.95, 783.99],  // A5!
    28: [698.46, 0.48, null],    // F5
    30: [659.25, 0.52, null],    // E5
    32: [698.46, 0.72, 659.25],  // F5 (Chorus)
    35: [783.99, 0.35, null],    // G5
    36: [880.00, 0.78, 783.99],  // A5
    39: [783.99, 0.35, null],    // G5
    40: [698.46, 0.54, null],    // F5
    42: [659.25, 0.48, null],    // E5
    44: [587.33, 0.96, 659.25],  // D5
    48: [466.16, 0.55, 440.00],  // Bb4
    50: [523.25, 0.48, null],    // C5
    52: [587.33, 0.55, null],    // D5
    54: [659.25, 0.55, null],    // E5
    56: [554.37, 0.85, 587.33],  // C#5 (A7 tension)
    60: [587.33, 1.05, 554.37]   // D5 (heroic resolve)
  };
  const THEME_ARP = [0, 1, 2, 3];

  function tickTitleTheme() {
    if (!titleMusicOn || !audioOn || !audioCtx || audioCtx.state !== 'running') return;
    const s = titleStep % 64;
    const bar = Math.floor(s / 4) % 16;
    const sub = s % 4;
    const ch = THEME_CHORDS[bar];
    playAcousticGuitar(ch.arp[THEME_ARP[sub]], 0.95, sub === 0 ? 0.036 : 0.022, sub === 0 ? 1.05 : 0.82);
    if (sub === 0) playWarmBass(ch.bass, 1.05, 0.030);
    if (s >= 32 && sub === 2) playBattleDrum('H');
    if (THEME_WHISTLE[s]) {
      const [wf, wDur, wGlide] = THEME_WHISTLE[s];
      playThemeWhistle(wf, wDur, 0.048, wGlide);
    }
    if (s === 24 || s === 36 || s === 60) {
      playStarBell(THEME_WHISTLE[s][0] * 1.0, 1.35, 0.012);
    }
    titleStep = (titleStep + 1) % 64;
  }

  function setTitleMusic(active) {
    if (active) {
      if (titleMusicOn) return;
      ensureAudioCtx(true);
      titleMusicOn = true;
      titleStep = 0;
      if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.045 : 0.0;
      if (titleTimer) clearInterval(titleTimer);
      tickTitleTheme();
      titleTimer = setInterval(tickTitleTheme, 290);
    } else {
      titleMusicOn = false;
      if (titleTimer) { clearInterval(titleTimer); titleTimer = null; }
      if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.105 : 0.0;
    }
  }

  function tryStartTitleMusic() {
    ensureAudioCtx(true);
    setTitleMusic(true);
    return !!(audioCtx && audioCtx.state === 'running');
  }

  function isAudioUnlocked() {
    return !!(audioCtx && audioCtx.state === 'running');
  }

  function playTitleStartChime() {
    if (!audioOn || !audioCtx) return;
    try {
      [[587.33, 0], [880.0, 75], [1174.66, 150]].forEach(([fr, ms]) => {
        setTimeout(() => playStarBell(fr, 1.15, 0.032), ms);
      });
      playPluck(293.66, 0.9, 0.055);
      setTimeout(() => playPluck(440.0, 0.9, 0.05), 80);
    } catch (e) {}
  }

  function toggleAudio() {
    audioOn = !audioOn;
    if (waterfallGain) waterfallGain.gain.value = audioOn ? (battleMusicOn || titleMusicOn ? 0.045 : 0.105) : 0.0;
    setWeatherAudio(currentWeather);
    if (!audioOn && audioCtx) {
      if (tensionGain) tensionGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
      if (chargeGain) chargeGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
      if (chargeNoiseGain) chargeNoiseGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
    }
    return audioOn;
  }

  function playSonarCalibrate() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const t0 = now + idx * 0.09;
        const osc = audioCtx.createOscillator();
        const tri = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        tri.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        tri.frequency.setValueAtTime(freq * 2.0, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.055, t0 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
        osc.connect(g); tri.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); tri.start(t0);
        osc.stop(t0 + 0.58); tri.stop(t0 + 0.58);
      });
    } catch (e) {}
  }

  function playClueChime() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [293.66, 440.0, 659.25, 739.99].forEach((freq, idx) => {
        const t0 = now + idx * 0.10;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.052, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.75);
      });
    } catch (e) {}
  }

  function playBellRitualSummon() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const lpf = audioCtx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(1120, now);
      lpf.frequency.exponentialRampToValueAtTime(240, now + 3.8);
      lpf.connect(audioCtx.destination);
      [
        [98.0,   0.00, 0.11, 3.8, 'sine'],
        [146.83, 0.04, 0.08, 3.4, 'sine'],
        [196.0,  0.12, 0.06, 2.8, 'triangle'],
        [392.0,  0.22, 0.035, 2.1, 'sine']
      ].forEach(([freq, delay, vol, dur, type]) => {
        const t0 = now + delay;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.99, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(lpf);
        osc.start(t0); osc.stop(t0 + dur + 0.05);
      });
    } catch (e) {}
  }

  window.WildApp.Audio = {
    initAudio,
    setTitleMusic,
    tryStartTitleMusic,
    isAudioUnlocked,
    playTitleStartChime,
    setBattleMusic,
    setBattleTension,
    setWeatherAudio,
    playVictoryFanfare,
    playRecordChime,
    playBoatOarStroke,
    playSunkenBellToll,
    playMuffledBellEcho,
    playSonarCalibrate,
    playClueChime,
    playBellRitualSummon,
    playLeverActivate,
    playStoneRumble,
    playGolemAwaken,
    playNibblePlop,
    playFakeBiteTug,
    playStrikeAlert,
    playFishEscape,
    playCritStrike,
    updateLineTensionAudio,
    updateCastChargeAudio,
    playSplash,
    playLureSplash,
    playLureAction,
    playPluck,
    playHookSound,
    playJumpExitSound,
    playReelTick,
    playDragClick,
    playCastZoneCue,
    playCastWhoosh,
    playCounterSuccess,
    playTechBeat,
    playTechLevelUp,
    playTechSpecial,
    playFishLoseInterest,
    playLegendaryStir,
    playBirdWarn,
    playBirdScared,
    playBirdSteal,
    playTensionWarn,
    playTensionHeartbeat,
    playRodToggle,
    playFootstep,
    playUiBlip,
    playErrorBeep,
    playRobotTalk,
    playRobotReaction,
    playArkSteam,
    playUpgradeBuy,
    playCampfireCrackle,
    toggleAudio
  };
})();
