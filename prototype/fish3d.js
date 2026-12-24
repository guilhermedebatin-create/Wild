window.WildApp = window.WildApp || {};

// Especialista de Gráficos (wild-graphics) — Modelos 3D procedurais das 27 espécies de Filgaia
(function () {
  const BAND = {
    SCALES: 0,
    FINS: 1,
    BRASS: 2,
    IRON: 3,
    STONE: 4,
    RUNE: 5,
    EYE: 6,
    BELLY: 7
  };

  function bandUV(band, u, v01) {
    const cu = 0.04 + Math.max(0, Math.min(1, u)) * 0.92;
    const vBase = (band * 32) / 256;
    const vSpan = 32 / 256;
    const cv = vBase + 0.016 + Math.max(0, Math.min(1, v01)) * (vSpan - 0.032);
    return [cu, cv];
  }

  function mkFishAcc() {
    return { pos: [], norm: [], uv: [], em: [], col: [], flex: [] };
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpCol(c0, c1, t) {
    return [lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t)];
  }

  function pushVert(a, p, n, uv, col, flex, em) {
    a.pos.push(p[0], p[1], p[2]);
    a.norm.push(n[0], n[1], n[2]);
    a.uv.push(uv[0], uv[1]);
    a.em.push(em);
    a.col.push(col[0], col[1], col[2]);
    a.flex.push(flex);
  }

  function triNormal(p0, p1, p2) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  }

  function pushTri(a, p0, p1, p2, uv0, uv1, uv2, col0, col1, col2, flex0, flex1, flex2, em = 0, customNorms = null) {
    const fn = customNorms ? null : triNormal(p0, p1, p2);
    pushVert(a, p0, customNorms ? customNorms[0] : fn, uv0, col0, flex0, em);
    pushVert(a, p1, customNorms ? customNorms[1] : fn, uv1, col1, flex1, em);
    pushVert(a, p2, customNorms ? customNorms[2] : fn, uv2, col2, flex2, em);
  }

  // Smooth/faceted 3D loft from nose (+X) to tail (-X)
  function pushLoft(a, rings, opts = {}) {
    if (!rings || rings.length < 2) return;
    const nSides = opts.nSides || 8;
    const smooth = opts.smooth !== false;
    const noseTip = opts.noseTip !== undefined ? opts.noseTip : true;
    const tailCap = opts.tailCap !== undefined ? opts.tailCap : true;

    const ringPts = rings.map((r, ri) => {
      const cy = r.cy || 0;
      const cz = r.cz || 0;
      const band = r.band !== undefined ? r.band : BAND.SCALES;
      const bellyBand = r.bellyBand !== undefined ? r.bellyBand : BAND.BELLY;
      const em = r.em || 0;
      const u = rings.length > 1 ? ri / (rings.length - 1) : 0;
      const pts = [];
      for (let k = 0; k < nSides; k++) {
        const ang = (k / nSides) * Math.PI * 2;
        const sa = Math.sin(ang), ca = Math.cos(ang);
        const p = [r.x, cy + sa * r.ry, cz + ca * r.rz];
        const nl = Math.hypot(0, sa / Math.max(0.01, r.ry), ca / Math.max(0.01, r.rz)) || 1;
        const n = [0, (sa / Math.max(0.01, r.ry)) / nl, (ca / Math.max(0.01, r.rz)) / nl];
        let col = r.sideCol || [0.85, 0.85, 0.88];
        let b = band;
        if (sa > 0.28 && r.topCol) col = lerpCol(col, r.topCol, clamp01((sa - 0.28) / 0.62));
        else if (sa < -0.25 && r.bellyCol) {
          const bt = clamp01((-sa - 0.25) / 0.65);
          col = lerpCol(col, r.bellyCol, bt);
          if (bt > 0.55) b = bellyBand;
        }
        const uv = bandUV(b, (u * 2.2) % 1, (k / nSides));
        pts.push({ p, n, uv, col, flex: r.flex || 0, em });
      }
      return pts;
    });

    for (let ri = 0; ri < rings.length - 1; ri++) {
      const r0 = ringPts[ri], r1 = ringPts[ri + 1];
      for (let k = 0; k < nSides; k++) {
        const k2 = (k + 1) % nSides;
        const v00 = r0[k], v01 = r0[k2], v10 = r1[k], v11 = r1[k2];
        const em = Math.max(v00.em, v10.em);
        if (smooth) {
          pushTri(a, v00.p, v01.p, v10.p, v00.uv, v01.uv, v10.uv, v00.col, v01.col, v10.col, v00.flex, v01.flex, v10.flex, em, [v00.n, v01.n, v10.n]);
          pushTri(a, v01.p, v11.p, v10.p, v01.uv, v11.uv, v10.uv, v01.col, v11.col, v10.col, v01.flex, v11.flex, v10.flex, em, [v01.n, v11.n, v10.n]);
        } else {
          pushTri(a, v00.p, v01.p, v10.p, v00.uv, v01.uv, v10.uv, v00.col, v01.col, v10.col, v00.flex, v01.flex, v10.flex, em);
          pushTri(a, v01.p, v11.p, v10.p, v01.uv, v11.uv, v10.uv, v01.col, v11.col, v10.col, v01.flex, v11.flex, v10.flex, em);
        }
      }
    }

    if (noseTip) {
      const fr = rings[0];
      const fPts = ringPts[0];
      const noseX = fr.x + (opts.noseLen !== undefined ? opts.noseLen : Math.max(0.03, fr.ry * 0.55));
      const cNose = [noseX, fr.cy || 0, fr.cz || 0];
      const uvC = bandUV(fr.band !== undefined ? fr.band : BAND.SCALES, 0.05, 0.5);
      const colC = fr.sideCol || [0.85, 0.85, 0.88];
      for (let k = 0; k < nSides; k++) {
        const k2 = (k + 1) % nSides;
        pushTri(a, cNose, fPts[k2].p, fPts[k].p, uvC, fPts[k2].uv, fPts[k].uv, colC, fPts[k2].col, fPts[k].col, 0, fPts[k2].flex, fPts[k].flex, fr.em || 0);
      }
    }
    if (tailCap) {
      const lr = rings[rings.length - 1];
      const lPts = ringPts[ringPts.length - 1];
      const tailX = lr.x - (opts.tailCapLen !== undefined ? opts.tailCapLen : 0.02);
      const cTail = [tailX, lr.cy || 0, lr.cz || 0];
      const uvC = bandUV(lr.band !== undefined ? lr.band : BAND.SCALES, 0.95, 0.5);
      const colC = lr.sideCol || [0.85, 0.85, 0.88];
      for (let k = 0; k < nSides; k++) {
        const k2 = (k + 1) % nSides;
        pushTri(a, cTail, lPts[k].p, lPts[k2].p, uvC, lPts[k].uv, lPts[k2].uv, colC, lPts[k].col, lPts[k2].col, lr.flex || 1, lPts[k].flex, lPts[k2].flex, lr.em || 0);
      }
    }
  }

  // Thick 3D beveled fin blade (never 0-thickness, lit cleanly from all angles)
  function pushFin(a, root0, root1, tip0, tip1, thick, colRoot, colTip, band = BAND.FINS, em = 0, flexR0 = 0.25, flexR1 = 0.45, flexT0 = 0.4, flexT1 = 0.65) {
    // Compute blade normal direction for thickness offset
    const nBase = triNormal(root0, root1, tip0);
    const hz = thick * 0.5;
    const off = (p, s) => [p[0] + nBase[0] * hz * s, p[1] + nBase[1] * hz * s, p[2] + nBase[2] * hz * s];
    const r0L = off(root0, 1), r1L = off(root1, 1), t0L = off(tip0, 0.35), t1L = off(tip1, 0.35);
    const r0R = off(root0, -1), r1R = off(root1, -1), t0R = off(tip0, -0.35), t1R = off(tip1, -0.35);
    const uvR0 = bandUV(band, 0.1, 0.9), uvR1 = bandUV(band, 0.9, 0.9), uvT0 = bandUV(band, 0.2, 0.1), uvT1 = bandUV(band, 0.8, 0.1);
    // Front (+nBase) & Back (-nBase)
    pushTri(a, r0L, r1L, t0L, uvR0, uvR1, uvT0, colRoot, colRoot, colTip, flexR0, flexR1, flexT0, em);
    pushTri(a, r1L, t1L, t0L, uvR1, uvT1, uvT0, colRoot, colTip, colTip, flexR1, flexT1, flexT0, em);
    pushTri(a, r1R, r0R, t0R, uvR1, uvR0, uvT0, colRoot, colRoot, colTip, flexR1, flexR0, flexT0, em);
    pushTri(a, t1R, r1R, t0R, uvT1, uvR1, uvT0, colTip, colRoot, colTip, flexT1, flexR1, flexT0, em);
    // Outer leading/trailing edges
    pushTri(a, r0R, r0L, t0L, uvR0, uvR0, uvT0, colRoot, colRoot, colTip, flexR0, flexR0, flexT0, em);
    pushTri(a, r0R, t0L, t0R, uvR0, uvT0, uvT0, colRoot, colTip, colTip, flexR0, flexT0, flexT0, em);
    pushTri(a, t0L, t1L, t1R, uvT0, uvT1, uvT1, colTip, colTip, colTip, flexT0, flexT1, flexT1, em);
    pushTri(a, t0L, t1R, t0R, uvT0, uvT1, uvT0, colTip, colTip, colTip, flexT0, flexT1, flexT0, em);
    pushTri(a, t1L, r1L, r1R, uvT1, uvR1, uvR1, colTip, colRoot, colRoot, flexT1, flexR1, flexR1, em);
    pushTri(a, t1L, r1R, t1R, uvT1, uvR1, uvT1, colTip, colRoot, colTip, flexT1, flexR1, flexT1, em);
  }

  // Forked / Crescent / Fan 3D Caudal Fin along X/Y at z=0
  function pushTailFork(a, xBase, cy, hTop, hBot, xTip, notchX, thick, colBase, colTip, band = BAND.FINS, em = 0, flexBase = 0.72, flexTip = 1.0) {
    const pB0 = [xBase, cy + 0.04, 0];
    const pB1 = [xBase, cy - 0.04, 0];
    const pN = [notchX, cy, 0];
    const pTop = [xTip, cy + hTop, 0];
    const pBot = [xTip, cy - hBot, 0];
    pushFin(a, pB0, pN, pTop, [lerp(xBase, xTip, 0.72), cy + hTop * 0.55, 0], thick, colBase, colTip, band, em, flexBase, (flexBase + flexTip) * 0.5, flexTip, flexTip * 0.94);
    pushFin(a, pN, pB1, [lerp(xBase, xTip, 0.72), cy - hBot * 0.55, 0], pBot, thick, colBase, colTip, band, em, (flexBase + flexTip) * 0.5, flexBase, flexTip * 0.94, flexTip);
  }

  function rotPt(px, py, pz, rx, ry, rz) {
    let x = px, y = py, z = pz;
    if (rx) { const c = Math.cos(rx), s = Math.sin(rx), ny = y * c - z * s, nz = y * s + z * c; y = ny; z = nz; }
    if (ry) { const c = Math.cos(ry), s = Math.sin(ry), nx = x * c + z * s, nz = -x * s + z * c; x = nx; z = nz; }
    if (rz) { const c = Math.cos(rz), s = Math.sin(rz), nx = x * c - y * s, ny = x * s + y * c; x = nx; y = ny; }
    return [x, y, z];
  }

  function pushBox(a, cx, cy, cz, sx, sy, sz, rx, ry, rz, col, band = BAND.BRASS, em = 0, flexFn = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const faces = [
      { n:[0,0,1],  v:[[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]] },
      { n:[0,0,-1], v:[[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]] },
      { n:[0,1,0],  v:[[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]] },
      { n:[0,-1,0], v:[[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]] },
      { n:[1,0,0],  v:[[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]] },
      { n:[-1,0,0], v:[[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]] }
    ];
    const getFlex = typeof flexFn === 'function' ? flexFn : () => flexFn;
    faces.forEach(f => {
      const n = rotPt(f.n[0], f.n[1], f.n[2], rx, ry, rz);
      const pts = f.v.map(v => {
        const r = rotPt(v[0], v[1], v[2], rx, ry, rz);
        return [cx + r[0], cy + r[1], cz + r[2]];
      });
      const uvs = [bandUV(band, 0.05, 0.92), bandUV(band, 0.95, 0.92), bandUV(band, 0.95, 0.08), bandUV(band, 0.05, 0.08)];
      [0, 1, 2, 0, 2, 3].forEach(i => {
        const p = pts[i];
        pushVert(a, p, n, uvs[i], col, getFlex(p[0], p[1], p[2]), em);
      });
    });
  }

  function pushPrism(a, cx, cy, cz, rx0, rz0, rx1, rz1, h, sides, rx, ry, rz, col, band = BAND.STONE, em = 0, flexFn = 0) {
    const getFlex = typeof flexFn === 'function' ? flexFn : () => flexFn;
    const hy = h * 0.5;
    const bot = [], top = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      const b = rotPt(Math.cos(ang) * rx0, -hy, Math.sin(ang) * rz0, rx, ry, rz);
      const t = rotPt(Math.cos(ang) * rx1, hy, Math.sin(ang) * rz1, rx, ry, rz);
      bot.push([cx + b[0], cy + b[1], cz + b[2]]);
      top.push([cx + t[0], cy + t[1], cz + t[2]]);
    }
    const cB = rotPt(0, -hy, 0, rx, ry, rz), cT = rotPt(0, hy, 0, rx, ry, rz);
    const pB = [cx + cB[0], cy + cB[1], cz + cB[2]];
    const pT = [cx + cT[0], cy + cT[1], cz + cT[2]];
    const uvC = bandUV(band, 0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const uv0 = bandUV(band, i / sides, 0.9), uv1 = bandUV(band, (i + 1) / sides, 0.9);
      const uv2 = bandUV(band, (i + 1) / sides, 0.1), uv3 = bandUV(band, i / sides, 0.1);
      pushTri(a, bot[j], bot[i], top[i], uv1, uv0, uv3, col, col, col, getFlex(...bot[j]), getFlex(...bot[i]), getFlex(...top[i]), em);
      pushTri(a, bot[j], top[i], top[j], uv1, uv3, uv2, col, col, col, getFlex(...bot[j]), getFlex(...top[i]), getFlex(...top[j]), em);
      pushTri(a, pT, top[i], top[j], uvC, uv3, uv2, col, col, col, getFlex(...pT), getFlex(...top[i]), getFlex(...top[j]), em);
      pushTri(a, pB, bot[j], bot[i], uvC, uv1, uv0, col, col, col, getFlex(...pB), getFlex(...bot[j]), getFlex(...bot[i]), em);
    }
  }

  function pushEyes(a, x, y, zOff, r, irisCol = [1.0, 0.88, 0.38], em = 0, flex = 0.02) {
    [-1, 1].forEach(s => {
      pushBox(a, x, y, s * zOff, r * 1.4, r * 1.4, r * 0.65, 0, 0, 0, irisCol, BAND.EYE, em, flex);
    });
  }

  function makeMeshFromAcc(createMesh, a) {
    return createMesh(a.pos, a.norm, a.uv, a.em, null, null, a.col, a.flex);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. COMUNS (8 Espécies) — Silhueta Própria + 1 Detalhe de Filgaia
  // ═══════════════════════════════════════════════════════════════════════════
  function buildLambari(createMesh) {
    const a = mkFishAcc();
    const top = [0.42, 0.62, 0.86], side = [0.88, 0.94, 0.99], bel = [0.97, 0.98, 1.0], fin = [0.76, 0.88, 0.98];
    pushLoft(a, [
      { x:  0.34, ry: 0.055, rz: 0.036, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.18, ry: 0.125, rz: 0.068, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, ry: 0.135, rz: 0.072, flex: 0.25, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.18, ry: 0.098, rz: 0.052, flex: 0.52, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.34, ry: 0.042, rz: 0.025, flex: 0.78, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.06, tailCapLen: 0.02 });
    // Mirrored silver scale ridge tiles along flanks
    [-1, 1].forEach(s => {
      [0.10, -0.02, -0.14].forEach((sx, idx) => {
        pushBox(a, sx, 0.015, s * (0.066 - idx * 0.008), 0.075, 0.048, 0.014, 0, s * 0.08, 0.04, [0.98, 0.99, 1.0], BAND.SCALES, 0.15, 0.12 + idx * 0.16);
      });
      pushFin(a, [0.16, -0.04, s * 0.062], [0.08, -0.06, s * 0.062], [0.01, -0.11, s * 0.18], [-0.05, -0.12, s * 0.16], 0.012, side, fin, BAND.FINS, 0, 0.08, 0.16, 0.22, 0.30);
    });
    pushFin(a, [0.05, 0.125, 0], [-0.11, 0.095, 0], [-0.04, 0.24, 0], [-0.16, 0.20, 0], 0.014, top, fin, BAND.FINS, 0, 0.20, 0.44, 0.28, 0.52);
    pushFin(a, [-0.10, -0.10, 0], [-0.22, -0.075, 0], [-0.16, -0.19, 0], [-0.25, -0.16, 0], 0.012, bel, fin, BAND.FINS, 0, 0.36, 0.58, 0.42, 0.65);
    pushTailFork(a, -0.34, 0, 0.18, 0.18, -0.52, -0.42, 0.016, side, fin, BAND.FINS, 0, 0.78, 1.0);
    pushEyes(a, 0.25, 0.032, 0.054, 0.034, [0.95, 0.98, 1.0]);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'FRANTIC', thrashFreq: 16.5, thrashAmp: 0.13, burstPeriod: 1.45, particles: { tint: [0.84, 0.96, 1.0], count: 5 } }
    };
  }

  function buildRiscafio(createMesh) {
    const a = mkFishAcc();
    const top = [0.18, 0.68, 0.84], side = [0.36, 0.88, 0.94], bel = [0.88, 0.96, 0.98], fin = [0.98, 0.58, 0.22];
    pushLoft(a, [
      { x:  0.40, ry: 0.038, rz: 0.028, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.22, ry: 0.088, rz: 0.054, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, ry: 0.098, rz: 0.058, flex: 0.26, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, ry: 0.074, rz: 0.044, flex: 0.52, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.38, ry: 0.034, rz: 0.022, flex: 0.78, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.08, tailCapLen: 0.02 });
    // Emissive solar copper-orange dorsal stripe & tall sweeping dorsal blade
    pushBox(a, 0.04, 0.096, 0, 0.44, 0.024, 0.028, 0, 0, 0, [1.0, 0.64, 0.22], BAND.RUNE, 0.48, x => clamp01((0.35 - x) / 0.75) * 0.55);
    pushFin(a, [0.12, 0.09, 0], [-0.14, 0.07, 0], [-0.04, 0.29, 0], [-0.24, 0.23, 0], 0.014, [0.96, 0.52, 0.18], [1.0, 0.84, 0.38], BAND.FINS, 0.2, 0.16, 0.46, 0.28, 0.58);
    pushFin(a, [-0.12, -0.075, 0], [-0.26, -0.05, 0], [-0.22, -0.17, 0], [-0.31, -0.14, 0], 0.012, side, fin, BAND.FINS, 0, 0.42, 0.64, 0.5, 0.72);
    [-1, 1].forEach(s => {
      pushFin(a, [0.18, -0.03, s * 0.048], [0.10, -0.045, s * 0.048], [0.02, -0.09, s * 0.16], [-0.06, -0.10, s * 0.14], 0.011, side, fin, BAND.FINS, 0, 0.08, 0.16, 0.22, 0.32);
    });
    pushTailFork(a, -0.38, 0, 0.17, 0.17, -0.56, -0.45, 0.015, side, fin, BAND.FINS, 0.15, 0.78, 1.0);
    pushEyes(a, 0.30, 0.025, 0.042, 0.028, [1.0, 0.82, 0.36]);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'WHIP', thrashFreq: 15.0, thrashAmp: 0.125, burstPeriod: 1.65, particles: { tint: [1.0, 0.76, 0.36], count: 5 } }
    };
  }

  function buildTrout(createMesh) {
    const a = mkFishAcc();
    const top = [0.24, 0.52, 0.48], side = [0.76, 0.82, 0.85], bel = [0.95, 0.90, 0.84], fin = [0.88, 0.52, 0.44];
    pushLoft(a, [
      { x:  0.36, ry: 0.080, rz: 0.055, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.18, ry: 0.152, rz: 0.094, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, ry: 0.162, rz: 0.098, flex: 0.25, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.18, ry: 0.118, rz: 0.072, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.35, ry: 0.062, rz: 0.036, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.065, tailCapLen: 0.02 });
    // Copper operculum gill plates & iridescent rainbow flank ribbon
    [-1, 1].forEach(s => {
      pushBox(a, 0.21, 0.005, s * 0.082, 0.085, 0.115, 0.022, 0, s * 0.22, 0, [0.90, 0.56, 0.30], BAND.BRASS, 0, 0.04);
      pushBox(a, -0.02, 0.018, s * 0.090, 0.38, 0.042, 0.016, 0, s * 0.04, 0, [0.98, 0.54, 0.64], BAND.SCALES, 0.12, x => clamp01((0.25 - x) / 0.65) * 0.52);
      pushFin(a, [0.16, -0.06, s * 0.078], [0.06, -0.08, s * 0.078], [0.0, -0.13, s * 0.20], [-0.07, -0.14, s * 0.17], 0.014, [0.85, 0.52, 0.38], fin, BAND.FINS, 0, 0.08, 0.18, 0.22, 0.32);
    });
    // Dorsal fin + trout adipose finlet
    pushFin(a, [0.06, 0.15, 0], [-0.11, 0.12, 0], [-0.01, 0.28, 0], [-0.15, 0.24, 0], 0.018, top, fin, BAND.FINS, 0, 0.22, 0.44, 0.28, 0.52);
    pushFin(a, [-0.22, 0.09, 0], [-0.29, 0.07, 0], [-0.26, 0.15, 0], [-0.31, 0.13, 0], 0.012, top, fin, BAND.FINS, 0, 0.55, 0.68, 0.60, 0.72);
    // Broad fan caudal tail
    pushFin(a, [-0.35, 0.05, 0], [-0.35, -0.05, 0], [-0.51, 0.16, 0], [-0.51, -0.16, 0], 0.020, top, fin, BAND.FINS, 0, 0.76, 0.76, 1.0, 1.0);
    pushEyes(a, 0.29, 0.042, 0.068, 0.036, [0.96, 0.78, 0.42]);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'FRANTIC', thrashFreq: 13.5, thrashAmp: 0.12, burstPeriod: 1.55, particles: { tint: [0.95, 0.78, 0.90], count: 5 } }
    };
  }

  function buildCascudoCampanario(createMesh) {
    const a = mkFishAcc();
    const top = [0.46, 0.34, 0.24], side = [0.64, 0.48, 0.34], bel = [0.80, 0.72, 0.58], br = [0.76, 0.56, 0.32];
    pushLoft(a, [
      { x:  0.35, cy: -0.02, ry: 0.068, rz: 0.115, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.18, cy: -0.01, ry: 0.105, rz: 0.148, flex: 0.06, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.02, cy: -0.01, ry: 0.112, rz: 0.142, flex: 0.20, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, cy: -0.01, ry: 0.088, rz: 0.102, flex: 0.46, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.36, cy:  0.00, ry: 0.052, rz: 0.048, flex: 0.75, topCol: top, sideCol: side, bellyCol: bel }
    ], { nSides: 8, smooth: false, noseLen: 0.06, tailCapLen: 0.02 });
    // Hollow matte-bronze bell-like dorsal armor plates down spine
    [0.14, 0.02, -0.10, -0.22].forEach((px, idx) => {
      pushBox(a, px, 0.102 - idx * 0.012, 0, 0.105, 0.042, 0.17 - idx * 0.025, 0, 0, -0.16, br, BAND.BRASS, 0, 0.08 + idx * 0.14);
    });
    // Short sensory barbels & wide armored pectoral fins
    [-1, 1].forEach(s => {
      pushBox(a, 0.37, -0.05, s * 0.08, 0.11, 0.018, 0.018, 0, s * 0.45, -0.18, br, BAND.BRASS, 0, 0.0);
      pushFin(a, [0.16, -0.06, s * 0.12], [0.02, -0.07, s * 0.12], [0.04, -0.10, s * 0.28], [-0.10, -0.11, s * 0.24], 0.022, br, top, BAND.BRASS, 0, 0.06, 0.18, 0.18, 0.28);
    });
    pushFin(a, [0.02, 0.10, 0], [-0.14, 0.08, 0], [-0.06, 0.24, 0], [-0.19, 0.19, 0], 0.020, br, side, BAND.FINS, 0, 0.20, 0.42, 0.28, 0.50);
    pushTailFork(a, -0.36, 0, 0.15, 0.13, -0.52, -0.45, 0.020, br, side, BAND.FINS, 0, 0.75, 1.0);
    pushEyes(a, 0.26, 0.042, 0.088, 0.032, [0.92, 0.74, 0.36]);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'HEAVY', thrashFreq: 9.5, thrashAmp: 0.075, burstPeriod: 2.2, particles: { tint: [0.85, 0.68, 0.45], count: 4 } }
    };
  }

  function buildTilapia(createMesh) {
    const a = mkFishAcc();
    const top = [0.46, 0.54, 0.36], side = [0.82, 0.76, 0.56], bel = [0.95, 0.90, 0.74], st = [0.84, 0.56, 0.34];
    pushLoft(a, [
      { x:  0.32, ry: 0.092, rz: 0.048, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.16, ry: 0.195, rz: 0.076, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.02, ry: 0.212, rz: 0.078, flex: 0.25, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.18, ry: 0.155, rz: 0.062, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.33, ry: 0.075, rz: 0.034, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.055, tailCapLen: 0.02 });
    // Raised sandstone & reed vertical relief bars on flanks
    [-1, 1].forEach(s => {
      [0.10, -0.01, -0.12].forEach((bx, i) => {
        pushBox(a, bx, 0.01, s * (0.074 - i * 0.007), 0.045, 0.22 - i * 0.03, 0.014, 0, 0, 0, st, BAND.STONE, 0, 0.14 + i * 0.16);
      });
      pushFin(a, [0.16, -0.05, s * 0.068], [0.08, -0.08, s * 0.068], [0.01, -0.11, s * 0.17], [-0.05, -0.13, s * 0.15], 0.014, side, st, BAND.FINS, 0, 0.08, 0.16, 0.20, 0.28);
    });
    // Continuous serrated spiny dorsal crest (6 stepped fin spines)
    for (let i = 0; i < 6; i++) {
      const rx = 0.14 - i * 0.062;
      const ry = 0.19 - Math.abs(i - 2) * 0.022;
      pushFin(a, [rx + 0.025, ry, 0], [rx - 0.025, ry - 0.01, 0], [rx + 0.005, ry + 0.10, 0], [rx - 0.02, ry + 0.09, 0], 0.014, top, st, BAND.FINS, 0, 0.14 + i * 0.07, 0.18 + i * 0.07, 0.22 + i * 0.07, 0.26 + i * 0.07);
    }
    pushFin(a, [-0.08, -0.14, 0], [-0.23, -0.10, 0], [-0.15, -0.24, 0], [-0.26, -0.19, 0], 0.014, bel, st, BAND.FINS, 0, 0.35, 0.56, 0.42, 0.65);
    pushFin(a, [-0.33, 0.065, 0], [-0.33, -0.065, 0], [-0.49, 0.16, 0], [-0.49, -0.16, 0], 0.018, side, st, BAND.FINS, 0, 0.76, 0.76, 1.0, 1.0);
    pushEyes(a, 0.25, 0.045, 0.056, 0.036, [0.95, 0.85, 0.44]);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'FRANTIC', thrashFreq: 11.5, thrashAmp: 0.10, burstPeriod: 1.8, particles: { tint: [0.92, 0.80, 0.56], count: 4 } }
    };
  }

  function buildBass(createMesh) {
    const a = mkFishAcc();
    const top = [0.22, 0.44, 0.24], side = [0.46, 0.76, 0.40], bel = [0.90, 0.94, 0.82], iron = [0.34, 0.46, 0.38];
    pushLoft(a, [
      { x:  0.34, ry: 0.095, rz: 0.062, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.18, ry: 0.168, rz: 0.102, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.02, ry: 0.175, rz: 0.106, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, ry: 0.125, rz: 0.075, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.35, ry: 0.066, rz: 0.038, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.05, tailCapLen: 0.02 });
    // Oxidized green-iron cranial armor plates
    pushBox(a, 0.25, 0.098, 0, 0.16, 0.045, 0.135, 0, 0, -0.25, iron, BAND.IRON, 0, 0.02);
    [-1, 1].forEach(s => {
      pushBox(a, 0.20, 0.01, s * 0.092, 0.09, 0.10, 0.024, 0, s * 0.18, 0, iron, BAND.IRON, 0, 0.04);
      pushFin(a, [0.16, -0.06, s * 0.088], [0.07, -0.08, s * 0.088], [-0.01, -0.14, s * 0.21], [-0.08, -0.15, s * 0.18], 0.016, side, top, BAND.FINS, 0, 0.08, 0.18, 0.22, 0.32);
    });
    // Twin dorsal fins
    pushFin(a, [0.09, 0.16, 0], [-0.04, 0.15, 0], [0.03, 0.28, 0], [-0.04, 0.25, 0], 0.018, iron, side, BAND.FINS, 0, 0.18, 0.32, 0.22, 0.38);
    pushFin(a, [-0.07, 0.14, 0], [-0.20, 0.11, 0], [-0.10, 0.26, 0], [-0.22, 0.21, 0], 0.016, top, side, BAND.FINS, 0, 0.36, 0.54, 0.42, 0.60);
    pushTailFork(a, -0.35, 0, 0.17, 0.17, -0.52, -0.45, 0.020, top, side, BAND.FINS, 0, 0.76, 1.0);
    pushEyes(a, 0.28, 0.048, 0.075, 0.038, [1.0, 0.62, 0.24]);
    // Articulated lower jaw subpart
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.34, -0.042, 0, 0.14, 0.042, 0.092, 0, 0, 0.05, iron, BAND.IRON, 0, 0.0);
    pushBox(jawAcc, 0.39, -0.028, 0, 0.04, 0.034, 0.084, 0, 0, 0, [0.95, 0.94, 0.86], BAND.BELLY, 0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.27, -0.04, 0], speed: 4.5, amp: 0.28 }],
      showcaseCfg: { style: 'FRANTIC', thrashFreq: 12.0, thrashAmp: 0.11, burstPeriod: 1.75, particles: { tint: [0.68, 0.95, 0.72], count: 5 } }
    };
  }

  function buildRebitadoUsina(createMesh) {
    const a = mkFishAcc();
    const top = [0.42, 0.48, 0.38], side = [0.62, 0.68, 0.56], bel = [0.76, 0.78, 0.70], ir = [0.46, 0.52, 0.44];
    pushLoft(a, [
      { x:  0.32, ry: 0.105, rz: 0.085, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x:  0.16, ry: 0.162, rz: 0.118, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x: -0.02, ry: 0.158, rz: 0.114, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x: -0.18, ry: 0.120, rz: 0.086, flex: 0.48, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x: -0.34, ry: 0.064, rz: 0.044, flex: 0.75, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON }
    ], { nSides: 8, smooth: false, noseLen: 0.05, tailCapLen: 0.02 });
    // 4 riveted olive-iron rib collars wrapping the hull
    [0.14, 0.03, -0.08, -0.19].forEach((rx, idx) => {
      pushBox(a, rx, 0, 0, 0.048, 0.33 - idx * 0.03, 0.245 - idx * 0.022, 0, 0, 0, ir, BAND.IRON, 0, 0.08 + idx * 0.14);
    });
    pushFin(a, [0.06, 0.16, 0], [-0.14, 0.13, 0], [-0.03, 0.27, 0], [-0.17, 0.23, 0], 0.022, ir, [0.85, 0.66, 0.32], BAND.BRASS, 0, 0.18, 0.42, 0.26, 0.48);
    [-1, 1].forEach(s => {
      pushFin(a, [0.15, -0.05, s * 0.105], [0.06, -0.07, s * 0.105], [0.0, -0.11, s * 0.21], [-0.06, -0.12, s * 0.19], 0.018, ir, [0.78, 0.62, 0.35], BAND.BRASS, 0, 0.08, 0.18, 0.20, 0.28);
    });
    pushFin(a, [-0.34, 0.06, 0], [-0.34, -0.06, 0], [-0.49, 0.15, 0], [-0.49, -0.15, 0], 0.020, ir, [0.84, 0.68, 0.36], BAND.BRASS, 0, 0.75, 0.75, 1.0, 1.0);
    // Deep glowing amber eyes
    pushEyes(a, 0.24, 0.042, 0.095, 0.040, [1.0, 0.68, 0.16], 0.75);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'MECHANIC', thrashFreq: 11.0, thrashAmp: 0.075, burstPeriod: 1.9, particles: { tint: [0.78, 0.92, 0.86], count: 4 } }
    };
  }

  function buildLascazul(createMesh) {
    const a = mkFishAcc();
    const top = [0.14, 0.62, 0.88], side = [0.28, 0.88, 1.0], bel = [0.74, 0.96, 1.0], cry = [0.42, 0.98, 1.0];
    pushLoft(a, [
      { x:  0.37, ry: 0.045, rz: 0.032, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.18, ry: 0.112, rz: 0.074, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, ry: 0.118, rz: 0.078, flex: 0.26, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.19, ry: 0.085, rz: 0.056, flex: 0.52, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.36, ry: 0.038, rz: 0.024, flex: 0.78, topCol: top, sideCol: side, bellyCol: bel }
    ], { nSides: 6, smooth: false, noseLen: 0.075, tailCapLen: 0.02 });
    // Glowing cyan crystal shards sprouting along the back
    [
      [0.10, 0.11, 0, 0.036, 0.14, -0.32],
      [-0.02, 0.11, 0.02, 0.042, 0.18, -0.45],
      [-0.04, 0.10, -0.025, 0.032, 0.13, -0.25],
      [-0.15, 0.09, 0, 0.034, 0.12, -0.52]
    ].forEach(([cx, cy, cz, rad, h, rz], idx) => {
      pushPrism(a, cx, cy + h * 0.35, cz, rad, rad, 0.006, 0.006, h, 5, 0, 0.2, rz, cry, BAND.RUNE, 0.85, 0.15 + idx * 0.14);
    });
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.03, s * 0.068], [0.08, -0.05, s * 0.068], [0.01, -0.09, s * 0.17], [-0.05, -0.10, s * 0.15], 0.012, side, cry, BAND.RUNE, 0.45, 0.08, 0.16, 0.22, 0.30);
    });
    // Prismatic spear tail
    pushFin(a, [-0.36, 0.04, 0], [-0.36, -0.04, 0], [-0.55, 0.12, 0], [-0.55, -0.12, 0], 0.016, side, cry, BAND.RUNE, 0.65, 0.78, 0.78, 1.0, 1.0);
    pushEyes(a, 0.28, 0.028, 0.052, 0.032, [0.55, 1.0, 1.0], 0.80);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'WHIP', thrashFreq: 18.0, thrashAmp: 0.11, burstPeriod: 1.5, particles: { tint: [0.35, 0.96, 1.0], count: 6, star: true } }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. RAROS (7 Espécies) — Camadas Multi-Parte + Placas/Válvulas + Partículas
  // ═══════════════════════════════════════════════════════════════════════════
  function buildCarp(createMesh) {
    const a = mkFishAcc();
    const top = [0.78, 0.48, 0.16], side = [0.98, 0.78, 0.28], bel = [0.98, 0.92, 0.68], br = [0.98, 0.82, 0.34], fin = [0.96, 0.64, 0.28];
    pushLoft(a, [
      { x:  0.34, cy: -0.02, ry: 0.088, rz: 0.068, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.16, cy:  0.02, ry: 0.185, rz: 0.114, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.02, cy:  0.02, ry: 0.195, rz: 0.118, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, cy:  0.00, ry: 0.135, rz: 0.082, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.36, cy:  0.00, ry: 0.068, rz: 0.040, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.055, tailCapLen: 0.02 });
    // Polished forged-brass coin-like scale plates along flanks
    [-1, 1].forEach(s => {
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          const sx = 0.12 - col * 0.088;
          const sy = 0.05 - row * 0.075;
          const sz = (0.114 - Math.abs(sx) * 0.14) * s;
          pushBox(a, sx, sy, sz, 0.064, 0.056, 0.016, 0, s * 0.10, 0, br, BAND.BRASS, 0.10, clamp01((0.25 - sx) / 0.65) * 0.55);
        }
      }
      // Double flowing pectoral veil fins
      pushFin(a, [0.16, -0.08, s * 0.095], [0.05, -0.10, s * 0.095], [-0.04, -0.18, s * 0.25], [-0.14, -0.20, s * 0.21], 0.016, br, fin, BAND.FINS, 0, 0.08, 0.18, 0.25, 0.36);
    });
    // Flowing arched dorsal & double veil ventral fins + ornate fan tail
    pushFin(a, [0.12, 0.19, 0], [-0.16, 0.13, 0], [0.02, 0.33, 0], [-0.24, 0.26, 0], 0.020, br, fin, BAND.FINS, 0, 0.14, 0.44, 0.24, 0.54);
    pushFin(a, [-0.08, -0.15, 0], [-0.24, -0.10, 0], [-0.16, -0.27, 0], [-0.28, -0.22, 0], 0.016, bel, fin, BAND.FINS, 0, 0.34, 0.58, 0.44, 0.66);
    pushTailFork(a, -0.36, 0, 0.22, 0.22, -0.57, -0.45, 0.020, br, fin, BAND.FINS, 0, 0.76, 1.0);
    pushEyes(a, 0.26, 0.036, 0.082, 0.040, [1.0, 0.88, 0.42]);
    // Articulated curved brass lip barbels
    const barbL = mkFishAcc(), barbR = mkFishAcc();
    pushBox(barbL, 0.36, -0.045,  0.055, 0.10, 0.018, 0.018, 0.2,  0.42, -0.38, br, BAND.BRASS, 0, 0.0);
    pushBox(barbR, 0.36, -0.045, -0.055, 0.10, 0.018, 0.018, -0.2, -0.42, -0.38, br, BAND.BRASS, 0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, barbL), kind: 'barbelL', pivot: [0.33, -0.03,  0.04], speed: 4.5, amp: 0.24 },
        { mesh: makeMeshFromAcc(createMesh, barbR), kind: 'barbelR', pivot: [0.33, -0.03, -0.04], speed: 4.5, amp: 0.24 }
      ],
      showcaseCfg: { style: 'GLIDE', thrashFreq: 7.5, thrashAmp: 0.10, burstPeriod: 2.1, particles: { tint: [1.0, 0.86, 0.34], count: 6, star: true } }
    };
  }

  function buildLucioVidralume(createMesh) {
    const a = mkFishAcc();
    const top = [0.22, 0.46, 0.78], side = [0.68, 0.86, 1.0], bel = [0.92, 0.96, 1.0], gls = [0.76, 0.96, 1.0];
    pushLoft(a, [
      { x:  0.44, ry: 0.042, rz: 0.032, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.24, ry: 0.104, rz: 0.066, flex: 0.06, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, ry: 0.118, rz: 0.072, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.22, ry: 0.095, rz: 0.056, flex: 0.52, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.40, ry: 0.048, rz: 0.028, flex: 0.78, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.09, tailCapLen: 0.02 });
    // Prismatic glassy flank plates (semitransparent rune-band shimmer) & teeth
    [-1, 1].forEach(s => {
      [0.14, -0.02, -0.18].forEach((px, idx) => {
        pushBox(a, px, 0.01, s * (0.068 - idx * 0.006), 0.11, 0.075, 0.014, 0, s * 0.06, 0.08, gls, BAND.RUNE, 0.52, 0.12 + idx * 0.20);
      });
      pushFin(a, [0.18, -0.04, s * 0.06], [0.09, -0.06, s * 0.06], [0.01, -0.11, s * 0.18], [-0.06, -0.12, s * 0.15], 0.013, side, gls, BAND.FINS, 0.25, 0.08, 0.16, 0.24, 0.32);
    });
    // Swept rear dorsal & anal fins (classic pike silhouette)
    pushFin(a, [-0.14, 0.105, 0], [-0.30, 0.07, 0], [-0.20, 0.24, 0], [-0.34, 0.19, 0], 0.016, top, gls, BAND.FINS, 0.3, 0.42, 0.66, 0.48, 0.72);
    pushFin(a, [-0.16, -0.09, 0], [-0.31, -0.06, 0], [-0.23, -0.20, 0], [-0.34, -0.16, 0], 0.014, side, gls, BAND.FINS, 0.25, 0.44, 0.68, 0.50, 0.74);
    pushTailFork(a, -0.40, 0, 0.19, 0.19, -0.58, -0.47, 0.017, top, gls, BAND.FINS, 0.35, 0.78, 1.0);
    pushEyes(a, 0.32, 0.030, 0.052, 0.034, [0.70, 0.98, 1.0], 0.45);
    // Articulated serrated beak jaw with prismatic teeth
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.41, -0.028, 0, 0.16, 0.028, 0.058, 0, 0, 0.04, top, BAND.SCALES, 0, 0.0);
    [0.46, 0.41, 0.36].forEach(tx => {
      pushBox(jawAcc, tx, -0.008,  0.022, 0.014, 0.026, 0.010, 0, 0, 0, gls, BAND.RUNE, 0.8, 0.0);
      pushBox(jawAcc, tx, -0.008, -0.022, 0.014, 0.026, 0.010, 0, 0, 0, gls, BAND.RUNE, 0.8, 0.0);
    });
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.32, -0.02, 0], speed: 5.2, amp: 0.26 }],
      showcaseCfg: { style: 'WHIP', thrashFreq: 17.0, thrashAmp: 0.135, burstPeriod: 1.55, particles: { tint: [0.65, 0.94, 1.0], count: 7, star: true } }
    };
  }

  function buildCatfish(createMesh) {
    const a = mkFishAcc();
    const top = [0.34, 0.25, 0.18], side = [0.58, 0.46, 0.34], bel = [0.85, 0.78, 0.64], cop = [0.88, 0.56, 0.30];
    pushLoft(a, [
      { x:  0.36, cy: -0.02, ry: 0.072, rz: 0.138, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.18, cy: -0.01, ry: 0.128, rz: 0.155, flex: 0.06, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.02, cy: -0.01, ry: 0.132, rz: 0.135, flex: 0.22, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.22, cy:  0.00, ry: 0.102, rz: 0.088, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.38, cy:  0.00, ry: 0.058, rz: 0.042, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.06, tailCapLen: 0.02 });
    // Brushed copper cranial helmet & dorsal spine plates
    pushBox(a, 0.24, 0.088, 0, 0.20, 0.042, 0.23, 0, 0, -0.18, cop, BAND.BRASS, 0, 0.02);
    [0.06, -0.08].forEach((px, idx) => {
      pushBox(a, px, 0.12 - idx * 0.015, 0, 0.11, 0.036, 0.14 - idx * 0.03, 0, 0, -0.08, cop, BAND.BRASS, 0, 0.12 + idx * 0.14);
    });
    // Thick pectoral spine fins
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.06, s * 0.13], [0.04, -0.07, s * 0.13], [0.0, -0.12, s * 0.29], [-0.10, -0.13, s * 0.25], 0.024, cop, side, BAND.BRASS, 0, 0.08, 0.18, 0.22, 0.30);
    });
    pushFin(a, [0.06, 0.12, 0], [-0.08, 0.10, 0], [-0.02, 0.27, 0], [-0.12, 0.22, 0], 0.020, cop, side, BAND.FINS, 0, 0.18, 0.34, 0.24, 0.40);
    pushTailFork(a, -0.38, 0, 0.17, 0.17, -0.55, -0.47, 0.022, side, cop, BAND.FINS, 0, 0.76, 1.0);
    pushEyes(a, 0.26, 0.042, 0.108, 0.034, [0.95, 0.76, 0.32]);
    // 4 articulated copper whiskers (left & right pairs)
    const barbL = mkFishAcc(), barbR = mkFishAcc();
    pushBox(barbL, 0.41, -0.03,  0.11, 0.18, 0.018, 0.018, 0.1,  0.52, -0.22, cop, BAND.BRASS, 0, 0.0);
    pushBox(barbL, 0.39, -0.06,  0.07, 0.12, 0.015, 0.015, 0.2,  0.32, -0.40, cop, BAND.BRASS, 0, 0.0);
    pushBox(barbR, 0.41, -0.03, -0.11, 0.18, 0.018, 0.018, -0.1, -0.52, -0.22, cop, BAND.BRASS, 0, 0.0);
    pushBox(barbR, 0.39, -0.06, -0.07, 0.12, 0.015, 0.015, -0.2, -0.32, -0.40, cop, BAND.BRASS, 0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, barbL), kind: 'barbelL', pivot: [0.35, -0.03,  0.08], speed: 5.2, amp: 0.28 },
        { mesh: makeMeshFromAcc(createMesh, barbR), kind: 'barbelR', pivot: [0.35, -0.03, -0.08], speed: 4.8, amp: 0.28 }
      ],
      showcaseCfg: { style: 'HEAVY', thrashFreq: 7.0, thrashAmp: 0.095, burstPeriod: 2.3, particles: { tint: [0.82, 0.66, 0.42], count: 5 } }
    };
  }

  function buildRaiaVeuCinzento(createMesh) {
    const a = mkFishAcc();
    const top = [0.46, 0.56, 0.68], side = [0.68, 0.78, 0.88], bel = [0.88, 0.92, 0.96], veil = [0.80, 0.88, 0.96], iron = [0.36, 0.42, 0.48];
    // Flat ray central disc
    pushLoft(a, [
      { x:  0.30, ry: 0.038, rz: 0.085, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.14, ry: 0.062, rz: 0.155, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.04, ry: 0.056, rz: 0.148, flex: 0.22, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, ry: 0.038, rz: 0.088, flex: 0.46, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.32, ry: 0.022, rz: 0.032, flex: 0.72, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.06, tailCapLen: 0.02 });
    // Long whip tail with iron spine barb
    pushLoft(a, [
      { x: -0.30, ry: 0.022, rz: 0.028, flex: 0.72, topCol: top, sideCol: top, bellyCol: bel },
      { x: -0.46, ry: 0.015, rz: 0.016, flex: 0.88, topCol: top, sideCol: top, bellyCol: bel },
      { x: -0.64, ry: 0.008, rz: 0.009, flex: 1.00, topCol: veil, sideCol: veil, bellyCol: veil }
    ], { noseLen: 0, tailCapLen: 0.02 });
    pushPrism(a, -0.42, 0.04, 0, 0.016, 0.012, 0.004, 0.004, 0.12, 4, 0, 0, 0.85, iron, BAND.IRON, 0, 0.84);
    pushEyes(a, 0.20, 0.046, 0.075, 0.032, [0.76, 0.90, 1.0]);
    // Articulated undulating pectoral wings
    const wingL = mkFishAcc(), wingR = mkFishAcc();
    pushFin(wingL, [0.22, 0.01,  0.12], [-0.18, 0.0,  0.11], [0.04, 0.02,  0.46], [-0.14, 0.0,  0.38], 0.020, top, veil, BAND.FINS, 0.12, 0.06, 0.36, 0.14, 0.42);
    pushFin(wingR, [0.22, 0.01, -0.12], [-0.18, 0.0, -0.11], [0.04, 0.02, -0.46], [-0.14, 0.0, -0.38], 0.020, top, veil, BAND.FINS, 0.12, 0.06, 0.36, 0.14, 0.42);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, wingL), kind: 'wingL', pivot: [0.04, 0,  0.12], speed: 4.0, amp: 0.34 },
        { mesh: makeMeshFromAcc(createMesh, wingR), kind: 'wingR', pivot: [0.04, 0, -0.12], speed: 4.0, amp: 0.34 }
      ],
      showcaseCfg: { style: 'GLIDE', thrashFreq: 6.2, thrashAmp: 0.07, burstPeriod: 2.4, particles: { tint: [0.78, 0.86, 0.96], count: 6 } }
    };
  }

  function buildDorado(createMesh) {
    const a = mkFishAcc();
    const top = [0.76, 0.56, 0.12], side = [1.0, 0.82, 0.22], bel = [0.98, 0.94, 0.72], crest = [1.0, 0.88, 0.34], crim = [0.94, 0.32, 0.22];
    pushLoft(a, [
      { x:  0.38, ry: 0.072, rz: 0.048, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.20, ry: 0.158, rz: 0.095, flex: 0.07, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, ry: 0.168, rz: 0.098, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, ry: 0.120, rz: 0.068, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.38, ry: 0.056, rz: 0.032, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.065, tailCapLen: 0.02 });
    // Scaled solar-gold dorsal crest & pectoral armor plates
    [0.14, 0.04, -0.06].forEach((cx, i) => {
      pushBox(a, cx, 0.165 - i * 0.015, 0, 0.085, 0.038, 0.072, 0, 0, -0.18, crest, BAND.BRASS, 0.22, 0.10 + i * 0.12);
    });
    pushFin(a, [0.08, 0.16, 0], [-0.14, 0.12, 0], [-0.01, 0.31, 0], [-0.18, 0.25, 0], 0.018, crest, crim, BAND.FINS, 0.12, 0.18, 0.44, 0.28, 0.54);
    pushFin(a, [-0.10, -0.13, 0], [-0.25, -0.09, 0], [-0.18, -0.24, 0], [-0.28, -0.19, 0], 0.015, side, crim, BAND.FINS, 0, 0.34, 0.56, 0.42, 0.64);
    [-1, 1].forEach(s => {
      pushFin(a, [0.18, -0.05, s * 0.082], [0.08, -0.07, s * 0.082], [0.0, -0.13, s * 0.22], [-0.08, -0.14, s * 0.19], 0.016, crest, crim, BAND.FINS, 0, 0.08, 0.18, 0.22, 0.32);
    });
    pushTailFork(a, -0.38, 0, 0.22, 0.22, -0.58, -0.46, 0.020, crest, crim, BAND.FINS, 0.15, 0.76, 1.0);
    pushEyes(a, 0.29, 0.044, 0.072, 0.038, [1.0, 0.88, 0.30], 0.2);
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.36, -0.036, 0, 0.14, 0.036, 0.076, 0, 0, 0.06, crest, BAND.BRASS, 0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.28, -0.03, 0], speed: 5.0, amp: 0.26 }],
      showcaseCfg: { style: 'FRANTIC', thrashFreq: 14.0, thrashAmp: 0.13, burstPeriod: 1.5, particles: { tint: [1.0, 0.82, 0.28], count: 6 } }
    };
  }

  function buildPrismaCaverna(createMesh) {
    const a = mkFishAcc();
    const top = [0.36, 0.72, 1.0], side = [0.62, 0.52, 0.98], bel = [0.74, 0.92, 1.0], cry = [0.58, 0.96, 1.0], vio = [0.78, 0.46, 1.0];
    pushLoft(a, [
      { x:  0.35, ry: 0.055, rz: 0.042, flex: 0.00, topCol: top, sideCol: cry, bellyCol: bel, band: BAND.RUNE, em: 0.35 },
      { x:  0.17, ry: 0.145, rz: 0.092, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel, band: BAND.RUNE, em: 0.42 },
      { x:  0.00, ry: 0.155, rz: 0.095, flex: 0.25, topCol: vio, sideCol: cry, bellyCol: bel, band: BAND.RUNE, em: 0.55 },
      { x: -0.18, ry: 0.110, rz: 0.068, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel, band: BAND.RUNE, em: 0.42 },
      { x: -0.35, ry: 0.046, rz: 0.028, flex: 0.78, topCol: vio, sideCol: cry, bellyCol: bel, band: BAND.RUNE, em: 0.48 }
    ], { nSides: 6, smooth: false, noseLen: 0.08, tailCapLen: 0.02 });
    // Glowing internal crystal core & quartz fin blades
    pushBox(a, 0.02, 0.01, 0, 0.18, 0.085, 0.115, 0.35, 0.4, 0.2, [0.85, 0.96, 1.0], BAND.RUNE, 1.0, 0.22);
    pushFin(a, [0.08, 0.14, 0], [-0.14, 0.11, 0], [-0.01, 0.30, 0], [-0.20, 0.24, 0], 0.016, cry, vio, BAND.RUNE, 0.85, 0.18, 0.46, 0.28, 0.56);
    pushFin(a, [-0.10, -0.12, 0], [-0.24, -0.08, 0], [-0.16, -0.22, 0], [-0.26, -0.18, 0], 0.014, cry, vio, BAND.RUNE, 0.75, 0.38, 0.58, 0.46, 0.66);
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.04, s * 0.085], [0.06, -0.06, s * 0.085], [-0.02, -0.10, s * 0.21], [-0.08, -0.11, s * 0.18], 0.014, vio, cry, BAND.RUNE, 0.75, 0.08, 0.18, 0.22, 0.30);
    });
    pushTailFork(a, -0.35, 0, 0.20, 0.20, -0.54, -0.44, 0.018, vio, cry, BAND.RUNE, 0.85, 0.78, 1.0);
    pushEyes(a, 0.27, 0.036, 0.066, 0.036, [0.85, 0.70, 1.0], 0.90);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'WHIP', thrashFreq: 12.5, thrashAmp: 0.10, burstPeriod: 1.75, particles: { tint: [0.72, 0.56, 1.0], count: 7, star: true } }
    };
  }

  function buildCarapacaValvula(createMesh) {
    const a = mkFishAcc();
    const top = [0.32, 0.52, 0.46], side = [0.48, 0.68, 0.58], bel = [0.68, 0.74, 0.66], br = [0.88, 0.68, 0.32], ir = [0.34, 0.42, 0.44];
    pushLoft(a, [
      { x:  0.34, ry: 0.115, rz: 0.095, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x:  0.16, ry: 0.188, rz: 0.145, flex: 0.06, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x: -0.04, ry: 0.185, rz: 0.142, flex: 0.20, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x: -0.22, ry: 0.130, rz: 0.098, flex: 0.46, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON },
      { x: -0.36, ry: 0.065, rz: 0.046, flex: 0.74, topCol: top, sideCol: side, bellyCol: bel, band: BAND.IRON }
    ], { nSides: 8, smooth: false, noseLen: 0.05, tailCapLen: 0.02 });
    // Side exhaust pipes & heavy brass belly plates
    [-1, 1].forEach(s => {
      pushBox(a, -0.06, 0.03, s * 0.148, 0.26, 0.046, 0.046, 0, 0, 0.06, ir, BAND.IRON, 0, 0.18);
      pushBox(a, -0.19, 0.02, s * 0.150, 0.03, 0.062, 0.062, 0, 0, 0, br, BAND.BRASS, 0, 0.38);
      pushFin(a, [0.16, -0.07, s * 0.13], [0.05, -0.09, s * 0.13], [-0.02, -0.13, s * 0.25], [-0.10, -0.14, s * 0.22], 0.020, br, top, BAND.BRASS, 0, 0.08, 0.18, 0.22, 0.30);
    });
    pushTailFork(a, -0.36, 0, 0.16, 0.16, -0.52, -0.44, 0.022, br, top, BAND.BRASS, 0, 0.74, 1.0);
    pushEyes(a, 0.26, 0.048, 0.112, 0.038, [0.35, 0.96, 1.0], 0.85);
    // 3 articulated dorsal cylindrical brass pressure valves
    const vParts = [0.10, -0.02, -0.14].map((vx, idx) => {
      const va = mkFishAcc();
      pushPrism(va, vx, 0.205 - idx * 0.012, 0, 0.040, 0.040, 0.036, 0.036, 0.09, 6, 0, 0, 0, br, BAND.BRASS, 0, 0.12 + idx * 0.12);
      pushBox(va, vx, 0.255 - idx * 0.012, 0, 0.095, 0.022, 0.095, 0, 0, 0, [0.45, 0.96, 1.0], BAND.RUNE, 0.65, 0.12 + idx * 0.12);
      return { mesh: makeMeshFromAcc(createMesh, va), kind: 'valve', pivot: [vx, 0.20, 0], speed: 5.5, amp: 0.048, phase: idx * 1.6 };
    });
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: vParts,
      showcaseCfg: { style: 'MECHANIC', thrashFreq: 9.0, thrashAmp: 0.07, burstPeriod: 1.85, particles: { tint: [0.78, 0.96, 0.98], count: 6 } }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. ÚNICOS (8 Espécies) — Armaduras Chanfradas, Runas & Subpartes Móveis
  // ═══════════════════════════════════════════════════════════════════════════
  function buildSandTrout(createMesh) {
    const a = mkFishAcc();
    const top = [0.82, 0.44, 0.20], side = [0.96, 0.62, 0.30], bel = [0.96, 0.84, 0.58], br = [0.94, 0.76, 0.34], amb = [1.0, 0.72, 0.24];
    pushLoft(a, [
      { x:  0.35, ry: 0.078, rz: 0.056, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel, band: BAND.STONE },
      { x:  0.18, ry: 0.148, rz: 0.095, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel, band: BAND.STONE },
      { x:  0.00, ry: 0.156, rz: 0.098, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel, band: BAND.STONE },
      { x: -0.18, ry: 0.115, rz: 0.072, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel, band: BAND.STONE },
      { x: -0.35, ry: 0.058, rz: 0.036, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel, band: BAND.STONE }
    ], { nSides: 8, smooth: false, noseLen: 0.06, tailCapLen: 0.02 });
    // 5 staggered overlapping sandstone armor plates with antique brass joint seams
    [0.20, 0.09, -0.02, -0.13, -0.24].forEach((px, idx) => {
      const sc = 1.0 - idx * 0.11;
      const fl = 0.06 + idx * 0.15;
      pushBox(a, px, 0.02, 0, 0.085, 0.29 * sc, 0.205 * sc, 0, 0, -0.10, side, BAND.STONE, 0, fl);
      pushBox(a, px - 0.042, 0.015, 0, 0.022, 0.26 * sc, 0.19 * sc, 0, 0, 0, br, BAND.BRASS, 0.15, fl + 0.04);
      pushBox(a, px, 0.16 * sc, 0, 0.06, 0.022, 0.04, 0, 0, 0, amb, BAND.RUNE, 0.7, fl);
    });
    pushFin(a, [0.06, 0.16, 0], [-0.14, 0.12, 0], [-0.01, 0.29, 0], [-0.18, 0.24, 0], 0.018, br, amb, BAND.BRASS, 0.2, 0.18, 0.44, 0.28, 0.54);
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.06, s * 0.09], [0.06, -0.08, s * 0.09], [-0.01, -0.13, s * 0.22], [-0.09, -0.14, s * 0.19], 0.016, br, top, BAND.BRASS, 0, 0.08, 0.18, 0.22, 0.30);
    });
    pushTailFork(a, -0.35, 0, 0.18, 0.18, -0.53, -0.44, 0.020, br, amb, BAND.BRASS, 0.15, 0.76, 1.0);
    pushEyes(a, 0.28, 0.044, 0.072, 0.038, [1.0, 0.78, 0.28], 0.65);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'MECHANIC', thrashFreq: 10.5, thrashAmp: 0.08, burstPeriod: 1.9, particles: { tint: [0.96, 0.78, 0.42], count: 6 } }
    };
  }

  function buildCoroaDeAmbar(createMesh) {
    const a = mkFishAcc();
    const top = [0.84, 0.56, 0.16], side = [1.0, 0.80, 0.34], bel = [1.0, 0.94, 0.72], amb = [1.0, 0.84, 0.26], br = [0.92, 0.72, 0.28];
    pushLoft(a, [
      { x:  0.34, ry: 0.102, rz: 0.056, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.16, ry: 0.215, rz: 0.088, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.02, ry: 0.220, rz: 0.088, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.20, ry: 0.150, rz: 0.064, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.35, ry: 0.068, rz: 0.032, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.065, tailCapLen: 0.02 });
    // 5-pointed glowing translucent amber cephalic crown
    [
      [0.24, 0.22,  0.00, 0.16, -0.15],
      [0.14, 0.25,  0.00, 0.19, -0.28],
      [0.04, 0.24,  0.00, 0.15, -0.40],
      [0.17, 0.22,  0.05, 0.13, -0.22],
      [0.17, 0.22, -0.05, 0.13, -0.22]
    ].forEach(([cx, cy, cz, h, rz], idx) => {
      pushPrism(a, cx, cy, cz, 0.032, 0.028, 0.005, 0.005, h, 5, 0, 0, rz, amb, BAND.RUNE, 0.95, 0.06 + idx * 0.04);
    });
    // Glowing internal amber heart & long flowing twin caudal ribbons
    pushBox(a, 0.04, 0.02, 0, 0.14, 0.11, 0.19, 0.2, 0.3, 0, [1.0, 0.94, 0.58], BAND.RUNE, 1.0, 0.20);
    pushFin(a, [-0.06, 0.20, 0], [-0.26, 0.12, 0], [-0.18, 0.36, 0], [-0.42, 0.28, 0], 0.016, br, amb, BAND.RUNE, 0.65, 0.26, 0.58, 0.42, 0.78);
    pushFin(a, [-0.08, -0.17, 0], [-0.26, -0.10, 0], [-0.20, -0.32, 0], [-0.42, -0.26, 0], 0.016, br, amb, BAND.RUNE, 0.65, 0.28, 0.58, 0.44, 0.78);
    pushTailFork(a, -0.35, 0, 0.25, 0.25, -0.66, -0.45, 0.016, br, amb, BAND.RUNE, 0.75, 0.76, 1.0);
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.06, s * 0.082], [0.06, -0.08, s * 0.082], [-0.04, -0.15, s * 0.22], [-0.14, -0.16, s * 0.19], 0.014, br, amb, BAND.FINS, 0.45, 0.08, 0.18, 0.26, 0.38);
    });
    pushEyes(a, 0.26, 0.055, 0.068, 0.038, [1.0, 0.92, 0.46], 0.85);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'GLIDE', thrashFreq: 5.5, thrashAmp: 0.085, burstPeriod: 2.3, particles: { tint: [1.0, 0.82, 0.34], count: 7, star: true } }
    };
  }

  function buildRuneEel(createMesh) {
    const a = mkFishAcc();
    const top = [0.08, 0.46, 0.58], side = [0.16, 0.76, 0.82], bel = [0.58, 0.94, 0.92], rune = [0.28, 1.0, 0.96];
    // Long 8-ring sinuous eel body (flex scales from 0.0 to 1.18)
    const eelRings = [
      [ 0.44, 0.056, 0.052, 0.00],
      [ 0.30, 0.072, 0.064, 0.08],
      [ 0.15, 0.074, 0.064, 0.22],
      [ 0.00, 0.070, 0.058, 0.40],
      [-0.15, 0.062, 0.050, 0.58],
      [-0.30, 0.052, 0.040, 0.76],
      [-0.44, 0.038, 0.028, 0.94],
      [-0.56, 0.020, 0.016, 1.12]
    ].map(([x, ry, rz, flex]) => ({ x, ry, rz, flex, topCol: top, sideCol: side, bellyCol: bel }));
    pushLoft(a, eelRings, { nSides: 8, noseLen: 0.06, tailCapLen: 0.04 });
    // Continuous dorsal & ventral ribbon sail fins + glowing cyan rune chevrons down flanks
    for (let i = 0; i < 6; i++) {
      const x0 = 0.22 - i * 0.125;
      const x1 = x0 - 0.125;
      const f0 = 0.16 + i * 0.16;
      const f1 = f0 + 0.16;
      pushFin(a, [x0, 0.064, 0], [x1, 0.050, 0], [x0 - 0.03, 0.145, 0], [x1 - 0.03, 0.132, 0], 0.012, top, rune, BAND.RUNE, 0.78, f0, f1, f0 + 0.04, f1 + 0.04);
      if (i >= 2) {
        pushFin(a, [x0, -0.058, 0], [x1, -0.045, 0], [x0 - 0.03, -0.125, 0], [x1 - 0.03, -0.112, 0], 0.010, bel, rune, BAND.RUNE, 0.65, f0, f1, f0 + 0.04, f1 + 0.04);
      }
      [-1, 1].forEach(s => {
        pushBox(a, x0 - 0.04, 0.01, s * (0.062 - i * 0.006), 0.042, 0.034, 0.012, 0.4, 0, 0.4, rune, BAND.RUNE, 1.0, f0);
      });
    }
    pushEyes(a, 0.37, 0.028, 0.052, 0.032, [0.42, 1.0, 0.98], 0.95);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'WHIP', thrashFreq: 14.0, thrashAmp: 0.16, burstPeriod: 1.5, particles: { tint: [0.22, 0.98, 0.94], count: 8, star: true } }
    };
  }

  function buildPirarucu(createMesh) {
    const a = mkFishAcc();
    const top = [0.36, 0.24, 0.22], side = [0.68, 0.34, 0.28], bel = [0.84, 0.74, 0.62], iron = [0.42, 0.46, 0.50], crim = [0.96, 0.32, 0.22];
    pushLoft(a, [
      { x:  0.44, cy: -0.01, ry: 0.088, rz: 0.075, flex: 0.00, topCol: iron, sideCol: iron, bellyCol: bel, band: BAND.IRON },
      { x:  0.24, cy:  0.00, ry: 0.145, rz: 0.114, flex: 0.06, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.00, cy:  0.00, ry: 0.152, rz: 0.116, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.22, cy:  0.00, ry: 0.132, rz: 0.095, flex: 0.50, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.40, cy:  0.00, ry: 0.092, rz: 0.056, flex: 0.76, topCol: crim, sideCol: crim, bellyCol: side }
    ], { noseLen: 0.06, tailCapLen: 0.02 });
    // Riveted brushed-steel cranial helmet & crimson-copper hexagonal dorsal armor plates
    pushBox(a, 0.30, 0.075, 0, 0.22, 0.048, 0.17, 0, 0, -0.14, iron, BAND.IRON, 0, 0.02);
    [0.12, -0.01, -0.14, -0.26].forEach((px, idx) => {
      pushBox(a, px, 0.145 - idx * 0.008, 0, 0.105, 0.036, 0.145 - idx * 0.015, 0, 0, -0.06, crim, BAND.BRASS, 0.15, 0.12 + idx * 0.16);
      [-1, 1].forEach(s => {
        pushBox(a, px, 0.04, s * (0.112 - idx * 0.008), 0.088, 0.085, 0.018, 0, 0, 0.2, crim, BAND.BRASS, 0.1, 0.12 + idx * 0.16);
      });
    });
    // Rear dorsal & anal paddle fins + massive crimson paddle tail
    pushFin(a, [-0.18, 0.12, 0], [-0.36, 0.09, 0], [-0.22, 0.22, 0], [-0.38, 0.18, 0], 0.022, crim, [1.0, 0.56, 0.28], BAND.FINS, 0.25, 0.45, 0.70, 0.52, 0.76);
    pushFin(a, [-0.18, -0.11, 0], [-0.36, -0.08, 0], [-0.24, -0.20, 0], [-0.38, -0.17, 0], 0.020, crim, [1.0, 0.56, 0.28], BAND.FINS, 0.25, 0.45, 0.70, 0.52, 0.76);
    pushFin(a, [-0.40, 0.085, 0], [-0.40, -0.085, 0], [-0.58, 0.175, 0], [-0.58, -0.175, 0], 0.024, crim, [1.0, 0.56, 0.26], BAND.FINS, 0.32, 0.76, 0.76, 1.0, 1.0);
    [-1, 1].forEach(s => {
      pushFin(a, [0.22, -0.06, s * 0.105], [0.10, -0.08, s * 0.105], [0.02, -0.15, s * 0.24], [-0.08, -0.16, s * 0.20], 0.018, iron, crim, BAND.BRASS, 0, 0.06, 0.16, 0.20, 0.28);
    });
    pushEyes(a, 0.34, 0.036, 0.082, 0.038, [1.0, 0.52, 0.24], 0.45);
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.38, -0.042, 0, 0.16, 0.038, 0.115, 0, 0, 0.04, iron, BAND.IRON, 0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.29, -0.04, 0], speed: 3.6, amp: 0.24 }],
      showcaseCfg: { style: 'HEAVY', thrashFreq: 5.8, thrashAmp: 0.09, burstPeriod: 2.4, particles: { tint: [1.0, 0.48, 0.32], count: 7, star: true } }
    };
  }

  function buildEtherManta(createMesh) {
    const a = mkFishAcc();
    const top = [0.18, 0.62, 0.94], side = [0.34, 0.86, 1.0], bel = [0.84, 0.96, 1.0], rune = [0.46, 0.98, 1.0];
    pushLoft(a, [
      { x:  0.34, ry: 0.044, rz: 0.095, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.14, ry: 0.072, rz: 0.165, flex: 0.08, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.06, ry: 0.064, rz: 0.155, flex: 0.22, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.22, ry: 0.042, rz: 0.092, flex: 0.46, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.34, ry: 0.024, rz: 0.036, flex: 0.72, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.05, tailCapLen: 0.02 });
    // Glowing dorsal rune crest + twin cephalic front horn lobes + twin light tails
    pushBox(a, 0.04, 0.068, 0, 0.18, 0.018, 0.12, 0, 0.78, 0, rune, BAND.RUNE, 0.95, 0.14);
    pushBox(a, 0.04, 0.072, 0, 0.22, 0.018, 0.04, 0, 0, 0, rune, BAND.RUNE, 0.95, 0.14);
    [-1, 1].forEach(s => {
      pushBox(a, 0.39, -0.01, s * 0.085, 0.14, 0.024, 0.042, 0, s * 0.24, 0, side, BAND.FINS, 0.35, 0.0);
      pushLoft(a, [
        { x: -0.32, cy: 0.0, cz: s * 0.02, ry: 0.016, rz: 0.016, flex: 0.72, topCol: side, sideCol: rune, bellyCol: rune, band: BAND.RUNE, em: 0.75 },
        { x: -0.50, cy: 0.0, cz: s * 0.05, ry: 0.010, rz: 0.010, flex: 0.88, topCol: rune, sideCol: rune, bellyCol: rune, band: BAND.RUNE, em: 0.90 },
        { x: -0.66, cy: 0.0, cz: s * 0.08, ry: 0.005, rz: 0.005, flex: 1.00, topCol: rune, sideCol: rune, bellyCol: rune, band: BAND.RUNE, em: 1.00 }
      ], { noseLen: 0, tailCapLen: 0.02 });
    });
    pushEyes(a, 0.24, 0.048, 0.088, 0.034, [0.55, 1.0, 1.0], 0.85);
    // Articulated glowing left & right manta wings
    const wingL = mkFishAcc(), wingR = mkFishAcc();
    pushFin(wingL, [0.22, 0.01,  0.13], [-0.18, 0.0,  0.11], [0.02, 0.03,  0.52], [-0.14, 0.0,  0.42], 0.022, top, rune, BAND.RUNE, 0.55, 0.06, 0.36, 0.14, 0.42);
    pushFin(wingR, [0.22, 0.01, -0.13], [-0.18, 0.0, -0.11], [0.02, 0.03, -0.52], [-0.14, 0.0, -0.42], 0.022, top, rune, BAND.RUNE, 0.55, 0.06, 0.36, 0.14, 0.42);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, wingL), kind: 'wingL', pivot: [0.04, 0,  0.13], speed: 3.8, amp: 0.38 },
        { mesh: makeMeshFromAcc(createMesh, wingR), kind: 'wingR', pivot: [0.04, 0, -0.13], speed: 3.8, amp: 0.38 }
      ],
      showcaseCfg: { style: 'GLIDE', thrashFreq: 4.8, thrashAmp: 0.075, burstPeriod: 2.2, particles: { tint: [0.38, 0.90, 1.0], count: 8, star: true } }
    };
  }

  function buildBronzeNautilus(createMesh) {
    const a = mkFishAcc();
    const ox = [0.36, 0.58, 0.46], br = [0.92, 0.68, 0.30], dark = [0.46, 0.32, 0.18], eyeC = [1.0, 0.84, 0.34];
    // Faceted logarithmic spiral shell built from radial chamber prisms
    for (let i = 0; i < 8; i++) {
      const ang = i * 0.62;
      const r = 0.04 + i * 0.022;
      const sx = -0.06 + Math.cos(ang) * r;
      const sy =  0.04 + Math.sin(ang) * r;
      const sz = 0.075 + i * 0.015;
      const col = i % 2 === 0 ? br : ox;
      pushBox(a, sx, sy, 0, 0.11 + i * 0.016, 0.11 + i * 0.016, sz * 1.45, 0, 0, ang, col, BAND.BRASS, 0, 0.04);
    }
    // Shell rim collar & hooded head
    pushBox(a, 0.18, -0.02, 0, 0.14, 0.16, 0.22, 0, 0, 0.25, dark, BAND.BRASS, 0, 0.0);
    pushBox(a, 0.19,  0.06, 0, 0.16, 0.05, 0.20, 0, 0, -0.22, br, BAND.BRASS, 0, 0.0);
    pushEyes(a, 0.23, 0.03, 0.105, 0.038, eyeC, 0.70);
    // Spinning organic bronze gear exposed on shell flanks
    const gearAcc = mkFishAcc();
    [-1, 1].forEach(s => {
      pushPrism(gearAcc, -0.06, 0.04, s * 0.125, 0.078, 0.078, 0.078, 0.078, 0.024, 6, Math.PI * 0.5, 0, 0, eyeC, BAND.BRASS, 0.25, 0.04);
      pushBox(gearAcc, -0.06, 0.04, s * 0.132, 0.17, 0.026, 0.020, 0, 0, 0, br, BAND.BRASS, 0.2, 0.04);
      pushBox(gearAcc, -0.06, 0.04, s * 0.132, 0.026, 0.17, 0.020, 0, 0, 0, br, BAND.BRASS, 0.2, 0.04);
    });
    // Articulated tentacle bundles extending forward (+X)
    const tentL = mkFishAcc(), tentR = mkFishAcc();
    for (let ti = 0; ti < 3; ti++) {
      const ty = -0.05 + (ti - 1) * 0.04;
      pushBox(tentL, 0.34, ty,  0.05 + ti * 0.014, 0.19, 0.024, 0.024, 0,  0.18, -0.08 * ti, ox, BAND.SCALES, 0, 0.0);
      pushBox(tentR, 0.34, ty, -0.05 - ti * 0.014, 0.19, 0.024, 0.024, 0, -0.18, -0.08 * ti, ox, BAND.SCALES, 0, 0.0);
    }
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, gearAcc), kind: 'gear', axis: 'z', pivot: [-0.06, 0.04, 0], speed: 3.2 },
        { mesh: makeMeshFromAcc(createMesh, tentL), kind: 'barbelL', pivot: [0.25, -0.04,  0.05], speed: 4.5, amp: 0.22 },
        { mesh: makeMeshFromAcc(createMesh, tentR), kind: 'barbelR', pivot: [0.25, -0.04, -0.05], speed: 4.5, amp: 0.22 }
      ],
      showcaseCfg: { style: 'MECHANIC', thrashFreq: 6.5, thrashAmp: 0.055, burstPeriod: 2.0, particles: { tint: [0.95, 0.78, 0.38], count: 6, star: true } }
    };
  }

  function buildAbyssLantern(createMesh) {
    const a = mkFishAcc();
    const top = [0.24, 0.18, 0.44], side = [0.42, 0.32, 0.68], bel = [0.58, 0.50, 0.80], lum = [0.52, 0.88, 1.0], fang = [0.78, 0.96, 1.0];
    pushLoft(a, [
      { x:  0.30, ry: 0.142, rz: 0.115, flex: 0.00, topCol: top, sideCol: side, bellyCol: bel },
      { x:  0.12, ry: 0.205, rz: 0.148, flex: 0.06, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.08, ry: 0.175, rz: 0.122, flex: 0.24, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.24, ry: 0.115, rz: 0.078, flex: 0.52, topCol: top, sideCol: side, bellyCol: bel },
      { x: -0.36, ry: 0.058, rz: 0.036, flex: 0.76, topCol: top, sideCol: side, bellyCol: bel }
    ], { noseLen: 0.045, tailCapLen: 0.02 });
    // Upper glowing fangs & jagged dorsal spine fins
    [0.32, 0.28, 0.24].forEach((fx, i) => {
      pushBox(a, fx, -0.01,  0.068 - i * 0.01, 0.014, 0.042, 0.012, 0, 0, 0.15, fang, BAND.RUNE, 0.90, 0.0);
      pushBox(a, fx, -0.01, -0.068 + i * 0.01, 0.014, 0.042, 0.012, 0, 0, 0.15, fang, BAND.RUNE, 0.90, 0.0);
    });
    pushFin(a, [0.02, 0.18, 0], [-0.18, 0.12, 0], [-0.06, 0.30, 0], [-0.22, 0.24, 0], 0.018, top, lum, BAND.FINS, 0.35, 0.16, 0.44, 0.26, 0.54);
    [-1, 1].forEach(s => {
      pushFin(a, [0.12, -0.08, s * 0.135], [0.02, -0.10, s * 0.135], [-0.05, -0.16, s * 0.26], [-0.13, -0.17, s * 0.22], 0.016, top, lum, BAND.FINS, 0.35, 0.08, 0.18, 0.22, 0.32);
    });
    pushTailFork(a, -0.36, 0, 0.19, 0.19, -0.54, -0.44, 0.018, top, lum, BAND.FINS, 0.35, 0.76, 1.0);
    pushEyes(a, 0.23, 0.085, 0.098, 0.036, lum, 0.95);
    // Articulated huge lower jaw with glowing fangs
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.31, -0.085, 0, 0.16, 0.046, 0.148, 0, 0, 0.22, top, BAND.SCALES, 0, 0.0);
    [0.37, 0.32, 0.27].forEach(fx => {
      pushBox(jawAcc, fx, -0.048,  0.056, 0.016, 0.048, 0.012, 0, 0, -0.18, fang, BAND.RUNE, 0.95, 0.0);
      pushBox(jawAcc, fx, -0.048, -0.056, 0.016, 0.048, 0.012, 0, 0, -0.18, fang, BAND.RUNE, 0.95, 0.0);
    });
    // Overhead curved esca stalk & swinging pendant runic lantern
    const lantAcc = mkFishAcc();
    pushBox(lantAcc, 0.34, 0.25, 0, 0.22, 0.024, 0.024, 0, 0, -0.42, top, BAND.IRON, 0, 0.0);
    pushBox(lantAcc, 0.48, 0.18, 0, 0.022, 0.13, 0.022, 0, 0, -0.10, top, BAND.IRON, 0, 0.0);
    pushPrism(lantAcc, 0.50, 0.09, 0, 0.056, 0.056, 0.034, 0.034, 0.10, 6, 0, 0, 0, lum, BAND.RUNE, 1.0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.22, -0.08, 0], speed: 3.4, amp: 0.30 },
        { mesh: makeMeshFromAcc(createMesh, lantAcc), kind: 'lantern', pivot: [0.23, 0.18, 0], speed: 3.6, amp: 0.28 }
      ],
      showcaseCfg: { style: 'HEAVY', thrashFreq: 7.5, thrashAmp: 0.09, burstPeriod: 2.0, particles: { tint: [0.58, 0.86, 1.0], count: 7, star: true } }
    };
  }

  function buildAutomatoEscamado(createMesh) {
    const a = mkFishAcc();
    const br = [0.84, 0.62, 0.32], top = [0.64, 0.46, 0.24], bel = [0.46, 0.54, 0.58], cy = [0.24, 0.98, 0.94];
    pushLoft(a, [
      { x:  0.34, ry: 0.102, rz: 0.082, flex: 0.00, topCol: br, sideCol: br, bellyCol: bel, band: BAND.BRASS },
      { x:  0.16, ry: 0.168, rz: 0.124, flex: 0.06, topCol: top, sideCol: br, bellyCol: bel, band: BAND.BRASS },
      { x: -0.04, ry: 0.164, rz: 0.122, flex: 0.20, topCol: top, sideCol: br, bellyCol: bel, band: BAND.BRASS },
      { x: -0.22, ry: 0.115, rz: 0.086, flex: 0.46, topCol: top, sideCol: br, bellyCol: bel, band: BAND.IRON },
      { x: -0.36, ry: 0.056, rz: 0.042, flex: 0.72, topCol: bel, sideCol: bel, bellyCol: bel, band: BAND.IRON }
    ], { nSides: 8, smooth: false, noseLen: 0.05, tailCapLen: 0.02 });
    // Golem glowing cyan optical visor across snout + blade fins
    pushBox(a, 0.34, 0.042, 0, 0.09, 0.036, 0.145, 0, 0, 0, cy, BAND.RUNE, 1.0, 0.0);
    pushFin(a, [0.06, 0.16, 0], [-0.15, 0.13, 0], [-0.03, 0.30, 0], [-0.19, 0.24, 0], 0.020, br, cy, BAND.BRASS, 0.35, 0.16, 0.42, 0.24, 0.50);
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.06, s * 0.115], [0.06, -0.08, s * 0.115], [-0.02, -0.14, s * 0.25], [-0.10, -0.15, s * 0.21], 0.018, br, cy, BAND.BRASS, 0.25, 0.08, 0.18, 0.20, 0.28);
    });
    // Articulated lateral pumping pistons ('valve') + spinning rear bronze propeller ('turbine')
    const pistAcc = mkFishAcc();
    [-1, 1].forEach(s => {
      pushBox(pistAcc, 0.02, 0.02, s * 0.135, 0.20, 0.048, 0.038, 0, 0, 0, bel, BAND.IRON, 0, 0.16);
      pushBox(pistAcc, 0.02, 0.05, s * 0.138, 0.07, 0.035, 0.042, 0, 0, 0, cy, BAND.RUNE, 0.85, 0.16);
    });
    const propAcc = mkFishAcc();
    pushPrism(propAcc, -0.43, 0, 0, 0.042, 0.042, 0.026, 0.026, 0.12, 6, 0, 0, Math.PI * 0.5, br, BAND.BRASS, 0, 0.80);
    pushBox(propAcc, -0.46, 0, 0, 0.022, 0.34, 0.052, 0, 0, 0, br, BAND.BRASS, 0.15, 0.85);
    pushBox(propAcc, -0.46, 0, 0, 0.022, 0.052, 0.34, 0, 0, 0, cy, BAND.RUNE, 0.65, 0.85);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, pistAcc), kind: 'valve', pivot: [0.02, 0.02, 0], speed: 6.2, amp: 0.04 },
        { mesh: makeMeshFromAcc(createMesh, propAcc), kind: 'turbine', axis: 'x', pivot: [-0.43, 0, 0], speed: 6.5 }
      ],
      showcaseCfg: { style: 'MECHANIC', thrashFreq: 8.5, thrashAmp: 0.06, burstPeriod: 1.75, particles: { tint: [0.35, 0.98, 0.96], count: 7, star: true } }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. LENDÁRIOS (4 Espécies) — Esculturas Monumentais Multi-Camada + Aura
  // ═══════════════════════════════════════════════════════════════════════════
  function buildLeviathan(createMesh) {
    const a = mkFishAcc();
    const gold = [1.0, 0.84, 0.26], top = [0.76, 0.50, 0.14], bel = [0.98, 0.94, 0.72], sun = [1.0, 0.96, 0.58], crim = [0.90, 0.30, 0.22];
    pushLoft(a, [
      { x:  0.44, ry: 0.072, rz: 0.058, flex: 0.00, topCol: top, sideCol: gold, bellyCol: bel },
      { x:  0.24, ry: 0.155, rz: 0.105, flex: 0.06, topCol: top, sideCol: gold, bellyCol: bel },
      { x:  0.00, ry: 0.168, rz: 0.112, flex: 0.22, topCol: top, sideCol: gold, bellyCol: bel },
      { x: -0.22, ry: 0.128, rz: 0.084, flex: 0.48, topCol: top, sideCol: gold, bellyCol: bel },
      { x: -0.42, ry: 0.066, rz: 0.042, flex: 0.76, topCol: top, sideCol: gold, bellyCol: bel }
    ], { noseLen: 0.09, tailCapLen: 0.02 });
    // Ornate overlapping solar gold flank armor + glowing white-gold runic dorsal veins
    [0.18, 0.04, -0.10, -0.24].forEach((px, idx) => {
      const sc = 1.0 - idx * 0.12;
      const fl = 0.08 + idx * 0.16;
      [-1, 1].forEach(s => {
        pushBox(a, px, 0.015, s * (0.108 * sc), 0.12, 0.095 * sc, 0.022, 0, s * 0.06, 0.12, gold, BAND.BRASS, 0.2, fl);
        pushBox(a, px, 0.055, s * (0.098 * sc), 0.10, 0.020, 0.016, 0, 0, 0.06, sun, BAND.RUNE, 0.92, fl);
      });
    });
    // 7-spined golden dorsal crown
    for (let i = 0; i < 7; i++) {
      const sx = 0.22 - i * 0.085;
      const sy = 0.155 - Math.abs(i - 2.5) * 0.015;
      const h = i % 2 === 0 ? 0.17 : 0.13;
      pushPrism(a, sx, sy + h * 0.42, 0, 0.024, 0.020, 0.004, 0.004, h, 5, 0, 0, -0.35, i % 2 === 0 ? sun : gold, BAND.BRASS, i % 2 === 0 ? 0.65 : 0.25, 0.08 + i * 0.10);
    }
    pushFin(a, [-0.14, -0.12, 0], [-0.32, -0.07, 0], [-0.22, -0.25, 0], [-0.36, -0.19, 0], 0.020, gold, crim, BAND.FINS, 0.2, 0.36, 0.64, 0.44, 0.72);
    [-1, 1].forEach(s => {
      pushFin(a, [0.20, -0.06, s * 0.095], [0.08, -0.09, s * 0.095], [-0.02, -0.16, s * 0.28], [-0.12, -0.17, s * 0.24], 0.018, gold, crim, BAND.FINS, 0.2, 0.08, 0.18, 0.24, 0.36);
    });
    pushTailFork(a, -0.42, 0, 0.26, 0.26, -0.66, -0.50, 0.022, gold, sun, BAND.RUNE, 0.55, 0.76, 1.0);
    pushEyes(a, 0.34, 0.044, 0.076, 0.042, sun, 0.85);
    // Articulated double-toothed golden jaw
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.42, -0.036, 0, 0.18, 0.038, 0.092, 0, 0, 0.05, gold, BAND.BRASS, 0.15, 0.0);
    [0.47, 0.42, 0.37].forEach(tx => {
      pushBox(jawAcc, tx, -0.012,  0.035, 0.015, 0.030, 0.012, 0, 0, 0, sun, BAND.RUNE, 0.9, 0.0);
      pushBox(jawAcc, tx, -0.012, -0.035, 0.015, 0.030, 0.012, 0, 0, 0, sun, BAND.RUNE, 0.9, 0.0);
    });
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.32, -0.03, 0], speed: 3.8, amp: 0.28 }],
      showcaseCfg: { style: 'MONUMENTAL', thrashFreq: 6.0, thrashAmp: 0.11, burstPeriod: 2.2, particles: { tint: [1.0, 0.90, 0.36], count: 9, star: true } }
    };
  }

  function buildStoneGuardian(createMesh) {
    const a = mkFishAcc();
    const rock = [0.46, 0.42, 0.38], dark = [0.26, 0.24, 0.24], br = [0.84, 0.62, 0.30], turq = [0.24, 0.98, 0.90];
    pushLoft(a, [
      { x:  0.40, ry: 0.128, rz: 0.105, flex: 0.00, topCol: rock, sideCol: dark, bellyCol: dark, band: BAND.STONE },
      { x:  0.20, ry: 0.195, rz: 0.148, flex: 0.05, topCol: rock, sideCol: rock, bellyCol: dark, band: BAND.STONE },
      { x: -0.02, ry: 0.198, rz: 0.146, flex: 0.18, topCol: rock, sideCol: rock, bellyCol: dark, band: BAND.STONE },
      { x: -0.22, ry: 0.145, rz: 0.108, flex: 0.44, topCol: rock, sideCol: dark, bellyCol: dark, band: BAND.STONE },
      { x: -0.40, ry: 0.078, rz: 0.056, flex: 0.74, topCol: rock, sideCol: dark, bellyCol: dark, band: BAND.STONE }
    ], { nSides: 6, smooth: false, noseLen: 0.05, tailCapLen: 0.02 });
    // Exposed glowing turquoise Golem core inside carved rock ribcage + bronze frames
    pushBox(a, 0.02, 0.02, 0, 0.20, 0.14, 0.24, 0.3, 0.4, 0.2, turq, BAND.RUNE, 1.0, 0.16);
    [0.16, 0.03, -0.10, -0.24].forEach((rx, idx) => {
      const sc = 1.0 - idx * 0.12;
      const fl = 0.06 + idx * 0.14;
      pushBox(a, rx, 0.14 * sc, 0, 0.095, 0.13 * sc, 0.23 * sc, 0, 0, -0.12, rock, BAND.STONE, 0, fl);
      pushBox(a, rx, 0.0, 0, 0.042, 0.37 * sc, 0.295 * sc, 0, 0, 0, br, BAND.BRASS, 0.12, fl);
    });
    // Heavy stone-bronze dorsal monoliths & pectoral fins
    pushFin(a, [0.10, 0.19, 0], [-0.18, 0.14, 0], [0.02, 0.35, 0], [-0.22, 0.28, 0], 0.032, rock, br, BAND.STONE, 0.1, 0.15, 0.40, 0.22, 0.48);
    [-1, 1].forEach(s => {
      pushFin(a, [0.18, -0.07, s * 0.14], [0.04, -0.09, s * 0.14], [-0.04, -0.16, s * 0.30], [-0.14, -0.17, s * 0.25], 0.028, rock, br, BAND.STONE, 0, 0.06, 0.18, 0.18, 0.28);
    });
    pushTailFork(a, -0.40, 0, 0.22, 0.22, -0.60, -0.48, 0.030, br, turq, BAND.BRASS, 0.28, 0.74, 1.0);
    // Glowing Golem slit eyes
    [-1, 1].forEach(s => {
      pushBox(a, 0.33, 0.065, s * 0.112, 0.085, 0.034, 0.026, 0, s * 0.15, 0, turq, BAND.RUNE, 1.0, 0.0);
    });
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.36, -0.08, 0, 0.18, 0.062, 0.185, 0, 0, 0.08, br, BAND.STONE, 0, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.25, -0.08, 0], speed: 2.8, amp: 0.24 }],
      showcaseCfg: { style: 'MONUMENTAL', thrashFreq: 4.5, thrashAmp: 0.06, burstPeriod: 2.5, particles: { tint: [0.30, 0.98, 0.92], count: 9, star: true } }
    };
  }

  function buildSoberanoSinoAfogado(createMesh) {
    const a = mkFishAcc();
    const ab = [0.16, 0.36, 0.62], mid = [0.34, 0.66, 0.94], bel = [0.68, 0.84, 0.96], br = [0.88, 0.68, 0.32], cy = [0.34, 0.92, 1.0];
    pushLoft(a, [
      { x:  0.42, ry: 0.135, rz: 0.112, flex: 0.00, topCol: br, sideCol: br, bellyCol: ab, band: BAND.BRASS },
      { x:  0.22, ry: 0.210, rz: 0.152, flex: 0.06, topCol: ab, sideCol: mid, bellyCol: bel },
      { x: -0.02, ry: 0.205, rz: 0.148, flex: 0.22, topCol: ab, sideCol: mid, bellyCol: bel },
      { x: -0.24, ry: 0.145, rz: 0.102, flex: 0.48, topCol: ab, sideCol: mid, bellyCol: bel },
      { x: -0.44, ry: 0.075, rz: 0.052, flex: 0.76, topCol: ab, sideCol: mid, bellyCol: bel }
    ], { noseLen: 0.065, tailCapLen: 0.02 });
    // Carved drowned-bell bronze helmet skull & giant side resonator plates
    pushPrism(a, 0.34, 0.06, 0, 0.15, 0.14, 0.11, 0.10, 0.22, 8, 0, 0, -Math.PI * 0.45, br, BAND.BRASS, 0.15, 0.02);
    [-1, 1].forEach(s => {
      [0.14, -0.02, -0.18].forEach((px, idx) => {
        pushBox(a, px, 0.02, s * (0.155 - idx * 0.02), 0.12, 0.18 - idx * 0.025, 0.028, 0, s * 0.06, 0, idx % 2 === 0 ? br : ab, BAND.BRASS, 0.15, 0.10 + idx * 0.16);
        pushBox(a, px, 0.05, s * (0.165 - idx * 0.02), 0.09, 0.024, 0.014, 0, 0, 0, cy, BAND.RUNE, 0.90, 0.10 + idx * 0.16);
      });
      pushFin(a, [0.18, -0.08, s * 0.14], [0.04, -0.10, s * 0.14], [-0.04, -0.18, s * 0.32], [-0.16, -0.19, s * 0.26], 0.024, br, cy, BAND.BRASS, 0.25, 0.08, 0.18, 0.22, 0.34);
    });
    // Monumental dorsal & crescent caudal tail
    pushFin(a, [0.14, 0.20, 0], [-0.20, 0.14, 0], [-0.02, 0.38, 0], [-0.28, 0.30, 0], 0.026, br, cy, BAND.FINS, 0.40, 0.14, 0.46, 0.26, 0.56);
    pushTailFork(a, -0.44, 0, 0.28, 0.28, -0.68, -0.52, 0.026, br, cy, BAND.RUNE, 0.50, 0.76, 1.0);
    pushEyes(a, 0.34, 0.062, 0.118, 0.040, cy, 0.95);
    // Swinging bronze bell clappers suspended under chin
    const clapAcc = mkFishAcc();
    [-0.055, 0.055].forEach(cz => {
      pushBox(clapAcc, 0.32, -0.12, cz, 0.022, 0.11, 0.022, 0, 0, 0.1, br, BAND.BRASS, 0, 0.0);
      pushPrism(clapAcc, 0.32, -0.19, cz, 0.040, 0.040, 0.028, 0.028, 0.065, 6, 0, 0, 0, cy, BAND.BRASS, 0.45, 0.0);
    });
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [{ mesh: makeMeshFromAcc(createMesh, clapAcc), kind: 'clapper', pivot: [0.32, -0.07, 0], speed: 4.4, amp: 0.36 }],
      showcaseCfg: { style: 'MONUMENTAL', thrashFreq: 4.2, thrashAmp: 0.08, burstPeriod: 2.6, particles: { tint: [0.42, 0.88, 1.0], count: 10, star: true } }
    };
  }

  function buildLeviataFenda(createMesh) {
    const a = mkFishAcc();
    const steel = [0.34, 0.42, 0.48], dark = [0.20, 0.24, 0.28], br = [0.84, 0.62, 0.30], cy = [0.22, 0.98, 0.96];
    pushLoft(a, [
      { x:  0.46, ry: 0.120, rz: 0.095, flex: 0.00, topCol: steel, sideCol: dark, bellyCol: steel, band: BAND.IRON },
      { x:  0.24, ry: 0.195, rz: 0.148, flex: 0.06, topCol: steel, sideCol: steel, bellyCol: dark, band: BAND.IRON },
      { x:  0.00, ry: 0.192, rz: 0.145, flex: 0.20, topCol: steel, sideCol: steel, bellyCol: dark, band: BAND.IRON },
      { x: -0.24, ry: 0.142, rz: 0.102, flex: 0.48, topCol: steel, sideCol: dark, bellyCol: dark, band: BAND.IRON },
      { x: -0.46, ry: 0.074, rz: 0.052, flex: 0.76, topCol: steel, sideCol: dark, bellyCol: dark, band: BAND.IRON }
    ], { nSides: 8, smooth: false, noseLen: 0.07, tailCapLen: 0.02 });
    // Segmented oxidized-steel armor ribs & pulsing cyan ether veins
    [0.24, 0.08, -0.08, -0.24].forEach((rx, idx) => {
      const sc = 1.0 - idx * 0.12;
      const fl = 0.06 + idx * 0.15;
      pushBox(a, rx, 0.01, 0, 0.065, 0.38 * sc, 0.30 * sc, 0, 0, 0, steel, BAND.IRON, 0, fl);
      pushBox(a, rx, 0.02, 0, 0.085, 0.042, 0.315 * sc, 0, 0, 0, cy, BAND.RUNE, 0.96, fl);
    });
    // Twin dorsal turbine housings
    [-1, 1].forEach(s => {
      pushBox(a, -0.04, 0.21, s * 0.088, 0.24, 0.095, 0.088, 0, 0, 0, br, BAND.BRASS, 0.1, 0.20);
      pushFin(a, [0.20, -0.08, s * 0.135], [0.06, -0.10, s * 0.135], [-0.04, -0.18, s * 0.34], [-0.16, -0.19, s * 0.28], 0.024, steel, cy, BAND.IRON, 0.35, 0.08, 0.18, 0.22, 0.34);
    });
    // Massive split industrial rudder tail
    pushTailFork(a, -0.46, 0, 0.29, 0.29, -0.70, -0.52, 0.026, steel, cy, BAND.RUNE, 0.55, 0.76, 1.0);
    pushEyes(a, 0.36, 0.055, 0.102, 0.042, cy, 1.0);
    // Spinning twin dorsal turbine rotors ('turbine') + colossal industrial lower jaw ('jaw')
    const turbAcc = mkFishAcc();
    [-1, 1].forEach(s => {
      pushPrism(turbAcc, -0.17, 0.21, s * 0.088, 0.055, 0.055, 0.055, 0.055, 0.032, 6, 0, 0, Math.PI * 0.5, br, BAND.BRASS, 0.3, 0.24);
      pushBox(turbAcc, -0.19, 0.21, s * 0.088, 0.018, 0.16, 0.032, 0, 0, 0, cy, BAND.RUNE, 0.85, 0.24);
      pushBox(turbAcc, -0.19, 0.21, s * 0.088, 0.018, 0.032, 0.16, 0, 0, 0, cy, BAND.RUNE, 0.85, 0.24);
    });
    const jawAcc = mkFishAcc();
    pushBox(jawAcc, 0.42, -0.068, 0, 0.20, 0.052, 0.165, 0, 0, 0.06, steel, BAND.IRON, 0, 0.0);
    pushBox(jawAcc, 0.49, -0.052, 0, 0.06, 0.032, 0.145, 0, 0, 0, cy, BAND.RUNE, 0.9, 0.0);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [
        { mesh: makeMeshFromAcc(createMesh, turbAcc), kind: 'turbine', axis: 'x', pivot: [-0.18, 0.21, 0], speed: 5.5 },
        { mesh: makeMeshFromAcc(createMesh, jawAcc), kind: 'jaw', pivot: [0.30, -0.065, 0], speed: 3.2, amp: 0.26 }
      ],
      showcaseCfg: { style: 'MONUMENTAL', thrashFreq: 5.0, thrashAmp: 0.095, burstPeriod: 2.3, particles: { tint: [0.22, 0.98, 0.96], count: 10, star: true } }
    };
  }

  // Baseline procedural model builder (fallback for unknown IDs)
  function buildDefaultFish(createMesh, spDef) {
    const a = mkFishAcc();
    const c = (spDef && spDef.tint) || [0.78, 0.84, 0.92];
    const topC = [clamp01(c[0] * 0.72), clamp01(c[1] * 0.78), clamp01(c[2] * 0.92)];
    const belC = [clamp01(c[0] * 0.45 + 0.50), clamp01(c[1] * 0.45 + 0.50), clamp01(c[2] * 0.42 + 0.48)];
    const finC = [clamp01(c[0] * 0.92 + 0.08), clamp01(c[1] * 0.85 + 0.06), clamp01(c[2] * 0.75)];
    pushLoft(a, [
      { x:  0.34, ry: 0.075, rz: 0.048, flex: 0.00, topCol: topC, sideCol: c, bellyCol: belC },
      { x:  0.18, ry: 0.140, rz: 0.088, flex: 0.08, topCol: topC, sideCol: c, bellyCol: belC },
      { x:  0.00, ry: 0.155, rz: 0.095, flex: 0.24, topCol: topC, sideCol: c, bellyCol: belC },
      { x: -0.18, ry: 0.115, rz: 0.068, flex: 0.48, topCol: topC, sideCol: c, bellyCol: belC },
      { x: -0.34, ry: 0.055, rz: 0.032, flex: 0.76, topCol: topC, sideCol: c, bellyCol: belC }
    ], { noseLen: 0.06, tailCapLen: 0.02 });
    pushTailFork(a, -0.34, 0, 0.17, 0.17, -0.52, -0.43, 0.022, c, finC, BAND.FINS, 0, 0.76, 1.0);
    pushFin(a, [0.06, 0.13, 0], [-0.14, 0.09, 0], [-0.02, 0.27, 0], [-0.18, 0.23, 0], 0.020, topC, finC, BAND.FINS, 0, 0.2, 0.46, 0.26, 0.54);
    [-1, 1].forEach(s => {
      pushFin(a, [0.16, -0.05, s * 0.075], [0.08, -0.07, s * 0.075], [0.02, -0.11, s * 0.19], [-0.04, -0.13, s * 0.17], 0.015, c, finC, BAND.FINS, 0, 0.08, 0.18, 0.24, 0.34);
    });
    pushEyes(a, 0.26, 0.045, 0.065, 0.038);
    return {
      main: makeMeshFromAcc(createMesh, a),
      parts: [],
      showcaseCfg: { style: 'FRANTIC', thrashFreq: 13.0, thrashAmp: 0.11, burstPeriod: 1.8, particles: { tint: [0.75, 0.92, 1.0], count: 4 } }
    };
  }

  function createFishModels(createMesh, speciesDefs) {
    const builders = {
      lambari: buildLambari,
      riscafio: buildRiscafio,
      trout: buildTrout,
      cascudo_campanario: buildCascudoCampanario,
      tilapia: buildTilapia,
      bass: buildBass,
      rebitado_usina: buildRebitadoUsina,
      lascazul: buildLascazul,
      carp: buildCarp,
      lucio_vidralume: buildLucioVidralume,
      catfish: buildCatfish,
      raia_veu_cinzento: buildRaiaVeuCinzento,
      dorado: buildDorado,
      prisma_caverna: buildPrismaCaverna,
      carapaca_valvula: buildCarapacaValvula,
      sand_trout: buildSandTrout,
      coroa_de_ambar: buildCoroaDeAmbar,
      rune_eel: buildRuneEel,
      pirarucu: buildPirarucu,
      ether_manta: buildEtherManta,
      bronze_nautilus: buildBronzeNautilus,
      abyss_lantern: buildAbyssLantern,
      automato_escamado: buildAutomatoEscamado,
      leviathan: buildLeviathan,
      stone_guardian: buildStoneGuardian,
      soberano_sino_afogado: buildSoberanoSinoAfogado,
      leviata_fenda: buildLeviataFenda
    };
    const models = {};
    (speciesDefs || []).forEach(sp => {
      models[sp.id] = builders[sp.id] ? builders[sp.id](createMesh, sp) : buildDefaultFish(createMesh, sp);
    });
    models._default = buildDefaultFish(createMesh, { tint: [0.8, 0.85, 0.9] });
    return models;
  }

  window.WildApp.Fish3D = {
    BAND,
    bandUV,
    mkFishAcc,
    pushLoft,
    pushFin,
    pushTailFork,
    pushBox,
    pushPrism,
    pushEyes,
    makeMeshFromAcc,
    createFishModels
  };
})();
