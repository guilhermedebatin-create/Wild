window.WildApp = window.WildApp || {};

(function () {
  function createWorld(gl) {
    function createMesh(pos, norm, uv, em) {
      const m = { count: pos.length / 3 };
      const mk = (arr) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
        return b;
      };
      m.vboPos = mk(pos); m.vboNorm = mk(norm); m.vboUv = mk(uv); m.vboEm = mk(em);
      return m;
    }

    function pushBox(a, cx, cy, cz, sx, sy, sz, uvS = 1, em = 0) {
      const hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const faces = [
        {n:[0,0,1],v:[[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]],u:[sx,sy]},
        {n:[0,0,-1],v:[[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]],u:[sx,sy]},
        {n:[0,1,0],v:[[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]],u:[sx,sz]},
        {n:[0,-1,0],v:[[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]],u:[sx,sz]},
        {n:[1,0,0],v:[[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]],u:[sz,sy]},
        {n:[-1,0,0],v:[[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]],u:[sz,sy]}
      ];
      faces.forEach(f => {
        const uvB = [[0,f.u[1]*uvS],[f.u[0]*uvS,f.u[1]*uvS],[f.u[0]*uvS,0],[0,0]];
        [0,1,2,0,2,3].forEach(i => {
          a.pos.push(cx + f.v[i][0], cy + f.v[i][1], cz + f.v[i][2]);
          a.norm.push(f.n[0], f.n[1], f.n[2]);
          a.uv.push(uvB[i][0], uvB[i][1]);
          a.em.push(em);
        });
      });
    }

    function pushPlane(a, cx, cy, cz, sx, sz, uvS = 2) {
      const hx = sx / 2, hz = sz / 2;
      const vs = [[-hx,0,hz],[hx,0,hz],[hx,0,-hz],[-hx,0,-hz]];
      const uvs = [[0,uvS],[uvS,uvS],[uvS,0],[0,0]];
      [0,1,2,0,2,3].forEach(i => {
        a.pos.push(cx + vs[i][0], cy, cz + vs[i][2]);
        a.norm.push(0, 1, 0);
        a.uv.push(uvs[i][0], uvs[i][1]);
        a.em.push(0);
      });
    }

    function pushQuad(w, h, em = 0) {
      const hw = w / 2;
      return createMesh([-hw,0,0, hw,0,0, hw,h,0, -hw,0,0, hw,h,0, -hw,h,0], [0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1], [0,1,1,1,1,0,0,1,1,0,0,0], [em,em,em,em,em,em]);
    }

    function pushCenteredQuad(w, h, em = 0) {
      const hw = w / 2, hh = h / 2;
      return createMesh([-hw,-hh,0, hw,-hh,0, hw,hh,0, -hw,-hh,0, hw,hh,0, -hw,hh,0], [0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1], [0,1,1,1,1,0,0,1,1,0,0,0], [em,em,em,em,em,em]);
    }

    function pushTri(a, p0, p1, p2, uv0, uv1, uv2, em = 0) {
      const ux = p1[0]-p0[0], uy = p1[1]-p0[1], uz = p1[2]-p0[2];
      const vx = p2[0]-p0[0], vy = p2[1]-p0[1], vz = p2[2]-p0[2];
      let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      [p0, p1, p2].forEach((p, idx) => {
        a.pos.push(p[0], p[1], p[2]);
        a.norm.push(nx, ny, nz);
        const uv = idx === 0 ? uv0 : (idx === 1 ? uv1 : uv2);
        a.uv.push(uv[0], uv[1]);
        a.em.push(em);
      });
    }

    const canyonD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(canyonD, 0, -1.9, 0, 38, 0.5, 38, 0.25);
    pushBox(canyonD, -7.8, 1.5, -11.5, 7.6, 3.8, 5.2, 0.3);
    pushBox(canyonD, -8.5, 3.8, -12.5, 5.0, 2.4, 3.8, 0.3);
    pushBox(canyonD, 3.25, 2.0, -12.0, 14.5, 4.4, 4.5, 0.3);
    pushBox(canyonD, -12.2, 1.0, -1.5, 4.4, 2.8, 16.0, 0.3);
    pushBox(canyonD, 7.7, 0.2, 0.5, 7.2, 2.2, 14.0, 0.3);
    const canyon = createMesh(canyonD.pos, canyonD.norm, canyonD.uv, canyonD.em);

    const groundD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(groundD, 7.7, 1.31, 0.5, 7.1, 13.9, 4);
    pushPlane(groundD, -7.8, 3.41, -11.5, 7.5, 5.1, 3);
    pushPlane(groundD, 3.25, 4.21, -12.0, 14.4, 4.4, 3);
    const ground = createMesh(groundD.pos, groundD.norm, groundD.uv, groundD.em);

    const wfD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(wfD, -2.2, 2.0, -9.45, 2.4, 4.3, 0.45, 0.6, 0.45);
    pushBox(wfD, -2.2, 4.18, -9.95, 2.4, 0.2, 1.0, 0.6, 0.45);
    const waterfall = createMesh(wfD.pos, wfD.norm, wfD.uv, wfD.em);
    const foam = pushCenteredQuad(3.4, 2.6);

    const runeD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(runeD, -6.8, 0.7, -5.8, 1.1, 4.0, 1.1, 0.6, 1.0);
    pushBox(runeD, -6.8, 2.75, -5.8, 1.45, 0.35, 1.45, 0.5, 0.0);
    pushBox(runeD, -0.8, 0.2, -7.4, 1.1, 3.2, 1.1, 0.6, 1.0);
    pushBox(runeD, -7.6, 0.1, 2.4, 1.0, 2.6, 1.0, 0.6, 1.0);
    const runes = createMesh(runeD.pos, runeD.norm, runeD.uv, runeD.em);

    const pierD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(pierD, 1.675, 0.45, 0.0, 2.55, 0.18, 2.2, 0.5);
    pushBox(pierD, 0.65, -0.5, -0.85, 0.24, 2.1, 0.24, 0.5);
    pushBox(pierD, 0.65, -0.5, 0.85, 0.24, 2.1, 0.24, 0.5);
    pushBox(pierD, 2.75, -0.5, -0.85, 0.24, 2.1, 0.24, 0.5);
    pushBox(pierD, 2.75, -0.5, 0.85, 0.24, 2.1, 0.24, 0.5);
    [
      [3.07, 0.58, 0.22], [3.30, 0.74, 0.22], [3.53, 0.89, 0.22], [3.76, 1.05, 0.22], [3.98, 1.19, 0.22]
    ].forEach(([sx, sy, sh]) => {
      pushBox(pierD, sx, sy, 0.0, 0.24, sh, 1.9, 0.5);
    });
    pushBox(pierD, 3.55, -0.25, -0.88, 0.22, 2.2, 0.22, 0.5);
    pushBox(pierD, 3.55, -0.25, 0.88, 0.22, 2.2, 0.22, 0.5);
    [-0.98, 0.98].forEach(rz => {
      pushBox(pierD, 2.96, 0.82, rz, 0.10, 0.76, 0.10, 0.5);
      pushBox(pierD, 3.53, 1.15, rz, 0.10, 0.76, 0.10, 0.5);
      pushBox(pierD, 4.08, 1.48, rz, 0.10, 0.76, 0.10, 0.5);
      pushBox(pierD, 3.24, 1.38, rz, 0.62, 0.10, 0.10, 0.5);
      pushBox(pierD, 3.80, 1.68, rz, 0.62, 0.10, 0.10, 0.5);
    });
    const pier = createMesh(pierD.pos, pierD.norm, pierD.uv, pierD.em);

    const bucketD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(bucketD, 2.35, 0.76, 0.55, 0.52, 0.44, 0.52, 0.8);
    pushBox(bucketD, 8.65, 1.56, -0.25, 0.55, 0.50, 0.55, 0.8);
    const bucket = createMesh(bucketD.pos, bucketD.norm, bucketD.uv, bucketD.em);

    const rustD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(rustD, 3.2, 4.3, -10.4, 12.0, 0.22, 0.32, 0.5);
    pushBox(rustD, 0.65, 0.9, -0.9, 0.12, 0.9, 0.12, 0.5);
    const rust = createMesh(rustD.pos, rustD.norm, rustD.uv, rustD.em);

    const lanternD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(lanternD, 0.65, 1.42, -0.9, 0.24, 0.28, 0.24, 1.0, 1.0);
    const lantern = createMesh(lanternD.pos, lanternD.norm, lanternD.uv, lanternD.em);

    const cactiD = { pos:[], norm:[], uv:[], em:[] };
    const addCactus = (x, y, z, s = 1) => {
      pushBox(cactiD, x, y + 0.65 * s, z, 0.26 * s, 1.3 * s, 0.26 * s, 1.0);
      pushBox(cactiD, x - 0.25 * s, y + 0.7 * s, z, 0.28 * s, 0.16 * s, 0.16 * s, 1.0);
      pushBox(cactiD, x - 0.34 * s, y + 0.92 * s, z, 0.16 * s, 0.45 * s, 0.16 * s, 1.0);
      pushBox(cactiD, x + 0.24 * s, y + 0.55 * s, z, 0.26 * s, 0.16 * s, 0.16 * s, 1.0);
      pushBox(cactiD, x + 0.32 * s, y + 0.78 * s, z, 0.16 * s, 0.42 * s, 0.16 * s, 1.0);
    };
    addCactus(4.6, 1.31, -3.5, 1.0);
    addCactus(7.8, 1.31, 4.4, 1.2);
    addCactus(4.4, 1.31, 5.2, 0.9);
    addCactus(-6.4, 3.41, -10.2, 1.1);
    addCactus(6.5, 4.21, -11.0, 1.15);
    const cacti = createMesh(cactiD.pos, cactiD.norm, cactiD.uv, cactiD.em);

    const trunkD = { pos:[], norm:[], uv:[], em:[] };
    const leafD = { pos:[], norm:[], uv:[], em:[] };
    const addTree = (x, y, z, s = 1) => {
      pushBox(trunkD, x, y + 0.45 * s, z, 0.28 * s, 0.9 * s, 0.28 * s, 1.0);
      pushBox(leafD, x, y + 1.1 * s, z, 1.3 * s, 0.65 * s, 1.3 * s, 0.7);
      pushBox(leafD, x, y + 1.65 * s, z, 0.95 * s, 0.6 * s, 0.95 * s, 0.7);
      pushBox(leafD, x, y + 2.15 * s, z, 0.55 * s, 0.5 * s, 0.55 * s, 0.7);
    };
    addTree(6.2, 1.31, -4.4, 1.15);
    addTree(9.6, 1.31, 3.0, 1.0);
    addTree(7.2, 1.31, 5.8, 1.1);
    addTree(-9.0, 3.41, -11.2, 1.25);
    addTree(2.8, 4.21, -11.8, 1.15);
    addTree(8.2, 4.21, -11.5, 1.2);
    const trunks = createMesh(trunkD.pos, trunkD.norm, trunkD.uv, trunkD.em);
    const leaves = createMesh(leafD.pos, leafD.norm, leafD.uv, leafD.em);

    // Tent at (8.75, 1.31, -2.25) rotated toward campfire/pier (-0.77 rad)
    const tentD = { pos:[], norm:[], uv:[], em:[] };
    const tentIntD = { pos:[], norm:[], uv:[], em:[] };
    const tentPoleD = { pos:[], norm:[], uv:[], em:[] };
    const tYaw = -0.77, tCos = Math.cos(tYaw), tSin = Math.sin(tYaw);
    const tPt = (lx, ly, lz) => [8.75 + lx * tCos + lz * tSin, 1.31 + ly, -2.25 - lx * tSin + lz * tCos];
    const tW = 1.25, tH = 1.85, tL = 1.35;
    const fl = tPt(-tW, 0, tL), fr = tPt(tW, 0, tL), ft = tPt(0, tH, tL);
    const bl = tPt(-tW, 0, -tL), br = tPt(tW, 0, -tL), bt = tPt(0, tH, -tL);
    const il = tPt(-tW * 0.78, 0, tL * 0.92), ir = tPt(tW * 0.78, 0, tL * 0.92), it = tPt(0, tH * 0.84, tL * 0.92);
    // Roof left & right slopes (double-sided)
    pushTri(tentD, fl, bl, bt, [0,1],[1,1],[1,0]); pushTri(tentD, fl, bt, ft, [0,1],[1,0],[0,0]);
    pushTri(tentD, fl, bt, bl, [0,1],[1,0],[1,1]); pushTri(tentD, fl, ft, bt, [0,1],[0,0],[1,0]);
    pushTri(tentD, fr, bt, br, [0,1],[1,0],[1,1]); pushTri(tentD, fr, ft, bt, [0,1],[0,0],[1,0]);
    pushTri(tentD, fr, br, bt, [0,1],[1,1],[1,0]); pushTri(tentD, fr, bt, ft, [0,1],[1,0],[0,0]);
    // Rear triangle wall (double-sided)
    pushTri(tentD, bl, br, bt, [0,1],[1,1],[0.5,0]); pushTri(tentD, bl, bt, br, [0,1],[0.5,0],[1,1]);
    // Cozy dark interior doorway
    pushTri(tentIntD, il, ir, it, [0,1],[1,1],[0.5,0]);
    pushTri(tentIntD, il, it, ir, [0,1],[0.5,0],[1,1]);
    // Tent poles & stakes
    pushBox(tentPoleD, ft[0], 1.31 + tH * 0.5, ft[2], 0.08, tH, 0.08, 0.5);
    pushBox(tentPoleD, bt[0], 1.31 + tH * 0.5, bt[2], 0.08, tH, 0.08, 0.5);
    const tent = createMesh(tentD.pos, tentD.norm, tentD.uv, tentD.em);
    const tentInterior = createMesh(tentIntD.pos, tentIntD.norm, tentIntD.uv, tentIntD.em);
    const tentPoles = createMesh(tentPoleD.pos, tentPoleD.norm, tentPoleD.uv, tentPoleD.em);

    // Campfire at (5.75, 1.31, 0.65)
    const fireStoneD = { pos:[], norm:[], uv:[], em:[] };
    const fireLogsD = { pos:[], norm:[], uv:[], em:[] };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pushBox(fireStoneD, 5.75 + Math.cos(a) * 0.54, 1.40, 0.65 + Math.sin(a) * 0.54, 0.26, 0.18, 0.24, 1.0);
    }
    pushBox(fireStoneD, 5.75, 1.33, 0.65, 0.85, 0.06, 0.85, 1.0);
    pushBox(fireLogsD, 5.75, 1.44, 0.65, 0.78, 0.12, 0.14, 0.8);
    pushBox(fireLogsD, 5.75, 1.46, 0.65, 0.14, 0.12, 0.78, 0.8);
    pushBox(fireLogsD, 5.75, 1.50, 0.65, 0.54, 0.11, 0.16, 0.8);
    const campfireStone = createMesh(fireStoneD.pos, fireStoneD.norm, fireStoneD.uv, fireStoneD.em);
    const campfireLogs = createMesh(fireLogsD.pos, fireLogsD.norm, fireLogsD.uv, fireLogsD.em);

    // Wild ARMs 2 Golem/Automaton Shopkeeper (local space around 0,0,0, +Z forward)
    const roboBodyD = { pos:[], norm:[], uv:[], em:[] };
    const roboGlowD = { pos:[], norm:[], uv:[], em:[] };
    const roboScarfD = { pos:[], norm:[], uv:[], em:[] };
    // Feet & legs
    pushBox(roboBodyD, -0.20, 0.08, 0.04, 0.22, 0.16, 0.34, 0.8);
    pushBox(roboBodyD, 0.20, 0.08, 0.04, 0.22, 0.16, 0.34, 0.8);
    pushBox(roboBodyD, -0.20, 0.38, 0.0, 0.18, 0.44, 0.20, 0.8);
    pushBox(roboBodyD, 0.20, 0.38, 0.0, 0.18, 0.44, 0.20, 0.8);
    // Waist & armored Golem chest
    pushBox(roboBodyD, 0, 0.66, 0.0, 0.48, 0.14, 0.36, 0.8);
    pushBox(roboBodyD, 0, 1.02, 0.0, 0.78, 0.58, 0.50, 0.6);
    pushBox(roboBodyD, 0, 1.04, -0.30, 0.44, 0.46, 0.20, 0.8);
    // Shoulder pauldrons & heavy mechanical arms/gauntlets
    pushBox(roboBodyD, -0.50, 1.22, 0.0, 0.28, 0.28, 0.34, 0.8);
    pushBox(roboBodyD, 0.50, 1.22, 0.0, 0.28, 0.28, 0.34, 0.8);
    pushBox(roboBodyD, -0.52, 0.90, 0.08, 0.18, 0.36, 0.20, 0.8);
    pushBox(roboBodyD, 0.52, 0.90, 0.08, 0.18, 0.36, 0.20, 0.8);
    pushBox(roboBodyD, -0.48, 0.66, 0.18, 0.22, 0.18, 0.24, 0.8);
    pushBox(roboBodyD, 0.48, 0.66, 0.18, 0.22, 0.18, 0.24, 0.8);
    // Helm, crown ridge & Wild ARMs 2 twin ear-antennae
    pushBox(roboBodyD, 0, 1.48, 0.02, 0.44, 0.34, 0.42, 0.7);
    pushBox(roboBodyD, 0, 1.68, 0.0, 0.14, 0.10, 0.38, 0.7);
    pushBox(roboBodyD, -0.25, 1.64, -0.02, 0.06, 0.28, 0.06, 1.0);
    pushBox(roboBodyD, 0.25, 1.64, -0.02, 0.06, 0.28, 0.06, 1.0);
    // Glowing cyan Rune core, optical visor, shoulder vents & ARM tablet
    pushBox(roboGlowD, 0, 1.02, 0.265, 0.24, 0.24, 0.04, 1.0, 1.0);
    pushBox(roboGlowD, 0, 1.49, 0.24, 0.34, 0.10, 0.04, 1.0, 1.0);
    pushBox(roboGlowD, -0.50, 1.22, 0.18, 0.10, 0.08, 0.04, 1.0, 1.0);
    pushBox(roboGlowD, 0.50, 1.22, 0.18, 0.10, 0.08, 0.04, 1.0, 1.0);
    pushBox(roboGlowD, -0.46, 0.74, 0.32, 0.18, 0.22, 0.03, 1.0, 1.0);
    // Crimson frontier scarf / poncho collar
    pushBox(roboScarfD, 0, 1.31, 0.02, 0.68, 0.11, 0.56, 0.8);
    pushBox(roboScarfD, 0.19, 1.12, 0.26, 0.22, 0.34, 0.05, 0.8);
    pushBox(roboScarfD, 0, 1.04, -0.29, 0.54, 0.48, 0.06, 0.8);
    const robotBody = createMesh(roboBodyD.pos, roboBodyD.norm, roboBodyD.uv, roboBodyD.em);
    const robotGlow = createMesh(roboGlowD.pos, roboGlowD.norm, roboGlowD.uv, roboGlowD.em);
    const robotScarf = createMesh(roboScarfD.pos, roboScarfD.norm, roboScarfD.uv, roboScarfD.em);

    const waterD = { pos:[], norm:[], uv:[], em:[] };
    const segs = 16, wS = 28, st = wS / segs;
    for (let ix = 0; ix < segs; ix++) for (let iz = 0; iz < segs; iz++) {
      const x0 = -wS / 2 + ix * st, x1 = x0 + st, z0 = -wS / 2 + iz * st, z1 = z0 + st;
      const pts = [[x0,0,z1,ix*0.5,(iz+1)*0.5],[x1,0,z1,(ix+1)*0.5,(iz+1)*0.5],[x1,0,z0,(ix+1)*0.5,iz*0.5],[x0,0,z0,ix*0.5,iz*0.5]];
      [0,1,2,0,2,3].forEach(k => { waterD.pos.push(pts[k][0],0,pts[k][2]); waterD.norm.push(0,1,0); waterD.uv.push(pts[k][3],pts[k][4]); waterD.em.push(0); });
    }
    const water = createMesh(waterD.pos, waterD.norm, waterD.uv, waterD.em);

    const bobberD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(bobberD, 0, 0, 0, 0.16, 0.22, 0.16, 1.0, 1.0);

    // Waterfall Ancient Ruins & Sunken Golem Vault Rim around (-4.3, -7.3)
    const wfRuinsD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(wfRuinsD, -5.65, 1.4, -8.55, 0.85, 4.4, 0.85, 0.45);
    pushBox(wfRuinsD, -2.95, 1.15, -8.55, 0.85, 3.9, 0.85, 0.45);
    pushBox(wfRuinsD, -4.85, 3.65, -8.55, 2.2, 0.52, 0.95, 0.45);
    pushBox(wfRuinsD, -5.6, -0.35, -4.4, 1.35, 0.55, 0.65, 0.5);
    pushBox(wfRuinsD, -2.55, -0.45, -6.5, 0.72, 1.25, 0.72, 0.5);
    pushBox(wfRuinsD, -4.3, -0.65, -8.45, 3.45, 1.65, 0.35, 0.45);
    pushBox(wfRuinsD, -4.3, -0.65, -6.15, 3.45, 1.65, 0.35, 0.45);
    pushBox(wfRuinsD, -5.85, -0.65, -7.30, 0.35, 1.65, 2.65, 0.45);
    pushBox(wfRuinsD, -2.75, -0.65, -7.30, 0.35, 1.65, 2.65, 0.45);
    [[-5.85, -8.45], [-2.75, -8.45], [-5.85, -6.15], [-2.75, -6.15]].forEach(([rx, rz]) => {
      pushBox(wfRuinsD, rx, 0.24, rz, 0.48, 0.26, 0.48, 0.6);
    });
    const waterfallRuins = createMesh(wfRuinsD.pos, wfRuinsD.norm, wfRuinsD.uv, wfRuinsD.em);

    const pitD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(pitD, -4.3, 0.04, -7.3, 2.8, 2.0, 1.0);
    const golemPit = createMesh(pitD.pos, pitD.norm, pitD.uv, pitD.em);

    // Two Sliding Vault Stone Slabs (local space around 0,0,0)
    const makeDoorSlab = () => {
      const d = { pos:[], norm:[], uv:[], em:[] };
      pushBox(d, 0, 0, 0, 1.42, 0.24, 2.05, 0.5);
      pushBox(d, 0, 0.14, -0.86, 1.38, 0.08, 0.22, 0.6);
      pushBox(d, 0, 0.14, 0.86, 1.38, 0.08, 0.22, 0.6);
      return createMesh(d.pos, d.norm, d.uv, d.em);
    };
    const golemDoorL = makeDoorSlab();
    const golemDoorR = makeDoorSlab();

    // Ancient Lever at (-1.65, 0.86, -5.65)
    const lBaseD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(lBaseD, -1.65, -0.45, -5.65, 1.25, 2.40, 1.25, 0.5);
    pushBox(lBaseD, -1.65, 0.82, -5.65, 0.86, 0.16, 0.86, 0.6);
    pushBox(lBaseD, -1.22, 0.35, -5.92, 0.42, 0.90, 0.45, 0.5);
    const leverBase = createMesh(lBaseD.pos, lBaseD.norm, lBaseD.uv, lBaseD.em);

    const lArmD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(lArmD, 0, 0.44, 0, 0.12, 0.88, 0.12, 1.0);
    pushBox(lArmD, 0, 0.72, 0, 0.24, 0.08, 0.18, 1.0);
    const leverArm = createMesh(lArmD.pos, lArmD.norm, lArmD.uv, lArmD.em);

    const lOrbD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(lOrbD, 0, 0.90, 0, 0.22, 0.22, 0.22, 1.0, 1.0);
    const leverOrb = createMesh(lOrbD.pos, lOrbD.norm, lOrbD.uv, lOrbD.em);

    // Colossal Ancient Waterfall Golem (local space around 0,0,0, +Z forward)
    const agBodyD = { pos:[], norm:[], uv:[], em:[] };
    const agTrimD = { pos:[], norm:[], uv:[], em:[] };
    const agRuneD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(agBodyD, 0, 0.75, 0, 1.30, 0.75, 0.90, 0.4);
    pushBox(agBodyD, 0, 1.85, 0, 1.90, 1.45, 1.15, 0.38);
    pushBox(agBodyD, 0, 2.15, -0.58, 1.10, 1.35, 0.35, 0.42);
    pushBox(agBodyD, -1.28, 2.45, 0, 0.76, 0.96, 0.88, 0.45);
    pushBox(agBodyD, -1.28, 3.05, 0, 0.46, 0.34, 0.56, 0.5);
    pushBox(agBodyD, 1.28, 2.28, 0, 0.74, 0.72, 0.84, 0.45);
    pushBox(agBodyD, -1.42, 1.65, 0.08, 0.50, 0.80, 0.52, 0.45);
    pushBox(agBodyD, 1.42, 1.65, 0.08, 0.50, 0.80, 0.52, 0.45);
    pushBox(agBodyD, -1.44, 0.95, 0.22, 0.58, 0.70, 0.60, 0.45);
    pushBox(agBodyD, 1.44, 0.95, 0.22, 0.58, 0.70, 0.60, 0.45);
    pushBox(agBodyD, 0, 2.95, 0.05, 0.88, 0.82, 0.80, 0.45);
    pushBox(agBodyD, -0.28, 3.48, 0.0, 0.22, 0.38, 0.42, 0.5);
    pushBox(agBodyD, 0.28, 3.48, 0.0, 0.22, 0.38, 0.42, 0.5);
    // Oxidized bronze rings & clasps
    pushBox(agTrimD, 0, 2.55, 0.04, 1.45, 0.16, 1.05, 0.8);
    pushBox(agTrimD, 0, 1.12, 0.02, 1.42, 0.18, 0.98, 0.8);
    pushBox(agTrimD, -1.42, 1.30, 0.14, 0.56, 0.14, 0.58, 0.8);
    pushBox(agTrimD, 1.42, 1.30, 0.14, 0.56, 0.14, 0.58, 0.8);
    // Ancient glowing Rune Core, Visor Slit & Shoulder Inlays
    pushBox(agRuneD, 0, 1.92, 0.60, 0.46, 0.46, 0.06, 1.0, 1.0);
    pushBox(agRuneD, 0, 2.96, 0.46, 0.62, 0.14, 0.06, 1.0, 1.0);
    pushBox(agRuneD, -1.28, 2.45, 0.46, 0.20, 0.28, 0.05, 1.0, 1.0);
    pushBox(agRuneD, 1.28, 2.28, 0.44, 0.20, 0.24, 0.05, 1.0, 1.0);
    pushBox(agRuneD, -1.44, 1.05, 0.54, 0.16, 0.42, 0.05, 1.0, 1.0);
    pushBox(agRuneD, 1.44, 1.05, 0.54, 0.16, 0.42, 0.05, 1.0, 1.0);
    const ancientGolemBody = createMesh(agBodyD.pos, agBodyD.norm, agBodyD.uv, agBodyD.em);
    const ancientGolemTrim = createMesh(agTrimD.pos, agTrimD.norm, agTrimD.uv, agTrimD.em);
    const ancientGolemRunes = createMesh(agRuneD.pos, agRuneD.norm, agRuneD.uv, agRuneD.em);

    return {
      canyon, ground, waterfall, foam, runes, pier, bucket, rust, lantern,
      cacti, trunks, leaves, water,
      tent, tentInterior, tentPoles, campfireStone, campfireLogs,
      flameQuad: pushQuad(0.88, 1.05, 1.0),
      robotBody, robotGlow, robotScarf,
      waterfallRuins, golemPit, golemDoorL, golemDoorR,
      leverBase, leverArm, leverOrb,
      ancientGolemBody, ancientGolemTrim, ancientGolemRunes,
      shopIcon: pushQuad(0.55, 0.55, 1.0),
      walkRing: pushCenteredQuad(0.75, 0.75, 1.0),
      skyQuad: pushCenteredQuad(1.0, 1.0, 1.0),
      shadowQuad: pushCenteredQuad(1.0, 1.0, 0.0),
      hero: pushQuad(1.38, 1.62),
      fishQuad: pushQuad(1.0, 0.6),
      fishCenter: pushCenteredQuad(1.0, 0.6),
      birdQuad: pushQuad(0.45, 0.35),
      bobber: createMesh(bobberD.pos, bobberD.norm, bobberD.uv, bobberD.em),
      splashRing: pushCenteredQuad(0.95, 0.95),
      particle: pushCenteredQuad(0.18, 0.18),
      alert: pushQuad(0.45, 0.45),
      impact: pushCenteredQuad(1.3, 1.3, 1.0),
      dirArrow: pushCenteredQuad(0.84, 0.64, 1.0),
      target: pushCenteredQuad(1.36, 1.36, 1.0),
      dynLine: createMesh(new Array(132).fill(0), new Array(132).fill(1), new Array(88).fill(0), new Array(44).fill(1))
    };
  }

  window.WildApp.World = { createWorld };
})();
