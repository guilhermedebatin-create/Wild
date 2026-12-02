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
  let tensionOsc1 = null;
  let tensionOsc2 = null;
  let tensionFilter = null;
  let tensionGain = null;
  let battleMusicOn = false;
  let battleTimer = null;
  let battleStep = 0;
  let battleIsBoss = false;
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

  function initAudio(isNightGetter) {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!tensionGain && audioCtx) setupTensionSynth();
    if (!musicStarted) {
      musicStarted = true;
      startWaterfallAmbience();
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
      const freqs = [440, 523.25, 659.25, 783.99, 1046.5];
      const f = freqs[Math.max(0, Math.min(4, level))];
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
      if (onWood) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135 + Math.random() * 15, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.065);
      } else {
        const dur = 0.05;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1050 + Math.random() * 150;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
        src.start(now);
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

  function tickBattleStep() {
    if (!battleMusicOn || !audioOn || !audioCtx || audioCtx.state !== 'running') return;
    const s = battleStep % 64;
    const m = s % 16;

    if (WA_BASS[s]) playBattleBass(WA_BASS[s], 0.14);
    if (WA_LEAD[s]) {
      const longNote = (m === 0 || m === 12);
      playBattleLead(WA_LEAD[s], longNote ? 0.34 : 0.19, battleIsBoss);
      if (battleIsBoss && (m === 0 || m === 4)) {
        playBattleLead(WA_LEAD[s] * 1.5, 0.22, true);
      }
    }
    if (m === 2 || m === 6 || m === 10 || m === 14) {
      playBattleGuitar(WA_CHORDS[Math.floor(s / 16)], 0.11);
    }

    if (s >= 60) {
      playBattleDrum('S');
    } else {
      if (m === 0 || m === 3 || m === 8 || m === 11) playBattleDrum('K');
      if (m === 4 || m === 12) playBattleDrum('S');
      if (m % 2 === 1 || battleIsBoss) playBattleDrum('H');
    }
    battleStep = (battleStep + 1) % 64;
  }

  function setBattleMusic(active, isBoss = false) {
    if (active) {
      if (battleMusicOn && battleIsBoss === isBoss) return;
      if (battleTimer) clearInterval(battleTimer);
      battleMusicOn = true;
      battleIsBoss = isBoss;
      battleStep = 0;
      if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.06 : 0.0;
      tickBattleStep();
      battleTimer = setInterval(tickBattleStep, isBoss ? 90 : 96);
    } else {
      battleMusicOn = false;
      battleIsBoss = false;
      if (battleTimer) { clearInterval(battleTimer); battleTimer = null; }
      if (waterfallGain) waterfallGain.gain.value = audioOn ? 0.14 : 0.0;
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

  function startGuitarLoop(isNightGetter) {
    const day = [[146.83,220,293.66,369.99],[196,246.94,293.66,392],[110,220,277.18,329.63]];
    const night = [[146.83,220,293.66,349.23],[130.81,196,261.63,329.63],[116.54,174.61,233.08,293.66]];
    let step = 0;
    setInterval(() => {
      if (!audioOn || !audioCtx || audioCtx.state !== 'running' || battleMusicOn) return;
      const isNight = isNightGetter ? isNightGetter() : false;
      const ch = (isNight ? night : day)[Math.floor(step / 4) % 3];
      playPluck(ch[step % 4], 1.2, 0.026);
      step++;
    }, 540);
  }

  function toggleAudio() {
    audioOn = !audioOn;
    if (waterfallGain) waterfallGain.gain.value = audioOn ? (battleMusicOn ? 0.06 : 0.14) : 0.0;
    setWeatherAudio(currentWeather);
    if (!audioOn && tensionGain && audioCtx) {
      tensionGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
    }
    return audioOn;
  }

  window.WildApp.Audio = {
    initAudio,
    setBattleMusic,
    setWeatherAudio,
    playVictoryFanfare,
    playLeverActivate,
    playStoneRumble,
    playGolemAwaken,
    playNibblePlop,
    playCritStrike,
    updateLineTensionAudio,
    playSplash,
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
    playFishLoseInterest,
    playLegendaryStir,
    playTensionWarn,
    playRodToggle,
    playFootstep,
    playUiBlip,
    playErrorBeep,
    playRobotTalk,
    playUpgradeBuy,
    playCampfireCrackle,
    toggleAudio
  };
})();
