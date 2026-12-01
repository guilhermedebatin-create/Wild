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

  const SPECIES = [
    { id:'trout', name:'Truta Arco-Íris', type:'REAL', val:45, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.95,0.68,0.75], big:false, biteMin:0.85, biteMax:1.30, scale:[0.75,0.65], y:-0.35, speed:0.8, power:1.0, reqTech:null, time:'BOTH' },
    { id:'bass', name:'Black Bass do Cânion', type:'REAL', val:70, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.48,0.88,0.45], big:false, biteMin:1.05, biteMax:1.55, scale:[0.95,0.9], y:-0.55, speed:0.9, power:1.25, reqTech:null, time:'DAY' },
    { id:'catfish', name:'Bagre de Canal', type:'REAL', val:95, tex:tex.fishCatfish, caughtTex:tex.caughtCatfish, tint:[0.78,0.62,0.46], big:true, biteMin:1.65, biteMax:2.55, scale:[1.25,1.1], y:-0.95, speed:0.55, power:1.35, reqTech:'QUEDA_FUNDO', time:'BOTH' },
    { id:'sand_trout', name:'Truta de Arenito', type:'IMAGINÁRIO', val:190, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[1.0,0.65,0.3], big:false, biteMin:1.35, biteMax:2.05, scale:[1.1,1.0], y:-0.5, speed:1.1, power:1.55, reqTech:'TWITCHING', time:'DAY' },
    { id:'rune_eel', name:'Enguia-Runa', type:'IMAGINÁRIO', val:280, tex:tex.fishEel, caughtTex:tex.caughtEel, tint:[0.22,0.98,0.92], big:true, biteMin:1.85, biteMax:2.85, scale:[1.45,0.85], y:-0.75, speed:1.25, power:1.7, reqTech:'PULO_DUPLO', time:'NIGHT' },
    { id:'leviathan', name:'Lúcio Guardião de Meria', type:'LENDÁRIO', val:520, tex:tex.fishGiant, caughtTex:tex.caughtGiant, tint:[1.0,0.86,0.28], big:true, biteMin:2.05, biteMax:3.10, scale:[1.75,1.5], y:-0.85, speed:1.35, power:2.0, reqTech:'PULO_DUPLO', time:'BOTH' }
  ];

  const game = {
    isNight: false, ps1Filter: true, coins: 0, bucket: [], bucketMax: 5,
    state: 'IDLE',
    castPower: 0, castDir: 1,
    aim: { x: -2.4, z: 0.2, reqPower: 0.45, tol: 0.14 },
    lure: { x: 0.4, y: 1.5, z: 0.05, vx: 0, vy: 0, vz: 0, splash: 0 },
    rodTilt: 0, padY: 0, reeling: false, swipeHist: [],
    fishes: [],
    birds: [
      { angle: 0, r: 4.5, y: 4.4, speed: 0.42 },
      { angle: 2.1, r: 5.5, y: 5.0, speed: 0.35 },
      { angle: 4.2, r: 3.8, y: 4.7, speed: 0.48 }
    ],
    fight: { fish: null, dist: 10, tension: 20, fishDir: 0, dirTimer: 0, biteTimer: 0, wakeTimer: 0, dirX: -1, dirZ: 0, sideOffset: 0 },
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
    fireflies: Array.from({ length: 10 }, (_, i) => ({
      x: -3.5 + (i % 5) * 1.4, y: 0.4 + (i % 3) * 0.45, z: -3.0 + Math.floor(i / 5) * 2.5, ph: i * 1.3
    }))
  };

  let camYaw = 0.36, camPitch = 0.34, camDist = 9.0, camTarget = [0.2, 0.8, -1.0], camPreset = 0;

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
    for (let i = 0; i < 6; i++) {
      const sp = pool[Math.floor(Math.random() * pool.length)];
      game.fishes.push({
        sp, x: -4.8 + Math.random() * 4.4, y: sp.y, z: -2.4 + Math.random() * 4.8,
        dir: Math.random() < 0.5 ? 1 : -1, techOk: sp.reqTech === null, phase: Math.random() * 6
      });
    }
  }

  function showBanner(txt, sec = 1.5) {
    const b = document.getElementById('centerBanner');
    b.innerText = txt; b.classList.remove('hidden');
    game.bannerTimer = sec;
  }

  const reelBtn = document.getElementById('reelBtn');
  function updateHUD() {
    document.getElementById('hudCoins').innerText = game.coins;
    document.getElementById('hudBucket').innerText = `${game.bucket.length}/${game.bucketMax}`;
    document.getElementById('timeBadge').innerText = game.isNight ? '🌙 Noite' : '☀️ Dia';

    const fbox = document.getElementById('hudFightBox');
    const cwrap = document.getElementById('castBarWrap');
    const rIcon = document.getElementById('reelIcon');
    const rLbl = document.getElementById('reelLabel');

    cwrap.classList.toggle('hidden', game.state !== 'CHARGING');
    fbox.classList.toggle('hidden', game.state !== 'FIGHTING');

    if (game.state !== 'FIGHTING') reelBtn.className = 'reel-btn';

    if (game.state === 'IDLE') { rIcon.innerText = '🎯'; rLbl.innerText = 'ARREMESSAR'; }
    else if (game.state === 'CHARGING') { rIcon.innerText = '⚡'; rLbl.innerText = 'SOLTE!'; }
    else if (game.state === 'CASTING') { rIcon.innerText = '⏳'; rLbl.innerText = 'VOANDO'; }
    else if (game.state === 'FISHING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (game.state === 'BITE') { rIcon.innerText = '❗'; rLbl.innerText = 'FISGAR!'; }
    else if (game.state === 'FIGHTING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (game.state === 'SHOWCASE') { rIcon.innerText = '🏆'; rLbl.innerText = 'CAPTURADO!'; }
  }

  const PIER_ORIGIN = { x: 0.85, z: 0.05 };
  const MAX_CAST_DIST = 7.2;

  function updateAimReqPower() {
    const d = Math.hypot(game.aim.x - PIER_ORIGIN.x, game.aim.z - PIER_ORIGIN.z);
    game.aim.reqPower = Math.max(0.16, Math.min(0.86, d / MAX_CAST_DIST));
  }
  updateAimReqPower();

  function getCastZone() {
    const diff = game.castPower - game.aim.reqPower;
    if (diff < -game.aim.tol) return 'YELLOW';
    if (diff <= game.aim.tol) return 'GREEN';
    return 'RED';
  }

  function clampToRiver(x, z) {
    return { x: Math.max(-5.6, Math.min(0.1, x)), z: Math.max(-5.2, Math.min(4.2, z)) };
  }

  function raycastWater(clientX, clientY) {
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
    const tanHalf = Math.tan((48 * Math.PI / 180) / 2);
    const asp = canvas.width / canvas.height;
    const dx = fx + rx * (ndcX * asp * tanHalf) + ux * (ndcY * tanHalf);
    const dy = fy + ry * (ndcX * asp * tanHalf) + uy * (ndcY * tanHalf);
    const dz = fz + rz * (ndcX * asp * tanHalf) + uz * (ndcY * tanHalf);
    if (dy >= -0.04) return null;
    const tHit = -ey / dy;
    if (tHit <= 0 || tHit > 32) return null;
    const hx = ex + tHit * dx, hz = ez + tHit * dz;
    if (hx > 0.35 || hx < -6.2 || hz < -5.8 || hz > 4.6) return null;
    return clampToRiver(hx, hz);
  }

  function showSimpleModal(t, b, html, btns) {
    document.getElementById('modalTitle').innerText = t;
    document.getElementById('modalBadge').innerText = b;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalList').innerHTML = '';
    const act = document.getElementById('modalActions'); act.innerHTML = '';
    btns.forEach(bt => {
      const el = document.createElement('button');
      el.className = bt.primary ? 'btn-primary' : 'btn-tool';
      el.innerText = bt.label; el.onclick = bt.fn; act.appendChild(el);
    });
    document.getElementById('modalOverlay').classList.remove('hidden');
  }
  function closeModal() { document.getElementById('modalOverlay').classList.add('hidden'); }

  function goToBase() {
    let sum = 0; game.bucket.forEach(f => sum += f.val);
    const cnt = game.bucket.length; game.coins += sum; game.bucket = [];
    game.isNight = !game.isNight; game.state = 'IDLE'; game.reeling = false;
    spawnFishes(); updateHUD();
    showSimpleModal('🏕️ Rancho do Cânion', game.isNight ? '🌙 NOITE' : '☀️ DIA',
      (cnt > 0 ? `Vendeu <b>${cnt} peixe(s)</b> por <b>🪙 ${sum}</b>!<br><br>` : '') +
      `O tempo virou para <b>${game.isNight ? '🌙 NOITE (Enguia-Runa ativa!)' : '☀️ DIA'}</b>.`,
      [{ label: 'Pescar', primary: true, fn: closeModal }]
    );
  }

  function pressAction() {
    Audio.initAudio(() => game.isNight);
    if (game.state === 'IDLE') {
      if (game.bucket.length >= game.bucketMax) {
        showSimpleModal('🪣 Balde Cheio!', 'AVISO', 'Seu balde atingiu 5/5 peixes. Volte à <b>Base</b> para vender e girar o ciclo Dia/Noite!', [
          { label: 'Fechar', fn: closeModal },
          { label: '🏕️ Ir p/ Base', primary: true, fn: () => { closeModal(); goToBase(); } }
        ]);
        return;
      }
      updateAimReqPower();
      game.state = 'CHARGING'; game.castPower = 0.05; game.castDir = 1;
      updateHUD();
    } else if (game.state === 'BITE') {
      const f = game.fight.fish;
      game.state = 'FIGHTING';
      const dx = game.lure.x - 0.45, dz = game.lure.z - 0.05;
      const wDist = Math.hypot(dx, dz) || 1;
      game.fight.dirX = dx / wDist; game.fight.dirZ = dz / wDist; game.fight.sideOffset = 0;
      game.fight.dist = Math.max(4, wDist / 0.28);
      game.fight.tension = 25;
      game.fight.fishDir = Math.random() < 0.5 ? -1 : 1;
      game.fight.dirTimer = 2.4; game.fight.wakeTimer = 0;
      game.strikeTimer = 0.45; game.shakeTimer = 0.28; game.shakePower = 0.16;
      game.hookStar = { x: game.lure.x, y: 0.45, z: game.lure.z, timer: 0.55 };
      game.hookWave = 1.0;
      spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 18, [1.0, 0.9, 0.42], 3.3);
      Audio.playHookSound();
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
      const dx = game.aim.x - PIER_ORIGIN.x, dz = game.aim.z - PIER_ORIGIN.z;
      const dAim = Math.hypot(dx, dz) || 1;
      const ux = dx / dAim, uz = dz / dAim;
      let landX = game.aim.x, landZ = game.aim.z;
      if (zone === 'YELLOW') {
        const sd = Math.max(1.1, game.castPower * MAX_CAST_DIST);
        landX = PIER_ORIGIN.x + ux * sd; landZ = PIER_ORIGIN.z + uz * sd;
        showBanner('🟡 Faltou força! Caiu curto.', 1.2);
      } else if (zone === 'RED') {
        const od = Math.min(7.6, game.castPower * MAX_CAST_DIST);
        landX = PIER_ORIGIN.x + ux * od; landZ = PIER_ORIGIN.z + uz * od;
        showBanner('🔴 Passou da força! Foi além.', 1.2);
      } else {
        showBanner('🟢 Lançamento Perfeito!', 1.0);
      }
      const cl = clampToRiver(landX, landZ);
      game.lure.x = 0.25; game.lure.y = 1.9; game.lure.z = 0.05;
      const ft = 0.52 + game.castPower * 0.36;
      game.lure.vx = (cl.x - game.lure.x) / ft;
      game.lure.vz = (cl.z - game.lure.z) / ft;
      game.lure.vy = 2.9 + game.castPower * 1.5;
      game.state = 'CASTING'; game.strikeTimer = 0.35;
      Audio.playPluck(zone === 'GREEN' ? 523 : 260, 0.22, 0.05);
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
    if (game.state !== 'FISHING') return;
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
    showBanner(lbl, 1.3);
    Audio.playPluck(tech === 'PULO_DUPLO' ? 659 : 523, 0.22, 0.06);
    game.fishes.forEach(f => {
      if (Math.hypot(f.x - game.lure.x, f.z - game.lure.z) < 2.4 && (f.sp.reqTech === tech || f.sp.reqTech === null)) f.techOk = true;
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
    if (game.state === 'FIGHTING') setKnob(e.clientX - padStart.cx, e.clientY - padStart.cy);
  });
  rodPad.addEventListener('pointermove', e => {
    if (!padActive) return;
    const dx = e.clientX - padStart.x, dy = e.clientY - padStart.y;
    if (game.state === 'FIGHTING') setKnob(e.clientX - padStart.cx, e.clientY - padStart.cy);
    else setKnob(dx, dy);
    if (game.state === 'FISHING' && !lastSwipe && Math.hypot(dx, dy) > 18) {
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
    if (e.code === 'Space') pressAction();
    if (game.state === 'FISHING') {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') triggerTech('UP');
      if (e.code === 'KeyS' || e.code === 'ArrowDown') triggerTech('DOWN');
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') triggerTech('LEFT');
      if (e.code === 'KeyD' || e.code === 'ArrowRight') triggerTech('RIGHT');
    }
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') releaseAction(); });

  let dragging = false, waterHold = false, lx = 0, ly = 0;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    Audio.initAudio(() => game.isNight); canvas.setPointerCapture(e.pointerId);
    if (e.button === 0 && game.state === 'IDLE') {
      const hit = raycastWater(e.clientX, e.clientY);
      if (hit) { game.aim.x = hit.x; game.aim.z = hit.z; waterHold = true; pressAction(); return; }
    }
    dragging = true; lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('pointermove', e => {
    if (waterHold) return;
    if (!dragging) {
      if (game.state === 'IDLE') {
        const hover = raycastWater(e.clientX, e.clientY);
        if (hover) { game.aim.x = hover.x; game.aim.z = hover.z; updateAimReqPower(); }
      }
      return;
    }
    camYaw -= (e.clientX - lx) * 0.008;
    camPitch = Math.max(0.14, Math.min(1.0, camPitch + (e.clientY - ly) * 0.006));
    lx = e.clientX; ly = e.clientY;
  });
  const endCanvasPointer = () => { dragging = false; if (waterHold) { waterHold = false; releaseAction(); } };
  canvas.addEventListener('pointerup', endCanvasPointer);
  canvas.addEventListener('pointercancel', endCanvasPointer);

  document.getElementById('btnAudio').addEventListener('click', () => {
    Audio.initAudio(() => game.isNight);
    const on = Audio.toggleAudio();
    document.getElementById('btnAudio').innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
  });
  document.getElementById('btnPs1').addEventListener('click', () => {
    game.ps1Filter = !game.ps1Filter;
    document.getElementById('btnPs1').innerText = `📺 PS1: ${game.ps1Filter ? 'ON' : 'OFF'}`;
  });
  document.getElementById('btnCamPreset').addEventListener('click', () => {
    camPreset = (camPreset + 1) % 2;
    if (camPreset === 0) { camYaw = 0.36; camPitch = 0.34; camDist = 9.0; camTarget = [0.2, 0.8, -1.0]; }
    else { camYaw = -0.55; camPitch = 0.44; camDist = 10.4; camTarget = [-0.8, 1.2, -2.2]; }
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

  function drawRodLine(hx, hy, hz, tx, ty, tz, bend = 0.25, taut = false) {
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
      const u0 = i / 4, u1 = (i + 1) / 4, s0 = Math.sin(u0 * Math.PI) * sag, s1 = Math.sin(u1 * Math.PI) * sag;
      verts.push(tx+(lx-tx)*u0, ty+(ly-ty)*u0+s0, tz+(lz-tz)*u0, tx+(lx-tx)*u1, ty+(ly-ty)*u1+s1, tz+(lz-tz)*u1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(loc.uModel, false, M.id());
    gl.uniform1f(loc.uAlpha, 1); gl.uniform1f(loc.uAlphaTest, 0); gl.uniform1f(loc.uWaveAmp, 0);
    gl.uniform2f(loc.uUvOffset, 0, 0); gl.uniform3f(loc.uTintColor, 1, 1, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.lantern);
    const bind = (b, l, s) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); };
    bind(meshes.dynLine.vboPos, loc.aPos, 3); bind(meshes.dynLine.vboNorm, loc.aNormal, 3);
    bind(meshes.dynLine.vboUv, loc.aUv, 2); bind(meshes.dynLine.vboEm, loc.aEmissive, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && !(game.state === 'SHOWCASE' && game.showcase.sp && game.showcase.sp.big)) {
      gl.drawArrays(gl.LINES, 36, 8);
    }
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
    game.extraRings.forEach(r => r.life -= dt * 1.3);
    game.extraRings = game.extraRings.filter(r => r.life > 0);

    game.particles.forEach(p => { p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= 7.8 * dt; p.life -= dt; });
    game.particles = game.particles.filter(p => p.life > 0 && p.y > -0.1);
    game.birds.forEach(b => b.angle += b.speed * dt);

    if (game.state !== 'MODAL') {
      game.jumpTimer -= dt;
      if (game.jumpTimer <= 0) {
        game.jumpTimer = 4.5 + Math.random() * 3.0;
        const cands = game.fishes.filter(f => !f.jumping && f !== game.fight.fish && f.x > -4.6 && f.x < -0.5);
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
        if (f.x < -5.1) { f.x = -5.1; f.dir = 1; }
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
        if (dist < 2.3 && f.techOk) {
          attracted = true; f.dir = dx >= 0 ? 1 : -1;
          f.x += (dx / dist) * f.sp.speed * 1.05 * dt;
          f.z += (dz / dist) * f.sp.speed * 1.05 * dt;
          if (dist < 0.35) {
            game.state = 'BITE'; game.fight.fish = f;
            game.fight.biteTimer = f.sp.biteMin + Math.random() * (f.sp.biteMax - f.sp.biteMin);
            game.lure.splash = 0.9;
            spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 6);
            showBanner('❗ MORDEU! APERTE FISGAR!', 1.5);
            Audio.playPluck(880, 0.2, 0.08); updateHUD();
          }
        }
      }
      if (!attracted) {
        f.x += f.dir * f.sp.speed * 0.45 * dt;
        if (f.x > 0.1) { f.x = 0.1; f.dir = -1; }
        if (f.x < -5.2) { f.x = -5.2; f.dir = 1; }
      }
    });

    if (game.state === 'IDLE') {
      let ax = 0, az = 0;
      if (keys['KeyW'] || keys['ArrowUp']) az -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) az += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ax -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ax += 1;
      if (padActive) { ax += game.rodTilt; az += game.padY; }
      if (ax !== 0 || az !== 0) {
        const c = clampToRiver(game.aim.x + ax * 2.8 * dt, game.aim.z + az * 2.8 * dt);
        game.aim.x = c.x; game.aim.z = c.z; updateAimReqPower();
      }
    }

    if (game.state === 'CHARGING') {
      game.castPower += game.castDir * 0.95 * dt;
      if (game.castPower >= 1) { game.castPower = 1; game.castDir = -1; }
      if (game.castPower <= 0.05) { game.castPower = 0.05; game.castDir = 1; }
      const pct = Math.round(game.castPower * 100), zone = getCastZone();
      const swLeft = Math.max(0, (game.aim.reqPower - game.aim.tol) * 100);
      const swRight = Math.min(100, (game.aim.reqPower + game.aim.tol) * 100);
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
      const dx = 0.45 - game.lure.x, dz = 0.05 - game.lure.z, distShore = Math.hypot(dx, dz) || 1;
      if (game.reeling) {
        game.lure.x += (dx / distShore) * 1.65 * dt; game.lure.z += (dz / distShore) * 1.65 * dt; game.lure.y += 0.32 * dt;
        Audio.playReelTick();
      } else { game.lure.y -= 0.35 * dt; }
      game.lure.y += game.lure.vy * dt; game.lure.vy *= 0.9;
      game.lure.y = Math.max(-1.25, Math.min(0.02, game.lure.y));
      if (distShore < 0.28) { game.state = 'IDLE'; game.reeling = false; updateHUD(); }
    } else if (game.state === 'BITE') {
      game.fight.biteTimer -= dt;
      if (game.fight.biteTimer <= 0) {
        showBanner('💨 O peixe escapou...', 1.1);
        game.fight.fish.x -= game.fight.fish.dir * 1.2;
        game.state = 'FISHING'; updateHUD();
      }
    } else if (game.state === 'FIGHTING') {
      const f = game.fight.fish;
      game.fight.dirTimer -= dt;
      if (game.fight.dirTimer <= 0) {
        const r = Math.random();
        game.fight.fishDir = r < 0.38 ? 0 : (r < 0.69 ? -1 : 1);
        game.fight.dirTimer = 2.4 + Math.random() * 1.9;
        if (game.fight.fishDir !== 0) { spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 6); Audio.playSplash(false); }
      }
      const hint = document.getElementById('fishDirHint'), rIconEl = document.getElementById('reelIcon'), rLblEl = document.getElementById('reelLabel');
      const okTilt = game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === game.fight.fishDir && Math.abs(game.rodTilt) > 0.3;

      if (game.fight.fishDir === 0) {
        hint.innerText = '🟢 SOMENTE PUXE! SEGURE RECOLHER!'; hint.className = 'fish-dir-calm';
        reelBtn.className = 'reel-btn reel-btn-pull'; rIconEl.innerText = '🟢'; rLblEl.innerText = 'PUXAR!';
        if (game.reeling) { game.fight.dist -= 3.2 * dt; game.fight.tension += 8 * dt; Audio.playReelTick(); }
        else game.fight.tension -= 22 * dt;
      } else {
        reelBtn.className = 'reel-btn reel-btn-wait'; rIconEl.innerText = '✋'; rLblEl.innerText = 'SOLTE!';
        const arr = game.fight.fishDir < 0 ? '⬅️ ESQ' : 'DIR ➡️';
        if (okTilt && !game.reeling) {
          hint.innerText = `✓ Aliviando (${arr})!`; hint.className = 'fish-dir-hint'; game.fight.tension -= 26 * dt;
        } else {
          hint.innerText = `⚠️ SOLTE E INCLINE ${arr}!`; hint.className = 'fish-dir-warn';
          game.fight.tension += (game.reeling ? 26 : 13) * f.sp.power * dt;
          game.fight.dist += 0.7 * dt;
        }
        game.fight.sideOffset = Math.max(-1.1, Math.min(1.1, game.fight.sideOffset + game.fight.fishDir * 0.55 * dt));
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
      game.fight.tension = Math.max(0, Math.min(100, game.fight.tension));
      game.fight.dist = Math.max(0, Math.min(26, game.fight.dist));
      const wd = game.fight.dist * 0.28;
      game.lure.x = 0.45 + game.fight.dirX * wd + (-game.fight.dirZ) * game.fight.sideOffset;
      game.lure.z = 0.05 + game.fight.dirZ * wd + (game.fight.dirX) * game.fight.sideOffset;
      game.lure.y = -0.15 + Math.sin(t * 18) * 0.05;
      f.x = game.lure.x; f.z = game.lure.z; f.dir = game.fight.fishDir || -1;

      document.getElementById('hudDistance').innerText = `${game.fight.dist.toFixed(1)}m`;
      const tf = document.getElementById('tensionFill');
      tf.style.width = `${game.fight.tension}%`;
      tf.className = game.fight.tension > 75 ? 'meter-fill bg-rose' : (game.fight.tension > 45 ? 'meter-fill bg-amber' : 'meter-fill bg-emerald');

      if (game.fight.dist <= 0.4) {
        game.state = 'SHOWCASE'; game.reeling = false; game.showcase = { sp: f.sp, timer: 1.9 };
        spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 14, [1.0, 0.95, 0.65], 2.8);
        [392,493.88,587.33,783.99].forEach((fr, i) => setTimeout(() => Audio.playPluck(fr, 0.45, 0.07), i * 85));
        game.bucket.push(f.sp);
        game.fishes = game.fishes.filter(x => x !== f);
        setTimeout(() => { if (game.fishes.length < 5) spawnFishes(); }, 400);
        showBanner(`🏆 CAPTUROU: ${f.sp.name.toUpperCase()}!`, 1.9);
        updateHUD();
      } else if (game.fight.tension >= 100) {
        game.shakeTimer = 0.25; game.shakePower = 0.16;
        Audio.playPluck(110, 0.35, 0.09); showBanner('💔 LINHA ARREBENTOU!', 1.5);
        game.state = 'IDLE'; game.reeling = false; updateHUD();
      }
    } else if (game.state === 'SHOWCASE') {
      game.showcase.timer -= dt;
      if (game.showcase.timer <= 0) {
        const sp = game.showcase.sp; game.state = 'MODAL'; updateHUD();
        showSimpleModal(`🐟 ${sp.name}!`, sp.type,
          `Guardado no balde do píer (<b>${game.bucket.length}/${game.bucketMax}</b>)!<br>Valor na Base: <b>🪙 ${sp.val}</b>.`,
          [{ label: 'Continuar', primary: true, fn: () => { closeModal(); game.state = 'IDLE'; updateHUD(); } }]
        );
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
    gl.uniform1f(loc.uFogStart, 9.5); gl.uniform1f(loc.uFogEnd, 25.0);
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
    gl.uniformMatrix4fv(loc.uProj, false, M.persp(48, canvas.width / canvas.height, 0.2, 45.0));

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
    drawMesh(meshes.waterfall, tex.waterfall, id, 1, 0, 0, [0, -t * 1.4]);

    for (let i = 0; i < game.bucket.length; i++) {
      const bm = M.mul(M.tr(2.23 + (i % 3) * 0.11, 0.96, 0.5 + Math.floor(i / 3) * 0.1), M.mul(M.ry(0.6 * i), M.sc(0.32, 0.4, 1)));
      drawMesh(meshes.fishQuad, game.bucket[i].tex, bm, 1, 1);
    }

    const hPos = [1.65, 0.54, 0.05], billA = Math.atan2(ex - hPos[0], ez - hPos[2]);
    let heroTex = (Math.floor(t * 2.5) % 2 === 0) ? tex.heroIdle0 : tex.heroIdle1;
    let handOffset = -0.36, handHeight = 0.94;
    if (game.strikeTimer > 0 || (game.state === 'SHOWCASE' && game.showcase.sp && !game.showcase.sp.big)) {
      heroTex = tex.heroStrike; handOffset = -0.45; handHeight = 1.08;
    } else if (game.state === 'CHARGING') {
      heroTex = tex.heroCharge; handOffset = 0.22; handHeight = 1.18;
    } else if (game.state === 'FIGHTING') {
      heroTex = tex.heroPull; handOffset = -0.28; handHeight = 0.90;
    } else if (game.state === 'SHOWCASE') {
      heroTex = tex.heroIdle0; handOffset = -0.30; handHeight = 0.88;
    }
    drawMesh(meshes.hero, heroTex, M.mul(M.tr(hPos[0], hPos[1], hPos[2]), M.ry(billA)), 1, 1);

    if (!game.isNight) {
      game.birds.forEach(b => {
        const bx = -1.5 + Math.cos(b.angle) * b.r, bz = -4.0 + Math.sin(b.angle) * b.r;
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

    const hx = hPos[0] + Math.cos(billA) * handOffset, hy = hPos[1] + handHeight, hz = hPos[2] - Math.sin(billA) * handOffset;
    const aimAngle = Math.atan2(game.aim.z - hPos[2], game.aim.x - hPos[0]);
    let tipX = 0.05 + game.rodTilt * 0.55, tipY = 2.1 - (game.state === 'FIGHTING' ? game.fight.tension * 0.008 : 0), tipZ = 0.05 + Math.sin(aimAngle) * 0.55, rodBend = 0.22;
    if (game.state === 'CHARGING') { tipX = 2.6 + game.castPower * 0.6; tipY = 2.5 + game.castPower * 0.4; tipZ = -Math.sin(aimAngle) * 0.4; rodBend = 0.35; }
    else if (game.state === 'SHOWCASE' && game.showcase.sp && !game.showcase.sp.big) {
      tipX = 0.65; tipY = 2.55; tipZ = 0.12; rodBend = 0.38;
      game.lure.x = tipX; game.lure.y = tipY - 0.58; game.lure.z = tipZ;
    } else if (game.strikeTimer > 0) { tipX = -0.3; tipY = 2.45; tipZ = game.lure.z * 0.15; rodBend = 0.45; }
    else if (game.state === 'FIGHTING' || game.state === 'FISHING') { tipZ = game.lure.z * 0.18; rodBend = game.state === 'FIGHTING' ? (0.3 + (game.fight.tension / 100) * 0.55) : 0.22; }
    drawRodLine(hx, hy, hz, tipX, tipY, tipZ, rodBend, game.state === 'FIGHTING' || game.state === 'SHOWCASE');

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

    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && game.state !== 'SHOWCASE') {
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
      const ax = game.lure.x, ay = 0.58 + Math.sin(t * 9) * 0.06, az = game.lure.z, pulse = 0.95 + Math.sin(t * 12) * 0.16;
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

    if (game.state === 'IDLE' || game.state === 'CHARGING') {
      let tint = [1.0, 0.85, 0.15], ringScale = 0.92 + Math.sin(t * 5) * 0.06;
      if (game.state === 'CHARGING') {
        const z = getCastZone();
        if (z === 'GREEN') { tint = [0.15, 0.98, 0.38]; ringScale = 1.08 + Math.sin(t * 10) * 0.08; }
        else if (z === 'RED') { tint = [1.0, 0.22, 0.22]; ringScale = 0.85; }
      }
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.aim.x, 0.08, game.aim.z), M.mul(M.rx(-Math.PI / 2), M.sc(ringScale, ringScale, 1))), 0.95, 0, 0, [0, 0], tint);
    }

    const foamSc = 1.0 + Math.sin(t * 6) * 0.12;
    drawMesh(meshes.foam, tex.foam, M.mul(M.tr(-1.0, 0.08, -5.75), M.mul(M.rx(-Math.PI / 2), M.sc(foamSc, foamSc, 1))), 0.85, 0);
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
