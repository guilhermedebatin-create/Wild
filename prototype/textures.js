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

    const sand = makeTex(64, (g, s) => {
      const bands = ['#7d3924','#9b4a2e','#b35e3a','#87422a','#5e2b1c','#a65836'];
      for (let y = 0; y < s; y++) {
        g.fillStyle = bands[Math.floor(y / 6) % bands.length];
        g.fillRect(0, y, s, 1);
        if (y % 12 === 0) {
          g.fillStyle = 'rgba(42, 18, 12, 0.35)';
          g.fillRect(0, y, s, 1);
        }
        for (let x = 0; x < s; x += 2) {
          if ((x * 7 + y * 13) % 11 === 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, y, 2, 1); }
          if (x % 16 === 6 && (y % 9 < 5)) { g.fillStyle = 'rgba(28,12,8,0.25)'; g.fillRect(x, y, 1, 1); }
        }
      }
    });

    const ground = makeTex(64, (g, s) => {
      g.fillStyle = '#c46c3b'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = i % 3 === 0 ? '#9c4e28' : (i % 5 === 0 ? '#5c6b3c' : '#d98852');
        g.fillRect((i * 29) % s, (i * 43) % s, 3, 2);
      }
    });

    const runes = makeTex(64, (g, s) => {
      g.fillStyle = '#4e5b66'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#38434d'; for (let y = 0; y < s; y += 16) g.fillRect(0, y, s, 2);
      g.fillStyle = '#22f7e0';
      g.fillRect(26, 10, 12, 3); g.fillRect(30, 13, 4, 18);
      g.fillRect(22, 24, 20, 3); g.fillRect(26, 36, 12, 12);
    });

    const wood = makeTex(64, (g, s) => {
      g.fillStyle = '#623d24'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 8) {
        g.fillStyle = '#3b2110'; g.fillRect(0, y, s, 2);
        g.fillStyle = '#784c2d'; g.fillRect(0, y + 2, s, 2);
        g.fillStyle = '#54331d'; g.fillRect((y * 5) % s, y + 4, 14, 2);
      }
    });

    const water = makeTex(64, (g, s) => {
      g.fillStyle = '#189c94'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#2dc4b8'; for (let i = 0; i < 24; i++) g.fillRect((i * 19) % s, (i * 11) % s, 10, 2);
      g.fillStyle = '#8bf0e6'; for (let i = 0; i < 10; i++) g.fillRect((i * 27) % s, (i * 23) % s, 5, 1);
    });

    const waterfall = makeTex(64, (g, s) => {
      g.fillStyle = '#2bb8b8'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#72ece8'; for (let x = 0; x < s; x += 6) g.fillRect(x, (x * 7) % 20, 3, 28);
      g.fillStyle = '#e6fffe'; for (let x = 2; x < s; x += 11) g.fillRect(x, (x * 13) % 32, 2, 18);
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

    function makeHeroSprite(pose) {
      return makeTex(64, (g, s) => {
        g.clearRect(0, 0, s, s);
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
        if (isIdle1 || isWalk && (walkIdx === 1 || walkIdx === 3)) bob = 1;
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
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

        // Action speed lines ONLY on cast swing / hook strike (never on SHOWCASE)
        if (isStrike || isCastSwing) {
          px(3, 14, 9, 2, isStrike ? '#fef08a' : '#bae6fd');
          px(2, 21, 7, 2, '#ffffff');
          px(5, 29, 8, 2, '#38bdf8');
        }

        // 4-frame stride steps or brace stance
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

        // Frontier leather boots
        const fBootX = 20 + fStep;
        const bBootX = 34 + bStep;
        px(fBootX, 52, 7, 9, '#5c2c16'); px(fBootX, 52, 3, 7, '#7d3e20'); px(fBootX, 59, 7, 2, '#2a140a');
        px(bBootX, 51, 8, 10, '#4a2311'); px(bBootX + 1, 51, 3, 7, '#6b341a'); px(bBootX, 59, 8, 2, '#2a140a');

        // Denim trousers
        const legX = Math.round(lean * 0.4);
        px(22 + legX + Math.round(fStep * 0.5), 39, 6, 13, '#25334a'); px(23 + legX + Math.round(fStep * 0.5), 39, 2, 11, '#364969');
        px(31 + legX + Math.round(bStep * 0.5), 39, 6, 12, '#1c2638'); px(33 + legX + Math.round(bStep * 0.5), 39, 2, 10, '#2b3b54');

        // Flowing Filgaia duster coat tail
        const tailLen = (isStrike || isCastSwing || isPull) ? 14 : (isIdle1 || isWalk ? 13 : 11);
        px(34 + lean, 33 + bob, tailLen, 12, '#1e3a5f');
        px(35 + lean, 34 + bob, 6, 10, '#294d7d');
        px(34 + lean, 43 + bob, tailLen, 2, '#eab308');
        px(33 + lean, 36 + bob, 3, 8, '#991b1b');

        // Vest, shirt & brass shoulder buckle
        px(23 + lean, 22 + bob, 14, 13, '#1e3a5f');
        px(25 + lean, 22 + bob, 5, 11, '#f3ead8');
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
        px(22 + lean, 4 + bob + hatTilt, 12, 4, '#4a2210');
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
      g.fillRect(4, 11, 24, 10); g.fillRect(9, 7, 14, 18);
      g.fillStyle = '#ffffff';
      g.fillRect(6, 13, 20, 5); g.fillRect(11, 9, 10, 13);
      g.fillStyle = '#140b0e';
      g.fillRect(13, 13, 6, 5);
    }, false);

    const heroCharge1 = makeHeroSprite('CHARGE1');
    const heroPull0 = makeHeroSprite('PULL0');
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
      rods,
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
