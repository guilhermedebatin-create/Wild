window.WildApp = window.WildApp || {};

(function () {
  function createTextures(gl) {
    function makeTexRect(w, h, fn, repeat = false, withUrl = false) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      fn(g, w, h);
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      return withUrl ? { tex: t, url: c.toDataURL() } : t;
    }

    function makeTex(size, fn, repeat = true) {
      return makeTexRect(size, size, (g, w) => fn(g, w), repeat, false);
    }

    function makeTexWithUrl(size, fn, repeat = false) {
      return makeTexRect(size, size, (g, w) => fn(g, w), repeat, true);
    }

    const sand = makeTex(128, (g, s) => {
      const bands = ['#7d3924','#9b4a2e','#b35e3a','#87422a','#5e2b1c','#a65836'];
      for (let y = 0; y < s; y++) {
        g.fillStyle = bands[Math.floor(y / 6) % bands.length];
        g.fillRect(0, y, s, 1);
        if (y % 12 === 0) {
          g.fillStyle = 'rgba(42, 18, 12, 0.36)';
          g.fillRect(0, y, s, 1);
        } else if (y % 12 === 2) {
          g.fillStyle = 'rgba(235, 168, 118, 0.14)';
          g.fillRect(0, y, s, 1);
        }
        for (let x = 0; x < s; x += 2) {
          if ((x * 7 + y * 13) % 11 === 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, y, 2, 1); }
          if (x % 16 === 6 && (y % 9 < 5)) { g.fillStyle = 'rgba(28,12,8,0.28)'; g.fillRect(x, y, 1, 1); }
          if ((x * 11 + y * 5) % 23 === 0) { g.fillStyle = 'rgba(240,180,128,0.16)'; g.fillRect(x, y, 1, 1); }
        }
      }
    });

    const ground = makeTex(128, (g, s) => {
      g.fillStyle = '#c46c3b'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 520; i++) {
        const px = (i * 29 + Math.floor(i / 17) * 7) % s;
        const py = (i * 43 + Math.floor(i / 13) * 11) % s;
        if (i % 7 === 0) {
          g.fillStyle = '#5c6b3c';
          g.fillRect(px, py, 2, 3);
        } else if (i % 5 === 0) {
          g.fillStyle = '#d98852';
          g.fillRect(px, py, 3, 2);
        } else if (i % 3 === 0) {
          g.fillStyle = '#9c4e28';
          g.fillRect(px, py, 3, 2);
        } else {
          g.fillStyle = '#b45c30';
          g.fillRect(px, py, 2, 1);
        }
      }
    });

    const runes = makeTex(64, (g, s) => {
      g.fillStyle = '#4e5b66'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#38434d'; for (let y = 0; y < s; y += 16) g.fillRect(0, y, s, 2);
      g.fillStyle = '#22f7e0';
      g.fillRect(26, 10, 12, 3); g.fillRect(30, 13, 4, 18);
      g.fillRect(22, 24, 20, 3); g.fillRect(26, 36, 12, 12);
    });

    const wood = makeTex(128, (g, s) => {
      g.fillStyle = '#623d24'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        g.fillStyle = '#3b2110'; g.fillRect(0, y, s, 2);
        g.fillStyle = '#7c4e2e'; g.fillRect(0, y + 2, s, 3);
        g.fillStyle = '#6b4328'; g.fillRect(0, y + 5, s, 9);
        g.fillStyle = '#52301b'; g.fillRect(0, y + 14, s, 2);
        g.fillStyle = '#54331d';
        g.fillRect((y * 5) % s, y + 6, 22, 2);
        g.fillRect((y * 9 + 40) % s, y + 10, 18, 2);
        const knotX = (y * 13 + 22) % (s - 10);
        g.fillStyle = '#3b2110'; g.fillRect(knotX, y + 7, 5, 4);
        g.fillStyle = '#8b5a36'; g.fillRect(knotX + 1, y + 8, 2, 2);
        // Plank nails & staggered cross seam
        const seamX = (y * 7 + 32) % (s - 4);
        g.fillStyle = '#2d180b'; g.fillRect(seamX, y + 2, 2, 12);
        g.fillStyle = '#261409';
        g.fillRect((seamX + 6) % (s - 4), y + 4, 2, 2);
        g.fillRect((seamX + 6) % (s - 4), y + 11, 2, 2);
      }
    });

    const water = makeTex(128, (g, s) => {
      g.fillStyle = '#189c94'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#148881';
      for (let i = 0; i < 40; i++) g.fillRect((i * 23) % s, (i * 19) % s, 14, 3);
      g.fillStyle = '#2dc4b8';
      for (let i = 0; i < 72; i++) g.fillRect((i * 19) % s, (i * 11) % s, 12, 2);
      g.fillStyle = '#8bf0e6';
      for (let i = 0; i < 32; i++) g.fillRect((i * 27) % s, (i * 23) % s, 6, 1);
    });

    const waterfall = makeTex(128, (g, s) => {
      g.fillStyle = '#2bb8b8'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#4ad2cf';
      for (let x = 0; x < s; x += 6) g.fillRect(x, (x * 5) % 18, 4, 44);
      g.fillStyle = '#72ece8';
      for (let x = 1; x < s; x += 8) g.fillRect(x, (x * 7) % 28, 3, 38);
      g.fillStyle = '#e6fffe';
      for (let x = 2; x < s; x += 11) {
        g.fillRect(x, (x * 13) % 44, 2, 24);
        g.fillRect((x + 5) % s, (x * 19 + 40) % 64, 1, 16);
      }
    });

    const foam = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = 'rgba(235,255,255,0.85)'; g.beginPath(); g.arc(16, 16, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(120,240,240,0.6)'; g.beginPath(); g.arc(16, 16, 15, 0, Math.PI * 2); g.fill();
    }, false);

    const cactus = makeTex(32, (g, s) => {
      g.fillStyle = '#2f6e38'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#418f4b'; for (let x = 2; x < s; x += 6) g.fillRect(x, 0, 2, s);
      g.fillStyle = '#d4e899'; for (let i = 0; i < 24; i++) g.fillRect((i * 13) % s, (i * 7) % s, 1, 1);
    });

    const pine = makeTex(32, (g, s) => {
      g.fillStyle = '#1c3f28'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#132c1c'; for (let i = 0; i < 18; i++) g.fillRect((i * 13) % s, 18 + (i * 7) % 12, 5, 3);
      g.fillStyle = '#2a5738'; for (let i = 0; i < 26; i++) g.fillRect((i * 11) % s, (i * 17) % s, 4, 3);
      g.fillStyle = '#376b44'; for (let i = 0; i < 16; i++) g.fillRect((i * 7) % s, (i * 5) % 14, 3, 2);
    });

    const rust = makeTex(32, (g, s) => {
      g.fillStyle = '#5c3424'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#8a4c32'; g.fillRect(4, 4, 10, 6); g.fillRect(18, 16, 10, 8);
    });

    const bucket = makeTex(32, (g, s) => {
      g.fillStyle = '#784828'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#4a2c16'; for (let x = 0; x < s; x += 6) g.fillRect(x, 0, 1, s);
      g.fillStyle = '#3b424c'; g.fillRect(0, 4, s, 3); g.fillRect(0, 22, s, 3);
    });

    const lantern = makeTex(16, (g, s) => {
      g.fillStyle = '#ffb703'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#fff3b0'; g.fillRect(4, 4, 8, 8);
    });

    function getHeroPoseMetrics(pose) {
      const isIdle1 = pose === 'IDLE1';
      const isIdle2 = pose === 'IDLE2';
      const isWalk = pose.startsWith('WALK');
      const walkIdx = isWalk ? parseInt(pose.slice(4), 10) : 0;
      const isAim = pose === 'AIM';
      const isCharge0 = pose === 'CHARGE0';
      const isCharge1 = pose === 'CHARGE1' || pose === 'CHARGE';
      const isCharge = isCharge0 || isCharge1;
      const isCastSwing = pose === 'CAST_SWING';
      const isStrike = pose === 'STRIKE';
      const isTwitchL = pose === 'TWITCH_L';
      const isTwitchR = pose === 'TWITCH_R';
      const isReel = pose === 'REEL';
      const isPull0 = pose === 'PULL0' || pose === 'PULL';
      const isPull1 = pose === 'PULL1';
      const isPull = isPull0 || isPull1;
      const isShowcase = pose === 'SHOWCASE';

      let bob = 0;
      if (isIdle1 || (isWalk && (walkIdx === 1 || walkIdx === 3))) bob = 1;
      else if (isCharge0 || isReel) bob = 1;
      else if (isPull0) bob = 2;
      else if (isPull1) bob = 3;
      else if (isCastSwing) bob = -1;

      let lean = 0;
      if (isCharge0) lean = 2;
      else if (isCharge1) lean = 5;
      else if (isAim || isCastSwing) lean = -3;
      else if (isStrike) lean = -5;
      else if (isTwitchL) lean = -2;
      else if (isTwitchR) lean = 2;
      else if (isReel) lean = 1;
      else if (isPull0) lean = 3;
      else if (isPull1) lean = 5;
      else if (isShowcase) lean = -1;

      const wind = (isIdle1 || isStrike || isCastSwing || (isWalk && walkIdx % 2 === 1) || isPull1) ? -1 : 1;

      let fStep = 0, bStep = 0;
      if (isWalk) {
        if (walkIdx === 0) { fStep = -5; bStep = 4; }
        else if (walkIdx === 1) { fStep = -1; bStep = 1; }
        else if (walkIdx === 2) { fStep = 4; bStep = -4; }
        else { fStep = 1; bStep = -1; }
      } else if (isStrike || isCastSwing) {
        fStep = -3; bStep = 2;
      } else if (isPull) {
        fStep = -2; bStep = isPull1 ? 4 : 2;
      } else if (isCharge1) {
        fStep = 1; bStep = 3;
      }

      return {
        isIdle1, isIdle2, isWalk, walkIdx, isAim, isCharge0, isCharge1, isCharge,
        isCastSwing, isStrike, isTwitchL, isTwitchR, isReel, isPull0, isPull1, isPull,
        isShowcase, bob, lean, wind, fStep, bStep
      };
    }

    function makeHeroSprite(pose) {
      return makeTex(128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const m = getHeroPoseMetrics(pose);
        const {
          isIdle1, isIdle2, isWalk, isAim, isCharge, isCharge1, isCastSwing, isStrike,
          isTwitchL, isTwitchR, isReel, isPull, isShowcase, bob, lean, wind, fStep, bStep
        } = m;

        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };
        const pxHi = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

        // Action speed lines ONLY on cast swing / hook strike (never on SHOWCASE)
        if (isStrike || isCastSwing) {
          px(3, 14, 9, 2, isStrike ? '#fef08a' : '#bae6fd');
          px(2, 21, 7, 2, '#ffffff');
          px(5, 29, 8, 2, '#38bdf8');
        }

        // Crisp #140b0e PS1 pixel outline silhouette
        px(19 + fStep, 51, 9, 11, '#140b0e');
        px(33 + bStep, 50, 10, 12, '#140b0e');
        px(21 + Math.round(lean * 0.4), 38, 17, 15, '#140b0e');
        px(33 + lean, 32, 16, 15, '#140b0e');
        px(22 + lean, 21 + bob, 19, 18, '#140b0e');
        if (isCharge) px(34 + lean, 15 + bob, 11, 11, '#140b0e');
        else if (isStrike || isCastSwing) px(8, 18 + bob, 15, 7, '#140b0e');
        else if (isShowcase) px(9, 20 + bob, 14, 7, '#140b0e');
        else if (isWalk) px(17 + Math.round(fStep * 0.5), 25 + bob, 10, 6, '#140b0e');
        else px(11 + lean, 23 + bob, 13, 8, '#140b0e');
        px(34 + lean, 18 + bob, 18, 7, '#140b0e');
        px(44 + lean, 21 + bob + wind, 10, 5, '#140b0e');
        px(21 + lean, 10 + bob, 14, 12, '#140b0e');
        px(16 + lean, 6 + bob, 23, 6, '#140b0e');
        px(21 + lean, 3 + bob, 14, 5, '#140b0e');

        // Frontier leather boots + cuff/spur crisp highlights
        const fBootX = 20 + fStep;
        const bBootX = 34 + bStep;
        px(fBootX, 52, 7, 9, '#5c2c16'); px(fBootX, 52, 3, 7, '#7d3e20'); px(fBootX, 59, 7, 2, '#2a140a');
        pxHi(fBootX * 2, 52 * 2, 14, 1, '#9a512a');
        pxHi((fBootX + 6) * 2, 57 * 2, 2, 2, '#facc15');
        px(bBootX, 51, 8, 10, '#4a2311'); px(bBootX + 1, 51, 3, 7, '#6b341a'); px(bBootX, 59, 8, 2, '#2a140a');
        pxHi((bBootX + 1) * 2, 51 * 2, 12, 1, '#824122');

        // Denim trousers
        const legX = Math.round(lean * 0.4);
        px(22 + legX + Math.round(fStep * 0.5), 39, 6, 13, '#25334a'); px(23 + legX + Math.round(fStep * 0.5), 39, 2, 11, '#364969');
        px(31 + legX + Math.round(bStep * 0.5), 39, 6, 12, '#1c2638'); px(33 + legX + Math.round(bStep * 0.5), 39, 2, 10, '#2b3b54');

        // Flowing Filgaia duster coat tail
        const tailLen = (isStrike || isCastSwing || isPull) ? 14 : (isIdle1 || isWalk ? 13 : 11);
        px(34 + lean, 33 + bob, tailLen, 12, '#1e3a5f');
        px(35 + lean, 34 + bob, 6, 10, '#294d7d');
        pxHi((35 + lean) * 2, (34 + bob) * 2, 2, 18, '#3b6ea5');
        px(34 + lean, 43 + bob, tailLen, 2, '#eab308');
        pxHi((34 + lean) * 2, (43 + bob) * 2, tailLen * 2, 1, '#fef08a');
        px(33 + lean, 36 + bob, 3, 8, '#991b1b');

        // Vest, shirt & brass shoulder buckle
        px(23 + lean, 22 + bob, 14, 13, '#1e3a5f');
        px(25 + lean, 22 + bob, 5, 11, '#f3ead8');
        pxHi((25 + lean) * 2, (23 + bob) * 2, 2, 18, '#fffaf0');
        px(24 + lean, 24 + bob, 12, 3, '#78350f');
        px(29 + lean, 24 + bob, 3, 3, '#facc15');
        px(34 + lean, 21 + bob, 6, 5, '#b91c1c');
        px(35 + lean, 21 + bob, 4, 2, '#fbbf24');

        // Utility belt & reel holster
        px(22 + lean, 34 + bob, 15, 3, '#6b3416');
        px(24 + lean, 34 + bob, 4, 3, '#facc15');
        px(33 + lean, 35 + bob, 5, 6, '#854d0e');
        px(34 + lean, 36 + bob, 3, 2, '#fde047');

        // Arm & hand per pose
        if (isCharge) {
          const lift = isCharge1 ? -2 : 0;
          px(35 + lean, 18 + bob + lift, 7, 7, '#294d7d');
          px(39 + lean, 16 + bob + lift, 4, 4, '#451a03');
          px(40 + lean, 15 + bob + lift, 3, 2, '#facc15');
        } else if (isStrike || isCastSwing) {
          px(11, 19 + bob, 11, 4, '#294d7d');
          px(9, 19 + bob, 4, 4, '#451a03');
          px(9, 18 + bob, 3, 2, '#facc15');
        } else if (isShowcase) {
          px(12, 22 + bob, 10, 4, '#294d7d');
          px(10, 21 + bob, 4, 4, '#f4c7a1');
          px(11, 20 + bob, 3, 2, '#facc15');
        } else if (isWalk) {
          const ax = 19 + Math.round(fStep * 0.5);
          px(ax, 26 + bob, 7, 4, '#294d7d');
          px(ax - 1, 28 + bob, 4, 4, '#f4c7a1');
        } else if (isTwitchL) {
          px(13 + lean, 23 + bob, 10, 4, '#294d7d');
          px(11 + lean, 22 + bob, 4, 4, '#451a03');
        } else if (isTwitchR) {
          px(17 + lean, 27 + bob, 9, 4, '#294d7d');
          px(15 + lean, 27 + bob, 4, 4, '#451a03');
        } else if (isReel) {
          px(15 + lean, 24 + bob, 9, 4, '#294d7d');
          px(13 + lean, 24 + bob, 4, 4, '#451a03');
          px(14 + lean, 26 + bob, 4, 3, '#facc15');
        } else {
          const ay = isAim ? 23 : 25;
          px(15 + lean, ay + bob, 9, 4, '#294d7d');
          px(13 + lean, ay + bob, 4, 4, '#451a03');
          px(13 + lean, (ay - 1) + bob, 3, 2, '#facc15');
        }

        // Crimson frontier scarf
        px(23 + lean, 19 + bob, 12, 3, '#dc2626');
        px(25 + lean, 20 + bob, 8, 2, '#ef4444');
        pxHi((24 + lean) * 2, (19 + bob) * 2, 18, 1, '#fca5a5');
        px(35 + lean, 19 + bob, 14, 4, '#b91c1c');
        px(36 + lean, 19 + bob, 11, 2, '#ef4444');
        px(45 + lean, 21 + bob + wind, 8, 3, '#991b1b');
        px(46 + lean, 21 + bob + wind, 6, 1, '#ef4444');

        // Face, anime hair & blink on IDLE2
        px(22 + lean, 11 + bob, 11, 8, '#f4c7a1');
        px(28 + lean, 12 + bob, 5, 7, '#d49a73');
        if (isIdle2) {
          px(23 + lean, 15 + bob, 2, 1, '#1e1b4b');
        } else {
          px(23 + lean, 14 + bob, 2, 2, '#1e1b4b');
          px(24 + lean, 14 + bob, 1, 1, '#ffffff');
        }
        if (isShowcase) px(23 + lean, 17 + bob, 2, 1, '#991b1b');
        px(20 + lean, 10 + bob, 4, 4, '#c2591b');
        px(24 + lean, 10 + bob, 10, 3, '#d97724');
        px(31 + lean, 12 + bob, 4, 6, '#9a4012');

        // Wide-brim Wild Arms cowboy hat
        const hatTilt = isShowcase ? -1 : 0;
        px(17 + lean, 7 + bob + hatTilt, 21, 3, '#5c2c16');
        px(18 + lean, 7 + bob + hatTilt, 18, 1, '#854222');
        pxHi((17 + lean) * 2, (7 + bob + hatTilt) * 2, 40, 1, '#a15832');
        px(22 + lean, 4 + bob + hatTilt, 12, 4, '#4a2210');
        pxHi((22 + lean) * 2, (4 + bob + hatTilt) * 2, 22, 1, '#6e351a');
        px(22 + lean, 6 + bob + hatTilt, 12, 2, '#dc2626');
        px(23 + lean, 6 + bob + hatTilt, 3, 2, '#facc15');
      }, false);
    }

    function makeHeroReliefSprite(pose) {
      return makeTex(128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const m = getHeroPoseMetrics(pose);
        const {
          isWalk, isAim, isCharge, isCharge1, isCastSwing, isStrike,
          isTwitchL, isTwitchR, isReel, isShowcase, bob, lean, wind, fStep
        } = m;

        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };
        const pxHi = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

        // Front frontier boot (leads camera plane)
        const fBootX = 20 + fStep;
        px(fBootX - 1, 51, 9, 11, '#140b0e');
        px(fBootX, 52, 7, 9, '#633018');
        px(fBootX, 52, 3, 7, '#8a4524');
        px(fBootX, 59, 7, 2, '#2a140a');
        pxHi(fBootX * 2, 52 * 2, 14, 1, '#a85930');
        pxHi((fBootX + 6) * 2, 57 * 2, 2, 2, '#fde047');

        // Front shoulder buckle & strap + front belt buckle
        px(24 + lean, 24 + bob, 12, 3, '#78350f');
        px(29 + lean, 24 + bob, 3, 3, '#facc15');
        px(34 + lean, 21 + bob, 6, 5, '#b91c1c');
        px(35 + lean, 21 + bob, 4, 2, '#fbbf24');
        pxHi((35 + lean) * 2, (21 + bob) * 2, 6, 1, '#fef08a');
        px(24 + lean, 34 + bob, 4, 3, '#facc15');

        // Front arm & hand per pose
        if (isCharge) {
          const lift = isCharge1 ? -2 : 0;
          px(34 + lean, 17 + bob + lift, 10, 9, '#140b0e');
          px(35 + lean, 18 + bob + lift, 7, 7, '#294d7d');
          px(39 + lean, 16 + bob + lift, 4, 4, '#451a03');
          px(40 + lean, 15 + bob + lift, 3, 2, '#facc15');
        } else if (isStrike || isCastSwing) {
          px(8, 18 + bob, 15, 6, '#140b0e');
          px(11, 19 + bob, 11, 4, '#294d7d');
          px(9, 19 + bob, 4, 4, '#451a03');
          px(9, 18 + bob, 3, 2, '#facc15');
        } else if (isShowcase) {
          px(9, 20 + bob, 14, 7, '#140b0e');
          px(12, 22 + bob, 10, 4, '#294d7d');
          px(10, 21 + bob, 4, 4, '#f4c7a1');
          px(11, 20 + bob, 3, 2, '#facc15');
        } else if (isWalk) {
          const ax = 19 + Math.round(fStep * 0.5);
          px(ax - 2, 25 + bob, 10, 7, '#140b0e');
          px(ax, 26 + bob, 7, 4, '#294d7d');
          px(ax - 1, 28 + bob, 4, 4, '#f4c7a1');
        } else if (isTwitchL) {
          px(10 + lean, 21 + bob, 14, 6, '#140b0e');
          px(13 + lean, 23 + bob, 10, 4, '#294d7d');
          px(11 + lean, 22 + bob, 4, 4, '#451a03');
        } else if (isTwitchR) {
          px(14 + lean, 26 + bob, 13, 6, '#140b0e');
          px(17 + lean, 27 + bob, 9, 4, '#294d7d');
          px(15 + lean, 27 + bob, 4, 4, '#451a03');
        } else if (isReel) {
          px(12 + lean, 23 + bob, 13, 7, '#140b0e');
          px(15 + lean, 24 + bob, 9, 4, '#294d7d');
          px(13 + lean, 24 + bob, 4, 4, '#451a03');
          px(14 + lean, 26 + bob, 4, 3, '#facc15');
        } else {
          const ay = isAim ? 23 : 25;
          px(12 + lean, (ay - 1) + bob, 13, 6, '#140b0e');
          px(15 + lean, ay + bob, 9, 4, '#294d7d');
          px(13 + lean, ay + bob, 4, 4, '#451a03');
          px(13 + lean, (ay - 1) + bob, 3, 2, '#facc15');
        }

        // Front crimson scarf wrap & tail ridge
        px(23 + lean, 19 + bob, 12, 3, '#dc2626');
        px(25 + lean, 20 + bob, 8, 2, '#ef4444');
        pxHi((24 + lean) * 2, (19 + bob) * 2, 18, 1, '#fca5a5');
        px(35 + lean, 19 + bob, 14, 4, '#b91c1c');
        px(36 + lean, 19 + bob, 11, 2, '#ef4444');
        px(45 + lean, 21 + bob + wind, 8, 3, '#991b1b');
        px(46 + lean, 21 + bob + wind, 6, 1, '#ef4444');

        // Wide-brim Wild Arms cowboy hat (frontmost silhouette)
        const hatTilt = isShowcase ? -1 : 0;
        px(16 + lean, 6 + bob + hatTilt, 23, 5, '#140b0e');
        px(21 + lean, 3 + bob + hatTilt, 14, 5, '#140b0e');
        px(17 + lean, 7 + bob + hatTilt, 21, 3, '#633018');
        px(18 + lean, 7 + bob + hatTilt, 18, 1, '#8c4826');
        pxHi((17 + lean) * 2, (7 + bob + hatTilt) * 2, 40, 1, '#b5663b');
        px(22 + lean, 4 + bob + hatTilt, 12, 4, '#4a2210');
        pxHi((22 + lean) * 2, (4 + bob + hatTilt) * 2, 22, 1, '#75391d');
        px(22 + lean, 6 + bob + hatTilt, 12, 2, '#dc2626');
        px(23 + lean, 6 + bob + hatTilt, 3, 2, '#facc15');
      }, false);
    }

    function makeRodAssets(rodId) {
      const pal = {
        bamboo: {
          dark: '#5c3309', mid: '#c28836', hi: '#f6d27a', grip: '#4a2511', gripHi: '#7c4322',
          ring: '#eab308', accent: '#78350f', spool: '#d97706', tipGlow: '#fde68a'
        },
        filgaia: {
          dark: '#162944', mid: '#3b82c4', hi: '#93c5fd', grip: '#5c2c16', gripHi: '#854222',
          ring: '#cbd5e1', accent: '#dc2626', spool: '#94a3b8', tipGlow: '#bae6fd'
        },
        steam: {
          dark: '#3b1506', mid: '#b45309', hi: '#fb923c', grip: '#27272a', gripHi: '#52525b',
          ring: '#f59e0b', accent: '#ef4444', spool: '#d97706', tipGlow: '#fdba74'
        },
        rune: {
          dark: '#0f172a', mid: '#334155', hi: '#94a3b8', grip: '#452b16', gripHi: '#8f6b40',
          ring: '#22f7e0', accent: '#0891b2', spool: '#22f7e0', tipGlow: '#a5f3fc'
        }
      }[rodId];

      const shaft = makeTexRect(64, 16, (g) => {
        g.clearRect(0, 0, 64, 16);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
        // #140b0e outline tapering from butt (left) to tip (right)
        px(0, 3, 18, 9, '#140b0e');
        px(18, 4, 24, 7, '#140b0e');
        px(42, 5, 22, 5, '#140b0e');
        // Handle grip
        px(1, 4, 14, 7, pal.grip);
        px(2, 4, 12, 2, pal.gripHi);
        px(14, 4, 3, 7, pal.ring); // brass/rune collar
        // Tapered rod body
        px(17, 5, 25, 5, pal.mid);
        px(17, 5, 25, 2, pal.hi);
        px(42, 6, 20, 3, pal.mid);
        px(42, 6, 20, 1, pal.hi);
        // Material-specific details
        if (rodId === 'bamboo') {
          [24, 34, 46, 55].forEach(nx => { px(nx, 4, 2, 7, pal.dark); px(nx + 1, 5, 1, 3, pal.hi); });
        } else if (rodId === 'filgaia') {
          px(18, 5, 3, 5, pal.accent); px(30, 5, 2, 5, pal.ring); px(43, 6, 2, 3, pal.accent);
        } else if (rodId === 'steam') {
          px(18, 3, 6, 9, pal.dark); px(19, 4, 4, 7, pal.ring);
          px(26, 5, 2, 5, pal.accent); px(35, 5, 3, 5, pal.dark);
          px(20, 5, 2, 2, '#fef08a');
        } else if (rodId === 'rune') {
          [20, 28, 36, 44, 52].forEach(rx => { px(rx, 6, 4, 2, '#22f7e0'); px(rx + 1, 6, 2, 1, '#cffafe'); });
          px(60, 5, 4, 5, '#22f7e0');
        }
        // Underside line guide rings
        [22, 33, 44, 54, 61].forEach((gx, idx) => {
          const gy = idx < 2 ? 10 : 9;
          px(gx, gy, 3, 4, '#140b0e');
          px(gx + 1, gy + 1, 1, 2, pal.ring);
        });
      }, false, false);

      const makeReel = (phase) => makeTexRect(48, 48, (g) => {
        g.clearRect(0, 0, 48, 48);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
        // Diagonal grip handle
        px(8, 28, 18, 12, '#140b0e');
        px(10, 30, 14, 8, pal.grip);
        px(11, 30, 11, 3, pal.gripHi);
        px(23, 24, 8, 8, pal.ring);
        // Reel body housing
        px(19, 10, 18, 18, '#140b0e');
        px(21, 12, 14, 14, pal.dark);
        px(23, 14, 10, 10, pal.spool);
        px(25, 16, 6, 6, pal.hi);
        // Spinning crank / rune ring
        if (phase === 0) {
          px(27, 6, 4, 9, '#140b0e'); px(28, 7, 2, 7, pal.ring);
          px(26, 5, 6, 3, pal.hi);
        } else {
          px(33, 17, 9, 4, '#140b0e'); px(34, 18, 7, 2, pal.ring);
          px(40, 16, 3, 6, pal.hi);
        }
        if (rodId === 'steam') {
          px(13, 14, 7, 7, '#140b0e'); px(14, 15, 5, 5, '#fef08a'); px(16, 16, 2, 2, '#ef4444');
        } else if (rodId === 'rune') {
          px(25, 16, 6, 6, phase === 0 ? '#22f7e0' : '#cffafe');
        }
      }, false, false);

      const iconUrl = makeTexWithUrl(48, (g) => {
        g.clearRect(0, 0, 48, 48);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
        // Diagonal pixel-art rod from bottom-left to top-right
        for (let i = 0; i < 36; i++) {
          const x = 6 + i, y = 40 - i;
          const th = i < 10 ? 4 : (i < 24 ? 3 : 2);
          px(x - 1, y - 1, th + 2, th + 2, '#140b0e');
        }
        for (let i = 0; i < 36; i++) {
          const x = 6 + i, y = 40 - i;
          const th = i < 10 ? 4 : (i < 24 ? 3 : 2);
          const col = i < 9 ? pal.grip : (i % 6 === 0 && rodId === 'rune' ? '#22f7e0' : pal.mid);
          px(x, y, th, th, col);
          if (i >= 9) px(x, y, 1, 1, pal.hi);
        }
        // Reel wheel at hilt
        px(13, 28, 9, 9, '#140b0e'); px(14, 29, 7, 7, pal.ring); px(16, 31, 3, 3, pal.hi);
        // Tip accent & bobber line
        px(41, 4, 4, 4, pal.tipGlow);
        px(43, 8, 1, 12, '#cbd5e1');
        px(42, 20, 3, 3, pal.accent);
      }, false).url;

      return { shaft, reel0: makeReel(0), reel1: makeReel(1), iconUrl };
    }

    const particle = makeTex(16, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#ffffff'; g.fillRect(4, 4, 8, 8);
      g.fillStyle = '#bae6fd'; g.fillRect(6, 2, 4, 12); g.fillRect(2, 6, 12, 4);
    }, false);

    const firefly = makeTex(16, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = 'rgba(253, 224, 71, 0.35)'; g.fillRect(2, 2, 12, 12);
      g.fillStyle = '#fef08a'; g.fillRect(6, 6, 4, 4);
    }, false);

    const alert = makeTex(16, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e'; g.fillRect(5, 1, 6, 10); g.fillRect(5, 12, 6, 3);
      g.fillStyle = '#ef4444'; g.fillRect(6, 2, 4, 8); g.fillRect(6, 13, 4, 2);
      g.fillStyle = '#fef08a'; g.fillRect(7, 2, 2, 6);
    }, false);

    const targetRing = makeTex(64, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 13, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffffff';
      g.fillRect(30, 2, 4, 8); g.fillRect(30, 54, 4, 8);
      g.fillRect(2, 30, 8, 4); g.fillRect(54, 30, 8, 4); g.fillRect(30, 30, 4, 4);
    }, false);

    const impactStar = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#fb923c';
      g.beginPath(); g.moveTo(16,0); g.lineTo(20,12); g.lineTo(32,16); g.lineTo(20,20);
      g.lineTo(16,32); g.lineTo(12,20); g.lineTo(0,16); g.lineTo(12,12); g.closePath(); g.fill();
      g.fillStyle = '#fef08a';
      g.beginPath(); g.moveTo(16,5); g.lineTo(19,13); g.lineTo(27,16); g.lineTo(19,19);
      g.lineTo(16,27); g.lineTo(13,19); g.lineTo(5,16); g.lineTo(13,13); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(13, 13, 6, 6);
    }, false);

    const dirArrow = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.beginPath(); g.moveTo(2,10); g.lineTo(15,10); g.lineTo(15,3); g.lineTo(31,16); g.lineTo(15,29); g.lineTo(15,22); g.lineTo(2,22); g.closePath(); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(4,12); g.lineTo(17,12); g.lineTo(17,7); g.lineTo(28,16); g.lineTo(17,25); g.lineTo(17,20); g.lineTo(4,20); g.closePath(); g.fill();
    }, false);

    const reelCue = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.beginPath(); g.moveTo(5,4); g.lineTo(16,14); g.lineTo(27,4); g.lineTo(27,11); g.lineTo(16,21); g.lineTo(5,11); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(5,14); g.lineTo(16,24); g.lineTo(27,14); g.lineTo(27,21); g.lineTo(16,31); g.lineTo(5,21); g.closePath(); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(7,6); g.lineTo(16,14); g.lineTo(25,6); g.lineTo(25,10); g.lineTo(16,18); g.lineTo(7,10); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(7,16); g.lineTo(16,24); g.lineTo(25,16); g.lineTo(25,20); g.lineTo(16,28); g.lineTo(7,20); g.closePath(); g.fill();
    }, false);

    function makeBrightFishTex(shape) {
      return makeTex(32, (g, s) => {
        g.clearRect(0, 0, s, s);
        if (shape === 'sleek') {
          g.fillStyle = '#ffffff'; g.fillRect(8,12,16,8); g.fillRect(12,10,8,12); g.fillRect(3,10,5,12); g.fillRect(24,13,5,6);
          g.fillStyle = '#d1d5db'; g.fillRect(10,16,14,4);
        } else if (shape === 'chunky') {
          g.fillStyle = '#ffffff'; g.fillRect(8,9,16,14); g.fillRect(11,7,10,18); g.fillRect(3,9,5,14); g.fillRect(24,11,5,10);
          g.fillStyle = '#cbd5e1'; g.fillRect(10,17,14,5);
        } else if (shape === 'catfish') {
          g.fillStyle = '#ffffff'; g.fillRect(6,10,16,12); g.fillRect(20,8,7,16); g.fillRect(2,12,4,8);
          g.fillStyle = '#e2e8f0'; g.fillRect(26,7,4,2); g.fillRect(26,23,4,2);
        } else if (shape === 'eel') {
          g.fillStyle = '#ffffff'; g.fillRect(2,13,8,6); g.fillRect(9,11,8,6); g.fillRect(16,14,8,6); g.fillRect(23,12,7,6);
        } else if (shape === 'legendary') {
          g.fillStyle = '#ffffff'; g.fillRect(5,10,20,11); g.fillRect(10,6,3,4); g.fillRect(15,5,4,5); g.fillRect(21,7,3,3);
          g.fillRect(1,6,4,6); g.fillRect(1,20,4,6); g.fillRect(3,11,3,10); g.fillRect(25,11,5,9);
          g.fillStyle = '#cbd5e1'; g.fillRect(8,18,16,3);
        } else {
          g.fillStyle = '#ffffff'; g.fillRect(6,8,19,16); g.fillRect(12,5,9,4); g.fillRect(2,7,5,18); g.fillRect(25,10,5,12);
        }
        g.fillStyle = '#111827'; g.fillRect(24, 13, 2, 2);
      }, false);
    }

    const fishSleek = makeTex(32, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#032429';
      g.fillRect(8,13,16,6); g.fillRect(12,12,8,8); g.fillRect(4,11,4,10); g.fillRect(24,14,4,4);
    }, false);
    const fishChunky = makeTex(32, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#021d1a';
      g.fillRect(8,10,16,12); g.fillRect(11,8,10,16); g.fillRect(3,10,5,12); g.fillRect(24,12,4,8);
    }, false);
    const fishCatfish = makeTex(32, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#0b1b1c';
      g.fillRect(6,11,16,10); g.fillRect(20,9,6,14); g.fillRect(2,13,4,6);
      g.fillRect(26,8,4,2); g.fillRect(26,22,4,2);
    }, false);
    const fishEel = makeTex(32, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#042f40';
      g.fillRect(2,14,8,4); g.fillRect(9,12,8,4); g.fillRect(16,15,8,4); g.fillRect(23,13,7,5);
      g.fillStyle='#22f7e0'; g.fillRect(6,15,20,1);
    }, false);
    const fishGiant = makeTex(32, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#19092b';
      g.fillRect(7,9,18,14); g.fillRect(12,6,8,3); g.fillRect(2,8,5,16); g.fillRect(25,11,5,10);
      g.fillStyle='#ffd166'; g.fillRect(12,15,10,2);
    }, false);
    const fishLegendary = makeTex(32, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#091424';
      g.fillRect(6,11,19,10); g.fillRect(11,8,3,3); g.fillRect(16,7,4,4);
      g.fillRect(2,7,4,6); g.fillRect(2,19,4,6); g.fillRect(4,12,3,8); g.fillRect(25,12,5,8);
      g.fillStyle='rgba(45, 212, 191, 0.42)'; g.fillRect(14,15,3,1); g.fillRect(20,15,2,1);
    }, false);

    const bird = makeTex(16, (g, s) => {
      g.clearRect(0,0,s,s); g.fillStyle='#3b2416';
      g.fillRect(2,6,4,2); g.fillRect(6,8,4,3); g.fillRect(10,6,4,2);
    }, false);

    const tent = makeTex(64, (g, s) => {
      g.fillStyle = '#e6d2ad'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#d4b886';
      for (let x = 0; x < s; x += 8) g.fillRect(x, 0, 2, s);
      g.fillStyle = '#9b3d24'; g.fillRect(0, 48, s, 6);
      g.fillStyle = '#1e3a5f'; g.fillRect(0, 55, s, 4);
      g.fillStyle = '#eab308';
      for (let x = 2; x < s; x += 8) g.fillRect(x, 50, 4, 2);
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, 59, s, 5);
    });

    const tentDark = makeTex(32, (g, s) => {
      g.fillStyle = '#241612'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#38221c'; g.fillRect(4, 4, s - 8, s - 8);
    }, false);

    const stone = makeTex(32, (g, s) => {
      g.fillStyle = '#4a4e54'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#686e75'; g.fillRect(2, 2, 12, 10); g.fillRect(16, 14, 12, 12);
      g.fillStyle = '#2b2e33'; g.fillRect(0, 14, s, 2); g.fillRect(14, 0, 2, s);
    });

    function makeFlameTex(alt) {
      return makeTex(32, (g, s) => {
        g.clearRect(0, 0, s, s);
        const ox = alt ? 2 : -2;
        g.fillStyle = '#ef4444';
        g.beginPath(); g.moveTo(6, 30); g.lineTo(10, 14); g.lineTo(16 + ox, 3); g.lineTo(22, 14); g.lineTo(26, 30); g.closePath(); g.fill();
        g.fillStyle = '#f97316';
        g.beginPath(); g.moveTo(8, 30); g.lineTo(12, 16); g.lineTo(16 - ox, 7); g.lineTo(20, 16); g.lineTo(24, 30); g.closePath(); g.fill();
        g.fillStyle = '#facc15';
        g.beginPath(); g.moveTo(11, 30); g.lineTo(13, 20); g.lineTo(16, 12); g.lineTo(19, 20); g.lineTo(21, 30); g.closePath(); g.fill();
        g.fillStyle = '#fef9c3'; g.fillRect(14, 22, 4, 8);
      }, false);
    }

    const robotArmor = makeTex(64, (g, s) => {
      g.fillStyle = '#cfd6dc'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#58697a'; g.fillRect(0, 20, s, 22);
      g.fillStyle = '#3c4a59'; g.fillRect(0, 42, s, 22);
      g.fillStyle = '#1b242e';
      g.fillRect(0, 19, s, 2); g.fillRect(0, 41, s, 2);
      g.fillRect(20, 0, 2, s); g.fillRect(44, 0, 2, s);
      g.fillStyle = '#c88a36';
      g.fillRect(4, 4, 5, 5); g.fillRect(25, 4, 5, 5); g.fillRect(49, 4, 5, 5);
      g.fillRect(0, 38, s, 3);
      g.fillStyle = '#8c561a';
      g.fillRect(6, 26, 4, 4); g.fillRect(52, 26, 4, 4);
      g.fillStyle = 'rgba(180, 95, 52, 0.22)';
      g.fillRect(0, 54, s, 10);
    });

    const robotCore = makeTex(32, (g, s) => {
      g.fillStyle = '#1a232e'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#0891b2'; g.fillRect(3, 3, s - 6, s - 6);
      g.fillStyle = '#22f7e0'; g.fillRect(6, 6, s - 12, s - 12);
      g.fillStyle = '#cffafe'; g.fillRect(10, 10, s - 20, s - 20);
    }, false);

    const robotScarf = makeTex(32, (g, s) => {
      g.fillStyle = '#b91c1c'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#dc2626'; g.fillRect(0, 4, s, 10);
      g.fillStyle = '#991b1b'; g.fillRect(0, 18, s, 4);
      g.fillStyle = '#eab308'; g.fillRect(0, 26, s, 4);
    });

    const shopIcon = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#0f172a'; g.fillRect(2, 3, 28, 20); g.fillRect(12, 23, 8, 5);
      g.fillStyle = '#22f7e0'; g.fillRect(3, 4, 26, 2); g.fillRect(3, 20, 26, 2);
      g.fillStyle = '#1e293b'; g.fillRect(4, 6, 24, 14);
      g.fillStyle = '#fbbf24';
      g.fillRect(12, 8, 8, 10); g.fillRect(10, 10, 12, 6);
      g.fillStyle = '#fef08a'; g.fillRect(14, 11, 4, 4);
    }, false);

    const walkRing = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.strokeStyle = '#22f7e0'; g.lineWidth = 3;
      g.beginPath(); g.arc(16, 16, 12, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#fef08a'; g.fillRect(14, 14, 4, 4);
    }, false);

    const sun = makeTex(64, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = 'rgba(251, 146, 60, 0.32)'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(253, 224, 71, 0.58)'; g.beginPath(); g.arc(32, 32, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fde047'; g.beginPath(); g.arc(32, 32, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fffbeb'; g.beginPath(); g.arc(32, 32, 10, 0, Math.PI * 2); g.fill();
    }, false);

    const moon = makeTex(64, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = 'rgba(125, 211, 252, 0.28)'; g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#bae6fd'; g.beginPath(); g.arc(32, 32, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f0f9ff'; g.beginPath(); g.arc(32, 32, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#93c5fd'; g.fillRect(26, 25, 4, 4); g.fillRect(35, 34, 3, 3); g.fillRect(28, 37, 2, 2);
    }, false);

    const cloud = makeTex(64, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#e2c6a6';
      g.fillRect(10, 34, 44, 12); g.fillRect(18, 26, 28, 12);
      g.fillStyle = '#fff7ed';
      g.fillRect(14, 30, 36, 10); g.fillRect(20, 22, 24, 12); g.fillRect(26, 18, 12, 8);
    }, false);

    const star = makeTex(16, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#e0f2fe'; g.fillRect(7, 2, 2, 12); g.fillRect(2, 7, 12, 2);
      g.fillStyle = '#ffffff'; g.fillRect(6, 6, 4, 4);
    }, false);

    const shadow = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      const gr = g.createRadialGradient(16, 16, 2, 16, 16, 15);
      gr.addColorStop(0, 'rgba(10, 6, 14, 0.58)');
      gr.addColorStop(0.65, 'rgba(10, 6, 14, 0.28)');
      gr.addColorStop(1, 'rgba(10, 6, 14, 0.0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }, false);

    const glowOrb = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
      gr.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      gr.addColorStop(0.45, 'rgba(255, 255, 255, 0.35)');
      gr.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }, false);

    const fakeAlert = makeTex(16, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.fillRect(4, 1, 8, 5); g.fillRect(9, 4, 4, 5); g.fillRect(6, 7, 5, 4); g.fillRect(6, 12, 4, 3);
      g.fillStyle = '#fbbf24';
      g.fillRect(5, 2, 6, 3); g.fillRect(10, 4, 2, 4); g.fillRect(7, 8, 3, 2); g.fillRect(7, 13, 2, 2);
      g.fillStyle = '#fef9c3';
      g.fillRect(6, 2, 4, 1); g.fillRect(10, 5, 1, 2);
    }, false);

    const bobberStripe = makeTex(16, (g, s) => {
      g.fillStyle = '#ef4444'; g.fillRect(0, 0, s, 7);
      g.fillStyle = '#1f2937'; g.fillRect(0, 7, s, 2);
      g.fillStyle = '#ffffff'; g.fillRect(0, 9, s, 7);
    });

    const ruinStone = makeTex(64, (g, s) => {
      g.fillStyle = '#6e6259'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#8c7a6b'; g.fillRect(2, 2, 28, 26); g.fillRect(34, 34, 28, 28);
      g.fillStyle = '#524842';
      g.fillRect(0, 30, s, 3); g.fillRect(31, 0, 3, s);
      for (let i = 0; i < 42; i++) {
        g.fillStyle = i % 3 === 0 ? '#453c36' : (i % 5 === 0 ? '#4a5e44' : '#9c8a78');
        g.fillRect((i * 19) % s, (i * 29) % s, 3, 2);
      }
      g.fillStyle = '#3e3530';
      g.fillRect(8, 12, 16, 2); g.fillRect(40, 44, 16, 2);
    });

    const ancientBronze = makeTex(32, (g, s) => {
      g.fillStyle = '#6e5233'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#8f6b40'; g.fillRect(2, 2, s - 4, s - 4);
      g.fillStyle = '#3b7068';
      g.fillRect(3, 5, 7, 5); g.fillRect(20, 18, 8, 6); g.fillRect(10, 24, 5, 4);
      g.fillStyle = '#3d2a16';
      g.fillRect(0, 15, s, 2); g.fillRect(4, 4, 2, 2); g.fillRect(26, 4, 2, 2);
    });

    const vaultAbyss = makeTex(32, (g, s) => {
      g.fillStyle = '#070b12'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#0c1b26'; g.fillRect(4, 4, s - 8, s - 8);
      g.fillStyle = '#145c63';
      g.fillRect(6, 15, 20, 2); g.fillRect(15, 6, 2, 20);
    });

    const mossRock = makeTex(64, (g, s) => {
      g.fillStyle = '#4c4a46'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#5e5952'; g.fillRect(2, 2, 26, 22); g.fillRect(34, 30, 26, 26);
      g.fillStyle = '#363431';
      for (let x = 6; x < s; x += 14) g.fillRect(x, 0, 2, s);
      g.fillStyle = '#2d4a2b'; g.fillRect(0, 0, 22, 18); g.fillRect(26, 22, 28, 18);
      g.fillStyle = '#3e6138'; g.fillRect(4, 3, 14, 10); g.fillRect(30, 26, 18, 10);
      g.fillStyle = '#233b25'; g.fillRect(8, 42, 26, 14);
    });

    const skyDay = makeTex(64, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, '#465873');
      gr.addColorStop(0.45, '#8b7f82');
      gr.addColorStop(0.78, '#cfa076');
      gr.addColorStop(1.0, '#d9a97c');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }, false);

    const skyNight = makeTex(64, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, '#050a18');
      gr.addColorStop(0.5, '#0d1b33');
      gr.addColorStop(1.0, '#1d3552');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }, false);

    const distantHaze = makeTex(64, (g, s) => {
      g.fillStyle = '#785e54'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#665048'; g.fillRect(0, 20, s, 14); g.fillRect(0, 48, s, 16);
      g.fillStyle = '#8a6f62'; g.fillRect(0, 6, s, 8); g.fillRect(0, 36, s, 6);
    });

    const lightShaft = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      const gr = g.createLinearGradient(0, 0, s, 0);
      gr.addColorStop(0.0, 'rgba(255, 240, 195, 0.0)');
      gr.addColorStop(0.5, 'rgba(255, 240, 195, 0.44)');
      gr.addColorStop(1.0, 'rgba(255, 240, 195, 0.0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      const vg = g.createLinearGradient(0, 0, 0, s);
      vg.addColorStop(0.0, 'rgba(255, 240, 195, 0.35)');
      vg.addColorStop(1.0, 'rgba(255, 240, 195, 0.0)');
      g.fillStyle = vg; g.fillRect(0, 0, s, s);
    }, false);

    const rope = makeTex(16, (g, s) => {
      g.fillStyle = '#735634'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#9c7b52';
      for (let i = 0; i < s; i += 4) g.fillRect(i, 0, 2, s);
      g.fillStyle = '#bca074';
      for (let i = 0; i < s; i += 4) g.fillRect(i, i, 2, 2);
    });

    const techTwitch = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.fillRect(14, 2, 10, 8); g.fillRect(10, 8, 12, 8); g.fillRect(14, 14, 10, 8); g.fillRect(10, 20, 8, 10);
      g.fillStyle = '#ffffff';
      g.fillRect(15, 3, 7, 6); g.fillRect(12, 9, 8, 6); g.fillRect(15, 15, 7, 6); g.fillRect(12, 21, 4, 7);
    }, false);

    const techDouble = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.fillRect(6, 9, 20, 7); g.fillRect(11, 3, 10, 7);
      g.fillRect(6, 20, 20, 7); g.fillRect(11, 15, 10, 6);
      g.fillStyle = '#ffffff';
      g.fillRect(8, 10, 16, 4); g.fillRect(13, 5, 6, 6);
      g.fillRect(8, 21, 16, 4); g.fillRect(13, 17, 6, 5);
    }, false);

    const techDrop = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.fillRect(6, 5, 20, 7); g.fillRect(11, 11, 10, 6);
      g.fillRect(6, 16, 20, 7); g.fillRect(11, 22, 10, 7);
      g.fillStyle = '#ffffff';
      g.fillRect(8, 6, 16, 4); g.fillRect(13, 10, 6, 5);
      g.fillRect(8, 17, 16, 4); g.fillRect(13, 21, 6, 6);
    }, false);

    const techStopGo = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#140b0e';
      g.fillRect(3, 12, 8, 8); g.fillRect(12, 16, 8, 10); g.fillRect(21, 12, 8, 8);
      g.fillRect(7, 8, 18, 6);
      g.fillStyle = '#ffffff';
      g.fillRect(5, 14, 4, 4); g.fillRect(14, 18, 4, 6); g.fillRect(23, 14, 4, 4);
      g.fillRect(9, 10, 14, 3);
    }, false);

    function makeFishSpeciesAssets(spId) {
      const specs = {
        lambari:         { body:'sleek',     top:'#38bdf8', mid:'#bae6fd', bot:'#f8fafc', fin:'#0284c7', accent:'#ef4444', eye:'#fde047', pattern:'stripe', swim:'#06323a', em:0 },
        trout:           { body:'sleek',     top:'#4d7c4f', mid:'#cbd5e1', bot:'#f8fafc', fin:'#fb7185', accent:'#ec4899', eye:'#fef08a', pattern:'rainbow', swim:'#052b2d', em:0 },
        tilapia:         { body:'chunky',    top:'#4d5e3a', mid:'#849b68', bot:'#d9e2c8', fin:'#b91c1c', accent:'#364428', eye:'#fbbf24', pattern:'bars', swim:'#05241e', em:0 },
        bass:            { body:'chunky',    top:'#166534', mid:'#4ade80', bot:'#ecfccb', fin:'#15803d', accent:'#143820', eye:'#f59e0b', pattern:'blotch', swim:'#042117', em:0 },
        carp:            { body:'chunky',    top:'#b45309', mid:'#f59e0b', bot:'#fef3c7', fin:'#ef4444', accent:'#dc2626', eye:'#fef08a', pattern:'scales', swim:'#241b08', em:0 },
        catfish:         { body:'catfish',   top:'#4a3525', mid:'#856144', bot:'#d6bfa6', fin:'#5c3d28', accent:'#facc15', eye:'#fef08a', pattern:'whiskers', swim:'#14120e', em:0 },
        sand_trout:      { body:'chunky',    top:'#9a3412', mid:'#ea580c', bot:'#fed7aa', fin:'#7c2d12', accent:'#facc15', eye:'#22f7e0', pattern:'mineral', swim:'#29140c', em:1 },
        dorado:          { body:'sleek',     top:'#b45309', mid:'#facc15', bot:'#fef9c3', fin:'#dc2626', accent:'#f97316', eye:'#fef08a', pattern:'gold', swim:'#261c07', em:0 },
        rune_eel:        { body:'eel',       top:'#0f172a', mid:'#1e3a5f', bot:'#334155', fin:'#0891b2', accent:'#22f7e0', eye:'#cffafe', pattern:'runes', swim:'#04293a', em:1 },
        pirarucu:        { body:'giant',     top:'#334155', mid:'#64748b', bot:'#cbd5e1', fin:'#991b1b', accent:'#ef4444', eye:'#fbbf24', pattern:'armor', swim:'#180c24', em:1 },
        ether_manta:     { body:'manta',     top:'#1e3a8a', mid:'#38bdf8', bot:'#e0f2fe', fin:'#0284c7', accent:'#22f7e0', eye:'#fef08a', pattern:'manta', swim:'#0a244d', em:1 },
        bronze_nautilus: { body:'nautilus',  top:'#78350f', mid:'#b45309', bot:'#d6b37c', fin:'#3b7068', accent:'#22f7e0', eye:'#cffafe', pattern:'nautilus', swim:'#2b1e10', em:1 },
        abyss_lantern:   { body:'lantern',   top:'#1e1b4b', mid:'#312e81', bot:'#475569', fin:'#4338ca', accent:'#22f7e0', eye:'#fde047', pattern:'lantern', swim:'#0f1029', em:1 },
        leviathan:       { body:'legendary', top:'#78350f', mid:'#eab308', bot:'#fef08a', fin:'#b91c1c', accent:'#22f7e0', eye:'#fef08a', pattern:'crest', swim:'#141a24', em:1 },
        stone_guardian:  { body:'legendary', top:'#4c4a46', mid:'#8c7a6b', bot:'#b8a898', fin:'#6e5233', accent:'#22f7e0', eye:'#cffafe', pattern:'golem', swim:'#0c1e24', em:1 }
      };
      const cfg = specs[spId] || specs.lambari;

      const drawProfile = (g, frame, silOnly) => {
        g.clearRect(0, 0, 64, 64);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
        const wag = frame === 1 ? 2 : -1;
        const finLift = frame === 1 ? -1 : 1;
        const out = silOnly ? '#101c3d' : '#140b0e';

        const drawBody = (x, y, w, h, cTop, cMid, cBot) => {
          px(x - 2, y - 2, w + 4, h + 4, out);
          if (silOnly) { px(x, y, w, h, '#1d3266'); px(x + 2, y + 2, w - 4, 2, '#2d4b94'); return; }
          const tH = Math.max(2, Math.floor(h * 0.34));
          const bH = Math.max(2, Math.floor(h * 0.28));
          px(x, y, w, h, cMid);
          px(x, y, w, tH, cTop);
          px(x, y + h - bH, w, bH, cBot);
          px(x + 2, y + tH, w - 4, 2, cTop);
        };

        if (cfg.body === 'manta') {
          // Diamond-winged Ether Manta with sweeping wingtips, cephalic horns & rune whip tail
          px(4, 30 + wag, 16, 4, out);
          px(18, 22, 28, 20, out);
          px(24, 12 + finLift, 16, 40 - finLift * 2, out);
          px(45, 25, 9, 14, out);
          px(52, 23, 5, 4, out); px(52, 37, 5, 4, out);
          if (silOnly) {
            px(5, 31 + wag, 14, 2, '#1d3266');
            px(20, 24, 25, 16, '#1d3266');
            px(26, 14 + finLift, 12, 36 - finLift * 2, '#2d4b94');
            return;
          }
          px(5, 31 + wag, 14, 2, cfg.fin);
          px(6, 31 + wag, 4, 2, cfg.accent);
          px(20, 24, 26, 16, cfg.mid);
          px(26, 14 + finLift, 12, 36 - finLift * 2, cfg.top);
          px(28, 17 + finLift, 8, 30 - finLift * 2, cfg.mid);
          px(46, 27, 7, 10, cfg.bot);
          px(52, 24, 4, 2, cfg.accent); px(52, 38, 4, 2, cfg.accent);
          px(28, 29, 10, 6, '#0891b2'); px(30, 30, 6, 4, cfg.accent); px(32, 31, 2, 2, '#cffafe');
          px(48, 27, 3, 3, cfg.eye); px(48, 34, 3, 3, cfg.eye);
          return;
        }

        if (cfg.body === 'nautilus') {
          // Spiral Bronze Nautilus shell + steampunk verdigris plates & articulated tentacles
          px(8, 13, 32, 34, out);
          px(13, 9, 22, 42, out);
          for (let ti = 0; ti < 4; ti++) px(36, 20 + ti * 7 + (ti % 2 ? wag : -wag), 22, 4, out);
          if (silOnly) {
            px(10, 15, 28, 30, '#1d3266');
            px(15, 11, 18, 38, '#2d4b94');
            for (let ti = 0; ti < 4; ti++) px(38, 21 + ti * 7 + (ti % 2 ? wag : -wag), 18, 2, '#1d3266');
            return;
          }
          px(10, 15, 28, 30, cfg.mid);
          px(15, 11, 18, 38, cfg.top);
          px(16, 17, 16, 22, cfg.bot);
          px(19, 21, 10, 14, cfg.mid);
          px(21, 24, 6, 8, '#0891b2'); px(22, 26, 4, 4, cfg.accent);
          px(12, 22, 4, 4, cfg.fin); px(24, 13, 4, 4, cfg.fin);
          for (let ti = 0; ti < 4; ti++) {
            const ty = 21 + ti * 7 + (ti % 2 ? wag : -wag);
            px(37, ty, 19, 2, ti % 2 === 0 ? cfg.bot : '#9c7853');
            px(52, ty, 4, 2, cfg.accent);
          }
          px(37, 23, 5, 5, '#140b0e'); px(38, 24, 3, 3, cfg.eye);
          return;
        }

        if (cfg.body === 'lantern') {
          // Humpbacked Abyssal Lanternfish + toothed jaw + arching rune angler lure ahead of snout!
          px(6, 25 + wag, 11, 14, out);
          px(15, 19, 30, 26, out);
          px(22, 13 + finLift, 12, 8, out);
          // Arching antenna & bulb
          px(38, 12, 16, 4, out);
          px(52, 14, 4, 11, out);
          px(50, 23, 8, 8, out);
          if (silOnly) {
            px(7, 27 + wag, 9, 10, '#1d3266');
            px(17, 21, 26, 22, '#1d3266');
            px(39, 13, 14, 2, '#2d4b94');
            px(51, 24, 6, 6, '#2d4b94');
            return;
          }
          px(7, 27 + wag, 9, 10, cfg.fin);
          px(17, 21, 26, 22, cfg.mid);
          px(17, 21, 26, 8, cfg.top);
          px(17, 37, 26, 6, cfg.bot);
          px(23, 15 + finLift, 10, 6, cfg.fin);
          // Fangs & glowing abyssal eye
          px(41, 35, 6, 7, '#140b0e');
          px(42, 35, 2, 3, '#f8fafc'); px(45, 37, 2, 3, '#f8fafc');
          px(35, 25, 5, 5, '#140b0e'); px(36, 26, 3, 3, cfg.eye);
          // Arching illicium + bright cyan-gold rune lure bulb
          px(39, 13, 14, 2, '#67e8f9');
          px(53, 15, 2, 9, '#67e8f9');
          px(51, 24, 6, 6, cfg.accent); px(52, 25, 4, 4, '#fef08a');
          [22, 28, 34].forEach(ox => px(ox, 31, 3, 3, cfg.accent));
          return;
        }

        if (cfg.body === 'eel') {
          const segs = [
            [4, 26 + wag, 14, 8],
            [16, 23 - wag, 15, 9],
            [29, 27 + wag, 15, 9],
            [42, 24 - Math.round(wag * 0.5), 16, 10]
          ];
          segs.forEach(([sx, sy, sw, sh]) => {
            px(sx - 2, sy - 4, sw + 4, sh + 6, out);
            if (!silOnly) px(sx + 2, sy - 3, sw - 4, 3, cfg.fin);
          });
          segs.forEach(([sx, sy, sw, sh]) => drawBody(sx, sy, sw, sh, cfg.top, cfg.mid, cfg.bot));
          if (!silOnly) {
            [9, 21, 34, 46].forEach((rx, idx) => {
              px(rx, 27 + (idx % 2 ? -wag : wag), 4, 2, '#22f7e0');
              px(rx + 1, 27 + (idx % 2 ? -wag : wag), 2, 1, '#cffafe');
            });
            px(52, 26 - Math.round(wag * 0.5), 3, 3, cfg.eye);
          }
          return;
        }

        if (cfg.body === 'catfish') {
          px(4, 24 + wag, 12, 15, out);
          px(26, 17 + finLift, 10, 8, out);
          px(18, 37, 10, 6, out);
          drawBody(12, 24, 28, 15, cfg.top, cfg.mid, cfg.bot);
          drawBody(38, 22, 18, 17, cfg.top, cfg.mid, cfg.bot);
          if (silOnly) {
            px(55, 33, 6, 2, out); px(53, 36, 7, 2, out); px(55, 28, 5, 2, out);
          } else {
            px(5, 25 + wag, 9, 12, cfg.fin);
            px(27, 18 + finLift, 8, 6, cfg.fin);
            px(19, 38, 8, 4, cfg.fin);
            px(55, 33, 6, 2, '#140b0e'); px(56, 33, 5, 1, cfg.accent);
            px(53, 36, 7, 2, '#140b0e'); px(54, 36, 6, 1, cfg.accent);
            px(55, 28, 5, 2, '#140b0e'); px(56, 28, 4, 1, cfg.accent);
            [18, 25, 32, 41].forEach((sx, i) => px(sx, 28 + (i % 2) * 3, 2, 2, cfg.top));
            px(49, 25, 3, 3, '#140b0e'); px(50, 26, 2, 2, cfg.eye);
          }
          return;
        }

        const isSleek = cfg.body === 'sleek';
        const isGiant = cfg.body === 'giant';
        const isLegend = cfg.body === 'legendary';
        const bx = isLegend ? 13 : (isGiant ? 12 : 14);
        const bw = isLegend ? 41 : (isGiant ? 40 : (isSleek ? 36 : 34));
        const by = isSleek ? 24 : (isLegend ? 21 : 20);
        const bh = isSleek ? 14 : (isLegend ? 20 : (isGiant ? 21 : 20));

        // Tail fin
        px(bx - 11, by + 2 + wag, 11, bh - 4, out);
        px(bx - 13, by - 1 + wag, 7, 6, out);
        px(bx - 13, by + bh - 5 + wag, 7, 6, out);
        // Dorsal & pectoral fins
        px(bx + 8, by - 7 + finLift, Math.floor(bw * 0.48), 8, out);
        px(bx + 12, by + bh - 2, 10, 6, out);
        if (silOnly && spId === 'leviathan') {
          [6, 14, 22, 30].forEach(ox => px(bx + ox, by - 9 + finLift, 3, 4, out));
        } else if (silOnly && spId === 'stone_guardian') {
          px(bx + 12, by - 9 + finLift, 16, 4, out);
          px(bx + 4, by + bh - 1, 14, 5, out);
        }

        if (!silOnly) {
          px(bx - 10, by + 3 + wag, 10, bh - 6, cfg.fin);
          px(bx - 12, by + wag, 6, 4, cfg.accent);
          px(bx - 12, by + bh - 4 + wag, 6, 4, cfg.accent);
          px(bx + 9, by - 5 + finLift, Math.floor(bw * 0.44), 6, cfg.fin);
          px(bx + 13, by + bh - 1, 8, 4, cfg.fin);
        }

        // Main body + tapered snout
        drawBody(bx, by, bw, bh, cfg.top, cfg.mid, cfg.bot);
        drawBody(bx + bw - 4, by + 3, 8, bh - 6, cfg.top, cfg.mid, cfg.bot);

        if (!silOnly) {
          if (cfg.pattern === 'stripe') {
            px(bx + 6, by + 6, bw - 8, 2, cfg.accent);
          } else if (cfg.pattern === 'rainbow') {
            px(bx + 4, by + 6, bw - 6, 3, cfg.accent);
            [8, 15, 22, 28].forEach(ox => px(bx + ox, by + 3, 2, 2, '#140b0e'));
          } else if (cfg.pattern === 'bars') {
            [6, 13, 20, 27].forEach(ox => px(bx + ox, by + 2, 3, bh - 6, cfg.accent));
          } else if (cfg.pattern === 'blotch') {
            [5, 11, 18, 24].forEach((ox, i) => px(bx + ox, by + 7 + (i % 2), 4, 4, cfg.accent));
          } else if (cfg.pattern === 'scales' || cfg.pattern === 'gold') {
            [6, 12, 18, 24, 30].forEach((ox, i) => {
              px(bx + ox, by + 6 + (i % 2) * 3, 4, 3, '#fef9c3');
              px(bx + ox + 1, by + 9 + (i % 2) * 3, 3, 2, cfg.accent);
            });
          } else if (cfg.pattern === 'mineral') {
            px(bx + 6, by + 2, 10, 6, '#7c2d12'); px(bx + 18, by + 5, 11, 7, '#b45309');
            px(bx + 10, by + 8, 6, 4, '#facc15');
          } else if (cfg.pattern === 'armor') {
            px(bx + 2, by + 3, 18, bh - 6, '#991b1b');
            px(bx + 4, by + 5, 14, bh - 10, '#ef4444');
            px(bx + 22, by + 2, 12, 7, '#475569');
          } else if (cfg.pattern === 'crest') {
            [6, 14, 22, 30].forEach(ox => {
              px(bx + ox, by - 8 + finLift, 3, 5, '#fef08a');
              px(bx + ox, by + 6, 4, 4, '#b45309');
            });
            px(bx + 16, by + 7, 5, 5, '#22f7e0');
          } else if (cfg.pattern === 'golem') {
            px(bx + 10, by + 2, 2, bh - 4, '#2b2e33');
            px(bx + 24, by + 2, 2, bh - 4, '#2b2e33');
            px(bx + 14, by + 5, 8, 8, '#0891b2');
            px(bx + 16, by + 7, 4, 4, '#22f7e0');
            px(bx + 17, by + 8, 2, 2, '#cffafe');
            px(bx + 4, by + 7, 4, 3, '#22f7e0');
          }
          const ex = bx + bw - 3, ey = by + Math.floor(bh * 0.28);
          px(bx + bw - 9, by + 4, 2, bh - 8, out);
          px(ex, ey, 4, 4, '#140b0e');
          px(ex + 1, ey + 1, 2, 2, cfg.eye);
          px(ex + 1, ey + 1, 1, 1, '#ffffff');
        }
      };

      const makeSwim = (frame) => makeTexRect(64, 64, (g) => {
        g.clearRect(0, 0, 64, 64);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
        const wag = frame === 1 ? 3 : -2;
        const finSway = frame === 1 ? 2 : -1;
        const edgeCol = '#050c18';

        if (spId === 'rune_eel') {
          const segs = [
            [4, 28 + wag, 13, 8],
            [14, 24 - wag, 14, 10],
            [25, 28 + wag, 14, 10],
            [36, 25 - wag, 14, 11],
            [47, 26 + Math.round(wag * 0.4), 13, 12]
          ];
          segs.forEach(([sx, sy, sw, sh]) => px(sx - 2, sy - 2, sw + 4, sh + 4, edgeCol));
          segs.forEach(([sx, sy, sw, sh]) => px(sx, sy, sw, sh, '#0f3f58'));
          segs.forEach(([sx, sy, sw, sh], i) => {
            if (i < 4) px(sx + 3, sy + Math.floor(sh / 2) - 2, 7, 4, '#22f7e0');
          });
          px(55, 28 + Math.round(wag * 0.4), 3, 3, '#cffafe');
          px(55, 34 + Math.round(wag * 0.4), 3, 3, '#cffafe');
          return;
        }

        if (spId === 'catfish') {
          // Broad shovel-head + wide swept pectoral spines + 4 bold whiskers
          const y0 = 21;
          px(6, 26 + wag, 12, 12, edgeCol);
          px(14, 24, 22, 16, edgeCol);
          px(33, y0 - 2, 16, 24, edgeCol);
          px(32, 12 - finSway, 9, 10, edgeCol);
          px(32, 42 + finSway, 9, 10, edgeCol);
          px(4, 25 + wag, 8, 5, '#6b4d32'); px(4, 34 + wag, 8, 5, '#6b4d32');
          px(8, 28 + wag, 10, 8, '#543c26');
          px(15, 25, 21, 14, '#63472d');
          px(34, y0, 14, 20, '#543c26');
          px(34, 14 - finSway, 6, 8, '#7c5b3b');
          px(34, 42 + finSway, 6, 8, '#7c5b3b');
          px(22, 30, 20, 4, '#9c7853');
          // Thick prominent barbels/whiskers
          px(48, 22, 13, 3, '#e7c89b'); px(57, 20, 5, 3, '#fde047');
          px(48, 39, 13, 3, '#e7c89b'); px(57, 41, 5, 3, '#fde047');
          px(47, 26, 9, 2, '#c8aa80');
          px(47, 36, 9, 2, '#c8aa80');
          return;
        }

        if (spId === 'lambari') {
          const x = 16, y = 27, w = 28, h = 10;
          px(x - 10, y + 2 + wag, 10, 6, edgeCol);
          px(x - 13, y - 2 + wag, 6, 4, edgeCol); px(x - 13, y + 8 + wag, 6, 4, edgeCol);
          px(x - 2, y - 2, w + 6, h + 4, edgeCol);
          px(x - 9, y + 3 + wag, 9, 4, '#38bdf8');
          px(x - 12, y - 1 + wag, 5, 3, '#7dd3fc'); px(x - 12, y + 8 + wag, 5, 3, '#7dd3fc');
          px(x, y, w, h, '#286496');
          px(x + w - 1, y + 2, 6, 6, '#286496');
          px(x + 12, y - 4 - finSway, 6, 4, '#60a5fa');
          px(x + 12, y + h + finSway, 6, 4, '#60a5fa');
          px(x + 2, y + 3, w - 3, 4, '#bae6fd');
          return;
        }

        if (spId === 'trout') {
          const x = 14, y = 25, w = 33, h = 13;
          px(x - 10, y + 1 + wag, 11, 11, edgeCol);
          px(x - 2, y - 2, w + 8, h + 4, edgeCol);
          px(x - 9, y + 2 + wag, 10, 9, '#2a6e68');
          px(x, y, w, h, '#215751');
          px(x + 4, y - 1, w - 8, h + 2, '#2b7068');
          px(x + w - 2, y + 2, 7, h - 4, '#215751');
          px(x + 14, y - 5 - finSway, 8, 4, '#41998e');
          px(x + 14, y + h + 1 + finSway, 8, 4, '#41998e');
          px(x + 3, y + 5, w - 5, 3, '#f9a8d4');
          [8, 16, 24].forEach(ox => px(x + ox, y + 2, 3, 3, '#0b2220'));
          return;
        }

        if (spId === 'tilapia') {
          const x = 16, y = 21, w = 29, h = 21;
          px(x - 10, y + 3 + wag, 11, 15, edgeCol);
          px(x - 2, y - 3, w + 7, h + 6, edgeCol);
          px(x - 9, y + 4 + wag, 9, 13, '#993333');
          px(x, y, w, h, '#345c3c');
          px(x + 4, y - 2, w - 8, h + 4, '#44754e');
          px(x + w - 2, y + 4, 7, h - 8, '#345c3c');
          px(x + 11, y - 6 - finSway, 8, 5, '#599665');
          px(x + 11, y + h + 1 + finSway, 8, 5, '#599665');
          [4, 11, 18, 24].forEach(ox => px(x + ox, y + 1, 3, h - 2, '#132618'));
          px(x + 4, y + 9, w - 8, 3, '#a3e635');
          return;
        }

        if (spId === 'bass') {
          const x = 14, y = 23, w = 32, h = 18;
          px(x - 10, y + 2 + wag, 11, 14, edgeCol);
          px(x - 2, y - 3, w + 9, h + 6, edgeCol);
          px(x - 9, y + 3 + wag, 10, 12, '#1a5c39');
          px(x, y, w, h, '#1d6b43');
          px(x + 5, y - 2, w - 10, h + 4, '#248251');
          px(x + w - 2, y + 3, 9, h - 6, '#1d6b43');
          px(x + 15, y - 6 - finSway, 9, 5, '#34a869');
          px(x + 15, y + h + 1 + finSway, 9, 5, '#34a869');
          [6, 13, 21].forEach((ox, i) => px(x + ox, y + 4 + (i % 2) * 4, 4, 5, '#0b2919'));
          px(x + 5, y + 7, w - 7, 3, '#6ee7b7');
          return;
        }

        if (spId === 'carp') {
          const x = 14, y = 21, w = 32, h = 21;
          px(x - 11, y + 2 + wag, 12, 17, edgeCol);
          px(x - 2, y - 3, w + 8, h + 6, edgeCol);
          px(x - 10, y + 3 + wag, 10, 15, '#c2511a');
          px(x, y, w, h, '#8c5116');
          px(x + 4, y - 2, w - 8, h + 4, '#ad661c');
          px(x + w - 2, y + 4, 7, h - 8, '#8c5116');
          px(x + 14, y - 6 - finSway, 8, 5, '#d97724');
          px(x + 14, y + h + 1 + finSway, 8, 5, '#d97724');
          [6, 14, 22].forEach(ox => px(x + ox, y + 7, 5, 6, '#f59e0b'));
          px(x + 8, y + 8, 17, 4, '#fef08a');
          return;
        }

        if (spId === 'sand_trout') {
          const x = 14, y = 23, w = 32, h = 17;
          px(x - 10, y + 2 + wag, 11, 13, edgeCol);
          px(x - 2, y - 3, w + 9, h + 6, edgeCol);
          px(x - 9, y + 3 + wag, 9, 11, '#9a3412');
          px(x, y, w, h, '#752e14');
          px(x + 5, y - 2, w - 10, h + 4, '#963b18');
          px(x + w - 2, y + 3, 8, h - 6, '#752e14');
          px(x + 14, y - 6 - finSway, 8, 5, '#d97706');
          px(x + 14, y + h + 1 + finSway, 8, 5, '#d97706');
          px(x + 7, y + 4, 9, 8, '#f97316');
          px(x + 18, y + 6, 8, 5, '#fde047');
          px(x + 21, y + 7, 3, 3, '#67e8f9');
          return;
        }

        if (spId === 'dorado') {
          const x = 13, y = 24, w = 36, h = 15;
          px(x - 12, y + 1 + wag, 13, 13, edgeCol);
          px(x - 2, y - 3, w + 10, h + 6, edgeCol);
          px(x - 11, y + 2 + wag, 11, 11, '#ef4444');
          px(x - 12, y - 1 + wag, 6, 4, '#f87171'); px(x - 12, y + 12 + wag, 6, 4, '#f87171');
          px(x, y, w, h, '#995c0d');
          px(x + 5, y - 1, w - 10, h + 2, '#ba7110');
          px(x + w - 2, y + 2, 9, h - 4, '#995c0d');
          px(x + 18, y - 6 - finSway, 9, 5, '#f59e0b');
          px(x + 18, y + h + 1 + finSway, 9, 5, '#f59e0b');
          px(x + 4, y + 5, w - 6, 5, '#fef08a');
          return;
        }

        if (spId === 'pirarucu') {
          const x = 11, y = 21, w = 41, h = 21;
          px(x - 11, y + 2 + wag, 12, 17, edgeCol);
          px(x - 2, y - 3, w + 9, h + 6, edgeCol);
          px(x - 10, y + 3 + wag, 11, 15, '#dc2626');
          px(x - 11, y + 5 + wag, 7, 11, '#f87171');
          px(x, y, w, h, '#2c384f');
          px(x + 5, y - 2, w - 10, h + 4, '#3b4a69');
          px(x + w - 2, y + 3, 8, h - 6, '#2c384f');
          px(x + 18, y - 6 - finSway, 10, 5, '#64748b');
          px(x + 18, y + h + 1 + finSway, 10, 5, '#64748b');
          px(x + 4, y + 5, 17, 11, '#b91c1c');
          px(x + 6, y + 7, 13, 7, '#f87171');
          px(x + 24, y + 6, 11, 8, '#64748b');
          px(x + 28, y + 8, 4, 4, '#fca5a5');
          return;
        }

        if (spId === 'ether_manta') {
          // Wide diamond manta wings + rune whip tail
          px(3, 30 + wag, 16, 4, edgeCol);
          px(17, 20, 28, 24, edgeCol);
          px(23, 8 - finSway, 16, 48 + finSway * 2, edgeCol);
          px(43, 24, 12, 16, edgeCol);
          px(4, 31 + wag, 15, 2, '#0284c7');
          px(5, 31 + wag, 5, 2, '#22f7e0');
          px(19, 22, 26, 20, '#1e3a8a');
          px(25, 10 - finSway, 12, 44 + finSway * 2, '#2563eb');
          px(28, 15 - finSway, 6, 34 + finSway * 2, '#38bdf8');
          px(44, 26, 9, 12, '#38bdf8');
          px(52, 24, 4, 3, '#22f7e0'); px(52, 37, 4, 3, '#22f7e0');
          px(28, 29, 9, 6, '#22f7e0'); px(31, 30, 4, 4, '#cffafe');
          return;
        }

        if (spId === 'bronze_nautilus') {
          // Round spiral bronze shell + 4 undulating tentacles
          px(9, 15, 30, 34, edgeCol);
          px(14, 11, 20, 42, edgeCol);
          [20, 27, 34, 41].forEach((ty, i) => px(37, ty + (i % 2 ? wag : -wag), 21, 4, edgeCol));
          px(11, 17, 26, 30, '#8f5216');
          px(16, 13, 16, 38, '#b46b22');
          px(17, 19, 14, 24, '#d9964e');
          px(20, 25, 8, 12, '#0891b2'); px(22, 27, 4, 8, '#22f7e0');
          [21, 28, 35, 42].forEach((ty, i) => {
            px(38, ty + (i % 2 ? wag : -wag), 18, 2, '#e7c89b');
            px(52, ty + (i % 2 ? wag : -wag), 4, 2, '#22f7e0');
          });
          return;
        }

        if (spId === 'abyss_lantern') {
          // Chubby indigo abyssal body + glowing lantern rune bobbing ahead of jaws
          const x = 13, y = 20, w = 28, h = 24;
          px(x - 10, y + 4 + wag, 11, 16, edgeCol);
          px(x - 2, y - 2, w + 6, h + 4, edgeCol);
          px(x + w, 29, 18, 6, edgeCol);
          px(x - 9, y + 5 + wag, 9, 14, '#4338ca');
          px(x, y, w, h, '#1e1b4b');
          px(x + 4, y - 1, w - 8, h + 2, '#312e81');
          px(x + 12, y - 6 - finSway, 7, 5, '#4f46e5');
          px(x + 12, y + h + 1 + finSway, 7, 5, '#4f46e5');
          [8, 16].forEach(ox => px(x + ox, y + 8, 4, 8, '#67e8f9'));
          px(x + w + 1, 31, 11, 2, '#67e8f9');
          px(x + w + 10, 28, 7, 8, '#22f7e0'); px(x + w + 12, 30, 3, 4, '#fef08a');
          return;
        }

        if (spId === 'leviathan') {
          const x = 11, y = 22, w = 43, h = 20;
          px(x - 12, y + 1 + wag, 13, 18, edgeCol);
          px(x - 2, y - 3, w + 10, h + 6, edgeCol);
          px(x - 11, y + 2 + wag, 11, 16, '#991b1b');
          px(x, y, w, h, '#593b14');
          px(x + 5, y - 2, w - 10, h + 4, '#784f1b');
          px(x + w - 2, y + 3, 9, h - 6, '#593b14');
          [10, 20, 31].forEach(ox => {
            px(x + ox, y - 7 - finSway, 6, 6, '#facc15');
            px(x + ox, y + h + 1 + finSway, 6, 6, '#facc15');
          });
          px(x + 8, y + 8, 26, 4, '#fde047');
          px(x + 18, y + 6, 7, 7, '#22f7e0');
          return;
        }

        const x = 11, y = 20, w = 42, h = 23;
        px(x - 11, y + 2 + wag, 12, 19, edgeCol);
        px(x - 2, y - 3, w + 9, h + 6, edgeCol);
        px(x - 10, y + 3 + wag, 11, 17, '#5c554e');
        px(x, y, w, h, '#383d47');
        px(x + 4, y - 2, w - 8, h + 4, '#4a505c');
        px(x + w - 2, y + 3, 8, h - 6, '#383d47');
        px(x + 22, y - 7 - finSway, 11, 6, '#8f6b40');
        px(x + 22, y + h + 1 + finSway, 11, 6, '#8f6b40');
        px(x + 11, y + 2, 2, h - 4, '#14171c');
        px(x + 27, y + 2, 2, h - 4, '#14171c');
        px(x + 15, y + 6, 11, 11, '#0891b2');
        px(x + 17, y + 8, 7, 7, '#22f7e0');
        px(x + 19, y + 10, 3, 3, '#cffafe');
      }, false, false);

      const caught0Obj = makeTexWithUrl(64, (g) => drawProfile(g, 0, false), false);
      const caught1 = makeTexRect(64, 64, (g) => drawProfile(g, 1, false), false, false);
      const silUrl = makeTexWithUrl(64, (g) => drawProfile(g, 0, true), false).url;

      return {
        swim0: makeSwim(0),
        swim1: makeSwim(1),
        caught0: caught0Obj.tex,
        caught1,
        iconUrl: caught0Obj.url,
        silUrl,
        emissive: cfg.em
      };
    }

    function makeLureAssets(lureId) {
      const spriteObj = makeTexWithUrl(48, (g) => {
        g.clearRect(0, 0, 48, 48);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
        // Brass line eye at top
        px(22, 4, 4, 4, '#140b0e'); px(23, 5, 2, 2, '#facc15');
        if (lureId === 'popper') {
          // Red/white cupped popper body + tail feather
          px(10, 17, 26, 15, '#140b0e');
          px(12, 19, 11, 11, '#ef4444'); px(13, 20, 9, 4, '#fca5a5');
          px(23, 19, 11, 11, '#f8fafc'); px(24, 25, 9, 4, '#cbd5e1');
          px(11, 18, 3, 13, '#7f1d1d'); // cupped mouth
          px(15, 21, 3, 3, '#140b0e'); px(16, 22, 2, 2, '#fde047');
          // Tail feather + treble hook
          px(35, 21, 9, 6, '#140b0e'); px(36, 22, 7, 4, '#fbbf24'); px(39, 23, 4, 2, '#ef4444');
          px(21, 32, 3, 7, '#140b0e'); px(18, 37, 8, 3, '#94a3b8'); px(17, 35, 2, 3, '#f8fafc'); px(25, 35, 2, 3, '#f8fafc');
        } else if (lureId === 'minnow') {
          // Streamlined cobalt-silver minnow with diving lip
          px(8, 18, 30, 11, '#140b0e');
          px(10, 20, 26, 4, '#0284c7'); px(12, 20, 22, 2, '#38bdf8');
          px(10, 24, 26, 4, '#e2e8f0');
          [16, 21, 26].forEach(sx => px(sx, 20, 2, 7, '#1e3a8a'));
          px(37, 19, 6, 9, '#140b0e'); px(38, 20, 4, 7, '#38bdf8');
          // Diving lip + eye + treble
          px(5, 24, 5, 6, '#140b0e'); px(6, 25, 3, 4, '#bae6fd');
          px(12, 21, 3, 3, '#140b0e'); px(13, 22, 1, 1, '#fef08a');
          px(21, 29, 3, 7, '#140b0e'); px(18, 34, 8, 3, '#cbd5e1');
        } else if (lureId === 'jigger') {
          // Heavy brass/copper jig head + fiery orange silicone skirt
          px(11, 13, 15, 14, '#140b0e');
          px(13, 15, 11, 10, '#c28836'); px(14, 15, 8, 4, '#fbbf24');
          px(15, 18, 4, 4, '#140b0e'); px(16, 19, 2, 2, '#fef08a');
          px(22, 17, 16, 12, '#140b0e');
          px(24, 19, 12, 3, '#f97316'); px(25, 22, 13, 3, '#ea580c'); px(23, 25, 12, 3, '#facc15');
          px(16, 27, 4, 10, '#140b0e'); px(12, 35, 7, 3, '#e2e8f0'); px(11, 32, 3, 4, '#e2e8f0');
        } else {
          // Ancestral Filgaia Rune Spoon: bronze/obsidian relic with glowing cyan rune core
          px(14, 9, 20, 26, '#140b0e');
          px(16, 11, 16, 22, '#6e5233'); px(17, 12, 14, 20, '#8f6b40');
          px(19, 14, 10, 16, '#0f172a');
          px(21, 16, 6, 12, '#0891b2'); px(22, 18, 4, 8, '#22f7e0'); px(23, 20, 2, 4, '#cffafe');
          px(22, 12, 4, 3, '#fde047');
          px(22, 35, 4, 7, '#140b0e'); px(18, 39, 11, 3, '#facc15'); px(17, 37, 2, 3, '#fef08a'); px(28, 37, 2, 3, '#fef08a');
        }
      }, false);
      return { sprite: spriteObj.tex, iconUrl: spriteObj.url, emissive: lureId === 'rune' ? 1 : 0 };
    }

    const lures = {
      popper: makeLureAssets('popper'),
      minnow: makeLureAssets('minnow'),
      jigger: makeLureAssets('jigger'),
      rune: makeLureAssets('rune')
    };

    const bobberFloat = makeTex(48, (g) => {
      g.clearRect(0, 0, 48, 48);
      const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      // Western brass/red-white floating bobber with antenna
      px(22, 4, 4, 12, '#140b0e'); px(23, 5, 2, 10, '#fde047');
      px(21, 3, 6, 4, '#ef4444');
      px(13, 15, 22, 20, '#140b0e');
      px(15, 17, 18, 8, '#ef4444'); px(16, 18, 7, 4, '#fca5a5');
      px(15, 25, 18, 2, '#1e293b');
      px(15, 27, 18, 6, '#f8fafc'); px(22, 27, 9, 5, '#cbd5e1');
      px(21, 35, 6, 6, '#140b0e'); px(22, 36, 4, 4, '#eab308');
    }, false);

    const tentFlagTex = makeTexRect(32, 16, (g) => {
      g.clearRect(0, 0, 32, 16);
      const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      px(0, 1, 28, 12, '#140b0e');
      px(1, 2, 24, 10, '#1e3a5f');
      px(1, 8, 22, 4, '#b91c1c');
      px(24, 4, 6, 6, '#140b0e'); px(24, 5, 5, 4, '#eab308');
      px(6, 4, 4, 4, '#fde047');
    }, false, false);

    const dropTex = makeTex(16, (g) => {
      g.clearRect(0, 0, 16, 16);
      g.fillStyle = '#bae6fd'; g.fillRect(6, 2, 4, 4); g.fillRect(4, 6, 8, 6); g.fillRect(5, 12, 6, 2);
      g.fillStyle = '#ffffff'; g.fillRect(6, 4, 2, 6);
    }, false);

    const starSpark = makeTex(16, (g) => {
      g.clearRect(0, 0, 16, 16);
      g.fillStyle = '#fef08a'; g.fillRect(7, 1, 2, 14); g.fillRect(1, 7, 14, 2);
      g.fillStyle = '#ffffff'; g.fillRect(5, 5, 6, 6);
    }, false);

    const trophyPlaqueTex = makeTex(32, (g) => {
      g.fillStyle = '#3b2416'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#5c3822'; g.fillRect(2, 2, 28, 28);
      for (let y = 4; y < 30; y += 5) {
        g.fillStyle = '#472a18'; g.fillRect(2, y, 28, 1);
      }
      g.fillStyle = '#c28836'; g.fillRect(1, 1, 30, 2); g.fillRect(1, 29, 30, 2);
      g.fillRect(1, 1, 2, 30); g.fillRect(29, 1, 2, 30);
      g.fillStyle = '#0f2848'; g.fillRect(6, 4, 20, 5);
      g.fillStyle = '#fde047'; g.fillRect(14, 5, 4, 3);
    }, true);

    const guildFlagTex = makeTexRect(32, 16, (g) => {
      g.clearRect(0, 0, 32, 16);
      const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      px(0, 1, 29, 12, '#140b0e');
      px(1, 2, 26, 10, '#78350f');
      px(1, 3, 25, 8, '#d97706');
      px(2, 5, 22, 4, '#facc15');
      px(25, 4, 6, 6, '#140b0e'); px(25, 5, 5, 4, '#22d3ee');
      px(7, 4, 4, 6, '#fffbeb'); px(5, 6, 8, 2, '#fffbeb');
    }, false, false);

    const makeButterfly = (wingOpen) => makeTex(16, (g) => {
      g.clearRect(0, 0, 16, 16);
      g.fillStyle = '#140b0e'; g.fillRect(7, 4, 2, 9);
      if (wingOpen) {
        g.fillStyle = '#fbbf24'; g.fillRect(2, 3, 5, 6); g.fillRect(9, 3, 5, 6);
        g.fillStyle = '#fef08a'; g.fillRect(3, 5, 3, 3); g.fillRect(10, 5, 3, 3);
        g.fillStyle = '#38bdf8'; g.fillRect(3, 9, 4, 4); g.fillRect(9, 9, 4, 4);
      } else {
        g.fillStyle = '#fbbf24'; g.fillRect(5, 3, 2, 8); g.fillRect(9, 3, 2, 8);
      }
    }, false);

    const fishAssets = {};
    ['lambari', 'trout', 'tilapia', 'bass', 'carp', 'catfish', 'sand_trout', 'dorado', 'rune_eel', 'pirarucu', 'ether_manta', 'bronze_nautilus', 'abyss_lantern', 'leviathan', 'stone_guardian']
      .forEach(id => { fishAssets[id] = makeFishSpeciesAssets(id); });

    const heroCharge1 = makeHeroSprite('CHARGE1');
    const heroPull0 = makeHeroSprite('PULL0');
    const reliefCharge1 = makeHeroReliefSprite('CHARGE1');
    const reliefPull0 = makeHeroReliefSprite('PULL0');
    const heroRelief = {
      IDLE0: makeHeroReliefSprite('IDLE0'),
      IDLE1: makeHeroReliefSprite('IDLE1'),
      IDLE2: makeHeroReliefSprite('IDLE2'),
      WALK0: makeHeroReliefSprite('WALK0'),
      WALK1: makeHeroReliefSprite('WALK1'),
      WALK2: makeHeroReliefSprite('WALK2'),
      WALK3: makeHeroReliefSprite('WALK3'),
      AIM: makeHeroReliefSprite('AIM'),
      CHARGE0: makeHeroReliefSprite('CHARGE0'),
      CHARGE1: reliefCharge1,
      CHARGE: reliefCharge1,
      CAST_SWING: makeHeroReliefSprite('CAST_SWING'),
      STRIKE: makeHeroReliefSprite('STRIKE'),
      TWITCH_L: makeHeroReliefSprite('TWITCH_L'),
      TWITCH_R: makeHeroReliefSprite('TWITCH_R'),
      REEL: makeHeroReliefSprite('REEL'),
      PULL0: reliefPull0,
      PULL1: makeHeroReliefSprite('PULL1'),
      PULL: reliefPull0,
      SHOWCASE: makeHeroReliefSprite('SHOWCASE')
    };
    const rods = {
      bamboo: makeRodAssets('bamboo'),
      filgaia: makeRodAssets('filgaia'),
      steam: makeRodAssets('steam'),
      rune: makeRodAssets('rune')
    };

    return {
      sand, ground, runes, wood, water, waterfall, foam, cactus, pine, rust, bucket, lantern,
      mossRock, skyDay, skyNight, distantHaze, lightShaft, rope,
      techTwitch, techDouble, techDrop, techStopGo,
      heroIdle0: makeHeroSprite('IDLE0'),
      heroIdle1: makeHeroSprite('IDLE1'),
      heroIdle2: makeHeroSprite('IDLE2'),
      heroWalk0: makeHeroSprite('WALK0'),
      heroWalk1: makeHeroSprite('WALK1'),
      heroWalk2: makeHeroSprite('WALK2'),
      heroWalk3: makeHeroSprite('WALK3'),
      heroAim: makeHeroSprite('AIM'),
      heroCharge0: makeHeroSprite('CHARGE0'),
      heroCharge1,
      heroCharge: heroCharge1,
      heroCastSwing: makeHeroSprite('CAST_SWING'),
      heroStrike: makeHeroSprite('STRIKE'),
      heroTwitchL: makeHeroSprite('TWITCH_L'),
      heroTwitchR: makeHeroSprite('TWITCH_R'),
      heroReel: makeHeroSprite('REEL'),
      heroPull0,
      heroPull1: makeHeroSprite('PULL1'),
      heroPull: heroPull0,
      heroShowcase: makeHeroSprite('SHOWCASE'),
      heroRelief,
      rods,
      lures,
      bobberFloat,
      tentFlagTex,
      trophyPlaqueTex,
      guildFlagTex,
      dropTex,
      starSpark,
      butterfly0: makeButterfly(true),
      butterfly1: makeButterfly(false),
      fishAssets,
      particle, firefly, alert, fakeAlert, bobberStripe, targetRing, impactStar, dirArrow, reelCue,
      fishSleek, fishChunky, fishCatfish, fishEel, fishGiant, fishLegendary,
      caughtSleek: makeBrightFishTex('sleek'),
      caughtChunky: makeBrightFishTex('chunky'),
      caughtCatfish: makeBrightFishTex('catfish'),
      caughtEel: makeBrightFishTex('eel'),
      caughtGiant: makeBrightFishTex('giant'),
      caughtLegendary: makeBrightFishTex('legendary'),
      bird,
      tent, tentDark, stone,
      flame0: makeFlameTex(false),
      flame1: makeFlameTex(true),
      robotArmor, robotCore, robotScarf, shopIcon, walkRing,
      sun, moon, cloud, star, shadow, glowOrb,
      ruinStone, ancientBronze, vaultAbyss
    };
  }

  window.WildApp.Textures = { createTextures };
})();
