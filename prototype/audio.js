window.WildApp = window.WildApp || {};

(function () {
  const AUDIO_PREFS_KEY = 'wild_waters_audio_v1';
  const DEFAULT_PREFS = { enabled: true, master: 0.90, music: 0.78, ambience: 0.85, sfx: 0.92 };

  function loadAudioPrefs() {
    const out = { ...DEFAULT_PREFS };
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(AUDIO_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.enabled === 'boolean') out.enabled = parsed.enabled;
          ['master', 'music', 'ambience', 'sfx'].forEach(k => {
            if (typeof parsed[k] === 'number' && !Number.isNaN(parsed[k])) {
              out[k] = Math.max(0, Math.min(1, parsed[k]));
            }
          });
        }
      }
    } catch (e) {}
    return out;
  }

  let prefs = loadAudioPrefs();
  let audioCtx = null;
  let audioOn = prefs.enabled;

  // Master mix buses
  let masterCompressor = null;
  let masterGain = null;
  let musicBus = null;
  let ambienceBus = null;
  let sfxBus = null;

  function saveAudioPrefs() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify({
          enabled: audioOn,
          master: prefs.master,
          music: prefs.music,
          ambience: prefs.ambience,
          sfx: prefs.sfx
        }));
      }
    } catch (e) {}
  }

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
  let octopusBossMusicOn = false;
  let octopusBossTimer = null;
  let octopusBossStep = 0;
  let octopusBossTired = false;
  let guitarLoopStarted = false;
  let noiseBuf = null;
  let lastRumble = 0;
  let lastGolemGear = 0;
  let lastGolemSurge = 0;

  // External CC0 sample manifest & decoded AudioBuffer bank
  const SAMPLE_MANIFEST = {
    campfire: 'assets/audio/campfire.ogg',
    waterfall: 'assets/audio/waterfall.ogg',
    water_lap: 'assets/audio/water_lap.ogg',
    ruins_drip: 'assets/audio/ruins_drip.ogg',
    birds_dawn: 'assets/audio/birds_dawn.ogg',
    crickets_night: 'assets/audio/crickets_night.ogg',
    rain: 'assets/audio/rain.ogg',
    wind: 'assets/audio/wind.ogg',
    fish_bucket_1: 'assets/audio/fish_bucket_1.ogg',
    fish_bucket_2: 'assets/audio/fish_bucket_2.ogg',
    fish_bucket_3: 'assets/audio/fish_bucket_3.ogg',
    splash_small: 'assets/audio/splash_small.ogg',
    splash_big: 'assets/audio/splash_big.ogg',
    step_wood_1: 'assets/audio/step_wood_1.ogg',
    step_wood_2: 'assets/audio/step_wood_2.ogg',
    step_wood_3: 'assets/audio/step_wood_3.ogg',
    step_wood_4: 'assets/audio/step_wood_4.ogg',
    step_sand_1: 'assets/audio/step_sand_1.ogg',
    step_sand_2: 'assets/audio/step_sand_2.ogg',
    step_sand_3: 'assets/audio/step_sand_3.ogg',
    step_sand_4: 'assets/audio/step_sand_4.ogg',
    ark_gear_1: 'assets/audio/ark_gear_1.ogg',
    ark_gear_2: 'assets/audio/ark_gear_2.ogg',
    ark_gear_3: 'assets/audio/ark_gear_3.ogg',
    ether_crystal_1: 'assets/audio/ether_crystal_1.ogg',
    ether_crystal_2: 'assets/audio/ether_crystal_2.ogg',
    ether_crystal_3: 'assets/audio/ether_crystal_3.ogg'
  };
  const SAMPLE_KEYS = Object.keys(SAMPLE_MANIFEST);
  const sampleBank = {};
  let sampleLoadStarted = false;
  let sampleLoadPromise = null;
  let samplesLoaded = 0;
  let samplesFailed = 0;

  // Spatial continuous ambient loop channels
  const ambLoops = {};
  let ambLoopsInitialized = false;

  // Anti-repeat histories & cooldowns
  let lastArkVoiceIdx = -1;
  let lastArkVoiceId = null;
  const arkVoiceHistory = [];
  let lastArkGreetIdx = -1;
  let lastBucketSampleIdx = -1;
  let lastStepWoodIdx = -1;
  let lastStepSandIdx = -1;
  let lastCrystalIdx = -1;
  let lastWaterSignCueAt = 0;

  // Spatial schedulers
  let bucketFlopTimer = 0.65;
  let firePopTimer = 0.45;
  let etherSparkTimer = 1.6;
  let owlTimer = 11.0;
  let cicadaTimer = 9.5;
  let birdOneShotTimer = 3.2;
  let cricketOneShotTimer = 3.8;
  let boatCreakTimer = 4.5;
  let pierCreakTimer = 5.4;
  let windmillCreakTimer = 3.8;
  let leafRustleTimer = 2.8;
  let grottoDripTimer = 2.4;
  let factorySteamTimer = 3.2;

  const spatialSnapshot = {
    biome: 'canyon',
    timePhase: 'DAY',
    weather: 'CLEAR',
    campfireDist: 99,
    campfirePan: 0,
    campfireVol: 0,
    waterfallDist: 99,
    waterfallPan: 0,
    waterfallVol: 0,
    bucketDist: 99,
    bucketPan: 0,
    bucketVol: 0,
    bucketActive: false,
    bucketLoadFactor: 0,
    windmillDist: 99,
    windmillPan: 0,
    windmillVol: 0,
    whirlpoolDist: 99,
    whirlpoolPan: 0,
    whirlpoolVol: 0,
    factoryDist: 99,
    factoryPan: 0,
    factoryVol: 0,
    factoryPowered: false,
    waterLapVol: 0,
    ruinsDripVol: 0,
    birdsVol: 0,
    cricketsVol: 0,
    rainVol: 0,
    windVol: 0
  };

  function getBus(kind = 'sfx') {
    if (!audioCtx) return null;
    if (kind === 'music' && musicBus) return musicBus;
    if (kind === 'ambience' && ambienceBus) return ambienceBus;
    if (kind === 'sfx' && sfxBus) return sfxBus;
    return masterCompressor || audioCtx.destination;
  }

  function createPanOut(pan = 0, busKind = 'sfx') {
    const bus = getBus(busKind);
    if (!audioCtx || !bus) return bus;
    const clamped = Math.max(-0.88, Math.min(0.88, Number.isFinite(pan) ? pan : 0));
    if (typeof audioCtx.createStereoPanner === 'function') {
      try {
        const panner = audioCtx.createStereoPanner();
        panner.pan.value = clamped;
        panner.connect(bus);
        return panner;
      } catch (e) {}
    }
    return bus;
  }

  function applyBusVolumes(instant = false) {
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const setG = (node, val) => {
        if (!node) return;
        if (instant) node.gain.setValueAtTime(val, now);
        else node.gain.setTargetAtTime(val, now, 0.04);
      };
      setG(masterGain, audioOn ? prefs.master : 0.0);
      setG(musicBus, prefs.music);
      setG(ambienceBus, prefs.ambience);
      setG(sfxBus, prefs.sfx);
    } catch (e) {}
  }

  function setupMixBuses() {
    if (!audioCtx || masterGain) return;
    try {
      masterCompressor = audioCtx.createDynamicsCompressor();
      masterCompressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
      masterCompressor.knee.setValueAtTime(18, audioCtx.currentTime);
      masterCompressor.ratio.setValueAtTime(3.5, audioCtx.currentTime);
      masterCompressor.attack.setValueAtTime(0.008, audioCtx.currentTime);
      masterCompressor.release.setValueAtTime(0.18, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      musicBus = audioCtx.createGain();
      ambienceBus = audioCtx.createGain();
      sfxBus = audioCtx.createGain();

      musicBus.connect(masterCompressor);
      ambienceBus.connect(masterCompressor);
      sfxBus.connect(masterCompressor);
      masterCompressor.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      applyBusVolumes(true);
    } catch (e) {}
  }

  function getNoiseBuf() {
    if (!audioCtx) return null;
    if (!noiseBuf) {
      const len = Math.floor(audioCtx.sampleRate * 0.3);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function createAmbFallbackBuffer(kind) {
    if (!audioCtx) return null;
    const secs = 2.0;
    const len = Math.floor(audioCtx.sampleRate * secs);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      const ph = (i / len) * Math.PI * 2;
      if (kind === 'campfire') {
        const crack = Math.random() < 0.003 ? (Math.random() * 0.45) : 0;
        d[i] = Math.max(-1, Math.min(1, lastOut * 1.15 + crack));
      } else if (kind === 'water_lap') {
        const wave = 0.45 + 0.55 * Math.sin(ph);
        d[i] = lastOut * wave * 1.2;
      } else if (kind === 'birds_dawn' || kind === 'crickets_night' || kind === 'ruins_drip') {
        d[i] = white * 0.025;
      } else if (kind === 'grotto_hum') {
        const hum = Math.sin(ph * 18) * 0.34 + Math.sin(ph * 36) * 0.16 + Math.sin(ph * 54) * 0.08;
        const throb = 0.78 + 0.22 * Math.sin(ph * 3);
        d[i] = Math.max(-1, Math.min(1, (hum * throb) + lastOut * 0.45));
      } else if (kind === 'whirlpool') {
        const swirl = 0.62 + 0.38 * Math.sin(ph * 2);
        d[i] = Math.max(-1, Math.min(1, lastOut * 1.45 * swirl + Math.sin(ph * 11) * 0.14));
      } else {
        d[i] = lastOut * 1.35;
      }
    }
    return buf;
  }

  function createLoopChannel(key, { filterType = 'lowpass', freq = 1000, q = 0.8 } = {}) {
    if (!audioCtx || !ambienceBus) return null;
    try {
      const filter = audioCtx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;

      const gain = audioCtx.createGain();
      gain.gain.value = 0.0;

      const panner = typeof audioCtx.createStereoPanner === 'function' ? audioCtx.createStereoPanner() : null;
      if (panner) {
        panner.pan.value = 0.0;
        filter.connect(gain);
        gain.connect(panner);
        panner.connect(ambienceBus);
      } else {
        filter.connect(gain);
        gain.connect(ambienceBus);
      }

      const startBuf = sampleBank[key] || createAmbFallbackBuffer(key);
      const src = audioCtx.createBufferSource();
      src.buffer = startBuf;
      src.loop = true;
      src.connect(filter);
      src.start();

      const ch = { key, src, filter, gain, panner, usingSample: Boolean(sampleBank[key]) };
      ambLoops[key] = ch;
      return ch;
    } catch (e) {
      return null;
    }
  }

  function upgradeAmbLoopSource(key, buffer) {
    const ch = ambLoops[key];
    if (!audioCtx || !ch || !buffer || ch.usingSample) return;
    try {
      const nextSrc = audioCtx.createBufferSource();
      nextSrc.buffer = buffer;
      nextSrc.loop = true;
      nextSrc.connect(ch.filter);
      nextSrc.start();
      const oldSrc = ch.src;
      ch.src = nextSrc;
      ch.usingSample = true;
      if (oldSrc) {
        try { oldSrc.stop(audioCtx.currentTime + 0.05); } catch (e) {}
      }
    } catch (e) {}
  }

  function setupAmbientLoops() {
    if (!audioCtx || ambLoopsInitialized) return;
    ambLoopsInitialized = true;
    createLoopChannel('waterfall', { filterType: 'lowpass', freq: 540, q: 0.6 });
    createLoopChannel('campfire', { filterType: 'bandpass', freq: 880, q: 0.45 });
    createLoopChannel('water_lap', { filterType: 'lowpass', freq: 500, q: 0.55 });
    createLoopChannel('ruins_drip', { filterType: 'bandpass', freq: 740, q: 0.7 });
    createLoopChannel('birds_dawn', { filterType: 'bandpass', freq: 1650, q: 0.55 });
    createLoopChannel('crickets_night', { filterType: 'bandpass', freq: 2300, q: 0.65 });
    createLoopChannel('rain', { filterType: 'lowpass', freq: 1050, q: 0.55 });
    createLoopChannel('wind', { filterType: 'lowpass', freq: 400, q: 0.55 });
    createLoopChannel('grotto_hum', { filterType: 'lowpass', freq: 210, q: 1.1 });
    createLoopChannel('whirlpool', { filterType: 'lowpass', freq: 185, q: 1.3 });
    setWeatherAudio(currentWeather);
  }

  function decodeBufferCompat(buf) {
    return new Promise((resolve, reject) => {
      try {
        const ret = audioCtx.decodeAudioData(buf, decoded => resolve(decoded), err => reject(err));
        if (ret && typeof ret.then === 'function') {
          ret.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function loadAudioSamples() {
    if (sampleLoadPromise) return sampleLoadPromise;
    if (!audioCtx || typeof fetch !== 'function') return Promise.resolve({ loaded: 0, total: SAMPLE_KEYS.length, failed: 0 });
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
      return Promise.resolve({ loaded: 0, total: SAMPLE_KEYS.length, failed: 0, skippedFileProtocol: true });
    }
    sampleLoadStarted = true;
    sampleLoadPromise = Promise.all(
      SAMPLE_KEYS.map(key => {
        const url = SAMPLE_MANIFEST[key];
        return fetch(url)
          .then(res => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.arrayBuffer();
          })
          .then(ab => decodeBufferCompat(ab))
          .then(decoded => {
            sampleBank[key] = decoded;
            samplesLoaded++;
            if (ambLoops[key]) upgradeAmbLoopSource(key, decoded);
          })
          .catch(() => {
            samplesFailed++;
          });
      })
    ).then(() => ({ loaded: samplesLoaded, total: SAMPLE_KEYS.length, failed: samplesFailed }));
    return sampleLoadPromise;
  }

  function preloadSamples() {
    ensureAudioCtx(false);
    return loadAudioSamples();
  }

  function playSample(key, opts = {}) {
    if (!audioOn || !audioCtx) return false;
    const buffer = sampleBank[key];
    if (!buffer) return false;
    try {
      const now = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = Math.max(0.4, Math.min(2.2, opts.rate || 1.0));

      const g = audioCtx.createGain();
      const vol = opts.vol != null ? opts.vol : 0.18;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + (opts.fadeIn || 0.012));

      const busOut = createPanOut(opts.pan || 0, opts.bus || 'sfx');
      if (opts.filterType) {
        const flt = audioCtx.createBiquadFilter();
        flt.type = opts.filterType;
        flt.frequency.setValueAtTime(opts.filterFreq || 1200, now);
        flt.Q.value = opts.filterQ || 0.9;
        src.connect(flt);
        flt.connect(g);
      } else {
        src.connect(g);
      }
      g.connect(busOut);

      const maxDur = opts.dur != null ? Math.min(opts.dur, buffer.duration) : buffer.duration;
      const off = Math.max(0, Math.min(Math.max(0, buffer.duration - 0.05), opts.offset || 0));
      const playDur = Math.max(0.04, Math.min(maxDur, buffer.duration - off));
      if (opts.fadeOut && playDur > opts.fadeOut + 0.03) {
        g.gain.setValueAtTime(vol, now + playDur - opts.fadeOut);
        g.gain.exponentialRampToValueAtTime(0.0005, now + playDur);
      }
      src.start(now, off, playDur);
      return true;
    } catch (e) {
      return false;
    }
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
    setupMixBuses();
    if (!tensionGain && audioCtx) setupTensionSynth();
    if (!chargeGain && audioCtx) setupCastChargeSynth();
    if (!musicStarted && audioCtx) {
      musicStarted = true;
      setupAmbientLoops();
    }
    if (!sampleLoadStarted && audioCtx) {
      loadAudioSamples();
    }
    return audioCtx;
  }

  function initAudio(phaseOrNightGetter, biomeGetter) {
    ensureAudioCtx(true);
    if (!guitarLoopStarted && audioCtx) {
      guitarLoopStarted = true;
      startGuitarLoop(phaseOrNightGetter, biomeGetter);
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
      tensionGain.connect(getBus('sfx'));
      tensionOsc1.start();
      tensionOsc2.start();
    } catch (e) {}
  }

  function normalizeBattleDirState(dirState) {
    if (dirState == null) return 'neutral';
    if (dirState === true || dirState === 1) return 'aligned';
    if (dirState === false || dirState === -1) return 'opposite';
    if (typeof dirState === 'string') {
      const k = dirState.toLowerCase();
      if (k === 'good' || k === 'aligned' || k === 'ok' || k === 'calm' || k === 'follow' || k === 'relieving' || k === 'right' || k === 'sync') {
        return 'aligned';
      }
      if (k === 'wrong' || k === 'bad' || k === 'opposite' || k === 'strain' || k === 'straining' || k === 'danger' || k === 'against') {
        return 'opposite';
      }
    }
    return 'neutral';
  }

  function updateLineTensionAudio(active, tension, isStraining = false, isRelieving = false, dirState = null) {
    if (!audioCtx || !tensionGain) return;
    try {
      const now = audioCtx.currentTime;
      if (!active || !audioOn || audioCtx.state !== 'running') {
        tensionGain.gain.setTargetAtTime(0.0, now, 0.04);
        return;
      }
      const clampedT = Math.max(0, Math.min(100, tension));
      const tNorm = clampedT / 100;
      const mode = normalizeBattleDirState(dirState);
      const opposing = mode === 'opposite' || (mode === 'neutral' && isStraining);
      const aligned = mode === 'aligned' || (mode === 'neutral' && isRelieving && !isStraining);

      let baseFreq;
      let osc2Freq;
      let filterFreq;
      let filterQ;
      let targetVol;

      if (opposing) {
        // Fighting against fish direction: sharper, tighter, slightly dissonant nylon strain
        baseFreq = 185 + clampedT * 4.35;
        osc2Freq = baseFreq * 1.062 + 14;
        filterFreq = 820 + clampedT * 21.0;
        filterQ = 5.4;
        targetVol = (0.015 + tNorm * 0.068) * 1.28;
      } else if (aligned) {
        // Following fish direction: warm, smooth, controlled harmonic hum
        baseFreq = 112 + clampedT * 2.15;
        osc2Freq = baseFreq * 1.004;
        filterFreq = 360 + clampedT * 7.5;
        filterQ = 1.8;
        targetVol = 0.008 + tNorm * 0.036;
      } else {
        baseFreq = 135 + clampedT * 3.2;
        osc2Freq = baseFreq * 1.018;
        filterFreq = 500 + clampedT * 13.0;
        filterQ = 3.2;
        targetVol = 0.011 + tNorm * 0.056;
      }

      tensionOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      tensionOsc2.frequency.setTargetAtTime(osc2Freq, now, 0.05);
      tensionFilter.frequency.setTargetAtTime(filterFreq, now, 0.05);
      tensionFilter.Q.setTargetAtTime(filterQ, now, 0.06);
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
      chargeGain.connect(getBus('sfx'));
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
        chargeNoiseGain.connect(getBus('sfx'));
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

  function setWeatherAudio(type) {
    currentWeather = type || 'CLEAR';
    spatialSnapshot.weather = currentWeather;
    if (!audioCtx) return;
    const rainCh = ambLoops.rain;
    const windCh = ambLoops.wind;
    try {
      const now = audioCtx.currentTime;
      if (!audioOn) {
        if (rainCh) rainCh.gain.gain.setTargetAtTime(0.0, now, 0.08);
        if (windCh) windCh.gain.gain.setTargetAtTime(0.0, now, 0.08);
        return;
      }
      if (rainCh) {
        if (currentWeather === 'RAIN') {
          rainCh.filter.frequency.setTargetAtTime(1050, now, 0.35);
          rainCh.gain.gain.setTargetAtTime(0.072, now, 0.42);
        } else if (currentWeather === 'ETHER_RAIN') {
          rainCh.filter.frequency.setTargetAtTime(1220, now, 0.35);
          rainCh.gain.gain.setTargetAtTime(0.052, now, 0.42);
        } else {
          rainCh.gain.gain.setTargetAtTime(0.0, now, 0.42);
        }
      }
      if (windCh) {
        if (currentWeather === 'WIND') {
          windCh.filter.frequency.setTargetAtTime(480, now, 0.35);
          windCh.gain.gain.setTargetAtTime(0.056, now, 0.42);
        } else {
          windCh.filter.frequency.setTargetAtTime(390, now, 0.35);
          windCh.gain.gain.setTargetAtTime(0.008, now, 0.42);
        }
      }
    } catch (e) {}
  }

  function calcSpatial(sx, sz, lx, lz, rx, rz, maxDist, curve = 1.5) {
    const dx = sx - lx;
    const dz = sz - lz;
    const dist = Math.hypot(dx, dz);
    const att = dist >= maxDist ? 0 : Math.pow(Math.max(0, 1 - dist / maxDist), curve);
    const pan = Math.max(-0.88, Math.min(0.88, (dx * rx + dz * rz) / Math.max(0.65, dist)));
    return { dist, att, pan };
  }

  function setAmbChannelTarget(key, vol, pan = 0, filterFreq = null, tc = 0.14) {
    const ch = ambLoops[key];
    if (!audioCtx || !ch) return;
    try {
      const now = audioCtx.currentTime;
      const gVal = audioOn ? Math.max(0, vol) : 0.0;
      ch.gain.gain.setTargetAtTime(gVal, now, tc);
      if (ch.panner) ch.panner.pan.setTargetAtTime(Math.max(-0.88, Math.min(0.88, pan)), now, 0.10);
      if (filterFreq != null && ch.filter) ch.filter.frequency.setTargetAtTime(filterFreq, now, 0.16);
    } catch (e) {}
  }

  function playFishBucketMove(vol = 0.22, pan = 0, loadFactor = 0.5) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const idxPool = [0, 1, 2].filter(i => i !== lastBucketSampleIdx);
      const pick = idxPool[Math.floor(Math.random() * idxPool.length)];
      lastBucketSampleIdx = pick;
      const sampleKey = `fish_bucket_${pick + 1}`;
      const rate = 1.04 + Math.random() * 0.28 + (1 - loadFactor) * 0.08;
      const playedRec = playSample(sampleKey, {
        vol: Math.min(0.38, vol * 1.15),
        rate,
        pan,
        bus: 'ambience',
        filterType: 'bandpass',
        filterFreq: 950 + loadFactor * 360,
        filterQ: 0.85,
        dur: 0.42 + loadFactor * 0.22,
        fadeIn: 0.015,
        fadeOut: 0.12
      });

      // Occasional extra crisp splash when bucket is fuller
      if (loadFactor > 0.58 && Math.random() < 0.42) {
        playSample('splash_small', {
          vol: Math.min(0.24, vol * 0.65),
          rate: 1.25 + Math.random() * 0.25,
          pan,
          bus: 'ambience',
          filterType: 'bandpass',
          filterFreq: 1180,
          filterQ: 1.0,
          dur: 0.28,
          fadeOut: 0.09
        });
      }

      if (!playedRec) {
        // Procedural fallback: trapped wet slosh + flutter noise inside wooden walls
        const dur = 0.20 + Math.random() * 0.14;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          const k = i / d.length;
          const env = Math.sin(k * Math.PI) * (0.55 + 0.45 * Math.sin(k * Math.PI * 3.0));
          d[i] = (Math.random() * 2 - 1) * env;
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(980 + Math.random() * 320, now);
        bp.frequency.exponentialRampToValueAtTime(520, now + dur);
        bp.Q.value = 1.4;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(vol * 0.55, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        src.connect(bp); bp.connect(ng); ng.connect(out);
        src.start(now);
      }

      // Soft wooden bucket wall thump (fish tail knocking against staves)
      const thump = audioCtx.createOscillator();
      const tg = audioCtx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(118 + Math.random() * 32 - loadFactor * 16, now + 0.03);
      thump.frequency.exponentialRampToValueAtTime(64, now + 0.11);
      tg.gain.setValueAtTime(0.0001, now + 0.03);
      tg.gain.linearRampToValueAtTime(vol * 0.24, now + 0.042);
      tg.gain.exponentialRampToValueAtTime(0.0006, now + 0.12);
      thump.connect(tg); tg.connect(out);
      thump.start(now + 0.03); thump.stop(now + 0.13);
    } catch (e) {}
  }

  function playDistantOwl(pan = 0.25) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      [
        [440, 415, 0.0, 0.26, 0.022],
        [392, 349, 0.42, 0.48, 0.026]
      ].forEach(([f0, f1, off, dur, vol]) => {
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, now + off);
        osc.frequency.exponentialRampToValueAtTime(f1, now + off + dur);
        lp.type = 'lowpass'; lp.frequency.value = 720;
        g.gain.setValueAtTime(0.0001, now + off);
        g.gain.linearRampToValueAtTime(vol, now + off + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0005, now + off + dur);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(now + off); osc.stop(now + off + dur + 0.04);
      });
    } catch (e) {}
  }

  function playDistantWolfHowl(pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const dur = 1.6 + Math.random() * 0.6;
      const base = 295 + Math.random() * 22;
      const peak = base * 1.54;
      const tail = base * 1.08;

      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(380, now);
      bp.frequency.exponentialRampToValueAtTime(680, now + dur * 0.34);
      bp.frequency.exponentialRampToValueAtTime(420, now + dur);
      bp.Q.value = 1.6;

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.022, now + dur * 0.24);
      master.gain.setValueAtTime(0.020, now + dur * 0.56);
      master.gain.exponentialRampToValueAtTime(0.0003, now + dur);

      bp.connect(master);
      master.connect(out);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(base, now);
      osc1.frequency.exponentialRampToValueAtTime(peak, now + dur * 0.32);
      osc1.frequency.linearRampToValueAtTime(peak * 0.96, now + dur * 0.60);
      osc1.frequency.exponentialRampToValueAtTime(tail, now + dur);
      const g1 = audioCtx.createGain();
      g1.gain.value = 0.72;
      osc1.connect(g1); g1.connect(bp);

      const osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(base * 1.004, now);
      osc2.frequency.exponentialRampToValueAtTime(peak * 1.004, now + dur * 0.32);
      osc2.frequency.linearRampToValueAtTime(peak * 0.964, now + dur * 0.60);
      osc2.frequency.exponentialRampToValueAtTime(tail * 1.004, now + dur);
      const g2 = audioCtx.createGain();
      g2.gain.value = 0.28;
      osc2.connect(g2); g2.connect(bp);

      osc1.start(now); osc2.start(now);
      osc1.stop(now + dur + 0.05); osc2.stop(now + dur + 0.05);

      const nBuf = ensureNoiseBuffer();
      if (nBuf) {
        const nSrc = audioCtx.createBufferSource();
        nSrc.buffer = nBuf;
        const nBp = audioCtx.createBiquadFilter();
        nBp.type = 'bandpass';
        nBp.frequency.setValueAtTime(480, now);
        nBp.frequency.exponentialRampToValueAtTime(640, now + dur * 0.35);
        nBp.frequency.exponentialRampToValueAtTime(400, now + dur);
        nBp.Q.value = 2.4;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.0045, now + dur * 0.26);
        ng.gain.exponentialRampToValueAtTime(0.0002, now + dur);
        nSrc.connect(nBp); nBp.connect(ng); ng.connect(out);
        nSrc.start(now); nSrc.stop(now + dur + 0.05);
      }
    } catch (e) {}
  }

  function playFlyingGolemEcho(pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const dur = 2.6;

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, now);
      lp.frequency.exponentialRampToValueAtTime(520, now + 0.72);
      lp.frequency.exponentialRampToValueAtTime(200, now + dur);
      lp.Q.value = 1.4;

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.044, now + 0.48);
      master.gain.setValueAtTime(0.036, now + 1.15);
      master.gain.exponentialRampToValueAtTime(0.0002, now + dur);

      lp.connect(master);
      master.connect(out);

      // Resonant sub-bass fundamental
      const sub = audioCtx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(72, now);
      sub.frequency.exponentialRampToValueAtTime(64, now + 1.2);
      sub.frequency.exponentialRampToValueAtTime(56, now + dur);
      const subG = audioCtx.createGain();
      subG.gain.value = 0.78;
      sub.connect(subG); subG.connect(lp);

      // Warm octave body
      const body = audioCtx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(144, now);
      body.frequency.exponentialRampToValueAtTime(128, now + 1.2);
      body.frequency.exponentialRampToValueAtTime(112, now + dur);
      const bodyG = audioCtx.createGain();
      bodyG.gain.value = 0.24;
      body.connect(bodyG); bodyG.connect(lp);

      // Discreet ethereal fifth
      const fifth = audioCtx.createOscillator();
      fifth.type = 'sine';
      fifth.frequency.setValueAtTime(108, now);
      fifth.frequency.exponentialRampToValueAtTime(96, now + 1.2);
      fifth.frequency.exponentialRampToValueAtTime(84, now + dur);
      const fifthG = audioCtx.createGain();
      fifthG.gain.value = 0.34;
      fifth.connect(fifthG); fifthG.connect(lp);

      sub.start(now); body.start(now); fifth.start(now);
      sub.stop(now + dur + 0.06); body.stop(now + dur + 0.06); fifth.stop(now + dur + 0.06);
    } catch (e) {}
  }

  function playDistantBirdChirp(pan = 0.2, duskMode = false) {
    if (!audioOn || !audioCtx) return;
    try {
      const buf = sampleBank.birds_dawn;
      if (buf && buf.duration > 1.2) {
        const dur = duskMode ? (0.70 + Math.random() * 0.45) : (0.85 + Math.random() * 0.65);
        const maxOff = Math.max(0.05, buf.duration - dur - 0.1);
        const played = playSample('birds_dawn', {
          vol: duskMode ? 0.016 : 0.024,
          rate: duskMode ? (0.84 + Math.random() * 0.12) : (0.94 + Math.random() * 0.18),
          pan,
          bus: 'ambience',
          filterType: 'bandpass',
          filterFreq: duskMode ? 1420 : 1780,
          filterQ: 0.75,
          offset: Math.random() * maxOff,
          dur,
          fadeIn: 0.14,
          fadeOut: 0.24
        });
        if (played) return;
      }
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = duskMode ? 1650 : 2200;
      lp.connect(out);
      const base = duskMode ? (740 + Math.random() * 140) : (1040 + Math.random() * 260);
      const notes = duskMode
        ? [[base, base * 0.90, 0.0, 0.18], [base * 0.84, base * 0.76, 0.24, 0.22]]
        : [[base, base * 1.18, 0.0, 0.11], [base * 1.12, base * 1.32, 0.15, 0.14]];
      notes.forEach(([f0, f1, off, dur]) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, now + off);
        osc.frequency.exponentialRampToValueAtTime(f1, now + off + dur);
        g.gain.setValueAtTime(0.0001, now + off);
        g.gain.linearRampToValueAtTime(duskMode ? 0.009 : 0.012, now + off + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0003, now + off + dur);
        osc.connect(g); g.connect(lp);
        osc.start(now + off); osc.stop(now + off + dur + 0.02);
      });
    } catch (e) {}
  }

  function playSoftCricketChirp(pan = -0.25, fireAtt = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const fireDuck = 1 - Math.min(0.55, fireAtt * 0.55);
      const buf = sampleBank.crickets_night;
      if (buf && buf.duration > 1.2) {
        const dur = 0.65 + Math.random() * 0.55;
        const maxOff = Math.max(0.05, buf.duration - dur - 0.1);
        const played = playSample('crickets_night', {
          vol: 0.018 * fireDuck,
          rate: 0.92 + Math.random() * 0.14,
          pan,
          bus: 'ambience',
          filterType: 'bandpass',
          filterFreq: 2250,
          filterQ: 0.85,
          offset: Math.random() * maxOff,
          dur,
          fadeIn: 0.12,
          fadeOut: 0.22
        });
        if (played) return;
      }
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const pulses = 2 + (Math.random() < 0.45 ? 1 : 0);
      for (let i = 0; i < pulses; i++) {
        const t0 = now + i * 0.11;
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2450 + Math.random() * 140, t0);
        lp.type = 'lowpass'; lp.frequency.value = 2800;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.0055 * fireDuck, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0002, t0 + 0.075);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.085);
      }
    } catch (e) {}
  }

  function playCicadaPulse(pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const dur = 0.95;
      const nb = getNoiseBuf();
      if (!nb) return;
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      src.loop = true;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2850, now);
      bp.Q.value = 3.0;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.0045, now + 0.30);
      g.gain.setValueAtTime(0.0038, now + 0.60);
      g.gain.exponentialRampToValueAtTime(0.0002, now + dur);
      src.connect(bp); bp.connect(g); g.connect(out);
      src.start(now); src.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function playEtherCrystalSpark(pan = 0) {
    if (!audioOn || !audioCtx) return;
    const pool = [0, 1, 2].filter(i => i !== lastCrystalIdx);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    lastCrystalIdx = pick;
    const usedSample = playSample(`ether_crystal_${pick + 1}`, {
      vol: 0.045,
      rate: 1.15 + Math.random() * 0.35,
      pan,
      bus: 'ambience',
      filterType: 'highpass',
      filterFreq: 1100
    });
    if (!usedSample) {
      const notes = [1174.66, 1396.91, 1567.98, 1760.0];
      playStarBell(notes[Math.floor(Math.random() * notes.length)], 1.25, 0.014, pan, 'ambience');
    }
  }

  function playBoatCreak(pan = 0, volScale = 1.0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const osc = audioCtx.createOscillator();
      const bp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      const f0 = 155 + Math.random() * 35;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.linearRampToValueAtTime(f0 * 0.86, now + 0.22);
      osc.frequency.linearRampToValueAtTime(f0 * 0.94, now + 0.36);
      bp.type = 'bandpass'; bp.frequency.value = 390; bp.Q.value = 3.2;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.018 * Math.max(0.15, Math.min(1.2, volScale)), now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.38);
      osc.connect(bp); bp.connect(g); g.connect(out);
      osc.start(now); osc.stop(now + 0.40);
    } catch (e) {}
  }

  function playWindmillCreak(pan = 0, intensity = 1.0) {
    if (!audioOn || !audioCtx) return;
    const k = Math.max(0.0, Math.min(1.0, Number.isFinite(intensity) ? intensity : 1.0));
    if (k <= 0.001) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const dur = 0.48 + Math.random() * 0.24;
      const peak = (0.011 + Math.random() * 0.009) * k;

      const osc = audioCtx.createOscillator();
      const brass = audioCtx.createOscillator();
      const subWood = audioCtx.createOscillator();
      const bp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      const brassG = audioCtx.createGain();
      const subG = audioCtx.createGain();

      osc.type = 'sawtooth';
      const f0 = 128 + Math.random() * 34;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.linearRampToValueAtTime(f0 * (0.85 + Math.random() * 0.04), now + dur * 0.56);
      osc.frequency.linearRampToValueAtTime(f0 * (0.91 + Math.random() * 0.04), now + dur);

      brass.type = 'triangle';
      brass.frequency.setValueAtTime(f0 * 2.02, now);
      brass.frequency.linearRampToValueAtTime(f0 * 1.76, now + dur * 0.62);
      brass.frequency.linearRampToValueAtTime(f0 * 1.88, now + dur);

      subWood.type = 'triangle';
      subWood.frequency.setValueAtTime(76 + Math.random() * 14, now);
      subWood.frequency.linearRampToValueAtTime(64, now + dur);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(255 + Math.random() * 155, now);
      bp.Q.value = 2.6 + Math.random() * 0.8;

      brassG.gain.setValueAtTime(0.28, now);
      subG.gain.setValueAtTime(0.42, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.11);
      g.gain.setValueAtTime(peak * 0.72, now + dur * 0.58);
      g.gain.exponentialRampToValueAtTime(0.0002, now + dur);

      osc.connect(bp);
      brass.connect(brassG);
      brassG.connect(bp);
      subWood.connect(subG);
      subG.connect(bp);
      bp.connect(g);
      g.connect(out);
      osc.start(now); brass.start(now); subWood.start(now);
      osc.stop(now + dur + 0.03); brass.stop(now + dur + 0.03); subWood.stop(now + dur + 0.03);

      // Discreet wooden gear-tooth / bronze axle latch tick synchronized near the creak crest
      [0.14, 0.34].forEach((off, ti) => {
        if (ti === 1 && Math.random() > 0.6) return;
        const clickT = now + off + Math.random() * 0.04;
        const clk = audioCtx.createOscillator();
        const clkBp = audioCtx.createBiquadFilter();
        const clkG = audioCtx.createGain();
        clk.type = 'triangle';
        clk.frequency.setValueAtTime(520 + Math.random() * 240, clickT);
        clk.frequency.exponentialRampToValueAtTime(210, clickT + 0.045);
        clkBp.type = 'bandpass';
        clkBp.frequency.setValueAtTime(760, clickT);
        clkBp.Q.value = 2.2;
        clkG.gain.setValueAtTime(0.0001, clickT);
        clkG.gain.linearRampToValueAtTime(peak * 0.55, clickT + 0.006);
        clkG.gain.exponentialRampToValueAtTime(0.0001, clickT + 0.05);
        clk.connect(clkBp); clkBp.connect(clkG); clkG.connect(out);
        clk.start(clickT); clk.stop(clickT + 0.06);
      });
    } catch (e) {}
  }

  function playCavernDrip(pan = 0, volScale = 1) {
    if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
    try {
      const now = audioCtx.currentTime;
      const baseFreq = 980 + Math.random() * 620;
      const out = createPanOut(pan, 'ambience');
      // Primary drop + two subtle cavern echo taps
      [0, 0.24, 0.52].forEach((delay, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const f0 = baseFreq * (idx === 0 ? 1.0 : 0.992);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, now + delay);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.48, now + delay + 0.085);
        const amp = (idx === 0 ? 0.060 : (idx === 1 ? 0.024 : 0.011)) * volScale;
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(amp, now + delay + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.14 + idx * 0.04);
        osc.connect(g); g.connect(out);
        osc.start(now + delay);
        osc.stop(now + delay + 0.22);
      });
    } catch (e) {}
  }

  function playFactorySteamHiss(pan = 0, att = 0.5, powered = false) {
    if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
    try {
      const now = audioCtx.currentTime;
      const dur = powered ? (0.48 + Math.random() * 0.34) : (0.28 + Math.random() * 0.22);
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const u = i / d.length;
        const env = Math.sin(u * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env;
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(powered ? 1450 : 980, now);
      bp.frequency.exponentialRampToValueAtTime(powered ? 680 : 520, now + dur);
      bp.Q.value = 1.6;
      const g = audioCtx.createGain();
      const peak = (powered ? 0.055 : 0.022) * att;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp); bp.connect(g); g.connect(createPanOut(pan, 'ambience'));
      src.start(now);
    } catch (e) {}
  }

  function updateSpatialAmbience(state = {}) {
    const dt = Math.max(0.0, Math.min(0.15, state.dt || 0.016));
    const biome = state.biome || 'canyon';
    const isSanc = biome === 'sunken_bell';
    const isGrotto = biome === 'celestial_grotto';
    const timePhase = state.timePhase || 'DAY';
    const weather = state.weather || currentWeather || 'CLEAR';
    const lx = state.playerX || 0;
    const lz = state.playerZ || 0;
    const rx = state.camRx != null ? state.camRx : 1;
    const rz = state.camRz != null ? state.camRz : 0;
    const duck = (state.isTitle || state.isFighting) ? 0.42 : (state.isShowcase ? 0.62 : 1.0);

    spatialSnapshot.biome = biome;
    spatialSnapshot.timePhase = timePhase;
    spatialSnapshot.weather = weather;

    // 1. Waterfall (Canyon only — tightly localized near the cascade/rapids with warm lowpass)
    let wfDist = 99, wfPan = 0, wfVol = 0, wfFreq = 480;
    if (!isSanc && !isGrotto && state.waterfallPos) {
      const sp = calcSpatial(state.waterfallPos.x, state.waterfallPos.z, lx, lz, rx, rz, 11.5, 2.25);
      wfDist = sp.dist;
      wfPan = sp.pan;
      const baseWf = sp.att * 0.088;
      wfVol = baseWf * (state.isTitle || state.isFighting ? 0.38 : (state.isShowcase ? 0.60 : 1.0));
      wfFreq = 480 + sp.att * 140;
    }
    spatialSnapshot.waterfallDist = wfDist;
    spatialSnapshot.waterfallPan = wfPan;
    spatialSnapshot.waterfallVol = wfVol;

    // 2. Campfire continuous hearth + crackle sparks (Canyon & Sanctuary camp island)
    let fireDist = 99, firePan = 0, fireVol = 0, fireFreq = 880, fireAtt = 0;
    if (!isSanc && !isGrotto && state.campfirePos) {
      const sp = calcSpatial(state.campfirePos.x, state.campfirePos.z, lx, lz, rx, rz, 9.5, 1.45);
      fireDist = sp.dist;
      firePan = sp.pan;
      fireAtt = sp.att;
      const nightWarmth = timePhase === 'NIGHT' ? 1.12 : 1.0;
      fireVol = sp.att * 0.25 * nightWarmth * duck;
      fireFreq = 600 + sp.att * 1150;
    } else if (isSanc && state.sancCampfirePos) {
      const sp = calcSpatial(state.sancCampfirePos.x, state.sancCampfirePos.z, lx, lz, rx, rz, 6.8, 1.8);
      fireDist = sp.dist;
      firePan = sp.pan;
      fireAtt = sp.att;
      const nightWarmth = timePhase === 'NIGHT' ? 1.12 : 1.0;
      fireVol = sp.att * 0.25 * nightWarmth * duck;
      fireFreq = 600 + sp.att * 1150;
    }
    spatialSnapshot.campfireDist = fireDist;
    spatialSnapshot.campfirePan = firePan;
    spatialSnapshot.campfireVol = fireVol;

    // 3. Water lap (ultra-subtle & warmly filtered), Sanctuary ruins & Celestial Grotto dripping
    let waterLapVol = 0;
    let waterLapFreq = 480;
    let ruinsDripVol = 0;
    let dripPan = 0;
    if (isGrotto) {
      waterLapVol = 0.036 * duck;
      waterLapFreq = 460;
      ruinsDripVol = 0.056 * duck;
      dripPan = 0;
    } else if (isSanc) {
      waterLapVol = (state.inBoat ? 0.056 : 0.052) * duck;
      waterLapFreq = 500;
      if (state.bellPos) {
        const sp = calcSpatial(state.bellPos.x, state.bellPos.z, lx, lz, rx, rz, 28.0, 1.2);
        dripPan = sp.pan;
        ruinsDripVol = (0.018 + sp.att * 0.036) * duck;
      } else {
        ruinsDripVol = 0.036 * duck;
      }
    } else if (state.inBoat) {
      const spd = Math.max(0, Math.min(1, state.boatSpeed || 0));
      waterLapVol = (0.018 + spd * 0.014) * duck;
      waterLapFreq = 520;
    } else if (lx < 4.8 && Math.abs(lz) < 7.0) {
      const lapGust = Math.max(0, Math.min(1.5, state.windGust || 0));
      const shoreAtt = Math.pow(Math.max(0, Math.min(1, (4.8 - lx) / 3.2)), 1.6);
      waterLapVol = shoreAtt * (0.022 + lapGust * 0.008) * duck;
      waterLapFreq = 460 + lapGust * 55;
    }
    spatialSnapshot.waterLapVol = waterLapVol;
    spatialSnapshot.ruinsDripVol = ruinsDripVol;

    // 4. Weather & 4-Phase Nature Ambience (warm filters, calm canyon, hearth-focused night)
    const rainOn = !isGrotto && (weather === 'RAIN' || weather === 'ETHER_RAIN');
    const rainVol = isGrotto ? 0.0 : (weather === 'RAIN' ? 0.072 : (weather === 'ETHER_RAIN' ? 0.052 : 0.0)) * (state.isTitle ? 0.45 : 1.0);
    const rainFreq = weather === 'ETHER_RAIN' ? 1220 : 1050;
    let windVol = 0;
    let windFreq = 390;
    let birdsVol = 0;
    let cricketsVol = 0;

    const gustK = Math.max(0, Math.min(1.5, state.windGust || 0));
    const strK = Math.max(0, Math.min(2.2, state.windStrength || 0));
    if (isGrotto) {
      windVol = 0.026 + gustK * 0.009;
      windFreq = 205 + gustK * 35;
    } else if (isSanc) {
      windVol = (weather === 'WIND' ? 0.022 : 0.013) + gustK * 0.018;
      windFreq = 330 + gustK * 110;
    } else {
      windVol = weather === 'WIND' ? 0.048 : 0.007;
      windFreq = weather === 'WIND' ? 460 : 380;
      if (timePhase === 'DAWN') {
        birdsVol = rainOn ? 0.008 : 0.034;
        if (weather !== 'WIND') { windVol = 0.011; windFreq = 410; }
      } else if (timePhase === 'DAY') {
        birdsVol = rainOn ? 0.0 : 0.008;
        if (weather !== 'WIND') { windVol = 0.007; windFreq = 390; }
      } else if (timePhase === 'DUSK') {
        birdsVol = rainOn ? 0.0 : 0.005;
        cricketsVol = rainOn ? 0.004 : 0.012;
        if (weather !== 'WIND') { windVol = 0.016; windFreq = 380; }
      } else if (timePhase === 'NIGHT') {
        const fireCalm = 1 - Math.min(0.45, fireAtt * 0.45);
        cricketsVol = (rainOn ? 0.012 : 0.032) * fireCalm;
        if (weather !== 'WIND') { windVol = 0.009; windFreq = 360; }
      }
      windVol += gustK * (weather === 'WIND' ? 0.034 : 0.014) + Math.max(0, strK - 0.5) * 0.006;
      windFreq += gustK * (weather === 'WIND' ? 190 : 95);
    }
    birdsVol *= duck;
    cricketsVol *= duck;
    windVol *= duck;

    spatialSnapshot.rainVol = rainVol;
    spatialSnapshot.windVol = windVol;
    spatialSnapshot.birdsVol = birdsVol;
    spatialSnapshot.cricketsVol = cricketsVol;

    // 5. Fish Bucket spatial agitation (Canyon only, only when fish present)
    const bCount = Math.max(0, state.bucketCount || 0);
    const bWeight = Math.max(0, state.bucketWeight || 0);
    let bDist = 99, bPan = 0, bVol = 0, bLoad = 0, bActive = false;
    if (!isSanc && !isGrotto && bCount > 0 && state.bucketPos && !state.isTitle && !state.isFighting) {
      const sp = calcSpatial(state.bucketPos.x, state.bucketPos.z, lx, lz, rx, rz, 7.5, 1.35);
      bDist = sp.dist;
      bPan = sp.pan;
      if (sp.att > 0) {
        bLoad = Math.min(1, 0.30 + bCount * 0.14 + Math.min(0.42, bWeight * 0.025));
        bVol = sp.att * (0.16 + bLoad * 0.24);
        bActive = true;
      }
    }
    spatialSnapshot.bucketDist = bDist;
    spatialSnapshot.bucketPan = bPan;
    spatialSnapshot.bucketVol = bVol;
    spatialSnapshot.bucketLoadFactor = bLoad;
    spatialSnapshot.bucketActive = bActive;

    // 6. Windmill of Filgaia subtle wood/brass creak (Canyon only)
    let wmDist = 99, wmPan = 0, wmVol = 0, wmAtt = 0;
    if (!isSanc && !isGrotto && state.windmillPos) {
      const sp = calcSpatial(state.windmillPos.x, state.windmillPos.z, lx, lz, rx, rz, 8.5, 2.0);
      wmDist = sp.dist;
      wmPan = sp.pan;
      wmAtt = sp.att;
      wmVol = sp.att * 0.022 * duck;
    }
    spatialSnapshot.windmillDist = wmDist;
    spatialSnapshot.windmillPan = wmPan;
    spatialSnapshot.windmillVol = wmVol;

    // 7. Inaccessible Whirlpool spatial attenuation (radius 14m, curve 1.55)
    let wpDist = 99, wpPan = 0, wpVol = 0, wpFreq = 185;
    if (isGrotto && state.whirlpoolPos) {
      const sp = calcSpatial(state.whirlpoolPos.x, state.whirlpoolPos.z, lx, lz, rx, rz, 14.0, 1.55);
      wpDist = sp.dist;
      wpPan = sp.pan;
      wpVol = (0.012 + sp.att * 0.16) * duck;
      wpFreq = 145 + sp.att * 135;
    }
    spatialSnapshot.whirlpoolDist = wpDist;
    spatialSnapshot.whirlpoolPan = wpPan;
    spatialSnapshot.whirlpoolVol = wpVol;

    // 8. Abandoned Raline Factory hum (louder & warmer when powered ON)
    const facPowered = Boolean(state.grottoFactoryPowered);
    let facDist = 99, facPan = 0, facVol = 0, facAtt = 0, facFreq = 185;
    if (isGrotto && state.factoryPos) {
      const sp = calcSpatial(state.factoryPos.x, state.factoryPos.z, lx, lz, rx, rz, 16.5, 1.45);
      facDist = sp.dist;
      facPan = sp.pan;
      facAtt = sp.att;
      facVol = (facPowered ? (0.028 + sp.att * 0.11) : (0.006 + sp.att * 0.032)) * duck;
      facFreq = facPowered ? (250 + sp.att * 120) : (160 + sp.att * 55);
    }
    spatialSnapshot.factoryDist = facDist;
    spatialSnapshot.factoryPan = facPan;
    spatialSnapshot.factoryVol = facVol;
    spatialSnapshot.factoryPowered = facPowered;

    // Push target levels & one-shot ambient schedulers when AudioContext is active
    setAmbChannelTarget('waterfall', wfVol, wfPan, wfFreq, 0.24);
    setAmbChannelTarget('campfire', fireVol, firePan, fireFreq, 0.14);
    setAmbChannelTarget('water_lap', waterLapVol, (isSanc || isGrotto) ? 0 : -0.35, waterLapFreq, 0.30);
    setAmbChannelTarget('ruins_drip', ruinsDripVol, dripPan, isGrotto ? 860 : 740, 0.24);
    setAmbChannelTarget('birds_dawn', birdsVol, 0.12, 1650, 0.35);
    setAmbChannelTarget('crickets_night', cricketsVol, -0.15, 2300, 0.35);
    setAmbChannelTarget('rain', rainVol, 0, rainFreq, 0.42);
    setAmbChannelTarget('wind', windVol, 0.05, windFreq, 0.40);
    setAmbChannelTarget('grotto_hum', facVol, facPan, facFreq, 0.28);
    setAmbChannelTarget('whirlpool', wpVol, wpPan, wpFreq, 0.25);

    if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;

    // Celestial Grotto echoing cavern drips & factory chimney steam puffs
    if (isGrotto && !state.isTitle && !state.isFighting) {
      grottoDripTimer -= dt;
      if (grottoDripTimer <= 0) {
        grottoDripTimer = 2.6 + Math.random() * 3.2;
        playCavernDrip((Math.random() - 0.5) * 1.35, duck);
      }
      if (facAtt > 0.05 || facPowered) {
        factorySteamTimer -= dt;
        if (factorySteamTimer <= 0) {
          factorySteamTimer = facPowered ? (2.0 + Math.random() * 2.2) : (4.5 + Math.random() * 3.6);
          playFactorySteamHiss(facPan, Math.max(0.25, facAtt) * duck, facPowered);
        }
      }
    }

    // Sharp close-range fire crackle sparks over the fireplace bed
    if (fireVol > 0.015 && !state.isTitle && !state.isFighting) {
      firePopTimer -= dt;
      if (firePopTimer <= 0) {
        firePopTimer = (timePhase === 'NIGHT' ? 0.26 : 0.32) + Math.random() * 0.44;
        playCampfireCrackle(fireDist, firePan);
      }
    }

    // Fish splashing/moving inside wooden bucket
    if (bActive && bVol > 0.01) {
      bucketFlopTimer -= dt;
      if (bucketFlopTimer <= 0) {
        bucketFlopTimer = Math.max(0.55, 2.05 - bLoad * 1.15) * (0.75 + Math.random() * 0.5);
        playFishBucketMove(bVol, bPan, bLoad);
      }
    }

    // Ether Rain crystalline sparkles
    if (weather === 'ETHER_RAIN' && !isGrotto && !state.isTitle) {
      etherSparkTimer -= dt;
      if (etherSparkTimer <= 0) {
        etherSparkTimer = 1.4 + Math.random() * 1.3;
        playEtherCrystalSpark((Math.random() - 0.5) * 1.4);
      }
    }

    // Canyon living soundscape by time of day (spaced, pleasant one-shots)
    if (!isSanc && !isGrotto && !state.isTitle && !state.isFighting) {
      if (!rainOn && (timePhase === 'DAWN' || timePhase === 'DAY' || timePhase === 'DUSK')) {
        birdOneShotTimer -= dt;
        if (birdOneShotTimer <= 0) {
          if (timePhase === 'DAWN') {
            birdOneShotTimer = 5.5 + Math.random() * 5.0;
            playDistantBirdChirp((Math.random() - 0.5) * 1.3, false);
          } else if (timePhase === 'DAY') {
            birdOneShotTimer = 11.0 + Math.random() * 8.0;
            playDistantBirdChirp((Math.random() - 0.5) * 1.3, false);
          } else {
            birdOneShotTimer = 10.5 + Math.random() * 7.5;
            playDistantBirdChirp((Math.random() - 0.5) * 1.2, true);
          }
        }
      }
      if (!rainOn && (timePhase === 'DAY' || timePhase === 'DUSK')) {
        cicadaTimer -= dt;
        if (cicadaTimer <= 0) {
          cicadaTimer = timePhase === 'DAY' ? (13.0 + Math.random() * 10.0) : (10.0 + Math.random() * 7.0);
          playCicadaPulse((Math.random() - 0.5) * 1.1);
        }
      }
      if (timePhase === 'NIGHT') {
        if (!rainOn) {
          cricketOneShotTimer -= dt;
          if (cricketOneShotTimer <= 0) {
            cricketOneShotTimer = 4.8 + Math.random() * 4.4;
            playSoftCricketChirp((Math.random() - 0.5) * 1.4, fireAtt);
          }
        }
        owlTimer -= dt;
        if (owlTimer <= 0) {
          owlTimer = 18.0 + Math.random() * 10.0;
          playDistantOwl(Math.random() < 0.5 ? -0.52 : 0.48);
        }
      }
    }
    if (state.inBoat && !state.isTitle && !state.isFighting) {
      boatCreakTimer -= dt;
      if (boatCreakTimer <= 0) {
        const fast = (state.boatSpeed || 0) > 0.35;
        boatCreakTimer = fast ? (3.5 + Math.random() * 2.5) : (5.8 + Math.random() * 3.8);
        playBoatCreak((Math.random() - 0.5) * 0.4, 1.0);
      }
    } else if (!isSanc && !isGrotto && !state.isTitle && !state.isFighting && lx < 4.2 && Math.abs(lz) < 6.4) {
      pierCreakTimer -= dt * (0.75 + gustK * 0.45);
      if (pierCreakTimer <= 0) {
        pierCreakTimer = weather === 'WIND' ? (3.8 + Math.random() * 2.8) : (5.6 + Math.random() * 4.2);
        playBoatCreak((Math.random() - 0.5) * 0.35, 0.42 * duck);
      }
    }
    if (!isSanc && !isGrotto && wmAtt > 0.02 && !state.isTitle && !state.isFighting) {
      const wSpdK = Math.max(0.25, Math.min(1.6, gustK || 0.45));
      windmillCreakTimer -= dt * (0.65 + wSpdK * 0.55);
      if (windmillCreakTimer <= 0) {
        windmillCreakTimer = weather === 'WIND'
          ? (1.7 + Math.random() * 1.4)
          : (2.9 + Math.random() * 2.6);
        playWindmillCreak(wmPan, Math.min(1.0, wmAtt * (0.72 + wSpdK * 0.34)) * duck);
      }
    }
    if (!isGrotto && !state.isTitle && !state.isFighting && gustK > 0.58) {
      leafRustleTimer -= dt;
      if (leafRustleTimer <= 0) {
        leafRustleTimer = weather === 'WIND' ? (2.6 + Math.random() * 2.2) : (4.2 + Math.random() * 3.4);
        playLeafRustle((Math.random() - 0.5) * 0.75, Math.min(1, 0.38 + gustK * 0.45) * duck);
      }
    }
  }

  function playLeafRustle(pan = 0, intensity = 0.5) {
    if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const dur = 0.32 + Math.random() * 0.22;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const env = Math.sin((i / d.length) * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env * (0.65 + 0.35 * Math.sin(i * 0.04));
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650 + Math.random() * 650, now);
      bp.frequency.exponentialRampToValueAtTime(980, now + dur);
      bp.Q.value = 1.4;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(Math.max(0.008, Math.min(0.048, 0.036 * intensity)), now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp); bp.connect(g); g.connect(out);
      src.start(now); src.stop(now + dur + 0.02);
    } catch (e) {}
  }

  let _lastLeapSfxAt = 0;
  function playAmbientFishLeap(pan = 0, dist = 10) {
    if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
    if (dist > 22) return;
    const nowMs = performance.now ? performance.now() : Date.now();
    if (nowMs - _lastLeapSfxAt < 2600) return;
    _lastLeapSfxAt = nowMs;
    try {
      const att = Math.max(0.14, 1.0 - Math.min(0.84, dist / 24));
      const played = playSample('splash_small', {
        vol: 0.036 * att,
        rate: 1.05 + Math.random() * 0.28,
        pan,
        bus: 'ambience',
        filterType: 'bandpass',
        filterFreq: 1200 + Math.random() * 450,
        filterQ: 0.9
      });
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      if (!played) {
        const dur = 0.16 + Math.random() * 0.08;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          const k = i / d.length;
          d[i] = (Math.random() * 2 - 1) * Math.sin(k * Math.PI) * (1 - k * 0.55);
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1450 + Math.random() * 400, now);
        bp.frequency.exponentialRampToValueAtTime(520 + Math.random() * 180, now + dur);
        bp.Q.value = 1.6;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.028 * att, now);
        g.gain.exponentialRampToValueAtTime(0.0002, now + dur);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + dur + 0.02);
      }
      // Subtle bubble bloop
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      const f0 = 320 + Math.random() * 140;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.65, now + 0.11);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(0.014 * att, now + 0.03);
      og.gain.exponentialRampToValueAtTime(0.0002, now + 0.13);
      osc.connect(og); og.connect(out);
      osc.start(now); osc.stop(now + 0.14);
    } catch (e) {}
  }

  let _lastFlutterSfxAt = 0;
  function playShoreBirdFlutter(pan = 0, dist = 10) {
    if (!audioOn || !audioCtx || audioCtx.state !== 'running') return;
    if (dist > 24) return;
    const nowMs = performance.now ? performance.now() : Date.now();
    if (nowMs - _lastFlutterSfxAt < 2200) return;
    _lastFlutterSfxAt = nowMs;
    try {
      const att = Math.max(0.18, 1.0 - Math.min(0.80, dist / 24));
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'ambience');
      const pulses = 3 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < pulses; i++) {
        const t0 = now + i * (0.065 + Math.random() * 0.02);
        const dur = 0.06;
        const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.sin((k / d.length) * Math.PI);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 950 + Math.random() * 420;
        bp.Q.value = 1.2;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.020 * att * (1 - i * 0.14), t0);
        g.gain.exponentialRampToValueAtTime(0.0002, t0 + dur);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(t0); src.stop(t0 + dur + 0.01);
      }
      playDistantBirdChirp(pan, false);
    } catch (e) {}
  }

  function playSplash(heavy = false, pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'sfx');
      const usedSample = playSample(heavy ? 'splash_big' : 'splash_small', {
        vol: heavy ? 0.24 : 0.16,
        rate: 0.90 + Math.random() * 0.22,
        pan,
        bus: 'sfx'
      });

      if (!usedSample) {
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
        src.connect(f); f.connect(g); g.connect(out);
        src.start(now);
      }

      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime((heavy ? 240 : 340) * (0.94 + Math.random() * 0.12), now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 95 : 140, now + 0.18);
      og.gain.setValueAtTime(0.10, now + 0.02);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(og); og.connect(out);
      osc.start(now + 0.02); osc.stop(now + 0.2);
    } catch (e) {}
  }

  function playLureSplash(lureId = 'minnow') {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      if (lureId === 'popper') {
        playSplash(false);
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.065);
        g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.095);
      } else if (lureId === 'jigger') {
        playSplash(true);
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);
        g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.24);
      } else if (lureId === 'rune') {
        playSplash(false);
        [1046.5, 1318.5].forEach((fr, idx) => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(fr, now + idx * 0.04);
          g.gain.setValueAtTime(0.055, now + idx * 0.04);
          g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.04 + 0.32);
          osc.connect(g); g.connect(out);
          osc.start(now + idx * 0.04); osc.stop(now + idx * 0.04 + 0.34);
        });
      } else if (lureId === 'silk_veil') {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
        g.gain.setValueAtTime(0.028, now); g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.17);
      } else if (lureId === 'bright_rapids') {
        playSplash(false);
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
        g.gain.setValueAtTime(0.048, now); g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.17);
      } else if (lureId === 'bronze_bell') {
        playSplash(true);
        const lpf = audioCtx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(720, now);
        lpf.frequency.exponentialRampToValueAtTime(220, now + 0.65);
        lpf.connect(out);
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
      const out = getBus('sfx');
      if (lureId === 'bronze_bell') {
        const dur = subtlePulse ? 0.42 : 0.24;
        const vol = subtlePulse ? 0.022 : 0.055;
        const lpf = audioCtx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(580, now);
        lpf.frequency.exponentialRampToValueAtTime(180, now + dur);
        lpf.connect(out);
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
      osc.connect(g); g.connect(out);
      osc.start(now); osc.stop(now + 0.095);
    } catch (e) {}
  }

  function playPluck(freq, dur = 0.8, vol = 0.04, busKind = 'sfx', pan = 0) {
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
      osc.connect(f); f.connect(g); g.connect(createPanOut(pan, busKind));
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
        osc.connect(g); g.connect(getBus('sfx'));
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
      osc.connect(g); g.connect(getBus('sfx'));
      osc.start(now); osc.stop(now + 0.17);
      playSplash(false);
    } catch (e) {}
  }

  function playReelTick(progressBoost = 0, dirState = null) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    const mode = normalizeBattleDirState(dirState);
    const minInterval = mode === 'opposite' ? 0.075 : (mode === 'aligned' ? 0.095 : 0.1);
    if (now - lastReelTick <= minInterval) return;
    lastReelTick = now;

    const p = Math.max(0, Math.min(1, Number.isFinite(progressBoost) ? progressBoost : 0));
    if (mode === 'neutral') {
      playPluck(630 + p * 240 + Math.random() * 85, 0.05, 0.025);
      return;
    }
    try {
      const out = getBus('sfx');
      if (mode === 'aligned') {
        // Warm, smooth, controlled reel click when following fish direction
        const f = 510 + p * 185 + Math.random() * 45;
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.82, now + 0.048);
        lp.type = 'lowpass';
        lp.frequency.value = 1150;
        g.gain.setValueAtTime(0.0005, now);
        g.gain.linearRampToValueAtTime(0.024, now + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.06);
      } else {
        // Tighter, sharper strained click when pulling against fish direction
        const f = 870 + p * 290 + Math.random() * 75;
        const osc = audioCtx.createOscillator();
        const bp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.14, now + 0.036);
        bp.type = 'bandpass';
        bp.frequency.value = 1950 + p * 450;
        bp.Q.value = 2.4;
        g.gain.setValueAtTime(0.0005, now);
        g.gain.linearRampToValueAtTime(0.030, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.042);
        osc.connect(bp); bp.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.046);
      }
    } catch (e) {}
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
      osc.frequency.setValueAtTime(1120 + tension * 6 + Math.random() * 115, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.03);
      hp.type = 'highpass';
      hp.frequency.value = 880 + Math.random() * 120;
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(hp); hp.connect(g); g.connect(getBus('sfx'));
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
        osc.connect(g); g.connect(getBus('sfx'));
        osc.start(now); osc.stop(now + 0.085);
      }
    } catch (e) {}
  }

  function playCastWhoosh(zone) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const dur = 0.18;
      const jitter = 0.94 + Math.random() * 0.12;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(400 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(1800 * jitter, now + dur);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp); bp.connect(g); g.connect(getBus('sfx'));
      src.start(now);
      playPluck((zone === 'GREEN' ? 523 : 290) * jitter, 0.22, 0.05);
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
      const out = getBus('sfx');
      if (quality === 'SPAM') {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(135, now + 0.07);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(g); g.connect(out);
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
        osc.connect(lp); lp.connect(g); g.connect(out);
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
      const out = getBus('sfx');
      if (styleKey === 'TWITCHING') {
        [0, 0.045].forEach((off, idx) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(idx === 0 ? 1180 : 1480, now + off);
          osc.frequency.exponentialRampToValueAtTime(420, now + off + 0.075);
          g.gain.setValueAtTime(0.055, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.085);
          osc.connect(g); g.connect(out);
          osc.start(now + off); osc.stop(now + off + 0.09);
        });
        playPluck(1568, 0.11, 0.035);
      } else if (styleKey === 'PULO_DUPLO') {
        [0, 0.07].forEach((off, idx) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'triangle';
          const f0 = idx === 0 ? 420 : 620;
          osc.frequency.setValueAtTime(f0, now + off);
          osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + off + 0.11);
          g.gain.setValueAtTime(0.06, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
          osc.connect(g); g.connect(out);
          osc.start(now + off); osc.stop(now + off + 0.13);
        });
        setTimeout(() => playSplash(false), 75);
      } else if (styleKey === 'QUEDA_FUNDO') {
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.28);
        lp.type = 'lowpass'; lp.frequency.value = 340;
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.32);

        const sub = audioCtx.createOscillator();
        const sg = audioCtx.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(110, now + 0.05);
        sub.frequency.exponentialRampToValueAtTime(52, now + 0.26);
        sg.gain.setValueAtTime(0.065, now + 0.05);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        sub.connect(sg); sg.connect(out);
        sub.start(now + 0.05); sub.stop(now + 0.29);
      } else if (styleKey === 'ONDA_TRIPLA') {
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
          osc.connect(g); g.connect(out);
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
      osc.connect(g); g.connect(getBus('sfx'));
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
      osc.connect(lp); lp.connect(g); g.connect(getBus('sfx'));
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
      osc.connect(lp); lp.connect(g); g.connect(getBus('sfx'));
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
        osc.connect(g); g.connect(getBus('sfx'));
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
      osc.connect(g); g.connect(getBus('sfx'));
      osc.start(now); osc.stop(now + 0.125);
    } catch (e) {}
  }

  function playFootstep(onWood) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      if (onWood) {
        const pool = [0, 1, 2, 3].filter(i => i !== lastStepWoodIdx);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        lastStepWoodIdx = pick;
        const played = playSample(`step_wood_${pick + 1}`, {
          vol: 0.11,
          rate: 0.92 + Math.random() * 0.16,
          bus: 'sfx',
          filterType: 'lowpass',
          filterFreq: 2400
        });
        if (played) return;

        const thump = audioCtx.createOscillator();
        const tg = audioCtx.createGain();
        thump.type = 'triangle';
        thump.frequency.setValueAtTime(148 + Math.random() * 24, now);
        thump.frequency.exponentialRampToValueAtTime(64, now + 0.072);
        tg.gain.setValueAtTime(0.095, now);
        tg.gain.exponentialRampToValueAtTime(0.001, now + 0.078);
        thump.connect(tg); tg.connect(out);
        thump.start(now); thump.stop(now + 0.082);

        const knock = audioCtx.createOscillator();
        const kg = audioCtx.createGain();
        knock.type = 'sine';
        knock.frequency.setValueAtTime(360 + Math.random() * 55, now);
        knock.frequency.exponentialRampToValueAtTime(195, now + 0.032);
        kg.gain.setValueAtTime(0.055, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
        knock.connect(kg); kg.connect(out);
        knock.start(now); knock.stop(now + 0.04);
      } else {
        const pool = [0, 1, 2, 3].filter(i => i !== lastStepSandIdx);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        lastStepSandIdx = pick;
        const played = playSample(`step_sand_${pick + 1}`, {
          vol: 0.10,
          rate: 0.92 + Math.random() * 0.16,
          bus: 'sfx',
          filterType: 'bandpass',
          filterFreq: 1650,
          filterQ: 0.85
        });
        if (played) return;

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
        src.connect(bp); bp.connect(g); g.connect(out);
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
      osc.connect(g); g.connect(getBus('sfx'));
      osc.start(now); osc.stop(now + 0.055);
    } catch (e) {}
  }

  function playUiConfirm() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      [660, 990].forEach((fr, idx) => {
        const t0 = now + idx * 0.042;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fr, t0);
        g.gain.setValueAtTime(0.04, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075);
        osc.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.08);
      });
    } catch (e) {}
  }

  function playSearchPulse(hits = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');

      // 1. Wild Arms crystalline-metallic radar ping + echo repeats
      [0, 0.14, 0.28].forEach((delay, idx) => {
        const amp = idx === 0 ? 0.085 : (idx === 1 ? 0.042 : 0.020);
        const t0 = now + delay;
        const ping = audioCtx.createOscillator();
        const pg = audioCtx.createGain();
        ping.type = idx === 0 ? 'sine' : 'triangle';
        ping.frequency.setValueAtTime(idx === 0 ? 920 : 1180, t0);
        ping.frequency.exponentialRampToValueAtTime(idx === 0 ? 1840 : 1480, t0 + 0.16);
        pg.gain.setValueAtTime(0.001, t0);
        pg.gain.linearRampToValueAtTime(amp, t0 + 0.014);
        pg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
        ping.connect(pg); pg.connect(out);
        ping.start(t0); ping.stop(t0 + 0.23);
      });

      // 2. Subtle digital sweep hum
      const sweep = audioCtx.createOscillator();
      const sg = audioCtx.createGain();
      sweep.type = 'triangle';
      sweep.frequency.setValueAtTime(340, now);
      sweep.frequency.exponentialRampToValueAtTime(780, now + 0.34);
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.036, now + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      sweep.connect(sg); sg.connect(out);
      sweep.start(now); sweep.stop(now + 0.40);

      // 3. Detection lock-on chime vs empty scan tail
      if (hits > 0) {
        const notes = hits >= 2 ? [1046.5, 1318.5, 1568.0, 1975.5] : [1046.5, 1318.5, 1568.0];
        notes.forEach((fr, idx) => {
          const t0 = now + 0.16 + idx * 0.06;
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(fr, t0);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.052, t0 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
          o.connect(g); g.connect(out);
          o.start(t0); o.stop(t0 + 0.24);
        });
      } else {
        const emptyO = audioCtx.createOscillator();
        const emptyG = audioCtx.createGain();
        emptyO.type = 'sine';
        emptyO.frequency.setValueAtTime(520, now + 0.22);
        emptyO.frequency.exponentialRampToValueAtTime(340, now + 0.42);
        emptyG.gain.setValueAtTime(0.028, now + 0.22);
        emptyG.gain.exponentialRampToValueAtTime(0.001, now + 0.43);
        emptyO.connect(emptyG); emptyG.connect(out);
        emptyO.start(now + 0.22); emptyO.stop(now + 0.44);
      }
    } catch (e) {}
  }

  function playArtifactChargeTick(pct = 0.5, sfxCfg = null) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const cfg = sfxCfg || {};
      const startF = cfg.chargeBaseFreq || 440;
      const baseF = startF + Math.min(1, Math.max(0, pct)) * (startF * 1.75);
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = cfg.chargeWave || 'sawtooth';
      o.frequency.setValueAtTime(baseF, now);
      o.frequency.exponentialRampToValueAtTime(baseF * 1.35, now + 0.06);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g); g.connect(out);
      o.start(now); o.stop(now + 0.10);
    } catch (e) {}
  }

  function playArtifactShockDischarge(sfxCfg = null) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const cfg = sfxCfg || {};
      const f0 = cfg.dischargeStartFreq || 1680;
      const f1 = cfg.dischargeEndFreq || 220;
      const wave = cfg.dischargeWave || 'sawtooth';
      // Crisp electric arc snap + descending discharge
      [0, 0.05, 0.11].forEach((d, i) => {
        const t0 = now + d;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = i === 0 ? wave : 'square';
        o.frequency.setValueAtTime(Math.max(80, f0 - i * 320), t0);
        o.frequency.exponentialRampToValueAtTime(Math.max(60, f1 + i * 60), t0 + 0.18);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.085 - i * 0.018, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.21);
        o.connect(g); g.connect(out);
        o.start(t0); o.stop(t0 + 0.22);
      });
    } catch (e) {}
  }

  function playAreaChime(biome = 'canyon') {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const seq = biome === 'celestial_grotto'
        ? [329.63, 493.88, 659.25, 739.99]
        : (biome === 'sunken_bell'
          ? [293.66, 349.23, 440.0, 587.33]
          : [293.66, 440.0, 523.25, 587.33]);
      seq.forEach((fr, idx) => {
        const t0 = now + idx * 0.095;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = biome === 'celestial_grotto' ? 'sawtooth' : 'sine';
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(biome === 'celestial_grotto' ? 1600 : 2400, t0);
        o.frequency.setValueAtTime(fr, t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.036, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
        o.connect(lp); lp.connect(g); g.connect(out);
        o.start(t0); o.stop(t0 + 0.44);
      });
    } catch (e) {}
  }

  function playErrorBeep() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      [220, 165].forEach((fr, idx) => {
        const t0 = now + idx * 0.07;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(fr, t0);
        g.gain.setValueAtTime(0.04, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.065);
        osc.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.07);
      });
    } catch (e) {}
  }

  function playMechLatchClick(atOffset = 0, gearIdx = 1, pan = 0, pitch = 1520) {
    if (!audioOn || !audioCtx) return;
    const gearKey = `ark_gear_${Math.max(1, Math.min(3, gearIdx))}`;
    if (playSample(gearKey, { vol: 0.065, rate: 1.08 + gearIdx * 0.07, pan, bus: 'sfx' })) return;
    try {
      const t0 = audioCtx.currentTime + atOffset;
      const out = createPanOut(pan, 'sfx');
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t0);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, t0 + 0.028);
      g.gain.setValueAtTime(0.032, t0);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.032);
      osc.connect(g); g.connect(out);
      osc.start(t0); osc.stop(t0 + 0.036);
    } catch (e) {}
  }

  function playArkSoftPuff(atOffset = 0, pan = 0, vol = 0.038) {
    if (!audioOn || !audioCtx) return;
    try {
      const t0 = audioCtx.currentTime + atOffset;
      const dur = 0.14;
      const nb = getNoiseBuf();
      if (!nb) return;
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, t0);
      bp.frequency.exponentialRampToValueAtTime(1250, t0 + dur);
      bp.Q.value = 1.4;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
      src.connect(bp); bp.connect(g); g.connect(createPanOut(pan, 'sfx'));
      src.start(t0); src.stop(t0 + dur + 0.01);
    } catch (e) {}
  }

  function playArkPhraseNotes(notes, opt = {}) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    const out = createPanOut(opt.pan || 0, 'sfx');
    const stepMs = opt.step || 0.068;
    const lpFreq = opt.lpFreq || 1950;
    const wave = opt.wave || 'triangle';
    const vol = opt.vol || 0.048;
    const noteDur = opt.dur || 0.095;
    notes.forEach((fr, idx) => {
      const t0 = now + idx * stepMs;
      const osc = audioCtx.createOscillator();
      const sub = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const sg = audioCtx.createGain();
      const g = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(fr, t0);
      sub.type = 'square';
      sub.frequency.setValueAtTime(fr * (opt.subRatio || 1.003), t0);
      sg.gain.value = opt.subMix != null ? opt.subMix : 0.22;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpFreq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + noteDur);
      osc.connect(lp); sub.connect(sg); sg.connect(lp);
      lp.connect(g); g.connect(out);
      osc.start(t0); sub.start(t0);
      osc.stop(t0 + noteDur + 0.02); sub.stop(t0 + noteDur + 0.02);
    });
  }

  const ARK_VOICES = [
    {
      id: 'friendly_chirp',
      label: 'Saudações Caldeira',
      play: (pan = 0) => {
        playMechLatchClick(0, 1, pan, 1620);
        playArkPhraseNotes([523.25, 659.25, 783.99], { pan, step: 0.062, lpFreq: 2100, vol: 0.050, dur: 0.10 });
      }
    },
    {
      id: 'boiler_whistle',
      label: 'Apito de Vapor',
      play: (pan = 0) => {
        playArkSoftPuff(0.01, pan, 0.036);
        const now = audioCtx.currentTime;
        const out = createPanOut(pan, 'sfx');
        [
          [440.0, 587.33, 0.0, 0.13, 0.048],
          [554.37, 587.33, 0.14, 0.15, 0.044]
        ].forEach(([f0, f1, off, dur, v]) => {
          const osc = audioCtx.createOscillator();
          const lfo = audioCtx.createOscillator();
          const lfoG = audioCtx.createGain();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f0, now + off);
          osc.frequency.exponentialRampToValueAtTime(f1, now + off + dur * 0.7);
          lfo.type = 'sine'; lfo.frequency.value = 11.0; lfoG.gain.value = 7.5;
          lfo.connect(lfoG); lfoG.connect(osc.frequency);
          g.gain.setValueAtTime(0.0001, now + off);
          g.gain.linearRampToValueAtTime(v, now + off + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0006, now + off + dur);
          osc.connect(g); g.connect(out);
          lfo.start(now + off); osc.start(now + off);
          lfo.stop(now + off + dur + 0.02); osc.stop(now + off + dur + 0.02);
        });
      }
    },
    {
      id: 'gear_chuckle',
      label: 'Risada de Engrenagem',
      play: (pan = 0) => {
        playMechLatchClick(0.0, 2, pan, 1380);
        playMechLatchClick(0.085, 1, pan, 1680);
        playArkPhraseNotes([587.33, 698.46, 659.25, 783.99], { pan, step: 0.052, lpFreq: 1650, wave: 'square', subMix: 0.0, vol: 0.026, dur: 0.046 });
      }
    },
    {
      id: 'warm_harmonizer',
      label: 'Coro de Bronze',
      play: (pan = 0) => {
        const now = audioCtx.currentTime;
        const out = createPanOut(pan, 'sfx');
        [[392.0, 493.88], [440.0, 523.25], [493.88, 587.33]].forEach((pair, idx) => {
          const t0 = now + idx * 0.072;
          const bp = audioCtx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(750 + idx * 320, t0);
          bp.Q.value = 1.6;
          const g = audioCtx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.046, t0 + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.11);
          bp.connect(g); g.connect(out);
          pair.forEach(fr => {
            const osc = audioCtx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(fr, t0);
            osc.connect(bp);
            osc.start(t0); osc.stop(t0 + 0.12);
          });
        });
      }
    },
    {
      id: 'curious_trill',
      label: 'Trinado Curioso',
      play: (pan = 0) => {
        playMechLatchClick(0, 3, pan, 1840);
        playArkPhraseNotes([659.25, 739.99, 659.25, 880.0], { pan, step: 0.056, lpFreq: 2400, subRatio: 1.5, subMix: 0.18, vol: 0.046, dur: 0.088 });
      }
    },
    {
      id: 'tinker_fanfare',
      label: 'Toque da Oficina',
      play: (pan = 0) => {
        playArkSoftPuff(0.18, pan, 0.032);
        playArkPhraseNotes([587.33, 440.0, 739.99, 880.0], { pan, step: 0.064, lpFreq: 2200, vol: 0.050, dur: 0.105 });
      }
    }
  ];

  function playRobotTalk(forcedIdx = null, pan = 0) {
    ensureAudioCtx(true);
    let idx = -1;
    if (typeof forcedIdx === 'number' && forcedIdx >= 0 && forcedIdx < ARK_VOICES.length) {
      idx = Math.floor(forcedIdx);
    } else {
      const candidates = [];
      for (let i = 0; i < ARK_VOICES.length; i++) {
        if (i !== lastArkVoiceIdx) candidates.push(i);
      }
      idx = candidates[Math.floor(Math.random() * candidates.length)];
    }
    const voice = ARK_VOICES[idx];
    lastArkVoiceIdx = idx;
    lastArkVoiceId = voice.id;
    arkVoiceHistory.push(voice.id);
    if (arkVoiceHistory.length > 16) arkVoiceHistory.shift();
    if (audioOn && audioCtx) {
      try { voice.play(pan); } catch (e) {}
    }
    return { index: idx, id: voice.id, label: voice.label };
  }

  function playRobotReaction(kind = 'greet', pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'sfx');
      const greetSets = [
        [392.0, 523.25, 440.0],
        [440.0, 587.33, 523.25],
        [349.23, 440.0, 523.25]
      ];
      let notes;
      if (kind === 'cheer') {
        notes = [523.25, 659.25, 783.99, 1046.5];
      } else {
        const pool = [0, 1, 2].filter(i => i !== lastArkGreetIdx);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        lastArkGreetIdx = pick;
        notes = greetSets[pick];
      }
      notes.forEach((fr, idx) => {
        const t0 = now + idx * 0.055;
        const osc = audioCtx.createOscillator(), lp = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fr, t0);
        lp.type = 'lowpass'; lp.frequency.value = 1800;
        g.gain.setValueAtTime(0.045, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.085);
      });
    } catch (e) {}
  }

  function playArkSteam(dist = 4.0) {
    if (!audioOn || !audioCtx || dist > 16) return;
    try {
      const now = audioCtx.currentTime;
      const att = Math.max(0.06, Math.min(1.0, 1 - dist / 16));
      const out = getBus('sfx');
      const vOsc = audioCtx.createOscillator();
      const vg = audioCtx.createGain();
      vOsc.type = 'triangle';
      vOsc.frequency.setValueAtTime(1480, now);
      vOsc.frequency.exponentialRampToValueAtTime(680, now + 0.028);
      vg.gain.setValueAtTime(0.032 * att, now);
      vg.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
      vOsc.connect(vg); vg.connect(out);
      vOsc.start(now); vOsc.stop(now + 0.036);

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
      src.connect(hp); hp.connect(bp); bp.connect(ng); ng.connect(out);
      src.start(now + 0.015);
    } catch (e) {}
  }

  function playUpgradeBuy() {
    if (!audioOn || !audioCtx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => {
      setTimeout(() => playPluck(fr, 0.35, 0.065), i * 65);
    });
  }

  function playCampfireCrackle(dist = 2, pan = 0) {
    if (!audioOn || !audioCtx || dist >= 9.5) return;
    try {
      const now = audioCtx.currentTime;
      const dur = 0.028 + Math.random() * 0.020;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1750 + Math.random() * 750;
      bp.Q.value = 0.85;
      const att = Math.pow(Math.max(0, 1 - dist / 9.5), 1.35);
      const vol = 0.044 * Math.max(0.08, att);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      src.connect(bp); bp.connect(g); g.connect(createPanOut(pan, 'ambience'));
      src.start(now);
    } catch (e) {}
  }

  function playVesperTalk(pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'sfx');
      const dur = 0.24;
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200, now);
        bp.frequency.exponentialRampToValueAtTime(3600, now + dur);
        bp.Q.value = 1.8;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.048, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + dur + 0.02);
      }
      playFrontierWhistle(440.0, 0.26, 0.032, 392.0, 'sfx', pan);
      setTimeout(() => playFrontierWhistle(587.33, 0.34, 0.030, 523.25, 'sfx', pan), 110);
    } catch (e) {}
  }

  function playWaterSignCue(kind = 'prism', dist = 4.0, pan = 0) {
    if (!audioOn || !audioCtx || dist > 11.0) return;
    const nowS = audioCtx.currentTime;
    if (nowS - lastWaterSignCueAt < 2.2) return;
    lastWaterSignCueAt = nowS;
    const att = Math.max(0.15, Math.min(1.0, 1 - dist / 11.0));
    try {
      if (kind === 'bottomBubbles') {
        const out = createPanOut(pan, 'ambience');
        [0, 0.085].forEach((off, i) => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = 'sine';
          const f0 = i === 0 ? 290 : 380;
          osc.frequency.setValueAtTime(f0, nowS + off);
          osc.frequency.exponentialRampToValueAtTime(f0 * 1.48, nowS + off + 0.065);
          g.gain.setValueAtTime(0.026 * att, nowS + off);
          g.gain.exponentialRampToValueAtTime(0.0005, nowS + off + 0.075);
          osc.connect(g); g.connect(out);
          osc.start(nowS + off); osc.stop(nowS + off + 0.08);
        });
      } else if (kind === 'amber') {
        playStarBell(987.77, 0.75, 0.015 * att, pan, 'ambience');
      } else if (kind === 'wake') {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, nowS);
        osc.frequency.exponentialRampToValueAtTime(64, nowS + 0.28);
        g.gain.setValueAtTime(0.032 * att, nowS);
        g.gain.exponentialRampToValueAtTime(0.0005, nowS + 0.30);
        osc.connect(g); g.connect(createPanOut(pan, 'ambience'));
        osc.start(nowS); osc.stop(nowS + 0.32);
      } else {
        const pool = [0, 1, 2];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (!playSample(`ether_crystal_${pick + 1}`, { vol: 0.028 * att, rate: 1.25, pan, bus: 'ambience' })) {
          playStarBell(1318.51, 0.65, 0.014 * att, pan, 'ambience');
        }
      }
    } catch (e) {}
  }

  function playNibblePlop() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const jitter = 0.93 + Math.random() * 0.14;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(310 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(210 * jitter, now + 0.07);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g); g.connect(getBus('sfx'));
      osc.start(now); osc.stop(now + 0.08);
    } catch (e) {}
  }

  function playFakeBiteTug() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const jitter = 0.92 + Math.random() * 0.16;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(250 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(135 * jitter, now + 0.13);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g); g.connect(out);
      osc.start(now); osc.stop(now + 0.145);

      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(750 * jitter, now);
        bp.frequency.exponentialRampToValueAtTime(260, now + 0.14);
        bp.Q.value = 1.6;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.08, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        src.connect(bp); bp.connect(ng); ng.connect(out);
        src.start(now); src.stop(now + 0.15);
      }
    } catch (e) {}
  }

  let lastWakeWashAt = 0;
  let lastFishDartAt = 0;

  function playWaterWakeWash(pan = 0, intensity = 0.6, woodKnock = false) {
    if (!audioOn || !audioCtx) return;
    try {
      const nowMs = performance.now();
      if (nowMs - lastWakeWashAt < 260) return;
      lastWakeWashAt = nowMs;
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'sfx');
      const amp = Math.max(0.15, Math.min(1.0, intensity || 0.6));
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(620 + amp * 340, now);
        bp.frequency.exponentialRampToValueAtTime(240, now + 0.24);
        bp.Q.value = 1.4;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.048 * amp, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + 0.26);
      }
      if (woodKnock) {
        const osc = audioCtx.createOscillator();
        const og = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165 + Math.random() * 35, now);
        osc.frequency.exponentialRampToValueAtTime(92, now + 0.065);
        og.gain.setValueAtTime(0.042 * amp, now);
        og.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        osc.connect(og); og.connect(out);
        osc.start(now); osc.stop(now + 0.075);
      }
    } catch (e) {}
  }

  function playFishWaterDart(pan = 0, heavy = false) {
    if (!audioOn || !audioCtx) return;
    try {
      const nowMs = performance.now();
      if (nowMs - lastFishDartAt < 220) return;
      lastFishDartAt = nowMs;
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'sfx');
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(heavy ? 720 : 1250, now);
        bp.frequency.exponentialRampToValueAtTime(heavy ? 220 : 420, now + 0.16);
        bp.Q.value = 1.9;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(heavy ? 0.068 : 0.045, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + 0.18);
      }
    } catch (e) {}
  }

  function playStrikeAlert(isHard = false) {
    if (!audioOn || !audioCtx) return;
    try {
      playSplash(false);
      playPluck(isHard ? 659.25 : 587.33, 0.22, 0.085);
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      [880.0, 1174.66].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const st = now + idx * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.075, st + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        osc.connect(g); g.connect(out);
        osc.start(st); osc.stop(st + 0.15);
      });
    } catch (e) {}
  }

  function playFishEscape() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.24);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g); g.connect(out);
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
      src.connect(bp); bp.connect(ng); ng.connect(out);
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
        src.connect(bp); bp.connect(ng); ng.connect(getBus('sfx'));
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
      osc.connect(lp); sub.connect(lp); lp.connect(g); g.connect(getBus('music'));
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
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(getBus('music'));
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
      bp.connect(g); g.connect(getBus('music'));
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
      const out = getBus('music');
      if (type === 'K') {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.1);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 0.115);
      } else if (type === 'S') {
        const nb = getNoiseBuf();
        if (nb) {
          const src = audioCtx.createBufferSource(); src.buffer = nb;
          const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
          const g = audioCtx.createGain();
          g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          src.connect(bp); bp.connect(g); g.connect(out);
          src.start(now); src.stop(now + 0.095);
        }
        const osc = audioCtx.createOscillator();
        const og = audioCtx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);
        og.gain.setValueAtTime(0.055, now); og.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(og); og.connect(out);
        osc.start(now); osc.stop(now + 0.055);
      } else if (type === 'H') {
        const nb = getNoiseBuf();
        if (!nb) return;
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6800;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.032, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        src.connect(hp); hp.connect(g); g.connect(out);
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
      tickBattleStep();
      battleTimer = setInterval(tickBattleStep, isLegendary ? 72 : (isBoss ? 78 : 84));
    } else {
      battleMusicOn = false;
      battleIsBoss = false;
      battleIsLegendary = false;
      battleTension = 0;
      if (battleTimer) { clearInterval(battleTimer); battleTimer = null; }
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
      playPluck(293.66, 0.85, 0.055, 'music');
      playPluck(440.00, 0.85, 0.055, 'music');
      playPluck(587.33, 0.85, 0.06, 'music');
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
        setTimeout(() => playStarBell(fr, dur, vol, 0, 'sfx'), ms);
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
      const out = getBus('sfx');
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
        src.connect(f); f.connect(g); g.connect(out);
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
      osc.connect(gWood); gWood.connect(out);
      osc.start(now); osc.stop(now + 0.13);
    } catch (e) {}
  }

  let lastBoatCreakMs = 0;
  let lastBoatRigTapMs = 0;
  let lastBoatHullLapMs = 0;

  function playBoatWoodCreak(intensity = 0.5, pan = 0, pitchMul = 1.0, volMul = 1.0) {
    if (!audioOn || !audioCtx) return;
    const nowMs = performance.now();
    if (nowMs - lastBoatCreakMs < 1600) return;
    lastBoatCreakMs = nowMs;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut ? createPanOut(pan, 'sfx') : getBus('sfx');
      const k = Math.max(0.15, Math.min(1.0, intensity));
      const pMul = Math.max(0.5, Math.min(2.0, pitchMul));
      const vMul = Math.max(0.0, Math.min(2.0, volMul));
      const dur = 0.26 + Math.random() * 0.16;
      const osc = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const bp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      const baseF = (118 + Math.random() * 28) * pMul;
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.linearRampToValueAtTime(baseF * 1.38, now + dur * 0.45);
      osc.frequency.linearRampToValueAtTime(baseF * 0.88, now + dur);
      osc2.frequency.setValueAtTime(baseF * 2.02, now);
      osc2.frequency.linearRampToValueAtTime(baseF * 2.52, now + dur * 0.5);
      osc2.frequency.linearRampToValueAtTime(baseF * 1.65, now + dur);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((280 + Math.random() * 80) * pMul, now);
      bp.frequency.linearRampToValueAtTime(420 * pMul, now + dur * 0.5);
      bp.Q.value = 3.8;
      const peak = (0.012 + k * 0.018) * vMul;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), now + dur * 0.18);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, peak * 0.65), now + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(bp); osc2.connect(bp); bp.connect(g); g.connect(out);
      osc.start(now); osc2.start(now);
      osc.stop(now + dur + 0.02); osc2.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function playBoatRiggingTap(intensity = 0.4, pan = 0, pitchMul = 1.0, volMul = 1.0) {
    if (!audioOn || !audioCtx) return;
    const nowMs = performance.now();
    if (nowMs - lastBoatRigTapMs < 1400) return;
    lastBoatRigTapMs = nowMs;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut ? createPanOut(pan, 'sfx') : getBus('sfx');
      const k = Math.max(0.15, Math.min(1.0, intensity));
      const pMul = Math.max(0.5, Math.min(2.2, pitchMul));
      const vMul = Math.max(0.0, Math.min(2.0, volMul));
      const hits = [
        [(540 + Math.random() * 90) * pMul, 0.0, 0.065, (0.009 + k * 0.012) * vMul],
        [(1060 + Math.random() * 140) * pMul, 0.075 + Math.random() * 0.03, 0.085, (0.006 + k * 0.009) * vMul]
      ];
      hits.forEach(([fr, delay, dur, vol]) => {
        if (vol <= 0.0002) return;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fr, now + delay);
        osc.frequency.exponentialRampToValueAtTime(fr * 0.72, now + delay + dur);
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g); g.connect(out);
        osc.start(now + delay); osc.stop(now + delay + dur + 0.02);
      });
    } catch (e) {}
  }

  function playBoatHullLap(speedNorm = 0.3, pan = 0, pitchMul = 1.0, volMul = 1.0) {
    if (!audioOn || !audioCtx) return;
    const nowMs = performance.now();
    if (nowMs - lastBoatHullLapMs < 480) return;
    lastBoatHullLapMs = nowMs;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut ? createPanOut(pan, 'sfx') : getBus('sfx');
      const nb = getNoiseBuf();
      if (!nb) return;
      const k = Math.max(0.0, Math.min(1.2, speedNorm));
      const pMul = Math.max(0.5, Math.min(2.0, pitchMul));
      const vMul = Math.max(0.0, Math.min(2.0, volMul));
      const dur = 0.24 + k * 0.16 + Math.random() * 0.08;
      const src = audioCtx.createBufferSource();
      src.buffer = nb;
      const f = audioCtx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime((300 + k * 90) * pMul, now);
      f.frequency.linearRampToValueAtTime((520 + k * 160) * pMul, now + dur * 0.42);
      f.frequency.exponentialRampToValueAtTime(200 * pMul, now + dur);
      f.Q.value = 1.6;
      const g = audioCtx.createGain();
      const peak = (0.013 + k * 0.022) * vMul;
      if (peak <= 0.0002) return;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + dur * 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(f); f.connect(g); g.connect(out);
      src.start(now); src.stop(now + dur + 0.03);
    } catch (e) {}
  }

  let boatEngineNodes = null;
  let lastBoatAccelMs = 0;
  let lastTurbineTransMs = 0;

  function stopBoatEngineLoop() {
    if (!boatEngineNodes) return;
    const nodes = boatEngineNodes;
    boatEngineNodes = null;
    try {
      if (audioCtx) {
        const now = audioCtx.currentTime;
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setTargetAtTime(0.0, now, 0.045);
      }
      setTimeout(() => {
        (nodes.sources || []).forEach((s) => { try { s.stop(); } catch (e) {} });
        (nodes.disconnectables || []).forEach((d) => { try { if (d) d.disconnect(); } catch (e) {} });
      }, 210);
    } catch (e) {}
  }

  function setBoatEngineLoop(params = {}) {
    const active = Boolean(params.active);
    if (!active || !audioOn || !audioCtx) {
      if (boatEngineNodes) stopBoatEngineLoop();
      return;
    }
    try {
      const now = audioCtx.currentTime;
      const dual = Boolean(params.dualEngine);
      if (boatEngineNodes && boatEngineNodes.dual !== dual) {
        stopBoatEngineLoop();
      }
      if (!boatEngineNodes) {
        const bus = getBus('ambience') || getBus('sfx');
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.0, now);
        gain.connect(bus);

        const mkStereo = () => (typeof audioCtx.createStereoPanner === 'function' ? audioCtx.createStereoPanner() : null);

        // Port motor sub-chain (soft mechanical sawtooth + metallic rotor triangle)
        const oscPortMech = audioCtx.createOscillator();
        const oscPortWhirr = audioCtx.createOscillator();
        const lpPort = audioCtx.createBiquadFilter();
        const panPort = mkStereo();
        oscPortMech.type = 'sawtooth';
        oscPortWhirr.type = 'triangle';
        oscPortMech.frequency.setValueAtTime(58, now);
        oscPortWhirr.frequency.setValueAtTime(116, now);
        lpPort.type = 'lowpass';
        lpPort.frequency.setValueAtTime(260, now);
        lpPort.Q.value = 2.2;
        oscPortMech.connect(lpPort);
        oscPortWhirr.connect(lpPort);
        if (panPort) { lpPort.connect(panPort); panPort.connect(gain); }
        else { lpPort.connect(gain); }

        // Starboard motor sub-chain (slightly differentiated frequency & stereo side)
        const oscStbdMech = audioCtx.createOscillator();
        const oscStbdWhirr = audioCtx.createOscillator();
        const lpStbd = audioCtx.createBiquadFilter();
        const panStbd = mkStereo();
        oscStbdMech.type = 'sawtooth';
        oscStbdWhirr.type = 'triangle';
        oscStbdMech.frequency.setValueAtTime(61, now);
        oscStbdWhirr.frequency.setValueAtTime(122, now);
        lpStbd.type = 'lowpass';
        lpStbd.frequency.setValueAtTime(275, now);
        lpStbd.Q.value = 2.2;
        oscStbdMech.connect(lpStbd);
        oscStbdWhirr.connect(lpStbd);
        if (panStbd) { lpStbd.connect(panStbd); panStbd.connect(gain); }
        else { lpStbd.connect(gain); }

        // Deep hull vibration thrum (subtle sub-octave)
        const oscSub = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        oscSub.type = 'sine';
        oscSub.frequency.setValueAtTime(38, now);
        subGain.gain.setValueAtTime(0.45, now);
        oscSub.connect(subGain);
        subGain.connect(gain);

        // Churned water flow loop
        let noiseSrc = null;
        let noiseFilter = null;
        let noiseGain = null;
        let noisePan = null;
        const nBuf = createAmbFallbackBuffer ? createAmbFallbackBuffer('whirlpool') : getNoiseBuf();
        if (nBuf) {
          noiseSrc = audioCtx.createBufferSource();
          noiseSrc.buffer = nBuf;
          noiseSrc.loop = true;
          noiseFilter = audioCtx.createBiquadFilter();
          noiseFilter.type = 'bandpass';
          noiseFilter.frequency.setValueAtTime(420, now);
          noiseFilter.Q.value = 0.85;
          noiseGain = audioCtx.createGain();
          noiseGain.gain.setValueAtTime(0.16, now);
          noisePan = mkStereo();
          noiseSrc.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          if (noisePan) { noiseGain.connect(noisePan); noisePan.connect(gain); }
          else { noiseGain.connect(gain); }
          noiseSrc.start(now);
        }

        oscPortMech.start(now);
        oscPortWhirr.start(now);
        oscStbdMech.start(now);
        oscStbdWhirr.start(now);
        oscSub.start(now);

        boatEngineNodes = {
          dual,
          oscPortMech,
          oscPortWhirr,
          lpPort,
          panPort,
          oscStbdMech,
          oscStbdWhirr,
          lpStbd,
          panStbd,
          oscSub,
          subGain,
          noiseSrc,
          noiseFilter,
          noiseGain,
          noisePan,
          gain,
          sources: [oscPortMech, oscPortWhirr, oscStbdMech, oscStbdWhirr, oscSub, noiseSrc].filter(Boolean),
          disconnectables: [lpPort, panPort, lpStbd, panStbd, subGain, noiseFilter, noiseGain, noisePan, gain].filter(Boolean)
        };
      }

      const intensity = Math.max(0, Math.min(1.4, Number(params.intensity ?? 0)));
      const speedNorm = Math.max(0, Math.min(1.4, Number(params.speedNorm ?? intensity)));
      const baseFreq = Math.max(32, Number(params.baseFreq ?? 58));
      const maxFreq = Math.max(baseFreq + 10, Number(params.maxFreq ?? 172));
      const gainScale = Math.max(0, Math.min(0.12, Number(params.gainScale ?? 0.028)));
      const atten = Math.max(0, Math.min(1, Number(params.attenuation ?? 1)));
      const pan = Math.max(-0.85, Math.min(0.85, Number(params.pan ?? 0)));
      const detune = dual ? Math.max(0.01, Math.min(0.08, Number(params.dualDetune ?? 0.028))) : 0.008;
      const spread = dual ? Math.max(0.05, Math.min(0.35, Number(params.dualStereoSpread ?? 0.20))) : 0.0;

      const fTarget = baseFreq + (maxFreq - baseFreq) * Math.min(1.2, intensity * 0.65 + speedNorm * 0.35);
      const cutBase = 210 + intensity * 520 + speedNorm * 340;
      boatEngineNodes.oscPortMech.frequency.setTargetAtTime(fTarget * (1 - detune), now, 0.08);
      boatEngineNodes.oscPortWhirr.frequency.setTargetAtTime(fTarget * 1.96 * (1 - detune), now, 0.08);
      boatEngineNodes.lpPort.frequency.setTargetAtTime(cutBase * 0.96, now, 0.09);

      boatEngineNodes.oscStbdMech.frequency.setTargetAtTime(fTarget * (1 + detune), now, 0.08);
      boatEngineNodes.oscStbdWhirr.frequency.setTargetAtTime(fTarget * 2.02 * (1 + detune), now, 0.08);
      boatEngineNodes.lpStbd.frequency.setTargetAtTime(cutBase * 1.04, now, 0.09);

      boatEngineNodes.oscSub.frequency.setTargetAtTime(fTarget * 0.52, now, 0.09);

      if (boatEngineNodes.panPort) {
        boatEngineNodes.panPort.pan.setTargetAtTime(Math.max(-0.92, Math.min(0.92, pan - spread)), now, 0.08);
      }
      if (boatEngineNodes.panStbd) {
        boatEngineNodes.panStbd.pan.setTargetAtTime(Math.max(-0.92, Math.min(0.92, pan + spread)), now, 0.08);
      }
      if (boatEngineNodes.noiseGain && boatEngineNodes.noiseFilter) {
        boatEngineNodes.noiseFilter.frequency.setTargetAtTime(340 + speedNorm * 680, now, 0.10);
        boatEngineNodes.noiseGain.gain.setTargetAtTime(0.12 + speedNorm * 0.32, now, 0.10);
      }
      if (boatEngineNodes.noisePan) {
        boatEngineNodes.noisePan.pan.setTargetAtTime(pan, now, 0.08);
      }
      boatEngineNodes.gain.gain.setTargetAtTime(gainScale * atten, now, 0.09);
    } catch (e) {}
  }

  function playTurbineTransition(phase = 'start', intensity = 0.7, pan = 0) {
    if (!audioOn || !audioCtx) return;
    const nowMs = performance.now();
    if (nowMs - lastTurbineTransMs < 420) return;
    lastTurbineTransMs = nowMs;
    const k = Math.max(0.3, Math.min(1.2, Number(intensity || 0.7)));
    if (phase === 'start' || phase === 'boost') {
      playTurbineRev(phase === 'boost' ? 0.82 * k : 0.62 * k);
      return;
    }
    // Gentle coast-down turbine shutdown sound (differential twin rotors winding down + water settle)
    try {
      const now = audioCtx.currentTime;
      [-0.20, 0.20].forEach((offsetPan, idx) => {
        const pOut = createPanOut(Math.max(-0.9, Math.min(0.9, pan + offsetPan)), 'sfx');
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        const det = idx === 0 ? 0.974 : 1.028;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(148 * det, now);
        osc.frequency.exponentialRampToValueAtTime(42 * det, now + 0.68);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(640, now);
        lp.frequency.exponentialRampToValueAtTime(150, now + 0.68);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.022 * k, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        osc.connect(lp); lp.connect(g); g.connect(pOut);
        osc.start(now); osc.stop(now + 0.76);
      });
    } catch (e) {}
  }

  function playBoatAccelBurst(intensity = 0.7, isDecel = false, pan = 0) {
    if (!audioOn || !audioCtx) return;
    const nowMs = performance.now();
    if (nowMs - lastBoatAccelMs < 950) return;
    lastBoatAccelMs = nowMs;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut ? createPanOut(pan, 'sfx') : getBus('sfx');
      const k = Math.max(0.2, Math.min(1.2, intensity));
      const dur = isDecel ? 0.32 : 0.42;
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource();
        src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isDecel ? 860 : 340, now);
        bp.frequency.exponentialRampToValueAtTime(isDecel ? 260 : (920 + k * 340), now + dur);
        bp.Q.value = 2.1;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.016 * k, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + dur + 0.02);
      }
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isDecel ? 185 : 82, now);
      osc.frequency.exponentialRampToValueAtTime(isDecel ? 74 : (195 + k * 65), now + dur);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(0.014 * k, now + 0.06);
      og.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(og); og.connect(out);
      osc.start(now); osc.stop(now + dur + 0.02);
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
      lpf.connect(getBus('sfx'));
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
      lpf.connect(getBus('sfx'));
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
      const out = getBus('sfx');
      // Crisp ancient bronze lever click + latch detent
      const clickOsc = audioCtx.createOscillator();
      const clickG = audioCtx.createGain();
      clickOsc.type = 'square';
      clickOsc.frequency.setValueAtTime(1420, now);
      clickOsc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
      clickG.gain.setValueAtTime(0.08, now);
      clickG.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      clickOsc.connect(clickG); clickG.connect(out);
      clickOsc.start(now); clickOsc.stop(now + 0.06);

      // Deep metallic lever clunk & shaft engagement
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(132, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.34);
      g.gain.setValueAtTime(0.17, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g); g.connect(out);
      osc.start(now + 0.03); osc.stop(now + 0.38);

      // Heavy iron pawl lock at end of lever travel
      const lockOsc = audioCtx.createOscillator();
      const lockG = audioCtx.createGain();
      lockOsc.type = 'sawtooth';
      const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
      lockOsc.frequency.setValueAtTime(88, now + 0.42);
      lockOsc.frequency.exponentialRampToValueAtTime(48, now + 0.62);
      lockG.gain.setValueAtTime(0.11, now + 0.42);
      lockG.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      lockOsc.connect(lp); lp.connect(lockG); lockG.connect(out);
      lockOsc.start(now + 0.42); lockOsc.stop(now + 0.66);

      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.12, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        src.connect(bp); bp.connect(ng); ng.connect(out);
        src.start(now); src.stop(now + 0.24);
      }
      playMechanismGears(0.7);
    } catch (e) {}
  }

  function playMechanismGears(intensity = 0.75) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastGolemGear < 0.24) return;
    lastGolemGear = now;
    try {
      const out = getBus('sfx');
      const toothCnt = 3;
      for (let i = 0; i < toothCnt; i++) {
        const t0 = now + i * 0.075;
        const o = audioCtx.createOscillator();
        const bp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(220 + i * 18 + Math.random() * 24, t0);
        o.frequency.exponentialRampToValueAtTime(92, t0 + 0.055);
        bp.type = 'bandpass'; bp.frequency.value = 540; bp.Q.value = 2.4;
        g.gain.setValueAtTime(0.085 * intensity, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
        o.connect(bp); bp.connect(g); g.connect(out);
        o.start(t0); o.stop(t0 + 0.065);
      }
      const hum = audioCtx.createOscillator();
      const hg = audioCtx.createGain();
      hum.type = 'sawtooth';
      const hlp = audioCtx.createBiquadFilter(); hlp.type = 'lowpass'; hlp.frequency.value = 210;
      hum.frequency.setValueAtTime(64, now);
      hum.frequency.linearRampToValueAtTime(58, now + 0.24);
      hg.gain.setValueAtTime(0.06 * intensity, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      hum.connect(hlp); hlp.connect(hg); hg.connect(out);
      hum.start(now); hum.stop(now + 0.26);
    } catch (e) {}
  }

  function playAncientEnergyPulse(stage = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const notes = [329.63, 392.0, 493.88, 659.25];
      const baseHz = notes[Math.max(0, Math.min(notes.length - 1, stage | 0))];
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o1.type = 'sine';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(baseHz, now);
      o1.frequency.exponentialRampToValueAtTime(baseHz * 1.02, now + 0.42);
      o2.frequency.setValueAtTime(baseHz * 0.5, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.095, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      o1.connect(g); o2.connect(g); g.connect(out);
      o1.start(now); o2.start(now);
      o1.stop(now + 0.54); o2.stop(now + 0.54);

      // Subtle crystalline arc crackle along conduit
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + stage * 350; bp.Q.value = 3.0;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.05, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        src.connect(bp); bp.connect(ng); ng.connect(out);
        src.start(now); src.stop(now + 0.17);
      }
    } catch (e) {}
  }

  function playGolemWaterSurge(intensity = 0.85) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastGolemSurge < 0.34) return;
    lastGolemSurge = now;
    try {
      const out = getBus('sfx');
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.setValueAtTime(280, now);
        bp.frequency.exponentialRampToValueAtTime(620, now + 0.16);
        bp.frequency.exponentialRampToValueAtTime(210, now + 0.52);
        bp.Q.value = 0.9;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.16 * intensity, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + 0.56);
      }
      const sub = audioCtx.createOscillator();
      const sg = audioCtx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(76, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.42);
      sg.gain.setValueAtTime(0.11 * intensity, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      sub.connect(sg); sg.connect(out);
      sub.start(now); sub.stop(now + 0.45);
    } catch (e) {}
  }

  function playStoneRumble(intensity = 0.7) {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastRumble < 0.26) return;
    lastRumble = now;
    try {
      const out = getBus('sfx');
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(52 + Math.random() * 14, now);
      osc.frequency.linearRampToValueAtTime(42, now + 0.28);
      g.gain.setValueAtTime(0.09 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
      osc.connect(g); g.connect(out);
      osc.start(now); osc.stop(now + 0.3);

      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.12 * intensity, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        src.connect(lp); lp.connect(ng); ng.connect(out);
        src.start(now); src.stop(now + 0.23);
      }
    } catch (e) {}
  }

  function playGolemAwaken() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      // Heavy hydraulic shoulder lock thud
      const thud = audioCtx.createOscillator();
      const thudG = audioCtx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(98, now);
      thud.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      thudG.gain.setValueAtTime(0.18, now);
      thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      thud.connect(thudG); thudG.connect(out);
      thud.start(now); thud.stop(now + 0.50);

      // Majestic Filgaian brass/horn resonance
      [73.42, 110.0, 146.83, 174.61, 220.0].forEach((fr, idx) => {
        const osc = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = idx <= 1 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(fr, now);
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(460 + idx * 190, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.26);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(now); osc.stop(now + 2.4);
      });
      setTimeout(() => playPluck(440.0, 1.4, 0.065), 160);
      setTimeout(() => playPluck(587.33, 1.6, 0.06), 340);
      setTimeout(() => playPluck(880.0, 1.3, 0.045), 520);
    } catch (e) {}
  }

  function playBirdWarn() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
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
        osc.connect(bp); bp.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.13);
      });
    } catch (e) {}
  }

  function playBirdScared() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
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
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(t0);
      });
      const osc = audioCtx.createOscillator();
      const g2 = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(1340, now + 0.14);
      g2.gain.setValueAtTime(0.06, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g2); g2.connect(out);
      osc.start(now); osc.stop(now + 0.16);
    } catch (e) {}
  }

  function playBirdSteal() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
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
        osc.connect(bp); bp.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.125);
      });
      const sw = audioCtx.createOscillator();
      const gs = audioCtx.createGain();
      sw.type = 'sine';
      sw.frequency.setValueAtTime(1180, now + 0.42);
      sw.frequency.exponentialRampToValueAtTime(440, now + 0.68);
      gs.gain.setValueAtTime(0.07, now + 0.42);
      gs.gain.exponentialRampToValueAtTime(0.001, now + 0.70);
      sw.connect(gs); gs.connect(out);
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
      lp.connect(g); g.connect(getBus('music'));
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
      lp.connect(g); g.connect(getBus('music'));
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.04); o2.stop(now + dur + 0.04);
    } catch (e) {}
  }

  function playFrontierWhistle(freq, dur = 0.85, vol = 0.028, glideFrom = null, busKind = 'music', pan = 0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, busKind);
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
      osc.connect(g); g.connect(out);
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
        nSrc.connect(bp); bp.connect(ng); ng.connect(out);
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
      lp.connect(master); master.connect(getBus('music'));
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

  function playStarBell(freq, dur = 1.6, vol = 0.016, pan = 0, busKind = 'music') {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, busKind);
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
      o1.connect(g1); g1.connect(out);
      o2.connect(g2); g2.connect(out);
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.04); o2.stop(now + dur + 0.04);
    } catch (e) {}
  }

  function playGrottoCelesta(freq, dur = 1.4, vol = 0.018, pan = 0) {
    if (!audioOn || !audioCtx || !freq) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'music');
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const g1 = audioCtx.createGain();
      const g2 = audioCtx.createGain();
      o1.type = 'sine'; o1.frequency.setValueAtTime(freq, now);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2.0, now);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(vol, now + 0.015);
      g1.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(vol * 0.22, now + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0003, now + dur * 0.55);
      o1.connect(g1); g1.connect(out);
      o2.connect(g2); g2.connect(out);
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.05); o2.stop(now + dur + 0.05);
    } catch (e) {}
  }

  function playGrottoLead(freq, dur = 1.15, vol = 0.022, pan = 0.05) {
    if (!audioOn || !audioCtx || !freq) return;
    try {
      const now = audioCtx.currentTime;
      const out = createPanOut(pan, 'music');
      // Primary airy flute-glass tone + faint cavern echo repeat
      [0, 0.26].forEach((delay, idx) => {
        const osc = audioCtx.createOscillator();
        const vib = audioCtx.createOscillator();
        const vibG = audioCtx.createGain();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + delay);
        vib.type = 'sine';
        vib.frequency.setValueAtTime(4.8, now + delay);
        vibG.gain.setValueAtTime(freq * 0.0045, now + delay);
        vib.connect(vibG); vibG.connect(osc.frequency);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(idx === 0 ? 1350 : 920, now + delay);
        const amp = idx === 0 ? vol : vol * 0.34;
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(amp, now + delay + 0.09);
        g.gain.exponentialRampToValueAtTime(0.0004, now + delay + dur);
        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(now + delay); vib.start(now + delay);
        osc.stop(now + delay + dur + 0.06); vib.stop(now + delay + dur + 0.06);
      });
    } catch (e) {}
  }

  function playGrottoTick(freq = 1318.5, vol = 0.009, pan = -0.35) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.14);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0003, now + 0.22);
      osc.connect(g); g.connect(createPanOut(pan, 'music'));
      osc.start(now); osc.stop(now + 0.25);
    } catch (e) {}
  }

  function playWesternSnare(kind = 'brush', vol = 0.018) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('music');
      ensureNoiseBuffer();
      if (noiseBuffer) {
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = audioCtx.createBiquadFilter();
        bp.type = kind === 'shaker' ? 'highpass' : 'bandpass';
        bp.frequency.value = kind === 'rim' ? 2400 : (kind === 'shaker' ? 5400 : 1650);
        bp.Q.value = kind === 'rim' ? 1.4 : 0.9;
        const g = audioCtx.createGain();
        const dur = kind === 'rim' ? 0.085 : (kind === 'shaker' ? 0.045 : 0.065);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0003, now + dur);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now, Math.random() * 0.5, dur + 0.02);
      }
      if (kind === 'rim') {
        const thump = audioCtx.createOscillator();
        const tg = audioCtx.createGain();
        thump.type = 'triangle';
        thump.frequency.setValueAtTime(195, now);
        thump.frequency.exponentialRampToValueAtTime(92, now + 0.055);
        tg.gain.setValueAtTime(vol * 0.85, now);
        tg.gain.exponentialRampToValueAtTime(0.0004, now + 0.06);
        thump.connect(tg); tg.connect(out);
        thump.start(now); thump.stop(now + 0.065);
      }
    } catch (e) {}
  }

  function playFrontierStrings(freqs, dur = 1.95, vol = 0.014) {
    if (!audioOn || !audioCtx || !Array.isArray(freqs)) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('music');
      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1150, now);
      lp.frequency.linearRampToValueAtTime(1750, now + dur * 0.45);
      lp.frequency.linearRampToValueAtTime(1050, now + dur);
      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(vol, now + 0.24);
      master.gain.setValueAtTime(vol * 0.86, Math.max(now + 0.28, now + dur - 0.35));
      master.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      lp.connect(master);
      master.connect(out);

      freqs.forEach(f => {
        [-4.5, 4.5].forEach(det => {
          const osc = audioCtx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now);
          osc.detune.setValueAtTime(det, now);
          osc.connect(lp);
          osc.start(now);
          osc.stop(now + dur + 0.04);
        });
      });
    } catch (e) {}
  }

  function startGuitarLoop(phaseOrNightGetter, biomeGetter) {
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

    // Celestial Grotto Theme — "Ecos do Observatório Cristalino" (F#m9 -> Dmaj7 -> Em9 -> C#m7)
    const grottoChords = [
      { bass: 92.50, pad: [185.00, 220.00, 277.18, 329.63], arp: [369.99, 440.00, 554.37, 659.25] },
      { bass: 73.42, pad: [146.83, 185.00, 220.00, 277.18], arp: [293.66, 369.99, 440.00, 554.37] },
      { bass: 82.41, pad: [164.81, 196.00, 246.94, 293.66], arp: [329.63, 392.00, 493.88, 587.33] },
      { bass: 69.30, pad: [138.59, 164.81, 207.65, 246.94], arp: [277.18, 329.63, 415.30, 493.88] }
    ];
    const grottoArpPat = [0, 2, 3, 1, 2, 3, 0, 2];
    const grottoMelody = {
      0: [739.99, 1.35],   // F#5
      4: [659.25, 0.95],   // E5
      6: [554.37, 1.10],   // C#5
      8: [587.33, 1.40],   // D5
      12: [659.25, 0.90],  // E5
      14: [739.99, 1.05],  // F#5
      16: [783.99, 1.35],  // G5
      20: [659.25, 1.00],  // E5
      22: [587.33, 0.95],  // D5
      24: [554.37, 1.50],  // C#5
      28: [493.88, 1.25]   // B4
    };

    // Map 1.0 Canyon Theme — "Horizonte de Filgaia" (estilo Wild Arms 2 Field ~ Roaming: galope western em Dm + assobio + cordas PS1)
    const canyonRoamingChords = [
      // Section A (bars 0..3): Dm -> Bb -> C -> A7
      { bass: 73.42, fifth: 110.00, arp: [146.83, 220.00, 293.66, 349.23], pad: [293.66, 349.23, 440.00] },
      { bass: 58.27, fifth: 87.31,  arp: [116.54, 174.61, 233.08, 293.66], pad: [233.08, 293.66, 349.23] },
      { bass: 65.41, fifth: 98.00,  arp: [130.81, 196.00, 261.63, 329.63], pad: [261.63, 329.63, 392.00] },
      { bass: 55.00, fifth: 82.41,  arp: [110.00, 164.81, 220.00, 277.18], pad: [220.00, 277.18, 329.63] },
      // Section B (bars 4..7): Gm -> Dm -> Bb -> A7
      { bass: 98.00, fifth: 73.42,  arp: [146.83, 196.00, 233.08, 293.66], pad: [196.00, 233.08, 293.66] },
      { bass: 73.42, fifth: 110.00, arp: [146.83, 220.00, 293.66, 349.23], pad: [293.66, 349.23, 440.00] },
      { bass: 58.27, fifth: 87.31,  arp: [116.54, 174.61, 233.08, 293.66], pad: [233.08, 293.66, 349.23] },
      { bass: 55.00, fifth: 82.41,  arp: [110.00, 164.81, 220.00, 277.18], pad: [220.00, 277.18, 329.63] }
    ];
    const canyonArpPat = [0, 2, 1, 3, 2, 1, 3, 2];
    const canyonWhistle = {
      // Section A (steps 0..31)
      0:  [587.33, 0.70, 523.25], // D5
      3:  [659.25, 0.45, null],   // E5
      4:  [698.46, 0.85, 659.25], // F5
      8:  [880.00, 0.75, 783.99], // A5
      11: [783.99, 0.45, null],   // G5
      12: [698.46, 0.85, null],   // F5
      16: [659.25, 0.70, 587.33], // E5
      19: [587.33, 0.45, null],   // D5
      20: [523.25, 0.85, null],   // C5
      24: [554.37, 0.90, 587.33], // C#5
      28: [440.00, 0.85, 554.37], // A4
      // Section B (steps 32..63)
      32: [783.99, 0.75, 698.46], // G5
      35: [880.00, 0.50, null],   // A5
      36: [932.33, 0.95, 880.00], // Bb5
      40: [880.00, 0.75, null],   // A5
      43: [783.99, 0.45, null],   // G5
      44: [698.46, 0.85, null],   // F5
      48: [659.25, 0.65, 587.33], // E5
      50: [698.46, 0.48, null],   // F5
      52: [659.25, 0.75, null],   // E5
      56: [587.33, 0.75, 659.25], // D5
      60: [554.37, 1.05, 587.33]  // C#5 -> resolves to D5
    };

    let cStep = 0;
    setInterval(() => {
      if (!audioOn || !audioCtx || audioCtx.state !== 'running' || battleMusicOn || titleMusicOn || octopusBossMusicOn) return;
      const raw = phaseOrNightGetter ? phaseOrNightGetter() : 'DAY';
      const phase = typeof raw === 'boolean' ? (raw ? 'NIGHT' : 'DAY') : (raw || 'DAY');
      const biome = biomeGetter ? biomeGetter() : 'canyon';
      if (biome !== 'canyon' || phase === 'NIGHT') return;

      const s64 = cStep % 64;
      const bar = Math.floor(s64 / 8);
      const sub = s64 % 8;
      const ch = canyonRoamingChords[bar];
      const isDusk = phase === 'DUSK';
      const isDawn = phase === 'DAWN';
      const dyn = isDusk ? 0.86 : (isDawn ? 0.94 : 1.0);

      // Driving western guitar gallop
      const gNote = ch.arp[canyonArpPat[sub]];
      const gBright = sub === 0 ? 1.24 : (sub === 4 ? 1.12 : 0.90);
      playAcousticGuitar(gNote, sub % 2 === 0 ? 0.72 : 0.52, (sub === 0 ? 0.036 : 0.025) * dyn, gBright);

      // Galloping bass (root - fifth - octave/root - fifth)
      if (sub === 0) playWarmBass(ch.bass, 0.68, 0.034 * dyn);
      else if (sub === 3) playWarmBass(ch.fifth, 0.34, 0.021 * dyn);
      else if (sub === 4) playWarmBass(ch.bass * 2, 0.52, 0.026 * dyn);
      else if (sub === 6) playWarmBass(ch.fifth, 0.38, 0.022 * dyn);

      // Crisp western frontier percussion (rimshot backbeat + brush/shaker gallop)
      if (sub === 0 || sub === 4) playWesternSnare('brush', 0.014 * dyn);
      else if (sub === 2 || sub === 6) playWesternSnare('rim', 0.019 * dyn);
      else if (sub === 5 || sub === 7) playWesternSnare('shaker', 0.009 * dyn);

      // Heroic PS1 synth-strings swell in Section B (bars 4..7)
      if (bar >= 4 && sub === 0) {
        playFrontierStrings(ch.pad, 1.92, 0.014 * dyn);
      }

      // Soaring WA2-style vibrato whistle lead
      if (canyonWhistle[s64]) {
        const [wf, wDur, wGlide] = canyonWhistle[s64];
        playFrontierWhistle(wf, wDur, 0.027 * dyn, wGlide);
      }

      cStep++;
    }, 245);

    let step = 0;
    setInterval(() => {
      if (!audioOn || !audioCtx || audioCtx.state !== 'running' || battleMusicOn || titleMusicOn || octopusBossMusicOn) return;
      const raw = phaseOrNightGetter ? phaseOrNightGetter() : 'DAY';
      const phase = typeof raw === 'boolean' ? (raw ? 'NIGHT' : 'DAY') : (raw || 'DAY');
      const biome = biomeGetter ? biomeGetter() : 'canyon';
      if (biome === 'canyon' && phase !== 'NIGHT') return;
      const bar = Math.floor(step / 8) % 4;
      const sub = step % 8;
      const stepInPhrase = step % 32;
      const phraseNum = Math.floor(step / 32);

      if (biome === 'celestial_grotto') {
        const ch = grottoChords[bar];
        if (sub === 0) {
          playNightPad(ch.pad, 2.75, 0.015);
          playWarmBass(ch.bass, 1.95, 0.025);
          playGrottoTick(1479.98, 0.008, -0.32);
        } else if (sub === 4) {
          playWarmBass(ch.bass * 1.5, 1.20, 0.016);
          playGrottoTick(1108.73, 0.006, 0.32);
        }
        const aNote = ch.arp[grottoArpPat[sub]];
        const aPan = (sub % 2 === 0) ? -0.34 : 0.34;
        playGrottoCelesta(aNote, sub === 0 ? 1.75 : 1.25, sub === 0 ? 0.019 : 0.013, aPan);
        if (phraseNum % 2 === 0 && grottoMelody[stepInPhrase]) {
          const [mf, mDur] = grottoMelody[stepInPhrase];
          playGrottoLead(mf, mDur, 0.022, 0.08);
        }
        if (phraseNum % 2 === 1 && (stepInPhrase === 8 || stepInPhrase === 24)) {
          playStarBell(ch.arp[3] * 1.5, 2.2, 0.011, stepInPhrase === 8 ? 0.42 : -0.42);
        }
        step++;
        return;
      }

      if (phase === 'NIGHT') {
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
          if (biome === 'sunken_bell') playStarBell(nightBells[stepInPhrase] * 1.5, 1.9, 0.007, 0.25);
        }
      } else if (phase === 'DUSK') {
        const ch = dayChords[bar];
        const arpFreq = ch.arp[dayArpPat[sub]];
        playAcousticGuitar(arpFreq, 1.25, sub === 0 ? 0.034 : 0.023, 0.78);
        if (sub === 0 || sub === 4) {
          playWarmBass(ch.bass, sub === 0 ? 1.5 : 1.05, sub === 0 ? 0.029 : 0.020);
        }
        if (phraseNum % 2 === 0 && dayWhistle[stepInPhrase]) {
          const [wf, wDur, wGlide] = dayWhistle[stepInPhrase];
          playFrontierWhistle(wf, wDur * 1.08, 0.021, wGlide);
        }
        if (sub === 6 && biome === 'sunken_bell') {
          playStarBell(ch.arp[3] * 2, 1.5, 0.009, -0.2);
        }
      } else {
        const isDawn = phase === 'DAWN';
        const ch = dayChords[bar];
        const arpFreq = ch.arp[dayArpPat[sub]];
        const bright = isDawn ? (sub === 0 ? 1.28 : 1.08) : (sub === 0 ? 1.12 : 0.92);
        playAcousticGuitar(arpFreq, 1.05, sub === 0 ? 0.038 : 0.026, bright);
        if (sub === 0 || sub === 4) {
          playWarmBass(ch.bass, sub === 0 ? 1.35 : 0.95, sub === 0 ? 0.032 : 0.022);
        }
        if (isDawn && sub === 4) {
          playStarBell(ch.arp[3] * 2, 1.35, 0.011, 0.18);
        }
        if (phraseNum % 2 === 0 && dayWhistle[stepInPhrase]) {
          const [wf, wDur, wGlide] = dayWhistle[stepInPhrase];
          playFrontierWhistle(wf, wDur, isDawn ? 0.024 : 0.026, wGlide);
        }
      }
      step++;
    }, 340);
  }

  function playThemeWhistle(freq, dur = 0.85, vol = 0.048, glideFrom = null) {
    if (!audioOn || !audioCtx || !freq) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('music');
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
      g.connect(out);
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
        nSrc.connect(bp); bp.connect(ng); ng.connect(out);
        nSrc.start(now); nSrc.stop(now + dur + 0.02);
      }
    } catch (e) {}
  }

  const THEME_CHORDS = [
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] },
    { bass: 65.41,  arp: [130.81, 196.00, 261.63, 329.63] },
    { bass: 58.27,  arp: [116.54, 174.61, 233.08, 293.66] },
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 277.18] },
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] },
    { bass: 87.31,  arp: [174.61, 220.00, 261.63, 349.23] },
    { bass: 98.00,  arp: [196.00, 233.08, 293.66, 349.23] },
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 293.66] },
    { bass: 58.27,  arp: [116.54, 174.61, 233.08, 329.63] },
    { bass: 65.41,  arp: [130.81, 196.00, 261.63, 329.63] },
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] },
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 261.63] },
    { bass: 98.00,  arp: [196.00, 233.08, 293.66, 349.23] },
    { bass: 65.41,  arp: [130.81, 196.00, 261.63, 329.63] },
    { bass: 55.00,  arp: [110.00, 164.81, 220.00, 277.18] },
    { bass: 73.42,  arp: [146.83, 220.00, 293.66, 349.23] }
  ];
  const THEME_WHISTLE = {
    0:  [587.33, 0.72, 523.25],
    3:  [659.25, 0.34, null],
    4:  [698.46, 0.78, 659.25],
    7:  [659.25, 0.34, null],
    8:  [587.33, 0.52, null],
    10: [523.25, 0.45, null],
    12: [440.00, 0.96, 493.88],
    16: [587.33, 0.65, 523.25],
    19: [659.25, 0.34, null],
    20: [698.46, 0.56, null],
    22: [783.99, 0.58, 698.46],
    24: [880.00, 0.95, 783.99],
    28: [698.46, 0.48, null],
    30: [659.25, 0.52, null],
    32: [698.46, 0.72, 659.25],
    35: [783.99, 0.35, null],
    36: [880.00, 0.78, 783.99],
    39: [783.99, 0.35, null],
    40: [698.46, 0.54, null],
    42: [659.25, 0.48, null],
    44: [587.33, 0.96, 659.25],
    48: [466.16, 0.55, 440.00],
    50: [523.25, 0.48, null],
    52: [587.33, 0.55, null],
    54: [659.25, 0.55, null],
    56: [554.37, 0.85, 587.33],
    60: [587.33, 1.05, 554.37]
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
      if (titleTimer) clearInterval(titleTimer);
      tickTitleTheme();
      titleTimer = setInterval(tickTitleTheme, 290);
    } else {
      titleMusicOn = false;
      if (titleTimer) { clearInterval(titleTimer); titleTimer = null; }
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
        setTimeout(() => playStarBell(fr, 1.15, 0.032, 0, 'music'), ms);
      });
      playPluck(293.66, 0.9, 0.055, 'music');
      setTimeout(() => playPluck(440.0, 0.9, 0.05, 'music'), 80);
    } catch (e) {}
  }

  function getVolumes() {
    return {
      enabled: audioOn,
      master: prefs.master,
      music: prefs.music,
      ambience: prefs.ambience,
      sfx: prefs.sfx
    };
  }

  function setVolume(channel, value) {
    const val = Math.max(0, Math.min(1, Number(value)));
    if (!Number.isNaN(val) && ['master', 'music', 'ambience', 'sfx'].includes(channel)) {
      prefs[channel] = Math.round(val * 100) / 100;
      applyBusVolumes(false);
      saveAudioPrefs();
    }
    return getVolumes();
  }

  function setAudioEnabled(on) {
    audioOn = Boolean(on);
    prefs.enabled = audioOn;
    applyBusVolumes(false);
    if (!audioOn && audioCtx) {
      if (tensionGain) tensionGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
      if (chargeGain) chargeGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
      if (chargeNoiseGain) chargeNoiseGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.02);
    }
    saveAudioPrefs();
    return audioOn;
  }

  function toggleAudio() {
    return setAudioEnabled(!audioOn);
  }

  function getAudioState() {
    return {
      enabled: audioOn,
      unlocked: isAudioUnlocked(),
      volumes: getVolumes(),
      samplesLoaded,
      samplesFailed,
      samplesTotal: SAMPLE_KEYS.length,
      arkVoiceCount: ARK_VOICES.length,
      lastArkVoiceId,
      arkVoiceHistory: [...arkVoiceHistory],
      spatialSnapshot: { ...spatialSnapshot }
    };
  }

  function testCampfireCue() {
    ensureAudioCtx(true);
    playCampfireCrackle(1.2, 0);
    if (audioOn && audioCtx) {
      setTimeout(() => playCampfireCrackle(1.0, -0.15), 90);
      setTimeout(() => playCampfireCrackle(1.3, 0.15), 210);
    }
  }

  function testFishBucketCue() {
    ensureAudioCtx(true);
    playFishBucketMove(0.32, 0, 0.72);
  }

  function testArkVoice() {
    return playRobotTalk();
  }

  function playSonarCalibrate() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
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
        osc.connect(g); tri.connect(g); g.connect(out);
        osc.start(t0); tri.start(t0);
        osc.stop(t0 + 0.58); tri.stop(t0 + 0.58);
      });
    } catch (e) {}
  }

  function playClueChime() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      [293.66, 440.0, 659.25, 739.99].forEach((freq, idx) => {
        const t0 = now + idx * 0.10;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.052, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
        osc.connect(g); g.connect(out);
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
      lpf.connect(getBus('sfx'));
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

  function playFragmentFound() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      playSample('ether_crystal_2', { vol: 0.24, rate: 1.04, bus: 'sfx' });
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((freq, idx) => {
        const t0 = now + idx * 0.068;
        const osc = audioCtx.createOscillator();
        const tri = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        tri.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        tri.frequency.setValueAtTime(freq * 1.5, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(idx === 4 ? 0.072 : 0.048, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.68);
        osc.connect(g); tri.connect(g); g.connect(out);
        osc.start(t0); tri.start(t0);
        osc.stop(t0 + 0.72); tri.stop(t0 + 0.72);
      });
    } catch (e) {}
  }

  function playBoatAssemble(stage = 1, isFinal = false) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const gearKey = ['ark_gear_1', 'ark_gear_2', 'ark_gear_3'][(Math.max(1, stage) - 1) % 3];
      playSample(gearKey, { vol: 0.28, rate: 0.94 + Math.min(0.24, stage * 0.02), bus: 'sfx' });

      // Double metallic hammer/rivet clank
      [0.0, 0.16, 0.30].forEach((dt, i) => {
        const t0 = now + dt;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        const baseF = (i === 2 ? 520 : 340) + stage * 18;
        osc.frequency.setValueAtTime(baseF, t0);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.45, t0 + 0.12);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(i === 2 ? 0.075 : 0.055, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        osc.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + 0.16);
      });

      // Pneumatic steam weld hiss
      const nBuf = ensureNoiseBuffer();
      if (nBuf) {
        const src = audioCtx.createBufferSource();
        src.buffer = nBuf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2400, now + 0.28);
        bp.frequency.exponentialRampToValueAtTime(1100, now + 0.65);
        bp.Q.value = 1.8;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now + 0.28);
        g.gain.linearRampToValueAtTime(0.045, now + 0.34);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now + 0.28); src.stop(now + 0.75);
      }

      // Rising completion chord
      const chord = isFinal
        ? [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66]
        : [392.0 + stage * 14, 493.88 + stage * 16, 587.33 + stage * 22];
      chord.forEach((freq, idx) => {
        const t0 = now + 0.44 + idx * (isFinal ? 0.075 : 0.055);
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = isFinal ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(isFinal ? 0.068 : 0.048, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + (isFinal ? 1.15 : 0.58));
        osc.connect(g); g.connect(out);
        osc.start(t0); osc.stop(t0 + (isFinal ? 1.2 : 0.62));
      });

      if (isFinal) {
        setTimeout(() => playTurbineRev(1.0), 520);
      }
    } catch (e) {}
  }

  function playTurbineRev(intensity = 1.0) {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');
      const k = Math.max(0.4, Math.min(1.4, intensity));

      // Twin metallic turbine spool-up oscillators (slightly detuned for dual-engine richness)
      [-0.22, 0.22].forEach((panVal, idx) => {
        const pOut = createPanOut(panVal, 'sfx');
        const osc = audioCtx.createOscillator();
        const sub = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        sub.type = 'triangle';
        const det = idx === 0 ? 0.985 : 1.015;
        osc.frequency.setValueAtTime(68 * det, now);
        osc.frequency.exponentialRampToValueAtTime(240 * k * det, now + 0.85);
        osc.frequency.exponentialRampToValueAtTime(145 * det, now + 1.85);
        sub.frequency.setValueAtTime(42 * det, now);
        sub.frequency.exponentialRampToValueAtTime(118 * k * det, now + 0.85);
        sub.frequency.exponentialRampToValueAtTime(78 * det, now + 1.85);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(280, now);
        lp.frequency.exponentialRampToValueAtTime(1450 * k, now + 0.82);
        lp.frequency.exponentialRampToValueAtTime(520, now + 1.85);
        lp.Q.value = 3.2;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.055 * k, now + 0.28);
        g.gain.setValueAtTime(0.062 * k, now + 0.92);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.92);
        osc.connect(lp); sub.connect(lp); lp.connect(g); g.connect(pOut);
        osc.start(now); sub.start(now);
        osc.stop(now + 1.96); sub.stop(now + 1.96);
      });

      // Pressurized aether steam thrust whoosh
      const nBuf = ensureNoiseBuffer();
      if (nBuf) {
        const src = audioCtx.createBufferSource();
        src.buffer = nBuf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(550, now);
        bp.frequency.exponentialRampToValueAtTime(2200 * k, now + 0.78);
        bp.frequency.exponentialRampToValueAtTime(900, now + 1.80);
        bp.Q.value = 1.2;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.052 * k, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.88);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(now); src.stop(now + 1.92);
      }
      playSample('ether_crystal_3', { vol: 0.16 * k, rate: 0.92, bus: 'sfx' });
    } catch (e) {}
  }

  // =========================================================================
  // Bloco 5 — Chefe Polvo Gigante (tema original estilo SNES/PS1 ~148 BPM)
  // =========================================================================
  const _bossAudioCtx = () => ({ audioOn, audioCtx, getBus, getNoiseBuf, ensureAudioCtx, playBattleDrum });
  function setOctopusBossMusic(active, tired = false) { window.WildApp?.AudioMods?.setOctopusBossMusic(_bossAudioCtx(), active, tired); }
  function playInkLaunch() { window.WildApp?.AudioMods?.playInkLaunch(_bossAudioCtx()); }
  function playInkHit() { window.WildApp?.AudioMods?.playInkHit(_bossAudioCtx()); }
  function playBossTired() { window.WildApp?.AudioMods?.playBossTired(_bossAudioCtx()); }
  function playTentacleCut() { window.WildApp?.AudioMods?.playTentacleCut(_bossAudioCtx()); }
  function playBossVictory() { window.WildApp?.AudioMods?.playBossVictory(_bossAudioCtx()); }

  let lastWhirlpoolPush = 0;

  function playGrottoLever() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const out = getBus('sfx');

      // Heavy metallic clank / latch snap
      const body = audioCtx.createOscillator();
      const bodyG = audioCtx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(148, now);
      body.frequency.exponentialRampToValueAtTime(48, now + 0.28);
      bodyG.gain.setValueAtTime(0.0001, now);
      bodyG.gain.linearRampToValueAtTime(0.18, now + 0.008);
      bodyG.gain.exponentialRampToValueAtTime(0.0006, now + 0.30);
      body.connect(bodyG); bodyG.connect(out);
      body.start(now); body.stop(now + 0.32);

      // Metallic ping overtone
      const clang = audioCtx.createOscillator();
      const clangG = audioCtx.createGain();
      clang.type = 'square';
      clang.frequency.setValueAtTime(780, now);
      clang.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      const clangBp = audioCtx.createBiquadFilter();
      clangBp.type = 'bandpass';
      clangBp.frequency.value = 1150;
      clangBp.Q.value = 3.2;
      clangG.gain.setValueAtTime(0.0001, now);
      clangG.gain.linearRampToValueAtTime(0.085, now + 0.005);
      clangG.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
      clang.connect(clangBp); clangBp.connect(clangG); clangG.connect(out);
      clang.start(now); clang.stop(now + 0.20);

      // Mechanical latch noise burst
      const nb = getNoiseBuf();
      if (nb) {
        const src = audioCtx.createBufferSource(); src.buffer = nb;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(920, now);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.18);
        bp.Q.value = 1.6;
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.14, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
        src.connect(bp); bp.connect(ng); ng.connect(out);
        src.start(now); src.stop(now + 0.21);
      }

      // Low ancient machinery power-up hum
      const hum = audioCtx.createOscillator();
      const humLp = audioCtx.createBiquadFilter();
      const humG = audioCtx.createGain();
      hum.type = 'sawtooth';
      hum.frequency.setValueAtTime(73.42, now + 0.10);
      hum.frequency.exponentialRampToValueAtTime(110.0, now + 0.95);
      humLp.type = 'lowpass';
      humLp.frequency.setValueAtTime(180, now + 0.10);
      humLp.frequency.exponentialRampToValueAtTime(620, now + 0.95);
      humG.gain.setValueAtTime(0.0001, now + 0.10);
      humG.gain.linearRampToValueAtTime(0.055, now + 0.28);
      humG.gain.exponentialRampToValueAtTime(0.0005, now + 1.18);
      hum.connect(humLp); humLp.connect(humG); humG.connect(out);
      hum.start(now + 0.10); hum.stop(now + 1.22);

      // Ascending chord of ancient celestial machines relighting
      const chord = [
        [220.00, 0.18, 0.85, 0.055],
        [293.66, 0.28, 0.92, 0.058],
        [369.99, 0.38, 0.98, 0.055],
        [440.00, 0.48, 1.05, 0.052],
        [587.33, 0.60, 1.15, 0.048]
      ];
      chord.forEach(([freq, off, dur, vol]) => {
        const t0 = now + off;
        const o1 = audioCtx.createOscillator();
        const o2 = audioCtx.createOscillator();
        const lp = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        o1.type = 'triangle';
        o2.type = 'sine';
        o1.frequency.setValueAtTime(freq, t0);
        o2.frequency.setValueAtTime(freq * 2.0, t0);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, t0);
        lp.frequency.exponentialRampToValueAtTime(680, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
        o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
        o1.start(t0); o2.start(t0);
        o1.stop(t0 + dur + 0.04); o2.stop(t0 + dur + 0.04);
      });
    } catch (e) {}
  }

  function playWhirlpoolPush() {
    if (!audioOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastWhirlpoolPush < 0.38) return;
    lastWhirlpoolPush = now;
    try {
      const out = getBus('sfx');

      // Deep, reassuring aquatic pushback rumble
      const sub = audioCtx.createOscillator();
      const subG = audioCtx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(68, now);
      sub.frequency.exponentialRampToValueAtTime(46, now + 0.42);
      subG.gain.setValueAtTime(0.0001, now);
      subG.gain.linearRampToValueAtTime(0.12, now + 0.055);
      subG.gain.exponentialRampToValueAtTime(0.0006, now + 0.48);
      sub.connect(subG); subG.connect(out);
      sub.start(now); sub.stop(now + 0.50);

      // Filtered swirling water surge
      const dur = 0.52;
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        last = (last + 0.08 * (Math.random() * 2 - 1)) / 1.08;
        const k = i / d.length;
        d[i] = last * Math.sin(k * Math.PI) * 1.6;
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(140, now);
      lp.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      lp.frequency.exponentialRampToValueAtTime(120, now + dur);
      lp.Q.value = 1.4;
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.15, now + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      src.connect(lp); lp.connect(ng); ng.connect(out);
      src.start(now); src.stop(now + dur + 0.03);
    } catch (e) {}
  }

  const _fishAudioCtx = () => ({ audioOn, audioCtx, getBus, getNoiseBuf });
  function playFishSignature(speciesId, context = 'showcase') {
    window.WildApp?.AudioMods?.playFishSignature(_fishAudioCtx(), speciesId, context);
  }
  function playFishThrash(speciesId) {
    window.WildApp?.AudioMods?.playFishThrash(_fishAudioCtx(), speciesId);
  }

  window.WildApp.Audio = {
    initAudio,
    preloadSamples,
    setTitleMusic,
    tryStartTitleMusic,
    isAudioUnlocked,
    playTitleStartChime,
    setBattleMusic,
    setBattleTension,
    setOctopusBossMusic,
    playInkLaunch,
    playInkHit,
    playBossTired,
    playTentacleCut,
    playBossVictory,
    setWeatherAudio,
    updateSpatialAmbience,
    playLeafRustle,
    playVictoryFanfare,
    playRecordChime,
    playBoatOarStroke,
    playBoatWoodCreak,
    playBoatRiggingTap,
    playBoatHullLap,
    setBoatEngineLoop,
    stopBoatEngineLoop,
    playBoatAccelBurst,
    playTurbineTransition,
    playSunkenBellToll,
    playMuffledBellEcho,
    playSonarCalibrate,
    playClueChime,
    playBellRitualSummon,
    playFragmentFound,
    playBoatAssemble,
    playTurbineRev,
    playLeverActivate,
    playMechanismGears,
    playAncientEnergyPulse,
    playGolemWaterSurge,
    playGrottoLever,
    playWhirlpoolPush,
    playStoneRumble,
    playGolemAwaken,
    playNibblePlop,
    playFakeBiteTug,
    playWaterWakeWash,
    playFishWaterDart,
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
    playHookSet: playHookSound,
    playJumpExitSound,
    playPickup: playClueChime,
    playCoin: () => playPluck(987.77, 0.22, 0.055),
    playSuccess: playUpgradeBuy,
    playLevelUp: playVictoryFanfare,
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
    playUiConfirm,
    playSearchPulse,
    playArtifactChargeTick,
    playArtifactShockDischarge,
    playAreaChime,
    playErrorBeep,
    playRobotTalk,
    playRobotReaction,
    playArkSteam,
    playVesperTalk,
    playWaterSignCue,
    playFishBucketMove,
    playUpgradeBuy,
    playCampfireCrackle,
    playWindmillCreak,
    playDistantWolfHowl,
    playAmbientFishLeap,
    playShoreBirdFlutter,
    playFlyingGolemEcho,
    playFishSignature,
    playFishThrash,
    getVolumes,
    setVolume,
    setAudioEnabled,
    getAudioState,
    testCampfireCue,
    testFishBucketCue,
    testArkVoice,
    toggleAudio
  };
})();
