window.WildApp = window.WildApp || {};

(function () {
  const canvas = document.getElementById('glCanvas');
  const gfx = window.WildApp.Gfx.initWebGL(canvas);
  if (!gfx) return;

  const { gl, loc, mainProg, waterProg, waterLoc, cloudProg, cloudLoc, instProg, instLoc, gpuParticleProg, gpuParticleLoc, shadowProg, shadowLoc, brightProg, brightLoc, blurProg, blurLoc, compositeProg, compositeLoc, instExt, hasVertexTex } = gfx;
  const M = window.WildApp.Gfx.Math3D;
  const Audio = window.WildApp.Audio;
  const tex = window.WildApp.Textures.createTextures(gl);
  const waterFieldTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, waterFieldTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const meshes = window.WildApp.World.createWorld(gl);

  // Catálogos e constantes do especialista wild-systems (prototype/data.js)
  const Data = window.WildApp.Data;
  const {
    ROBOT_POS, CAMPFIRE_POS, BUCKET_POS, LEVER_POS, GOLEM_POS, TROPHY_POS,
    BOAT_POS, CARTOGRAPHER_POS, RUIN_CLUE_POS, BELL_CHIME_POS, WATERFALL_POS,
    SHIPYARD_POS, SHIPYARD_YAW, ENTRANCE_POS, WINDMILL_POS, GUILD_POLE_POS,
    HOUSE_LOT, HOUSE_CENTER, HOUSE_DOOR_POS, HOUSE_CHIMNEY_POS,
    HOUSE_OLD_WOOD_NEEDED, HOUSE_BUILD_COST, OLD_WOOD_SPOTS, TREE_BRANCH_SPOTS, CAMP_UPGRADES,
    PATH_LANTERNS, BOAT_DOCK_SIDE,
    CANYON_SOUTH_PASSAGE, SANCTUARY_RETURN_PASSAGE, WOOD_PLANKS_NEEDED,
    BOF_SPAM_SEC, BOF_SWEET_MIN, BOF_SWEET_MAX, BOF_BAR_MAX, BOF_GRACE_SEC, BOF_DECAY_RATE,
    SAVE_KEY, NORMAL_ZONE, LEGEND_ZONES, RODS, ARTIFACTS, REWARD_SKINS, HOUSE_COLLECTIBLES, SANCTUARY_SHOCK_ARTIFACT_POS, LURES, UPGRADES, ARK_MATERIALS, CAMPFIRE_RECIPES,
    MAX_ACTIVE_FISH, NORMAL_FISH_CAP, TIME_PHASES, TIME_PHASE_INFO, LIGHT_PRESETS,
    MICRO_HABITATS, SPECIES_ECOLOGY, HABITAT_SPAWN_BIAS,
    ORDER_POOL, RANKS, STORY_CONTRACTS, BESTIARY_MILESTONES,
    SHOWCASE_POSE_LIMITS, TIER_CFG, BEHAVIOR_PROFILES,
    SANCTUARY_DOCK_POS, SANCTUARY_CAMP_ISLAND, SANCTUARY_CAMPFIRE_POS, SANCTUARY_TIP_BOARD_POS,
    SANCTUARY_DOCK_ISLAND_POS, BELL_TOWER_POS, SANCTUARY_OBSTACLES, BIOMES,
    GROTTO_DOCK_POS, GROTTO_WHIRLPOOL_POS, GROTTO_FACTORY_LEVER_POS, GROTTO_CRYSTAL_SPOTS,
    GROTTO_ISLAND_POS, GROTTO_TERMINAL_POS, GROTTO_CHIMNEY_TOPS,
    WORLD_ROADMAP, PAST_FRAGMENTS, FRAGMENT_CLUE_PACKS, PLANK_SPOTS,
    WALK_RECTS, PLAYER_OBSTACLES, DIR_TO_KEY, TECH_PILLS,
    TECH_STEP_TIMEOUT_HIGH, TECH_STEP_TIMEOUT_NORMAL, TECH_INPUT_COOLDOWN, TECH_SPECIAL_META,
    getShowcasePoseTier, formatFishWeight, getSpeciesBehavior, getSpeciesEcology
  } = Data;
  const SPECIES = Data.buildSpecies(tex);

  function initGameAudio() {
    Audio.initAudio(() => getTimePhase(), () => game.biome);
  }

  // ── Ciclo Amanhecer / Dia / Entardecer / Noite ──
  // Atmosfera por bioma/fase.

  // ── Micro-habitats do lago ──
  // habitat preferido, multiplicadores de peso por fase e por clima (padrão 1.0)

  function getFishAsset(sp) {
    return (sp && tex.fishAssets && tex.fishAssets[sp.id]) || null;
  }


  function isCanyon() { return game.biome === 'canyon'; }
  function isSanctuary() { return game.biome === 'sunken_bell'; }
  function isSailingBoat() { return isSanctuary() || Boolean(game.canyonBoatMode); }
  function getBiomeCfg() { return BIOMES[game.biome] || BIOMES.canyon; }
  function canFishHere() { return isSailingBoat() || game.player.x <= 4.2; }


  // 10 Fragmentos do Passado: 8 de Pesca ("Ecos do Passado") + 2 de Exploração no cenário

  // 4 Lotes de Pistas sequenciais (3 em 3 + a última) que fazem os Fragmentos aparecerem no mapa

  const game = {
    biome: 'canyon',
    canyonBoatMode: false,
    selectedBoatId: 'wood_starter',
    passageCooldown: 0,
    arkIntroDone: false,
    woodPlanks: 0,
    woodBoatRepaired: false,
    unlockedCluePacks: 0,
    floatingPlanks: [],
    ambientFloaters: {},
    waterImpulses: [],
    waterStructCd: {},
    boat: {
      x: 8.8, y: 0.08, z: 10.6,
      vx: 0, vz: 0, speed: 0, yaw: Math.PI * 0.5,
      yawRate: 0, rudderAngle: 0, lanternSwingX: 0, lanternSwingZ: 0,
      oarPhase: 0, lastOarIdx: 0, wakeTimer: 0,
      creakTimer: 2.2, rigTapTimer: 2.8, lapTimer: 0.9,
      moveTarget: null, pendingInteract: null
    },
    biomeTravel: { active: false, target: null, phase: 'IDLE', t: 0 },
    timePhase: 'DAY', lightCur: null, lightSnap: true, waterSigns: [], waterSignT: 0, habitatToastT: 0, lastHabitat: null,
    ps1Filter: true, gfxMode: 'HD_RETRO', planetCurve: 0.00825, showSonar: false, coins: 0, bucket: [],
    rods: RODS, equippedRod: RODS[0],
    lures: LURES, equippedLure: LURES[1],
    rodEquipped: false,
    player: {
      x: ENTRANCE_POS.x, y: ENTRANCE_POS.y, z: ENTRANCE_POS.z, facing: 1,
      dirX: -1, dirZ: 0, viewDir: 'SIDE', activePose: 'IDLE0',
      rodDrawTimer: 0, missReactTimer: 0, scarfEnergy: 0.22,
      battleLean: 0, techPose: null, techPoseTimer: 0, jumpCritPoseTimer: 0, castElapsed: 0,
      walkPhase: 0, lastStepIdx: 0, moving: false,
      vx: 0, vz: 0, speed: 0, lean: 0, stuckTimer: 0, bestTargetD: Infinity,
      moveTarget: null, pendingInteract: null
    },
    upgrades: { bucketLv: 0, reelLv: 0, lineLv: 0, lureLv: 0, valueLv: 0, sonarLv: 0 },
    ownedArtifacts: [],
    rodArtifacts: {},
    trophyTokens: 0,
    unlockedSkins: [],
    equippedSkins: { hat: null, shirt: null, pants: null, shoes: null, rod: null, lure: null, boat: null },
    houseCollectibles: [],
    materials: { coffee_beans: 0, frontier_herbs: 0, ether_salt: 0 },
    pantry: {},
    campBuff: null,
    shopTab: 'upgrades',
    townState: (window.WildApp && window.WildApp.TownGrid && typeof window.WildApp.TownGrid.createInitialTownGridState === 'function')
      ? window.WildApp.TownGrid.createInitialTownGridState()
      : null,
    debugTownGrid: false,
    state: 'IDLE',
    titleScreen: true, titleTimer: 0, titleFadePhase: 'IDLE', titleFadeT: 0, titleSavedNight: false,
    perfectCast: false,
    inHotspot: false,
    inEchoId: null,
    pastFragments: { found: [], installed: [], lastDeliveredId: null },
    shipyardFocus: { active: false, timer: 0, total: 0, isFinal: false, revTimer: 0, rotorAngle: 0, popTimer: 0, popStage: 0, sparkTimer: 0 },
    hotspot: { active: false, x: -3.4, z: 0.6, timer: 12, pulseTimer: 0 },
    legendary: { cooldown: 11 + Math.random() * 8, rippleTimer: 0 },
    respawnTimer: 0,
    weather: { type: 'CLEAR', timer: 55 + Math.random() * 35, dropTimer: 0 },
    wind: { dirX: -0.82, dirZ: 0.57, angle: 2.53, strength: 0.45, gust: 0.14, gustTarget: 0.18, gustTimer: 2.4, leafTimer: 1.4, wmAngle: 0 },
    footprints: [],
    react: {
      treeShakeX: 0, treeShakeZ: 0, treeShakeAmp: 0,
      lanternTremor: 0, waterPulse: 0,
      bushCooldown: 0, treeBumpCooldown: 0,
      fireSparkTimer: 0, runeMoteTimer: 0,
      lastHookWave: 0, lastTechWave: 0, lastSplash: 0,
      lureRippleTimer: 0, pierRippleTimer: 0, shoreRippleTimer: 0
    },
    xp: 0,
    rankLv: 1,
    storyStep: 0,
    claimedMilestones: [],
    order: { id: 'c1_canal', prog: 0, done: false },
    bestiary: {},
    targetFish: null,
    stalkFish: null,
    strikeActive: false,
    strikeAlertTimer: 0,
    attractPulseTimer: 0,
    targetSeqIdx: 0,
    techCombo: { seq: [], timer: 0, activeTech: null, activeTimer: 0, synergyTimer: 0 },
    tech: {
      score: 0, level: 0, lastInputAt: 0, elapsed: 0, graceTimer: 0,
      reelDownAt: 0, style: null, lastDir: null, lastScoredStyle: null, lastDoneStyle: null, sameStyleCount: 0, streak: 0,
      stepBuf: [],
      stepTimer: 0, stepTimerMax: 3.2,
      hadMistake: false, mistakeCount: 0, maxMistakes: 1, perfectSeqBonus: false, lastSynergyCrit: false, synergyCount: 0,
      unfocusedQueue: ['TWITCHING', 'PULO_DUPLO', 'QUEDA_FUNDO', 'ONDA_TRIPLA'],
      sincState: 'idle', sincStateTimer: 0, sincKeyLabel: '',
      feedback: 'Técnicas: pressione W / A / S / D em sequência',
      feedbackKind: 'idle', feedbackTimer: 0, sparkTimer: 0
    },
    fakeBite: { fish: null, timer: 0, cooldown: 0 },
    castPower: 0, castDir: 1, lastCastZone: 'YELLOW',
    aim: { x: -3.2, z: -0.4, reqPower: 0.45, outOfRange: false },
    lure: { x: 0.4, y: 1.5, z: 0.05, vx: 0, vy: 0, vz: 0, splash: 0, wakeTimer: 0, bobberDip: 0, bobberWobble: 0, bobberRecoil: 0, linePulse: 0, vibTimer: 0 },
    rodTilt: 0, padY: 0, reeling: false, swipeHist: [],
    fishes: [],
    birds: [
      { angle: 0, r: 6.2, y: 5.0, speed: 0.40 },
      { angle: 2.1, r: 7.4, y: 5.6, speed: 0.34 },
      { angle: 4.2, r: 5.0, y: 5.2, speed: 0.46 }
    ],
    distantFlocks: [
      { cx: -4.0, cz: -30.0, y: 14.5, r: 8.5, angle: 0.2, speed: 0.13, phase: 0.0, sc: 1.55 },
      { cx: -2.0, cz: -31.5, y: 15.2, r: 9.2, angle: 0.5, speed: 0.13, phase: 1.3, sc: 1.45 },
      { cx: -5.2, cz: -29.0, y: 14.0, r: 7.8, angle: 0.8, speed: 0.13, phase: 2.5, sc: 1.40 },
      { cx: 36.0, cz: -2.0, y: 12.8, r: 7.5, angle: 1.4, speed: -0.11, phase: 0.7, sc: 1.50 },
      { cx: 37.5, cz: -0.5, y: 13.4, r: 8.2, angle: 1.7, speed: -0.11, phase: 1.9, sc: 1.40 },
      { cx: 35.0, cz: -3.2, y: 12.2, r: 7.0, angle: 2.0, speed: -0.11, phase: 3.1, sc: 1.35 },
      { cx: 0.0, cz: 30.0, y: 13.2, r: 8.8, angle: 3.2, speed: 0.12, phase: 0.4, sc: 1.55 },
      { cx: 1.5, cz: 31.2, y: 13.8, r: 9.4, angle: 3.5, speed: 0.12, phase: 1.7, sc: 1.45 }
    ],
    fight: {
      fish: null, dist: 10, tension: 20, fishDir: 0, dirTimer: 0, graceTimer: 0,
      biteTimer: 0, biteMax: 1.5, wakeTimer: 0, dirX: -1, dirZ: 0, sideOffset: 0,
      sideVel: 0, burstTimer: 0, diveDepth: 0,
      round: 1, totalRounds: 1, roundTargetDist: 0.4, swapsInRound: 0, reqSwapsInRound: 1, catchRoll: null,
      isJumping: false, airT: 0, airDur: 0.95, jumpTimer: 2.5, lastOkTilt: false,
      jumpCritUsed: false, calmBonus: 0, hookSlowTimer: 0,
      jumpsLeft: 0, chainJumpTimer: 0, heavyDive: false, diveTimer: 0, diveCooldown: 4.5,
      specialCooldown: 4.5, runicShock: false, shockTimer: 0,
      armorBrace: false, braceTimer: 0, braceDir: 1,
      artifactCharging: false, artifactCharge: 0, artifactLastKey: null,
      artifactSlotCds: [0, 0, 0], activeArtifactSlot: -1, activeArtifactId: null,
      stunTimer: 0, shockLineTimer: 0
    },
    showcase: { active: false, sp: null, catchData: null, rec: null, timer: 0, elapsed: 0, camYaw: 0, wasFpMode: false, poseTier: 'SMALL' },
    hookStar: { x: 0, y: 0, z: 0, timer: 0 },
    hookWave: 0,
    jumpTimer: 3.2,
    extraRings: [],
    bannerTimer: 0,
    strikeTimer: 0,
    shakeTimer: 0,
    shakePower: 0,
    techWave: 0,
    aimZoneState: { lastText: '', timer: 0 },
    techPop: { tex: null, x: 0, y: 0, z: 0, timer: 0, maxTimer: 0.9, tint: [1, 1, 1] },
    techFloatingTexts: [],
    searchMarkers: [],
    searchPulseCd: 0,
    sonarRadarWave: null,
    areaCardTimer: 0,
    fpAimKind: 'off',
    particles: [],
    fireflies: [
      ...Array.from({ length: 14 }, (_, i) => ({
        x: -7.0 + (i % 7) * 1.4, y: 0.45 + (i % 3) * 0.45, z: -5.5 + Math.floor(i / 7) * 5.0, ph: i * 1.3
      })),
      ...[
        [6.0, 2.25, -1.25], [9.8, 2.25, 1.75], [13.8, 2.25, -1.25], [17.6, 2.25, 1.75],
        [19.15, 1.88, -8.80], [19.15, 1.88, 5.20], [17.35, 1.86, -5.15], [14.15, 1.82, -2.75],
        [6.45, 1.85, 7.80], [13.25, 1.92, 7.15], [11.88, 2.45, -4.42], [10.65, 1.90, 6.90]
      ].map(([x, y, z], i) => ({ x, y, z, ph: 4.5 + i * 0.95, camp: true }))
    ],
    butterflies: [
      ...Array.from({ length: 6 }, (_, i) => ({
        cx: 4.9 + (i % 3) * 1.65, cz: -3.2 + Math.floor(i / 3) * 5.4,
        r: 0.65 + (i % 3) * 0.25, y: 1.85 + (i % 2) * 0.35, ph: i * 1.1, spd: 1.4 + (i % 3) * 0.45
      })),
      ...[
        [19.05, 1.82, -8.70, 0.55, 1.55], [19.05, 1.84, 5.25, 0.60, 1.70],
        [17.30, 1.82, -5.10, 0.52, 1.45], [14.15, 1.78, -2.70, 0.48, 1.60],
        [6.50, 1.82, 7.80, 0.55, 1.50], [5.40, 1.76, 3.25, 0.50, 1.65]
      ].map(([cx, y, cz, r, spd], i) => ({ cx, cz, r, y, ph: 2.2 + i * 1.3, spd })),
      ...[
        [4.45, 1.38, -5.40, 0.95, 2.6], [4.65, 1.42, 4.35, 1.05, 2.8], [4.35, 1.36, 7.45, 0.90, 2.5],
        [-1.65, 0.95, -12.6, 1.25, 2.3], [-1.55, 0.92, 8.95, 1.18, 2.4], [-2.55, 0.96, 15.6, 1.10, 2.2],
        [-15.6, 1.08, 4.15, 1.05, 2.5]
      ].map(([cx, y, cz, r, spd], i) => ({ cx, cz, r, y, ph: i * 1.9, spd, kind: 'dragonfly' }))
    ],
    campBirds: [
      { hx: 19.85, hy: 3.84, hz: -0.45, x: 19.85, y: 3.84, z: -0.45, vx: 0, vy: 0, vz: 0, state: 'PERCHED', flyT: 0, ph: 0.4, tint: [1.0, 0.90, 0.72] },
      { hx: 19.85, hy: 2.38, hz: -6.50, x: 19.85, y: 2.38, z: -6.50, vx: 0, vy: 0, vz: 0, state: 'PERCHED', flyT: 0, ph: 1.7, tint: [0.95, 0.84, 0.68] },
      { hx: 19.85, hy: 2.34, hz: 6.80,  x: 19.85, y: 2.34, z: 6.80,  vx: 0, vy: 0, vz: 0, state: 'PERCHED', flyT: 0, ph: 2.9, tint: [1.0, 0.88, 0.70] },
      { hx: 11.88, hy: 3.22, hz: -4.42, x: 11.88, y: 3.22, z: -4.42, vx: 0, vy: 0, vz: 0, state: 'PERCHED', flyT: 0, ph: 4.1, tint: [0.94, 0.86, 0.74] },
      { hx: 16.65, hy: 4.62, hz: 5.72,  x: 16.65, y: 4.62, z: 5.72,  vx: 0, vy: 0, vz: 0, state: 'PERCHED', flyT: 0, ph: 5.2, tint: [1.0, 0.86, 0.68], requiresHouse: true }
    ],
    robotAnim: { waveT: 0, cheerT: 0, steamTimer: 0, wasNear: false },
    clouds: [
      { angle: -2.45, elev: 0.24, speed: 0.012, w: 6.8, h: 2.3 },
      { angle: -1.85, elev: 0.34, speed: 0.009, w: 5.4, h: 1.9 },
      { angle: -1.15, elev: 0.21, speed: 0.014, w: 7.4, h: 2.5 },
      { angle: -0.35, elev: 0.31, speed: 0.010, w: 6.0, h: 2.0 },
      { angle: 0.55,  elev: 0.26, speed: 0.013, w: 6.4, h: 2.1 },
      { angle: 1.55,  elev: 0.36, speed: 0.008, w: 5.2, h: 1.8 },
      { angle: 2.55,  elev: 0.22, speed: 0.011, w: 7.0, h: 2.2 }
    ],
    stars: Array.from({ length: 32 }, (_, i) => ({
      az: (i * 2.399) % (Math.PI * 2),
      elev: 0.16 + ((i * 7) % 13) * 0.042,
      ph: i * 1.7, spd: 2.0 + (i % 4) * 0.85,
      sz: 0.34 + (i % 3) * 0.16
    })),
    waterGlints: Array.from({ length: 22 }, (_, i) => ({
      x: -15.5 + ((i * 41) % 23) * 0.68,
      z: -8.5 + ((i * 53) % 25) * 0.70,
      ph: i * 1.1, spd: 2.5 + (i % 5) * 0.7,
      sz: 0.22 + (i % 3) * 0.08
    })),
    windMotes: Array.from({ length: 10 }, (_, i) => ({
      x: -4.0 + i * 1.35, y: 1.2 + (i % 4) * 0.55, z: -6.0 + (i % 5) * 2.6,
      spd: 0.85 + (i % 3) * 0.35, ph: i * 0.9
    })),
    trail: [],
    mistTimer: 0,
    currentTimer: 0,
    trailTimer: 0,
    showcaseSparkTimer: 0,
    impactFlashTimer: 0,
    walkRing: { x: 0, y: 0, z: 0, timer: 0 },
    vignetteFlash: { color: null, timer: 0 },
    crackleTimer: 0,
    emberTimer: 0,
    golemEvent: {
      phase: 'DORMANT', t: 0, leverAngle: -0.58, doorOpen: 0, riseT: 0,
      runeGlow: 0.15, dustTimer: 0, gearAngle: 0, energySeq: 0, energyProgress: 0,
      headLift: 0, eyeGlow: 0.06, corePulse: 0.12, poseT: 0, waterTimer: 0, boltTimer: 0,
      _fractured: false, _fractured2: false, _revealBolt: false,
    },
    bellEvent: { phase: 'IDLE', t: 0, swayAmp: 0, cooldown: 0, ringPulseTimer: 0 },
    campaign: {
      c7Riscafio: false, c7Cascudo: false, sonarCalibrated: false,
      c8TrackedGlint: false,
      vesperMet: false, ruinSteleRead: false, amberClueFound: false, c9AmberCaught: false,
      bellRung: false, c10SovereignCaught: false, chronicleDone: false
    },
    birdThief: {
      state: 'IDLE',
      x: -4.8, y: 5.5, z: -3.5,
      startX: -4.8, startY: 5.5, startZ: -3.5,
      vx: 0, vy: 0, vz: 0,
      t: 0, dur: 4.2,
      cooldown: 4.5,
      stolenFish: null
    },
    wildlife: [],
    wildlifeTimer: 5.5,
    flyingGolem: {
      active: false, x: -24.0, y: 10.6, z: -12.8, dir: 1, spd: 2.3,
      cooldown: 145, echoPlayed: false, phase: 0
    },
    oldWood: 0,
    collectedWoodSpots: [],
    collectedBranches: [],
    houseLv: 0,
    houseFrameFishId: null,
    inHouse: false,
    chimneySmokeTimer: 0,
    boss: {
      active: false, phase: 'ATTACKING', hp: 3, maxHp: 3,
      boatX: 0, boatZ: 6.4,
      tentacles: [], inkBolts: [],
      shotTimer: 1.4, shotsLeft: 4, tiredTimer: 0,
      hookedIdx: -1, reelProgress: 0,
      inkSplashTimer: 0, hitFlash: 0, victoryTimer: 0, defeatTimer: 0
    },
    grottoFactoryPowered: false,
    grottoCrystals: 0,
    grottoIron: 0,
    collectedGrottoSpots: [],
    whirlpoolWarnCd: 0,
    waterfallRejectTimer: 0,
    waterfallAscent: { active: false, t: 0, dur: 2.65, phase: 'IDLE', phaseSpeed: 0, turboStarted: false, surgeTimer: 0, startX: 0, startZ: 0, startYaw: 0, triggered: false },
    hitstopTimer: 0,
    savedCam: null,
    camRestoreTimer: 0
  };

  // Instanciação modular coordenada pelo Diretor Macro (Physics, Systems, Fishing)
  const moduleCtx = {
    game, Audio, tex, meshes, canvas, gl, M, Data, SPECIES,
    isCanyon: () => isCanyon(),
    isSanctuary: () => isSanctuary(),
    isCelestialGrotto: () => isCelestialGrotto(),
    isSailingBoat: () => isSailingBoat(),
    Physics: null,
    Systems: null,
    Fishing: null,
    Core: {
      initGameAudio: () => initGameAudio(),
      getTimePhase: () => getTimePhase(),
      getTimePhaseInfo: (...a) => getTimePhaseInfo(...a),
      getTimePhaseBadge: (...a) => getTimePhaseBadge(...a),
      getPhaseFaunaHint: (...a) => getPhaseFaunaHint(...a),
      setTimePhase: (...a) => setTimePhase(...a),
      advanceTimePhase: (...a) => advanceTimePhase(...a),
      setWeather: (...a) => setWeather(...a),
      applyGfxMode: (...a) => applyGfxMode(...a),
      updateHUD: (...a) => updateHUD(...a),
      showBanner: (...a) => showBanner(...a),
      hideBanner: (...a) => hideBanner(...a),
      flashVignette: (...a) => flashVignette(...a),
      triggerImpactFlash: (...a) => triggerImpactFlash(...a),
      spawnSplashBurst: (...a) => spawnSplashBurst(...a),
      spawnWaterSign: (...a) => spawnWaterSign(...a),
      startGameFromTitle: (...a) => startGameFromTitle(...a),
      travelToBiome: (...a) => travelToBiome(...a),
      enterOctopusArena: (...a) => enterOctopusArena(...a),
      getFishAsset: (...a) => getFishAsset(...a),
      getCam: () => ({ camYaw, camPitch, camDist, camTarget, camPreset, camFov, fpMode, lastThirdPreset, fpYaw, fpPitch }),
      setCam: (p) => {
        if (!p) return;
        if (p.camYaw !== undefined) camYaw = p.camYaw;
        if (p.camPitch !== undefined) camPitch = p.camPitch;
        if (p.camDist !== undefined) camDist = p.camDist;
        if (p.camTarget !== undefined) camTarget = p.camTarget;
        if (p.camPreset !== undefined) camPreset = p.camPreset;
        if (p.camFov !== undefined) camFov = p.camFov;
        if (p.fpMode !== undefined) fpMode = p.fpMode;
        if (p.lastThirdPreset !== undefined) lastThirdPreset = p.lastThirdPreset;
        if (p.fpYaw !== undefined) fpYaw = p.fpYaw;
        if (p.fpPitch !== undefined) fpPitch = p.fpPitch;
      },
      getActiveYaw: () => (fpMode ? fpYaw : camYaw),
      saveCamSnapshot: () => {
        game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
      }
    }
  };

  const Physics = window.WildApp.Physics.createPhysics(moduleCtx);
  moduleCtx.Physics = Physics;
  const Systems = window.WildApp.Systems.createSystems(moduleCtx);
  moduleCtx.Systems = Systems;
  const Fishing = window.WildApp.Fishing.createFishing(moduleCtx);
  moduleCtx.Fishing = Fishing;

  const {
    getTerrainY, getWaterRegion, getMicroHabitat, getLureAnchor, isSanctuarySpotBlocked, isCanyonGolemBlocked, castPowerToDist, distToCastPower, getCastTol, updateAimReqPower, getCastZone, clampToRiver, clampBoatPos, walkRegionOf, projectToWalkable, isWalkable, clampPlayerPos, getSteerTarget, sampleWaterCurrent, LURE_PHYSICS_PROFILES, sampleWhirlpoolField, stepLurePhysics, computeLineCatenary, stepBoatHydrodynamics, getWaterStructures, sampleWaterAgitation, stepFishWaterPhysics, stepFloatingBodyPhysics, waterField, injectWaterFieldImpulse, stepWaterHeightfield, sampleWaterField
  } = Physics;
  const {
    getRankInfo, grantXp, getShopPrice, getBucketMax, getReelMult, getTensionMult, getGraceDur, getAttractRadius, getBiteMult, getValueMult, cycleOwnedLure, equipLureByIndex, activateWaterfallLever, saveProgress, loadProgress, resetSaveProgress, isRodUnlocked, isLureUnlocked, getFragmentPackIndex, isFragmentClueUnlocked, shouldShowArkBang, buyCluePack, ensureFloatingPlanks, getFloatingPlankAt, awardWoodPlank, collectFloatingPlank, deliverWoodPlanks, boardCanyonBoat, disembarkCanyonBoat, openArkIntroModal, isFragmentFound, isFragmentInstalled, getInstalledBoatStage, getCarriedFragments, isTurbineBoatComplete, getEchoDetectRadius, isFragmentConditionMet, getActiveWaterEchoes, getActiveExploreRelics, getEchoAt, collectPastFragment, startShipyardFocus, deliverPastFragments, triggerTurbineTest, buildBoatBlueprintSvg, openShipyardModal, isCartographerPresent, syncCampaignOrderProgress, discoverAmberClue, summonSovereignAtBell, ringSunkenBell, updateBellEvent, drawCartographerPortrait, openCartographerModal, inspectRuinStele, getCurrentOrderDef, advanceOrderProgress, claimOrderReward, recordBestiary, getBestiaryCounts, getDisplayTrophies, checkBestiaryMilestones, formatBestiarySeqHtml, openBestiaryModal, isModalOpen, drawRobotPortrait, showSimpleModal, closeModal, renderRodCards, hasArtifact, isArtifactEquippedOnCurrentRod, getArtifactDef, getEquippedActiveArtifactSlots, getEquippedArtifactMods, collectSanctuaryShockArtifact, renderLureCards, getOrderSubgoalsHtml, openRobotShop, openRodModal, openLureModal, openStatusModal, getAvailableFishQty, cookCampfireRecipe, renderCampfireRecipes, goToBase, openExpeditionMap,
    collectOldWoodSpot, buildOrUpgradeHouse, buildOrUpgradeTownBuilding, openTownBuildingModal, drawBaitVendorPortrait, getLureShopPrice, renderHouseInterior, enterPlayerHouse, exitPlayerHouse, sleepInHouseBed, openHouseFramePicker, selectHouseFrameFish, interactHouseChest, openHouseWardrobeModal,
    collectGrottoResource, toggleGrottoFactoryLever
  } = Systems;
  const {
    getRarityIndex, getFishSizeFactor, computeBattleRounds, getReactionWindow, getDirChangeInterval, getRoundTargetDist, advanceBattleRound, getLureBehaviorEffect, getAttractRadiusForFish, hasLureTechSynergy, getTechStepTimeout, resetTechState, getTechWindow, getEffectiveTechForFish, rollFishCatch, drawDepthSonar, updateDepthHUD, getConfidenceMult, buildStalkPlan, beginFishStalk, acquireStalkFish, acquireFishFocus, beginEffectiveAttack, getActiveTechQueue, renderTechKeysHtml, updateSincBarHUD, updateTechHUD, scareFish, triggerFishEscape, triggerFishBackoff, getSpeciesTimeWeatherMult, getBiomeSpeciesWeight, getBiomeSpeciesPool, pickSpawnPoint, pickWeightedSpecies, spawnFishes, replenishOneFish, enterShowcase, exitShowcase, checkPrematureStalkSpook, hookAndStartFight, tryJumpCrit, advanceStepBuffer, matchGenericSeq, spawnTechFloatText, clearTechFloatTexts, spawnBattleFloatText, updateTechFloatTexts, triggerTechSpecialFx, applyTechLureImpulse, registerTechInput, triggerTech
  } = Fishing;
  updateAimReqPower();

  const BoatsMod = window.WildApp.Boats;
  const boatManager = BoatsMod ? BoatsMod.boatManager : null;
  function _boatCtx() {
    return {
      game,
      audio: Audio,
      injectWaterFieldImpulse,
      spawnSplashBurst
    };
  }
  function getActiveBoatPrefab() {
    return boatManager ? boatManager.getActivePrefab(_boatCtx()) : null;
  }
  function canActiveBoatClimbWaterfall() {
    const pref = getActiveBoatPrefab();
    return Boolean(pref && pref.movement && pref.movement.canClimbWaterfall);
  }
  function selectActiveBoat(boatId, forceUnlock = false) {
    if (!boatManager) return false;
    const inst = boatManager.selectBoat(boatId, _boatCtx(), { forceUnlockForDebug: Boolean(forceUnlock) });
    if (!inst) return false;
    game.waterfallRejectTimer = 0;
    saveProgress();
    updateHUD();
    return true;
  }


  Object.defineProperty(game, 'isNight', {
    enumerable: true,
    configurable: true,
    get() { return game.timePhase === 'NIGHT'; },
    set(v) {
      const target = v ? 'NIGHT' : 'DAY';
      if (game.timePhase !== target) {
        game.timePhase = target;
        game.lightSnap = true;
      }
      syncTimeBadge();
    }
  });

  const CoreMod = window.WildApp.Core;
  const WorldSys = window.WildApp.WorldSystems;
  const _twCtx = () => ({ game, TIME_PHASES, TIME_PHASE_INFO, Audio, flashVignette, showBanner });
  function getTimePhase() { return CoreMod.getTimePhase(_twCtx()); }
  function getTimePhaseInfo(phase = getTimePhase()) { return CoreMod.getTimePhaseInfo(_twCtx(), phase); }
  function getTimePhaseBadge() { return CoreMod.getTimePhaseBadge(_twCtx()); }
  function getPhaseFaunaHint(phase = getTimePhase()) { return CoreMod.getPhaseFaunaHint(_twCtx(), phase); }
  function syncTimeBadge() { return CoreMod.syncTimeBadge(_twCtx()); }
  function setTimePhase(phase, instant = false) { return CoreMod.setTimePhase(_twCtx(), phase, instant); }
  function advanceTimePhase() { return CoreMod.advanceTimePhase(_twCtx()); }

  function getPlayerWaterRef() {
    if (isSanctuary()) {
      return !game.rodEquipped ? { x: game.boat.x, z: game.boat.z } : { x: game.aim.x, z: game.aim.z };
    }
    if (game.rodEquipped && canFishHere()) {
      return { x: game.aim.x, z: game.aim.z };
    }
    return null;
  }

  function updateHabitatBadge() {
    const el = document.getElementById('habitatBadge');
    if (!el) return;
    const ref = getPlayerWaterRef();
    if (!ref) {
      el.classList.add('hidden');
      return;
    }
    const hab = getMicroHabitat(ref.x, ref.z);
    if (!hab) {
      el.classList.add('hidden');
      return;
    }
    el.innerText = `${hab.icon} ${hab.short}`;
    el.title = `${hab.name} — ${hab.hint}`;
    el.classList.remove('hidden');
  }

  const RenderMod = window.WildApp.Render;
  const sampleCanyonLakebedY = (window.WildApp.World && window.WildApp.World.sampleCanyonLakebedY)
    ? window.WildApp.World.sampleCanyonLakebedY
    : (() => -1.68);
  const sampleSanctuaryLakebedY = (window.WildApp.World && window.WildApp.World.sampleSanctuaryLakebedY)
    ? window.WildApp.World.sampleSanctuaryLakebedY
    : (() => -2.25);
  const sampleGrottoLakebedY = (window.WildApp.World && window.WildApp.World.sampleGrottoLakebedY)
    ? window.WildApp.World.sampleGrottoLakebedY
    : (() => -2.35);
  function sampleActiveLakebedY(x, z) {
    if (isCelestialGrotto()) return sampleGrottoLakebedY(x, z);
    if (isSanctuary()) return sampleSanctuaryLakebedY(x, z);
    return sampleCanyonLakebedY(x, z);
  }
  function clampFishDepthY(x, z, desiredY) {
    const bedY = sampleActiveLakebedY(x, z);
    return Math.max(bedY + 0.34, Math.min(-0.14, desiredY));
  }

  game.glbMeshes = {};
  const GLB_MODEL_SPECS = {
    rock_1: { url: './assets/models/Rock_1.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    rock_2: { url: './assets/models/Rock_2.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    rock_3: { url: './assets/models/Rock_3.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    rock_4: { url: './assets/models/Rock_4.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    rock_5: { url: './assets/models/Rock_5.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    rock_6: { url: './assets/models/Rock_6.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    rock_7: { url: './assets/models/Rock_7.glb', paletteMap: 'gray_rock', targetHeight: 1.0, uvScale: 1.1 },
    cactus_1: { url: './assets/models/Cactus_1.glb', paletteMap: 'cactus', targetHeight: 1.85, windStrength: 0.22, windExp: 1.85, uvScale: 1.4 },
    cactus_2: { url: './assets/models/Cactus_2.glb', paletteMap: 'cactus', targetHeight: 1.65, windStrength: 0.24, windExp: 1.8, uvScale: 1.4 },
    cactus_3: { url: './assets/models/Cactus_3.glb', paletteMap: 'cactus', targetHeight: 1.55, windStrength: 0.24, windExp: 1.8, uvScale: 1.4 },
    cactus_4: { url: './assets/models/Cactus_4.glb', paletteMap: 'cactus', targetHeight: 2.05, windStrength: 0.20, windExp: 1.9, uvScale: 1.4 },
    cactus_5: { url: './assets/models/Cactus_5.glb', paletteMap: 'cactus', targetHeight: 1.45, windStrength: 0.26, windExp: 1.75, uvScale: 1.4 },
    cactus_flower_5: { url: './assets/models/CactusFlowers_5.glb', paletteMap: 'cactus', targetHeight: 1.38, windStrength: 0.28, windExp: 1.7, uvScale: 1.4 },
    plant_1: { url: './assets/models/Plant_1.glb', paletteMap: 'xerophyte', targetHeight: 0.85, windStrength: 0.58, windExp: 1.4, uvScale: 1.5 },
    plant_2: { url: './assets/models/Plant_2.glb', paletteMap: 'xerophyte', targetHeight: 0.92, windStrength: 0.54, windExp: 1.45, uvScale: 1.5 },
    plant_3: { url: './assets/models/Plant_3.glb', paletteMap: 'xerophyte', targetHeight: 0.72, windStrength: 0.62, windExp: 1.35, uvScale: 1.5 },
    plant_4: { url: './assets/models/Plant_4.glb', paletteMap: 'xerophyte', targetHeight: 0.78, windStrength: 0.56, windExp: 1.4, uvScale: 1.5 },
    plant_5: { url: './assets/models/Plant_5.glb', paletteMap: 'xerophyte', targetHeight: 0.68, windStrength: 0.60, windExp: 1.4, uvScale: 1.5 },
    bush_1: { url: './assets/models/Bush_1.glb', paletteMap: 'dry_bush', targetHeight: 0.95, windStrength: 0.52, windExp: 1.45, uvScale: 1.3 },
    bush_2: { url: './assets/models/Bush_2.glb', paletteMap: 'dry_bush', targetHeight: 0.88, windStrength: 0.54, windExp: 1.45, uvScale: 1.3 },
    grass: { url: './assets/models/Grass.glb', paletteMap: 'dry_bush', targetHeight: 0.56, windStrength: 0.85, windExp: 1.3, uvScale: 1.6 },
    grass_short: { url: './assets/models/Grass_Short.glb', paletteMap: 'dry_bush', targetHeight: 0.36, windStrength: 0.85, windExp: 1.25, uvScale: 1.6 }
  };
  if (RenderMod && RenderMod.loadGlbCatalog) {
    window.WildApp.glbReady = RenderMod.loadGlbCatalog(gl, GLB_MODEL_SPECS).then((loaded) => {
      game.glbMeshes = loaded || {};
      return game.glbMeshes;
    });
  } else {
    window.WildApp.glbReady = Promise.resolve({});
  }

  // Deterministic PRNG & precomputed GPU-instanced placement tables for GLB rocks, xerophytes & underwater fauna
  const _scenePrng = (() => {
    let s = 918273;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  })();
  const _rockKeys = ['rock_1', 'rock_2', 'rock_3', 'rock_4', 'rock_5', 'rock_6', 'rock_7'];
  const _cactusKeys = ['cactus_1', 'cactus_2', 'cactus_3', 'cactus_4', 'cactus_5', 'cactus_flower_5'];
  const _plantKeys = ['plant_1', 'plant_2', 'plant_3', 'plant_4', 'plant_5'];
  const _bushKeys = ['bush_1', 'bush_2'];
  const _grassKeys = ['grass', 'grass_short'];

  const _mkInstMat = (x, y, z, yaw, sx, sy, sz, rx = 0, rz = 0) => {
    let m = M.mul(M.tr(x, y, z), M.ry(yaw));
    if (rx) m = M.mul(m, M.rx(rx));
    if (rz) m = M.mul(m, M.rz(rz));
    return M.mul(m, M.sc(sx, sy, sz));
  };
  const _pushBatch = (map, key, entry) => {
    if (!map[key]) map[key] = [];
    map[key].push(entry);
  };
  const isCampPropClear = (x, z, pad = 0.65) => {
    if (x < 4.5) return false; // water / pier stairs
    // Cliff-rim coping & frontier fence strip
    if (x >= 3.8 && x <= 4.9 + pad * 0.4 && Math.abs(z) < 9.8 + pad) return false;
    // House lot [13.2..18.2, 3.2..8.2]
    if (x >= 12.6 - pad && x <= 18.8 + pad && z >= 2.6 - pad && z <= 8.8 + pad) return false;
    // Main walking trails & outpost plazas
    if (x >= 4.0 && x <= 25.0 && Math.abs(z) < 1.55 + pad * 0.6) return false; // E-W central road & pier gate
    if (x >= 7.0 && x <= 13.8 && z >= -6.8 - pad && z <= 8.6 + pad) return false; // N-S camp spine
    if (x >= 3.8 && x <= 10.6 && Math.abs(z + 2.0) < 1.25 + pad * 0.5) return false; // Bucket spur
    if (x >= 4.8 && x <= 10.6 && z >= -7.8 - pad && z <= -3.4 + pad) return false; // Shipyard -> Ark north plaza
    if (x >= 4.8 && x <= 11.4 && z >= 1.2 - pad && z <= 7.8 + pad) return false; // Vesper -> Bestiary -> Windmill west loop
    // Key camp landmarks
    if (Math.hypot(x - CAMPFIRE_POS.x, z - CAMPFIRE_POS.z) < 2.05 + pad) return false;
    if (Math.hypot(x - ROBOT_POS.x, z - ROBOT_POS.z) < 2.15 + pad) return false;
    if (Math.hypot(x - 12.60, z + 6.10) < 2.45 + pad) return false; // Tent
    if (Math.hypot(x - 8.55, z - 7.60) < 2.55 + pad) return false; // Windmill & courtyard
    if (Math.hypot(x - 7.45, z + 5.25) < 2.15 + pad) return false; // Shipyard / Blueprint
    if (Math.hypot(x - CARTOGRAPHER_POS.x, z - CARTOGRAPHER_POS.z) < 2.10 + pad) return false;
    if (Math.hypot(x - TROPHY_POS.x, z - TROPHY_POS.z) < 2.05 + pad) return false;
    if (x >= 12.4 && x <= 17.0 && z >= 1.8 && z <= 4.0) return false; // House front door path
    return true;
  };
  const isLakeObstClear = (x, z, pad = 0.8) => {
    const obs = (Data && Data.CANYON_LAKE_OBSTACLES) || [];
    for (let i = 0; i < obs.length; i++) {
      if (Math.hypot(x - obs[i].x, z - obs[i].z) < obs[i].r + pad) return false;
    }
    return true;
  };

  const canyonRockBatches = {};
  const canyonBedRockBatches = {};
  const canyonFloraBatches = {};
  const canyonShadowRocks = [];
  const canyonShadowCacti = [];
  const sancBedRockBatches = {};
  const grottoBedRockBatches = {};
  const _rockOutcrops = [];

  const _addSurfaceRock = (x, y, z, sMin, sMax, castShadow = false) => {
    const key = _rockKeys[Math.floor(_scenePrng() * _rockKeys.length)];
    const h = sMin + _scenePrng() * (sMax - sMin);
    const sx = h * (0.9 + _scenePrng() * 0.45);
    const sz = h * (0.9 + _scenePrng() * 0.45);
    const sy = h * (0.65 + _scenePrng() * 0.45);
    const gShade = 0.86 + _scenePrng() * 0.20;
    const warm = (_scenePrng() - 0.5) * 0.05;
    const mat = _mkInstMat(x, y - 0.08 * sy, z, _scenePrng() * 6.283, sx, sy, sz, (_scenePrng() - 0.5) * 0.14, (_scenePrng() - 0.5) * 0.14);
    _pushBatch(canyonRockBatches, key, { mat, tint: [gShade + warm, gShade, gShade - warm + 0.02] });
    if (castShadow && canyonShadowRocks.length < 20) canyonShadowRocks.push({ key, mat });
    return { x, y, z, h };
  };

  // Camp & trail border gray rock clusters + cobbles
  [
    [5.4, 1.31, -8.8], [7.2, 1.31, -9.6], [14.8, 1.31, -9.4], [18.4, 1.31, -8.8],
    [18.8, 1.31, -3.4], [18.6, 1.31, 1.8], [18.9, 1.31, 9.6], [13.2, 1.31, 9.8],
    [5.2, 1.31, 8.8], [5.4, 1.31, 3.6], [5.2, 1.31, -4.4], [6.6, 1.31, -5.8],
    [20.8, 1.31, -2.5], [22.4, 1.31, -2.8], [20.9, 1.31, 2.9], [23.2, 1.31, 2.6]
  ].forEach(([rx, ry, rz]) => {
    if (!isCampPropClear(rx, rz, 0.2)) return;
    _rockOutcrops.push(_addSurfaceRock(rx, ry, rz, 0.65, 1.25, true));
    // Companion smaller gray stones around boulder
    for (let k = 0; k < 2; k++) {
      const cx = rx + (_scenePrng() - 0.5) * 1.4;
      const cz = rz + (_scenePrng() - 0.5) * 1.4;
      if (isCampPropClear(cx, cz, 0.1)) _addSurfaceRock(cx, ry, cz, 0.24, 0.52, false);
    }
  });
  // Small trailside gray cobbles
  for (let i = 0; i < 18; i++) {
    const tx = 5.4 + _scenePrng() * 14.5;
    const side = i % 2 === 0 ? 1 : -1;
    const tz = side * (1.55 + _scenePrng() * 0.45);
    if (isCampPropClear(tx, tz, 0.0)) _addSurfaceRock(tx, 1.31, tz, 0.22, 0.40, false);
  }
  // Shoreline, waterfall gorge, Moonflow Islet, and cliff-base gray crags
  [
    [-35.4, -0.5, -14.0, 1.2, 2.1], [-35.8, -0.5, -7.2, 1.3, 2.2], [-35.6, -0.5, 2.2, 1.2, 2.0],
    [-35.5, -0.5, 12.6, 1.3, 2.2], [-32.0, -0.5, 19.8, 1.4, 2.3], [-21.5, -0.5, 20.2, 1.2, 2.1],
    [-12.4, -0.5, 20.0, 1.3, 2.1], [-10.2, -0.4, -19.2, 1.3, 2.2], [-0.4, -0.4, -18.8, 1.2, 2.0],
    [0.8, -0.4, -12.6, 1.0, 1.8], [0.8, -0.4, 12.6, 1.0, 1.8], [1.4, -0.4, 19.2, 1.2, 2.0],
    [3.8, -0.35, -3.5, 0.65, 1.05], [3.8, -0.35, 3.6, 0.65, 1.05],
    [-8.6, -0.4, -18.4, 1.0, 1.65], [-1.8, -0.4, -18.4, 1.0, 1.65],
    // Moonflow islet rocky fringe
    [-15.4, -0.15, 2.2, 0.55, 0.95], [-18.2, -0.15, 4.7, 0.55, 0.95],
    [-20.6, -0.15, 1.6, 0.60, 1.05], [-17.4, -0.15, -0.7, 0.50, 0.88],
    // Cliff-top boulders along north ridge
    [-28.5, 3.41, -21.2, 0.7, 1.2], [-15.8, 3.41, -21.0, 0.7, 1.2], [8.8, 4.21, -21.4, 0.8, 1.35]
  ].forEach(([rx, ry, rz, s0, s1]) => {
    _addSurfaceRock(rx, ry, rz, s0, s1, Math.abs(rx) < 22 && ry > -0.6);
  });

  // Submerged Map 1.0 lakebed gray rocks (partially buried in sandbars, crevices & shallow shelves)
  for (let i = 0; i < 68; i++) {
    const bx = -34.4 + _scenePrng() * 34.0;
    const bz = -18.0 + _scenePrng() * 36.0;
    if (!isLakeObstClear(bx, bz, 0.90)) continue;
    const by = sampleCanyonLakebedY(bx, bz);
    const key = _rockKeys[Math.floor(_scenePrng() * _rockKeys.length)];
    const h = 0.34 + _scenePrng() * 1.15;
    const syScale = h * (0.58 + _scenePrng() * 0.35);
    const embedY = Math.min(by - 0.22 * h, -0.50 - syScale * 0.42);
    const shade = 0.74 + _scenePrng() * 0.22;
    const mat = _mkInstMat(bx, embedY, bz, _scenePrng() * 6.283, h * (0.95 + _scenePrng() * 0.5), syScale, h * (0.95 + _scenePrng() * 0.5));
    _pushBatch(canyonBedRockBatches, key, { mat, tint: [shade * 0.94, shade, shade * 1.05] });
  }

  // Xerophytic vegetation (cacti, agaves/succulents, dry bushes, dry grass) — clustered naturally around rocks & camp edges
  const _addFlora = (key, x, y, z, scaleMul = 1.0, castShadow = false) => {
    const s = scaleMul * (0.82 + _scenePrng() * 0.42);
    const yaw = _scenePrng() * 6.283;
    const mat = _mkInstMat(x, y - 0.02, z, yaw, s, s * (0.9 + _scenePrng() * 0.25), s);
    const tv = 0.90 + _scenePrng() * 0.18;
    _pushBatch(canyonFloraBatches, key, { mat, tint: [tv, tv * (0.96 + _scenePrng() * 0.06), tv * 0.95] });
    if (castShadow && canyonShadowCacti.length < 14) canyonShadowCacti.push({ key, mat });
  };

  // Camp border botanical clusters around rock outcrops
  _rockOutcrops.forEach((ro, idx) => {
    if (idx % 2 === 0) {
      const ck = _cactusKeys[idx % _cactusKeys.length];
      const ox = ro.x + (_scenePrng() - 0.5) * 1.8;
      const oz = ro.z + (_scenePrng() - 0.5) * 1.8;
      if (isCampPropClear(ox, oz, 0.2)) _addFlora(ck, ox, 1.31, oz, 0.85 + _scenePrng() * 0.35, true);
    }
    const bk = _bushKeys[idx % _bushKeys.length];
    const bx = ro.x + (_scenePrng() - 0.5) * 2.1;
    const bz = ro.z + (_scenePrng() - 0.5) * 2.1;
    if (isCampPropClear(bx, bz, 0.15)) _addFlora(bk, bx, 1.31, bz, 0.85 + _scenePrng() * 0.35, false);
    for (let j = 0; j < 2; j++) {
      const pk = _plantKeys[Math.floor(_scenePrng() * _plantKeys.length)];
      const px = ro.x + (_scenePrng() - 0.5) * 2.6;
      const pz = ro.z + (_scenePrng() - 0.5) * 2.6;
      if (isCampPropClear(px, pz, 0.05)) _addFlora(pk, px, 1.31, pz, 0.8 + _scenePrng() * 0.4, false);
    }
  });
  // Additional camp meadow & east frontier pass xerophytes & dry grass tufts
  for (let i = 0; i < 62; i++) {
    const x = 4.9 + _scenePrng() * 19.2;
    const z = -9.8 + _scenePrng() * 19.6;
    if (x > 19.2 && Math.abs(z) > 3.1) continue;
    if (!isCampPropClear(x, z, 0.08)) continue;
    const roll = _scenePrng();
    const key = roll < 0.14
      ? _cactusKeys[Math.floor(_scenePrng() * _cactusKeys.length)]
      : (roll < 0.42
        ? _plantKeys[Math.floor(_scenePrng() * _plantKeys.length)]
        : (roll < 0.64
          ? _bushKeys[Math.floor(_scenePrng() * _bushKeys.length)]
          : _grassKeys[Math.floor(_scenePrng() * _grassKeys.length)]));
    _addFlora(key, x, 1.31, z, 0.78 + _scenePrng() * 0.42, roll < 0.14);
  }
  // North/south/west/east cliff ledges overlooking the lagoon
  [
    [-31.5, 3.41, -21.0], [-24.2, 3.41, -20.8], [-16.8, 3.41, -20.9], [-12.8, 3.41, -21.1],
    [4.6, 4.21, -21.2], [11.2, 4.21, -21.4], [17.4, 4.21, -21.0],
    [-26.0, 3.55, 22.0], [-18.4, 3.55, 22.4], [-14.2, 3.55, 22.2], [7.2, 3.85, 22.1], [14.8, 3.85, 22.4],
    [-37.8, 2.70, -13.2], [-37.6, 2.70, -2.5], [-37.8, 2.70, 2.2], [-37.6, 2.70, 12.2],
    [22.4, 4.22, -9.8], [22.8, 4.22, -5.2], [22.6, 4.15, 6.4], [22.4, 4.15, 10.6]
  ].forEach(([lx, ly, lz], li) => {
    _addFlora(_cactusKeys[li % _cactusKeys.length], lx, ly, lz, 1.05, false);
    _addFlora(_bushKeys[li % _bushKeys.length], lx + 1.1, ly, lz + 0.3, 1.0, false);
    _addFlora(_grassKeys[li % _grassKeys.length], lx - 0.9, ly, lz - 0.2, 1.1, false);
  });
  // Organic Moonflow Islet xerophytes & tufts (clear of central tree & banner)
  [
    [-16.4, 0.42, 3.1, 'plant_1'], [-19.4, 0.42, 2.8, 'plant_3'],
    [-19.2, 0.42, 0.8, 'grass'], [-16.6, 0.42, 1.0, 'grass_short'],
    [-17.8, 0.42, 3.6, 'bush_2']
  ].forEach(([ix, iy, iz, ik]) => _addFlora(ik, ix, iy, iz, 0.72, false));

  // Area 1.1 (sunken_bell) & Area 2.0 (celestial_grotto) submerged gray rocks (~20 each)
  for (let i = 0; i < 20; i++) {
    const sx = -20.5 + _scenePrng() * 32.0;
    const sz = -16.5 + _scenePrng() * 28.0;
    const key = _rockKeys[Math.floor(_scenePrng() * _rockKeys.length)];
    const h = 0.42 + _scenePrng() * 1.15;
    const sh = 0.72 + _scenePrng() * 0.22;
    _pushBatch(sancBedRockBatches, key, {
      mat: _mkInstMat(sx, -1.78 - 0.08 * h, sz, _scenePrng() * 6.283, h * 1.1, h * 0.75, h * 1.05),
      tint: [sh * 0.86, sh * 0.96, sh * 0.90]
    });
  }
  for (let i = 0; i < 20; i++) {
    const gx = -17.5 + _scenePrng() * 30.0;
    const gz = -13.5 + _scenePrng() * 24.5;
    const key = _rockKeys[Math.floor(_scenePrng() * _rockKeys.length)];
    const h = 0.42 + _scenePrng() * 1.15;
    const sh = 0.70 + _scenePrng() * 0.24;
    _pushBatch(grottoBedRockBatches, key, {
      mat: _mkInstMat(gx, -1.68 - 0.08 * h, gz, _scenePrng() * 6.283, h * 1.1, h * 0.75, h * 1.05),
      tint: [sh * 0.82, sh * 0.90, sh * 1.08]
    });
  }

  // Ambient Map 1.0 living lake ecosystem (non-catchable boids minnow schools, surface leaps, benthic crabs, nocturnal wisps & shore birds)
  const lakeEcosystem = (WorldSys && WorldSys.createLakeEcosystemState)
    ? WorldSys.createLakeEcosystemState()
    : null;
  game.lakeEcosystem = lakeEcosystem;

  const _waterFxCtx = () => ({
    game, MICRO_HABITATS, GROTTO_WHIRLPOOL_POS, Audio,
    isCanyon, isSanctuary, isCelestialGrotto, isOctopusArena, isSailingBoat,
    getCamYaw: () => (fpMode ? fpYaw : camYaw),
    injectWaterFieldImpulse, stepFloatingBodyPhysics, getWaterStructures, sampleWaterCurrent,
    isSanctuarySpotBlocked, collectAmbientFloater, spawnSplashBurst, getTrailPebbles
  });
  function spawnWaterSign(x, z, kind = 'prism', opts = {}) { return WorldSys.spawnWaterSign(_waterFxCtx(), x, z, kind, opts); }
  function calcWaterPan(x, z) { return WorldSys.calcWaterPan(_waterFxCtx(), x, z); }
  function pushWaterImpulse(x, z, strength = 0.75, speed = 1.15) { return WorldSys.pushWaterImpulse(_waterFxCtx(), x, z, strength, speed); }
  function stepWaterImpulses(dt) { return WorldSys.stepWaterImpulses(_waterFxCtx(), dt); }
  function getAmbientFloaters(biome = game.biome) { return WorldSys.getAmbientFloaters(_waterFxCtx(), biome); }

  const HIDDEN_FISH_ROUTES = {
    canyon: {
      ruins_abyss: [[-14.6, -2.5], [-12.2, 0.4], [-14.2, 3.8], [-15.2, 0.8]],
      golem_pool:  [[-5.8, -8.2], [-9.4, -7.8], [-10.4, -5.6], [-6.8, -6.2]],
      south_cove:  [[-4.8, 6.2], [-7.6, 7.6], [-10.2, 6.8], [-6.4, 5.2]]
    },
    sunken_bell: {
      colonnade:   [[-19.8, -11.5], [-16.5, -6.0], [-19.4, 1.5], [-15.8, 4.8]],
      arch_under:  [[2.2, -13.8], [6.8, -14.8], [9.5, -11.2], [4.5, -9.4]],
      bell_trench: [[-12.8, -12.5], [-6.2, -12.2], [-5.8, -5.2], [-12.6, -5.4]]
    },
    celestial_grotto: {
      reactor_edge: [[3.5, -11.8], [9.8, -11.5], [10.6, -4.5], [4.2, -4.2]],
      whirl_rim:    [[-15.2, -11.5], [-8.2, -11.8], [-7.4, -4.5], [-14.8, -4.2]],
      crystal_nook: [[9.8, -4.8], [14.2, 0.8], [13.4, 6.8], [9.6, 4.2]]
    }
  };

  function wrapAngleRad(a) { return CoreMod.wrapAngleRad(a); }

  function assignHiddenRouteForFish(f, biome) {
    const b = biome === 'sunken_bell' ? 'sunken_bell' : (biome === 'celestial_grotto' ? 'celestial_grotto' : 'canyon');
    const map = HIDDEN_FISH_ROUTES[b];
    if (!map) return null;
    const keys = Object.keys(map);
    if (f.sp && f.sp.zone && map[f.sp.zone]) return map[f.sp.zone];
    if (b === 'canyon') {
      if (f.habitat === 'ABYSS') return map.ruins_abyss;
      if (f.habitat === 'SHALLOWS') return map.golem_pool;
      return map.south_cove;
    }
    if (b === 'sunken_bell') {
      if (f.habitat === 'ROCKY') return map.colonnade;
      if (f.habitat === 'SHALLOWS') return map.arch_under;
      return map.bell_trench;
    }
    if (f.habitat === 'ROCKY') return map.reactor_edge;
    if (f.habitat === 'ABYSS') return map.whirl_rim;
    return map.crystal_nook || map[keys[0]];
  }

  function stepFishOrganicRoute(f, dt, t, zone, biome) {
    if (f.heading === undefined) f.heading = (f.dir >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.7;
    if (f.turnVel === undefined) f.turnVel = 0;
    if (f.arcTimer === undefined) f.arcTimer = 1.8 + Math.random() * 2.5;
    if (f.arcBias === undefined) f.arcBias = (Math.random() < 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45);
    if (f.forageCd === undefined) f.forageCd = 3.5 + Math.random() * 5.0;
    if (f.forageTimer === undefined) f.forageTimer = 0;

    const isSecretTier = Boolean(
      f.isLegendary ||
      (f.sp && (f.sp.type === 'LENDÁRIO' || f.sp.type === 'ÉPICO' || f.sp.type === 'RARO'))
    );
    if (isSecretTier && (!f.hiddenRoute || f.routeBiome !== biome)) {
      f.hiddenRoute = assignHiddenRouteForFish(f, biome);
      f.routeBiome = biome;
      f.routeIdx = Math.floor(Math.random() * (f.hiddenRoute ? f.hiddenRoute.length : 1));
    }

    // Brief foraging pauses (slow down, nibble/turn gently in place)
    if (f.forageTimer > 0) {
      f.forageTimer = Math.max(0, f.forageTimer - dt);
    } else {
      f.forageCd -= dt;
      if (f.forageCd <= 0) {
        f.forageTimer = 0.75 + Math.random() * 0.85;
        f.forageCd = 4.5 + Math.random() * 5.5;
        f.arcBias = (Math.random() < 0.5 ? 1 : -1) * (0.40 + Math.random() * 0.55);
      }
    }

    let desiredTurn = 0;
    if (f.hiddenRoute && f.hiddenRoute.length > 0) {
      const wp = f.hiddenRoute[f.routeIdx % f.hiddenRoute.length];
      const dx = wp[0] - f.x;
      const dz = wp[1] - f.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.35) {
        f.routeIdx = (f.routeIdx + 1) % f.hiddenRoute.length;
      }
      const targetAng = Math.atan2(dz, dx) + Math.sin(t * 0.95 + f.phase) * 0.34;
      const diff = wrapAngleRad(targetAng - f.heading);
      desiredTurn = Math.max(-1.65, Math.min(1.65, diff * 1.9));
    } else {
      f.arcTimer -= dt;
      if (f.arcTimer <= 0) {
        f.arcTimer = 2.0 + Math.random() * 2.8;
        f.arcBias = (Math.random() < 0.5 ? 1 : -1) * (0.32 + Math.random() * 0.62);
      }
      const weave = Math.sin(t * 0.85 + f.phase) * 0.48 + Math.cos(t * 0.42 + f.phase * 1.7) * 0.28;
      desiredTurn = f.arcBias * 0.75 + weave;

      // Softly steer back inside zone bounds before hitting edges
      const margin = 1.15;
      const cx = (zone.minX + zone.maxX) * 0.5;
      const cz = (zone.minZ + zone.maxZ) * 0.5;
      if (f.x < zone.minX + margin || f.x > zone.maxX - margin || f.z < zone.minZ + margin || f.z > zone.maxZ - margin) {
        const toCenter = Math.atan2(cz - f.z, cx - f.x);
        const diff = wrapAngleRad(toCenter - f.heading);
        desiredTurn = Math.max(-2.1, Math.min(2.1, diff * 2.4));
      }
    }

    const turnRate = f.forageTimer > 0 ? desiredTurn * 0.45 : desiredTurn;
    f.turnVel += (turnRate - f.turnVel) * Math.min(1, dt * 3.8);
    f.heading = wrapAngleRad(f.heading + f.turnVel * dt);

    const baseSpd = (f.sp && f.sp.speed ? f.sp.speed : 1.0) * 0.34;
    const spdMult = f.forageTimer > 0 ? 0.16 : (0.85 + 0.22 * Math.sin(t * 0.7 + f.phase));
    const spd = baseSpd * spdMult;
    f.x += Math.cos(f.heading) * spd * dt;
    f.z += Math.sin(f.heading) * spd * dt;
    f.dir = Math.cos(f.heading) >= 0 ? 1 : -1;
  }

  function collectAmbientFloater(fl) {
    if (!fl || fl.collected) return false;
    fl.collected = true;
    game.houseOldWood = (game.houseOldWood || 0) + 1;
    grantXp(18, 'ambient_wood');
    if (Audio.playClueChime) Audio.playClueChime();
    else Audio.playUiBlip(820);
    spawnSplashBurst(fl.x, 0.12, fl.z, 10, [1.0, 0.84, 0.36], 2.1, 'star');
    pushWaterImpulse(fl.x, fl.z, 0.72, 1.3);
    flashVignette('#f59e0b', 0.22);
    showBanner(`🪵 Madeira Flutuante coletada! (+1 Madeira Antiga • +18 XP)`, 2.2);
    saveProgress();
    updateHUD();
    return true;
  }

  function getTrailPebbles() {
    if (!game.trailPebbles && meshes && Array.isArray(meshes.trailPebbleSpecs)) {
      game.trailPebbles = meshes.trailPebbleSpecs.map(s => ({
        x: s.x, y: s.y, z: s.z, rx: s.rx, ry: s.ry, rz: s.rz, rot: s.rot, tint: s.tint,
        tiltX: 0, tiltZ: 0, velX: 0, velZ: 0, hopY: 0, cd: 0
      }));
    }
    return game.trailPebbles || [];
  }

  function updateTrailPebbles(dt) { return WorldSys.updateTrailPebbles(_waterFxCtx(), dt); }
  function updateAmbientFloaters(dt, t) { return WorldSys.updateAmbientFloaters(_waterFxCtx(), dt, t); }
  function updateWaterStructures(dt, t) { return WorldSys.updateWaterStructures(_waterFxCtx(), dt, t); }
  function updateWaterSigns(dt) { return WorldSys.updateWaterSigns(_waterFxCtx(), dt); }

  let camYaw = 0.44, camPitch = 0.38, camDist = 12.6, camTarget = [-2.2, 0.9, -0.8], camPreset = 0, camFov = 50;
  let fpMode = false, lastThirdPreset = 0, fpYaw = 1.38, fpPitch = -0.30;

  function lerpAngle(a, b, k) { return CoreMod.lerpAngle(a, b, k); }

  const _camCtx = () => ({
    game,
    cam: { camYaw, camPitch, camDist, camTarget, fpMode, fpYaw, fpPitch },
    canvas,
    isSanctuary,
    isCelestialGrotto,
    isSailingBoat,
    getBiomeCfg,
    clampToRiver
  });
  const CAMP_EXTRA_LANTERNS = [
    [4.18, 2.64, -0.88, 5.2, 2],
    [4.18, 2.64,  0.88, 5.2, 2],
    [1.28, 1.40, -5.00, 4.8, 3],
    [1.28, 1.40,  4.60, 4.8, 3],
    [1.02, 1.42,  5.72, 4.6, 3],
    [7.30, 2.26,  1.84, 4.8, 3],
    [11.42, 2.24, -4.74, 4.8, 3],
    [5.14, 2.57,  5.20, 5.2, 3]
  ];

  function getCameraPose(t = 0, sx = 0, sy = 0) { return CoreMod.getCameraPose(_camCtx(), t, sx, sy); }

  function applyCamPreset(p) {
    camPreset = p;
    game.camRestoreTimer = 0;
    const btn = document.getElementById('btnCamPreset');
    if (p === 3) {
      fpMode = true;
      if (game.rodEquipped && game.state === 'IDLE') { fpYaw = 1.38; fpPitch = -0.30; }
      btn.innerText = '👁️ 1ª Pessoa';
    } else {
      fpMode = false;
      lastThirdPreset = p;
      if (p === 0) { camYaw = 0.44; camPitch = 0.54; camDist = 12.2; camTarget = [-2.4, 1.05, -0.7]; }
      else if (p === 1) { camYaw = -0.45; camPitch = 0.58; camDist = 13.6; camTarget = [-3.6, 1.25, -2.4]; }
      else { camYaw = 2.45; camPitch = 0.46; camDist = 9.2; camTarget = [6.3, 2.0, -0.5]; }
      btn.innerText = '🎥 Câmera';
    }
  }

  function toggleFirstPerson() {
    applyCamPreset(fpMode ? lastThirdPreset : 3);
    Audio.playUiBlip(fpMode ? 760 : 580);
    showBanner(fpMode ? '👁️ 1ª Pessoa (Arraste p/ olhar, Espaço p/ lançar)' : '🎥 3ª Pessoa', 1.5);
    updateHUD();
  }

  const UIMod = window.WildApp.UI;
  function flashVignette(color, sec = 0.28) { return UIMod.flashVignette(game, color, sec); }
  function triggerImpactFlash(kind = 'gold', dur = 0.36) { return UIMod.triggerImpactFlash(game, kind, dur); }

  // --- Progressão Sequencial, Tábuas de Madeira, Pistas (3+3+3+1) & Barco Navegável 1.0 ---

  // --- Fragmentos do Passado & Estaleiro do Ark (Barco com 2 Turbinas) ---

  function spawnSplashBurst(x, y, z, count = 10, tint = [0.85, 0.96, 1.0], vyBase = 2.2, kind = 'drop') {
    if (kind === 'drop' && y <= 0.35 && count >= 3) {
      pushWaterImpulse(x, z, Math.min(1.2, 0.35 + count * 0.06), 1.05);
    }
    if (RenderMod.emitGpuParticleBurst && gpuParticleProg) {
      const tGpu = game._renderTime !== undefined ? game._renderTime : ((performance.now() % 628318) * 0.001);
      RenderMod.emitGpuParticleBurst(gl, {
        x, y: y + 0.08, z,
        vy: vyBase,
        spread: 1.85,
        count: Math.min(24, count * 2),
        life: 0.72,
        size: kind === 'star' ? 0.28 : 0.22,
        time: tGpu,
        color: tint,
      });
    }
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 0.7 + Math.random() * 1.5;
      game.particles.push({
        x, y: y + 0.08, z,
        vx: Math.cos(ang) * spd, vy: vyBase + Math.random() * 1.8, vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.25, maxLife: 0.8, tint,
        drop: kind === 'drop', star: kind === 'star'
      });
    }
  }

  function hideBanner() { return UIMod.hideBanner(game); }
  function showBanner(txt) { return UIMod.showBanner(game, txt); }


  function applyGfxMode(mode) {
    const valid = mode === 'PS1_CLASSIC' || mode === 'CLEAN_HD' ? mode : 'HD_RETRO';
    game.gfxMode = valid;
    game.ps1Filter = valid !== 'CLEAN_HD';
    if (valid === 'PS1_CLASSIC') {
      canvas.width = 320; canvas.height = 180;
      canvas.classList.add('pixelated');
      document.getElementById('btnPs1').innerText = '📺 Visual: PS1 Clássico';
    } else if (valid === 'CLEAN_HD') {
      canvas.width = 960; canvas.height = 540;
      canvas.classList.remove('pixelated');
      document.getElementById('btnPs1').innerText = '🎨 Visual: Aquarela Limpa';
    } else {
      canvas.width = 960; canvas.height = 540;
      canvas.classList.remove('pixelated');
      document.getElementById('btnPs1').innerText = '🎨 Visual: Aquarela WA3';
    }
    if (typeof tex !== 'undefined' && tex && typeof tex.setFilterMode === 'function') {
      tex.setFilterMode(valid !== 'PS1_CLASSIC');
    }
    const crtEl = document.getElementById('crtOverlay');
    if (crtEl) {
      crtEl.classList.toggle('hidden', valid === 'CLEAN_HD');
      crtEl.classList.toggle('crt-classic', valid === 'PS1_CLASSIC');
      crtEl.classList.toggle('crt-watercolor', valid === 'HD_RETRO');
    }
  }


  // === 3D HOUSE INTERIOR LAYOUT & COLLISIONS ===
  const HOUSE_INT_BOUNDS = { minX: -3.22, maxX: 3.22, minZ: -2.42, maxZ: 2.66 };
  const HOUSE_INT_SPOTS = {
    bed:    { x: -2.35, z: -0.45, standX: -1.10, standZ: -0.25 },
    chest:  { x:  2.65, z:  0.20, standX:  1.65, standZ:  0.20 },
    frame:  { x:  1.05, z: -2.75, standX:  1.05, standZ: -2.10 },
    heater: { x:  2.68, z: -2.18, standX:  1.78, standZ: -1.55 },
    window: { x: -1.75, z: -2.75, standX: -1.55, standZ: -2.05 },
    door:   { x:  0.00, z:  2.72, standX:  0.00, standZ:  2.35 }
  };
  const HOUSE_INT_RECTS = [
    { minX: -3.35, maxX: -1.35, minZ: -1.72, maxZ: 0.85 }, // straw bed
    { minX: -1.45, maxX: -0.60, minZ: -1.72, maxZ: -0.92 }, // nightstand
    { minX:  2.02, maxX:  3.35, minZ: -0.62, maxZ: 1.02 }, // wooden chest
    { minX:  1.95, maxX:  3.40, minZ: -2.85, maxZ: -1.48 } // antique heater hearth
  ];
  function clampHousePlayerPos(nx, nz) {
    let x = Math.max(HOUSE_INT_BOUNDS.minX, Math.min(HOUSE_INT_BOUNDS.maxX, nx));
    let z = Math.max(HOUSE_INT_BOUNDS.minZ, Math.min(HOUSE_INT_BOUNDS.maxZ, nz));
    const r = 0.28;
    for (let i = 0; i < HOUSE_INT_RECTS.length; i++) {
      const b = HOUSE_INT_RECTS[i];
      if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) {
        const dl = Math.abs(x - (b.minX - r));
        const dr = Math.abs((b.maxX + r) - x);
        const dt = Math.abs(z - (b.minZ - r));
        const db = Math.abs((b.maxZ + r) - z);
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) x = b.minX - r;
        else if (m === dr) x = b.maxX + r;
        else if (m === dt) z = b.minZ - r;
        else z = b.maxZ + r;
      }
    }
    return {
      x: Math.max(HOUSE_INT_BOUNDS.minX, Math.min(HOUSE_INT_BOUNDS.maxX, x)),
      z: Math.max(HOUSE_INT_BOUNDS.minZ, Math.min(HOUSE_INT_BOUNDS.maxZ, z))
    };
  }
  function isHousePickerOpen() {
    const p = document.getElementById('houseFramePicker');
    return Boolean(p && !p.classList.contains('hidden'));
  }

  function getActiveInteract() {
    if (game.inHouse) {
      if (isHousePickerOpen()) return null;
      const px = game.player.x, pz = game.player.z;
      const candsH = [];
      const dBed = Math.hypot(px - HOUSE_INT_SPOTS.bed.x, pz - HOUSE_INT_SPOTS.bed.z);
      const dChest = Math.hypot(px - HOUSE_INT_SPOTS.chest.x, pz - HOUSE_INT_SPOTS.chest.z);
      const dFrame = Math.hypot(px - HOUSE_INT_SPOTS.frame.x, pz - HOUSE_INT_SPOTS.frame.z);
      const dHeater = Math.hypot(px - HOUSE_INT_SPOTS.heater.x, pz - HOUSE_INT_SPOTS.heater.z);
      const dWin = Math.hypot(px - HOUSE_INT_SPOTS.window.x, pz - HOUSE_INT_SPOTS.window.z);
      const dDoor = Math.hypot(px - HOUSE_INT_SPOTS.door.x, pz - HOUSE_INT_SPOTS.door.z);
      if (dBed < 2.05) candsH.push({ id: 'hi_bed', score: dBed - 0.35 });
      if (dChest < 1.85) candsH.push({ id: 'hi_chest', score: dChest - 0.3 });
      if (dFrame < 1.95) candsH.push({ id: 'hi_frame', score: dFrame - 0.35 });
      if (dHeater < 1.85) candsH.push({ id: 'hi_heater', score: dHeater - 0.25 });
      if (dWin < 1.85) candsH.push({ id: 'hi_window', score: dWin - 0.2 });
      if (dDoor < 1.55) candsH.push({ id: 'hi_door', score: dDoor - 0.4 });
      if (!candsH.length) return null;
      candsH.sort((a, b) => a.score - b.score);
      return candsH[0].id;
    }
    if (game.rodEquipped || game.state !== 'IDLE') return null;
    if (isCelestialGrotto()) {
      const candsG = [];
      const dDockG = Math.hypot(game.boat.x - GROTTO_DOCK_POS.x, game.boat.z - GROTTO_DOCK_POS.z);
      const dLevG = Math.hypot(game.boat.x - GROTTO_FACTORY_LEVER_POS.x, game.boat.z - GROTTO_FACTORY_LEVER_POS.z);
      const dTermG = Math.hypot(game.boat.x - GROTTO_TERMINAL_POS.x, game.boat.z - GROTTO_TERMINAL_POS.z);
      if (dDockG <= 4.6) candsG.push({ id: 'expedition_dock', score: dDockG });
      if (dLevG <= 4.8) candsG.push({ id: 'grotto_lever', score: dLevG - 0.35 });
      if (dTermG <= 4.6) candsG.push({ id: 'grotto_terminal', score: dTermG - 0.25 });
      const cg = Array.isArray(game.collectedGrottoSpots) ? game.collectedGrottoSpots : [];
      GROTTO_CRYSTAL_SPOTS.forEach((gs, gi) => {
        if (cg.includes(gi)) return;
        const dg = Math.hypot(game.boat.x - gs[0], game.boat.z - gs[2]);
        if (dg <= 4.2) candsG.push({ id: `grotto_res:${gi}`, score: dg - 0.45 });
      });
      if (!candsG.length) return null;
      candsG.sort((a, b) => a.score - b.score);
      return candsG[0].id;
    }
    if (isSanctuary()) {
      const candsS = [];
      const dDock = Math.hypot(game.boat.x - SANCTUARY_DOCK_POS.x, game.boat.z - SANCTUARY_DOCK_POS.z);
      const dRet = Math.hypot(game.boat.x - SANCTUARY_RETURN_PASSAGE.x, game.boat.z - SANCTUARY_RETURN_PASSAGE.z);
      const dBellTower = Math.hypot(game.boat.x - BELL_TOWER_POS.x, game.boat.z - BELL_TOWER_POS.z);
      const dBellChime = Math.hypot(game.boat.x - BELL_CHIME_POS.x, game.boat.z - BELL_CHIME_POS.z);
      const dStele = Math.hypot(game.boat.x - RUIN_CLUE_POS.x, game.boat.z - RUIN_CLUE_POS.z);
      const dIslandDock = Math.hypot(game.boat.x - SANCTUARY_DOCK_ISLAND_POS.x, game.boat.z - SANCTUARY_DOCK_ISLAND_POS.z);
      const dIslandCenter = Math.hypot(game.boat.x - SANCTUARY_CAMP_ISLAND.x, game.boat.z - SANCTUARY_CAMP_ISLAND.z);
      const dIslandTip = Math.hypot(game.boat.x - SANCTUARY_TIP_BOARD_POS.x, game.boat.z - SANCTUARY_TIP_BOARD_POS.z);
      if (dDock <= 4.35) candsS.push({ id: 'expedition_dock', score: dDock });
      if (dRet <= 3.8) candsS.push({ id: 'sanctuary_return_passage', score: dRet - 0.5 });
      if (dIslandDock <= 3.45 || dIslandCenter <= 4.95) candsS.push({ id: 'sanc_campfire', score: Math.min(dIslandDock, dIslandCenter - 1.5) - 0.15 });
      if (dIslandTip <= 4.15) candsS.push({ id: 'sanc_tipboard', score: dIslandTip - 0.35 });
      if (dBellTower <= 6.4 || dBellChime <= 3.6) candsS.push({ id: 'bell_chime', score: Math.min(dBellChime, dBellTower - 2.0) });
      if (dStele <= 5.4) candsS.push({ id: 'ruin_stele', score: dStele - 0.1 });
      const sancRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_boiler');
      if (sancRelic && !isFragmentFound(sancRelic.id) && isFragmentClueUnlocked(sancRelic)) {
        const dRelS = Math.hypot(game.boat.x - sancRelic.spot.x, game.boat.z - sancRelic.spot.z);
        if (dRelS <= 4.6) candsS.push({ id: 'relic_sanctuary', score: dRelS - 0.85 });
      }
      if (!hasArtifact('voltaic_coil')) {
        const dArt = Math.hypot(game.boat.x - SANCTUARY_SHOCK_ARTIFACT_POS.x, game.boat.z - SANCTUARY_SHOCK_ARTIFACT_POS.z);
        if (dArt <= 4.4) candsS.push({ id: 'shock_artifact_1_1', score: dArt - 0.9 });
      }
      if (!candsS.length) return null;
      candsS.sort((a, b) => a.score - b.score);
      return candsS[0].id;
    }
    if (isCanyon() && game.canyonBoatMode) {
      const candsB = [];
      const dPierDock = Math.hypot(game.boat.x - BOAT_POS.x, game.boat.z - BOAT_POS.z);
      const dSouthPass = Math.hypot(game.boat.x - CANYON_SOUTH_PASSAGE.x, game.boat.z - CANYON_SOUTH_PASSAGE.z);
      const dLever = Math.hypot(game.boat.x - LEVER_POS.x, game.boat.z - LEVER_POS.z);
      if (dPierDock <= 2.55) candsB.push({ id: 'canyon_dock', score: dPierDock - 0.3 });
      if (dSouthPass <= 4.0) candsB.push({ id: 'canyon_south_passage', score: dSouthPass - 0.4 });
      if (game.golemEvent && game.golemEvent.phase === 'DORMANT' && dLever <= 4.4) candsB.push({ id: 'canyon_lever', score: dLever - 0.35 });
      {
        const dWf = Math.hypot(game.boat.x - WATERFALL_POS.x, game.boat.z - (WATERFALL_POS.z + 2.0));
        if (dWf <= 4.8) candsB.push({ id: 'waterfall_ascent', score: dWf - 0.65 });
      }
      if (!candsB.length) return null;
      candsB.sort((a, b) => a.score - b.score);
      return candsB[0].id;
    }
    const dRobot = Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
    const dShipyard = Math.hypot(game.player.x - SHIPYARD_POS.x, game.player.z - SHIPYARD_POS.z);
    const dCarto = isCartographerPresent() ? Math.hypot(game.player.x - CARTOGRAPHER_POS.x, game.player.z - CARTOGRAPHER_POS.z) : 999;
    const dFire = Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z);
    const dTrophy = Math.hypot(game.player.x - TROPHY_POS.x, game.player.z - TROPHY_POS.z);
    const dBoat = Math.hypot(game.player.x - BOAT_POS.x, game.player.z - BOAT_POS.z);
    const cands = [];
    if (dRobot < 2.9) cands.push({ id: 'robot', score: dRobot - 0.3 });
    if (!isTurbineBoatComplete() && dShipyard < 2.75) cands.push({ id: 'shipyard', score: dShipyard - 0.25 });
    if (dCarto < 2.5) cands.push({ id: 'cartographer', score: dCarto - 0.25 });
    if (dFire < 2.6) cands.push({ id: 'campfire', score: dFire });
    if (dTrophy < 2.25) cands.push({ id: 'trophy', score: dTrophy - 0.15 });
    if (dBoat < 2.35) cands.push({ id: 'boat', score: dBoat - 0.15 });
    if (game.houseLv >= 1) {
      const dDoor = Math.hypot(game.player.x - HOUSE_DOOR_POS.x, game.player.z - HOUSE_DOOR_POS.z);
      if (dDoor < 2.65) cands.push({ id: 'house_door', score: dDoor - 0.45 });
    }
    const tcInteract = window.WildApp && window.WildApp.TownCatalog;
    if (tcInteract && typeof tcInteract.getDynamicTownInteractPoints === 'function') {
      const dynPts = tcInteract.getDynamicTownInteractPoints(game);
      for (let ti = 0; ti < dynPts.length; ti++) {
        const pt = dynPts[ti];
        const dTown = Math.hypot(game.player.x - pt.x, game.player.z - pt.z);
        if (dTown < pt.radius) cands.push({ id: pt.interactId, score: dTown - 0.42 });
      }
    }
    const collectedSet = Array.isArray(game.collectedWoodSpots) ? game.collectedWoodSpots : [];
    for (let wi = 0; wi < OLD_WOOD_SPOTS.length; wi++) {
      if (collectedSet.includes(wi)) continue;
      const ws = OLD_WOOD_SPOTS[wi];
      const dw = Math.hypot(game.player.x - ws[0], game.player.z - ws[2]);
      if (dw < 2.15) cands.push({ id: `old_wood:${wi}`, score: dw - 0.55 });
    }
    const collectedBrSet = Array.isArray(game.collectedBranches) ? game.collectedBranches : [];
    for (let bi = 0; bi < TREE_BRANCH_SPOTS.length; bi++) {
      if (collectedBrSet.includes(bi)) continue;
      const bs = TREE_BRANCH_SPOTS[bi];
      const db = Math.hypot(game.player.x - bs[0], game.player.z - bs[2]);
      if (db < 2.15) cands.push({ id: `tree_branch:${bi}`, score: db - 0.52 });
    }
    const canyonRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_turb_l');
    if (canyonRelic && !isFragmentFound(canyonRelic.id) && isFragmentClueUnlocked(canyonRelic)) {
      const dRelC = Math.hypot(game.player.x - canyonRelic.spot.x, game.player.z - canyonRelic.spot.z);
      if (dRelC < 2.35) cands.push({ id: 'relic_canyon', score: dRelC - 0.9 });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => a.score - b.score);
    return cands[0].id;
  }

  const reelBtn = document.getElementById('reelBtn');
  const toggleBtn = document.getElementById('btnToggleRod');
  const hudToggleBtn = document.getElementById('hudToggleRod');
  const interactPrompt = document.getElementById('interactPrompt');
  const expeditionMapBtn = document.getElementById('btnExpeditionMap');

  function getAimZoneInfo(x, z) {
    const px = isSailingBoat() ? game.boat.x : game.player.x;
    const pz = isSailingBoat() ? game.boat.z : game.player.z;
    if (Math.hypot(x - px, z - pz) > game.equippedRod.maxDist + 0.04) {
      return { text: `⛔ Fora do alcance (${game.equippedRod.short}: ${game.equippedRod.maxDist}m) — melhore a vara!`, cls: 'aim-zone-oos' };
    }
    const plankHit = getFloatingPlankAt(x, z);
    if (plankHit) {
      return { text: `🪵 Tábua Flutuante (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}) — Arremesse aqui p/ recolher!`, cls: 'aim-zone-plank' };
    }
    const echoHit = getEchoAt(x, z);
    if (echoHit) {
      return { text: `✨ Eco do Passado — Fragmento: ${echoHit.icon} ${echoHit.name}`, cls: 'aim-zone-echo' };
    }
    if (isSanctuary()) {
      if (game.hotspot.active && Math.hypot(x - game.hotspot.x, z - game.hotspot.z) < 1.55) {
        return { text: '🫧 Cardume de Bolhas (Bônus Troféu)', cls: 'aim-zone-hot' };
      }
      if (Math.hypot(x - BELL_CHIME_POS.x, z - BELL_CHIME_POS.z) < 1.75) {
        return { text: '🔔 Carrilhão do Sino Afogado (Acerte c/ Isca p/ Invocar!)', cls: 'aim-zone-legend' };
      }
      const reg = getWaterRegion(x, z);
      if (reg === 'drowned_belfry') {
        return { text: '🔔 Torre do Sino Afogado (Águas do Soberano)', cls: 'aim-zone-legend' };
      }
      if (reg === 'sunken_arch') {
        return { text: '⛩️ Arco de Filgaia (Coroa de Âmbar & Lúcio)', cls: 'aim-zone-hot' };
      }
      if (reg === 'sunken_colonnade') {
        return { text: '🏛️ Colunata Submersa (Raia & Profundezas)', cls: 'aim-zone-rune' };
      }
      return { text: '🌊 Bacia do Santuário Afogado', cls: '' };
    }
    if (game.golemEvent.phase === 'DORMANT' && Math.hypot(x - LEVER_POS.x, z - LEVER_POS.z) < 1.25) {
      return { text: '⚙️ Alavanca Antiga (Mecanismo)', cls: 'aim-zone-rune' };
    }
    if (game.hotspot.active && Math.hypot(x - game.hotspot.x, z - game.hotspot.z) < 1.55) {
      return { text: '🫧 Cardume de Bolhas (Bônus Troféu)', cls: 'aim-zone-hot' };
    }
    const gp = LEGEND_ZONES.golem_pool;
    if (x >= gp.minX && x <= gp.maxX && z >= gp.minZ && z <= gp.maxZ) {
      return game.golemEvent.phase === 'AWAKENED'
        ? { text: '🌊 Poço da Cachoeira (Santuário do Golem)', cls: 'aim-zone-legend' }
        : { text: '🌊 Poço da Cachoeira (Águas Seladas)', cls: 'aim-zone-muted' };
    }
    const ra = LEGEND_ZONES.ruins_abyss;
    if (x >= ra.minX && x <= ra.maxX && z >= ra.minZ && z <= ra.maxZ) {
      return { text: '🕳️ Abismo das Ruínas (Raia, Coroa de Âmbar & Lendários)', cls: 'aim-zone-legend' };
    }
    const hab = getMicroHabitat(x, z);
    if (game.order && game.order.id === 'c8_vidralume' && !game.order.done && x >= -7.4 && x <= -2.0 && z >= -6.8 && z <= -2.0) {
      return { text: '✨ Reflexos Prismáticos da Cachoeira (Lúcio de Vidralume)', cls: 'aim-zone-rune' };
    }
    if (hab && hab.id === 'SHALLOWS') {
      return { text: '🌊 Corredeira da Cachoeira (Águas Rasas • Riscafio & Trutas)', cls: 'aim-zone-hot' };
    }
    if (hab && hab.id === 'ROCKY') {
      return { text: '🪨 Fundo Rochoso do Píer (Cascudo, Bagre & Fundo)', cls: 'aim-zone-rune' };
    }
    return { text: '🏞️ Canal Central (Águas Abertas • Lúcio & Carpas)', cls: '' };
  }

  const _hudCtx = () => ({
    game, BIOMES, PAST_FRAGMENTS, WOOD_PLANKS_NEEDED, HOUSE_OLD_WOOD_NEEDED,
    expeditionMapBtn, toggleBtn, hudToggleBtn, interactPrompt, reelBtn,
    syncTimeBadge, updateHabitatBadge, getRankInfo, getBucketMax, getAimZoneInfo,
    isSanctuary, isSailingBoat, isCelestialGrotto, isOctopusArena,
    getActiveInteract, getCarriedFragments, getInstalledBoatStage, getFishAsset,
    formatFishWeight, updateSincBarHUD, updateDepthHUD,
    getFpMode: () => fpMode,
    getEquippedActiveArtifactSlots: typeof getEquippedActiveArtifactSlots === 'function' ? getEquippedActiveArtifactSlots : undefined,
    initGameAudio, activateBattleArtifactSlot
  });
  function updateAimZoneHUD() { return UIMod.updateAimZoneHUD(_hudCtx()); }
  function updateHUD() { return UIMod.updateHUD(_hudCtx()); }

  // Walkable areas: T-pier head, coastal boardwalks, South boat, lookouts, camp plateau, and Frontier Trail.

  // Click-to-move routing through the gangway, coastal boardwalks, and boat dock without corner snags.

  function getCamRay(clientX, clientY) { return CoreMod.getCamRay(_camCtx(), clientX, clientY); }
  function raySphere(ray, cx, cy, cz, r) { return CoreMod.raySphere(ray, cx, cy, cz, r); }
  function raycastWater(clientX, clientY) { return CoreMod.raycastWater(_camCtx(), clientX, clientY); }

  function raycastExploration(clientX, clientY) {
    const ray = getCamRay(clientX, clientY);
    if (game.inHouse) {
      const hHits = [];
      const tBed = raySphere(ray, HOUSE_INT_SPOTS.bed.x, 0.55, HOUSE_INT_SPOTS.bed.z, 1.32);
      const tChest = raySphere(ray, HOUSE_INT_SPOTS.chest.x, 0.50, HOUSE_INT_SPOTS.chest.z, 1.05);
      const tFrame = raySphere(ray, 1.05, 2.06, -2.92, 1.08);
      const tHeater = raySphere(ray, HOUSE_INT_SPOTS.heater.x, 0.85, HOUSE_INT_SPOTS.heater.z, 0.98);
      const tWin = raySphere(ray, -1.75, 2.02, -2.95, 1.05);
      const tDoor = raySphere(ray, HOUSE_INT_SPOTS.door.x, 0.25, HOUSE_INT_SPOTS.door.z, 1.02);
      if (tBed !== null) hHits.push({ t: tBed, res: { hitType: 'hi_bed', x: HOUSE_INT_SPOTS.bed.standX, z: HOUSE_INT_SPOTS.bed.standZ } });
      if (tChest !== null) hHits.push({ t: tChest, res: { hitType: 'hi_chest', x: HOUSE_INT_SPOTS.chest.standX, z: HOUSE_INT_SPOTS.chest.standZ } });
      if (tFrame !== null) hHits.push({ t: tFrame, res: { hitType: 'hi_frame', x: HOUSE_INT_SPOTS.frame.standX, z: HOUSE_INT_SPOTS.frame.standZ } });
      if (tHeater !== null) hHits.push({ t: tHeater, res: { hitType: 'hi_heater', x: HOUSE_INT_SPOTS.heater.standX, z: HOUSE_INT_SPOTS.heater.standZ } });
      if (tWin !== null) hHits.push({ t: tWin, res: { hitType: 'hi_window', x: HOUSE_INT_SPOTS.window.standX, z: HOUSE_INT_SPOTS.window.standZ } });
      if (tDoor !== null) hHits.push({ t: tDoor, res: { hitType: 'hi_door', x: HOUSE_INT_SPOTS.door.standX, z: HOUSE_INT_SPOTS.door.standZ } });
      if (hHits.length) {
        hHits.sort((a, b) => a.t - b.t);
        return hHits[0].res;
      }
      if (ray.dy < -0.04) {
        const tf = (0.0 - ray.ey) / ray.dy;
        if (tf > 0 && tf < 45) {
          const hx = ray.ex + tf * ray.dx, hz = ray.ez + tf * ray.dz;
          if (hx >= -3.65 && hx <= 3.65 && hz >= -3.0 && hz <= 3.05) {
            const cl = clampHousePlayerPos(hx, hz);
            return { hitType: 'walk', x: cl.x, z: cl.z };
          }
        }
      }
      return null;
    }
    if (isSanctuary()) {
      const tDock = raySphere(ray, SANCTUARY_DOCK_POS.x, 1.0, SANCTUARY_DOCK_POS.z, 2.75);
      const tRetC = raySphere(ray, SANCTUARY_RETURN_PASSAGE.x, 1.15, SANCTUARY_RETURN_PASSAGE.z, 2.2);
      const tRetL = raySphere(ray, SANCTUARY_RETURN_PASSAGE.x - 1.65, 1.35, SANCTUARY_RETURN_PASSAGE.z, 1.45);
      const tRetR = raySphere(ray, SANCTUARY_RETURN_PASSAGE.x + 1.65, 1.35, SANCTUARY_RETURN_PASSAGE.z, 1.45);
      const tRet = [tRetC, tRetL, tRetR].filter(v => v !== null).sort((a, b) => a - b)[0] ?? null;
      const tChime = raySphere(ray, BELL_CHIME_POS.x, 1.0, BELL_CHIME_POS.z, 1.55);
      const tTower = raySphere(ray, BELL_TOWER_POS.x, 2.2, BELL_TOWER_POS.z, 2.8);
      const tBell = (tChime !== null && (tTower === null || tChime <= tTower)) ? tChime : tTower;
      const tStele = raySphere(ray, RUIN_CLUE_POS.x, 1.15, RUIN_CLUE_POS.z, 1.85);
      const sancHits = [];
      if (tDock !== null && tDock < 65) sancHits.push({ t: tDock, res: { hitType: 'expedition_dock', x: 9.2, z: 10.6 } });
      if (tRet !== null && tRet < 65) sancHits.push({ t: tRet, res: { hitType: 'sanctuary_return_passage', x: SANCTUARY_RETURN_PASSAGE.x, z: SANCTUARY_RETURN_PASSAGE.z } });
      if (tBell !== null && tBell < 65) sancHits.push({ t: tBell, res: { hitType: 'bell_chime', x: -7.8, z: -2.8 } });
      if (tStele !== null && tStele < 65) sancHits.push({ t: tStele, res: { hitType: 'ruin_stele', x: -10.6, z: 7.2 } });
      const sancRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_boiler');
      if (sancRelic && !isFragmentFound(sancRelic.id) && isFragmentClueUnlocked(sancRelic)) {
        const tRelS = raySphere(ray, sancRelic.spot.x, (sancRelic.spot.y || 0.42) + 0.45, sancRelic.spot.z, 1.45);
        if (tRelS !== null && tRelS < 65) sancHits.push({ t: tRelS, res: { hitType: 'relic_sanctuary', x: sancRelic.spot.x, z: sancRelic.spot.z + 2.1 } });
      }
      if (sancHits.length) {
        sancHits.sort((a, b) => a.t - b.t);
        return sancHits[0].res;
      }
      if (ray.dy < -0.03) {
        const tw = (0.08 - ray.ey) / ray.dy;
        if (tw > 0 && tw < 75) {
          const hx = ray.ex + tw * ray.dx, hz = ray.ez + tw * ray.dz;
          const wb = BIOMES.sunken_bell.waterBounds;
          if (hx >= wb.minX && hx <= wb.maxX && hz >= wb.minZ && hz <= wb.maxZ) {
            const cl = clampBoatPos(hx, hz);
            return { hitType: 'walk', x: cl.x, y: 0.08, z: cl.z };
          }
        }
      }
      return null;
    }
    if (isCelestialGrotto()) {
      const tDockG = raySphere(ray, GROTTO_DOCK_POS.x, 0.85, GROTTO_DOCK_POS.z, 2.75);
      const tLevG = raySphere(ray, GROTTO_FACTORY_LEVER_POS.x, 0.9, GROTTO_FACTORY_LEVER_POS.z, 2.4);
      const tTermG = raySphere(ray, GROTTO_TERMINAL_POS.x, GROTTO_TERMINAL_POS.y, GROTTO_TERMINAL_POS.z, 2.2);
      const gHits = [];
      if (tDockG !== null && tDockG < 65) gHits.push({ t: tDockG, res: { hitType: 'expedition_dock', x: GROTTO_DOCK_POS.x, z: GROTTO_DOCK_POS.z } });
      if (tLevG !== null && tLevG < 65) gHits.push({ t: tLevG, res: { hitType: 'grotto_lever', x: GROTTO_FACTORY_LEVER_POS.x, z: GROTTO_FACTORY_LEVER_POS.z + 1.8 } });
      if (tTermG !== null && tTermG < 65) gHits.push({ t: tTermG, res: { hitType: 'grotto_terminal', x: GROTTO_TERMINAL_POS.x + 1.4, z: GROTTO_TERMINAL_POS.z + 2.2 } });
      const cg = Array.isArray(game.collectedGrottoSpots) ? game.collectedGrottoSpots : [];
      GROTTO_CRYSTAL_SPOTS.forEach((gs, gi) => {
        if (cg.includes(gi)) return;
        const tRes = raySphere(ray, gs[0], gs[1] + 0.55, gs[2], 1.75);
        if (tRes !== null && tRes < 65) gHits.push({ t: tRes, res: { hitType: `grotto_res:${gi}`, x: gs[0], z: gs[2] } });
      });
      if (gHits.length) {
        gHits.sort((a, b) => a.t - b.t);
        return gHits[0].res;
      }
      if (ray.dy < -0.03) {
        const tw = (0.08 - ray.ey) / ray.dy;
        if (tw > 0 && tw < 75) {
          const hx = ray.ex + tw * ray.dx, hz = ray.ez + tw * ray.dz;
          const wb = BIOMES.celestial_grotto.waterBounds;
          if (hx >= wb.minX && hx <= wb.maxX && hz >= wb.minZ && hz <= wb.maxZ) {
            const cl = clampBoatPos(hx, hz);
            return { hitType: 'walk', x: cl.x, y: 0.08, z: cl.z };
          }
        }
      }
      return null;
    }
    if (isCanyon() && game.canyonBoatMode) {
      const tDockC = raySphere(ray, BOAT_DOCK_SIDE.x, 0.75, BOAT_DOCK_SIDE.z, 1.65);
      const tSouthC = raySphere(ray, CANYON_SOUTH_PASSAGE.x, 1.15, CANYON_SOUTH_PASSAGE.z, 2.2);
      const tSouthL = raySphere(ray, CANYON_SOUTH_PASSAGE.x - 1.65, 1.35, CANYON_SOUTH_PASSAGE.z, 1.45);
      const tSouthR = raySphere(ray, CANYON_SOUTH_PASSAGE.x + 1.65, 1.35, CANYON_SOUTH_PASSAGE.z, 1.45);
      const tSouthP = [tSouthC, tSouthL, tSouthR].filter(v => v !== null).sort((a, b) => a - b)[0] ?? null;
      const boatHits = [];
      if (tDockC !== null && tDockC < 65) boatHits.push({ t: tDockC, res: { hitType: 'canyon_dock', x: -0.35, z: BOAT_POS.z } });
      if (tSouthP !== null && tSouthP < 65) boatHits.push({ t: tSouthP, res: { hitType: 'canyon_south_passage', x: CANYON_SOUTH_PASSAGE.x, z: CANYON_SOUTH_PASSAGE.z } });
      {
        const tWf = raySphere(ray, WATERFALL_POS.x, 1.4, WATERFALL_POS.z + 1.4, 3.4);
        if (tWf !== null && tWf < 65) boatHits.push({ t: tWf, res: { hitType: 'waterfall_ascent', x: WATERFALL_POS.x, z: WATERFALL_POS.z + 2.2 } });
      }
      if (game.golemEvent && game.golemEvent.phase === 'DORMANT') {
        const tLev = raySphere(ray, LEVER_POS.x, LEVER_POS.y + 0.3, LEVER_POS.z, 1.55);
        if (tLev !== null && tLev < 65) boatHits.push({ t: tLev, res: { hitType: 'canyon_lever', x: -15.6, z: -13.9 } });
      }
      if (boatHits.length) {
        boatHits.sort((a, b) => a.t - b.t);
        return boatHits[0].res;
      }
      if (ray.dy < -0.03) {
        const tw = (0.08 - ray.ey) / ray.dy;
        if (tw > 0 && tw < 75) {
          const hx = ray.ex + tw * ray.dx, hz = ray.ez + tw * ray.dz;
          const wb = BIOMES.canyon.waterBounds;
          if (hx >= wb.minX && hx <= wb.maxX && hz >= wb.minZ && hz <= wb.maxZ) {
            const cl = clampBoatPos(hx, hz);
            return { hitType: 'walk', x: cl.x, y: 0.08, z: cl.z };
          }
        }
      }
      return null;
    }
    const tRobot = raySphere(ray, ROBOT_POS.x, ROBOT_POS.y + 1.08, ROBOT_POS.z, 1.02);
    const tShipyard = !isTurbineBoatComplete() ? raySphere(ray, SHIPYARD_POS.x, SHIPYARD_POS.y + 0.72, SHIPYARD_POS.z, 1.38) : null;
    const tCarto = isCartographerPresent() ? raySphere(ray, CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.y + 0.85, CARTOGRAPHER_POS.z, 0.92) : null;
    const tFire = raySphere(ray, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.35, CAMPFIRE_POS.z, 0.85);
    const tTrophy = raySphere(ray, TROPHY_POS.x, TROPHY_POS.y + 0.90, TROPHY_POS.z, 1.22);
    const tBoat = raySphere(ray, BOAT_POS.x, BOAT_POS.y + 0.32, BOAT_POS.z, 1.28);
    const campHits = [];
    if (tRobot !== null) campHits.push({ t: tRobot, res: { hitType: 'robot', x: ROBOT_POS.x - 1.05, z: ROBOT_POS.z + 0.45 } });
    if (tShipyard !== null) campHits.push({ t: tShipyard, res: { hitType: 'shipyard', x: SHIPYARD_POS.x, z: SHIPYARD_POS.z + 1.55 } });
    if (tCarto !== null) campHits.push({ t: tCarto, res: { hitType: 'cartographer', x: CARTOGRAPHER_POS.x - 0.85, z: CARTOGRAPHER_POS.z + 0.35 } });
    if (tFire !== null) campHits.push({ t: tFire, res: { hitType: 'campfire', x: CAMPFIRE_POS.x - 1.15, z: CAMPFIRE_POS.z } });
    if (tTrophy !== null) campHits.push({ t: tTrophy, res: { hitType: 'trophy', x: TROPHY_POS.x - 1.05, z: TROPHY_POS.z + 0.45 } });
    if (tBoat !== null) campHits.push({ t: tBoat, res: { hitType: 'boat', x: BOAT_DOCK_SIDE.x, z: BOAT_DOCK_SIDE.z } });
    const canyonRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_turb_l');
    if (canyonRelic && !isFragmentFound(canyonRelic.id) && isFragmentClueUnlocked(canyonRelic)) {
      const tRelC = raySphere(ray, canyonRelic.spot.x, (canyonRelic.spot.y || 0.54) + 0.55, canyonRelic.spot.z, 0.85);
      if (tRelC !== null) campHits.push({ t: tRelC, res: { hitType: 'relic_canyon', x: canyonRelic.spot.x + 0.45, z: canyonRelic.spot.z + 0.25 } });
    }
    const cWoodRay = Array.isArray(game.collectedWoodSpots) ? game.collectedWoodSpots : [];
    OLD_WOOD_SPOTS.forEach((ws, wi) => {
      if (cWoodRay.includes(wi)) return;
      const tW = raySphere(ray, ws[0], ws[1] + 0.25, ws[2], 0.95);
      if (tW !== null) campHits.push({ t: tW, res: { hitType: `old_wood:${wi}`, x: ws[0], z: ws[2] } });
    });
    const cBrRay = Array.isArray(game.collectedBranches) ? game.collectedBranches : [];
    TREE_BRANCH_SPOTS.forEach((bs, bi) => {
      if (cBrRay.includes(bi)) return;
      const tB = raySphere(ray, bs[0], bs[1] + 0.22, bs[2], 0.95);
      if (tB !== null) campHits.push({ t: tB, res: { hitType: `tree_branch:${bi}`, x: bs[0], z: bs[2] } });
    });
    if (campHits.length) {
      campHits.sort((a, b) => a.t - b.t);
      return campHits[0].res;
    }
    let best = null, bestT = Infinity;
    const consider = (tHit, hit) => { if (tHit > 0 && tHit < 65 && tHit < bestT) { bestT = tHit; best = hit; } };
    if (Math.abs(ray.dy) > 1e-4) {
      const tPlat = (1.31 - ray.ey) / ray.dy;
      if (tPlat > 0 && tPlat < 65 && ray.dy < -0.02) {
        const px = ray.ex + tPlat * ray.dx, pz = ray.ez + tPlat * ray.dz;
        if (px >= 4.05 && px <= 13.5 && pz >= -7.6 && pz <= 7.9) {
          consider(tPlat, { hitType: 'walk', x: px, y: 1.31, z: pz });
        }
      }
      const tPier = (0.54 - ray.ey) / ray.dy;
      if (tPier > 0 && tPier < 65 && ray.dy < -0.02) {
        const px = ray.ex + tPier * ray.dx, pz = ray.ez + tPier * ray.dz;
        const onTHead = px >= 0.45 && px <= 2.10 && pz >= -2.5 && pz <= 2.5;
        const onGangway = px >= 2.0 && px <= 2.98 && pz >= -1.05 && pz <= 1.05;
        const onLookoutOrWalk = px >= 1.10 && px <= 3.00 && pz >= -5.1 && pz <= 5.8;
        if (onTHead || onGangway || onLookoutOrWalk) {
          consider(tPier, { hitType: 'walk', x: px, y: getTerrainY(px, pz), z: pz });
        }
      }
      const tBoatDeck = (0.24 - ray.ey) / ray.dy;
      if (tBoatDeck > 0 && tBoatDeck < 65 && ray.dy < -0.02) {
        const px = ray.ex + tBoatDeck * ray.dx, pz = ray.ez + tBoatDeck * ray.dz;
        if (px >= -0.35 && px <= 1.00 && pz >= 4.85 && pz <= 5.85) {
          consider(tBoatDeck, { hitType: 'walk', x: px, y: 0.24, z: pz });
        }
      }
    }
    // Sloped stair planes y = 0.54 + 0.7 * (x - 2.95) for x in [2.95, 4.05]
    const stairDenom = ray.dy - 0.7 * ray.dx;
    if (Math.abs(stairDenom) > 1e-4) {
      const tStair = (0.54 - ray.ey + 0.7 * (ray.ex - 2.95)) / stairDenom;
      if (tStair > 0 && tStair < 65) {
        const px = ray.ex + tStair * ray.dx, pz = ray.ez + tStair * ray.dz;
        if (px >= 2.95 && px <= 4.05 && (Math.abs(pz) <= 1.05 || Math.abs(pz + 4.50) <= 0.65 || Math.abs(pz - 4.10) <= 0.65)) {
          consider(tStair, { hitType: 'walk', x: px, y: getTerrainY(px, pz), z: pz });
        }
      }
    }
    return best;
  }

  const titleOverlayEl = document.getElementById('titleOverlay');
  const titleFadeEl = document.getElementById('titleFadeCurtain');
  const titlePillEl = document.getElementById('titleScenePill');
  const btnTitleAudioEl = document.getElementById('btnTitleAudio');
  const btnTitleSwitchEl = document.getElementById('btnTitleSwitch');
  const appShellEl = document.getElementById('appShell');

  function syncTitleUI() {
    if (!titleOverlayEl) return;
    titleOverlayEl.classList.toggle('title-theme-night', !!game.isNight);
    titleOverlayEl.classList.toggle('title-theme-day', !game.isNight);
    if (titlePillEl) {
      titlePillEl.innerText = game.isNight ? '🌙 NOITE NAS RUÍNAS' : '🌅 CÂNION AO AMANHECER';
    }
    if (btnTitleAudioEl) {
      const unlocked = Audio.isAudioUnlocked && Audio.isAudioUnlocked();
      btnTitleAudioEl.innerText = unlocked ? '🔊 Tema Assobiado' : '🎵 Ouvir Tema';
      btnTitleAudioEl.classList.toggle('title-audio-pulse', !unlocked);
    }
  }

  function applyTitleCamSnap(night) {
    if (night) {
      camYaw = -0.58; camPitch = 0.36; camDist = 13.2; camTarget = [-3.0, 1.15, -2.1];
    } else {
      camYaw = 0.50; camPitch = 0.34; camDist = 13.8; camTarget = [-1.4, 1.05, -0.4];
    }
  }

  function switchTitleScene(forceNight = null) {
    if (!game.titleScreen) return;
    if (game.titleFadePhase !== 'IDLE' && forceNight === null) return;
    game.titleTargetNight = (typeof forceNight === 'boolean') ? forceNight : !game.isNight;
    game.titleFadePhase = 'OUT';
    game.titleFadeT = 0;
    if (titleFadeEl) titleFadeEl.classList.add('active');
  }

  function initTitleScreen() {
    game.titleSavedNight = !!game.isNight;
    game.titleSavedPhase = game.timePhase;
    game.titleScreen = true;
    game.titleTimer = 0;
    game.titleFadePhase = 'IDLE';
    game.titleFadeT = 0;
    setTimePhase('DAWN', true);
    applyTitleCamSnap(false);
    if (appShellEl) appShellEl.classList.add('is-title');
    if (titleOverlayEl) {
      titleOverlayEl.classList.remove('hidden', 'title-closing');
    }
    if (titleFadeEl) titleFadeEl.classList.remove('active');
    Audio.tryStartTitleMusic();
    syncTitleUI();
  }

  const AREA_CARDS = {
    canyon: { eyebrow: 'FILGAIA SECTOR 1.0', name: 'CÂNION DE FILGAIA', sub: 'Posto Avançado da Fronteira' },
    sunken_bell: { eyebrow: 'FILGAIA SECTOR 1.1', name: 'SANTUÁRIO SUBMERSO', sub: 'Ruínas das Leylines & Sino Afogado' },
    celestial_grotto: { eyebrow: 'FILGAIA SECTOR 1.2', name: 'GRUTA DE RALINE', sub: 'Abismo do Reator & Éter Antigo' },
    octopus_arena: { eyebrow: 'ALERTA DE GUARDIÃO', name: 'FENDA DO ORÁCULO', sub: 'Zona de Ressonância Abissal' }
  };
  let areaCardHideTimer = null;

  function triggerAreaTitleCard(biome = game.biome, playChime = true) {
    return UIMod.triggerAreaTitleCard(biome, AREA_CARDS, Audio.playAreaChime, playChime);
  }

  function triggerSearchPulse() {
    if (game.titleScreen || game.inHouse || isModalOpen()) return;
    if (!game.upgrades || (game.upgrades.sonarLv || 0) < 1) {
      initGameAudio();
      if (Audio.playErrorBeep) Audio.playErrorBeep();
      showBanner('🔒 Sonar bloqueado! Compre o Sonar de Filgaia no Ark (2000🪙).', 2.2);
      return;
    }
    if ((game.searchPulseCd || 0) > 0) return;
    initGameAudio();
    game.searchPulseCd = 0.85;
    const btnS = document.getElementById('btnSearch');
    if (btnS) {
      btnS.classList.add('is-searching');
      setTimeout(() => btnS.classList.remove('is-searching'), 550);
    }

    const ox = isSailingBoat() ? game.boat.x : game.player.x;
    const oz = isSailingBoat() ? game.boat.z : game.player.z;
    const oy = isSailingBoat() ? 0.35 : (getTerrainY(ox, oz) + 0.15);

    game.sonarRadarWave = { x: ox, y: Math.max(0.07, oy), z: oz, ttl: 1.25, maxTtl: 1.25 };
    game.extraRings.push({ x: ox, y: Math.max(0.08, oy), z: oz, r: 0.35, maxR: 3.0, spd: 5.5, life: 0.65, maxLife: 0.65, color: [0.32, 0.92, 1.0] });
    if (isSailingBoat() || oy < 0.45) pushWaterImpulse(ox, oz, 0.85, 3.8);

    const SONAR_COLORS = {
      legend: [1.0, 0.84, 0.22],
      rare: [0.18, 0.92, 1.0],
      relic: [0.78, 0.48, 1.0],
      route: [0.22, 0.94, 0.58],
      camp: [1.0, 0.58, 0.22]
    };

    const artMods = typeof getEquippedArtifactMods === 'function' ? getEquippedArtifactMods() : null;
    const sonarRange = 3.0 + (artMods ? (artMods.sonarRadiusBonus || 0) : 0);

    const hits = [];
    const addHit = (x, y, z, badge, label, kind, ringY = null) => {
      const d = Math.hypot(x - ox, z - oz);
      if (d <= sonarRange) {
        hits.push({
          x, y, z, badge, label, kind, d,
          ttl: 3.0, maxTtl: 3.0,
          ringColor: SONAR_COLORS[kind] || SONAR_COLORS.rare,
          ringY: ringY !== null ? ringY : 0.068
        });
      }
    };

    // 1. Landmarks, Relics, Routes & NPCs
    if (isCanyon()) {
      addHit(10.8, 2.35, -2.5, '!', 'Ark (Oficina)', 'camp', getTerrainY(10.8, -2.5) + 0.06);
      addHit(15.2, 1.95, 1.6, '!', 'Fogueira', 'camp', getTerrainY(15.2, 1.6) + 0.06);
      if (typeof isCartographerPresent === 'function' && isCartographerPresent() && typeof CARTOGRAPHER_POS !== 'undefined') {
        addHit(CARTOGRAPHER_POS.x, 2.2, CARTOGRAPHER_POS.z, '?', 'Cartógrafo', 'camp', getTerrainY(CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.z) + 0.06);
      }
      if (game.woodBoatRepaired && typeof CANYON_SOUTH_PASSAGE !== 'undefined') {
        addHit(CANYON_SOUTH_PASSAGE.x, 0.85, CANYON_SOUTH_PASSAGE.z, '⛵', 'Passagem Sul → 1.1', 'route', 0.068);
      }
      if (typeof WATERFALL_POS !== 'undefined') {
        const wfReadySonar = typeof canActiveBoatClimbWaterfall === 'function' && canActiveBoatClimbWaterfall();
        addHit(
          WATERFALL_POS.x, 1.1, WATERFALL_POS.z + 1.9,
          wfReadySonar ? '★' : '⚙',
          wfReadySonar ? (game.octopusBossDefeated ? 'Gruta da Cachoeira → 2.0' : 'Cachoeira (Chefe → 2.0)') : 'Cachoeira (Requer Barco Turbo)',
          wfReadySonar ? 'legend' : 'route',
          0.072
        );
      }
      if (game.golemEvent && game.golemEvent.phase === 'DORMANT' && typeof LEVER_POS !== 'undefined') {
        addHit(LEVER_POS.x, LEVER_POS.y + 0.5, LEVER_POS.z, '⚙', 'Alavanca Antiga', 'quest', 0.065);
      }
    } else if (isSanctuary()) {
      addHit(-10.6, 2.0, 7.2, '!', 'Estela Antiga', 'relic', getTerrainY(-10.6, 7.2) + 0.06);
      if (typeof BELL_CHIME_POS !== 'undefined') addHit(BELL_CHIME_POS.x, 2.2, BELL_CHIME_POS.z, '★', 'Sino Afogado', 'relic', 0.072);
      if (!hasArtifact('voltaic_coil')) addHit(SANCTUARY_SHOCK_ARTIFACT_POS.x, 1.0, SANCTUARY_SHOCK_ARTIFACT_POS.z, '⚡', 'Bobina Voltaica (Artefato)', 'relic', 0.072);
      if (typeof SANCTUARY_RETURN_PASSAGE !== 'undefined') addHit(SANCTUARY_RETURN_PASSAGE.x, 0.85, SANCTUARY_RETURN_PASSAGE.z, '⛵', 'Retorno ao Cânion', 'route', 0.068);
    } else if (isCelestialGrotto()) {
      addHit(0.0, 2.2, -16.5, '★', 'Reator Raline', 'legend', 0.072);
      if (typeof GROTTO_DOCK_POS !== 'undefined') addHit(GROTTO_DOCK_POS.x, 0.85, GROTTO_DOCK_POS.z, '⛵', 'Doca da Gruta', 'route', 0.072);
      if (!game.grottoFactoryPowered && typeof GROTTO_FACTORY_LEVER_POS !== 'undefined') {
        addHit(GROTTO_FACTORY_LEVER_POS.x, 1.1, GROTTO_FACTORY_LEVER_POS.z, '⚙', 'Alavanca da Fábrica', 'route', 0.075);
      }
      if (typeof GROTTO_TERMINAL_POS !== 'undefined') {
        addHit(GROTTO_TERMINAL_POS.x + 1.1, 1.1, GROTTO_TERMINAL_POS.z + 2.1, '⚙', 'Terminal Antigo', 'route', 0.075);
      }
      if (typeof GROTTO_CRYSTAL_SPOTS !== 'undefined') {
        const cgRings = Array.isArray(game.collectedGrottoSpots) ? game.collectedGrottoSpots : [];
        GROTTO_CRYSTAL_SPOTS.forEach((gs, gi) => {
          if (!cgRings.includes(gi)) addHit(gs[0], 0.9, gs[2], '◆', 'Cristal de Éter', 'relic', 0.072);
        });
      }
    }

    // 2. Rare / Epic / Legendary Fish (all within 16m radius)
    if (Array.isArray(game.fishes)) {
      for (const f of game.fishes) {
        if (!f || !f.sp) continue;
        const tp = f.sp.type || '';
        const isLeg = Boolean(f.isLegendary || tp === 'LENDÁRIO');
        const isRare = isLeg || tp === 'ÉPICO' || tp === 'RARO';
        if (isRare) {
          addHit(f.x, 0.75, f.z, isLeg ? '★' : '◈', isLeg ? 'Peixe Lendário' : (tp === 'ÉPICO' ? 'Peixe Épico' : 'Peixe Raro'), isLeg ? 'legend' : 'rare', 0.064);
        }
      }
    }

    // 3. Active hotspot, Water Echoes & Floating Planks
    if (!isOctopusArena() && game.hotspot && game.hotspot.active) {
      addHit(game.hotspot.x, 0.55, game.hotspot.z, '✦', 'Ressonância Éter', 'legend', 0.068);
    }
    if (!isOctopusArena() && typeof getActiveWaterEchoes === 'function') {
      getActiveWaterEchoes().forEach(ec => {
        if (ec && ec.spot) addHit(ec.spot.x, 0.75, ec.spot.z, '✧', 'Eco do Passado', 'relic', 0.072);
      });
    }
    if (isCanyon() && !game.woodBoatRepaired && Array.isArray(game.floatingPlanks)) {
      for (const pl of game.floatingPlanks) {
        if (pl && !pl.collected) {
          addHit(pl.x, 0.55, pl.z, '🪵', 'Tábua à Deriva', 'route', 0.064);
        }
      }
    }

    hits.sort((a, b) => a.d - b.d);
    game.searchMarkers = hits.slice(0, 8);
    if (Audio.playSearchPulse) Audio.playSearchPulse(game.searchMarkers.length);
    if (game.searchMarkers.length === 0) {
      showBanner('🔍 SONAR: Nenhum sinal no alcance (3m).', 1.6);
    }
  }

  function updateSearchMarkers(dt, vpMat) {
    if ((game.searchPulseCd || 0) > 0) game.searchPulseCd = Math.max(0, game.searchPulseCd - dt);
    if (game.sonarRadarWave) {
      game.sonarRadarWave.ttl -= dt;
      if (game.sonarRadarWave.ttl <= 0) game.sonarRadarWave = null;
    }
    const layer = document.getElementById('searchFloatLayer');
    const rightPanel = document.getElementById('sonarRightPanel');
    if (!Array.isArray(game.searchMarkers) || game.searchMarkers.length === 0) {
      if (layer && layer.childElementCount > 0) layer.innerHTML = '';
      if (rightPanel && !rightPanel.classList.contains('hidden')) {
        rightPanel.classList.add('hidden');
        rightPanel.innerHTML = '';
      }
      return;
    }
    const next = [];
    const w = canvas ? (canvas.clientWidth || canvas.width) : 960;
    const h = canvas ? (canvas.clientHeight || canvas.height) : 540;
    let html = '';
    let rightHtml = '';
    let maxOp = 0;
    for (const m of game.searchMarkers) {
      m.ttl -= dt;
      if (m.ttl <= 0) continue;
      next.push(m);
      const op = Math.min(1, m.ttl / 0.55);
      if (op > maxOp) maxOp = op;
      const kCls = `kind-${m.kind || 'rare'}`;
      rightHtml += `<div class="sonar-right-row ${kCls}" style="opacity:${op.toFixed(2)}"><span class="sonar-dot"></span><span>${m.badge} ${m.label}</span><span class="sonar-dist">${m.d.toFixed(1)}m</span></div>`;

      const x = m.x, y = m.y, z = m.z;
      const cx = vpMat[0] * x + vpMat[4] * y + vpMat[8] * z + vpMat[12];
      const cy = vpMat[1] * x + vpMat[5] * y + vpMat[9] * z + vpMat[13];
      const cw = vpMat[3] * x + vpMat[7] * y + vpMat[11] * z + vpMat[15];
      if (cw <= 0.05) continue;
      const sx = ((cx / cw) * 0.5 + 0.5) * w;
      const sy = (1 - ((cy / cw) * 0.5 + 0.5)) * h;
      if (sx < -40 || sx > w + 40 || sy < -30 || sy > h + 30) continue;
      html += `<div class="wa2-search-marker ${kCls}" style="left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;opacity:${op.toFixed(2)}"><span class="wa2-badge">${m.badge}</span><span>${m.label}</span></div>`;
    }
    game.searchMarkers = next;
    if (layer) layer.innerHTML = html;
    if (rightPanel) {
      if (next.length > 0) {
        rightPanel.classList.remove('hidden');
        rightPanel.innerHTML = rightHtml;
      } else {
        rightPanel.classList.add('hidden');
        rightPanel.innerHTML = '';
      }
    }
  }

  function activateBattleArtifactSlot(slotIdx = 0) {
    if (game.state !== 'FIGHTING') return;
    const activeSlots = typeof getEquippedActiveArtifactSlots === 'function' ? getEquippedActiveArtifactSlots() : [];
    const entry = activeSlots.find(s => s.slotIdx === slotIdx);
    if (!entry || !entry.art) return;
    const art = entry.art;
    const cds = Array.isArray(game.fight.artifactSlotCds) ? game.fight.artifactSlotCds : [0, 0, 0];
    if ((cds[slotIdx] || 0) > 0) {
      if (Audio.playErrorBeep) Audio.playErrorBeep();
      showBanner(`${art.icon} ${art.name} em recarga (${Math.ceil(cds[slotIdx])}s)!`, 1.1);
      return;
    }
    if (game.fight.stunTimer > 0 || game.fight.artifactCharging) return;
    initGameAudio();
    game.fight.artifactCharging = true;
    game.fight.artifactCharge = 0;
    game.fight.artifactLastKey = null;
    game.fight.activeArtifactSlot = slotIdx;
    game.fight.activeArtifactId = art.id;
    if (Audio.playArtifactChargeTick) Audio.playArtifactChargeTick(0.1, art.sfx);
    showBanner(`${art.icon} ${art.name.toUpperCase()} ATIVA! Alterne A ↔ D rápido!`, 1.8);
    updateBattleArtifactHUD();
  }

  function stepBattleArtifactInput(code) {
    if (game.state !== 'FIGHTING' || !game.fight.artifactCharging) return;
    const k = (code === 'KeyA' || code === 'ArrowLeft') ? 'A' : ((code === 'KeyD' || code === 'ArrowRight') ? 'D' : null);
    if (!k || k === game.fight.artifactLastKey) return;
    const art = (typeof getArtifactDef === 'function' ? getArtifactDef(game.fight.activeArtifactId) : null) || ARTIFACTS[0];
    const vfx = (art && art.vfx) || {};
    const sfx = (art && art.sfx) || {};
    game.fight.artifactLastKey = k;
    game.fight.artifactCharge = Math.min(100, (game.fight.artifactCharge || 0) + (art ? (art.chargeStep || 18) : 18));
    if (Audio.playArtifactChargeTick) Audio.playArtifactChargeTick(game.fight.artifactCharge / 100, sfx);
    spawnSplashBurst(game.player.x, game.player.y + 1.0, game.player.z, 4, vfx.burstColor || [0.35, 0.96, 1.0], 1.6, 'star');
    if (game.fight.artifactCharge >= 100) {
      const usedSlot = game.fight.activeArtifactSlot >= 0 ? game.fight.activeArtifactSlot : 0;
      game.fight.artifactCharging = false;
      game.fight.artifactCharge = 0;
      game.fight.artifactLastKey = null;
      if (!Array.isArray(game.fight.artifactSlotCds)) game.fight.artifactSlotCds = [0, 0, 0];
      game.fight.artifactSlotCds[usedSlot] = art ? (art.cooldown || 14.0) : 14.0;
      game.fight.stunTimer = art ? (art.stunDur || 3.5) : 3.5;
      game.fight.shockLineTimer = 1.25;
      game.fight.fishDir = 0;
      game.fight.heavyDive = false;
      game.fight.runicShock = false;
      game.fight.armorBrace = false;
      const tDrop = art ? (art.tensionDrop || 28) : 28;
      game.fight.tension = Math.max(4, game.fight.tension - tDrop);
      if (Audio.playArtifactShockDischarge) Audio.playArtifactShockDischarge(sfx);
      triggerImpactFlash(vfx.flashColor || 'rgba(56, 189, 248, 0.42)', 0.25);
      spawnSplashBurst(game.lure.x, 0.45, game.lure.z, 20, vfx.burstColor || [0.35, 0.98, 1.0], 3.4, 'star');
      pushWaterImpulse(game.lure.x, game.lure.z, 0.95, 4.2);
      showBanner(`${art.icon} ${art.name.toUpperCase()}! Peixe atordoado por ${game.fight.stunTimer.toFixed(1)}s (-${tDrop}% tensão)!`, 2.2);
    }
    updateBattleArtifactHUD();
  }

  function updateBattleArtifactHUD() { return UIMod.updateBattleArtifactHUD(_hudCtx()); }

  function startGameFromTitle(silent = false) {
    if (!game.titleScreen) return;
    game.titleScreen = false;
    game.titleFadePhase = 'IDLE';
    setTimePhase(game.titleSavedPhase || (game.titleSavedNight ? 'NIGHT' : 'DAY'), true);
    Audio.setTitleMusic(false);
    initGameAudio();
    if (!silent) Audio.playTitleStartChime();
    if (appShellEl) appShellEl.classList.remove('is-title');
    if (titleFadeEl) titleFadeEl.classList.remove('active');
    if (titleOverlayEl) {
      titleOverlayEl.classList.add('title-closing');
      setTimeout(() => { if (!game.titleScreen) titleOverlayEl.classList.add('hidden'); }, 450);
    }
    ensureFloatingPlanks();
    if (isSailingBoat()) {
      game.savedCam = { yaw: 0.72, pitch: 0.42, dist: 11.4, target: [game.boat.x, 1.0, game.boat.z] };
    } else if (!game.arkIntroDone) {
      camYaw = -0.82; camPitch = 0.46; camDist = 9.4; camTarget = [10.4, 1.85, -0.4];
      game.savedCam = { yaw: -0.82, pitch: 0.46, dist: 9.4, target: [10.4, 1.85, -0.4] };
    } else {
      game.savedCam = { yaw: 0.44, pitch: 0.38, dist: 12.6, target: [-2.2, 0.9, -0.8] };
    }
    game.camRestoreTimer = 1.1;
    updateHUD();
    if (!silent) {
      triggerAreaTitleCard(game.biome, false);
      const welcomeMsg = isSanctuary()
        ? '🔔 Área 1.1 • Santuário do Sino Afogado!'
        : (!game.arkIntroDone
          ? '✨ Área 1.0 • Cânion de Filgaia! Fale com o Ark (!) no acampamento.'
          : '🎣 Área 1.0 • Bem-vindo ao Cânion de Filgaia!');
      showBanner(welcomeMsg, 2.2);
    }
  }

  if (btnTitleSwitchEl) {
    btnTitleSwitchEl.addEventListener('pointerdown', e => { e.stopPropagation(); });
    btnTitleSwitchEl.addEventListener('click', e => {
      e.stopPropagation();
      Audio.tryStartTitleMusic();
      switchTitleScene();
      syncTitleUI();
    });
  }
  if (btnTitleAudioEl) {
    btnTitleAudioEl.addEventListener('pointerdown', e => { e.stopPropagation(); });
    btnTitleAudioEl.addEventListener('click', e => {
      e.stopPropagation();
      if (!Audio.isAudioUnlocked()) {
        Audio.tryStartTitleMusic();
      } else {
        const on = Audio.toggleAudio();
        document.getElementById('btnAudio').innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
        if (on) Audio.tryStartTitleMusic();
      }
      syncTitleUI();
    });
  }
  if (titleOverlayEl) {
    titleOverlayEl.addEventListener('pointerdown', e => {
      if (e.target === btnTitleAudioEl || e.target === btnTitleSwitchEl) return;
      e.preventDefault();
      e.stopPropagation();
      startGameFromTitle();
    });
  }

  function toggleRodMode() {
    if (game.titleScreen) startGameFromTitle(true);
    initGameAudio();
    if (isOctopusArena()) {
      game.rodEquipped = true;
      showBanner('🐙 Use [A/D] para desviar e [ESPAÇO / Clique] para fisgar e puxar!', 1.8);
      return;
    }
    if (game.rodEquipped) {
      if (['BITE', 'FIGHTING', 'SHOWCASE', 'CASTING', 'CHARGING'].includes(game.state)) {
        Audio.playErrorBeep();
        showBanner('⚠️ Termine a ação atual antes de guardar a vara!', 1.2);
        return;
      }
      if (game.state === 'FISHING' || game.state === 'FAKE_BITE') {
        game.state = 'IDLE'; game.reeling = false;
        game.perfectCast = false; game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
        resetTechState();
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        Audio.updateCastChargeAudio(false, 0, 'YELLOW');
      }
      game.rodEquipped = false;
      game.player.rodDrawTimer = 0.24;
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      game.boat.moveTarget = null;
      game.boat.pendingInteract = null;
      Audio.playRodToggle(false);
      flashVignette('#22d3ee', 0.25);
      showBanner(isSailingBoat() ? '🚣 Âncora recolhida! Navegue com WASD ou clicando na água.' : '🎒 Vara guardada! Explore o acampamento.', 1.4);
    } else {
      game.rodEquipped = true;
      game.player.rodDrawTimer = 0.24;
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      game.player.moving = false;
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0;
      game.player.facing = 1;
      Audio.playRodToggle(true);
      flashVignette('#fbbf24', 0.25);
      if (isSailingBoat()) {
        game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
        game.boat.moveTarget = null; game.boat.pendingInteract = null;
        const bx = game.boat.x, bz = game.boat.z;
        const fwdX = -Math.sin(game.boat.yaw), fwdZ = -Math.cos(game.boat.yaw);
        const defAim = clampToRiver(bx + fwdX * 4.8, bz + fwdZ * 4.8);
        game.aim.x = defAim.x; game.aim.z = defAim.z;
        if (fpMode) {
          fpYaw = game.boat.yaw; fpPitch = -0.28;
        } else {
          game.savedCam = { yaw: camYaw, pitch: 0.56, dist: 10.2, target: [bx, 0.95, bz] };
          game.camRestoreTimer = 0.85;
        }
        showBanner('⚓ Barco ancorado! Clique em qualquer direção 360° na água para arremessar.', 1.5);
        updateAimReqPower();
      } else {
        if (fpMode) {
          fpYaw = 1.38; fpPitch = -0.30;
        } else {
          game.savedCam = (lastThirdPreset === 1)
            ? { yaw: -0.45, pitch: 0.58, dist: 13.6, target: [-3.6, 1.25, -2.4] }
            : { yaw: 0.44, pitch: 0.54, dist: 12.2, target: [-2.4, 1.05, -0.7] };
          game.camRestoreTimer = 1.15;
        }
        if (game.player.x > 4.2) {
          showBanner('🎣 Vara equipada! Aproxime-se do píer para pescar.', 1.5);
        } else {
          showBanner('🎣 Vara equipada! Clique na água para pescar.', 1.3);
          updateAimReqPower();
        }
      }
    }
    updateHUD();
  }

  function applyBiomeSwitch(targetBiome) {
    const dest = targetBiome === 'sunken_bell'
      ? 'sunken_bell'
      : (targetBiome === 'celestial_grotto' ? 'celestial_grotto' : 'canyon');
    game.biome = dest;
    game.canyonBoatMode = dest === 'celestial_grotto';
    game.passageCooldown = 1.8;
    game.state = 'IDLE';
    game.reeling = false;
    game.perfectCast = false;
    game.inHotspot = false;
    game.inEchoId = null;
    game.shipyardFocus.active = false;
    game.hotspot.active = false;
    game.hotspot.timer = 9;
    game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    if (game.birdThief) {
      game.birdThief.state = 'IDLE';
      game.birdThief.stolenFish = null;
    }
    resetTechState();
    game.extraRings = [];
    game.particles = [];
    game.trail = [];
    game.waterSigns = [];
    game.waterSignT = 0;
    game.waterImpulses = [];
    game.waterStructCd = {};
    game.searchMarkers = [];
    if (game.golemEvent && game.golemEvent.phase !== 'DORMANT' && game.golemEvent.phase !== 'AWAKENED') {
      Object.assign(game.golemEvent, {
        phase: 'AWAKENED',
        t: 0,
        leverAngle: 0.58,
        doorOpen: 1,
        riseT: 1,
        runeGlow: 0.9,
        energySeq: 4,
        energyProgress: 1,
        headLift: 1,
        eyeGlow: 1,
        corePulse: 0.9,
        poseT: 1,
        boltTimer: 0,
        _fractured: true,
        _fractured2: true,
        _revealBolt: true,
      });
      game.camRestoreTimer = 0;
      if (typeof saveProgress === 'function') saveProgress();
    }
    triggerAreaTitleCard(dest, true);
    game.bellEvent.phase = 'IDLE';
    game.bellEvent.swayAmp = 0;
    if (game.waterfallAscent) {
      game.waterfallAscent.active = false;
      game.waterfallAscent.t = 0;
      game.waterfallAscent.triggered = false;
    }
    game.boat.physPitch = 0;
    game.boat.physRoll = 0;
    game.boat.y = 0.08;
    game.lightSnap = true;
    Audio.setBattleMusic(false);
    if (Audio.setOctopusBossMusic) Audio.setOctopusBossMusic(false);
    Audio.updateCastChargeAudio(false, 0, 'YELLOW');
    Audio.updateLineTensionAudio(false, 0, false, false);

    if (dest === 'celestial_grotto') {
      game.boat.x = 8.9; game.boat.y = 0.08; game.boat.z = 7.4;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
      game.boat.yaw = 0.52;
      game.boat.oarPhase = 0; game.boat.lastOarIdx = 0; game.boat.wakeTimer = 0;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = game.boat.x; game.player.y = 0.24; game.player.z = game.boat.z;
      game.player.dirX = -Math.sin(game.boat.yaw); game.player.dirZ = -Math.cos(game.boat.yaw);
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0; game.player.moving = false;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      game.rodEquipped = false;
      game.aim.x = 3.5; game.aim.z = 3.0;
      camTarget = [3.2, 1.9, 1.8];
      camYaw = -0.34;
      camPitch = 0.24;
      camDist = 14.0;
      game.camRestoreTimer = 0;
      if (fpMode) { fpYaw = game.boat.yaw; fpPitch = -0.22; }
      spawnFishes(false);
      game.legendary.cooldown = 16;
      updateAimReqPower();
      updateHUD();
      saveProgress();
      showBanner('💎 Gruta Celestial • Você subiu a cachoeira até a caverna subterrânea! Explore a fábrica e cuidado com o Redemoinho.', 3.8);
      return;
    }

    if (dest === 'sunken_bell') {
      game.boat.x = 8.8; game.boat.y = 0.08; game.boat.z = 10.6;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
      game.boat.yaw = Math.PI * 0.5;
      game.boat.oarPhase = 0; game.boat.lastOarIdx = 0; game.boat.wakeTimer = 0;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = game.boat.x; game.player.y = 0.24; game.player.z = game.boat.z;
      game.player.dirX = -Math.sin(game.boat.yaw); game.player.dirZ = -Math.cos(game.boat.yaw);
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0; game.player.moving = false;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      game.rodEquipped = false;
      game.aim.x = 4.2; game.aim.z = 10.6;
      camTarget = [8.8, 1.0, 10.6]; camYaw = 0.62; camPitch = 0.52; camDist = 8.4;
      game.camRestoreTimer = 0;
      if (fpMode) { fpYaw = game.boat.yaw; fpPitch = -0.22; }
      Audio.playSunkenBellToll(146.83, 2.2, 0.075);
    } else {
      game.boat.x = BOAT_POS.x; game.boat.y = BOAT_POS.y; game.boat.z = BOAT_POS.z;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0; game.boat.yaw = 0.06;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = BOAT_DOCK_SIDE.x; game.player.y = BOAT_DOCK_SIDE.y; game.player.z = BOAT_DOCK_SIDE.z;
      game.player.dirX = -1; game.player.dirZ = 0;
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0; game.player.moving = false;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      game.rodEquipped = false;
      game.aim.x = -5.5; game.aim.z = 4.8;
      camTarget = [0.85, 0.95, 5.25]; camYaw = -0.58; camPitch = 0.44; camDist = 8.6;
      game.camRestoreTimer = 0;
      if (fpMode) { fpYaw = 1.38; fpPitch = -0.30; }
      ensureFloatingPlanks();
      Audio.playBoatOarStroke();
    }
    spawnFishes(false);
    game.legendary.cooldown = dest === 'sunken_bell' ? 9 : 14;
    updateAimReqPower();
    updateHUD();
    saveProgress();
    showBanner(
      dest === 'sunken_bell'
        ? '🔔 Área 1.1 • Santuário do Sino Afogado! Navegue com WASD/clique e [Q] ancora para pescar.'
        : '🏞️ Área 1.0 • Retornou ao Cânion de Filgaia (ao lado do barco)!',
      2.4
    );
  }

  function travelToBiome(targetBiome, instant = false) {
    const dest = targetBiome === 'sunken_bell'
      ? 'sunken_bell'
      : (targetBiome === 'celestial_grotto' ? 'celestial_grotto' : 'canyon');
    if (dest === game.biome) return false;
    if (game.titleScreen) startGameFromTitle(true);
    if (dest === 'sunken_bell' && !game.woodBoatRepaired) {
      Audio.playErrorBeep();
      showBanner(`🪵 O Barco de Madeira está quebrado! Pesque ${WOOD_PLANKS_NEEDED} tábuas e entregue ao Ark (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}).`, 2.4);
      return false;
    }
    if (dest === 'celestial_grotto' && !instant) {
      if (getInstalledBoatStage() < PAST_FRAGMENTS.length) {
        Audio.playErrorBeep();
        showBanner(`💎 Monte o Barco com Turbo (${getInstalledBoatStage()}/10) para zarpar rumo à Gruta Celestial!`, 2.6);
        return false;
      }
      if (!game.octopusBossDefeated) {
        if (game.state !== 'IDLE' || game.biomeTravel.active) {
          Audio.playErrorBeep();
          showBanner('⚠️ Termine a ação atual antes de zarpar!', 1.2);
          return false;
        }
        enterOctopusArena();
        showBanner('🐙 O Oráculo da Fenda bloqueia o caminho para a Gruta Celestial! Derrote-o primeiro!', 3.4);
        return true;
      }
    }
    if (game.state !== 'IDLE' || (game.biomeTravel.active && !instant)) {
      Audio.playErrorBeep();
      showBanner('⚠️ Termine a ação atual antes de viajar!', 1.2);
      return false;
    }
    if (instant) {
      game.biomeTravel = { active: false, target: null, phase: 'IDLE', t: 0 };
      if (titleFadeEl) titleFadeEl.classList.remove('active');
      applyBiomeSwitch(dest);
      return true;
    }
    game.biomeTravel = { active: true, target: dest, phase: 'OUT', t: 0 };
    if (titleFadeEl) titleFadeEl.classList.add('active');
    Audio.playBoatOarStroke();
    return true;
  }


  function triggerInteraction(target) {
    if (target === 'expedition_dock') openExpeditionMap();
    else if (target === 'canyon_dock') disembarkCanyonBoat();
    else if (target === 'canyon_south_passage') travelToBiome('sunken_bell', false);
    else if (target === 'waterfall_ascent') startWaterfallAscent();
    else if (target === 'canyon_lever') {
      if (game.golemEvent && game.golemEvent.phase === 'DORMANT') {
        if (game.boat) {
          game.boat.moveTarget = null;
          game.boat.pendingInteract = null;
        }
        activateWaterfallLever();
      }
    }
    else if (target === 'sanctuary_return_passage') travelToBiome('canyon', false);
    else if (target === 'robot') {
      if (!game.arkIntroDone) openArkIntroModal();
      else if (!game.woodBoatRepaired && game.woodPlanks >= WOOD_PLANKS_NEEDED) openRobotShop('upgrades');
      else openRobotShop(getCarriedFragments().length > 0 ? 'boat' : game.shopTab);
    } else if (target === 'shipyard') {
      if (getCarriedFragments().length > 0) {
        deliverPastFragments(false);
      } else if (getInstalledBoatStage() >= PAST_FRAGMENTS.length) {
        travelToBiome('celestial_grotto', false);
      } else {
        openRobotShop('boat', false);
      }
    } else if (target === 'relic_canyon') {
      collectPastFragment('frag_turb_l', 'explore');
    } else if (target === 'relic_sanctuary') {
      collectPastFragment('frag_boiler', 'explore');
    } else if (target === 'shock_artifact_1_1') {
      collectSanctuaryShockArtifact();
    } else if (target === 'cartographer') openCartographerModal();
    else if (target === 'ruin_stele') inspectRuinStele();
    else if (target === 'bell_chime') ringSunkenBell('interact');
    else if (target === 'campfire' || target === 'sanc_campfire') goToBase(true);
    else if (target === 'sanc_tipboard') openSanctuaryTipBoardModal();
    else if (target === 'trophy') openBestiaryModal();
    else if (target === 'grotto_lever') toggleGrottoFactoryLever();
    else if (target === 'grotto_terminal') openGrottoTerminalModal();
    else if (target && target.startsWith('grotto_res:')) {
      collectGrottoResource(parseInt(target.split(':')[1], 10));
    }
    else if (target === 'house_door') enterPlayerHouse();
    else if (target && target.startsWith('town_building:')) {
      openTownBuildingModal(target.slice('town_building:'.length), false);
    }
    else if (target === 'hi_bed') sleepInHouseBed();
    else if (target === 'hi_frame') openHouseFramePicker();
    else if (target === 'hi_chest') interactHouseChest();
    else if (target === 'hi_heater') {
      const ph = getTimePhase();
      const wx = (game.weather && game.weather.type) ? game.weather.type : 'CLEAR';
      const isCold = ph === 'NIGHT' || ph === 'DUSK' || ph === 'DAWN' || wx === 'RAIN' || wx === 'ETHER_RAIN';
      const isLv2 = (game.houseLv || 0) >= 2;
      showBanner(isLv2
        ? '💠 Caldeira de Cristal (Nv.2) — Chaminé reforçada aquecendo a oficina.'
        : (isCold ? '🔥 Aquecedor aceso — fumaça quente subindo pela chaminé metálica!' : '🪵 Aquecedor em brasa baixa durante o dia claro.'), 2.4);
      Audio.playUiBlip(560);
    } else if (target === 'hi_window') {
      const ph = getTimePhase();
      const phInfo = TIME_PHASE_INFO[ph] || TIME_PHASE_INFO.DAY;
      const wxMap = { CLEAR: 'céu limpo', RAIN: 'chuva', ETHER_RAIN: 'Chuva de Éter ✨', WIND: 'vento forte' };
      const wxLbl = wxMap[(game.weather && game.weather.type) || 'CLEAR'] || 'céu limpo';
      showBanner(`🪟 Pela janela: ${phInfo.icon} ${phInfo.label} (${wxLbl}).`, 2.4);
      Audio.playUiBlip(620);
    } else if (target === 'hi_door') exitPlayerHouse();
    else if (target && target.startsWith('old_wood:')) {
      collectOldWoodSpot(parseInt(target.split(':')[1], 10));
    }
    else if (target && target.startsWith('tree_branch:')) {
      const idx = parseInt(target.split(':')[1], 10);
      if (!Array.isArray(game.collectedBranches)) game.collectedBranches = [];
      if (!game.collectedBranches.includes(idx)) {
        game.collectedBranches.push(idx);
        game.oldWood = Math.max(0, Math.floor(game.oldWood || 0)) + 1;
        initGameAudio();
        if (Audio.playPickup) Audio.playPickup();
        else Audio.playUiBlip(620);
        const bs = TREE_BRANCH_SPOTS[idx];
        if (bs) spawnSplashBurst(bs[0], bs[1] + 0.2, bs[2], 8, [0.95, 0.78, 0.36], 1.8, 'drop');
        showBanner(`🌿 Galho caído coletado! (+1 Madeira Velha • ${game.oldWood}/${HOUSE_OLD_WOOD_NEEDED})`, 2.0);
        saveProgress();
        updateHUD();
      }
    }
    else if (target === 'boat') {
      if (!game.woodBoatRepaired) {
        Audio.playErrorBeep();
        showBanner(`🪵 Barco de Madeira avariado! Pesque ${WOOD_PLANKS_NEEDED} tábuas e entregue ao Ark (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}).`, 2.2);
        return;
      }
      boardCanyonBoat();
    }
  }

  function startWaterfallAscent() {
    if (!isCanyon() || !game.canyonBoatMode || game.biomeTravel.active || (game.waterfallAscent && game.waterfallAscent.active)) return false;
    if (!canActiveBoatClimbWaterfall()) {
      game.waterfallRejectTimer = 1.65;
      game.boat.moveTarget = null;
      game.boat.pendingInteract = null;
      game.boat.vz = Math.max(game.boat.vz || 0, 1.6);
      pushWaterImpulse(WATERFALL_POS.x, WATERFALL_POS.z + 1.4, 0.88, 1.32);
      spawnSplashBurst(WATERFALL_POS.x, 0.35, WATERFALL_POS.z + 1.15, 14, [1.0, 0.62, 0.22], 2.4);
      flashVignette('#f59e0b', 0.22);
      Audio.playErrorBeep();
      if (isTurbineBoatComplete()) {
        showBanner('🚀 Selecione o Barco 02 (Duas Turbinas) na Oficina do Ark para subir a cachoeira!', 2.6);
      } else {
        showBanner(`💎 Monte o Barco com Turbo (${getInstalledBoatStage()}/10) para subir a cachoeira!`, 2.5);
      }
      updateHUD();
      return false;
    }
    game.state = 'IDLE';
    game.reeling = false;
    game.rodEquipped = false;
    game.boat.moveTarget = null;
    game.boat.pendingInteract = null;
    game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
    game.waterfallAscent = {
      active: true,
      t: 0,
      dur: 2.65,
      phase: 'APPROACH',
      phaseSpeed: 2.0,
      turboStarted: false,
      surgeTimer: 0.1,
      startX: game.boat.x,
      startZ: game.boat.z,
      startYaw: game.boat.yaw,
      triggered: false
    };
    initGameAudio();
    if (Audio.playSplash) Audio.playSplash(true, 0);
    if (Audio.playUiBlip) Audio.playUiBlip(680);
    showBanner(game.octopusBossDefeated
      ? '🚀 Turbinas no máximo! Subindo a cachoeira rumo à Gruta Celestial!'
      : '🚀 Turbinas no máximo! Algo gigante guarda o topo da cachoeira...', 2.6);
    updateHUD();
    return true;
  }

  function openGrottoTerminalModal() { return UIMod.openGrottoTerminalModal(game, showSimpleModal, closeModal); }
  function openSanctuaryTipBoardModal() { return UIMod.openSanctuaryTipBoardModal(showSimpleModal, closeModal); }

  function pressAction(fromPointer = false, clickX = null, clickY = null) {
    initGameAudio();
    if (isOctopusArena()) {
      if (game.boss.phase === 'TIRED') {
        tryHookBossTentacle(fromPointer, clickX, clickY);
        game.reeling = true;
      } else if (game.boss.phase === 'REELING_TENTACLE') {
        game.reeling = true;
        game.boss.reelProgress = Math.min(100, (game.boss.reelProgress || 0) + 18);
        const tn = game.boss.tentacles.find(x => x.id === game.boss.hookedIdx);
        if (tn) spawnSplashBurst(tn.x, tn.y * 0.5, tn.z, 5, [1.0, 0.90, 0.35], 2.0, 'star');
        if (Audio.playReelTick) Audio.playReelTick(game.boss.reelProgress / 100, 'aligned');
      }
      return;
    }
    if (!game.rodEquipped) {
      const near = getActiveInteract();
      if (near) triggerInteraction(near);
      else {
        Audio.playUiBlip(540);
        showBanner(isSailingBoat() ? '🚣 Use WASD ou clique na água para navegar! [Q] ancora para pescar.' : '🚶 Use WASD ou clique no chão p/ explorar!', 1.2);
      }
      return;
    }
    if (game.state === 'IDLE') {
      if (!canFishHere()) {
        Audio.playErrorBeep();
        showBanner('🚶 Guarde a vara (Q) e volte ao píer para pescar!', 1.4);
        return;
      }
      if (game.bucket.length >= getBucketMax()) {
        Audio.playErrorBeep();
        const bucketBtns = isSanctuary()
          ? [
            { label: 'Fechar', fn: closeModal },
            { label: '⛵ Voltar ao Cânion (Vender)', primary: true, fn: () => { closeModal(); travelToBiome('canyon', false); } }
          ]
          : [
            { label: 'Fechar', fn: closeModal },
            { label: '🏕️ Vender & Dia/Noite', primary: true, fn: () => { closeModal(); goToBase(); } }
          ];
        showSimpleModal('🪣 Balde Cheio!', 'AVISO', `Seu balde atingiu ${getBucketMax()}/${getBucketMax()} peixes. Venda na <b>Fogueira</b> ou com o <b>Ark</b>!`, bucketBtns);
        return;
      }
      updateAimReqPower();
      if (game.aim.outOfRange) {
        Audio.playErrorBeep();
        flashVignette('#f43f5e', 0.22);
        updateAimZoneHUD();
        showBanner(`⛔ Fora do alcance da ${game.equippedRod.short} (máx ${game.equippedRod.maxDist}m)! Mire mais perto ou compre uma vara melhor.`, 1.8);
        return;
      }
      game.lastCastZone = 'YELLOW';
      game.state = 'CHARGING'; game.castPower = 0.05; game.castDir = 1;
      updateHUD();
    } else if (game.state === 'FAKE_BITE') {
      scareFish(game.fakeBite.fish);
      game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      game.state = 'FISHING';
      game.strikeTimer = 0.25;
      Audio.playErrorBeep();
      flashVignette('#f43f5e', 0.25);
      showBanner('😅 Era finta! O peixe fugiu assustado!', 1.35);
      updateHUD();
    } else if (game.state === 'BITE') {
      hookAndStartFight(game.fight.fish);
    } else if (game.state === 'FISHING') {
      if (game.strikeActive) return;
      if (!game.reeling) {
        game.tech.reelDownAt = performance.now() * 0.001;
      }
      game.attractPulseTimer = Math.max(game.attractPulseTimer || 0, 1.2);
      checkPrematureStalkSpook(1.38);
      game.reeling = true;
    } else if (game.state === 'FIGHTING') {
      tryJumpCrit();
      game.reeling = true;
    } else if (game.state === 'SHOWCASE' && (game.showcase.elapsed || 0) > 0.55) {
      exitShowcase();
    }
  }

  function releaseAction() {
    game.reeling = false;
    if (game.state === 'CHARGING') {
      const zone = getCastZone();
      const px = isSailingBoat() ? game.boat.x : game.player.x;
      const pz = isSailingBoat() ? game.boat.z : game.player.z;
      const dx = game.aim.x - px, dz = game.aim.z - pz;
      const dAim = Math.hypot(dx, dz) || 1;
      const ux = dx / dAim, uz = dz / dAim;
      const maxD = game.equippedRod.maxDist;
      let landX = game.aim.x, landZ = game.aim.z;
      if (dAim > maxD) { landX = px + ux * maxD; landZ = pz + uz * maxD; }
      if (zone === 'YELLOW') {
        const sd = Math.max(isSailingBoat() ? 1.55 : 1.1, Math.min(maxD, castPowerToDist(game.castPower, maxD)));
        landX = px + ux * sd; landZ = pz + uz * sd;
        showBanner('🟡 Faltou força! Caiu curto.', 1.2);
      } else if (zone === 'RED') {
        const od = Math.min(maxD, Math.max(dAim + 0.55, castPowerToDist(game.castPower, maxD)));
        landX = px + ux * od; landZ = pz + uz * od;
        showBanner('🔴 Passou da força! Foi além.', 1.2);
      } else {
        flashVignette('#10b981', 0.25);
        spawnSplashBurst(px + (isSailingBoat() ? ux * 0.85 : -0.8), game.player.y + 1.4, pz + (isSailingBoat() ? uz * 0.85 : 0), 6, [0.4, 1.0, 0.6], 1.8);
        showBanner('🟢 Lançamento Perfeito!', 1.0);
      }
      if (isSailingBoat() && Math.hypot(landX - px, landZ - pz) < 1.45) {
        landX = px + ux * 1.55;
        landZ = pz + uz * 1.55;
      }
      const cl = clampToRiver(landX, landZ);
      game.perfectCast = (zone === 'GREEN');
      game.inHotspot = false;
      game.inEchoId = null;
      game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      resetTechState();
      const anc = getLureAnchor(cl.x, cl.z);
      const x0 = anc.x, y0 = game.player.y + 1.35, z0 = anc.z;
      game.lure.x = x0; game.lure.y = y0; game.lure.z = z0;
      game.lure.wakeTimer = 0;
      const castDist = Math.hypot(cl.x - x0, cl.z - z0);
      const CAST_G = 9.5;
      const vy = 2.45 + Math.min(1.0, castDist / 18.0) * 2.55;
      const tAir = (vy + Math.sqrt(vy * vy + 2 * CAST_G * y0)) / CAST_G;
      game.lure.vx = (cl.x - x0) / tAir;
      game.lure.vz = (cl.z - z0) / tAir;
      game.lure.vy = vy;
      game.state = 'CASTING'; game.strikeTimer = 0.24; game.player.castElapsed = 0;
      Audio.updateCastChargeAudio(false, 0, 'YELLOW');
      Audio.playCastWhoosh(zone);
      updateHUD();
    }
  }

  reelBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pressAction(); });
  reelBtn.addEventListener('pointerup', e => { e.stopPropagation(); releaseAction(); });
  reelBtn.addEventListener('pointerleave', releaseAction);
  reelBtn.addEventListener('pointercancel', releaseAction);

  const rodPad = document.getElementById('rodPad');
  const rodKnob = document.getElementById('rodKnob');
  let padActive = false, padStart = { x:0, y:0, cx:0, cy:0 }, lastSwipe = null;

  function setKnob(dx, dy) {
    const m = 24, l = Math.hypot(dx, dy), s = l > m ? m / l : 1;
    rodKnob.style.transform = `translate(${dx * s}px, ${dy * s}px)`;
    game.rodTilt = Math.max(-1, Math.min(1, dx / m));
    game.padY = Math.max(-1, Math.min(1, dy / m));
  }

  rodPad.addEventListener('pointerdown', e => {
    initGameAudio(); e.stopPropagation(); padActive = true; rodPad.setPointerCapture(e.pointerId);
    const r = rodPad.getBoundingClientRect();
    padStart = { x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    lastSwipe = null;
    if (game.state === 'FIGHTING' || !game.rodEquipped) setKnob(e.clientX - padStart.cx, e.clientY - padStart.cy);
  });
  rodPad.addEventListener('pointermove', e => {
    if (!padActive) return;
    const dx = e.clientX - padStart.x, dy = e.clientY - padStart.y;
    if (game.state === 'FIGHTING' || !game.rodEquipped) setKnob(e.clientX - padStart.cx, e.clientY - padStart.cy);
    else setKnob(dx, dy);
    if (game.rodEquipped && game.state === 'FISHING' && !lastSwipe && Math.hypot(dx, dy) > 18) {
      lastSwipe = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'UP' : 'DOWN') : (dx < 0 ? 'LEFT' : 'RIGHT');
      triggerTech(lastSwipe);
    } else if (game.rodEquipped && game.state === 'FIGHTING' && !lastSwipe && dy < -18 && Math.abs(dy) > Math.abs(dx)) {
      lastSwipe = 'UP';
      tryJumpCrit();
    }
  });
  const endPad = () => { if (!padActive) return; padActive = false; setKnob(0, 0); };
  rodPad.addEventListener('pointerup', endPad);
  rodPad.addEventListener('pointercancel', endPad);

  const keys = {};
  window.addEventListener('keydown', e => {
    if (game.titleScreen) {
      if (['ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight','MetaLeft','MetaRight','F5','F11','F12'].includes(e.code)) return;
      e.preventDefault();
      keys[e.code] = true;
      startGameFromTitle();
      return;
    }
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    if (keys[e.code]) return; keys[e.code] = true;
    if (game.inHouse) {
      if (e.code === 'Escape') {
        if (isHousePickerOpen()) {
          document.getElementById('houseFramePicker')?.classList.add('hidden');
          const ho = document.getElementById('houseOverlay');
          if (ho) { ho.classList.remove('is-picker-only'); ho.classList.add('hidden'); }
          Audio.playUiBlip(500);
        } else {
          Audio.playUiBlip(540);
          exitPlayerHouse();
        }
        return;
      }
      if (!isHousePickerOpen() && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
        const nearH = getActiveInteract();
        if (nearH) triggerInteraction(nearH);
        return;
      }
      if (isHousePickerOpen()) return;
      return;
    }
    const modalOpen = isModalOpen();
    if (modalOpen) {
      if (e.code === 'Escape') { Audio.playUiBlip(540); closeModal(); }
      return;
    }
    if (game.biomeTravel.active) return;
    if (game.state === 'SHOWCASE') {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        if ((game.showcase.elapsed || 0) > 0.55) exitShowcase();
      }
      return;
    }
    if (e.code === 'KeyQ') { toggleRodMode(); return; }
    if (e.code === 'KeyF') { triggerSearchPulse(); return; }
    if (e.code === 'KeyG') { initGameAudio(); openExpeditionMap(); return; }
    if (e.code === 'KeyV') { initGameAudio(); toggleFirstPerson(); return; }
    if (e.code === 'KeyR') {
      initGameAudio();
      if (game.state === 'FIGHTING') { activateBattleArtifactSlot(1); return; }
      quickRecast();
      return;
    }
    if (e.code === 'KeyT') {
      if (game.state === 'FIGHTING') { initGameAudio(); activateBattleArtifactSlot(2); return; }
    }
    if (e.code === 'KeyB') {
      initGameAudio();
      if (game.state === 'IDLE') openBestiaryModal();
      else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para abrir o Bestiário!', 1.2); }
      return;
    }
    if (e.code === 'KeyM') {
      initGameAudio();
      if (game.state === 'IDLE') openStatusModal();
      else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para abrir o Menu!', 1.2); }
      return;
    }
    if (e.code === 'KeyL') { initGameAudio(); cycleOwnedLure(); return; }
    if (/^Digit[1-7]$/.test(e.code)) {
      initGameAudio();
      equipLureByIndex(parseInt(e.code.slice(5), 10) - 1);
      return;
    }
    if (e.code === 'KeyE') {
      initGameAudio();
      if (game.state === 'FIGHTING') { activateBattleArtifactSlot(0); return; }
      const near = getActiveInteract();
      if (near) triggerInteraction(near);
      return;
    }
    if (game.state === 'FIGHTING' && game.fight.artifactCharging && ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'].includes(e.code)) {
      stepBattleArtifactInput(e.code);
    }
    if (e.code === 'Space') pressAction();
    if (game.rodEquipped && game.state === 'FIGHTING' && (e.code === 'KeyW' || e.code === 'ArrowUp')) {
      tryJumpCrit();
    }
    if (game.rodEquipped && game.state === 'FISHING') {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') triggerTech('UP');
      if (e.code === 'KeyS' || e.code === 'ArrowDown') triggerTech('DOWN');
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') triggerTech('LEFT');
      if (e.code === 'KeyD' || e.code === 'ArrowRight') triggerTech('RIGHT');
    }
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === 'Space') releaseAction();
  });
  window.addEventListener('blur', () => {
    Object.keys(keys).forEach(k => { keys[k] = false; });
    game.reeling = false;
  });

  let dragging = false, waterHold = false, lx = 0, ly = 0, downPos = { x: 0, y: 0, moved: false };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    initGameAudio(); canvas.setPointerCapture(e.pointerId);
    game.camRestoreTimer = 0;
    downPos = { x: e.clientX, y: e.clientY, moved: false };
    if (isOctopusArena() && !isModalOpen() && !game.biomeTravel.active && e.button === 0) {
      waterHold = true;
      lx = e.clientX; ly = e.clientY;
      pressAction(true, e.clientX, e.clientY);
      return;
    }
    if (!isModalOpen() && !game.biomeTravel.active && !fpMode && e.button === 0 && game.rodEquipped && game.state === 'IDLE' && canFishHere()) {
      const hit = raycastWater(e.clientX, e.clientY);
      if (hit) { game.aim.x = hit.x; game.aim.z = hit.z; waterHold = true; lx = e.clientX; ly = e.clientY; pressAction(); return; }
    }
    dragging = true; lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('pointermove', e => {
    if (waterHold) {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) {
        if (game.state === 'CHARGING') {
          game.state = 'IDLE';
          Audio.updateCastChargeAudio(false, 0, 'YELLOW');
          updateHUD();
        }
        waterHold = false;
        dragging = true;
        downPos.moved = true;
        lx = e.clientX; ly = e.clientY;
      }
      return;
    }
    if (!dragging) {
      if (!fpMode && game.rodEquipped && game.state === 'IDLE') {
        const hover = raycastWater(e.clientX, e.clientY);
        if (hover) { game.aim.x = hover.x; game.aim.z = hover.z; updateAimReqPower(); updateAimZoneHUD(); }
      }
      return;
    }
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) downPos.moved = true;
    if (game.state === 'SHOWCASE') {
      game.showcase.inspectYaw = (game.showcase.inspectYaw || 0) + (e.clientX - lx) * 0.014;
      game.showcase.inspectPitch = Math.max(-0.55, Math.min(0.55, (game.showcase.inspectPitch || 0) + (e.clientY - ly) * 0.010));
      lx = e.clientX; ly = e.clientY;
      return;
    }
    if (fpMode) {
      fpYaw -= (e.clientX - lx) * 0.0065;
      fpPitch = Math.max(-1.02, Math.min(0.68, fpPitch - (e.clientY - ly) * 0.0055));
    } else {
      camYaw -= (e.clientX - lx) * 0.008;
      camPitch = Math.max(0.18, Math.min(1.0, camPitch + (e.clientY - ly) * 0.006));
    }
    lx = e.clientX; ly = e.clientY;
  });
  const endCanvasPointer = e => {
    const wasClick = dragging && !downPos.moved && e.button === 0;
    dragging = false;
    if (waterHold) { waterHold = false; releaseAction(); return; }
    if (!wasClick || isModalOpen() || game.biomeTravel.active) return;
    if (game.state === 'BITE') { pressAction(); return; }
    if (game.state === 'FIGHTING') { tryJumpCrit(); return; }
    if (game.state === 'SHOWCASE') { if ((game.showcase.elapsed || 0) > 0.55) exitShowcase(); return; }
    if (game.state === 'IDLE') {
      const hit = raycastExploration(e.clientX, e.clientY);
      if (game.inHouse) {
        if (isHousePickerOpen()) return;
        if (!hit) return;
        if (hit.hitType === 'walk') {
          game.player.moveTarget = { x: hit.x, z: hit.z };
          game.player.pendingInteract = null;
          game.walkRing = { x: hit.x, y: 0.04, z: hit.z, timer: 0.6 };
          Audio.playUiBlip(540);
        } else {
          const sp = HOUSE_INT_SPOTS[hit.hitType.replace('hi_', '')];
          const dist = sp ? Math.hypot(game.player.x - sp.x, game.player.z - sp.z) : 99;
          if (dist < 2.2) {
            triggerInteraction(hit.hitType);
          } else {
            const cl = clampHousePlayerPos(hit.x, hit.z);
            game.player.moveTarget = { x: cl.x, z: cl.z };
            game.player.pendingInteract = hit.hitType;
            game.walkRing = { x: cl.x, y: 0.04, z: cl.z, timer: 0.6 };
            Audio.playUiBlip(540);
          }
        }
        return;
      }
      if (hit) {
        if (game.rodEquipped) toggleRodMode();
        if (isSanctuary()) {
          const dDock = Math.hypot(game.boat.x - SANCTUARY_DOCK_POS.x, game.boat.z - SANCTUARY_DOCK_POS.z);
          const dRet = Math.hypot(game.boat.x - SANCTUARY_RETURN_PASSAGE.x, game.boat.z - SANCTUARY_RETURN_PASSAGE.z);
          const dBellTower = Math.hypot(game.boat.x - BELL_TOWER_POS.x, game.boat.z - BELL_TOWER_POS.z);
          const dBellChime = Math.hypot(game.boat.x - BELL_CHIME_POS.x, game.boat.z - BELL_CHIME_POS.z);
          const dStele = Math.hypot(game.boat.x - RUIN_CLUE_POS.x, game.boat.z - RUIN_CLUE_POS.z);
          const sancRel = PAST_FRAGMENTS.find(f => f.id === 'frag_boiler');
          const dRelS = (sancRel && !isFragmentFound(sancRel.id) && isFragmentClueUnlocked(sancRel)) ? Math.hypot(game.boat.x - sancRel.spot.x, game.boat.z - sancRel.spot.z) : 999;
          if (hit.hitType === 'expedition_dock' && dDock <= 4.35) {
            triggerInteraction('expedition_dock');
          } else if (hit.hitType === 'sanctuary_return_passage' && dRet <= 3.8) {
            triggerInteraction('sanctuary_return_passage');
          } else if (hit.hitType === 'bell_chime' && (dBellTower <= 6.4 || dBellChime <= 3.6)) {
            triggerInteraction('bell_chime');
          } else if (hit.hitType === 'ruin_stele' && dStele <= 5.4) {
            triggerInteraction('ruin_stele');
          } else if (hit.hitType === 'relic_sanctuary' && dRelS <= 4.6) {
            triggerInteraction('relic_sanctuary');
          } else {
            const clB = clampBoatPos(hit.x, hit.z);
            game.boat.moveTarget = { x: clB.x, z: clB.z };
            game.boat.pendingInteract = (hit.hitType === 'expedition_dock' || hit.hitType === 'sanctuary_return_passage' || hit.hitType === 'bell_chime' || hit.hitType === 'ruin_stele' || hit.hitType === 'relic_sanctuary') ? hit.hitType : null;
            game.walkRing = { x: clB.x, y: 0.10, z: clB.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
          return;
        }
        if (isCelestialGrotto()) {
          const dDockG = Math.hypot(game.boat.x - GROTTO_DOCK_POS.x, game.boat.z - GROTTO_DOCK_POS.z);
          const dLevG = Math.hypot(game.boat.x - GROTTO_FACTORY_LEVER_POS.x, game.boat.z - GROTTO_FACTORY_LEVER_POS.z);
          const dTermG = Math.hypot(game.boat.x - GROTTO_TERMINAL_POS.x, game.boat.z - GROTTO_TERMINAL_POS.z);
          if (hit.hitType === 'expedition_dock' && dDockG <= 4.6) {
            triggerInteraction('expedition_dock');
          } else if (hit.hitType === 'grotto_lever' && dLevG <= 4.8) {
            triggerInteraction('grotto_lever');
          } else if (hit.hitType === 'grotto_terminal' && dTermG <= 4.6) {
            triggerInteraction('grotto_terminal');
          } else if (hit.hitType && hit.hitType.startsWith('grotto_res:')) {
            const gi = parseInt(hit.hitType.split(':')[1], 10);
            const gs = GROTTO_CRYSTAL_SPOTS[gi];
            if (gs && Math.hypot(game.boat.x - gs[0], game.boat.z - gs[2]) <= 4.2) {
              triggerInteraction(hit.hitType);
            } else {
              const clB = clampBoatPos(hit.x, hit.z);
              game.boat.moveTarget = { x: clB.x, z: clB.z };
              game.boat.pendingInteract = hit.hitType;
              game.walkRing = { x: clB.x, y: 0.10, z: clB.z, timer: 0.65 };
              Audio.playUiBlip(540);
            }
          } else {
            const clB = clampBoatPos(hit.x, hit.z);
            game.boat.moveTarget = { x: clB.x, z: clB.z };
            game.boat.pendingInteract = (hit.hitType === 'expedition_dock' || hit.hitType === 'grotto_lever' || hit.hitType === 'grotto_terminal') ? hit.hitType : null;
            game.walkRing = { x: clB.x, y: 0.10, z: clB.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
          return;
        }
        if (isCanyon() && game.canyonBoatMode) {
          if (game.biomeTravel.active || (game.waterfallAscent && game.waterfallAscent.active)) return;
          const dPierDock = Math.hypot(game.boat.x - BOAT_POS.x, game.boat.z - BOAT_POS.z);
          const dSouthPass = Math.hypot(game.boat.x - CANYON_SOUTH_PASSAGE.x, game.boat.z - CANYON_SOUTH_PASSAGE.z);
          const dWfBase = Math.hypot(game.boat.x - WATERFALL_POS.x, game.boat.z - (WATERFALL_POS.z + 2.0));
          const dLever = Math.hypot(game.boat.x - LEVER_POS.x, game.boat.z - LEVER_POS.z);
          if (hit.hitType === 'canyon_dock' && dPierDock <= 2.55) {
            triggerInteraction('canyon_dock');
          } else if (hit.hitType === 'canyon_south_passage' && dSouthPass <= 4.0) {
            triggerInteraction('canyon_south_passage');
          } else if (hit.hitType === 'waterfall_ascent' && dWfBase <= 4.8) {
            triggerInteraction('waterfall_ascent');
          } else if (hit.hitType === 'canyon_lever' && game.golemEvent.phase === 'DORMANT' && dLever <= 4.4) {
            triggerInteraction('canyon_lever');
          } else {
            const clB = clampBoatPos(hit.x, hit.z);
            game.boat.moveTarget = { x: clB.x, z: clB.z };
            game.boat.pendingInteract = (hit.hitType === 'canyon_dock' || hit.hitType === 'canyon_south_passage' || hit.hitType === 'waterfall_ascent' || hit.hitType === 'canyon_lever') ? hit.hitType : null;
            game.walkRing = { x: clB.x, y: 0.10, z: clB.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
          return;
        }
        const canyonRel = PAST_FRAGMENTS.find(f => f.id === 'frag_turb_l');
        const dRelC = (canyonRel && !isFragmentFound(canyonRel.id) && isFragmentClueUnlocked(canyonRel)) ? Math.hypot(game.player.x - canyonRel.spot.x, game.player.z - canyonRel.spot.z) : 999;
        if (hit.hitType === 'robot' && Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z) < 2.9) {
          triggerInteraction('robot');
        } else if (!isTurbineBoatComplete() && hit.hitType === 'shipyard' && Math.hypot(game.player.x - SHIPYARD_POS.x, game.player.z - SHIPYARD_POS.z) < 2.75) {
          triggerInteraction('shipyard');
        } else if (hit.hitType === 'relic_canyon' && dRelC < 2.35) {
          triggerInteraction('relic_canyon');
        } else if (hit.hitType === 'cartographer' && isCartographerPresent() && Math.hypot(game.player.x - CARTOGRAPHER_POS.x, game.player.z - CARTOGRAPHER_POS.z) < 2.55) {
          triggerInteraction('cartographer');
        } else if (hit.hitType && hit.hitType.startsWith('old_wood:')) {
          const wi = parseInt(hit.hitType.split(':')[1], 10);
          const ws = OLD_WOOD_SPOTS[wi];
          if (ws && Math.hypot(game.player.x - ws[0], game.player.z - ws[2]) < 2.25) {
            triggerInteraction(hit.hitType);
          } else if (ws) {
            const cl = clampPlayerPos(ws[0], ws[2]);
            game.player.moveTarget = { x: cl.x, z: cl.z };
            game.player.pendingInteract = hit.hitType;
            game.walkRing = { x: cl.x, y: 1.38, z: cl.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
        } else if (hit.hitType && hit.hitType.startsWith('tree_branch:')) {
          const bi = parseInt(hit.hitType.split(':')[1], 10);
          const bs = TREE_BRANCH_SPOTS[bi];
          if (bs && Math.hypot(game.player.x - bs[0], game.player.z - bs[2]) < 2.25) {
            triggerInteraction(hit.hitType);
          } else if (bs) {
            const cl = clampPlayerPos(bs[0], bs[2]);
            game.player.moveTarget = { x: cl.x, z: cl.z };
            game.player.pendingInteract = hit.hitType;
            game.walkRing = { x: cl.x, y: 1.38, z: cl.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
        } else if (hit.hitType === 'campfire' && Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z) < 2.6) {
          triggerInteraction('campfire');
        } else if (hit.hitType === 'trophy' && Math.hypot(game.player.x - TROPHY_POS.x, game.player.z - TROPHY_POS.z) < 2.3) {
          triggerInteraction('trophy');
        } else if (hit.hitType === 'boat' && Math.hypot(game.player.x - BOAT_POS.x, game.player.z - BOAT_POS.z) < 2.35) {
          triggerInteraction('boat');
        } else {
          const cl = clampPlayerPos(hit.x, hit.z);
          game.player.moveTarget = { x: cl.x, z: cl.z };
          game.player.pendingInteract = hit.hitType === 'walk' ? null : hit.hitType;
          game.walkRing = { x: cl.x, y: getTerrainY(cl.x, cl.z) + 0.04, z: cl.z, timer: 0.65 };
          Audio.playUiBlip(540);
        }
        return;
      }
      if (!game.rodEquipped && !isSailingBoat() && game.player.x <= 4.15) {
        const wHit = raycastWater(e.clientX, e.clientY);
        if (wHit) {
          game.aim.x = wHit.x; game.aim.z = wHit.z;
          toggleRodMode();
          updateAimReqPower(); updateAimZoneHUD();
        }
      }
    }
  };
  canvas.addEventListener('pointerup', endCanvasPointer);
  canvas.addEventListener('pointercancel', endCanvasPointer);

  function quickRecast() {
    if (!game.rodEquipped || (game.state !== 'FISHING' && game.state !== 'FAKE_BITE')) return;
    spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 5);
    game.state = 'IDLE';
    game.reeling = false;
    game.perfectCast = false;
    game.inHotspot = false;
    game.inEchoId = null;
    game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    resetTechState();
    game.fishes.forEach(f => { f.interest = 0; f.wasChasing = false; f.disinterestTimer = 0; });
    Audio.playUiBlip(580);
    showBanner('↩️ Linha recolhida! Pronto para relançar.', 1.0);
    updateHUD();
  }

  toggleBtn.addEventListener('click', toggleRodMode);
  hudToggleBtn.addEventListener('click', e => { e.stopPropagation(); toggleRodMode(); });
  if (expeditionMapBtn) {
    expeditionMapBtn.addEventListener('click', e => {
      e.stopPropagation(); initGameAudio();
      openExpeditionMap();
    });
  }
  document.getElementById('btnQuickRecast').addEventListener('click', e => {
    e.stopPropagation(); initGameAudio(); quickRecast();
  });
  const btnShowcaseContinueEl = document.getElementById('btnShowcaseContinue');
  if (btnShowcaseContinueEl) {
    btnShowcaseContinueEl.addEventListener('click', e => {
      e.stopPropagation(); initGameAudio();
      if (game.state === 'SHOWCASE') exitShowcase();
    });
  }
  document.getElementById('btnStatusMenu').addEventListener('click', e => {
    e.stopPropagation(); initGameAudio();
    if (game.state === 'IDLE') openStatusModal();
    else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para abrir o Menu!', 1.2); }
  });
  const rankBadgeEl = document.getElementById('rankBadge');
  if (rankBadgeEl) {
    rankBadgeEl.addEventListener('click', e => {
      e.stopPropagation(); initGameAudio();
      if (game.state === 'IDLE') openStatusModal('status');
      else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para ver a Patente!', 1.2); }
    });
  }
  interactPrompt.addEventListener('click', e => {
    e.stopPropagation(); initGameAudio();
    const near = getActiveInteract();
    if (near) triggerInteraction(near);
  });

  document.getElementById('btnAudio').addEventListener('click', () => {
    initGameAudio();
    const on = Audio.toggleAudio();
    if (on) Audio.playUiBlip();
    document.getElementById('btnAudio').innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
  });
  document.getElementById('btnPs1').addEventListener('click', () => {
    initGameAudio(); Audio.playUiBlip();
    const order = ['HD_RETRO', 'PS1_CLASSIC', 'CLEAN_HD'];
    const idx = order.indexOf(game.gfxMode);
    applyGfxMode(order[(idx + 1) % order.length]);
  });
  document.getElementById('btnSearch')?.addEventListener('click', () => {
    triggerSearchPulse();
  });
  document.getElementById('btnCamPreset').addEventListener('click', () => {
    initGameAudio(); Audio.playUiBlip();
    applyCamPreset((camPreset + 1) % 4);
    updateHUD();
  });

  const _renderCtx = () => ({
    gl, mainProg, waterProg, cloudProg, instProg, gpuParticleProg, shadowProg, brightProg, blurProg, compositeProg,
    loc, waterLoc, cloudLoc, instLoc, gpuParticleLoc, shadowLoc, brightLoc, blurLoc, compositeLoc, instExt, M, meshes, tex, game, REWARD_SKINS,
    getFpMode: () => fpMode, isOctopusArena, sampleWaterCurrent, computeLineCatenary,
    getArtifactDef: typeof getArtifactDef === 'function' ? getArtifactDef : undefined,
    getEquippedActiveArtifactSlots: typeof getEquippedActiveArtifactSlots === 'function' ? getEquippedActiveArtifactSlots : undefined
  });
  function drawMesh(m, tImg, mat, alpha = 1, alphaTest = 0, wave = 0, uvOff = [0, 0], tint = [1, 1, 1], waterMode = 0, fishAnim = null, pbr = null, surfaceMode = null) {
    return RenderMod.drawMesh(_renderCtx(), m, tImg, mat, alpha, alphaTest, wave, uvOff, tint, waterMode, fishAnim, pbr, surfaceMode);
  }
  function drawFish3D(sp, mat, opts = {}) { return RenderMod.drawFish3D(_renderCtx(), sp, mat, opts); }
  function drawRodLine(hx, hy, hz, tx, ty, tz, bend = 0.25, taut = false, rodTint = [1, 1, 1], lineVib = 0, lineTint = [1, 1, 1], camEye = [0, 2, 5], tNow = 0) {
    return RenderMod.drawRodLine(_renderCtx(), hx, hy, hz, tx, ty, tz, bend, taut, rodTint, lineVib, lineTint, camEye, tNow);
  }

  function resolveHeroViewDir(dirX, dirZ, billA) { return CoreMod.resolveHeroViewDir(dirX, dirZ, billA); }

  function updatePlayerMovement(dt) {
    const pl = game.player;
    const modalOpen = isModalOpen();
    game.passageCooldown = Math.max(0, (game.passageCooldown || 0) - dt);
    pl.rodDrawTimer = Math.max(0, (pl.rodDrawTimer || 0) - dt);
    pl.missReactTimer = Math.max(0, (pl.missReactTimer || 0) - dt);
    pl.techPoseTimer = Math.max(0, (pl.techPoseTimer || 0) - dt);
    if (pl.techPoseTimer <= 0) pl.techPose = null;
    pl.jumpCritPoseTimer = Math.max(0, (pl.jumpCritPoseTimer || 0) - dt);
    pl.castElapsed = game.state === 'CASTING' ? ((pl.castElapsed || 0) + dt) : 0;
    const targetBLean = game.state === 'FIGHTING' ? (game.rodTilt || 0) : 0;
    pl.battleLean = (pl.battleLean || 0) + (targetBLean - (pl.battleLean || 0)) * Math.min(1, dt * 13.0);
    let inX = 0, inZ = 0;
    if (!modalOpen && !game.biomeTravel.active) {
      if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
      if (padActive) { inX += game.rodTilt; inZ += game.padY; }
    }

    if (isSailingBoat()) {
      const boat = game.boat;
      const tBoat = performance.now() * 0.001;
      const bCtx = _boatCtx();
      const activePref = getActiveBoatPrefab();
      const MAX_BOAT_SPD = (activePref && activePref.movement) ? activePref.movement.maxSpeed : (isTurbineBoatComplete() ? 6.85 : 5.4);
      const deckBaseY = (activePref && activePref.floatation)
        ? (activePref.floatation.baseWaterlineY + activePref.floatation.deckHeightLocal)
        : 0.24;
      const cpNow = getCameraPose();
      const camPosNow = [cpNow.ex, cpNow.ey, cpNow.ez];
      const yawRef = fpMode ? fpYaw : camYaw;

      if (game.waterfallAscent && game.waterfallAscent.active) {
        pl.vx = 0; pl.vz = 0; pl.speed = 0; pl.moving = false;
        return;
      }

      if (game.rodEquipped || game.state !== 'IDLE' || modalOpen || game.biomeTravel.active) {
        const hydroIdle = stepBoatHydrodynamics(boat, { anchored: true }, dt, tBoat);
        if (boatManager) {
          boatManager.updateGameplaySystems(bCtx, dt, tBoat, {
            x: boat.x,
            y: boat.y,
            z: boat.z,
            vx: boat.vx,
            vz: boat.vz,
            speed: hydroIdle.speed,
            maxSpeed: MAX_BOAT_SPD,
            throttle: 0,
            yaw: boat.yaw,
            yawRate: hydroIdle.yawRate || 0,
            pitch: hydroIdle.pitch,
            roll: hydroIdle.roll,
            bob: hydroIdle.bob,
            anchored: true,
            sailing: true,
            inCanyonShore: false,
            camPos: camPosNow,
            camYaw: yawRef
          }, modalOpen || game.biomeTravel.active);
        }
        pl.vx = 0; pl.vz = 0; pl.speed = 0; pl.moving = false;
        pl.x = boat.x; pl.y = deckBaseY; pl.z = boat.z;
        return;
      }

      const fX = -Math.sin(yawRef), fZ = -Math.cos(yawRef);
      const rX = Math.cos(yawRef), rZ = -Math.sin(yawRef);
      let wantX = 0, wantZ = 0, wantMag = 0;

      const inMag = Math.hypot(inX, inZ);
      if (inMag > 0.12) {
        boat.moveTarget = null;
        boat.pendingInteract = null;
        const dx = rX * inX - fX * inZ, dz = rZ * inX - fZ * inZ;
        const dl = Math.hypot(dx, dz) || 1;
        wantX = dx / dl; wantZ = dz / dl;
        wantMag = Math.min(1, inMag);
      } else if (boat.moveTarget) {
        const tgt = boat.moveTarget;
        const dx = tgt.x - boat.x, dz = tgt.z - boat.z;
        const dFinal = Math.hypot(dx, dz);
        if (dFinal < 0.45) {
          boat.moveTarget = null;
          const pend = boat.pendingInteract;
          boat.pendingInteract = null;
          if (pend) triggerInteraction(pend);
        } else {
          wantX = dx / dFinal; wantZ = dz / dFinal;
          wantMag = Math.min(1, 0.35 + dFinal / 1.4);
        }
      }

      const prevNear = getActiveInteract();
      const hydro = stepBoatHydrodynamics(boat, { wantX, wantZ, wantMag, anchored: false, maxSpeed: MAX_BOAT_SPD }, dt, tBoat);
      const nearShore =
        (isCanyon() && boat.x > -1.2) ||
        (isSanctuary() && Math.hypot(boat.x - 6.2, boat.z - 0.2) < 5.2) ||
        (isCelestialGrotto() && boat.x > 10.5);

      if (boatManager) {
        boatManager.updateGameplaySystems(bCtx, dt, tBoat, {
          x: boat.x,
          y: boat.y,
          z: boat.z,
          vx: boat.vx,
          vz: boat.vz,
          speed: hydro.speed,
          maxSpeed: MAX_BOAT_SPD,
          throttle: wantMag,
          yaw: boat.yaw,
          yawRate: hydro.yawRate || 0,
          pitch: hydro.pitch,
          roll: hydro.roll,
          bob: hydro.bob,
          anchored: false,
          sailing: true,
          inCanyonShore: nearShore,
          camPos: camPosNow,
          camYaw: yawRef
        }, false);
      }

      pl.x = boat.x; pl.y = deckBaseY; pl.z = boat.z;
      pl.dirX = -Math.sin(boat.yaw); pl.dirZ = -Math.cos(boat.yaw);
      pl.vx = 0; pl.vz = 0; pl.speed = 0; pl.moving = false;

      // Area transitions require explicit player click on the portal pillars/buoys or [E] interact.

      const nowNear = getActiveInteract();
      if (nowNear !== prevNear) updateHUD();
      return;
    }

    if (boatManager) {
      boatManager.stopRuntimeEffects(_boatCtx());
    }

    // Rod equipped away from the water: trying to walk holsters the rod automatically (no soft-lock).
    if (game.rodEquipped && game.state === 'IDLE' && !modalOpen && !canFishHere() && Math.hypot(inX, inZ) > 0.12) {
      toggleRodMode();
    }
    if (game.rodEquipped || game.state !== 'IDLE' || modalOpen) {
      pl.vx = 0; pl.vz = 0; pl.speed = 0;
      pl.moving = false;
      return;
    }

    if (game.inHouse && isHousePickerOpen()) {
      pl.vx = 0; pl.vz = 0; pl.speed = 0; pl.moving = false;
      return;
    }
    const yawRef = game.inHouse ? 0 : (fpMode ? fpYaw : camYaw);
    const fX = -Math.sin(yawRef), fZ = -Math.cos(yawRef);
    const rX = Math.cos(yawRef), rZ = -Math.sin(yawRef);
    const isSprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const MAX_SPD = isSprinting ? 5.15 : 3.65;
    let wantX = 0, wantZ = 0, wantMag = 0;

    const inMag = Math.hypot(inX, inZ);
    if (inMag > 0.12) {
      pl.moveTarget = null;
      pl.pendingInteract = null;
      let dx = rX * inX - fX * inZ, dz = rZ * inX - fZ * inZ;
      const dl = Math.hypot(dx, dz) || 1;
      wantX = dx / dl; wantZ = dz / dl;
      wantMag = Math.min(1, inMag); // keeps analog pad magnitude (slow walk on light drag)
    } else if (pl.moveTarget) {
      const tgt = pl.moveTarget;
      const dFinal = Math.hypot(tgt.x - pl.x, tgt.z - pl.z);
      if (dFinal < 0.16) {
        pl.moveTarget = null;
        const pend = pl.pendingInteract;
        pl.pendingInteract = null;
        if (pend) triggerInteraction(pend);
      } else {
        const st = getSteerTarget(tgt.x, tgt.z);
        const dx = st.x - pl.x, dz = st.z - pl.z;
        const d = Math.hypot(dx, dz) || 1;
        wantX = dx / d; wantZ = dz / d;
        wantMag = Math.min(1, 0.35 + dFinal / 0.9); // ease into the destination
        // Stuck detection: if no progress for a short while, give up gracefully.
        if (dFinal < (pl.bestTargetD ?? Infinity) - 0.03) { pl.bestTargetD = dFinal; pl.stuckTimer = 0; }
        else {
          pl.stuckTimer = (pl.stuckTimer || 0) + dt;
          if (pl.stuckTimer > 0.6) { pl.moveTarget = null; pl.pendingInteract = null; pl.stuckTimer = 0; }
        }
      }
    }
    if (!pl.moveTarget) { pl.bestTargetD = Infinity; }

    // Acceleration / deceleration for weighty but responsive movement.
    const tvx = wantX * wantMag * MAX_SPD, tvz = wantZ * wantMag * MAX_SPD;
    const accel = wantMag > 0 ? 20.5 : 15.5;
    const kv = 1 - Math.exp(-accel * dt);
    pl.vx = (pl.vx || 0) + (tvx - (pl.vx || 0)) * kv;
    pl.vz = (pl.vz || 0) + (tvz - (pl.vz || 0)) * kv;
    let spd = Math.hypot(pl.vx, pl.vz);
    if (wantMag === 0 && spd < 0.06) { pl.vx = 0; pl.vz = 0; spd = 0; }

    const prevNear = getActiveInteract();
    if (spd > 0.01) {
      const ox = pl.x, oz = pl.z;
      const cl = game.inHouse ? clampHousePlayerPos(pl.x + pl.vx * dt, pl.z + pl.vz * dt) : clampPlayerPos(pl.x + pl.vx * dt, pl.z + pl.vz * dt);
      pl.x = cl.x; pl.z = cl.z;
      pl.y = game.inHouse ? 0.0 : getTerrainY(cl.x, cl.z);
      // Effective speed after collisions (so sliding into walls doesn't animate a full sprint).
      const realSpd = Math.hypot(pl.x - ox, pl.z - oz) / Math.max(dt, 1e-4);
      pl.speed = realSpd;
      pl.moving = realSpd > 0.25;
      if (spd > 0.12) {
        pl.dirX = pl.vx / spd;
        pl.dirZ = pl.vz / spd;
      }

      // Facing flip with hysteresis based on screen-right component of velocity.
      const dotR = (pl.vx * rX + pl.vz * rZ) / Math.max(spd, 0.001);
      if (dotR > 0.22) pl.facing = -1;
      else if (dotR < -0.22) pl.facing = 1;
      pl.lean += ((pl.moving ? -dotR * Math.min(1, realSpd / 3.65) * 0.13 : 0) - (pl.lean || 0)) * Math.min(1, dt * 12);

      if (pl.moving) {
        pl.walkPhase += dt * (5.8 + 5.8 * Math.min(1.4, realSpd / 3.65));
        const stepIdx = Math.floor(pl.walkPhase / Math.PI);
        if (stepIdx !== pl.lastStepIdx) {
          pl.lastStepIdx = stepIdx;
          const onWood = pl.x < 4.08;
          Audio.playFootstep(onWood);
          if (!onWood && !game.inHouse) {
            const dustCount = realSpd > 4.0 ? 6 : 3;
            spawnSplashBurst(pl.x, pl.y, pl.z, dustCount, [0.88, 0.64, 0.42], realSpd > 4.0 ? 1.45 : 1.0);
            const side = (stepIdx % 2 === 0 ? 1 : -1) * 0.13;
            const dLen = Math.hypot(pl.dirX || 0, pl.dirZ || -1) || 1;
            const fx = (pl.dirX || 0) / dLen, fz = (pl.dirZ || -1) / dLen;
            if (game.footprints.length >= 26) game.footprints.shift();
            game.footprints.push({
              x: pl.x - fz * side,
              y: pl.y + 0.032,
              z: pl.z + fx * side,
              yaw: Math.atan2(fx, fz),
              life: 5.2,
              maxLife: 5.2
            });
            if (game.particles.length < 165) {
              game.particles.push({
                x: pl.x + (Math.random() - 0.5) * 0.18,
                y: pl.y + 0.09,
                z: pl.z + (Math.random() - 0.5) * 0.18,
                vx: (game.wind.dirX || -0.7) * 0.45 + (Math.random() - 0.5) * 0.3,
                vy: 0.25 + Math.random() * 0.22,
                vz: (game.wind.dirZ || 0.5) * 0.45 + (Math.random() - 0.5) * 0.3,
                life: 0.65, maxLife: 0.65, dust: true, tint: [0.92, 0.72, 0.50]
              });
            }
          } else if (onWood && !game.inHouse && game.react.pierRippleTimer <= 0) {
            game.react.pierRippleTimer = 0.42;
            const rpx = Math.min(0.15, pl.x - 0.35);
            game.extraRings.push({ x: rpx, z: pl.z, life: 0.72, decay: 1.05, scale: 0.68, alpha: 0.45, tint: [0.80, 0.96, 1.0] });
            pushWaterImpulse(rpx, pl.z, realSpd > 3.8 ? 0.48 : 0.30, 1.35);
          }
        }
      }
    } else {
      pl.speed = 0;
      pl.moving = false;
      pl.lean = (pl.lean || 0) * Math.max(0, 1 - dt * 10);
    }

    const nowNear = getActiveInteract();
    if (nowNear !== prevNear) updateHUD();
  }

  const _hlCtx = () => ({
    game, MAX_ACTIVE_FISH, GROTTO_WHIRLPOOL_POS, BELL_TOWER_POS, LEGEND_ZONES, Audio,
    isModalOpen, isSanctuary, isCelestialGrotto, getTimePhase,
    getBiomeSpeciesPool, pickWeightedSpecies, clampToRiver, pickSpawnPoint, showBanner
  });
  function updateLegendarySystem(dt) { return WorldSys.updateLegendarySystem(_hlCtx(), dt); }
  function updateHotspotSystem(dt) { return WorldSys.updateHotspotSystem(_hlCtx(), dt); }

  function setWeather(type, duration = 75) { return CoreMod.setWeather(_twCtx(), type, duration); }
  function updateWeatherSystem(dt) { return CoreMod.updateWeatherSystem(_twCtx(), dt); }

  function isCelestialGrotto() {
    return game.biome === 'celestial_grotto';
  }

  const _bossCtx = () => ({
    game, keys, Audio, isModalOpen, closeModal, exitPlayerHouse, travelToBiome,
    showBanner, updateHUD, grantXp, saveProgress, spawnSplashBurst, getCamRay, raycastWater,
    setBossCamera: () => { camTarget = [0, 1.8, 0.2]; camYaw = 0; camPitch = 0.34; camDist = 14.5; }
  });
  function isOctopusArena() { return WorldSys.isOctopusArena(game); }
  function buildBossTentacles() { return WorldSys.buildBossTentacles(); }
  function updateBossHUD() { return WorldSys.updateBossHUD(game); }
  function enterOctopusArena() { return WorldSys.enterOctopusArena(_bossCtx()); }
  function exitOctopusArena(victory = false) { return WorldSys.exitOctopusArena(_bossCtx(), victory); }
  function getBossTargetTentacle(fromPointer = false, clickX = null, clickY = null) { return WorldSys.getBossTargetTentacle(_bossCtx(), fromPointer, clickX, clickY); }
  function tryHookBossTentacle(fromPointer = false, clickX = null, clickY = null) { return WorldSys.tryHookBossTentacle(_bossCtx(), fromPointer, clickX, clickY); }
  function updateOctopusBoss(dt, t) { return WorldSys.updateOctopusBoss(_bossCtx(), dt, t); }

  const _wildlifeCtx = () => ({
    game, BUCKET_POS, Audio, isCanyon, isSanctuary, isModalOpen, getTimePhase, getTerrainY,
    showBanner, flashVignette, spawnSplashBurst, saveProgress, updateHUD
  });
  function spawnWildlife(kind = 'wolf') { return WorldSys.spawnWildlife(_wildlifeCtx(), kind); }
  function spawnFlyingGolem() { return WorldSys.spawnFlyingGolem(_wildlifeCtx()); }
  function updateWildlife(dt, t) { return WorldSys.updateWildlife(_wildlifeCtx(), dt, t); }
  function updateBirdThief(dt) { return WorldSys.updateBirdThief(_wildlifeCtx(), dt); }

  let prev = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    let dt = rawDt;
    if (game.hitstopTimer > 0) {
      game.hitstopTimer = Math.max(0, game.hitstopTimer - rawDt);
      dt = rawDt * 0.08;
    }
    const t = (now % 628318) * 0.001;
    game._renderTime = t;

    if (keys['KeyA'] || keys['ArrowLeft']) game.rodTilt = -1;
    else if (keys['KeyD'] || keys['ArrowRight']) game.rodTilt = 1;
    else if (!padActive) game.rodTilt *= 0.85;

    if (game.state === 'FIGHTING' && game.bannerTimer > 0) {
      hideBanner();
    } else if (game.bannerTimer > 0) {
      game.bannerTimer -= rawDt;
      const bEl = document.getElementById('centerBanner');
      if (game.bannerTimer <= 0) {
        bEl.classList.add('hidden');
        bEl.classList.remove('hud-toast-fading');
      } else if (game.bannerTimer <= 0.55) {
        bEl.classList.add('hud-toast-fading');
      }
    }
    if (game.aimZoneState.timer > 0) {
      game.aimZoneState.timer -= rawDt;
      const azEl = document.getElementById('aimZoneLine');
      if (game.aimZoneState.timer <= 0) {
        azEl.classList.add('hidden');
        azEl.classList.remove('hud-toast-fading');
      } else if (game.aimZoneState.timer <= 0.55) {
        azEl.classList.add('hud-toast-fading');
      }
    }
    if (game.techPop.timer > 0) game.techPop.timer = Math.max(0, game.techPop.timer - rawDt);
    if (game.strikeAlertTimer > 0) game.strikeAlertTimer = Math.max(0, game.strikeAlertTimer - rawDt);
    if (game.attractPulseTimer > 0) game.attractPulseTimer = Math.max(0, game.attractPulseTimer - dt);
    if (game.strikeTimer > 0) game.strikeTimer = Math.max(0, game.strikeTimer - dt);
    if (game.shakeTimer > 0) game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    if (game.hookStar.timer > 0) game.hookStar.timer = Math.max(0, game.hookStar.timer - dt);
    if (game.hookWave > 0) game.hookWave = Math.max(0, game.hookWave - dt * 1.25);
    if (game.techWave > 0) game.techWave = Math.max(0, game.techWave - dt * 1.5);
    if (game.lure.splash > 0) game.lure.splash = Math.max(0, game.lure.splash - dt * 1.4);
    game.lure.bobberRecoil = Math.max(0, (game.lure.bobberRecoil || 0) - dt * 1.4);
    game.lure.bobberWobble = Math.max(0, (game.lure.bobberWobble || 0) - dt * 1.1);
    game.lure.linePulse = Math.max(0, (game.lure.linePulse || 0) - dt * 2.2);
    const targetDip = (game.state === 'FISHING' && game.strikeActive) ? -0.18 : 0;
    game.lure.bobberDip = (game.lure.bobberDip || 0) + (targetDip - (game.lure.bobberDip || 0)) * Math.min(1, dt * 10);
    if (game.walkRing.timer > 0) game.walkRing.timer = Math.max(0, game.walkRing.timer - dt);
    if (game.vignetteFlash.timer > 0) game.vignetteFlash.timer = Math.max(0, game.vignetteFlash.timer - dt);
    if (game.impactFlashTimer > 0) {
      game.impactFlashTimer = Math.max(0, game.impactFlashTimer - dt);
      if (game.impactFlashTimer <= 0) document.getElementById('impactFlash').style.opacity = '0';
    }
    game.extraRings.forEach(r => {
      r.life -= dt * (r.decay || 1.3);
      if (r.vz) r.z += r.vz * dt;
    });
    game.extraRings = game.extraRings.filter(r => r.life > 0);

    const wSt = game.wind;
    const inGrottoW = isCelestialGrotto();
    const wxType = game.weather.type;
    const baseStr = inGrottoW ? 0.18 : (wxType === 'WIND' ? 1.48 : (wxType === 'ETHER_RAIN' ? 0.92 : (wxType === 'RAIN' ? 0.78 : 0.44)));
    wSt.gustTimer -= dt;
    if (wSt.gustTimer <= 0) {
      wSt.gustTimer = inGrottoW ? (4.5 + Math.random() * 4.0) : (wxType === 'WIND' ? (2.2 + Math.random() * 2.6) : (3.6 + Math.random() * 4.2));
      wSt.gustTarget = inGrottoW ? (0.06 + Math.random() * 0.18) : (wxType === 'WIND' ? (0.55 + Math.random() * 0.85) : (0.10 + Math.random() * 0.52));
      wSt.angle += (Math.random() - 0.5) * 0.42;
    }
    wSt.gust += (wSt.gustTarget - wSt.gust) * Math.min(1, dt * 1.8);
    wSt.strength += (baseStr + wSt.gust * (inGrottoW ? 0.08 : 0.42) - wSt.strength) * Math.min(1, dt * 2.2);
    wSt.dirX = Math.cos(wSt.angle);
    wSt.dirZ = Math.sin(wSt.angle);
    const wmTargetVel = 0.72 + wSt.strength * 1.55 + Math.sin(t * 0.65) * 0.08;
    wSt.wmVel = (wSt.wmVel ?? wmTargetVel) + (wmTargetVel - (wSt.wmVel ?? wmTargetVel)) * Math.min(1, dt * 1.4);
    wSt.wmAngle = (wSt.wmAngle || 0) + dt * wSt.wmVel;

    const windMult = Math.max(0.6, 0.75 + wSt.strength * 0.95);
    game.clouds.forEach(c => { c.angle += c.speed * windMult * dt; });
    if (!game.isNight) {
      game.windMotes.forEach(m => {
        m.x += wSt.dirX * m.spd * windMult * dt; m.z += wSt.dirZ * m.spd * windMult * dt;
        if (m.x < -16.5) m.x = 18.0; else if (m.x > 19.0) m.x = -16.0;
        if (m.z < -11.0) m.z = 11.0; else if (m.z > 11.5) m.z = -10.5;
      });
    }
    if (!inGrottoW && !game.inHouse && game.particles.length < 160) {
      wSt.leafTimer -= dt * (0.5 + wSt.strength);
      if (wSt.leafTimer <= 0) {
        wSt.leafTimer = wxType === 'WIND' ? (0.28 + Math.random() * 0.35) : (0.95 + Math.random() * 1.2);
        const treesPool = isSanctuary() ? (meshes.sancTreeCoords || []) : (meshes.treeCoords || []);
        if (treesPool.length) {
          const tr = treesPool[Math.floor(Math.random() * treesPool.length)];
          const angL = Math.random() * Math.PI * 2;
          const radL = (0.35 + Math.random() * 0.85) * (tr.s || 1);
          const lx = (tr.crownX || tr.x) + Math.cos(angL) * radL;
          const lz = (tr.crownZ || tr.z) + Math.sin(angL) * radL;
          const ly = (tr.canopyY || (tr.y + 2.0)) + (Math.random() - 0.4) * 0.35;
          const leafTint = tr.kind === 'palm' ? [0.46, 0.68, 0.32] : [0.74, 0.64, 0.34];
          game.particles.push({
            x: lx, y: ly, z: lz,
            vx: wSt.dirX * (0.75 + wSt.strength * 0.85) + (Math.random() - 0.5) * 0.35,
            vy: -0.28 - Math.random() * 0.22,
            vz: wSt.dirZ * (0.75 + wSt.strength * 0.85) + (Math.random() - 0.5) * 0.35,
            life: 2.2 + Math.random() * 1.2, maxLife: 3.4,
            leaf: true, ph: Math.random() * 6.28, tint: leafTint
          });
        }
      }
    }

    // Waterfall mist & gentle river current ripples
    game.mistTimer -= dt;
    if (game.mistTimer <= 0) {
      game.mistTimer = 0.18;
      game.particles.push({
        x: WATERFALL_POS.x + (Math.random() - 0.5) * 2.4, y: 0.18 + Math.random() * 0.25, z: WATERFALL_POS.z + 0.45 + (Math.random() - 0.5) * 0.65,
        vx: (Math.random() - 0.5) * 0.45, vy: 0.65 + Math.random() * 0.45, vz: 0.45 + Math.random() * 0.35,
        life: 0.9 + Math.random() * 0.4, maxLife: 1.3, mist: true, tint: [0.78, 0.97, 1.0]
      });
    }
    game.currentTimer -= dt;
    if (game.currentTimer <= 0) {
      game.currentTimer = 1.25;
      game.extraRings.push({ x: WATERFALL_POS.x + (Math.random() - 0.5) * 1.8, z: WATERFALL_POS.z + 0.90, life: 1.1, decay: 0.65, vz: 1.4, tint: [0.72, 0.95, 1.0] });
    }

    // Casting lure trail particles
    if (game.state === 'CASTING') {
      game.trailTimer -= dt;
      if (game.trailTimer <= 0) {
        game.trailTimer = 0.025;
        const lureSkinP = (game.equippedSkins && game.equippedSkins.lure) ? REWARD_SKINS.find(s => s.id === game.equippedSkins.lure) : null;
        const baseLr = game.equippedLure.tint || [1.0, 0.88, 0.55];
        const lrTint = (lureSkinP && lureSkinP.tint) ? [baseLr[0] * lureSkinP.tint[0], baseLr[1] * lureSkinP.tint[1], baseLr[2] * lureSkinP.tint[2]] : baseLr;
        game.trail.push({
          x: game.lure.x, y: game.lure.y, z: game.lure.z,
          life: 0.36, maxLife: 0.36,
          tint: game.perfectCast ? [0.35, 1.0, 0.65] : lrTint
        });
      }
    }
    game.trail.forEach(tr => tr.life -= dt);
    game.trail = game.trail.filter(tr => tr.life > 0);

    updatePlayerMovement(dt);

    // Ark reactive animations (greet, cheer, shoulder steam valve puffs + hiss SFX — Canyon only)
    const ra = game.robotAnim;
    if (isCanyon()) {
      const distRobot = Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
      if (!isModalOpen()) {
        if (distRobot < 3.4 && !ra.wasNear) {
          ra.wasNear = true;
          ra.waveT = 1.35;
          Audio.playRobotReaction('greet');
        } else if (distRobot > 4.4) {
          ra.wasNear = false;
        }
      }
      if (ra.waveT > 0) ra.waveT = Math.max(0, ra.waveT - dt);
      if (ra.cheerT > 0) ra.cheerT = Math.max(0, ra.cheerT - dt);
      ra.steamTimer -= dt;
      if (ra.steamTimer <= 0) {
        ra.steamTimer = ra.cheerT > 0 ? 0.65 : (3.0 + Math.random() * 1.6);
        Audio.playArkSteam(distRobot);
        const puffCount = ra.cheerT > 0 ? 4 : 3;
        for (let pi = 0; pi < puffCount; pi++) {
          game.particles.push({
            x: ROBOT_POS.x - 0.18 + (Math.random() - 0.5) * 0.16,
            y: ROBOT_POS.y + 1.54 + pi * 0.05,
            z: ROBOT_POS.z - 0.14 + (Math.random() - 0.5) * 0.16,
            vx: (Math.random() - 0.5) * 0.42, vy: 0.85 + Math.random() * 0.45, vz: (Math.random() - 0.5) * 0.42,
            life: 0.95 + Math.random() * 0.25, maxLife: 1.2, mist: true,
            tint: ra.cheerT > 0 ? [1.0, 0.94, 0.68] : [0.90, 0.96, 1.0]
          });
        }
      }
    }

    // Fast active fish replenishment when below NORMAL_FISH_CAP
    if (!isModalOpen() && !isOctopusArena() && game.state !== 'FIGHTING' && game.state !== 'SHOWCASE') {
      const normalCnt = game.fishes.filter(f => !f.isLegendary).length;
      if (normalCnt < NORMAL_FISH_CAP) {
        game.respawnTimer -= dt;
        if (game.respawnTimer <= 0) {
          game.respawnTimer = 1.25;
          replenishOneFish(true);
        }
      } else {
        game.respawnTimer = 0.8;
      }
    }

    // Environment reactivity to player movement, proximity, and fishing impacts
    {
      const rc = game.react;
      const pl = game.player;
      const inBoatR = isSailingBoat();
      const focusX = inBoatR ? game.boat.x : pl.x;
      const focusZ = inBoatR ? game.boat.z : pl.z;
      rc.treeShakeAmp = Math.max(0, rc.treeShakeAmp - dt * 1.35);
      rc.lanternTremor = Math.max(0, rc.lanternTremor - dt * 1.25);
      rc.waterPulse = Math.max(0, rc.waterPulse - dt * 1.15);
      rc.bushCooldown = Math.max(0, rc.bushCooldown - dt);
      rc.treeBumpCooldown = Math.max(0, rc.treeBumpCooldown - dt);
      rc.pierRippleTimer = Math.max(0, rc.pierRippleTimer - dt);
      rc.shoreRippleTimer = Math.max(0, rc.shoreRippleTimer - dt);
      if (game.state !== 'FIGHTING' && (game.fight.artifactCharging || !document.getElementById('fightArtifactBox')?.classList.contains('hidden'))) {
        game.fight.artifactCharging = false;
        game.fight.artifactCharge = 0;
        game.fight.activeArtifactSlot = -1;
        updateBattleArtifactHUD();
      }

      for (let fi = game.footprints.length - 1; fi >= 0; fi--) {
        game.footprints[fi].life -= dt;
        if (game.footprints[fi].life <= 0) game.footprints.splice(fi, 1);
      }

      const triggerTreeShake = (tx, tz, amp = 0.9, leafCnt = 4) => {
        rc.treeShakeX = tx;
        rc.treeShakeZ = tz;
        rc.treeShakeAmp = Math.max(rc.treeShakeAmp, amp);
        const pool = isSanctuary() ? (meshes.sancTreeCoords || []) : (meshes.treeCoords || []);
        const tr = pool.find(item => Math.hypot(item.x - tx, item.z - tz) < 1.2) || pool[0];
        if (tr && game.particles.length < 165) {
          const leafTint = tr.kind === 'palm' ? [0.46, 0.70, 0.34] : [0.76, 0.66, 0.34];
          for (let li = 0; li < leafCnt; li++) {
            const angL = Math.random() * Math.PI * 2;
            const radL = (0.35 + Math.random() * 0.95) * (tr.s || 1);
            game.particles.push({
              x: (tr.crownX || tr.x) + Math.cos(angL) * radL,
              y: (tr.canopyY || (tr.y + 2.0)) + (Math.random() - 0.5) * 0.35,
              z: (tr.crownZ || tr.z) + Math.sin(angL) * radL,
              vx: (game.wind.dirX || -0.7) * (0.65 + game.wind.strength * 0.55) + (Math.random() - 0.5) * 0.75,
              vy: -0.22 - Math.random() * 0.30,
              vz: (game.wind.dirZ || 0.5) * (0.65 + game.wind.strength * 0.55) + (Math.random() - 0.5) * 0.75,
              life: 2.0 + Math.random() * 1.1, maxLife: 3.1,
              leaf: true, ph: Math.random() * 6.28, tint: leafTint
            });
          }
        }
        if (Audio.playLeafRustle) Audio.playLeafRustle(Math.max(-0.85, Math.min(0.85, (tx - focusX) * 0.08)), Math.min(1.0, 0.45 + amp * 0.55));
      };

      if (!game.inHouse && !inBoatR && !game.titleScreen && pl.moving) {
        const gPool = isSanctuary() ? (meshes.sancGrassCoords || []) : (meshes.grassCoords || []);
        if (rc.bushCooldown <= 0 && gPool.length) {
          for (let gi = 0; gi < gPool.length; gi++) {
            const g = gPool[gi];
            if (Math.abs(pl.y - g.y) < 0.8 && Math.hypot(pl.x - g.x, pl.z - g.z) < 0.88) {
              rc.bushCooldown = 0.42;
              if (Audio.playLeafRustle) Audio.playLeafRustle(0, 0.32);
              for (let k = 0; k < 2 && game.particles.length < 165; k++) {
                game.particles.push({
                  x: g.x + (Math.random() - 0.5) * 0.25, y: g.y + 0.22, z: g.z + (Math.random() - 0.5) * 0.25,
                  vx: (pl.dirX || 0) * 0.4 + (Math.random() - 0.5) * 0.6, vy: 0.45 + Math.random() * 0.35, vz: (pl.dirZ || 0) * 0.4 + (Math.random() - 0.5) * 0.6,
                  life: 0.75, maxLife: 0.75, leaf: true, ph: Math.random() * 6.28, tint: [0.76, 0.66, 0.36]
                });
              }
              break;
            }
          }
        }
        const tPool = isSanctuary() ? (meshes.sancTreeCoords || []) : (meshes.treeCoords || []);
        if (rc.treeBumpCooldown <= 0 && tPool.length) {
          for (let ti = 0; ti < tPool.length; ti++) {
            const tr = tPool[ti];
            if (Math.abs(pl.y - tr.y) < 1.1 && Math.hypot(pl.x - tr.x, pl.z - tr.z) < 0.96 * (tr.s || 1)) {
              rc.treeBumpCooldown = 0.88;
              triggerTreeShake(tr.x, tr.z, 0.92, 4);
              break;
            }
          }
        }
      }

      // Runes & crystals emit gentle reactive motes when player/boat approaches
      if (!game.inHouse && !game.titleScreen) {
        rc.runeMoteTimer -= dt;
        if (rc.runeMoteTimer <= 0 && game.particles.length < 165) {
          let rPos = null;
          if (isCanyon() && Math.hypot(focusX - (-13.6), focusZ - 0.4) < 5.0) rPos = [-13.6, 0.75, 0.4];
          else if (isSanctuary() && Math.hypot(focusX - BELL_CHIME_POS.x, focusZ - BELL_CHIME_POS.z) < 5.2) rPos = [BELL_CHIME_POS.x, 1.0, BELL_CHIME_POS.z];
          else if (isCelestialGrotto()) {
            const nearC = GROTTO_CRYSTAL_SPOTS.find(gs => Math.hypot(focusX - gs[0], focusZ - gs[2]) < 4.8);
            if (nearC) rPos = [nearC[0], (nearC[1] || 0.2) + 0.7, nearC[2]];
          }
          if (rPos) {
            rc.runeMoteTimer = 0.34;
            game.particles.push({
              x: rPos[0] + (Math.random() - 0.5) * 1.1, y: rPos[1] + Math.random() * 0.4, z: rPos[2] + (Math.random() - 0.5) * 1.1,
              vx: (Math.random() - 0.5) * 0.35, vy: 0.75 + Math.random() * 0.45, vz: (Math.random() - 0.5) * 0.35,
              life: 1.05, maxLife: 1.05, ember: true, tint: [0.38, 0.96, 1.0]
            });
          } else {
            rc.runeMoteTimer = 0.25;
          }
        }
      }

      // Continuous subtle lure ripples when drifting/twitching in water
      if (game.state === 'FISHING') {
        rc.lureRippleTimer -= dt;
        const lureSpd = Math.hypot(game.lure.vx || 0, game.lure.vz || 0);
        if (rc.lureRippleTimer <= 0 && (lureSpd > 0.12 || (game.lure.bobberWobble || 0) > 0.08)) {
          rc.lureRippleTimer = 0.26;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.58, decay: 1.25, scale: 0.46, alpha: 0.52, tint: [0.76, 0.96, 1.0] });
        }
      }

      // Fishing shockwaves (hook set, tech surge, heavy splash, legendary battle bursts)
      const hookHit = game.hookWave > rc.lastHookWave + 0.35;
      const techHit = game.techWave > rc.lastTechWave + 0.35;
      const splashHit = game.lure.splash > rc.lastSplash + 0.35;
      const legFightSurge = game.state === 'FIGHTING' && game.fight.fish && game.fight.fish.isLegendary && (game.fight.heavyDive || game.fight.runicShock) && Math.random() < dt * 2.4;
      rc.lastHookWave = game.hookWave;
      rc.lastTechWave = game.techWave;
      rc.lastSplash = game.lure.splash;

      if (hookHit || techHit || splashHit || legFightSurge) {
        const isHeavy = hookHit || legFightSurge || (game.state === 'FIGHTING' && game.fight.fish && game.fight.fish.isLegendary);
        rc.waterPulse = Math.max(rc.waterPulse, isHeavy ? 1.0 : 0.48);
        rc.lanternTremor = Math.max(rc.lanternTremor, isHeavy ? 0.95 : 0.40);
        if (isHeavy) {
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.92, decay: 0.95, scale: 1.65, alpha: 0.65, tint: [0.82, 0.97, 1.0] });
        }
        const tPool = isSanctuary() ? (meshes.sancTreeCoords || []) : (meshes.treeCoords || []);
        if (!isCelestialGrotto() && tPool.length && (hookHit || legFightSurge || splashHit)) {
          let bestT = null, bestD = 14.0;
          for (let ti = 0; ti < tPool.length; ti++) {
            const d = Math.hypot(tPool[ti].x - game.lure.x, tPool[ti].z - game.lure.z);
            if (d < bestD) { bestD = d; bestT = tPool[ti]; }
          }
          if (bestT) triggerTreeShake(bestT.x, bestT.z, isHeavy ? 0.95 : 0.52, isHeavy ? 5 : 2);
        }
      }
    }

    // Campfire embers (Canyon & Sanctuary Island; flares up when player approaches)
    if (isCanyon() || isSanctuary()) {
      const fAnchor = isSanctuary() ? SANCTUARY_CAMPFIRE_POS : CAMPFIRE_POS;
      const nearFire = !game.inHouse && !isSailingBoat() && Math.hypot(game.player.x - fAnchor.x, game.player.z - fAnchor.z) < 3.2;
      game.emberTimer -= dt * (nearFire ? 2.1 : 1.0);
      if (game.emberTimer <= 0) {
        game.emberTimer = 0.22 + Math.random() * 0.18;
        game.particles.push({
          x: fAnchor.x + (Math.random() - 0.5) * (nearFire ? 0.46 : 0.35),
          y: fAnchor.y + 0.35,
          z: fAnchor.z + (Math.random() - 0.5) * (nearFire ? 0.46 : 0.35),
          vx: (Math.random() - 0.5) * (nearFire ? 0.72 : 0.45),
          vy: (nearFire ? 1.85 : 1.4) + Math.random() * 0.9,
          vz: (Math.random() - 0.5) * (nearFire ? 0.72 : 0.45),
          life: 0.75 + Math.random() * 0.35, maxLife: 1.1, ember: true,
          tint: Math.random() < 0.5 ? [1.0, 0.55, 0.15] : [1.0, 0.9, 0.35]
        });
      }
    } else if (isCelestialGrotto()) {
      game.grottoSmokeTimer = (game.grottoSmokeTimer || 0) - dt;
      if (game.grottoSmokeTimer <= 0) {
        const powered = Boolean(game.grottoFactoryPowered);
        game.grottoSmokeTimer = powered ? 0.14 : 0.30;
        GROTTO_CHIMNEY_TOPS.forEach(([cx, cy, cz]) => {
          game.particles.push({
            x: cx + (Math.random() - 0.5) * 0.42,
            y: cy + 0.08,
            z: cz + (Math.random() - 0.5) * 0.42,
            vx: -0.28 + (Math.random() - 0.5) * 0.32,
            vy: (powered ? 1.55 : 0.95) + Math.random() * 0.45,
            vz: 0.12 + (Math.random() - 0.5) * 0.24,
            life: powered ? 1.9 : 2.3,
            maxLife: powered ? 1.9 : 2.3,
            mist: true,
            tint: powered ? [0.76, 0.90, 0.94] : [0.56, 0.62, 0.66]
          });
          if (powered && Math.random() < 0.28) {
            game.particles.push({
              x: cx + (Math.random() - 0.5) * 0.32,
              y: cy + 0.14,
              z: cz + (Math.random() - 0.5) * 0.32,
              vx: (Math.random() - 0.5) * 0.85,
              vy: 1.65 + Math.random() * 0.95,
              vz: (Math.random() - 0.5) * 0.85,
              life: 0.65 + Math.random() * 0.35,
              maxLife: 1.0,
              ember: true,
              tint: [0.35, 0.98, 0.94]
            });
          }
        });
      }
    }

    const rainWb = getBiomeCfg().waterBounds;
    game.particles.forEach(p => {
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
      if (p.rain) {
        if (p.y <= 0.06 && !p.waterHit) {
          p.waterHit = true;
          const overWater = rainWb && p.x >= rainWb.minX && p.x <= rainWb.maxX && p.z >= rainWb.minZ && p.z <= rainWb.maxZ && (!isCanyon() || p.x < 0.25);
          if (overWater) {
            p.life = 0;
            if (Math.random() < 0.30 && game.extraRings.length < 48) {
              game.extraRings.push({
                x: p.x, z: p.z,
                life: 0.42, decay: 1.55,
                scale: p.star ? 0.42 : 0.32,
                alpha: p.star ? 0.68 : 0.48,
                tint: p.star ? [0.46, 0.96, 1.0] : [0.80, 0.96, 1.0]
              });
            }
            if (Math.random() < 0.14) {
              pushWaterImpulse(p.x, p.z, p.star ? 0.34 : 0.24, 1.9);
            }
          }
        }
      }
      else if (p.bubble) {
        p.x += Math.sin(t * 8.5 + (p.ph || 0)) * 0.14 * dt;
        p.z += Math.cos(t * 7.2 + (p.ph || 0)) * 0.10 * dt;
        if (p.y >= 0.01 && !p.popped) {
          p.popped = true;
          p.life = 0;
          game.extraRings.push({ x: p.x, z: p.z, life: 0.45, decay: 1.55, scale: 0.34, alpha: 0.62, tint: p.ringTint || [0.76, 0.94, 0.98] });
          pushWaterImpulse(p.x, p.z, 0.26, 1.65);
        }
      }
      else if (p.leaf) {
        p.x += Math.sin(t * 4.2 + (p.ph || 0)) * 0.45 * dt;
        p.z += Math.cos(t * 3.7 + (p.ph || 0)) * 0.45 * dt;
        p.vy = Math.max(-0.55, Math.min(0.18, p.vy + Math.sin(t * 5.6 + (p.ph || 0)) * 0.45 * dt));
      }
      else if (p.dust) { p.vx *= 0.94; p.vz *= 0.94; p.vy *= 0.94; }
      else if (p.mist) { p.vy *= 0.96; }
      else if (p.ember) { p.vy *= 0.98; }
      else { p.vy -= 7.8 * dt; }
      p.life -= dt;
    });
    game.particles = game.particles.filter(p => p.life > 0 && (p.bubble ? p.y <= 0.08 : p.y > -0.1));
    stepWaterImpulses(dt);
    stepWaterHeightfield(dt, t, game.biome, game.boat, isSailingBoat());
    updateAmbientFloaters(dt, t);
    updateTrailPebbles(dt);
    updateWaterStructures(dt, t);
    if (lakeEcosystem && WorldSys && WorldSys.updateLakeEcosystem) {
      const sail = isSailingBoat();
      const focusX = sail ? game.boat.x : game.player.x;
      const focusZ = sail ? game.boat.z : game.player.z;
      WorldSys.updateLakeEcosystem(lakeEcosystem, {
        dt,
        time: t,
        isCanyon: isCanyon(),
        isTitle: !!game.titleScreen,
        timePhase: getTimePhase(),
        focusX,
        focusZ,
        boatX: game.boat.x,
        boatZ: game.boat.z,
        boatVx: game.boat.vx || 0,
        boatVz: game.boat.vz || 0,
        inBoat: sail,
        playerX: game.player.x,
        playerZ: game.player.z,
        obstacles: (Data && Data.CANYON_LAKE_OBSTACLES) || [],
        sampleLakebedY: sampleActiveLakebedY,
        onLeapStart: (lx, lz, dist) => {
          game.extraRings.push({ x: lx, z: lz, life: 0.62, decay: 1.25, scale: 0.45, alpha: 0.62, tint: [0.84, 0.96, 1.0] });
          spawnSplashBurst(lx, 0.04, lz, 4, [0.86, 0.96, 1.0], 1.45, 'drop');
          pushWaterImpulse(lx, lz, 0.35, 1.4);
          if (Audio.playAmbientFishLeap) Audio.playAmbientFishLeap(calcWaterPan(lx, lz), dist);
        },
        onLeapLand: (lx, lz, dist) => {
          game.extraRings.push({ x: lx, z: lz, life: 0.72, decay: 1.15, scale: 0.62, alpha: 0.68, tint: [0.88, 0.98, 1.0] });
          spawnSplashBurst(lx, 0.04, lz, 6, [0.88, 0.98, 1.0], 1.65, 'drop');
          pushWaterImpulse(lx, lz, 0.48, 1.5);
          if (Audio.playAmbientFishLeap) Audio.playAmbientFishLeap(calcWaterPan(lx, lz), dist);
        },
        onBirdScare: (bx, bz, dist) => {
          if (Audio.playShoreBirdFlutter) Audio.playShoreBirdFlutter(calcWaterPan(bx, bz), dist);
        }
      });
    }
    game.birds.forEach(b => b.angle += b.speed * dt);
    if (game.distantFlocks) game.distantFlocks.forEach(b => b.angle += b.speed * dt);
    if (isCanyon() && game.campBirds) {
      const px = game.player.x, pz = game.player.z;
      game.campBirds.forEach(b => {
        if (b.requiresHouse && game.houseLv < 1) return;
        const dP = Math.hypot(px - b.hx, pz - b.hz);
        if (b.state === 'PERCHED') {
          b.x = b.hx; b.y = b.hy; b.z = b.hz;
          if (!game.titleScreen && dP < 2.75) {
            b.state = 'FLYING';
            b.flyT = 0;
            const dLen = Math.max(0.1, Math.hypot(b.hx - px, b.hz - pz));
            const dirX = (b.hx - px) / dLen, dirZ = (b.hz - pz) / dLen;
            b.vx = dirX * 2.4 + Math.cos(b.ph) * 0.9;
            b.vy = 2.6 + (b.ph % 1) * 0.8;
            b.vz = dirZ * 2.4 + Math.sin(b.ph) * 0.9;
          }
        } else {
          b.flyT += dt;
          if (b.flyT < 5.2 || dP < 4.5) {
            const swirl = b.flyT * 1.6 + b.ph;
            b.vx = b.vx * (1 - 0.8 * dt) + Math.cos(swirl) * 2.2 * dt;
            b.vz = b.vz * (1 - 0.8 * dt) + Math.sin(swirl) * 2.2 * dt;
            b.vy = Math.max(-0.35, Math.min(2.6, b.vy - 0.95 * dt + Math.sin(b.flyT * 3.1) * 0.6 * dt));
            b.x += b.vx * dt; b.y = Math.min(8.2, Math.max(b.hy + 0.5, b.y + b.vy * dt)); b.z += b.vz * dt;
          } else {
            const dx = b.hx - b.x, dy = b.hy - b.y, dz = b.hz - b.z;
            const distH = Math.hypot(dx, dy, dz);
            if (distH < 0.24) {
              b.state = 'PERCHED'; b.x = b.hx; b.y = b.hy; b.z = b.hz; b.vx = 0; b.vy = 0; b.vz = 0;
            } else {
              const spd = Math.min(3.8, 1.8 + distH * 0.55);
              b.x += (dx / distH) * spd * dt;
              b.y += (dy / distH) * spd * dt;
              b.z += (dz / distH) * spd * dt;
            }
          }
        }
      });
    }

    if (!isModalOpen()) {
      updateWaterSigns(dt);
      if (!game.titleScreen) {
        updateWeatherSystem(dt);
        if (!isOctopusArena()) {
          updateLegendarySystem(dt);
          updateHotspotSystem(dt);
          updateBirdThief(dt);
          updateWildlife(dt, t);
        }
        updateOctopusBoss(dt, t);
        if (isCelestialGrotto()) {
          game.whirlpoolWarnCd = Math.max(0, (game.whirlpoolWarnCd || 0) - dt);
          const dx = game.boat.x - GROTTO_WHIRLPOOL_POS.x;
          const dz = game.boat.z - GROTTO_WHIRLPOOL_POS.z;
          const wpDist = Math.hypot(dx, dz);
          if (wpDist < 3.45 && wpDist > 0.01) {
            const nx = dx / wpDist, nz = dz / wpDist;
            game.boat.x = GROTTO_WHIRLPOOL_POS.x + nx * 3.85;
            game.boat.z = GROTTO_WHIRLPOOL_POS.z + nz * 3.85;
            game.boat.vx = nx * 2.2;
            game.boat.vz = nz * 2.2;
            game.player.x = game.boat.x; game.player.z = game.boat.z;
            if (game.whirlpoolWarnCd <= 0) {
              game.whirlpoolWarnCd = 1.6;
              if (Audio.playWhirlpoolPush) Audio.playWhirlpoolPush();
              showBanner('🌀 Correnteza intensa! O redemoinho ainda é inacessível (passagem para a Fase 3).', 2.4);
            }
          }
        }
      }
      game.jumpTimer -= dt;
      if (game.jumpTimer <= 0) {
        game.jumpTimer = 4.5 + Math.random() * 3.0;
        const cands = game.fishes.filter(f => !f.jumping && f !== game.fight.fish && f.x > -14.8 && f.x < -0.5);
        if (cands.length > 0) {
          const jf = cands[Math.floor(Math.random() * cands.length)];
          jf.jumping = true; jf.jumpT = 0; jf.jumpDur = 1.15; jf.wasAbove = false;
        }
      }
    }

    if (game.state === 'FISHING' && game.fakeBite.cooldown <= 0) {
      if (game.strikeActive) {
        if (game.targetFish) {
          const curTf = game.fishes.includes(game.targetFish) ? game.targetFish : null;
          if (!curTf || curTf.fleeTimer > 0) {
            game.strikeActive = false;
            game.targetFish = null;
            updateTechHUD();
          } else {
            const dLeash = Math.hypot(game.lure.x - curTf.x, game.lure.z - curTf.z);
            const maxLeash = (curTf.sp.type === 'LENDÁRIO' || curTf.sp.type === 'ÚNICO') ? 1.15 : 1.45;
            if (dLeash > maxLeash) {
              triggerFishEscape(curTf, 'LEASH');
            }
          }
        }
      } else {
        acquireStalkFish(false);
      }
    }

    const hasHigherTechChase = game.state === 'FISHING' && game.tech.level >= 2 && game.fishes.some(of => (of.sp.reqTechLv || 1) >= 2 && of.wasChasing);
    game.fishes.forEach(f => {
      f.phase += dt * (f.techOk && game.state === 'FISHING' ? 7 : 4);
      if (game.state === 'FIGHTING' && game.fight.fish === f) return;
      if (game.state === 'FAKE_BITE' && game.fakeBite.fish === f) {
        f.techOk = true;
        const dx = game.lure.x - f.x, dz = game.lure.z - f.z;
        f.dir = dx >= 0 ? 1 : -1;
        f.x += dx * Math.min(1, 5.0 * dt);
        f.z += dz * Math.min(1, 5.0 * dt);
        f.y += (clampFishDepthY(f.x, f.z, game.lure.y) - f.y) * Math.min(1, 4.0 * dt);
        return;
      }
      if (f.jumping) {
        f.jumpT += dt / f.jumpDur;
        f.x += f.dir * 1.35 * dt;
        if (f.x > 0.05) { f.x = 0.05; f.dir = -1; }
        if (f.x < -8.9) { f.x = -8.9; f.dir = 1; }
        f.y = -0.35 + Math.sin(f.jumpT * Math.PI) * 1.65;
        if (f.y > 0.0 && !f.wasAbove) {
          f.wasAbove = true;
          game.extraRings.push({ x: f.x, z: f.z, life: 0.85, tint: [0.8, 0.98, 1.0] });
          spawnSplashBurst(f.x, 0.05, f.z, 8, [0.8, 0.98, 1.0], 2.5);
          Audio.playJumpExitSound();
        } else if (f.y <= 0.0 && f.wasAbove) {
          f.wasAbove = false;
          game.extraRings.push({ x: f.x, z: f.z, life: 1.0, tint: [0.9, 1.0, 1.0] });
          spawnSplashBurst(f.x, 0.05, f.z, 12, [0.85, 0.98, 1.0], 2.9);
          Audio.playSplash(false);
        }
        if (f.jumpT >= 1.0) { f.jumping = false; f.y = clampFishDepthY(f.x, f.z, f.sp.y); }
        return;
      }
      let attracted = false;
      if (f.fleeTimer > 0) {
        f.fleeTimer = Math.max(0, f.fleeTimer - dt);
        if (f.escapeWakeTimer > 0) {
          f.escapeWakeTimer = Math.max(0, f.escapeWakeTimer - dt);
          if (Math.random() < dt * 7.5) {
            game.extraRings.push({ x: f.x, z: f.z, life: 0.55, tint: [0.82, 0.95, 1.0] });
            if (f.y >= -0.65) pushWaterImpulse(f.x, f.z, 0.42, 1.45);
          }
        }
        f.x += f.fleeDx * f.sp.speed * 3.6 * dt;
        f.z += f.fleeDz * f.sp.speed * 3.6 * dt;
        const clF = clampToRiver(f.x, f.z);
        f.x = clF.x; f.z = clF.z;
        return;
      }
      if (game.state === 'FISHING' && game.fakeBite.cooldown <= 0) {
        if (f.disinterestTimer > 0) {
          f.disinterestTimer = Math.max(0, f.disinterestTimer - dt);
        } else if (game.strikeActive && game.targetFish === f) {
          attracted = true;
          f.techOk = true;
          f.wasChasing = true;
          f.interest = 1.0;
          const dx = game.lure.x - f.x, dz = game.lure.z - f.z, dist = Math.hypot(dx, dz) || 0.001;
          f.dir = dx >= 0 ? 1 : -1;
          if (dist > 0.28) {
            const holdSpd = Math.max(1.2, f.sp.speed * 1.45);
            f.x += (dx / dist) * Math.min(dist - 0.18, holdSpd * dt);
            f.z += (dz / dist) * Math.min(dist - 0.18, holdSpd * dt);
          }
          const targetFishY = clampFishDepthY(f.x, f.z, Math.max(f.sp.y - 0.45, Math.min(Math.max(f.sp.y + 0.45, game.lure.y), game.lure.y)));
          f.y += (targetFishY - f.y) * 3.0 * dt;
          if (Math.random() < dt * 2.5) {
            game.extraRings.push({ x: f.x, z: f.z, life: 0.45, tint: [1.0, 0.92, 0.55] });
          }
        } else if (!game.strikeActive && game.stalkFish === f) {
          attracted = true;
          f.wasChasing = true;
          const st = f.stalk || (f.stalk = buildStalkPlan(f));
          const beh = st.beh || getSpeciesBehavior(f.sp);
          const dx = game.lure.x - f.x, dz = game.lure.z - f.z, dist = Math.hypot(dx, dz) || 0.001;
          const targetFishY = clampFishDepthY(f.x, f.z, Math.max(f.sp.y - 0.45, Math.min(Math.max(f.sp.y + 0.45, game.lure.y), game.lure.y)));
          f.y += (targetFishY - f.y) * 2.4 * dt;

          const advanceStalkStep = () => {
            const next = st.plan[st.stepIdx] || 'STRIKE';
            st.stepIdx++;
            st.stage = next;
            st.cueFired = false;
            if (next === 'INVESTIGATE') st.timer = st.obsDur;
            else if (next === 'TOUCH') st.timer = 0.32 + Math.random() * 0.14;
            else if (next === 'FAKE_BITE') st.timer = 0.42 + Math.random() * 0.16;
            else if (next === 'PAUSE') st.timer = (0.30 + Math.random() * 0.35) * (st.conf || 1.0) * (st.lureEff ? st.lureEff.pauseMult : 1.0);
            else if (next === 'STRIKE') {
              beginEffectiveAttack(f);
            }
          };

          if (st.stage === 'APPROACH') {
            if (st.timer > 0) {
              st.timer = Math.max(0, st.timer - dt);
              f.dir = dx >= 0 ? 1 : -1;
            } else {
              const cRad = beh.circleRadius || 0.65;
              const appSpd = f.sp.speed * (beh.approachSpeedMult || 1.0) * (st.lureEff ? st.lureEff.approachMult : 1.0) * (game.perfectCast ? 1.15 : 1.0) * (1 + game.tech.level * 0.08);
              f.dir = dx >= 0 ? 1 : -1;
              if (dist > cRad + 0.04) {
                f.x += (dx / dist) * appSpd * dt;
                f.z += (dz / dist) * appSpd * dt;
              }
              if (dist < (f.sp.heavyWake ? 2.6 : 1.6) && Math.random() < dt * (f.sp.heavyWake ? 4.8 : 2.6)) {
                game.extraRings.push({ x: f.x, z: f.z, life: f.sp.heavyWake ? 0.72 : 0.48, tint: [0.76, 0.94, 1.0] });
                if (f.y >= -0.72) {
                  pushWaterImpulse(f.x, f.z, f.sp.heavyWake ? 0.56 : 0.30, 1.45);
                }
                if (f.sp.heavyWake) {
                  game.extraRings.push({ x: f.x + 0.25, z: f.z - 0.18, life: 0.85, decay: 0.65, tint: [0.35, 0.92, 1.0] });
                }
              }
              f.interest = Math.min(0.65, (f.interest || 0.25) + dt * 0.28);
              if (dist <= cRad + 0.08) {
                st.orbitAngle = Math.atan2(f.z - game.lure.z, f.x - game.lure.x);
                advanceStalkStep();
              }
            }
          } else if (st.stage === 'INVESTIGATE') {
            const r = beh.circleRadius || 0.65;
            st.orbitAngle += st.orbitDir * (beh.circleSpeed || 1.1) * dt;
            const tx = game.lure.x + Math.cos(st.orbitAngle) * r;
            const tz = game.lure.z + Math.sin(st.orbitAngle) * r;
            const vx = (tx - f.x) * Math.min(1, dt * 4.5);
            const vz = (tz - f.z) * Math.min(1, dt * 4.5);
            if (Math.abs(vx) > 0.002) f.dir = vx >= 0 ? 1 : -1;
            f.x += vx;
            f.z += vz;
            f.interest = Math.min(0.85, (f.interest || 0.45) + dt * 0.22);
            st.ringTimer = (st.ringTimer ?? 0.55) - dt;
            if (st.ringTimer <= 0) {
              st.ringTimer = 0.55;
              game.extraRings.push({ x: f.x, z: f.z, life: 0.52, tint: [0.78, 0.95, 1.0] });
              if (f.y >= -0.72) pushWaterImpulse(f.x, f.z, 0.26, 1.55);
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'TOUCH') {
            f.dir = dx >= 0 ? 1 : -1;
            const stepSpd = Math.max(1.35, f.sp.speed * 1.65);
            if (dist > 0.18) {
              f.x += (dx / dist) * stepSpd * dt;
              f.z += (dz / dist) * stepSpd * dt;
            }
            if (!st.cueFired && dist < 0.34) {
              st.cueFired = true;
              game.lure.bobberDip = -0.055;
              game.lure.bobberWobble = 0.24;
              game.lure.linePulse = 0.25;
              game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.55, tint: [0.78, 0.96, 1.0] });
              pushWaterImpulse(game.lure.x, game.lure.z, 0.46, 1.40);
              Audio.playNibblePlop();
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'FAKE_BITE') {
            if (st.timer >= 0.20) {
              const stepSpd = Math.max(1.65, f.sp.speed * 2.0);
              f.dir = dx >= 0 ? 1 : -1;
              if (dist > 0.14) {
                f.x += (dx / dist) * stepSpd * dt;
                f.z += (dz / dist) * stepSpd * dt;
              }
              if (!st.cueFired && dist < 0.32) {
                st.cueFired = true;
                game.lure.bobberDip = -0.105;
                game.lure.bobberRecoil = 0.18;
                game.lure.bobberWobble = 0.42;
                game.lure.linePulse = 0.52;
                game.lure.splash = 0.52;
                spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 4, [0.82, 0.96, 1.0], 1.7);
                game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.72, tint: [0.92, 0.96, 1.0] });
                pushWaterImpulse(game.lure.x, game.lure.z, 0.85, 1.15);
                if (Audio.playFakeBiteTug) Audio.playFakeBiteTug(0.85);
                if (Audio.playFishWaterDart) Audio.playFishWaterDart(calcWaterPan(game.lure.x, game.lure.z), Boolean(f.sp.heavyWake));
              }
            } else {
              const backDist = (beh.circleRadius || 0.65) * 0.75;
              if (dist < backDist) {
                f.x -= (dx / dist) * Math.max(1.1, f.sp.speed * 1.2) * dt;
                f.z -= (dz / dist) * Math.max(1.1, f.sp.speed * 1.2) * dt;
                f.dir = dx <= 0 ? 1 : -1;
              }
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'PAUSE') {
            const pauseDist = (beh.circleRadius || 0.65) * 0.85;
            f.dir = dx >= 0 ? 1 : -1;
            if (dist < pauseDist) {
              f.x -= (dx / dist) * 0.75 * dt;
              f.z -= (dz / dist) * 0.75 * dt;
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'STRIKE') {
            beginEffectiveAttack(f);
          }
        } else {
          f.y += (clampFishDepthY(f.x, f.z, f.sp.y) - f.y) * 1.4 * dt;
          if ((f.interest || 0) > 0) {
            f.interest = Math.max(0, f.interest - dt * 0.55);
            if (f.interest <= 0.01) f.wasChasing = false;
          }
        }
      }
      if (!attracted) {
        if (game.state !== 'FISHING') f.y += (clampFishDepthY(f.x, f.z, f.sp.y) - f.y) * 1.6 * dt;
        const cfg = getBiomeCfg();
        const zone = f.isLegendary
          ? (cfg.legendZones[f.sp.zone] || Object.values(cfg.legendZones)[0])
          : (f.roamZone || cfg.normalZone);
        stepFishOrganicRoute(f, dt, t, zone, game.biome);
        let sepX = 0, sepZ = 0;
        for (let oi = 0; oi < game.fishes.length; oi++) {
          const of = game.fishes[oi];
          if (of === f) continue;
          const sx = f.x - of.x, sz = f.z - of.z;
          const sd = Math.hypot(sx, sz);
          if (sd > 0.001 && sd < 2.35) {
            const push = (2.35 - sd) / 2.35;
            sepX += (sx / sd) * push;
            sepZ += (sz / sd) * push;
          }
        }
        f.x += sepX * 0.65 * dt;
        f.z += sepZ * 0.85 * dt;
        if (!f.hiddenRoute) {
          if (f.x > zone.maxX) { f.x = zone.maxX; f.heading = wrapAngleRad(Math.PI - (f.heading || 0)); }
          if (f.x < zone.minX) { f.x = zone.minX; f.heading = wrapAngleRad(Math.PI - (f.heading || 0)); }
          if (f.z > zone.maxZ) { f.z = zone.maxZ; f.heading = wrapAngleRad(-(f.heading || 0)); }
          if (f.z < zone.minZ) { f.z = zone.minZ; f.heading = wrapAngleRad(-(f.heading || 0)); }
        }
        if (isCanyon() && !f.isLegendary && !f.hiddenRoute && isCanyonGolemBlocked(f.x, f.z, 0.1)) {
          f.z = Math.max(f.z, LEGEND_ZONES.golem_pool.maxZ + 0.2);
          f.heading = wrapAngleRad(-(f.heading || 0));
        }
        if (isSanctuary() && isSanctuarySpotBlocked(f.x, f.z, 0.35)) {
          f.x += (-3.5 - f.x) * 0.9 * dt;
          f.z += (-2.0 - f.z) * 0.9 * dt;
          f.heading = wrapAngleRad((f.heading || 0) + Math.PI * 0.65);
        }
        // Keep every fish strictly inside water and outside all solid obstacles (factory, island, bridge pillars, cave pillars, cliffs)
        const clFish = clampToRiver(f.x, f.z);
        if (Math.hypot(clFish.x - f.x, clFish.z - f.z) > 0.02) {
          f.x = clFish.x; f.z = clFish.z;
          f.heading = wrapAngleRad((f.heading || 0) + Math.PI * 0.72);
        }
        f.dir = Math.cos(f.heading || 0) >= 0 ? 1 : -1;
        // Soft fish-to-fish separation so swimming fish never overlap/pass through each other
        for (let oi = 0; oi < game.fishes.length; oi++) {
          const o = game.fishes[oi];
          if (o === f || game.fight.fish === o) continue;
          const sdx = f.x - o.x, sdz = f.z - o.z;
          const sd = Math.hypot(sdx, sdz);
          const minSep = Math.max(0.75, ((f.sp.scale ? f.sp.scale[0] : 1) + (o.sp.scale ? o.sp.scale[0] : 1)) * 0.42);
          if (sd > 0.001 && sd < minSep) {
            const sep = (minSep - sd) * 0.35;
            f.x += (sdx / sd) * sep;
            f.z += (sdz / sd) * sep;
          }
        }
        f.y = clampFishDepthY(f.x, f.z, f.y);
      }
      // Subtle species-specific water cues & depth indicators
      if (!isModalOpen() && f.y <= 0 && !f.jumping) {
        const eco = getSpeciesEcology(f.sp);
        const cue = eco.cue;
        f.signTimer = (f.signTimer ?? (0.9 + Math.random() * 1.4)) - dt;
        if (f.signTimer <= 0) {
          if (cue === 'prism') {
            f.signTimer = 1.15 + Math.random() * 0.80;
            const pal = [[0.92, 0.96, 1.0], [0.55, 0.90, 1.0], [0.80, 0.62, 1.0]];
            const cntP = 2 + (Math.random() < 0.45 ? 1 : 0);
            for (let i = 0; i < cntP; i++) {
              spawnWaterSign(f.x + (Math.random() - 0.5) * 0.62, f.z + (Math.random() - 0.5) * 0.62, 'prism', {
                tint: pal[(i + Math.floor(Math.random() * 3)) % pal.length],
                sz: 0.28 + Math.random() * 0.16,
                life: 0.72 + Math.random() * 0.26,
                alpha: 0.88
              });
            }
          } else if (cue === 'bottomBubbles') {
            f.signTimer = f.sp.id === 'cascudo_campanario' ? (1.15 + Math.random() * 0.65) : (1.40 + Math.random() * 0.70);
            const cntB = 3 + (Math.random() < 0.35 ? 1 : 0);
            for (let i = 0; i < cntB; i++) {
              game.particles.push({
                x: f.x + (Math.random() - 0.5) * 0.45,
                y: f.y + 0.12,
                z: f.z + (Math.random() - 0.5) * 0.45,
                vx: 0, vy: 0.58 + Math.random() * 0.28, vz: 0,
                life: 2.0, maxLife: 2.0, bubble: true, drop: true, ph: Math.random() * 6,
                tint: [0.68, 0.90, 0.98], ringTint: [0.76, 0.94, 0.98]
              });
            }
          } else if (cue === 'amber') {
            const isPeakAmb = getTimePhase() === 'DUSK' || game.weather.type === 'ETHER_RAIN';
            f.signTimer = 1.35 + Math.random() * 0.70;
            for (let i = 0; i < 2; i++) {
              spawnWaterSign(f.x + (Math.random() - 0.5) * 0.56, f.z + (Math.random() - 0.5) * 0.56, 'amber', {
                tint: i === 0 ? [1.0, 0.80, 0.32] : [1.0, 0.93, 0.58],
                sz: (isPeakAmb ? 0.44 : 0.34) + Math.random() * 0.08,
                life: 0.85 + Math.random() * 0.30,
                alpha: isPeakAmb ? 0.92 : 0.76
              });
            }
            game.extraRings.push({ x: f.x, z: f.z, life: 0.78, decay: 1.0, scale: 0.78, alpha: 0.62, tint: [1.0, 0.84, 0.36] });
          } else if (cue === 'emberGlint') {
            const isDawn = getTimePhase() === 'DAWN';
            f.signTimer = isDawn ? (0.95 + Math.random() * 0.60) : (1.60 + Math.random() * 0.70);
            spawnWaterSign(f.x + (Math.random() - 0.5) * 0.32, f.z + (Math.random() - 0.5) * 0.32, 'emberGlint', {
              tint: [1.0, 0.58, 0.22],
              sz: isDawn ? 0.36 : 0.26,
              life: 0.68,
              alpha: isDawn ? 0.88 : 0.68
            });
            game.extraRings.push({ x: f.x, z: f.z, life: 0.48, decay: 1.4, scale: 0.46, alpha: 0.64, tint: [1.0, 0.78, 0.46] });
          } else if (cue === 'wideSwell') {
            f.signTimer = 2.3 + Math.random() * 0.9;
            game.extraRings.push({ x: f.x, z: f.z, life: 1.0, decay: 0.68, scale: 1.38, alpha: 0.46, tint: [0.64, 0.82, 0.96] });
          } else if (cue === 'sovereignWake') {
            f.signTimer = 1.9 + Math.random() * 0.9;
            game.extraRings.push({ x: f.x, z: f.z, life: 1.15, decay: 0.52, scale: 1.72, alpha: 0.84, tint: [0.30, 0.88, 1.0] });
            game.particles.push({
              x: f.x + (Math.random() - 0.5) * 0.35, y: f.y + 0.15, z: f.z + (Math.random() - 0.5) * 0.35,
              vx: 0, vy: 0.72 + Math.random() * 0.28, vz: 0,
              life: 2.0, maxLife: 2.0, bubble: true, drop: true, ph: Math.random() * 6,
              tint: [0.35, 0.96, 0.92]
            });
          } else if (f.y >= -0.44) {
            f.signTimer = 2.6 + Math.random() * 2.4;
            game.extraRings.push({ x: f.x, z: f.z, life: 0.48, decay: 1.35, scale: 0.52, tint: [0.82, 0.96, 1.0] });
          } else if (f.y <= -0.88) {
            f.signTimer = 2.8 + Math.random() * 2.6;
            game.particles.push({
              x: f.x + (Math.random() - 0.5) * 0.25, y: f.y + 0.15, z: f.z + (Math.random() - 0.5) * 0.25,
              vx: 0, vy: 0.65 + Math.random() * 0.25, vz: 0,
              life: 2.0, maxLife: 2.0, bubble: true, drop: true, ph: Math.random() * 6,
              tint: f.isLegendary ? [0.35, 0.96, 0.92] : [0.58, 0.86, 0.96]
            });
          } else {
            f.signTimer = 2.8 + Math.random() * 2.0;
          }
        }
      }
    });

    if (game.rodEquipped && game.state === 'IDLE' && canFishHere() && !isModalOpen()) {
      let ax = 0, az = 0;
      if (keys['KeyW'] || keys['ArrowUp']) az -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) az += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ax -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ax += 1;
      if (padActive) { ax += game.rodTilt; az += game.padY; }
      if (Math.hypot(ax, az) > 0.08) {
        const yawRef = fpMode ? fpYaw : camYaw;
        const fX = -Math.sin(yawRef), fZ = -Math.cos(yawRef);
        const rX = Math.cos(yawRef), rZ = -Math.sin(yawRef);
        const wx = rX * ax - fX * az;
        const wz = rZ * ax - fZ * az;
        const wl = Math.hypot(wx, wz) || 1;
        const mag = Math.min(1, Math.hypot(ax, az));
        const c = clampToRiver(game.aim.x + (wx / wl) * mag * 3.4 * dt, game.aim.z + (wz / wl) * mag * 3.4 * dt);
        game.aim.x = c.x; game.aim.z = c.z; updateAimReqPower(); updateAimZoneHUD();
      }
    }

    if (game.state !== 'CHARGING') Audio.updateCastChargeAudio(false, 0, 'YELLOW');
    if (game.state === 'CHARGING') {
      game.castPower += game.castDir * 0.72 * dt;
      if (game.castPower >= 1) { game.castPower = 1; game.castDir = -1; }
      if (game.castPower <= 0.04) { game.castPower = 0.04; game.castDir = 1; }
      const pct = Math.round(game.castPower * 100), zone = getCastZone();
      if (zone !== game.lastCastZone) {
        game.lastCastZone = zone;
        if (zone === 'GREEN' || zone === 'RED') Audio.playCastZoneCue(zone);
      }
      Audio.updateCastChargeAudio(true, game.castPower, zone);
      const tolNow = getCastTol();
      const swLeft = Math.max(0, (game.aim.reqPower - tolNow) * 100);
      const swRight = Math.min(100, (game.aim.reqPower + tolNow) * 100);
      const swEl = document.getElementById('castSweetSpot');
      swEl.style.left = `${swLeft}%`; swEl.style.width = `${Math.max(4, swRight - swLeft)}%`;
      document.getElementById('castPct').innerText = `${pct}%`;
      const fill = document.getElementById('castFill'), stTxt = document.getElementById('castStateTxt');
      fill.style.width = `${pct}%`;
      if (zone === 'YELLOW') { fill.className = 'cast-fill bg-amber'; stTxt.innerText = '🟡 MAIS FORÇA'; stTxt.className = 'text-amber'; }
      else if (zone === 'GREEN') { fill.className = 'cast-fill bg-emerald'; stTxt.innerText = '🟢 PERFEITO! SOLTE!'; stTxt.className = 'text-emerald'; }
      else { fill.className = 'cast-fill bg-rose'; stTxt.innerText = '🔴 PASSOU DA FORÇA!'; stTxt.className = 'text-rose'; }
    } else if (game.state === 'CASTING') {
      const prevX = game.lure.x, prevY = game.lure.y, prevZ = game.lure.z;
      game.lure.x += game.lure.vx * dt;
      game.lure.z += game.lure.vz * dt;
      game.lure.y += (game.lure.vy - 0.5 * 9.5 * dt) * dt;
      game.lure.vy -= 9.5 * dt;
      if (isCanyon() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.lure.x - LEVER_POS.x, game.lure.z - LEVER_POS.z) < 1.15 && game.lure.y <= 1.85 && game.lure.y >= -0.2) {
        activateWaterfallLever();
      } else if (isSanctuary() && Math.hypot(game.lure.x - BELL_CHIME_POS.x, game.lure.z - BELL_CHIME_POS.z) < 1.75 && game.lure.y <= 2.2 && game.lure.y >= -0.2) {
        ringSunkenBell('cast');
      } else if (game.lure.y <= 0.0) {
        const frac = prevY > 0 ? Math.max(0, Math.min(1, prevY / (prevY - game.lure.y))) : 1;
        const hitCl = clampToRiver(prevX + (game.lure.x - prevX) * frac, prevZ + (game.lure.z - prevZ) * frac);
        const entryProf = (LURE_PHYSICS_PROFILES && LURE_PHYSICS_PROFILES[game.equippedLure && game.equippedLure.id]) || null;
        const entryVy = entryProf ? Math.max(-1.6, Math.min(0, game.lure.vy * (1 - (entryProf.entryDamp || 0.72)))) : 0;
        game.lure.x = isSailingBoat() ? hitCl.x : Math.min(-0.05, hitCl.x); game.lure.z = hitCl.z;
        game.lure.y = -0.05; game.lure.vx = 0; game.lure.vy = entryVy; game.lure.vz = 0; game.lure.splash = 1.0;
        spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 10, [0.75, 0.96, 1.0], 2.1, 'drop');
        Audio.playLureSplash(game.equippedLure.id);
        const hitPlank = (isCanyon() && !game.woodBoatRepaired) ? getFloatingPlankAt(game.lure.x, game.lure.z) : null;
        const hitAmbWood = !hitPlank ? getAmbientFloaters(game.biome).find(fl => !fl.collected && !fl.decorative && Math.hypot(game.lure.x - fl.x, game.lure.z - fl.z) <= 1.55) : null;
        if (isCanyon() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.lure.x - LEVER_POS.x, game.lure.z - LEVER_POS.z) < 1.2) {
          activateWaterfallLever();
        } else if (isSanctuary() && Math.hypot(game.lure.x - BELL_CHIME_POS.x, game.lure.z - BELL_CHIME_POS.z) < 1.75) {
          ringSunkenBell('cast');
        } else if (hitPlank) {
          collectFloatingPlank(hitPlank);
          game.state = 'IDLE';
          game.reeling = false;
          game.perfectCast = false;
          updateHUD();
        } else if (hitAmbWood) {
          collectAmbientFloater(hitAmbWood);
          game.state = 'IDLE';
          game.reeling = false;
          game.perfectCast = false;
          updateHUD();
        } else {
          game.inHotspot = game.hotspot.active && Math.hypot(game.lure.x - game.hotspot.x, game.lure.z - game.hotspot.z) < 1.55;
          const echoHit = getEchoAt(game.lure.x, game.lure.z);
          game.inEchoId = echoHit ? echoHit.id : null;
          if (echoHit) {
            spawnWaterSign(game.lure.x, game.lure.z, 'amber', { tint: [0.95, 0.72, 1.0], sz: 0.46, life: 1.05, alpha: 0.95 });
            Audio.playClueChime();
            showBanner(`✨ Eco do Passado: ${echoHit.icon} ${echoHit.name}! Fisgue um peixe aqui!`, 2.0);
          } else if (game.inHotspot) {
            showBanner('🫧 Cardume ativo! Chance de Troféu ampliada!', 1.4);
          }
          if (game.order && game.order.id === 'c8_vidralume' && !game.order.done) {
            const atGlintSpot = isSanctuary()
              ? (getWaterRegion(game.lure.x, game.lure.z) === 'sunken_arch')
              : (game.lure.z <= -1.2 && game.lure.x <= -1.0);
            if (atGlintSpot) {
              if (!game.campaign.c8TrackedGlint) {
                game.campaign.c8TrackedGlint = true;
                spawnWaterSign(game.lure.x, game.lure.z, 'prism', { tint: [0.68, 0.92, 1.0], sz: 0.45, life: 1.1, alpha: 0.96 });
                Audio.playClueChime();
                showBanner('✨ Reflexos prismáticos rastreados! Um Lúcio de Vidralume ronda a cachoeira!', 2.2);
                saveProgress();
              }
              if (!game.fishes.some(f => f.sp.id === 'lucio_vidralume')) {
                const luSp = SPECIES.find(s => s.id === 'lucio_vidralume');
                if (luSp) {
                  if (game.fishes.length >= MAX_ACTIVE_FISH) {
                    const rmIdx = game.fishes.findIndex(f => !f.isLegendary && f !== game.targetFish && f !== game.stalkFish);
                    if (rmIdx >= 0) game.fishes.splice(rmIdx, 1);
                  }
                  const lpt = clampToRiver(game.lure.x + (isSanctuary() ? 0.6 : -0.9), game.lure.z + 0.35);
                  const habMap = MICRO_HABITATS[isSanctuary() ? 'sanctuary' : 'canyon'];
                  game.fishes.push({
                    sp: luSp, x: lpt.x, y: luSp.y, z: lpt.z, dir: 1,
                    isLegendary: false, techOk: false, interest: 0.35, wasChasing: false,
                    disinterestTimer: 0, phase: Math.random() * 6,
                    habitat: isSanctuary() ? 'SHALLOWS' : 'OPEN',
                    roamZone: { ...(isSanctuary() ? habMap.SHALLOWS.rect : habMap.OPEN.rect) },
                    signTimer: 0.25
                  });
                }
              }
            }
          }
          game.lure.vibTimer = 0.45;
          game.state = 'FISHING';
          acquireStalkFish(true);
          updateHUD();
        }
      }
      } else if (game.state === 'FISHING') {
      if (isCanyon() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.lure.x - LEVER_POS.x, game.lure.z - LEVER_POS.z) < 1.0) {
        activateWaterfallLever();
      } else if (isSanctuary() && Math.hypot(game.lure.x - BELL_CHIME_POS.x, game.lure.z - BELL_CHIME_POS.z) < 1.55) {
        ringSunkenBell('cast');
      }
      if (game.fakeBite.cooldown > 0) game.fakeBite.cooldown = Math.max(0, game.fakeBite.cooldown - dt);
      if (game.techCombo.timer > 0) {
        game.techCombo.timer = Math.max(0, game.techCombo.timer - dt);
        if (game.techCombo.timer <= 0) game.techCombo.seq = [];
      }
      if (game.techCombo.activeTimer > 0) {
        game.techCombo.activeTimer = Math.max(0, game.techCombo.activeTimer - dt);
        if (game.techCombo.activeTimer <= 0) game.techCombo.activeTech = null;
      }
      if (game.techCombo.synergyTimer > 0) {
        game.techCombo.synergyTimer = Math.max(0, game.techCombo.synergyTimer - dt);
      }

      if (game.strikeActive && game.targetFish) {
        if (game.tech.stepTimer > 0) {
          game.tech.stepTimer = Math.max(0, game.tech.stepTimer - rawDt);
        }
        updateSincBarHUD();
        if (game.tech.stepTimer <= 0) {
          triggerFishEscape(game.targetFish, 'TIMEOUT');
        }
      } else if (game.tech.stepBuf.length > 0 && game.tech.stepTimer > 0) {
        game.tech.stepTimer = Math.max(0, game.tech.stepTimer - rawDt);
        if (game.tech.stepTimer <= 0) {
          game.tech.stepBuf = [];
          game.tech.hadMistake = true;
          game.tech.sincState = 'warn';
          game.tech.sincStateTimer = 0.55;
          game.tech.sincKeyLabel = 'TEMPO!';
          Audio.playTechBeat(game.tech.level, 'REPEAT');
        }
        updateSincBarHUD();
      }
      if (game.tech.sincStateTimer > 0) {
        game.tech.sincStateTimer = Math.max(0, game.tech.sincStateTimer - rawDt);
        if (game.tech.sincStateTimer <= 0) {
          game.tech.sincState = game.tech.stepBuf.length ? 'active' : 'idle';
          game.tech.sincKeyLabel = '';
        }
        updateSincBarHUD();
      }
      const nowTechS = performance.now() * 0.001;
      game.tech.elapsed = game.tech.lastInputAt > 0 ? Math.max(0, nowTechS - game.tech.lastInputAt) : 0;
      if (game.tech.lastInputAt > 0 && game.tech.elapsed > BOF_BAR_MAX) {
        game.tech.lastInputAt = 0;
        game.tech.elapsed = 0;
        game.tech.lastDir = null;
        if (!game.targetFish) game.techCombo.seq = [];
      }
      if (game.tech.feedbackTimer > 0) {
        game.tech.feedbackTimer = Math.max(0, game.tech.feedbackTimer - dt);
        if (game.tech.feedbackTimer <= 0) {
          game.tech.feedback = 'Técnicas: pressione W / A / S / D em sequência';
          game.tech.feedbackKind = 'idle';
        }
      }
      if (game.tech.graceTimer > 0) {
        game.tech.graceTimer = Math.max(0, game.tech.graceTimer - dt);
      } else if (game.tech.score > 0) {
        const decayFloor = game.tech.level >= 1 ? game.tech.level + 0.02 : 0;
        const decayMult = game.reeling ? 1.15 : 1.0;
        game.tech.score = Math.max(decayFloor, game.tech.score - BOF_DECAY_RATE * decayMult * dt);
        game.tech.level = Math.min(4, Math.floor(game.tech.score));
        if (game.tech.score <= 0.01) { game.tech.lastScoredStyle = null; game.tech.sameStyleCount = 0; }
      }
      if (game.tech.level >= 3) {
        game.tech.sparkTimer -= dt;
        if (game.tech.sparkTimer <= 0) {
          game.tech.sparkTimer = 0.22;
          game.particles.push({
            x: game.lure.x + (Math.random() - 0.5) * 0.26,
            y: Math.max(0.06, game.lure.y + 0.18),
            z: game.lure.z + (Math.random() - 0.5) * 0.26,
            vx: (Math.random() - 0.5) * 0.25, vy: 0.75 + Math.random() * 0.45, vz: (Math.random() - 0.5) * 0.25,
            life: 0.52, maxLife: 0.52, ember: true, star: true,
            tint: game.tech.level >= 4 ? [1.0, 0.90, 0.30] : [0.35, 0.98, 0.95]
          });
        }
      }

      const ancS = isSailingBoat() ? { x: game.boat.x, z: game.boat.z } : getLureAnchor(game.lure.x, game.lure.z);
      const lp = stepLurePhysics(dt, t, {
        reeling: game.reeling,
        strikeActive: Boolean(game.strikeActive),
        stalkActive: Boolean(game.stalkFish),
        reelMult: getReelMult(),
        anchorX: ancS.x,
        anchorZ: ancS.z,
        boatWake: isSailingBoat() ? game.boat : null
      });
      const distShore = lp.distShore;
      const hSpd = lp.hSpd;
      const lr = game.equippedLure;

      if (hSpd > 0.45) {
        game.lure.wakeTimer -= dt;
        if (game.lure.wakeTimer <= 0) {
          game.lure.wakeTimer = 0.11;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.45, tint: [0.78, 0.98, 1.0] });
          pushWaterImpulse(game.lure.x, game.lure.z, game.reeling ? 0.36 : 0.28, 1.55);
          game.particles.push({
            x: game.lure.x, y: 0.05, z: game.lure.z,
            vx: -game.lure.vx * 0.25, vy: 0.9 + Math.random() * 0.5, vz: -game.lure.vz * 0.25,
            life: 0.35, maxLife: 0.35, tint: [0.85, 0.98, 1.0]
          });
        }
      }
      if (game.reeling) {
        if (lr.id === 'bright_rapids' && Math.random() < dt * 2.2) {
          spawnWaterSign(game.lure.x + (Math.random() - 0.5) * 0.28, game.lure.z + (Math.random() - 0.5) * 0.28, 'prism', { tint: [0.55, 0.96, 1.0], sz: 0.30, life: 0.55, alpha: 0.85 });
        }
        Audio.playReelTick(Math.max(0, 1 - distShore / 10));
      } else if (lp.current && lp.current.strength > 0.22 && !game.strikeActive && Math.random() < dt * 1.4) {
        game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.42, decay: 1.1, scale: 0.52, alpha: 0.55, tint: [0.80, 0.98, 1.0] });
      }
      if (lr.id === 'bronze_bell' && game.lure.y <= -0.72) {
        game.lure.vibTimer = (game.lure.vibTimer ?? 0.6) - dt;
        if (game.lure.vibTimer <= 0) {
          game.lure.vibTimer = 2.3;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 1.05, decay: 0.62, scale: 1.15, alpha: 0.85, tint: [0.95, 0.76, 0.34] });
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.92, decay: 0.78, scale: 0.72, alpha: 0.80, tint: [0.28, 0.92, 0.98] });
          for (let bi = 0; bi < 2; bi++) {
            game.particles.push({
              x: game.lure.x + (Math.random() - 0.5) * 0.25,
              y: game.lure.y + 0.08,
              z: game.lure.z + (Math.random() - 0.5) * 0.25,
              vx: 0, vy: 0.68 + Math.random() * 0.22, vz: 0,
              life: 1.6, maxLife: 1.6, bubble: true, drop: true, ph: Math.random() * 6,
              tint: [0.95, 0.78, 0.36], ringTint: [0.35, 0.94, 1.0]
            });
          }
          Audio.playLureAction('bronze_bell', true);
        }
      } else {
        game.lure.vibTimer = 0.6;
      }
      updateDepthHUD();
      if (distShore < (isSailingBoat() ? 1.28 : 0.28)) {
        game.state = 'IDLE'; game.reeling = false;
        game.perfectCast = false; game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
        resetTechState();
        game.fishes.forEach(f => { f.interest = 0; f.wasChasing = false; f.disinterestTimer = 0; });
        Audio.playUiBlip(480); updateHUD();
      }
    } else if (game.state === 'FAKE_BITE') {
      updateDepthHUD();
      if (game.tech.lastInputAt > 0) game.tech.lastInputAt += dt;
      game.fakeBite.timer -= dt;
      if (game.fakeBite.timer <= 0) {
        game.fakeBite.cooldown = 0.25;
        game.state = 'FISHING';
        updateHUD();
      }
    } else if (game.state === 'BITE') {
      updateDepthHUD();
      if (game.tech.lastInputAt > 0) game.tech.lastInputAt += dt;
      game.fight.biteTimer -= dt;
      const bPct = Math.max(0, Math.min(100, (game.fight.biteTimer / (game.fight.biteMax || 1.5)) * 100));
      document.getElementById('biteFill').style.width = `${bPct.toFixed(0)}%`;
      document.getElementById('biteTimeTxt').innerText = `${Math.max(0, game.fight.biteTimer).toFixed(1)}s`;
      if (game.fight.biteTimer <= 0) {
        scareFish(game.fight.fish);
        Audio.playErrorBeep();
        flashVignette('#f43f5e', 0.22);
        showBanner('💨 Demorou! O peixe fugiu!', 1.25);
        game.fight.fish = null;
        game.state = 'FISHING'; updateHUD();
      }
    } else if (game.state === 'FIGHTING') {
      const f = game.fight.fish;
      const tier = TIER_CFG[f.sp.tier] || TIER_CFG.MEDIUM;
      const reelMult = getReelMult(), tensMult = getTensionMult();

      if (game.fight.hookSlowTimer > 0) game.fight.hookSlowTimer = Math.max(0, game.fight.hookSlowTimer - dt);
      if (Array.isArray(game.fight.artifactSlotCds)) {
        for (let ci = 0; ci < game.fight.artifactSlotCds.length; ci++) {
          if (game.fight.artifactSlotCds[ci] > 0) game.fight.artifactSlotCds[ci] = Math.max(0, game.fight.artifactSlotCds[ci] - dt);
        }
      }
      if (game.fight.shockLineTimer > 0) game.fight.shockLineTimer = Math.max(0, game.fight.shockLineTimer - dt);
      updateBattleArtifactHUD();
      if (game.fight.stunTimer > 0) {
        game.fight.stunTimer = Math.max(0, game.fight.stunTimer - dt);
        game.fight.fishDir = 0;
        game.fight.heavyDive = false;
        game.fight.runicShock = false;
        game.fight.armorBrace = false;
        game.fight.tension = Math.max(4, game.fight.tension - 8.5 * dt);
        if (Math.random() < dt * 9.0) {
          spawnSplashBurst(game.lure.x + (Math.random() - 0.5) * 0.35, 0.22, game.lure.z + (Math.random() - 0.5) * 0.35, 2, [0.42, 0.98, 1.0], 1.4, 'star');
        }
      }
      const isHookSlow = game.fight.hookSlowTimer > 0;
      const fdt = isHookSlow ? dt * 0.36 : dt;

      if (!padActive) {
        const kL = keys['KeyA'] || keys['ArrowLeft'];
        const kR = keys['KeyD'] || keys['ArrowRight'];
        if (kL && !kR) setKnob(-24, 0);
        else if (kR && !kL) setKnob(24, 0);
        else if (Math.abs(game.rodTilt) > 0.01) setKnob(0, 0);
      }

      if (game.fight.graceTimer > 0) game.fight.graceTimer = Math.max(0, game.fight.graceTimer - fdt);

      if (!(game.fight.stunTimer > 0) && !game.fight.heavyDive && !game.fight.runicShock && !game.fight.armorBrace) {
        game.fight.dirTimer -= fdt;
        if (game.fight.dirTimer <= 0) {
          const prevDir = game.fight.fishDir;
          if (prevDir !== 0) game.fight.swapsInRound = (game.fight.swapsInRound || 0) + 1;
          const forceSwap = prevDir !== 0 && (game.fight.swapsInRound || 0) < (game.fight.reqSwapsInRound || 1);
          const effCalm = tier.calmChance * Math.max(0.58, 1 - getRarityIndex(f.sp) * 0.10);
          if (forceSwap && Math.random() < 0.75) {
            game.fight.fishDir = -prevDir;
          } else {
            const r = Math.random();
            game.fight.fishDir = r < effCalm ? 0 : (r < effCalm + (1 - effCalm) * 0.5 ? -1 : 1);
          }
          if (game.fight.fishDir === 0) {
            game.fight.swapsInRound = 0;
            const baseCalm = f.sp.tier === 'EASY' ? 1.45 : 1.9;
            game.fight.dirTimer = baseCalm + Math.random() * 0.95 + game.fight.calmBonus;
            game.fight.calmBonus = 0;
          } else {
            game.fight.dirTimer = getDirChangeInterval(f.sp, game.fight.catchRoll, game.fight.round);
            game.fight.burstTimer = 0.55;
            game.fight.graceTimer = getReactionWindow(f.sp, game.fight.catchRoll);
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 8, [0.85, 0.98, 1.0], 2.4);
            Audio.playSplash(false);
          }
        }
      }

      if (f.sp.canFightJump && !game.fight.isJumping && !game.fight.heavyDive && !game.fight.runicShock && !game.fight.armorBrace) {
        if (game.fight.chainJumpTimer > 0) {
          game.fight.chainJumpTimer -= fdt;
          if (game.fight.chainJumpTimer <= 0) {
            game.fight.isJumping = true;
            game.fight.jumpCritUsed = false;
            game.fight.airT = 0;
            game.fight.airDur = f.sp.specialMove === 'ETHER_GLIDE' ? 1.25 : 0.92;
            game.shakeTimer = 0.15; game.shakePower = 0.10;
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: [1.0, 0.90, 0.35] });
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 10, [1.0, 0.92, 0.45], 2.9);
            Audio.playJumpExitSound();
            if (Audio.playFishSignature) Audio.playFishSignature(f.sp.id, 'jump');
          }
        } else {
          game.fight.jumpTimer -= fdt;
          if (game.fight.jumpTimer <= 0) {
            game.fight.isJumping = true;
            game.fight.jumpCritUsed = false;
            game.fight.airT = 0;
            game.fight.airDur = f.sp.specialMove === 'ETHER_GLIDE' ? 1.35 : 0.95;
            game.fight.jumpsLeft = (f.sp.specialMove === 'DOUBLE_JUMP' || f.sp.specialMove === 'ETHER_GLIDE') ? 1 : 0;
            game.fight.jumpTimer = 2.6 + Math.random() * 2.4;
            game.shakeTimer = 0.14; game.shakePower = 0.09;
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: [0.85, 0.98, 1.0] });
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 10, [0.85, 0.98, 1.0], 2.8);
            Audio.playJumpExitSound();
            if (Audio.playFishSignature) Audio.playFishSignature(f.sp.id, 'jump');
          }
        }
      }

      if (f.sp.specialMove === 'HEAVY_DIVE' && !game.fight.isJumping && !game.fight.heavyDive) {
        game.fight.diveCooldown -= fdt;
        if (game.fight.diveCooldown <= 0) {
          game.fight.heavyDive = true;
          game.fight.diveTimer = 2.3;
          game.fight.diveCooldown = 6.0 + Math.random() * 2.5;
          game.fight.fishDir = 0;
          Audio.playStoneRumble(0.6);
          if (Audio.playFishSignature) Audio.playFishSignature(f.sp.id, 'special');
        }
      } else if ((f.sp.specialMove === 'RUNIC_SHOCK' || f.sp.specialMove === 'ARMOR_BRACE') && !game.fight.isJumping && !game.fight.heavyDive && !game.fight.runicShock && !game.fight.armorBrace) {
        game.fight.specialCooldown -= fdt;
        if (game.fight.specialCooldown <= 0) {
          if (f.sp.specialMove === 'RUNIC_SHOCK') {
            game.fight.runicShock = true;
            game.fight.shockTimer = 1.6;
            game.fight.shockClean = true;
            game.fight.specialCooldown = 5.2 + Math.random() * 2.0;
            game.fight.fishDir = 0;
            flashVignette('#22d3ee', 0.28);
            if (Audio.playFishSignature) Audio.playFishSignature(f.sp.id, 'special');
          } else {
            game.fight.armorBrace = true;
            game.fight.braceTimer = 2.2;
            game.fight.braceDir = Math.random() < 0.5 ? -1 : 1;
            game.fight.burstTimer = 0.55;
            game.fight.specialCooldown = 5.4 + Math.random() * 2.0;
            game.fight.fishDir = 0;
            Audio.playStoneRumble(0.45);
            if (Audio.playFishSignature) Audio.playFishSignature(f.sp.id, 'special');
            flashVignette('#fbbf24', 0.25);
          }
        }
      }

      const rIconEl = document.getElementById('reelIcon'), rLblEl = document.getElementById('reelLabel');
      const okTilt = game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === game.fight.fishDir && Math.abs(game.rodTilt) > 0.38;
      const wrongTilt = game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === -game.fight.fishDir && Math.abs(game.rodTilt) > 0.35;
      if (wrongTilt && game.fight.graceTimer > 0) game.fight.graceTimer = 0;
      const isRelieving = okTilt && !game.reeling;
      const jumpWindow = game.fight.isJumping && !game.fight.jumpCritUsed && game.fight.airT >= 0.08 && game.fight.airT <= 0.85;
      let isStraining = false;

      if (game.fight.heavyDive) {
        game.fight.diveTimer -= fdt;
        reelBtn.className = 'reel-btn reel-btn-wait';
        rIconEl.innerText = '⚓'; rLblEl.innerText = 'SOLTE!';
        if (game.reeling) {
          isStraining = true;
          game.fight.tension += 40 * tensMult * fdt;
          game.fight.dist += 0.65 * fdt;
          Audio.playTensionWarn();
        } else {
          game.fight.tension -= 24 * fdt;
          game.fight.calmBonus = Math.min(1.8, game.fight.calmBonus + 0.65 * fdt);
        }
        game.fight.wakeTimer -= fdt;
        if (game.fight.wakeTimer <= 0) {
          game.fight.wakeTimer = 0.09;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.72, tint: [0.35, 0.95, 1.0] });
          spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 6, [0.75, 0.96, 1.0], 2.1);
        }
        if (game.fight.diveTimer <= 0) {
          game.fight.heavyDive = false;
          game.fight.fishDir = 0;
          game.fight.dirTimer = 2.4 + game.fight.calmBonus;
          game.fight.calmBonus = 0;
        }
      } else if (game.fight.runicShock) {
        game.fight.shockTimer -= fdt;
        reelBtn.className = 'reel-btn reel-btn-wait';
        rIconEl.innerText = '⚡'; rLblEl.innerText = 'SOLTE!';
        if (game.reeling) {
          isStraining = true;
          game.fight.shockClean = false;
          game.fight.tension += 42 * tensMult * fdt;
          Audio.playTensionWarn();
        } else {
          game.fight.tension -= 26 * fdt;
        }
        game.fight.wakeTimer -= fdt;
        if (game.fight.wakeTimer <= 0) {
          game.fight.wakeTimer = 0.09;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.65, tint: [0.28, 0.98, 0.95] });
          spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 5, [0.35, 0.98, 0.95], 2.2, 'star');
        }
        if (game.fight.shockTimer <= 0) {
          game.fight.runicShock = false;
          game.fight.fishDir = 0;
          game.fight.dirTimer = 2.0;
          if (game.fight.shockClean !== false) {
            game.fight.dist = Math.max(0.5, game.fight.dist - 1.8);
            Audio.playCounterSuccess();
            triggerImpactFlash('cyan', 0.30);
            flashVignette('#22d3ee', 0.28);
            if (game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= getRoundTargetDist()) {
              advanceBattleRound(f, false);
            }
          }
        }
      } else if (game.fight.armorBrace) {
        game.fight.braceTimer -= fdt;
        reelBtn.className = 'reel-btn reel-btn-wait';
        rIconEl.innerText = '🛡️'; rLblEl.innerText = 'INCLINE!';
        if (Math.sign(game.rodTilt) === game.fight.braceDir && Math.abs(game.rodTilt) > 0.3) {
          game.fight.armorBrace = false;
          game.fight.braceTimer = 0;
          game.fight.fishDir = 0;
          game.fight.dirTimer = 2.2;
          game.fight.dist = Math.max(0.5, game.fight.dist - 2.2);
          game.fight.tension = Math.max(5, game.fight.tension - 12);
          Audio.playCritStrike();
          triggerImpactFlash('gold', 0.34);
          flashVignette('#fde047', 0.30);
          spawnSplashBurst(game.lure.x, 0.12, game.lure.z, 12, [1.0, 0.90, 0.35], 2.8, 'star');
          if (RenderMod.spawnVoronoiFracture) {
            RenderMod.spawnVoronoiFracture(game, [game.lure.x, 0.25, game.lure.z], {
              count: 12, speed: 3.4, scale: 0.28, tint: [1.0, 0.88, 0.42],
            });
          }
          if (game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= getRoundTargetDist()) {
            advanceBattleRound(f, false);
          }
        } else {
          if (game.reeling) {
            isStraining = true;
            game.fight.tension += 34 * tensMult * fdt;
            game.fight.dist += 0.55 * fdt;
            Audio.playTensionWarn();
          } else {
            game.fight.tension -= 14 * fdt;
          }
          if (game.fight.braceTimer <= 0) {
            game.fight.armorBrace = false;
            game.fight.fishDir = 0;
            game.fight.dirTimer = 1.9;
          }
        }
      } else if (game.fight.fishDir === 0) {
        game.fight.lastOkTilt = false;
        const sidePullingCalm = Math.abs(game.rodTilt) > 0.36;
        reelBtn.className = jumpWindow ? 'reel-btn reel-btn-crit' : 'reel-btn reel-btn-pull';
        rIconEl.innerText = jumpWindow ? '⚡' : '🟢'; rLblEl.innerText = jumpWindow ? 'CRÍTICO!' : 'PUXAR!';
        if (sidePullingCalm) {
          isStraining = true;
          game.fight.tension += 18.5 * tensMult * fdt;
          Audio.playTensionWarn();
        }
        if (game.reeling) {
          const prevDist = game.fight.dist;
          const powerResist = Math.max(0.75, 1.0 - Math.max(0, (f.sp.power || 1.0) - 0.85) * 0.14);
          game.fight.dist -= tier.reelRate * reelMult * powerResist * fdt;
          game.fight.tension += 8.2 * tensMult * fdt;
          Audio.playReelTick(Math.max(0, 1 - game.fight.dist / 25), 'aligned');
          game.fight.wakeTimer -= fdt;
          if (game.fight.wakeTimer <= 0) {
            game.fight.wakeTimer = 0.072;
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.56, tint: [0.88, 0.99, 1.0] });
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 5, [0.92, 0.99, 1.0], 2.2, 'drop');
            pushWaterImpulse(game.lure.x, game.lure.z, 0.62, 1.4);
          }
          const rTarget = getRoundTargetDist();
          if (prevDist > 0.45 && game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= rTarget) {
            advanceBattleRound(f, true);
          }
        } else if (!sidePullingCalm) { game.fight.tension -= 24 * fdt; }
      } else {
        reelBtn.className = jumpWindow ? 'reel-btn reel-btn-crit' : 'reel-btn reel-btn-wait';
        rIconEl.innerText = jumpWindow ? '⚡' : '✋'; rLblEl.innerText = jumpWindow ? 'CRÍTICO!' : 'SOLTE!';
        if (isRelieving) {
          if (!game.fight.lastOkTilt) {
            Audio.playCounterSuccess();
            flashVignette('#22d3ee', 0.2);
          }
          game.fight.lastOkTilt = true;
          game.fight.tension -= 28 * fdt;
          game.fight.dirTimer -= 1.2 * fdt;
          game.fight.calmBonus = Math.min(1.2, game.fight.calmBonus + 0.5 * fdt);
        } else {
          game.fight.lastOkTilt = false;
          if (isHookSlow || game.fight.graceTimer > 0) {
            Audio.playDragClick(game.fight.tension);
          } else {
            isStraining = true;
            const rIdx = getRarityIndex(f.sp);
            const sizeScale = getFishSizeFactor(f.sp, game.fight.catchRoll);
            const basePen = game.reeling ? (tier.penReel * 1.45) : (tier.penIdle * 1.85);
            const raritySizeMult = (1 + rIdx * 0.24) * Math.pow(sizeScale, 0.65) * (wrongTilt ? 2.15 : 1.0);
            const dragPull = (tier.dragPull || 0.65) * (game.reeling ? 1.25 : 0.90) * Math.pow(sizeScale, 0.4);
            game.fight.tension += basePen * raritySizeMult * tensMult * fdt;
            game.fight.dist += dragPull * fdt;
            Audio.playDragClick(game.fight.tension);
            if (game.reeling || wrongTilt) Audio.playTensionWarn();
          }
        }
      }

      const pullDir = game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir;
      const activeYawF = fpMode ? fpYaw : camYaw;
      const scrRX = Math.cos(activeYawF), scrRZ = -Math.sin(activeYawF);
      let perpX = -game.fight.dirZ, perpZ = game.fight.dirX;
      if (perpX * scrRX + perpZ * scrRZ < 0) { perpX = -perpX; perpZ = -perpZ; }
      let latX = scrRX * 0.78 + perpX * 0.22;
      let latZ = scrRZ * 0.78 + perpZ * 0.22;
      const latLen = Math.hypot(latX, latZ) || 1;
      latX /= latLen; latZ /= latLen;

      game.fight.burstTimer = Math.max(0, (game.fight.burstTimer || 0) - fdt);
      if (pullDir !== 0 && !game.fight.heavyDive && !game.fight.runicShock) {
        const burstMult = game.fight.burstTimer > 0 ? 1.65 : 1.0;
        const targetVel = pullDir * (1.85 + (f.sp.speed || 1.0) * 0.45) * burstMult * (isRelieving ? 0.65 : 1.0);
        game.fight.sideVel = (game.fight.sideVel || 0) + (targetVel - (game.fight.sideVel || 0)) * Math.min(1, fdt * 11.0);
        const swimWeave = Math.sin(t * 9.0) * 0.24;
        game.fight.sideOffset = Math.max(-2.75, Math.min(2.75, game.fight.sideOffset + (game.fight.sideVel + swimWeave) * fdt));
        game.fight.wakeTimer -= fdt;
        if (game.fight.wakeTimer <= 0) {
          const isHeavyBurst = f.sp.big || f.sp.type === 'LENDÁRIO' || game.fight.burstTimer > 0;
          game.fight.wakeTimer = isHeavyBurst ? 0.06 : 0.09;
          const tailX = game.lure.x - latX * pullDir * 0.34;
          const tailZ = game.lure.z - latZ * pullDir * 0.34;
          const wakeTint = game.fight.armorBrace
            ? [1.0, 0.88, 0.32]
            : (isRelieving ? [0.45, 1.0, 0.96] : (isHeavyBurst ? [0.78, 0.98, 1.0] : [0.95, 1.0, 1.0]));
          game.extraRings.push({ x: tailX, z: tailZ, life: isHeavyBurst ? 0.74 : 0.58, scale: isHeavyBurst ? 1.12 : 0.88, tint: wakeTint });
          pushWaterImpulse(tailX, tailZ, isHeavyBurst ? 0.72 : 0.46, 1.35);
          // Directional V-wake foam droplets streaming clearly opposite to fish heading
          const sprayCnt = isHeavyBurst ? 4 : 3;
          for (let si = 0; si < sprayCnt; si++) {
            const vSign = (si % 2 === 0 ? 1 : -1);
            const vSpread = (0.38 + Math.random() * 0.45) * vSign;
            const backSpd = 1.85 + Math.random() * 1.15;
            game.particles.push({
              x: tailX + (Math.random() - 0.5) * 0.14, y: 0.08, z: tailZ + (Math.random() - 0.5) * 0.14,
              vx: -latX * pullDir * backSpd + (-latZ) * vSpread,
              vy: 1.35 + Math.random() * 0.95,
              vz: -latZ * pullDir * backSpd + latX * vSpread,
              life: 0.44, maxLife: 0.46, drop: true, tint: game.fight.armorBrace ? [1.0, 0.90, 0.45] : wakeTint
            });
          }
        }
      } else {
        game.fight.sideVel = (game.fight.sideVel || 0) * Math.max(0, 1 - fdt * 6.5);
        if (game.reeling && !game.fight.heavyDive && !game.fight.runicShock) {
          game.fight.sideOffset *= Math.max(0, 1 - 1.95 * fdt);
        } else {
          game.fight.sideOffset = Math.max(-2.75, Math.min(2.75, game.fight.sideOffset + Math.sin(t * 3.4) * 0.28 * fdt));
        }
      }

      if (game.fight.heavyDive) {
        game.fight.diveDepth = Math.min(0.92, (game.fight.diveDepth || 0) + 2.4 * fdt);
      } else {
        game.fight.diveDepth = Math.max(0, (game.fight.diveDepth || 0) - 2.6 * fdt);
      }

      if (game.fight.tension > 75) Audio.playTensionWarn();
      if (game.fight.tension >= 80) Audio.playTensionHeartbeat(game.fight.tension);
      Audio.setBattleTension(game.fight.tension / 100);
      const audioDirState = isRelieving ? 'aligned' : (wrongTilt ? 'wrong' : 'neutral');
      Audio.updateLineTensionAudio(true, game.fight.tension, isStraining || game.fight.tension > 75, isRelieving, audioDirState);

      game.fight.tension = Math.max(0, Math.min(100, game.fight.tension));
      game.fight.dist = Math.max(0, Math.min(Math.max(35, (game.fight.startDist || 12) + 8), game.fight.dist));
      const wd = game.fight.startDist > 0.01 ? game.fight.startWDist * (game.fight.dist / game.fight.startDist) : game.fight.dist;
      const ancF = isSailingBoat()
        ? { x: game.boat.x + game.fight.dirX * 0.95, z: game.boat.z + game.fight.dirZ * 0.95 }
        : getLureAnchor(game.lure.x, game.lure.z);
      const rawLureX = ancF.x + game.fight.dirX * wd + latX * game.fight.sideOffset;
      const rawLureZ = ancF.z + game.fight.dirZ * wd + latZ * game.fight.sideOffset;
      const clLure = clampToRiver(rawLureX, rawLureZ);
      game.lure.x = clLure.x;
      game.lure.z = clLure.z;

      if (game.fight.isJumping) {
        game.fight.airT += fdt / game.fight.airDur;
        if (game.fight.airT >= 1.0) {
          game.fight.isJumping = false;
          game.lure.y = -0.15;
          f.y = clampFishDepthY(game.lure.x, game.lure.z, f.sp.y - (game.fight.diveDepth || 0) * 0.65);
          if (game.fight.jumpsLeft > 0) {
            game.fight.jumpsLeft = 0;
            game.fight.chainJumpTimer = 0.32;
          }
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.95, tint: [0.9, 1.0, 1.0] });
          spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 12, [0.85, 0.98, 1.0], 2.7);
          Audio.playSplash(true);
        } else {
          const jumpY = Math.sin(game.fight.airT * Math.PI) * 1.45;
          game.lure.y = jumpY;
          f.y = jumpY;
          f.jumpT = game.fight.airT;
        }
      } else {
        game.lure.y = -0.15 + Math.sin(t * 18) * 0.05;
        f.y = clampFishDepthY(game.lure.x, game.lure.z, f.sp.y - (game.fight.diveDepth || 0) * 0.65);
      }

      f.x = game.lure.x; f.z = game.lure.z; f.dir = pullDir || f.dir || -1;

      document.getElementById('hudDistance').innerText = `${game.fight.dist.toFixed(1)}m (${game.fight.round || 1}/${game.fight.totalRounds || 1})`;
      const tf = document.getElementById('tensionFill');
      tf.style.height = `${game.fight.tension}%`;
      tf.className = isRelieving
        ? 'vmeter-fill bg-emerald'
        : (game.fight.tension > 75 || wrongTilt || (game.fight.fishDir === 0 && Math.abs(game.rodTilt) > 0.36)
          ? 'vmeter-fill bg-rose'
          : (game.fight.tension > 45 ? 'vmeter-fill bg-amber' : 'vmeter-fill bg-emerald'));
      const tCol = document.getElementById('tensionCol');
      if (tCol) {
        tCol.classList.toggle('vmeter-relieving', Boolean(isRelieving));
        tCol.classList.toggle('vmeter-wrong', Boolean(wrongTilt || (game.fight.fishDir === 0 && Math.abs(game.rodTilt) > 0.36)));
      }

      if (game.fight.dist <= 0.4) {
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        const catchData = game.fight.catchRoll || rollFishCatch(f.sp, game.perfectCast, game.inHotspot);
        game.fight.catchRoll = null;
        const wasPerfectSeq = Boolean(f.perfectSeq);
        if (wasPerfectSeq) {
          catchData.val = Math.round(catchData.val * 1.20);
          catchData.perfectSeq = true;
        }
        const wasPerfect = game.perfectCast;
        game.perfectCast = false;
        game.inHotspot = false;
        const echoIdNow = game.inEchoId || (getEchoAt(game.lure.x, game.lure.z)?.id || null);
        game.inEchoId = null;
        if (echoIdNow && !isFragmentFound(echoIdNow)) {
          const foundFrag = collectPastFragment(echoIdNow, 'fish');
          if (foundFrag) catchData.foundFragment = foundFrag;
        }
        if (isCanyon() && !game.woodBoatRepaired && game.woodPlanks < WOOD_PLANKS_NEEDED && Math.random() < 0.80) {
          if (awardWoodPlank(game.lure.x, game.lure.z, 'fish')) {
            catchData.foundWoodPlank = true;
          }
        }
        const rec = recordBestiary(catchData);
        const baseXp = f.sp.tier === 'HARD' ? 75 : (f.sp.tier === 'MEDIUM' ? 45 : 25);
        const gradeXp = catchData.grade === 'Troféu 👑' ? 35 : (catchData.grade === 'Grande ★' ? 15 : 0);
        const typeXp = f.sp.type === 'LENDÁRIO' ? 65 : (f.sp.type === 'ÚNICO' ? 28 : (f.sp.type === 'RARO' ? 12 : 0));
        let xpGain = baseXp + gradeXp + typeXp + (wasPerfect ? 10 : 0) + (rec.isNew ? 40 : 0) + (rec.isRecord ? 15 : 0);
        if (wasPerfectSeq) xpGain = Math.round(xpGain * 1.20);
        grantXp(xpGain, 'catch');
        flashVignette('#fbbf24', 0.4);
        if (catchData.grade === 'Troféu 👑' || f.sp.type === 'LENDÁRIO' || f.sp.type === 'ÚNICO' || rec.isRecord) {
          triggerImpactFlash('gold', 0.50);
        }
        spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 12, [0.85, 0.96, 1.0], 2.5, 'drop');
        if (catchData.grade !== 'Normal' || f.sp.type !== 'COMUM' || rec.isRecord) {
          spawnSplashBurst(game.lure.x, 0.14, game.lure.z, 10, f.sp.type === 'LENDÁRIO' ? [0.45, 0.98, 0.95] : [1.0, 0.90, 0.35], 2.9, 'star');
        }
        game.bucket.push(catchData);
        game.fishes = game.fishes.filter(x => x !== f);
        if (f.isLegendary) game.legendary.cooldown = 22 + Math.random() * 14;
        advanceOrderProgress(catchData);
        checkBestiaryMilestones();
        saveProgress();
        setTimeout(() => { replenishOneFish(true); replenishOneFish(true); }, 550);
        enterShowcase(f.sp, catchData, rec, xpGain);
      } else if (game.fight.tension >= 100) {
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        game.fight.catchRoll = null;
        game.perfectCast = false;
        game.inEchoId = null;
        game.shakeTimer = 0.25; game.shakePower = 0.16;
        flashVignette('#f43f5e', 0.45);
        game.state = 'IDLE'; game.reeling = false; game.camRestoreTimer = 1.2;
        game.player.missReactTimer = 0.95;
        if (Audio.playFishEscape) Audio.playFishEscape();
        Audio.playPluck(110, 0.35, 0.09);
        showBanner('💔 LINHA ARREBENTOU!', 1.5);
        updateHUD();
      }
    } else if (game.state === 'SHOWCASE') {
      Audio.updateLineTensionAudio(false, 0, false, false);
      game.showcase.elapsed = (game.showcase.elapsed || 0) + dt;
      if (keys['KeyA'] || keys['ArrowLeft']) game.showcase.inspectYaw = (game.showcase.inspectYaw || 0) - 1.9 * dt;
      if (keys['KeyD'] || keys['ArrowRight']) game.showcase.inspectYaw = (game.showcase.inspectYaw || 0) + 1.9 * dt;
      if (keys['KeyW'] || keys['ArrowUp']) game.showcase.inspectPitch = Math.max(-0.55, (game.showcase.inspectPitch || 0) - 1.3 * dt);
      if (keys['KeyS'] || keys['ArrowDown']) game.showcase.inspectPitch = Math.min(0.55, (game.showcase.inspectPitch || 0) + 1.3 * dt);
      const cdNow = game.showcase.catchData;
      const spNow = (cdNow && cdNow.sp) || game.showcase.sp;
      const recNow = game.showcase.rec;
      const fmNow = spNow && meshes.fishModels && (meshes.fishModels[spNow.id] || meshes.fishModels._default);
      const scCfg = (fmNow && fmNow.showcaseCfg) || { style: 'FRANTIC', burstPeriod: 1.9, particles: { tint: [0.78, 0.94, 1.0], count: 4 } };
      game.showcase.thrashCooldown = (game.showcase.thrashCooldown !== undefined ? game.showcase.thrashCooldown : 0.7) - dt;
      if (game.showcase.thrashCooldown <= 0 && spNow) {
        const bp = scCfg.burstPeriod || 1.9;
        game.showcase.thrashCooldown = bp * (0.82 + Math.random() * 0.36);
        game.showcase.thrashTimer = 0.55;
        const pCfg = scCfg.particles || { tint: [0.78, 0.94, 1.0], count: 4 };
        const pCnt = pCfg.count || 4;
        const pTint = pCfg.tint || [0.78, 0.94, 1.0];
        for (let pi = 0; pi < pCnt; pi++) {
          game.particles.push({
            x: game.player.x + (Math.random() - 0.5) * 0.85,
            y: game.player.y + 0.75 + Math.random() * 0.55,
            z: game.player.z + (Math.random() - 0.5) * 0.85,
            vx: (Math.random() - 0.5) * 1.45,
            vy: 1.15 + Math.random() * 1.25,
            vz: (Math.random() - 0.5) * 1.45,
            life: 0.48, maxLife: 0.48,
            star: Boolean(pCfg.star),
            tint: pTint
          });
        }
        if (Audio.playFishThrash && game.showcase.elapsed > 0.65) {
          Audio.playFishThrash(spNow.id);
        }
      }
      if (game.showcase.thrashTimer > 0) game.showcase.thrashTimer = Math.max(0, game.showcase.thrashTimer - dt);
      if (cdNow && spNow) {
        const isHigh = cdNow.grade === 'Troféu 👑' || spNow.type === 'LENDÁRIO' || (recNow && recNow.isRecord);
        const isMid = cdNow.grade === 'Grande ★' || spNow.type === 'ÚNICO' || spNow.type === 'RARO';
        if (isHigh || isMid) {
          game.showcaseSparkTimer -= dt;
          if (game.showcaseSparkTimer <= 0) {
            game.showcaseSparkTimer = isHigh ? 0.10 : (spNow.type === 'ÚNICO' ? 0.18 : 0.30);
            const sTint = spNow.type === 'LENDÁRIO'
              ? [0.42, 0.98, 0.96]
              : (spNow.type === 'RARO' && !isHigh ? [0.42, 0.88, 1.0] : [1.0, 0.88, 0.32]);
            game.particles.push({
              x: game.player.x + (Math.random() - 0.5) * 1.15,
              y: game.player.y + 0.55 + Math.random() * 0.75,
              z: game.player.z + (Math.random() - 0.5) * 1.15,
              vx: (Math.random() - 0.5) * 0.45, vy: 1.15 + Math.random() * 0.55, vz: (Math.random() - 0.5) * 0.45,
              life: 0.62, maxLife: 0.62, ember: true, star: true, tint: sTint
            });
          }
        }
      }
    } else {
      Audio.updateLineTensionAudio(false, 0, false, false);
    }

    // Update feedback vignette overlay
    const vig = document.getElementById('feedbackVignette');
    if (game.state === 'FIGHTING' && game.fight.tension > 72) {
      const pulse = 0.25 + ((game.fight.tension - 72) / 28) * 0.45 * (0.65 + 0.35 * Math.sin(t * 14));
      vig.style.boxShadow = `inset 0 0 54px rgba(244, 63, 94, ${pulse.toFixed(2)})`;
    } else if (game.vignetteFlash.timer > 0 && game.vignetteFlash.color) {
      const op = Math.min(0.65, game.vignetteFlash.timer * 1.6);
      vig.style.boxShadow = `inset 0 0 46px ${game.vignetteFlash.color}${Math.round(op * 255).toString(16).padStart(2, '0')}`;
    } else {
      vig.style.boxShadow = 'none';
    }

    // Waterfall Golem Awakening Event Sequence (5 Fases: Acionamento -> Energia -> Despertar -> Revelação -> Ativo)
    const ge = game.golemEvent;
    if (ge.phase === 'DORMANT') {
      ge.runeGlow = 0.14 + 0.04 * Math.sin(t * 1.8);
      ge.corePulse = 0.12 + 0.04 * Math.sin(t * 2.1);
      ge.eyeGlow = 0.06;
      ge.boltTimer = Math.max(0, (ge.boltTimer || 0) - dt);
    } else if (ge.phase === 'LEVER_PULL') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 0.95);
      const s = p * p * (3 - 2 * p);
      ge.leverAngle = -0.58 + s * 1.16;
      ge.gearAngle = (ge.gearAngle || 0) + dt * (3.2 + Math.sin(p * Math.PI) * 5.4);
      ge.runeGlow = 0.16 + s * 0.22;
      game.shakeTimer = 0.08;
      game.shakePower = 0.036;
      if (Audio.playMechanismGears) Audio.playMechanismGears(0.45 + 0.35 * p);
      if (ge.t >= 0.95) {
        ge.phase = 'ENERGY';
        ge.t = 0;
        ge.energySeq = 1;
        ge.energyProgress = 0;
        ge.boltTimer = 0.28;
        ge.waterTimer = 0.35;
        if (Audio.playAncientEnergyPulse) Audio.playAncientEnergyPulse(1);
        pushWaterImpulse(GOLEM_POS.x, GOLEM_POS.z + 0.35, 0.28, 1.08);
        showBanner('⚡ Runas ancestrais despertam pelos dutos de pedra...', 2.1);
      }
    } else if (ge.phase === 'ENERGY') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 2.2);
      const prevSeq = ge.energySeq || 1;
      const nextSeq = Math.min(4, Math.floor(p * 3.99) + 1);
      ge.energySeq = nextSeq;
      ge.energyProgress = p;
      ge.gearAngle = (ge.gearAngle || 0) + dt * (1.8 * (1 - p * 0.72));
      ge.runeGlow = 0.28 + p * 0.34;
      ge.boltTimer = Math.max(0, (ge.boltTimer || 0) - dt);
      if (nextSeq > prevSeq) {
        ge.boltTimer = 0.32;
        if (Audio.playAncientEnergyPulse) Audio.playAncientEnergyPulse(nextSeq);
        pushWaterImpulse(GOLEM_POS.x + (Math.random() - 0.5) * 0.65, GOLEM_POS.z + 0.4, 0.26 + nextSeq * 0.07, 1.16);
        if (RenderMod.emitGpuParticleBurst && gpuParticleProg) {
          const frac = nextSeq / 4;
          RenderMod.emitGpuParticleBurst(gl, {
            x: LEVER_POS.x + (GOLEM_POS.x - LEVER_POS.x) * frac,
            y: 0.42 + frac * 0.3,
            z: LEVER_POS.z + (GOLEM_POS.z - LEVER_POS.z) * frac,
            vy: 1.15,
            spread: 0.9,
            count: 10,
            life: 0.62,
            size: 0.24,
            time: t,
            color: [0.35, 0.98, 1.0],
          });
        }
      }
      ge.waterTimer = (ge.waterTimer || 0) - dt;
      if (ge.waterTimer <= 0) {
        ge.waterTimer = 0.42;
        pushWaterImpulse(GOLEM_POS.x, GOLEM_POS.z + 0.25, 0.22, 1.1);
      }
      if (ge.t >= 2.2) {
        ge.phase = 'OPENING';
        ge.t = 0;
        ge.dustTimer = 0;
        ge.energySeq = 4;
        ge.energyProgress = 1;
        showBanner('⛰️ O chão próximo à cachoeira está se abrindo...', 2.2);
      }
    } else if (ge.phase === 'OPENING') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 2.4);
      const s = p * p * (3 - 2 * p);
      ge.doorOpen = s;
      ge.runeGlow = 0.55 + p * 0.18;
      ge.gearAngle = (ge.gearAngle || 0) + dt * 2.4;
      game.shakeTimer = 0.1; game.shakePower = 0.068;
      Audio.playStoneRumble(0.75);
      if (Audio.playMechanismGears) Audio.playMechanismGears(0.65);
      ge.dustTimer -= dt;
      if (ge.dustTimer <= 0) {
        ge.dustTimer = 0.12;
        spawnSplashBurst(GOLEM_POS.x + (Math.random() - 0.5) * 2.4, 0.15, GOLEM_POS.z + (Math.random() - 0.5) * 1.5, 5, [0.76, 0.64, 0.50], 1.75);
        if (RenderMod.emitGpuParticleBurst && gpuParticleProg) {
          RenderMod.emitGpuParticleBurst(gl, {
            x: LEVER_POS.x + (Math.random() - 0.5) * 1.2,
            y: 0.45,
            z: LEVER_POS.z + (Math.random() - 0.5) * 1.2,
            vy: 0.9,
            spread: 1.1,
            count: 6,
            life: 0.85,
            size: 0.34,
            time: t,
            color: [0.78, 0.68, 0.54],
          });
        }
      }
      if (ge.t >= 2.4) {
        ge.phase = 'RISING';
        ge.t = 0;
        ge.dustTimer = 0;
        ge.waterTimer = 0;
        pushWaterImpulse(GOLEM_POS.x, GOLEM_POS.z, 0.95, 1.35);
        if (Audio.playGolemWaterSurge) Audio.playGolemWaterSurge(0.88);
        showBanner('✨ Algo colossal desperta das profundezas...', 2.4);
      }
    } else if (ge.phase === 'RISING') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 3.6);
      const s = p * p * (3 - 2 * p);
      ge.riseT = s;
      ge.runeGlow = 0.66 + s * 0.24;
      ge.corePulse = 0.35 + s * 0.45;
      ge.headLift = Math.min(0.25, s * 0.25);
      game.shakeTimer = 0.1; game.shakePower = 0.09;
      Audio.playStoneRumble(0.92);
      ge.waterTimer = (ge.waterTimer || 0) - dt;
      if (ge.waterTimer <= 0) {
        ge.waterTimer = 0.48;
        pushWaterImpulse(GOLEM_POS.x, GOLEM_POS.z, 0.62 + 0.32 * (1 - p), 1.32);
        if (Audio.playGolemWaterSurge) Audio.playGolemWaterSurge(0.55 + 0.35 * (1 - p));
      }
      ge.dustTimer -= dt;
      if (ge.dustTimer <= 0) {
        ge.dustTimer = 0.11;
        spawnSplashBurst(GOLEM_POS.x + (Math.random() - 0.5) * 2.5, 0.16, GOLEM_POS.z + (Math.random() - 0.5) * 1.7, 5, [0.74, 0.92, 0.96], 2.1);
        spawnSplashBurst(GOLEM_POS.x + (Math.random() - 0.5) * 1.6, 0.65 + s * 1.85, GOLEM_POS.z + (Math.random() - 0.5) * 0.9, 4, [0.70, 0.94, 0.99], 0.95, 'drop');
        if (RenderMod.emitGpuParticleBurst && gpuParticleProg) {
          RenderMod.emitGpuParticleBurst(gl, {
            x: LEVER_POS.x + (Math.random() - 0.5) * 1.4,
            y: 0.5,
            z: LEVER_POS.z + (Math.random() - 0.5) * 1.4,
            vy: 0.95,
            spread: 1.25,
            count: 6,
            life: 0.85,
            size: 0.36,
            time: t,
            color: [0.78, 0.68, 0.56],
          });
        }
      }
      if (ge.t >= 3.6) {
        ge.phase = 'REVEAL';
        ge.riseT = 1.0;
        ge.t = 0;
        ge.dustTimer = 0;
        ge._revealBolt = true;
        ge.boltTimer = 0.44;
        Audio.playGolemAwaken();
        triggerImpactFlash('cyan', 0.48);
        flashVignette('#22d3ee', 0.42);
        pushWaterImpulse(GOLEM_POS.x, GOLEM_POS.z, 1.12, 1.45);
        spawnSplashBurst(GOLEM_POS.x, 0.22, GOLEM_POS.z, 18, [0.35, 0.98, 0.96], 3.2);
        showBanner('✨ O Guardião Ancestral ergue-se das ruínas!', 1.9);
      }
    } else if (ge.phase === 'REVEAL') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 2.2);
      const s = p * p * (3 - 2 * p);
      ge.headLift = 0.25 + 0.75 * s;
      ge.eyeGlow = Math.min(1.0, Math.max(0.08, (p - 0.16) / 0.52));
      ge.corePulse = 0.75 + 0.32 * Math.sin(t * 7.5);
      ge.poseT = s;
      ge.runeGlow = 0.84 + 0.18 * Math.sin(t * 5.2);
      ge.boltTimer = Math.max(0, (ge.boltTimer || 0) - dt);
      ge.dustTimer -= dt;
      if (ge.dustTimer <= 0) {
        ge.dustTimer = 0.16;
        spawnSplashBurst(GOLEM_POS.x + (Math.random() - 0.5) * 2.1, 1.45 + Math.random() * 0.95, GOLEM_POS.z + (Math.random() - 0.5) * 1.0, 3, [0.68, 0.92, 0.98], 1.1, 'drop');
      }
      if (ge.t >= 2.2) {
        ge.phase = 'AWAKENED';
        ge.t = 0;
        ge.headLift = 1.0;
        ge.eyeGlow = 1.0;
        ge.poseT = 1.0;
        ge.corePulse = 0.92;
        ge.boltTimer = 0;
        game.legendary.cooldown = Math.min(game.legendary.cooldown, 3.5);
        showBanner('⛰️ O GOLEM DESPERTOU! O Poço da Cachoeira vibra...', 2.8);
        saveProgress();
        game.camRestoreTimer = 1.6;
      }
    } else if (ge.phase === 'AWAKENED') {
      ge.headLift = 1.0;
      ge.poseT = 1.0;
      ge.eyeGlow = 0.92 + 0.14 * Math.sin(t * 2.6);
      ge.runeGlow = 0.80 + 0.18 * Math.sin(t * 2.2);
      ge.corePulse = 0.84 + 0.22 * Math.sin(t * 2.8);
      ge.boltTimer = 0;
    }
    updateBellEvent(dt);

    if (game.waterfallRejectTimer > 0) {
      game.waterfallRejectTimer = Math.max(0, game.waterfallRejectTimer - rawDt);
    }
    if (game.waterfallAscent && game.waterfallAscent.active) {
      const wa = game.waterfallAscent;
      const dur = wa.dur || 2.65;
      wa.t += rawDt;
      const u = Math.max(0, Math.min(1, wa.t / dur));
      const app = Math.min(1, u / 0.36);
      const appEase = app * app * (3 - 2 * app);
      const run = Math.max(0, (u - 0.36) / 0.64);
      const climb = Math.max(0, (u - 0.48) / 0.52);
      const climbEase = climb * climb * (3 - 2 * climb);

      // Shortest-angle alignment to -Z (yaw = 0) handles frontal & lateral approaches cleanly
      const angDiff = ((-wa.startYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (u <= 0.36) {
        game.boat.x = wa.startX + (WATERFALL_POS.x - wa.startX) * appEase;
        game.boat.z = wa.startZ + ((WATERFALL_POS.z + 1.55) - wa.startZ) * appEase;
        game.boat.yaw = wa.startYaw + angDiff * appEase;
        game.boat.y = 0.08;
      } else {
        game.boat.x = WATERFALL_POS.x;
        game.boat.z = WATERFALL_POS.z + 1.55 - Math.pow(run, 0.85) * 2.10;
        game.boat.yaw = 0;
        game.boat.y = 0.08 + climbEase * 7.04;
      }
      game.boat.physPitch = -0.10 * appEase - Math.sin(climb * Math.PI * 0.68) * 0.72;
      game.boat.physRoll = 0;

      const simSpd = u < 0.36 ? (1.8 + 4.8 * appEase) : (6.6 + 4.2 * Math.sin(run * Math.PI * 0.65));
      game.boat.speed = simSpd;
      game.boat.vx = -Math.sin(game.boat.yaw) * simSpd;
      game.boat.vz = -Math.cos(game.boat.yaw) * simSpd;
      wa.phase = u < 0.16 ? 'APPROACH' : (u < 0.48 ? 'BOOST' : 'CLIMB');
      wa.phaseSpeed = simSpd;

      game.player.x = game.boat.x;
      game.player.y = game.boat.y + 0.16;
      game.player.z = game.boat.z;

      if (u >= 0.14 && !wa.turboStarted) {
        wa.turboStarted = true;
        if (Audio.playTurbineRev) Audio.playTurbineRev(1.0);
        if (Audio.playBoatAccelBurst) Audio.playBoatAccelBurst(1.0, 0);
        triggerImpactFlash('cyan', 0.24);
        flashVignette('#22d3ee', 0.26);
        pushWaterImpulse(game.boat.x, game.boat.z + 0.65, 0.92, 1.35);
      }

      if (boatManager) {
        boatManager.updateGameplaySystems(_boatCtx(), rawDt, t, {
          x: game.boat.x,
          y: game.boat.y,
          z: game.boat.z,
          vx: game.boat.vx,
          vz: game.boat.vz,
          speed: simSpd,
          maxSpeed: 10.5,
          throttle: Math.min(1, 0.48 + 0.52 * (u / 0.45)),
          yaw: game.boat.yaw,
          yawRate: 0,
          pitch: game.boat.physPitch,
          roll: 0,
          bob: 0,
          anchored: false,
          sailing: true,
          inCanyonShore: false,
          camPos: [camTarget[0], camTarget[1], camTarget[2]],
          camYaw
        }, false);
      }

      // Proportional water surges & hull-hugging droplets
      wa.surgeTimer = (wa.surgeTimer || 0) - rawDt;
      if (wa.surgeTimer <= 0) {
        wa.surgeTimer = 0.36;
        if (Audio.playGolemWaterSurge) Audio.playGolemWaterSurge(0.50 + Math.min(0.45, simSpd / 12.0));
        if (climb < 0.35) pushWaterImpulse(game.boat.x, game.boat.z + 0.9, 0.72, 1.32);
      }
      const jetDropCnt = simSpd > 6.5 ? 3 : 2;
      spawnSplashBurst(game.boat.x - 0.58, game.boat.y + 0.14, game.boat.z + 0.95, jetDropCnt, [0.32, 0.98, 1.0], 2.2 + simSpd * 0.12, 'drop');
      spawnSplashBurst(game.boat.x + 0.58, game.boat.y + 0.14, game.boat.z + 0.95, jetDropCnt, [0.92, 0.99, 1.0], 2.3 + simSpd * 0.12, 'drop');
      if (u > 0.32) {
        spawnSplashBurst(game.boat.x - 0.72, game.boat.y + 0.22, game.boat.z + 0.25, 1, [0.85, 0.97, 1.0], 1.6, 'drop');
        spawnSplashBurst(game.boat.x + 0.72, game.boat.y + 0.22, game.boat.z + 0.25, 1, [0.85, 0.97, 1.0], 1.6, 'drop');
      }

      // Cliff-safe camera framing from the lake side looking up the cascade
      camTarget = [game.boat.x, Math.max(1.25, game.boat.y + 1.05), Math.max(WATERFALL_POS.z + 0.8, game.boat.z - 0.15)];
      camYaw = lerpAngle(camYaw, 0.0, Math.min(1, rawDt * 2.8));
      camPitch = Math.max(0.32, camPitch + (0.36 - camPitch) * Math.min(1, rawDt * 2.5));
      camDist = Math.max(8.8, camDist * (1 - rawDt * 1.4) + 9.6 * rawDt * 1.4);

      if (!wa.triggered && u >= 0.82) {
        wa.triggered = true;
        travelToBiome('celestial_grotto', false);
      }
      if (wa.t >= dur) {
        wa.active = false;
        wa.phase = 'IDLE';
        game.boat.physPitch = 0;
      }
    }
    if (game.biomeTravel.active) {
      game.biomeTravel.t += rawDt;
      if (game.biomeTravel.phase === 'OUT' && game.biomeTravel.t >= 0.34) {
        const tgt = game.biomeTravel.target;
        applyBiomeSwitch(tgt);
        game.biomeTravel.phase = 'IN';
        game.biomeTravel.t = 0;
        if (titleFadeEl) titleFadeEl.classList.remove('active');
      } else if (game.biomeTravel.phase === 'IN' && game.biomeTravel.t >= 0.34) {
        game.biomeTravel = { active: false, target: null, phase: 'IDLE', t: 0 };
      }
    }

    // Dynamic Camera Zoom / Exploration Tracking (Title Screen, 3rd Person & 1st Person Auto-Track)
    if (game.titleScreen) {
      game.titleTimer += rawDt;
      if (game.titleFadePhase === 'IDLE' && game.titleTimer >= 7.5) {
        game.titleTimer = 0;
        switchTitleScene();
      } else if (game.titleFadePhase === 'OUT') {
        game.titleFadeT += rawDt;
        if (game.titleFadeT >= 0.52) {
          setTimePhase(game.titleTargetNight ? 'NIGHT' : 'DAWN', true);
          game.titleTimer = 0;
          game.titleFadePhase = 'IN';
          game.titleFadeT = 0;
          applyTitleCamSnap(game.isNight);
          syncTitleUI();
          if (titleFadeEl) titleFadeEl.classList.remove('active');
        }
      } else if (game.titleFadePhase === 'IN') {
        game.titleFadeT += rawDt;
        if (game.titleFadeT >= 0.52) game.titleFadePhase = 'IDLE';
      }
      if (isSanctuary()) {
        camYaw = 0.45 + Math.sin(t * 0.14) * 0.22;
        camPitch = 0.38 + Math.cos(t * 0.11) * 0.03;
        camDist = 16.5 + Math.sin(t * 0.12) * 0.6;
        camTarget = [-3.5, 1.35, -3.5];
      } else if (game.isNight) {
        camYaw = -0.58 + Math.sin(t * 0.16) * 0.18;
        camPitch = 0.36 + Math.cos(t * 0.11) * 0.035;
        camDist = 13.2 + Math.sin(t * 0.12) * 0.5;
        camTarget = [-3.0, 1.15, -2.1];
      } else {
        camYaw = 0.50 + Math.sin(t * 0.16) * 0.16;
        camPitch = 0.34 + Math.sin(t * 0.11) * 0.035;
        camDist = 13.8 + Math.cos(t * 0.12) * 0.5;
        camTarget = [-1.4, 1.05, -0.4];
      }
    } else {
      // Advance Estaleiro do Ark / Barco Turbina animation, sparks & exhaust jets
      const sf = game.shipyardFocus;
      const boatStNow = getInstalledBoatStage();
      if (sf.popTimer > 0) sf.popTimer = Math.max(0, sf.popTimer - dt);
      if (sf.revTimer > 0) sf.revTimer = Math.max(0, sf.revTimer - dt);
      if (sf.active) {
        sf.timer -= dt;
        if (sf.timer <= 0) {
          sf.active = false;
          sf.timer = 0;
          game.camRestoreTimer = 1.1;
        }
      }
      if (isCanyon() && boatStNow >= 7) {
        const rpm = sf.revTimer > 0 ? 22.0 : (boatStNow >= 10 ? 11.5 : 3.2);
        sf.rotorAngle = (sf.rotorAngle + dt * rpm) % (Math.PI * 2);
      }
      if (isCanyon() && (sf.revTimer > 0 || sf.popTimer > 0 || boatStNow >= 10)) {
        sf.sparkTimer = (sf.sparkTimer || 0) - dt;
        const interval = sf.revTimer > 0 ? 0.055 : (sf.popTimer > 0 ? 0.08 : 0.16);
        if (sf.sparkTimer <= 0) {
          sf.sparkTimer = interval;
          const syC = Math.cos(SHIPYARD_YAW), syS = Math.sin(SHIPYARD_YAW);
          if (sf.revTimer > 0 || boatStNow >= 10) {
            [-0.88, 0.88].forEach(lx => {
              const lz = 1.02;
              const wx = SHIPYARD_POS.x + lx * syC + lz * syS;
              const wz = SHIPYARD_POS.z - lx * syS + lz * syC;
              const jetSpd = sf.revTimer > 0 ? 2.4 : 1.15;
              game.particles.push({
                x: wx + (Math.random() - 0.5) * 0.08,
                y: SHIPYARD_POS.y + 0.64 + (Math.random() - 0.5) * 0.08,
                z: wz + (Math.random() - 0.5) * 0.08,
                vx: syS * jetSpd + (Math.random() - 0.5) * 0.25,
                vy: 0.25 + Math.random() * 0.35,
                vz: syC * jetSpd + (Math.random() - 0.5) * 0.25,
                life: 0.48, maxLife: 0.48, ember: true, star: sf.revTimer > 0,
                tint: sf.revTimer > 0 ? [0.42, 0.96, 1.0] : [0.78, 0.95, 1.0]
              });
            });
          }
          if (sf.popTimer > 0) {
            game.particles.push({
              x: SHIPYARD_POS.x + (Math.random() - 0.5) * 1.1,
              y: SHIPYARD_POS.y + 0.72 + Math.random() * 0.45,
              z: SHIPYARD_POS.z + (Math.random() - 0.5) * 1.1,
              vx: (Math.random() - 0.5) * 1.1, vy: 1.4 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 1.1,
              life: 0.52, maxLife: 0.52, ember: true, star: true, tint: [1.0, 0.86, 0.32]
            });
          }
        }
      }
      if (!dragging) {
      const k = 1 - Math.exp(-3.4 * dt);
      if (fpMode) {
        const eyeX = game.player.x, eyeY = game.player.y + 1.38, eyeZ = game.player.z;
        if (sf.active && isCanyon()) {
          const dx = SHIPYARD_POS.x - eyeX, dy = (SHIPYARD_POS.y + 0.72) - eyeY, dz = SHIPYARD_POS.z - eyeZ;
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k);
          fpPitch += (Math.atan2(dy, Math.hypot(dx, dz) || 1) - fpPitch) * k;
        } else if (game.bellEvent.phase === 'TOLLING') {
          const dx = BELL_TOWER_POS.x - eyeX, dy = 2.6 - eyeY, dz = BELL_TOWER_POS.z - eyeZ;
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k);
          fpPitch += (Math.atan2(dy, Math.hypot(dx, dz) || 1) - fpPitch) * k;
        } else if (ge.phase === 'LEVER_PULL' || ge.phase === 'ENERGY' || ge.phase === 'OPENING' || ge.phase === 'RISING' || ge.phase === 'REVEAL') {
          const aimX = ge.phase === 'LEVER_PULL' ? LEVER_POS.x : GOLEM_POS.x;
          const aimY = ge.phase === 'LEVER_PULL' ? 1.15 : (ge.phase === 'REVEAL' ? 2.25 : (1.25 + ge.riseT * 1.15));
          const aimZ = ge.phase === 'LEVER_PULL' ? LEVER_POS.z : GOLEM_POS.z;
          const dx = aimX - eyeX, dy = aimY - eyeY, dz = aimZ - eyeZ;
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k);
          fpPitch += (Math.atan2(dy, Math.hypot(dx, dz) || 1) - fpPitch) * k;
        } else if (game.state === 'FIGHTING') {
          const dx = game.lure.x - eyeX, dy = Math.max(0.0, game.lure.y) - eyeY, dz = game.lure.z - eyeZ;
          const targetPitch = Math.max(-0.75, Math.min(0.45, Math.atan2(dy, Math.hypot(dx, dz) || 1)));
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k * 0.85);
          fpPitch += (targetPitch - fpPitch) * (k * 0.85);
        }
      } else if (isOctopusArena()) {
        camTarget[0] += (0.0 - camTarget[0]) * k;
        camTarget[1] += (1.75 - camTarget[1]) * k;
        camTarget[2] += (0.35 - camTarget[2]) * k;
        camYaw = lerpAngle(camYaw, 0.0, k);
        camPitch += (0.34 - camPitch) * k;
        camDist += (14.6 - camDist) * k;
      } else if (sf.active && isCanyon()) {
        camTarget[0] += ((SHIPYARD_POS.x + 0.25) - camTarget[0]) * k;
        camTarget[1] += ((SHIPYARD_POS.y + 0.72) - camTarget[1]) * k;
        camTarget[2] += ((SHIPYARD_POS.z + 0.05) - camTarget[2]) * k;
        camDist += ((sf.isFinal ? 5.6 : 5.1) - camDist) * k;
        camPitch += (0.34 - camPitch) * k;
        camYaw = lerpAngle(camYaw, 0.42, k);
      } else if (game.bellEvent.phase === 'TOLLING') {
        camTarget[0] += ((BELL_TOWER_POS.x + 1.2) - camTarget[0]) * k;
        camTarget[1] += (2.35 - camTarget[1]) * k;
        camTarget[2] += ((BELL_TOWER_POS.z + 1.6) - camTarget[2]) * k;
        camDist += (12.2 - camDist) * k;
        camPitch += (0.26 - camPitch) * k;
        camYaw = lerpAngle(camYaw, 0.42, k);
      } else if (ge.phase === 'LEVER_PULL' || ge.phase === 'ENERGY' || ge.phase === 'OPENING' || ge.phase === 'RISING' || ge.phase === 'REVEAL') {
        const tgtX = ge.phase === 'LEVER_PULL' ? (LEVER_POS.x - 0.85) : (ge.phase === 'REVEAL' ? (GOLEM_POS.x + 0.35) : (GOLEM_POS.x + 0.85));
        const tgtY = ge.phase === 'LEVER_PULL' ? 1.05 : (ge.phase === 'REVEAL' ? 2.15 : (1.15 + ge.riseT * 1.15));
        const tgtZ = ge.phase === 'LEVER_PULL' ? (LEVER_POS.z - 0.55) : (ge.phase === 'REVEAL' ? (GOLEM_POS.z + 0.45) : (GOLEM_POS.z + 0.6));
        const tgtDist = ge.phase === 'LEVER_PULL' ? 9.4 : (ge.phase === 'REVEAL' ? 9.0 : 10.8);
        const tgtPitch = ge.phase === 'REVEAL' ? 0.22 : 0.30;
        const tgtYaw = ge.phase === 'LEVER_PULL' ? 0.42 : (ge.phase === 'REVEAL' ? 0.22 : 0.30);
        camTarget[0] += (tgtX - camTarget[0]) * k;
        camTarget[1] += (tgtY - camTarget[1]) * k;
        camTarget[2] += (tgtZ - camTarget[2]) * k;
        camDist += (tgtDist - camDist) * k;
        camPitch += (tgtPitch - camPitch) * k;
        camYaw = lerpAngle(camYaw, tgtYaw, k);
      } else if (game.state === 'FIGHTING') {
        const isLegFight = !!(game.fight.fish && game.fight.fish.sp.type === 'LENDÁRIO');
        const sep = Math.hypot(game.player.x - game.lure.x, game.player.z - game.lure.z);
        const wLure = sep > 8.0 ? 0.50 : 0.47;
        const wHero = 1.0 - wLure;
        const dtX = game.player.x * wHero + game.lure.x * wLure;
        const dtZ = game.player.z * wHero + game.lure.z * wLure;
        const zoomDrama = Math.max(0, (game.fight.tension - 55) / 45) * 0.22 + (game.fight.isJumping ? 0.14 : 0);
        const baseDist = isLegFight
          ? Math.max(3.8, Math.min(19.0, 2.75 + sep * 0.88))
          : Math.max(3.8, Math.min(18.5, 2.85 + sep * 0.86));
        const desiredDist = Math.max(3.6, baseDist - zoomDrama * Math.max(0.25, 1.0 - Math.max(0, sep - 8) * 0.06));
        const targetY = game.player.y + (isLegFight ? 0.24 : 0.30);
        const targetPitch = (isLegFight ? 0.42 : 0.45) + Math.min(0.11, Math.max(0, sep - 8) * 0.007);
        const camK = isLegFight ? Math.min(1, k * 1.25) : Math.min(1, k * 1.15);
        camTarget[0] += (dtX - camTarget[0]) * camK;
        camTarget[1] += (targetY - camTarget[1]) * camK;
        camTarget[2] += (dtZ - camTarget[2]) * camK;
        camDist += (desiredDist - camDist) * camK;
        camPitch += (targetPitch - camPitch) * camK;
      } else if (game.state === 'SHOWCASE') {
        const cdCam = game.showcase.catchData;
        const spCam = game.showcase.sp;
        const cmCam = (cdCam && cdCam.cm) || (spCam && (spCam.avgCm || spCam.baseCm)) || 30;
        const pTier = game.showcase.poseTier || getShowcasePoseTier(spCam, cmCam);
        const tYaw = game.showcase.camYaw !== undefined ? game.showcase.camYaw : 0.44;
        const srX = Math.cos(tYaw), srZ = -Math.sin(tYaw);
        let shiftR = 0.38, tY = game.player.y + 0.96, tDist = 3.15, tPitch = 0.14;
        if (pTier === 'MEDIUM') {
          shiftR = 0.44;
          tY = game.player.y + 0.88;
          tDist = 3.70 + Math.min(0.65, Math.max(0, cmCam - 35) * 0.008);
          tPitch = 0.15;
        } else if (pTier === 'GIANT') {
          shiftR = 0.34;
          tY = game.player.y + 1.12 + Math.min(0.45, Math.max(0, cmCam - 100) * 0.0022);
          tDist = 4.95 + Math.min(1.35, Math.max(0, cmCam - 100) * 0.0055);
          tPitch = 0.14;
        }
        camTarget[0] += ((game.player.x + srX * shiftR) - camTarget[0]) * k;
        camTarget[1] += (tY - camTarget[1]) * k;
        camTarget[2] += ((game.player.z + srZ * shiftR) - camTarget[2]) * k;
        camDist += (tDist - camDist) * k;
        camPitch += (tPitch - camPitch) * k;
        camYaw = lerpAngle(camYaw, tYaw, k);
      } else if (!game.rodEquipped) {
        const sailNow = isSailingBoat();
        const velX = sailNow ? (game.boat.vx || 0) : (game.player.vx || 0);
        const velZ = sailNow ? (game.boat.vz || 0) : (game.player.vz || 0);
        const leadScale = sailNow ? 0.34 : 0.24;
        const txP = (sailNow ? game.boat.x : game.player.x) + velX * leadScale;
        const tzP = (sailNow ? game.boat.z : game.player.z) + velZ * leadScale;
        const walkBobC = (!sailNow && game.player.moving) ? Math.sin(game.player.walkPhase * 2.0) * 0.045 * Math.min(1, (game.player.speed || 0) / 3.65) : 0;
        camTarget[0] += (txP - camTarget[0]) * k;
        camTarget[1] += ((game.player.y + 0.85 + walkBobC) - camTarget[1]) * k;
        camTarget[2] += (tzP - camTarget[2]) * k;
        const tgtD = sailNow ? Math.max(8.2, Math.min(12.5, camDist)) : Math.max(7.2, Math.min(10.5, camDist));
        camDist += (tgtD - camDist) * k * 0.3;
      } else if (game.camRestoreTimer > 0 && game.savedCam) {
        game.camRestoreTimer = Math.max(0, game.camRestoreTimer - dt);
        camTarget[0] += (game.savedCam.target[0] - camTarget[0]) * k;
        camTarget[1] += (game.savedCam.target[1] - camTarget[1]) * k;
        camTarget[2] += (game.savedCam.target[2] - camTarget[2]) * k;
        camDist += (game.savedCam.dist - camDist) * k;
        camPitch += (game.savedCam.pitch - camPitch) * k;
        camYaw += (game.savedCam.yaw - camYaw) * k;
      } else if (game.rodEquipped && (game.state === 'IDLE' || game.state === 'CHARGING' || game.state === 'CASTING' || game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE')) {
        // Keep 3rd-person fishing camera elevated enough so pier props and hero never block the bobber or fish
        if (camPitch < 0.50) {
          camPitch += (0.54 - camPitch) * k * 0.65;
        }
      }
      }
    }

    let desiredFov = 50.0;
    if (game.state === 'FIGHTING') {
      const sepFov = Math.hypot(game.player.x - game.lure.x, game.player.z - game.lure.z);
      const baseFov = 43.0 + Math.min(11.0, Math.max(0, sepFov - 7.5) * 0.65);
      desiredFov = (game.fight.isJumping || game.fight.tension > 70) ? Math.max(40.5, baseFov - 2.0) : baseFov;
    } else if (game.state === 'SHOWCASE') {
      const sTier = game.showcase.poseTier || 'SMALL';
      desiredFov = sTier === 'GIANT' ? 44.5 : (sTier === 'MEDIUM' ? 43.0 : 42.0);
    } else if (game.state === 'CHARGING') {
      desiredFov = 50.0 - Math.min(1, game.castPower || 0) * 3.0;
    } else if (!game.rodEquipped) {
      const moveSpd = isSailingBoat() ? (game.boat.speed || 0) : (game.player.speed || 0);
      desiredFov = 50.0 + Math.min(4.2, moveSpd * 0.80);
    }
    camFov += (desiredFov - camFov) * Math.min(1, rawDt * 4.5);

    const phaseNow = getTimePhase();
    const isRain = game.weather.type === 'RAIN';
    const biomeKey = isSanctuary() ? 'sanctuary' : 'canyon';
    const pTarget = LIGHT_PRESETS[biomeKey][phaseNow] || LIGHT_PRESETS[biomeKey].DAY;
    const fogTarget = isRain ? pTarget.fogRain : pTarget.fog;
    if (!game.lightCur || game.lightCur.biome !== biomeKey || game.lightSnap) {
      game.lightCur = {
        biome: biomeKey,
        fog: [...fogTarget],
        sunDir: [...pTarget.sunDir],
        sun: [...pTarget.sun],
        amb: [...pTarget.amb],
        lantern: [...pTarget.lantern],
        sunX: pTarget.sunX,
        sunY: pTarget.sunY,
        sunTint: [...pTarget.sunTint],
        cloudTint: [...pTarget.cloudTint],
        waterTint: [...pTarget.waterTint],
        distTint: [...pTarget.distTint],
        glintTint: [...pTarget.glintTint],
        shaftTint: [...pTarget.shaftTint],
        shaftAlpha: pTarget.shaftAlpha,
        lanternScale: pTarget.lanternScale,
        nightK: pTarget.nightK
      };
      game.lightSnap = false;
    } else {
      const lk = Math.min(1, rawDt * 2.4);
      const lerp3 = (cur, tgt) => {
        cur[0] += (tgt[0] - cur[0]) * lk;
        cur[1] += (tgt[1] - cur[1]) * lk;
        cur[2] += (tgt[2] - cur[2]) * lk;
      };
      const lc0 = game.lightCur;
      lerp3(lc0.fog, fogTarget);
      lerp3(lc0.sunDir, pTarget.sunDir);
      lerp3(lc0.sun, pTarget.sun);
      lerp3(lc0.amb, pTarget.amb);
      lerp3(lc0.lantern, pTarget.lantern);
      lerp3(lc0.sunTint, pTarget.sunTint);
      lerp3(lc0.cloudTint, pTarget.cloudTint);
      lerp3(lc0.waterTint, pTarget.waterTint);
      lerp3(lc0.distTint, pTarget.distTint);
      lerp3(lc0.glintTint, pTarget.glintTint);
      lerp3(lc0.shaftTint, pTarget.shaftTint);
      lc0.sunX += (pTarget.sunX - lc0.sunX) * lk;
      lc0.sunY += (pTarget.sunY - lc0.sunY) * lk;
      lc0.shaftAlpha += (pTarget.shaftAlpha - lc0.shaftAlpha) * lk;
      lc0.lanternScale += (pTarget.lanternScale - lc0.lanternScale) * lk;
      lc0.nightK += (pTarget.nightK - lc0.nightK) * lk;
    }
    const lc = game.lightCur;
    const sunSweep = Math.sin(t * 0.065);
    const sunSweepYaw = sunSweep * 0.32;
    const sYawC = Math.cos(sunSweepYaw), sYawS = Math.sin(sunSweepYaw);
    const baseSD = lc.sunDir || [0.5, 0.75, 0.35];
    const lsx = baseSD[0] * sYawC - baseSD[2] * sYawS;
    const lsz = baseSD[0] * sYawS + baseSD[2] * sYawC;
    const lsy = Math.max(0.22, baseSD[1] + Math.cos(t * 0.065) * 0.055);
    const lsLen = Math.hypot(lsx, lsy, lsz) || 1;
    const liveSunDir = [lsx / lsLen, lsy / lsLen, lsz / lsLen];
    const liveSunX = lc.sunX + sunSweep * 0.18;
    const liveSunY = Math.max(0.08, lc.sunY + Math.cos(t * 0.065) * 0.035);
    const trem = game.react.lanternTremor || 0;
    const flicker = (0.86 + 0.14 * (Math.sin(t * 13) * 0.6 + Math.sin(t * 29) * 0.4)) * (1.0 - trem * 0.22 * Math.abs(Math.sin(t * 31)));
    const bCtxRender = _boatCtx();
    const _gerstnerFnLight = window.WildApp.PhysicsMods && window.WildApp.PhysicsMods.sampleGerstnerWave;
    const gBoatLight = _gerstnerFnLight
      ? _gerstnerFnLight(game.boat.x || 0, game.boat.z || 0, t, game.wind.strength || 0.4, game.gfxMode === 'PS1_CLASSIC')
      : { dx: 0, dy: 0, dz: 0 };
    const boatBobLight = Math.sin(t * 2.1) * 0.018 + gBoatLight.dy * 0.72;
    const activeBoatLight = boatManager
      ? boatManager.getLightWorldPos(bCtxRender, game.boat.x, game.boat.y, game.boat.z, game.boat.yaw, game.boat.physBob !== undefined ? game.boat.physBob : boatBobLight)
      : { x: game.boat.x, y: 0.72, z: game.boat.z - 1.16, color: [1.0, 0.74, 0.28], radius: 6.5 };
    const dockedBoatLight = boatManager
      ? boatManager.getLightWorldPos(bCtxRender, BOAT_POS.x, BOAT_POS.y, BOAT_POS.z, 0.06, boatBobLight)
      : { x: BOAT_POS.x + 0.11, y: 0.74, z: BOAT_POS.z - 1.17, color: [1.0, 0.74, 0.28], radius: 5.8 };
    const boatLanternWx = activeBoatLight.x;
    const boatLanternWy = activeBoatLight.y;
    const boatLanternWz = activeBoatLight.z;
    const boatLanternCol = activeBoatLight.color;
    const realismLevel = game.gfxMode === 'PS1_CLASSIC' ? 0.58 : 1.0;
    if (loc.uRealismLevel) gl.uniform1f(loc.uRealismLevel, realismLevel);

    const extraPosArr = game._extraLightPosBuf || (game._extraLightPosBuf = new Float32Array(18));
    const extraColArr = game._extraLightColBuf || (game._extraLightColBuf = new Float32Array(24));
    const uploadExtraLights = (cands, refX, refZ) => {
      extraPosArr.fill(0);
      extraColArr.fill(0);
      if (!loc.uExtraLightPos || !loc.uExtraLightColor) return;
      cands.sort((a, b) => {
        const da = (a.x - refX) * (a.x - refX) + (a.z - refZ) * (a.z - refZ) - (a.prio || 0);
        const db = (b.x - refX) * (b.x - refX) + (b.z - refZ) * (b.z - refZ) - (b.prio || 0);
        return da - db;
      });
      const nL = Math.min(6, cands.length);
      for (let i = 0; i < nL; i++) {
        const l = cands[i];
        extraPosArr[i * 3] = l.x; extraPosArr[i * 3 + 1] = l.y; extraPosArr[i * 3 + 2] = l.z;
        extraColArr[i * 4] = l.r; extraColArr[i * 4 + 1] = l.g; extraColArr[i * 4 + 2] = l.b; extraColArr[i * 4 + 3] = l.rad;
      }
      gl.uniform3fv(loc.uExtraLightPos, extraPosArr);
      gl.uniform4fv(loc.uExtraLightColor, extraColArr);
    };

    const refFocusX = isSailingBoat() ? game.boat.x : game.player.x;
    const refFocusZ = isSailingBoat() ? game.boat.z : game.player.z;
    const proxFactor = (lx, lz, maxR = 5.0) => Math.max(0, 1.0 - Math.hypot(refFocusX - lx, refFocusZ - lz) / maxR);

    const inGrotto = isCelestialGrotto();
    const gFog = [0.055, 0.088, 0.175];
    const wLight = {};
    if (inGrotto) {
      gl.clearColor(gFog[0], gFog[1], gFog[2], 1);
      gl.uniform3f(loc.uFogColor, gFog[0], gFog[1], gFog[2]);
      gl.uniform3f(loc.uSunDir, 0.12, 0.94, 0.32);
      gl.uniform3f(loc.uSunColor, 0.42, 0.72, 0.94);
      gl.uniform3f(loc.uAmbientColor, 0.48, 0.58, 0.80);
      if (loc.uSkyBounceColor) gl.uniform3f(loc.uSkyBounceColor, 0.32, 0.58, 0.84);
      if (loc.uGroundBounceColor) gl.uniform3f(loc.uGroundBounceColor, 0.16, 0.24, 0.36);
      gl.uniform3f(loc.uLanternColor, 1.0, 0.82, 0.46);
      gl.uniform3f(loc.uLanternPos, boatLanternWx, 0.76, boatLanternWz);
      const facInt = (game.grottoFactoryPowered ? 1.45 : 0.62) * flicker;
      gl.uniform3f(loc.uCampfirePos, 9.2, 2.4, -7.2);
      const gFireCol = game.grottoFactoryPowered ? [0.35 * facInt, 0.98 * facInt, 1.0 * facInt] : [0.98 * facInt, 0.66 * facInt, 0.28 * facInt];
      gl.uniform3f(loc.uCampfireColor, gFireCol[0], gFireCol[1], gFireCol[2]);
      wLight.fog = gFog; wLight.sunDir = [0.12, 0.94, 0.32]; wLight.sun = [0.42, 0.72, 0.94];
      wLight.amb = [0.48, 0.58, 0.80]; wLight.sky = [0.32, 0.58, 0.84]; wLight.gnd = [0.16, 0.24, 0.36];
      wLight.lanPos = [boatLanternWx, 0.76, boatLanternWz]; wLight.lanCol = [1.0, 0.82, 0.46];
      wLight.firePos = [9.2, 2.4, -7.2]; wLight.fireCol = gFireCol;
      const gCands = [
        { x: GROTTO_WHIRLPOOL_POS.x, y: 0.45, z: GROTTO_WHIRLPOOL_POS.z, r: 0.26, g: 0.78, b: 0.95, rad: 8.5, prio: 8 },
        { x: -11.5, y: 1.8, z: -7.5, r: 0.28, g: 0.84, b: 1.0, rad: 9.0, prio: 6 },
        { x: 6.2, y: 4.8, z: -5.2, r: game.grottoFactoryPowered ? 0.95 : 0.35, g: game.grottoFactoryPowered ? 0.85 : 0.30, b: game.grottoFactoryPowered ? 0.48 : 0.22, rad: 8.5, prio: 5 },
        { x: 12.8, y: 4.8, z: -5.2, r: game.grottoFactoryPowered ? 0.32 : 0.30, g: game.grottoFactoryPowered ? 0.95 : 0.32, b: game.grottoFactoryPowered ? 1.0 : 0.40, rad: 8.5, prio: 5 }
      ];
      GROTTO_CRYSTAL_SPOTS.forEach((gs, gi) => {
        const pK = proxFactor(gs[0], gs[2], 5.5);
        const cp = (0.78 + 0.22 * Math.sin(t * 2.4 + gi * 1.7)) * (1.0 + pK * 0.48);
        gCands.push({ x: gs[0], y: (gs[1] || 0.2) + 0.9, z: gs[2], r: 0.32 * cp, g: 0.82 * cp, b: 1.0 * cp, rad: 7.5 + pK * 1.8, prio: 4 + pK * 8 });
      });
      uploadExtraLights(gCands, refFocusX, refFocusZ);
      gl.uniform1f(loc.uFogStart, 18.0); gl.uniform1f(loc.uFogEnd, 62.0);
    } else {
      gl.clearColor(lc.fog[0], lc.fog[1], lc.fog[2], 1);
      gl.uniform3f(loc.uFogColor, lc.fog[0], lc.fog[1], lc.fog[2]);
      gl.uniform3f(loc.uSunDir, liveSunDir[0], liveSunDir[1], liveSunDir[2]);
      gl.uniform3f(loc.uSunColor, lc.sun[0], lc.sun[1], lc.sun[2]);
      gl.uniform3f(loc.uAmbientColor, lc.amb[0], lc.amb[1], lc.amb[2]);
      const isSancB = isSanctuary();
      const skyB = phaseNow === 'NIGHT'
        ? [0.16, 0.26, 0.48]
        : (phaseNow === 'DUSK' ? [0.78, 0.44, 0.38] : (phaseNow === 'DAWN' ? [0.72, 0.56, 0.72] : (isSancB ? [0.44, 0.64, 0.82] : [0.56, 0.74, 0.94])));
      const gndB = phaseNow === 'NIGHT'
        ? [0.08, 0.11, 0.18]
        : (phaseNow === 'DUSK' ? [0.54, 0.28, 0.16] : (phaseNow === 'DAWN' ? [0.44, 0.32, 0.34] : (isSancB ? [0.22, 0.32, 0.38] : [0.56, 0.40, 0.26])));
      const rainDim = isRain ? 0.74 : 1.0;
      const skyOut = [skyB[0] * rainDim, skyB[1] * rainDim, skyB[2] * rainDim];
      const gndOut = [gndB[0] * rainDim, gndB[1] * rainDim, gndB[2] * rainDim];
      if (loc.uSkyBounceColor && loc.uGroundBounceColor) {
        gl.uniform3f(loc.uSkyBounceColor, skyOut[0], skyOut[1], skyOut[2]);
        gl.uniform3f(loc.uGroundBounceColor, gndOut[0], gndOut[1], gndOut[2]);
      }
      gl.uniform3f(loc.uLanternColor, lc.lantern[0], lc.lantern[1], lc.lantern[2]);
      wLight.fog = lc.fog; wLight.sunDir = liveSunDir; wLight.sun = lc.sun; wLight.amb = lc.amb;
      wLight.sky = skyOut; wLight.gnd = gndOut; wLight.lanCol = lc.lantern;
      const lanBoost = 0.22 + lc.lanternScale * 0.92;
      const etherBoost = game.weather.type === 'ETHER_RAIN' ? 1.35 : 0.85;
      if (isSanctuary()) {
        gl.uniform3f(loc.uLanternPos, boatLanternWx, 0.72, boatLanternWz);
        const dockProx = proxFactor(11.66, 9.60, 3.6);
        const dockInt = lc.lanternScale * flicker * (1.0 + dockProx * 0.28);
        const dockSway = (dockProx + trem) * 0.14;
        const sFirePos = [11.66 + Math.sin(t * 7.2) * dockSway, 1.78, 9.60 + Math.cos(t * 6.4) * dockSway];
        const sFireCol = [1.0 * dockInt, 0.74 * dockInt, 0.26 * dockInt];
        gl.uniform3f(loc.uCampfirePos, sFirePos[0], sFirePos[1], sFirePos[2]);
        gl.uniform3f(loc.uCampfireColor, sFireCol[0], sFireCol[1], sFireCol[2]);
        wLight.lanPos = [boatLanternWx, 0.72, boatLanternWz];
        wLight.firePos = sFirePos; wLight.fireCol = sFireCol;
        const sfProx = proxFactor(SANCTUARY_CAMPFIRE_POS.x, SANCTUARY_CAMPFIRE_POS.z, 3.5);
        const bellProx = proxFactor(BELL_CHIME_POS.x, BELL_CHIME_POS.z, 5.2);
        const towerProx = proxFactor(BELL_TOWER_POS.x, BELL_TOWER_POS.z, 6.2);
        const sCands = [
          { x: 3.45, y: 2.55, z: -0.82, r: 0.95 * lanBoost * flicker, g: 0.72 * lanBoost * flicker, b: 0.28 * lanBoost * flicker, rad: 8.0, prio: 10 },
          { x: SANCTUARY_CAMPFIRE_POS.x, y: SANCTUARY_CAMPFIRE_POS.y + 0.55, z: SANCTUARY_CAMPFIRE_POS.z, r: 0.95 * flicker * (0.45 + lc.lanternScale * 0.55) * (1 + sfProx * 0.35), g: 0.48 * flicker * (0.45 + lc.lanternScale * 0.55) * (1 + sfProx * 0.32), b: 0.14 * flicker, rad: 7.5 + sfProx * 1.4, prio: 10 },
          { x: BELL_CHIME_POS.x, y: 1.35, z: BELL_CHIME_POS.z, r: 0.28 * etherBoost * (1 + bellProx * 0.5), g: 0.82 * etherBoost * (1 + bellProx * 0.5), b: 0.92 * etherBoost * (1 + bellProx * 0.5), rad: 7.0 + bellProx * 1.6, prio: 6 + bellProx * 6 },
          { x: BELL_TOWER_POS.x, y: 2.1, z: BELL_TOWER_POS.z, r: 0.34 * etherBoost * (1 + towerProx * 0.45), g: 0.62 * etherBoost * (1 + towerProx * 0.45), b: 0.95 * etherBoost * (1 + towerProx * 0.45), rad: 8.5 + towerProx * 1.8, prio: 5 },
          { x: 11.4, y: 0.65, z: 13.8, r: 0.78 * lanBoost, g: 0.62 * lanBoost, b: 0.22 * lanBoost, rad: 5.5, prio: 2 },
          { x: -16.5, y: 1.2, z: -6.0, r: 0.32 * etherBoost, g: 0.78 * etherBoost, b: 1.0 * etherBoost, rad: 7.0, prio: 2 }
        ];
        uploadExtraLights(sCands, refFocusX, refFocusZ);
      } else {
        const pierProx = proxFactor(0.65, -2.35, 3.2);
        const pierSway = (pierProx + trem) * 0.14;
        const cLanPos = [0.65 + Math.sin(t * 7.5) * pierSway, 1.45, -2.35 + Math.cos(t * 6.8) * pierSway];
        gl.uniform3f(loc.uLanternPos, cLanPos[0], cLanPos[1], cLanPos[2]);
        const fireProx = proxFactor(CAMPFIRE_POS.x, CAMPFIRE_POS.z, 3.5);
        const fireInt = (0.50 + lc.lanternScale * 0.65) * flicker * (1.0 + fireProx * 0.34);
        const cFirePos = [CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.45, CAMPFIRE_POS.z];
        const cFireCol = [1.0 * fireInt, 0.52 * fireInt, 0.16 * fireInt];
        gl.uniform3f(loc.uCampfirePos, cFirePos[0], cFirePos[1], cFirePos[2]);
        gl.uniform3f(loc.uCampfireColor, cFireCol[0], cFireCol[1], cFireCol[2]);
        wLight.lanPos = cLanPos; wLight.firePos = cFirePos; wLight.fireCol = cFireCol;
        const cCands = [];
        for (let li = 0; li < PATH_LANTERNS.length; li++) {
          const lx = PATH_LANTERNS[li][0], lz = PATH_LANTERNS[li][1];
          const pLan = proxFactor(lx, lz, 2.8);
          const sway = (pLan + trem * 0.6) * 0.15;
          const lMul = lanBoost * flicker * (1.0 + pLan * 0.30);
          cCands.push({ x: lx + Math.sin(t * 7.8 + li) * sway, y: 2.15, z: lz + Math.cos(t * 6.9 + li) * sway, r: 0.92 * lMul, g: 0.64 * lMul, b: 0.24 * lMul, rad: 6.4 + pLan * 1.2, prio: 4 + pLan * 8 });
        }
        for (let oi = 0; oi < CAMP_EXTRA_LANTERNS.length; oi++) {
          const row = CAMP_EXTRA_LANTERNS[oi];
          const ox = row[0], oy = row[1], oz = row[2], rad0 = row[3], basePrio = row[4];
          const pO = proxFactor(ox, oz, 3.0);
          const lMul = lanBoost * flicker * (0.85 + pO * 0.35);
          cCands.push({ x: ox, y: oy, z: oz, r: 0.94 * lMul, g: 0.66 * lMul, b: 0.26 * lMul, rad: rad0 + pO * 0.8, prio: basePrio + pO * 7 });
        }
        if (game.canyonBoatMode) {
          cCands.push({
            x: boatLanternWx, y: boatLanternWy, z: boatLanternWz,
            r: boatLanternCol[0] * lanBoost * flicker,
            g: boatLanternCol[1] * lanBoost * flicker,
            b: boatLanternCol[2] * lanBoost * flicker,
            rad: activeBoatLight.radius, prio: 14
          });
        } else if (game.woodBoatRepaired) {
          cCands.push({
            x: dockedBoatLight.x, y: dockedBoatLight.y, z: dockedBoatLight.z,
            r: dockedBoatLight.color[0] * 0.75 * lanBoost * flicker,
            g: dockedBoatLight.color[1] * 0.75 * lanBoost * flicker,
            b: dockedBoatLight.color[2] * 0.75 * lanBoost * flicker,
            rad: dockedBoatLight.radius * 0.88, prio: 3
          });
        }
        if (game.houseLv <= 0) {
          cCands.push({ x: 13.20, y: 2.08, z: 3.20, r: 0.92 * lanBoost, g: 0.62 * lanBoost, b: 0.22 * lanBoost, rad: 4.8, prio: 3 });
        } else {
          const isH2 = game.houseLv >= 2;
          cCands.push({ x: 15.82, y: 2.84, z: 3.82, r: (isH2 ? 0.55 : 0.95) * lanBoost, g: (isH2 ? 0.82 : 0.68) * lanBoost, b: (isH2 ? 0.95 : 0.28) * lanBoost, rad: 6.8, prio: 5 });
        }
        if (game.upgrades.reelLv >= 1 || game.upgrades.lineLv >= 1 || game.storyStep >= 1) {
          cCands.push({ x: 10.8, y: 1.9, z: -4.1, r: 0.28 * etherBoost, g: 0.82 * etherBoost, b: 0.88 * etherBoost, rad: 5.8, prio: 4 });
        }
        const arkProx = proxFactor(ROBOT_POS.x, ROBOT_POS.z, 3.6);
        cCands.push({ x: ROBOT_POS.x, y: ROBOT_POS.y + 0.55, z: ROBOT_POS.z, r: 0.20 * etherBoost * (1 + arkProx * 0.28), g: 0.68 * etherBoost * (1 + arkProx * 0.28), b: 0.80 * etherBoost * (1 + arkProx * 0.28), rad: 4.0, prio: 2 + arkProx * 4 });
        const abyssProx = proxFactor(-13.6, 0.4, 5.2);
        cCands.push({ x: -13.6, y: 1.5, z: 0.4, r: 0.30 * etherBoost * (1 + abyssProx * 0.48), g: 0.80 * etherBoost * (1 + abyssProx * 0.48), b: 1.0 * etherBoost * (1 + abyssProx * 0.48), rad: 7.5 + abyssProx * 1.8, prio: 3 + abyssProx * 8 });
        if (game.woodBoatRepaired) {
          const spProx = proxFactor(CANYON_SOUTH_PASSAGE.x, CANYON_SOUTH_PASSAGE.z, 7.5);
          cCands.push({ x: CANYON_SOUTH_PASSAGE.x, y: 0.85, z: CANYON_SOUTH_PASSAGE.z, r: 0.26 * lanBoost * (1 + spProx * 0.45), g: 0.88 * lanBoost * (1 + spProx * 0.45), b: 1.0 * lanBoost * (1 + spProx * 0.45), rad: 6.2 + spProx * 1.4, prio: 2 + spProx * 6 });
        }
        {
          const wfProx = proxFactor(WATERFALL_POS.x, WATERFALL_POS.z + 1.8, 8.5);
          const wfReadyL = canActiveBoatClimbWaterfall();
          const wfClL = Boolean(game.waterfallAscent && game.waterfallAscent.active);
          const wfRejL = (game.waterfallRejectTimer || 0) > 0;
          const wfMul = wfClL ? 1.35 : (wfRejL ? 1.15 : (0.55 + 0.55 * wfProx) * lanBoost);
          cCands.push({
            x: WATERFALL_POS.x,
            y: wfClL ? Math.max(1.2, game.boat.y + 0.6) : 1.45,
            z: WATERFALL_POS.z + 1.25,
            r: (wfRejL || !wfReadyL ? 0.92 : 0.24) * wfMul,
            g: (wfRejL || !wfReadyL ? 0.48 : 0.90) * wfMul,
            b: (wfRejL || !wfReadyL ? 0.16 : 1.02) * wfMul,
            rad: wfClL ? 8.8 : (6.0 + wfProx * 1.6),
            prio: wfClL ? 12 : (2 + wfProx * 6)
          });
        }
        if (game.golemEvent && game.golemEvent.phase !== 'DORMANT') {
          const geL = game.golemEvent;
          const eProg = geL.phase === 'ENERGY' ? (geL.energyProgress || 0) : 1.0;
          const lx = LEVER_POS.x + (GOLEM_POS.x - LEVER_POS.x) * eProg;
          const lz = LEVER_POS.z + (GOLEM_POS.z - LEVER_POS.z) * eProg;
          const ly = geL.phase === 'AWAKENED' || geL.phase === 'REVEAL' ? 2.1 : (0.9 + (geL.riseT || 0) * 1.1);
          const lInt = (geL.phase === 'AWAKENED' ? 0.55 : 1.15) * (0.65 + 0.55 * (geL.runeGlow || 0.5));
          cCands.push({ x: lx, y: ly, z: lz, r: 0.24 * lInt, g: 0.92 * lInt, b: 1.0 * lInt, rad: 8.5, prio: 9 });
        }
        uploadExtraLights(cCands, refFocusX, refFocusZ);
      }
      gl.uniform1f(loc.uFogStart, isRain ? 13.0 : 22.0); gl.uniform1f(loc.uFogEnd, isRain ? 44.0 : 82.0);
    }
    const isPs1 = game.gfxMode === 'PS1_CLASSIC';
    const snapVal = isPs1 ? 2.0 : 0.0;
    const ditherVal = isPs1 ? 1.0 : 0.0;
    gl.uniform1f(loc.uPs1Snap, snapVal); gl.uniform1f(loc.uDither, ditherVal);
    if (loc.uWatercolor) gl.uniform1f(loc.uWatercolor, isPs1 ? 0.0 : 1.0);
    gl.uniform1f(loc.uTime, t);
    if (loc.uWindParams) gl.uniform3f(loc.uWindParams, game.wind.strength, game.wind.dirX, game.wind.dirZ);
    if (loc.uWindGust) gl.uniform1f(loc.uWindGust, game.wind.gust);
    const playerPushVec = (!game.inHouse && !isSailingBoat() && !game.titleScreen)
      ? [game.player.x, game.player.y, game.player.z, game.player.moving ? 1.0 : 0.62]
      : [0.0, 0.0, 0.0, 0.0];
    if (loc.uPlayerPush) {
      gl.uniform4f(loc.uPlayerPush, playerPushVec[0], playerPushVec[1], playerPushVec[2], playerPushVec[3]);
    }
    if (loc.uTreeImpulse) {
      gl.uniform4f(loc.uTreeImpulse, game.react.treeShakeX, 0.0, game.react.treeShakeZ, game.react.treeShakeAmp);
    }

    const postPipe = (RenderMod.ensurePostPipeline && shadowProg && compositeProg)
      ? RenderMod.ensurePostPipeline(gl, canvas.width, canvas.height)
      : null;
    if (loc.uShadowStrength) gl.uniform1f(loc.uShadowStrength, 0.0);
    if (loc.uClipY) gl.uniform1f(loc.uClipY, -999.0);
    if (postPipe) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, postPipe.sceneFbo.fbo);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

    if (game.inHouse && meshes.hiFloor) {
      if (loc.uWindParams) gl.uniform3f(loc.uWindParams, 0.0, 1.0, 0.0);
      if (loc.uWindGust) gl.uniform1f(loc.uWindGust, 0.0);
      if (loc.uPlayerPush) gl.uniform4f(loc.uPlayerPush, 0.0, 0.0, 0.0, 0.0);
      if (loc.uTreeImpulse) gl.uniform4f(loc.uTreeImpulse, 0.0, 0.0, 0.0, 0.0);
      const houseLv = Math.max(1, Math.floor(game.houseLv || 1));
      const isLv2 = houseLv >= 2;
      const phaseH = getTimePhase();
      const wxH = (game.weather && game.weather.type) ? game.weather.type : 'CLEAR';
      const isColdH = phaseH === 'NIGHT' || phaseH === 'DUSK' || phaseH === 'DAWN' || wxH === 'RAIN' || wxH === 'ETHER_RAIN';
      const isNightH = phaseH === 'NIGHT';
      const isDawnH = phaseH === 'DAWN';
      const isDuskH = phaseH === 'DUSK';
      const winColor = wxH === 'ETHER_RAIN'
        ? [0.42, 0.94, 1.0]
        : (isNightH ? [0.24, 0.36, 0.68] : (isDawnH ? [1.0, 0.72, 0.44] : (isDuskH ? [0.98, 0.56, 0.34] : [0.76, 0.92, 1.0])));
      const bgCol = isNightH ? [0.06, 0.08, 0.14] : [0.10, 0.08, 0.07];
      gl.clearColor(bgCol[0], bgCol[1], bgCol[2], 1);
      gl.uniform3f(loc.uFogColor, bgCol[0], bgCol[1], bgCol[2]);
      gl.uniform1f(loc.uFogStart, 14.0);
      gl.uniform1f(loc.uFogEnd, 34.0);
      gl.uniform3f(loc.uSunDir, 0.25, 0.85, 0.45);
      if (loc.uSkyBounceColor) gl.uniform3f(loc.uSkyBounceColor, winColor[0] * 0.45, winColor[1] * 0.45, winColor[2] * 0.45);
      if (loc.uGroundBounceColor) gl.uniform3f(loc.uGroundBounceColor, isLv2 ? 0.18 : 0.26, isLv2 ? 0.24 : 0.20, isLv2 ? 0.30 : 0.15);
      if (isLv2) {
        gl.uniform3f(loc.uSunColor, 0.62, 0.86, 0.98);
        gl.uniform3f(loc.uAmbientColor, isNightH ? 0.44 : 0.60, isNightH ? 0.54 : 0.68, isNightH ? 0.68 : 0.76);
        gl.uniform3f(loc.uLanternPos, 0.0, 2.30, -0.35);
        gl.uniform3f(loc.uLanternColor, 0.38 * flicker, 0.95 * flicker, 1.0 * flicker);
      } else {
        gl.uniform3f(loc.uSunColor, winColor[0] * 0.9, winColor[1] * 0.88, winColor[2] * 0.84);
        gl.uniform3f(loc.uAmbientColor, isNightH ? 0.34 : 0.56, isNightH ? 0.32 : 0.52, isNightH ? 0.40 : 0.48);
        gl.uniform3f(loc.uLanternPos, -1.02, 1.05, -1.32);
        gl.uniform3f(loc.uLanternColor, 1.0 * flicker, 0.78 * flicker, 0.44 * flicker);
      }
      const heatPow = (isColdH || isLv2) ? (1.05 * flicker) : (0.42 * flicker);
      gl.uniform3f(loc.uCampfirePos, 2.38, 0.70, -1.78);
      if (isLv2) gl.uniform3f(loc.uCampfireColor, 0.25 * heatPow, 0.92 * heatPow, 1.0 * heatPow);
      else gl.uniform3f(loc.uCampfireColor, 1.0 * heatPow, 0.48 * heatPow, 0.14 * heatPow);
      uploadExtraLights([
        { x: -1.75, y: 2.02, z: -2.85, r: winColor[0] * 0.75, g: winColor[1] * 0.75, b: winColor[2] * 0.75, rad: 5.5, prio: 5 }
      ], 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const cpH = getCameraPose(t, 0, 0);
      const projH = M.persp(50, canvas.width / canvas.height, 0.15, 80);
      const viewH = M.look([cpH.ex, cpH.ey, cpH.ez], [cpH.tx, cpH.ty, cpH.tz], [0, 1, 0]);
      gl.uniformMatrix4fv(loc.uProj, false, projH);
      gl.uniformMatrix4fv(loc.uView, false, viewH);
      if (loc.uPlanetCurve) gl.uniform1f(loc.uPlanetCurve, 0.0);
      if (loc.uCamPos) gl.uniform3f(loc.uCamPos, cpH.ex, cpH.ey, cpH.ez);
      const idH = M.id();

      // Core room shell & timber beams
      drawMesh(meshes.hiFloor, tex.wood, idH, 1, 0, 0, [0, 0], [0.95, 0.80, 0.64]);
      drawMesh(meshes.hiRug, tex.tent, idH, 1, 0, 0, [0, 0], isLv2 ? [0.34, 0.56, 0.72] : [0.64, 0.36, 0.24]);
      drawMesh(meshes.hiWalls, tex.stone, idH, 1, 0, 0, [0, 0], isLv2 ? [0.76, 0.82, 0.88] : [0.96, 0.82, 0.66]);
      drawMesh(meshes.hiBeams, tex.wood, idH, 1, 0, 0, [0, 0], [0.74, 0.56, 0.42]);

      // Window & dynamic sky glass
      drawMesh(meshes.hiWinFrame, tex.wood, idH, 1, 0, 0, [0, 0], [0.70, 0.52, 0.38]);
      drawMesh(meshes.hiWinPane, tex.robotCore, idH, 1, 0, 0, [0, 0], winColor);

      // Wall Fish Trophy Frame & selected fish sprite
      drawMesh(meshes.hiFrameWood, tex.wood, idH, 1, 0, 0, [0, 0], [0.76, 0.54, 0.36]);
      drawMesh(meshes.hiFrameBack, tex.tentDark, idH, 1, 0, 0, [0, 0], isLv2 ? [0.22, 0.38, 0.52] : [0.28, 0.34, 0.28]);
      drawMesh(meshes.hiFrameTrim, isLv2 ? tex.robotCore : tex.ancientBronze, idH, 1, 0, 0, [0, 0], isLv2 ? [0.45, 0.96, 1.0] : [1.0, 0.86, 0.54]);
      drawMesh(meshes.hiShelf, tex.wood, idH, 1, 0, 0, [0, 0], [0.80, 0.62, 0.46]);
      if (Array.isArray(game.houseCollectibles) && game.houseCollectibles.length > 0 && meshes.relicCrystal) {
        game.houseCollectibles.forEach((cid, ci) => {
          const cDef = HOUSE_COLLECTIBLES.find(x => x.id === cid);
          if (!cDef) return;
          const cx = 0.55 + ci * 0.34;
          const cy = 1.48 + Math.sin(t * 2.4 + ci) * 0.025;
          const cz = -2.72;
          const cMat = M.mul(M.tr(cx, cy, cz), M.mul(M.ry(t * 0.8 + ci), M.sc(0.32, 0.32, 0.32)));
          drawMesh(meshes.relicCrystal, tex.robotCore, cMat, 1, 0, 0, [0, 0], cDef.tint || [1, 1, 1]);
          if (meshes.relicRing) {
            drawMesh(meshes.relicRing, tex.ancientBronze, M.mul(M.tr(cx, cy, cz), M.mul(M.ry(-t * 1.1 + ci), M.sc(0.32, 0.32, 0.32))));
          }
        });
      }
      if (game.houseFrameFishId) {
        const spH = SPECIES.find(s => s.id === game.houseFrameFishId);
        const faH = spH ? getFishAsset(spH) : null;
        if (spH) {
          const pMat = M.mul(M.tr(1.05, 2.06, -2.86), M.sc(0.74, 0.74, 0.74));
          if (!drawFish3D(spH, pMat, { t, flexAmp: 0 }) && (faH?.caught0 || spH.caughtTex)) {
            drawMesh(meshes.fishCenter, faH ? faH.caught0 : spH.caughtTex, M.mul(M.tr(1.05, 2.06, -2.92), M.sc(1.18, 1.18, 1.0)), 1, 1);
          }
        }
      }

      // Straw Bed & nightstand
      drawMesh(meshes.hiBedWood, tex.wood, idH);
      drawMesh(meshes.hiBedStraw, tex.sand, idH, 1, 0, 0, [0, 0], [1.05, 0.92, 0.56]);
      drawMesh(meshes.hiBedBlanket, tex.tent, idH, 1, 0, 0, [0, 0], isLv2 ? [0.36, 0.72, 0.88] : [0.78, 0.42, 0.34]);
      drawMesh(meshes.hiBedPillow, tex.tent, idH, 1, 0, 0, [0, 0], [1.0, 0.96, 0.88]);
      drawMesh(meshes.hiSideTable, tex.wood, idH);

      // Wooden Chest
      drawMesh(meshes.hiChestWood, tex.wood, idH, 1, 0, 0, [0, 0], [0.86, 0.68, 0.50]);
      drawMesh(meshes.hiChestTrim, tex.ancientBronze, idH);

      // Antique Heater + Metallic Chimney Pipe rising to ceiling
      drawMesh(meshes.hiHeaterBody, tex.rust, idH, 1, 0, 0, [0, 0], isLv2 ? [0.58, 0.72, 0.78] : [0.88, 0.78, 0.72]);
      const embTint = isLv2
        ? [0.28 * flicker + 0.12, 0.96 * flicker, 1.0 * flicker]
        : (isColdH ? [1.15 * flicker, 0.52 * flicker, 0.16 * flicker] : [0.68 * flicker, 0.28 * flicker, 0.10]);
      drawMesh(meshes.hiHeaterEmber, tex.robotCore, idH, 1, 0, 0, [0, 0], embTint);
      const chimTint = isLv2 ? [0.46, 0.74, 0.72] : [0.68, 0.70, 0.74];
      drawMesh(meshes.hiChimneyPipe, tex.stone, idH, 1, 0, 0, [0, 0], chimTint);
      drawMesh(meshes.hiChimneyCollar, isLv2 ? tex.ancientBronze : tex.rust, idH);

      // Exit Door Mat & flanking posts
      drawMesh(meshes.hiDoorMat, tex.sand, idH, 1, 0, 0, [0, 0], [0.78, 0.58, 0.36]);
      drawMesh(meshes.hiDoorFrame, tex.wood, idH, 1, 0, 0, [0, 0], [0.72, 0.54, 0.38]);

      // Level 2 Crystal Workshop upgrades
      if (isLv2) {
        drawMesh(meshes.hiLv2Lamp, tex.ancientBronze, idH);
        const lPulse = 0.86 + 0.18 * Math.sin(t * 4.2);
        drawMesh(meshes.hiLv2LampGlow, tex.robotCore, idH, 1, 0, 0, [0, 0], [0.35 * lPulse, 1.0 * lPulse, 1.05 * lPulse]);
        drawMesh(meshes.hiLv2Crystals, tex.robotCore, idH, 1, 0, 0, [0, 0], [0.36, 0.95, 1.0]);
      }

      // Click-to-walk target ring
      if (game.walkRing.timer > 0) {
        const p = 1 - game.walkRing.timer / 0.6;
        const rSc = 0.45 + p * 0.85;
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        drawMesh(meshes.walkRing, tex.foam, M.mul(M.tr(game.walkRing.x, 0.04, game.walkRing.z), M.mul(M.rx(-Math.PI / 2), M.sc(rSc, rSc, 1))), (1 - p) * 0.85, 1, 0, [0, 0], [0.98, 0.88, 0.46]);
        gl.depthMask(true); gl.disable(gl.BLEND);
      }

      // Hero sprite (4-directional walk & idle animations inside the 3D house!)
      {
        const pl = game.player;
        const hMoving = Boolean(pl.moving);
        const wIdx = hMoving ? (Math.floor((pl.walkPhase / Math.PI) * 2) % 4) : 0;
        const idleIdx = Math.floor(t * 2.4) % 2;
        const dH = resolveHeroViewDir(pl.dirX || 0, pl.dirZ || -1, cpH.fx, cpH.fz, 1, 0);
        let hTex = tex.heroFrontIdle0;
        if (dH.viewDir === 'FRONT') {
          hTex = hMoving ? ([tex.heroFrontWalk0, tex.heroFrontWalk1, tex.heroFrontWalk2, tex.heroFrontWalk3][wIdx] || tex.heroFrontIdle0) : (idleIdx === 0 ? tex.heroFrontIdle0 : tex.heroFrontIdle1);
        } else if (dH.viewDir === 'BACK') {
          hTex = hMoving ? ([tex.heroBackWalk0, tex.heroBackWalk1, tex.heroBackWalk2, tex.heroBackWalk3][wIdx] || tex.heroBackIdle0) : (idleIdx === 0 ? tex.heroBackIdle0 : tex.heroBackIdle1);
        } else {
          hTex = hMoving ? ([tex.heroWalk0, tex.heroWalk1, tex.heroWalk2, tex.heroWalk3][wIdx] || tex.heroWalk0) : (idleIdx === 0 ? tex.heroIdle0 : tex.heroIdle1);
        }
        const bob = hMoving ? Math.abs(Math.sin(pl.walkPhase)) * 0.08 : Math.sin(t * 2.4) * 0.015;
        const flipX = dH.viewDir === 'SIDE' ? (dH.screenSign || 1) : 1;
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        drawMesh(meshes.shadowQuad, tex.shadow, M.mul(M.tr(pl.x, 0.025, pl.z), M.mul(M.rx(-Math.PI / 2), M.sc(0.95, 0.55, 1))), 0.42, 0);
        gl.depthMask(true);
        const hYaw = Math.atan2(cpH.ex - pl.x, cpH.ez - pl.z);
        drawMesh(meshes.hero, hTex, M.mul(M.tr(pl.x, bob, pl.z), M.mul(M.ry(hYaw), M.sc(flipX, 1, 1))), 1, 1);
        gl.disable(gl.BLEND);
      }

      // Soft additive sun/moon volumetric shaft & floor light patch + heater/lamp glow orbs
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
      const shaftAlpha = isNightH ? 0.14 : (isDawnH || isDuskH ? 0.24 : 0.22);
      drawMesh(meshes.hiLightShaft, tex.lightShaft, idH, shaftAlpha, 1, 0, [0, 0], winColor);
      drawMesh(meshes.hiFloorLight, tex.glowOrb, idH, shaftAlpha * 1.15, 1, 0, [0, 0], winColor);
      const drawHouseGlow = (gx, gy, gz, sx, sy, alpha, tint) => {
        const gYaw = Math.atan2(cpH.ex - gx, cpH.ez - gz);
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(gx, gy, gz), M.mul(M.ry(gYaw), M.sc(sx, sy, 1))), alpha, 1, 0, [0, 0], tint);
      };
      if (isColdH || isLv2) {
        drawHouseGlow(2.34, 0.62, -1.76, 1.45, 1.45, (isLv2 ? 0.34 : 0.28) * flicker, isLv2 ? [0.25, 0.94, 1.0] : [1.0, 0.52, 0.16]);
      }
      if (isLv2) {
        drawHouseGlow(0.0, 2.34, -0.35, 2.2, 2.2, 0.32 * flicker, [0.34, 0.96, 1.0]);
      } else {
        drawHouseGlow(-1.02, 0.96, -1.32, 1.05, 1.05, (isNightH ? 0.38 : 0.20) * flicker, [1.0, 0.78, 0.38]);
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
      if (postPipe && RenderMod.runBloomAndGodRaysPass) {
        RenderMod.runBloomAndGodRaysPass(_renderCtx(), postPipe, {
          sunScreenPos: [0.5, 0.5],
          wfScreenPos: [0.5, 0.5],
          sunColor: [1.0, 0.85, 0.65],
          threshold: 0.72,
          godRayStrength: 0.0,
          wfShaftStrength: 0.0,
          bloomStrength: isPs1 ? 0.16 : 0.42,
          nightK: isNightH ? 1.0 : 0.0,
        });
      }
      requestAnimationFrame(loop);
      return;
    }

    let sx = 0, sy = 0;
    if (game.shakeTimer > 0) { sx = (Math.random() - 0.5) * game.shakePower; sy = (Math.random() - 0.5) * game.shakePower; }
    else if (game.state === 'FIGHTING' && game.fight.tension > 78) { sx = (Math.random() - 0.5) * 0.04; sy = (Math.random() - 0.5) * 0.04; }
    const cp = getCameraPose(t, sx, sy);
    if (Audio.updateSpatialAmbience) {
      const bucketWeight = game.bucket.reduce((acc, c) => acc + (c.kg || 0.4), 0);
      const inBoatAudio = isSailingBoat();
      Audio.updateSpatialAmbience({
        biome: game.biome,
        timePhase: getTimePhase(),
        weather: game.weather.type,
        windStrength: game.wind.strength,
        windGust: game.wind.gust,
        dt: rawDt,
        playerX: inBoatAudio ? game.boat.x : game.player.x,
        playerZ: inBoatAudio ? game.boat.z : game.player.z,
        camRx: cp.rx,
        camRz: cp.rz,
        campfirePos: CAMPFIRE_POS,
        sancCampfirePos: SANCTUARY_CAMPFIRE_POS,
        bucketPos: BUCKET_POS,
        waterfallPos: WATERFALL_POS,
        windmillPos: WINDMILL_POS,
        whirlpoolPos: isCelestialGrotto() ? GROTTO_WHIRLPOOL_POS : null,
        factoryPos: isCelestialGrotto() ? { x: 9.2, z: -8.6 } : null,
        grottoFactoryPowered: Boolean(game.grottoFactoryPowered),
        bellPos: BELL_TOWER_POS,
        bucketCount: game.bucket.length,
        bucketWeight,
        inBoat: inBoatAudio,
        boatSpeed: game.boat ? (game.boat.speed || 0) : 0,
        isTitle: game.titleScreen,
        isFighting: game.state === 'FIGHTING',
        isShowcase: game.state === 'SHOWCASE'
      });
    }
    const ex = cp.ex, ey = cp.ey, ez = cp.ez;
    const viewMat = M.look([cp.ex, cp.ey, cp.ez], [cp.tx, cp.ty, cp.tz], [0, 1, 0]);
    const projMat = M.persp(camFov, canvas.width / canvas.height, 0.22, 260.0);
    gl.uniform3f(loc.uCamPos, ex, ey, ez);
    gl.uniformMatrix4fv(loc.uView, false, viewMat);
    gl.uniformMatrix4fv(loc.uProj, false, projMat);
    const vpMatFrame = M.mul(projMat, viewMat);
    updateTechFloatTexts(rawDt, vpMatFrame);
    updateSearchMarkers(rawDt, vpMatFrame);

    if (fpMode && game.rodEquipped && (game.state === 'IDLE' || game.state === 'CHARGING')) {
      let nextKind = 'off';
      if (cp.fy < -0.04) {
        const tHit = -cp.ey / cp.fy;
        if (tHit > 0 && tHit < 75) {
          const hx = cp.ex + tHit * cp.fx, hz = cp.ez + tHit * cp.fz;
          const wbFp = getBiomeCfg().waterBounds;
          if (hx <= wbFp.maxX && hx >= wbFp.minX && hz >= wbFp.minZ && hz <= wbFp.maxZ) {
            const cl = clampToRiver(hx, hz);
            game.aim.x = cl.x; game.aim.z = cl.z;
            updateAimReqPower(); updateAimZoneHUD();
            const zInfo = getAimZoneInfo(cl.x, cl.z);
            if (zInfo.cls === 'aim-zone-oos') nextKind = 'off';
            else if (zInfo.cls === 'aim-zone-rune' || zInfo.cls === 'aim-zone-hot') nextKind = 'hot';
            else if (zInfo.cls === 'aim-zone-legend') nextKind = 'legend';
            else nextKind = 'water';
          }
        }
      }
      if (nextKind !== game.fpAimKind) {
        game.fpAimKind = nextKind;
        const fpCh = document.getElementById('fpCrosshair');
        fpCh.className = `fp-crosshair ${nextKind !== 'water' ? `fp-crosshair-${nextKind}` : ''}`;
      }
    }

    const drawSkyBill = (m, tImg, bx, by, bz, sxS, syS, alpha = 1, tint = [1, 1, 1]) => {
      const yaw = Math.atan2(ex - bx, ez - bz);
      const dy = ey - by, dh = Math.hypot(ex - bx, ez - bz) || 1;
      const pitch = -Math.atan2(dy, dh);
      drawMesh(m, tImg, M.mul(M.tr(bx, by, bz), M.mul(M.ry(yaw), M.mul(M.rx(pitch), M.sc(sxS, syS, 1)))), alpha, 0, 0, [0, 0], tint);
    };

    let shadowStrengthNow = 0.0;
    let lightVPMat = null;
    if (postPipe && RenderMod.drawShadowCaster && shadowProg && !inGrotto && (lc ? lc.nightK : 0) < 0.96) {
      const sDir = wLight.sunDir || [0.4, 0.75, -0.5];
      if (sDir[1] > 0.08) {
        const focusX = camTarget[0];
        const focusZ = camTarget[2];
        const lProj = M.ortho(-22, 22, -22, 22, 1.0, 76.0);
        const lView = M.look([focusX + sDir[0] * 32, Math.max(8, sDir[1] * 32), focusZ + sDir[2] * 32], [focusX, 0, focusZ], [0, 1, 0]);
        lightVPMat = M.mul(lProj, lView);

        gl.bindFramebuffer(gl.FRAMEBUFFER, postPipe.shadowFbo.fbo);
        gl.viewport(0, 0, postPipe.shadowFbo.width, postPipe.shadowFbo.height);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
        gl.useProgram(shadowProg);

        const rCtxSh = _renderCtx();
        const idSh = M.id();
        if (isSanctuary()) {
          RenderMod.drawShadowCaster(rCtxSh, meshes.sancIsland, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.sancBellTower, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.sancRuins, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.sancPier, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.sancIslandTent, idSh, lightVPMat);
          if (meshes.passagePillarStone && typeof SANCTUARY_RETURN_PASSAGE !== 'undefined') {
            RenderMod.drawShadowCaster(rCtxSh, meshes.passagePillarStone, M.tr(SANCTUARY_RETURN_PASSAGE.x - 1.65, 0, SANCTUARY_RETURN_PASSAGE.z), lightVPMat);
            RenderMod.drawShadowCaster(rCtxSh, meshes.passagePillarStone, M.tr(SANCTUARY_RETURN_PASSAGE.x + 1.65, 0, SANCTUARY_RETURN_PASSAGE.z), lightVPMat);
          }
        } else {
          RenderMod.drawShadowCaster(rCtxSh, meshes.canyon, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.ground, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.pier, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.trunks, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.leaves, idSh, lightVPMat, tex.desertCanopy || tex.pine, 1);
          if (game.glbMeshes) {
            for (let si = 0; si < canyonShadowRocks.length; si++) {
              const sr = canyonShadowRocks[si];
              const mSh = game.glbMeshes[sr.key];
              if (mSh) RenderMod.drawShadowCaster(rCtxSh, mSh, sr.mat, lightVPMat);
            }
            for (let si = 0; si < canyonShadowCacti.length; si++) {
              const sc = canyonShadowCacti[si];
              const mSh = game.glbMeshes[sc.key];
              if (mSh) RenderMod.drawShadowCaster(rCtxSh, mSh, sc.mat, lightVPMat);
            }
          }
          RenderMod.drawShadowCaster(rCtxSh, meshes.tent, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.windmillStone, idSh, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.windmillTower, idSh, lightVPMat);
          if (meshes.campOutpostWood) RenderMod.drawShadowCaster(rCtxSh, meshes.campOutpostWood, idSh, lightVPMat);
          if (meshes.campOutpostStone) RenderMod.drawShadowCaster(rCtxSh, meshes.campOutpostStone, idSh, lightVPMat);
          if (meshes.campOutpostCloth) RenderMod.drawShadowCaster(rCtxSh, meshes.campOutpostCloth, idSh, lightVPMat);
          const wmShMat = M.mul(M.tr(8.14, 4.55, 7.60), M.mul(M.ry(-Math.PI / 2), M.rz(game.wind.wmAngle || 0)));
          RenderMod.drawShadowCaster(rCtxSh, meshes.windmillBlades, wmShMat, lightVPMat);
          if (meshes.windmillBladesMetal) RenderMod.drawShadowCaster(rCtxSh, meshes.windmillBladesMetal, wmShMat, lightVPMat);
          RenderMod.drawShadowCaster(rCtxSh, meshes.windmillSailCloth, wmShMat, lightVPMat);
          if (meshes.abyssRuins) RenderMod.drawShadowCaster(rCtxSh, meshes.abyssRuins, idSh, lightVPMat);
          if (meshes.waterfallRuins) RenderMod.drawShadowCaster(rCtxSh, meshes.waterfallRuins, idSh, lightVPMat);
          if (meshes.canyonRuinSandstone) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonRuinSandstone, idSh, lightVPMat);
          if (meshes.canyonRuinBronze) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonRuinBronze, idSh, lightVPMat);
          if (meshes.passagePillarStone && typeof CANYON_SOUTH_PASSAGE !== 'undefined') {
            RenderMod.drawShadowCaster(rCtxSh, meshes.passagePillarStone, M.tr(CANYON_SOUTH_PASSAGE.x - 1.65, 0, CANYON_SOUTH_PASSAGE.z), lightVPMat);
            RenderMod.drawShadowCaster(rCtxSh, meshes.passagePillarStone, M.tr(CANYON_SOUTH_PASSAGE.x + 1.65, 0, CANYON_SOUTH_PASSAGE.z), lightVPMat);
          }
          if (meshes.passageFlankRuins) RenderMod.drawShadowCaster(rCtxSh, meshes.passageFlankRuins, idSh, lightVPMat);
          if (meshes.waterfallCanalStone) RenderMod.drawShadowCaster(rCtxSh, meshes.waterfallCanalStone, idSh, lightVPMat);
          if (meshes.canyonMoonIsletStone) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonMoonIsletStone, idSh, lightVPMat);
          if (meshes.canyonMoonIsletTrunk) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonMoonIsletTrunk, idSh, lightVPMat);
          if (meshes.canyonMoonIsletLeaves) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonMoonIsletLeaves, idSh, lightVPMat);
          if (meshes.canyonMoonArches) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonMoonArches, idSh, lightVPMat);
          if (meshes.canyonMoonWreckWood) RenderMod.drawShadowCaster(rCtxSh, meshes.canyonMoonWreckWood, idSh, lightVPMat);
          const roboShMat = M.mul(M.tr(ROBOT_POS.x, ROBOT_POS.y + 0.13, ROBOT_POS.z), M.ry(-0.85));
          if (meshes.robotBody) RenderMod.drawShadowCaster(rCtxSh, meshes.robotBody, roboShMat, lightVPMat);
          if (meshes.robotHead) RenderMod.drawShadowCaster(rCtxSh, meshes.robotHead, M.mul(roboShMat, M.tr(0, 1.36, 0.02)), lightVPMat);
          if (meshes.robotArmL) RenderMod.drawShadowCaster(rCtxSh, meshes.robotArmL, M.mul(roboShMat, M.tr(-0.50, 1.22, 0.0)), lightVPMat);
          if (meshes.robotArmR) RenderMod.drawShadowCaster(rCtxSh, meshes.robotArmR, M.mul(roboShMat, M.tr(0.50, 1.22, 0.0)), lightVPMat);
          if (meshes.trophyPosts) {
            const trShMat = M.mul(M.tr(TROPHY_POS.x, TROPHY_POS.y, TROPHY_POS.z), M.ry(-Math.PI / 2));
            RenderMod.drawShadowCaster(rCtxSh, meshes.trophyPosts, trShMat, lightVPMat);
            if (meshes.trophyRoofShingles) RenderMod.drawShadowCaster(rCtxSh, meshes.trophyRoofShingles, trShMat, lightVPMat);
          }
          if (meshes.campPathTrim) RenderMod.drawShadowCaster(rCtxSh, meshes.campPathTrim, idSh, lightVPMat);
          if (meshes.campfireTripod) RenderMod.drawShadowCaster(rCtxSh, meshes.campfireTripod, idSh, lightVPMat);
          if (meshes.campfirePot) RenderMod.drawShadowCaster(rCtxSh, meshes.campfirePot, idSh, lightVPMat);
          if (meshes.pierPlanks) RenderMod.drawShadowCaster(rCtxSh, meshes.pierPlanks, idSh, lightVPMat);
          if (game.houseLv >= 1) {
            if (meshes.houseStone) RenderMod.drawShadowCaster(rCtxSh, meshes.houseStone, idSh, lightVPMat);
            RenderMod.drawShadowCaster(rCtxSh, meshes.houseWalls, idSh, lightVPMat);
            RenderMod.drawShadowCaster(rCtxSh, meshes.houseRoof, idSh, lightVPMat);
            if (game.houseLv >= 2) {
              if (meshes.houseLv2Walls) RenderMod.drawShadowCaster(rCtxSh, meshes.houseLv2Walls, idSh, lightVPMat);
              if (meshes.houseLv2Roof) RenderMod.drawShadowCaster(rCtxSh, meshes.houseLv2Roof, idSh, lightVPMat);
            }
          }
          const tcSh = window.WildApp && window.WildApp.TownCatalog;
          if (tcSh && typeof tcSh.getBuildingLevel === 'function') {
            const bsLv = tcSh.getBuildingLevel(game, 'bait_shop');
            if (bsLv >= 1) {
              const bsDef = tcSh.getBuildingDef('bait_shop');
              const bsPose = bsDef ? tcSh.getBuildingWorldPose(bsDef) : null;
              if (bsPose) {
                const bsShMat = M.mul(M.tr(bsPose.position.x, bsPose.position.y, bsPose.position.z), M.ry(bsPose.rotationY));
                if (bsLv === 1) {
                  if (meshes.baitShopLv1Wood) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv1Wood, bsShMat, lightVPMat);
                  if (meshes.baitShopLv1Cloth) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv1Cloth, bsShMat, lightVPMat);
                } else if (bsLv === 2) {
                  if (meshes.baitShopLv2Stone) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv2Stone, bsShMat, lightVPMat);
                  if (meshes.baitShopLv2Walls) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv2Walls, bsShMat, lightVPMat);
                  if (meshes.baitShopLv2Roof) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv2Roof, bsShMat, lightVPMat);
                } else {
                  if (meshes.baitShopLv3Stone) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv3Stone, bsShMat, lightVPMat);
                  if (meshes.baitShopLv3Walls) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv3Walls, bsShMat, lightVPMat);
                  if (meshes.baitShopLv3Roof) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv3Roof, bsShMat, lightVPMat);
                  if (meshes.baitShopLv3Brass) RenderMod.drawShadowCaster(rCtxSh, meshes.baitShopLv3Brass, bsShMat, lightVPMat);
                }
              }
            }
          }
        }
        if (isSailingBoat()) {
          const shBoatMat = M.mul(M.tr(game.boat.x, game.boat.y + (game.boat.physBob || 0), game.boat.z), M.ry(game.boat.yaw || 0));
          if (boatManager) {
            boatManager.renderShadowCasters(bCtxRender, shBoatMat, meshes, (m, mat) => RenderMod.drawShadowCaster(rCtxSh, m, mat, lightVPMat));
          } else {
            RenderMod.drawShadowCaster(rCtxSh, meshes.boatHull, shBoatMat, lightVPMat);
          }
        }
        const shHeroMat = M.mul(M.tr(game.player.x, game.player.y, game.player.z), M.ry(game.player.yaw || 0));
        RenderMod.drawShadowCaster(rCtxSh, meshes.hero, shHeroMat, lightVPMat);

        const baseSh = isRain ? 0.28 : (0.56 - 0.16 * Math.min(1, (lc ? lc.nightK : 0) * 1.4));
        const nightFadeSh = Math.max(0, 1.0 - Math.max(0, ((lc ? lc.nightK : 0) - 0.55) / 0.41));
        shadowStrengthNow = baseSh * nightFadeSh;
        gl.useProgram(mainProg);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, postPipe.shadowFbo.tex);
        if (loc.uShadowTex) gl.uniform1i(loc.uShadowTex, 3);
        if (loc.uLightVP) gl.uniformMatrix4fv(loc.uLightVP, false, lightVPMat);
        if (loc.uShadowStrength) gl.uniform1f(loc.uShadowStrength, shadowStrengthNow);
        gl.activeTexture(gl.TEXTURE0);
      }
    }

    // Pass B: Planar Reflection FBO (half-res mirrored across y = 0)
    if (postPipe && !isOctopusArena()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, postPipe.reflFbo.fbo);
      gl.viewport(0, 0, postPipe.reflFbo.width, postPipe.reflFbo.height);
      gl.clearColor(wLight.fog[0], wLight.fog[1], wLight.fog[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const reflView = M.look([ex, -ey, ez], [cp.tx, -cp.ty, cp.tz], [0, 1, 0]);
      gl.uniformMatrix4fv(loc.uView, false, reflView);
      gl.uniform3f(loc.uCamPos, ex, -ey, ez);
      if (loc.uClipY) gl.uniform1f(loc.uClipY, 0.04);
      gl.uniform1f(loc.uPlanetCurve, 0.0);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      if (!inGrotto) {
        const skyTexR = phaseNow === 'NIGHT' ? tex.skyNight : (phaseNow === 'DAWN' ? tex.skyDawn : (phaseNow === 'DUSK' ? tex.skyDusk : tex.skyDay));
        drawMesh(meshes.skyDome, skyTexR, M.tr(ex, -ey - 2.0, ez), 1, 0, 0, [0, 0], isRain ? [0.72, 0.76, 0.82] : [1, 1, 1], 0, null, null, 'sky_scattering');
        if (RenderMod.drawRaymarchedClouds) {
          gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          RenderMod.drawRaymarchedClouds(_renderCtx(), meshes.skyDome, M.tr(ex, -ey - 2.0, ez), {
            viewMat: reflView,
            projMat,
            camPos: [ex, -ey, ez],
            time: t,
            ps1Snap: snapVal,
            dither: ditherVal,
            watercolor: isPs1 ? 0.0 : 1.0,
            windParams: [game.wind.strength, game.wind.dirX, game.wind.dirZ],
            sunDir: wLight.sunDir,
            sunColor: wLight.sun,
            ambientColor: wLight.amb,
            skyBounceColor: wLight.sky,
            fogColor: wLight.fog,
            cloudTint: lc.cloudTint,
            weatherType: (game.weather && game.weather.type) ? game.weather.type : 'CLEAR',
            phase: phaseNow,
            quality: 0.5,
          });
          gl.disable(gl.BLEND);
        }
      }
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      const idRefl = M.id();
      if (inGrotto) {
        if (meshes.grottoWalls) drawMesh(meshes.grottoWalls, tex.ruinStone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.grottoArch) drawMesh(meshes.grottoArch, tex.ancientBronze, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      } else if (isSanctuary()) {
        if (meshes.sancIsland) drawMesh(meshes.sancIsland, tex.sand, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'terrain_splat');
        if (meshes.sancBellTower) drawMesh(meshes.sancBellTower, tex.stone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.sancRuins) drawMesh(meshes.sancRuins, tex.ruinStone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      } else {
        if (meshes.canyon) drawMesh(meshes.canyon, tex.sand, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'terrain_splat');
        if (meshes.waterfall) drawMesh(meshes.waterfall, tex.waterfall, idRefl, 0.94, 0, 0, [0, -t * 1.4], [1, 1, 1], 4);
        if (meshes.horizonMesas) drawMesh(meshes.horizonMesas, tex.distantHaze, idRefl, 1, 0, 0, [0, 0], lc.distTint, 0, null, 'stone', 'horizon_layer');
        if (meshes.canyonHorizonMid) drawMesh(meshes.canyonHorizonMid, tex.distantHaze, idRefl, 1, 0, 0, [0, 0], lc.distTint, 0, null, 'stone', 'horizon_layer');
        if (meshes.pier) drawMesh(meshes.pier, tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        if (meshes.pierWetWood) drawMesh(meshes.pierWetWood, tex.plank || tex.wood, idRefl, 1, 0, 0, [0, 0], [0.92, 0.88, 0.84], 0, null, [0.22, 0.0, 0.65, 0.92]);
        if (meshes.pierPlanks) drawMesh(meshes.pierPlanks, tex.plank || tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        if (meshes.tent) drawMesh(meshes.tent, tex.tent, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
        if (meshes.campOutpostStone) drawMesh(meshes.campOutpostStone, tex.campSandstoneTex || tex.stone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.campOutpostWood) drawMesh(meshes.campOutpostWood, tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        if (meshes.campOutpostCloth) drawMesh(meshes.campOutpostCloth, tex.campAwningTex || tex.tent, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
        if (meshes.trophyPosts) {
          const trReflMat = M.mul(M.tr(TROPHY_POS.x, TROPHY_POS.y, TROPHY_POS.z), M.ry(-Math.PI / 2));
          drawMesh(meshes.trophyPosts, tex.wood, trReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          if (meshes.trophyRoofShingles) drawMesh(meshes.trophyRoofShingles, tex.houseShingleTex || tex.wood, trReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        }
        if (meshes.robotBody) {
          const roboReflMat = M.mul(M.tr(ROBOT_POS.x, ROBOT_POS.y + 0.13, ROBOT_POS.z), M.ry(-0.85));
          drawMesh(meshes.robotBody, tex.robot, roboReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
          if (meshes.robotScarf) drawMesh(meshes.robotScarf, tex.tent, roboReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
        }
        if (meshes.windmillStone) drawMesh(meshes.windmillStone, tex.stone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.windmillTower) drawMesh(meshes.windmillTower, tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        if (meshes.windmillBlades) {
          const wmReflMat = M.mul(M.tr(8.14, 4.55, 7.60), M.mul(M.ry(-Math.PI / 2), M.rz(game.wind.wmAngle || 0)));
          drawMesh(meshes.windmillBlades, tex.wood, wmReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          if (meshes.windmillBladesMetal) drawMesh(meshes.windmillBladesMetal, tex.rust, wmReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
          if (meshes.windmillSailCloth) drawMesh(meshes.windmillSailCloth, tex.windmillSailTex || tex.tent, wmReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
        }
        if (meshes.canyonMoonIsletStone) drawMesh(meshes.canyonMoonIsletStone, tex.ruinStone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.canyonMoonIsletTrunk) drawMesh(meshes.canyonMoonIsletTrunk, tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        if (meshes.canyonMoonIsletLeaves) drawMesh(meshes.canyonMoonIsletLeaves, tex.desertCanopy || tex.pine, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
        if (meshes.canyonMoonArches) drawMesh(meshes.canyonMoonArches, tex.ruinStone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.abyssRuins) drawMesh(meshes.abyssRuins, tex.ruinStone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.waterfallRuins) drawMesh(meshes.waterfallRuins, tex.ruinStone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.canyonRuinSandstone) drawMesh(meshes.canyonRuinSandstone, tex.ruinSandstone || tex.campSandstoneTex || tex.stone, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.canyonRuinBronze) drawMesh(meshes.canyonRuinBronze, tex.ancientBronze || tex.rust, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
        if (meshes.canyonRuinRunes) drawMesh(meshes.canyonRuinRunes, tex.runes, idRefl, 1, 0, 0, [0, 0], [0.52, 0.96, 1.0], 0, null, 'crystal');
        if (meshes.canyonMoonWreckWood) drawMesh(meshes.canyonMoonWreckWood, tex.wood, idRefl, 1, 0, 0, [0, 0], [0.85, 0.80, 0.75], 0, null, 'wood');
        if (game.houseLv >= 1) {
          if (meshes.houseWalls) drawMesh(meshes.houseWalls, tex.housePlankTex || tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          if (meshes.houseRoof) drawMesh(meshes.houseRoof, tex.houseShingleTex || tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          if (game.houseLv >= 2) {
            if (meshes.houseLv2Walls) drawMesh(meshes.houseLv2Walls, tex.housePlankTex || tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
            if (meshes.houseLv2Roof) drawMesh(meshes.houseLv2Roof, tex.houseShingleTex || tex.wood, idRefl, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          }
        }
        const tcRefl = window.WildApp && window.WildApp.TownCatalog;
        if (tcRefl && typeof tcRefl.getBuildingLevel === 'function') {
          const bsLvR = tcRefl.getBuildingLevel(game, 'bait_shop');
          if (bsLvR >= 1) {
            const bsDefR = tcRefl.getBuildingDef('bait_shop');
            const bsPoseR = bsDefR ? tcRefl.getBuildingWorldPose(bsDefR) : null;
            if (bsPoseR) {
              const bsReflMat = M.mul(M.tr(bsPoseR.position.x, bsPoseR.position.y, bsPoseR.position.z), M.ry(bsPoseR.rotationY));
              if (bsLvR === 1) {
                if (meshes.baitShopLv1Wood) drawMesh(meshes.baitShopLv1Wood, tex.housePlankTex || tex.wood, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
                if (meshes.baitShopLv1Cloth) drawMesh(meshes.baitShopLv1Cloth, tex.windmillSailTex || tex.tent, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
              } else if (bsLvR === 2) {
                if (meshes.baitShopLv2Walls) drawMesh(meshes.baitShopLv2Walls, tex.housePlankTex || tex.wood, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
                if (meshes.baitShopLv2Roof) drawMesh(meshes.baitShopLv2Roof, tex.houseShingleTex || tex.wood, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
              } else {
                if (meshes.baitShopLv3Walls) drawMesh(meshes.baitShopLv3Walls, tex.housePlankTex || tex.wood, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
                if (meshes.baitShopLv3Roof) drawMesh(meshes.baitShopLv3Roof, tex.ralineMetal || tex.houseShingleTex || tex.stone, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
                if (meshes.baitShopLv3Brass) drawMesh(meshes.baitShopLv3Brass, tex.ancientBronze || tex.ralinePipe, bsReflMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
              }
            }
          }
        }
      }
      if (isSailingBoat()) {
        const reflBoatMat = M.mul(M.tr(game.boat.x, game.boat.y + (game.boat.physBob || 0), game.boat.z), M.ry(game.boat.yaw || 0));
        if (boatManager) {
          boatManager.renderPlanarReflection(bCtxRender, reflBoatMat, { meshes, tex, drawMesh });
        } else if (meshes.boatHull) {
          drawMesh(meshes.boatHull, tex.boatWoodWc || tex.wood, reflBoatMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        }
      }
      // Restore main camera & bind sceneFbo for primary pass
      gl.uniformMatrix4fv(loc.uView, false, viewMat);
      gl.uniform3f(loc.uCamPos, ex, ey, ez);
      if (loc.uClipY) gl.uniform1f(loc.uClipY, -999.0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, postPipe.sceneFbo.fbo);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    // 1. Living Sky Pass (Gradient Sky Dome + Sun / Moon / Stars / Drifting Clouds)
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.uniform1f(loc.uPlanetCurve, 0.0);
    gl.uniform1f(loc.uFogStart, 999.0); gl.uniform1f(loc.uFogEnd, 1000.0);
    if (!inGrotto) {
      const skyTex = phaseNow === 'NIGHT'
        ? tex.skyNight
        : (phaseNow === 'DAWN' ? tex.skyDawn : (phaseNow === 'DUSK' ? tex.skyDusk : tex.skyDay));
      drawMesh(meshes.skyDome, skyTex, M.tr(ex, ey - 2.0, ez), 1, 0, 0, [0, 0], isRain ? [0.72, 0.76, 0.82] : [1, 1, 1], 0, null, null, 'sky_scattering');
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const skyR = 26.0;
      if (phaseNow !== 'NIGHT') {
        const sunBase = (phaseNow === 'DAWN' || phaseNow === 'DUSK') ? 7.4 : 6.4;
        const sunPulse = sunBase + Math.sin(t * 1.6) * 0.25;
        drawSkyBill(meshes.skyQuad, tex.sun, ex + liveSunX * skyR, ey + liveSunY * skyR, ez - 0.83 * skyR, sunPulse, sunPulse, 0.95, lc.sunTint);
        if (phaseNow === 'DAWN' || phaseNow === 'DUSK') {
          const starK = phaseNow === 'DUSK' ? 0.42 : 0.28;
          game.stars.forEach(s => {
            if (s.elev <= 0.34) return;
            const stX = ex + Math.sin(s.az) * Math.cos(s.elev) * skyR;
            const stY = ey + Math.sin(s.elev) * skyR;
            const stZ = ez + Math.cos(s.az) * Math.cos(s.elev) * skyR;
            const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * s.spd + s.ph));
            drawSkyBill(meshes.skyQuad, tex.star, stX, stY, stZ, s.sz * tw * 0.9, s.sz * tw * 0.9, starK * tw, [0.95, 0.94, 1.0]);
          });
        }
      } else {
        drawSkyBill(meshes.skyQuad, tex.moon, ex + liveSunX * skyR, ey + liveSunY * skyR, ez - 0.83 * skyR, 4.2, 4.2, 0.95);
        game.stars.forEach(s => {
          const stX = ex + Math.sin(s.az) * Math.cos(s.elev) * skyR;
          const stY = ey + Math.sin(s.elev) * skyR;
          const stZ = ez + Math.cos(s.az) * Math.cos(s.elev) * skyR;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * s.spd + s.ph));
          drawSkyBill(meshes.skyQuad, tex.star, stX, stY, stZ, s.sz * tw, s.sz * tw, 0.9 * tw, [0.85, 0.95, 1.0]);
        });
      }
      const raymarchedCloudsOk = RenderMod.drawRaymarchedClouds && RenderMod.drawRaymarchedClouds(_renderCtx(), meshes.skyDome, M.tr(ex, ey - 2.0, ez), {
        viewMat,
        projMat,
        camPos: [ex, ey, ez],
        time: t,
        ps1Snap: snapVal,
        dither: ditherVal,
        watercolor: isPs1 ? 0.0 : 1.0,
        windParams: [game.wind.strength, game.wind.dirX, game.wind.dirZ],
        sunDir: wLight.sunDir,
        sunColor: wLight.sun,
        ambientColor: wLight.amb,
        skyBounceColor: wLight.sky,
        fogColor: wLight.fog,
        cloudTint: lc.cloudTint,
        weatherType: (game.weather && game.weather.type) ? game.weather.type : 'CLEAR',
        phase: phaseNow,
      });
      if (!raymarchedCloudsOk) {
        const fallbackList = phaseNow !== 'NIGHT' ? game.clouds : game.clouds.slice(0, 5);
        const fallbackAlpha = phaseNow !== 'NIGHT' ? 0.78 : 0.42;
        fallbackList.forEach(c => {
          const cx = ex + Math.sin(c.angle) * Math.cos(c.elev) * skyR;
          const cy = ey + Math.sin(c.elev) * skyR;
          const cz = ez + Math.cos(c.angle) * Math.cos(c.elev) * skyR;
          drawSkyBill(meshes.skyQuad, tex.cloud, cx, cy, cz, c.w, c.h, fallbackAlpha, lc.cloudTint);
        });
      }
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);

    const curveCx = camTarget[0] * 0.55 - 1.0, curveCz = camTarget[2] * 0.55;
    game.planetCurve = inGrotto ? 0.0 : 0.00825;
    gl.uniform1f(loc.uPlanetCurve, game.planetCurve);
    gl.uniform2f(loc.uCurveCenter, curveCx, curveCz);
    if (RenderMod.syncInstancedUniforms && instProg) {
      const instFogStart = isOctopusArena() ? 18.0 : (inGrotto ? 18.0 : (isSanctuary() ? (isRain ? 13.0 : 18.0) : (isRain ? 13.0 : 22.0)));
      const instFogEnd = isOctopusArena() ? 54.0 : (inGrotto ? 62.0 : (isSanctuary() ? (isRain ? 36.0 : 52.0) : (isRain ? 44.0 : 82.0)));
      RenderMod.syncInstancedUniforms(_renderCtx(), {
        viewMat,
        projMat,
        camPos: [ex, ey, ez],
        time: t,
        ps1Snap: snapVal,
        dither: ditherVal,
        watercolor: isPs1 ? 0.0 : 1.0,
        realismLevel,
        planetCurve: game.planetCurve,
        curveCenter: [curveCx, curveCz],
        windParams: [game.wind.strength, game.wind.dirX, game.wind.dirZ],
        windGust: game.wind.gust,
        playerPush: playerPushVec,
        sunDir: wLight.sunDir,
        sunColor: wLight.sun,
        ambientColor: wLight.amb,
        skyBounceColor: wLight.sky,
        groundBounceColor: wLight.gnd,
        fogColor: wLight.fog,
        fogStart: instFogStart,
        fogEnd: instFogEnd,
        lanternPos: wLight.lanPos,
        lanternColor: wLight.lanCol,
        campfirePos: wLight.firePos,
        campfireColor: wLight.fireCol,
        extraLightPos: extraPosArr,
        extraLightColor: extraColArr,
        shadowTexUnit: 3,
        lightVP: lightVPMat,
        shadowStrength: shadowStrengthNow,
      });
    }

    const id = M.id();
    const _gerstnerFn = window.WildApp.PhysicsMods && window.WildApp.PhysicsMods.sampleGerstnerWave;
    const gBoat = _gerstnerFn
      ? _gerstnerFn(game.boat.x || 0, game.boat.z || 0, t, game.wind.strength || 0.4, isPs1)
      : { dx: 0, dy: 0, dz: 0 };
    const boatBob = Math.sin(t * 2.1) * 0.018 + gBoat.dy * 0.72;
    const boatRoll = Math.sin(t * 1.7 + 0.6) * 0.025;
    const boatPitch = Math.cos(t * 1.9) * 0.018;
    const crystalTint = game.weather.type === 'ETHER_RAIN'
      ? [1.30, 1.60, 1.85]
      : [0.85 + 0.20 * lc.nightK, 1.05 + 0.30 * lc.nightK, 1.25 + 0.40 * lc.nightK];
    let mountedTrophies = [];

    // Smooth shadow darkening when sailing underneath the elevated industrial bridge (x: -2.4..5.0, z: -7.8)
    let grottoBridgeShade = 0;
    if (isCelestialGrotto()) {
      const bx = game.boat.x, bz = game.boat.z;
      const sx = Math.max(0, Math.min(1, 1 - Math.max(0, Math.abs(bx - 1.3) - 3.3) / 1.1));
      const sz = Math.max(0, Math.min(1, 1 - Math.max(0, Math.abs(bz - (-7.8)) - 0.9) / 0.85));
      grottoBridgeShade = sx * sz;
    }
    const gShadeMul = 1.0 - grottoBridgeShade * 0.42;

    const drawGlbBatches = (prefix, batchMap, texImg, opts) => {
      if (!game.glbMeshes || !RenderMod.drawInstancedBatch) return;
      const rCtxI = _renderCtx();
      for (const key in batchMap) {
        const meshG = game.glbMeshes[key];
        const list = batchMap[key];
        if (meshG && list && list.length) {
          RenderMod.drawInstancedBatch(rCtxI, `${prefix}_${key}`, meshG, texImg, list, opts);
        }
      }
    };

    const buildLiveBoatMat = () => {
      if (boatManager) {
        return boatManager.buildWorldMatrix(bCtxRender, M, {
          x: game.boat.x,
          y: game.boat.y,
          z: game.boat.z,
          yaw: game.boat.yaw || 0,
          baseBob: boatBob,
          basePitch: boatPitch,
          baseRoll: boatRoll,
          physBob: game.boat.physBob,
          physPitch: game.boat.physPitch,
          physRoll: game.boat.physRoll,
          speed: game.boat.speed || 0
        });
      }
      const liveY = game.boat.y + (game.boat.physBob !== undefined ? game.boat.physBob : boatBob);
      return M.mul(M.tr(game.boat.x, liveY, game.boat.z), M.ry(game.boat.yaw || 0));
    };

    const drawActiveBoat = (bMat, lanternTint, opts = {}) => {
      if (!boatManager) return;
      boatManager.renderBoat(
        bCtxRender,
        bMat,
        lanternTint,
        {
          meshes,
          tex,
          M,
          drawMesh,
          stepAndDrawCloth: RenderMod.stepAndDrawCloth
            ? (key, texImg, clothOpts) => RenderMod.stepAndDrawCloth(_renderCtx(), key, texImg, clothOpts)
            : undefined,
          shadeMul: gShadeMul,
          time: t,
          wind: game.wind || {},
          rewardSkins: REWARD_SKINS,
          equippedBoatSkinId: game.equippedSkins ? game.equippedSkins.boat : null,
          docked: Boolean(opts.docked)
        },
        {
          speed: opts.speed || 0,
          yaw: opts.yaw || 0,
          vx: opts.vx || 0,
          vz: opts.vz || 0
        }
      );
    };
    if (isOctopusArena()) {
      gl.uniform1f(loc.uFogStart, 18.0); gl.uniform1f(loc.uFogEnd, 54.0);
      drawMesh(meshes.sunkenFloor, tex.ground, id, 1, 0, 0, [0, 0], [0.45, 0.36, 0.62]);
      drawMesh(meshes.sunkenCliffs, tex.mossRock, id, 1, 0, 0, [0, 0], [0.55, 0.44, 0.72]);
      drawMesh(meshes.sunkenRuins, tex.ruinStone, id, 1, 0, 0, [0, 0], [0.65, 0.55, 0.85]);
      drawMesh(meshes.sunkenCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], [1.1, 0.72, 1.5]);
      const bossBoatMat = M.mul(M.tr(game.boss.boatX, 0.14 + boatBob, game.boss.boatZ), M.mul(M.ry(0), M.rz(boatRoll)));
      drawActiveBoat(bossBoatMat, [1.15, 0.92, 0.52], { docked: true, yaw: 0 });
    } else if (isCelestialGrotto()) {
      gl.uniform1f(loc.uFogStart, 18.0); gl.uniform1f(loc.uFogEnd, 62.0);
      drawMesh(meshes.grottoFloor, tex.ground, id, 1, 0, 0, [0, 0], [0.48, 0.56, 0.76]);
      if (meshes.grottoAlgae) drawMesh(meshes.grottoAlgae, tex.algaeTex || tex.desertCanopy, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      if (meshes.grottoLakeRelics) drawMesh(meshes.grottoLakeRelics, tex.ralinePipe || tex.ancientBronze, id, 1, 0, 0, [0, 0], [0.82, 0.88, 0.96], 0, null, 'rust');
      drawGlbBatches('grottoBedRocks', grottoBedRockBatches, tex.stoneGray || tex.stone, { pbr: 'stone' });
      drawMesh(meshes.grottoWalls, tex.mossRock, id, 1, 0, 0, [0, 0], [0.64, 0.72, 0.92], 0, null, 'stone', 'displacement');
      if (meshes.grottoCeiling) drawMesh(meshes.grottoCeiling, tex.mossRock, id, 1, 0, 0, [0, 0], [0.48, 0.58, 0.80]);
      if (meshes.grottoStalactites) drawMesh(meshes.grottoStalactites, tex.mossRock, id, 1, 0, 0, [0, 0], [0.66, 0.74, 0.92]);
      if (meshes.grottoCeilCrystals) drawMesh(meshes.grottoCeilCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], [0.85, 1.48, 1.95]);
      drawMesh(meshes.grottoCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], [0.92, 1.48, 1.88]);
      drawMesh(meshes.grottoFactory, tex.ralineMetal || tex.ruinStone, id, 1, 0, 0, [0, 0], [0.98, 1.0, 0.96]);
      if (meshes.grottoPipes) drawMesh(meshes.grottoPipes, tex.ralinePipe || tex.ancientBronze, id, 1, 0, 0, [0, 0], [0.95, 1.02, 0.98], 0, null, 'rust', 'peeling_paint');
      if (meshes.grottoDoorGlow) {
        const doorTint = game.grottoFactoryPowered ? [0.48, 1.65, 1.55] : [1.35, 1.02, 0.52];
        drawMesh(meshes.grottoDoorGlow, tex.lantern, id, 1, 0, 0, [0, 0], doorTint);
      }
      if (meshes.grottoBridgeDeck) drawMesh(meshes.grottoBridgeDeck, tex.ralineGrate || tex.ruinStone, id, 1, 0, 0, [0, 0], [0.96, 1.0, 0.96]);
      if (meshes.grottoBridgeRails) drawMesh(meshes.grottoBridgeRails, tex.ralineMetal || tex.ancientBronze, id, 1, 0, 0, [0, 0], [0.94, 1.02, 0.96]);
      if (meshes.grottoIsland) drawMesh(meshes.grottoIsland, tex.mossRock, id, 1, 0, 0, [0, 0], [0.68, 0.76, 0.90]);
      if (meshes.grottoTerminal) {
        const termTint = game.grottoFactoryPowered ? [0.62, 1.38, 1.32] : [0.92, 1.02, 0.98];
        drawMesh(meshes.grottoTerminal, tex.ralineMetal || tex.ancientBronze, id, 1, 0, 0, [0, 0], termTint);
      }
      const levTint = game.grottoFactoryPowered ? [0.45, 1.45, 1.35] : [1.25, 0.82, 0.35];
      drawMesh(meshes.grottoFactoryLever, tex.ancientBronze, id, 1, 0, 0, [0, 0], levTint);
      const spotTint = game.grottoFactoryPowered ? [1.45, 1.42, 0.92] : [0.55, 0.58, 0.68];
      drawMesh(meshes.grottoSpotlights, tex.lantern, id, 1, 0, 0, [0, 0], spotTint);
      // Spinning bronze facade gear (spins when factory is powered ON)
      if (meshes.tbStage7Rotor) {
        const gearAng = game.grottoFactoryPowered ? t * 2.15 : 0.35;
        const gearMat = M.mul(M.tr(9.5, 4.18, -5.32), M.mul(M.rz(gearAng), M.sc(2.65, 2.65, 1.8)));
        const gearTint = game.grottoFactoryPowered ? [1.28, 1.10, 0.72] : [0.58, 0.54, 0.48];
        drawMesh(meshes.tbStage7Rotor, tex.ancientBronze, gearMat, 1, 0, 0, [0, 0], gearTint);
      }
      // Compact corner factory warning/status lights (alpha-blended so they never render as opaque disks)
      [6.2, 12.8].forEach((lxF, li) => {
        const pulseF = game.grottoFactoryPowered
          ? (0.45 + 0.55 * Math.sin(t * 5.2 + li * Math.PI))
          : 0.25;
        const colF = game.grottoFactoryPowered
          ? (li === 0 ? [1.0, 0.62, 0.20] : [0.22, 0.98, 1.0])
          : [0.85, 0.52, 0.18];
        const bMat = M.mul(M.tr(lxF, 5.18, -5.35), M.mul(M.ry(Math.atan2(ex - lxF, ez - (-5.35))), M.sc(0.58, 0.58, 1)));
        drawMesh(meshes.skyQuad, tex.glowOrb, bMat, 0.32 + 0.36 * pulseF, 0, 0, [0, 0], colF);
        const coreMat = M.mul(M.tr(lxF, 5.18, -5.32), M.mul(M.ry(Math.atan2(ex - lxF, ez - (-5.32))), M.sc(0.22, 0.22, 1)));
        drawMesh(meshes.skyQuad, tex.star, coreMat, 0.55 + 0.40 * pulseF, 0, 0, [0, 0], colF);
      });
      drawMesh(meshes.grottoDock, tex.mossRock, id, 1, 0, 0, [0, 0], [0.62, 0.70, 0.90]);
      if (meshes.grottoCaveGlow) {
        const cgPulse = 0.92 + 0.14 * Math.sin(t * 2.4);
        drawMesh(meshes.grottoCaveGlow, tex.robotCore, id, 1, 0, 0, [0, 0], [0.55 * cgPulse, 1.32 * cgPulse, 1.55 * cgPulse]);
      }
      const cgSpots = Array.isArray(game.collectedGrottoSpots) ? game.collectedGrottoSpots : [];
      GROTTO_CRYSTAL_SPOTS.forEach((gs, gi) => {
        if (cgSpots.includes(gi)) return;
        const rMatG = M.mul(M.tr(gs[0], gs[1] + 0.38 + Math.sin(t * 2.8 + gi) * 0.12, gs[2]), M.ry(t * 1.4 + gi));
        drawMesh(meshes.relicCrystal, tex.robotCore, rMatG, 1, 0, 0, [0, 0], [0.75, 1.38, 1.55]);
      });
      const gBoatMat = buildLiveBoatMat();
      drawActiveBoat(gBoatMat, [1.10, 0.96, 0.65], {
        speed: game.boat.speed || 0,
        yaw: game.boat.yaw || 0,
        vx: game.boat.vx || 0,
        vz: game.boat.vz || 0
      });
      getAmbientFloaters('celestial_grotto').forEach(fl => {
        if (fl.collected) return;
        const fMat = M.mul(M.tr(fl.x, 0.04 + (fl.bob || 0), fl.z), M.mul(M.ry(fl.rot || 0), M.mul(M.rx(fl.pitch || 0), M.rz(fl.roll || 0))));
        drawMesh(fl.kind === 'plank' ? meshes.floatingPlank : (meshes.driftwoodFloat || meshes.floatingPlank), tex.plank || tex.wood, fMat, 1, 0, 0, [0, 0], [0.76, 0.88, 1.02]);
      });
    } else if (isSanctuary()) {
      gl.uniform1f(loc.uFogStart, isRain ? 13.0 : 18.0); gl.uniform1f(loc.uFogEnd, isRain ? 36.0 : 52.0);
      drawMesh(meshes.sunkenFloor, tex.ground, id);
      if (meshes.sancAlgae) drawMesh(meshes.sancAlgae, tex.algaeTex || tex.desertCanopy, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      if (meshes.sancLakeRelics) drawMesh(meshes.sancLakeRelics, tex.ancientBronze, id, 1, 0, 0, [0, 0], [0.92, 0.88, 0.76], 0, null, 'brass');
      drawGlbBatches('sancBedRocks', sancBedRockBatches, tex.stoneGray || tex.stone, { pbr: 'stone' });
      drawMesh(meshes.sunkenCliffs, tex.mossRock, id);
      drawMesh(meshes.sunkenRuins, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      const bellRunesTint = (game.bellEvent.phase === 'TOLLING' || game.campaign.chronicleDone) ? [1.25, 1.38, 1.45] : [1, 1, 1];
      drawMesh(meshes.sunkenRunes, tex.runes, id, 1, 0, 0, [0, 0], bellRunesTint);
      drawMesh(meshes.sunkenCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], crystalTint);
      drawMesh(meshes.sunkenDockWood, tex.wood, id);
      drawMesh(meshes.sunkenDockLantern, tex.lantern, id, 1, 0, 0, [0, 0], [0.90 + 0.28 * lc.nightK, 0.85 + 0.11 * lc.nightK, 0.72 - 0.12 * lc.nightK]);
      const hasLegBell = game.fishes.some(f => f.isLegendary);
      const baseSway = Math.sin(t * 1.15) * (hasLegBell ? 0.14 : 0.045);
      const ritualSway = game.bellEvent.phase === 'TOLLING' ? Math.sin(t * 9.5) * game.bellEvent.swayAmp : 0;
      const bellSway = baseSway + ritualSway;
      const bellMat = M.mul(M.tr(BELL_TOWER_POS.x, BELL_TOWER_POS.y, BELL_TOWER_POS.z), M.rz(bellSway));
      drawMesh(meshes.sunkenBellBronze, tex.ancientBronze, bellMat);
      drawMesh(meshes.sunkenBellChime, tex.ancientBronze, id);
      const chimeOrbTint = (game.bellEvent.phase === 'TOLLING' || game.campaign.bellRung) ? [1.35, 1.18, 0.55] : [0.35, 1.15, 1.18];
      drawMesh(meshes.sunkenBellChimeOrb, tex.robotCore, M.tr(0, Math.sin(t * 3.2) * 0.05, 0), 1, 0, 0, [0, 0], chimeOrbTint);
      const sonarHitsNow = Array.isArray(game.searchMarkers) ? game.searchMarkers : [];
      if (sonarHitsNow.some(m => Math.hypot(m.x - BELL_CHIME_POS.x, m.z - BELL_CHIME_POS.z) < 2.2)) {
        const bellIconY = BELL_CHIME_POS.y + 1.05 + Math.sin(t * 3.0) * 0.08;
        const bellIconYaw = Math.atan2(ex - BELL_CHIME_POS.x, ez - BELL_CHIME_POS.z);
        drawMesh(meshes.shopIcon, tex.bellIcon, M.mul(M.tr(BELL_CHIME_POS.x, bellIconY, BELL_CHIME_POS.z), M.ry(bellIconYaw)), 1, 1);
      }
      getActiveExploreRelics().forEach(rel => {
        const ry = (rel.spot.y || 0.42) + 0.48 + Math.sin(t * 2.8) * 0.12;
        const rMat = M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(t * 1.45));
        drawMesh(meshes.relicCrystal, tex.robotCore, rMat, 1, 0, 0, [0, 0], [1.18, 0.78, 1.35]);
        drawMesh(meshes.relicRing, tex.ancientBronze, M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(-t * 1.9)));
      });
      if (!hasArtifact('voltaic_coil')) {
        const ay = SANCTUARY_SHOCK_ARTIFACT_POS.y + 0.36 + Math.sin(t * 3.4) * 0.10;
        const aMat = M.mul(M.tr(SANCTUARY_SHOCK_ARTIFACT_POS.x, ay, SANCTUARY_SHOCK_ARTIFACT_POS.z), M.ry(t * 2.1));
        drawMesh(meshes.relicCrystal, tex.robotCore, aMat, 1, 0, 0, [0, 0], [0.42, 1.25, 1.55]);
        drawMesh(meshes.relicRing, tex.ancientBronze, M.mul(M.tr(SANCTUARY_SHOCK_ARTIFACT_POS.x, ay, SANCTUARY_SHOCK_ARTIFACT_POS.z), M.ry(-t * 2.6)));
      }
      if (!game.campaign.ruinSteleRead && sonarHitsNow.some(m => Math.hypot(m.x - RUIN_CLUE_POS.x, m.z - RUIN_CLUE_POS.z) < 2.2)) {
        const steleIconY = RUIN_CLUE_POS.y + 1.35 + Math.sin(t * 2.8) * 0.07;
        const steleIconYaw = Math.atan2(ex - RUIN_CLUE_POS.x, ez - RUIN_CLUE_POS.z);
        drawMesh(meshes.shopIcon, tex.clueIcon, M.mul(M.tr(RUIN_CLUE_POS.x, steleIconY, RUIN_CLUE_POS.z), M.ry(steleIconYaw)), 1, 1);
      }

      const liveBoatMat = buildLiveBoatMat();
      drawActiveBoat(liveBoatMat, [0.85 + 0.35 * lc.nightK, 0.82 + 0.14 * lc.nightK, 0.74 - 0.12 * lc.nightK], {
        speed: game.boat.speed || 0,
        yaw: game.boat.yaw || 0,
        vx: game.boat.vx || 0,
        vz: game.boat.vz || 0
      });

      getAmbientFloaters('sunken_bell').forEach(fl => {
        if (fl.collected) return;
        const fMat = M.mul(M.tr(fl.x, 0.04 + (fl.bob || 0), fl.z), M.mul(M.ry(fl.rot || 0), M.mul(M.rx(fl.pitch || 0), M.rz(fl.roll || 0))));
        drawMesh(fl.kind === 'plank' ? meshes.floatingPlank : (meshes.driftwoodFloat || meshes.floatingPlank), tex.plank || tex.wood, fMat, 1, 0, 0, [0, 0], [0.92, 0.90, 0.82]);
      });

      // Boias e Pilares da Passagem de Retorno -> Area 1.0
      [[SANCTUARY_RETURN_PASSAGE.x - 1.65, SANCTUARY_RETURN_PASSAGE.z], [SANCTUARY_RETURN_PASSAGE.x + 1.65, SANCTUARY_RETURN_PASSAGE.z]].forEach(([px, pz], pi) => {
        if (meshes.passagePillarStone) {
          const pMat = M.tr(px, 0.0, pz);
          drawMesh(meshes.passagePillarStone, tex.ruinStone, pMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
          const gPulseP = 0.86 + 0.24 * Math.sin(t * 3.4 + pi);
          drawMesh(meshes.passagePillarGlow, tex.lantern, pMat, 1, 0, 0, [0, 0], [1.15 * gPulseP, 0.92 * gPulseP, 0.42]);
        }
      });
      [[SANCTUARY_RETURN_PASSAGE.x - 1.35, SANCTUARY_RETURN_PASSAGE.z], [SANCTUARY_RETURN_PASSAGE.x + 1.35, SANCTUARY_RETURN_PASSAGE.z]].forEach(([bx, bz], bi) => {
        const agB = sampleWaterAgitation('sunken_bell', bx, bz, t, game.boat);
        const wK = 1 + agB.windK + agB.wakeK * 1.8;
        const bBob = Math.sin(t * 2.5 + bi * 1.4) * 0.04 * wK;
        const bTilt = Math.sin(t * 1.9 + bi) * 0.06 * wK;
        const bMat = M.mul(M.tr(bx, 0.08 + bBob, bz), M.mul(M.rx(Math.cos(t * 1.7 + bi) * 0.04 * wK), M.rz(bTilt)));
        drawMesh(meshes.passageBuoyWood, tex.wood, bMat);
        const gPulse = 0.88 + 0.24 * Math.sin(t * 4.2 + bi);
        drawMesh(meshes.passageBuoyGlow, tex.lantern, bMat, 1, 0, 0, [0, 0], [1.15 * gPulse, 0.92 * gPulse, 0.42]);
      });

      // Bloco 3.2: Nova Ilha Acampamento na Área 1.1 (deck, barraca, fogueira, lanterna alta e quadro de dicas)
      if (meshes.sancIslandBase) {
        drawMesh(meshes.sancIslandBase, tex.sand, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, [0.84, 0.0, 0.25, isRain ? 0.68 : 0.14], 'terrain_splat');
        drawMesh(meshes.sancIslandGrass, tex.desertCanopy || tex.pine, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
        drawMesh(meshes.sancIslandDeck, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        drawMesh(meshes.sancIslandBeaconPost, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        drawMesh(meshes.sancIslandBeaconOrb, tex.lantern, id, 1, 0, 0, [0, 0], [1.05 + 0.25 * lc.nightK, 0.88 + 0.10 * lc.nightK, 0.46]);
        drawMesh(meshes.sancIslandTent, tex.tent, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
        drawMesh(meshes.sancIslandTentInt, tex.tentDark, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
        drawMesh(meshes.sancIslandTentPoles, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        drawMesh(meshes.sancIslandFireStone, tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        drawMesh(meshes.sancIslandFireLogs, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        drawMesh(meshes.sancIslandTripod, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
        drawMesh(meshes.sancIslandPot, tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'rust');
        drawMesh(meshes.sancIslandBoard, tex.trophyPlaqueTex || tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        const sfYaw = Math.atan2(ex - SANCTUARY_CAMPFIRE_POS.x, ez - SANCTUARY_CAMPFIRE_POS.z);
        const sfTex = (Math.floor(t * 8) % 2 === 0) ? tex.flame0 : tex.flame1;
        const sfSc = 0.88 + Math.sin(t * 16) * 0.08;
        drawMesh(meshes.flameQuad, sfTex, M.mul(M.tr(SANCTUARY_CAMPFIRE_POS.x, SANCTUARY_CAMPFIRE_POS.y + 0.16, SANCTUARY_CAMPFIRE_POS.z), M.mul(M.ry(sfYaw), M.sc(sfSc, sfSc, 1))), 1, 1);
      }
    } else {
      // 1b. Multi-Layer Filgaia World Horizon (Far Mountain Chains -> Asymmetric Mesas & Arches -> Valley Mist)
      const distTint = lc.distTint;
      const farTint = [
        distTint[0] * 0.72 + lc.fog[0] * 0.28,
        distTint[1] * 0.72 + lc.fog[1] * 0.28,
        distTint[2] * 0.72 + lc.fog[2] * 0.28
      ];
      const midTint = [
        distTint[0] * 0.86 + 0.14,
        distTint[1] * 0.86 + 0.14,
        distTint[2] * 0.86 + 0.14
      ];
      // Far Layer (82-120m): blends gently into sky scattering without double-fog flattening
      gl.uniform1f(loc.uFogStart, 58.0); gl.uniform1f(loc.uFogEnd, isRain ? 112.0 : 195.0);
      if (meshes.canyonHorizonFar) drawMesh(meshes.canyonHorizonFar, tex.distantHaze, id, 1, 0, 0, [0, 0], farTint, 0, null, 'stone', 'horizon_layer');
      drawMesh(meshes.horizonMesas, tex.distantHaze, id, 1, 0, 0, [0, 0], farTint, 0, null, 'stone', 'horizon_layer');
      // Mid Layer (28-56m): eroded arches, valleys, distant towers & windmills
      gl.uniform1f(loc.uFogStart, 32.0); gl.uniform1f(loc.uFogEnd, isRain ? 68.0 : 128.0);
      drawMesh(meshes.horizonMonuments, tex.distantHaze, id, 1, 0, 0, [0, 0], midTint, 0, null, 'stone', 'horizon_layer');
      if (meshes.canyonHorizonMid) drawMesh(meshes.canyonHorizonMid, tex.distantHaze, id, 1, 0, 0, [0, 0], midTint, 0, null, 'stone', 'horizon_layer');
      if (meshes.canyonBuriedGolem) drawMesh(meshes.canyonBuriedGolem, tex.rust, id, 1, 0, 0, [0, 0], midTint, 0, null, 'metal', 'horizon_layer');
      // Rotating Distant Frontier Windmills
      if (meshes.windmillBlades && meshes.windmillSailCloth) {
        const dwmAng = game.wind.wmAngle || 0;
        [
          [33.4, 6.2, -9.5, -Math.PI / 2, 1.35, 0.0],
          [39.4, 7.0, 10.5, -Math.PI / 2 + 0.35, 1.42, 1.6]
        ].forEach(([wx, wy, wz, wyaw, wsc, ph]) => {
          const dwmMat = M.mul(M.tr(wx, wy, wz), M.mul(M.ry(wyaw), M.mul(M.rz(dwmAng * 0.82 + ph), M.sc(wsc, wsc, wsc))));
          drawMesh(meshes.windmillBlades, tex.wood, dwmMat, 1, 0, 0, [0, 0], midTint, 0, null, 'wood', 'horizon_layer');
          drawMesh(meshes.windmillSailCloth, tex.windmillSailTex || tex.tent, dwmMat, 1, 0, 0, [0, 0], midTint, 0, null, 'cloth', 'horizon_layer');
        });
      }
      // Subtle Night/Dusk Leyline, Passages & Buried Golem Core Glow
      if (meshes.canyonHorizonGlow) {
        const hGlow = (0.04 + 0.74 * lc.nightK) * (0.85 + 0.15 * Math.sin(t * 2.2));
        drawMesh(meshes.canyonHorizonGlow, tex.robotCore, id, 1, hGlow, 0, [0, 0], [0.45 * hGlow + 0.35, 0.95, 1.0], 0, null, null, 'horizon_layer');
      }
      // Distant Animated Waterfalls & Drifting Gorge Mist Bands
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      if (meshes.canyonDistWaterfalls) {
        drawMesh(meshes.canyonDistWaterfalls, tex.waterfall, id, 0.82, 0.15, 0, [0, -((t * 0.65) % 1.0)], midTint);
      }
      gl.depthMask(false);
      const mistCol = [lc.fog[0] * 0.82 + 0.18, lc.fog[1] * 0.82 + 0.18, lc.fog[2] * 0.82 + 0.16];
      [
        [-5.2 + Math.sin(t * 0.09) * 3.5, 4.8, -36.5, 28.0, 6.2, 0.22],
        [-2.0 + Math.cos(t * 0.07) * 3.0, 4.2, 34.5, 26.0, 5.6, 0.20],
        [34.5, 4.0, -2.0 + Math.sin(t * 0.08) * 3.2, 22.0, 5.0, 0.16],
        [-47.5, 4.4, 3.0 + Math.cos(t * 0.08) * 3.0, 24.0, 5.4, 0.17]
      ].forEach(([mx, my, mz, mw, mh, ma]) => {
        const mYaw = Math.atan2(ex - mx, ez - mz);
        drawMesh(meshes.skyQuad, tex.cloud, M.mul(M.tr(mx, my, mz), M.mul(M.ry(mYaw), M.sc(mw, mh, 1))), ma * (isRain ? 1.25 : 1.0), 0, 0, [0, 0], mistCol);
      });
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.uniform1f(loc.uFogStart, isRain ? 16.0 : 22.0); gl.uniform1f(loc.uFogEnd, isRain ? 46.0 : 66.0);

      drawMesh(meshes.canyon, tex.sand, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      drawMesh(meshes.ground, tex.ground, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, [0.84, 0.0, 0.25, isRain ? 0.68 : 0.14], 'terrain_splat');
      if (meshes.canyonLakebed) drawMesh(meshes.canyonLakebed, tex.sand, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, [0.78, 0.0, 0.24, 0.35], 'terrain_splat');
      if (meshes.canyonAlgae) drawMesh(meshes.canyonAlgae, tex.algaeTex || tex.desertCanopy, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      if (meshes.canyonReeds) drawMesh(meshes.canyonReeds, tex.algaeTex || tex.desertCanopy, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      if (meshes.canyonWetMoss) drawMesh(meshes.canyonWetMoss, tex.wcFoliage || tex.desertCanopy, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      if (meshes.canyonLakeRelics) drawMesh(meshes.canyonLakeRelics, tex.ruinStone, id, 1, 0, 0, [0, 0], [0.92, 0.88, 0.82], 0, null, 'stone');
      if (meshes.canyonLakeRelicsMetal) drawMesh(meshes.canyonLakeRelicsMetal, tex.ancientBronze, id, 1, 0, 0, [0, 0], [0.95, 0.90, 0.82], 0, null, 'brass');
      drawGlbBatches('canyonRocks', canyonRockBatches, tex.stoneGray || tex.stone, { pbr: 'stone' });
      drawGlbBatches('canyonBedRocks', canyonBedRockBatches, tex.stoneGray || tex.stone, { pbr: 'stone' });
      drawGlbBatches('canyonFlora', canyonFloraBatches, tex.wcFoliage || tex.desertCanopy, { pbr: 'foliage' });
      if (lakeEcosystem && RenderMod.drawInstancedBatch && meshes.lakeMinnow) {
        const minnowInst = [];
        for (let fi = 0; fi < lakeEcosystem.minnows.length; fi++) {
          const mf = lakeEcosystem.minnows[fi];
          if (mf.visAlpha <= 0.02) continue;
          const sc = mf.scale * mf.visAlpha;
          const wiggleSpd = mf.fleeTimer > 0 ? 18.0 : 10.5;
          const wiggle = Math.sin(t * wiggleSpd + mf.phase) * (mf.fleeTimer > 0 ? 0.24 : 0.14);
          const yaw = Math.atan2(-mf.vz, mf.vx) + wiggle;
          minnowInst.push({
            mat: M.mul(M.tr(mf.x, mf.y, mf.z), M.mul(M.ry(yaw), M.sc(sc, sc, sc))),
            tint: mf.tint
          });
        }
        for (let li = 0; li < lakeEcosystem.surfaceLeaps.length; li++) {
          const lp = lakeEcosystem.surfaceLeaps[li];
          if (!lp.active) continue;
          const sc = lp.scale * 1.15;
          minnowInst.push({
            mat: M.mul(M.tr(lp.x, lp.y, lp.z), M.mul(M.ry(lp.yaw), M.mul(M.rz(lp.pitch), M.sc(sc, sc, sc)))),
            tint: [0.96, 1.0, 1.0]
          });
        }
        if (minnowInst.length > 0) {
          RenderMod.drawInstancedBatch(_renderCtx(), 'lakeMinnows', meshes.lakeMinnow, tex.wcFoliage || tex.sand, minnowInst, { pbr: 'foliage' });
        }
      }
      if (lakeEcosystem && RenderMod.drawInstancedBatch && meshes.lakeCrab) {
        const crabInst = [];
        for (let ci = 0; ci < lakeEcosystem.crabs.length; ci++) {
          const cr = lakeEcosystem.crabs[ci];
          if (cr.visAlpha <= 0.02) continue;
          const sc = cr.visAlpha;
          crabInst.push({
            mat: M.mul(M.tr(cr.x, cr.y, cr.z), M.mul(M.ry(cr.yaw), M.sc(sc, sc, sc))),
            tint: [1.0, 0.94, 0.88]
          });
        }
        if (crabInst.length > 0) {
          RenderMod.drawInstancedBatch(_renderCtx(), 'lakeCrabs', meshes.lakeCrab, tex.wcFoliage || tex.sand, crabInst, { pbr: 'stone' });
        }
      }
      drawMesh(meshes.abyssRuins, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      {
        const runePulse = (0.58 + 0.52 * lc.nightK) * (0.90 + 0.10 * Math.sin(t * 2.1));
        const runeTint = [0.54 * runePulse, 1.02 * runePulse, 1.10 * runePulse];
        drawMesh(meshes.runes, tex.runes, id, 1, 0, 0, [0, 0], [0.84 + 0.12 * lc.nightK, 0.92 + 0.08 * lc.nightK, 0.98 + 0.10 * lc.nightK], 0, null, 'stone');
        if (meshes.canyonRuinSandstone) drawMesh(meshes.canyonRuinSandstone, tex.ruinSandstone || tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
        if (meshes.canyonRuinBronze) drawMesh(meshes.canyonRuinBronze, tex.ancientBronze || tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass', 'peeling_paint');
        if (meshes.canyonRuinRunes) drawMesh(meshes.canyonRuinRunes, tex.runes, id, 1, 0, 0, [0, 0], runeTint, 0, null, 'crystal');
        if (meshes.canyonRuinFlora) drawMesh(meshes.canyonRuinFlora, tex.wcFoliage || tex.desertCanopy || tex.pine, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      }
      drawMesh(meshes.etherCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], crystalTint, 0, null, 'crystal');
      drawMesh(meshes.pier, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.pierWetWood) drawMesh(meshes.pierWetWood, tex.pierWetWoodTex || tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, [0.30, 0.04, 0.48, 0.84]);
      if (meshes.pierPlanks) drawMesh(meshes.pierPlanks, tex.plank || tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.pierRocks) drawMesh(meshes.pierRocks, tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      drawMesh(meshes.pierRope, tex.rope, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      if (meshes.pierMoorRope && !game.canyonBoatMode && game.woodBoatRepaired) {
        const ropeBob = Math.sin(t * 2.3 + 0.4) * (0.012 + (game.wind ? game.wind.strength : 0.4) * 0.008);
        drawMesh(meshes.pierMoorRope, tex.rope, M.tr(0, ropeBob, 0), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      }
      drawMesh(meshes.bucket, tex.bucket, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      drawMesh(meshes.rust, tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal', 'peeling_paint');
      drawMesh(meshes.lantern, tex.lantern, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (game.canyonBoatMode) {
        const liveBoatMatC = buildLiveBoatMat();
        drawActiveBoat(liveBoatMatC, [0.85 + 0.30 * lc.nightK, 0.80 + 0.15 * lc.nightK, 0.72 - 0.10 * lc.nightK], {
          speed: game.boat.speed || 0,
          yaw: game.boat.yaw || 0,
          vx: game.boat.vx || 0,
          vz: game.boat.vz || 0
        });
      } else if (!game.woodBoatRepaired) {
        const brokenMat = M.mul(M.tr(BOAT_POS.x, BOAT_POS.y - 0.05 + boatBob * 0.6, BOAT_POS.z), M.mul(M.ry(0.14), M.mul(M.rx(boatPitch + 0.06), M.rz(0.14 + boatRoll))));
        drawMesh(meshes.boatBrokenHull, tex.boatWoodWc || tex.wood, brokenMat, 1, 0, 0, [0, 0], [0.76, 0.72, 0.68], 0, null, 'wood', 'peeling_paint');
      } else {
        const boatMat = M.mul(M.tr(BOAT_POS.x, BOAT_POS.y + boatBob, BOAT_POS.z), M.mul(M.ry(0.06), M.mul(M.rx(boatPitch), M.rz(boatRoll))));
        drawActiveBoat(boatMat, [0.85 + 0.30 * lc.nightK, 0.80 + 0.15 * lc.nightK, 0.72 - 0.10 * lc.nightK], {
          docked: true,
          yaw: 0.06
        });
      }
      if (!game.woodBoatRepaired && Array.isArray(game.floatingPlanks) && meshes.floatingPlank) {
        const plankInst = new Array(game.floatingPlanks.length);
        for (let pi = 0; pi < game.floatingPlanks.length; pi++) {
          const p = game.floatingPlanks[pi];
          const pBob = p.bob !== undefined ? p.bob : Math.sin(t * 2.6 + (p.phase || pi)) * 0.032;
          const pPitch = p.pitch || 0;
          const pRoll = p.roll !== undefined ? p.roll : Math.sin(t * 2.1 + pi) * 0.08;
          plankInst[pi] = {
            mat: M.mul(M.tr(p.x, 0.04 + pBob, p.z), M.mul(M.ry(p.rot || 0), M.mul(M.rx(pPitch), M.rz(pRoll)))),
            tint: [1.12, 0.96, 0.74]
          };
        }
        if (plankInst.length > 0) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'floatingPlanks', meshes.floatingPlank, tex.plank || tex.wood, plankInst, { pbr: 'wood' });
          } else {
            plankInst.forEach(it => drawMesh(meshes.floatingPlank, tex.plank || tex.wood, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'wood'));
          }
        }
      }
      {
        const canyonFloaters = getAmbientFloaters('canyon');
        const flPlankInst = [];
        const flDriftInst = [];
        const flLeafInst = [];
        const flDebrisInst = [];
        const flLotusInst = [];
        for (let fi = 0; fi < canyonFloaters.length; fi++) {
          const fl = canyonFloaters[fi];
          if (fl.collected) continue;
          const sc = fl.scale || 1.0;
          const yBase = (fl.kind === 'leaf' || fl.kind === 'lotus_flower') ? 0.024 : 0.04;
          const fMat = M.mul(
            M.tr(fl.x, yBase + (fl.bob || 0), fl.z),
            M.mul(M.ry(fl.rot || 0), M.mul(M.rx(fl.pitch || 0), M.mul(M.rz(fl.roll || 0), M.sc(sc, sc, sc))))
          );
          const item = { mat: fMat, tint: fl.tint || [1.02, 0.92, 0.76] };
          if (fl.kind === 'leaf' && meshes.lakeLeaf) flLeafInst.push(item);
          else if (fl.kind === 'debris' && meshes.lakeDebris) flDebrisInst.push(item);
          else if (fl.kind === 'lotus_flower' && meshes.lakeLotusFlower) flLotusInst.push(item);
          else if (fl.kind === 'plank' || !meshes.driftwoodFloat) flPlankInst.push(item);
          else flDriftInst.push(item);
        }
        if (flPlankInst.length > 0 && meshes.floatingPlank) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'ambientFloatPlanks', meshes.floatingPlank, tex.plank || tex.wood, flPlankInst, { pbr: 'wood' });
          } else {
            flPlankInst.forEach(it => drawMesh(meshes.floatingPlank, tex.plank || tex.wood, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'wood'));
          }
        }
        if (flDriftInst.length > 0 && meshes.driftwoodFloat) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'ambientDriftwood', meshes.driftwoodFloat, tex.plank || tex.wood, flDriftInst, { pbr: 'wood' });
          } else {
            flDriftInst.forEach(it => drawMesh(meshes.driftwoodFloat, tex.plank || tex.wood, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'wood'));
          }
        }
        if (flLeafInst.length > 0 && meshes.lakeLeaf) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'ambientFloatLeaves', meshes.lakeLeaf, tex.wcFoliage || tex.desertCanopy, flLeafInst, { pbr: 'foliage' });
          } else {
            flLeafInst.forEach(it => drawMesh(meshes.lakeLeaf, tex.wcFoliage || tex.desertCanopy, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'foliage'));
          }
        }
        if (flDebrisInst.length > 0 && meshes.lakeDebris) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'ambientFloatDebris', meshes.lakeDebris, tex.plank || tex.wood, flDebrisInst, { pbr: 'wood' });
          } else {
            flDebrisInst.forEach(it => drawMesh(meshes.lakeDebris, tex.plank || tex.wood, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'wood'));
          }
        }
        if (flLotusInst.length > 0 && meshes.lakeLotusFlower) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'ambientFloatLotus', meshes.lakeLotusFlower, tex.wcFoliage || tex.sand, flLotusInst, { pbr: 'foliage' });
          } else {
            flLotusInst.forEach(it => drawMesh(meshes.lakeLotusFlower, tex.wcFoliage || tex.sand, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'foliage'));
          }
        }
      }
      // Pilares do Portal Sul -> Area 1.1 (arquitetura ancestral com contato na água e sinalização discreta)
      const southDistNow = Math.hypot(refFocusX - CANYON_SOUTH_PASSAGE.x, refFocusZ - CANYON_SOUTH_PASSAGE.z);
      const southProxK = Math.max(0, 1.0 - southDistNow / 7.5);
      if (meshes.passageFlankRuins) {
        drawMesh(meshes.passageFlankRuins, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      }
      [[CANYON_SOUTH_PASSAGE.x - 1.65, CANYON_SOUTH_PASSAGE.z], [CANYON_SOUTH_PASSAGE.x + 1.65, CANYON_SOUTH_PASSAGE.z]].forEach(([px, pz], pi) => {
        if (meshes.passagePillarStone) {
          const pMat = M.tr(px, 0.0, pz);
          drawMesh(meshes.passagePillarStone, tex.ruinStone, pMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
          if (meshes.passagePillarBronze) {
            drawMesh(meshes.passagePillarBronze, tex.ancientBronze, pMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          }
          const gPulseP = game.woodBoatRepaired
            ? ((0.76 + 0.42 * southProxK) + 0.22 * Math.sin(t * 3.4 + pi))
            : (0.34 + 0.14 * southProxK);
          drawMesh(meshes.passagePillarGlow, tex.robotCore, pMat, 1, game.woodBoatRepaired ? (0.72 + 0.28 * southProxK) : 0.35, 0, [0, 0], [0.34 * gPulseP, 1.12 * gPulseP, 1.24 * gPulseP], 0, null, 'crystal');
        }
      });
      if (game.woodBoatRepaired) {
        // Ondulações sutis de contato nos pilares do Portal Sul
        game._southContactT = (game._southContactT || 0) - rawDt;
        if (game._southContactT <= 0 && southDistNow < 13.5) {
          game._southContactT = 1.15;
          pushWaterImpulse(CANYON_SOUTH_PASSAGE.x - 1.65, CANYON_SOUTH_PASSAGE.z, 0.18, 0.85);
          pushWaterImpulse(CANYON_SOUTH_PASSAGE.x + 1.65, CANYON_SOUTH_PASSAGE.z, 0.18, 0.85);
        }
        // Sinalização discreta sobre o canal central ao se aproximar do portal
        if (southProxK > 0.04 && meshes.relicRing) {
          const ringPulse = 1.0 + 0.08 * Math.sin(t * 3.0);
          const ringMat = M.mul(M.tr(CANYON_SOUTH_PASSAGE.x, 0.105, CANYON_SOUTH_PASSAGE.z), M.mul(M.ry(t * 0.45), M.sc(ringPulse, 1, ringPulse)));
          drawMesh(meshes.relicRing, tex.robotCore, ringMat, Math.min(0.65, 0.18 + southProxK * 0.45), 0.9, 0, [0, 0], [0.34, 0.96, 1.05]);
        }
        // Boias da Passagem Sul -> Area 1.1 (reagindo à marola local)
        [[CANYON_SOUTH_PASSAGE.x - 1.35, CANYON_SOUTH_PASSAGE.z], [CANYON_SOUTH_PASSAGE.x + 1.35, CANYON_SOUTH_PASSAGE.z]].forEach(([bx, bz], bi) => {
          const agB = sampleWaterAgitation('canyon', bx, bz, t, isSailingBoat() ? game.boat : null);
          const wK = 1 + agB.windK + agB.wakeK * 1.8;
          const bBob = Math.sin(t * 2.5 + bi * 1.4) * 0.04 * wK;
          const bTilt = Math.sin(t * 1.9 + bi) * 0.06 * wK;
          const bMat = M.mul(M.tr(bx, 0.08 + bBob, bz), M.mul(M.rx(Math.cos(t * 1.7 + bi) * 0.04 * wK), M.rz(bTilt)));
          drawMesh(meshes.passageBuoyWood, tex.wood, bMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          const gPulse = (0.86 + 0.28 * southProxK) + 0.22 * Math.sin(t * 4.2 + bi);
          drawMesh(meshes.passageBuoyGlow, tex.robotCore, bMat, 1, 0.85, 0, [0, 0], [0.38 * gPulse, 1.15 * gPulse, 1.25 * gPulse], 0, null, 'crystal');
        });
      }
      // Moonflow-inspired Area 1.0 Landmarks (Shrine Islet, Cloth Banner, Arches, West Wreck, Lotus & Pyreflies)
      if (meshes.canyonMoonIsletStone) {
        drawMesh(meshes.canyonMoonIsletStone, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
        drawMesh(meshes.canyonMoonIsletGround, tex.ground, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, [0.84, 0.0, 0.25, isRain ? 0.68 : 0.14], 'terrain_splat');
        drawMesh(meshes.canyonMoonIsletTrunk, tex.wood, id, 1, 0, 0, [0, 0], [0.92, 0.86, 0.78], 0, null, 'wood');
        drawMesh(meshes.canyonMoonIsletLeaves, tex.desertCanopy || tex.pine, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
        if (RenderMod.stepAndDrawCloth) {
          const wMulM = Math.max(0.6, game.wind.strength || 1.0);
          RenderMod.stepAndDrawCloth(_renderCtx(), 'moonIsletFlag', tex.tentFlagTex || tex.guildFlagTex, {
            cols: 5, rows: 3, width: 0.92, height: 0.54,
            origin: [-16.8, 3.60, 1.60],
            dirX: 0.85, dirZ: 0.52,
            windX: (game.wind.dirX || -0.8) * 15 * wMulM,
            windZ: (game.wind.dirZ || 0.5) * 15 * wMulM,
            turbulence: 3.0 * wMulM,
            gravity: -3.0,
            tNow: t,
            alphaTest: 1
          });
        }
      }
      if (meshes.canyonMoonArches) drawMesh(meshes.canyonMoonArches, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      if (meshes.canyonMoonWreckWood) drawMesh(meshes.canyonMoonWreckWood, tex.wood, id, 1, 0, 0, [0, 0], [0.84, 0.78, 0.72], 0, null, 'wood', 'peeling_paint');
      if (meshes.canyonMoonWreckProps) drawMesh(meshes.canyonMoonWreckProps, tex.plank || tex.wood, id, 1, 0, 0, [0, 0], [0.90, 0.84, 0.76], 0, null, 'wood');
      if (meshes.canyonMoonLotusPads) drawMesh(meshes.canyonMoonLotusPads, tex.desertCanopy || tex.pine, id, 1, 0, 0, [0, 0], [0.85, 1.05, 0.78], 0, null, 'foliage');
      if (meshes.canyonMoonLotusGlow) {
        const lotusBoost = (0.55 + 0.85 * lc.nightK) * (0.85 + 0.15 * Math.sin(t * 2.6));
        drawMesh(meshes.canyonMoonLotusGlow, tex.robotCore, id, 1, 0, 0, [0, 0], [0.35 * lotusBoost, 1.15 * lotusBoost, 1.05 * lotusBoost]);
      }
      // Drifting Moonflow Pyrefly motes around the islet & arches
      const pfAlpha = (0.24 + 0.52 * lc.nightK) * (isRain ? 0.65 : 1.0);
      if (pfAlpha > 0.05) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
        [
          [-16.8, 1.4, 2.2], [-19.4, 1.8, 1.2], [-15.5, 0.9, 4.2], [-20.8, 1.2, 3.6],
          [-22.5, 1.6, -8.8], [-23.2, 2.2, -10.2], [-19.6, 1.1, -8.9],
          [-26.0, 1.4, 10.6], [-25.2, 1.9, 12.2], [-31.8, 1.1, -10.8]
        ].forEach(([px0, py0, pz0], pfi) => {
          const px = px0 + Math.sin(t * 0.85 + pfi * 1.7) * 0.65;
          const py = py0 + Math.sin(t * 1.35 + pfi * 2.3) * 0.35;
          const pz = pz0 + Math.cos(t * 0.75 + pfi * 1.3) * 0.65;
          const pSc = 0.24 + 0.10 * Math.sin(t * 3.8 + pfi);
          const pTint = (pfi % 2 === 0) ? [0.38, 0.98, 0.92] : [1.0, 0.88, 0.42];
          drawSkyBill(meshes.skyQuad, tex.glowOrb, px, py, pz, pSc, pSc, pfAlpha * (0.65 + 0.35 * Math.sin(t * 2.9 + pfi)), pTint);
        });
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-2.0, -2.0);
      drawMesh(meshes.campPath, tex.campPathTex || tex.stone, id, 1, 1, 0, [0, 0], [1, 1, 1], 0, null, [0.86, 0.0, 0.22, isRain ? 0.68 : 0.14], 'terrain_splat');
      if (meshes.campSoilPatches) drawMesh(meshes.campSoilPatches, tex.campDirtTex || tex.ground, id, 1, 0, 0, [0, 0], [0.86, 0.80, 0.74], 0, null, [0.84, 0.0, 0.25, isRain ? 0.68 : 0.14], 'terrain_splat');
      if (!(game.houseLv >= 1 && meshes.houseWalls)) {
        drawMesh(meshes.houseLotMarkers, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      } else {
        drawMesh(meshes.houseFloor, tex.plank || tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      if (!(game.houseLv >= 1 && meshes.houseWalls)) {
        if (meshes.houseLotStone) drawMesh(meshes.houseLotStone, tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        if (meshes.houseLotTools) drawMesh(meshes.houseLotTools, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
        if (meshes.houseLotGlow) drawMesh(meshes.houseLotGlow, tex.lantern, id, 1, 0, 0, [0, 0], [0.90 + 0.35 * lc.nightK, 0.80 + 0.16 * lc.nightK, 0.62 - 0.12 * lc.nightK]);
      }
      if (meshes.campMounds) drawMesh(meshes.campMounds, tex.sand, id, 1, 0, 0, [0, 0], [1.08, 0.96, 0.88], 0, null, [0.84, 0.0, 0.25, isRain ? 0.68 : 0.14], 'terrain_splat');
      if (meshes.smallPebble) {
        const pebbles = getTrailPebbles();
        if (RenderMod.drawInstancedBatch && pebbles.length > 0) {
          const pebbleInst = new Array(pebbles.length);
          for (let pi = 0; pi < pebbles.length; pi++) {
            const p = pebbles[pi];
            pebbleInst[pi] = {
              mat: M.mul(
                M.tr(p.x, p.y + (p.hopY || 0), p.z),
                M.mul(M.ry(p.rot), M.mul(M.rx(p.tiltX || 0), M.mul(M.rz(p.tiltZ || 0), M.sc(p.rx, p.ry, p.rz))))
              ),
              tint: p.tint
            };
          }
          RenderMod.drawInstancedBatch(_renderCtx(), 'trailPebbles', meshes.smallPebble, tex.stoneGray || tex.stone, pebbleInst, { pbr: 'stone' });
        } else {
          for (let pi = 0; pi < pebbles.length; pi++) {
            const p = pebbles[pi];
            const pMat = M.mul(
              M.tr(p.x, p.y + (p.hopY || 0), p.z),
              M.mul(M.ry(p.rot), M.mul(M.rx(p.tiltX || 0), M.mul(M.rz(p.tiltZ || 0), M.sc(p.rx, p.ry, p.rz))))
            );
            drawMesh(meshes.smallPebble, tex.stone, pMat, 1, 0, 0, [0, 0], p.tint);
          }
        }
      }
      drawMesh(meshes.campPathTrim, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.campSignFaces) drawMesh(meshes.campSignFaces, tex.campSignTex || tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.campSignBrass) drawMesh(meshes.campSignBrass, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (game.houseLv >= 1 && meshes.houseWalls) {
        const isHouseLv2 = game.houseLv >= 2;
        if (meshes.houseStone) drawMesh(meshes.houseStone, tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
        drawMesh(meshes.houseWalls, tex.housePlankTex || tex.wood, id, 1, 0, 0, [0, 0], isHouseLv2 ? [0.94, 0.98, 1.04] : [1, 1, 1], 0, null, 'wood');
        if (meshes.housePeelTrim) drawMesh(meshes.housePeelTrim, tex.housePlankTex || tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood', 'peeling_paint');
        drawMesh(meshes.houseRoof, isHouseLv2 ? (tex.ralineMetal || tex.houseShingleTex || tex.stone) : (tex.houseShingleTex || tex.stone), id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, isHouseLv2 ? 'metal' : 'stone');
        drawMesh(meshes.houseDoor, tex.wood, id, 1, 0, 0, [0, 0], [0.92, 0.84, 0.74], 0, null, 'wood');
        const winTint = isHouseLv2
          ? [0.48, 1.18, 1.32]
          : (phaseNow === 'NIGHT'
            ? [1.28, 0.98, 0.50]
            : (game.weather.type === 'ETHER_RAIN' ? [0.65, 0.92, 1.30] : [1.08, 1.02, 0.80]));
        drawMesh(meshes.houseWindow, tex.lantern, id, 1, 0, 0, [0, 0], winTint, 0, null, null, 'interior_mapping');
        drawMesh(meshes.houseChimney, isHouseLv2 ? (tex.ralinePipe || tex.ancientBronze) : tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, isHouseLv2 ? 'metal' : 'rust', isHouseLv2 ? null : 'peeling_paint');
        if (meshes.houseProps) drawMesh(meshes.houseProps, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        if (isHouseLv2) {
          if (meshes.houseLv2Stone) drawMesh(meshes.houseLv2Stone, tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
          if (meshes.houseLv2Walls) drawMesh(meshes.houseLv2Walls, tex.housePlankTex || tex.wood, id, 1, 0, 0, [0, 0], [0.94, 0.98, 1.05], 0, null, 'wood');
          if (meshes.houseLv2Roof) drawMesh(meshes.houseLv2Roof, tex.ralineMetal || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
          if (meshes.houseLv2Window) drawMesh(meshes.houseLv2Window, tex.lantern, id, 1, 0, 0, [0, 0], [0.46, 1.22, 1.38], 0, null, null, 'interior_mapping');
          if (meshes.houseLv2Metal) drawMesh(meshes.houseLv2Metal, tex.ralinePipe || tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          if (meshes.houseWeathervane) {
            const vaneYaw = -(game.wind.angle || 0) + Math.sin(t * 2.2) * (0.08 + (game.wind.gust || 0) * 0.20);
            drawMesh(meshes.houseWeathervane, tex.ancientBronze, M.mul(M.tr(15.70, 5.88, 5.60), M.ry(vaneYaw)), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          }
        }
        if (isHouseLv2 && meshes.relicCrystal) {
          const cPulse = 0.85 + 0.15 * Math.sin(t * 2.6);
          const cMatL = M.mul(M.tr(HOUSE_DOOR_POS.x - 1.15, HOUSE_DOOR_POS.y + 0.65, HOUSE_DOOR_POS.z - 0.15), M.mul(M.ry(t * 0.9), M.sc(0.62, 0.72, 0.62)));
          const cMatR = M.mul(M.tr(HOUSE_DOOR_POS.x + 1.15, HOUSE_DOOR_POS.y + 0.65, HOUSE_DOOR_POS.z - 0.15), M.mul(M.ry(-t * 0.9), M.sc(0.62, 0.72, 0.62)));
          drawMesh(meshes.relicCrystal, tex.robotCore, cMatL, 1, 0, 0, [0, 0], [0.42 * cPulse, 1.25 * cPulse, 1.45 * cPulse]);
          drawMesh(meshes.relicCrystal, tex.robotCore, cMatR, 1, 0, 0, [0, 0], [0.42 * cPulse, 1.25 * cPulse, 1.45 * cPulse]);
        }
        game.chimneySmokeTimer -= rawDt;
        if (game.chimneySmokeTimer <= 0) {
          const isCold = phaseNow === 'NIGHT' || game.weather.type === 'RAIN' || game.weather.type === 'ETHER_RAIN';
          game.chimneySmokeTimer = isCold ? 0.22 : 0.44;
          game.particles.push({
            x: HOUSE_CHIMNEY_POS.x + (Math.random() - 0.5) * 0.14,
            y: HOUSE_CHIMNEY_POS.y + 0.18,
            z: HOUSE_CHIMNEY_POS.z + (Math.random() - 0.5) * 0.14,
            vx: 0.28 + (game.weather.type === 'WIND' ? 0.65 : 0.08),
            vy: 0.62 + Math.random() * 0.24,
            vz: (Math.random() - 0.5) * 0.16,
            life: isCold ? 1.55 : 1.10,
            decay: 0.72,
            sz: isCold ? 0.42 : 0.30,
            tint: (isHouseLv2 || game.weather.type === 'ETHER_RAIN') ? [0.68, 0.94, 1.0] : [0.84, 0.84, 0.88]
          });
        }
      }
      {
        const tcDraw = window.WildApp && window.WildApp.TownCatalog;
        if (tcDraw && typeof tcDraw.getBuildingLevel === 'function') {
          const bsLv = tcDraw.getBuildingLevel(game, 'bait_shop');
          const bsDef = tcDraw.getBuildingDef('bait_shop');
          const bsPose = bsDef ? tcDraw.getBuildingWorldPose(bsDef) : null;
          if (bsPose) {
            const bsMat = M.mul(M.tr(bsPose.position.x, bsPose.position.y, bsPose.position.z), M.ry(bsPose.rotationY));
            if (bsLv === 0) {
              if (meshes.baitShopLv0Wood) drawMesh(meshes.baitShopLv0Wood, tex.housePlankTex || tex.wood, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
              if (meshes.baitShopLv0Rope) drawMesh(meshes.baitShopLv0Rope, tex.windmillSailTex || tex.tent, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
              if (meshes.baitShopLv0Sign) drawMesh(meshes.baitShopLv0Sign, tex.campSignTex || tex.wood, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
            } else if (bsLv === 1) {
              if (meshes.baitShopLv1Wood) drawMesh(meshes.baitShopLv1Wood, tex.housePlankTex || tex.wood, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
              if (meshes.baitShopLv1Cloth) drawMesh(meshes.baitShopLv1Cloth, tex.windmillSailTex || tex.tent, bsMat, 1, 0, 0, [0, 0], [1.0, 0.96, 0.90], 0, null, 'cloth');
              if (meshes.baitShopLv1Props) drawMesh(meshes.baitShopLv1Props, tex.wood, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
              if (meshes.baitShopLv1Glow) {
                const warmTint1 = phaseNow === 'NIGHT' ? [1.28, 0.95, 0.45] : [1.08, 0.92, 0.62];
                drawMesh(meshes.baitShopLv1Glow, tex.lantern, bsMat, 1, 0, 0, [0, 0], warmTint1, 0, null, 'crystal');
              }
            } else if (bsLv === 2) {
              if (meshes.baitShopLv2Stone) drawMesh(meshes.baitShopLv2Stone, tex.campSandstoneTex || tex.stone, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
              if (meshes.baitShopLv2Walls) drawMesh(meshes.baitShopLv2Walls, tex.housePlankTex || tex.wood, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
              if (meshes.baitShopLv2Roof) drawMesh(meshes.baitShopLv2Roof, tex.houseShingleTex || tex.stone, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
              if (meshes.baitShopLv2Trim) drawMesh(meshes.baitShopLv2Trim, tex.housePlankTex || tex.wood, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood', 'peeling_paint');
              if (meshes.baitShopLv2Win) {
                const winT2 = phaseNow === 'NIGHT' ? [1.30, 0.98, 0.52] : [1.08, 1.02, 0.80];
                drawMesh(meshes.baitShopLv2Win, tex.lantern, bsMat, 1, 0, 0, [0, 0], winT2, 0, null, null, 'interior_mapping');
              }
              if (meshes.baitShopLv2Glow) {
                const warmTint2 = phaseNow === 'NIGHT' ? [1.32, 0.96, 0.48] : [1.10, 0.94, 0.64];
                drawMesh(meshes.baitShopLv2Glow, tex.lantern, bsMat, 1, 0, 0, [0, 0], warmTint2, 0, null, 'crystal');
              }
            } else {
              if (meshes.baitShopLv3Stone) drawMesh(meshes.baitShopLv3Stone, tex.campSandstoneTex || tex.stone, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
              if (meshes.baitShopLv3Walls) drawMesh(meshes.baitShopLv3Walls, tex.housePlankTex || tex.wood, bsMat, 1, 0, 0, [0, 0], [0.95, 0.97, 1.03], 0, null, 'wood');
              if (meshes.baitShopLv3Roof) drawMesh(meshes.baitShopLv3Roof, tex.ralineMetal || tex.houseShingleTex || tex.stone, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
              if (meshes.baitShopLv3Brass) drawMesh(meshes.baitShopLv3Brass, tex.ancientBronze || tex.ralinePipe, bsMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
              if (meshes.baitShopLv3Win) {
                drawMesh(meshes.baitShopLv3Win, tex.lantern, bsMat, 1, 0, 0, [0, 0], [0.55, 1.18, 1.32], 0, null, null, 'interior_mapping');
              }
              if (meshes.baitShopLv3Glow) {
                const ePulse = 0.88 + 0.14 * Math.sin(t * 2.8);
                drawMesh(meshes.baitShopLv3Glow, tex.robotCore, bsMat, 1, 0, 0, [0, 0], [0.44 * ePulse, 1.24 * ePulse, 1.40 * ePulse], 0, null, 'crystal');
              }
            }
          }
        }
      }
      if (meshes.oldWoodPile) {
        const cWood = Array.isArray(game.collectedWoodSpots) ? game.collectedWoodSpots : [];
        const woodInst = [];
        for (let wi = 0; wi < OLD_WOOD_SPOTS.length; wi++) {
          if (cWood.includes(wi)) continue;
          const ws = OLD_WOOD_SPOTS[wi];
          woodInst.push({ mat: M.mul(M.tr(ws[0], ws[1], ws[2]), M.ry(wi * 0.7)), tint: [1, 1, 1] });
        }
        if (woodInst.length > 0) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'oldWoodPiles', meshes.oldWoodPile, tex.wood, woodInst, { pbr: 'wood' });
          } else {
            woodInst.forEach(it => drawMesh(meshes.oldWoodPile, tex.wood, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'wood'));
          }
        }
      }
      if (meshes.treeBranchPile) {
        const cBr = Array.isArray(game.collectedBranches) ? game.collectedBranches : [];
        const brInst = [];
        for (let bi = 0; bi < TREE_BRANCH_SPOTS.length; bi++) {
          if (cBr.includes(bi)) continue;
          const bs = TREE_BRANCH_SPOTS[bi];
          brInst.push({ mat: M.mul(M.tr(bs[0], bs[1], bs[2]), M.ry(bi * 1.15)), tint: [1, 1, 1] });
        }
        if (brInst.length > 0) {
          if (RenderMod.drawInstancedBatch) {
            RenderMod.drawInstancedBatch(_renderCtx(), 'treeBranchPiles', meshes.treeBranchPile, tex.wood, brInst, { pbr: 'wood' });
          } else {
            brInst.forEach(it => drawMesh(meshes.treeBranchPile, tex.wood, it.mat, 1, 0, 0, [0, 0], it.tint, 0, null, 'wood'));
          }
        }
      }
      drawMesh(meshes.pathLanternPosts, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      drawMesh(meshes.pathLanternOrbs, tex.lantern, id, 1, 0, 0, [0, 0], [0.85 + 0.35 * lc.nightK, 0.80 + 0.14 * lc.nightK, 0.72 - 0.14 * lc.nightK]);

      drawMesh(meshes.trunks, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      drawMesh(meshes.leaves, tex.desertCanopy || tex.pine, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'foliage');
      drawMesh(meshes.tent, tex.tent, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      drawMesh(meshes.tentInterior, tex.tentDark, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      drawMesh(meshes.tentPoles, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.campPropsWood) drawMesh(meshes.campPropsWood, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.campPropsCloth) drawMesh(meshes.campPropsCloth, tex.windmillSailTex || tex.tent, id, 1, 0, 0, [0, 0], [0.92, 0.86, 0.78], 0, null, 'cloth');
      if (meshes.campPropsMetal) drawMesh(meshes.campPropsMetal, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (meshes.campPropsGlow) drawMesh(meshes.campPropsGlow, tex.lantern, id, 1, 0, 0, [0, 0], [0.85 + 0.35 * lc.nightK, 0.80 + 0.14 * lc.nightK, 0.68 - 0.12 * lc.nightK]);
      if (meshes.campOutpostStone) drawMesh(meshes.campOutpostStone, tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      if (meshes.campOutpostWood) drawMesh(meshes.campOutpostWood, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.campOutpostMetal) drawMesh(meshes.campOutpostMetal, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (meshes.campOutpostCopper) drawMesh(meshes.campOutpostCopper, tex.turbineCopperTex || tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (meshes.campOutpostCloth) drawMesh(meshes.campOutpostCloth, tex.campAwningTex || tex.tent, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      if (meshes.campOutpostMap) drawMesh(meshes.campOutpostMap, tex.campCartoMapTex || tex.tent, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.campOutpostGlow) drawMesh(meshes.campOutpostGlow, tex.lantern, id, 1, 0, 0, [0, 0], [0.88 + 0.34 * lc.nightK, 0.82 + 0.14 * lc.nightK, 0.66 - 0.14 * lc.nightK]);
      if (meshes.arkPlatformRunes) drawMesh(meshes.arkPlatformRunes, tex.arkRunePlinthTex || tex.runes, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      if (meshes.arkPlatformGlow) {
        const arkRPulse = 0.62 + 0.18 * Math.sin(t * 2.4) + 0.25 * lc.nightK;
        drawMesh(meshes.arkPlatformGlow, tex.robotCore, id, 1, 0, 0, [0, 0], [0.32 * arkRPulse, 0.90 * arkRPulse, 0.96 * arkRPulse], 0, null, 'crystal');
      }
      if (meshes.vesperCompassNeedle) {
        const compMat = M.mul(M.tr(6.78, 2.112, 1.48), M.ry(Math.sin(t * 1.25) * 0.16 + Math.sin(t * 3.1) * 0.03));
        drawMesh(meshes.vesperCompassNeedle, tex.ancientBronze, compMat, 1, 0, 0, [0, 0], [1.12, 0.92, 0.56], 0, null, 'brass');
      }
      const windMulF = 0.72 + game.wind.strength * 0.75 + game.wind.gust * 0.45;
      if (RenderMod.stepAndDrawCloth) {
        RenderMod.stepAndDrawCloth(_renderCtx(), 'tentFlag', tex.tentFlagTex, {
          cols: 5, rows: 3, width: 0.72, height: 0.42,
          origin: [11.71, 3.07, -5.085],
          dirX: 0.75, dirZ: 0.66,
          windX: (game.wind.dirX || -0.8) * 14 * windMulF,
          windZ: (game.wind.dirZ || 0.5) * 14 * windMulF,
          turbulence: 2.8 * windMulF,
          gravity: -3.2,
          tNow: t,
          alphaTest: 1
        });
      } else {
        const flagSway = Math.sin(t * 4.8 * windMulF) * 0.16 * windMulF;
        const flagMat = M.mul(M.tr(11.71, 2.86, -5.085), M.mul(M.ry(-0.72 + flagSway), M.sc(1.0 + Math.sin(t * 7.4 * windMulF) * 0.08, 1.0, 1.0)));
        drawMesh(meshes.tentFlag, tex.tentFlagTex, flagMat, 1, 1);
      }

      // Etapa B: Galeria Física do Bestiário (TROPHY_POS) rotacionada de frente para o lago (-X)
      const trophyYaw = -Math.PI / 2;
      const trC = Math.cos(trophyYaw), trS = Math.sin(trophyYaw);
      const trMat = M.mul(M.tr(TROPHY_POS.x, TROPHY_POS.y, TROPHY_POS.z), M.ry(trophyYaw));
      drawMesh(meshes.trophyPosts, tex.wood, trMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      drawMesh(meshes.trophyBoard, tex.trophyPlaqueTex, trMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      drawMesh(meshes.trophyTrim, tex.ancientBronze, trMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (meshes.trophyRoofShingles) drawMesh(meshes.trophyRoofShingles, tex.houseShingleTex || tex.wood, trMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      if (meshes.trophyFramesWood) drawMesh(meshes.trophyFramesWood, tex.housePlankTex || tex.wood, trMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.trophyFramesBrass) drawMesh(meshes.trophyFramesBrass, tex.ancientBronze, trMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      const trSlots = [[-0.64, 1.08], [0.00, 1.08], [0.64, 1.08], [-0.64, 0.62], [0.00, 0.62], [0.64, 0.62]];
      mountedTrophies = getDisplayTrophies(6);
      for (let idx = 0; idx < trSlots.length; idx++) {
        const [lx, ly] = trSlots[idx];
        const trItem = mountedTrophies[idx];
        if (trItem) {
          const lz = 0.135;
          const wx = TROPHY_POS.x + lx * trC + lz * trS;
          const wy = TROPHY_POS.y + ly;
          const wz = TROPHY_POS.z - lx * trS + lz * trC;
          const fa = getFishAsset(trItem.sp);
          const tTint = trItem.isLegendary ? [0.98, 1.12, 1.12] : (trItem.isTrophy ? [1.12, 1.06, 0.90] : [1.02, 1.02, 1.02]);
          const spLen = (trItem.sp.scale && trItem.sp.scale[0]) ? trItem.sp.scale[0] : 1.0;
          const tSc = Math.min(0.36, Math.max(0.18, 0.32 / Math.max(0.85, spLen)));
          const trFishMat = M.mul(M.tr(wx + trS * 0.03, wy, wz + trC * 0.03), M.mul(M.ry(trophyYaw), M.sc(tSc, tSc, tSc)));
          if (!drawFish3D(trItem.sp, trFishMat, { tint: tTint, t, flexAmp: 0 })) {
            drawMesh(meshes.fishCenter, fa ? fa.caught0 : trItem.sp.caughtTex, M.mul(M.tr(wx, wy, wz), M.mul(M.ry(trophyYaw), M.sc(tSc, tSc, 1))), 1, 1, 0, [0, 0], tTint);
          }
        } else if (meshes.trophySlotQuad) {
          const lzLock = 0.085;
          const lxW = TROPHY_POS.x + lx * trC + lzLock * trS;
          const lyW = TROPHY_POS.y + ly;
          const lzW = TROPHY_POS.z - lx * trS + lzLock * trC;
          drawMesh(meshes.trophySlotQuad, tex.trophyLockedTex || tex.trophyPlaqueTex, M.mul(M.tr(lxW, lyW, lzW), M.ry(trophyYaw)), 1, 1, 0, [0, 0], [0.92, 0.90, 0.88]);
        }
      }

      // Etapa B: Evolução Visual do Acampamento / Oficina do Ark
      if (game.upgrades.bucketLv >= 2) {
        drawMesh(meshes.campBarrel, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        drawMesh(meshes.campBarrelTrim, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      }
      if (game.upgrades.bucketLv >= 3) {
        drawMesh(meshes.campBarrel2, tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal', 'peeling_paint');
      }
      if (game.upgrades.reelLv >= 1 || game.upgrades.lineLv >= 1 || game.storyStep >= 1) {
        drawMesh(meshes.arkBoiler, tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal', 'peeling_paint');
        const bPulse = 0.78 + 0.22 * Math.sin(t * (3.5 + game.upgrades.reelLv));
        drawMesh(meshes.arkBoilerGlow, tex.robotCore, id, 1, 0, 0, [0, 0], [0.25 * bPulse + 0.2, 0.98 * bPulse, 0.95 * bPulse], 0, null, 'crystal');
      }
      if (game.upgrades.valueLv >= 1) {
        drawMesh(meshes.merchantChest, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        drawMesh(meshes.merchantChestTrim, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      }
      if (game.upgrades.lureLv >= 1 || game.rankLv >= 2) {
        drawMesh(meshes.arkLanternPost, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
        const lGlow = lc.nightK > 0.5 ? [1.1, 0.95, 0.65] : [0.55 + 0.35 * lc.nightK, 0.95, 0.98 - 0.18 * lc.nightK];
        drawMesh(meshes.arkLanternOrb, tex.lantern, id, 1, 0, 0, [0, 0], lGlow, 0, null, 'crystal');
      }
      if (game.rankLv >= 4) {
        drawMesh(meshes.guildPole, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
        if (RenderMod.stepAndDrawCloth) {
          RenderMod.stepAndDrawCloth(_renderCtx(), 'guildFlag', tex.guildFlagTex, {
            cols: 5, rows: 3, width: 0.72, height: 0.42,
            origin: [GUILD_POLE_POS.x, 3.23, GUILD_POLE_POS.z],
            dirX: 0.81, dirZ: 0.58,
            windX: (game.wind.dirX || -0.8) * 14 * windMulF,
            windZ: (game.wind.dirZ || 0.5) * 14 * windMulF,
            turbulence: 2.8 * windMulF,
            gravity: -3.2,
            tNow: t,
            alphaTest: 1
          });
        } else {
          const flagSway = Math.sin(t * 4.8 * windMulF) * 0.16 * windMulF;
          const gMat = M.mul(M.tr(GUILD_POLE_POS.x, 3.02, GUILD_POLE_POS.z), M.mul(M.ry(-0.62 + flagSway), M.sc(1.0 + Math.sin(t * 7.4 * windMulF) * 0.08, 1.0, 1.0)));
          drawMesh(meshes.tentFlag, tex.guildFlagTex, gMat, 1, 1);
        }
      }

      // Estaleiro do Ark: Barco Escalador de Cachoeira (montagem visível 0/10 -> 10/10)
      {
        const bStage = getInstalledBoatStage();
        const sf = game.shipyardFocus;
        const vib = sf.revTimer > 0 ? Math.sin(t * 58) * 0.016 : (bStage >= 10 ? Math.sin(t * 28) * 0.005 : 0);
        const syMat = M.mul(M.tr(SHIPYARD_POS.x, SHIPYARD_POS.y + vib, SHIPYARD_POS.z), M.ry(SHIPYARD_YAW));
        const partMat = stageNum => {
          if (sf.popTimer > 0 && stageNum === sf.popStage) {
            const p = 1 - Math.min(1, sf.popTimer / 1.25);
            const bounce = 1.0 + Math.sin(p * Math.PI) * 0.22;
            return M.mul(syMat, M.mul(M.tr(0, (1 - p) * 0.16, 0), M.sc(bounce, bounce, bounce)));
          }
          return syMat;
        };
        if (bStage < 10) {
          drawMesh(meshes.shipyardBase, tex.wood, syMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          const bpTint = [0.55, 0.88, 1.08];
          drawMesh(meshes.shipyardBlueprint, tex.robotCore, syMat, 1, 0, 0, [0, 0], bpTint, 0, null, 'crystal');
          if (bStage >= 1) drawMesh(meshes.tbStage1Keel, tex.wood, partMat(1), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          if (bStage >= 2) drawMesh(meshes.tbStage2Hull, tex.wood, partMat(2), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
          if (bStage >= 3) drawMesh(meshes.tbStage3Prow, tex.ancientBronze, partMat(3), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          if (bStage >= 4) {
            const m4 = partMat(4);
            drawMesh(meshes.tbStage4HelmWood, tex.wood, m4, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
            drawMesh(meshes.tbStage4HelmMetal, tex.ancientBronze, m4, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          }
          if (bStage >= 5) {
            const m5 = partMat(5);
            drawMesh(meshes.tbStage5TurbL, tex.stone, m5, 1, 0, 0, [0, 0], [0.78, 0.88, 1.02], 0, null, 'metal', 'peeling_paint');
            drawMesh(meshes.tbStage5TurbLTrim, tex.ancientBronze, m5, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          }
          if (bStage >= 6) {
            const m6 = partMat(6);
            drawMesh(meshes.tbStage6TurbR, tex.stone, m6, 1, 0, 0, [0, 0], [0.78, 0.88, 1.02], 0, null, 'metal', 'peeling_paint');
            drawMesh(meshes.tbStage6TurbRTrim, tex.ancientBronze, m6, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
            const wlTint = lc.nightK > 0.3 ? [1.2, 1.05, 0.72] : [0.75, 0.96, 1.02];
            drawMesh(meshes.tbStage6LampOrb, tex.lantern, m6, 1, 0, 0, [0, 0], wlTint, 0, null, 'crystal');
          }
          if (bStage >= 7) {
            const rAng = sf.rotorAngle || 0;
            [-0.88, 0.88].forEach((tx, idx) => {
              const dir = idx === 0 ? 1 : -1;
              const rotIn = M.mul(syMat, M.mul(M.tr(tx, 0.64, -0.14), M.rz(rAng * dir)));
              const rotOut = M.mul(syMat, M.mul(M.tr(tx, 0.64, 0.89), M.rz(-rAng * dir)));
              drawMesh(meshes.tbStage7Rotor, tex.ancientBronze, rotIn, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
              drawMesh(meshes.tbStage7Rotor, tex.ancientBronze, rotOut, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
            });
          }
          if (bStage >= 8) {
            const m8 = partMat(8);
            drawMesh(meshes.tbStage8Boiler, tex.stone, m8, 1, 0, 0, [0, 0], [0.74, 0.82, 0.94], 0, null, 'metal', 'peeling_paint');
            drawMesh(meshes.tbStage8Pipes, tex.ancientBronze, m8, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
          }
          if (bStage >= 9) {
            const m9 = partMat(9);
            drawMesh(meshes.tbStage9Fins, tex.ancientBronze, m9, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
            const hlPulse = 0.88 + 0.22 * Math.sin(t * 4.5);
            drawMesh(meshes.tbStage9Lamp, tex.lantern, m9, 1, 0, 0, [0, 0], [1.15 * hlPulse, 0.92 * hlPulse, 0.45], 0, null, 'crystal');
          }
          if (bStage >= 10) {
            const m10 = partMat(10);
            const cPulse = 0.85 + 0.28 * Math.sin(t * (sf.revTimer > 0 ? 18.0 : 5.5));
            const cTint = sf.revTimer > 0 ? [0.65 * cPulse, 1.25 * cPulse, 1.35 * cPulse] : [0.35 * cPulse + 0.25, 1.05 * cPulse, 1.18 * cPulse];
            drawMesh(meshes.tbStage10Core, tex.robotCore, m10, 1, 0, 0, [0, 0], cTint, 0, null, 'crystal');
          }
        }
      }

      // Fragmento do Passado de Exploração no Cânion (Mirante Norte)
      getActiveExploreRelics().forEach(rel => {
        const ry = (rel.spot.y || 0.54) + 0.52 + Math.sin(t * 2.8) * 0.11;
        const rMat = M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(t * 1.45));
        drawMesh(meshes.relicCrystal, tex.robotCore, rMat, 1, 0, 0, [0, 0], [1.18, 0.78, 1.35], 0, null, 'crystal');
        drawMesh(meshes.relicRing, tex.ancientBronze, M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(-t * 1.9)), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      });

      drawMesh(meshes.campfireStone, tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      drawMesh(meshes.campfireLogs, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      drawMesh(meshes.campfireTripod, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      drawMesh(meshes.campfirePot, tex.rust, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal', 'peeling_paint');
      drawMesh(meshes.windmillStone, tex.campSandstoneTex || tex.stone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      drawMesh(meshes.windmillTower, tex.wood, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.windmillWindow) {
        drawMesh(meshes.windmillWindow, tex.lantern, id, 1, 0, 0, [0, 0], [0.82 + 0.38 * lc.nightK, 0.72 + 0.24 * lc.nightK, 0.52 + 0.12 * lc.nightK], 0, null, null, 'interior_mapping');
      }
      drawMesh(meshes.windmillMetal, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      const wmHubMat = M.mul(M.tr(8.14, 4.55, 7.60), M.mul(M.ry(-Math.PI / 2), M.rz(game.wind.wmAngle || 0)));
      drawMesh(meshes.windmillBlades, tex.wood, wmHubMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'wood');
      if (meshes.windmillBladesMetal) drawMesh(meshes.windmillBladesMetal, tex.ancientBronze, wmHubMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      if (meshes.windmillBladesRope) drawMesh(meshes.windmillBladesRope, tex.rope, wmHubMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      drawMesh(meshes.windmillSailCloth, tex.windmillSailTex || tex.tent, wmHubMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      drawMesh(meshes.waterfallRuins, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      drawMesh(meshes.golemPit, tex.vaultAbyss, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone');
      drawMesh(meshes.leverBase, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      const geRender = game.golemEvent;
      if (meshes.leverGearA && meshes.leverGearB) {
        const gAng = geRender.gearAngle || 0;
        drawMesh(meshes.leverGearA, tex.ancientBronze, M.mul(M.tr(LEVER_POS.x - 0.16, 0.56, -15.65), M.rz(gAng)), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
        drawMesh(meshes.leverGearB, tex.rust, M.mul(M.tr(LEVER_POS.x + 0.16, 0.44, -15.62), M.rz(-gAng * 1.35 + 0.32)), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
      }
      if (Array.isArray(meshes.leverConduitStages)) {
        const seqNow = geRender.phase === 'DORMANT'
          ? 0
          : (geRender.phase === 'ENERGY' ? (geRender.energySeq || 0) : 4);
        meshes.leverConduitStages.forEach((cMesh, ci) => {
          const isLit = geRender.phase !== 'DORMANT' && (ci < seqNow);
          const pulseC = isLit
            ? (geRender.phase === 'ENERGY' ? (1.15 + 0.25 * Math.sin(t * 14 - ci * 1.1)) : (0.85 + 0.15 * Math.sin(t * 2.6 + ci)))
            : (0.14 + 0.04 * Math.sin(t * 1.6 + ci));
          const cTint = isLit
            ? [0.24 * pulseC + 0.12, 0.96 * pulseC + 0.12, 1.0 * pulseC + 0.12]
            : [0.10 * pulseC + 0.06, 0.34 * pulseC + 0.08, 0.38 * pulseC + 0.08];
          drawMesh(cMesh, tex.robotCore, id, 1, isLit ? 0.95 : 0.18, 0, [0, 0], cTint, 0, null, 'crystal');
        });
      }
      const leverMat = M.mul(M.tr(LEVER_POS.x, LEVER_POS.y, LEVER_POS.z), M.rz(geRender.leverAngle));
      drawMesh(meshes.leverArm, tex.ancientBronze, leverMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      const leverOrbTint = geRender.phase === 'DORMANT'
        ? [0.16, 0.56, 0.58]
        : (geRender.phase === 'ENERGY' || geRender.phase === 'LEVER_PULL' ? [0.42, 1.0, 1.0] : [0.95, 0.86, 0.42]);
      drawMesh(meshes.leverOrb, tex.robotCore, leverMat, 1, geRender.phase === 'DORMANT' ? 0.28 : 1.0, 0, [0, 0], leverOrbTint, 0, null, 'crystal');
      const dOpen = geRender.doorOpen;
      drawMesh(meshes.golemDoorL, tex.ruinStone, M.tr(GOLEM_POS.x - 0.71 - dOpen * 1.38, GOLEM_POS.y, GOLEM_POS.z), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      drawMesh(meshes.golemDoorR, tex.ruinStone, M.tr(GOLEM_POS.x + 0.71 + dOpen * 1.38, GOLEM_POS.y, GOLEM_POS.z), 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      if (geRender.phase === 'RISING' || geRender.phase === 'REVEAL' || geRender.phase === 'AWAKENED') {
        const rT = geRender.riseT;
        const gFloat = geRender.phase === 'AWAKENED'
          ? Math.sin(t * 1.15) * 0.055
          : (geRender.phase === 'REVEAL' ? Math.sin(t * 2.2) * 0.025 : Math.sin(t * 12) * 0.028);
        const golemY = -3.15 + rT * 3.12 + gFloat;
        const gMat = M.mul(M.tr(GOLEM_POS.x, golemY, GOLEM_POS.z), M.ry(0.55));
        const torsoBody = meshes.ancientGolemTorsoBody || meshes.ancientGolemBody;
        const torsoTrim = meshes.ancientGolemTorsoTrim || meshes.ancientGolemTrim;
        const torsoRunes = meshes.ancientGolemTorsoRunes || meshes.ancientGolemRunes;
        drawMesh(torsoBody, tex.ruinStone, gMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
        drawMesh(torsoTrim, tex.ancientBronze, gMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
        const rg = geRender.runeGlow;
        const cp = geRender.corePulse !== undefined ? geRender.corePulse : rg;
        const coreStrength = Math.max(rg, cp);
        drawMesh(torsoRunes, tex.robotCore, gMat, 1, coreStrength, 0, [0, 0], [0.22 * coreStrength + 0.14, 0.98 * coreStrength + 0.16, 1.0 * coreStrength + 0.16], 0, null, 'crystal');

        if (meshes.ancientGolemHeadBody && meshes.ancientGolemHeadEyes) {
          const headLift = geRender.phase === 'AWAKENED' ? 1.0 : (geRender.headLift || 0);
          const idlePitch = geRender.phase === 'AWAKENED' ? Math.sin(t * 0.85) * 0.045 : 0;
          const idleYaw = geRender.phase === 'AWAKENED' ? Math.sin(t * 0.55) * 0.12 : 0;
          const headPitch = (1.0 - headLift) * 0.48 + idlePitch;
          const headMat = M.mul(gMat, M.mul(M.tr(0, 2.66, 0.05), M.mul(M.ry(idleYaw), M.rx(headPitch))));
          drawMesh(meshes.ancientGolemHeadBody, tex.ruinStone, headMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
          const eg = geRender.phase === 'AWAKENED' ? (0.92 + 0.14 * Math.sin(t * 2.6)) : (geRender.eyeGlow || 0.08);
          drawMesh(meshes.ancientGolemHeadEyes, tex.robotCore, headMat, 1, eg, 0, [0, 0], [0.20 * eg + 0.08, 0.96 * eg + 0.10, 1.0 * eg + 0.12], 0, null, 'crystal');
        }

        if (meshes.ancientGolemArmUpperBody && meshes.ancientGolemArmForeBody) {
          const fabrikFnG = window.WildApp.PhysicsMods && window.WildApp.PhysicsMods.solveFabrikChain;
          const poseT = geRender.phase === 'AWAKENED' ? 1.0 : (geRender.poseT || 0);
          const swayY = geRender.phase === 'AWAKENED' ? Math.cos(t * 1.15) * 0.06 : 0;
          const swayZ = geRender.phase === 'AWAKENED' ? Math.sin(t * 0.9) * 0.05 : 0;
          const armLens = [0.88, 0.94];
          [-1, 1].forEach((side) => {
            const sh = [side * 1.24, 2.22, 0.04];
            const tgt = [
              side * (1.18 + 0.40 * poseT),
              1.12 - 0.18 * poseT + swayY * (side > 0 ? 1 : -1),
              0.36 + 0.12 * poseT + swayZ * side
            ];
            let joints = [
              [sh[0], sh[1], sh[2]],
              [side * (1.42 + 0.18 * poseT), 1.56, -0.08],
              [tgt[0], tgt[1], tgt[2]]
            ];
            if (fabrikFnG) {
              joints = fabrikFnG(joints, tgt, armLens, 6);
            }
            const segMat = (j0, j1) => {
              const dx = j1[0] - j0[0], dy = j1[1] - j0[1], dz = j1[2] - j0[2];
              const len = Math.hypot(dx, dy, dz) || 0.01;
              const yaw = Math.atan2(dx, dz);
              const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
              return M.mul(gMat, M.mul(M.tr(j0[0], j0[1], j0[2]), M.mul(M.ry(yaw), M.mul(M.rx(pitch), M.sc(1, 1, len)))));
            };
            const mUpper = segMat(joints[0], joints[1]);
            const mFore = segMat(joints[1], joints[2]);
            drawMesh(meshes.ancientGolemArmUpperBody, tex.ruinStone, mUpper, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
            drawMesh(meshes.ancientGolemArmUpperTrim, tex.ancientBronze, mUpper, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
            drawMesh(meshes.ancientGolemArmForeBody, tex.ruinStone, mFore, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
            drawMesh(meshes.ancientGolemArmForeTrim, tex.ancientBronze, mFore, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
            drawMesh(meshes.ancientGolemArmForeRunes, tex.robotCore, mFore, 1, coreStrength, 0, [0, 0], [0.22 * coreStrength + 0.14, 0.98 * coreStrength + 0.16, 1.0 * coreStrength + 0.16], 0, null, 'crystal');
          });
        }
      }
      drawMesh(meshes.waterfall, tex.waterfall, id, 1, 0, 0, [0, -t * 1.4], [1, 1, 1], 4, null, 'water');
      if (meshes.waterfallCanalStone) {
        drawMesh(meshes.waterfallCanalStone, tex.ruinStone, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'stone', 'displacement');
      }
      if (meshes.waterfallCanalBronze) {
        drawMesh(meshes.waterfallCanalBronze, tex.ancientBronze, id, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'brass');
      }
      if (meshes.waterfallCanalRunes) {
        const wfDist = Math.hypot(refFocusX - WATERFALL_POS.x, refFocusZ - (WATERFALL_POS.z + 2.0));
        const wfReady = canActiveBoatClimbWaterfall();
        const wfClimbing = Boolean(game.waterfallAscent && game.waterfallAscent.active);
        const wfReject = (game.waterfallRejectTimer || 0) > 0;
        const proxK = Math.max(0, 1.0 - wfDist / 9.5);
        let runeCol;
        let runeTex = tex.robotCore;
        if (wfClimbing) {
          const rush = 1.15 + 0.35 * Math.sin(t * 16.0);
          runeCol = [0.34 * rush, 1.10 * rush, 1.25 * rush];
        } else if (wfReady) {
          const pW = (0.76 + 0.38 * proxK) * (0.88 + 0.18 * Math.sin(t * 3.4));
          runeCol = [0.24 * pW + 0.08, 0.94 * pW + 0.10, 1.08 * pW + 0.12];
        } else if (wfReject) {
          const flashA = 0.88 + 0.35 * Math.sin(t * 22.0);
          runeCol = [1.15 * flashA, 0.56 * flashA, 0.16 * flashA];
          runeTex = tex.lantern || tex.moon || tex.robotCore;
        } else {
          const pLock = 0.48 + 0.24 * proxK + 0.06 * Math.sin(t * 2.1);
          runeCol = [0.95 * pLock, 0.52 * pLock, 0.18 * pLock];
          runeTex = tex.lantern || tex.moon || tex.robotCore;
        }
        drawMesh(meshes.waterfallCanalRunes, runeTex, id, 1, wfReady || wfReject ? 0.95 : 0.55, 0, [0, 0], runeCol, 0, null, 'crystal');
      }
      if (meshes.upperRiver) {
        drawMesh(meshes.upperRiver, tex.water, id, 0.92, 0, 0.04, [0, -t * 0.55], lc.waterTint, 4);
      }
      if (RenderMod.emitGpuParticleBurst && gpuParticleProg) {
        game._wfMistTimer = (game._wfMistTimer || 0) - rawDt;
        if (game._wfMistTimer <= 0) {
          const wfActiveNow = Boolean(game.waterfallAscent && game.waterfallAscent.active);
          game._wfMistTimer = wfActiveNow ? 0.055 : 0.085;
          const dropCol = phaseNow === 'NIGHT'
            ? [0.64, 0.88, 1.0]
            : (phaseNow === 'DUSK' ? [1.0, 0.88, 0.78] : [0.92, 0.98, 1.0]);
          RenderMod.emitGpuParticleBurst(gl, {
            x: WATERFALL_POS.x + (Math.random() - 0.5) * 2.8,
            y: 0.20,
            z: WATERFALL_POS.z + 0.45 + (Math.random() - 0.5) * 0.85,
            vy: wfActiveNow ? 2.25 : 1.75,
            spread: wfActiveNow ? 1.95 : 1.65,
            count: wfActiveNow ? 11 : 8,
            life: 1.18,
            size: 0.50,
            time: t,
            color: dropCol,
          });
          RenderMod.emitGpuParticleBurst(gl, {
            x: WATERFALL_POS.x + (Math.random() - 0.5) * 3.8,
            y: 2.4 + Math.random() * 2.8,
            z: WATERFALL_POS.z + 0.25,
            vy: -0.85,
            spread: 0.85,
            count: 5,
            life: 0.76,
            size: 0.26,
            time: t,
            color: dropCol,
          });
        }
      }

      // Campfire billboarded animated flame
      const fireYaw = Math.atan2(ex - CAMPFIRE_POS.x, ez - CAMPFIRE_POS.z);
      const flameTex = (Math.floor(t * 8) % 2 === 0) ? tex.flame0 : tex.flame1;
      const fSc = 0.92 + Math.sin(t * 16) * 0.08;
      drawMesh(meshes.flameQuad, flameTex, M.mul(M.tr(CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.16, CAMPFIRE_POS.z), M.mul(M.ry(fireYaw), M.sc(fSc, fSc, 1))), 1, 1);

      // Wild ARMs 2 Golem/Robot Shopkeeper with articulated head/arms/posture & reactive greet/cheer/steam personality
      const raRender = game.robotAnim;
      const isCheering = raRender.cheerT > 0;
      const isWaving = raRender.waveT > 0;
      const playerAngR = Math.atan2(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
      const roboDistR = Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
      const roboYaw = playerAngR * 0.45 - 0.85 + (isWaving ? Math.sin(t * 10) * 0.10 : 0);
      const roboBob = Math.sin(t * 2.1) * 0.018 + (isCheering ? Math.abs(Math.sin(t * 13)) * 0.12 : 0);
      const roboPitch = (roboDistR < 4.5 ? 0.035 : 0.0) + Math.sin(t * 1.35) * 0.016;
      const roboRoll = isCheering ? Math.sin(t * 13) * 0.07 : (isWaving ? Math.sin(t * 9) * 0.045 : Math.sin(t * 1.1) * 0.014);
      const roboBaseY = ROBOT_POS.y + 0.13 + roboBob;
      const roboMat = M.mul(M.tr(ROBOT_POS.x, roboBaseY, ROBOT_POS.z), M.mul(M.ry(roboYaw), M.mul(M.rx(roboPitch), M.rz(roboRoll))));
      const coreTintR = isCheering ? [1.25, 1.15, 0.72] : (isWaving ? [0.75, 1.18, 1.22] : [1, 1, 1]);
      drawMesh(meshes.robotBody, tex.robotArmor, roboMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
      drawMesh(meshes.robotGlow, tex.robotCore, roboMat, 1, 0, 0, [0, 0], coreTintR, 0, null, 'crystal');
      drawMesh(meshes.robotScarf, tex.robotScarf, roboMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'cloth');
      // Articulated Head (subtle scan, nod & player look-at)
      let headRelYaw = ((playerAngR - roboYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      headRelYaw = Math.max(-0.48, Math.min(0.48, headRelYaw * 0.65)) + Math.sin(t * 0.85) * 0.08;
      const headPitch = Math.sin(t * 1.9) * 0.05 + (isCheering ? -0.14 : (isWaving ? -0.06 : 0));
      const headRoll = Math.sin(t * 1.25) * 0.035;
      if (meshes.robotHead) {
        const headMat = M.mul(roboMat, M.mul(M.tr(0, 1.36, 0.02), M.mul(M.ry(headRelYaw), M.mul(M.rx(headPitch), M.rz(headRoll)))));
        drawMesh(meshes.robotHead, tex.robotArmor, headMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
        if (meshes.robotHeadGlow) drawMesh(meshes.robotHeadGlow, tex.robotCore, headMat, 1, 0, 0, [0, 0], coreTintR, 0, null, 'crystal');
      }
      // Articulated Left & Right Arms (subtle mechanical posture sway, friendly wave, cheer raise)
      const armLPitch = isCheering ? (-1.25 + Math.sin(t * 14) * 0.28) : (-0.08 + Math.sin(t * 1.65) * 0.07);
      const armLRoll = isCheering ? -0.26 : (-0.04 + Math.sin(t * 1.15) * 0.03);
      if (meshes.robotArmL) {
        const armLMat = M.mul(roboMat, M.mul(M.tr(-0.50, 1.22, 0.0), M.mul(M.rx(armLPitch), M.rz(armLRoll))));
        drawMesh(meshes.robotArmL, tex.robotArmor, armLMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
        if (meshes.robotArmLGlow) drawMesh(meshes.robotArmLGlow, tex.robotCore, armLMat, 1, 0, 0, [0, 0], coreTintR, 0, null, 'crystal');
      }
      const armRPitch = isCheering
        ? (-1.25 - Math.sin(t * 14) * 0.28)
        : (isWaving ? (-1.05 + Math.sin(t * 12) * 0.34) : (-0.05 + Math.cos(t * 1.55) * 0.07));
      const armRRoll = isCheering ? 0.26 : (isWaving ? (0.38 + Math.sin(t * 12) * 0.16) : (0.04 - Math.sin(t * 1.15) * 0.03));
      if (meshes.robotArmR) {
        const armRMat = M.mul(roboMat, M.mul(M.tr(0.50, 1.22, 0.0), M.mul(M.rx(armRPitch), M.rz(armRRoll))));
        drawMesh(meshes.robotArmR, tex.robotArmor, armRMat, 1, 0, 0, [0, 0], [1, 1, 1], 0, null, 'metal');
        if (meshes.robotArmRGlow) drawMesh(meshes.robotArmRGlow, tex.robotCore, armRMat, 1, 0, 0, [0, 0], coreTintR, 0, null, 'crystal');
      }

      // Floating upgrade / quest (!) prompt icon above Ark (revealed by Sonar F)
      const sonarHitsC = Array.isArray(game.searchMarkers) ? game.searchMarkers : [];
      if (sonarHitsC.some(m => Math.hypot(m.x - ROBOT_POS.x, m.z - ROBOT_POS.z) < 2.2)) {
        const arkBang = shouldShowArkBang();
        const iconY = ROBOT_POS.y + (arkBang ? 2.36 : 2.22) + Math.sin(t * (arkBang ? 5.2 : 3.4)) * (arkBang ? 0.12 : 0.07);
        const iconYaw = Math.atan2(ex - ROBOT_POS.x, ez - ROBOT_POS.z);
        const iconSc = arkBang ? (1.18 + Math.sin(t * 5.2) * 0.08) : 1.0;
        drawMesh(meshes.shopIcon, arkBang ? tex.questBangIcon : tex.shopIcon, M.mul(M.tr(ROBOT_POS.x, iconY, ROBOT_POS.z), M.mul(M.ry(iconYaw), M.sc(iconSc, iconSc, 1))), 1, 1);
      }

      if (isCartographerPresent()) {
        const cartTex = (Math.floor(t * 2.1) % 2 === 0) ? tex.cartographer0 : tex.cartographer1;
        const cartYaw = Math.atan2(ex - CARTOGRAPHER_POS.x, ez - CARTOGRAPHER_POS.z);
        const cartBreathe = 1.0 + Math.sin(t * 2.4) * 0.015;
        drawMesh(meshes.cartographerQuad, cartTex, M.mul(M.tr(CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.y, CARTOGRAPHER_POS.z), M.mul(M.ry(cartYaw), M.sc(1, cartBreathe, 1))), 1, 1);
        if (!game.campaign.vesperMet && sonarHitsC.some(m => Math.hypot(m.x - CARTOGRAPHER_POS.x, m.z - CARTOGRAPHER_POS.z) < 2.2)) {
          const cIconY = CARTOGRAPHER_POS.y + 1.88 + Math.sin(t * 3.2) * 0.07;
          drawMesh(meshes.shopIcon, tex.clueIcon, M.mul(M.tr(CARTOGRAPHER_POS.x, cIconY, CARTOGRAPHER_POS.z), M.ry(cartYaw)), 1, 1);
        }
      }
      {
        const tcNpc = window.WildApp && window.WildApp.TownCatalog;
        if (tcNpc && typeof tcNpc.getBuildingLevel === 'function') {
          const bsNpcLv = tcNpc.getBuildingLevel(game, 'bait_shop');
          if (bsNpcLv >= 1 && tex.baitVendor0 && tex.baitVendor1) {
            const bsDefN = tcNpc.getBuildingDef('bait_shop');
            const bsPoseN = bsDefN ? tcNpc.getBuildingWorldPose(bsDefN) : null;
            if (bsPoseN) {
              const lx = bsNpcLv >= 3 ? 0.58 : (bsNpcLv === 2 ? 0.54 : 0.0);
              const ly = bsNpcLv >= 3 ? 0.24 : (bsNpcLv === 2 ? 0.20 : 0.0);
              const lz = 0.14;
              const ry = bsPoseN.rotationY || 0;
              const cR = Math.cos(ry), sR = Math.sin(ry);
              const tx = bsPoseN.position.x + lx * cR + lz * sR;
              const ty = bsPoseN.position.y + ly;
              const tz = bsPoseN.position.z - lx * sR + lz * cR;
              const taliaTex = (Math.floor(t * 1.9 + 0.5) % 2 === 0) ? tex.baitVendor0 : tex.baitVendor1;
              const taliaYaw = Math.atan2(ex - tx, ez - tz);
              const taliaBreathe = 1.0 + Math.sin(t * 2.5 + 1.1) * 0.015;
              drawMesh(meshes.cartographerQuad, taliaTex, M.mul(M.tr(tx, ty, tz), M.mul(M.ry(taliaYaw), M.sc(0.94, 0.94 * taliaBreathe, 1))), 1, 1);
            }
          }
        }
      }

      for (let i = 0; i < game.bucket.length && i < 6; i++) {
        const cItem = game.bucket[i];
        const fa = getFishAsset(cItem.sp);
        const bx = 2.23 + (i % 3) * 0.11, by = 0.96, bz = 0.5 + Math.floor(i / 3) * 0.1;
        const bYaw = Math.atan2(ex - bx, ez - bz) + i * 0.45;
        const bm3 = M.mul(M.tr(bx, by, bz), M.mul(M.ry(bYaw), M.mul(M.rz(0.42 - 0.15 * (i % 2)), M.sc(0.38, 0.38, 0.38))));
        if (!drawFish3D(cItem.sp, bm3, { t, flexAmp: 0.03, flexPhase: t * 5 + i })) {
          const bm = M.mul(M.tr(bx, by, bz), M.mul(M.ry(bYaw), M.mul(M.rz(0.35 - 0.15 * (i % 2)), M.sc(0.34, 0.34, 1))));
          drawMesh(meshes.fishCenter, fa ? fa.caught0 : cItem.sp.caughtTex, bm, 1, 1, 0, [0, 0], fa ? [1, 1, 1] : cItem.sp.tint);
        }
      }
    }

    const inBoatNow = isSailingBoat();
    const liveBobHero = inBoatNow ? ((game.boat.physBob !== undefined && !isOctopusArena()) ? game.boat.physBob : boatBob) : 0;
    const isFishingAct = Boolean(game.rodEquipped || game.state !== 'IDLE');
    const heroYWorld = inBoatNow
      ? (boatManager
        ? boatManager.getHeroDeckWorldY(bCtxRender, liveBobHero, isFishingAct)
        : game.player.y + (isFishingAct ? liveBobHero * 0.65 : liveBobHero))
      : game.player.y;
    const hPos = [game.player.x, heroYWorld, game.player.z], billA = Math.atan2(ex - hPos[0], ez - hPos[2]);
    const blinkCycle = (t % 3.6) > 3.45;
    const dirInfo = resolveHeroViewDir(game.player.dirX, game.player.dirZ, billA);
    const useFourDir = !game.rodEquipped && game.state !== 'SHOWCASE';
    const viewDir = useFourDir ? dirInfo.viewDir : 'SIDE';
    game.player.viewDir = viewDir;
    const reelFrameIdx = Math.floor(t * (game.state === 'FIGHTING' ? 12.5 : 8.5)) % 3;
    const reelTexArr = [tex.heroReel0 || tex.heroReel, tex.heroReel1 || tex.heroReel, tex.heroReel2 || tex.heroReel];
    const reelKeyArr = ['REEL0', 'REEL1', 'REEL2'];

    let heroTex = blinkCycle ? tex.heroIdle2 : ((Math.floor(t * 2.4) % 2 === 0) ? tex.heroIdle0 : tex.heroIdle1);
    let poseKey = blinkCycle ? 'IDLE2' : ((Math.floor(t * 2.4) % 2 === 0) ? 'IDLE0' : 'IDLE1');
    let handOffset = -0.36, handHeight = 0.94;
    let qScaleX = 1.0, qScaleY = 1.0, qRoll = 0.0, walkHop = 0.0;
    if (useFourDir) {
      const isWalkingFoot = !inBoatNow && game.player.moving;
      const wIdx = isWalkingFoot ? (Math.floor((game.player.walkPhase / Math.PI) * 2) % 4) : 0;
      const idlePhase = Math.floor(t * 2.4) % 2;
      if (viewDir === 'FRONT') {
        if (isWalkingFoot) {
          heroTex = [tex.heroFrontWalk0, tex.heroFrontWalk1, tex.heroFrontWalk2, tex.heroFrontWalk3][wIdx] || tex.heroFrontIdle0;
          poseKey = ['FRONT_WALK0', 'FRONT_WALK1', 'FRONT_WALK2', 'FRONT_WALK3'][wIdx] || 'FRONT_WALK0';
        } else {
          heroTex = blinkCycle ? tex.heroFrontIdle2 : (idlePhase === 0 ? tex.heroFrontIdle0 : tex.heroFrontIdle1);
          poseKey = blinkCycle ? 'FRONT_IDLE2' : (idlePhase === 0 ? 'FRONT_IDLE0' : 'FRONT_IDLE1');
        }
      } else if (viewDir === 'BACK') {
        if (isWalkingFoot) {
          heroTex = [tex.heroBackWalk0, tex.heroBackWalk1, tex.heroBackWalk2, tex.heroBackWalk3][wIdx] || tex.heroBackIdle0;
          poseKey = ['BACK_WALK0', 'BACK_WALK1', 'BACK_WALK2', 'BACK_WALK3'][wIdx] || 'BACK_WALK0';
        } else {
          heroTex = idlePhase === 0 ? tex.heroBackIdle0 : tex.heroBackIdle1;
          poseKey = idlePhase === 0 ? 'BACK_IDLE0' : 'BACK_IDLE1';
        }
      } else {
        if (isWalkingFoot) {
          heroTex = [tex.heroWalk0, tex.heroWalk1, tex.heroWalk2, tex.heroWalk3][wIdx] || tex.heroWalk0;
          poseKey = ['WALK0', 'WALK1', 'WALK2', 'WALK3'][wIdx] || 'WALK0';
        } else {
          heroTex = blinkCycle ? tex.heroIdle2 : (idlePhase === 0 ? tex.heroIdle0 : tex.heroIdle1);
          poseKey = blinkCycle ? 'IDLE2' : (idlePhase === 0 ? 'IDLE0' : 'IDLE1');
        }
      }
      if (isWalkingFoot) {
        const spdN = Math.min(1, (game.player.speed || 0) / 3.35);
        const stepSin = Math.abs(Math.sin(game.player.walkPhase));
        qScaleY = 1.0 + stepSin * 0.065 * spdN;
        qScaleX = 1.0 - stepSin * 0.040 * spdN;
        qRoll = (viewDir === 'SIDE' ? (game.player.lean || 0) * 1.15 : 0) + Math.sin(game.player.walkPhase) * 0.045 * spdN;
        walkHop = stepSin * 0.095 * spdN;
      } else {
        qScaleY = 1.0 + Math.sin(t * 2.2) * 0.015;
      }
    } else if (game.state === 'SHOWCASE') {
      const pTier = game.showcase.poseTier || getShowcasePoseTier(game.showcase.sp, game.showcase.catchData && game.showcase.catchData.cm);
      if (pTier === 'GIANT') {
        heroTex = tex.heroShowcaseGiant || tex.heroShowcase;
        poseKey = 'SHOWCASE_GIANT';
        handOffset = -0.10; handHeight = 0.88;
      } else if (pTier === 'MEDIUM') {
        heroTex = tex.heroShowcaseMedium || tex.heroShowcase;
        poseKey = 'SHOWCASE_MEDIUM';
        handOffset = -0.16; handHeight = 0.78;
      } else {
        heroTex = tex.heroShowcaseSmall || tex.heroShowcase;
        poseKey = 'SHOWCASE_SMALL';
        handOffset = -0.44; handHeight = 1.02;
      }
      qScaleY = 1.02 + Math.sin(t * 3.6) * 0.012;
    } else if (game.state === 'CASTING') {
      const inSwing = (game.player.castElapsed || 0) < 0.24;
      if (inSwing) {
        heroTex = tex.heroCastSwing; poseKey = 'CAST_SWING'; handOffset = -0.48; handHeight = 1.12;
        qScaleX = 1.12; qScaleY = 0.92; qRoll = 0.14;
      } else {
        heroTex = tex.heroCastFollow || tex.heroCastSwing; poseKey = 'CAST_FOLLOW'; handOffset = -0.46; handHeight = 1.00;
        qScaleX = 1.06; qScaleY = 0.96; qRoll = 0.08;
      }
    } else if (game.state === 'FIGHTING') {
      const tNorm = game.fight.tension / 100;
      const bLean = game.player.battleLean || 0;
      const needBrace = Boolean(game.fight.heavyDive || game.fight.runicShock || game.fight.armorBrace || tNorm >= 0.72);
      if ((game.player.jumpCritPoseTimer || 0) > 0) {
        heroTex = tex.heroFightJumpCrit || tex.heroStrike; poseKey = 'FIGHT_JUMP_CRIT';
        handOffset = -0.34; handHeight = 1.38;
        qScaleY = 1.12; qScaleX = 0.92; qRoll = 0.08;
        game.player.fightPose = 'PULL';
      } else if (game.rodTilt < -0.22) {
        heroTex = tex.heroFightLeanL || tex.heroTwitchL; poseKey = 'FIGHT_LEAN_L';
        handOffset = -0.52; handHeight = 1.02;
        qRoll = 0.17 + Math.abs(bLean) * 0.14 + tNorm * 0.06;
        qScaleX = 1.10 + tNorm * 0.04; qScaleY = 0.91 - tNorm * 0.03;
        game.player.fightPose = 'TWITCH_L';
      } else if (game.rodTilt > 0.22) {
        heroTex = tex.heroFightLeanR || tex.heroTwitchR; poseKey = 'FIGHT_LEAN_R';
        handOffset = -0.02; handHeight = 0.90;
        qRoll = -(0.19 + Math.abs(bLean) * 0.16 + tNorm * 0.06);
        qScaleX = 1.10 + tNorm * 0.04; qScaleY = 0.90 - tNorm * 0.03;
        game.player.fightPose = 'TWITCH_R';
      } else if (needBrace) {
        heroTex = tex.heroFightBrace || tex.heroPull1; poseKey = 'FIGHT_BRACE';
        handOffset = -0.26; handHeight = 0.78;
        qScaleY = 0.85 - tNorm * 0.04; qScaleX = 1.13 + tNorm * 0.04;
        qRoll = -(0.12 + tNorm * 0.08);
        game.player.fightPose = 'PULL';
      } else {
        const isActiveReel = game.reeling && game.fight.fishDir === 0;
        const reelCad = isActiveReel ? Math.max(0, Math.sin(t * 11.5)) : 0;
        if (isActiveReel) {
          const pIdx = Math.floor(t * 9.5) % 2;
          heroTex = pIdx === 0 ? tex.heroPull0 : tex.heroPull1;
          poseKey = pIdx === 0 ? 'PULL0' : 'PULL1';
          handOffset = -0.34 - reelCad * 0.08;
          handHeight = 0.94 + reelCad * 0.16;
          qRoll = -(0.16 + reelCad * 0.14 + tNorm * 0.08) + bLean * 0.12;
          qScaleY = 0.92 - reelCad * 0.05;
          qScaleX = 1.07 + reelCad * 0.05;
        } else {
          if (tNorm > 0.45) {
            const p0 = (Math.floor(t * 8) % 2 === 0);
            heroTex = p0 ? tex.heroPull0 : tex.heroPull1;
            poseKey = p0 ? 'PULL0' : 'PULL1';
          } else if (game.reeling) {
            heroTex = reelTexArr[reelFrameIdx];
            poseKey = reelKeyArr[reelFrameIdx];
          } else {
            heroTex = tex.heroPull0;
            poseKey = 'PULL0';
          }
          handOffset = -0.28; handHeight = 0.90;
          qRoll = -(0.06 + tNorm * 0.12) + bLean * 0.12;
          qScaleY = 0.95 - tNorm * 0.04; qScaleX = 1.05 + tNorm * 0.04;
        }
        game.player.fightPose = 'PULL';
      }
      // Intense anime tremor starting at 50% tension
      if (tNorm >= 0.50) {
        const trem = (tNorm - 0.50) / 0.50;
        qRoll += Math.sin(t * 64) * (0.018 + trem * 0.032);
      }
    } else if (game.strikeTimer > 0 && !(game.rodEquipped && game.state === 'FISHING' && (game.player.techPoseTimer || 0) > 0)) {
      heroTex = tex.heroStrike; poseKey = 'STRIKE'; handOffset = -0.45; handHeight = 1.08;
      qScaleX = 1.10; qScaleY = 0.93; qRoll = -0.10;
    } else if (game.state === 'CHARGING') {
      const isMaxCh = game.castPower > 0.78 || getCastZone() === 'RED';
      const ch1 = game.castPower > 0.42;
      if (isMaxCh) {
        heroTex = tex.heroChargeMax || tex.heroCharge1; poseKey = 'CHARGE_MAX';
        handOffset = 0.28; handHeight = 1.24;
        qScaleY = 0.89; qScaleX = 1.10;
        qRoll = -0.15 + Math.sin(t * 54) * 0.024;
      } else {
        heroTex = ch1 ? tex.heroCharge1 : tex.heroCharge0;
        poseKey = ch1 ? 'CHARGE1' : 'CHARGE0';
        handOffset = 0.22; handHeight = 1.18;
        qScaleY = 0.95 - game.castPower * 0.06;
        qScaleX = 1.04 + game.castPower * 0.05;
        qRoll = -0.09 * game.castPower;
      }
    } else if (game.player.missReactTimer > 0 && (game.state === 'IDLE' || game.state === 'FISHING')) {
      heroTex = tex.heroReactMiss || tex.heroAim; poseKey = 'REACT_MISS'; handOffset = -0.34; handHeight = 0.96;
      qScaleY = 1.04 + Math.sin(t * 24) * 0.025;
      qRoll = -0.08;
    } else if (game.rodEquipped && (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE')) {
      const tp = (game.player.techPoseTimer || 0) > 0 ? game.player.techPose : null;
      const isAlertNow = game.state === 'FAKE_BITE' || game.state === 'BITE' || Boolean(game.strikeActive) || Boolean(game.stalkFish);
      if (tp === 'UP') {
        heroTex = tex.heroTechUp || tex.heroAim; poseKey = 'TECH_UP'; handOffset = -0.34; handHeight = 1.32;
        qScaleY = 1.09; qScaleX = 0.95; qRoll = 0.07;
      } else if (tp === 'DOWN') {
        heroTex = tex.heroTechDown || tex.heroAim; poseKey = 'TECH_DOWN'; handOffset = -0.38; handHeight = 0.74;
        qScaleY = 0.91; qScaleX = 1.07; qRoll = 0.11;
      } else if (tp === 'LEFT' || game.rodTilt < -0.28) {
        heroTex = tex.heroTwitchL; poseKey = 'TWITCH_L'; handOffset = -0.46; handHeight = 1.04;
        qScaleX = 1.07; qRoll = 0.12;
      } else if (tp === 'RIGHT' || game.rodTilt > 0.28) {
        heroTex = tex.heroTwitchR; poseKey = 'TWITCH_R'; handOffset = -0.26; handHeight = 0.88;
        qScaleX = 1.07; qRoll = -0.12;
      } else if (game.reeling) {
        heroTex = reelTexArr[reelFrameIdx]; poseKey = reelKeyArr[reelFrameIdx]; handOffset = -0.34; handHeight = 0.95;
      } else if (isAlertNow) {
        heroTex = tex.heroAlertStance || tex.heroAim; poseKey = 'ALERT_STANCE'; handOffset = -0.38; handHeight = 0.94;
        qScaleY = 0.95 + Math.sin(t * 7.5) * 0.015; qScaleX = 1.04; qRoll = 0.05;
      } else {
        heroTex = tex.heroAim; poseKey = 'AIM'; handOffset = -0.36; handHeight = 0.98;
      }
    } else if (game.rodEquipped && game.state === 'IDLE') {
      if (!inBoatNow && game.player.moving) {
        const wIdx = Math.floor((game.player.walkPhase / Math.PI) * 2) % 4;
        const spdN = Math.min(1, (game.player.speed || 0) / 3.35);
        const stepSin = Math.abs(Math.sin(game.player.walkPhase));
        heroTex = [tex.heroWalk0, tex.heroWalk1, tex.heroWalk2, tex.heroWalk3][wIdx] || tex.heroWalk0;
        poseKey = ['WALK0', 'WALK1', 'WALK2', 'WALK3'][wIdx] || 'WALK0';
        handOffset = -0.34 + Math.sin(game.player.walkPhase) * 0.06 * spdN;
        handHeight = 0.96 + stepSin * 0.05 * spdN;
        qScaleY = 1.0 + stepSin * 0.060 * spdN;
        qScaleX = 1.0 - stepSin * 0.036 * spdN;
        qRoll = (game.player.lean || 0) + Math.sin(game.player.walkPhase) * 0.040 * spdN;
        walkHop = stepSin * 0.085 * spdN;
      } else {
        heroTex = tex.heroAim; poseKey = 'AIM';
        qScaleY = 1.0 + Math.sin(t * 2.2) * 0.015;
      }
    } else {
      qScaleY = 1.0 + Math.sin(t * 2.2) * 0.015;
    }
    game.player.activePose = poseKey;

    // Snappy draw/holster micro-pop when toggling the fishing rod [Q]
    if ((game.player.rodDrawTimer || 0) > 0) {
      const dp = Math.sin((game.player.rodDrawTimer / 0.24) * Math.PI);
      qScaleY *= (1.0 + dp * 0.075);
      qScaleX *= (1.0 - dp * 0.055);
      qRoll += dp * (game.rodEquipped ? -0.08 : 0.08);
    }

    // Compute dynamic scarf energy from weather + walking/sailing speed + fishing/battle impulse
    const weatherWind = game.weather.type === 'WIND' ? 1.0 : (game.weather.type === 'ETHER_RAIN' ? 0.68 : (game.weather.type === 'RAIN' ? 0.45 : 0.22));
    const moveSpd = inBoatNow ? (game.boat.speed || 0) : (game.player.speed || 0);
    const actImpulse = (game.state === 'CASTING' || game.strikeTimer > 0 || (game.player.jumpCritPoseTimer || 0) > 0)
      ? 1.15
      : (game.state === 'FIGHTING'
        ? Math.min(1.15, (game.fight.tension || 0) / 85 + Math.abs(game.player.battleLean || 0) * 0.42)
        : ((game.player.techPoseTimer || 0) > 0 ? 0.55 : 0));
    const targetScarfE = Math.min(1.95, weatherWind + Math.min(0.95, moveSpd / 3.6) + actImpulse);
    game.player.scarfEnergy = (game.player.scarfEnergy ?? 0.22) + (targetScarfE - (game.player.scarfEnergy ?? 0.22)) * Math.min(1, rawDt * 8.5);
    const sEnergy = game.player.scarfEnergy;

    const tgtAimX = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.x : game.lure.x;
    const tgtAimZ = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.z : game.lure.z;
    const scrAimDot = (tgtAimX - hPos[0]) * Math.cos(billA) - (tgtAimZ - hPos[2]) * Math.sin(billA);
    const rodFacing = isSailingBoat() ? (scrAimDot > 0.15 ? -1 : 1) : 1;
    const heroScaleX = game.rodEquipped ? (game.state === 'SHOWCASE' ? 1 : rodFacing) : dirInfo.scaleX;

    // Stylized anime horizontal lean shift + intense 50%+ tension tremor (shared by hero & 3D rod!)
    const fwdXHero = Math.sin(billA), fwdZHero = Math.cos(billA);
    const rgtXHero = Math.cos(billA), rgtZHero = -Math.sin(billA);
    let heroShiftR = 0, heroShiftY = walkHop;
    if (game.state === 'FIGHTING') {
      const bLean = game.player.battleLean || 0;
      const tNorm = game.fight.tension / 100;
      heroShiftR = bLean * 0.16 * heroScaleX;
      if (tNorm >= 0.50) {
        const trem = (tNorm - 0.50) / 0.50;
        const tAmp = 0.012 + trem * 0.026;
        heroShiftR += Math.sin(t * 72) * tAmp;
        heroShiftY += Math.cos(t * 86) * (tAmp * 0.55);
      }
    } else if (game.state === 'CHARGING' && (game.castPower > 0.78 || getCastZone() === 'RED')) {
      heroShiftR += Math.sin(t * 62) * 0.015;
    }
    const hDrawPos = [hPos[0] + rgtXHero * heroShiftR, hPos[1] + heroShiftY, hPos[2] + rgtZHero * heroShiftR];

    if (!fpMode) {
      const heroRotSc = M.mul(M.ry(billA), M.mul(M.rz(qRoll), M.sc(heroScaleX * qScaleX, qScaleY, 1)));
      const fwdX = fwdXHero, fwdZ = fwdZHero;
      const rgtX = rgtXHero, rgtZ = rgtZHero;
      const eqRodId = (game.equippedRod && game.equippedRod.id) || 'bamboo';
      const showBackRod = !game.rodEquipped && game.state !== 'SHOWCASE';
      const backRodTint = eqRodId === 'rune'
        ? [0.95 + 0.14 * Math.sin(t * 4.5), 1.08 + 0.16 * Math.sin(t * 4.5), 1.15 + 0.18 * Math.sin(t * 4.5)]
        : [1, 1, 1];

      // Side / Front view: back-holstered rod peeks cleanly BEHIND the shoulder/body
      if (showBackRod && viewDir !== 'BACK' && tex.backRodSide && tex.backRodSide[eqRodId]) {
        const brBehindMat = M.mul(M.tr(hDrawPos[0] - fwdX * 0.042, hDrawPos[1], hDrawPos[2] - fwdZ * 0.042), heroRotSc);
        drawMesh(meshes.hero, tex.backRodSide[eqRodId], brBehindMat, 1, 1, 0, [0, 0], backRodTint);
      }

      drawMesh(meshes.heroVolume, heroTex, M.mul(M.tr(hDrawPos[0], hDrawPos[1], hDrawPos[2]), heroRotSc), 1, 1, 0, [0, 0], [0.76 * gShadeMul, 0.74 * gShadeMul, 0.80 * gShadeMul]);
      drawMesh(meshes.hero, heroTex, M.mul(M.tr(hDrawPos[0] + fwdX * 0.026, hDrawPos[1], hDrawPos[2] + fwdZ * 0.026), heroRotSc), 1, 1, 0, [0, 0], [gShadeMul, gShadeMul, gShadeMul]);

      // Back view: full diagonal rod strapped across coat back (under collar/hat relief!)
      if (showBackRod && viewDir === 'BACK' && tex.backRodBack && tex.backRodBack[eqRodId]) {
        const brBackMat = M.mul(M.tr(hDrawPos[0] + fwdX * 0.048, hDrawPos[1], hDrawPos[2] + fwdZ * 0.048), heroRotSc);
        drawMesh(meshes.hero, tex.backRodBack[eqRodId], brBackMat, 1, 1, 0, [0, 0], backRodTint);
      }

      const heroReliefTex = (tex.heroRelief && tex.heroRelief[poseKey]) || null;
      if (heroReliefTex) {
        drawMesh(meshes.hero, heroReliefTex, M.mul(M.tr(hDrawPos[0] + fwdX * 0.068, hDrawPos[1] + 0.004, hDrawPos[2] + fwdZ * 0.068), heroRotSc), 1, 1);
      }

      // Dynamic Flowing Crimson Scarf Tail (reacts to weather wind, walk/boat speed & cast/battle impulse!)
      if (meshes.scarfTail && tex.scarfTail0) {
        const scFrame = Math.floor(t * (5.2 + sEnergy * 6.8)) % 3;
        const scTex = scFrame === 0 ? tex.scarfTail0 : (scFrame === 1 ? tex.scarfTail1 : tex.scarfTail2);
        const scLen = 0.72 + sEnergy * 0.44;
        const scFlutter = Math.sin(t * (6.5 + sEnergy * 8.5)) * (0.08 + sEnergy * 0.12);
        const scTilt = -0.14 + sEnergy * 0.19 + scFlutter;
        const pm = (tex.getHeroPoseMetrics && viewDir === 'SIDE') ? tex.getHeroPoseMetrics(poseKey) : { lean: 0, bob: 0 };
        // Exact collar anchor in hero's local quad space (1.38 x 1.62 over 64x64 logical pixels)
        let scLocX = (7 + (pm.lean || 0)) * (1.38 / 64);
        let scLocY = (43 - (pm.bob || 0)) * (1.62 / 64);
        let scOffF = 0.045;
        let scDirS = heroScaleX;
        if (viewDir === 'FRONT') {
          scLocX = 0.18;
          scLocY = 1.07;
          scOffF = -0.045;
          scDirS = 1;
        } else if (viewDir === 'BACK') {
          scLocX = 0.06;
          scLocY = 1.07;
          scOffF = 0.076;
          scDirS = 1;
        }
        // Apply the exact same scale & roll rotation as heroRotSc around the feet pivot
        const sxLocal = scLocX * (viewDir === 'SIDE' ? heroScaleX : 1) * qScaleX;
        const syLocal = scLocY * qScaleY;
        const cosR = Math.cos(qRoll), sinR = Math.sin(qRoll);
        const rotR = sxLocal * cosR - syLocal * sinR;
        const rotY = sxLocal * sinR + syLocal * cosR;
        const scX = hDrawPos[0] + rgtX * rotR + fwdX * scOffF;
        const scY = hDrawPos[1] + rotY;
        const scZ = hDrawPos[2] + rgtZ * rotR + fwdZ * scOffF;
        const scTint = game.weather.type === 'ETHER_RAIN' ? [1.14, 0.94, 1.18] : [1, 1, 1];
        if (RenderMod.stepAndDrawCloth) {
          RenderMod.stepAndDrawCloth(_renderCtx(), 'heroScarf', tex.scarfTail0, {
            cols: 6, rows: 2, width: 0.56 + sEnergy * 0.28, height: 0.16,
            origin: [scX, scY, scZ],
            dirX: rgtX * scDirS, dirZ: rgtZ * scDirS,
            windX: (game.wind.dirX || -0.8) * (8 + sEnergy * 10) - (game.player.vx || 0) * 2.2,
            windY: 1.4 + sEnergy * 2.4,
            windZ: (game.wind.dirZ || 0.5) * (8 + sEnergy * 10) - (game.player.vz || 0) * 2.2,
            turbulence: 2.2 + sEnergy * 3.5,
            gravity: -4.2,
            tNow: t,
            tint: scTint,
            alphaTest: 1
          });
        } else {
          const scMat = M.mul(
            M.tr(scX, scY, scZ),
            M.mul(M.ry(billA), M.mul(M.rz(qRoll + scTilt * scDirS), M.sc(scDirS * scLen, 0.92 + sEnergy * 0.12, 1)))
          );
          drawMesh(meshes.scarfTail, scTex, scMat, 1, 1, 0, [0, 0], scTint);
        }
      }
    }

    if (phaseNow !== 'NIGHT' && isCanyon()) {
      game.birds.forEach(b => {
        const bx = -2.2 + Math.cos(b.angle) * b.r, bz = -5.5 + Math.sin(b.angle) * b.r;
        const flap = 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + b.angle));
        drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(bx, b.y, bz), M.mul(M.ry(Math.atan2(ex - bx, ez - bz)), M.sc(1, flap, 1))), 1, 1);
      });
      if (game.distantFlocks) {
        game.distantFlocks.forEach(b => {
          const bx = b.cx + Math.cos(b.angle) * b.r, bz = b.cz + Math.sin(b.angle) * b.r;
          const by = b.y + Math.sin(t * 0.9 + b.phase) * 0.45;
          const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 5.4 + b.phase));
          drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(bx, by, bz), M.mul(M.ry(Math.atan2(ex - bx, ez - bz)), M.sc(b.sc, b.sc * flap, 1))), 0.88, 1, 0, [0, 0], lc.distTint);
        });
      }
      if (game.campBirds) {
        game.campBirds.forEach(b => {
          if (b.requiresHouse && game.houseLv < 1) return;
          const perched = b.state === 'PERCHED';
          const hop = perched ? Math.max(0, Math.sin(t * 3.1 + b.ph)) * 0.04 : 0;
          const scX = perched ? 0.52 : 0.64;
          const scY = perched ? 0.52 : 0.64 * (0.45 + 0.55 * Math.abs(Math.sin(t * 16 + b.ph)));
          drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(b.x, b.y + hop, b.z), M.mul(M.ry(Math.atan2(ex - b.x, ez - b.z)), M.sc(scX, scY, 1))), 1, 1, 0, [0, 0], b.tint);
        });
      }
      if (lakeEcosystem && lakeEcosystem.shoreBirds) {
        lakeEcosystem.shoreBirds.forEach(b => {
          if (b.visAlpha <= 0.02) return;
          const perched = b.state === 'PERCHED';
          const hop = perched ? Math.max(0, Math.sin(t * 3.3 + b.ph)) * 0.045 : 0;
          const scX = (perched ? 0.52 : 0.66) * b.visAlpha;
          const scY = (perched ? 0.52 : 0.66 * (0.45 + 0.55 * Math.abs(Math.sin(t * 15.5 + b.ph)))) * b.visAlpha;
          drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(b.x, b.y + hop, b.z), M.mul(M.ry(Math.atan2(ex - b.x, ez - b.z)), M.sc(scX, scY, 1))), b.visAlpha, 1, 0, [0, 0], b.tint);
        });
      }
      if (lakeEcosystem && lakeEcosystem.skyTransitBirds) {
        lakeEcosystem.skyTransitBirds.forEach(sb => {
          if (!sb.active) return;
          const flap = 0.52 + 0.48 * Math.abs(Math.sin(t * 6.8 + sb.ph));
          const sy = sb.y + Math.sin(t * 1.4 + sb.ph) * 0.35;
          drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(sb.x, sy, sb.z), M.mul(M.ry(Math.atan2(ex - sb.x, ez - sb.z)), M.sc(sb.scale, sb.scale * flap, 1))), 0.92, 1, 0, [0, 0], sb.tint);
        });
      }
      game.butterflies.forEach((bf, bfi) => {
        const bfx = bf.cx + Math.cos(t * bf.spd + bf.ph) * bf.r;
        const bfz = bf.cz + Math.sin(t * bf.spd * 1.15 + bf.ph) * bf.r;
        const bfy = bf.y + Math.sin(t * (bf.kind === 'dragonfly' ? 6.5 : 4.5) + bf.ph) * 0.16;
        const bfTex = (Math.floor(t * (bf.kind === 'dragonfly' ? 14 : 9) + bfi) % 2 === 0) ? tex.butterfly0 : tex.butterfly1;
        const bfTint = bf.kind === 'dragonfly' ? [0.64, 0.96, 1.0] : (bfi % 2 === 0 ? [1, 1, 1] : [0.78, 0.96, 1.0]);
        const bfSx = bf.kind === 'dragonfly' ? 0.96 : 0.78;
        const bfSy = bf.kind === 'dragonfly' ? 0.42 : 0.78;
        drawMesh(meshes.lureQuad, bfTex, M.mul(M.tr(bfx, bfy, bfz), M.mul(M.ry(Math.atan2(ex - bfx, ez - bfz)), M.sc(bfSx, bfSy, 1))), 1, 1, 0, [0, 0], bfTint);
      });
    }
    if ((phaseNow === 'NIGHT' || phaseNow === 'DUSK') && isCanyon()) {
      const px = game.player.x, pz = game.player.z;
      game.fireflies.forEach((ff, ffi) => {
        if (phaseNow === 'DUSK' && ffi % 2 !== 0) return;
        let fx = ff.x + Math.sin(t * 1.4 + ff.ph) * 0.4;
        let fy = ff.y + Math.cos(t * 2.1 + ff.ph) * 0.2;
        let fz = ff.z + Math.cos(t * 1.2 + ff.ph) * 0.4;
        if (ff.camp) {
          const dx = fx - px, dz = fz - pz, dP = Math.hypot(dx, dz);
          if (dP < 1.8 && dP > 0.02) {
            const push = (1.8 - dP) * 0.45;
            fx += (dx / dP) * push;
            fz += (dz / dP) * push;
            fy += push * 0.55;
          }
        }
        const pulse = (0.65 + 0.35 * Math.sin(t * 5 + ff.ph)) * (phaseNow === 'DUSK' ? 0.85 : 1.0);
        drawMesh(meshes.particle, tex.firefly, M.mul(M.tr(fx, fy, fz), M.mul(M.ry(Math.atan2(ex - fx, ez - fz)), M.sc(pulse, pulse, 1))), 1, 1);
      });
      if (lakeEcosystem && lakeEcosystem.nocturnalSprites) {
        lakeEcosystem.nocturnalSprites.forEach((sp) => {
          if (sp.visAlpha <= 0.02) return;
          const pulse = sp.scale * (0.72 + 0.28 * Math.sin(t * 3.8 + sp.ph)) * sp.visAlpha;
          drawMesh(
            meshes.particle,
            tex.firefly,
            M.mul(M.tr(sp.x, sp.y, sp.z), M.mul(M.ry(Math.atan2(ex - sp.x, ez - sp.z)), M.sc(pulse * 2.2, pulse * 2.2, 1))),
            0.85 * sp.visAlpha,
            1,
            0,
            [0, 0],
            sp.tint
          );
        });
      }
    }

    if (isOctopusArena()) {
      const b = game.boss;
      const bodyTex = (b.phase === 'TIRED' || b.phase === 'REELING_TENTACLE') ? (tex.octopusBodyTired || tex.octopusBody) : tex.octopusBody;
      if (bodyTex) {
        const bBob = Math.sin(t * (b.phase === 'TIRED' ? 4.5 : 2.2)) * (b.phase === 'TIRED' ? 0.22 : 0.16);
        const bYaw = Math.atan2(ex - 0, ez - (-4.2));
        const bTint = b.phase === 'VICTORY' ? [1.2, 0.9, 1.3] : (b.hitFlash > 0 ? [1.4, 0.8, 0.8] : [1, 1, 1]);
        drawMesh(meshes.fishCenter, bodyTex, M.mul(M.tr(0, 3.05 + bBob, -4.2), M.mul(M.ry(bYaw), M.sc(8.2, 7.6, 1))), 1, 1, 0, [0, 0], bTint);
      }
      if (tex.octopusTentacle) {
        const fabrikFn = window.WildApp.PhysicsMods && window.WildApp.PhysicsMods.solveFabrikChain;
        b.tentacles.forEach(tn => {
          if (tn.cut) return;
          const isHooked = b.hookedIdx === tn.id;
          const isGlow = tn.telegraph > 0 || b.phase === 'TIRED' || isHooked;
          const tTint = tn.telegraph > 0 ? [1.45, 0.65, 1.45] : (isGlow ? [1.28, 1.18, 0.72] : [1, 1, 1]);
          if (fabrikFn) {
            const baseP = [tn.x * 0.42, 2.15, -3.55];
            const tgtP = tn.telegraph > 0
              ? [game.boat.x + Math.sin(t * 9 + tn.id) * 0.4, 0.85 + Math.sin(t * 14) * 0.25, game.boat.z]
              : (isHooked
                ? [game.lure.x, Math.max(0.25, game.lure.y + 0.35), game.lure.z]
                : [tn.x + Math.sin(tn.movePhase * 1.1) * 0.55, tn.y + 0.95 + Math.cos(tn.movePhase * 1.4) * 0.35, tn.z]);
            const segLens = [0.68, 0.65, 0.62, 0.58, 0.52, 0.46];
            if (!tn._ikJoints) {
              tn._ikJoints = [
                [baseP[0], baseP[1], baseP[2]],
                [baseP[0], baseP[1] + 0.4, baseP[2] + 0.5],
                [baseP[0], baseP[1] + 0.7, baseP[2] + 1.0],
                [tn.x, tn.y + 0.8, tn.z],
                [tn.x, tn.y + 0.5, tn.z],
                [tn.x, tn.y + 0.2, tn.z],
                [tgtP[0], tgtP[1], tgtP[2]],
              ];
            } else {
              tn._ikJoints[0] = [baseP[0], baseP[1], baseP[2]];
            }
            tn._ikJoints = fabrikFn(tn._ikJoints, tgtP, segLens, 6);
            for (let ji = 0; ji < tn._ikJoints.length - 1; ji++) {
              const j0 = tn._ikJoints[ji];
              const j1 = tn._ikJoints[ji + 1];
              const mx = (j0[0] + j1[0]) * 0.5;
              const my = (j0[1] + j1[1]) * 0.5;
              const mz = (j0[2] + j1[2]) * 0.5;
              const segYaw = Math.atan2(ex - mx, ez - mz);
              const segRoll = Math.atan2(j1[0] - j0[0], Math.max(0.05, j1[1] - j0[1])) * 0.45;
              const taper = 1.0 - ji * 0.12;
              drawMesh(
                meshes.fishCenter,
                tex.octopusTentacle,
                M.mul(M.tr(mx, my, mz), M.mul(M.ry(segYaw), M.mul(M.rz(segRoll), M.sc(0.95 * taper, 1.05 * taper, 1)))),
                1, 1, 0, [0, 0], tTint,
              );
            }
          } else {
            const tYaw = Math.atan2(ex - tn.x, ez - tn.z);
            const tRoll = Math.sin(tn.movePhase * 1.1) * 0.18;
            drawMesh(meshes.fishCenter, tex.octopusTentacle, M.mul(M.tr(tn.x, tn.y, tn.z), M.mul(M.ry(tYaw), M.mul(M.rz(tRoll), M.sc(1.85, 3.2, 1)))), 1, 1, 0, [0, 0], tTint);
          }
        });
      }
      if (tex.inkBolt) {
        b.inkBolts.forEach(bolt => {
          const kYaw = Math.atan2(ex - bolt.x, ez - bolt.z);
          drawMesh(meshes.fishCenter, tex.inkBolt, M.mul(M.tr(bolt.x, bolt.y, bolt.z), M.mul(M.ry(kYaw), M.sc(1.15, 1.15, 1))), 1, 1);
        });
      }
    }

    if (isCanyon() && game.birdThief.state !== 'IDLE') {
      const bt = game.birdThief;
      const flapB = 0.45 + 0.55 * Math.abs(Math.sin(t * (bt.state === 'SWOOPING' ? 14 : 18)));
      const bYaw = Math.atan2(ex - bt.x, ez - bt.z);
      drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(bt.x, bt.y, bt.z), M.mul(M.ry(bYaw), M.sc(1.75, 1.45 * flapB, 1))), 1, 1, 0, [0, 0], [0.95, 0.72, 0.50]);
      if (bt.state === 'SWOOPING') {
        drawMesh(meshes.alert, tex.alert, M.mul(M.tr(bt.x, bt.y + 0.55, bt.z), M.ry(bYaw)), 1, 1);
      } else if (bt.state === 'ESCAPING' && bt.stolenFish) {
        const sFa = getFishAsset(bt.stolenFish.sp);
        const sTex = sFa ? (Math.floor(t * 9) % 2 === 0 ? sFa.caught0 : sFa.caught1) : bt.stolenFish.sp.caughtTex;
        const stMat = M.mul(M.tr(bt.x, bt.y - 0.24, bt.z), M.mul(M.ry(bYaw), M.sc(0.55, 0.55, 0.55)));
        if (!drawFish3D(bt.stolenFish.sp, stMat, { t, flexAmp: 0.08, flexPhase: t * 18, thrashK: 0.9 })) {
          drawMesh(meshes.fishCenter, sTex, M.mul(M.tr(bt.x, bt.y - 0.24, bt.z), M.mul(M.ry(bYaw), M.sc(0.48, 0.48, 1))), 1, 1, 0, [0, 0], sFa ? [1, 1, 1] : bt.stolenFish.sp.tint);
        }
      }
    }

    if (isCanyon()) {
      game.wildlife.forEach(w => {
        const wYaw = Math.atan2(ex - w.x, ez - w.z);
        const isPaused = (w.pauseT || 0) > 0;
        const frameIdx = isPaused ? 0 : (Math.floor(w.phase) % 2);
        if (w.kind === 'wolf') {
          const wTex = frameIdx === 0 ? (tex.wolf0 || tex.bird) : (tex.wolf1 || tex.wolf0 || tex.bird);
          const hop = isPaused ? 0 : Math.abs(Math.sin(w.phase * 0.9)) * 0.08;
          drawMesh(meshes.fishCenter, wTex, M.mul(M.tr(w.x, w.y + 0.42 + hop, w.z), M.mul(M.ry(wYaw), M.sc(w.dir * 1.15, 0.95, 1))), 1, 1);
        } else if (w.kind === 'rabbit') {
          const rTex = frameIdx === 0 ? (tex.rabbit0 || tex.bird) : (tex.rabbit1 || tex.rabbit0 || tex.bird);
          const hop = isPaused ? 0 : Math.abs(Math.sin(w.phase * 1.1)) * 0.14;
          drawMesh(meshes.fishCenter, rTex, M.mul(M.tr(w.x, w.y + 0.24 + hop, w.z), M.mul(M.ry(wYaw), M.sc(w.dir * 0.56, 0.56, 1))), 1, 1);
        } else if (w.kind === 'hawk') {
          const hTex = frameIdx === 0 ? (tex.hawk0 || tex.bird) : (tex.hawk1 || tex.hawk0 || tex.bird);
          drawMesh(meshes.birdQuad, hTex, M.mul(M.tr(w.x, w.y, w.z), M.mul(M.ry(wYaw), M.sc(w.dir * 1.65, 1.15, 1))), 1, 1);
        }
      });
      if (game.flyingGolem && game.flyingGolem.active && tex.flyingGolem) {
        const fg = game.flyingGolem;
        const fgYaw = Math.atan2(ex - fg.x, ez - fg.z);
        drawMesh(meshes.fishCenter, tex.flyingGolem, M.mul(M.tr(fg.x, fg.y, fg.z), M.mul(M.ry(fgYaw), M.sc(fg.dir * 6.8, 6.2, 1))), 0.92, 1);
      }
    }

    if (game.state !== 'FIGHTING') game.fightMouthPos = null;
    const setFightMouthFromMat = (mat) => {
      game.fightMouthPos = {
        x: mat[0] * 0.42 + mat[4] * (-0.01) + mat[12],
        y: mat[1] * 0.42 + mat[5] * (-0.01) + mat[13],
        z: mat[2] * 0.42 + mat[6] * (-0.01) + mat[14]
      };
    };

    game.fishes.forEach(f => {
      if (isOctopusArena()) return;
      const fa = getFishAsset(f.sp);
      const isFightingFish = (game.state === 'FIGHTING' && game.fight.fish === f);
      const sx = f.sp.scale[0], sy = f.sp.scale[1];
      if (f.y > 0.0) {
        const fYaw = Math.atan2(ex - f.x, ez - f.z) + (f.dir >= 0 ? 0.25 : Math.PI - 0.25);
        const pitch = Math.cos((f.jumpT || 0) * Math.PI) * 0.55;
        const jMat3 = M.mul(M.tr(f.x, f.y, f.z), M.mul(M.ry(fYaw), M.mul(M.rz(pitch), M.sc(sx, sy, sx))));
        if (isFightingFish) setFightMouthFromMat(jMat3);
        if (!drawFish3D(f.sp, jMat3, { t, flexAmp: 0.09, flexPhase: t * 18, jawOpen: 0.35, thrashK: 0.85 })) {
          const cTex = fa ? (Math.floor(t * 10) % 2 === 0 ? fa.caught0 : fa.caught1) : f.sp.caughtTex;
          const jMat = M.mul(M.tr(f.x, f.y, f.z), M.mul(M.ry(Math.atan2(ex - f.x, ez - f.z)), M.mul(M.rz(pitch), M.sc(sx * (f.dir >= 0 ? 1 : -1), sy, 1))));
          drawMesh(meshes.fishCenter, cTex, jMat, 1.0, 1, 0, [0, 0], fa ? [1, 1, 1] : f.sp.tint);
        }
      } else if (isFightingFish) {
        const pullDir = game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir;
        if ((game.fight.diveDepth || 0) > 0.35) {
          const diveY = -0.22 - (game.fight.diveDepth || 0) * 0.72;
          const fYaw = Math.atan2(ex - f.x, ez - f.z) + (f.dir >= 0 ? 0.35 : Math.PI - 0.35);
          const divePitch = -0.45 + Math.sin(t * 14) * 0.12;
          const dMat3 = M.mul(M.tr(f.x, diveY, f.z), M.mul(M.ry(fYaw), M.mul(M.rz(divePitch), M.sc(sx * 0.92, sy * 0.92, sx * 0.92))));
          setFightMouthFromMat(dMat3);
          if (!drawFish3D(f.sp, dMat3, { alpha: 0.90, tint: [0.60, 0.86, 1.0], t, flexAmp: 0.10, flexPhase: t * 16, thrashK: 0.9 })) {
            const cTex = fa ? (Math.floor(t * 12) % 2 === 0 ? fa.caught0 : fa.caught1) : f.sp.caughtTex;
            const dMat = M.mul(M.tr(f.x, diveY, f.z), M.mul(M.ry(Math.atan2(ex - f.x, ez - f.z)), M.mul(M.rz(divePitch), M.sc(sx * (f.dir >= 0 ? 1 : -1) * 0.82, sy * 0.82, 1))));
            drawMesh(meshes.fishCenter, cTex, dMat, 0.88, 1, 0, [0, 0], [0.52, 0.82, 1.0]);
          }
        } else {
          const isStunned = (game.fight.stunTimer || 0) > 0;
          const jx = (game.fight.runicShock || isStunned) ? Math.sin(t * 58) * (isStunned ? 0.065 : 0.05) : 0;
          const jz = (game.fight.runicShock || isStunned) ? Math.cos(t * 63) * (isStunned ? 0.065 : 0.05) : 0;
          const isReelingIn = pullDir === 0 && game.reeling;
          const fYaw = isReelingIn
            ? Math.atan2(-(hPos[2] - (f.z + jz)), hPos[0] - (f.x + jx)) + Math.sin(t * 15) * 0.14
            : Math.atan2(ex - (f.x + jx), ez - (f.z + jz)) + (f.dir >= 0 ? 0.42 : Math.PI - 0.42);
          const thrashFreq = isStunned ? 34 : (pullDir !== 0 ? 22 : (isReelingIn ? 20 : 13));
          const bankAngle = pullDir !== 0 ? (-pullDir * 0.24) : (isReelingIn ? 0.22 : (isStunned ? 0.35 : 0));
          const thrashRoll = bankAngle + Math.sin(t * thrashFreq) * (pullDir !== 0 ? 0.22 : (isReelingIn ? 0.18 : 0.14));
          const surfPitch = isReelingIn ? (0.22 + Math.sin(t * 14) * 0.06) : 0;
          const fy = isReelingIn
            ? -0.02 + Math.abs(Math.sin(t * 14)) * 0.06
            : Math.max(-0.22, game.lure.y - 0.04);
          const fightTint = isStunned
            ? [0.55 + 0.35 * Math.sin(t * 42), 1.25, 1.48]
            : (game.fight.runicShock
              ? [0.65, 1.35, 1.50]
              : (game.fight.armorBrace ? [1.35, 1.15, 0.55] : [1, 1, 1]));
          const jMat3 = M.mul(M.tr(f.x + jx, fy, f.z + jz), M.mul(M.ry(fYaw), M.mul(M.rz(surfPitch), M.mul(M.rx(thrashRoll), M.sc(sx * 0.96, sy * 0.96, sx * 0.96)))));
          setFightMouthFromMat(jMat3);
          if (!drawFish3D(f.sp, jMat3, { tint: fightTint, t, flexAmp: isReelingIn ? 0.14 : 0.12, flexPhase: t * thrashFreq, thrashK: 1.0 })) {
            const cTex = fa ? (Math.floor(t * (pullDir !== 0 ? 14 : 10)) % 2 === 0 ? fa.caught0 : fa.caught1) : f.sp.caughtTex;
            const jMat = M.mul(M.tr(f.x + jx, fy, f.z + jz), M.mul(M.ry(Math.atan2(ex - (f.x + jx), ez - (f.z + jz))), M.mul(M.rz(thrashRoll), M.sc(sx * (f.dir >= 0 ? 1 : -1) * 0.88, sy * 0.88, 1))));
            drawMesh(meshes.fishCenter, cTex, jMat, 1.0, 1, 0, [0, 0], fa ? fightTint : f.sp.tint);
          }
        }
      } else {
        const wob = Math.sin(f.phase) * 0.08;
        const depthNorm = Math.max(0, Math.min(1, (-f.y - 0.25) / 0.88));
        const subTint = [
          1.16 - depthNorm * 0.44,
          1.18 - depthNorm * 0.30,
          1.14 - depthNorm * 0.05
        ];
        const baseAlpha = 0.99 - depthNorm * 0.14;
        const alphaF = f.isLegendary ? baseAlpha * (f.fadeAlpha ?? 1) : baseAlpha;
        const scSwim = 1.24 - depthNorm * 0.08;
        const baseYaw = f.heading !== undefined ? -f.heading : (f.dir > 0 ? 0 : Math.PI);
        const swimYaw = baseYaw + Math.sin(f.phase * 1.05) * 0.12 + (f.turnVel || 0) * 0.10;
        const turnFlex = Math.min(0.055, Math.abs(f.turnVel || 0) * 0.042);
        const fm3 = M.mul(M.tr(f.x, f.y, f.z + wob), M.mul(M.ry(swimYaw), M.sc(sx * scSwim, sy * scSwim, sx * scSwim)));
        if (!drawFish3D(f.sp, fm3, { alpha: alphaF, tint: subTint, t, flexAmp: 0.065 + turnFlex, flexPhase: f.phase * 1.4, arch: 0.01 })) {
          const sTex = fa ? (Math.floor(f.phase * 1.6) % 2 === 0 ? fa.swim0 : fa.swim1) : f.sp.tex;
          const fm = M.mul(M.tr(f.x, f.y, f.z + wob), M.mul(M.ry(f.dir > 0 ? 0 : Math.PI), M.mul(M.rx(-Math.PI / 2), M.sc(sx * scSwim, sy * scSwim, 1))));
          drawMesh(meshes.fishQuad, sTex, fm, alphaF, 1, 0, [0, 0], subTint);
        }
      }
    });

    if (game.rodEquipped && game.state !== 'SHOWCASE') {
      let hx, hy, hz, tipX, tipY, tipZ, rodBend = 0.22;
      const bLeanRod = game.player.battleLean || 0;
      const tpRod = (game.player.techPoseTimer || 0) > 0 ? game.player.techPose : null;
      const jcActive = (game.player.jumpCritPoseTimer || 0) > 0;
      if (fpMode) {
        hx = cp.ex + cp.fx * 0.52 - cp.ux * 0.42 + cp.rx * (bLeanRod * 0.14);
        hy = cp.ey + cp.fy * 0.52 - cp.uy * 0.42 + cp.ry * (bLeanRod * 0.14);
        hz = cp.ez + cp.fz * 0.52 - cp.uz * 0.42 + cp.rz * (bLeanRod * 0.14);
        let fwdLen = 2.05, upOff = 0.22, sideOff = game.rodTilt * 0.78;
        rodBend = 0.20;
        if (game.state === 'CHARGING') {
          fwdLen = 1.35 - game.castPower * 0.52;
          upOff = 0.58 + game.castPower * 0.56;
          sideOff = 0; rodBend = 0.30 + game.castPower * 0.18;
        } else if (game.state === 'CASTING') {
          const inSw = (game.player.castElapsed || 0) < 0.24;
          fwdLen = inSw ? 2.25 : 2.10;
          upOff = inSw ? 0.58 : 0.26;
          sideOff = 0; rodBend = inSw ? 0.48 : 0.24;
        } else if (jcActive) {
          fwdLen = 1.85; upOff = 1.05; sideOff = bLeanRod * 0.45; rodBend = 0.58;
        } else if (game.strikeTimer > 0) {
          fwdLen = 1.95; upOff = 0.72; sideOff = game.rodTilt * 0.45; rodBend = 0.42;
        } else if (game.state === 'FIGHTING') {
          const pullF = game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir;
          const bracing = Boolean(game.fight.heavyDive || game.fight.runicShock || game.fight.armorBrace || game.fight.tension >= 72);
          fwdLen = bracing ? 1.92 : 2.05;
          upOff = (bracing ? 0.04 : 0.24) - (game.fight.tension / 100) * 0.54;
          sideOff = bLeanRod * 1.12 + pullF * 0.26;
          rodBend = 0.34 + (game.fight.tension / 100) * 0.68 + (bracing ? 0.14 : 0) + Math.abs(pullF) * 0.08;
        } else if (tpRod) {
          if (tpRod === 'UP') { upOff = 0.76; rodBend = 0.38; }
          else if (tpRod === 'DOWN') { upOff = -0.32; rodBend = 0.34; }
          else if (tpRod === 'LEFT') { sideOff = -0.92; rodBend = 0.34; }
          else if (tpRod === 'RIGHT') { sideOff = 0.92; rodBend = 0.34; }
        }
        tipX = cp.ex + cp.fx * fwdLen + cp.ux * upOff + cp.rx * sideOff;
        tipY = cp.ey + cp.fy * fwdLen + cp.uy * upOff + cp.ry * sideOff;
        tipZ = cp.ez + cp.fz * fwdLen + cp.uz * upOff + cp.rz * sideOff;
      } else {
        hx = hDrawPos[0] + Math.cos(billA) * (handOffset * heroScaleX); hy = hDrawPos[1] + handHeight; hz = hDrawPos[2] - Math.sin(billA) * (handOffset * heroScaleX);
        const tgtX = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.x : game.lure.x;
        const tgtZ = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.z : game.lure.z;
        const aimAngle = Math.atan2(tgtZ - hDrawPos[2], tgtX - hDrawPos[0]);
        const fwdX = Math.cos(aimAngle), fwdZ = Math.sin(aimAngle);
        const latX = -fwdZ, latZ = fwdX;
        const rodLen = 1.68;
        const pullF = game.state === 'FIGHTING' ? (game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir) : 0;
        let tipLatOff = (game.state === 'FIGHTING' ? bLeanRod * 1.24 : game.rodTilt * 0.85) + pullF * 0.26;
        let tipExtraY = 0;
        if (tpRod === 'UP') tipExtraY = 0.58;
        else if (tpRod === 'DOWN') tipExtraY = -0.56;
        else if (tpRod === 'LEFT') tipLatOff = -0.98;
        else if (tpRod === 'RIGHT') tipLatOff = 0.98;
        tipX = hx + fwdX * rodLen + latX * tipLatOff;
        tipY = hDrawPos[1] + 1.58 + tipExtraY - (game.state === 'FIGHTING' ? game.fight.tension * 0.0095 : 0);
        tipZ = hz + fwdZ * rodLen + latZ * tipLatOff;
        if (game.state === 'CHARGING') {
          tipX = hDrawPos[0] + 0.95 + game.castPower * 0.75;
          tipY = hDrawPos[1] + 1.96 + game.castPower * 0.48;
          tipZ = hDrawPos[2] - fwdZ * 0.4;
          rodBend = 0.35 + game.castPower * 0.24;
        } else if (game.state === 'CASTING') {
          const inSw = (game.player.castElapsed || 0) < 0.24;
          tipX = hx + fwdX * (inSw ? 1.98 : 1.82);
          tipY = hDrawPos[1] + (inSw ? 1.92 : 1.50);
          tipZ = hz + fwdZ * (inSw ? 1.98 : 1.82);
          rodBend = inSw ? 0.52 : 0.25;
        } else if (jcActive) {
          tipX = hx + fwdX * 1.48 + latX * (bLeanRod * 0.45);
          tipY = hDrawPos[1] + 2.48;
          tipZ = hz + fwdZ * 1.48 + latZ * (bLeanRod * 0.45);
          rodBend = 0.60;
        } else if (game.strikeTimer > 0) {
          tipX = hx + fwdX * 1.92 + latX * (game.rodTilt * 0.45);
          tipY = hDrawPos[1] + 1.98;
          tipZ = hz + fwdZ * 1.92 + latZ * (game.rodTilt * 0.45);
          rodBend = 0.48;
        } else if (game.state === 'FIGHTING' || game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE') {
          const bracing = game.state === 'FIGHTING' && Boolean(game.fight.heavyDive || game.fight.runicShock || game.fight.armorBrace || game.fight.tension >= 72);
          if (bracing) tipY -= 0.22;
          const strikeFlex = game.state !== 'FIGHTING'
            ? ((game.strikeActive ? 0.16 : 0) + (game.lure.linePulse || 0) * 0.20 + (tpRod ? 0.18 : 0))
            : 0;
          rodBend = game.state === 'FIGHTING'
            ? (0.36 + (game.fight.tension / 100) * 0.68 + (bracing ? 0.16 : 0) + Math.abs(bLeanRod) * 0.14 + Math.abs(pullF) * 0.08)
            : (0.22 + strikeFlex);
        }
      }

      // Thematic 2D-in-3D rod particles (Steam puffs & Rune motes)
      if (game.equippedRod.id === 'steam' && Math.random() < 0.09) {
        game.particles.push({
          x: hx + (tipX - hx) * 0.25, y: hy + 0.08, z: hz + (tipZ - hz) * 0.25,
          vx: (Math.random() - 0.5) * 0.25, vy: 0.7 + Math.random() * 0.35, vz: (Math.random() - 0.5) * 0.25,
          life: 0.45, maxLife: 0.45, mist: true, tint: [0.92, 0.95, 0.98]
        });
      } else if (game.equippedRod.id === 'rune' && Math.random() < 0.12) {
        const u = 0.35 + Math.random() * 0.65;
        game.particles.push({
          x: hx + (tipX - hx) * u, y: hy + (tipY - hy) * u + rodBend * 0.4, z: hz + (tipZ - hz) * u,
          vx: (Math.random() - 0.5) * 0.18, vy: 0.45 + Math.random() * 0.25, vz: (Math.random() - 0.5) * 0.18,
          life: 0.52, maxLife: 0.52, ember: true, tint: [0.22, 0.98, 0.92]
        });
      }

      let lineVib = 0, lineTint = [1, 1, 1];
      if (game.state === 'FIGHTING') {
        const tens = game.fight.tension;
        if (tens >= 50) {
          const crit = (tens - 50) / 50;
          const jAmp = (fpMode ? 0.014 : 0.022) + (fpMode ? 0.018 : 0.036) * crit;
          tipX += Math.sin(t * 62) * jAmp;
          tipY += Math.cos(t * 76) * jAmp;
          tipZ += Math.sin(t * 53) * jAmp;
        }
        if (tens > 65 && Math.random() < 0.28) {
          const mx = (tipX + game.lure.x) * 0.5 + (Math.random() - 0.5) * 0.15;
          const my = (tipY + game.lure.y) * 0.5 + (Math.random() - 0.5) * 0.12;
          const mz = (tipZ + game.lure.z) * 0.5 + (Math.random() - 0.5) * 0.15;
          game.particles.push({
            x: mx, y: my, z: mz,
            vx: (Math.random() - 0.5) * 1.1, vy: 0.9 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 1.1,
            life: 0.32, maxLife: 0.35, star: tens > 78, drop: tens <= 78,
            tint: tens > 78 ? [1.0, 0.35, 0.25] : [1.0, 0.90, 0.40]
          });
        }
        lineVib = (tens / 100) * 0.052;
        const fDirNow = game.fight.fishDir || 0;
        const isRelNow = fDirNow !== 0 && Math.sign(game.rodTilt) === fDirNow && Math.abs(game.rodTilt) > 0.38 && !game.reeling;
        const isWrongNow = (fDirNow !== 0 && Math.sign(game.rodTilt) === -fDirNow && Math.abs(game.rodTilt) > 0.35) || (fDirNow === 0 && Math.abs(game.rodTilt) > 0.36);
        if (isRelNow) {
          const p = 0.5 + 0.5 * Math.sin(t * 14);
          lineTint = [0.16 + 0.16 * p, 1.0, 0.85 + 0.15 * p];
        } else if (isWrongNow || tens > 75) {
          lineTint = (Math.floor(t * 14) % 2 === 0) ? [1.0, 0.20, 0.24] : [1.0, 0.62, 0.22];
        } else if (fDirNow === 0 && Math.abs(game.rodTilt) <= 0.36) {
          lineTint = [0.36, 1.0, 0.58];
        } else if (tens > 45) {
          lineTint = [1.0, 0.85, 0.35];
        }
      } else if (isOctopusArena() && game.boss.phase === 'REELING_TENTACLE') {
        lineVib = 0.028 + (game.boss.reelProgress / 100) * 0.026;
        lineTint = (Math.floor(t * 14) % 2 === 0) ? [1.0, 0.92, 0.36] : [0.38, 0.96, 1.0];
      } else if (game.state === 'FISHING' && (game.strikeActive || (game.lure.linePulse || 0) > 0.05)) {
        lineVib = (game.lure.linePulse || 0) * 0.022;
        if (game.strikeActive) lineTint = [1.0, 0.92, 0.48];
      }
      const isTaut = game.state === 'FIGHTING' || game.strikeActive || (game.lure.linePulse || 0) > 0.25 || (isOctopusArena() && game.boss.phase === 'REELING_TENTACLE');
      drawRodLine(hx, hy, hz, tipX, tipY, tipZ, rodBend, isTaut, game.equippedRod.tint, lineVib, lineTint, [ex, ey, ez], t);
    }

    let showcaseFx = hPos[0], showcaseFy = hPos[1] + 0.9, showcaseFz = hPos[2];
    let showcaseGantryShadow = null;
    if (game.state === 'SHOWCASE' && game.showcase.sp) {
      const sp = game.showcase.sp;
      const cd = game.showcase.catchData;
      const cm = (cd && cd.cm) || sp.avgCm || sp.baseCm || 30;
      const pTier = game.showcase.poseTier || getShowcasePoseTier(sp, cm);
      const isRay = sp.bodyShape === 'ray' || sp.id === 'ether_manta' || sp.id === 'raia_veu_cinzento';
      const isTall = isRay || sp.id === 'coroa_de_ambar' || sp.id === 'soberano_sino_afogado' || sp.id === 'bronze_nautilus' || sp.id === 'abyss_lantern' || sp.id === 'stone_guardian';
      const fa = getFishAsset(sp);
      const sTex = fa ? (Math.floor(t * 6) % 2 === 0 ? fa.caught0 : fa.caught1) : sp.caughtTex;
      const sTint = fa ? [1, 1, 1] : sp.tint;
      const fmModel = meshes.fishModels && (meshes.fishModels[sp.id] || meshes.fishModels._default);
      const scCfg = (fmModel && fmModel.showcaseCfg) || { style: 'FRANTIC', thrashFreq: 13.0, thrashAmp: 0.11 };
      const thrashBurst = (game.showcase.thrashTimer || 0) > 0 ? Math.min(1, game.showcase.thrashTimer / 0.35) : 0;
      const thrashK = 0.25 + thrashBurst * 0.75;
      const flexAmpNow = (scCfg.thrashAmp || 0.10) * (0.35 + thrashBurst * 0.95);
      const flexFreqNow = scCfg.thrashFreq || 12.0;
      const flexPhNow = t * flexFreqNow;
      const insYaw = game.showcase.inspectYaw || 0;
      const insPitch = game.showcase.inspectPitch || 0;
      const fwdX = Math.sin(billA), fwdZ = Math.cos(billA);
      const latX = Math.cos(billA), latZ = -Math.sin(billA);

      if (pTier === 'GIANT') {
        const gantryScale = Math.max(1.0, Math.min(1.42, 0.94 + Math.max(0, cm - 100) / 380));
        const sideDist = -(1.14 + Math.min(0.24, Math.max(0, cm - 100) / 900));
        const gx = hPos[0] + latX * sideDist + fwdX * 0.04;
        const gy = hPos[1];
        const gz = hPos[2] + latZ * sideDist + fwdZ * 0.04;
        const gMat = M.mul(M.tr(gx, gy, gz), M.mul(M.ry(billA), M.sc(gantryScale, gantryScale, gantryScale)));
        drawMesh(meshes.showcaseGantryWood, tex.wood, gMat, 1, 0, 0, [0, 0], [0.95, 0.88, 0.78]);
        drawMesh(meshes.showcaseGantryMetal, tex.rust, gMat, 1, 0, 0, [0, 0], [0.90, 0.92, 0.96]);
        showcaseGantryShadow = [gx - latX * 0.25 * gantryScale, gy + 0.035, gz - latZ * 0.25 * gantryScale, 1.35 * gantryScale, 0.85 * gantryScale];

        const fishLen = Math.max(1.30, Math.min(gantryScale * 1.66, 1.18 + (Math.max(0, cm - 100) / 220) * 1.15));
        const fishThick = fishLen * (isRay ? 1.38 : (isTall ? 1.18 : 1.0));
        const hookY = gy + 2.04 * gantryScale;
        const fy = Math.max(gy + 0.68, hookY - fishLen * 0.50);
        const fx = gx + fwdX * 0.14;
        const fz = gz + fwdZ * 0.14;
        const rotZ = Math.PI / 2 + Math.sin(t * 2.6) * (0.045 + thrashBurst * 0.055);
        const fm3 = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA + insYaw), M.mul(M.rx(insPitch), M.mul(M.rz(rotZ), M.sc(fishLen, fishThick, fishLen)))));
        if (!drawFish3D(sp, fm3, { t, flexAmp: flexAmpNow, flexFreq: flexFreqNow, flexPhase: flexPhNow, arch: 0.02 * thrashK, thrashK })) {
          const fm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(rotZ), M.sc(fishLen, fishThick, 1))));
          drawMesh(meshes.fishCenter, sTex, fm, 1.0, 1, 0, [0, 0], sTint);
        }
        showcaseFx = fx; showcaseFy = fy; showcaseFz = fz;
      } else if (pTier === 'MEDIUM') {
        const len = Math.max(0.86, Math.min(1.46, 0.78 + (Math.max(0, cm - 35) / 65) * 0.62));
        const hSc = len * (isRay ? 1.38 : (isTall ? 1.18 : 1.04));
        const fx = hPos[0] + latX * (-0.16) + fwdX * 0.28;
        const fy = hPos[1] + 0.78;
        const fz = hPos[2] + latZ * (-0.16) + fwdZ * 0.28;
        const rotZ = -0.06 + Math.sin(t * 6.5) * (0.045 + thrashBurst * 0.09);
        const fm3 = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA + insYaw), M.mul(M.rx(insPitch), M.mul(M.rz(rotZ), M.sc(len, hSc, len)))));
        if (!drawFish3D(sp, fm3, { t, flexAmp: flexAmpNow, flexFreq: flexFreqNow, flexPhase: flexPhNow, arch: 0.025 * thrashK, thrashK })) {
          const fm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(rotZ), M.sc(len, hSc, 1))));
          drawMesh(meshes.fishCenter, sTex, fm, 1.0, 1, 0, [0, 0], sTint);
        }
        showcaseFx = fx; showcaseFy = fy; showcaseFz = fz;
      } else {
        const len = Math.max(0.52, Math.min(0.92, 0.38 + (Math.min(48, cm) / 35) * 0.46));
        const hSc = len * (isRay ? 1.38 : (isTall ? 1.18 : 1.04));
        const fx = hPos[0] + latX * (-0.44) + fwdX * 0.22;
        const fy = hPos[1] + 1.04;
        const fz = hPos[2] + latZ * (-0.44) + fwdZ * 0.22;
        const rotZ = 0.36 + Math.sin(t * 11) * (0.10 + thrashBurst * 0.14);
        const fm3 = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA + insYaw), M.mul(M.rx(insPitch), M.mul(M.rz(rotZ), M.sc(len, hSc, len)))));
        if (!drawFish3D(sp, fm3, { t, flexAmp: flexAmpNow, flexFreq: flexFreqNow, flexPhase: flexPhNow, arch: 0.03 * thrashK, thrashK })) {
          const fm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(rotZ), M.sc(len, hSc, 1))));
          drawMesh(meshes.fishCenter, sTex, fm, 1.0, 1, 0, [0, 0], sTint);
        }
        showcaseFx = fx; showcaseFy = fy; showcaseFz = fz;
      }
    }

    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && game.state !== 'SHOWCASE') {
      const lrId = game.equippedLure.id || 'popper';
      const lureAsset = tex.lures && tex.lures[lrId];
      const lureSprite = lureAsset ? lureAsset.sprite : tex.bobberStripe;
      const fm = (game.state === 'FIGHTING' && game.fightMouthPos) ? game.fightMouthPos : null;
      const lxDraw = fm ? fm.x : game.lure.x;
      const lyDraw = fm ? fm.y : Math.max(0.05, game.lure.y);
      const lzDraw = fm ? fm.z : game.lure.z;
      const lYaw = Math.atan2(ex - lxDraw, ez - lzDraw);
      const lRoll = Math.sin(t * 4.2) * 0.08 + (game.state === 'CASTING' ? Math.sin(t * 16) * 0.22 : 0) + (game.lure.bobberWobble || 0) * Math.sin(t * 26) * 0.42;
      const perfBoost = game.perfectCast ? [1.15, 1.15, 1.15] : [1, 1, 1];
      if (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE') {
        const gLure = _gerstnerFn
          ? _gerstnerFn(game.lure.x, game.lure.z, t, game.wind.strength || 0.4, isPs1)
          : { dx: 0, dy: 0, dz: 0 };
        const surfY = game.state === 'BITE'
          ? -0.14 + Math.sin(t * 26) * 0.06
          : (game.state === 'FAKE_BITE'
            ? 0.01 + Math.sin(t * 22) * 0.05 + gLure.dy * 0.5
            : 0.08 + Math.sin(t * 4) * 0.016 + gLure.dy * 0.72 + (game.lure.bobberDip || 0) + Math.sin(t * 24) * (game.lure.bobberRecoil || 0) * 0.18);
        const topwater = game.lure.y > -0.18;
        const bobX = topwater ? Math.min(game.player.x - 0.8, game.lure.x + 0.24) : game.lure.x;
        const bobYaw = Math.atan2(ex - bobX, ez - game.lure.z);
        drawMesh(meshes.lureQuad, tex.bobberFloat, M.mul(M.tr(bobX, surfY, game.lure.z), M.mul(M.ry(bobYaw), M.mul(M.rz(lRoll), M.sc(0.95, 0.95, 1)))), 1, 1, 0, [0, 0], perfBoost);
        const lureDrawY = topwater ? Math.max(0.06, game.lure.y + 0.14) : game.lure.y;
        const lureSc = topwater ? 0.92 : 0.78;
        const lureSkin = (game.equippedSkins && game.equippedSkins.lure) ? REWARD_SKINS.find(s => s.id === game.equippedSkins.lure) : null;
        const lSk = (lureSkin && lureSkin.tint) ? lureSkin.tint : [1, 1, 1];
        const lureDepthTint = topwater
          ? [perfBoost[0] * lSk[0], perfBoost[1] * lSk[1], perfBoost[2] * lSk[2]]
          : [0.82 * perfBoost[0] * lSk[0], 0.92 * perfBoost[1] * lSk[1], 1.0 * perfBoost[2] * lSk[2]];
        drawMesh(meshes.lureQuad, lureSprite, M.mul(M.tr(game.lure.x, lureDrawY, game.lure.z), M.mul(M.ry(lYaw), M.mul(M.rz(-lRoll * 0.8), M.sc(lureSc, lureSc, 1)))), 1, 1, 0, [0, 0], lureDepthTint);
      } else {
        const lureSkin = (game.equippedSkins && game.equippedSkins.lure) ? REWARD_SKINS.find(s => s.id === game.equippedSkins.lure) : null;
        const lSk = (lureSkin && lureSkin.tint) ? lureSkin.tint : [1, 1, 1];
        drawMesh(meshes.lureQuad, lureSprite, M.mul(M.tr(lxDraw, lyDraw, lzDraw), M.mul(M.ry(lYaw), M.mul(M.rz(lRoll), M.sc(0.84, 0.84, 1)))), 1, 1, 0, [0, 0], [perfBoost[0] * lSk[0], perfBoost[1] * lSk[1], perfBoost[2] * lSk[2]]);
      }
    }
    if (game.state === 'BITE' || (game.state === 'FISHING' && game.strikeAlertTimer > 0)) {
      const ax = game.lure.x, ay = 0.38 + Math.abs(Math.sin(t * 14)) * 0.22, az = game.lure.z;
      drawMesh(meshes.alert, tex.alert, M.mul(M.tr(ax, ay, az), M.ry(Math.atan2(ex - ax, ez - az))), 1, 1);
    }
    if (game.techPop.timer > 0 && game.techPop.tex) {
      const pPop = game.techPop.timer / game.techPop.maxTimer;
      const py = game.techPop.y + (1 - pPop) * 0.68;
      const pYaw = Math.atan2(ex - game.techPop.x, ez - game.techPop.z);
      const pSc = 0.95 + Math.sin((1 - pPop) * Math.PI) * 0.25;
      drawMesh(meshes.alert, game.techPop.tex, M.mul(M.tr(game.techPop.x, py, game.techPop.z), M.mul(M.ry(pYaw), M.sc(pSc, pSc, 1))), Math.min(1, pPop * 1.4), 1, 0, [0, 0], game.techPop.tint);
    }
    if (game.hookStar.timer > 0) {
      const hs = 0.7 + (0.55 - game.hookStar.timer) * 2.4;
      drawMesh(meshes.impact, tex.impactStar, M.mul(M.tr(game.hookStar.x, game.hookStar.y, game.hookStar.z), M.mul(M.ry(Math.atan2(ex - game.hookStar.x, ez - game.hookStar.z)), M.mul(M.rz(t * 6), M.sc(hs, hs, 1)))), 1, 1);
    }
    // Sem indicativos flutuantes sobre o peixe durante FIGHTING: leitura 100% natural pelo nado, orientação, rastro em V, linha e som.

    const gpuParticlesReady = Boolean(RenderMod.drawGpuParticles && gpuParticleProg && !game.inHouse && meshes.particle);
    if (RenderMod.drawInstancedBatch) {
      if (game.particles.length > 0) {
        const starInst = [], dropInst = [], defInst = [];
        for (let i = 0; i < game.particles.length; i++) {
          const p = game.particles[i];
          const baseSc = p.star ? 1.35 : (p.drop ? 1.25 : (p.mist ? 1.65 : 1.0));
          const sc = baseSc * Math.max(0.24, p.life / p.maxLife);
          const item = {
            mat: M.mul(M.tr(p.x, p.y, p.z), M.mul(M.ry(Math.atan2(ex - p.x, ez - p.z)), M.sc(sc, sc, 1))),
            tint: p.tint || [1, 1, 1]
          };
          if (p.star) starInst.push(item);
          else if (p.drop) dropInst.push(item);
          else defInst.push(item);
        }
        const rCtx = _renderCtx();
        if (starInst.length) RenderMod.drawInstancedBatch(rCtx, 'particles_star', meshes.particle, tex.starSpark, starInst, { alphaTest: 1 });
        if (dropInst.length) RenderMod.drawInstancedBatch(rCtx, 'particles_drop', meshes.particle, tex.dropTex, dropInst, { alphaTest: 1 });
        if (defInst.length) RenderMod.drawInstancedBatch(rCtx, 'particles_default', meshes.particle, tex.particle, defInst, { alphaTest: 1 });
      }
      if (!gpuParticlesReady && phaseNow !== 'NIGHT' && game.windMotes.length > 0) {
        const moteTint = phaseNow === 'DUSK' ? [1.0, 0.68, 0.30] : (phaseNow === 'DAWN' ? [1.0, 0.76, 0.80] : [1.0, 0.85, 0.62]);
        const moteInst = new Array(game.windMotes.length);
        for (let i = 0; i < game.windMotes.length; i++) {
          const m = game.windMotes[i];
          const my = m.y + Math.sin(t * 2.2 + m.ph) * 0.25;
          moteInst[i] = {
            mat: M.mul(M.tr(m.x, my, m.z), M.mul(M.ry(Math.atan2(ex - m.x, ez - m.z)), M.sc(0.42, 0.42, 1))),
            tint: moteTint
          };
        }
        RenderMod.drawInstancedBatch(_renderCtx(), 'windMotes', meshes.particle, tex.particle, moteInst, { alpha: 0.65, alphaTest: 1 });
      }
    } else {
      game.particles.forEach(p => {
        const pTex = p.star ? tex.starSpark : (p.drop ? tex.dropTex : tex.particle);
        const baseSc = p.star ? 1.35 : (p.drop ? 1.25 : (p.mist ? 1.65 : 1.0));
        const sc = baseSc * Math.max(0.24, p.life / p.maxLife);
        drawMesh(meshes.particle, pTex, M.mul(M.tr(p.x, p.y, p.z), M.mul(M.ry(Math.atan2(ex - p.x, ez - p.z)), M.sc(sc, sc, 1))), 1, 1, 0, [0, 0], p.tint || [1, 1, 1]);
      });

      if (!gpuParticlesReady && phaseNow !== 'NIGHT') {
        const moteTint = phaseNow === 'DUSK' ? [1.0, 0.68, 0.30] : (phaseNow === 'DAWN' ? [1.0, 0.76, 0.80] : [1.0, 0.85, 0.62]);
        game.windMotes.forEach(m => {
          const my = m.y + Math.sin(t * 2.2 + m.ph) * 0.25;
          drawMesh(meshes.particle, tex.particle, M.mul(M.tr(m.x, my, m.z), M.mul(M.ry(Math.atan2(ex - m.x, ez - m.z)), M.sc(0.42, 0.42, 1))), 0.65, 1, 0, [0, 0], moteTint);
        });
      }
    }

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (gpuParticlesReady) {
      const gpFogS = isOctopusArena() ? 18.0 : (inGrotto ? 18.0 : (isSanctuary() ? (isRain ? 13.0 : 18.0) : (isRain ? 13.0 : 22.0)));
      const gpFogE = isOctopusArena() ? 54.0 : (inGrotto ? 62.0 : (isSanctuary() ? (isRain ? 36.0 : 52.0) : (isRain ? 44.0 : 82.0)));
      const windGustK = Math.max(0, Math.min(1.5, game.wind ? game.wind.gust : 0));
      const pathDustAlpha = (isCanyon() && !inGrotto && !game.inHouse && !isRain)
        ? Math.min(0.66, 0.05 + (game.wind ? game.wind.strength : 0.4) * 0.14 + Math.pow(windGustK, 1.3) * 0.40)
        : 0.0;
      const fireflyFade = Math.max(0, Math.min(0.72, ((lc ? lc.nightK : 0) - 0.22) * 0.92));
      RenderMod.drawGpuParticles(_renderCtx(), meshes.particle, {
        viewMat,
        projMat,
        camPos: [ex, ey, ez],
        time: t,
        windParams: [game.wind.strength, game.wind.dirX, game.wind.dirZ],
        planetCurve: game.planetCurve,
        curveCenter: [curveCx, curveCz],
        ps1Snap: snapVal,
        dither: ditherVal,
        fogColor: wLight.fog,
        fogStart: gpFogS,
        fogEnd: gpFogE,
        rainAlpha: isRain ? 0.72 : 0.0,
        moteAlpha: phaseNow === 'NIGHT' ? 0.0 : 0.62,
        fireflyAlpha: fireflyFade,
        pathDustAlpha,
      });
    }
    if (RenderMod.spawnVoronoiFracture) {
      if (isOctopusArena() && game.boss && Array.isArray(game.boss.tentacles)) {
        game.boss.tentacles.forEach(tn => {
          if (tn.cut && !tn._fractured) {
            tn._fractured = true;
            RenderMod.spawnVoronoiFracture(game, [tn.x, Math.max(0.5, tn.y), tn.z], {
              count: 16, speed: 4.2, scale: 0.42, tint: [0.45, 0.72, 0.92],
            });
          }
        });
      }
      if (isCanyon() && game.golemEvent) {
        const geFx = game.golemEvent;
        if ((geFx.phase === 'OPENING' || geFx.phase === 'RISING') && !geFx._fractured) {
          geFx._fractured = true;
          RenderMod.spawnVoronoiFracture(game, [GOLEM_POS.x, 0.45, GOLEM_POS.z], {
            count: 16, speed: 4.1, scale: 0.42, tint: [0.64, 0.78, 0.86],
          });
        }
        if (geFx.phase === 'RISING' && geFx.riseT >= 0.42 && !geFx._fractured2) {
          geFx._fractured2 = true;
          RenderMod.spawnVoronoiFracture(game, [GOLEM_POS.x, 1.45, GOLEM_POS.z], {
            count: 12, speed: 3.4, scale: 0.34, tint: [0.76, 0.68, 0.62],
          });
        }
      }
    }
    if (RenderMod.stepAndDrawVoronoiShards && !game.inHouse) {
      RenderMod.stepAndDrawVoronoiShards(_renderCtx(), game, meshes.smallPebble || meshes.relicCrystal, tex.stone, rawDt);
    }
    if (RenderMod.drawFractalLightning && !inGrotto && !game.inHouse && meshes.dynLine) {
      if (isRain) {
        game._skyBoltTimer = (game._skyBoltTimer !== undefined ? game._skyBoltTimer : 4.5) - rawDt;
        if (game._skyBoltTimer <= 0) {
          game._skyBoltTimer = 5.5 + Math.random() * 4.5;
          game._skyBoltActive = 0.24;
          game._skyBoltX = (Math.random() - 0.5) * 26;
          game._skyBoltZ = -14 - Math.random() * 14;
        }
        if ((game._skyBoltActive || 0) > 0) {
          game._skyBoltActive -= rawDt;
          const bx = game._skyBoltX || -4;
          const bz = game._skyBoltZ || -18;
          const boltCol = game.weather.type === 'ETHER_RAIN' ? [0.58, 0.82, 1.0] : [0.88, 0.95, 1.0];
          RenderMod.drawFractalLightning(_renderCtx(), [bx, 18.0, bz], [bx + 1.5, 0.0, bz + 1.0], [ex, ey, ez], {
            generations: 4, displacement: 1.4, branchChance: 0.45, seed: Math.floor(t * 28), thickness: 0.08, color: boltCol,
          });
        }
      }
      if (isCanyon() && game.golemEvent && (game.golemEvent.boltTimer || 0) > 0) {
        const geB = game.golemEvent;
        if (geB.phase === 'ENERGY') {
          const lOrbPos = [LEVER_POS.x - Math.sin(geB.leverAngle) * 0.92, LEVER_POS.y + Math.cos(geB.leverAngle) * 0.92, LEVER_POS.z];
          const tgtPos = geB.energySeq >= 3 ? [GOLEM_POS.x + 1.45, 0.35, GOLEM_POS.z + 1.1] : [-17.15, 2.25, -18.54];
          RenderMod.drawFractalLightning(_renderCtx(), lOrbPos, tgtPos, [ex, ey, ez], {
            generations: 3, displacement: 0.35, branchChance: 0.35, seed: Math.floor(t * 36), thickness: 0.045, color: [0.35, 0.96, 1.0],
          });
        } else if (geB.phase === 'REVEAL') {
          const corePos = [GOLEM_POS.x + Math.sin(0.55) * 0.62, 1.94, GOLEM_POS.z + Math.cos(0.55) * 0.62];
          RenderMod.drawFractalLightning(_renderCtx(), corePos, [GOLEM_POS.x - 1.05, 2.65, GOLEM_POS.z + 0.3], [ex, ey, ez], {
            generations: 3, displacement: 0.32, branchChance: 0.4, seed: Math.floor(t * 42), thickness: 0.05, color: [0.42, 0.98, 1.0],
          });
          RenderMod.drawFractalLightning(_renderCtx(), corePos, [GOLEM_POS.x + 1.05, 2.65, GOLEM_POS.z - 0.3], [ex, ey, ez], {
            generations: 3, displacement: 0.32, branchChance: 0.4, seed: Math.floor(t * 42 + 7), thickness: 0.05, color: [0.42, 0.98, 1.0],
          });
        }
      }
    }

    // 2. PS1 Contact Shadows (Hero, Robot, Tent, Trees/Cacti & Jumping Fish)
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-2.0, -4.0);
    const drawShadow = (sx0, sy0, sz0, rxS, rzS, alpha = 0.72) => {
      drawMesh(meshes.shadowQuad, tex.shadow, M.mul(M.tr(sx0, sy0, sz0), M.mul(M.rx(-Math.PI / 2), M.sc(rxS, rzS, 1))), alpha, 0);
    };
    const pcfShadowsActive = shadowStrengthNow > 0.05 && !isPs1;
    if (!fpMode && !inBoatNow) drawShadow(hPos[0], hPos[1] + 0.035, hPos[2], 1.15, 0.78, 0.75);
    if (showcaseGantryShadow) drawShadow(showcaseGantryShadow[0], showcaseGantryShadow[1], showcaseGantryShadow[2], showcaseGantryShadow[3], showcaseGantryShadow[4], 0.65);
    const bShadowFp = (getActiveBoatPrefab() && getActiveBoatPrefab().visual && getActiveBoatPrefab().visual.shadowFootprint)
      ? getActiveBoatPrefab().visual.shadowFootprint
      : [1.75, 2.75, 0.55];
    drawShadow(isSailingBoat() ? game.boat.x : BOAT_POS.x, 0.03, isSailingBoat() ? game.boat.z : BOAT_POS.z, bShadowFp[0], bShadowFp[1], bShadowFp[2]);
    if (isCanyon()) {
      drawShadow(ROBOT_POS.x, ROBOT_POS.y + 0.035, ROBOT_POS.z, 1.35, 1.05, 0.80);
      if (isCartographerPresent()) drawShadow(CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.y + 0.035, CARTOGRAPHER_POS.z, 1.05, 0.72, 0.72);
      if (!pcfShadowsActive) {
        drawShadow(12.60, 1.345, -6.10, 2.9, 2.9, 0.65);
        drawShadow(WINDMILL_POS.x, 1.345, WINDMILL_POS.z, 2.15, 2.15, 0.72);
        [[16.80, -7.80], [18.20, -2.40], [13.10, -9.20], [12.40, 9.20], [6.30, 9.30], [19.00, 5.10]].forEach(([tx0, tz0]) => drawShadow(tx0, 1.345, tz0, 2.35, 2.15, 0.52));
        [[5.10, -6.20], [5.20, 7.60], [4.85, -2.60]].forEach(([px0, pz0]) => drawShadow(px0, 1.345, pz0, 1.55, 1.55, 0.48));
        [[5.10, -8.80], [18.10, -8.40], [16.20, -3.20], [18.60, 9.20], [5.20, 9.10], [11.40, 8.90]].forEach(([cx0, cz0]) => drawShadow(cx0, 1.345, cz0, 0.85, 0.85, 0.45));
      }
      drawShadow(TROPHY_POS.x, 1.345, TROPHY_POS.z, 0.95, 1.85, 0.65);
      if (game.upgrades.bucketLv >= 2) drawShadow(11.40, 1.345, -2.55, 0.85, 0.85, 0.55);
      if (game.upgrades.valueLv >= 1) drawShadow(11.85, 1.345, -1.50, 0.85, 0.72, 0.55);
      if (game.upgrades.reelLv >= 1 || game.upgrades.lineLv >= 1 || game.storyStep >= 1) drawShadow(11.80, 1.345, -3.55, 0.95, 0.85, 0.55);
      game.wildlife.forEach(w => {
        if (w.kind === 'wolf') drawShadow(w.x, w.y + 0.035, w.z, 1.15, 0.55, 0.50);
        else if (w.kind === 'rabbit') drawShadow(w.x, w.y + 0.035, w.z, 0.48, 0.34, 0.42);
      });
      if (game.flyingGolem && game.flyingGolem.active) {
        drawShadow(game.flyingGolem.x, 0.04, -2.5 + Math.sin(game.flyingGolem.phase * 0.45) * 2.2, 7.6, 5.2, 0.34);
      }
    }
    if (!isOctopusArena()) game.fishes.forEach(f => {
      if (f.y > 0.0) drawShadow(f.x, 0.04, f.z, f.sp.scale[0] * 1.1, 0.7, 0.65);
      else {
        const floorY = sampleActiveLakebedY(f.x, f.z) + 0.06;
        const heightAboveBed = Math.max(0.15, f.y - floorY);
        const depthNorm = Math.max(0, Math.min(1, (-f.y - 0.25) / 3.85));
        const scBoost = 1.25 - depthNorm * 0.16;
        const alphaDist = Math.max(0.08, (0.28 + depthNorm * 0.18) * Math.exp(-heightAboveBed * 0.28));
        drawShadow(f.x, floorY, f.z, f.sp.scale[0] * scBoost, 0.76 * scBoost, alphaDist);
      }
    });
    if (game.footprints && game.footprints.length && !isCelestialGrotto()) {
      game.footprints.forEach(fp => {
        const aFp = Math.max(0, Math.min(1, fp.life / fp.maxLife)) * 0.34;
        const fpMat = M.mul(M.tr(fp.x, fp.y, fp.z), M.mul(M.ry(fp.yaw), M.mul(M.rx(-Math.PI / 2), M.sc(0.18, 0.30, 1))));
        drawMesh(meshes.shadowQuad, tex.shadow, fpMat, aFp, 0, 0, [0, 0], [0.76, 0.56, 0.38]);
      });
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // Water + Shoreline Foam + Water Surface Sun/Moon Glints, Reflections & Species Signs
    const windWaterMul = 0.88 + game.wind.strength * 0.28 + game.wind.gust * 0.16 + (game.react.waterPulse || 0) * 0.42;
    if (waterProg && waterLoc) {
      const wl = waterLoc;
      gl.useProgram(waterProg);
      gl.uniformMatrix4fv(wl.uView, false, viewMat);
      gl.uniformMatrix4fv(wl.uProj, false, projMat);
      gl.uniform3f(wl.uCamPos, ex, ey, ez);
      gl.uniform1f(wl.uPlanetCurve, game.planetCurve);
      gl.uniform2f(wl.uCurveCenter, curveCx, curveCz);
      gl.uniform1f(wl.uRealismLevel, realismLevel);
      gl.uniform1f(wl.uPs1Snap, snapVal);
      gl.uniform1f(wl.uDither, ditherVal);
      if (wl.uWatercolor) gl.uniform1f(wl.uWatercolor, isPs1 ? 0.0 : 1.0);
      gl.uniform1f(wl.uTime, t);
      if (wl.uReflTex && wl.uReflStrength && wl.uResolution) {
        if (postPipe && !isOctopusArena()) {
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, postPipe.reflFbo.tex);
          gl.uniform1i(wl.uReflTex, 2);
          gl.uniform1f(wl.uReflStrength, isPs1 ? 0.14 : (isRain ? 0.24 : 0.44));
          gl.uniform2f(wl.uResolution, canvas.width, canvas.height);
          gl.activeTexture(gl.TEXTURE0);
        } else {
          gl.uniform1f(wl.uReflStrength, 0.0);
        }
      }
      gl.uniform3f(wl.uFogColor, wLight.fog[0], wLight.fog[1], wLight.fog[2]);
      gl.uniform3f(wl.uSunDir, wLight.sunDir[0], wLight.sunDir[1], wLight.sunDir[2]);
      gl.uniform3f(wl.uSunColor, wLight.sun[0], wLight.sun[1], wLight.sun[2]);
      gl.uniform3f(wl.uAmbientColor, wLight.amb[0], wLight.amb[1], wLight.amb[2]);
      if (wl.uSkyBounceColor) gl.uniform3f(wl.uSkyBounceColor, wLight.sky[0], wLight.sky[1], wLight.sky[2]);
      if (wl.uGroundBounceColor) gl.uniform3f(wl.uGroundBounceColor, wLight.gnd[0], wLight.gnd[1], wLight.gnd[2]);
      gl.uniform3f(wl.uLanternPos, wLight.lanPos[0], wLight.lanPos[1], wLight.lanPos[2]);
      gl.uniform3f(wl.uLanternColor, wLight.lanCol[0], wLight.lanCol[1], wLight.lanCol[2]);
      gl.uniform3f(wl.uCampfirePos, wLight.firePos[0], wLight.firePos[1], wLight.firePos[2]);
      gl.uniform3f(wl.uCampfireColor, wLight.fireCol[0], wLight.fireCol[1], wLight.fireCol[2]);
      if (wl.uExtraLightPos && wl.uExtraLightColor) {
        gl.uniform3fv(wl.uExtraLightPos, extraPosArr);
        gl.uniform4fv(wl.uExtraLightColor, extraColArr);
      }
      const wFs = isOctopusArena() ? 18.0 : (isCelestialGrotto() ? 18.0 : (isSanctuary() ? (isRain ? 13.0 : 18.0) : (isRain ? 16.0 : 22.0)));
      const wFe = isOctopusArena() ? 54.0 : (isCelestialGrotto() ? 62.0 : (isSanctuary() ? (isRain ? 36.0 : 52.0) : (isRain ? 46.0 : 66.0)));
      gl.uniform1f(wl.uFogStart, wFs);
      gl.uniform1f(wl.uFogEnd, wFe);
      const sailNowW = isSailingBoat() && !game.inHouse && !isOctopusArena();
      const mooredCanyonW = !sailNowW && isCanyon() && !game.inHouse && Boolean(game.woodBoatRepaired);
      const wakeU = boatManager
        ? boatManager.getWaterShaderWakeParams(bCtxRender, {
          sailing: sailNowW,
          mooredInCanyon: mooredCanyonW,
          boatX: game.boat.x || 0,
          boatZ: game.boat.z || 0,
          boatYaw: game.boat.yaw || 0,
          boatSpeed: game.boat.speed || 0,
          mooredX: BOAT_POS.x,
          mooredZ: BOAT_POS.z,
          mooredYaw: 0.06
        })
        : {
          posX: sailNowW ? (game.boat.x || 0) : BOAT_POS.x,
          posZ: sailNowW ? (game.boat.z || 0) : BOAT_POS.z,
          fwdX: -Math.sin(sailNowW ? (game.boat.yaw || 0) : 0.06),
          fwdZ: -Math.cos(sailNowW ? (game.boat.yaw || 0) : 0.06),
          speedNorm: sailNowW ? Math.min(1.4, (game.boat.speed || 0) / 5.4) : 0.0,
          activeFlag: (sailNowW || mooredCanyonW) ? 1.0 : 0.0
        };
      const windAgW = Math.min(1.4, (game.wind.strength || 0) * 0.55 + (game.wind.gust || 0) * 0.45 + (isRain ? 0.25 : 0));
      gl.uniform4f(wl.uWaterWake, wakeU.posX, wakeU.posZ, wakeU.fwdX, wakeU.fwdZ);
      gl.uniform4f(wl.uWaterWakeMeta, wakeU.speedNorm, windAgW, game.react.waterPulse || 0, wakeU.activeFlag);
      if (wl.uLeylinePos) {
        gl.uniform4f(wl.uLeylinePos, 0, 0, 0, 0);
      }
      if (wl.uWaterFieldTex && waterFieldTex && waterField && waterField.texBytes) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, waterFieldTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, waterField.n, waterField.n, gl.RGBA, gl.UNSIGNED_BYTE, waterField.texBytes);
        gl.uniform1i(wl.uWaterFieldTex, 1);
        if (wl.uWaterFieldBounds) gl.uniform4f(wl.uWaterFieldBounds, waterField.minX ?? waterField.min, waterField.minZ ?? waterField.min, waterField.invSize, waterField.invSize);
        if (wl.uUseVertexWater) gl.uniform1f(wl.uUseVertexWater, hasVertexTex ? 1.0 : 0.0);
        gl.activeTexture(gl.TEXTURE0);
      }
      if (wl.uWaterImpulses) {
        const impBuf = game._waterImpBuf || (game._waterImpBuf = new Float32Array(32));
        impBuf.fill(0);
        const imps = Array.isArray(game.waterImpulses) ? game.waterImpulses : [];
        const nImp = Math.min(8, imps.length);
        for (let i = 0; i < nImp; i++) {
          const im = imps[i];
          const o = i * 4;
          impBuf[o] = im.x; impBuf[o + 1] = im.z; impBuf[o + 2] = im.age; impBuf[o + 3] = im.strength;
        }
        gl.uniform4fv(wl.uWaterImpulses, impBuf);
      }
      gl.useProgram(mainProg);
    }
    if (isOctopusArena()) {
      drawMesh(meshes.sunkenWater, tex.water, id, 0.68, 0, 0.08 * windWaterMul, [t * 0.018, -t * 0.048], [0.36, 0.24, 0.64], 2);
    } else if (isCelestialGrotto()) {
      drawMesh(meshes.grottoWater, tex.water, id, 0.58, 0, 0.055 * (0.9 + game.wind.gust * 0.2), [t * 0.014, -t * 0.036], [0.28, 0.78, 0.96], 3);
      // Soft ambient occlusion shadow cast by the elevated bridge onto the water surface
      drawMesh(meshes.skyQuad, tex.shadow, M.mul(M.tr(1.3, 0.068, -7.8), M.mul(M.rx(-Math.PI / 2), M.sc(8.6, 3.2, 1))), 0.42, 0, 0, [0, 0], [0.12, 0.16, 0.24]);
      if (meshes.grottoWhirlpoolRing) {
        drawMesh(meshes.grottoWhirlpoolRing, tex.foam, M.mul(M.tr(GROTTO_WHIRLPOOL_POS.x, 0.08, GROTTO_WHIRLPOOL_POS.z), M.ry(-t * 1.45)), 0.45, 0, 0, [0, 0], [0.42, 0.96, 1.0]);
      }
      if (game.grottoFactoryPowered) {
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(4.2, 0.08, -1.2), M.mul(M.rx(-Math.PI / 2), M.sc(5.8, 5.8, 1))), 0.34, 0, 0, [0, 0], [1.0, 0.96, 0.68]);
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(10.2, 0.08, -0.5), M.mul(M.rx(-Math.PI / 2), M.sc(5.2, 5.2, 1))), 0.30, 0, 0, [0, 0], [1.0, 0.96, 0.68]);
      }
    } else if (isSanctuary()) {
      drawMesh(meshes.sunkenWater, tex.water, id, phaseNow === 'NIGHT' ? 0.56 : 0.60, 0, 0.055 * windWaterMul, [t * 0.012, -t * 0.032], lc.waterTint, 2);
      if (lc.nightK > 0.2) {
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(boatLanternWx, 0.055, boatLanternWz), M.mul(M.rx(-Math.PI / 2), M.sc(2.2, 2.2, 1))), 0.30 * lc.nightK * flicker, 0, 0, [0, 0], boatLanternCol);
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(11.66, 0.055, 9.60), M.mul(M.rx(-Math.PI / 2), M.sc(2.6, 2.6, 1))), 0.24 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.70, 0.24]);
      }
    } else {
      drawMesh(meshes.water, tex.water, id, phaseNow === 'NIGHT' ? 0.50 : 0.52, 0, 0.05 * windWaterMul, [t * 0.015, -t * 0.055], lc.waterTint, 1);
      if (lc.nightK > 0.2) {
        if (game.canyonBoatMode) {
          drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(boatLanternWx, 0.054, boatLanternWz), M.mul(M.rx(-Math.PI / 2), M.sc(2.4, 2.4, 1))), 0.30 * lc.nightK * flicker, 0, 0, [0, 0], boatLanternCol);
        }
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(0.55, 0.052, -0.95), M.mul(M.rx(-Math.PI / 2), M.sc(2.2, 2.8, 1))), 0.28 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.72, 0.28]);
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(2.95, 0.052, 0.65), M.mul(M.rx(-Math.PI / 2), M.sc(2.8, 3.2, 1))), 0.20 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.52, 0.18]);
      }
      if (phaseNow !== 'NIGHT' && !isRain && lc.shaftAlpha > 0.01) {
        drawMesh(meshes.lightShaft, tex.lightShaft, id, lc.shaftAlpha + 0.04 * Math.sin(t * 0.9), 0, 0, [0, 0], lc.shaftTint);
      }
    }
    game.waterSigns.forEach(s => {
      const u = Math.max(0, Math.min(1, s.life / s.maxLife));
      const fade = Math.sin(u * Math.PI);
      if (fade <= 0.02) return;
      const sTex = s.kind === 'prism' ? tex.starSpark : ((s.kind === 'amber' || s.kind === 'emberGlint') ? tex.glowOrb : tex.star);
      const sc = s.sz * (0.7 + 0.5 * fade);
      drawMesh(meshes.skyQuad, sTex, M.mul(M.tr(s.x, 0.058, s.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(s.rot), M.sc(sc, sc, 1)))), fade * s.alpha, 0, 0, [0, 0], s.tint);
    });

    // 3. Cast Lure Trail
    game.trail.forEach(tr => {
      const kLife = tr.life / tr.maxLife;
      const sc = 0.25 + kLife * 0.35;
      drawSkyBill(meshes.skyQuad, tex.glowOrb, tr.x, tr.y, tr.z, sc, sc, kLife * 0.78, tr.tint);
    });

    // 4. Pulsing Rune Halos, Campfire Glow & Night/Dusk Lantern/Firefly Warmth
    const runePulse = 0.28 + 0.14 * Math.sin(t * 3.0);
    if (isSanctuary()) {
      [[-9.5, 2.2, -8.5], [5.5, 5.1, -11.5], [1.6, 2.45, -11.5], [9.4, 2.45, -11.5], [-14.3, 1.5, 10.4]].forEach(([rx0, ry0, rz0]) => {
        const pR = proxFactor(rx0, rz0, 5.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rx0, ry0, rz0, 2.5 + pR * 0.7, 3.0 + pR * 0.8, runePulse * (0.85 + 0.60 * lc.nightK + pR * 0.45), [0.22, 0.94, 0.98]);
      });
      const bellGlowAlpha = game.bellEvent.phase === 'TOLLING'
        ? (0.65 + 0.25 * Math.sin(t * 14))
        : (0.28 + 0.12 * Math.sin(t * 3.4) + proxFactor(BELL_CHIME_POS.x, BELL_CHIME_POS.z, 5.0) * 0.24);
      const bellGlowTint = (game.bellEvent.phase === 'TOLLING' || game.campaign.bellRung) ? [1.0, 0.84, 0.34] : [0.24, 0.96, 0.98];
      drawSkyBill(meshes.skyQuad, tex.glowOrb, BELL_CHIME_POS.x, 1.0, BELL_CHIME_POS.z, 1.75, 1.75, bellGlowAlpha, bellGlowTint);
      if (game.bellEvent.phase === 'TOLLING' || game.campaign.chronicleDone) {
        drawSkyBill(meshes.skyQuad, tex.glowOrb, BELL_TOWER_POS.x, 3.55, BELL_TOWER_POS.z, 3.8, 3.8, 0.38 + 0.14 * Math.sin(t * 4.2), [1.0, 0.82, 0.34]);
      }
      const dLanProx = proxFactor(11.66, 9.60, 3.4);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, 11.66, 1.78, 9.60, 2.0 + dLanProx * 0.5, 2.0 + dLanProx * 0.5, (0.22 + 0.28 * lc.nightK + dLanProx * 0.22) * flicker, [1.0, 0.72, 0.28]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, 3.45, 2.55, -0.82, 2.65 * flicker, 2.65 * flicker, 0.34 + 0.36 * lc.nightK, [1.0, 0.78, 0.28]);
      const sfGlowProx = proxFactor(SANCTUARY_CAMPFIRE_POS.x, SANCTUARY_CAMPFIRE_POS.z, 3.4);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, SANCTUARY_CAMPFIRE_POS.x, SANCTUARY_CAMPFIRE_POS.y + 0.52, SANCTUARY_CAMPFIRE_POS.z, (2.35 + sfGlowProx * 0.55) * flicker, (2.35 + sfGlowProx * 0.55) * flicker, 0.26 + 0.28 * lc.nightK + sfGlowProx * 0.22, [1.0, 0.56, 0.18]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, boatLanternWx, boatLanternWy, boatLanternWz, 1.55, 1.55, 0.18 + 0.27 * lc.nightK, boatLanternCol);
      getActiveExploreRelics().forEach(rel => {
        const gA = 0.42 + 0.16 * Math.sin(t * 4.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rel.spot.x, (rel.spot.y || 0.42) + 0.55, rel.spot.z, 2.1, 2.1, gA, [0.88, 0.52, 1.0]);
      });
    } else {
      [[-11.4, 1.3, -7.2], [-7.7, 0.8, -9.1], [-14.6, 0.6, 3.2]].forEach(([rx0, ry0, rz0]) => {
        const pR = proxFactor(rx0, rz0, 5.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rx0, ry0, rz0, 2.5 + pR * 0.7, 3.2 + pR * 0.8, runePulse * (0.75 + 0.65 * lc.nightK + pR * 0.45), [0.18, 0.96, 0.92]);
      });
      const cfProx = proxFactor(CAMPFIRE_POS.x, CAMPFIRE_POS.z, 3.4);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.55, CAMPFIRE_POS.z, (2.5 + cfProx * 0.6) * flicker, (2.5 + cfProx * 0.6) * flicker, 0.24 + 0.24 * lc.nightK + cfProx * 0.22, [1.0, 0.56, 0.18]);
      if (isCanyon()) {
        if (lc.nightK > 0.15) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, 12.15, 1.88, -5.58, 1.75, 1.55, (0.14 + 0.24 * lc.nightK) * flicker, [1.0, 0.68, 0.28]);
        }
        PATH_LANTERNS.forEach(([lx, lz], li) => {
          const pLan = proxFactor(lx, lz, 2.8);
          if (lc.nightK > 0.18 || pLan > 0.05 || (game.react.lanternTremor || 0) > 0.15) {
            const sway = (pLan + (game.react.lanternTremor || 0) * 0.5) * 0.10;
            const haloSc = 1.25 + pLan * 0.55;
            const haloA = (0.12 + 0.26 * lc.nightK + pLan * 0.24) * flicker;
            drawSkyBill(meshes.skyQuad, tex.glowOrb, lx + Math.sin(t * 7.8 + li) * sway, 2.15, lz + Math.cos(t * 6.9 + li) * sway, haloSc, haloSc, haloA, [1.0, 0.74, 0.28]);
          }
        });
        [
          [4.18, 2.64, -0.88, 1.32, 0.22],
          [4.18, 2.64,  0.88, 1.32, 0.22],
          [7.30, 2.26,  1.84, 1.05, 0.24],
          [11.42, 2.24, -4.74, 1.05, 0.24],
          [5.14, 2.57,  5.20, 1.20, 0.24],
          [1.28, 1.40, -5.00, 1.45, 0.30],
          [1.28, 1.40,  4.60, 1.45, 0.30],
          [1.02, 1.42,  5.72, 1.55, 0.32]
        ].forEach(([ox, oy, oz, sc, baseA]) => {
          const pO = proxFactor(ox, oz, 3.0);
          if (lc.nightK > 0.15 || pO > 0.05) {
            drawSkyBill(meshes.skyQuad, tex.glowOrb, ox, oy, oz, sc + pO * 0.35, sc + pO * 0.35, (0.08 + baseA * lc.nightK + pO * 0.18) * flicker, [1.0, 0.76, 0.30]);
          }
        });
        if (game.houseLv < 1) {
          const pLot = proxFactor(13.20, 3.20, 3.2);
          if (lc.nightK > 0.15 || pLot > 0.05) {
            drawSkyBill(meshes.skyQuad, tex.glowOrb, 13.20, 2.08, 3.20, 1.30 + pLot * 0.35, 1.30 + pLot * 0.35, (0.10 + 0.28 * lc.nightK + pLot * 0.20) * flicker, [1.0, 0.74, 0.28]);
          }
        } else {
          const pPorch = proxFactor(15.82, 3.82, 3.6);
          if (lc.nightK > 0.15 || pPorch > 0.05) {
            const pCol = game.houseLv >= 2 ? [0.45, 0.94, 1.0] : [1.0, 0.76, 0.32];
            drawSkyBill(meshes.skyQuad, tex.glowOrb, 15.82, 2.84, 3.82, 1.45 + pPorch * 0.4, 1.45 + pPorch * 0.4, (0.12 + 0.30 * lc.nightK + pPorch * 0.22) * flicker, pCol);
          }
        }
        const tcGlow = window.WildApp && window.WildApp.TownCatalog;
        if (tcGlow && typeof tcGlow.getBuildingLevel === 'function') {
          const bsLvG = tcGlow.getBuildingLevel(game, 'bait_shop');
          const bsDefG = tcGlow.getBuildingDef('bait_shop');
          const bsPoseG = bsDefG ? tcGlow.getBuildingWorldPose(bsDefG) : null;
          if (bsPoseG && bsLvG >= 1) {
            const cG = Math.cos(bsPoseG.rotationY), sG = Math.sin(bsPoseG.rotationY);
            const gWorld = (lx, ly, lz) => [
              bsPoseG.position.x + lx * cG + lz * sG,
              bsPoseG.position.y + ly,
              bsPoseG.position.z - lx * sG + lz * cG,
            ];
            if (bsLvG === 1) {
              const [gx, gy, gz] = gWorld(-1.34, 1.72, 0.82);
              const pBs = proxFactor(gx, gz, 3.2);
              if (lc.nightK > 0.15 || pBs > 0.05) {
                drawSkyBill(meshes.skyQuad, tex.glowOrb, gx, gy, gz, 1.25 + pBs * 0.3, 1.25 + pBs * 0.3, (0.10 + 0.28 * lc.nightK + pBs * 0.18) * flicker, [1.0, 0.76, 0.30]);
              }
            } else if (bsLvG === 2) {
              [[-1.54, 1.76, 1.08], [1.54, 1.76, 1.08]].forEach(([lx, ly, lz]) => {
                const [gx, gy, gz] = gWorld(lx, ly, lz);
                const pBs = proxFactor(gx, gz, 3.4);
                if (lc.nightK > 0.15 || pBs > 0.05) {
                  drawSkyBill(meshes.skyQuad, tex.glowOrb, gx, gy, gz, 1.35 + pBs * 0.35, 1.35 + pBs * 0.35, (0.12 + 0.30 * lc.nightK + pBs * 0.20) * flicker, [1.0, 0.78, 0.34]);
                }
              });
            } else {
              [[-1.76, 1.92, 1.22], [1.76, 1.92, 1.22]].forEach(([lx, ly, lz]) => {
                const [gx, gy, gz] = gWorld(lx, ly, lz);
                const pBs = proxFactor(gx, gz, 3.6);
                if (lc.nightK > 0.15 || pBs > 0.05) {
                  drawSkyBill(meshes.skyQuad, tex.glowOrb, gx, gy, gz, 1.40 + pBs * 0.35, 1.40 + pBs * 0.35, (0.12 + 0.32 * lc.nightK + pBs * 0.22) * flicker, [1.0, 0.80, 0.38]);
                }
              });
              [[0.0, 3.84, 0.79], [1.88, 3.30, -0.35]].forEach(([lx, ly, lz]) => {
                const [ex2, ey2, ez2] = gWorld(lx, ly, lz);
                drawSkyBill(meshes.skyQuad, tex.glowOrb, ex2, ey2, ez2, 1.35, 1.35, 0.20 + 0.28 * lc.nightK + 0.06 * Math.sin(t * 3.0), [0.38, 0.94, 1.0]);
              });
            }
          }
        }
      }
      // Shipyard glowing beacons (Stage 6 work lamp, Stage 9 bow headlamp — hidden once Turbo Boat is launched)
      {
        const bStGlow = getInstalledBoatStage();
        if (bStGlow < 10) {
          const syC = Math.cos(SHIPYARD_YAW), syS = Math.sin(SHIPYARD_YAW);
        const syWorld = (lx, ly, lz) => [
          SHIPYARD_POS.x + lx * syC + lz * syS,
          SHIPYARD_POS.y + ly,
          SHIPYARD_POS.z - lx * syS + lz * syC
        ];
        if (bStGlow >= 6) {
          const [wx, wy, wz] = syWorld(-0.78, 1.48, -0.78);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, wx, wy, wz, 1.85, 1.85, 0.24 + 0.34 * lc.nightK, [1.0, 0.82, 0.42]);
        }
        if (bStGlow >= 9) {
          const [wx, wy, wz] = syWorld(0, 0.90, -1.32);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, wx, wy, wz, 1.55, 1.55, 0.32 + 0.30 * lc.nightK, [1.0, 0.86, 0.34]);
        }
        if (bStGlow >= 10) {
          const revK = game.shipyardFocus.revTimer > 0 ? 1.45 : 1.0;
          const [cx, cy, cz] = syWorld(0, 1.26, 0.54);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, cx, cy, cz, 2.0 * revK, 2.0 * revK, (0.36 + 0.14 * Math.sin(t * 6.0)) * revK, [0.35, 0.96, 1.0]);
          [-0.88, 0.88].forEach(lx => {
            const [tx, ty, tz] = syWorld(lx, 0.64, 0.98);
            drawSkyBill(meshes.skyQuad, tex.glowOrb, tx, ty, tz, 1.35 * revK, 1.35 * revK, 0.34 * revK, [0.42, 0.94, 1.0]);
          });
        }
        }
      }
      getActiveExploreRelics().forEach(rel => {
        const gA = 0.42 + 0.16 * Math.sin(t * 4.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rel.spot.x, (rel.spot.y || 0.54) + 0.56, rel.spot.z, 1.85, 1.85, gA, [0.88, 0.52, 1.0]);
      });
      if (isCartographerPresent()) {
        const cartYawG = Math.atan2(ex - CARTOGRAPHER_POS.x, ez - CARTOGRAPHER_POS.z);
        const cartFrame = Math.floor(t * 2.1) % 2;
        const cartLanLX = -0.324;
        const cartLanLY = 0.731 - (cartFrame === 1 ? 0.048 : 0);
        const cartLanWx = CARTOGRAPHER_POS.x + Math.cos(cartYawG) * cartLanLX;
        const cartLanWz = CARTOGRAPHER_POS.z - Math.sin(cartYawG) * cartLanLX;
        drawSkyBill(meshes.skyQuad, tex.glowOrb, cartLanWx, CARTOGRAPHER_POS.y + cartLanLY, cartLanWz, 1.15 * flicker, 1.15 * flicker, 0.42 * flicker, [1.0, 0.78, 0.28]);
      }
      if (lc.nightK > 0.2) {
        const nk = Math.min(1, lc.nightK);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, 0.65, 1.45, -2.35, 2.05, 2.05, 0.46 * nk, [1.0, 0.72, 0.24]);
        if (game.canyonBoatMode) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, boatLanternWx, boatLanternWy, boatLanternWz, 1.55, 1.55, (0.22 + 0.34 * nk) * flicker, boatLanternCol);
        } else if (game.woodBoatRepaired) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, dockedBoatLight.x, dockedBoatLight.y, dockedBoatLight.z, 1.55, 1.55, 0.42 * nk * flicker, dockedBoatLight.color);
        }
        drawSkyBill(meshes.skyQuad, tex.glowOrb, 11.71, 1.95, -5.09, 2.35, 2.35, 0.36 * nk * flicker, [1.0, 0.66, 0.24]);
        PATH_LANTERNS.forEach(([lxP, lzP]) => {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, lxP, 2.15, lzP, 1.85, 1.85, 0.40 * nk * flicker, [1.0, 0.76, 0.28]);
        });
        if (game.upgrades.lureLv >= 1 || game.rankLv >= 2) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, 8.70, 2.60, -6.58, 2.15, 2.15, 0.44 * nk * flicker, [0.35, 0.96, 0.95]);
        }
        const arkRuneP = 0.20 + 0.08 * Math.sin(t * 2.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, ROBOT_POS.x, ROBOT_POS.y + 0.24, ROBOT_POS.z, 1.85, 1.85, arkRuneP * (0.45 + 0.55 * nk), [0.34, 0.92, 0.96]);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, 9.32, 1.66, -5.12, 0.78, 0.78, 0.34 * nk, [0.36, 0.92, 0.98]);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, 11.08, 1.66, -3.38, 0.78, 0.78, 0.34 * nk, [0.36, 0.92, 0.98]);
        if (mountedTrophies.some(tr => tr.isTrophy || tr.isLegendary)) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, TROPHY_POS.x, TROPHY_POS.y + 0.92, TROPHY_POS.z, 1.55, 1.55, 0.24 * nk, [1.0, 0.86, 0.32]);
        }
        if (phaseNow === 'NIGHT' || phaseNow === 'DUSK') {
          game.fireflies.forEach((ff, ffi) => {
            if (ffi % 2 !== 0) return;
            const fx = ff.x + Math.sin(t * 1.4 + ff.ph) * 0.4, fy = ff.y + Math.cos(t * 2.1 + ff.ph) * 0.2, fz = ff.z + Math.cos(t * 1.2 + ff.ph) * 0.4;
            const fPulse = (0.16 + 0.10 * Math.sin(t * 5 + ff.ph)) * nk;
            drawSkyBill(meshes.skyQuad, tex.glowOrb, fx, fy, fz, 0.65, 0.65, fPulse, [0.85, 1.0, 0.42]);
          });
        }
      }
      if (game.golemEvent.phase === 'DORMANT') {
        const lOrbY = LEVER_POS.y + Math.cos(game.golemEvent.leverAngle) * 0.92;
        const lOrbX = LEVER_POS.x - Math.sin(game.golemEvent.leverAngle) * 0.92;
        const lPulse = 0.14 + 0.08 * Math.sin(t * 2.1);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, lOrbX, lOrbY, LEVER_POS.z, 0.95, 0.95, lPulse, [0.18, 0.72, 0.76]);
        const dormPit = 0.09 + 0.05 * Math.sin(t * 1.4);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, GOLEM_POS.x, 0.35, GOLEM_POS.z, 2.8, 2.8, dormPit, [0.14, 0.56, 0.68]);
      } else {
        const geGlow = game.golemEvent;
        const vGlow = geGlow.phase === 'AWAKENED'
          ? (0.36 + 0.12 * Math.sin(t * 2.2))
          : (geGlow.phase === 'REVEAL' ? (0.72 + 0.18 * Math.sin(t * 8.0)) : (0.34 + (geGlow.energyProgress || 0.5) * 0.36));
        const gOrbY = geGlow.phase === 'AWAKENED' || geGlow.phase === 'REVEAL' ? 1.95 : (0.7 + (geGlow.riseT || 0) * 1.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, GOLEM_POS.x, gOrbY, GOLEM_POS.z, 4.4, 5.4, vGlow, [0.22, 0.94, 0.95]);
      }
    }
    const twNow = getTechWindow();
    const inSweet = game.state === 'FISHING' && game.tech.lastInputAt > 0 && game.tech.elapsed >= twNow.min && game.tech.elapsed <= twNow.max;
    if (inSweet) {
      const swPulse = 0.85 + Math.sin(t * 14) * 0.14;
      drawSkyBill(meshes.skyQuad, tex.glowOrb, game.lure.x, Math.max(0.06, game.lure.y + 0.12), game.lure.z, swPulse, swPulse, 0.52, [0.22, 1.0, 0.56]);
    }
    const isSpecLure = game.equippedLure && (game.equippedLure.id === 'silk_veil' || game.equippedLure.id === 'bright_rapids' || game.equippedLure.id === 'bronze_bell');
    if (game.state === 'FISHING' && (game.tech.level >= 2 || game.equippedLure.id === 'rune' || isSpecLure)) {
      const lvA = Math.max(1, game.tech.level);
      const baseSz = game.tech.level >= 2 ? 0.65 + game.tech.level * 0.22 : (game.equippedLure.id === 'rune' ? 0.62 : 0.56);
      const auraSz = baseSz + Math.sin(t * (game.equippedLure.id === 'bronze_bell' ? 5.2 : 9)) * 0.10;
      const auraA = game.tech.level >= 2 ? (0.32 + lvA * 0.08) : (game.equippedLure.id === 'rune' ? 0.28 : 0.22);
      const specTint = game.equippedLure.id === 'silk_veil' ? [0.90, 0.86, 1.0]
        : (game.equippedLure.id === 'bright_rapids' ? [0.48, 0.96, 1.0]
        : [0.95, 0.72, 0.30]);
      const auraT = (game.tech.level >= 4 || game.equippedLure.id === 'rune') ? [1.0, 0.88, 0.28]
        : (isSpecLure && game.tech.level < 2 ? specTint : [0.22, 0.96, 0.94]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, game.lure.x, Math.max(0.06, game.lure.y + 0.14), game.lure.z, auraSz, auraSz, auraA, auraT);
    }
    // Subtle natural underwater fish silhouettes only (no flat circular discs/rings outside Sonar F)

    // 5. Rarity-scaled Showcase Aura (COMUM subtle unless record, RARO soft cyan, ÚNICO gold, LENDÁRIO/Troféu double aura)
    if (game.state === 'SHOWCASE' && game.showcase.catchData) {
      const cdA = game.showcase.catchData;
      const spA = cdA.sp || game.showcase.sp;
      const recA = game.showcase.rec;
      if (spA) {
        const ax = showcaseFx, ay = showcaseFy, az = showcaseFz;
        const pulseA = 1.0 + Math.sin(t * 7.5) * 0.12;
        const isHigh = cdA.grade === 'Troféu 👑' || spA.type === 'LENDÁRIO' || (recA && recA.isRecord);
        const isUnique = spA.type === 'ÚNICO' || cdA.grade === 'Grande ★';
        const isRare = spA.type === 'RARO';
        const giantMul = game.showcase.poseTier === 'GIANT' ? 1.32 : 1.0;
        if (isHigh) {
          const outerT = spA.type === 'LENDÁRIO' ? [0.35, 0.98, 0.96] : [1.0, 0.84, 0.24];
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.95 * pulseA * giantMul, 2.75 * pulseA * giantMul, 0.52, outerT);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.15 * pulseA * giantMul, 1.65 * pulseA * giantMul, 0.40, [1.0, 0.96, 0.68]);
        } else if (isUnique) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.55 * pulseA * giantMul, 2.25 * pulseA * giantMul, 0.42, [1.0, 0.86, 0.28]);
        } else if (isRare) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.35 * pulseA * giantMul, 1.85 * pulseA * giantMul, 0.30, [0.42, 0.90, 1.0]);
        } else {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.05 * pulseA, 1.35 * pulseA, 0.16, [0.75, 0.96, 1.0]);
        }
      }
    }

    if (!game.titleScreen && !isOctopusArena() && game.rodEquipped && canFishHere() && (game.state === 'IDLE' || game.state === 'CHARGING')) {
      const reachR = game.equippedRod.maxDist;
      const arcTint = game.aim.outOfRange ? [1.0, 0.35, 0.35] : [0.95, 0.82, 0.42];
      if (isSailingBoat()) {
        const cb = getBiomeCfg().clampBounds;
        for (let ai = 0; ai < 24; ai++) {
          const ang = (ai / 24) * Math.PI * 2;
          const ax = game.boat.x + Math.cos(ang) * reachR;
          const az = game.boat.z + Math.sin(ang) * reachR;
          if (ax <= cb.maxX && ax >= cb.minX && az >= cb.minZ && az <= cb.maxZ) {
            drawMesh(meshes.particle, tex.particle, M.mul(M.tr(ax, 0.06, az), M.mul(M.rx(-Math.PI / 2), M.sc(0.75, 0.75, 1))), 0.62, 0, 0, [0, 0], arcTint);
          }
        }
      } else {
        const cbP = getBiomeCfg().clampBounds;
        for (let ai = 0; ai <= 15; ai++) {
          const ang = Math.PI * 0.56 + (ai / 15) * (Math.PI * 0.88);
          const ax = game.player.x + Math.cos(ang) * reachR;
          const az = game.player.z + Math.sin(ang) * reachR;
          if (ax <= 0.05 && ax >= cbP.minX && az >= cbP.minZ && az <= cbP.maxZ) {
            drawMesh(meshes.particle, tex.particle, M.mul(M.tr(ax, 0.06, az), M.mul(M.rx(-Math.PI / 2), M.sc(0.75, 0.75, 1))), 0.62, 0, 0, [0, 0], arcTint);
          }
        }
      }
      const nearLever = isCanyon() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.aim.x - LEVER_POS.x, game.aim.z - LEVER_POS.z) < 1.25;
      const nearBellChime = isSanctuary() && Math.hypot(game.aim.x - BELL_CHIME_POS.x, game.aim.z - BELL_CHIME_POS.z) < 1.75;
      const nearPlank = isCanyon() && !game.aim.outOfRange && Boolean(getFloatingPlankAt(game.aim.x, game.aim.z));
      const nearEcho = !game.aim.outOfRange && Boolean(getEchoAt(game.aim.x, game.aim.z));
      let tint = game.aim.outOfRange
        ? [1.0, 0.24, 0.28]
        : (nearPlank
          ? [1.0, 0.78, 0.25]
          : (nearEcho
            ? [0.95, 0.65, 1.0]
            : ((nearLever || nearBellChime) ? [0.22, 0.98, 0.92] : [1.0, 0.85, 0.15])));
      let ringScale = game.aim.outOfRange ? 0.85 : (((nearLever || nearBellChime || nearEcho || nearPlank) ? 1.16 : 0.92) + Math.sin(t * 5) * 0.06);
      if (game.state === 'CHARGING') {
        const z = getCastZone();
        if (z === 'GREEN') { tint = [0.15, 0.98, 0.38]; ringScale = 1.08 + Math.sin(t * 10) * 0.08; }
        else if (z === 'RED') { tint = [1.0, 0.22, 0.22]; ringScale = 0.85; }
      }
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.aim.x, 0.08, game.aim.z), M.mul(M.rx(-Math.PI / 2), M.sc(ringScale, ringScale, 1))), 0.95, 0, 0, [0, 0], tint);
    }

    if (isOctopusArena() && (game.boss.phase === 'TIRED' || game.boss.phase === 'REELING_TENTACLE')) {
      const targetTn = game.boss.phase === 'REELING_TENTACLE'
        ? game.boss.tentacles.find(x => x.id === game.boss.hookedIdx && !x.cut)
        : getBossTargetTentacle(false);
      if (targetTn) {
        const bSc = 1.15 + Math.sin(t * 7.5) * 0.12;
        const bTint = game.boss.phase === 'REELING_TENTACLE' ? [0.35, 0.98, 1.0] : [1.0, 0.88, 0.22];
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(targetTn.x, 0.08, targetTn.z + 0.35), M.mul(M.rx(-Math.PI / 2), M.sc(bSc, bSc, 1))), 0.95, 0, 0, [0, 0], bTint);
      }
    }

    // Efeito 3D de Radar estilo Wild Arms (raio de 3m ao redor do jogador/barco)
    if (game.sonarRadarWave && game.sonarRadarWave.ttl > 0) {
      const wv = game.sonarRadarWave;
      const p = 1.0 - (wv.ttl / wv.maxTtl);
      const rAlpha = Math.min(1, wv.ttl / 0.42);
      const perimSc = 4.4 + Math.sin(t * 8.0) * 0.08; // ~3m de raio visual
      const waveSc = 0.65 + p * 3.85;
      const innerSc = 2.25 + Math.sin(t * 10.0) * 0.14;
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(wv.x, wv.y, wv.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(t * 2.4), M.sc(perimSc, perimSc, 1)))), 0.72 * rAlpha, 0, 0, [0, 0], [0.22, 0.94, 1.0]);
      drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(wv.x, wv.y + 0.012, wv.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(t * 3.6), M.sc(waveSc, waveSc, 1)))), 0.85 * (1.0 - p * 0.75), 0, 0, [0, 0], [0.65, 0.99, 1.0]);
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(wv.x, wv.y + 0.018, wv.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(-t * 4.2), M.sc(innerSc, innerSc, 1)))), 0.58 * rAlpha, 0, 0, [0, 0], [0.45, 0.96, 1.0]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, wv.x, wv.y + 0.28, wv.z, 2.4 * (1.0 - p * 0.35), 1.4, 0.44 * rAlpha, [0.35, 0.96, 1.0]);
    }

    // Demarcações 3D do cenário: exibidas exclusivamente durante os 3s do Sonar (F), na cor da categoria
    if (Array.isArray(game.searchMarkers) && game.searchMarkers.length > 0) {
      game.searchMarkers.forEach((m, mi) => {
        const sAlpha = Math.min(1, m.ttl / 0.55);
        const sCol = m.ringColor || [0.18, 0.92, 1.0];
        const sSc = (m.kind === 'legend' || m.kind === 'route' ? 1.55 : 1.15) + Math.sin(t * 4.2 + mi) * 0.12;
        const sY = m.ringY !== undefined ? m.ringY : 0.068;
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(m.x, sY, m.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(t * 0.85 + mi), M.sc(sSc, sSc, 1)))), 0.78 * sAlpha, 0, 0, [0, 0], sCol);
        drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(m.x, sY + 0.008, m.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(-t * 1.2 + mi), M.sc(sSc * 0.65, sSc * 0.65, 1)))), 0.65 * sAlpha, 0, 0, [0, 0], sCol);
      });
    }
    if (game.walkRing.timer > 0) {
      const ws = 0.6 + (0.65 - game.walkRing.timer) * 0.8;
      drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(game.walkRing.x, game.walkRing.y, game.walkRing.z), M.mul(M.rx(-Math.PI / 2), M.sc(ws, ws, 1))), game.walkRing.timer * 1.4, 0);
    }
    if (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE') {
      const lrSc = inSweet ? (1.04 + Math.sin(t * 14) * 0.12) : (0.85 + Math.sin(t * 5) * 0.08);
      const lrTint = game.state === 'BITE'
        ? [1.0, 0.35, 0.35]
        : (game.state === 'FAKE_BITE'
          ? [1.0, 0.85, 0.25]
          : (inSweet ? [0.22, 1.0, 0.60] : (game.perfectCast ? [0.45, 1.0, 0.72] : [1.0, 1.0, 1.0])));
      drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(game.lure.x, 0.055, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(lrSc, lrSc, 1))), inSweet ? 0.92 : 0.65, 0, 0, [0, 0], lrTint);
      if (game.state === 'FISHING') {
        const tfFocus = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
        if (!tfFocus) {
          const lureRegNow = getWaterRegion(game.lure.x, game.lure.z);
          const nearAny = game.fishes.some(f =>
            !f.jumping && !(f.fleeTimer > 0) && !(f.disinterestTimer > 0) &&
            getWaterRegion(f.x, f.z) === lureRegNow &&
            Math.hypot(f.x - game.lure.x, f.z - game.lure.z) <= 0.85
          );
          const capAlpha = nearAny ? (0.34 + 0.12 * Math.sin(t * 7)) : 0.18;
          drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, 0.052, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(0.54, 0.54, 1))), capAlpha, 0, 0, [0, 0], nearAny ? [0.35, 0.98, 0.95] : [0.72, 0.92, 1.0]);
        } else {
          const dLeashDraw = Math.hypot(game.lure.x - tfFocus.x, game.lure.z - tfFocus.z);
          const maxLeashDraw = (tfFocus.sp.type === 'LENDÁRIO' || tfFocus.sp.type === 'ÚNICO') ? 1.0 : 1.3;
          if (dLeashDraw > maxLeashDraw * 0.72) {
            const warnPulse = 0.36 + 0.22 * Math.sin(t * 11);
            drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(tfFocus.x, 0.054, tfFocus.z), M.mul(M.rx(-Math.PI / 2), M.sc(maxLeashDraw * 0.92, maxLeashDraw * 0.92, 1))), warnPulse, 0, 0, [0, 0], [1.0, 0.42, 0.24]);
          }
        }
      }
    }
    if (game.state === 'FIGHTING') {
      if (game.fight.isJumping) {
        const jumpWin = !game.fight.jumpCritUsed && game.fight.airT >= 0.08 && game.fight.airT <= 0.85;
        const ringSc = 0.72 + (1 - Math.min(1, game.fight.airT)) * 0.58;
        const jRingYaw = Math.atan2(ex - game.lure.x, ez - game.lure.z);
        const jRingTint = game.fight.jumpCritUsed ? [0.25, 1.0, 0.55] : (jumpWin ? [1.0, 0.92, 0.25] : [0.75, 0.92, 1.0]);
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, Math.max(0.25, game.lure.y + 0.04), game.lure.z), M.mul(M.ry(jRingYaw), M.sc(ringSc, ringSc, 1))), jumpWin ? 0.90 : 0.65, 0, 0, [0, 0], jRingTint);
      } else if (game.fight.armorBrace) {
        const bSc = 0.92 + Math.sin(t * 10) * 0.14;
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, 0.06, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(bSc, bSc, 1))), 0.82, 0, 0, [0, 0], [1.0, 0.84, 0.20]);
      } else if (game.fight.runicShock || game.fight.heavyDive) {
        const wSc = 0.95 + Math.sin(t * 14) * 0.18;
        const wTint = game.fight.runicShock ? [0.25, 0.98, 1.0] : [1.0, 0.32, 0.25];
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, 0.06, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(wSc, wSc, 1))), 0.85, 0, 0, [0, 0], wTint);
      }
    }

    gl.depthMask(true); gl.disable(gl.BLEND);
    if (postPipe && RenderMod.runBloomAndGodRaysPass && RenderMod.projectWorldToScreen) {
      const sunWorldPos = [ex + liveSunX * 26.0, ey + liveSunY * 26.0, ez - 0.83 * 26.0];
      const wfWorldPos = [WATERFALL_POS.x, 2.4, WATERFALL_POS.z];
      const sunInFront = RenderMod.isWorldPointInFront ? RenderMod.isWorldPointInFront(sunWorldPos, vpMatFrame) : true;
      const wfInFront = RenderMod.isWorldPointInFront ? RenderMod.isWorldPointInFront(wfWorldPos, vpMatFrame) : true;
      const sunScreenPos = RenderMod.projectWorldToScreen(sunWorldPos, vpMatFrame);
      const wfScreenPos = RenderMod.projectWorldToScreen(wfWorldPos, vpMatFrame);
      const isDawnDusk = phaseNow === 'DAWN' || phaseNow === 'DUSK';
      const godRayStr = (inGrotto || !sunInFront) ? 0.0 : (isRain ? 0.08 : (isDawnDusk ? 0.42 : (phaseNow === 'NIGHT' ? 0.16 : 0.24)));
      const wfDist = Math.hypot(ex - wfWorldPos[0], ez - wfWorldPos[2]);
      const wfShaftStr = (!inGrotto && !isSanctuary() && !isOctopusArena() && wfInFront && wfDist < 46.0) ? (isRain ? 0.10 : 0.26) : 0.0;
      RenderMod.runBloomAndGodRaysPass(_renderCtx(), postPipe, {
        sunScreenPos,
        wfScreenPos,
        sunColor: wLight.sun || [1.0, 0.92, 0.78],
        threshold: isPs1 ? 0.78 : 0.60,
        godRayStrength: isPs1 ? godRayStr * 0.28 : godRayStr,
        wfShaftStrength: isPs1 ? wfShaftStr * 0.35 : wfShaftStr,
        bloomStrength: isPs1 ? 0.16 : (phaseNow === 'NIGHT' || inGrotto ? 0.62 : 0.46),
        nightK: phaseNow === 'NIGHT' ? 1.0 : 0.0,
      });
    }

    const townGridNs = window.WildApp && window.WildApp.TownGrid;
    if (townGridNs && typeof townGridNs.drawTownGridDebugOverlay === 'function') {
      townGridNs.drawTownGridDebugOverlay(
        document.getElementById('townGridOverlay'),
        vpMatFrame,
        game,
        isCanyon() && !isOctopusArena()
      );
    }

    requestAnimationFrame(loop);
  }

  window.WildApp.game = game;
  window.WildApp.Debug = {
    game, SPECIES, RODS, LURES, UPGRADES, ARK_MATERIALS, CAMPFIRE_RECIPES,
    RANKS, STORY_CONTRACTS, BESTIARY_MILESTONES, BEHAVIOR_PROFILES, SHOWCASE_POSE_LIMITS,
    TIME_PHASES, TIME_PHASE_INFO, MICRO_HABITATS, SPECIES_ECOLOGY,
    BIOMES, SANCTUARY_DOCK_POS, SANCTUARY_CAMP_ISLAND, SANCTUARY_CAMPFIRE_POS, SANCTUARY_TIP_BOARD_POS,
    BELL_TOWER_POS, SANCTUARY_OBSTACLES,
    ROBOT_POS, CAMPFIRE_POS, BUCKET_POS, LEVER_POS, GOLEM_POS, TROPHY_POS, BOAT_POS,
    ENTRANCE_POS, WINDMILL_POS, GUILD_POLE_POS, HOUSE_LOT, PATH_LANTERNS, BOAT_DOCK_SIDE, CANYON_SOUTH_PASSAGE, SANCTUARY_RETURN_PASSAGE,
    CARTOGRAPHER_POS, RUIN_CLUE_POS, BELL_CHIME_POS, SHIPYARD_POS,
    WORLD_ROADMAP, PAST_FRAGMENTS, FRAGMENT_CLUE_PACKS, WOOD_PLANKS_NEEDED,
    spawnWildlife, spawnFlyingGolem, openSanctuaryTipBoardModal,
    isOctopusArena, enterOctopusArena, exitOctopusArena, tryHookBossTentacle,
    isCelestialGrotto, GROTTO_DOCK_POS, GROTTO_WHIRLPOOL_POS, GROTTO_FACTORY_LEVER_POS, GROTTO_CRYSTAL_SPOTS, collectGrottoResource, toggleGrottoFactoryLever,
    HOUSE_CENTER, HOUSE_DOOR_POS, HOUSE_CHIMNEY_POS, HOUSE_OLD_WOOD_NEEDED, HOUSE_BUILD_COST, OLD_WOOD_SPOTS, CAMP_UPGRADES,
    collectOldWoodSpot, buildOrUpgradeHouse, buildOrUpgradeTownBuilding, openTownBuildingModal,
    getTownBuildingLevel: (id = 'bait_shop') => (window.WildApp.TownCatalog ? window.WildApp.TownCatalog.getBuildingLevel(game, id) : 0),
    setTownBuildingLevel: (id = 'bait_shop', lv = 0) => {
      if (!window.WildApp.TownCatalog) return false;
      const ok = window.WildApp.TownCatalog.setTownBuildingLevel(game, id, lv);
      if (ok) { saveProgress(); updateHUD(); }
      return ok;
    },
    renderHouseInterior, enterPlayerHouse, exitPlayerHouse, sleepInHouseBed, openHouseFramePicker, selectHouseFrameFish, interactHouseChest, openHouseWardrobeModal, recordBestiary,
    isSailingBoat, isRodUnlocked, isLureUnlocked, getFragmentPackIndex, isFragmentClueUnlocked,
    shouldShowArkBang, buyCluePack, ensureFloatingPlanks, getFloatingPlankAt,
    awardWoodPlank, collectFloatingPlank, deliverWoodPlanks, boardCanyonBoat, disembarkCanyonBoat, openArkIntroModal,
    isFragmentFound, isFragmentInstalled, getInstalledBoatStage, getCarriedFragments, isTurbineBoatComplete,
    getActiveWaterEchoes, getActiveExploreRelics, getEchoAt, collectPastFragment, deliverPastFragments, triggerTurbineTest, openShipyardModal,
    pressAction, releaseAction, triggerTech, acquireFishFocus, getSpeciesBehavior,
    getLureBehaviorEffect, getAttractRadiusForFish, checkPrematureStalkSpook,
    beginFishStalk, acquireStalkFish, beginEffectiveAttack, triggerFishEscape, triggerFishBackoff,
    hookAndStartFight, updateTechHUD, getShowcasePoseTier, enterShowcase, exitShowcase, rollFishCatch, formatFishWeight,
    toggleRodMode, openRobotShop, openStatusModal, goToBase, resetSaveProgress, cookCampfireRecipe, setWeather, applyGfxMode,
    getTimePhase, setTimePhase, advanceTimePhase, getTimePhaseBadge, getMicroHabitat, getSpeciesEcology,
    getSpeciesTimeWeatherMult, getBiomeSpeciesPool, getBiomeSpeciesWeight, spawnWaterSign, spawnFishes, updateHabitatBadge, updateHUD,
    isCartographerPresent, discoverAmberClue, openCartographerModal, inspectRuinStele, ringSunkenBell, summonSovereignAtBell, syncCampaignOrderProgress,
    openExpeditionMap, travelToBiome, clampBoatPos, isSanctuary, getWaterRegion, getAimZoneInfo, updateAimReqPower, updateAimZoneHUD,
    computeBattleRounds, getReactionWindow, getDirChangeInterval, getRoundTargetDist,
    initTitleScreen, startGameFromTitle, switchTitleScene,
    grantXp, getRankInfo, advanceOrderProgress, claimOrderReward, getShopPrice, recordBestiary, checkBestiaryMilestones, getDisplayTrophies,
    clampPlayerPos, getActiveInteract, isModalOpen, getCameraPose, resolveHeroViewDir,
    LURE_PHYSICS_PROFILES, sampleWaterCurrent, sampleWhirlpoolField, stepLurePhysics, computeLineCatenary, stepBoatHydrodynamics,
    getWaterStructures, sampleWaterAgitation, stepFishWaterPhysics, stepFloatingBodyPhysics, getAmbientFloaters, pushWaterImpulse,
    waterField, sampleWaterField, injectWaterFieldImpulse,
    triggerSearchPulse, triggerAreaTitleCard,
    getGlbMeshKeys: () => Object.keys(game.glbMeshes || {}),
    getRenderAudit: () => {
      const fboStatus = (f) => (f ? { width: f.width, height: f.height, complete: f.complete !== false } : null);
      const isPs1Audit = game.gfxMode === 'PS1_CLASSIC';
      const inGrottoAudit = isCelestialGrotto();
      const activePostPipe = (!isPs1Audit && RenderMod.ensurePostPipeline)
        ? RenderMod.ensurePostPipeline(gl, canvas.width, canvas.height)
        : null;
      const glbKeys = Object.keys(game.glbMeshes || {});
      const meshKeys = Object.keys(meshes || {});
      let totalVerts = 0;
      for (let i = 0; i < meshKeys.length; i++) {
        const m = meshes[meshKeys[i]];
        if (m && typeof m.count === 'number') totalVerts += m.count;
      }
      const texKeys = Object.keys(tex || {});
      const activePhase = getTimePhase ? getTimePhase() : 'DAY';
      const rainOn = game.weather && (game.weather.type === 'RAIN' || game.weather.type === 'ETHER_RAIN');
      const perfMem = (typeof performance !== 'undefined' && performance.memory)
        ? {
            usedJSHeapMB: +(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2),
            totalJSHeapMB: +(performance.memory.totalJSHeapSize / (1024 * 1024)).toFixed(2),
          }
        : null;
      return {
        webgl: gfx.auditInfo || {
          webglVersion: 'WebGL 1.0',
          instancing: !!instExt,
          hasVertexTex: !!hasVertexTex,
          gpuParticles: !!(gpuParticleProg && instExt),
          shaderErrors: [],
        },
        fbo: activePostPipe ? {
          sceneFbo: fboStatus(activePostPipe.sceneFbo),
          reflFbo: fboStatus(activePostPipe.reflFbo),
          shadowFbo: fboStatus(activePostPipe.shadowFbo),
          bloomFboA: fboStatus(activePostPipe.bloomFboA),
          bloomFboB: fboStatus(activePostPipe.bloomFboB),
        } : null,
        state: {
          gfxMode: game.gfxMode,
          phase: activePhase,
          weather: game.weather ? game.weather.type : 'CLEAR',
          biome: game.biome || 'canyon',
          inHouse: !!game.inHouse,
        },
        resources: {
          meshCount: meshKeys.length,
          glbMeshCount: glbKeys.length,
          totalStaticVertices: totalVerts,
          textureCount: texKeys.length,
          activeCpuParticles: Array.isArray(game.particles) ? game.particles.length : 0,
        },
        effects: {
          gerstnerWaves: true,
          depthAbsorption: true,
          caustics: true,
          planarReflection: !!(activePostPipe && activePostPipe.reflFbo && !isOctopusArena()),
          raymarchedClouds: !!(gfx.cloudProg && gfx.cloudLoc && !game.inHouse && !inGrottoAudit),
          atmosphericScattering: !game.inHouse,
          gpuParticles: !!(RenderMod.drawGpuParticles && gpuParticleProg && !game.inHouse),
          gpuPathDust: !!(RenderMod.drawGpuParticles && gpuParticleProg && isCanyon() && !inGrottoAudit && !game.inHouse && !rainOn),
          gpuInstancing: !!(RenderMod.drawInstancedBatch && instProg && instExt),
          clothSimulation: !!(RenderMod.stepAndDrawCloth),
          proceduralTextures: true,
          peelingPaint: true,
          interiorMapping: !game.inHouse,
          displacementMapping: !game.inHouse,
          textureSplatting: true,
          alphaMask: true,
          decalProjection: true,
          pbr: true,
          softShadows: !!(activePostPipe && activePostPipe.shadowFbo && !isOctopusArena() && activePhase !== 'NIGHT'),
          emissiveBloom: !!(activePostPipe && RenderMod.runBloomAndGodRaysPass),
          bioluminescence: true,
          waterfallFlowMap: isCanyon() && !inGrottoAudit,
          volumetricGodRays: !!(activePostPipe && RenderMod.runBloomAndGodRaysPass && !inGrottoAudit),
          fractalLightning: !!((rainOn || (game.fight && game.fight.shockActive)) && RenderMod.drawFractalLightning),
          voronoiFracture: !!RenderMod.spawnVoronoiFracture,
          bossIK: !!(isOctopusArena() && RenderMod.solveFabrikChain),
        },
        fallbacks: {
          vertexWaterFallback: !hasVertexTex,
          instancingFallback: !instExt,
          cloudFallback: !(gfx.cloudProg && gfx.cloudLoc),
          gpuParticleFallback: !(gpuParticleProg && instExt),
          postPipelineActive: !!activePostPipe,
        },
        memory: perfMem,
      };
    },
    getCamState: () => ({ camYaw, camPitch, dist: camDist, camDist, camFov, camTarget: [...camTarget], fpMode, fpYaw, fpPitch, camPreset }),
    setCamState: (c = {}) => {
      if (c.camYaw !== undefined) camYaw = c.camYaw;
      if (c.camPitch !== undefined) camPitch = c.camPitch;
      if (c.camDist !== undefined) camDist = c.camDist;
      if (Array.isArray(c.camTarget)) camTarget = [c.camTarget[0], c.camTarget[1], c.camTarget[2]];
      if (c.fpMode !== undefined) fpMode = c.fpMode;
      game.camRestoreTimer = 0;
    },
    setPlayerPos: (x, z) => { const c = clampPlayerPos(x, z); game.player.x = c.x; game.player.z = c.z; game.player.y = getTerrainY(c.x, c.z); updateHUD(); return c; },
    setBoatPos: (x, z) => { const c = clampBoatPos(x, z); game.boat.x = c.x; game.boat.y = 0.08; game.boat.z = c.z; game.boat.vx = 0; game.boat.vz = 0; if (isSailingBoat()) { game.player.x = c.x; game.player.y = 0.24; game.player.z = c.z; } updateHUD(); return c; },
    boatManager,
    selectBoat: (boatId, forceUnlock = false) => selectActiveBoat(boatId, forceUnlock),
    getActiveBoatId: () => (boatManager ? boatManager.getActiveBoatId(_boatCtx()) : (game.selectedBoatId || 'wood_starter')),
    getActiveBoatConfig: () => getActiveBoatPrefab(),
    listBoats: () => (BoatsMod && BoatsMod.listBoatPrefabs)
      ? BoatsMod.listBoatPrefabs().map((p) => ({
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        icon: p.icon,
        unlocked: p.isUnlocked(game)
      }))
      : [],
    setTurbinePowerOverride: (override) => (boatManager ? boatManager.setTurbinePowerOverride(_boatCtx(), override) : false),
    getTurbineState: () => (boatManager ? boatManager.getComponentState(_boatCtx(), 'twin_turbine_thruster') : null),
    canActiveBoatClimbWaterfall,
    startWaterfallAscent,
    triggerInteraction,
    saveProgress,
    resetGolemEvent: () => {
      game.golemEvent = {
        phase: 'DORMANT', t: 0, leverAngle: -0.58, doorOpen: 0, riseT: 0,
        runeGlow: 0.15, dustTimer: 0, gearAngle: 0, energySeq: 0, energyProgress: 0,
        headLift: 0, eyeGlow: 0.06, corePulse: 0.12, poseT: 0, waterTimer: 0, boltTimer: 0,
        _fractured: false, _fractured2: false, _revealBolt: false,
      };
      if (game.order && game.order.id === 'c5_golem') {
        game.order.prog = 0;
        game.order.done = false;
      }
      game.camRestoreTimer = 0;
      saveProgress();
      updateHUD();
      showBanner('🗿 Golem e Alavanca reiniciados (Estado Adormecido)!', 2.2);
      return game.golemEvent;
    },
    toggleTownGrid: (force) => {
      game.debugTownGrid = typeof force === 'boolean' ? force : !game.debugTownGrid;
      const el = document.getElementById('townGridOverlay');
      if (el && !game.debugTownGrid) el.classList.add('hidden');
      return Boolean(game.debugTownGrid);
    },
    getTownGridSummary: () => (window.WildApp.TownGrid && window.WildApp.TownGrid.getCityOccupancySummary
      ? window.WildApp.TownGrid.getCityOccupancySummary(game)
      : null),
    canPlaceTownBuilding: (spec) => (window.WildApp.TownGrid && window.WildApp.TownGrid.canPlaceBuilding
      ? window.WildApp.TownGrid.canPlaceBuilding(spec, game)
      : { ok: false, reason: 'TownGrid indisponível' }),
    placeTownBuilding: (spec) => (window.WildApp.TownGrid && window.WildApp.TownGrid.placeTownBuilding
      ? window.WildApp.TownGrid.placeTownBuilding(game, spec)
      : { ok: false, reason: 'TownGrid indisponível' }),
    removeTownBuilding: (id) => (window.WildApp.TownGrid && window.WildApp.TownGrid.removeTownBuilding
      ? window.WildApp.TownGrid.removeTownBuilding(game, id)
      : false),
  };

  // Bloco 4: Bind Player House interior interactive buttons
  document.getElementById('btnHouseExit')?.addEventListener('click', () => { Audio.playUiBlip(540); exitPlayerHouse(); });
  document.getElementById('houseBedBtn')?.addEventListener('click', () => { sleepInHouseBed(); });
  document.getElementById('houseChestBtn')?.addEventListener('click', () => { interactHouseChest(); });
  document.getElementById('houseFrameBtn')?.addEventListener('click', () => { openHouseFramePicker(); });
  document.getElementById('btnHousePickerClose')?.addEventListener('click', () => {
    document.getElementById('houseFramePicker')?.classList.add('hidden');
    const ho = document.getElementById('houseOverlay');
    if (ho) {
      ho.classList.remove('is-picker-only');
      if (game.inHouse) ho.classList.add('hidden');
    }
  });

  loadProgress();
  ensureFloatingPlanks();
  if (Audio.getVolumes) {
    const av = Audio.getVolumes();
    const btnAudioEl = document.getElementById('btnAudio');
    if (btnAudioEl) btnAudioEl.innerText = av.enabled ? '🔊 Som: ON' : '🔇 Som: OFF';
  }
  spawnFishes();
  initTitleScreen();
  applyGfxMode(game.gfxMode);
  updateHUD();
  requestAnimationFrame(loop);
})();
