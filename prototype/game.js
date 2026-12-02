window.WildApp = window.WildApp || {};

(function () {
  const canvas = document.getElementById('glCanvas');
  const gfx = window.WildApp.Gfx.initWebGL(canvas);
  if (!gfx) return;

  const { gl, loc } = gfx;
  const M = window.WildApp.Gfx.Math3D;
  const Audio = window.WildApp.Audio;
  const tex = window.WildApp.Textures.createTextures(gl);
  const meshes = window.WildApp.World.createWorld(gl);

  const ROBOT_POS = { x: 6.45, y: 1.31, z: -0.65 };
  const CAMPFIRE_POS = { x: 5.75, y: 1.31, z: 0.65 };

  const RODS = [
    { id:'bamboo', name:'Vara de Bambu', short:'Bambu', price:0, owned:true, maxDist:7.8, tensionMult:1.0, reelMult:1.0, tol:0.14, tint:[0.92,0.76,0.42], desc:'Leve e confiável para começar.' },
    { id:'filgaia', name:'Vara Flexível Filgaia', short:'Filgaia', price:0, owned:true, maxDist:9.4, tensionMult:0.85, reelMult:1.15, tol:0.15, tint:[0.45,0.78,0.95], desc:'Mais alcance e controle suave de linha.' },
    { id:'steam', name:'Vara Reforçada a Vapor', short:'Vapor', price:150, owned:false, maxDist:10.8, tensionMult:0.72, reelMult:1.30, tol:0.16, tint:[0.95,0.45,0.25], desc:'Carretilha veloz para peixes médios e grandes.' },
    { id:'rune', name:'Vara Ancestral das Runas', short:'Runas', price:400, owned:false, maxDist:12.5, tensionMult:0.58, reelMult:1.45, tol:0.18, tint:[0.22,0.98,0.92], desc:'Relíquia de Filgaia. Domina os peixes lendários.' }
  ];

  const UPGRADES = [
    { key:'bucketLv', name:'Balde Reforçado', max:4, prices:[90, 180, 320, 500], descFn: lv => `Capacidade: ${[5,8,12,16,20][lv]} → ${[5,8,12,16,20][Math.min(4,lv+1)]} peixes` },
    { key:'reelLv', name:'Carretilha a Vapor', max:4, prices:[100, 200, 350, 550], descFn: lv => `Recolhimento: +${lv*15}% → +${(lv+1)*15}%` },
    { key:'lineLv', name:'Linha Trançada Rúnica', max:4, prices:[120, 240, 400, 620], descFn: lv => `Menos tensão & +${((lv+1)*0.15).toFixed(2)}s reação` },
    { key:'lureLv', name:'Isca Luminescente', max:3, prices:[140, 280, 460], descFn: lv => `Atração: +${(lv+1)*32}% raio e mordida` },
    { key:'valueLv', name:'Conservador Térmico', max:3, prices:[130, 260, 450], descFn: lv => `Venda dos peixes: +${lv*20}% → +${(lv+1)*20}% moedas` }
  ];

  const TIER_CFG = {
    EASY:   { calmChance: 0.56, reelRate: 5.4, penReel: 13, penIdle: 5 },
    MEDIUM: { calmChance: 0.46, reelRate: 4.2, penReel: 19, penIdle: 9 },
    HARD:   { calmChance: 0.34, reelRate: 3.0, penReel: 28, penIdle: 14 }
  };

  const SPECIES = [
    { id:'lambari', name:'Lambari Prateado', type:'REAL', tier:'EASY', val:25, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.85,0.92,1.0], big:false, canFightJump:false, biteMin:0.85, biteMax:1.30, scale:[0.58,0.52], y:-0.30, speed:0.75, power:0.85, reqTech:null, time:'BOTH' },
    { id:'trout', name:'Truta Arco-Íris', type:'REAL', tier:'EASY', val:45, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.95,0.68,0.75], big:false, canFightJump:true, biteMin:0.95, biteMax:1.45, scale:[0.75,0.65], y:-0.38, speed:0.80, power:1.0, reqTech:null, time:'BOTH' },
    { id:'tilapia', name:'Tilápia do Cânion', type:'REAL', tier:'EASY', val:55, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.75,0.82,0.62], big:false, canFightJump:false, biteMin:1.05, biteMax:1.60, scale:[0.82,0.75], y:-0.48, speed:0.70, power:1.0, reqTech:null, time:'DAY' },
    { id:'bass', name:'Black Bass do Cânion', type:'REAL', tier:'EASY', val:75, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.48,0.88,0.45], big:false, canFightJump:true, biteMin:1.10, biteMax:1.65, scale:[0.95,0.9], y:-0.55, speed:0.85, power:1.1, reqTech:null, time:'DAY' },
    { id:'carp', name:'Carpa Dourada', type:'REAL', tier:'MEDIUM', val:110, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[1.0,0.82,0.28], big:false, canFightJump:false, biteMin:1.30, biteMax:2.00, scale:[1.05,0.95], y:-0.70, speed:0.75, power:1.25, reqTech:'TWITCHING', time:'BOTH' },
    { id:'catfish', name:'Bagre de Canal', type:'REAL', tier:'MEDIUM', val:125, tex:tex.fishCatfish, caughtTex:tex.caughtCatfish, tint:[0.78,0.62,0.46], big:true, canFightJump:false, biteMin:1.65, biteMax:2.55, scale:[1.25,1.1], y:-1.05, speed:0.55, power:1.35, reqTech:'QUEDA_FUNDO', time:'BOTH' },
    { id:'sand_trout', name:'Truta de Arenito', type:'IMAGINÁRIO', tier:'MEDIUM', val:195, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[1.0,0.65,0.3], big:false, canFightJump:true, biteMin:1.40, biteMax:2.10, scale:[1.1,1.0], y:-0.52, speed:1.05, power:1.45, reqTech:'TWITCHING', time:'DAY' },
    { id:'dorado', name:'Dourado das Corredeiras', type:'REAL', tier:'HARD', val:240, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[1.0,0.78,0.18], big:true, canFightJump:true, biteMin:1.60, biteMax:2.40, scale:[1.35,1.15], y:-0.62, speed:1.15, power:1.65, reqTech:'TWITCHING', time:'DAY' },
    { id:'rune_eel', name:'Enguia-Runa', type:'IMAGINÁRIO', tier:'HARD', val:310, tex:tex.fishEel, caughtTex:tex.caughtEel, tint:[0.22,0.98,0.92], big:true, canFightJump:true, biteMin:1.85, biteMax:2.85, scale:[1.45,0.85], y:-0.82, speed:1.20, power:1.75, reqTech:'PULO_DUPLO', time:'NIGHT' },
    { id:'pirarucu', name:'Pirarucu Couraçado', type:'IMAGINÁRIO', tier:'HARD', val:420, tex:tex.fishGiant, caughtTex:tex.caughtGiant, tint:[0.92,0.38,0.32], big:true, canFightJump:true, biteMin:1.90, biteMax:2.90, scale:[1.65,1.35], y:-1.10, speed:0.95, power:1.85, reqTech:'QUEDA_FUNDO', time:'NIGHT' },
    { id:'leviathan', name:'Lúcio Guardião de Meria', type:'LENDÁRIO', tier:'HARD', val:560, tex:tex.fishGiant, caughtTex:tex.caughtGiant, tint:[1.0,0.86,0.28], big:true, canFightJump:true, biteMin:2.05, biteMax:3.10, scale:[1.75,1.5], y:-0.90, speed:1.30, power:2.0, reqTech:'PULO_DUPLO', time:'BOTH' }
  ];

  const game = {
    isNight: false, ps1Filter: true, coins: 0, bucket: [],
    rods: RODS, equippedRod: RODS[0],
    rodEquipped: true,
    player: {
      x: 1.65, y: 0.54, z: 0.05, facing: 1,
      walkPhase: 0, lastStepIdx: 0, moving: false,
      moveTarget: null, pendingInteract: null
    },
    upgrades: { bucketLv: 0, reelLv: 0, lineLv: 0, lureLv: 0, valueLv: 0 },
    shopTab: 'upgrades',
    state: 'IDLE',
    castPower: 0, castDir: 1, lastCastZone: 'YELLOW',
    aim: { x: -3.2, z: -0.4, reqPower: 0.45 },
    lure: { x: 0.4, y: 1.5, z: 0.05, vx: 0, vy: 0, vz: 0, splash: 0 },
    rodTilt: 0, padY: 0, reeling: false, swipeHist: [],
    fishes: [],
    birds: [
      { angle: 0, r: 6.2, y: 5.0, speed: 0.40 },
      { angle: 2.1, r: 7.4, y: 5.6, speed: 0.34 },
      { angle: 4.2, r: 5.0, y: 5.2, speed: 0.46 }
    ],
    fight: {
      fish: null, dist: 10, tension: 20, fishDir: 0, dirTimer: 0, graceTimer: 0,
      biteTimer: 0, wakeTimer: 0, dirX: -1, dirZ: 0, sideOffset: 0,
      isJumping: false, airT: 0, airDur: 0.95, jumpTimer: 2.5, lastOkTilt: false
    },
    showcase: { sp: null, timer: 0 },
    hookStar: { x: 0, y: 0, z: 0, timer: 0 },
    hookWave: 0,
    jumpTimer: 3.2,
    extraRings: [],
    bannerTimer: 0,
    strikeTimer: 0,
    shakeTimer: 0,
    shakePower: 0,
    techWave: 0,
    particles: [],
    fireflies: Array.from({ length: 14 }, (_, i) => ({
      x: -7.0 + (i % 7) * 1.4, y: 0.45 + (i % 3) * 0.45, z: -5.5 + Math.floor(i / 7) * 5.0, ph: i * 1.3
    })),
    walkRing: { x: 0, y: 0, z: 0, timer: 0 },
    vignetteFlash: { color: null, timer: 0 },
    crackleTimer: 0,
    emberTimer: 0,
    savedCam: null,
    camRestoreTimer: 0
  };

  let camYaw = 0.40, camPitch = 0.36, camDist = 10.6, camTarget = [-0.9, 0.9, -1.2], camPreset = 0;

  function getBucketMax() { return [5, 8, 12, 16, 20][game.upgrades.bucketLv] || 5; }
  function getReelMult() { return game.equippedRod.reelMult * (1 + game.upgrades.reelLv * 0.15); }
  function getTensionMult() { return game.equippedRod.tensionMult * Math.pow(0.88, game.upgrades.lineLv); }
  function getGraceDur() { return 0.75 + game.upgrades.lineLv * 0.15; }
  function getAttractRadius() { return 2.6 + game.upgrades.lureLv * 0.85; }
  function getBiteMult() { return 1 + game.upgrades.lureLv * 0.20; }
  function getValueMult() { return 1 + game.upgrades.valueLv * 0.20; }

  function flashVignette(color, sec = 0.28) {
    game.vignetteFlash = { color, timer: sec };
  }

  function spawnSplashBurst(x, y, z, count = 10, tint = [0.85, 0.96, 1.0], vyBase = 2.2) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 0.7 + Math.random() * 1.5;
      game.particles.push({
        x, y: y + 0.08, z,
        vx: Math.cos(ang) * spd, vy: vyBase + Math.random() * 1.8, vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.25, maxLife: 0.8, tint
      });
    }
  }

  function spawnFishes() {
    game.fishes = [];
    const pool = SPECIES.filter(s => s.time === 'BOTH' || (game.isNight ? s.time === 'NIGHT' : s.time === 'DAY'));
    for (let i = 0; i < 10; i++) {
      const sp = pool[Math.floor(Math.random() * pool.length)];
      game.fishes.push({
        sp, x: -8.6 + Math.random() * 8.3, y: sp.y, z: -7.5 + Math.random() * 12.7,
        dir: Math.random() < 0.5 ? 1 : -1, techOk: sp.reqTech === null, phase: Math.random() * 6
      });
    }
  }

  function showBanner(txt, sec = 1.5) {
    const b = document.getElementById('centerBanner');
    b.innerText = txt; b.classList.remove('hidden');
    game.bannerTimer = sec;
  }

  function getTerrainY(x) {
    if (x <= 2.95) return 0.54;
    if (x >= 4.05) return 1.31;
    return 0.54 + ((x - 2.95) / 1.10) * 0.77;
  }

  function getActiveInteract() {
    if (game.rodEquipped || game.state !== 'IDLE') return null;
    const dRobot = Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
    if (dRobot < 2.9) return 'robot';
    const dFire = Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z);
    if (dFire < 2.6) return 'campfire';
    return null;
  }

  const reelBtn = document.getElementById('reelBtn');
  const toggleBtn = document.getElementById('btnToggleRod');
  const hudToggleBtn = document.getElementById('hudToggleRod');
  const interactPrompt = document.getElementById('interactPrompt');

  function updateHUD() {
    document.getElementById('hudCoins').innerText = game.coins;
    document.getElementById('hudBucket').innerText = `${game.bucket.length}/${getBucketMax()}`;
    document.getElementById('timeBadge').innerText = game.isNight ? '🌙 Noite' : '☀️ Dia';
    document.getElementById('btnRod').innerText = `🎣 Vara: ${game.equippedRod.short}`;

    const isWalk = !game.rodEquipped;
    toggleBtn.innerText = isWalk ? '🎣 Equipar Vara (Q)' : '🎒 Guardar Vara (Q)';
    toggleBtn.className = `btn-tool ${isWalk ? 'btn-mode-walk' : 'btn-mode-fish'}`;
    hudToggleBtn.innerText = isWalk ? '🎣 Equipar Vara' : '🎒 Guardar Vara';
    hudToggleBtn.className = `hud-mode-btn ${isWalk ? 'walk-active' : ''}`;

    const padLbl = document.getElementById('padLabel');
    const rodKnob = document.getElementById('rodKnob');
    if (isWalk) {
      padLbl.innerText = 'ANDAR';
      rodKnob.innerText = '🚶';
      document.getElementById('hudHint').innerText = 'Modo Livre: WASD ou clique no chão p/ explorar tenda, fogueira e Golem-Mercador!';
    } else {
      padLbl.innerText = 'SWIPE/VARA';
      rodKnob.innerText = '🎣';
      document.getElementById('hudHint').innerText = 'Clique e segure na ÁGUA para mirar e arremessar • Solte no VERDE!';
    }

    const near = getActiveInteract();
    if (near === 'robot') {
      interactPrompt.innerText = '🤖 [E] Golem-Mercador (Upgrades)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'campfire') {
      interactPrompt.innerText = '🔥 [E] Fogueira (Vender & Dia/Noite)';
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }

    const fbox = document.getElementById('hudFightBox');
    const cwrap = document.getElementById('castBarWrap');
    const rIcon = document.getElementById('reelIcon');
    const rLbl = document.getElementById('reelLabel');

    cwrap.classList.toggle('hidden', game.state !== 'CHARGING');
    fbox.classList.toggle('hidden', game.state !== 'FIGHTING');

    if (game.state !== 'FIGHTING') reelBtn.className = 'reel-btn';

    if (isWalk) {
      if (near === 'robot') { rIcon.innerText = '🤖'; rLbl.innerText = 'LOJA'; }
      else if (near === 'campfire') { rIcon.innerText = '🔥'; rLbl.innerText = 'FOGUEIRA'; }
      else { rIcon.innerText = '🚶'; rLbl.innerText = 'EXPLORAR'; }
    } else if (game.state === 'IDLE') { rIcon.innerText = '🎯'; rLbl.innerText = 'ARREMESSAR'; }
    else if (game.state === 'CHARGING') { rIcon.innerText = '⚡'; rLbl.innerText = 'SOLTE!'; }
    else if (game.state === 'CASTING') { rIcon.innerText = '⏳'; rLbl.innerText = 'VOANDO'; }
    else if (game.state === 'FISHING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (game.state === 'BITE') { rIcon.innerText = '❗'; rLbl.innerText = 'FISGAR!'; }
    else if (game.state === 'FIGHTING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (game.state === 'SHOWCASE') { rIcon.innerText = '🏆'; rLbl.innerText = 'CAPTURADO!'; }
  }

  function updateAimReqPower() {
    const d = Math.hypot(game.aim.x - game.player.x, game.aim.z - game.player.z);
    game.aim.reqPower = Math.max(0.14, Math.min(0.92, d / game.equippedRod.maxDist));
  }
  updateAimReqPower();

  function getCastZone() {
    const diff = game.castPower - game.aim.reqPower;
    if (diff < -game.equippedRod.tol) return 'YELLOW';
    if (diff <= game.equippedRod.tol) return 'GREEN';
    return 'RED';
  }

  function clampToRiver(x, z) {
    return { x: Math.max(-9.2, Math.min(0.1, x)), z: Math.max(-8.4, Math.min(6.4, z)) };
  }

  function clampPlayerPos(nx, nz) {
    let x = nx, z = nz;
    if (game.player.x >= 4.15 && Math.abs(z) > 0.85) x = Math.max(4.15, x);
    if (x < 4.15) {
      x = Math.max(0.72, Math.min(4.15, x));
      z = Math.max(-0.82, Math.min(0.82, z));
    } else {
      x = Math.max(4.15, Math.min(9.7, x));
      z = Math.max(-5.2, Math.min(5.8, z));
    }
    const obstacles = [
      [2.35, 0.55, 0.45],
      [CAMPFIRE_POS.x, CAMPFIRE_POS.z, 0.88],
      [ROBOT_POS.x, ROBOT_POS.z, 0.72],
      [8.1, -1.75, 1.55],
      [7.4, -0.35, 0.48],
      [4.6, -3.5, 0.45],
      [7.8, 4.4, 0.45],
      [4.4, 5.2, 0.45],
      [6.2, -4.4, 0.65],
      [9.6, 3.0, 0.65],
      [7.2, 5.8, 0.65]
    ];
    for (let i = 0; i < obstacles.length; i++) {
      const [ox, oz, rad] = obstacles[i];
      const dx = x - ox, dz = z - oz;
      const dist = Math.hypot(dx, dz);
      if (dist < rad) {
        const inv = dist > 0.001 ? 1 / dist : 1;
        x = ox + (dist > 0.001 ? dx * inv : 0) * rad;
        z = oz + (dist > 0.001 ? dz * inv : 1) * rad;
      }
    }
    if (x < 4.15) {
      x = Math.max(0.72, Math.min(4.15, x));
      z = Math.max(-0.82, Math.min(0.82, z));
    } else {
      x = Math.max(4.15, Math.min(9.7, x));
      z = Math.max(-5.2, Math.min(5.8, z));
    }
    return { x, z };
  }

  function getCamRay(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
    const ex = camTarget[0] + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const ey = camTarget[1] + Math.sin(camPitch) * camDist;
    const ez = camTarget[2] + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    let fx = camTarget[0] - ex, fy = camTarget[1] - ey, fz = camTarget[2] - ez;
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, ry = 0, rz = fx;
    const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    const tanHalf = Math.tan((50 * Math.PI / 180) / 2);
    const asp = canvas.width / canvas.height;
    return {
      ex, ey, ez,
      dx: fx + rx * (ndcX * asp * tanHalf) + ux * (ndcY * tanHalf),
      dy: fy + ry * (ndcX * asp * tanHalf) + uy * (ndcY * tanHalf),
      dz: fz + rz * (ndcX * asp * tanHalf) + uz * (ndcY * tanHalf)
    };
  }

  function raySphere(ray, cx, cy, cz, r) {
    const ocX = ray.ex - cx, ocY = ray.ey - cy, ocZ = ray.ez - cz;
    const a = ray.dx * ray.dx + ray.dy * ray.dy + ray.dz * ray.dz;
    const b = 2 * (ocX * ray.dx + ocY * ray.dy + ocZ * ray.dz);
    const c = ocX * ocX + ocY * ocY + ocZ * ocZ - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    return t > 0 ? t : null;
  }

  function raycastWater(clientX, clientY) {
    const ray = getCamRay(clientX, clientY);
    if (ray.dy >= -0.04) return null;
    const tHit = -ray.ey / ray.dy;
    if (tHit <= 0 || tHit > 48) return null;
    const hx = ray.ex + tHit * ray.dx, hz = ray.ez + tHit * ray.dz;
    if (hx > 0.35 || hx < -9.8 || hz < -9.2 || hz > 6.8) return null;
    return clampToRiver(hx, hz);
  }

  function raycastExploration(clientX, clientY) {
    const ray = getCamRay(clientX, clientY);
    if (raySphere(ray, ROBOT_POS.x, ROBOT_POS.y + 0.95, ROBOT_POS.z, 0.95) !== null) {
      return { hitType: 'robot', x: ROBOT_POS.x - 1.05, z: ROBOT_POS.z + 0.45 };
    }
    if (raySphere(ray, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.35, CAMPFIRE_POS.z, 0.85) !== null) {
      return { hitType: 'campfire', x: CAMPFIRE_POS.x - 1.15, z: CAMPFIRE_POS.z };
    }
    if (ray.dy < -0.04) {
      const tPlat = (1.31 - ray.ey) / ray.dy;
      if (tPlat > 0 && tPlat < 48) {
        const px = ray.ex + tPlat * ray.dx, pz = ray.ez + tPlat * ray.dz;
        if (px >= 4.05 && px <= 10.2 && pz >= -5.6 && pz <= 6.2) {
          return { hitType: 'walk', x: px, y: 1.31, z: pz };
        }
      }
      const tPier = (0.54 - ray.ey) / ray.dy;
      if (tPier > 0 && tPier < 48) {
        const px = ray.ex + tPier * ray.dx, pz = ray.ez + tPier * ray.dz;
        if (px >= 0.55 && px <= 4.10 && pz >= -1.05 && pz <= 1.05) {
          return { hitType: 'walk', x: px, y: getTerrainY(px), z: pz };
        }
      }
    }
    return null;
  }

  function drawRobotPortrait() {
    const c = document.getElementById('modalPortrait');
    const g = c.getContext('2d');
    g.clearRect(0, 0, 48, 48);
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#1e293b';
    for (let y = 0; y < 48; y += 6) g.fillRect(0, y, 48, 1);
    // Brass twin antennae
    g.fillStyle = '#c88a36'; g.fillRect(10, 4, 4, 14); g.fillRect(34, 4, 4, 14);
    g.fillStyle = '#fbbf24'; g.fillRect(11, 4, 2, 10); g.fillRect(35, 4, 2, 10);
    // Heavy shoulder pauldrons + armor
    g.fillStyle = '#3c4a59'; g.fillRect(6, 30, 36, 18);
    g.fillStyle = '#58697a'; g.fillRect(8, 32, 32, 14);
    // Crimson Wild ARMs frontier scarf
    g.fillStyle = '#991b1b'; g.fillRect(10, 27, 28, 8);
    g.fillStyle = '#dc2626'; g.fillRect(12, 28, 24, 5);
    g.fillStyle = '#eab308'; g.fillRect(12, 33, 24, 2);
    // Domed Golem helm
    g.fillStyle = '#1b242e'; g.fillRect(13, 9, 22, 20);
    g.fillStyle = '#cfd6dc'; g.fillRect(14, 10, 20, 17);
    g.fillStyle = '#58697a'; g.fillRect(21, 7, 6, 6);
    // Glowing cyan cyclops visor
    g.fillStyle = '#0f172a'; g.fillRect(15, 16, 18, 6);
    g.fillStyle = '#0891b2'; g.fillRect(16, 17, 16, 4);
    g.fillStyle = '#22f7e0'; g.fillRect(18, 18, 12, 2);
    g.fillStyle = '#cffafe'; g.fillRect(22, 18, 4, 2);
  }

  function showSimpleModal(t, b, html, btns, showPortrait = false) {
    document.getElementById('modalTitle').innerText = t;
    document.getElementById('modalBadge').innerText = b;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalList').innerHTML = '';
    document.getElementById('modalTabs').classList.add('hidden');
    const port = document.getElementById('modalPortrait');
    if (showPortrait) { drawRobotPortrait(); port.classList.remove('hidden'); }
    else { port.classList.add('hidden'); }
    const act = document.getElementById('modalActions'); act.innerHTML = '';
    btns.forEach(bt => {
      const el = document.createElement('button');
      el.className = bt.primary ? 'btn-primary' : 'btn-tool';
      el.innerText = bt.label;
      el.onclick = () => { Audio.playUiBlip(); bt.fn(); };
      act.appendChild(el);
    });
    document.getElementById('modalOverlay').classList.remove('hidden');
  }
  function closeModal() { document.getElementById('modalOverlay').classList.add('hidden'); }

  function renderRodCards(list, onRefresh) {
    game.rods.forEach(rod => {
      const isEq = game.equippedRod.id === rod.id;
      const card = document.createElement('div');
      card.className = `rod-card ${isEq ? 'rod-card-active' : ''}`;
      const info = document.createElement('div');
      info.className = 'rod-info';
      const tensPct = Math.round((1 - rod.tensionMult) * 100);
      info.innerHTML = `<b>${rod.name}</b><span class="rod-meta">${rod.desc}</span><span class="rod-meta">Alcance: ${rod.maxDist}m • Alívio Tensão: +${tensPct}% • Carretilha: ${Math.round(rod.reelMult * 100)}%</span>`;

      const btn = document.createElement('button');
      if (isEq) {
        btn.className = 'btn-tool'; btn.innerText = 'Equipada'; btn.disabled = true;
      } else if (rod.owned) {
        btn.className = 'btn-primary'; btn.innerText = 'Equipar';
        btn.onclick = () => { Audio.playUiBlip(820); game.equippedRod = rod; updateAimReqPower(); updateHUD(); onRefresh(); };
      } else {
        btn.className = game.coins >= rod.price ? 'btn-primary' : 'btn-tool';
        btn.innerText = `🪙 ${rod.price}`;
        btn.onclick = () => {
          if (game.coins >= rod.price) {
            game.coins -= rod.price; rod.owned = true; game.equippedRod = rod;
            Audio.playUpgradeBuy(); flashVignette('#facc15', 0.3);
            spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 10, [0.22, 0.98, 0.92], 2.5);
            updateAimReqPower(); updateHUD(); onRefresh();
          } else {
            Audio.playErrorBeep();
            showBanner(`🪙 Precisa de ${rod.price} moedas!`, 1.3);
          }
        };
      }
      card.appendChild(info); card.appendChild(btn); list.appendChild(card);
    });
  }

  function openRobotShop(tab = game.shopTab || 'upgrades', silent = false) {
    game.shopTab = tab;
    if (!silent) Audio.playRobotTalk();
    drawRobotPortrait();
    document.getElementById('modalPortrait').classList.remove('hidden');
    document.getElementById('modalTitle').innerText = '🤖 Golem-Mercador R-02';
    document.getElementById('modalBadge').innerText = `🪙 ${game.coins}`;
    document.getElementById('modalBody').innerText = '"Unidade R-02 operacional! Trouxe moedas de Filgaia para melhorar seu equipamento de pesca?"';

    const tabsEl = document.getElementById('modalTabs');
    tabsEl.classList.remove('hidden');
    tabsEl.innerHTML = '';
    [
      { id: 'upgrades', label: '⚙️ Upgrades' },
      { id: 'rods', label: '🎣 Varas' }
    ].forEach(tb => {
      const b = document.createElement('button');
      b.className = `modal-tab ${tab === tb.id ? 'modal-tab-active' : ''}`;
      b.innerText = tb.label;
      b.onclick = () => { Audio.playUiBlip(); openRobotShop(tb.id, true); };
      tabsEl.appendChild(b);
    });

    const list = document.getElementById('modalList');
    list.innerHTML = '';

    if (tab === 'upgrades') {
      UPGRADES.forEach(upg => {
        const lv = game.upgrades[upg.key] || 0;
        const isMax = lv >= upg.max;
        const price = isMax ? 0 : upg.prices[lv];
        const card = document.createElement('div');
        card.className = `rod-card ${isMax ? 'rod-card-active' : ''}`;
        const info = document.createElement('div');
        info.className = 'rod-info';
        info.innerHTML = `<b>${upg.name} (Nv.${lv}/${upg.max})</b><span class="rod-meta">${isMax ? 'Capacidade máxima instalada!' : upg.descFn(lv)}</span>`;
        const btn = document.createElement('button');
        if (isMax) {
          btn.className = 'btn-tool'; btn.innerText = 'MÁX'; btn.disabled = true;
        } else {
          btn.className = game.coins >= price ? 'btn-primary' : 'btn-tool';
          btn.innerText = `🪙 ${price}`;
          btn.onclick = () => {
            if (game.coins >= price) {
              game.coins -= price;
              game.upgrades[upg.key] = lv + 1;
              Audio.playUpgradeBuy(); flashVignette('#22d3ee', 0.35);
              spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [0.22, 0.98, 0.92], 2.7);
              spawnSplashBurst(game.player.x, game.player.y + 0.8, game.player.z, 8, [1.0, 0.9, 0.35], 2.3);
              showBanner(`⚙️ ${upg.name} Nv.${lv + 1}!`, 1.3);
              updateHUD(); openRobotShop('upgrades', true);
            } else {
              Audio.playErrorBeep();
              showBanner(`🪙 Precisa de ${price} moedas!`, 1.3);
            }
          };
        }
        card.appendChild(info); card.appendChild(btn); list.appendChild(card);
      });
    } else {
      renderRodCards(list, () => openRobotShop('rods', true));
    }

    const act = document.getElementById('modalActions');
    act.innerHTML = '';
    if (game.bucket.length > 0) {
      const sellVal = Math.round(game.bucket.reduce((s, f) => s + f.val, 0) * getValueMult());
      const sellBtn = document.createElement('button');
      sellBtn.className = 'btn-primary';
      sellBtn.innerText = `🪙 Vender Balde (+${sellVal})`;
      sellBtn.onclick = () => {
        const cnt = game.bucket.length;
        game.coins += sellVal; game.bucket = [];
        Audio.playUpgradeBuy(); flashVignette('#facc15', 0.3);
        showBanner(`🪙 Vendeu ${cnt} peixe(s) por ${sellVal}!`, 1.3);
        updateHUD(); openRobotShop(tab, true);
      };
      act.appendChild(sellBtn);
    }
    const ok = document.createElement('button');
    ok.className = 'btn-tool'; ok.innerText = 'Fechar';
    ok.onclick = () => { Audio.playUiBlip(540); closeModal(); };
    act.appendChild(ok);
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function openRodModal() {
    openRobotShop('rods', true);
  }

  function goToBase(fromCampfire = false) {
    let rawSum = 0; game.bucket.forEach(f => rawSum += f.val);
    const sum = Math.round(rawSum * getValueMult());
    const cnt = game.bucket.length; game.coins += sum; game.bucket = [];
    game.isNight = !game.isNight; game.state = 'IDLE'; game.reeling = false;
    Audio.setBattleMusic(false);
    Audio.updateLineTensionAudio(false, 0, false, false);
    if (cnt > 0) Audio.playUpgradeBuy();
    else Audio.playUiBlip();
    spawnFishes(); updateHUD();
    showSimpleModal(
      fromCampfire ? '🔥 Fogueira do Acampamento' : '🏕️ Rancho do Cânion',
      game.isNight ? '🌙 NOITE' : '☀️ DIA',
      (cnt > 0 ? `Vendeu <b>${cnt} peixe(s)</b> por <b>🪙 ${sum}</b>!<br><br>` : '') +
      `Descansou na fogueira! O tempo virou para <b>${game.isNight ? '🌙 NOITE (Enguia-Runa e Pirarucu ativos!)' : '☀️ DIA'}</b>.`,
      [{ label: 'Continuar', primary: true, fn: closeModal }]
    );
  }

  function toggleRodMode() {
    Audio.initAudio(() => game.isNight);
    if (game.rodEquipped) {
      if (['BITE', 'FIGHTING', 'SHOWCASE', 'CASTING', 'CHARGING'].includes(game.state)) {
        Audio.playErrorBeep();
        showBanner('⚠️ Termine a ação atual antes de guardar a vara!', 1.2);
        return;
      }
      if (game.state === 'FISHING') {
        game.state = 'IDLE'; game.reeling = false;
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
      }
      game.rodEquipped = false;
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      Audio.playRodToggle(false);
      flashVignette('#22d3ee', 0.25);
      showBanner('🎒 Vara guardada! Explore o acampamento.', 1.4);
    } else {
      game.rodEquipped = true;
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      game.player.moving = false;
      game.player.facing = 1;
      Audio.playRodToggle(true);
      flashVignette('#fbbf24', 0.25);
      if (game.player.x > 4.2) {
        showBanner('🎣 Vara equipada! Aproxime-se do píer para pescar.', 1.5);
      } else {
        showBanner('🎣 Vara equipada! Clique na água para pescar.', 1.3);
        updateAimReqPower();
      }
    }
    updateHUD();
  }

  function triggerInteraction(target) {
    if (target === 'robot') openRobotShop(game.shopTab);
    else if (target === 'campfire') goToBase(true);
  }

  function pressAction() {
    Audio.initAudio(() => game.isNight);
    if (!game.rodEquipped) {
      const near = getActiveInteract();
      if (near) triggerInteraction(near);
      else {
        Audio.playUiBlip(540);
        showBanner('🚶 Use WASD ou clique no chão p/ explorar!', 1.1);
      }
      return;
    }
    if (game.state === 'IDLE') {
      if (game.player.x > 4.2) {
        Audio.playErrorBeep();
        showBanner('🚶 Guarde a vara (Q) e volte ao píer para pescar!', 1.4);
        return;
      }
      if (game.bucket.length >= getBucketMax()) {
        Audio.playErrorBeep();
        showSimpleModal('🪣 Balde Cheio!', 'AVISO', `Seu balde atingiu ${getBucketMax()}/${getBucketMax()} peixes. Venda na <b>Fogueira</b> ou com o <b>Golem-Mercador</b>!`, [
          { label: 'Fechar', fn: closeModal },
          { label: '🏕️ Vender & Dia/Noite', primary: true, fn: () => { closeModal(); goToBase(); } }
        ]);
        return;
      }
      updateAimReqPower();
      game.lastCastZone = 'YELLOW';
      game.state = 'CHARGING'; game.castPower = 0.05; game.castDir = 1;
      updateHUD();
    } else if (game.state === 'BITE') {
      const f = game.fight.fish;
      game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
      game.camRestoreTimer = 0;
      game.state = 'FIGHTING';
      const lureOriginX = game.player.x - 1.2;
      const dx = game.lure.x - lureOriginX, dz = game.lure.z - game.player.z;
      const wDist = Math.hypot(dx, dz) || 1;
      game.fight.dirX = dx / wDist; game.fight.dirZ = dz / wDist; game.fight.sideOffset = 0;
      game.fight.dist = Math.max(3.2, wDist / 0.35);
      game.fight.tension = 18;
      game.fight.fishDir = Math.random() < 0.5 ? -1 : 1;
      game.fight.dirTimer = 2.6;
      game.fight.graceTimer = getGraceDur();
      game.fight.wakeTimer = 0;
      game.fight.isJumping = false;
      game.fight.airT = 0;
      game.fight.jumpTimer = 2.2 + Math.random() * 2.2;
      game.fight.lastOkTilt = false;
      game.strikeTimer = 0.45; game.shakeTimer = 0.28; game.shakePower = 0.16;
      game.hookStar = { x: game.lure.x, y: 0.45, z: game.lure.z, timer: 0.55 };
      game.hookWave = 1.0;
      flashVignette('#facc15', 0.32);
      spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 18, [1.0, 0.9, 0.42], 3.3);
      Audio.playHookSound();
      Audio.setBattleMusic(true, f.sp.tier === 'HARD');
      showBanner(`🔥 FISGOU: ${f.sp.name.toUpperCase()}!`, 1.4);
      updateHUD();
    } else if (game.state === 'FISHING' || game.state === 'FIGHTING') {
      game.reeling = true;
    }
  }

  function releaseAction() {
    game.reeling = false;
    if (game.state === 'CHARGING') {
      const zone = getCastZone();
      const dx = game.aim.x - game.player.x, dz = game.aim.z - game.player.z;
      const dAim = Math.hypot(dx, dz) || 1;
      const ux = dx / dAim, uz = dz / dAim;
      const maxD = game.equippedRod.maxDist;
      let landX = game.aim.x, landZ = game.aim.z;
      if (zone === 'YELLOW') {
        const sd = Math.max(1.1, game.castPower * maxD);
        landX = game.player.x + ux * sd; landZ = game.player.z + uz * sd;
        showBanner('🟡 Faltou força! Caiu curto.', 1.2);
      } else if (zone === 'RED') {
        const od = Math.min(maxD + 0.5, game.castPower * maxD);
        landX = game.player.x + ux * od; landZ = game.player.z + uz * od;
        showBanner('🔴 Passou da força! Foi além.', 1.2);
      } else {
        flashVignette('#10b981', 0.25);
        spawnSplashBurst(game.player.x - 0.8, game.player.y + 1.4, game.player.z, 6, [0.4, 1.0, 0.6], 1.8);
        showBanner('🟢 Lançamento Perfeito!', 1.0);
      }
      const cl = clampToRiver(landX, landZ);
      game.lure.x = game.player.x - 1.2; game.lure.y = game.player.y + 1.35; game.lure.z = game.player.z;
      const ft = 0.52 + game.castPower * 0.36;
      game.lure.vx = (cl.x - game.lure.x) / ft;
      game.lure.vz = (cl.z - game.lure.z) / ft;
      game.lure.vy = 2.9 + game.castPower * 1.5;
      game.state = 'CASTING'; game.strikeTimer = 0.35;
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

  function triggerTech(dir) {
    if (!game.rodEquipped || game.state !== 'FISHING') return;
    const now = performance.now();
    game.swipeHist.push(now);
    game.swipeHist = game.swipeHist.filter(t => now - t < 900);
    let tech = 'TWITCHING', lbl = '⚡ TÉCNICA: TWITCHING!';
    if (dir === 'DOWN') { tech = 'QUEDA_FUNDO'; lbl = '⬇ QUEDA PROFUNDA!'; game.lure.vy = -1.6; }
    else if (game.swipeHist.length >= 2 && (now - game.swipeHist[game.swipeHist.length - 2]) < 750) {
      tech = 'PULO_DUPLO'; lbl = '⚡⚡ PULO DUPLO!'; game.lure.vy = 0.9; game.swipeHist = [];
    } else { game.lure.vy = 0.55; }
    game.lure.splash = 0.85; game.strikeTimer = 0.26; game.techWave = 1.0;
    spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 7);
    flashVignette('#22d3ee', 0.2);
    showBanner(lbl, 1.3);
    Audio.playPluck(tech === 'PULO_DUPLO' ? 659 : 523, 0.22, 0.06);
    const attR = getAttractRadius();
    game.fishes.forEach(f => {
      if (Math.hypot(f.x - game.lure.x, f.z - game.lure.z) < attR && (f.sp.reqTech === tech || f.sp.reqTech === null)) f.techOk = true;
    });
  }

  function setKnob(dx, dy) {
    const m = 24, l = Math.hypot(dx, dy), s = l > m ? m / l : 1;
    rodKnob.style.transform = `translate(${dx * s}px, ${dy * s}px)`;
    game.rodTilt = Math.max(-1, Math.min(1, dx / m));
    game.padY = Math.max(-1, Math.min(1, dy / m));
  }

  rodPad.addEventListener('pointerdown', e => {
    Audio.initAudio(() => game.isNight); e.stopPropagation(); padActive = true; rodPad.setPointerCapture(e.pointerId);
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
    }
  });
  const endPad = () => { if (!padActive) return; padActive = false; setKnob(0, 0); };
  rodPad.addEventListener('pointerup', endPad);
  rodPad.addEventListener('pointercancel', endPad);

  const keys = {};
  window.addEventListener('keydown', e => {
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    if (keys[e.code]) return; keys[e.code] = true;
    const modalOpen = !document.getElementById('modalOverlay').classList.contains('hidden');
    if (modalOpen) {
      if (e.code === 'Escape') { Audio.playUiBlip(540); closeModal(); }
      return;
    }
    if (e.code === 'KeyQ') { toggleRodMode(); return; }
    if (e.code === 'KeyE') {
      Audio.initAudio(() => game.isNight);
      const near = getActiveInteract();
      if (near) triggerInteraction(near);
      return;
    }
    if (e.code === 'Space') pressAction();
    if (game.rodEquipped && game.state === 'FISHING') {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') triggerTech('UP');
      if (e.code === 'KeyS' || e.code === 'ArrowDown') triggerTech('DOWN');
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') triggerTech('LEFT');
      if (e.code === 'KeyD' || e.code === 'ArrowRight') triggerTech('RIGHT');
    }
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') releaseAction(); });

  let dragging = false, waterHold = false, lx = 0, ly = 0, downPos = { x: 0, y: 0, moved: false };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    Audio.initAudio(() => game.isNight); canvas.setPointerCapture(e.pointerId);
    game.camRestoreTimer = 0;
    downPos = { x: e.clientX, y: e.clientY, moved: false };
    if (e.button === 0 && game.rodEquipped && game.state === 'IDLE') {
      const hit = raycastWater(e.clientX, e.clientY);
      if (hit) { game.aim.x = hit.x; game.aim.z = hit.z; waterHold = true; pressAction(); return; }
    }
    dragging = true; lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('pointermove', e => {
    if (waterHold) return;
    if (!dragging) {
      if (game.rodEquipped && game.state === 'IDLE') {
        const hover = raycastWater(e.clientX, e.clientY);
        if (hover) { game.aim.x = hover.x; game.aim.z = hover.z; updateAimReqPower(); }
      }
      return;
    }
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) downPos.moved = true;
    camYaw -= (e.clientX - lx) * 0.008;
    camPitch = Math.max(0.14, Math.min(1.0, camPitch + (e.clientY - ly) * 0.006));
    lx = e.clientX; ly = e.clientY;
  });
  const endCanvasPointer = e => {
    const wasClick = dragging && !downPos.moved && e.button === 0;
    dragging = false;
    if (waterHold) { waterHold = false; releaseAction(); return; }
    if (wasClick && !game.rodEquipped && game.state === 'IDLE') {
      const hit = raycastExploration(e.clientX, e.clientY);
      if (hit) {
        if (hit.hitType === 'robot' && Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z) < 2.9) {
          triggerInteraction('robot');
        } else if (hit.hitType === 'campfire' && Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z) < 2.6) {
          triggerInteraction('campfire');
        } else {
          const cl = clampPlayerPos(hit.x, hit.z);
          game.player.moveTarget = { x: cl.x, z: cl.z };
          game.player.pendingInteract = hit.hitType === 'walk' ? null : hit.hitType;
          game.walkRing = { x: cl.x, y: getTerrainY(cl.x) + 0.04, z: cl.z, timer: 0.65 };
          Audio.playUiBlip(540);
        }
      }
    }
  };
  canvas.addEventListener('pointerup', endCanvasPointer);
  canvas.addEventListener('pointercancel', endCanvasPointer);

  toggleBtn.addEventListener('click', toggleRodMode);
  hudToggleBtn.addEventListener('click', e => { e.stopPropagation(); toggleRodMode(); });
  interactPrompt.addEventListener('click', e => {
    e.stopPropagation(); Audio.initAudio(() => game.isNight);
    const near = getActiveInteract();
    if (near) triggerInteraction(near);
  });

  document.getElementById('btnRod').addEventListener('click', () => {
    Audio.initAudio(() => game.isNight); Audio.playUiBlip();
    if (game.state === 'IDLE') openRodModal();
    else { Audio.playErrorBeep(); showBanner('⚠️ Termine a pescaria atual para trocar a vara!', 1.2); }
  });
  document.getElementById('btnAudio').addEventListener('click', () => {
    Audio.initAudio(() => game.isNight);
    const on = Audio.toggleAudio();
    if (on) Audio.playUiBlip();
    document.getElementById('btnAudio').innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
  });
  document.getElementById('btnPs1').addEventListener('click', () => {
    Audio.initAudio(() => game.isNight); Audio.playUiBlip();
    game.ps1Filter = !game.ps1Filter;
    document.getElementById('btnPs1').innerText = `📺 PS1: ${game.ps1Filter ? 'ON' : 'OFF'}`;
  });
  document.getElementById('btnCamPreset').addEventListener('click', () => {
    Audio.initAudio(() => game.isNight); Audio.playUiBlip();
    game.camRestoreTimer = 0;
    camPreset = (camPreset + 1) % 3;
    if (camPreset === 0) { camYaw = 0.40; camPitch = 0.36; camDist = 10.6; camTarget = [-0.9, 0.9, -1.2]; }
    else if (camPreset === 1) { camYaw = -0.50; camPitch = 0.44; camDist = 12.0; camTarget = [-1.8, 1.3, -3.0]; }
    else { camYaw = 2.45; camPitch = 0.34; camDist = 9.2; camTarget = [6.3, 2.0, -0.5]; }
  });
  document.getElementById('btnBase').addEventListener('click', () => { Audio.initAudio(() => game.isNight); goToBase(); });

  function drawMesh(m, tImg, mat, alpha = 1, alphaTest = 0, wave = 0, uvOff = [0, 0], tint = [1, 1, 1]) {
    gl.uniformMatrix4fv(loc.uModel, false, mat);
    gl.uniform1f(loc.uAlpha, alpha); gl.uniform1f(loc.uAlphaTest, alphaTest);
    gl.uniform1f(loc.uWaveAmp, wave); gl.uniform2f(loc.uUvOffset, uvOff[0], uvOff[1]);
    gl.uniform3f(loc.uTintColor, tint[0], tint[1], tint[2]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tImg); gl.uniform1i(loc.uTex, 0);
    const bind = (b, l, s) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); };
    bind(m.vboPos, loc.aPos, 3); bind(m.vboNorm, loc.aNormal, 3); bind(m.vboUv, loc.aUv, 2); bind(m.vboEm, loc.aEmissive, 1);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }

  function drawRodLine(hx, hy, hz, tx, ty, tz, bend = 0.25, taut = false, rodTint = [1, 1, 1], lineVib = 0, lineTint = [1, 1, 1]) {
    const verts = [];
    const cx = (hx + tx) * 0.5, cy = Math.max(hy, ty) + bend, cz = (hz + tz) * 0.5;
    const evalRod = (u) => {
      const iu = 1 - u;
      return [iu*iu*hx + 2*iu*u*cx + u*u*tx, iu*iu*hy + 2*iu*u*cy + u*u*ty, iu*iu*hz + 2*iu*u*cz + u*u*tz];
    };
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const p0 = evalRod(i / segs), p1 = evalRod((i + 1) / segs);
      const w0 = 0.024 * (1 - (i / segs) * 0.6), w1 = 0.024 * (1 - ((i + 1) / segs) * 0.6);
      verts.push(p0[0],p0[1]-w0,p0[2], p0[0],p0[1]+w0,p0[2], p1[0],p1[1]+w1,p1[2], p0[0],p0[1]-w0,p0[2], p1[0],p1[1]+w1,p1[2], p1[0],p1[1]-w1,p1[2]);
    }
    const lx = game.lure.x, ly = game.lure.y, lz = game.lure.z, sag = taut ? 0.0 : -0.22;
    for (let i = 0; i < 4; i++) {
      const u0 = i / 4, u1 = (i + 1) / 4;
      const s0 = Math.sin(u0 * Math.PI) * sag + (lineVib > 0 ? Math.sin(u0 * Math.PI) * (Math.random() - 0.5) * lineVib : 0);
      const s1 = Math.sin(u1 * Math.PI) * sag + (lineVib > 0 ? Math.sin(u1 * Math.PI) * (Math.random() - 0.5) * lineVib : 0);
      const v0 = lineVib > 0 ? (Math.random() - 0.5) * lineVib : 0;
      const v1 = lineVib > 0 ? (Math.random() - 0.5) * lineVib : 0;
      verts.push(tx+(lx-tx)*u0, ty+(ly-ty)*u0+s0, tz+(lz-tz)*u0+v0, tx+(lx-tx)*u1, ty+(ly-ty)*u1+s1, tz+(lz-tz)*u1+v1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(loc.uModel, false, M.id());
    gl.uniform1f(loc.uAlpha, 1); gl.uniform1f(loc.uAlphaTest, 0); gl.uniform1f(loc.uWaveAmp, 0);
    gl.uniform2f(loc.uUvOffset, 0, 0);
    gl.uniform3f(loc.uTintColor, rodTint[0], rodTint[1], rodTint[2]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.lantern);
    const bind = (b, l, s) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); };
    bind(meshes.dynLine.vboPos, loc.aPos, 3); bind(meshes.dynLine.vboNorm, loc.aNormal, 3);
    bind(meshes.dynLine.vboUv, loc.aUv, 2); bind(meshes.dynLine.vboEm, loc.aEmissive, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && !(game.state === 'SHOWCASE' && game.showcase.sp && game.showcase.sp.big)) {
      gl.uniform3f(loc.uTintColor, lineTint[0], lineTint[1], lineTint[2]);
      gl.drawArrays(gl.LINES, 36, 8);
    }
  }

  function updatePlayerMovement(dt) {
    if (game.rodEquipped || game.state !== 'IDLE' || !document.getElementById('modalOverlay').classList.contains('hidden')) {
      game.player.moving = false;
      return;
    }
    let inX = 0, inZ = 0;
    if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
    if (padActive) { inX += game.rodTilt; inZ += game.padY; }

    let vx = 0, vz = 0;
    const fX = -Math.sin(camYaw), fZ = -Math.cos(camYaw);
    const rX = Math.cos(camYaw), rZ = -Math.sin(camYaw);

    if (Math.hypot(inX, inZ) > 0.12) {
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      vx = rX * inX - fX * inZ;
      vz = rZ * inX - fZ * inZ;
      const vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl;
    } else if (game.player.moveTarget) {
      const dx = game.player.moveTarget.x - game.player.x;
      const dz = game.player.moveTarget.z - game.player.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.22) {
        game.player.moveTarget = null;
        const pend = game.player.pendingInteract;
        game.player.pendingInteract = null;
        if (pend) triggerInteraction(pend);
      } else {
        vx = dx / d; vz = dz / d;
      }
    }

    const prevNear = getActiveInteract();
    if (Math.hypot(vx, vz) > 0.01) {
      const spd = 3.35;
      const cl = clampPlayerPos(game.player.x + vx * spd * dt, game.player.z + vz * spd * dt);
      game.player.x = cl.x; game.player.z = cl.z;
      game.player.y = getTerrainY(cl.x);
      game.player.moving = true;

      const dotR = vx * rX + vz * rZ;
      if (dotR > 0.05) game.player.facing = -1;
      else if (dotR < -0.05) game.player.facing = 1;

      game.player.walkPhase += dt * 11;
      const stepIdx = Math.floor(game.player.walkPhase / Math.PI);
      if (stepIdx !== game.player.lastStepIdx) {
        game.player.lastStepIdx = stepIdx;
        const onWood = game.player.x < 4.08;
        Audio.playFootstep(onWood);
        if (!onWood) {
          spawnSplashBurst(game.player.x, game.player.y, game.player.z, 3, [0.85, 0.56, 0.36], 0.9);
        }
      }
    } else {
      game.player.moving = false;
    }

    const nowNear = getActiveInteract();
    if (nowNear !== prevNear) updateHUD();
  }

  let prev = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const t = (now % 628318) * 0.001;

    if (keys['KeyA'] || keys['ArrowLeft']) game.rodTilt = -1;
    else if (keys['KeyD'] || keys['ArrowRight']) game.rodTilt = 1;
    else if (!padActive) game.rodTilt *= 0.85;

    if (game.bannerTimer > 0) { game.bannerTimer -= dt; if (game.bannerTimer <= 0) document.getElementById('centerBanner').classList.add('hidden'); }
    if (game.strikeTimer > 0) game.strikeTimer = Math.max(0, game.strikeTimer - dt);
    if (game.shakeTimer > 0) game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    if (game.hookStar.timer > 0) game.hookStar.timer = Math.max(0, game.hookStar.timer - dt);
    if (game.hookWave > 0) game.hookWave = Math.max(0, game.hookWave - dt * 1.25);
    if (game.techWave > 0) game.techWave = Math.max(0, game.techWave - dt * 1.5);
    if (game.lure.splash > 0) game.lure.splash = Math.max(0, game.lure.splash - dt * 1.4);
    if (game.walkRing.timer > 0) game.walkRing.timer = Math.max(0, game.walkRing.timer - dt);
    if (game.vignetteFlash.timer > 0) game.vignetteFlash.timer = Math.max(0, game.vignetteFlash.timer - dt);
    game.extraRings.forEach(r => r.life -= dt * 1.3);
    game.extraRings = game.extraRings.filter(r => r.life > 0);

    updatePlayerMovement(dt);

    // Campfire embers & crackle ambience
    game.emberTimer -= dt;
    if (game.emberTimer <= 0) {
      game.emberTimer = 0.22 + Math.random() * 0.18;
      game.particles.push({
        x: CAMPFIRE_POS.x + (Math.random() - 0.5) * 0.35,
        y: CAMPFIRE_POS.y + 0.35,
        z: CAMPFIRE_POS.z + (Math.random() - 0.5) * 0.35,
        vx: (Math.random() - 0.5) * 0.45, vy: 1.4 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 0.45,
        life: 0.75 + Math.random() * 0.35, maxLife: 1.1, ember: true,
        tint: Math.random() < 0.5 ? [1.0, 0.55, 0.15] : [1.0, 0.9, 0.35]
      });
    }
    game.crackleTimer -= dt;
    if (game.crackleTimer <= 0) {
      game.crackleTimer = 0.35 + Math.random() * 0.45;
      const distFire = Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z);
      Audio.playCampfireCrackle(distFire);
    }

    game.particles.forEach(p => {
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
      if (p.ember) { p.vy *= 0.98; } else { p.vy -= 7.8 * dt; }
      p.life -= dt;
    });
    game.particles = game.particles.filter(p => p.life > 0 && p.y > -0.1);
    game.birds.forEach(b => b.angle += b.speed * dt);

    if (game.state !== 'MODAL') {
      game.jumpTimer -= dt;
      if (game.jumpTimer <= 0) {
        game.jumpTimer = 4.5 + Math.random() * 3.0;
        const cands = game.fishes.filter(f => !f.jumping && f !== game.fight.fish && f.x > -8.4 && f.x < -0.5);
        if (cands.length > 0) {
          const jf = cands[Math.floor(Math.random() * cands.length)];
          jf.jumping = true; jf.jumpT = 0; jf.jumpDur = 1.15; jf.wasAbove = false;
        }
      }
    }

    game.fishes.forEach(f => {
      f.phase += dt * (f.techOk && game.state === 'FISHING' ? 7 : 4);
      if (game.state === 'FIGHTING' && game.fight.fish === f) return;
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
        if (f.jumpT >= 1.0) { f.jumping = false; f.y = f.sp.y; }
        return;
      }
      let attracted = false;
      if (game.state === 'FISHING') {
        const dx = game.lure.x - f.x, dz = game.lure.z - f.z, dist = Math.hypot(dx, dz);
        if (dist < getAttractRadius() && f.techOk) {
          attracted = true; f.dir = dx >= 0 ? 1 : -1;
          f.x += (dx / dist) * f.sp.speed * 1.05 * dt;
          f.z += (dz / dist) * f.sp.speed * 1.05 * dt;
          if (dist < 0.38) {
            game.state = 'BITE'; game.fight.fish = f;
            game.fight.biteTimer = (f.sp.biteMin + Math.random() * (f.sp.biteMax - f.sp.biteMin)) * getBiteMult();
            game.lure.splash = 0.9;
            spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 6);
            flashVignette('#facc15', 0.25);
            showBanner('❗ MORDEU! APERTE FISGAR!', 1.5);
            Audio.playPluck(880, 0.2, 0.08); updateHUD();
          }
        }
      }
      if (!attracted) {
        f.x += f.dir * f.sp.speed * 0.45 * dt;
        if (f.x > 0.1) { f.x = 0.1; f.dir = -1; }
        if (f.x < -9.0) { f.x = -9.0; f.dir = 1; }
      }
    });

    if (game.rodEquipped && game.state === 'IDLE' && game.player.x <= 4.2 && document.getElementById('modalOverlay').classList.contains('hidden')) {
      let ax = 0, az = 0;
      if (keys['KeyW'] || keys['ArrowUp']) az -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) az += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ax -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ax += 1;
      if (padActive) { ax += game.rodTilt; az += game.padY; }
      if (ax !== 0 || az !== 0) {
        const c = clampToRiver(game.aim.x + ax * 3.4 * dt, game.aim.z + az * 3.4 * dt);
        game.aim.x = c.x; game.aim.z = c.z; updateAimReqPower();
      }
    }

    if (game.state === 'CHARGING') {
      game.castPower += game.castDir * 0.85 * dt;
      if (game.castPower >= 1) { game.castPower = 1; game.castDir = -1; }
      if (game.castPower <= 0.05) { game.castPower = 0.05; game.castDir = 1; }
      const pct = Math.round(game.castPower * 100), zone = getCastZone();
      if (zone !== game.lastCastZone) {
        game.lastCastZone = zone;
        if (zone === 'GREEN' || zone === 'RED') Audio.playCastZoneCue(zone);
      }
      const swLeft = Math.max(0, (game.aim.reqPower - game.equippedRod.tol) * 100);
      const swRight = Math.min(100, (game.aim.reqPower + game.equippedRod.tol) * 100);
      const swEl = document.getElementById('castSweetSpot');
      swEl.style.left = `${swLeft}%`; swEl.style.width = `${Math.max(4, swRight - swLeft)}%`;
      document.getElementById('castPct').innerText = `${pct}%`;
      const fill = document.getElementById('castFill'), stTxt = document.getElementById('castStateTxt');
      fill.style.width = `${pct}%`;
      if (zone === 'YELLOW') { fill.className = 'cast-fill bg-amber'; stTxt.innerText = '🟡 MAIS FORÇA'; stTxt.className = 'text-amber'; }
      else if (zone === 'GREEN') { fill.className = 'cast-fill bg-emerald'; stTxt.innerText = '🟢 PERFEITO! SOLTE!'; stTxt.className = 'text-emerald'; }
      else { fill.className = 'cast-fill bg-rose'; stTxt.innerText = '🔴 PASSOU DA FORÇA!'; stTxt.className = 'text-rose'; }
    } else if (game.state === 'CASTING') {
      game.lure.x += game.lure.vx * dt; game.lure.z += game.lure.vz * dt; game.lure.y += game.lure.vy * dt; game.lure.vy -= 9.5 * dt;
      if (game.lure.y <= 0.0) {
        game.lure.y = -0.05; game.lure.vx = 0; game.lure.vy = 0; game.lure.vz = 0; game.lure.splash = 1.0;
        spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 10, [0.75, 0.96, 1.0], 2.1);
        Audio.playSplash(false); game.state = 'FISHING'; updateHUD();
      }
    } else if (game.state === 'FISHING') {
      const targetShoreX = game.player.x - 1.2, targetShoreZ = game.player.z;
      const dx = targetShoreX - game.lure.x, dz = targetShoreZ - game.lure.z, distShore = Math.hypot(dx, dz) || 1;
      if (game.reeling) {
        const pullSpd = 1.85 * getReelMult();
        game.lure.x += (dx / distShore) * pullSpd * dt; game.lure.z += (dz / distShore) * pullSpd * dt; game.lure.y += 0.32 * dt;
        Audio.playReelTick(Math.max(0, 1 - distShore / 10));
      } else { game.lure.y -= 0.35 * dt; }
      game.lure.y += game.lure.vy * dt; game.lure.vy *= 0.9;
      game.lure.y = Math.max(-1.25, Math.min(0.02, game.lure.y));
      if (distShore < 0.28) { game.state = 'IDLE'; game.reeling = false; Audio.playUiBlip(480); updateHUD(); }
    } else if (game.state === 'BITE') {
      game.fight.biteTimer -= dt;
      if (game.fight.biteTimer <= 0) {
        Audio.playErrorBeep();
        showBanner('💨 O peixe escapou...', 1.1);
        game.fight.fish.x -= game.fight.fish.dir * 1.2;
        game.state = 'FISHING'; updateHUD();
      }
    } else if (game.state === 'FIGHTING') {
      const f = game.fight.fish;
      const tier = TIER_CFG[f.sp.tier] || TIER_CFG.MEDIUM;
      const reelMult = getReelMult(), tensMult = getTensionMult();

      if (game.fight.graceTimer > 0) game.fight.graceTimer = Math.max(0, game.fight.graceTimer - dt);

      game.fight.dirTimer -= dt;
      if (game.fight.dirTimer <= 0) {
        const r = Math.random();
        game.fight.fishDir = r < tier.calmChance ? 0 : (r < tier.calmChance + (1 - tier.calmChance) * 0.5 ? -1 : 1);
        game.fight.dirTimer = 2.6 + Math.random() * 1.9;
        if (game.fight.fishDir !== 0) {
          game.fight.graceTimer = getGraceDur();
          spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 6);
          Audio.playSplash(false);
        }
      }

      if (f.sp.canFightJump && !game.fight.isJumping) {
        game.fight.jumpTimer -= dt;
        if (game.fight.jumpTimer <= 0) {
          game.fight.isJumping = true;
          game.fight.airT = 0;
          game.fight.airDur = 0.95;
          game.fight.jumpTimer = 2.6 + Math.random() * 2.4;
          game.shakeTimer = 0.14; game.shakePower = 0.09;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: [0.85, 0.98, 1.0] });
          spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 10, [0.85, 0.98, 1.0], 2.8);
          Audio.playJumpExitSound();
          showBanner('🌊 O PEIXE SALTOU!', 1.0);
        }
      }

      const hint = document.getElementById('fishDirHint'), rIconEl = document.getElementById('reelIcon'), rLblEl = document.getElementById('reelLabel');
      const okTilt = game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === game.fight.fishDir && Math.abs(game.rodTilt) > 0.3;
      const isRelieving = okTilt && !game.reeling;
      let isStraining = false;

      if (game.fight.fishDir === 0) {
        game.fight.lastOkTilt = false;
        hint.innerText = '🟢 SOMENTE PUXE! SEGURE RECOLHER!'; hint.className = 'fish-dir-calm';
        reelBtn.className = 'reel-btn reel-btn-pull'; rIconEl.innerText = '🟢'; rLblEl.innerText = 'PUXAR!';
        if (game.reeling) {
          game.fight.dist -= tier.reelRate * reelMult * dt;
          game.fight.tension += 6 * tensMult * dt;
          Audio.playReelTick(Math.max(0, 1 - game.fight.dist / 25));
        } else { game.fight.tension -= 24 * dt; }
      } else {
        reelBtn.className = 'reel-btn reel-btn-wait'; rIconEl.innerText = '✋'; rLblEl.innerText = 'SOLTE!';
        const arr = game.fight.fishDir < 0 ? '⬅️ ESQ' : 'DIR ➡️';
        if (isRelieving) {
          if (!game.fight.lastOkTilt) {
            Audio.playCounterSuccess();
            flashVignette('#22d3ee', 0.2);
          }
          game.fight.lastOkTilt = true;
          hint.innerText = `✓ Aliviando (${arr})!`; hint.className = 'fish-dir-hint';
          game.fight.tension -= 28 * dt;
        } else {
          game.fight.lastOkTilt = false;
          if (game.fight.graceTimer > 0) {
            hint.innerText = `⏳ REAGINDO (${arr})...`; hint.className = 'fish-dir-hint';
            Audio.playDragClick(game.fight.tension);
          } else {
            isStraining = true;
            hint.innerText = `⚠️ SOLTE E INCLINE ${arr}!`; hint.className = 'fish-dir-warn';
            const pen = game.reeling ? tier.penReel : tier.penIdle;
            game.fight.tension += pen * tensMult * dt;
            game.fight.dist += 0.45 * dt;
            Audio.playDragClick(game.fight.tension);
            if (game.reeling) Audio.playTensionWarn();
          }
        }
        game.fight.sideOffset = Math.max(-1.1, Math.min(1.1, game.fight.sideOffset + game.fight.fishDir * 0.50 * dt));
        game.fight.wakeTimer -= dt;
        if (game.fight.wakeTimer <= 0) {
          game.fight.wakeTimer = 0.14;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.55, tint: [0.95, 1.0, 1.0] });
          game.particles.push({
            x: game.lure.x, y: 0.08, z: game.lure.z,
            vx: -game.fight.fishDir * (1.2 + Math.random() * 0.8), vy: 1.5 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.8,
            life: 0.38, maxLife: 0.4, tint: [0.9, 0.98, 1.0]
          });
        }
      }

      if (game.fight.tension > 75) Audio.playTensionWarn();
      Audio.updateLineTensionAudio(true, game.fight.tension, isStraining || game.fight.tension > 75, isRelieving);

      game.fight.tension = Math.max(0, Math.min(100, game.fight.tension));
      game.fight.dist = Math.max(0, Math.min(34, game.fight.dist));
      const wd = game.fight.dist * 0.35;
      const lureOriginX = game.player.x - 1.2;
      game.lure.x = lureOriginX + game.fight.dirX * wd + (-game.fight.dirZ) * game.fight.sideOffset;
      game.lure.z = game.player.z + game.fight.dirZ * wd + (game.fight.dirX) * game.fight.sideOffset;

      if (game.fight.isJumping) {
        game.fight.airT += dt / game.fight.airDur;
        if (game.fight.airT >= 1.0) {
          game.fight.isJumping = false;
          game.lure.y = -0.15;
          f.y = f.sp.y;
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
        f.y = f.sp.y;
      }

      f.x = game.lure.x; f.z = game.lure.z; f.dir = game.fight.fishDir || -1;

      document.getElementById('hudDistance').innerText = `${game.fight.dist.toFixed(1)}m`;
      const tf = document.getElementById('tensionFill');
      tf.style.width = `${game.fight.tension}%`;
      tf.className = game.fight.tension > 75 ? 'meter-fill bg-rose' : (game.fight.tension > 45 ? 'meter-fill bg-amber' : 'meter-fill bg-emerald');

      if (game.fight.dist <= 0.4) {
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        game.state = 'SHOWCASE'; game.reeling = false; game.showcase = { sp: f.sp, timer: 1.9 };
        flashVignette('#fbbf24', 0.4);
        spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 14, [1.0, 0.95, 0.65], 2.8);
        Audio.playVictoryFanfare();
        game.bucket.push(f.sp);
        game.fishes = game.fishes.filter(x => x !== f);
        setTimeout(() => { if (game.fishes.length < 10) spawnFishes(); }, 400);
        showBanner(`🏆 CAPTUROU: ${f.sp.name.toUpperCase()}!`, 1.9);
        updateHUD();
      } else if (game.fight.tension >= 100) {
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        game.shakeTimer = 0.25; game.shakePower = 0.16;
        flashVignette('#f43f5e', 0.45);
        Audio.playPluck(110, 0.35, 0.09); showBanner('💔 LINHA ARREBENTOU!', 1.5);
        game.state = 'IDLE'; game.reeling = false; game.camRestoreTimer = 1.2; updateHUD();
      }
    } else if (game.state === 'SHOWCASE') {
      Audio.updateLineTensionAudio(false, 0, false, false);
      game.showcase.timer -= dt;
      if (game.showcase.timer <= 0) {
        const sp = game.showcase.sp; game.state = 'MODAL'; updateHUD();
        const estVal = Math.round(sp.val * getValueMult());
        showSimpleModal(`🐟 ${sp.name}!`, sp.type,
          `Guardado no balde do píer (<b>${game.bucket.length}/${getBucketMax()}</b>)!<br>Valor na Base/Robô: <b>🪙 ${estVal}</b>.`,
          [{ label: 'Continuar', primary: true, fn: () => { closeModal(); game.state = 'IDLE'; game.camRestoreTimer = 1.2; updateHUD(); } }]
        );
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

    // Dynamic Camera Zoom / Exploration Tracking
    if (!dragging) {
      const k = 1 - Math.exp(-3.4 * dt);
      if (game.state === 'FIGHTING') {
        const sep = Math.hypot(game.player.x - game.lure.x, game.player.z - game.lure.z);
        const dtX = (game.player.x + game.lure.x) * 0.5, dtZ = (game.player.z + game.lure.z) * 0.5;
        const desiredDist = Math.max(4.6, Math.min(8.4, 3.6 + sep * 0.78));
        camTarget[0] += (dtX - camTarget[0]) * k;
        camTarget[1] += ((game.player.y + 0.18) - camTarget[1]) * k;
        camTarget[2] += (dtZ - camTarget[2]) * k;
        camDist += (desiredDist - camDist) * k;
        camPitch += (0.26 - camPitch) * k;
      } else if (game.state === 'SHOWCASE') {
        camTarget[0] += ((game.player.x - 0.35) - camTarget[0]) * k;
        camTarget[1] += ((game.player.y + 0.68) - camTarget[1]) * k;
        camTarget[2] += ((game.player.z + 0.05) - camTarget[2]) * k;
        camDist += (4.3 - camDist) * k;
        camPitch += (0.21 - camPitch) * k;
      } else if (!game.rodEquipped) {
        camTarget[0] += (game.player.x - camTarget[0]) * k;
        camTarget[1] += ((game.player.y + 0.85) - camTarget[1]) * k;
        camTarget[2] += (game.player.z - camTarget[2]) * k;
        const tgtD = Math.max(7.2, Math.min(10.5, camDist));
        camDist += (tgtD - camDist) * k * 0.3;
      } else if (game.camRestoreTimer > 0 && game.savedCam) {
        game.camRestoreTimer = Math.max(0, game.camRestoreTimer - dt);
        camTarget[0] += (game.savedCam.target[0] - camTarget[0]) * k;
        camTarget[1] += (game.savedCam.target[1] - camTarget[1]) * k;
        camTarget[2] += (game.savedCam.target[2] - camTarget[2]) * k;
        camDist += (game.savedCam.dist - camDist) * k;
        camPitch += (game.savedCam.pitch - camPitch) * k;
        camYaw += (game.savedCam.yaw - camYaw) * k;
      }
    }

    if (game.isNight) {
      gl.clearColor(0.05,0.09,0.18,1); gl.uniform3f(loc.uFogColor,0.05,0.09,0.18);
      gl.uniform3f(loc.uSunDir,-0.4,0.8,0.3); gl.uniform3f(loc.uSunColor,0.28,0.38,0.58);
      gl.uniform3f(loc.uAmbientColor,0.14,0.18,0.28); gl.uniform3f(loc.uLanternColor,1.0,0.65,0.2);
    } else {
      gl.clearColor(0.84,0.50,0.28,1); gl.uniform3f(loc.uFogColor,0.84,0.50,0.28);
      gl.uniform3f(loc.uSunDir,0.6,0.75,0.4); gl.uniform3f(loc.uSunColor,0.95,0.82,0.64);
      gl.uniform3f(loc.uAmbientColor,0.42,0.34,0.32); gl.uniform3f(loc.uLanternColor,0.15,0.08,0.0);
    }
    gl.uniform3f(loc.uLanternPos, 0.65, 1.45, -0.9);
    const flicker = 0.86 + 0.14 * (Math.sin(t * 13) * 0.6 + Math.sin(t * 29) * 0.4);
    const fireInt = (game.isNight ? 1.15 : 0.62) * flicker;
    gl.uniform3f(loc.uCampfirePos, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.45, CAMPFIRE_POS.z);
    gl.uniform3f(loc.uCampfireColor, 1.0 * fireInt, 0.52 * fireInt, 0.16 * fireInt);

    gl.uniform1f(loc.uFogStart, 13.0); gl.uniform1f(loc.uFogEnd, 36.0);
    gl.uniform1f(loc.uPs1Snap, game.ps1Filter ? 1 : 0); gl.uniform1f(loc.uDither, game.ps1Filter ? 1 : 0);
    gl.uniform1f(loc.uTime, t);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

    let sx = 0, sy = 0;
    if (game.shakeTimer > 0) { sx = (Math.random() - 0.5) * game.shakePower; sy = (Math.random() - 0.5) * game.shakePower; }
    else if (game.state === 'FIGHTING' && game.fight.tension > 78) { sx = (Math.random() - 0.5) * 0.04; sy = (Math.random() - 0.5) * 0.04; }
    const ex = camTarget[0] + Math.sin(camYaw) * Math.cos(camPitch) * camDist + sx;
    const ey = camTarget[1] + Math.sin(camPitch) * camDist + sy;
    const ez = camTarget[2] + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    gl.uniformMatrix4fv(loc.uView, false, M.look([ex, ey, ez], [camTarget[0] + sx, camTarget[1] + sy, camTarget[2]], [0, 1, 0]));
    gl.uniformMatrix4fv(loc.uProj, false, M.persp(50, canvas.width / canvas.height, 0.2, 65.0));

    const id = M.id();
    drawMesh(meshes.canyon, tex.sand, id);
    drawMesh(meshes.ground, tex.ground, id);
    drawMesh(meshes.runes, tex.runes, id);
    drawMesh(meshes.pier, tex.wood, id);
    drawMesh(meshes.bucket, tex.bucket, id);
    drawMesh(meshes.rust, tex.rust, id);
    drawMesh(meshes.lantern, tex.lantern, id);
    drawMesh(meshes.cacti, tex.cactus, id);
    drawMesh(meshes.trunks, tex.wood, id);
    drawMesh(meshes.leaves, tex.pine, id);
    drawMesh(meshes.tent, tex.tent, id);
    drawMesh(meshes.tentInterior, tex.tentDark, id);
    drawMesh(meshes.tentPoles, tex.wood, id);
    drawMesh(meshes.campfireStone, tex.stone, id);
    drawMesh(meshes.campfireLogs, tex.wood, id);
    drawMesh(meshes.waterfall, tex.waterfall, id, 1, 0, 0, [0, -t * 1.4]);

    // Campfire billboarded animated flame
    const fireYaw = Math.atan2(ex - CAMPFIRE_POS.x, ez - CAMPFIRE_POS.z);
    const flameTex = (Math.floor(t * 8) % 2 === 0) ? tex.flame0 : tex.flame1;
    const fSc = 0.92 + Math.sin(t * 16) * 0.08;
    drawMesh(meshes.flameQuad, flameTex, M.mul(M.tr(CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.16, CAMPFIRE_POS.z), M.mul(M.ry(fireYaw), M.sc(fSc, fSc, 1))), 1, 1);

    // Wild ARMs 2 Golem/Robot Shopkeeper with gentle breathing/head sway
    const roboYaw = Math.atan2(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z) * 0.45 - 0.85;
    const roboBob = Math.sin(t * 2.6) * 0.025;
    const roboMat = M.mul(M.tr(ROBOT_POS.x, ROBOT_POS.y + roboBob, ROBOT_POS.z), M.ry(roboYaw));
    drawMesh(meshes.robotBody, tex.robotArmor, roboMat);
    drawMesh(meshes.robotGlow, tex.robotCore, roboMat);
    drawMesh(meshes.robotScarf, tex.robotScarf, roboMat);

    // Floating upgrade prompt icon above the robot
    const iconY = ROBOT_POS.y + 2.08 + Math.sin(t * 3.4) * 0.07;
    const iconYaw = Math.atan2(ex - ROBOT_POS.x, ez - ROBOT_POS.z);
    drawMesh(meshes.shopIcon, tex.shopIcon, M.mul(M.tr(ROBOT_POS.x, iconY, ROBOT_POS.z), M.ry(iconYaw)), 1, 1);

    for (let i = 0; i < game.bucket.length && i < 6; i++) {
      const bm = M.mul(M.tr(2.23 + (i % 3) * 0.11, 0.96, 0.5 + Math.floor(i / 3) * 0.1), M.mul(M.ry(0.6 * i), M.sc(0.32, 0.4, 1)));
      drawMesh(meshes.fishQuad, game.bucket[i].tex, bm, 1, 1);
    }

    const hPos = [game.player.x, game.player.y, game.player.z], billA = Math.atan2(ex - hPos[0], ez - hPos[2]);
    let heroTex = (Math.floor(t * 2.5) % 2 === 0) ? tex.heroIdle0 : tex.heroIdle1;
    let handOffset = -0.36, handHeight = 0.94;
    if (!game.rodEquipped && game.player.moving) {
      heroTex = (Math.floor(game.player.walkPhase / Math.PI) % 2 === 0) ? tex.heroWalk0 : tex.heroWalk1;
    } else if (game.strikeTimer > 0 || (game.state === 'SHOWCASE' && game.showcase.sp && !game.showcase.sp.big)) {
      heroTex = tex.heroStrike; handOffset = -0.45; handHeight = 1.08;
    } else if (game.state === 'CHARGING') {
      heroTex = tex.heroCharge; handOffset = 0.22; handHeight = 1.18;
    } else if (game.state === 'FIGHTING') {
      heroTex = tex.heroPull; handOffset = -0.28; handHeight = 0.90;
    } else if (game.state === 'SHOWCASE') {
      heroTex = tex.heroIdle0; handOffset = -0.30; handHeight = 0.88;
    }
    const heroScaleX = game.rodEquipped ? 1 : game.player.facing;
    drawMesh(meshes.hero, heroTex, M.mul(M.tr(hPos[0], hPos[1], hPos[2]), M.mul(M.ry(billA), M.sc(heroScaleX, 1, 1))), 1, 1);

    if (!game.isNight) {
      game.birds.forEach(b => {
        const bx = -2.2 + Math.cos(b.angle) * b.r, bz = -5.5 + Math.sin(b.angle) * b.r;
        const flap = 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + b.angle));
        drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(bx, b.y, bz), M.mul(M.ry(Math.atan2(ex - bx, ez - bz)), M.sc(1, flap, 1))), 1, 1);
      });
    } else {
      game.fireflies.forEach(ff => {
        const fx = ff.x + Math.sin(t * 1.4 + ff.ph) * 0.4, fy = ff.y + Math.cos(t * 2.1 + ff.ph) * 0.2, fz = ff.z + Math.cos(t * 1.2 + ff.ph) * 0.4;
        const pulse = 0.65 + 0.35 * Math.sin(t * 5 + ff.ph);
        drawMesh(meshes.particle, tex.firefly, M.mul(M.tr(fx, fy, fz), M.mul(M.ry(Math.atan2(ex - fx, ez - fz)), M.sc(pulse, pulse, 1))), 1, 1);
      });
    }

    game.fishes.forEach(f => {
      if (f.y > 0.0) {
        const pitch = Math.cos(f.jumpT * Math.PI) * 0.75;
        const jMat = M.mul(M.tr(f.x, f.y, f.z), M.mul(M.ry(f.dir > 0 ? 0 : Math.PI), M.mul(M.rz(pitch), M.sc(f.sp.scale[0], f.sp.scale[1], 1))));
        drawMesh(meshes.fishCenter, f.sp.caughtTex, jMat, 1.0, 1, 0, [0, 0], f.sp.tint);
      } else {
        const wob = Math.sin(f.phase) * 0.08;
        const fm = M.mul(M.tr(f.x, f.y, f.z + wob), M.mul(M.ry(f.dir > 0 ? 0 : Math.PI), M.mul(M.rx(-Math.PI / 2), M.sc(f.sp.scale[0], f.sp.scale[1], 1))));
        drawMesh(meshes.fishQuad, f.sp.tex, fm, 0.9, 1);
      }
    });

    if (game.rodEquipped) {
      const hx = hPos[0] + Math.cos(billA) * handOffset, hy = hPos[1] + handHeight, hz = hPos[2] - Math.sin(billA) * handOffset;
      const aimAngle = Math.atan2(game.aim.z - hPos[2], game.aim.x - hPos[0]);
      let tipX = (hPos[0] - 1.6) + game.rodTilt * 0.55;
      let tipY = hPos[1] + 1.56 - (game.state === 'FIGHTING' ? game.fight.tension * 0.008 : 0);
      let tipZ = hPos[2] + Math.sin(aimAngle) * 0.55;
      let rodBend = 0.22;
      if (game.state === 'CHARGING') { tipX = hPos[0] + 0.95 + game.castPower * 0.6; tipY = hPos[1] + 1.96 + game.castPower * 0.4; tipZ = hPos[2] - Math.sin(aimAngle) * 0.4; rodBend = 0.35; }
      else if (game.state === 'SHOWCASE' && game.showcase.sp && !game.showcase.sp.big) {
        tipX = hPos[0] - 1.0; tipY = hPos[1] + 2.01; tipZ = hPos[2] + 0.07; rodBend = 0.38;
        game.lure.x = tipX; game.lure.y = tipY - 0.58; game.lure.z = tipZ;
      } else if (game.strikeTimer > 0) { tipX = hPos[0] - 1.95; tipY = hPos[1] + 1.91; tipZ = game.lure.z * 0.15; rodBend = 0.45; }
      else if (game.state === 'FIGHTING' || game.state === 'FISHING') { tipZ = game.lure.z * 0.18; rodBend = game.state === 'FIGHTING' ? (0.3 + (game.fight.tension / 100) * 0.55) : 0.22; }

      let lineVib = 0, lineTint = [1, 1, 1];
      if (game.state === 'FIGHTING') {
        const tens = game.fight.tension;
        lineVib = (tens / 100) * 0.045;
        if (tens > 75) lineTint = (Math.floor(t * 14) % 2 === 0) ? [1.0, 0.25, 0.25] : [1.0, 0.78, 0.25];
        else if (tens > 45) lineTint = [1.0, 0.85, 0.35];
        else if (game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === game.fight.fishDir && !game.reeling) lineTint = [0.25, 1.0, 0.95];
      }
      drawRodLine(hx, hy, hz, tipX, tipY, tipZ, rodBend, game.state === 'FIGHTING' || game.state === 'SHOWCASE', game.equippedRod.tint, lineVib, lineTint);
    }

    if (game.state === 'SHOWCASE' && game.showcase.sp) {
      const sp = game.showcase.sp;
      if (!sp.big) {
        const sm = M.mul(M.tr(game.lure.x, game.lure.y - 0.22, game.lure.z), M.mul(M.ry(billA), M.mul(M.rz(Math.PI / 2 + Math.sin(t * 16) * 0.16), M.sc(sp.scale[0] * 1.15, sp.scale[1] * 1.15, 1))));
        drawMesh(meshes.fishCenter, sp.caughtTex, sm, 1.0, 1, 0, [0, 0], sp.tint);
      } else {
        const fx = hPos[0] + Math.sin(billA) * 0.24, fy = hPos[1] + 0.84, fz = hPos[2] + Math.cos(billA) * 0.24;
        const bm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(Math.sin(t * 10) * 0.08), M.sc(sp.scale[0] * 0.95, sp.scale[1] * 0.95, 1))));
        drawMesh(meshes.fishCenter, sp.caughtTex, bm, 1.0, 1, 0, [0, 0], sp.tint);
      }
    }

    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && game.state !== 'SHOWCASE' && !(game.state === 'FIGHTING' && game.fight.isJumping)) {
      const bobY = game.state === 'BITE' ? -0.14 + Math.sin(t * 26) * 0.08 : game.lure.y;
      drawMesh(meshes.bobber, tex.lantern, M.tr(game.lure.x, bobY, game.lure.z));
    }
    if (game.state === 'BITE') {
      const ax = game.lure.x, ay = 0.35 + Math.abs(Math.sin(t * 14)) * 0.22, az = game.lure.z;
      drawMesh(meshes.alert, tex.alert, M.mul(M.tr(ax, ay, az), M.ry(Math.atan2(ex - ax, ez - az))), 1, 1);
    }
    if (game.hookStar.timer > 0) {
      const hs = 0.7 + (0.55 - game.hookStar.timer) * 2.4;
      drawMesh(meshes.impact, tex.impactStar, M.mul(M.tr(game.hookStar.x, game.hookStar.y, game.hookStar.z), M.mul(M.ry(Math.atan2(ex - game.hookStar.x, ez - game.hookStar.z)), M.mul(M.rz(t * 6), M.sc(hs, hs, 1)))), 1, 1);
    }
    if (game.state === 'FIGHTING') {
      const ax = game.lure.x, ay = Math.max(0.58, game.lure.y + 0.55) + Math.sin(t * 9) * 0.06, az = game.lure.z, pulse = 0.95 + Math.sin(t * 12) * 0.16;
      if (game.fight.fishDir !== 0) {
        const okTilt = Math.sign(game.rodTilt) === game.fight.fishDir && Math.abs(game.rodTilt) > 0.3 && !game.reeling;
        drawMesh(meshes.dirArrow, tex.dirArrow, M.mul(M.tr(ax, ay, az), M.mul(M.ry(Math.atan2(ex - ax, ez - az)), M.sc(game.fight.fishDir * pulse, pulse, 1))), 1, 1, 0, [0, 0], okTilt ? [0.2, 1.0, 0.92] : [1.0, 0.52, 0.12]);
      } else {
        drawMesh(meshes.dirArrow, tex.reelCue, M.mul(M.tr(ax, ay, az), M.mul(M.ry(Math.atan2(ex - ax, ez - az)), M.sc(pulse * 1.1, pulse * 1.1, 1))), 1, 1, 0, [0, 0], [0.22, 1.0, 0.45]);
      }
    }

    game.particles.forEach(p => {
      const sc = Math.max(0.2, p.life / p.maxLife);
      drawMesh(meshes.particle, tex.particle, M.mul(M.tr(p.x, p.y, p.z), M.mul(M.ry(Math.atan2(ex - p.x, ez - p.z)), M.sc(sc, sc, 1))), 1, 1, 0, [0, 0], p.tint || [1, 1, 1]);
    });

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    drawMesh(meshes.water, tex.water, id, game.isNight ? 0.62 : 0.68, 0, 0.05);

    if (game.rodEquipped && game.player.x <= 4.2 && (game.state === 'IDLE' || game.state === 'CHARGING')) {
      let tint = [1.0, 0.85, 0.15], ringScale = 0.92 + Math.sin(t * 5) * 0.06;
      if (game.state === 'CHARGING') {
        const z = getCastZone();
        if (z === 'GREEN') { tint = [0.15, 0.98, 0.38]; ringScale = 1.08 + Math.sin(t * 10) * 0.08; }
        else if (z === 'RED') { tint = [1.0, 0.22, 0.22]; ringScale = 0.85; }
      }
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.aim.x, 0.08, game.aim.z), M.mul(M.rx(-Math.PI / 2), M.sc(ringScale, ringScale, 1))), 0.95, 0, 0, [0, 0], tint);
    }

    if (game.walkRing.timer > 0) {
      const ws = 0.6 + (0.65 - game.walkRing.timer) * 0.8;
      drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(game.walkRing.x, game.walkRing.y, game.walkRing.z), M.mul(M.rx(-Math.PI / 2), M.sc(ws, ws, 1))), game.walkRing.timer * 1.4, 0);
    }

    const foamSc = 1.0 + Math.sin(t * 6) * 0.12;
    drawMesh(meshes.foam, tex.foam, M.mul(M.tr(-2.2, 0.08, -9.15), M.mul(M.rx(-Math.PI / 2), M.sc(foamSc, foamSc, 1))), 0.85, 0);
    if (game.lure.splash > 0) {
      const sr = 0.5 + (1 - game.lure.splash) * 1.4;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(game.lure.x, 0.08, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(sr, sr, 1))), game.lure.splash, 0, 0, [0, 0], [0.78, 0.96, 1.0]);
    }
    if (game.hookWave > 0) {
      const hr = 0.6 + (1 - game.hookWave) * 2.5;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(game.lure.x, 0.11, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(hr, hr, 1))), game.hookWave, 0, 0, [0, 0], [1.0, 0.88, 0.38]);
    }
    if (game.techWave > 0) {
      const tr = 0.4 + (1 - game.techWave) * 2.2;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(game.lure.x, 0.10, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(tr, tr, 1))), game.techWave * 0.8, 0, 0, [0, 0], [0.35, 0.98, 0.95]);
    }
    game.extraRings.forEach(r => {
      const rr = 0.4 + (1 - r.life) * 1.6;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(r.x, 0.08, r.z), M.mul(M.rx(-Math.PI / 2), M.sc(rr, rr, 1))), r.life * 0.85, 0, 0, [0, 0], r.tint || [1, 1, 1]);
    });
    gl.depthMask(true); gl.disable(gl.BLEND);

    requestAnimationFrame(loop);
  }

  spawnFishes();
  updateHUD();
  requestAnimationFrame(loop);
})();
