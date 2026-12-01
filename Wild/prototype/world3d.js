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

    function pushQuad(w, h) {
      const hw = w / 2;
      return createMesh([-hw,0,0, hw,0,0, hw,h,0, -hw,0,0, hw,h,0, -hw,h,0], [0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1], [0,1,1,1,1,0,0,1,1,0,0,0], [0,0,0,0,0,0]);
    }

    function pushCenteredQuad(w, h, em = 0) {
      const hw = w / 2, hh = h / 2;
      return createMesh([-hw,-hh,0, hw,-hh,0, hw,hh,0, -hw,-hh,0, hw,hh,0, -hw,hh,0], [0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1], [0,1,1,1,1,0,0,1,1,0,0,0], [em,em,em,em,em,em]);
    }

    const canyonD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(canyonD, 0, -1.8, 0, 26, 0.5, 26, 0.25);
    pushBox(canyonD, -5.5, 1.4, -7.5, 7, 3.6, 5, 0.3);
    pushBox(canyonD, -6.2, 3.5, -8.5, 4.5, 2.2, 3.5, 0.3);
    pushBox(canyonD, 2.2, 1.8, -8.5, 9, 4.2, 4.5, 0.3);
    pushBox(canyonD, -1.3, 1.3, -8.0, 3.2, 3.8, 2.0, 0.3);
    pushBox(canyonD, -8.5, 0.9, -1.0, 4.5, 2.6, 11, 0.3);
    pushBox(canyonD, 5.8, 0.2, 0.5, 6.0, 2.2, 10, 0.3);
    const canyon = createMesh(canyonD.pos, canyonD.norm, canyonD.uv, canyonD.em);

    const groundD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(groundD, 5.8, 1.31, 0.5, 5.9, 9.9, 2);
    pushPlane(groundD, -5.5, 3.21, -7.5, 6.9, 4.9, 2);
    pushPlane(groundD, 2.2, 3.91, -8.5, 8.9, 4.4, 2);
    const ground = createMesh(groundD.pos, groundD.norm, groundD.uv, groundD.em);

    const wfD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(wfD, -1.0, 1.85, -5.98, 1.9, 3.9, 0.45, 0.6, 0.45);
    pushBox(wfD, -1.0, 3.84, -6.38, 1.9, 0.18, 0.9, 0.6, 0.45);
    const waterfall = createMesh(wfD.pos, wfD.norm, wfD.uv, wfD.em);
    const foam = pushCenteredQuad(2.8, 2.2);

    const runeD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(runeD, -4.4, 0.7, -3.5, 1.0, 3.8, 1.0, 0.6, 1.0);
    pushBox(runeD, -4.4, 2.65, -3.5, 1.35, 0.35, 1.35, 0.5, 0.0);
    pushBox(runeD, 1.4, 0.2, -4.8, 1.0, 3.0, 1.0, 0.6, 1.0);
    const runes = createMesh(runeD.pos, runeD.norm, runeD.uv, runeD.em);

    const pierD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(pierD, 2.2, 0.45, 0.0, 3.6, 0.18, 2.2, 0.5);
    pushBox(pierD, 0.65, -0.5, -0.8, 0.24, 2.1, 0.24, 0.5);
    pushBox(pierD, 0.65, -0.5, 0.8, 0.24, 2.1, 0.24, 0.5);
    pushBox(pierD, 2.2, -0.5, -0.8, 0.24, 2.1, 0.24, 0.5);
    pushBox(pierD, 2.2, -0.5, 0.8, 0.24, 2.1, 0.24, 0.5);
    const pier = createMesh(pierD.pos, pierD.norm, pierD.uv, pierD.em);

    const bucketD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(bucketD, 2.35, 0.75, 0.55, 0.52, 0.44, 0.52, 0.8);
    const bucket = createMesh(bucketD.pos, bucketD.norm, bucketD.uv, bucketD.em);

    const rustD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(rustD, 2.2, 4.0, -7.2, 8.5, 0.2, 0.3, 0.5);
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
    addCactus(4.6, 1.31, -2.5, 1.0);
    addCactus(6.4, 1.31, 2.8, 1.2);
    addCactus(-4.8, 3.21, -6.2, 1.1);
    const cacti = createMesh(cactiD.pos, cactiD.norm, cactiD.uv, cactiD.em);

    const trunkD = { pos:[], norm:[], uv:[], em:[] };
    const leafD = { pos:[], norm:[], uv:[], em:[] };
    const addTree = (x, y, z, s = 1) => {
      pushBox(trunkD, x, y + 0.45 * s, z, 0.28 * s, 0.9 * s, 0.28 * s, 1.0);
      pushBox(leafD, x, y + 1.1 * s, z, 1.3 * s, 0.65 * s, 1.3 * s, 0.7);
      pushBox(leafD, x, y + 1.65 * s, z, 0.95 * s, 0.6 * s, 0.95 * s, 0.7);
      pushBox(leafD, x, y + 2.15 * s, z, 0.55 * s, 0.5 * s, 0.55 * s, 0.7);
    };
    addTree(6.1, 1.31, -3.4, 1.15);
    addTree(7.4, 1.31, 0.2, 0.95);
    addTree(-6.8, 3.21, -7.8, 1.2);
    addTree(3.6, 3.91, -8.2, 1.1);
    const trunks = createMesh(trunkD.pos, trunkD.norm, trunkD.uv, trunkD.em);
    const leaves = createMesh(leafD.pos, leafD.norm, leafD.uv, leafD.em);

    const waterD = { pos:[], norm:[], uv:[], em:[] };
    const segs = 12, wS = 16, st = wS / segs;
    for (let ix = 0; ix < segs; ix++) for (let iz = 0; iz < segs; iz++) {
      const x0 = -wS / 2 + ix * st, x1 = x0 + st, z0 = -wS / 2 + iz * st, z1 = z0 + st;
      const pts = [[x0,0,z1,ix*0.5,(iz+1)*0.5],[x1,0,z1,(ix+1)*0.5,(iz+1)*0.5],[x1,0,z0,(ix+1)*0.5,iz*0.5],[x0,0,z0,ix*0.5,iz*0.5]];
      [0,1,2,0,2,3].forEach(k => { waterD.pos.push(pts[k][0],0,pts[k][2]); waterD.norm.push(0,1,0); waterD.uv.push(pts[k][3],pts[k][4]); waterD.em.push(0); });
    }
    const water = createMesh(waterD.pos, waterD.norm, waterD.uv, waterD.em);

    const bobberD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(bobberD, 0, 0, 0, 0.16, 0.22, 0.16, 1.0, 1.0);

    return {
      canyon, ground, waterfall, foam, runes, pier, bucket, rust, lantern,
      cacti, trunks, leaves, water,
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
