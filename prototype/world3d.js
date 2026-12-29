window.WildApp = window.WildApp || {};

(function () {
  function sampleCanyonLakebedY(x, z) {
    let h = -2.45;
    // Shallow sandy shelves (+0.85m..-1.55m) along east pier, perimeter banks, and Moonflow Islet
    const eastShelf = Math.max(0, Math.min(1, (x + 6.2) / 7.2));
    h += eastShelf * (0.42 + 0.58 * eastShelf) * 1.48;
    const westShelf = Math.max(0, Math.min(1, (-31.8 - x) / 5.4));
    h += westShelf * westShelf * 1.35;
    const northShelf = Math.max(0, Math.min(1, (-15.0 - z) / 6.0));
    h += northShelf * northShelf * 0.92;
    const southShelf = Math.max(0, Math.min(1, (z - 14.8) / 6.2));
    h += southShelf * southShelf * 0.88;
    // Southwest sandy cove shelf
    const dSwCove = Math.hypot(x + 29.8, z - 14.0);
    if (dSwCove < 6.4) {
      const t = 1.0 - dSwCove / 6.4;
      h += t * t * 1.25;
    }
    const dIsl = Math.hypot(x + 18.0, z - 2.0);
    if (dIsl < 7.2) {
      const t = 1.0 - dIsl / 7.2;
      h += t * t * 1.55;
    }

    // Sinuous submerged sandbars curving across central & southern lagoon (-1.4m..-2.0m)
    const bar1CenterX = -8.6 - 2.4 * Math.sin((z + 5.0) * 0.28);
    if (z > -11.5 && z < 4.5) {
      const dBar1 = Math.abs(x - bar1CenterX);
      if (dBar1 < 3.6) {
        const w = 1.0 - dBar1 / 3.6;
        const endFade = Math.min(1, (z + 11.5) / 3.0) * Math.min(1, (4.5 - z) / 3.0);
        h += w * w * 0.96 * endFade;
      }
    }
    const bar2CenterZ = 12.6 + 1.2 * Math.cos((x + 12.0) * 0.36);
    if (x > -20.5 && x < -6.0) {
      const dBar2 = Math.abs(z - bar2CenterZ);
      if (dBar2 < 3.2) {
        const w = 1.0 - dBar2 / 3.2;
        const endFade = Math.min(1, (x + 20.5) / 3.0) * Math.min(1, (-6.0 - x) / 3.0);
        h += w * w * 0.88 * endFade;
      }
    }

    // Deep carved basins (+4.2m to +5.6m): Waterfall Plunge Pool, Golem Vault Pit, West Abyss Trench, South Channel
    const dWf = Math.hypot(x + 5.2, z + 15.8);
    if (dWf < 7.6) {
      const t = 1.0 - dWf / 7.6;
      h -= t * t * 2.55;
    }
    const dGolem = Math.hypot(x + 18.6, z + 17.8);
    if (dGolem < 5.8) {
      const t = 1.0 - dGolem / 5.8;
      h -= t * t * 2.25;
    }
    // Elongated Western Abyss trench (-29.2..-26.4, -5.6..3.8) reaching ~ -5.55m
    const abX = Math.max(-29.2, Math.min(-26.4, x));
    const abZ = Math.max(-5.6, Math.min(3.8, z));
    const dAbyss = Math.hypot(x - abX, z - abZ);
    if (dAbyss < 8.4) {
      const t = 1.0 - dAbyss / 8.4;
      h -= t * t * 3.15;
    }
    const dSouth = Math.hypot(x + 4.2, z - 16.2);
    if (dSouth < 5.8) {
      const t = 1.0 - dSouth / 5.8;
      h -= t * t * 1.95;
    }

    // Two narrow natural bedrock crevices (-0.95m deeper) with subtle shoulder lips
    const distToSeg = (px, pz, ax, az, bx, bz) => {
      const dx = bx - ax, dz = bz - az;
      const len2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
      return Math.hypot(px - (ax + u * dx), pz - (az + u * dz));
    };
    const dFiss1 = distToSeg(x, z, -24.5, 4.2, -19.2, -2.2);
    if (dFiss1 < 2.10) {
      const t = 1.0 - dFiss1 / 2.10;
      h -= Math.pow(t, 1.75) * 1.05;
      if (dFiss1 > 1.12) h += (1.0 - Math.abs(dFiss1 - 1.55) / 0.50) * 0.14;
    }
    const dFiss2 = distToSeg(x, z, -14.8, -13.2, -9.8, -9.4);
    if (dFiss2 < 1.95) {
      const t = 1.0 - dFiss2 / 1.95;
      h -= Math.pow(t, 1.75) * 0.96;
    }

    // Multi-frequency organic seabed undulations & sand ripples
    h += 0.18 * Math.sin(x * 0.25 + z * 0.18) + 0.10 * Math.cos(x * 0.45 - z * 0.34) + 0.05 * Math.sin(x * 0.95 + z * 0.72);
    return Math.max(-5.65, Math.min(-0.85, h));
  }

  function sampleSanctuaryLakebedY(x, z) {
    let h = -2.35;
    const dCamp = Math.hypot(x - 6.2, z - 0.2);
    if (dCamp < 6.4) h += Math.pow(1.0 - dCamp / 6.4, 2) * 1.25;
    const dSw = Math.hypot(x + 13.8, z - 10.2);
    if (dSw < 6.2) h += Math.pow(1.0 - dSw / 6.2, 2) * 1.15;
    const eastRim = Math.max(0, Math.min(1, (x - 8.5) / 7.5));
    h += eastRim * eastRim * 1.05;
    const dBell = Math.hypot(x + 9.5, z + 8.5);
    if (dBell < 8.8) h -= Math.pow(1.0 - dBell / 8.8, 2) * 2.75;
    const dWest = Math.hypot(x + 18.5, z + 3.0);
    if (dWest < 7.8) h -= Math.pow(1.0 - dWest / 7.8, 2) * 2.25;
    h += 0.16 * Math.sin(x * 0.28 + z * 0.22) + 0.08 * Math.cos(x * 0.5 - z * 0.38);
    return Math.max(-5.25, Math.min(-1.02, h));
  }

  function sampleGrottoLakebedY(x, z) {
    let h = -2.25;
    const dEast = Math.max(0, Math.min(1, (x - 6.8) / 8.2));
    h += dEast * dEast * 1.15;
    const dSouth = Math.max(0, Math.min(1, (z - 7.5) / 7.5));
    h += dSouth * dSouth * 0.90;
    const dWhirl = Math.hypot(x + 10.5, z + 7.2);
    if (dWhirl < 9.2) h -= Math.pow(1.0 - dWhirl / 9.2, 2) * 2.95;
    const dFac = Math.hypot(x - 4.0, z + 8.5);
    if (dFac < 5.5) h -= Math.pow(1.0 - dFac / 5.5, 2) * 1.10;
    h += 0.15 * Math.cos(x * 0.32 - z * 0.25) + 0.08 * Math.sin(x * 0.6 + z * 0.4);
    return Math.max(-5.35, Math.min(-1.05, h));
  }

  function createWorld(gl) {
    function createMesh(pos, norm, uv, em, wind = null, ao = null, color = null, fishFlex = null) {
      const m = { count: pos.length / 3 };
      const mk = (arr) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
        return b;
      };
      m.vboPos = mk(pos); m.vboNorm = mk(norm); m.vboUv = mk(uv); m.vboEm = mk(em);
      if (wind && wind.length === m.count) m.vboWind = mk(wind);
      if (ao && ao.length === m.count) m.vboAo = mk(ao);
      if (color && color.length === m.count * 3) m.vboColor = mk(color);
      if (fishFlex && fishFlex.length === m.count) m.vboFishFlex = mk(fishFlex);
      return m;
    }
    function buildBaseAo(d, floorY = 1.31, band = 0.50, minAo = 0.62, roofY = null) {
      const n = d.pos.length / 3;
      const out = new Array(n);
      for (let i = 0; i < n; i++) {
        const y = d.pos[i * 3 + 1];
        const ny = d.norm[i * 3 + 1];
        let k = 1.0;
        if (y >= floorY - 0.14 && y < floorY + band && ny < 0.78) {
          const t = Math.max(0, Math.min(1, (y - floorY) / band));
          const sm = t * t * (3 - 2 * t);
          k = Math.min(k, minAo + (1.0 - minAo) * sm);
        }
        if (roofY !== null && y > roofY - 0.36 && y <= roofY + 0.06 && ny < 0.78) {
          const t = Math.max(0, Math.min(1, (roofY + 0.06 - y) / 0.42));
          k = Math.min(k, 1.0 - 0.24 * t);
        }
        out[i] = k;
      }
      return out;
    }
    function buildCanyonAo(d) {
      const n = d.pos.length / 3;
      const out = new Array(n);
      for (let i = 0; i < n; i++) {
        const y = d.pos[i * 3 + 1];
        const ny = d.norm[i * 3 + 1];
        let k = 1.0;
        if (ny < 0.78) {
          if (y >= 1.18 && y < 2.05) {
            const t = Math.max(0, Math.min(1, (y - 1.24) / 0.81));
            k = Math.min(k, 0.62 + 0.38 * (t * t * (3 - 2 * t)));
          } else if (y >= -0.25 && y < 0.55) {
            const t = Math.max(0, Math.min(1, (y + 0.15) / 0.70));
            k = Math.min(k, 0.64 + 0.36 * (t * t * (3 - 2 * t)));
          }
        }
        out[i] = k;
      }
      return out;
    }

    function pushBox(a, cx, cy, cz, sx, sy, sz, uvS = 1, em = 0, skipTop = false) {
      const hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const faces = [
        {n:[0,0,1],v:[[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]],u:[sx,sy]},
        {n:[0,0,-1],v:[[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]],u:[sx,sy]},
        ...(!skipTop ? [{n:[0,1,0],v:[[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]],u:[sx,sz]}] : []),
        {n:[0,-1,0],v:[[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]],u:[sx,sz]},
        {n:[1,0,0],v:[[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]],u:[sz,sy]},
        {n:[-1,0,0],v:[[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]],u:[sz,sy]}
      ];
      faces.forEach(f => {
        const segU = Math.max(1, Math.min(14, Math.ceil(f.u[0] / 3.2)));
        const segV = Math.max(1, Math.min(14, Math.ceil(f.u[1] / 3.2)));
        const v00 = f.v[3], v10 = f.v[2], v11 = f.v[1], v01 = f.v[0];
        const bilerp = (u, v) => [
          cx + (1 - v) * ((1 - u) * v00[0] + u * v10[0]) + v * ((1 - u) * v01[0] + u * v11[0]),
          cy + (1 - v) * ((1 - u) * v00[1] + u * v10[1]) + v * ((1 - u) * v01[1] + u * v11[1]),
          cz + (1 - v) * ((1 - u) * v00[2] + u * v10[2]) + v * ((1 - u) * v01[2] + u * v11[2])
        ];
        const uMax = f.u[0] * uvS, vMax = f.u[1] * uvS;
        for (let iu = 0; iu < segU; iu++) {
          const u0 = iu / segU, u1 = (iu + 1) / segU;
          for (let iv = 0; iv < segV; iv++) {
            const v0 = iv / segV, v1 = (iv + 1) / segV;
            const pts = [bilerp(u0, v1), bilerp(u1, v1), bilerp(u1, v0), bilerp(u0, v0)];
            const uvs = [[u0 * uMax, v1 * vMax], [u1 * uMax, v1 * vMax], [u1 * uMax, v0 * vMax], [u0 * uMax, v0 * vMax]];
            [0,1,2,0,2,3].forEach(i => {
              a.pos.push(pts[i][0], pts[i][1], pts[i][2]);
              a.norm.push(f.n[0], f.n[1], f.n[2]);
              a.uv.push(uvs[i][0], uvs[i][1]);
              a.em.push(em);
            });
          }
        }
      });
    }

    function pushPlane(a, cx, cy, cz, sx, sz, uvS = 2, segX = 1, segZ = 1, uvSZ = null, swapUV = false) {
      const x0 = cx - sx / 2, z0 = cz - sz / 2;
      const dx = sx / segX, dz = sz / segZ;
      const vz = uvSZ == null ? uvS : uvSZ;
      for (let ix = 0; ix < segX; ix++) {
        for (let iz = 0; iz < segZ; iz++) {
          const px0 = x0 + ix * dx, px1 = px0 + dx;
          const pz0 = z0 + iz * dz, pz1 = pz0 + dz;
          const tx0 = ix / segX, tx1 = (ix + 1) / segX;
          const tz0 = iz / segZ, tz1 = (iz + 1) / segZ;
          const uvBL = swapUV ? [tz1 * vz, tx0 * uvS] : [tx0 * uvS, tz1 * vz];
          const uvBR = swapUV ? [tz1 * vz, tx1 * uvS] : [tx1 * uvS, tz1 * vz];
          const uvTR = swapUV ? [tz0 * vz, tx1 * uvS] : [tx1 * uvS, tz0 * vz];
          const uvTL = swapUV ? [tz0 * vz, tx0 * uvS] : [tx0 * uvS, tz0 * vz];
          const pts = [[px0, pz1, uvBL[0], uvBL[1]], [px1, pz1, uvBR[0], uvBR[1]], [px1, pz0, uvTR[0], uvTR[1]], [px0, pz0, uvTL[0], uvTL[1]]];
          [0,1,2,0,2,3].forEach(i => {
            a.pos.push(pts[i][0], cy, pts[i][1]);
            a.norm.push(0, 1, 0);
            a.uv.push(pts[i][2], pts[i][3]);
            a.em.push(0);
          });
        }
      }
    }

    function pushQuad(w, h, em = 0) {
      const hw = w / 2;
      return createMesh([-hw,0,0, hw,0,0, hw,h,0, -hw,0,0, hw,h,0, -hw,h,0], [0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1], [0,1,1,1,1,0,0,1,1,0,0,0], [em,em,em,em,em,em]);
    }

    function pushCenteredQuad(w, h, em = 0) {
      const hw = w / 2, hh = h / 2;
      return createMesh([-hw,-hh,0, hw,-hh,0, hw,hh,0, -hw,-hh,0, hw,hh,0, -hw,hh,0], [0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1], [0,1,1,1,1,0,0,1,1,0,0,0], [em,em,em,em,em,em]);
    }

    function pushHeroVolume(w, h) {
      const hw = w / 2;
      const pos = [], norm = [], uv = [], em = [];
      const zSlices = [-0.078, -0.042, -0.008];
      zSlices.forEach((z, idx) => {
        const scale = idx === 1 ? 1.015 : 1.0;
        const xL = -hw * scale, xR = hw * scale, yT = h * scale;
        const nz = idx === 0 ? -0.68 : 0.85;
        const nrm = (nx, ny) => {
          const l = Math.hypot(nx, ny, nz) || 1;
          return [nx / l, ny / l, nz / l];
        };
        const nBL = nrm(-0.44, -0.10), nBR = nrm(0.44, -0.10), nTR = nrm(0.44, 0.34), nTL = nrm(-0.44, 0.34);
        pos.push(xL, 0, z, xR, 0, z, xR, yT, z, xL, 0, z, xR, yT, z, xL, yT, z);
        norm.push(...nBL, ...nBR, ...nTR, ...nBL, ...nTR, ...nTL);
        uv.push(0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0);
        em.push(0, 0, 0, 0, 0, 0);
      });
      return createMesh(pos, norm, uv, em);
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

    function pushPrism(a, cx, y0, cz, rx0, rz0, rx1, rz1, h, sides = 6, rotY = 0, uvS = 0.5, em = 0) {
      const y1 = y0 + h;
      const bPts = [], tPts = [];
      for (let i = 0; i < sides; i++) {
        const ang = rotY + (i / sides) * Math.PI * 2;
        const c = Math.cos(ang), s = Math.sin(ang);
        bPts.push([cx + c * rx0, y0, cz + s * rz0]);
        tPts.push([cx + c * rx1, y1, cz + s * rz1]);
      }
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const b0 = bPts[i], b1 = bPts[j], t0 = tPts[i], t1 = tPts[j];
        const u0 = (i / sides) * uvS * 4, u1 = ((i + 1) / sides) * uvS * 4, vh = h * uvS;
        pushTri(a, b0, b1, t1, [u0, vh], [u1, vh], [u1, 0], em);
        if (rx1 > 0.03 && rz1 > 0.03) {
          pushTri(a, b0, t1, t0, [u0, vh], [u1, 0], [u0, 0], em);
        }
      }
      if (rx1 > 0.03 && rz1 > 0.03) {
        for (let i = 1; i < sides - 1; i++) {
          pushTri(a, tPts[0], tPts[i], tPts[i + 1], [0, 0], [uvS, 0], [uvS, uvS], em);
        }
      }
    }

    function pushRotatedBox(a, cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0, uvS = 0.5, em = 0) {
      const hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const cx0 = Math.cos(rx), sx0 = Math.sin(rx);
      const cy0 = Math.cos(ry), sy0 = Math.sin(ry);
      const cz0 = Math.cos(rz), sz0 = Math.sin(rz);
      const rotPt = (lx, ly, lz) => {
        let x1 = lx * cz0 - ly * sz0, y1 = lx * sz0 + ly * cz0, z1 = lz;
        let y2 = y1 * cx0 - z1 * sx0, z2 = y1 * sx0 + z1 * cx0;
        let x3 = x1 * cy0 + z2 * sy0, z3 = -x1 * sy0 + z2 * cy0;
        return [cx + x3, cy + y2, cz + z3];
      };
      const faces = [
        { v: [[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]], u: [sx, sy] },
        { v: [[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]], u: [sx, sy] },
        { v: [[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]], u: [sx, sz] },
        { v: [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]], u: [sx, sz] },
        { v: [[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]], u: [sz, sy] },
        { v: [[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]], u: [sz, sy] }
      ];
      faces.forEach(f => {
        const p = f.v.map(pt => rotPt(pt[0], pt[1], pt[2]));
        const uW = f.u[0] * uvS, uH = f.u[1] * uvS;
        pushTri(a, p[0], p[1], p[2], [0, uH], [uW, uH], [uW, 0], em);
        pushTri(a, p[0], p[2], p[3], [0, uH], [uW, 0], [0, 0], em);
      });
    }

    function pushSinglePlankBox(a, cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0, em = 0) {
      const hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const cx0 = Math.cos(rx), sx0 = Math.sin(rx);
      const cy0 = Math.cos(ry), sy0 = Math.sin(ry);
      const cz0 = Math.cos(rz), sz0 = Math.sin(rz);
      const rotPt = (lx, ly, lz) => {
        let x1 = lx * cz0 - ly * sz0, y1 = lx * sz0 + ly * cz0, z1 = lz;
        let y2 = y1 * cx0 - z1 * sx0, z2 = y1 * sx0 + z1 * cx0;
        let x3 = x1 * cy0 + z2 * sy0, z3 = -x1 * sy0 + z2 * cy0;
        return [cx + x3, cy + y2, cz + z3];
      };
      const faces = [
        { v: [[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]], u: [sx, sy] },
        { v: [[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]], u: [sx, sy] },
        { v: [[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]], u: [sx, sz] },
        { v: [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,-hy,hz]], u: [sx, sz] },
        { v: [[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]], u: [sz, sy] },
        { v: [[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]], u: [sz, sy] }
      ];
      faces.forEach(f => {
        const p = f.v.map(pt => rotPt(pt[0], pt[1], pt[2]));
        if (f.u[1] > f.u[0] * 1.15) {
          // Rotate UV 90deg so plank grain always runs along the longest face dimension
          pushTri(a, p[0], p[1], p[2], [0, 1], [0, 0], [1, 0], em);
          pushTri(a, p[0], p[2], p[3], [0, 1], [1, 0], [1, 1], em);
        } else {
          pushTri(a, p[0], p[1], p[2], [0, 1], [1, 1], [1, 0], em);
          pushTri(a, p[0], p[2], p[3], [0, 1], [1, 0], [0, 0], em);
        }
      });
    }

    const mkColAcc = () => ({ pos:[], norm:[], uv:[], em:[], ao:[], color:[] });
    const pushColTri = (a, p0, p1, p2, uv0, uv1, uv2, col, em = 0, ao0 = 1, ao1 = 1, ao2 = 1) => {
      const ux = p1[0]-p0[0], uy = p1[1]-p0[1], uz = p1[2]-p0[2];
      const vx = p2[0]-p0[0], vy = p2[1]-p0[1], vz = p2[2]-p0[2];
      let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const pts = [p0, p1, p2], uvs = [uv0, uv1, uv2], aos = [ao0, ao1, ao2];
      for (let i = 0; i < 3; i++) {
        a.pos.push(pts[i][0], pts[i][1], pts[i][2]);
        a.norm.push(nx, ny, nz);
        a.uv.push(uvs[i][0], uvs[i][1]);
        a.em.push(em);
        a.ao.push(aos[i]);
        a.color.push(col[0], col[1], col[2]);
      }
    };
    const pushColQuad2S = (a, p0, p1, p2, p3, u0, u1, v0, v1, col, em = 0, aoBot = 0.85, aoTop = 1.0) => {
      pushColTri(a, p0, p1, p2, [u0, v0], [u1, v0], [u1, v1], col, em, aoBot, aoBot, aoTop);
      pushColTri(a, p0, p2, p3, [u0, v0], [u1, v1], [u0, v1], col, em, aoBot, aoTop, aoTop);
      pushColTri(a, p0, p2, p1, [u0, v0], [u1, v1], [u1, v0], col, em, aoBot, aoTop, aoBot);
      pushColTri(a, p0, p3, p2, [u0, v0], [u0, v1], [u1, v1], col, em, aoBot, aoTop, aoTop);
    };
    const pushColBox = (a, cx, cy, cz, sx, sy, sz, uvS, col, em = 0, rx = 0, ry = 0, rz = 0, ao = 1.0) => {
      const start = a.pos.length / 3;
      if (rx || ry || rz) pushRotatedBox(a, cx, cy, cz, sx, sy, sz, rx, ry, rz, uvS, em);
      else pushBox(a, cx, cy, cz, sx, sy, sz, uvS, em);
      const added = a.pos.length / 3 - start;
      for (let i = 0; i < added; i++) { a.ao.push(ao); a.color.push(col[0], col[1], col[2]); }
    };
    const pushColPlank = (a, cx, cy, cz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, em = 0, ao = 1.0) => {
      const start = a.pos.length / 3;
      pushSinglePlankBox(a, cx, cy, cz, sx, sy, sz, rx, ry, rz, em);
      const added = a.pos.length / 3 - start;
      for (let i = 0; i < added; i++) { a.ao.push(ao); a.color.push(col[0], col[1], col[2]); }
    };
    const pushColPrism = (a, cx, y0, cz, rx0, rz0, rx1, rz1, h, sides, rotY, uvS, col, em = 0, ao = 1.0) => {
      const start = a.pos.length / 3;
      pushPrism(a, cx, y0, cz, rx0, rz0, rx1, rz1, h, sides, rotY, uvS, em);
      const added = a.pos.length / 3 - start;
      for (let i = 0; i < added; i++) { a.ao.push(ao); a.color.push(col[0], col[1], col[2]); }
    };
    const mkColMesh = (a) => createMesh(a.pos, a.norm, a.uv, a.em, null, a.ao, a.color);

    const canyonD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(canyonD, -10.0, -6.45, 0.0, 132, 0.5, 132, 0.22);
    // North canyon walls (receded to z ~ -23, grounded at y=-6.0 to seal deep abyssal lakebed)
    pushBox(canyonD, -23.0, -1.295, -22.8, 30.0, 9.41, 5.6, 0.3, 0, true);
    pushBox(canyonD, -24.5, 3.8, -24.0, 24.0, 2.4, 4.0, 0.3);
    pushBox(canyonD, 7.6, -0.895, -23.6, 26.0, 10.21, 5.2, 0.3, 0, true);
    // West canyon wall (stepped y=2.70 terrace at x=-38.6 + upper rim tier at x=-41.8 rising to y=7.40)
    pushBox(canyonD, -38.6, -1.65, 0.0, 4.8, 8.70, 48.0, 0.3);
    pushBox(canyonD, -41.8, 0.70, 0.0, 4.6, 13.40, 52.0, 0.3);
    // Extended 3x East Camp Plateau: x in [4.12, 19.60], z in [-10.80, 10.80], top y = 1.31, grounded at y=-6.0
    pushBox(canyonD, 11.86, -2.345, 0.0, 15.48, 7.31, 21.60, 0.3, 0, true);
    // East NE & SE natural canyon cliff closures (grounded at y=-6.0)
    pushBox(canyonD, 5.6, -1.30, -16.2, 9.6, 9.40, 11.2, 0.3, 0, true);
    pushBox(canyonD, 5.6, -1.30, 16.2, 9.6, 9.40, 11.2, 0.3, 0, true);
    // Frontier Trail corridor plateau extension x in [19.55, 25.0], z in [-3.4, 3.8]
    pushBox(canyonD, 22.30, 0.205, 0.25, 5.50, 2.21, 7.20, 0.3, 0, true);
    // Receded East Frontier Cliffs flanking trail pass (x ~ 20.6..25.5, clear of camp plateau & trail z in [-0.85..1.35])
    pushBox(canyonD, 23.6, 1.66, -7.8, 6.2, 5.12, 11.8, 0.3, 0, true);
    pushBox(canyonD, 23.6, 1.63, 8.2, 6.2, 5.04, 11.8, 0.3, 0, true);
    pushBox(canyonD, 27.6, 1.25, 0.2, 3.2, 4.30, 9.0, 0.3);
    // South River Gorge Cliffs framing the outgoing river channel (receded to z >= 21.4, grounded at y=-6.0)
    pushBox(canyonD, -22.8, -1.225, 24.4, 30.0, 9.55, 6.4, 0.3, 0, true);
    pushBox(canyonD, -23.5, 4.55, 26.2, 25.0, 2.10, 4.4, 0.3);
    pushBox(canyonD, 12.2, -1.075, 24.6, 19.6, 9.85, 6.2, 0.3, 0, true);
    pushBox(canyonD, 13.0, 4.65, 26.4, 15.2, 2.00, 4.4, 0.3);
    // Sculpted layered cliff buttresses & natural strata (expanded lake x in [-36..0.35], z in [-20..20]) — grounded at y=-6.0
    pushPrism(canyonD, -36.8, -6.0, -19.2, 3.1, 2.7, 1.8, 1.5, 10.6, 6, 0.35, 0.32);
    pushPrism(canyonD, -34.0, -6.0, -21.2, 2.8, 2.2, 1.5, 1.3, 9.2, 5, -0.18, 0.32);
    pushPrism(canyonD, -29.0, -6.0, -20.4, 2.9, 2.2, 1.6, 1.2, 11.4, 5, 0.2, 0.32);
    pushPrism(canyonD, -23.5, -6.0, -21.8, 3.0, 2.4, 1.8, 1.4, 9.9, 6, -0.32, 0.32);
    pushPrism(canyonD, -14.0, -6.0, -20.2, 2.7, 1.9, 1.4, 1.1, 11.0, 5, 0.25, 0.32);
    pushPrism(canyonD, 0.1, -6.0, -20.2, 2.6, 1.8, 1.4, 1.0, 11.2, 6, -0.25, 0.32);
    pushPrism(canyonD, 5.2, -6.0, -22.4, 3.1, 2.1, 1.8, 1.2, 12.0, 5, 0.4, 0.32);
    pushPrism(canyonD, 11.4, -6.0, -22.6, 3.5, 2.3, 2.1, 1.3, 12.8, 6, 0.15, 0.32);
    pushPrism(canyonD, 17.6, -6.0, -22.4, 3.3, 2.2, 1.9, 1.3, 11.4, 5, -0.2, 0.32);
    // Asymmetric stepped North canyon rim crags atop North cliff wall
    pushPrism(canyonD, -29.5, 3.4, -23.8, 3.2, 2.2, 1.7, 1.2, 3.2, 6, 0.28, 0.30);
    pushPrism(canyonD, -19.5, 3.4, -23.6, 2.8, 2.0, 1.3, 1.0, 4.1, 5, -0.22, 0.30);
    // West cliff multi-tiered crags & talus spires masking x = -38.6 wall
    pushPrism(canyonD, -36.9, -6.0, -14.2, 2.6, 3.2, 1.4, 1.9, 10.2, 6, 0.42, 0.35);
    pushPrism(canyonD, -37.2, -6.0, -7.8, 2.5, 3.0, 1.3, 1.7, 9.4, 5, 0.12, 0.35);
    pushPrism(canyonD, -36.8, -6.0, -2.0, 2.8, 3.3, 1.5, 1.8, 11.2, 6, -0.28, 0.35);
    pushPrism(canyonD, -37.1, -6.0,  3.8, 2.5, 3.2, 1.2, 1.8, 9.6, 5, -0.22, 0.35);
    pushPrism(canyonD, -36.7, -6.0, 11.4, 2.7, 3.3, 1.4, 1.9, 10.7, 6, 0.32, 0.35);
    pushPrism(canyonD, -36.5, -6.0, 18.8, 3.0, 2.8, 1.7, 1.6, 11.6, 6, -0.35, 0.35);
    // Upper West cliff rim pinnacles & stepped overhangs
    [[-41.2, -16.5, 3.4], [-41.4, -6.2, 4.2], [-41.0, 5.4, 3.6], [-41.4, 15.2, 4.4]].forEach(([wx, wz, wh], wi) => {
      pushPrism(canyonD, wx, 6.8, wz, 2.6, 3.4, 1.3, 1.7, wh, 5 + (wi % 2), wi * 0.4, 0.32);
    });
    // East NE/SE cliff buttresses framing shoreline outside camp plateau
    pushPrism(canyonD, 1.2, -6.0, -12.6, 1.7, 2.4, 0.9, 1.4, 9.0, 5, 0.25, 0.35);
    pushPrism(canyonD, 1.1, -6.0, -16.8, 1.8, 2.6, 1.0, 1.5, 9.6, 6, -0.2, 0.35);
    pushPrism(canyonD, 1.2, -6.0, 12.6, 1.7, 2.4, 0.9, 1.4, 8.9, 5, -0.25, 0.35);
    pushPrism(canyonD, 1.1, -6.0, 16.8, 1.8, 2.6, 1.0, 1.5, 9.5, 6, 0.2, 0.35);
    // Receded East cliff buttresses framing Frontier Trail corridor (all x >= 21.8, clear of camp & trail)
    pushPrism(canyonD, 22.2, 0.5, -8.8, 2.7, 2.6, 1.5, 1.4, 5.8, 6, 0.22, 0.32);
    pushPrism(canyonD, 21.8, 0.5, -4.4, 1.9, 1.7, 1.1, 1.0, 4.6, 5, -0.3, 0.32);
    pushPrism(canyonD, 21.9, 0.5, 4.8, 2.0, 1.8, 1.2, 1.1, 4.8, 5, 0.35, 0.32);
    pushPrism(canyonD, 22.4, 0.5, 9.2, 2.8, 2.7, 1.6, 1.5, 5.9, 6, -0.2, 0.32);
    pushPrism(canyonD, 19.6, 0.5, 13.4, 3.0, 2.4, 1.8, 1.4, 5.4, 6, 0.4, 0.32);
    pushPrism(canyonD, 25.2, 4.0, -9.8, 2.9, 2.8, 1.6, 1.5, 3.8, 6, 0.15, 0.30);
    pushPrism(canyonD, 24.8, 4.0,  9.8, 3.1, 2.9, 1.7, 1.6, 4.2, 5, -0.25, 0.30);
    // South Gorge rocky walls narrowing the outgoing river into distance (z = 21.6..28.8)
    pushPrism(canyonD, -6.0, -6.0, 21.6, 2.6, 2.4, 1.4, 1.3, 10.0, 6, 0.25, 0.34);
    pushPrism(canyonD, -4.6, -6.0, 24.8, 2.5, 2.6, 1.3, 1.4, 10.4, 5, -0.3, 0.34);
    pushPrism(canyonD, -3.5, -6.0, 28.4, 2.7, 2.7, 1.4, 1.5, 10.9, 6, 0.15, 0.34);
    pushPrism(canyonD, 2.2, -6.0, 22.6, 2.4, 2.3, 1.3, 1.2, 9.8, 5, -0.2, 0.34);
    pushPrism(canyonD, 1.8, -6.0, 25.6, 2.5, 2.6, 1.4, 1.4, 10.3, 6, 0.4, 0.34);
    pushPrism(canyonD, 1.2, -6.0, 28.8, 2.7, 2.7, 1.4, 1.4, 10.8, 5, -0.15, 0.34);
    pushPrism(canyonD, 7.2, -6.0, 23.2, 3.1, 2.3, 1.8, 1.2, 10.6, 6, 0.2, 0.34);
    pushPrism(canyonD, 13.8, -6.0, 23.4, 3.3, 2.4, 1.9, 1.3, 11.2, 5, -0.25, 0.34);
    pushPrism(canyonD, -31.5, -6.0, 21.8, 3.3, 2.7, 1.9, 1.6, 11.0, 6, 0.22, 0.34);
    pushPrism(canyonD, -26.0, -6.0, 21.4, 3.2, 2.6, 1.8, 1.5, 10.2, 6, 0.3, 0.34);
    pushPrism(canyonD, -19.5, -6.0, 22.2, 3.1, 2.5, 1.6, 1.4, 11.6, 5, -0.18, 0.34);
    pushPrism(canyonD, -14.0, -6.0, 21.8, 3.0, 2.4, 1.7, 1.4, 10.3, 5, -0.25, 0.34);
    // Upper South rim spires breaking horizontal cliff line
    pushPrism(canyonD, -22.5, 4.2, 25.4, 3.2, 2.2, 1.5, 1.1, 3.4, 5, 0.32, 0.32);
    pushPrism(canyonD,  12.5, 4.4, 25.8, 3.0, 2.2, 1.4, 1.1, 3.8, 6, -0.24, 0.32);
    // East bank rocky ledges framing T-pier without blocking stairs or waterfront deck
    pushPrism(canyonD, 3.9, -6.0, -4.4, 1.3, 2.2, 0.7, 1.4, 7.15, 5, 0.2, 0.4);
    pushPrism(canyonD, 3.8, -6.0, -7.8, 1.5, 2.2, 0.9, 1.4, 7.18, 6, -0.4, 0.4);
    pushPrism(canyonD, 3.9, -6.0, 4.4, 1.3, 2.2, 0.7, 1.3, 7.10, 5, 0.3, 0.4);
    pushPrism(canyonD, 3.7, -6.0, 7.8, 1.6, 2.2, 0.9, 1.3, 7.15, 6, -0.15, 0.4);
    // Waterline rocks are now supplied via instanced CC0 GLB gray rocks in game.js
    // Raised Waterfall Gorge Cliffs — layered sandstone strata framing (-5.2, -19.45)
    pushBox(canyonD, -10.8, 1.35, -23.2, 6.2, 11.3, 6.4, 0.3, 0, true);
    pushBox(canyonD, -8.9, 1.9, -21.6, 2.5, 11.4, 3.8, 0.3, 0, true);
    pushBox(canyonD, 0.4, 1.35, -23.2, 6.2, 11.3, 6.4, 0.3, 0, true);
    pushBox(canyonD, -1.45, 1.9, -21.6, 2.5, 11.4, 3.8, 0.3, 0, true);
    // Solid bedrock wall directly behind the falling water sheet (top y = 6.90 under lip y = 7.05)
    pushBox(canyonD, -5.2, 1.1, -23.2, 5.6, 11.6, 7.2, 0.3, 0, true);
    pushBox(canyonD, -5.2, 6.72, -19.85, 5.4, 0.36, 1.1, 0.35);
    // Stepped sandstone geological strata shelves protruding cleanly along both waterfall flanks
    [
      [-9.1, 0.85, -19.45, 2.9, 1.7, 1.85],
      [-8.8, 2.45, -19.70, 2.5, 1.5, 1.75],
      [-8.6, 4.15, -19.95, 2.2, 1.4, 1.65],
      [-8.4, 5.85, -20.15, 2.0, 1.3, 1.55],
      [-1.3, 0.85, -19.45, 2.9, 1.7, 1.85],
      [-1.6, 2.45, -19.70, 2.5, 1.5, 1.75],
      [-1.8, 4.15, -19.95, 2.2, 1.4, 1.65],
      [-2.0, 5.85, -20.15, 2.0, 1.3, 1.55],
    ].forEach(([sx, sy, sz, sw, sh, sd]) => {
      pushBox(canyonD, sx, sy, sz, sw, sh, sd, 0.34);
    });
    // Far upper river valley banks framing the incoming river farther back (z: -26.4..-35.0)
    pushBox(canyonD, -10.6, 4.1, -30.5, 5.8, 8.2, 8.6, 0.3, 0, true);
    pushBox(canyonD, 0.2, 4.1, -30.5, 5.8, 8.2, 8.6, 0.3, 0, true);
    pushBox(canyonD, -5.2, 3.1, -30.6, 5.6, 7.6, 8.4, 0.3, 0, true);
    pushBox(canyonD, -5.2, 6.6, -34.8, 12.6, 4.8, 2.6, 0.3);
    // Sculpted cliff buttresses hugging both edges of the waterfall sheet
    pushPrism(canyonD, -8.3, -6.0, -19.85, 1.6, 1.5, 1.0, 0.9, 13.2, 6, 0.28, 0.32);
    pushPrism(canyonD, -9.5, -6.0, -20.4, 1.9, 1.7, 1.15, 1.05, 13.7, 5, -0.22, 0.32);
    pushPrism(canyonD, -2.05, -6.0, -19.85, 1.6, 1.5, 1.0, 0.9, 13.3, 6, -0.32, 0.32);
    pushPrism(canyonD, -0.75, -6.0, -20.5, 2.0, 1.7, 1.2, 1.0, 13.8, 5, 0.2, 0.32);
    // Upper river gorge rim outcrops
    pushPrism(canyonD, -8.8, 6.8, -25.6, 1.8, 1.6, 1.1, 1.0, 2.4, 5, 0.35, 0.35);
    pushPrism(canyonD, -1.4, 6.8, -26.2, 1.9, 1.7, 1.2, 1.1, 2.6, 6, -0.28, 0.35);
    const canyon = createMesh(canyonD.pos, canyonD.norm, canyonD.uv, canyonD.em, null, buildCanyonAo(canyonD));

    const groundD = { pos:[], norm:[], uv:[], em:[] };
    // 3x Camp plateau top surface (x in [4.12, 19.60], z in [-10.80, 10.80], y = 1.31)
    pushPlane(groundD, 11.86, 1.31, 0.0, 15.48, 21.60, 6.4, 12, 14, 9.0);
    // Frontier trail ground corridor past East Gate (x in [19.55, 25.05])
    pushPlane(groundD, 22.30, 1.31, 0.25, 5.50, 7.20, 2.3, 4, 4, 3.0);
    // Receded cliff top shelves
    pushPlane(groundD, 23.6, 4.22, -7.8, 6.2, 11.8, 2.6, 3, 5, 4.9);
    pushPlane(groundD, 23.6, 4.15, 8.2, 6.2, 11.8, 2.6, 3, 5, 4.9);
    pushPlane(groundD, 5.6, 3.41, -16.2, 9.6, 11.2, 4.0, 4, 5, 4.6);
    pushPlane(groundD, 5.6, 3.41, 16.2, 9.6, 11.2, 4.0, 4, 5, 4.6);
    pushPlane(groundD, -22.8, 3.55, 24.4, 30.0, 6.4, 10.0, 10, 3, 2.6);
    pushPlane(groundD, 12.2, 3.85, 24.6, 19.6, 6.2, 8.2, 8, 3, 2.5);
    pushPlane(groundD, -23.0, 3.41, -22.8, 30.0, 5.6, 10.0, 10, 2, 2.2);
    pushPlane(groundD, 7.6, 4.21, -23.6, 26.0, 5.2, 10.8, 10, 2, 2.0);
    // Raised upper plateau shelves flanking the upper waterfall river
    pushPlane(groundD, -10.8, 7.01, -23.2, 6.2, 6.4, 2.6, 3, 3, 2.7);
    pushPlane(groundD, 0.4, 7.01, -23.2, 6.2, 6.4, 2.6, 3, 3, 2.7);
    pushPlane(groundD, -10.6, 8.21, -30.5, 5.8, 8.6, 2.4, 3, 4, 3.6);
    pushPlane(groundD, 0.2, 8.21, -30.5, 5.8, 8.6, 2.4, 3, 4, 3.6);
    const groundAo = (() => {
      const n = groundD.pos.length / 3;
      const out = new Array(n);
      for (let i = 0; i < n; i++) {
        const x = groundD.pos[i * 3], y = groundD.pos[i * 3 + 1], z = groundD.pos[i * 3 + 2];
        let k = 1.0;
        if (Math.abs(y - 1.31) < 0.05 && x < 20.5) {
          const zRim = Math.max(0, (Math.abs(z) - 8.9) / 1.9);
          const xFence = (z < -1.2 || z > 1.7) ? Math.max(0, 1.0 - Math.abs(x - 19.55) / 1.2) : 0;
          const rim = Math.min(1, Math.max(zRim, xFence * 0.7));
          k = 1.0 - 0.24 * rim;
        }
        out[i] = k;
      }
      return out;
    })();
    const ground = createMesh(groundD.pos, groundD.norm, groundD.uv, groundD.em, null, groundAo);

    const wfD = { pos:[], norm:[], uv:[], em:[] };
    // Layered cascade veil, rounded spillway crest & central hydraulic climb chute
    pushBox(wfD, -5.2, 3.45, -19.45, 5.1, 7.2, 0.56, 0.65, 0.5);
    pushBox(wfD, -5.2, 3.25, -19.16, 4.1, 6.6, 0.22, 0.68, 0.56);
    pushBox(wfD, -5.2, 7.05, -20.10, 5.1, 0.30, 1.45, 0.65, 0.5);
    pushBox(wfD, -5.2, 0.14, -18.78, 4.4, 0.10, 0.92, 0.72, 0.62);
    const waterfall = createMesh(wfD.pos, wfD.norm, wfD.uv, wfD.em);
    // Upper river channel feeding directly into the waterfall lip (flows +Z toward the canyon)
    const urD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(urD, -5.2, 7.11, -27.0, 5.1, 14.2, 2, 2, 5);
    const upperRiver = createMesh(urD.pos, urD.norm, urD.uv, urD.em);
    const foam = pushCenteredQuad(6.8, 4.2);

    // Shared Wild Arms Cânion ruin accumulators (sandstone trim, oxidized bronze, turquoise runes, crevice flora)
    const canyonRuinSandstoneD = mkColAcc();
    const canyonRuinBronzeD = mkColAcc();
    const canyonRuinRuneD = mkColAcc();
    const canyonRuinFloraD = { pos:[], norm:[], uv:[], em:[], wind:[], ao:[], color:[] };

    const applyRuinWaterWeathering = (acc) => {
      const nVerts = acc.pos.length / 3;
      for (let i = 0; i < nVerts; i++) {
        const px = acc.pos[i * 3];
        const py = acc.pos[i * 3 + 1];
        const pz = acc.pos[i * 3 + 2];
        const ny = acc.norm[i * 3 + 1];
        let r = acc.color[i * 3];
        let g = acc.color[i * 3 + 1];
        let b = acc.color[i * 3 + 2];
        let ao = acc.ao[i];
        const grain = Math.sin(px * 3.7 + pz * 2.9 + py * 4.3) * 0.035;
        if (py < -0.14) {
          const subT = Math.min(1.0, (-0.14 - py) / 0.85);
          r *= 1.0 - 0.28 * subT;
          g *= 1.0 - 0.12 * subT;
          b *= 1.0 - 0.10 * subT;
          ao *= 1.0 - 0.16 * subT;
        } else if (py < 0.14) {
          const tid = 1.0 - Math.abs(py) / 0.14;
          r *= 1.0 - 0.24 * tid;
          g *= 1.0 - 0.20 * tid;
          b *= 1.0 - 0.17 * tid;
          ao *= 1.0 - 0.18 * tid;
        } else if (py < 0.46 && ny > -0.2) {
          const mossT = (1.0 - (py - 0.14) / 0.32) * (0.45 + 0.55 * Math.max(0.0, ny));
          r *= 1.0 - 0.14 * mossT;
          g *= 1.0 + 0.05 * mossT;
          b *= 1.0 - 0.18 * mossT;
          ao *= 1.0 - 0.08 * mossT;
        } else if (py > 1.8) {
          const sunT = Math.min(1.0, (py - 1.8) / 1.8);
          r *= 1.0 + 0.06 * sunT;
          g *= 1.0 + 0.04 * sunT;
          b *= 1.0 - 0.01 * sunT;
        }
        acc.color[i * 3]     = Math.max(0.42, Math.min(1.26, r + grain));
        acc.color[i * 3 + 1] = Math.max(0.44, Math.min(1.24, g + grain));
        acc.color[i * 3 + 2] = Math.max(0.46, Math.min(1.24, b + grain * 0.8));
        acc.ao[i] = Math.max(0.48, Math.min(1.0, ao));
      }
    };

    const pushRuinTuft = (x, y, z, sc = 1.0) => {
      for (let bi = 0; bi < 4; bi++) {
        const ang = (bi / 4) * Math.PI + (x * 0.7 + z * 1.1);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const hw = (0.10 + (bi % 2) * 0.03) * sc;
        const bh = (0.24 + (bi % 3) * 0.06) * sc;
        const lean = 0.08 * sc;
        const pBL = [x - ca * hw, y - 0.01, z - sa * hw];
        const pBR = [x + ca * hw, y - 0.01, z + sa * hw];
        const pTR = [x + ca * hw * 0.35 - sa * lean, y + bh, z + sa * hw * 0.35 + ca * lean];
        const pTL = [x - ca * hw * 0.35 - sa * lean, y + bh, z - sa * hw * 0.35 + ca * lean];
        const pushBladeV = (p, u, v, nSign, wn, aov, col) => {
          canyonRuinFloraD.pos.push(p[0], p[1], p[2]);
          canyonRuinFloraD.norm.push(-sa * nSign, 0.38, ca * nSign);
          canyonRuinFloraD.uv.push(u, v);
          canyonRuinFloraD.em.push(0.0);
          canyonRuinFloraD.wind.push(wn);
          canyonRuinFloraD.ao.push(aov);
          canyonRuinFloraD.color.push(col[0], col[1], col[2]);
        };
        const cB = [0.54, 0.72, 0.44];
        const cT = [0.76, 0.90, 0.56];
        pushBladeV(pBL, 0, 1, 1, 0.0, 0.65, cB);
        pushBladeV(pBR, 1, 1, 1, 0.0, 0.65, cB);
        pushBladeV(pTR, 1, 0, 1, 0.48 * sc, 0.96, cT);
        pushBladeV(pBL, 0, 1, 1, 0.0, 0.65, cB);
        pushBladeV(pTR, 1, 0, 1, 0.48 * sc, 0.96, cT);
        pushBladeV(pTL, 0, 0, 1, 0.48 * sc, 0.96, cT);
        pushBladeV(pBR, 1, 1, -1, 0.0, 0.65, cB);
        pushBladeV(pBL, 0, 1, -1, 0.0, 0.65, cB);
        pushBladeV(pTL, 0, 0, -1, 0.48 * sc, 0.96, cT);
        pushBladeV(pBR, 1, 1, -1, 0.0, 0.65, cB);
        pushBladeV(pTL, 0, 0, -1, 0.48 * sc, 0.96, cT);
        pushBladeV(pTR, 1, 0, -1, 0.48 * sc, 0.96, cT);
      }
    };

    const runeD = mkColAcc();
    [
      [-20.4,  0.70, -17.2, 1.06, 3.85, 0.38,  0.03],
      [-16.7,  0.20, -19.1, 1.04, 3.15, 0.38, -0.02],
      [-34.2,  0.10,   6.2, 0.96, 2.55, 0.38,  0.04]
    ].forEach(([rx, ry, rz, rw, rh, rem, tiltZ]) => {
      pushColBox(runeD, rx, ry - rh * 0.42, rz, rw * 1.28, 0.44, rw * 1.28, 0.55, [0.90, 0.94, 0.98], 0.08);
      pushColBox(runeD, rx, ry, rz, rw, rh, rw, 0.62, [0.88, 0.96, 1.0], rem, 0, 0, tiltZ);
      pushColBox(runeD, rx, ry + rh * 0.52, rz, rw * 1.22, 0.28, rw * 1.22, 0.52, [0.94, 0.96, 0.98], 0.10, 0, 0, tiltZ);
      pushColBox(canyonRuinSandstoneD, rx, ry - rh * 0.22, rz, rw * 1.14, 0.18, rw * 1.14, 0.62, [1.0, 0.92, 0.86]);
      pushColBox(canyonRuinBronzeD, rx, ry + rh * 0.38, rz, rw * 1.10, 0.12, rw * 1.10, 0.85, [0.96, 1.0, 0.95], 0, 0, 0, tiltZ);
    });
    applyRuinWaterWeathering(runeD);
    const runes = mkColMesh(runeD);

    // T-Shaped Frontier Pier (wide waterfront deck x in [0.40..2.05], z in [-2.55..2.55] + gangway, lookouts & boat berth)
    const pierD = { pos:[], norm:[], uv:[], em:[] };
    const pierPlanksD = mkColAcc();
    const pierWetWoodD = mkColAcc();
    const plankTones = [
      [1.06, 0.99, 0.88],
      [0.92, 0.84, 0.74],
      [0.85, 0.83, 0.78],
      [1.00, 0.92, 0.80],
      [0.88, 0.79, 0.68]
    ];
    const pushPierPiling = (bx, bz, topY = 0.88, rad = 0.125, castDock = true) => {
      // Deep submerged timber shaft (-2.55 -> 0.06) + damp mossy waterline band (0.04 -> 0.36)
      pushColPrism(pierWetWoodD, bx, -2.55, bz, rad * 1.12, rad * 1.12, rad * 1.04, rad * 1.04, 2.61, 8, 0.2, 0.65, [0.44, 0.49, 0.46], 0, 0.76);
      pushColPrism(pierWetWoodD, bx,  0.04, bz, rad * 1.04, rad * 1.04, rad * 0.98, rad * 0.98, 0.33, 8, 0.2, 0.65, [0.58, 0.66, 0.56], 0, 0.88);
      // Upper sun-dried piling & chamfered mooring head
      if (topY > 0.36) {
        pushPrism(pierD, bx, 0.36, bz, rad * 0.98, rad * 0.98, rad * 0.94, rad * 0.94, topY - 0.36, 8, 0.2, 0.62);
        pushPrism(pierD, bx, topY, bz, rad * 1.06, rad * 1.06, rad * 0.72, rad * 0.72, 0.055, 8, 0.2, 0.68);
      }
      if (castDock) {
        pushBox(pierD, bx, 0.45, bz, rad * 1.9, 0.16, rad * 1.9, 0.5);
      }
    };

    // Under-deck structural stringers & cross-beams (dry upper frame + damp lower joist skirts)
    pushBox(pierD, 1.225, 0.45, 0.0, 1.62, 0.16, 5.06, 0.45);
    pushBox(pierD, 2.48,  0.45, 0.0, 0.96, 0.16, 2.16, 0.45);
    pushColBox(pierWetWoodD, 0.56, 0.32, 0.0, 0.12, 0.12, 4.92, 0.5, [0.60, 0.66, 0.58], 0, 0, 0, 0, 0.84);
    pushColBox(pierWetWoodD, 1.88, 0.32, 0.0, 0.12, 0.12, 4.92, 0.5, [0.58, 0.62, 0.56], 0, 0, 0, 0, 0.84);

    // Waterfront timber boat-berth fenders along x = 0.36..0.41 (cushioning boats without altering deck bounds)
    pushColBox(pierWetWoodD, 0.39, 0.14, 0.0, 0.09, 0.12, 4.65, 0.55, [0.54, 0.62, 0.52], 0, 0, 0, 0, 0.86);
    pushBox(pierD, 0.39, 0.36, 0.0, 0.10, 0.11, 4.72, 0.55);
    [-1.72, -0.86, 0.0, 0.86, 1.72].forEach((fz) => {
      pushColBox(pierWetWoodD, 0.36, 0.06, fz, 0.08, 0.52, 0.11, 0.55, [0.55, 0.64, 0.54], 0, 0, 0, 0, 0.85);
      pushBox(pierD, 0.36, 0.40, fz, 0.08, 0.22, 0.11, 0.62);
    });

    // Varied-length & multi-tone hand-laid planks across T-head & gangway (surface preserved at y ~ 0.548)
    let pIdx = 0;
    for (let pz = -2.42; pz <= 2.42; pz += 0.345) {
      const jitX = Math.sin(pz * 7.7) * 0.045;
      const lenVar = 1.54 + Math.cos(pz * 5.9) * 0.10;
      const yawVar = Math.sin(pz * 11.3) * 0.022;
      const tone = plankTones[(pIdx++) % plankTones.length];
      pushColPlank(pierPlanksD, 1.22 + jitX, 0.546 + (pIdx % 2) * 0.004, pz, lenVar, 0.034, 0.275, tone, 0, yawVar, 0, 0, 0.96);
      // Damp mist darkening strip on outer west board tip near boat berth
      pushColPlank(pierPlanksD, 0.49 + jitX * 0.4, 0.544, pz, 0.20, 0.032, 0.27, [0.76, 0.78, 0.72], 0, yawVar, 0, 0, 0.88);
    }
    for (let px = 2.06; px <= 2.86; px += 0.335) {
      const jitZ = Math.sin(px * 9.3) * 0.045;
      const lenVar = 2.06 + Math.cos(px * 6.4) * 0.09;
      const tone = plankTones[(pIdx++) % plankTones.length];
      pushColPlank(pierPlanksD, px, 0.546 + (pIdx % 2) * 0.004, jitZ, 0.27, 0.034, lenVar, tone, 0, Math.sin(px * 12.1) * 0.022, 0, 0, 0.96);
    }

    // Deep cylindrical pilings + underwater X cross-bracing
    [[0.65, -2.35, 0.90], [0.65, 2.35, 0.90], [0.65, -0.85, 0.84], [0.65, 0.85, 0.84],
     [1.90, -2.35, 0.88], [1.90, 2.35, 0.88], [2.75, -0.85, 0.84], [2.75, 0.85, 0.84]].forEach(([bx, bz, ty]) => {
      pushPierPiling(bx, bz, ty, 0.125, false);
    });
    // Submerged diagonal X cross-braces between pilings (-1.65..0.28)
    [-2.35, -0.85, 0.85, 2.35].forEach((bz) => {
      pushColBox(pierWetWoodD, 1.275, -0.10, bz, 1.38, 0.075, 0.075, 0.5, [0.46, 0.54, 0.48], 0, 0, 0, 0.46, 0.78);
      pushColBox(pierWetWoodD, 1.275, -0.10, bz, 1.38, 0.075, 0.075, 0.5, [0.46, 0.54, 0.48], 0, 0, 0, -0.46, 0.78);
    });
    [-1.60, 1.60].forEach((cz) => {
      pushColBox(pierWetWoodD, 0.65, -0.08, cz, 0.075, 0.075, 1.62, 0.5, [0.48, 0.56, 0.50], 0, 0.44, 0, 0, 0.78);
      pushColBox(pierWetWoodD, 0.65, -0.08, cz, 0.075, 0.075, 1.62, 0.5, [0.48, 0.56, 0.50], 0, -0.44, 0, 0, 0.78);
    });

    // Main Staircase (z = 0, x = 2.95..4.08) with angled structural stringers, thick beveled treads & double handrails
    [
      [3.07, 0.58, 0.22], [3.30, 0.74, 0.22], [3.53, 0.89, 0.22], [3.76, 1.05, 0.22], [3.98, 1.19, 0.22]
    ].forEach(([sx, sy, sh], si) => {
      pushBox(pierD, sx, sy - 0.01, 0.0, 0.24, sh, 1.90, 0.5);
      pushColPlank(pierPlanksD, sx, sy + sh * 0.5 + 0.016, (si % 2 === 0 ? 0.015 : -0.015), 0.27, 0.038, 1.96, plankTones[si % plankTones.length], 0, 0, 0, 0, 0.98);
    });
    [-0.90, 0.90].forEach((sz) => {
      pushRotatedBox(pierD, 3.52, 0.90, sz, 1.32, 0.14, 0.10, 0, 0, 0.58, 0.65);
    });
    pushPierPiling(3.55, -0.88, 0.50, 0.115, false);
    pushPierPiling(3.55,  0.88, 0.50, 0.115, false);
    [-0.98, 0.98].forEach(rz => {
      pushBox(pierD, 2.96, 0.84, rz, 0.11, 0.80, 0.11, 0.55);
      pushBox(pierD, 3.53, 1.17, rz, 0.11, 0.80, 0.11, 0.55);
      pushBox(pierD, 4.08, 1.50, rz, 0.11, 0.80, 0.11, 0.55);
      pushBox(pierD, 3.52, 1.54, rz, 1.32, 0.08, 0.09, 0.62); // angled top rail
      pushRotatedBox(pierD, 3.52, 1.54, rz, 1.34, 0.075, 0.09, 0, 0, 0.58, 0.65);
      pushRotatedBox(pierD, 3.52, 1.24, rz, 1.34, 0.055, 0.07, 0, 0, 0.58, 0.65);
    });

    // North & South Lookouts (Mirantes z=-4.50 & z=4.10) with pilings, stringers & varied planks
    [-4.50, 4.10].forEach((mz, mi) => {
      pushBox(pierD, 2.05, 0.45, mz, 1.80, 0.18, 1.25, 0.45);
      pushColBox(pierWetWoodD, 2.05, 0.33, mz - 0.54, 1.65, 0.09, 0.09, 0.5, [0.58, 0.65, 0.56], 0, 0, 0, 0, 0.82);
      pushColBox(pierWetWoodD, 2.05, 0.33, mz + 0.54, 1.65, 0.09, 0.09, 0.5, [0.58, 0.65, 0.56], 0, 0, 0, 0, 0.82);
      let lIdx = mi * 3;
      for (let lx = 1.26; lx <= 2.86; lx += 0.33) {
        const tone = plankTones[(lIdx++) % plankTones.length];
        pushColPlank(pierPlanksD, lx, 0.548 + (lIdx % 2) * 0.004, Math.sin(lx * 8.1) * 0.025, 0.27, 0.034, 1.22 + Math.cos(lx * 5.2) * 0.06, tone, 0, Math.sin(lx * 9) * 0.02, 0, 0, 0.96);
      }
      pushPierPiling(1.28, mz - 0.50, 0.88, 0.105, false);
      pushPierPiling(1.28, mz + 0.50, 0.88, 0.105, false);
      pushPierPiling(2.82, mz - 0.50, 0.86, 0.105, false);
      pushPierPiling(2.82, mz + 0.50, 0.86, 0.105, false);
      [
        [3.07, 0.58, 0.22], [3.30, 0.74, 0.22], [3.53, 0.89, 0.22], [3.76, 1.05, 0.22], [3.98, 1.19, 0.22]
      ].forEach(([sx, sy, sh], si) => {
        pushBox(pierD, sx, sy - 0.01, mz, 0.24, sh, 1.20, 0.5);
        pushColPlank(pierPlanksD, sx, sy + sh * 0.5 + 0.015, mz, 0.26, 0.034, 1.24, plankTones[(si + mi) % plankTones.length], 0, 0, 0, 0, 0.98);
      });
      pushBox(pierD, 3.00, 0.88, mz - 0.58, 0.09, 0.74, 0.09, 0.55);
      pushBox(pierD, 3.00, 0.88, mz + 0.58, 0.09, 0.74, 0.09, 0.55);
      pushRotatedBox(pierD, 3.52, 0.90, mz - 0.54, 1.26, 0.12, 0.08, 0, 0, 0.58, 0.65);
      pushRotatedBox(pierD, 3.52, 0.90, mz + 0.54, 1.26, 0.12, 0.08, 0, 0, 0.58, 0.65);
    });

    // Coastal boardwalks connecting T-pier to North & South lookouts + South boat mooring deck
    pushBox(pierD, 1.60, 0.45, -3.225, 0.96, 0.16, 1.48, 0.45);
    pushBox(pierD, 1.60, 0.45, 3.05, 0.96, 0.16, 1.25, 0.45);
    pushBox(pierD, 1.50, 0.45, 5.25, 1.15, 0.16, 1.20, 0.45);
    pushBox(pierD, 0.88, 0.28, 5.35, 0.36, 0.14, 0.86, 0.45);
    pushColBox(pierWetWoodD, 0.72, 0.18, 5.35, 0.10, 0.16, 0.92, 0.5, [0.54, 0.62, 0.52], 0, 0, 0, 0, 0.85);
    [[1.20, -3.22], [2.00, -3.22], [1.20, 3.05], [2.00, 3.05], [1.02, 5.72], [1.98, 5.72]].forEach(([bx, bz]) => {
      pushPierPiling(bx, bz, (bx === 1.02 && bz === 5.72) ? 0.94 : 0.82, 0.105, false);
    });
    for (let bz = -3.80; bz <= -2.65; bz += 0.34) {
      pushColPlank(pierPlanksD, 1.60 + Math.sin(bz * 5.2) * 0.03, 0.542, bz, 0.92, 0.030, 0.265, plankTones[(Math.abs(Math.round(bz * 3))) % plankTones.length], 0, Math.sin(bz * 9) * 0.02, 0, 0, 0.95);
    }
    for (let bz = 2.62; bz <= 5.65; bz += 0.34) {
      if (bz > 3.50 && bz < 4.65) continue;
      pushColPlank(pierPlanksD, 1.56 + Math.sin(bz * 4.8) * 0.03, 0.542, bz, 0.98, 0.030, 0.265, plankTones[(Math.abs(Math.round(bz * 3))) % plankTones.length], 0, Math.sin(bz * 8) * 0.02, 0, 0, 0.95);
    }
    // Lower damp boarding plank at south boat step (0.88, 0.36, 5.35)
    pushColPlank(pierPlanksD, 0.88, 0.356, 5.35, 0.34, 0.030, 0.84, [0.74, 0.75, 0.70], 0, 0, 0, 0, 0.86);
    // East Camp Frontier Gate & Wooden Fences at x = 19.85, y = 1.31 (pass z in [-1.0..1.5], fence z in [-10.2..10.2])
    pushBox(pierD, 19.85, 2.51, -1.00, 0.26, 2.40, 0.26, 0.5);
    pushBox(pierD, 19.85, 2.51, 1.50, 0.26, 2.40, 0.26, 0.5);
    pushBox(pierD, 19.85, 1.38, -1.00, 0.36, 0.14, 0.36, 0.72);
    pushBox(pierD, 19.85, 1.38, 1.50, 0.36, 0.14, 0.36, 0.72);
    pushBox(pierD, 19.85, 3.74, -1.00, 0.34, 0.08, 0.34, 0.75);
    pushBox(pierD, 19.85, 3.74, 1.50, 0.34, 0.08, 0.34, 0.75);
    pushSinglePlankBox(pierPlanksD, 19.85, 3.64, 0.25, 0.28, 0.26, 3.20);
    pushSinglePlankBox(pierPlanksD, 19.85, 3.24, 0.25, 0.12, 0.34, 1.36);
    pushRotatedBox(pierD, 19.85, 3.22, -0.66, 0.14, 0.65, 0.14, 0.65, 0, 0, 0.6);
    pushRotatedBox(pierD, 19.85, 3.22, 1.16, 0.14, 0.65, 0.14, -0.65, 0, 0, 0.6);
    // Lateral camp border fence posts (varied height/lean + caps + braces) & double rails from z = -10.2 to z = 10.2
    [-10.2, -8.35, -6.5, -4.65, -2.8, 3.2, 5.0, 6.8, 8.5, 10.2].forEach((fz, idx) => {
      const hVar = 0.96 + ((idx * 37) % 5) * 0.04;
      const leanX = Math.sin(fz * 1.7) * 0.032;
      const leanZ = Math.cos(fz * 2.1) * 0.025;
      pushRotatedBox(pierD, 19.85, 1.31 + hVar * 0.5, fz, 0.16, hVar, 0.16, leanZ, 0, leanX, 0.6);
      if (idx % 2 === 0) {
        pushRotatedBox(pierD, 19.85, 1.31 + hVar + 0.02, fz, 0.21, 0.05, 0.21, leanZ, 0, leanX, 0.72);
      }
    });
    // Corner and gate-flanking diagonal fence struts
    pushRotatedBox(pierD, 19.85, 1.72, -9.35, 0.08, 0.08, 1.35, 0.42, 0, 0, 0.58);
    pushRotatedBox(pierD, 19.85, 1.72, -2.05, 0.08, 0.08, 1.25, -0.44, 0, 0, 0.58);
    pushRotatedBox(pierD, 19.85, 1.72, 2.35, 0.08, 0.08, 1.25, 0.44, 0, 0, 0.58);
    pushRotatedBox(pierD, 19.85, 1.72, 9.35, 0.08, 0.08, 1.35, -0.42, 0, 0, 0.58);
    // North fence span (z = -10.2 to -1.0, len 9.2, center -5.6)
    pushBox(pierD, 19.85, 2.08, -5.6, 0.09, 0.09, 9.2, 0.5);
    pushBox(pierD, 19.85, 1.72, -5.6, 0.09, 0.09, 9.2, 0.5);
    // South fence span (z = 1.5 to 10.2, len 8.7, center 5.85)
    pushBox(pierD, 19.85, 2.08, 5.85, 0.09, 0.09, 8.7, 0.5);
    pushBox(pierD, 19.85, 1.72, 5.85, 0.09, 0.09, 8.7, 0.5);
    // Frontier notice board ("Mural de Avisos") beside the east gate
    pushBox(pierD, 19.42, 1.88, -2.44, 0.11, 1.18, 0.11, 0.65);
    pushBox(pierD, 19.42, 1.88, -1.68, 0.11, 1.18, 0.11, 0.65);
    pushSinglePlankBox(pierPlanksD, 19.40, 2.12, -2.06, 0.07, 0.62, 0.92);
    pushSinglePlankBox(pierPlanksD, 19.37, 2.48, -2.06, 0.24, 0.08, 1.06);
    const pier = createMesh(pierD.pos, pierD.norm, pierD.uv, pierD.em, null, buildBaseAo(pierD, 0.42, 0.44, 0.64));
    const pierPlanks = mkColMesh(pierPlanksD);
    const pierWetWood = mkColMesh(pierWetWoodD);

    // Multi-turn braided hemp ropes around pier bollards, stairway swags, coiled deck ropes & East Gate lashings
    const pierRopeD = { pos:[], norm:[], uv:[], em:[] };
    const pushRopeCoilPost = (bx, bz, yBase = 0.57, r = 0.148, turns = 3) => {
      for (let ti = 0; ti < turns; ti++) {
        const y = yBase + ti * 0.048;
        const rr = r + (ti % 2) * 0.008;
        pushPrism(pierRopeD, bx, y, bz, rr, rr, rr * 0.98, rr * 0.98, 0.042, 8, ti * 0.35, 1.0);
      }
      // Hanging loose rope tail end on south/east side of piling
      pushRotatedBox(pierRopeD, bx + r * 0.85, yBase - 0.06, bz + 0.04, 0.045, 0.18, 0.045, 0.12, 0, -0.18, 1.0);
    };
    [[0.65, -2.35], [0.65, 2.35], [1.90, -2.35], [1.90, 2.35], [2.75, -0.85], [2.75, 0.85],
     [1.28, -5.00], [1.28, -4.00], [1.28, 3.60], [1.28, 4.60], [1.02, 5.72]].forEach(([bx, bz]) => {
      pushRopeCoilPost(bx, bz, 0.57, 0.145, 3);
    });
    // Frontier Gate crossbeam lashings
    [0.57, 0.72].forEach((off, li) => {
      pushPrism(pierRopeD, 19.85, 3.45 + li * 0.10, -1.00, 0.18, 0.18, 0.18, 0.18, 0.06, 8, li * 0.4, 1.0);
      pushPrism(pierRopeD, 19.85, 3.45 + li * 0.10,  1.50, 0.18, 0.18, 0.18, 0.18, 0.06, 8, li * 0.4, 1.0);
    });
    // Neatly coiled spare ropes lying on T-head pier deck near bollards
    [[1.36, 0.562, 2.18], [1.46, 0.562, -2.08]].forEach(([cx, cy, cz]) => {
      for (let ci = 0; ci < 8; ci++) {
        const a = (ci / 8) * Math.PI * 2;
        pushBox(pierRopeD, cx + Math.cos(a) * 0.14, cy, cz + Math.sin(a) * 0.14, 0.08, 0.045, 0.08, 1.0);
      }
      pushBox(pierRopeD, cx, cy, cz, 0.14, 0.04, 0.14, 1.0);
    });
    // Stairway post bindings & slack draped handrail cords
    [-0.98, 0.98].forEach((rz) => {
      pushRopeCoilPost(2.96, rz, 1.12, 0.082, 2);
      pushRopeCoilPost(3.53, rz, 1.44, 0.082, 2);
      pushRopeCoilPost(4.08, rz, 1.76, 0.082, 2);
      pushRotatedBox(pierRopeD, 3.24, 1.24, rz, 0.58, 0.04, 0.04, 0, 0, 0.56, 1.0);
      pushRotatedBox(pierRopeD, 3.80, 1.56, rz, 0.58, 0.04, 0.04, 0, 0, 0.56, 1.0);
    });
    const pierRope = createMesh(pierRopeD.pos, pierRopeD.norm, pierRopeD.uv, pierRopeD.em);
    const pierMoorRopeD = { pos:[], norm:[], uv:[], em:[] };
    pushRotatedBox(pierMoorRopeD, 0.46, 0.36, 5.48, 1.04, 0.05, 0.05, 0.0, 0.22, -0.32, 1.0);
    const pierMoorRope = createMesh(pierMoorRopeD.pos, pierMoorRopeD.norm, pierMoorRopeD.uv, pierMoorRopeD.em);

    // Shoreline stones + natural earth-to-wood sandstone stair threshold pads bridging x=3.95..4.34
    const pierRockD = { pos:[], norm:[], uv:[], em:[] };
    [[0.65, -0.25, -2.35, 0.36, 0.45], [0.65, -0.25, 2.35, 0.36, 0.45], [2.75, -0.20, -0.95, 0.52, 0.58], [2.75, -0.20, 0.95, 0.55, 0.58], [3.35, -0.05, -1.15, 0.65, 0.72], [3.35, -0.05, 1.15, 0.62, 0.70]].forEach(([rx, ry, rz, rad, h]) => {
      pushPrism(pierRockD, rx, ry, rz, rad, rad * 0.9, rad * 0.55, rad * 0.5, h, 5, rx * 0.7, 0.6);
    });
    // Embedded sandstone stairhead sills bridging camp dirt smoothly onto top stair tread (z=0, -4.50, 4.10)
    [-4.50, 0.0, 4.10].forEach((mz) => {
      const wZ = mz === 0 ? 2.02 : 1.30;
      pushBox(pierRockD, 4.12, 1.295, mz, 0.42, 0.08, wZ, 0.65);
      pushBox(pierRockD, 4.38, 1.305, mz, 0.32, 0.045, wZ * 0.88, 0.65);
      pushPrism(pierRockD, 4.22, 1.28, mz - wZ * 0.54, 0.28, 0.22, 0.19, 0.16, 0.14, 5, 0.4, 0.6);
      pushPrism(pierRockD, 4.22, 1.28, mz + wZ * 0.54, 0.28, 0.22, 0.19, 0.16, 0.14, 5, 1.9, 0.6);
    });
    // Trail border stones leading out through the Frontier Gate (x = 20.4 to 24.8) into East horizon
    [
      [20.4, -0.92], [20.5, 1.42], [21.6, -0.96], [21.7, 1.46],
      [22.9, -0.90], [23.1, 1.44], [24.2, -0.94], [24.8, 1.48]
    ].forEach(([tx, tz]) => {
      pushPrism(pierRockD, tx, 1.22, tz, 0.34, 0.28, 0.20, 0.18, 0.24, 5, tx * 0.5, 0.6);
    });
    const pierRocks = createMesh(pierRockD.pos, pierRockD.norm, pierRockD.uv, pierRockD.em, null, buildBaseAo(pierRockD, 1.22, 0.28, 0.64));

    const bucketD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(bucketD, 2.35, 0.76, 0.55, 0.52, 0.44, 0.52, 0.8);
    pushBox(bucketD, 11.05, 1.56, -1.95, 0.55, 0.50, 0.55, 0.8);
    const bucket = createMesh(bucketD.pos, bucketD.norm, bucketD.uv, bucketD.em);

    // --- Reworked Starter Fishing Boat (+35% curved lapstrake wooden vessel, ~2.44m x 1.38m) ---
    // Local space: bow points -Z, stern transom at z=+1.00, open fishing deck at y=0.16 (world 0.24 at boat.y=0.08)

    const boatZ0 = -1.34, boatZ1 = 1.00;
    const hullStation = (t) => {
      const z = boatZ0 + t * (boatZ1 - boatZ0);
      const halfW = t <= 0.001 ? 0.045 : Math.max(0.045, Math.sin(Math.pow(t, 0.70) * Math.PI * 0.78) * 0.69);
      const botW = halfW * (0.64 + 0.12 * Math.sin(t * Math.PI));
      const keelY = -0.05 + 0.15 * Math.pow(1 - t, 2.5) + 0.07 * Math.pow(t, 2.6);
      const chineY = keelY + 0.15;
      const sheerY = 0.33 + 0.17 * Math.pow(1 - t, 2.2) + 0.05 * Math.pow(t, 2.4);
      const midY = (chineY + sheerY) * 0.50;
      const midW = halfW * 0.90;
      return { t, z, halfW, midW, botW, keelY, chineY, midY, sheerY };
    };
    const bStations = [];
    for (let i = 0; i <= 10; i++) bStations.push(hullStation(i / 10));

    const boatHullD = mkColAcc();
    const boatStripeD = mkColAcc();
    const boatChestD = mkColAcc();
    const boatRopesD = mkColAcc();
    const boatTrimD = mkColAcc();

    // 1. Multi-strake clinker outer & inner hull shell (keel -> chine -> mid-strake -> sheer)
    const strakeCols = [
      [0.74, 0.66, 0.58], // lower waterline plank (weathered darker wood)
      [0.92, 0.86, 0.78], // mid lapstrake plank
      [1.02, 0.96, 0.88]  // upper sheer plank
    ];
    for (let i = 0; i < bStations.length - 1; i++) {
      const s0 = bStations[i], s1 = bStations[i + 1];
      const u0 = s0.t * 2.2, u1 = s1.t * 2.2;
      [-1, 1].forEach((side) => {
        const rings = [
          [[side * s0.botW, s0.keelY, s0.z], [side * s1.botW, s1.keelY, s1.z], [side * s1.midW, s1.chineY, s1.z], [side * s0.midW, s0.chineY, s0.z], 0.0, 0.33, 0.68, 0.82],
          [[side * s0.midW * 1.02, s0.chineY - 0.008, s0.z], [side * s1.midW * 1.02, s1.chineY - 0.008, s1.z], [side * s1.halfW * 0.99, s1.midY, s1.z], [side * s0.halfW * 0.99, s0.midY, s0.z], 0.33, 0.66, 0.82, 0.94],
          [[side * s0.halfW * 1.00, s0.midY - 0.008, s0.z], [side * s1.halfW * 1.00, s1.midY - 0.008, s1.z], [side * s1.halfW * 1.015, s1.sheerY, s1.z], [side * s0.halfW * 1.015, s0.sheerY, s0.z], 0.66, 1.0, 0.94, 1.0]
        ];
        rings.forEach(([p0, p1, p2, p3, v0, v1, ao0, ao1], ri) => {
          pushColQuad2S(boatHullD, p0, p1, p2, p3, u0, u1, v0, v1, strakeCols[ri], 0, ao0, ao1);
        });
        // Gunwale cap rail along sheerline
        const gwX = (s0.halfW + s1.halfW) * 0.5 * side;
        const gwY = (s0.sheerY + s1.sheerY) * 0.5 + 0.012;
        const gwZ = (s0.z + s1.z) * 0.5;
        const dx = (s1.halfW - s0.halfW) * side, dy = s1.sheerY - s0.sheerY, dz = s1.z - s0.z;
        const segLen = Math.hypot(dx, dy, dz) + 0.03;
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
        pushColBox(boatHullD, gwX, gwY, gwZ, 0.095, 0.045, segLen, 0.45, [0.96, 0.88, 0.76], 0, pitch, yaw, 0, 0.98);
        // Burnt-red accent stripe hugging outer sheerline (skip very tip)
        if (i >= 1) {
          const st0 = [side * (s0.halfW * 1.02 + 0.014), s0.sheerY - 0.068, s0.z];
          const st1 = [side * (s1.halfW * 1.02 + 0.014), s1.sheerY - 0.068, s1.z];
          const st2 = [side * (s1.halfW * 1.02 + 0.014), s1.sheerY - 0.014, s1.z];
          const st3 = [side * (s0.halfW * 1.02 + 0.014), s0.sheerY - 0.014, s0.z];
          pushColQuad2S(boatStripeD, st0, st1, st2, st3, u0, u1, 0, 1, [1.0, 0.96, 0.92], 0, 0.92, 1.0);
        }
      });
      // Bottom hull floor plate closing keel
      const bl0 = [-s0.botW, s0.keelY, s0.z], br0 = [s0.botW, s0.keelY, s0.z];
      const br1 = [s1.botW, s1.keelY, s1.z], bl1 = [-s1.botW, s1.keelY, s1.z];
      pushColQuad2S(boatHullD, bl0, br0, br1, bl1, 0, 1, u0, u1, [0.64, 0.56, 0.48], 0, 0.65, 0.65);
    }
    // Transom stern board, rudder-post block & sweeping curved bow stempost prow
    const stS = bStations[bStations.length - 1];
    pushColBox(boatHullD, 0, (stS.keelY + stS.sheerY) * 0.5, stS.z, stS.halfW * 2.04, stS.sheerY - stS.keelY + 0.02, 0.09, 0.6, [0.88, 0.80, 0.70], 0, 0, 0, 0, 0.88);
    pushColBox(boatHullD, 0, 0.24, stS.z + 0.04, 0.14, 0.36, 0.10, 0.5, [0.76, 0.66, 0.56], 0, 0, 0, 0, 0.84);
    pushColBox(boatHullD, 0, 0.26, -1.32, 0.12, 0.38, 0.18, 0.5, [0.84, 0.74, 0.62], 0, 0.36, 0, 0, 0.94);
    pushColBox(boatHullD, 0, 0.44, -1.37, 0.11, 0.28, 0.14, 0.5, [0.92, 0.82, 0.68], 0, 0.20, 0, 0, 1.0);
    // 6 internal curved oak ribs (frames) along inner hull
    [0.24, 0.38, 0.52, 0.66, 0.80, 0.92].forEach((rt) => {
      const s = hullStation(rt);
      pushColBox(boatHullD, 0, s.keelY + 0.05, s.z, s.botW * 1.92, 0.05, 0.055, 0.5, [0.76, 0.66, 0.56], 0, 0, 0, 0, 0.72);
      [-1, 1].forEach((side) => {
        pushColBox(boatHullD, side * (s.halfW * 0.88), (s.chineY + s.sheerY) * 0.5, s.z, 0.055, (s.sheerY - s.chineY) + 0.06, 0.055, 0.5, [0.78, 0.68, 0.58], 0, 0, 0, side * -0.18, 0.78);
      });
    });
    // Open slatted central fishing deck at y = 0.16 (supports hero feet flush at world y=0.24!)
    for (let dx = -0.52; dx <= 0.52; dx += 0.13) {
      const shade = 0.92 + ((Math.round((dx + 1) * 10) % 3) * 0.045);
      pushColBox(boatHullD, dx, 0.142, -0.06, 0.116, 0.036, 1.18, 0.52, [shade, shade * 0.94, shade * 0.84], 0, 0, 0, 0, 0.92);
    }
    // Raised triangular foredeck (z in [-1.18..-0.64], y = 0.25)
    pushColBox(boatHullD, 0, 0.23, -0.82, 0.96, 0.042, 0.34, 0.5, [0.96, 0.89, 0.78], 0, 0, 0, 0, 0.95);
    pushColBox(boatHullD, 0, 0.235, -1.06, 0.56, 0.042, 0.24, 0.5, [0.94, 0.86, 0.74], 0, 0, 0, 0, 0.96);
    pushColBox(boatHullD, 0, 0.24, -1.21, 0.26, 0.042, 0.12, 0.5, [0.92, 0.84, 0.72], 0, 0, 0, 0, 0.98);
    // Weathered wooden stern bench (z = +0.68, y = 0.27, width 0.94)
    pushColBox(boatHullD, 0, 0.255, 0.68, 0.94, 0.048, 0.28, 0.55, [0.98, 0.90, 0.78], 0, 0, 0, 0, 0.98);
    pushColBox(boatHullD, -0.36, 0.17, 0.68, 0.07, 0.16, 0.22, 0.5, [0.76, 0.66, 0.54], 0, 0, 0, 0, 0.76);
    pushColBox(boatHullD,  0.36, 0.17, 0.68, 0.07, 0.16, 0.22, 0.5, [0.76, 0.66, 0.54], 0, 0, 0, 0, 0.76);

    // 2. Four two-tone bumper buoys (burnt-red top / warm cream bottom) hung outside flanks
    [[-0.71, -0.34], [-0.69, 0.34], [0.71, -0.34], [0.69, 0.34]].forEach(([bx, bz]) => {
      pushColPrism(boatStripeD, bx, 0.12, bz, 0.062, 0.062, 0.068, 0.068, 0.085, 7, 0.2, 0.8, [1.38, 1.30, 1.12], 0, 0.92);
      pushColPrism(boatStripeD, bx, 0.205, bz, 0.068, 0.068, 0.056, 0.056, 0.085, 7, 0.2, 0.8, [1.0, 0.95, 0.90], 0, 0.98);
      // Knotted lanyard rope from gunwale down to buoy
      pushColBox(boatRopesD, bx * 0.96, 0.31, bz, 0.022, 0.12, 0.022, 1.0, [0.96, 0.90, 0.78]);
    });

    // 3. Fishing tackle chest on starboard side near stern (keeps center standing deck completely open)
    pushColBox(boatChestD, 0.36, 0.27, 0.26, 0.32, 0.21, 0.44, 0.95, [1.0, 0.96, 0.90], 0, 0, 0, 0, 0.92);
    pushColBox(boatChestD, 0.36, 0.39, 0.26, 0.34, 0.06, 0.46, 0.95, [1.04, 0.98, 0.92], 0, 0, 0, 0, 0.98);
    pushColBox(boatTrimD, 0.20, 0.34, 0.26, 0.03, 0.06, 0.07, 0.9, [1.0, 0.95, 0.80]);

    // 4. Coiled hemp ropes (hanging on port stern flank + neatly coiled on foredeck)
    for (let ci = 0; ci < 8; ci++) {
      const a = (ci / 8) * Math.PI * 2;
      pushColBox(boatRopesD, -0.71, 0.22 + Math.sin(a) * 0.10, 0.56 + Math.cos(a) * 0.09, 0.038, 0.045, 0.045, 1.0, [0.95, 0.88, 0.74]);
      pushColBox(boatRopesD, -0.20 + Math.cos(a) * 0.11, 0.27, -0.84 + Math.sin(a) * 0.11, 0.042, 0.032, 0.042, 1.0, [0.98, 0.92, 0.78]);
    }

    // 5. Brass hardware, flared oarlocks, graceful curved bow lantern davit & stern pennant staff
    pushColBox(boatTrimD, 0, 0.56, -1.39, 0.14, 0.09, 0.18, 0.9, [1.0, 0.92, 0.76]);
    [-0.68, 0.68].forEach((ox) => {
      pushColBox(boatTrimD, ox, 0.36, -0.04, 0.075, 0.09, 0.085, 0.9, [1.0, 0.92, 0.74]);
      pushColBox(boatTrimD, ox, 0.41, -0.04, 0.11, 0.03, 0.10, 0.9, [1.0, 0.92, 0.74]);
    });
    // Curved bow lantern davit rising from (0.18, 0.32, -1.06) to hook (0.18, 0.84, -1.16)
    pushColBox(boatTrimD, 0.18, 0.54, -1.06, 0.055, 0.48, 0.055, 0.9, [0.96, 0.88, 0.72]);
    pushColBox(boatTrimD, 0.18, 0.80, -1.09, 0.05, 0.12, 0.09, 0.9, [0.96, 0.88, 0.72], 0, 0.45, 0, 0);
    pushColBox(boatTrimD, 0.18, 0.85, -1.14, 0.046, 0.045, 0.14, 0.9, [1.0, 0.92, 0.76]);
    // Stern mooring cleat & short pennant staff at (-0.42, 0.36..0.96, +0.92)
    pushColBox(boatTrimD, 0.34, 0.40, 0.96, 0.16, 0.04, 0.05, 0.9, [0.96, 0.88, 0.72]);
    pushColPrism(boatTrimD, -0.42, 0.34, 0.92, 0.03, 0.03, 0.022, 0.022, 0.62, 6, 0, 0.9, [0.90, 0.76, 0.54]);
    pushColPrism(boatTrimD, -0.42, 0.95, 0.92, 0.036, 0.036, 0.008, 0.008, 0.07, 6, 0, 0.9, [1.08, 0.96, 0.72]);

    // 6. Articulated carved wooden oars pivoted locally at (0,0,0) oarlock
    const buildSingleOar = () => {
      const acc = mkColAcc();
      pushColBox(acc, 0, 0, -0.26, 0.044, 0.044, 0.36, 0.6, [0.78, 0.64, 0.50]); // inboard grip
      pushColBox(acc, 0, 0,  0.00, 0.068, 0.068, 0.14, 0.6, [0.72, 0.56, 0.42]); // oarlock leather sleeve
      pushColBox(acc, 0, 0,  0.36, 0.050, 0.050, 1.08, 0.6, [0.98, 0.90, 0.76]); // shaft
      pushColBox(acc, 0, 0,  1.00, 0.165, 0.028, 0.44, 0.6, [1.04, 0.94, 0.78]); // paddle blade
      return mkColMesh(acc);
    };
    const boatOarL = buildSingleOar();
    const boatOarR = buildSingleOar();
    const boatOars = boatOarL;

    // 7. Articulated stern wooden rudder & curved tiller pivoted locally at (0, 0.22, +1.02)
    const boatRudderD = mkColAcc();
    pushColBox(boatRudderD, 0, -0.05, 0.06, 0.065, 0.48, 0.08, 0.5, [0.84, 0.72, 0.58]);    // rudder stock
    pushColBox(boatRudderD, 0, -0.10, 0.21, 0.052, 0.38, 0.28, 0.5, [0.92, 0.78, 0.62]);    // submerged blade
    pushColBox(boatRudderD, 0, 0.21, -0.22, 0.060, 0.052, 0.52, 0.5, [1.0, 0.90, 0.74], 0, 0.08, 0, 0); // tiller arm
    const boatRudder = mkColMesh(boatRudderD);

    // 8. Hanging bow lantern pivoted at top hook (0,0,0), swinging softly downward to y = -0.24
    const boatLanternD = mkColAcc();
    pushColBox(boatLanternD, 0, -0.03, 0, 0.026, 0.06, 0.026, 0.8, [0.34, 0.30, 0.28], 0.0);
    pushColPrism(boatLanternD, 0, -0.09, 0, 0.095, 0.095, 0.035, 0.035, 0.05, 6, 0.2, 0.8, [0.28, 0.24, 0.22], 0.0);
    pushColPrism(boatLanternD, 0, -0.21, 0, 0.066, 0.066, 0.078, 0.078, 0.13, 6, 0.2, 1.0, [1.0, 0.92, 0.72], 1.0);
    pushColBox(boatLanternD, 0, -0.22, 0, 0.13, 0.028, 0.13, 0.8, [0.28, 0.24, 0.22], 0.0);
    const boatLantern = mkColMesh(boatLanternD);

    const boatHull = mkColMesh(boatHullD);
    const boatStripe = mkColMesh(boatStripeD);
    const boatChest = mkColMesh(boatChestD);
    const boatRopes = mkColMesh(boatRopesD);
    const boatTrim = mkColMesh(boatTrimD);

    const rustD = { pos:[], norm:[], uv:[], em:[] };
    const lanternD = { pos:[], norm:[], uv:[], em:[] };
    [
      [0.65, -2.35, 1.42, 0.22],
      [1.28, -5.00, 1.40, 0.18],
      [1.28,  4.60, 1.40, 0.18],
      [1.02,  5.72, 1.42, 0.19]
    ].forEach(([lx, lz, ly, sz]) => {
      pushBox(rustD, lx, 1.06, lz, 0.10, 0.42, 0.10, 0.55); // iron stanchion shaft above piling
      pushBox(rustD, lx, 0.88, lz, 0.27, 0.06, 0.27, 0.85); // iron bollard collar band
      pushBox(rustD, lx, ly + sz * 0.56, lz, sz * 1.24, 0.045, sz * 1.24, 0.8); // lantern roof cap
      pushBox(rustD, lx, ly - sz * 0.58, lz, sz * 1.08, 0.035, sz * 1.08, 0.8); // lantern base tray
      pushPrism(rustD, lx, ly + sz * 0.58, lz, sz * 0.42, sz * 0.42, 0.02, 0.02, 0.07, 4, Math.PI * 0.25, 0.8);
      pushBox(lanternD, lx, ly, lz, sz, sz * 1.08, sz, 1.0, 1.0);
    });
    const rust = createMesh(rustD.pos, rustD.norm, rustD.uv, rustD.em);
    const lantern = createMesh(lanternD.pos, lanternD.norm, lanternD.uv, lanternD.em);

    const cactiD = { pos:[], norm:[], uv:[], em:[] };
    const campFlowersD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    const addCactus = (x, y, z, s = 1, variant = 0) => {
      const yaw = (x * 0.7 + z * 0.5) % 6.28;
      const cY = Math.cos(yaw), sY = Math.sin(yaw);
      const pt = (lx, ly, lz) => [x + lx * cY + lz * sY, y + ly, z - lx * sY + lz * cY];
      if (variant === 0) {
        pushRotatedBox(cactiD, x, y + 0.65 * s, z, 0.25 * s, 1.32 * s, 0.25 * s, 0, yaw, 0, 1.0);
        const aL = pt(-0.24 * s, 0.78 * s, 0);
        const bL = pt(-0.33 * s, 0.98 * s, 0);
        pushRotatedBox(cactiD, aL[0], aL[1], aL[2], 0.28 * s, 0.15 * s, 0.15 * s, 0, yaw, 0, 1.0);
        pushRotatedBox(cactiD, bL[0], bL[1], bL[2], 0.15 * s, 0.44 * s, 0.15 * s, 0, yaw, 0, 1.0);
        const aR = pt(0.22 * s, 0.52 * s, 0);
        const bR = pt(0.31 * s, 0.74 * s, 0);
        pushRotatedBox(cactiD, aR[0], aR[1], aR[2], 0.24 * s, 0.15 * s, 0.15 * s, 0, yaw, 0, 1.0);
        pushRotatedBox(cactiD, bR[0], bR[1], bR[2], 0.14 * s, 0.40 * s, 0.14 * s, 0, yaw, 0, 1.0);
        pushBox(campFlowersD, x, y + 1.34 * s, z, 0.11 * s, 0.08 * s, 0.11 * s, 1.0);
      } else if (variant === 1) {
        pushRotatedBox(cactiD, x, y + 0.72 * s, z, 0.24 * s, 1.44 * s, 0.24 * s, 0, yaw, 0, 1.0);
        const a1 = pt(0.24 * s, 0.82 * s, 0);
        const b1 = pt(0.34 * s, 1.06 * s, 0);
        pushRotatedBox(cactiD, a1[0], a1[1], a1[2], 0.26 * s, 0.15 * s, 0.15 * s, 0, yaw, 0, 1.0);
        pushRotatedBox(cactiD, b1[0], b1[1], b1[2], 0.15 * s, 0.48 * s, 0.15 * s, 0, yaw, 0, 1.0);
        pushBox(campFlowersD, b1[0], y + 1.32 * s, b1[2], 0.10 * s, 0.07 * s, 0.10 * s, 1.0);
      } else {
        pushRotatedBox(cactiD, x, y + 0.54 * s, z, 0.24 * s, 1.08 * s, 0.24 * s, 0, yaw, 0, 1.0);
        const s1 = pt(-0.24 * s, 0.38 * s, 0.12 * s);
        const s2 = pt(0.22 * s, 0.30 * s, -0.10 * s);
        pushRotatedBox(cactiD, s1[0], s1[1], s1[2], 0.18 * s, 0.76 * s, 0.18 * s, 0.06, yaw, 0.08, 1.0);
        pushRotatedBox(cactiD, s2[0], s2[1], s2[2], 0.16 * s, 0.60 * s, 0.16 * s, -0.05, yaw, -0.08, 1.0);
        pushBox(campFlowersD, x, y + 1.11 * s, z, 0.11 * s, 0.08 * s, 0.11 * s, 1.0);
      }
    };
    // Camp plateau cacti (outside paths, house lot [13.2..18.2, 3.2..8.2], and props)
    const cactusCoords = [
      [5.10, 1.31, -8.80, 1.05],
      [18.10, 1.31, -8.40, 1.15],
      [16.20, 1.31, -3.20, 1.00],
      [18.60, 1.31, 9.20, 1.10],
      [5.20, 1.31, 9.10, 0.95],
      [11.40, 1.31, 8.90, 1.05],
      // Cliff ledge cacti
      [-18.40, 3.41, -21.20, 1.10],
      [9.50, 4.21, -22.50, 1.15],
      [22.40, 4.22, -5.60, 1.15],
      [22.60, 4.15, 6.40, 1.10],
      [-18.20, 3.55, 23.00, 1.10],
      [6.40, 3.85, 23.20, 1.05]
    ];
    cactusCoords.forEach(([x, y, z, s], ci) => addCactus(x, y, z, s, ci % 3));
    const cacti = createMesh(cactiD.pos, cactiD.norm, cactiD.uv, cactiD.em);

    // Desert trees (Wild Arms 2): Acacia (flat wide dry canopy) & Desert Palm (near water/oasis)
    const trunkD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    const leafD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    const fillWindSpan = (acc, startVert, weightFn) => {
      const endVert = acc.pos.length / 3;
      for (let vi = startVert; vi < endVert; vi++) {
        const vx = acc.pos[vi * 3], vy = acc.pos[vi * 3 + 1], vz = acc.pos[vi * 3 + 2];
        acc.wind.push(weightFn(vx, vy, vz));
      }
    };
    const treeCoords = [];
    const grassCoords = [];

    const addAcacia = (x, y, z, s = 1) => {
      const tStart = trunkD.pos.length / 3;
      const lStart = leafD.pos.length / 3;
      // Twisted tapering main trunk
      pushPrism(trunkD, x, y, z, 0.20 * s, 0.19 * s, 0.13 * s, 0.12 * s, 0.95 * s, 5, x * 0.35, 1.0);
      pushRotatedBox(trunkD, x + 0.08 * s, y + 1.25 * s, z - 0.05 * s, 0.18 * s, 0.78 * s, 0.18 * s, 0.12, x * 0.4, -0.18, 0.85);
      // 2 spreading angled primary branches
      pushRotatedBox(trunkD, x - 0.42 * s, y + 1.72 * s, z + 0.12 * s, 0.11 * s, 0.95 * s, 0.11 * s, 0.22, 0.3, 0.78, 0.85);
      pushRotatedBox(trunkD, x + 0.46 * s, y + 1.80 * s, z - 0.10 * s, 0.11 * s, 1.02 * s, 0.11 * s, -0.18, -0.25, -0.82, 0.85);
      // Wide, flattened umbrella-style dry acacia canopy slabs
      pushPrism(leafD, x + 0.06 * s, y + 2.02 * s, z, 1.38 * s, 1.12 * s, 1.02 * s, 0.84 * s, 0.32 * s, 6, 0.2 + x * 0.1, 0.75);
      pushPrism(leafD, x - 0.56 * s, y + 1.94 * s, z + 0.18 * s, 0.88 * s, 0.76 * s, 0.60 * s, 0.52 * s, 0.26 * s, 6, 0.9, 0.75);
      pushPrism(leafD, x + 0.62 * s, y + 2.08 * s, z - 0.16 * s, 0.92 * s, 0.78 * s, 0.64 * s, 0.54 * s, 0.26 * s, 6, 1.4, 0.75);

      fillWindSpan(trunkD, tStart, (vx, vy) => {
        if (vy <= y + 0.04) return 0.0;
        const h = Math.max(0, Math.min(1, (vy - y) / (2.35 * s)));
        return h * h * 0.24;
      });
      fillWindSpan(leafD, lStart, (vx, vy, vz) => {
        const h = Math.max(0, Math.min(1, (vy - y) / (2.45 * s)));
        const r = Math.hypot(vx - x, vz - z);
        return 0.30 + h * 0.44 + Math.min(0.36, r * 0.22);
      });
      treeCoords.push({ x, y, z, s, kind: 'acacia', canopyY: y + 2.15 * s, radius: 1.55 * s });
    };

    const addDesertPalm = (x, y, z, s = 1) => {
      const tStart = trunkD.pos.length / 3;
      const lStart = leafD.pos.length / 3;
      // Gently curving ringed trunk leaning slightly toward the lake (-X)
      let cx = x, cy = y, cz = z;
      const segs = 5;
      const leanDir = (x > 0 ? -1 : 1) * 0.11 * s;
      for (let i = 0; i < segs; i++) {
        const sh = 0.52 * s;
        const r0 = (0.16 - i * 0.012) * s;
        const r1 = (0.14 - i * 0.012) * s;
        pushPrism(trunkD, cx, cy, cz, r0, r0, r1, r1, sh, 6, i * 0.4, 1.0);
        cx += leanDir * (i * 0.26 + 0.35);
        cy += sh * 0.94;
        cz += Math.sin(x + i) * 0.03 * s;
      }
      // Arched palm fronds radiating from crown
      const frondCount = 7;
      for (let i = 0; i < frondCount; i++) {
        const yaw = (i / frondCount) * Math.PI * 2 + (x * 0.3);
        const dx = Math.cos(yaw), dz = Math.sin(yaw);
        pushRotatedBox(leafD, cx + dx * 0.52 * s, cy + 0.16 * s, cz + dz * 0.52 * s, 1.12 * s, 0.08 * s, 0.28 * s, 0, -yaw, -0.28, 0.85);
        pushRotatedBox(leafD, cx + dx * 1.12 * s, cy - 0.18 * s, cz + dz * 1.12 * s, 0.72 * s, 0.06 * s, 0.22 * s, 0, -yaw, -0.68, 0.85);
      }
      // Crown tuft
      pushPrism(leafD, cx, cy - 0.04 * s, cz, 0.30 * s, 0.30 * s, 0.12 * s, 0.12 * s, 0.26 * s, 5, 0.2, 0.9);

      fillWindSpan(trunkD, tStart, (vx, vy) => {
        if (vy <= y + 0.04) return 0.0;
        const h = Math.max(0, Math.min(1, (vy - y) / (2.55 * s)));
        return h * h * 0.34;
      });
      fillWindSpan(leafD, lStart, (vx, vy, vz) => {
        const r = Math.hypot(vx - cx, vz - cz);
        return 0.36 + Math.min(0.88, r * 0.54);
      });
      treeCoords.push({ x, y, z, s, kind: 'palm', canopyY: cy, crownX: cx, crownZ: cz, radius: 1.45 * s });
    };

    const acaciaCoords = [
      [16.80, 1.31, -7.80, 1.18],
      [18.20, 1.31, -2.40, 1.06],
      [13.10, 1.31, -9.20, 1.12],
      [12.40, 1.31, 9.20, 1.14],
      [6.30, 1.31, 9.30, 1.02],
      [19.00, 1.31, 5.10, 1.00],
      // Cliff ledges (north, east, south)
      [-21.60, 3.41, -22.00, 1.24],
      [4.20, 4.21, -22.80, 1.20],
      [13.60, 4.21, -22.60, 1.26],
      [22.80, 4.22, -9.40, 1.25],
      [23.20, 4.15, 9.40, 1.22],
      [-22.50, 3.55, 23.80, 1.24],
      [12.60, 3.85, 23.60, 1.20]
    ];
    acaciaCoords.forEach(([x, y, z, s]) => addAcacia(x, y, z, s));

    const palmCoords = [
      [6.20, 1.31, -11.60, 1.12],
      [5.80, 1.31, 11.40, 1.08],
      [10.40, 1.31, -11.40, 1.02],
      [-15.20, 3.55, 23.40, 1.15]
    ];
    palmCoords.forEach(([x, y, z, s]) => addDesertPalm(x, y, z, s));

    const trunks = createMesh(trunkD.pos, trunkD.norm, trunkD.uv, trunkD.em, trunkD.wind);
    const leaves = createMesh(leafD.pos, leafD.norm, leafD.uv, leafD.em, leafD.wind);

    // Dry desert grass tufts, agaves & flowering shrubs grouped into natural frontier islands
    const dGrassD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    fillWindSpan(campFlowersD, 0, () => 0.0);
    const addGrassTuft = (x, y, z, s = 1) => {
      const gStart = dGrassD.pos.length / 3;
      for (let i = 0; i < 3; i++) {
        const yaw = i * 1.05 + x * 0.7;
        pushRotatedBox(dGrassD, x + Math.cos(yaw) * 0.06 * s, y + 0.14 * s, z + Math.sin(yaw) * 0.06 * s, 0.06 * s, 0.30 * s, 0.22 * s, 0.20, yaw, 0.18, 0.8);
      }
      fillWindSpan(dGrassD, gStart, (vx, vy) => {
        if (vy <= y + 0.03) return 0.0;
        const h = Math.max(0, Math.min(1, (vy - y) / (0.31 * s)));
        return h * h * 1.08;
      });
      grassCoords.push({ x, y, z, s });
    };
    const addAgave = (x, y, z, s = 1) => {
      const aStart = dGrassD.pos.length / 3;
      for (let i = 0; i < 7; i++) {
        const yaw = (i / 7) * Math.PI * 2 + x * 0.3;
        const dx = Math.cos(yaw), dz = Math.sin(yaw);
        pushRotatedBox(dGrassD, x + dx * 0.14 * s, y + 0.13 * s, z + dz * 0.14 * s, 0.34 * s, 0.05 * s, 0.12 * s, 0, -yaw, 0.52, 0.85);
      }
      fillWindSpan(dGrassD, aStart, (vx, vy, vz) => {
        if (vy <= y + 0.04) return 0.0;
        const r = Math.hypot(vx - x, vz - z);
        return Math.min(0.75, r * 1.6);
      });
      grassCoords.push({ x, y, z, s: s * 0.9 });
    };
    const addDesertShrub = (x, y, z, s = 1, hasFlowers = true) => {
      const shStart = dGrassD.pos.length / 3;
      pushPrism(dGrassD, x, y, z, 0.32 * s, 0.30 * s, 0.26 * s, 0.24 * s, 0.28 * s, 6, x * 0.4, 0.8);
      pushPrism(dGrassD, x + 0.14 * s, y + 0.05 * s, z - 0.10 * s, 0.22 * s, 0.20 * s, 0.16 * s, 0.15 * s, 0.24 * s, 5, 0.8, 0.85);
      pushPrism(dGrassD, x - 0.12 * s, y + 0.08 * s, z + 0.11 * s, 0.20 * s, 0.20 * s, 0.14 * s, 0.14 * s, 0.26 * s, 5, 1.5, 0.85);
      fillWindSpan(dGrassD, shStart, (vx, vy) => {
        if (vy <= y + 0.04) return 0.0;
        const h = Math.max(0, Math.min(1, (vy - y) / (0.36 * s)));
        return h * h * 0.72;
      });
      if (hasFlowers) {
        const flStart = campFlowersD.pos.length / 3;
        [[0.08, 0.28, -0.05], [-0.10, 0.32, 0.09], [0.16, 0.25, 0.06]].forEach(([ox, oy, oz]) => {
          pushBox(campFlowersD, x + ox * s, y + oy * s, z + oz * s, 0.08 * s, 0.06 * s, 0.08 * s, 1.0);
        });
        fillWindSpan(campFlowersD, flStart, () => 0.58);
      }
      grassCoords.push({ x, y, z, s: s * 1.1 });
    };
    [
      [5.8, -4.6, 1.0], [6.6, -7.9, 1.1], [10.4, -8.8, 0.95], [14.8, -7.8, 1.05],
      [15.4, -4.8, 1.0], [17.4, -5.4, 1.15], [17.8, -2.0, 0.9], [14.2, -2.4, 0.85],
      [18.4, 2.6, 1.0], [18.8, 7.2, 1.15], [16.8, 9.4, 1.0], [14.2, 9.6, 0.95],
      [11.4, 6.2, 1.0], [11.8, 2.9, 0.85], [10.2, 8.6, 1.1], [6.4, 7.4, 0.95],
      [5.0, 2.8, 0.9], [5.4, -1.9, 0.85], [10.2, -4.4, 0.9], [7.8, -9.2, 1.05],
      [16.2, -9.6, 1.1], [18.6, -9.4, 0.95], [5.8, 9.6, 1.05],
      // Extra companion tufts forming natural clusters & east fence base tufts
      [5.6, -6.4, 0.92], [16.4, -7.3, 0.95], [12.0, 8.8, 0.92], [6.2, 8.9, 0.88],
      [19.68, -10.0, 0.85], [19.72, -6.5, 0.90], [19.72, -2.8, 0.86], [19.32, -2.44, 0.78],
      [19.72, 3.2, 0.88], [19.72, 6.8, 0.92], [19.68, 10.0, 0.86]
    ].forEach(([gx, gz, gs]) => addGrassTuft(gx, 1.31, gz, gs));
    [
      [5.38, -5.75, 0.95], [16.95, -7.25, 1.05], [18.95, -3.20, 0.92],
      [19.05, 3.60, 0.95], [12.65, 9.05, 1.0], [5.75, 7.85, 0.90]
    ].forEach(([ax, az, as]) => addAgave(ax, 1.31, az, as));
    [
      [19.15, -8.80, 1.05, true], [19.20, -4.85, 0.95, false], [19.15, 5.20, 1.05, true],
      [19.05, 8.90, 1.0, false], [14.15, -2.75, 0.90, true], [17.35, -5.15, 0.95, true],
      [6.45, 7.80, 0.95, true], [7.45, -8.70, 1.0, false], [5.35, 3.25, 0.88, true]
    ].forEach(([sx, sz, ss, fl]) => addDesertShrub(sx, 1.31, sz, ss, fl));
    const desertGrass = createMesh(dGrassD.pos, dGrassD.norm, dGrassD.uv, dGrassD.em, dGrassD.wind);
    const campFlowers = createMesh(campFlowersD.pos, campFlowersD.norm, campFlowersD.uv, campFlowersD.em, campFlowersD.wind);

    // 2.2 Camp Paths (organic varying-width worn dirt trails with wavy borders)
    const campPathD = { pos:[], norm:[], uv:[], em:[] };
    const pushOrganicTrail = (x0, z0, x1, z1, baseW, y, segs, seed, uvPerMeter) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const ptsL = [], ptsR = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const cx = x0 + dx * t;
        const cz = z0 + dz * t;
        const wMod = 1.0 + 0.19 * Math.sin(t * Math.PI * 3.0 + seed) + 0.09 * Math.cos(t * Math.PI * 7.0 + seed * 1.7);
        const shift = 0.22 * Math.sin(t * Math.PI * 2.5 + seed * 0.8);
        const halfW = baseW * 0.5 * wMod;
        const edgeL = 0.08 * Math.sin(t * Math.PI * 6.0 + seed * 2.1);
        const edgeR = 0.08 * Math.cos(t * Math.PI * 5.0 + seed * 1.3);
        ptsL.push([cx + nx * (shift - halfW + edgeL), cz + nz * (shift - halfW + edgeL)]);
        ptsR.push([cx + nx * (shift + halfW + edgeR), cz + nz * (shift + halfW + edgeR)]);
      }
      for (let i = 0; i < segs; i++) {
        const u0 = (i / segs) * len * uvPerMeter;
        const u1 = ((i + 1) / segs) * len * uvPerMeter;
        const [ax, az] = ptsL[i], [bx, bz] = ptsL[i + 1];
        const [cx, cz] = ptsR[i + 1], [dxp, dzp] = ptsR[i];
        const vs = [
          [ax, y, az, u0, 0], [bx, y, bz, u1, 0], [cx, y, cz, u1, 1],
          [ax, y, az, u0, 0], [cx, y, cz, u1, 1], [dxp, y, dzp, u0, 1]
        ];
        for (const [vx, vy, vz, vu, vv] of vs) {
          campPathD.pos.push(vx, vy, vz);
          campPathD.norm.push(0, 1, 0);
          campPathD.uv.push(vu, vv);
          campPathD.em.push(0);
        }
      }
    };
    // Main road: Gate -> Pier (varying width & organic borders)
    pushOrganicTrail(4.12, 0.25, 21.80, 0.25, 2.35, 1.365, 18, 0.7, 0.26);
    // Branch to Ark / Tent / Shipyard
    pushOrganicTrail(9.35, -0.50, 9.35, -4.85, 2.15, 1.358, 7, 2.1, 0.28);
    pushOrganicTrail(9.35, -4.25, 11.75, -5.25, 1.45, 1.356, 5, 1.3, 0.28);
    // Branch to Vesper Cartography -> Bestiary Overlook -> Windmill Commons
    pushOrganicTrail(7.35, 0.90, 6.95, 2.45, 1.95, 1.358, 6, 3.1, 0.28);
    pushOrganicTrail(6.85, 2.35, 6.25, 5.25, 1.85, 1.358, 6, 3.8, 0.28);
    pushOrganicTrail(6.25, 5.15, 8.35, 7.15, 1.75, 1.356, 6, 4.2, 0.28);
    // South Commons Loop: Windmill <-> Campfire <-> House Porch <-> Main Road
    pushOrganicTrail(8.85, 7.05, 12.10, 6.45, 1.80, 1.356, 6, 5.1, 0.28);
    pushOrganicTrail(12.10, 6.45, 15.25, 3.35, 1.70, 1.356, 6, 5.9, 0.28);
    pushOrganicTrail(15.25, 0.95, 15.25, 3.40, 1.80, 1.358, 5, 4.8, 0.28);
    const campPath = createMesh(campPathD.pos, campPathD.norm, campPathD.uv, campPathD.em);

    // Rustic wooden junction signposts with weathered sandstone plinths, painted directional faces & brass finials
    const trailStonesD = { pos:[], norm:[], uv:[], em:[] };
    const campPathTrimD = { pos:[], norm:[], uv:[], em:[] };
    const campSignFacesD = { pos:[], norm:[], uv:[], em:[] };
    const campSignBrassD = { pos:[], norm:[], uv:[], em:[] };
    const addSignpost = (sx, sz, arms) => {
      pushPrism(trailStonesD, sx, 1.29, sz, 0.24, 0.24, 0.19, 0.19, 0.16, 6, 0.3, 0.72);
      pushBox(campPathTrimD, sx, 1.94, sz, 0.11, 1.26, 0.11, 0.72);
      pushBox(campSignBrassD, sx, 2.59, sz, 0.15, 0.06, 0.15, 0.9);
      pushBox(campSignBrassD, sx, 1.46, sz, 0.15, 0.05, 0.15, 0.9);
      arms.forEach(([dy, yaw, len]) => {
        const yArm = 1.31 + dy;
        const dx = Math.sin(yaw) * 0.12, dz = Math.cos(yaw) * 0.12;
        pushRotatedBox(campPathTrimD, sx + dx, yArm, sz + dz, len, 0.18, 0.05, 0, yaw, 0, 0.8);
        pushRotatedBox(campSignFacesD, sx + dx * 1.04, yArm, sz + dz * 1.04, len * 0.86, 0.14, 0.062, 0, yaw, 0, 1.0);
        pushRotatedBox(campSignBrassD, sx + dx * 1.06, yArm, sz + dz * 1.06, 0.05, 0.16, 0.072, 0, yaw, 0, 0.9);
      });
    };
    addSignpost(8.05, -1.15, [[1.06, 0.0, 0.64], [0.82, Math.PI * 0.5, 0.54]]);
    addSignpost(14.28, 1.62, [[1.06, 0.0, 0.64], [0.82, 0.42, 0.52]]);
    addSignpost(5.85, 0.95,  [[1.04, -0.35, 0.58], [0.80, Math.PI * 0.5, 0.50]]);
    const campPathTrim = createMesh(campPathTrimD.pos, campPathTrimD.norm, campPathTrimD.uv, campPathTrimD.em);
    const campSignFaces = createMesh(campSignFacesD.pos, campSignFacesD.norm, campSignFacesD.uv, campSignFacesD.em);
    const campSignBrass = createMesh(campSignBrassD.pos, campSignBrassD.norm, campSignBrassD.uv, campSignBrassD.em);

    // 2.2b Static tree/fence base stones + reusable 3D reactive trail pebble mesh
    const addFlatStone = (x, y, z, rx, rz, h = 0.09, rot = 0) => {
      pushPrism(trailStonesD, x, y - 0.02, z, rx, rz, rx * 0.74, rz * 0.74, h, 6, rot, 0.75);
    };
    [
      [5.42, -6.05, 0.34, 0.26, 0.12, 0.5], [5.48, 7.42, 0.32, 0.24, 0.11, -0.6],
      [16.52, -7.55, 0.38, 0.28, 0.13, 0.3], [12.15, 8.92, 0.34, 0.25, 0.12, 0.8]
    ].forEach(([sx, sz, rx, rz, h, rot]) => addFlatStone(sx, 1.31, sz, rx, rz, h, rot));
    const campTrailStones = createMesh(trailStonesD.pos, trailStonesD.norm, trailStonesD.uv, trailStonesD.em);

    const smallPebbleD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(smallPebbleD, 0, 0, 0, 1.0, 0.82, 0.68, 0.56, 0.72, 6, 0.2, 0.85);
    const smallPebble = createMesh(smallPebbleD.pos, smallPebbleD.norm, smallPebbleD.uv, smallPebbleD.em);

    const trailPebbleSpecs = [
      // Main road borders & sparse path pebbles
      [4.75, -0.86, 0.15, 0.12, 0.09, 0.3], [5.25, 1.24, 0.18, 0.13, 0.10, -0.4],
      [6.10, -0.42, 0.11, 0.09, 0.07, 1.1], [6.85, 0.96, 0.13, 0.10, 0.08, 0.5],
      [7.30, -0.92, 0.16, 0.12, 0.09, 0.8], [7.95, 1.38, 0.19, 0.14, 0.10, 0.2],
      [9.40, 0.78, 0.12, 0.10, 0.07, -0.7], [10.65, -0.96, 0.17, 0.13, 0.09, -0.2],
      [11.45, 1.28, 0.15, 0.12, 0.08, 0.6], [12.30, -0.35, 0.11, 0.09, 0.07, 1.4],
      [12.85, -0.92, 0.16, 0.12, 0.09, 0.1], [13.65, 1.36, 0.17, 0.13, 0.10, -0.5],
      [14.90, 0.55, 0.12, 0.09, 0.07, 0.9], [15.95, -0.94, 0.18, 0.13, 0.09, 0.4],
      [16.85, 1.32, 0.16, 0.12, 0.09, -0.3], [17.75, -0.55, 0.11, 0.09, 0.07, 0.6],
      [18.55, -0.90, 0.17, 0.13, 0.09, 0.7], [19.05, 1.36, 0.18, 0.14, 0.10, 0.1],
      // Branch pebbles (Ark, Vesper/Bestiary, Windmill, House)
      [8.32, -1.95, 0.15, 0.12, 0.08, 0.5], [10.35, -2.45, 0.16, 0.12, 0.09, -0.4],
      [8.55, -3.65, 0.15, 0.11, 0.08, 0.2], [9.85, -4.15, 0.13, 0.10, 0.08, 1.2],
      [6.35, 2.35, 0.15, 0.12, 0.09, -0.3], [8.35, 2.85, 0.16, 0.12, 0.08, 0.6],
      [6.45, 4.35, 0.15, 0.12, 0.08, 0.1], [7.95, 4.85, 0.12, 0.10, 0.07, -0.8],
      [14.48, 2.15, 0.13, 0.10, 0.08, 0.4], [16.02, 2.55, 0.14, 0.11, 0.08, -0.2]
    ].map(([x, z, rx, rz, h, rot], idx) => ({
      x, y: 1.33, z, rx, ry: h, rz, rot,
      tint: idx % 3 === 0 ? [1.02, 0.88, 0.76] : (idx % 3 === 1 ? [0.92, 0.78, 0.66] : [1.08, 0.94, 0.82])
    }));

    const soilPatchesD = { pos:[], norm:[], uv:[], em:[] };
    const addSoilDisc = (cx, y, cz, rx, rz, sides = 8, uvS = 2.0) => {
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + 0.2;
        pts.push([cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]);
      }
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        pushTri(soilPatchesD, [cx, y, cz], pts[j], pts[i], [0.5 * uvS, 0.5 * uvS], [(0.5 + 0.5 * Math.cos((j / sides) * Math.PI * 2)) * uvS, (0.5 + 0.5 * Math.sin((j / sides) * Math.PI * 2)) * uvS], [(0.5 + 0.5 * Math.cos((i / sides) * Math.PI * 2)) * uvS, (0.5 + 0.5 * Math.sin((i / sides) * Math.PI * 2)) * uvS]);
      }
    };
    // Zone activity packed-earth grounds (grounded cleanly at y = 1.352)
    addSoilDisc(12.10, 1.353, 6.45, 1.65, 1.56, 10, 2.2); // Campfire social circle
    addSoilDisc(10.85, 1.352, -3.55, 1.95, 1.75, 10, 2.4); // Ark engineering workshop
    addSoilDisc(11.65, 1.352, -5.05, 1.25, 1.15, 8, 1.8);  // Tent mouth
    addSoilDisc(6.95, 1.352, 2.35, 1.55, 1.45, 9, 2.0);   // Vesper cartography pad
    addSoilDisc(5.75, 1.352, 4.75, 1.45, 1.70, 9, 2.2);   // Bestiary overlook pad
    addSoilDisc(8.90, 1.352, 7.50, 1.85, 1.70, 10, 2.4);  // Windmill courtyard
    addSoilDisc(15.25, 1.352, 3.05, 1.25, 0.95, 8, 1.8);  // House steps approach
    pushPlane(soilPatchesD, 4.56, 1.355, 0.25, 0.96, 2.55, 1.6, 2, 3);
    const campSoilPatches = createMesh(soilPatchesD.pos, soilPatchesD.norm, soilPatchesD.uv, soilPatchesD.em);

    const campMoundsD = { pos:[], norm:[], uv:[], em:[] };
    [
      [18.35, -8.85, 1.45, 1.15, 0.22, 0.4],
      [18.70, -6.30, 1.10, 0.90, 0.16, -0.3],
      [17.95, 8.75, 1.55, 1.10, 0.20, 0.2],
      [6.15, -9.15, 1.35, 1.05, 0.18, 0.7],
      [5.90, 9.10, 1.25, 1.00, 0.18, -0.5]
    ].forEach(([mx, mz, rx, rz, h, rot]) => {
      pushPrism(campMoundsD, mx, 1.29, mz, rx, rz, rx * 0.72, rz * 0.72, h, 7, rot, 0.42);
    });
    const campMounds = createMesh(campMoundsD.pos, campMoundsD.norm, campMoundsD.uv, campMoundsD.em, null, buildBaseAo(campMoundsD, 1.29, 0.20, 0.68));

    // Frontier Road Lantern Posts with sandstone plinths, angled timber arms & warm hanging lanterns
    const pLanPostD = { pos:[], norm:[], uv:[], em:[] };
    const pLanOrbD = { pos:[], norm:[], uv:[], em:[] };
    const outpostWoodD = { pos:[], norm:[], uv:[], em:[] };
    const outpostStoneD = { pos:[], norm:[], uv:[], em:[] };
    const outpostMetalD = { pos:[], norm:[], uv:[], em:[] };
    const outpostCopperD = { pos:[], norm:[], uv:[], em:[] };
    const outpostClothD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    const outpostMapD = { pos:[], norm:[], uv:[], em:[] };
    const outpostGlowD = { pos:[], norm:[], uv:[], em:[] };

    [[6.0, -1.25, 1], [9.8, 1.75, -1], [13.8, -1.25, 1], [17.6, 1.75, -1]].forEach(([lx, lz, armZ]) => {
      pushBox(outpostStoneD, lx, 1.39, lz, 0.34, 0.18, 0.34, 0.8);
      pushBox(pLanPostD, lx, 1.84, lz, 0.11, 0.82, 0.11, 0.7);
      pushRotatedBox(pLanPostD, lx, 2.12, lz + armZ * 0.12, 0.06, 0.28, 0.06, armZ * 0.72, 0, 0, 0.75);
      pushBox(pLanPostD, lx, 2.28, lz + armZ * 0.10, 0.11, 0.09, 0.32, 0.75);
      pushBox(outpostMetalD, lx, 2.26, lz + armZ * 0.20, 0.22, 0.05, 0.22, 0.9);
      pushBox(outpostMetalD, lx, 2.02, lz + armZ * 0.20, 0.18, 0.04, 0.18, 0.9);
      pushBox(pLanOrbD, lx, 2.15, lz + armZ * 0.20, 0.15, 0.19, 0.15, 1.0, 1.0);
    });
    const pathLanternPosts = createMesh(pLanPostD.pos, pLanPostD.norm, pLanPostD.uv, pLanPostD.em, null, buildBaseAo(pLanPostD, 1.31, 0.34, 0.65));
    const pathLanternOrbs = createMesh(pLanOrbD.pos, pLanOrbD.norm, pLanOrbD.uv, pLanOrbD.em);

    // Reserved Player House Lot (houseLv === 0): Reddish sandstone foundation in progress, timber sills, sawhorse tools, stacked lumber & construction lantern
    const houseLotD = mkColAcc();
    const houseLotStoneD = { pos:[], norm:[], uv:[], em:[] };
    const houseLotToolsD = { pos:[], norm:[], uv:[], em:[] };
    const houseLotGlowD  = { pos:[], norm:[], uv:[], em:[] };
    // Reddish sandstone perimeter foundation footing wall & corner piers (y: 1.31..1.47)
    pushBox(houseLotStoneD, 15.70, 1.385, 3.82, 4.18, 0.16, 0.32, 0.65);
    pushBox(houseLotStoneD, 15.70, 1.385, 7.46, 4.18, 0.16, 0.32, 0.65);
    pushBox(houseLotStoneD, 13.72, 1.385, 5.64, 0.32, 0.16, 3.76, 0.65);
    pushBox(houseLotStoneD, 17.68, 1.385, 5.64, 0.32, 0.16, 3.76, 0.65);
    // Front sandstone foundation step apron
    pushBox(houseLotStoneD, 15.25, 1.355, 3.44, 1.24, 0.09, 0.48, 0.65);
    [[13.20, 3.20], [18.20, 3.20], [13.20, 8.20], [18.20, 8.20]].forEach(([hx, hz]) => {
      pushBox(houseLotStoneD, hx, 1.41, hz, 0.38, 0.22, 0.38, 0.8);
      pushColBox(houseLotD, hx, 1.68, hz, 0.12, 0.56, 0.12, 0.7, [0.94, 0.84, 0.72]);
      pushColBox(houseLotD, hx, 1.96, hz, 0.18, 0.06, 0.18, 0.8, [1.02, 0.92, 0.80]);
    });
    // Timber floor joists laid across the east half + sill beams
    pushColBox(houseLotD, 15.70, 1.50, 3.82, 4.12, 0.08, 0.14, 0.75, [0.96, 0.86, 0.74]);
    pushColBox(houseLotD, 15.70, 1.50, 7.46, 4.12, 0.08, 0.14, 0.75, [0.96, 0.86, 0.74]);
    [14.20, 15.20, 16.20, 17.20].forEach((jx) => {
      pushColBox(houseLotD, jx, 1.48, 5.64, 0.11, 0.07, 3.55, 0.75, [0.90, 0.80, 0.68]);
    });
    // Stacked seasoned lumber rack on back-right & carpenter sawhorse with saw on front-right
    [0, 0.105, 0.21].forEach((oy, li) => {
      pushColBox(houseLotD, 16.85, 1.42 + oy, 6.95, 1.48, 0.09, 0.44 - li * 0.04, 0.72, [1.04 - li * 0.05, 0.94 - li * 0.04, 0.80], 0, 0, 0.06 - li * 0.03, 0);
    });
    // Carpenter sawhorse & workbench crate at (16.45, 1.31, 4.65)
    pushColBox(houseLotD, 16.45, 1.78, 4.65, 1.04, 0.09, 0.20, 0.76, [0.98, 0.88, 0.75]);
    [-0.38, 0.38].forEach((lx) => {
      pushColBox(houseLotD, 16.45 + lx, 1.54, 4.56, 0.07, 0.48, 0.07, 0.75, [0.88, 0.78, 0.66], 0, 0.22, 0, 0);
      pushColBox(houseLotD, 16.45 + lx, 1.54, 4.74, 0.07, 0.48, 0.07, 0.75, [0.88, 0.78, 0.66], 0, -0.22, 0, 0);
    });
    // Hand-saw blade, carpenter mallet & tool chest beside sawhorse
    pushBox(houseLotToolsD, 16.22, 1.84, 4.65, 0.36, 0.02, 0.10, 0.92);
    pushColBox(houseLotD, 16.02, 1.85, 4.65, 0.11, 0.04, 0.08, 0.8, [0.82, 0.62, 0.46]);
    pushColBox(houseLotD, 14.35, 1.52, 4.65, 0.52, 0.36, 0.40, 0.72, [0.92, 0.82, 0.68]);
    pushBox(houseLotToolsD, 14.35, 1.54, 4.65, 0.55, 0.06, 0.43, 0.92);
    // Construction post lantern at front-left corner plinth (13.20, 2.12, 3.20)
    pushBox(houseLotToolsD, 13.20, 2.18, 3.20, 0.19, 0.04, 0.19, 0.92);
    pushBox(houseLotToolsD, 13.20, 1.98, 3.20, 0.15, 0.03, 0.15, 0.92);
    pushBox(houseLotGlowD,  13.20, 2.08, 3.20, 0.12, 0.15, 0.12, 1.0, 1.0);
    // Surveyor lines & compacted soil bed
    pushColBox(houseLotD, 15.70, 1.352, 5.70, 4.50, 0.008, 4.50, 2.4, [0.88, 0.80, 0.70]);
    const houseLotMarkers = mkColMesh(houseLotD);
    const houseLotStone = createMesh(houseLotStoneD.pos, houseLotStoneD.norm, houseLotStoneD.uv, houseLotStoneD.em, null, buildBaseAo(houseLotStoneD, 1.31, 0.28, 0.64));
    const houseLotTools = createMesh(houseLotToolsD.pos, houseLotToolsD.norm, houseLotToolsD.uv, houseLotToolsD.em);
    const houseLotGlow = createMesh(houseLotGlowD.pos, houseLotGlowD.norm, houseLotGlowD.uv, houseLotGlowD.em);

    // --- ZONE 6 & PERIMETER: Cliff-Rim Reddish Sandstone Coping, Rustic Timber Fence & Pier Gateway Arch ---
    [
      [-10.35, -5.25],
      [-3.75, -1.25],
      [1.25, 3.35],
      [4.85, 10.35]
    ].forEach(([zStart, zEnd]) => {
      const len = zEnd - zStart;
      const cz = (zStart + zEnd) * 0.5;
      // Low reddish sandstone retaining curb along cliff rim x = 4.14 (grounded cleanly to y = 1.15)
      pushBox(outpostStoneD, 4.14, 1.30, cz, 0.34, 0.28, len, 0.55);
      // Horizontal rustic fence rails
      pushBox(outpostWoodD, 4.16, 1.68, cz, 0.08, 0.07, len, 0.5);
      pushBox(outpostWoodD, 4.16, 1.98, cz, 0.09, 0.08, len, 0.5);
      const nPosts = Math.max(2, Math.round(len / 1.45) + 1);
      for (let pi = 0; pi < nPosts; pi++) {
        const pz = zStart + (pi / Math.max(1, nPosts - 1)) * len;
        pushBox(outpostWoodD, 4.16, 1.70, pz, 0.14, 0.80, 0.14, 0.7);
        pushBox(outpostMetalD, 4.16, 2.11, pz, 0.17, 0.04, 0.17, 0.9);
      }
    });
    // Sandstone retaining cliff cheek buttresses at the base of the 3 staircases (x = 3.70, y = 0.45..1.31)
    [-4.50, 0.0, 4.10].forEach((mz) => {
      const hw = mz === 0 ? 1.12 : 0.74;
      pushBox(outpostStoneD, 3.65, 0.82, mz - hw, 0.92, 0.94, 0.26, 0.65);
      pushBox(outpostStoneD, 3.65, 0.82, mz + hw, 0.92, 0.94, 0.26, 0.65);
    });
    // Pier Gateway Arch flanking central stairs at x = 4.18, z = +-1.12 (clear of gangway [-0.82..0.82])
    [-1.12, 1.12].forEach((gz) => {
      pushBox(outpostStoneD, 4.18, 1.45, gz, 0.40, 0.30, 0.40, 0.75);
      pushBox(outpostWoodD, 4.18, 2.38, gz, 0.22, 1.72, 0.22, 0.65);
      pushBox(outpostMetalD, 4.18, 1.66, gz, 0.26, 0.08, 0.26, 0.9);
      pushBox(outpostMetalD, 4.18, 3.24, gz, 0.28, 0.08, 0.28, 0.9);
      // Hanging brass pier lantern facing the stairs
      const sg = gz < 0 ? 1 : -1;
      pushBox(outpostMetalD, 4.18, 2.86, gz + sg * 0.18, 0.06, 0.06, 0.26, 0.9);
      pushBox(outpostMetalD, 4.18, 2.74, gz + sg * 0.24, 0.18, 0.04, 0.18, 0.9);
      pushBox(outpostMetalD, 4.18, 2.54, gz + sg * 0.24, 0.14, 0.03, 0.14, 0.9);
      pushBox(outpostGlowD, 4.18, 2.64, gz + sg * 0.24, 0.13, 0.16, 0.13, 1.0, 1.0);
    });
    pushBox(outpostWoodD, 4.18, 3.16, 0.0, 0.22, 0.22, 2.72, 0.65);
    pushBox(outpostCopperD, 4.18, 3.30, 0.0, 0.28, 0.08, 2.82, 0.75);
    // Brass mooring bollard caps on T-pier pilings + bait supply crate at gangway corner (2.58, 0.54, -0.84)
    [[0.65, -2.35], [0.65, 2.35], [1.90, -2.35], [1.90, 2.35], [1.02, 5.72]].forEach(([bx, bz]) => {
      pushBox(outpostCopperD, bx, 0.68, bz, 0.28, 0.05, 0.28, 0.9);
    });
    pushRotatedBox(outpostWoodD, 2.58, 0.69, -0.82, 0.44, 0.30, 0.34, 0, 0.18, 0, 0.72);
    pushRotatedBox(outpostMetalD, 2.58, 0.69, -0.82, 0.46, 0.06, 0.36, 0, 0.18, 0, 0.9);

    // --- ZONE 2: Ark's Golem Runic Sanctuary & Engineering Platform (around ROBOT_POS 10.20, -4.25) ---
    const arkRunesD = { pos:[], norm:[], uv:[], em:[] };
    const arkGlowD  = { pos:[], norm:[], uv:[], em:[] };
    // Two-tier octagonal sandstone platform centered under Ark (top y = 1.44, grounded at y = 1.31) + stepped approach & apron
    pushBox(outpostStoneD, 11.12, 1.320, -3.95, 3.25, 0.04, 3.15, 0.5);
    pushPrism(outpostStoneD, 10.20, 1.31, -4.25, 1.24, 1.24, 1.18, 1.18, 0.075, 8, Math.PI / 8, 0.65);
    pushPrism(outpostStoneD, 10.20, 1.38, -4.25, 1.06, 1.06, 1.02, 1.02, 0.065, 8, Math.PI / 8, 0.65);
    pushBox(outpostStoneD, 9.38, 1.345, -3.32, 0.88, 0.07, 0.44, 0.65);
    // Engraved Arm/Rune circular medallion inlay & octagonal oxidized bronze collar on top of dais
    pushPlane(arkRunesD, 10.20, 1.447, -4.25, 1.42, 1.42, 1, 1, 1);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rx = 10.20 + Math.cos(a) * 0.96, rz = -4.25 + Math.sin(a) * 0.96;
      pushRotatedBox(outpostCopperD, rx, 1.448, rz, 0.78, 0.032, 0.07, 0, -a + Math.PI * 0.5, 0, 0.85);
      pushRotatedBox(arkGlowD, rx * 0.96 + 10.20 * 0.04, 1.452, rz * 0.96 - 4.25 * 0.04, 0.38, 0.018, 0.025, 0, -a + Math.PI * 0.5, 0, 1.0, 1.0);
    }
    // 4 Corner Carved Rune Pylons with metal straps & discreet cyan runic bands (clear of walk path)
    [[9.32, -5.12], [11.08, -5.12], [11.08, -3.38], [9.32, -3.38]].forEach(([px, pz], idx) => {
      pushBox(outpostStoneD, px, 1.54, pz, 0.24, 0.32, 0.24, 0.7);
      pushBox(outpostMetalD, px, 1.71, pz, 0.27, 0.05, 0.27, 0.9);
      pushBox(outpostCopperD, px, 1.43, pz, 0.28, 0.05, 0.28, 0.9);
      pushBox(arkRunesD, px, 1.58, pz, 0.25, 0.14, 0.25, 0.8);
      if (idx % 2 === 0) pushBox(arkGlowD, px, 1.62, pz, 0.258, 0.035, 0.258, 1.0, 1.0);
    });
    // Timber & faded terracotta awning shelter over Ark's crates & boiler (posts at 12.55, -4.35 & 12.55, -2.35)
    pushBox(outpostStoneD, 12.55, 1.38, -4.35, 0.30, 0.16, 0.30, 0.75);
    pushBox(outpostStoneD, 12.55, 1.38, -2.35, 0.30, 0.16, 0.30, 0.75);
    pushBox(outpostWoodD, 12.55, 2.28, -4.35, 0.14, 1.72, 0.14, 0.7);
    pushBox(outpostWoodD, 12.55, 2.28, -2.35, 0.14, 1.72, 0.14, 0.7);
    pushBox(outpostWoodD, 12.55, 3.12, -3.35, 0.14, 0.12, 2.24, 0.7);
    pushRotatedBox(outpostWoodD, 12.05, 3.00, -4.35, 1.15, 0.09, 0.10, 0, 0, -0.22, 0.7);
    pushRotatedBox(outpostWoodD, 12.05, 3.00, -2.35, 1.15, 0.09, 0.10, 0, 0, -0.22, 0.7);
    const arkAwningStart = outpostClothD.pos.length / 3;
    pushRotatedBox(outpostClothD, 12.05, 3.06, -3.35, 1.24, 0.05, 2.28, 0, 0, -0.22, 0.9);
    fillWindSpan(outpostClothD, arkAwningStart, (vx) => vx < 11.75 ? 0.16 : 0.02);
    // Oxidized copper steam manifold connecting boiler (11.80, -3.55) down to workshop pedestal + spare gear cog
    pushBox(outpostCopperD, 11.48, 1.94, -3.55, 0.64, 0.09, 0.09, 0.8);
    pushBox(outpostCopperD, 11.18, 1.64, -3.55, 0.09, 0.62, 0.09, 0.8);
    pushRotatedBox(outpostMetalD, 10.68, 1.56, -5.06, 0.42, 0.42, 0.08, 0.18, 0.25, 0.22, 0.9);
    // Mission Contract Ledger Table (11.18, 1.31, -4.88)
    pushBox(outpostWoodD, 11.18, 1.68, -4.88, 0.68, 0.74, 0.48, 0.72);
    pushBox(outpostWoodD, 11.18, 2.08, -4.88, 0.76, 0.07, 0.56, 0.76);
    pushBox(outpostMapD, 11.12, 2.125, -4.88, 0.34, 0.02, 0.28, 1.0);
    pushBox(outpostCopperD, 11.42, 2.16, -4.74, 0.10, 0.10, 0.10, 0.9);
    pushBox(outpostGlowD, 11.42, 2.24, -4.74, 0.08, 0.10, 0.08, 1.0, 1.0);

    // --- ZONE 3: Vesper's Cartography & Frontier Exploration Post (around CARTOGRAPHER_POS 6.45, 2.05) ---
    const vesperNeedleD = { pos:[], norm:[], uv:[], em:[] };
    // Flush reddish sandstone survey pad & ornamental bronze compass-rose floor medallion
    pushBox(outpostStoneD, 7.36, 1.320, 2.24, 2.48, 0.04, 2.24, 0.5);
    pushBox(outpostCopperD, 6.45, 1.344, 2.05, 0.76, 0.018, 0.76, 0.8);
    // 4-Post Frontier Exploration Pavilion Canopy (open-west toward Vesper at 6.45, 2.05)
    [[7.14, 1.42], [8.25, 1.42], [7.14, 3.12], [8.25, 3.12]].forEach(([px, pz]) => {
      pushBox(outpostStoneD, px, 1.38, pz, 0.26, 0.16, 0.26, 0.75);
      pushBox(outpostWoodD, px, 2.28, pz, 0.11, 1.76, 0.11, 0.7);
      pushBox(outpostMetalD, px, 3.16, pz, 0.14, 0.05, 0.14, 0.9);
    });
    pushBox(outpostWoodD, 7.14, 3.06, 2.27, 0.10, 0.10, 1.82, 0.7);
    pushBox(outpostWoodD, 8.25, 3.12, 2.27, 0.10, 0.10, 1.82, 0.7);
    pushRotatedBox(outpostWoodD, 7.70, 3.09, 1.42, 1.24, 0.08, 0.09, 0, 0, -0.06, 0.72);
    pushRotatedBox(outpostWoodD, 7.70, 3.09, 3.12, 1.24, 0.08, 0.09, 0, 0, -0.06, 0.72);
    pushRotatedBox(outpostWoodD, 7.14, 2.86, 1.56, 0.08, 0.08, 0.34, 0.62, 0, 0, 0.7);
    pushRotatedBox(outpostWoodD, 7.14, 2.86, 2.98, 0.08, 0.08, 0.34, -0.62, 0, 0, 0.7);
    const vesperAwningStart = outpostClothD.pos.length / 3;
    pushRotatedBox(outpostClothD, 7.68, 3.16, 2.27, 1.38, 0.05, 1.94, 0, 0, -0.06, 0.9);
    fillWindSpan(outpostClothD, vesperAwningStart, (vx) => vx < 7.22 ? 0.14 : 0.02);
    // Wider slanted wooden drafting / map table at (7.48, 1.31, 2.15) + pinned parchment + brass weights
    pushBox(outpostWoodD, 7.24, 1.68, 1.82, 0.09, 0.74, 0.09, 0.72);
    pushBox(outpostWoodD, 7.24, 1.68, 2.48, 0.09, 0.74, 0.09, 0.72);
    pushBox(outpostWoodD, 7.72, 1.72, 1.82, 0.09, 0.82, 0.09, 0.72);
    pushBox(outpostWoodD, 7.72, 1.72, 2.48, 0.09, 0.82, 0.09, 0.72);
    pushBox(outpostWoodD, 7.48, 1.48, 2.15, 0.44, 0.06, 0.68, 0.72);
    pushRotatedBox(outpostWoodD, 7.48, 2.10, 2.15, 0.74, 0.07, 0.96, 0, 0, 0.16, 0.76);
    pushRotatedBox(outpostMapD, 7.46, 2.145, 2.14, 0.56, 0.02, 0.74, 0, 0, 0.16, 1.0);
    pushRotatedBox(outpostCopperD, 7.62, 2.185, 1.84, 0.06, 0.03, 0.06, 0, 0, 0.16, 0.9);
    pushRotatedBox(outpostCopperD, 7.62, 2.185, 2.44, 0.06, 0.03, 0.06, 0, 0, 0.16, 0.9);
    pushBox(outpostMetalD, 7.30, 2.18, 1.84, 0.12, 0.04, 0.12, 0.9);
    pushBox(outpostGlowD, 7.30, 2.26, 1.84, 0.09, 0.12, 0.09, 1.0, 1.0);
    // Ornamental Brass Compass Pedestal at (6.78, 1.31, 1.48) with animated compass needle
    pushPrism(outpostStoneD, 6.78, 1.31, 1.48, 0.24, 0.24, 0.20, 0.20, 0.16, 8, 0.2, 0.7);
    pushBox(outpostWoodD, 6.78, 1.74, 1.48, 0.20, 0.58, 0.20, 0.72);
    pushPrism(outpostCopperD, 6.78, 2.02, 1.48, 0.22, 0.22, 0.24, 0.24, 0.07, 8, 0.2, 0.9);
    pushPlane(outpostMapD, 6.78, 2.095, 1.48, 0.30, 0.30, 1, 1, 1);
    pushBox(vesperNeedleD, 0.0, 0.0, 0.0, 0.035, 0.025, 0.24, 0.9);
    pushBox(vesperNeedleD, 0.0, 0.01, 0.0, 0.055, 0.03, 0.055, 0.9);
    // Field Instrument Chest on stand at (7.82, 1.31, 1.56) with sextant arc, brass dividers & specimen vial
    pushBox(outpostWoodD, 7.82, 1.50, 1.56, 0.48, 0.38, 0.34, 0.72);
    pushBox(outpostMetalD, 7.82, 1.52, 1.56, 0.50, 0.05, 0.36, 0.9);
    pushRotatedBox(outpostWoodD, 7.98, 1.80, 1.56, 0.05, 0.26, 0.34, 0, 0, 0.28, 0.72);
    pushBox(outpostCopperD, 7.80, 1.73, 1.50, 0.16, 0.05, 0.14, 0.9);
    pushBox(outpostGlowD, 7.72, 1.75, 1.64, 0.06, 0.09, 0.06, 1.0, 1.0);
    // Vertical Map & Chart Rack along rear right at (8.15, 1.31, 2.30) with rolled scroll tubes & hanging wall map
    pushBox(outpostWoodD, 8.15, 1.98, 2.04, 0.08, 1.34, 0.08, 0.7);
    pushBox(outpostWoodD, 8.15, 1.98, 2.56, 0.08, 1.34, 0.08, 0.7);
    [1.62, 2.02, 2.44].forEach((sy) => {
      pushBox(outpostWoodD, 8.15, sy, 2.30, 0.28, 0.05, 0.54, 0.74);
    });
    [[2.16, 1.69], [2.30, 1.69], [2.44, 1.69], [2.22, 2.09], [2.38, 2.09]].forEach(([sz, sy], si) => {
      pushRotatedBox(outpostMapD, 8.13, sy, sz, 0.26, 0.065, 0.065, 0, si * 0.12, 0.04, 1.0);
    });
    pushBox(outpostMapD, 8.09, 2.30, 2.30, 0.03, 0.36, 0.40, 1.0);
    // Rolled scroll bin beside drafting table at (7.62, 1.31, 2.75)
    pushBox(outpostWoodD, 7.62, 1.49, 2.75, 0.30, 0.36, 0.30, 0.75);
    pushRotatedBox(outpostMapD, 7.57, 1.72, 2.70, 0.07, 0.30, 0.07, 0.15, 0.3, -0.2, 1.0);
    pushRotatedBox(outpostMapD, 7.66, 1.70, 2.79, 0.07, 0.28, 0.07, -0.18, 0.5, 0.15, 1.0);
    pushRotatedBox(outpostMapD, 7.60, 1.71, 2.81, 0.065, 0.27, 0.065, 0.10, -0.4, 0.18, 1.0);
    // Tripod brass & oxidized-copper survey telescope at (6.95, 1.31, 2.98) aiming west over lagoon
    [[0.18, 0.14], [-0.18, 0.14], [0.0, -0.20]].forEach(([ox, oz]) => {
      const yaw = Math.atan2(-ox, -oz);
      pushRotatedBox(outpostWoodD, 6.95 + ox * 0.5, 1.74, 2.98 + oz * 0.5, 0.055, 0.90, 0.055, 0.24, yaw, 0, 0.75);
    });
    pushBox(outpostMetalD, 6.95, 2.18, 2.98, 0.14, 0.08, 0.14, 0.9);
    pushRotatedBox(outpostCopperD, 6.88, 2.28, 2.98, 0.56, 0.09, 0.09, 0, 0.15, 0.12, 0.9);

    // --- ZONE 4: Bestiary & Guild Pavilion foundation & lectern (TROPHY_POS 5.55, 5.20 & GUILD_POLE_POS 5.55, 3.85) ---
    pushBox(outpostStoneD, 5.66, 1.325, 5.05, 1.60, 0.05, 3.05, 0.55);
    pushBox(outpostStoneD, 5.55, 1.40, 3.85, 0.34, 0.18, 0.34, 0.8);
    // Bestiary Field Ledger Podium & Specimen Box at (6.32, 1.31, 4.18)
    pushBox(outpostWoodD, 6.32, 1.70, 4.18, 0.42, 0.78, 0.36, 0.72);
    pushRotatedBox(outpostWoodD, 6.32, 2.12, 4.18, 0.52, 0.06, 0.44, 0, 0, 0.24, 0.76);
    pushBox(outpostMapD, 6.30, 2.165, 4.18, 0.36, 0.02, 0.30, 1.0);
    // Hanging copper lantern glowing core on front overhang of Bestiary shelter (world ~5.14, 2.57, 5.20)
    pushBox(outpostGlowD, 5.14, 2.57, 5.20, 0.10, 0.12, 0.10, 1.0, 1.0);

    // --- ZONE 5: Windmill Decorative Millstones, Grain Sacks & Timber Doorway (around 8.90, 7.60) ---
    pushRotatedBox(outpostStoneD, 7.72, 1.66, 7.80, 0.18, 0.72, 0.72, 0, 0.22, -0.22, 0.65);
    pushBox(outpostWoodD, 9.95, 1.52, 7.15, 0.54, 0.42, 0.44, 0.72);
    pushBox(outpostMetalD, 9.95, 1.54, 7.15, 0.56, 0.06, 0.46, 0.9);
    const wmSackStart = outpostClothD.pos.length / 3;
    pushPrism(outpostClothD, 9.52, 1.31, 6.85, 0.24, 0.22, 0.18, 0.16, 0.46, 6, 0.3, 0.85);
    pushPrism(outpostClothD, 9.88, 1.31, 6.62, 0.22, 0.20, 0.16, 0.14, 0.40, 6, 1.1, 0.85);
    fillWindSpan(outpostClothD, wmSackStart, () => 0.0);

    const campOutpostWood = createMesh(outpostWoodD.pos, outpostWoodD.norm, outpostWoodD.uv, outpostWoodD.em, null, buildBaseAo(outpostWoodD, 1.31, 0.36, 0.64));
    const campOutpostStone = createMesh(outpostStoneD.pos, outpostStoneD.norm, outpostStoneD.uv, outpostStoneD.em, null, buildBaseAo(outpostStoneD, 1.31, 0.38, 0.62));
    const campOutpostMetal = createMesh(outpostMetalD.pos, outpostMetalD.norm, outpostMetalD.uv, outpostMetalD.em);
    const campOutpostCopper = createMesh(outpostCopperD.pos, outpostCopperD.norm, outpostCopperD.uv, outpostCopperD.em);
    const campOutpostCloth = createMesh(outpostClothD.pos, outpostClothD.norm, outpostClothD.uv, outpostClothD.em, outpostClothD.wind, buildBaseAo(outpostClothD, 1.31, 0.28, 0.72));
    const campOutpostMap = createMesh(outpostMapD.pos, outpostMapD.norm, outpostMapD.uv, outpostMapD.em);
    const campOutpostGlow = createMesh(outpostGlowD.pos, outpostGlowD.norm, outpostGlowD.uv, outpostGlowD.em);
    const arkPlatformRunes = createMesh(arkRunesD.pos, arkRunesD.norm, arkRunesD.uv, arkRunesD.em);
    const arkPlatformGlow = createMesh(arkGlowD.pos, arkGlowD.norm, arkGlowD.uv, arkGlowD.em);
    const vesperCompassNeedle = createMesh(vesperNeedleD.pos, vesperNeedleD.norm, vesperNeedleD.uv, vesperNeedleD.em);

    // Tent at (12.60, 1.31, -6.10) rotated toward campfire/pier (-0.72 rad)
    const tentD = { pos:[], norm:[], uv:[], em:[] };
    const tentIntD = { pos:[], norm:[], uv:[], em:[] };
    const tentPoleD = { pos:[], norm:[], uv:[], em:[] };
    const campWoodD = { pos:[], norm:[], uv:[], em:[] };
    const campClothD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    const campMetalD = { pos:[], norm:[], uv:[], em:[] };
    const campGlowD = { pos:[], norm:[], uv:[], em:[] };
    const tYaw = -0.72, tCos = Math.cos(tYaw), tSin = Math.sin(tYaw);
    const tPt = (lx, ly, lz) => [12.60 + lx * tCos + lz * tSin, 1.31 + ly, -6.10 - lx * tSin + lz * tCos];
    const tW = 1.25, tH = 1.85, tL = 1.35;
    const fl = tPt(-tW, 0, tL), fr = tPt(tW, 0, tL), ft = tPt(0, tH, tL);
    const bl = tPt(-tW, 0, -tL), br = tPt(tW, 0, -tL), bt = tPt(0, tH, -tL);
    const il = tPt(-tW * 0.78, 0, tL * 0.92), ir = tPt(tW * 0.78, 0, tL * 0.92), it = tPt(0, tH * 0.84, tL * 0.92);
    pushTri(tentD, fl, bl, bt, [0,1],[1,1],[1,0]); pushTri(tentD, fl, bt, ft, [0,1],[1,0],[0,0]);
    pushTri(tentD, fr, bt, br, [0,1],[1,0],[1,1]); pushTri(tentD, fr, ft, bt, [0,1],[0,0],[1,0]);
    pushTri(tentD, bl, br, bt, [0,1],[1,1],[0.5,0]);
    // Folded open entrance flaps
    const flapL = tPt(-tW * 1.14, 0.04, tL + 0.16);
    const flapR = tPt(tW * 1.14, 0.04, tL + 0.16);
    pushTri(tentD, fl, flapL, ft, [0,1],[0.35,1],[0.2,0]);
    pushTri(tentD, fr, ft, flapR, [0,1],[0.8,0],[0.65,1]);
    pushTri(tentIntD, il, ir, it, [0,1],[1,1],[0.5,0]);
    pushBox(tentPoleD, ft[0], 1.31 + tH * 0.5, ft[2], 0.08, tH, 0.08, 0.5);
    pushBox(tentPoleD, bt[0], 1.31 + tH * 0.5, bt[2], 0.08, tH, 0.08, 0.5);
    // 4 corner tent stakes & taut guy-ropes
    [[-tW, tL, -0.38, 0.18], [tW, tL, 0.38, 0.18], [-tW, -tL, -0.38, -0.18], [tW, -tL, 0.38, -0.18]].forEach(([cx, cz, ox, oz]) => {
      const stk = tPt(cx + ox, 0.08, cz + oz);
      pushRotatedBox(tentPoleD, stk[0], stk[1], stk[2], 0.05, 0.24, 0.05, 0.2, tYaw, ox > 0 ? -0.35 : 0.35, 0.7);
      const mid = tPt(cx + ox * 0.45, 0.16, cz + oz * 0.45);
      pushRotatedBox(tentPoleD, mid[0], mid[1], mid[2], 0.025, 0.025, 0.46, 0.45, tYaw + (ox > 0 ? 0.5 : -0.5), 0, 0.6);
    });
    // Auxiliary lantern post & hanging string lanterns beside tent mouth
    const auxTop = tPt(1.48, 1.48, tL + 0.35);
    const auxBase = tPt(1.48, 0.74, tL + 0.35);
    pushBox(tentPoleD, auxBase[0], auxBase[1], auxBase[2], 0.08, 1.48, 0.08, 0.65);
    for (let li = 0; li < 4; li++) {
      const u = (li + 0.5) / 4;
      const sx = ft[0] + (auxTop[0] - ft[0]) * u;
      const sz = ft[2] + (auxTop[2] - ft[2]) * u;
      const sag = Math.sin(u * Math.PI) * 0.22;
      const sy = ft[1] + (auxTop[1] - ft[1]) * u - sag;
      pushBox(campGlowD, sx, sy - 0.06, sz, 0.10, 0.13, 0.10, 1.0, 1.0);
      pushBox(campMetalD, sx, sy + 0.02, sz, 0.12, 0.03, 0.12, 0.9);
    }
    // Tent sleeping roll & gear pack at mouth
    const rollPos = tPt(-0.38, 0.10, 0.88);
    pushRotatedBox(campClothD, rollPos[0], rollPos[1], rollPos[2], 0.68, 0.20, 0.22, 0, tYaw + 0.15, 0, 0.8);
    const packPos = tPt(0.46, 0.18, 0.82);
    pushRotatedBox(campWoodD, packPos[0], packPos[1], packPos[2], 0.44, 0.34, 0.32, 0, tYaw - 0.25, 0, 0.75);
    pushRotatedBox(campMetalD, packPos[0], packPos[1] + 0.04, packPos[2], 0.46, 0.06, 0.34, 0, tYaw - 0.25, 0, 0.9);

    // Campfire Lounge props around (12.10, 1.31, 6.45)
    // Fallen log bench + stump seat + ground blanket + firewood stack + copper canteen
    pushRotatedBox(campWoodD, 10.82, 1.47, 7.42, 1.24, 0.28, 0.30, 0, 0.56, 0, 0.72);
    pushPrism(campWoodD, 13.08, 1.31, 7.48, 0.24, 0.24, 0.22, 0.22, 0.36, 7, 0.2, 0.75);
    pushPrism(campMetalD, 13.08, 1.67, 7.48, 0.08, 0.08, 0.07, 0.07, 0.16, 6, 0.1, 0.95);
    pushBox(campMetalD, 13.08, 1.85, 7.48, 0.05, 0.05, 0.05, 0.95);
    pushRotatedBox(campClothD, 11.02, 1.356, 6.96, 0.92, 0.02, 0.58, 0, 0.56, 0, 0.85);
    // Stacked firewood logs beside campfire
    [[0, 0, 0], [0.16, 0, 0.06], [-0.16, 0, -0.04], [0.04, 0.10, 0.01]].forEach(([ox, oy, oz], fi) => {
      pushRotatedBox(campWoodD, 12.98 + ox, 1.36 + oy, 5.55 + oz, 0.52, 0.11, 0.11, 0, 0.42 + fi * 0.08, 0, 0.70);
    });

    // Pier approach Drying Net Rack & Leaning Fishing Rods at (5.18, 1.31, -2.02)
    const rkX = 5.18, rkY = 1.31, rkZ = -2.02;
    pushBox(campWoodD, rkX, rkY + 0.64, rkZ - 0.56, 0.10, 1.28, 0.10, 0.72);
    pushBox(campWoodD, rkX, rkY + 0.64, rkZ + 0.56, 0.10, 1.28, 0.10, 0.72);
    pushBox(campWoodD, rkX, rkY + 1.24, rkZ, 0.09, 0.09, 1.28, 0.76);
    // 2 leaning fishing rods against right post
    pushRotatedBox(campWoodD, rkX - 0.12, rkY + 0.68, rkZ + 0.64, 0.035, 1.48, 0.035, -0.14, 0.1, 0.22, 0.85);
    pushRotatedBox(campWoodD, rkX - 0.18, rkY + 0.64, rkZ + 0.50, 0.03, 1.36, 0.03, -0.10, -0.1, 0.26, 0.82);
    // Small supply crate beside rack
    pushRotatedBox(campWoodD, rkX + 0.36, rkY + 0.20, rkZ + 0.42, 0.44, 0.38, 0.40, 0, 0.32, 0, 0.72);
    pushRotatedBox(campMetalD, rkX + 0.36, rkY + 0.20, rkZ + 0.42, 0.46, 0.06, 0.42, 0, 0.32, 0, 0.90);

    // Fill zero wind on static cloth pieces so far, then add wind-swaying hanging net
    fillWindSpan(campClothD, 0, () => 0.0);
    const netStart = campClothD.pos.length / 3;
    pushBox(campClothD, rkX + 0.02, rkY + 0.86, rkZ, 0.03, 0.70, 0.96, 0.9);
    fillWindSpan(campClothD, netStart, (vx, vy) => {
      const drop = Math.max(0, Math.min(1, (rkY + 1.21 - vy) / 0.70));
      return drop * drop * 0.72;
    });

    // Notice board parchment papers pinned on the frontier notice board (x = 19.355, z = -2.06)
    const noticeStart = campClothD.pos.length / 3;
    pushRotatedBox(campClothD, 19.355, 2.18, -2.24, 0.015, 0.24, 0.20, 0.06, 0, 0, 1.0);
    pushRotatedBox(campClothD, 19.355, 2.15, -1.96, 0.015, 0.28, 0.22, -0.05, 0, 0, 1.0);
    pushRotatedBox(campClothD, 19.355, 1.98, -2.10, 0.015, 0.18, 0.24, 0.03, 0, 0, 1.0);
    fillWindSpan(campClothD, noticeStart, (vx, vy) => vy < 2.08 ? 0.16 : 0.02);
    const tent = createMesh(tentD.pos, tentD.norm, tentD.uv, tentD.em, null, buildBaseAo(tentD, 1.31, 0.45, 0.64));
    const tentInterior = createMesh(tentIntD.pos, tentIntD.norm, tentIntD.uv, tentIntD.em);
    const tentPoles = createMesh(tentPoleD.pos, tentPoleD.norm, tentPoleD.uv, tentPoleD.em);
    const campPropsWood = createMesh(campWoodD.pos, campWoodD.norm, campWoodD.uv, campWoodD.em, null, buildBaseAo(campWoodD, 1.31, 0.34, 0.66));
    const campPropsCloth = createMesh(campClothD.pos, campClothD.norm, campClothD.uv, campClothD.em, campClothD.wind, buildBaseAo(campClothD, 1.31, 0.30, 0.70));
    const campPropsMetal = createMesh(campMetalD.pos, campMetalD.norm, campMetalD.uv, campMetalD.em);
    const campPropsGlow = createMesh(campGlowD.pos, campGlowD.norm, campGlowD.uv, campGlowD.em);

    // Campfire repositioned between House (15.70, 5.70) and Windmill (8.90, 7.60) -> (12.10, 1.31, 6.45)
    const fxC = 12.10, fzC = 6.45;
    const fireStoneD = { pos:[], norm:[], uv:[], em:[] };
    const fireLogsD = { pos:[], norm:[], uv:[], em:[] };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pushBox(fireStoneD, fxC + Math.cos(a) * 0.54, 1.40, fzC + Math.sin(a) * 0.54, 0.26, 0.18, 0.24, 1.0);
    }
    pushBox(fireStoneD, fxC, 1.35, fzC, 0.85, 0.08, 0.85, 1.0);
    pushBox(fireLogsD, fxC, 1.44, fzC, 0.78, 0.12, 0.14, 0.8);
    pushBox(fireLogsD, fxC, 1.46, fzC, 0.14, 0.12, 0.78, 0.8);
    pushBox(fireLogsD, fxC, 1.50, fzC, 0.54, 0.11, 0.16, 0.8);
    const campfireStone = createMesh(fireStoneD.pos, fireStoneD.norm, fireStoneD.uv, fireStoneD.em);
    const campfireLogs = createMesh(fireLogsD.pos, fireLogsD.norm, fireLogsD.uv, fireLogsD.em);

    // Suspended Cooking Cauldron & Tripod over Campfire (12.10, 1.31, 6.45)
    const tripodD = { pos:[], norm:[], uv:[], em:[] };
    pushRotatedBox(tripodD, fxC - 0.25, 1.88, fzC - 0.22, 0.06, 1.25, 0.06, 0.20, 0, -0.22, 0.6);
    pushRotatedBox(tripodD, fxC + 0.25, 1.88, fzC - 0.22, 0.06, 1.25, 0.06, 0.20, 0,  0.22, 0.6);
    pushRotatedBox(tripodD, fxC,        1.88, fzC + 0.28, 0.06, 1.25, 0.06, -0.24, 0, 0.0, 0.6);
    pushBox(tripodD, fxC, 2.38, fzC, 0.16, 0.12, 0.16, 0.8);
    pushBox(tripodD, fxC, 2.15, fzC, 0.04, 0.42, 0.04, 0.8);
    const campfireTripod = createMesh(tripodD.pos, tripodD.norm, tripodD.uv, tripodD.em);

    const potD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(potD, fxC, 1.68, fzC, 0.24, 0.24, 0.28, 0.28, 0.28, 8, 0.2, 0.8);
    pushPrism(potD, fxC, 1.96, fzC, 0.29, 0.29, 0.25, 0.25, 0.06, 8, 0.2, 0.8);
    const campfirePot = createMesh(potD.pos, potD.norm, potD.uv, potD.em);

    // Wild ARMs 2 Golem/Automaton Shopkeeper (local space around 0,0,0, +Z forward, articulated head & arms)
    const roboBodyD = { pos:[], norm:[], uv:[], em:[] };
    const roboGlowD = { pos:[], norm:[], uv:[], em:[] };
    const roboScarfD = { pos:[], norm:[], uv:[], em:[] };
    const roboHeadD = { pos:[], norm:[], uv:[], em:[] };
    const roboHeadGlowD = { pos:[], norm:[], uv:[], em:[] };
    const roboArmLD = { pos:[], norm:[], uv:[], em:[] };
    const roboArmLGlowD = { pos:[], norm:[], uv:[], em:[] };
    const roboArmRD = { pos:[], norm:[], uv:[], em:[] };
    const roboArmRGlowD = { pos:[], norm:[], uv:[], em:[] };
    // Feet & legs
    pushBox(roboBodyD, -0.20, 0.08, 0.04, 0.22, 0.16, 0.34, 0.8);
    pushBox(roboBodyD, 0.20, 0.08, 0.04, 0.22, 0.16, 0.34, 0.8);
    pushBox(roboBodyD, -0.20, 0.38, 0.0, 0.18, 0.44, 0.20, 0.8);
    pushBox(roboBodyD, 0.20, 0.38, 0.0, 0.18, 0.44, 0.20, 0.8);
    // Waist, armored Golem chest & neck collar socket
    pushBox(roboBodyD, 0, 0.66, 0.0, 0.48, 0.14, 0.36, 0.8);
    pushBox(roboBodyD, 0, 1.02, 0.0, 0.78, 0.58, 0.50, 0.6);
    pushBox(roboBodyD, 0, 1.04, -0.30, 0.44, 0.46, 0.20, 0.8);
    pushBox(roboBodyD, 0, 1.33, 0.02, 0.24, 0.08, 0.24, 0.7);
    // Chest glowing cyan Rune core
    pushBox(roboGlowD, 0, 1.02, 0.265, 0.24, 0.24, 0.04, 1.0, 1.0);
    // Articulated Helm, crown ridge, twin ear-antennae & optical visor (pivot at 0, 1.36, 0.02)
    pushBox(roboHeadD, 0, 0.12, 0.0, 0.44, 0.34, 0.42, 0.7);
    pushBox(roboHeadD, 0, 0.32, -0.02, 0.14, 0.10, 0.38, 0.7);
    pushBox(roboHeadD, -0.25, 0.28, -0.04, 0.06, 0.28, 0.06, 1.0);
    pushBox(roboHeadD, 0.25, 0.28, -0.04, 0.06, 0.28, 0.06, 1.0);
    pushBox(roboHeadGlowD, 0, 0.13, 0.22, 0.34, 0.10, 0.04, 1.0, 1.0);
    // Left Shoulder/Arm/Gauntlet + A.R.M. tablet (pivot at -0.50, 1.22, 0.0)
    pushBox(roboArmLD, 0.0, 0.0, 0.0, 0.28, 0.28, 0.34, 0.8);
    pushBox(roboArmLD, -0.02, -0.32, 0.08, 0.18, 0.36, 0.20, 0.8);
    pushBox(roboArmLD, 0.02, -0.56, 0.18, 0.22, 0.18, 0.24, 0.8);
    pushBox(roboArmLGlowD, 0.0, 0.0, 0.18, 0.10, 0.08, 0.04, 1.0, 1.0);
    pushBox(roboArmLGlowD, 0.04, -0.48, 0.32, 0.18, 0.22, 0.03, 1.0, 1.0);
    // Right Shoulder/Arm/Gauntlet (pivot at 0.50, 1.22, 0.0)
    pushBox(roboArmRD, 0.0, 0.0, 0.0, 0.28, 0.28, 0.34, 0.8);
    pushBox(roboArmRD, 0.02, -0.32, 0.08, 0.18, 0.36, 0.20, 0.8);
    pushBox(roboArmRD, -0.02, -0.56, 0.18, 0.22, 0.18, 0.24, 0.8);
    pushBox(roboArmRGlowD, 0.0, 0.0, 0.18, 0.10, 0.08, 0.04, 1.0, 1.0);
    // Crimson frontier scarf / poncho collar
    pushBox(roboScarfD, 0, 1.31, 0.02, 0.68, 0.11, 0.56, 0.8);
    pushBox(roboScarfD, 0.19, 1.12, 0.26, 0.22, 0.34, 0.05, 0.8);
    pushBox(roboScarfD, 0, 1.04, -0.29, 0.54, 0.48, 0.06, 0.8);
    const robotBody = createMesh(roboBodyD.pos, roboBodyD.norm, roboBodyD.uv, roboBodyD.em);
    const robotGlow = createMesh(roboGlowD.pos, roboGlowD.norm, roboGlowD.uv, roboGlowD.em);
    const robotScarf = createMesh(roboScarfD.pos, roboScarfD.norm, roboScarfD.uv, roboScarfD.em);
    const robotHead = createMesh(roboHeadD.pos, roboHeadD.norm, roboHeadD.uv, roboHeadD.em);
    const robotHeadGlow = createMesh(roboHeadGlowD.pos, roboHeadGlowD.norm, roboHeadGlowD.uv, roboHeadGlowD.em);
    const robotArmL = createMesh(roboArmLD.pos, roboArmLD.norm, roboArmLD.uv, roboArmLD.em);
    const robotArmLGlow = createMesh(roboArmLGlowD.pos, roboArmLGlowD.norm, roboArmLGlowD.uv, roboArmLGlowD.em);
    const robotArmR = createMesh(roboArmRD.pos, roboArmRD.norm, roboArmRD.uv, roboArmRD.em);
    const robotArmRGlow = createMesh(roboArmRGlowD.pos, roboArmRGlowD.norm, roboArmRGlowD.uv, roboArmRGlowD.em);

    const waterD = { pos:[], norm:[], uv:[], em:[] };
    const segs = 64, wS = 68, st = wS / segs;
    for (let ix = 0; ix < segs; ix++) for (let iz = 0; iz < segs; iz++) {
      const x0 = -16.0 - wS / 2 + ix * st, x1 = x0 + st, z0 = -wS / 2 + iz * st, z1 = z0 + st;
      const pts = [[x0,0,z1,ix*0.55,(iz+1)*0.55],[x1,0,z1,(ix+1)*0.55,(iz+1)*0.55],[x1,0,z0,(ix+1)*0.55,iz*0.55],[x0,0,z0,ix*0.55,iz*0.55]];
      [0,1,2,0,2,3].forEach(k => { waterD.pos.push(pts[k][0],0,pts[k][2]); waterD.norm.push(0,1,0); waterD.uv.push(pts[k][3],pts[k][4]); waterD.em.push(0); });
    }
    const water = createMesh(waterD.pos, waterD.norm, waterD.uv, waterD.em);

    const bobberD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(bobberD, 0, 0, 0, 0.16, 0.22, 0.16, 1.0, 1.0);

    // NW Golem Hydraulic Sluice Sanctuary & Sunken Vault Rim around (-18.6, -17.8) keeping waterfall open
    const wfRuinsD = mkColAcc();
    // Main flanking sluice-gate piers (-20.05, -19.05) and (-17.15, -19.05) with stepped submerged bases
    pushColBox(wfRuinsD, -20.05, -0.70, -19.05, 1.35, 1.25, 1.35, 0.45, [0.92, 0.96, 1.0]);
    pushColBox(wfRuinsD, -17.15, -0.70, -19.05, 1.35, 1.25, 1.35, 0.45, [0.92, 0.96, 1.0]);
    pushColBox(wfRuinsD, -20.05,  1.45, -19.05, 0.92, 3.85, 0.92, 0.50, [0.96, 0.98, 1.0]);
    pushColBox(wfRuinsD, -17.15,  1.20, -19.05, 0.92, 3.35, 0.92, 0.50, [0.96, 0.98, 1.0]);
    // Stepped sandstone buttresses & capitals on sluice piers
    pushColBox(canyonRuinSandstoneD, -20.05,  0.32, -19.05, 1.12, 0.20, 1.12, 0.62, [1.0, 0.92, 0.86]);
    pushColBox(canyonRuinSandstoneD, -17.15,  0.32, -19.05, 1.12, 0.20, 1.12, 0.62, [1.0, 0.92, 0.86]);
    pushColBox(canyonRuinSandstoneD, -20.05,  3.48, -19.05, 1.14, 0.26, 1.14, 0.62, [1.0, 0.92, 0.86]);
    pushColBox(canyonRuinSandstoneD, -17.15,  2.98, -19.05, 1.14, 0.26, 1.14, 0.62, [1.0, 0.92, 0.86]);
    // Partially collapsed sluice-gate arch lintel + carved keystone overhang
    pushColBox(wfRuinsD, -19.22,  3.56, -19.05, 2.15, 0.54, 0.96, 0.48, [0.96, 0.98, 1.0], 0, 0, 0, -0.05);
    pushColBox(canyonRuinSandstoneD, -18.38,  3.62, -19.05, 0.62, 0.44, 1.02, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, -0.14);
    // Oxidized bronze sluice gear housings, guide rails & vertical intake pipes
    pushColBox(canyonRuinBronzeD, -20.05,  2.15, -18.54, 0.54, 0.42, 0.18, 0.85, [0.96, 1.0, 0.95]);
    pushColBox(canyonRuinBronzeD, -17.15,  2.05, -18.54, 0.54, 0.42, 0.18, 0.85, [0.96, 1.0, 0.95]);
    pushColBox(canyonRuinBronzeD, -20.52,  1.25, -19.05, 0.20, 2.85, 0.20, 0.85, [0.95, 1.0, 0.95]);
    pushColBox(canyonRuinBronzeD, -16.68,  1.05, -19.05, 0.20, 2.45, 0.20, 0.85, [0.95, 1.0, 0.95]);
    // Turquoise engraved rune conduits along gate piers
    pushColBox(canyonRuinRuneD, -20.05,  1.45, -18.58, 0.26, 1.15, 0.04, 1.0, [0.75, 1.0, 0.98], 0.54);
    pushColBox(canyonRuinRuneD, -17.15,  1.35, -18.58, 0.26, 1.02, 0.04, 1.0, [0.75, 1.0, 0.98], 0.54);
    // Vault chamber rim walls around (-18.6, -17.8) descending down to -4.8m
    pushColBox(wfRuinsD, -18.60, -2.325, -18.95, 3.45, 5.00, 0.36, 0.48, [0.94, 0.96, 1.0]);
    pushColBox(wfRuinsD, -18.60, -2.325, -16.65, 3.45, 5.00, 0.36, 0.48, [0.94, 0.96, 1.0]);
    pushColBox(wfRuinsD, -20.15, -2.325, -17.80, 0.36, 5.00, 2.65, 0.48, [0.94, 0.96, 1.0]);
    pushColBox(wfRuinsD, -17.05, -2.325, -17.80, 0.36, 5.00, 2.65, 0.48, [0.94, 0.96, 1.0]);
    // Terracotta sandstone coping on vault rims & bronze corner bollards
    pushColBox(canyonRuinSandstoneD, -18.60, 0.20, -16.65, 3.35, 0.12, 0.40, 0.65, [1.0, 0.92, 0.86]);
    pushColBox(canyonRuinSandstoneD, -20.15, 0.20, -17.80, 0.40, 0.12, 2.55, 0.65, [1.0, 0.92, 0.86]);
    pushColBox(canyonRuinSandstoneD, -17.05, 0.20, -17.80, 0.40, 0.12, 2.55, 0.65, [1.0, 0.92, 0.86]);
    [[-20.15, -18.95], [-17.05, -18.95], [-20.15, -16.65], [-17.05, -16.65]].forEach(([rx, rz]) => {
      pushColBox(wfRuinsD, rx, 0.26, rz, 0.50, 0.28, 0.50, 0.60, [0.96, 0.98, 1.0]);
      pushColBox(canyonRuinBronzeD, rx, 0.42, rz, 0.34, 0.09, 0.34, 0.85, [0.96, 1.0, 0.95]);
    });
    // Submerged hydraulic apron steps & southern landing blocks descending into deep basin
    pushColBox(wfRuinsD, -19.90, -2.05, -14.90, 1.38, 3.98, 0.68, 0.52, [0.94, 0.96, 1.0]);
    pushColBox(wfRuinsD, -18.60, -2.12, -15.85, 2.25, 3.82, 0.78, 0.54, [0.94, 0.96, 1.0]);
    pushColBox(wfRuinsD, -18.60, -2.36, -15.10, 2.05, 3.76, 0.72, 0.52, [0.92, 0.96, 1.0]);
    pushColBox(wfRuinsD, -16.85, -2.15, -17.00, 0.72, 4.65, 0.72, 0.50, [0.94, 0.96, 1.0]);
    pushRuinTuft(-19.85, 0.34, -16.68, 0.88);
    pushRuinTuft(-17.35, 0.34, -16.68, 0.82);
    applyRuinWaterWeathering(wfRuinsD);
    const waterfallRuins = mkColMesh(wfRuinsD);

    // Ancient Hydraulic Spillway Canal integrated into the Waterfall Gorge (-5.2, -19.15)
    const wfCanalStoneD = mkColAcc();
    const wfCanalBronzeD = mkColAcc();
    const wfCanalRuneD = { pos:[], norm:[], uv:[], em:[] };
    [-7.92, -2.48].forEach((cx) => {
      // Submerged footing & stepped sandstone buttress grounded to -5.1m
      pushColBox(wfCanalStoneD, cx, -2.55, -18.95, 1.48, 4.90, 1.56, 0.52, [0.88, 0.92, 0.96]);
      pushColBox(wfCanalStoneD, cx,  0.34, -19.08, 1.24, 0.88, 1.38, 0.58, [0.94, 0.96, 1.0]);
      pushColBox(wfCanalStoneD, cx,  3.75, -19.38, 0.96, 6.20, 1.18, 0.62, [0.96, 0.98, 1.0]);
      // Terracotta sandstone cornice tiers breaking the vertical masonry line
      pushColBox(wfCanalStoneD, cx,  2.15, -19.32, 1.14, 0.24, 1.28, 0.64, [1.22, 0.86, 0.68]);
      pushColBox(wfCanalStoneD, cx,  4.65, -19.38, 1.10, 0.24, 1.26, 0.64, [1.22, 0.86, 0.68]);
      pushColBox(wfCanalStoneD, cx,  7.02, -19.68, 1.22, 0.44, 1.52, 0.66, [1.18, 0.84, 0.66]);
      // Crest spillway pylon crowning the upper canal lip
      pushColBox(wfCanalStoneD, cx,  7.58, -19.95, 0.86, 0.72, 0.86, 0.66, [0.96, 0.98, 1.0]);
      // Oxidized bronze hydraulic collars, vertical riser pipe & crest gate hinge
      pushColBox(wfCanalBronzeD, cx, 1.25, -18.92, 1.08, 0.14, 1.16, 0.82, [0.92, 0.90, 0.74]);
      pushColBox(wfCanalBronzeD, cx, 3.45, -19.16, 1.04, 0.14, 1.12, 0.82, [0.92, 0.90, 0.74]);
      pushColBox(wfCanalBronzeD, cx, 5.85, -19.26, 1.04, 0.14, 1.12, 0.82, [0.92, 0.90, 0.74]);
      pushColBox(wfCanalBronzeD, cx + (cx < -5.2 ? 0.34 : -0.34), 3.70, -18.82, 0.18, 5.80, 0.18, 0.84, [0.92, 0.90, 0.74]);
      // Climbing hydro-glyph runes embedded into inner-facing & front canal piers
      [1.25, 2.75, 4.25, 5.75].forEach((ry) => {
        pushBox(wfCanalRuneD, cx, ry, -18.76, 0.24, 0.76, 0.05, 1.0, 0.90);
      });
      pushBox(wfCanalRuneD, cx, 7.56, -19.48, 0.28, 0.34, 0.06, 1.0, 0.95);
    });
    // Submerged ancient approach apron & side curbing grounded into plunge pool floor
    pushColBox(wfCanalStoneD, -5.20, -2.90, -17.90, 4.50, 3.72, 1.85, 0.52, [0.84, 0.90, 0.96]);
    pushColBox(wfCanalStoneD, -7.65, -2.50, -17.65, 0.78, 4.46, 1.95, 0.54, [0.90, 0.94, 0.98]);
    pushColBox(wfCanalStoneD, -2.75, -2.50, -17.65, 0.78, 4.46, 1.95, 0.54, [0.90, 0.94, 0.98]);
    pushBox(wfCanalRuneD, -7.24, 0.18, -17.75, 0.08, 0.18, 1.25, 1.0, 0.85);
    pushBox(wfCanalRuneD, -3.16, 0.18, -17.75, 0.08, 0.18, 1.25, 1.0, 0.85);
    for (let i = 0; i < wfCanalRuneD.uv.length; i += 2) {
      wfCanalRuneD.uv[i] = 0.28 + 0.44 * Math.min(1, Math.max(0, wfCanalRuneD.uv[i]));
      wfCanalRuneD.uv[i + 1] = 0.28 + 0.44 * Math.min(1, Math.max(0, wfCanalRuneD.uv[i + 1]));
    }
    applyRuinWaterWeathering(wfCanalStoneD);
    const waterfallCanalStone = mkColMesh(wfCanalStoneD);
    const waterfallCanalBronze = mkColMesh(wfCanalBronzeD);
    const waterfallCanalRunes = createMesh(wfCanalRuneD.pos, wfCanalRuneD.norm, wfCanalRuneD.uv, wfCanalRuneD.em);

    const pitD = mkColAcc();
    pushColBox(pitD, -18.6, 0.01, -17.8, 2.8, 0.06, 2.0, 1.0, [0.85, 0.90, 0.95]);
    const golemPit = mkColMesh(pitD);

    // Two Sliding Hydraulic Vault Stone Slabs (local space around 0,0,0)
    const makeDoorSlab = () => {
      const d = mkColAcc();
      pushColBox(d, 0, 0, 0, 1.42, 0.24, 2.05, 0.52, [0.95, 0.97, 1.0]);
      pushColBox(d, 0, 0.14, -0.86, 1.38, 0.08, 0.22, 0.62, [1.0, 0.92, 0.86]);
      pushColBox(d, 0, 0.14,  0.86, 1.38, 0.08, 0.22, 0.62, [1.0, 0.92, 0.86]);
      pushColBox(d, 0, 0.13,  0.00, 1.26, 0.05, 0.24, 0.80, [0.76, 0.82, 0.72]);
      return mkColMesh(d);
    };
    const golemDoorL = makeDoorSlab();
    const golemDoorR = makeDoorSlab();

    // Ancient Hydraulic Valve Lever Pedestal, Exposed Gears & Stone Energy Conduits at (-15.95, 0.86, -16.25)
    const lBaseD = mkColAcc();
    // Carved multi-stepped weathered stone plinth & engraved casing
    pushColBox(lBaseD, -15.95, -0.45, -16.25, 1.46, 2.38, 1.46, 0.50, [0.92, 0.95, 1.0]);
    pushColBox(lBaseD, -15.95,  0.76, -16.25, 1.04, 0.18, 1.04, 0.58, [0.96, 0.98, 1.0]);
    pushColBox(lBaseD, -15.95,  0.90, -16.25, 0.66, 0.12, 0.68, 0.62, [0.98, 0.99, 1.0]);
    // Recessed stone gear housing cheek walls + wear-chipped back buttress
    pushColBox(lBaseD, -15.50,  0.34, -16.48, 0.46, 0.96, 0.52, 0.52, [0.92, 0.96, 1.0], 0, 0, 0.04, -0.05);
    pushColBox(lBaseD, -16.40,  0.22, -16.10, 0.30, 0.68, 0.44, 0.54, [0.90, 0.94, 0.98], 0, 0, -0.06, 0.04);
    // Sandstone coping slabs & carved stone energy channel trough leading from lever -> Golem pit
    pushColBox(canyonRuinSandstoneD, -15.95, 0.56, -16.25, 1.32, 0.16, 1.32, 0.65, [1.0, 0.92, 0.86]);
    pushColBox(lBaseD, -16.58, 0.18, -16.82, 1.95, 0.24, 0.42, 0.56, [0.90, 0.94, 0.98], 0, 0, 0.62, 0);
    pushColBox(lBaseD, -17.30, 0.18, -17.36, 0.42, 0.24, 1.65, 0.56, [0.90, 0.94, 0.98], 0, 0, 0.35, 0);
    // Bronze shaft bearings, axle trunnions & riveted conduit pipes
    pushColBox(canyonRuinBronzeD, -15.95, 0.86, -16.52, 0.18, 0.30, 0.18, 0.85, [0.96, 1.0, 0.95]);
    pushColBox(canyonRuinBronzeD, -15.95, 0.86, -15.98, 0.18, 0.30, 0.18, 0.85, [0.96, 1.0, 0.95]);
    pushColBox(canyonRuinBronzeD, -15.95, 0.86, -16.25, 0.14, 0.14, 0.66, 0.85, [0.94, 0.98, 0.92]);
    pushColBox(canyonRuinBronzeD, -16.58, 0.28, -16.82, 1.85, 0.12, 0.14, 0.85, [0.96, 1.0, 0.95], 0, 0, 0.62, 0);
    pushRuinTuft(-15.52, 0.84, -16.48, 0.82);
    applyRuinWaterWeathering(lBaseD);
    const leverBase = mkColMesh(lBaseD);

    // Partially exposed bronze gears mounted on lever pedestal (rotated dynamically)
    const makeGearMesh = (outerR, innerR, thick, teeth) => {
      const gD = { pos:[], norm:[], uv:[], em:[] };
      pushBox(gD, 0, 0, 0, innerR * 1.48, innerR * 1.48, thick * 1.35, 0.8);
      for (let ti = 0; ti < teeth; ti++) {
        const ang = (ti / teeth) * Math.PI * 2;
        const rMid = (outerR + innerR) * 0.5;
        pushRotatedBox(gD, Math.cos(ang) * rMid, Math.sin(ang) * rMid, 0, (outerR - innerR) * 1.08, outerR * 0.34, thick, 0, 0, ang, 0.85);
      }
      return createMesh(gD.pos, gD.norm, gD.uv, gD.em);
    };
    const leverGearA = makeGearMesh(0.28, 0.16, 0.09, 8);
    const leverGearB = makeGearMesh(0.20, 0.11, 0.08, 6);

    // Segmented sequential energy channels & dormant runes (Stages 0 -> 3)
    const makeConduitStage = (boxes) => {
      const cD = { pos:[], norm:[], uv:[], em:[] };
      boxes.forEach(([bx, by, bz, sx, sy, sz, ry]) => {
        pushRotatedBox(cD, bx, by, bz, sx, sy, sz, 0, ry || 0, 0, 1.0, 1.0);
      });
      return createMesh(cD.pos, cD.norm, cD.uv, cD.em);
    };
    const leverConduitStages = [
      // Stage 0: Pedestal carved sigil & socket ring
      makeConduitStage([
        [-15.95, 0.40, -15.56, 0.42, 0.36, 0.06, 0],
        [-15.95, 0.78, -15.86, 0.24, 0.10, 0.06, 0]
      ]),
      // Stage 1: Stone conduit energy strips snaking toward vault rim
      makeConduitStage([
        [-16.36, 0.33, -16.62, 0.82, 0.07, 0.09, 0.62],
        [-16.92, 0.32, -17.04, 0.78, 0.07, 0.09, 0.56]
      ]),
      // Stage 2: Vault rim bollards & sluice pier conduit nodes
      makeConduitStage([
        [-17.05, 0.49, -16.65, 0.22, 0.10, 0.22, 0],
        [-17.05, 0.49, -18.95, 0.22, 0.10, 0.22, 0],
        [-17.15, 2.25, -18.54, 0.34, 0.24, 0.08, 0],
        [-20.05, 2.35, -18.54, 0.34, 0.24, 0.08, 0]
      ]),
      // Stage 3: Golem vault pit collar & north rim sealing runes
      makeConduitStage([
        [-18.60, 0.29, -16.65, 2.20, 0.08, 0.12, 0],
        [-18.60, 0.29, -18.95, 2.20, 0.08, 0.12, 0],
        [-20.15, 0.49, -16.65, 0.22, 0.10, 0.22, 0],
        [-20.15, 0.49, -18.95, 0.22, 0.10, 0.22, 0]
      ])
    ];

    // Heavy Bronze Lever Crank Arm + Counterweight + Cyan Relic Orb
    const lArmD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(lArmD, 0, -0.14, 0, 0.20, 0.26, 0.22, 0.9);
    pushBox(lArmD, 0,  0.42, 0, 0.13, 0.92, 0.13, 1.0);
    pushBox(lArmD, 0,  0.66, 0, 0.28, 0.10, 0.20, 1.0);
    pushBox(lArmD, 0,  0.02, 0, 0.22, 0.18, 0.30, 0.9);
    const leverArm = createMesh(lArmD.pos, lArmD.norm, lArmD.uv, lArmD.em);

    const lOrbD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(lOrbD, 0, 0.92, 0, 0.24, 0.24, 0.24, 1.0, 1.0);
    pushRotatedBox(lOrbD, 0, 0.92, 0, 0.19, 0.19, 0.19, 0.78, 0.78, 0, 1.0, 1.0);
    const leverOrb = createMesh(lOrbD.pos, lOrbD.norm, lOrbD.uv, lOrbD.em);

    // Colossal Ancient Waterfall Golem — Articulated Modular Components (local space, +Z forward)
    const agTorsoBodyD = { pos:[], norm:[], uv:[], em:[] };
    const agTorsoTrimD = { pos:[], norm:[], uv:[], em:[] };
    const agTorsoRuneD = { pos:[], norm:[], uv:[], em:[] };
    // Pelvis, heavy guardian pillars/legs & stepped chest carapace
    pushBox(agTorsoBodyD, -0.42, 0.36, 0.02, 0.50, 0.76, 0.62, 0.42);
    pushBox(agTorsoBodyD,  0.42, 0.36, 0.02, 0.50, 0.76, 0.62, 0.42);
    pushBox(agTorsoBodyD,  0.00, 0.84, 0.00, 1.36, 0.66, 0.92, 0.40);
    pushBox(agTorsoBodyD,  0.00, 1.88, 0.02, 1.94, 1.46, 1.18, 0.38);
    pushBox(agTorsoBodyD,  0.00, 2.18, -0.60, 1.16, 1.36, 0.38, 0.42);
    // Broad sculpted shoulder pauldrons & crest fins
    pushBox(agTorsoBodyD, -1.24, 2.46, 0.00, 0.76, 0.90, 0.92, 0.45);
    pushBox(agTorsoBodyD, -1.26, 3.04, 0.00, 0.46, 0.34, 0.58, 0.50);
    pushBox(agTorsoBodyD,  1.24, 2.42, 0.00, 0.76, 0.84, 0.90, 0.45);
    pushBox(agTorsoBodyD,  1.26, 2.96, 0.00, 0.44, 0.28, 0.54, 0.50);
    // Bronze waist/shoulder collars & back hydraulic reservoir rings
    pushBox(agTorsoTrimD,  0.00, 2.56, 0.04, 1.48, 0.16, 1.08, 0.8);
    pushBox(agTorsoTrimD,  0.00, 1.14, 0.02, 1.44, 0.18, 1.00, 0.8);
    pushBox(agTorsoTrimD, -1.22, 2.04, 0.00, 0.82, 0.14, 0.94, 0.8);
    pushBox(agTorsoTrimD,  1.22, 2.04, 0.00, 0.82, 0.14, 0.94, 0.8);
    // Central pulsing chest core diamond & shoulder inlays
    pushBox(agTorsoRuneD,  0.00, 1.94, 0.63, 0.46, 0.46, 0.05, 1.0, 1.0);
    pushRotatedBox(agTorsoRuneD, 0.00, 1.94, 0.655, 0.32, 0.32, 0.05, 0, 0, 0.785, 1.0, 1.0);
    pushBox(agTorsoRuneD, -1.24, 2.46, 0.485, 0.22, 0.30, 0.05, 1.0, 1.0);
    pushBox(agTorsoRuneD,  1.24, 2.42, 0.475, 0.22, 0.26, 0.05, 1.0, 1.0);
    const centerCrystalUvs = (d) => {
      for (let i = 0; i < d.uv.length; i += 2) {
        d.uv[i] = 0.28 + 0.44 * Math.min(1, Math.max(0, d.uv[i]));
        d.uv[i + 1] = 0.28 + 0.44 * Math.min(1, Math.max(0, d.uv[i + 1]));
      }
    };
    centerCrystalUvs(agTorsoRuneD);
    const ancientGolemTorsoBody = createMesh(agTorsoBodyD.pos, agTorsoBodyD.norm, agTorsoBodyD.uv, agTorsoBodyD.em);
    const ancientGolemTorsoTrim = createMesh(agTorsoTrimD.pos, agTorsoTrimD.norm, agTorsoTrimD.uv, agTorsoTrimD.em);
    const ancientGolemTorsoRunes = createMesh(agTorsoRuneD.pos, agTorsoRuneD.norm, agTorsoRuneD.uv, agTorsoRuneD.em);

    // Articulated Golem Head (pivots around neck base [0, 2.66, 0.05] for bowed->raised reveal)
    const agHeadBodyD = { pos:[], norm:[], uv:[], em:[] };
    const agHeadEyesD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(agHeadBodyD,  0.00, 0.30, 0.00, 0.90, 0.82, 0.82, 0.45);
    pushBox(agHeadBodyD,  0.00, 0.68, -0.02, 0.56, 0.18, 0.64, 0.48);
    pushBox(agHeadBodyD, -0.28, 0.84, -0.05, 0.22, 0.36, 0.42, 0.50);
    pushBox(agHeadBodyD,  0.28, 0.84, -0.05, 0.22, 0.36, 0.42, 0.50);
    // Two distinct eyes + glowing visor brow slit (proud of faceplate, centered in bright core UVs)
    pushBox(agHeadEyesD, -0.19, 0.30, 0.435, 0.18, 0.11, 0.05, 1.0, 1.0);
    pushBox(agHeadEyesD,  0.19, 0.30, 0.435, 0.18, 0.11, 0.05, 1.0, 1.0);
    pushBox(agHeadEyesD,  0.00, 0.45, 0.425, 0.58, 0.055, 0.045, 1.0, 1.0);
    centerCrystalUvs(agHeadEyesD);
    const ancientGolemHeadBody = createMesh(agHeadBodyD.pos, agHeadBodyD.norm, agHeadBodyD.uv, agHeadBodyD.em);
    const ancientGolemHeadEyes = createMesh(agHeadEyesD.pos, agHeadEyesD.norm, agHeadEyesD.uv, agHeadEyesD.em);

    // Unit-length (+Z = 0 -> 1) IK Arm Segments driven cleanly by solveFabrikChain
    const agUpArmBodyD = { pos:[], norm:[], uv:[], em:[] };
    const agUpArmTrimD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(agUpArmBodyD, 0, 0, 0.50, 0.46, 0.46, 0.98, 0.45);
    pushBox(agUpArmTrimD, 0, 0, 0.92, 0.52, 0.52, 0.16, 0.8);
    const ancientGolemArmUpperBody = createMesh(agUpArmBodyD.pos, agUpArmBodyD.norm, agUpArmBodyD.uv, agUpArmBodyD.em);
    const ancientGolemArmUpperTrim = createMesh(agUpArmTrimD.pos, agUpArmTrimD.norm, agUpArmTrimD.uv, agUpArmTrimD.em);

    const agForeBodyD = { pos:[], norm:[], uv:[], em:[] };
    const agForeTrimD = { pos:[], norm:[], uv:[], em:[] };
    const agForeRuneD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(agForeBodyD, 0, 0, 0.42, 0.54, 0.54, 0.84, 0.45);
    pushBox(agForeBodyD, 0, 0, 0.92, 0.62, 0.60, 0.30, 0.46); // Heavy gauntlet fist
    pushBox(agForeTrimD, 0, 0, 0.72, 0.58, 0.58, 0.15, 0.8);
    pushBox(agForeRuneD, 0, 0.285, 0.48, 0.16, 0.05, 0.42, 1.0, 1.0);
    centerCrystalUvs(agForeRuneD);
    const ancientGolemArmForeBody = createMesh(agForeBodyD.pos, agForeBodyD.norm, agForeBodyD.uv, agForeBodyD.em);
    const ancientGolemArmForeTrim = createMesh(agForeTrimD.pos, agForeTrimD.norm, agForeTrimD.uv, agForeTrimD.em);
    const ancientGolemArmForeRunes = createMesh(agForeRuneD.pos, agForeRuneD.norm, agForeRuneD.uv, agForeRuneD.em);

    // Legacy combined references preserved for backward compatibility
    const ancientGolemBody = ancientGolemTorsoBody;
    const ancientGolemTrim = ancientGolemTorsoTrim;
    const ancientGolemRunes = ancientGolemTorsoRunes;

    // 1. Full Sky Hemisphere Dome (r = 152m enveloping far mountain chains & zenith without seams)
    const skyD = { pos:[], norm:[], uv:[], em:[] };
    const skySides = 28, skyR = 152.0;
    const skyRings = [
      [-24.0, skyR, 1.0],
      [ 26.0, skyR * 0.96, 0.55],
      [ 70.0, skyR * 0.68, 0.20],
      [114.0, skyR * 0.26, 0.04]
    ];
    for (let ri = 0; ri < skyRings.length - 1; ri++) {
      const [y0, r0, v0] = skyRings[ri];
      const [y1, r1, v1] = skyRings[ri + 1];
      for (let i = 0; i < skySides; i++) {
        const a0 = (i / skySides) * Math.PI * 2, a1 = ((i + 1) / skySides) * Math.PI * 2;
        const p00 = [Math.cos(a0) * r0, y0, Math.sin(a0) * r0];
        const p10 = [Math.cos(a1) * r0, y0, Math.sin(a1) * r0];
        const p11 = [Math.cos(a1) * r1, y1, Math.sin(a1) * r1];
        const p01 = [Math.cos(a0) * r1, y1, Math.sin(a0) * r1];
        pushTri(skyD, p00, p11, p10, [0.5, v0], [0.5, v1], [0.5, v0], 1.0);
        pushTri(skyD, p00, p01, p11, [0.5, v0], [0.5, v1], [0.5, v1], 1.0);
      }
    }
    const [yTop, rTop, vTop] = skyRings[skyRings.length - 1];
    const zenith = [0, 136.0, 0];
    for (let i = 0; i < skySides; i++) {
      const a0 = (i / skySides) * Math.PI * 2, a1 = ((i + 1) / skySides) * Math.PI * 2;
      pushTri(skyD, [Math.cos(a0) * rTop, yTop, Math.sin(a0) * rTop], zenith, [Math.cos(a1) * rTop, yTop, Math.sin(a1) * rTop], [0.5, vTop], [0.5, 0.0], [0.5, vTop], 1.0);
    }
    const skyDome = createMesh(skyD.pos, skyD.norm, skyD.uv, skyD.em);

    // Helper for deterministic organic canyon silhouettes (eliminates ring repetition)
    const hHash = (n) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };

    // 2. Intermediate Eroded Mesas, Split Buttes & Terraced Tablelands (36-68m asymmetric layout)
    const mesaD = mkColAcc();
    [
      // West / Northwest Canyon Tablelands & Stepped Buttes
      [-49.5, -24.0,  8.2, 5.8, 11.2, 0.42, 0.14],
      [-36.5, -36.5,  7.8, 5.2, 11.8, -0.35, -0.10],
      [-56.0,  -9.5,  8.0, 8.6, 10.6, 0.28, 0.12],
      [-52.5,  14.5,  8.4, 6.8, 11.2, -0.48, 0.08],
      [-44.5,  32.5,  8.0, 6.0, 11.0, 0.55, -0.12],
      // North / Northeast Valley Ridges framing upper waterfall gorge
      [-21.0, -49.5, 10.2, 6.4, 14.5, 0.18, 0.08],
      [ 11.5, -48.0,  9.8, 6.2, 13.8, -0.24, -0.06],
      [ 31.5, -34.5,  8.8, 5.8, 12.2, 0.52, 0.10],
      // East Frontier Desert Plateaus (behind windmills & buried Golem)
      [ 46.0, -21.5,  9.2, 6.8, 11.6, -0.32, 0.06],
      [ 51.5,   3.5, 10.4, 8.8, 12.4, 0.14, -0.08],
      [ 44.5,  25.5,  9.2, 6.8, 12.6, 0.46, 0.11],
      // South Canyon Spurs & Gorge Ridges framing outgoing river bend
      [ 22.5,  40.0,  9.6, 6.4, 12.8, -0.38, -0.09],
      [-18.5,  43.5, 10.0, 6.2, 13.2, 0.26, 0.10],
      // Far asymmetric outer sandstone monuments (54-66m)
      [-60.0, -34.0, 11.4, 7.6, 15.8, 0.35, -0.05],
      [ -1.5, -58.5, 13.2, 7.8, 16.4, 0.08, 0.04],
      [ 56.0, -32.0, 11.2, 7.4, 14.8, -0.44, 0.06],
      [ 60.5,  14.0, 11.8, 8.6, 15.2, 0.22, -0.07],
      [ 36.0,  52.0, 11.8, 7.6, 15.6, -0.18, 0.05],
      [-38.0,  50.0, 11.4, 7.4, 15.2, 0.38, -0.08],
      [-62.0,   4.5, 10.8, 8.8, 14.4, -0.12, 0.09]
    ].forEach(([mx, mz, rx, rz, h, rot, asym], mi) => {
      const talusCol = [0.88, 0.76, 0.68];
      const midCol   = [1.00, 0.87, 0.76];
      const capCol   = [1.08, 0.95, 0.82];
      pushColPrism(mesaD, mx, -3.5, mz, rx * 1.18, rz * 1.18, rx * 0.82, rz * 0.82, h * 0.44, 7, rot, 0.16, talusCol, 0, 0.84);
      pushColPrism(mesaD, mx + rx * asym, -3.5 + h * 0.41, mz - rz * asym * 0.6, rx * 0.76, rz * 0.74, rx * 0.56, rz * 0.54, h * 0.36, 6, rot + 0.35, 0.16, midCol, 0, 0.92);
      if (mi % 2 === 0) {
        // Flat stepped cap mesa
        pushColPrism(mesaD, mx - rx * asym * 0.5, -3.5 + h * 0.74, mz + rz * 0.08, rx * 0.52, rz * 0.48, rx * 0.42, rz * 0.38, h * 0.24, 5, rot + 0.72, 0.18, capCol, 0, 0.98);
      } else {
        // Twin eroded hoodoo spires on mesa summit
        pushColPrism(mesaD, mx + rx * 0.18, -3.5 + h * 0.74, mz - rz * 0.12, rx * 0.30, rz * 0.28, rx * 0.14, rz * 0.14, h * 0.32, 5, rot + 0.5, 0.18, capCol, 0, 0.98);
        pushColPrism(mesaD, mx - rx * 0.22, -3.5 + h * 0.72, mz + rz * 0.16, rx * 0.22, rz * 0.22, rx * 0.10, rz * 0.10, h * 0.24, 5, rot - 0.4, 0.18, midCol, 0, 0.94);
      }
    });
    const horizonMesas = mkColMesh(mesaD);

    // 2a. Distant Ancestral Monuments, Viaducts & Frontier Construction Silhouettes
    const monD = mkColAcc();
    const monStoneCol = [0.86, 0.90, 0.95];
    const monSandCol  = [1.05, 0.90, 0.78];
    // Broken twin-tower gate framing Map 2.0 Waterfall corridor (z = -34)
    pushColPrism(monD, -9.2, -2.5, -34.2, 2.3, 2.3, 1.45, 1.45, 14.8, 4, 0.35, 0.2, monStoneCol, 0, 0.90);
    pushColPrism(monD, -2.6, -2.5, -34.8, 2.2, 2.2, 1.40, 1.40, 14.2, 4, 0.25, 0.2, monStoneCol, 0, 0.90);
    pushColBox(monD, -5.9, 11.4, -34.5, 8.2, 1.5, 1.9, 0.25, monSandCol, 0, 0.0, -0.04, -0.05, 0.95);
    pushColBox(monD, -8.8, 12.6, -34.3, 2.4, 1.1, 2.1, 0.25, monStoneCol, 0, 0.0, 0.1, 0.08, 0.95);

    // Distant South Gorge Ruined Aqueduct Bridge framing Map 1.1 river bend (z = 38)
    [-8.6, -2.0, 4.6].forEach(ax => {
      pushColBox(monD, ax, 4.6, 38.0, 1.95, 13.6, 1.95, 0.22, monStoneCol, 0, -0.03, 0.08, 0.04, 0.90);
    });
    pushColBox(monD, -2.0, 10.8, 38.0, 16.4, 1.65, 2.1, 0.22, monSandCol, 0, 0.0, 0.02, -0.03, 0.95);

    // Distant western canyon ruined gate pillars (x = -48..-49)
    pushColBox(monD, -48.2, 4.2, -17.5, 2.1, 11.8, 2.1, 0.22, monStoneCol, 0, 0.02, 0.2, 0.04, 0.90);
    pushColBox(monD, -47.2, 4.0, -23.5, 2.0, 11.4, 2.0, 0.22, monStoneCol, 0, -0.02, 0.15, -0.04, 0.90);
    pushColBox(monD, -47.7, 9.8, -20.5, 2.1, 1.5, 7.6, 0.22, monSandCol, 0, 0.02, 0.14, 0.0, 0.94);

    // Distant East frontier aqueduct arches & monolith obelisks (x = 36..48)
    pushColPrism(monD, 38.2, -1.5, 0.4, 2.2, 2.2, 1.18, 1.18, 16.4, 4, 0.4, 0.2, monStoneCol, 0, 0.92);
    pushColPrism(monD, 46.2, -1.5, -14.2, 2.0, 2.0, 1.05, 1.05, 17.6, 4, 0.18, 0.2, monStoneCol, 0, 0.92);
    pushColBox(monD, 39.5, 4.6, 16.0, 1.9, 12.2, 1.9, 0.22, monStoneCol, 0, 0.03, -0.35, 0.04, 0.90);
    pushColBox(monD, 44.5, 4.4, 20.0, 1.9, 11.6, 1.9, 0.22, monStoneCol, 0, -0.02, -0.35, -0.03, 0.90);
    pushColBox(monD, 42.0, 10.0, 18.0, 8.6, 1.45, 2.05, 0.22, monSandCol, 0, 0.0, -0.68, -0.03, 0.94);

    // Small Distant Construction Silhouettes: Frontier ridge outpost, broken dam house & mesa beacon towers
    pushColBox(monD, 35.5, 2.8, 19.5, 3.2, 2.2, 2.6, 0.35, [0.88, 0.72, 0.56], 0, 0, 0.42, 0, 0.90);
    pushColPrism(monD, 35.5, 3.8, 19.5, 2.3, 2.0, 0.2, 0.2, 1.6, 4, 0.42, 0.35, [0.76, 0.54, 0.44], 0, 0.94);
    pushColBox(monD, 38.2, 3.4, 18.0, 0.5, 3.8, 0.5, 0.4, monStoneCol, 0, 0, 0, 0, 0.92);
    pushColBox(monD, -28.5, 9.2, -33.5, 4.2, 3.4, 2.8, 0.28, monStoneCol, 0, 0, 0.28, 0, 0.92);
    pushColBox(monD, -28.5, 11.2, -33.5, 4.8, 0.8, 3.2, 0.28, monSandCol, 0, 0, 0.28, -0.06, 0.95);
    pushColPrism(monD, -44.5, 8.5, 32.5, 1.6, 1.6, 1.0, 1.0, 5.4, 6, 0.2, 0.24, monStoneCol, 0, 0.94);

    // Far NE / NW / SW / SE ancient Filgaian spires (38-54m)
    [
      [24.5, -39.0, 2.1, 16.5, 0.2],
      [-34.5, -41.0, 2.2, 16.0, 0.5],
      [-51.5, 6.0, 2.1, 14.5, 0.3],
      [-36.5, 40.0, 2.2, 15.5, 0.1],
      [24.5, 39.5, 2.3, 16.5, 0.4]
    ].forEach(([ox, oz, r, h, rot]) => {
      pushColPrism(monD, ox, -2.0, oz, r, r, r * 0.42, r * 0.42, h, 4, rot, 0.2, monStoneCol, 0, 0.90);
    });
    const horizonMonuments = mkColMesh(monD);

    // 2b. Canyon 1.0 Mid-Ground World Depth (28-58m): Gorge bends, Natural Canyon Arches, Frontier Windmills & Hoodoos
    const midD = mkColAcc();
    const midBaseCol = [0.92, 0.78, 0.68];
    const midTopCol  = [1.08, 0.92, 0.79];
    const buildNaturalArch = (ax, ay, az, spanW, height, yaw) => {
      const ca = Math.cos(yaw), sa = Math.sin(yaw);
      const pt = (lx, ly) => [ax + lx * ca, ay + ly, az + lx * sa];
      // Eroded sandstone buttress legs anchored solidly under the arch shoulders
      pushColPrism(midD, ...pt(-spanW * 0.42, -2.5), 2.9, 2.5, 2.0, 1.8, height * 0.74, 6, yaw + 0.15, 0.20, midBaseCol, 0, 0.88);
      pushColPrism(midD, ...pt( spanW * 0.42, -2.5), 3.1, 2.6, 2.1, 1.9, height * 0.76, 6, yaw - 0.18, 0.20, midBaseCol, 0, 0.88);
      // Curved interlocked sandstone arch ribs meeting cleanly at the keystone
      const lP = pt(-spanW * 0.22, -2.5 + height * 0.74);
      const rP = pt( spanW * 0.22, -2.5 + height * 0.75);
      const kP = pt( 0.0,          -2.5 + height * 0.82);
      pushColBox(midD, lP[0], lP[1], lP[2], spanW * 0.42, 2.0, 2.7, 0.22, midTopCol, 0, 0.0, -yaw,  0.26, 0.94);
      pushColBox(midD, rP[0], rP[1], rP[2], spanW * 0.42, 2.0, 2.7, 0.22, midTopCol, 0, 0.0, -yaw, -0.26, 0.94);
      pushColBox(midD, kP[0], kP[1], kP[2], spanW * 0.34, 2.2, 2.8, 0.22, [1.10, 0.95, 0.82], 0, 0.0, -yaw, 0.03, 0.96);
    };
    // 3 Eroded Natural Canyon Arches spanning valleys around the compass
    buildNaturalArch(-46.5, 0.0, -26.5, 13.5, 12.2, 0.68);  // NW Natural Valley Arch
    buildNaturalArch(-41.5, 0.0,  29.5, 14.2, 11.8, -0.52); // SW Natural Sandstone Bridge
    buildNaturalArch( 34.5, 0.0,  27.5, 12.8, 11.6, 0.48);  // SE Canyon Arch

    // North Gorge stepped cliffs & ruined upper viaduct behind Map 2.0 Waterfall (z = -36..-54)
    [
      [-20.5, -2.5, -38.0, 4.6, 4.0, 3.1, 2.7, 13.8, 6, 0.2],
      [ 10.5, -2.5, -39.5, 4.8, 4.1, 3.2, 2.8, 14.2, 6, -0.3],
      [-17.2, -2.5, -46.0, 5.4, 4.4, 3.8, 3.0, 16.5, 6, 0.15],
      [  7.8, -2.5, -47.5, 5.6, 4.6, 3.9, 3.1, 17.0, 6, -0.22],
      [ -5.2, -2.5, -53.5, 9.8, 4.8, 6.8, 3.2, 18.2, 6, 0.12]
    ].forEach(([x, y, z, rx0, rz0, rx1, rz1, h, sides, rot]) => {
      pushColPrism(midD, x, y, z, rx0, rz0, rx1, rz1, h, sides, rot, 0.22, midBaseCol, 0, 0.90);
    });
    // Broken North viaduct crossing upper gorge (z = -40)
    [-15.5, -7.5, 0.5, 8.5].forEach(vx => {
      pushColBox(midD, vx, 3.6, -40.0, 1.35, 11.4, 1.45, 0.25, monStoneCol, 0, 0, 0, 0, 0.90);
    });
    pushColBox(midD, -11.5, 9.2, -40.0, 9.2, 1.25, 1.8, 0.25, monSandCol, 0, 0.0, 0.02, 0.04, 0.94);
    pushColBox(midD,   4.5, 8.9, -40.0, 8.8, 1.25, 1.8, 0.25, monSandCol, 0, 0.0, -0.02, -0.06, 0.94);

    // East frontier plateau, trail continuation & 2 Frontier Windmill Towers (x = 28..45)
    pushColBox(midD, 35.5, -1.2, 0.5, 16.5, 1.8, 14.0, 0.22, midBaseCol, 0, 0, 0, 0, 0.88);
    pushColBox(midD, 34.5, 1.2, 19.5, 8.4, 2.8, 7.6, 0.22, midBaseCol, 0, 0, 0.22, 0, 0.90);
    pushColPrism(midD, 34.5, -0.4, -9.5, 3.4, 3.2, 2.5, 2.4, 2.4, 6, 0.2, 0.22, midBaseCol, 0, 0.90);
    pushColPrism(midD, 34.5,  2.0, -9.5, 1.25, 1.25, 0.88, 0.88, 4.6, 8, 0.1, 0.24, midTopCol, 0, 0.95);
    pushColBox(midD, 33.4, 6.2, -9.5, 1.2, 0.24, 0.24, 0.3, [0.75, 0.65, 0.55]);
    pushColPrism(midD, 40.5, -0.4, 10.5, 3.8, 3.6, 2.7, 2.6, 3.0, 6, -0.3, 0.22, midBaseCol, 0, 0.90);
    pushColPrism(midD, 40.5,  2.6, 10.5, 1.32, 1.32, 0.92, 0.92, 4.8, 8, 0.2, 0.24, midTopCol, 0, 0.95);
    pushColBox(midD, 39.4, 7.0, 10.5, 1.2, 0.24, 0.24, 0.3, [0.75, 0.65, 0.55]);

    // Winding South River Gorge & Overlapping Rocky Spurs disguising river exit around bend (z = 30..58)
    [
      [-11.5, -2.5, 31.5, 4.2, 3.6, 2.8, 2.5, 11.4, 6, 0.35],
      [  8.8, -2.5, 32.5, 4.2, 3.8, 2.9, 2.5, 11.8, 6, -0.25],
      [ -9.2, -2.5, 42.5, 5.2, 4.2, 3.5, 2.9, 13.8, 6, 0.18],
      [  4.8, -2.5, 45.5, 5.4, 4.4, 3.6, 3.0, 14.4, 6, -0.32],
      [ -2.2, -2.5, 54.5, 8.6, 4.6, 5.8, 3.2, 16.2, 6, 0.14]
    ].forEach(([x, y, z, rx0, rz0, rx1, rz1, h, sides, rot]) => {
      pushColPrism(midD, x, y, z, rx0, rz0, rx1, rz1, h, sides, rot, 0.22, midBaseCol, 0, 0.90);
    });

    // West desert terraces, hoodoo spires & ruined watchtower (x = -46..-58)
    [
      [-46.5, -2.5,  -4.0, 2.8, 2.6, 1.4, 1.3, 10.2, 6, 0.4],
      [-49.0, -2.5,  12.0, 3.2, 3.0, 1.6, 1.5, 11.4, 6, -0.2],
      [-54.5, -2.5, -12.0, 3.6, 3.4, 2.1, 2.0, 12.6, 6, 0.15],
      [-53.0, -2.5,  22.5, 3.4, 3.2, 1.8, 1.7, 11.8, 6, -0.38]
    ].forEach(([x, y, z, rx0, rz0, rx1, rz1, h, sides, rot]) => {
      pushColPrism(midD, x, y, z, rx0, rz0, rx1, rz1, h, sides, rot, 0.22, midBaseCol, 0, 0.90);
    });
    pushColPrism(midD, -51.0, -1.5, 4.0, 2.9, 2.9, 2.2, 2.2, 3.5, 6, 0.1, 0.24, midBaseCol, 0, 0.90);
    pushColBox(midD, -51.0, 5.8, 4.0, 2.4, 7.6, 2.4, 0.24, monStoneCol, 0, 0, 0, 0, 0.92);
    pushColBox(midD, -51.0, 10.0, 4.0, 3.1, 1.0, 3.1, 0.25, midTopCol, 0, 0.04, 0.2, -0.05, 0.95);
    const canyonHorizonMid = mkColMesh(midD);

    // 2c. Buried Ancient Filgaia Golem Silhouette on the Eastern Desert Ridge (36.5, 0.2, -16.5)
    const bgD = { pos:[], norm:[], uv:[], em:[] };
    pushRotatedBox(bgD, 36.5, 2.4, -16.5, 4.4, 5.2, 3.2, -0.18, -0.58, 0.22, 0.26);
    pushRotatedBox(bgD, 34.4, 3.8, -14.8, 2.4, 2.4, 2.6, -0.12, -0.58, 0.35, 0.26);
    pushRotatedBox(bgD, 38.8, 2.9, -18.2, 2.4, 2.4, 2.6, -0.22, -0.58, 0.12, 0.26);
    pushRotatedBox(bgD, 36.2, 5.7, -16.3, 2.0, 2.1, 2.0, -0.15, -0.52, 0.18, 0.28);
    pushRotatedBox(bgD, 35.4, 7.1, -15.3, 0.42, 1.9, 0.42, -0.15, -0.52, 0.32, 0.28);
    pushRotatedBox(bgD, 37.2, 6.8, -17.3, 0.42, 1.9, 0.42, -0.15, -0.52, 0.04, 0.28);
    pushRotatedBox(bgD, 32.8, 2.6, -13.2, 1.5, 4.6, 1.5, 0.35, -0.45, 0.42, 0.26);
    pushRotatedBox(bgD, 31.6, 5.1, -12.3, 1.9, 1.8, 1.9, 0.28, -0.45, 0.35, 0.28);
    const canyonBuriedGolem = createMesh(bgD.pos, bgD.norm, bgD.uv, bgD.em);

    // 2d. Distant Leyline, Golem Core & Passage Horizon Night Glow Elements
    const hgD = { pos:[], norm:[], uv:[], em:[] };
    pushRotatedBox(hgD, 35.3, 5.7, -15.8, 0.22, 0.36, 1.35, -0.15, -0.52, 0.18, 1.0);
    pushRotatedBox(hgD, 35.3, 3.0, -15.9, 0.30, 1.15, 1.15, -0.18, -0.58, 0.22, 1.0);
    pushBox(hgD, -51.0, 10.68, 4.0, 0.52, 0.38, 0.52, 1.0);
    pushBox(hgD, 38.2, 11.6, 0.4, 1.75, 0.45, 1.75, 1.0);
    // Distant Map 2.0 (North Gorge) & Map 1.1 (South Gorge) beacon inlays
    pushBox(hgD, -5.9, 11.4, -34.5, 5.4, 0.34, 1.95, 1.0);
    pushBox(hgD, -2.0, 10.8,  38.0, 4.6, 0.30, 2.18, 1.0);
    pushBox(hgD, 38.2,  5.5,  18.0, 0.56, 0.56, 0.56, 1.0);
    const canyonHorizonGlow = createMesh(hgD.pos, hgD.norm, hgD.uv, hgD.em);

    // 2e. Canyon 1.0 Far Mountain Chains & Skyward Silhouettes (82-120m broad overlapping canyon ranges & mesas)
    const farD = mkColAcc();
    const farSteps = 44;
    for (let i = 0; i < farSteps; i++) {
      const ang = (i / farSteps) * Math.PI * 2 + (hHash(i * 1.3) - 0.5) * 0.08;
      const eastValley = Math.exp(-Math.pow(Math.sin(ang * 0.5), 2) * 5.0);
      const northPass  = Math.exp(-Math.pow(ang + Math.PI * 0.5, 2) * 6.5);
      const southPass  = Math.exp(-Math.pow(ang - Math.PI * 0.5, 2) * 5.5);
      const valleyDip  = Math.max(eastValley * 0.30, northPass * 0.26, southPass * 0.28);

      const sectorWave = Math.sin(ang * 3.0 - 0.7) * 0.5 + Math.cos(ang * 5.0 + 0.6) * 0.5;
      const dist = 84.0 + hHash(i * 3.7) * 28.0 + valleyDip * 6.0;
      const fx = Math.cos(ang) * dist;
      const fz = Math.sin(ang) * dist;
      const rx = 10.5 + hHash(i * 5.1) * 5.8;
      const rz = 9.5 + hHash(i * 7.3) * 5.0;
      const westBoost = fx < -30 ? 2.2 : 0.0;
      const peakMod = (0.84 + 0.44 * hHash(i * 11.9) + Math.max(0, sectorWave) * 0.34) * (1.0 - valleyDip);
      const fh = Math.max(12.2, (15.4 + westBoost) * peakMod);
      const baseC = [0.84 + hHash(i * 2.1) * 0.10, 0.78 + hHash(i * 2.9) * 0.08, 0.82 + hHash(i * 3.3) * 0.10];
      const crestC = [0.98 + hHash(i * 4.1) * 0.08, 0.91 + hHash(i * 4.7) * 0.08, 0.95 + hHash(i * 5.3) * 0.08];

      // Broad foothill massif bridging neighboring peaks into continuous mountain ranges
      pushColPrism(farD, fx, -10.5, fz, rx * 1.28, rz * 1.28, rx * 0.76, rz * 0.76, fh * 0.56 + 8.5, 6, ang * 0.7 + hHash(i), 0.14, baseC, 0, 0.86);
      if (valleyDip > 0.22) {
        // Gentle terraced canyon saddle keeping sky & clouds open above horizon
        pushColPrism(farD, fx + rx * 0.12, -2.0 + fh * 0.54, fz - rz * 0.10, rx * 0.68, rz * 0.62, rx * 0.44, rz * 0.40, fh * 0.34, 5, ang + 0.5, 0.14, crestC, 0, 0.95);
      } else if (hHash(i * 9.1) > 0.42) {
        // Broad stepped Filgaian sandstone mesa & shoulder terrace
        pushColPrism(farD, fx + rx * 0.12, -2.0 + fh * 0.54, fz - rz * 0.08, rx * 0.68, rz * 0.62, rx * 0.48, rz * 0.44, fh * 0.36, 5, ang + 0.4, 0.14, crestC, 0, 0.96);
        pushColPrism(farD, fx - rx * 0.24, -2.0 + fh * 0.46, fz + rz * 0.14, rx * 0.48, rz * 0.44, rx * 0.30, rz * 0.28, fh * 0.28, 5, ang - 0.3, 0.14, baseC, 0, 0.92);
      } else {
        // Broad asymmetrical mountain ridge summit (non-spiky crest)
        pushColPrism(farD, fx - rx * 0.08, -2.0 + fh * 0.52, fz + rz * 0.08, rx * 0.66, rz * 0.60, rx * 0.34, rz * 0.32, fh * 0.42, 6, ang - 0.5, 0.14, crestC, 0, 0.98);
      }
    }
    // Colossal broken Skyward Ring Arch far NW (-68, -62) & shattered monolith spire far SE (68, 56)
    pushColBox(farD, -72.0, 9.5, -58.0, 3.6, 25.0, 3.6, 0.14, [0.88, 0.86, 0.92], 0, 0.08, 0.4, 0.24, 0.92);
    pushColBox(farD, -59.5, 8.8, -67.5, 3.4, 23.0, 3.4, 0.14, [0.88, 0.86, 0.92], 0, -0.06, 0.4, -0.14, 0.92);
    pushColBox(farD, -65.8, 21.2, -62.8, 18.2, 3.0, 3.6, 0.14, [0.96, 0.92, 0.96], 0, 0.04, -0.6, 0.08, 0.96);
    pushColPrism(farD, 68.0, -5.0, 56.0, 4.0, 4.0, 1.3, 1.3, 28.0, 5, 0.3, 0.14, [0.92, 0.88, 0.94], 0, 0.95);
    const canyonHorizonFar = mkColMesh(farD);

    // 2f. Distant Secondary Waterfalls on Northern Gorge Cliffs (Map 2.0 landmark depth)
    const dwfD = { pos:[], norm:[], uv:[], em:[] };
    [
      [-17.5, 6.2, -40.2, 2.2, 13.5, 0.22],
      [  7.5, 6.4, -41.6, 2.5, 14.2, -0.25],
      [ -5.2, 8.2, -49.8, 3.4, 16.5, 0.04]
    ].forEach(([wx, wy, wz, wW, wH, ry]) => {
      const hw = wW * 0.5, hh = wH * 0.5;
      const c = Math.cos(ry), s = Math.sin(ry);
      const p = (lx, ly) => [wx + lx * c, wy + ly, wz - lx * s];
      const nx = s, nz = c;
      const v00 = p(-hw, -hh), v10 = p(hw, -hh), v11 = p(hw, hh), v01 = p(-hw, hh);
      dwfD.pos.push(...v00, ...v10, ...v11, ...v00, ...v11, ...v01);
      for (let k = 0; k < 6; k++) dwfD.norm.push(nx, 0.05, nz);
      dwfD.uv.push(0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0);
      for (let k = 0; k < 6; k++) dwfD.em.push(0.48);
    });
    const canyonDistWaterfalls = createMesh(dwfD.pos, dwfD.norm, dwfD.uv, dwfD.em);

    // 3. Wet Mossy Rocks around Waterfall (-5.2, -19.45) & Golem Sanctuary
    const mossD = { pos:[], norm:[], uv:[], em:[] };
    [
      [-6.85, -1.2, -19.55, 1.05, 2.6], [-3.55, -1.2, -19.45, 1.10, 2.8], [-7.85, -1.0, -19.15, 0.95, 2.1],
      [-6.45, -0.55, -18.95, 0.62, 0.95], [-4.05, -0.55, -18.85, 0.65, 1.05],
      [-9.35, -0.7, -17.85, 0.85, 1.35], [-5.10, -0.7, -17.65, 0.72, 1.10],
      // Flanking lower pool boulders & mid-ledge wet stones (keeps center boat lane clear)
      [-8.45, -0.65, -18.45, 1.05, 1.65], [-2.15, -0.65, -18.55, 1.08, 1.72],
      [-8.25, 1.85, -19.75, 1.05, 2.15], [-2.12, 1.95, -19.75, 1.08, 2.20],
      // Upper river lip & gorge rim mossy boulders
      [-8.05, 6.75, -20.1, 0.92, 1.25], [-8.55, 6.85, -21.4, 1.15, 1.45],
      [-2.35, 6.75, -20.1, 0.95, 1.30], [-1.82, 6.85, -21.5, 1.12, 1.40],
      [-7.95, 6.88, -23.2, 0.85, 1.05], [-2.45, 6.88, -23.6, 0.88, 1.10]
    ].forEach(([rx, ry, rz, rad, h]) => {
      pushPrism(mossD, rx, ry, rz, rad, rad * 0.9, rad * 0.52, rad * 0.48, h, 5, rx * 0.8, 0.55);
    });
    const mossRocks = createMesh(mossD.pos, mossD.norm, mossD.uv, mossD.em);

    // 4. Abismo das Ruínas — Antiga Estação Hidráulica Ocidental & Escadaria Submersa
    const abyssD = mkColAcc();
    // Leaning weathered basalt-slate monolith at NW Abyss (-35.5, -3.9) grounded down to -5.8m
    pushColBox(abyssD, -35.5, -2.85, -3.9, 1.55, 5.48, 1.55, 0.48, [0.92, 0.96, 1.0]);
    pushColBox(abyssD, -35.5,  0.05, -3.9, 1.24, 0.56, 1.24, 0.52, [0.96, 0.98, 1.0]);
    pushColBox(canyonRuinSandstoneD, -35.5, 0.36, -3.9, 1.08, 0.16, 1.08, 0.62, [1.0, 0.92, 0.86]);
    pushColBox(abyssD, -35.4, 1.38, -3.85, 0.76, 2.38, 0.76, 0.54, [0.96, 0.98, 1.0], 0, 0.08, 0.25, -0.16);
    pushColBox(canyonRuinBronzeD, -35.34, 1.72, -3.82, 0.86, 0.14, 0.86, 0.85, [0.96, 1.0, 0.95], 0, 0.08, 0.25, -0.16);
    pushColBox(canyonRuinSandstoneD, -35.24, 2.48, -3.78, 0.88, 0.22, 0.88, 0.62, [1.0, 0.92, 0.86], 0, 0.08, 0.25, -0.16);

    // Leaning broken obelisk at SW Abyss (-35.5, 4.9) grounded down to -5.8m
    pushColBox(abyssD, -35.55, -2.82, 4.9, 1.48, 5.50, 1.48, 0.48, [0.92, 0.96, 1.0]);
    pushColBox(abyssD, -35.55,  0.06, 4.9, 1.16, 0.52, 1.16, 0.52, [0.96, 0.98, 1.0]);
    pushColBox(abyssD, -35.40,  1.10, 4.85, 0.64, 2.15, 0.64, 0.54, [0.96, 0.98, 1.0], 0, -0.09, -0.20, -0.15);
    pushColBox(canyonRuinRuneD, -35.06, 1.04, 4.85, 0.05, 0.62, 0.36, 1.0, [0.75, 1.0, 0.98], 0.55, -0.09, -0.20, -0.15);

    // Emergent hydraulic boundary column stub & fallen drum segment (-31.4, -4.1) grounded to -5.8m
    pushColBox(abyssD, -31.4, -3.05, -4.1, 1.24, 5.40, 1.24, 0.50, [0.92, 0.96, 1.0]);
    pushColBox(abyssD, -31.4, -0.10, -4.1, 0.88, 0.72, 0.88, 0.56, [0.96, 0.98, 1.0]);
    pushColBox(canyonRuinBronzeD, -31.4, 0.24, -4.1, 0.96, 0.14, 0.96, 0.85, [0.96, 1.0, 0.95]);
    pushColBox(abyssD, -32.25, -0.44, -3.80, 0.56, 1.18, 0.56, 0.55, [0.94, 0.98, 1.0], 0, 0.35, 0.50, 1.42);
    pushRuinTuft(-31.25, 0.28, -4.25, 0.82);

    // Monumental submerged hydraulic staircase descending from western cliff into Abismo das Ruínas
    [
      [-35.4,  0.14, 0.5, 1.05, 0.26, 3.25],
      [-34.7, -0.08, 0.5, 0.98, 0.24, 3.05],
      [-34.0, -0.30, 0.5, 0.92, 0.24, 2.85],
      [-33.3, -0.52, 0.5, 0.86, 0.24, 2.65],
      [-32.6, -0.74, 0.5, 0.80, 0.24, 2.45]
    ].forEach(([sx, sy, sz, sw, sh, sd]) => {
      pushColBox(abyssD, sx, sy, sz, sw, sh, sd, 0.60, [0.95, 0.98, 1.0]);
    });
    pushColBox(abyssD, -34.0, -3.15, 0.5, 3.60, 4.90, 2.75, 0.48, [0.88, 0.92, 0.96]);
    // Flanking stepped sandstone balustrade curbs & broken arch lintel above stairs
    pushColBox(canyonRuinSandstoneD, -34.2, -0.18, -1.10, 3.45, 0.34, 0.32, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, -0.26);
    pushColBox(canyonRuinSandstoneD, -34.2, -0.18,  2.10, 3.45, 0.34, 0.32, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, -0.26);
    pushColBox(abyssD, -35.35, 2.28, 0.5, 0.56, 0.52, 8.9, 0.45, [0.94, 0.96, 1.0], 0, 0.04, 0.05, -0.08);
    // Engraved ancient stone plaque beside the upper stair landing (-34.8, 0.52, -1.65)
    pushColBox(abyssD, -34.8, 0.52, -1.65, 0.26, 1.05, 0.84, 0.62, [0.96, 0.98, 1.0], 0, 0, 0.14, -0.10);
    pushColBox(canyonRuinRuneD, -34.65, 0.56, -1.65, 0.04, 0.58, 0.52, 1.0, [0.75, 1.0, 0.98], 0.52, 0, 0.14, -0.10);
    pushRuinTuft(-35.15, 0.26, -0.85, 0.9);
    pushRuinTuft(-35.15, 0.26,  1.85, 0.85);

    // Near-Layer Slope Structures (West rim cliff buttresses, NW retaining pier & South Gorge rim bastions)
    // West cliff terrace sluice overlook (-36.4, -10.5) & broken gate abutment (-36.3, 9.2)
    [
      [-36.5, -10.5, 3.1, 0.05],
      [-36.4,   9.2, 2.9, -0.04]
    ].forEach(([wx, wz, wh, tilt]) => {
      pushColBox(abyssD, wx, 0.9, wz, 1.55, 4.2, 1.85, 0.48, [0.92, 0.96, 1.0]);
      pushColBox(canyonRuinSandstoneD, wx + 0.12, 2.85, wz, 1.72, 0.26, 2.02, 0.62, [1.0, 0.92, 0.86]);
      pushColBox(abyssD, wx - 0.15, 2.85 + wh * 0.5, wz, 1.15, wh, 1.35, 0.52, [0.96, 0.98, 1.0], 0, 0, 0, tilt);
      pushColBox(canyonRuinBronzeD, wx + 0.68, 1.45, wz, 0.26, 3.1, 0.26, 0.85, [0.95, 1.0, 0.95]);
      pushColBox(canyonRuinRuneD, wx + 0.46, 2.85 + wh * 0.45, wz, 0.05, 0.65, 0.48, 1.0, [0.75, 1.0, 0.98], 0.52, 0, 0, tilt);
      pushRuinTuft(wx + 0.55, 2.98, wz + 0.55, 0.95);
    });
    // NW terrace retaining pier overlooking waterfall gorge (-14.2, -20.8)
    pushColBox(abyssD, -14.2, 2.4, -20.8, 2.35, 4.4, 1.65, 0.48, [0.94, 0.96, 1.0]);
    pushColBox(canyonRuinSandstoneD, -14.2, 4.65, -20.8, 2.55, 0.30, 1.85, 0.62, [1.0, 0.92, 0.86]);
    pushColBox(canyonRuinBronzeD, -14.2, 3.85, -19.92, 1.65, 0.20, 0.16, 0.85, [0.95, 1.0, 0.95]);
    // South Gorge flanking rim bastions pointing toward Map 1.1 South Portal (-4.2, 18.65)
    [[-10.2, 21.4, -0.18], [1.8, 21.6, 0.18]].forEach(([sx, sz, sYaw]) => {
      pushColBox(abyssD, sx, 2.2, sz, 2.2, 5.2, 1.8, 0.48, [0.94, 0.96, 1.0], 0, 0, sYaw, 0);
      pushColBox(canyonRuinSandstoneD, sx, 4.85, sz, 2.42, 0.28, 1.98, 0.62, [1.0, 0.92, 0.86], 0, 0, sYaw, 0);
      pushColBox(abyssD, sx, 5.45, sz, 1.25, 1.1, 1.15, 0.54, [0.96, 0.98, 1.0], 0, 0, sYaw, 0);
      pushColBox(canyonRuinRuneD, sx, 4.05, sz - 0.92, 0.44, 0.52, 0.05, 1.0, [0.75, 1.0, 0.98], 0.52, 0, sYaw, 0);
    });

    applyRuinWaterWeathering(abyssD);
    const abyssRuins = mkColMesh(abyssD);

    // Luminous Ether Crystals scattered along Ruins Abyss & Golem Sanctuary
    const crysD = { pos:[], norm:[], uv:[], em:[] };
    [
      [-34.2, 0.04, -3.4, 0.22, 0.85, 0.14], [-34.0, 0.04, -3.15, 0.14, 0.55, -0.22],
      [-34.8, 0.04,  3.8, 0.24, 0.92, -0.16], [-34.5, 0.04,  3.55, 0.15, 0.58,  0.20],
      [-31.8, -0.10, 1.8, 0.20, 0.72, 0.12],
      [-19.8, 0.15, -16.4, 0.22, 0.80, -0.15], [-16.5, 0.15, -17.0, 0.20, 0.74, 0.18]
    ].forEach(([cx, cy, cz, rad, h, tilt]) => {
      pushPrism(crysD, cx, cy, cz, rad, rad * 0.9, 0.03, 0.03, h, 5, cx + cz + tilt, 0.8, 1.0);
    });
    const etherCrystals = createMesh(crysD.pos, crysD.norm, crysD.uv, crysD.em);

    // 5. Shore foam corner ribbons removed (replaced by natural water depth gradient & subtle shader contact)
    const sFoamD = { pos:[], norm:[], uv:[], em:[] };
    const shoreFoam = createMesh(sFoamD.pos, sFoamD.norm, sFoamD.uv, sFoamD.em);

    // 6. Inclined Soft Sunbeam Light Shafts near Waterfall
    const shaftD = { pos:[], norm:[], uv:[], em:[] };
    const addShaft = (tx, ty, tz, bx, by, bz, w) => {
      const hw = w * 0.5;
      pushTri(shaftD, [bx - hw, by, bz], [bx + hw, by, bz], [tx + hw, ty, tz], [0, 1], [1, 1], [1, 0], 1.0);
      pushTri(shaftD, [bx - hw, by, bz], [tx + hw, ty, tz], [tx - hw, ty, tz], [0, 1], [1, 0], [0, 0], 1.0);
    };
    addShaft(-6.9, 5.4, -18.6, -5.1, 0.2, -17.8, 1.35);
    addShaft(-5.6, 5.6, -19.0, -3.7, 0.2, -18.0, 1.15);
    addShaft(-8.0, 5.0, -18.1, -6.4, 0.2, -17.0, 1.05);
    const lightShaft = createMesh(shaftD.pos, shaftD.norm, shaftD.uv, shaftD.em);

    // 7. Etapa B: Physical Bestiary Gallery Pavilion (local space around 0,0,0 facing +Z, placed at TROPHY_POS with M.ry)
    const trPostD = mkColAcc();
    const trBoardD = { pos:[], norm:[], uv:[], em:[] };
    const trTrimD = { pos:[], norm:[], uv:[], em:[] };
    const trShingleD = mkColAcc();
    const trFramesWoodD = mkColAcc();
    const trFramesBrassD = { pos:[], norm:[], uv:[], em:[] };
    // Heavy chamfered oak main posts, sill rail & header cross-beam (matching House & Windmill timber)
    pushColBox(trPostD, -1.10, 0.78, 0.0, 0.14, 1.56, 0.14, 0.7, [0.92, 0.82, 0.70]);
    pushColBox(trPostD,  1.10, 0.78, 0.0, 0.14, 1.56, 0.14, 0.7, [0.92, 0.82, 0.70]);
    pushColBox(trPostD,  0.00, 0.20, 0.02, 2.26, 0.12, 0.18, 0.7, [0.88, 0.78, 0.66]);
    pushColBox(trPostD,  0.00, 1.48, 0.02, 2.40, 0.13, 0.22, 0.7, [0.96, 0.86, 0.74]);
    // Frontier timber shelter overhang, knee braces & pitched shingled roof slopes
    pushColBox(trPostD, -1.10, 1.60, 0.08, 0.12, 0.08, 0.92, 0.68, [0.94, 0.84, 0.72]);
    pushColBox(trPostD,  1.10, 1.60, 0.08, 0.12, 0.08, 0.92, 0.68, [0.94, 0.84, 0.72]);
    pushColBox(trPostD, -1.10, 1.32, 0.24, 0.08, 0.07, 0.40, 0.64, [0.88, 0.78, 0.66], 0, -0.64, 0, 0);
    pushColBox(trPostD,  1.10, 1.32, 0.24, 0.08, 0.07, 0.40, 0.64, [0.88, 0.78, 0.66], 0, -0.64, 0, 0);
    pushColBox(trPostD,  0.00, 1.75, 0.05, 2.52, 0.08, 0.12, 0.74, [0.96, 0.86, 0.74]);
    pushColBox(trShingleD, 0.00, 1.68, 0.27, 2.54, 0.08, 0.48, 1.0, [0.96, 0.94, 0.92], 0, -0.28, 0, 0);
    pushColBox(trShingleD, 0.00, 1.68, -0.17, 2.54, 0.08, 0.46, 1.0, [0.90, 0.88, 0.86], 0, 0.28, 0, 0);
    // Gallery oak backing board & Filgaia Guild brass crest & lantern bracket (world ~5.14, 2.57, 5.20)
    pushBox(trBoardD, 0.00, 0.86, 0.02, 2.08, 1.12, 0.08, 0.8);
    pushBox(trTrimD,  0.00, 1.41, 0.06, 0.74, 0.11, 0.12, 1.0);
    pushBox(trTrimD, -1.10, 0.12, 0.0, 0.20, 0.10, 0.20, 0.9);
    pushBox(trTrimD,  1.10, 0.12, 0.0, 0.20, 0.10, 0.20, 0.9);
    pushBox(trTrimD,  0.00, 1.56, 0.23, 0.05, 0.05, 0.38, 0.92);
    pushBox(trTrimD,  0.00, 1.48, 0.41, 0.03, 0.14, 0.03, 0.94);
    pushBox(trTrimD,  0.00, 1.44, 0.41, 0.15, 0.03, 0.15, 1.0);
    pushBox(trTrimD,  0.00, 1.28, 0.41, 0.13, 0.025, 0.13, 1.0);
    // 6 Individual Sculpted Wood & Brass Specimen Display Frames (3x2 grid)
    [[-0.64, 1.08], [0.00, 1.08], [0.64, 1.08], [-0.64, 0.62], [0.00, 0.62], [0.64, 0.62]].forEach(([fx, fy]) => {
      pushColBox(trFramesWoodD, fx, fy + 0.19, 0.075, 0.54, 0.045, 0.05, 0.8, [1.02, 0.92, 0.78]);
      pushColBox(trFramesWoodD, fx, fy - 0.19, 0.075, 0.54, 0.045, 0.05, 0.8, [0.96, 0.86, 0.72]);
      pushColBox(trFramesWoodD, fx - 0.25, fy, 0.075, 0.045, 0.42, 0.05, 0.8, [0.98, 0.88, 0.74]);
      pushColBox(trFramesWoodD, fx + 0.25, fy, 0.075, 0.045, 0.42, 0.05, 0.8, [0.98, 0.88, 0.74]);
      // Brass corner brackets & engraved nameplate plaque below each frame
      [[-0.24, 0.18], [0.24, 0.18], [-0.24, -0.18], [0.24, -0.18]].forEach(([cx, cy]) => {
        pushBox(trFramesBrassD, fx + cx, fy + cy, 0.095, 0.06, 0.06, 0.03, 0.9);
      });
      pushBox(trFramesBrassD, fx, fy - 0.19, 0.10, 0.24, 0.04, 0.025, 0.9);
    });
    const trophyPosts = mkColMesh(trPostD);
    const trophyBoard = createMesh(trBoardD.pos, trBoardD.norm, trBoardD.uv, trBoardD.em);
    const trophyTrim = createMesh(trTrimD.pos, trTrimD.norm, trTrimD.uv, trTrimD.em);
    const trophyRoofShingles = mkColMesh(trShingleD);
    const trophyFramesWood = mkColMesh(trFramesWoodD);
    const trophyFramesBrass = createMesh(trFramesBrassD.pos, trFramesBrassD.norm, trFramesBrassD.uv, trFramesBrassD.em);

    // 8. Etapa B: Ark Camp Visual Evolution Props (3x camp layout at y = 1.31)
    const barrelD = { pos:[], norm:[], uv:[], em:[] };
    const barrelTrimD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(barrelD, 11.40, 1.31, -2.55, 0.30, 0.30, 0.28, 0.28, 0.64, 8, 0.2, 0.8);
    pushBox(barrelTrimD, 11.40, 1.44, -2.55, 0.58, 0.07, 0.58, 1.0);
    pushBox(barrelTrimD, 11.40, 1.78, -2.55, 0.56, 0.07, 0.56, 1.0);
    const campBarrel = createMesh(barrelD.pos, barrelD.norm, barrelD.uv, barrelD.em, null, buildBaseAo(barrelD, 1.31, 0.30, 0.68));
    const campBarrelTrim = createMesh(barrelTrimD.pos, barrelTrimD.norm, barrelTrimD.uv, barrelTrimD.em);

    const barrel2D = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(barrel2D, 12.00, 1.31, -2.30, 0.25, 0.25, 0.23, 0.23, 0.54, 8, 0.5, 0.8);
    pushBox(barrel2D, 12.00, 1.88, -2.30, 0.14, 0.10, 0.14, 1.0, 0.6);
    const campBarrel2 = createMesh(barrel2D.pos, barrel2D.norm, barrel2D.uv, barrel2D.em, null, buildBaseAo(barrel2D, 1.31, 0.28, 0.68));

    // Ark Steam Boiler & Workbench behind Ark (11.80, 1.31, -3.55)
    const boilerD = { pos:[], norm:[], uv:[], em:[] };
    const boilerGlowD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(boilerD, 11.80, 1.66, -3.55, 0.68, 0.70, 0.52, 0.8);
    pushPrism(boilerD, 11.80, 2.01, -3.55, 0.20, 0.20, 0.14, 0.14, 0.58, 6, 0.2, 0.8);
    pushBox(boilerD, 11.80, 2.61, -3.55, 0.26, 0.08, 0.26, 0.8);
    pushBox(boilerGlowD, 11.80, 1.78, -3.27, 0.22, 0.22, 0.08, 1.0, 1.0);
    pushBox(boilerGlowD, 11.80, 2.68, -3.55, 0.16, 0.16, 0.16, 1.0, 1.0);
    const arkBoiler = createMesh(boilerD.pos, boilerD.norm, boilerD.uv, boilerD.em, null, buildBaseAo(boilerD, 1.31, 0.34, 0.66));
    const arkBoilerGlow = createMesh(boilerGlowD.pos, boilerGlowD.norm, boilerGlowD.uv, boilerGlowD.em);

    // Thermal Merchant Chest beside crate (11.85, 1.31, -1.50)
    const chestD = { pos:[], norm:[], uv:[], em:[] };
    const chestTrimD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(chestD, 11.85, 1.53, -1.50, 0.58, 0.44, 0.44, 0.8);
    pushBox(chestTrimD, 11.85, 1.55, -1.50, 0.62, 0.10, 0.48, 1.0);
    pushBox(chestTrimD, 11.56, 1.55, -1.50, 0.06, 0.14, 0.12, 1.0);
    const merchantChest = createMesh(chestD.pos, chestD.norm, chestD.uv, chestD.em, null, buildBaseAo(chestD, 1.31, 0.28, 0.68));
    const merchantChestTrim = createMesh(chestTrimD.pos, chestTrimD.norm, chestTrimD.uv, chestTrimD.em);

    // Ark Runic Lamp Post (8.70, 1.31, -6.85), orb at (8.70, 2.60, -6.58)
    const arkLampD = { pos:[], norm:[], uv:[], em:[] };
    const arkLampOrbD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(arkLampD, 8.70, 2.06, -6.85, 0.11, 1.50, 0.11, 0.7);
    pushBox(arkLampD, 8.70, 2.78, -6.70, 0.10, 0.08, 0.34, 0.7);
    pushBox(arkLampOrbD, 8.70, 2.60, -6.58, 0.20, 0.24, 0.20, 1.0, 1.0);
    const arkLanternPost = createMesh(arkLampD.pos, arkLampD.norm, arkLampD.uv, arkLampD.em, null, buildBaseAo(arkLampD, 1.31, 0.34, 0.66));
    const arkLanternOrb = createMesh(arkLampOrbD.pos, arkLampOrbD.norm, arkLampOrbD.uv, arkLampOrbD.em);

    // ARMS Guild Flagpole beside Trophy Rack (5.55, 1.31, 3.85)
    const guildPoleD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(guildPoleD, 5.55, 2.36, 3.85, 0.08, 2.10, 0.08, 0.7);
    pushBox(guildPoleD, 5.55, 3.43, 3.85, 0.14, 0.14, 0.14, 1.0);
    const guildPole = createMesh(guildPoleD.pos, guildPoleD.norm, guildPoleD.uv, guildPoleD.em);

    // 2.6 Detailed Western Filgaia Windmill at (8.90, 1.31, 7.60); blade hub mounted by game.js at (8.14, 4.55, 7.60)
    const wmX = 8.90, wmY = 1.31, wmZ = 7.60;
    const wmStoneD = { pos:[], norm:[], uv:[], em:[] };
    const wmTowerD = { pos:[], norm:[], uv:[], em:[] };
    const wmMetalD = { pos:[], norm:[], uv:[], em:[] };

    // Stepped octagonal sandstone base plinth, battered masonry drum & carved threshold steps facing -Z
    pushPrism(wmStoneD, wmX, wmY, wmZ, 1.34, 1.34, 1.22, 1.22, 0.12, 8, Math.PI / 8, 0.52);
    pushBox(wmStoneD, wmX, wmY + 0.04, wmZ - 1.26, 1.06, 0.08, 0.34, 0.58);
    pushBox(wmStoneD, wmX, wmY + 0.11, wmZ - 1.04, 0.96, 0.12, 0.34, 0.58);
    pushPrism(wmStoneD, wmX, wmY + 0.10, wmZ, 1.12, 1.12, 0.94, 0.94, 0.50, 8, Math.PI / 8, 0.55);
    pushPrism(wmStoneD, wmX, wmY + 0.58, wmZ, 0.99, 0.99, 0.87, 0.87, 0.16, 8, Math.PI / 8, 0.65);
    [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]].forEach(([ox, oz]) => {
      pushBox(wmStoneD, wmX + ox, wmY + 0.30, wmZ + oz, 0.34, 0.60, 0.34, 0.6);
      pushBox(wmStoneD, wmX + ox, wmY + 0.62, wmZ + oz, 0.38, 0.07, 0.38, 0.68);
    });
    const windmillStone = createMesh(wmStoneD.pos, wmStoneD.norm, wmStoneD.uv, wmStoneD.em, null, buildBaseAo(wmStoneD, 1.31, 0.42, 0.60));

    // Heavy battered timber western frame: 4 corner posts + mortise tenon collars & lower knee-braces
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const px = wmX + sx * 0.57, pz = wmZ + sz * 0.57;
      pushRotatedBox(wmTowerD, px, wmY + 1.82, pz, 0.15, 2.56, 0.15, sz * 0.11, 0, -sx * 0.11, 0.65);
      // Lower mortise plinth collars seated on stone corners
      pushBox(wmTowerD, wmX + sx * 0.68, wmY + 0.74, wmZ + sz * 0.68, 0.24, 0.12, 0.24, 0.72);
      // Diagonal knee-braces supporting gearhouse deck corners
      pushRotatedBox(wmTowerD, wmX + sx * 0.42, wmY + 2.74, wmZ + sz * 0.42, 0.10, 0.46, 0.10, sz * 0.55, 0, -sx * 0.55, 0.72);
    });
    // Horizontal ring girts at 2 levels + doubled X-bracing with notched lap joints
    [1.45, 2.25].forEach((ly, li) => {
      const hw = li === 0 ? 0.57 : 0.47;
      pushBox(wmTowerD, wmX, wmY + ly, wmZ - hw, hw * 2.15, 0.11, 0.11, 0.7);
      pushBox(wmTowerD, wmX, wmY + ly, wmZ + hw, hw * 2.15, 0.11, 0.11, 0.7);
      pushBox(wmTowerD, wmX - hw, wmY + ly, wmZ, 0.11, 0.11, hw * 2.15, 0.7);
      pushBox(wmTowerD, wmX + hw, wmY + ly, wmZ, 0.11, 0.11, hw * 2.15, 0.7);
    });
    [-0.51, 0.51].forEach(sz => {
      pushRotatedBox(wmTowerD, wmX, wmY + 1.85, wmZ + sz, 1.34, 0.085, 0.075, 0, 0, 0.68, 0.75);
      pushRotatedBox(wmTowerD, wmX, wmY + 1.85, wmZ + sz, 1.34, 0.085, 0.075, 0, 0, -0.68, 0.75);
    });
    [-0.51, 0.51].forEach(sx => {
      pushRotatedBox(wmTowerD, wmX + sx, wmY + 1.85, wmZ, 0.075, 0.085, 1.34, 0.68, 0, 0, 0.75);
      pushRotatedBox(wmTowerD, wmX + sx, wmY + 1.85, wmZ, 0.075, 0.085, 1.34, -0.68, 0, 0, 0.75);
    });
    // Central shaft column, artisan exterior maintenance ladder (-Z/+X side) & recessed miller's plank doorway
    pushBox(wmTowerD, wmX, wmY + 1.85, wmZ, 0.25, 2.38, 0.25, 0.65);
    pushBox(wmTowerD, wmX, wmY + 1.08, wmZ - 0.62, 0.56, 0.88, 0.10, 0.52);
    pushBox(wmTowerD, wmX - 0.30, wmY + 1.10, wmZ - 0.64, 0.095, 0.94, 0.13, 0.74);
    pushBox(wmTowerD, wmX + 0.30, wmY + 1.10, wmZ - 0.64, 0.095, 0.94, 0.13, 0.74);
    pushBox(wmTowerD, wmX, wmY + 1.54, wmZ - 0.64, 0.72, 0.10, 0.14, 0.74);
    pushRotatedBox(wmTowerD, wmX, wmY + 1.62, wmZ - 0.74, 0.84, 0.075, 0.36, 0.30, 0, 0, 0.70);
    // Ladder rails & rungs on east side climbing from stone plinth to upper deck
    [-0.14, 0.14].forEach(lz => pushRotatedBox(wmTowerD, wmX + 0.56, wmY + 1.86, wmZ + lz, 0.055, 2.30, 0.055, 0, 0, 0.12, 0.72));
    for (let ry = 0.92; ry <= 2.72; ry += 0.30) {
      const rx = wmX + 0.66 - (ry - 0.92) * 0.11;
      pushBox(wmTowerD, rx, wmY + ry, wmZ, 0.045, 0.045, 0.30, 0.8);
    }
    // Upper gearhouse deck, perimeter safety railing, timber cabin, exposed rafters & tail vane rudder
    pushBox(wmTowerD, wmX, wmY + 2.98, wmZ, 1.18, 0.14, 1.18, 0.7);
    [[-0.54, -0.54], [0.54, -0.54], [-0.54, 0.54], [0.54, 0.54]].forEach(([rx, rz]) => {
      pushBox(wmTowerD, wmX + rx, wmY + 3.18, wmZ + rz, 0.06, 0.28, 0.06, 0.75);
    });
    pushBox(wmTowerD, wmX, wmY + 3.28, wmZ + 0.54, 1.12, 0.045, 0.05, 0.75);
    pushBox(wmTowerD, wmX, wmY + 3.28, wmZ - 0.54, 1.12, 0.045, 0.05, 0.75);
    pushBox(wmTowerD, wmX, wmY + 3.26, wmZ, 0.96, 0.58, 0.92, 0.6);
    pushRotatedBox(wmTowerD, wmX, wmY + 3.68, wmZ - 0.29, 1.24, 0.11, 0.70, 0.44, 0, 0, 0.7);
    pushRotatedBox(wmTowerD, wmX, wmY + 3.68, wmZ + 0.29, 1.24, 0.11, 0.70, -0.44, 0, 0, 0.7);
    // Tail vane rudder boom, brace strut & slatted western fin pointing +X
    pushBox(wmTowerD, wmX + 0.94, wmY + 3.24, wmZ, 1.10, 0.11, 0.11, 0.7);
    pushRotatedBox(wmTowerD, wmX + 0.82, wmY + 3.08, wmZ, 0.66, 0.07, 0.07, 0, 0, 0.50, 0.72);
    pushBox(wmTowerD, wmX + 1.50, wmY + 3.28, wmZ, 0.48, 0.72, 0.055, 0.8);
    const windmillTower = createMesh(wmTowerD.pos, wmTowerD.norm, wmTowerD.uv, wmTowerD.em);

    // Illuminated cabin windows on upper gearhouse (for Interior Mapping)
    const wmWinD = { pos: [], norm: [], uv: [], em: [] };
    pushBox(wmWinD, wmX, wmY + 3.28, wmZ + 0.472, 0.36, 0.30, 0.02, 1.0);
    pushBox(wmWinD, wmX, wmY + 3.28, wmZ - 0.472, 0.36, 0.30, 0.02, 1.0);
    pushBox(wmWinD, wmX + 0.492, wmY + 3.28, wmZ, 0.02, 0.30, 0.34, 1.0);
    const windmillWindow = createMesh(wmWinD.pos, wmWinD.norm, wmWinD.uv, wmWinD.em);

    // Central metallic axle, bolted bearing flanges, riveted gusset straps, door strap hinges & ridge finial
    pushRotatedBox(wmMetalD, wmX - 0.46, 4.55, wmZ, 0.74, 0.19, 0.19, 0.35, 0, 0, 0.92); // Heavy main drive shaft -> hub (8.14)
    pushBox(wmMetalD, wmX - 0.49, 4.55, wmZ, 0.15, 0.58, 0.58, 0.92); // Front cast-iron bearing collar
    pushBox(wmMetalD, wmX - 0.58, 4.55, wmZ, 0.06, 0.42, 0.42, 0.95); // Flanged journal seal ring
    pushBox(wmMetalD, wmX, 4.55, wmZ, 1.04, 0.12, 1.00, 0.9);        // Gearhouse brass trim band
    pushBox(wmMetalD, wmX, wmY + 3.00, wmZ, 1.22, 0.08, 1.22, 0.9);  // Deck iron rim
    pushBox(wmMetalD, wmX, wmY + 3.87, wmZ, 1.26, 0.09, 0.13, 0.92); // Roof ridge cap
    pushBox(wmMetalD, wmX - 0.52, wmY + 4.00, wmZ, 0.09, 0.24, 0.09, 0.95); // Finial mast
    pushBox(wmMetalD, wmX - 0.52, wmY + 4.14, wmZ, 0.26, 0.05, 0.04, 0.95); // Finial arrow bar
    // Corner riveted steel gusset brackets on both ring girt levels
    [1.45, 2.25].forEach((ly, li) => {
      const hw = li === 0 ? 0.57 : 0.47;
      [[-hw, -hw], [hw, -hw], [-hw, hw], [hw, hw]].forEach(([gx, gz]) => {
        pushBox(wmMetalD, wmX + gx, wmY + ly, wmZ + gz, 0.18, 0.16, 0.18, 0.94);
        pushBox(wmMetalD, wmX + gx * 1.08, wmY + ly + 0.04, wmZ + gz * 1.08, 0.06, 0.05, 0.06, 0.98);
      });
    });
    // Miller door wrought-iron strap hinges & ring handle
    pushBox(wmMetalD, wmX - 0.14, wmY + 1.30, wmZ - 0.675, 0.26, 0.05, 0.025, 0.94);
    pushBox(wmMetalD, wmX - 0.14, wmY + 0.86, wmZ - 0.675, 0.26, 0.05, 0.025, 0.94);
    pushBox(wmMetalD, wmX + 0.18, wmY + 1.05, wmZ - 0.68,  0.07, 0.07, 0.04,  0.96);
    pushBox(wmMetalD, wmX + 0.50, 4.55, wmZ, 0.14, 0.26, 0.26, 0.92); // Tail vane brass pivot housing
    pushBox(wmMetalD, wmX + 1.24, wmY + 3.24, wmZ, 0.10, 0.20, 0.16, 0.92);
    const windmillMetal = createMesh(wmMetalD.pos, wmMetalD.norm, wmMetalD.uv, wmMetalD.em);

    // Rotating 4-arm wooden blade rotor (local pivot (0,0,0); game.js places at (8.14, 4.55, 7.60) with ry(-PI/2)*rz(ang))
    const wmBladesD = mkColAcc();
    const wmBladesMetD = { pos:[], norm:[], uv:[], em:[] };
    const wmBladesRopeD = { pos:[], norm:[], uv:[], em:[] };
    const wmSailD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    // Sculpted thick octagonal wooden hub + cap
    pushColBox(wmBladesD, 0, 0, 0.02, 0.30, 0.30, 0.26, 0.78, [0.90, 0.82, 0.72], 0, 0, 0, Math.PI * 0.25, 0.92);
    pushColBox(wmBladesD, 0, 0, 0.16, 0.22, 0.22, 0.08, 0.82, [0.84, 0.75, 0.65], 0, 0, 0, 0, 0.95);
    // Metallic hub spider plate & 8 corner rivets
    pushBox(wmBladesMetD, 0, 0, 0.21, 0.24, 0.24, 0.04, 0.94);
    pushRotatedBox(wmBladesMetD, 0, 0, 0.21, 0.26, 0.26, 0.035, 0, 0, Math.PI * 0.25, 0.94);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const localPt = (lx, ly) => [lx * ca - ly * sa, lx * sa + ly * ca];
      // Two-stage tapered wooden radial spar with real bevel thickness (0.09m deep)
      const spIn = localPt(0.58, 0);
      pushColBox(wmBladesD, spIn[0], spIn[1], 0.035, 1.06, 0.135, 0.095, 0.75, [0.94, 0.86, 0.76], 0, 0, 0, ang, 0.96);
      const spOut = localPt(1.48, 0);
      pushColBox(wmBladesD, spOut[0], spOut[1], 0.035, 0.94, 0.105, 0.080, 0.75, [1.02, 0.94, 0.84], 0, 0, 0, ang, 0.98);
      // Inner diagonal root brace & outer parallel lattice rails
      const br = localPt(0.42, 0.14);
      pushColBox(wmBladesD, br[0], br[1], 0.025, 0.36, 0.06, 0.055, 0.8, [0.88, 0.80, 0.70], 0, 0, 0, ang + 0.62, 0.92);
      const rail = localPt(1.22, 0.35);
      pushColBox(wmBladesD, rail[0], rail[1], 0.030, 1.46, 0.062, 0.052, 0.8, [0.96, 0.88, 0.78], 0, 0, 0, ang, 0.95);
      const innerRail = localPt(1.22, 0.06);
      pushColBox(wmBladesD, innerRail[0], innerRail[1], 0.022, 1.38, 0.045, 0.040, 0.8, [0.92, 0.84, 0.74], 0, 0, 0, ang, 0.94);
      // 5 mortised cross rungs + bronze/iron riveted strap plates + rope lashing knots
      [0.52, 0.85, 1.18, 1.51, 1.84].forEach((r, ri) => {
        const rung = localPt(r, 0.19);
        pushColBox(wmBladesD, rung[0], rung[1], 0.028, 0.060, 0.36, 0.048, 0.8, [0.95, 0.87, 0.76], 0, 0, 0, ang, 0.95);
        // Riveted iron joint straps & raised rivet studs along main spar
        const strap = localPt(r, 0.0);
        pushRotatedBox(wmBladesMetD, strap[0], strap[1], 0.038, 0.085, 0.15, 0.105, 0, 0, ang, 0.95);
        const studA = localPt(r - 0.022, 0.032), studB = localPt(r + 0.022, -0.032);
        pushBox(wmBladesMetD, studA[0], studA[1], 0.092, 0.028, 0.028, 0.024, 0.98);
        pushBox(wmBladesMetD, studB[0], studB[1], 0.092, 0.028, 0.028, 0.024, 0.98);
        // Braided hemp rope lashings binding sail canvas to outer/inner lattice bars
        if (ri % 2 === 0 || ri === 4) {
          const rOut = localPt(r, 0.35);
          const rIn  = localPt(r, 0.05);
          pushRotatedBox(wmBladesRopeD, rOut[0], rOut[1], 0.026, 0.08, 0.075, 0.07, 0, 0, ang, 1.0);
          pushRotatedBox(wmBladesRopeD, rIn[0],  rIn[1],  0.024, 0.075, 0.07, 0.065, 0, 0, ang, 1.0);
        }
      });
      // Watercolor canvas sail cloth tied between rungs
      const sStart = wmSailD.pos.length / 3;
      const sail = localPt(1.19, 0.21);
      pushRotatedBox(wmSailD, sail[0], sail[1], 0.014, 1.34, 0.33, 0.024, 0, 0, ang, 0.9);
      fillWindSpan(wmSailD, sStart, (vx, vy) => Math.min(0.28, Math.hypot(vx, vy) * 0.14));
    }
    const windmillBlades = mkColMesh(wmBladesD);
    const windmillBladesMetal = createMesh(wmBladesMetD.pos, wmBladesMetD.norm, wmBladesMetD.uv, wmBladesMetD.em);
    const windmillBladesRope = createMesh(wmBladesRopeD.pos, wmBladesRopeD.norm, wmBladesRopeD.uv, wmBladesRopeD.em);
    const windmillSailCloth = createMesh(wmSailD.pos, wmSailD.norm, wmSailD.uv, wmSailD.em, wmSailD.wind);

    // Showcase Wooden Weighing Gantry (anchored at ground y=0, hook hangs at local x=0)
    const gantryWoodD = { pos:[], norm:[], uv:[], em:[] };
    const gantryMetalD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(gantryWoodD, -0.38, 0.06, 0, 0.44, 0.12, 0.40, 0.8);
    pushBox(gantryWoodD, -0.38, 1.22, 0, 0.14, 2.32, 0.14, 0.7);
    pushBox(gantryWoodD, -0.14, 2.34, 0, 0.68, 0.12, 0.14, 0.7);
    pushRotatedBox(gantryWoodD, -0.22, 2.08, 0, 0.42, 0.08, 0.09, 0, 0, 0.72, 0.8);
    pushBox(gantryMetalD, 0.0, 2.34, 0, 0.14, 0.16, 0.18, 1.0);
    pushBox(gantryMetalD, 0.0, 2.15, 0, 0.045, 0.28, 0.045, 1.0);
    pushBox(gantryMetalD, 0.0, 2.00, 0, 0.10, 0.06, 0.06, 1.0);
    pushBox(gantryMetalD, 0.04, 1.96, 0, 0.04, 0.08, 0.05, 1.0);
    const showcaseGantryWood = createMesh(gantryWoodD.pos, gantryWoodD.norm, gantryWoodD.uv, gantryWoodD.em);
    const showcaseGantryMetal = createMesh(gantryMetalD.pos, gantryMetalD.norm, gantryMetalD.uv, gantryMetalD.em);

    // ─── BIOME 2: SANTUÁRIO DO SINO AFOGADO ───
    const mkMeshAcc = () => ({ pos: [], norm: [], uv: [], em: [] });
    const sFloorD = mkMeshAcc();
    const sWaterD = mkMeshAcc();
    const sCliffsD = mkMeshAcc();
    const sRuinsD = mkMeshAcc();
    const sBellD = mkMeshAcc();
    const sRunesD = mkMeshAcc();
    const sCrystD = mkMeshAcc();
    const sDockD = mkMeshAcc();
    const sLanternD = mkMeshAcc();

    // 1. Bacia alagada extensa + leito submerso esculpido (-1.02m rasos até -5.25m Fossa do Sino)
    {
      const sfSeg = 32;
      const sfX0 = -31.5, sfX1 = 24.5, sfZ0 = -28.0, sfZ1 = 24.0;
      const sfVert = (ix, iz) => {
        const fx = ix / sfSeg, fz = iz / sfSeg;
        const x = sfX0 + fx * (sfX1 - sfX0);
        const z = sfZ0 + fz * (sfZ1 - sfZ0);
        const y = sampleSanctuaryLakebedY(x, z);
        const e = 0.45;
        const hx = sampleSanctuaryLakebedY(x + e, z) - sampleSanctuaryLakebedY(x - e, z);
        const hz = sampleSanctuaryLakebedY(x, z + e) - sampleSanctuaryLakebedY(x, z - e);
        let nx = -hx, ny = 2.0 * e, nz = -hz;
        const nl = Math.hypot(nx, ny, nz) || 1;
        return { x, y, z, nx: nx / nl, ny: ny / nl, nz: nz / nl, u: fx * 14.0, v: fz * 14.0 };
      };
      const pushSf = (v) => {
        sFloorD.pos.push(v.x, v.y, v.z);
        sFloorD.norm.push(v.nx, v.ny, v.nz);
        sFloorD.uv.push(v.u, v.v);
        sFloorD.em.push(0);
      };
      for (let ix = 0; ix < sfSeg; ix++) {
        for (let iz = 0; iz < sfSeg; iz++) {
          const v00 = sfVert(ix, iz), v10 = sfVert(ix + 1, iz), v11 = sfVert(ix + 1, iz + 1), v01 = sfVert(ix, iz + 1);
          pushSf(v00); pushSf(v01); pushSf(v11);
          pushSf(v00); pushSf(v11); pushSf(v10);
        }
      }
    }
    // Degraus e lajes antigas no fundo da água ancorados ao leito profundo
    pushBox(sFloorD, -9.5, sampleSanctuaryLakebedY(-9.5, -8.5) - 0.15, -8.5, 8.6, 1.2, 8.6, 0.35, 0.0);
    pushBox(sFloorD, -17.5, sampleSanctuaryLakebedY(-17.5, -2.5) - 0.15, -2.5, 4.2, 1.2, 23.0, 0.32, 0.0);
    pushBox(sFloorD, 5.5, sampleSanctuaryLakebedY(5.5, -11.5) - 0.15, -11.5, 11.0, 1.2, 4.8, 0.35, 0.0);
    pushPlane(sWaterD, -3.5, 0.0, -2.0, 54.0, 50.0, 16, 48, 48);

    // 2. Penhascos antigos com musgo cercando todo o horizonte da bacia (ancorados em -5.6m)
    const cliffSegs = [
      // Norte (atrás da torre & arco)
      [-23.5, -23.5, 9.5, 6.2, 4.2], [-14.0, -23.8, 10.5, 7.8, 4.4], [-3.5, -23.6, 11.0, 6.8, 4.0],
      [7.2, -23.7, 11.2, 8.2, 4.2], [17.0, -23.4, 9.6, 6.6, 4.4],
      // Oeste (atrás da colunata)
      [-26.8, -16.5, 5.2, 6.4, 12.0], [-27.2, -5.0, 5.8, 7.6, 11.5], [-26.9, 6.5, 5.4, 6.2, 11.8],
      [-26.2, 16.2, 6.4, 5.6, 9.6],
      // Sul
      [-17.2, 19.6, 12.0, 5.4, 5.2], [-5.2, 19.8, 12.6, 4.8, 5.0], [6.8, 19.6, 11.8, 5.2, 5.2],
      [16.8, 19.2, 10.4, 6.0, 5.6],
      // Leste (atrás do ancoradouro)
      [19.8, 11.2, 6.2, 5.8, 13.0], [20.2, -1.2, 5.6, 6.8, 12.2], [19.8, -13.0, 5.8, 7.4, 12.0],
      // Afloramentos rochosos próximos ao cais sudeste
      [15.6, 10.6, 3.8, 2.2, 5.2], [16.8, 5.8, 3.0, 3.1, 4.2], [16.4, 14.8, 3.2, 2.8, 4.0]
    ];
    cliffSegs.forEach(([cx, cz, sx, h, sz]) => {
      const fullH = h + 5.6;
      pushBox(sCliffsD, cx, -5.6 + fullH * 0.5, cz, sx, fullH, sz, 0.25, 0.0);
      pushBox(sCliffsD, cx + 0.35, -5.6 + fullH + 0.55, cz - 0.25, sx * 0.72, 1.15, sz * 0.72, 0.30, 0.0);
    });

    // Ilhota rochosa no Sudoeste (-13.8, 10.2) ancorada a -5.2m
    pushPrism(sCliffsD, -13.8, -5.20, 10.2, 3.1, 2.8, 2.4, 2.1, 5.90, 7, 0.3, 0.28, 0.0);
    pushBox(sCliffsD, -13.2, 0.85, 9.8, 1.9, 1.05, 1.7, 0.35, 0.0);
    pushBox(sRuinsD, -14.3, 0.95, 10.4, 0.78, 1.95, 0.78, 0.45, 0.0);
    pushBox(sRunesD, -14.3, 1.48, 10.4, 0.83, 0.22, 0.83, 1.0, 0.92);

    // 3. Torre do Sino Afogado (-9.5, -8.5) ancorada até -5.4m
    pushBox(sRuinsD, -9.5, -2.55, -8.5, 5.8, 5.80, 5.8, 0.32, 0.0);
    pushBox(sRuinsD, -9.5, 0.32, -8.5, 4.9, 0.44, 4.9, 0.36, 0.0);
    [[-11.55, -10.55], [-7.45, -10.55], [-11.55, -6.45], [-7.45, -6.45]].forEach(([px, pz]) => {
      pushBox(sRuinsD, px, 2.95, pz, 0.72, 5.10, 0.72, 0.38, 0.0);
      pushBox(sRuinsD, px, 0.68, pz, 0.96, 0.44, 0.96, 0.40, 0.0);
      pushBox(sRuinsD, px, 5.45, pz, 0.98, 0.36, 0.98, 0.40, 0.0);
      pushBox(sRunesD, px, 2.15, pz, 0.77, 0.26, 0.77, 1.0, 0.94);
    });
    // Friso superior e viga de sustentação do sino em y = 5.10
    pushBox(sRuinsD, -9.5, 5.75, -10.55, 5.1, 0.56, 0.82, 0.35, 0.0);
    pushBox(sRuinsD, -9.5, 5.75, -6.45, 5.1, 0.56, 0.82, 0.35, 0.0);
    pushBox(sRuinsD, -11.55, 5.75, -8.5, 0.82, 0.56, 3.6, 0.35, 0.0);
    pushBox(sRuinsD, -7.45, 5.75, -8.5, 0.82, 0.56, 3.6, 0.35, 0.0);
    pushBox(sRuinsD, -9.5, 6.22, -8.5, 4.3, 0.42, 4.3, 0.34, 0.0);
    pushBox(sRuinsD, -9.5, 5.20, -8.5, 4.4, 0.34, 0.52, 0.42, 0.0);

    // Sino de bronze monumental em coordenadas locais do pivô (origem = (0,0,0) -> montado em (-9.5, 5.10, -8.5))
    pushBox(sBellD, 0, -0.10, 0, 0.58, 0.36, 0.38, 0.5, 0.06, false);
    pushPrism(sBellD, 0, -0.78, 0, 0.54, 0.54, 0.36, 0.36, 0.62, 10, 0, 0.45, 0.05);
    pushPrism(sBellD, 0, -1.58, 0, 0.78, 0.78, 0.54, 0.54, 0.82, 10, 0, 0.45, 0.08);
    pushPrism(sBellD, 0, -1.86, 0, 0.94, 0.94, 0.78, 0.78, 0.30, 10, 0, 0.45, 0.14);
    pushBox(sBellD, 0, -2.02, 0, 0.22, 0.36, 0.22, 0.5, 0.22, false);

    // 4. Grande Arco de Pedra Navegável no Nordeste (vão livre entre x = 2.7 e x = 8.3 em z = -11.5)
    [1.6, 9.4].forEach(ax => {
      pushBox(sRuinsD, ax, 1.45, -11.5, 2.15, 6.60, 2.35, 0.34, 0.0);
      pushBox(sRuinsD, ax, -0.45, -11.5, 2.75, 2.80, 2.85, 0.36, 0.0);
      pushBox(sRuinsD, ax, 2.45, -11.5, 2.22, 0.28, 2.42, 1.0, 0.90);
    });
    pushBox(sRuinsD, 5.5, 4.95, -11.5, 9.8, 1.05, 2.25, 0.34, 0.0);
    pushBox(sRuinsD, 5.5, 5.75, -11.5, 4.2, 0.68, 2.45, 0.38, 0.0);
    pushBox(sRunesD, 5.5, 5.10, -11.5, 3.2, 0.22, 2.32, 1.0, 0.92);

    // 5. Colunata Submersa Oeste (x = -17.5, pilares espaçados em z = -12, -5.5, 1.0, 7.5)
    [[-12.0, 3.6], [-5.5, 2.5], [1.0, 3.9], [7.5, 1.9]].forEach(([cz, topY]) => {
      const h = topY + 1.85;
      pushBox(sRuinsD, -17.5, -1.85 + h * 0.5, cz, 1.05, h, 1.05, 0.36, 0.0);
      pushBox(sRuinsD, -17.5, -0.45, cz, 1.45, 2.80, 1.45, 0.38, 0.0);
      pushBox(sRunesD, -17.5, Math.min(1.45, topY - 0.35), cz, 1.11, 0.22, 1.11, 1.0, 0.88);
    });
    // Lintel caído submerso visível sob a água
    pushRotatedBox(sRuinsD, -15.6, -1.15, -2.2, 0.85, 0.85, 5.4, 0.08, 0.24, -0.05, 0.35, 0.0);

    // 6. Ancoradouro de Madeira Sudeste (SANCTUARY_DOCK_POS = 11.8, 10.6)
    pushBox(sDockD, 13.9, 0.22, 10.6, 5.2, 0.20, 2.5, 0.55, 0.0);
    [11.6, 13.4, 15.2].forEach(px => {
      pushBox(sDockD, px, -0.78, 9.55, 0.26, 2.15, 0.26, 0.5, 0.0);
      pushBox(sDockD, px, -0.78, 11.65, 0.26, 2.15, 0.26, 0.5, 0.0);
    });
    pushBox(sDockD, 11.65, 0.62, 9.65, 0.24, 0.62, 0.24, 0.5, 0.0);
    // Poste com lanterna na entrada do cais
    pushBox(sDockD, 12.15, 1.15, 9.60, 0.16, 1.75, 0.16, 0.5, 0.0);
    pushBox(sDockD, 11.88, 1.98, 9.60, 0.65, 0.12, 0.14, 0.5, 0.0);
    pushBox(sLanternD, 11.66, 1.78, 9.60, 0.24, 0.28, 0.24, 1.0, 1.0, false);

    // 7. Cristais de Éter espalhados nas ruínas (Wild ARMs 2)
    [
      [-11.8, 0.55, -6.2, 0.34, 1.25, 0.22], [-7.2, 0.55, -10.8, 0.30, 1.15, -0.18],
      [-14.6, 0.65, 9.3, 0.32, 1.10, 0.16], [1.1, 0.55, -10.6, 0.36, 1.35, -0.15],
      [9.9, 0.55, -12.3, 0.32, 1.18, 0.20], [-16.9, 0.15, 1.4, 0.28, 0.95, 0.14]
    ].forEach(([cx, cy, cz, r, h, tilt]) => {
      pushRotatedBox(sCrystD, cx, cy + h * 0.42, cz, r, h, r, tilt, 0.45, -tilt * 0.7, 0.6, 0.85);
    });

    // 8. Pedestal do Sino de Ressonância diante do Arco Sul da Torre (-9.5, 0, -4.75)
    const sChimeD = mkMeshAcc();
    const sChimeOrbD = mkMeshAcc();
    pushBox(sChimeD, -9.5, -0.55, -4.75, 0.78, 1.85, 0.78, 0.45, 0.0);
    pushBox(sChimeD, -9.5,  0.45, -4.75, 0.98, 0.22, 0.98, 0.60, 0.05);
    pushBox(sChimeD, -9.82, 0.92, -4.75, 0.14, 0.85, 0.16, 0.72, 0.05);
    pushBox(sChimeD, -9.18, 0.92, -4.75, 0.14, 0.85, 0.16, 0.72, 0.05);
    pushBox(sChimeD, -9.5,  1.38, -4.75, 0.86, 0.14, 0.18, 0.75, 0.08);
    pushBox(sChimeOrbD, -9.5, 0.96, -4.75, 0.26, 0.34, 0.26, 1.0, 1.0, false);

    const sunkenFloor = createMesh(sFloorD.pos, sFloorD.norm, sFloorD.uv, sFloorD.em);
    const sunkenWater = createMesh(sWaterD.pos, sWaterD.norm, sWaterD.uv, sWaterD.em);
    const sunkenCliffs = createMesh(sCliffsD.pos, sCliffsD.norm, sCliffsD.uv, sCliffsD.em);
    const sunkenRuins = createMesh(sRuinsD.pos, sRuinsD.norm, sRuinsD.uv, sRuinsD.em);
    const sunkenBellBronze = createMesh(sBellD.pos, sBellD.norm, sBellD.uv, sBellD.em);
    const sunkenBellChime = createMesh(sChimeD.pos, sChimeD.norm, sChimeD.uv, sChimeD.em);
    const sunkenBellChimeOrb = createMesh(sChimeOrbD.pos, sChimeOrbD.norm, sChimeOrbD.uv, sChimeOrbD.em);
    const sunkenRunes = createMesh(sRunesD.pos, sRunesD.norm, sRunesD.uv, sRunesD.em);
    const sunkenCrystals = createMesh(sCrystD.pos, sCrystD.norm, sCrystD.uv, sCrystD.em);
    const sunkenDockWood = createMesh(sDockD.pos, sDockD.norm, sDockD.uv, sDockD.em);
    const sunkenDockLantern = createMesh(sLanternD.pos, sLanternD.norm, sLanternD.uv, sLanternD.em);

    // 8b. Bloco 3.2: Nova Ilha Acampamento na Área 1.1 (Santuário do Sino Afogado) — centro (6.2, 0.42, 0.2)
    const siBaseD = mkMeshAcc();
    const siGrassD = { pos:[], norm:[], uv:[], em:[], wind:[] };
    const sancGrassCoords = [];
    const sancTreeCoords = [];
    const siDeckD = mkMeshAcc();
    const siBeaconPostD = mkMeshAcc();
    const siBeaconOrbD = mkMeshAcc();
    const siTentD = mkMeshAcc();
    const siTentIntD = mkMeshAcc();
    const siTentPoleD = mkMeshAcc();
    const siFireStoneD = mkMeshAcc();
    const siFireLogsD = mkMeshAcc();
    const siTripodD = mkMeshAcc();
    const siPotD = mkMeshAcc();
    const siBoardD = mkMeshAcc();

    const siCX = 6.2, siCY = 0.42, siCZ = 0.2;
    // Organic stone & sand island emerging from y = -1.6 up to flat top y = 0.42 (radius ~2.7m)
    pushPrism(siBaseD, siCX, -1.60, siCZ, 3.65, 3.35, 3.15, 2.95, 1.05, 10, 0.18, 0.55);
    pushPrism(siBaseD, siCX, -0.55, siCZ, 3.22, 2.98, 2.86, 2.68, 0.62, 10, 0.35, 0.68);
    pushPrism(siBaseD, siCX,  0.07, siCZ, 2.86, 2.68, 2.74, 2.58, 0.35, 10, 0.22, 0.84);
    // Subtle organic lobes around perimeter (keeping west deck edge clear)
    [
      [ 1.35, -1.45, 1.45, 1.30, 0.35],
      [ 1.60,  1.25, 1.38, 1.28, 0.30],
      [-0.55,  1.65, 1.32, 1.15, 0.32],
      [-0.45, -1.72, 1.28, 1.12, 0.32],
      [ 2.10, -0.15, 1.10, 1.40, 0.28]
    ].forEach(([ox, oz, r0, r1, h]) => {
      pushPrism(siBaseD, siCX + ox, -1.55, siCZ + oz, r0 * 1.12, r1 * 1.12, r0 * 0.94, r1 * 0.94, 1.97, 7, ox * 0.5, 0.72);
      pushPrism(siBaseD, siCX + ox,  0.07, siCZ + oz, r0 * 0.92, r1 * 0.92, r0 * 0.84, r1 * 0.84, h, 7, oz * 0.4, 0.86);
    });

    // Rim stones, dry grass/moss tufts & 2 discreet oasis palms on east rear edge
    const addSiTuft = (x, y, z, s = 1.0) => {
      const sStart = siGrassD.pos.length / 3;
      pushRotatedBox(siGrassD, x, y + 0.14 * s, z, 0.06 * s, 0.30 * s, 0.24 * s, 0.12, 0.4, 0.18, 0.9);
      pushRotatedBox(siGrassD, x + 0.04 * s, y + 0.12 * s, z - 0.03 * s, 0.06 * s, 0.26 * s, 0.22 * s, -0.14, 1.35, -0.16, 0.88);
      fillWindSpan(siGrassD, sStart, (vx, vy) => {
        if (vy <= y + 0.03) return 0.0;
        const h = Math.max(0, Math.min(1, (vy - y) / (0.31 * s)));
        return h * h * 1.05;
      });
      sancGrassCoords.push({ x, y, z, s });
    };
    [
      [4.55, -1.35, 1.0], [5.15, -1.95, 1.1], [6.45, -2.05, 0.95], [7.85, -1.45, 1.05],
      [8.45, -0.35, 1.1], [8.35,  0.85, 1.0], [7.45,  2.15, 1.05], [5.65,  2.35, 0.95],
      [4.60,  1.65, 1.0], [6.75,  0.85, 0.85], [4.95, -0.85, 0.82]
    ].forEach(([gx, gz, gs]) => addSiTuft(gx, siCY, gz, gs));
    [
      [4.32, -1.22, 0.38, 0.26], [7.62, 1.98, 0.44, 0.30],
      [8.38,  0.22, 0.42, 0.28], [5.38, 2.28, 0.36, 0.24],
      [6.95, -2.02, 0.40, 0.26]
    ].forEach(([rx, rz, rw, rh]) => {
      const rStart = siGrassD.pos.length / 3;
      pushPrism(siGrassD, rx, siCY - 0.04, rz, rw, rw * 0.88, rw * 0.65, rw * 0.58, rh, 6, rx * 0.7, 0.70);
      fillWindSpan(siGrassD, rStart, () => 0.0);
    });
    // 2 discreet oasis palms at (8.05, 0.42, 1.35) and (7.95, 0.42, -1.95)
    [[8.05, siCY, 1.35, 0.84], [7.95, siCY, -1.95, 0.78]].forEach(([px, py, pz, s]) => {
      const tStart = siGrassD.pos.length / 3;
      let cx = px, cy = py, cz = pz;
      for (let i = 0; i < 4; i++) {
        const sh = 0.46 * s;
        const r0 = (0.14 - i * 0.012) * s;
        const r1 = (0.12 - i * 0.012) * s;
        pushPrism(siGrassD, cx, cy, cz, r0, r0, r1, r1, sh, 6, i * 0.35, 0.72);
        cx -= 0.06 * s * (i * 0.25 + 0.35);
        cy += sh * 0.94;
        cz += Math.sin(px + i) * 0.02 * s;
      }
      fillWindSpan(siGrassD, tStart, (vx, vy) => {
        if (vy <= py + 0.03) return 0.0;
        const h = Math.max(0, Math.min(1, (vy - py) / (1.85 * s)));
        return h * h * 0.30;
      });
      const fStart = siGrassD.pos.length / 3;
      for (let i = 0; i < 6; i++) {
        const yaw = (i / 6) * Math.PI * 2 + (pz * 0.4);
        const dx = Math.cos(yaw), dz = Math.sin(yaw);
        pushRotatedBox(siGrassD, cx + dx * 0.44 * s, cy + 0.14 * s, cz + dz * 0.44 * s, 0.92 * s, 0.07 * s, 0.22 * s, 0, -yaw, -0.28, 0.9);
        pushRotatedBox(siGrassD, cx + dx * 0.90 * s, cy - 0.12 * s, cz + dz * 0.90 * s, 0.56 * s, 0.05 * s, 0.18 * s, 0, -yaw, -0.62, 0.88);
      }
      pushPrism(siGrassD, cx, cy - 0.03 * s, cz, 0.22 * s, 0.22 * s, 0.10 * s, 0.10 * s, 0.20 * s, 5, 0.2, 0.92);
      fillWindSpan(siGrassD, fStart, (vx, vy, vz) => {
        const r = Math.hypot(vx - cx, vz - cz);
        return 0.35 + Math.min(0.84, r * 0.52);
      });
      sancTreeCoords.push({ x: px, y: py, z: pz, s, kind: 'palm', canopyY: cy, crownX: cx, crownZ: cz, radius: 1.2 * s });
    });

    // Small wooden dock/deck extending west (x: 3.15..4.15, z: -0.65..1.05, top y: 0.22)
    pushBox(siDeckD, 3.65, 0.15, 0.20, 1.00, 0.14, 1.70, 0.80);
    // Low connecting ramp plank onto island top (0.42)
    pushRotatedBox(siDeckD, 4.22, 0.28, 0.20, 0.56, 0.10, 1.24, 0, 0, 0.26, 0.82);
    // Deck cross-bearers
    pushBox(siDeckD, 3.65, 0.04, -0.52, 1.02, 0.10, 0.14, 0.62);
    pushBox(siDeckD, 3.65, 0.04,  0.92, 1.02, 0.10, 0.14, 0.62);
    // Pilings driven into lakebed
    [[3.26, -0.54], [3.26, 0.94], [4.04, -0.54], [4.04, 0.94]].forEach(([px, pz]) => {
      pushBox(siDeckD, px, -0.69, pz, 0.18, 1.82, 0.18, 0.58);
    });
    // Mooring bollards at west corners
    pushBox(siDeckD, 3.28, 0.42, -0.52, 0.16, 0.40, 0.16, 0.72);
    pushBox(siDeckD, 3.28, 0.60, -0.52, 0.24, 0.08, 0.24, 0.78);
    pushBox(siDeckD, 3.28, 0.42,  0.92, 0.16, 0.40, 0.16, 0.72);
    pushBox(siDeckD, 3.28, 0.60,  0.92, 0.24, 0.08, 0.24, 0.78);

    // Tall signal lantern post at (3.45, 0.22, -0.82) & glowing orb at (3.45, 2.55, -0.82)
    pushBox(siBeaconPostD, 3.45, -0.25, -0.82, 0.20, 0.94, 0.20, 0.58);
    pushBox(siBeaconPostD, 3.45,  1.45, -0.82, 0.16, 2.46, 0.16, 0.72);
    pushBox(siBeaconPostD, 3.45,  0.29, -0.82, 0.34, 0.14, 0.34, 0.68);
    pushBox(siBeaconPostD, 3.45,  2.78, -0.82, 0.46, 0.10, 0.46, 0.76);
    pushBox(siBeaconPostD, 3.45,  2.31, -0.82, 0.34, 0.09, 0.34, 0.72);
    pushBox(siBeaconPostD, 3.45,  2.55, -0.82, 0.42, 0.06, 0.06, 0.68);
    pushBox(siBeaconPostD, 3.45,  2.55, -0.82, 0.06, 0.06, 0.42, 0.68);
    pushBox(siBeaconOrbD, 3.45, 2.55, -0.82, 0.32, 0.38, 0.32, 1.0, 1.0);
    pushRotatedBox(siBeaconOrbD, 3.45, 2.55, -0.82, 0.26, 0.26, 0.26, 0.35, 0.78, 0.35, 1.0, 1.0);

    // Cozy camp tent at (7.35, 0.42, -0.85) facing campfire (5.35, 0.42, 0.35) — southwest
    const stX = 7.35, stY = siCY, stZ = -0.85;
    const stYaw = Math.atan2(5.35 - stX, 0.35 - stZ);
    const stCos = Math.cos(stYaw), stSin = Math.sin(stYaw);
    const stPt = (lx, ly, lz) => [stX + lx * stCos + lz * stSin, stY + ly, stZ - lx * stSin + lz * stCos];
    const stW = 0.96, stH = 1.48, stL = 1.08;
    const sfl = stPt(-stW, 0, stL), sfr = stPt(stW, 0, stL), sft = stPt(0, stH, stL);
    const sbl = stPt(-stW, 0, -stL), sbr = stPt(stW, 0, -stL), sbt = stPt(0, stH, -stL);
    const sil = stPt(-stW * 0.78, 0, stL * 0.92), sir = stPt(stW * 0.78, 0, stL * 0.92), sit = stPt(0, stH * 0.84, stL * 0.92);
    pushTri(siTentD, sfl, sbl, sbt, [0,1],[1,1],[1,0]); pushTri(siTentD, sfl, sbt, sft, [0,1],[1,0],[0,0]);
    pushTri(siTentD, sfr, sbt, sbr, [0,1],[1,0],[1,1]); pushTri(siTentD, sfr, sft, sbt, [0,1],[0,0],[1,0]);
    pushTri(siTentD, sbl, sbr, sbt, [0,1],[1,1],[0.5,0]);
    pushTri(siTentIntD, sil, sir, sit, [0,1],[1,1],[0.5,0]);
    pushBox(siTentPoleD, sft[0], stY + stH * 0.5, sft[2], 0.07, stH, 0.07, 0.55);
    pushBox(siTentPoleD, sbt[0], stY + stH * 0.5, sbt[2], 0.07, stH, 0.07, 0.55);

    // Campfire at (5.35, 0.42, 0.35) (same style as Area 1.0, ready for animated flameQuad)
    const sfX = 5.35, sfY = siCY, sfZ = 0.35;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pushBox(siFireStoneD, sfX + Math.cos(a) * 0.50, sfY + 0.09, sfZ + Math.sin(a) * 0.50, 0.24, 0.18, 0.22, 1.0);
    }
    pushBox(siFireStoneD, sfX, sfY + 0.02, sfZ, 0.80, 0.06, 0.80, 1.0);
    pushBox(siFireLogsD, sfX, sfY + 0.13, sfZ, 0.72, 0.11, 0.13, 0.8);
    pushBox(siFireLogsD, sfX, sfY + 0.15, sfZ, 0.13, 0.11, 0.72, 0.8);
    pushBox(siFireLogsD, sfX, sfY + 0.19, sfZ, 0.50, 0.10, 0.15, 0.8);
    // Tripod & cooking pot
    pushRotatedBox(siTripodD, sfX - 0.24, sfY + 0.56, sfZ - 0.21, 0.055, 1.20, 0.055, 0.20, 0, -0.22, 0.6);
    pushRotatedBox(siTripodD, sfX + 0.24, sfY + 0.56, sfZ - 0.21, 0.055, 1.20, 0.055, 0.20, 0,  0.22, 0.6);
    pushRotatedBox(siTripodD, sfX,        sfY + 0.56, sfZ + 0.27, 0.055, 1.20, 0.055, -0.24, 0, 0.0, 0.6);
    pushBox(siTripodD, sfX, sfY + 1.05, sfZ, 0.15, 0.11, 0.15, 0.8);
    pushBox(siTripodD, sfX, sfY + 0.82, sfZ, 0.04, 0.40, 0.04, 0.8);
    pushPrism(siPotD, sfX, sfY + 0.36, sfZ, 0.22, 0.22, 0.26, 0.26, 0.26, 8, 0.2, 0.8);
    pushPrism(siPotD, sfX, sfY + 0.62, sfZ, 0.27, 0.27, 0.23, 0.23, 0.06, 8, 0.2, 0.8);

    // Rare species tips board/notebook at (6.15, 0.42, 1.60) facing south/west toward the boat
    const sbX = 6.15, sbY = siCY, sbZ = 1.60;
    const sbYaw = -0.52, sbCos = Math.cos(sbYaw), sbSin = Math.sin(sbYaw);
    const addSbPart = (lx, ly, lz, w, h, d, shade = 0.78) => {
      pushRotatedBox(
        siBoardD,
        sbX + lx * sbCos + lz * sbSin,
        sbY + ly,
        sbZ - lx * sbSin + lz * sbCos,
        w, h, d, 0, sbYaw, 0, shade
      );
    };
    addSbPart(-0.46, 0.64, 0.0, 0.10, 1.28, 0.10, 0.64);
    addSbPart( 0.46, 0.64, 0.0, 0.10, 1.28, 0.10, 0.64);
    addSbPart( 0.00, 1.26, 0.02, 1.12, 0.11, 0.20, 0.72);
    addSbPart( 0.00, 0.82, 0.01, 0.88, 0.68, 0.07, 0.90);
    addSbPart( 0.00, 0.48, 0.02, 1.00, 0.08, 0.12, 0.68);
    // Raised pinned clue slips on the front face
    addSbPart(-0.18, 0.92, 0.055, 0.28, 0.22, 0.02, 1.0);
    addSbPart( 0.20, 0.84, 0.055, 0.26, 0.28, 0.02, 1.0);
    addSbPart(-0.08, 0.68, 0.055, 0.24, 0.16, 0.02, 1.0);

    const sancIslandBase = createMesh(siBaseD.pos, siBaseD.norm, siBaseD.uv, siBaseD.em);
    const sancIslandGrass = createMesh(siGrassD.pos, siGrassD.norm, siGrassD.uv, siGrassD.em, siGrassD.wind);
    const sancIslandDeck = createMesh(siDeckD.pos, siDeckD.norm, siDeckD.uv, siDeckD.em);
    const sancIslandBeaconPost = createMesh(siBeaconPostD.pos, siBeaconPostD.norm, siBeaconPostD.uv, siBeaconPostD.em);
    const sancIslandBeaconOrb = createMesh(siBeaconOrbD.pos, siBeaconOrbD.norm, siBeaconOrbD.uv, siBeaconOrbD.em);
    const sancIslandTent = createMesh(siTentD.pos, siTentD.norm, siTentD.uv, siTentD.em);
    const sancIslandTentInt = createMesh(siTentIntD.pos, siTentIntD.norm, siTentIntD.uv, siTentIntD.em);
    const sancIslandTentPoles = createMesh(siTentPoleD.pos, siTentPoleD.norm, siTentPoleD.uv, siTentPoleD.em);
    const sancIslandFireStone = createMesh(siFireStoneD.pos, siFireStoneD.norm, siFireStoneD.uv, siFireStoneD.em);
    const sancIslandFireLogs = createMesh(siFireLogsD.pos, siFireLogsD.norm, siFireLogsD.uv, siFireLogsD.em);
    const sancIslandTripod = createMesh(siTripodD.pos, siTripodD.norm, siTripodD.uv, siTripodD.em);
    const sancIslandPot = createMesh(siPotD.pos, siPotD.norm, siPotD.uv, siPotD.em);
    const sancIslandBoard = createMesh(siBoardD.pos, siBoardD.norm, siBoardD.uv, siBoardD.em);

    // 9. Estaleiro do Ark & Barco Escalador de Cachoeira (10 Estágios Modulares em espaço local)
    const syBaseD = mkMeshAcc();
    const syBpD = mkMeshAcc();
    // Longitudinal slipway timbers on ground
    pushBox(syBaseD, -0.52, 0.04, 0.0, 0.14, 0.08, 2.35, 0.65);
    pushBox(syBaseD,  0.52, 0.04, 0.0, 0.14, 0.08, 2.35, 0.65);
    // Front & rear sturdy wooden cradle trestles
    [-0.58, 0.54].forEach(tz => {
      pushBox(syBaseD, 0, 0.28, tz, 1.32, 0.12, 0.16, 0.7);
      pushRotatedBox(syBaseD, -0.52, 0.17, tz, 0.12, 0.34, 0.14, 0, 0, -0.18, 0.7);
      pushRotatedBox(syBaseD,  0.52, 0.17, tz, 0.12, 0.34, 0.14, 0, 0,  0.18, 0.7);
      pushRotatedBox(syBaseD, -0.44, 0.38, tz, 0.10, 0.22, 0.12, 0, 0,  0.42, 0.7);
      pushRotatedBox(syBaseD,  0.44, 0.38, tz, 0.10, 0.22, 0.12, 0, 0, -0.42, 0.7);
    });
    // Blueprint easel beside drydock
    pushBox(syBaseD, 1.08, 0.42, -0.35, 0.08, 0.84, 0.08, 0.7);
    pushBox(syBaseD, 1.08, 0.05, -0.35, 0.42, 0.08, 0.36, 0.7);
    pushRotatedBox(syBpD, 1.08, 0.88, -0.35, 0.58, 0.42, 0.05, -0.32, -0.45, 0, 1.0, 0.12);

    // Stage 1: Fossil-cedar central keel & rib skeleton
    const tb1D = mkMeshAcc();
    pushBox(tb1D, 0, 0.38, -0.04, 0.20, 0.14, 2.08, 0.65);
    pushRotatedBox(tb1D, 0, 0.56, -1.16, 0.16, 0.52, 0.14, 0.52, 0, 0, 0.65);
    [-0.72, -0.32, 0.08, 0.48, 0.84].forEach(rz => {
      const rw = rz < -0.5 ? 0.68 : (rz > 0.7 ? 0.92 : 1.04);
      pushBox(tb1D, 0, 0.41, rz, rw, 0.07, 0.09, 0.7);
      pushRotatedBox(tb1D, -rw * 0.48, 0.56, rz, 0.08, 0.34, 0.09, 0, 0,  0.22, 0.7);
      pushRotatedBox(tb1D,  rw * 0.48, 0.56, rz, 0.08, 0.34, 0.09, 0, 0, -0.22, 0.7);
    });

    // Stage 2: Full curved wooden hull planking & deck
    const tb2D = mkMeshAcc();
    pushBox(tb2D, 0, 0.43, 0.06, 1.12, 0.10, 1.72, 0.65);
    pushPrism(tb2D, 0, 0.39, -0.94, 0.54, 0.28, 0.30, 0.14, 0.34, 4, Math.PI * 0.25, 0.65);
    pushRotatedBox(tb2D, -0.58, 0.58, 0.04, 0.11, 0.34, 1.78, 0, 0,  0.14, 0.65);
    pushRotatedBox(tb2D,  0.58, 0.58, 0.04, 0.11, 0.34, 1.78, 0, 0, -0.14, 0.65);
    pushBox(tb2D, 0, 0.58, 0.92, 1.18, 0.34, 0.12, 0.65);
    pushRotatedBox(tb2D, -0.31, 0.60, -0.94, 0.11, 0.34, 0.68, 0, -0.56,  0.10, 0.65);
    pushRotatedBox(tb2D,  0.31, 0.60, -0.94, 0.11, 0.34, 0.68, 0,  0.56, -0.10, 0.65);

    // Stage 3: Reinforced bronze prow ram & gunwale trim
    const tb3D = mkMeshAcc();
    pushRotatedBox(tb3D, 0, 0.66, -1.26, 0.24, 0.42, 0.36, 0.38, 0, 0, 0.9);
    pushBox(tb3D, 0, 0.78, -1.10, 0.36, 0.10, 0.32, 0.9);
    pushBox(tb3D, -0.61, 0.75, 0.06, 0.08, 0.08, 1.78, 0.9);
    pushBox(tb3D,  0.61, 0.75, 0.06, 0.08, 0.08, 1.78, 0.9);
    pushBox(tb3D, 0, 0.75, 0.93, 1.24, 0.08, 0.10, 0.9);

    // Stage 4: Interior benches, helm console & articulated rear rudder
    const tb4WoodD = mkMeshAcc();
    const tb4MetalD = mkMeshAcc();
    pushBox(tb4WoodD, 0, 0.59, -0.38, 1.02, 0.07, 0.28, 0.7);
    pushBox(tb4WoodD, 0, 0.59,  0.14, 1.02, 0.07, 0.26, 0.7);
    pushBox(tb4WoodD, 0, 0.76, -0.70, 0.46, 0.34, 0.26, 0.7);
    // Helm wheel & rear rudder
    pushBox(tb4MetalD, 0, 0.98, -0.62, 0.08, 0.22, 0.08, 0.9);
    pushBox(tb4MetalD, 0, 1.08, -0.54, 0.34, 0.07, 0.07, 0.9);
    pushBox(tb4MetalD, 0, 1.08, -0.54, 0.07, 0.34, 0.07, 0.9);
    pushBox(tb4MetalD, 0, 0.52,  1.06, 0.09, 0.46, 0.26, 0.9);
    pushBox(tb4MetalD, 0, 0.72,  0.98, 0.14, 0.10, 0.18, 0.9);

    // Helper to build a chunky horizontal metallic turbine nacelle on either flank
    const addTurbineNacelle = (bodyAcc, trimAcc, sx) => {
      // Heavy mounting pylon connecting hull side to nacelle
      pushBox(bodyAcc, sx * 0.67, 0.64, 0.38, 0.30, 0.16, 0.48, 0.8);
      pushBox(trimAcc, sx * 0.63, 0.64, 0.38, 0.10, 0.24, 0.54, 0.9);
      // Main octagonal metallic turbine barrel (built with rotated boxes along Z)
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 4;
        pushRotatedBox(bodyAcc, sx * 0.88, 0.64, 0.38, 0.44, 0.22, 0.96, 0, 0, ang, 0.8);
      }
      // Front intake ring & rear exhaust nozzle collar in ancient bronze
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 4;
        pushRotatedBox(trimAcc, sx * 0.88, 0.64, -0.10, 0.49, 0.14, 0.12, 0, 0, ang, 0.95);
        pushRotatedBox(trimAcc, sx * 0.88, 0.64,  0.86, 0.46, 0.14, 0.14, 0, 0, ang, 0.95);
      }
      // Top rivet rib & intake scoop
      pushBox(trimAcc, sx * 0.88, 0.89, 0.34, 0.14, 0.09, 0.64, 0.95);
    };

    // Stage 5: Port (left) metallic turbine
    const tb5BodyD = mkMeshAcc();
    const tb5TrimD = mkMeshAcc();
    addTurbineNacelle(tb5BodyD, tb5TrimD, -1);

    // Stage 6: Starboard (right) metallic turbine + shipyard work lamp
    const tb6BodyD = mkMeshAcc();
    const tb6TrimD = mkMeshAcc();
    const tb6LampOrbD = mkMeshAcc();
    addTurbineNacelle(tb6BodyD, tb6TrimD, 1);
    pushBox(tb6BodyD, -1.16, 0.82, -0.78, 0.10, 1.64, 0.10, 0.75);
    pushBox(tb6TrimD, -0.96, 1.62, -0.78, 0.44, 0.08, 0.10, 0.9);
    pushBox(tb6LampOrbD, -0.78, 1.48, -0.78, 0.20, 0.22, 0.20, 1.0, 1.0);

    // Stage 7: Reusable spinning 4-blade metallic rotor (centered at 0,0,0 in XY plane)
    const tb7RotorD = mkMeshAcc();
    pushBox(tb7RotorD, 0, 0, 0, 0.12, 0.12, 0.10, 0.95);
    pushRotatedBox(tb7RotorD, 0, 0, 0, 0.36, 0.07, 0.04, 0, 0, 0.0, 0.95);
    pushRotatedBox(tb7RotorD, 0, 0, 0, 0.36, 0.07, 0.04, 0, 0, Math.PI * 0.5, 0.95);

    // Stage 8: Central pressure boiler & twin copper intake manifolds
    const tb8BoilerD = mkMeshAcc();
    const tb8PipesD = mkMeshAcc();
    pushPrism(tb8BoilerD, 0, 0.46, 0.54, 0.32, 0.32, 0.28, 0.28, 0.58, 8, 0.2, 0.85);
    pushBox(tb8BoilerD, 0, 1.06, 0.54, 0.36, 0.08, 0.36, 0.85);
    // Copper pressure ducts feeding port & starboard turbines
    pushBox(tb8PipesD, -0.44, 0.78, 0.50, 0.78, 0.11, 0.11, 0.95);
    pushBox(tb8PipesD,  0.44, 0.78, 0.50, 0.78, 0.11, 0.11, 0.95);
    pushBox(tb8PipesD, -0.84, 0.72, 0.50, 0.11, 0.20, 0.11, 0.95);
    pushBox(tb8PipesD,  0.84, 0.72, 0.50, 0.11, 0.20, 0.11, 0.95);
    // Pressure brass bands around boiler
    pushBox(tb8PipesD, 0, 0.62, 0.54, 0.66, 0.07, 0.66, 0.95);
    pushBox(tb8PipesD, 0, 0.88, 0.54, 0.62, 0.07, 0.62, 0.95);

    // Stage 9: Hydrodynamic climbing stabilizer fins + amber bow headlamp
    const tb9FinsD = mkMeshAcc();
    const tb9LampD = mkMeshAcc();
    pushRotatedBox(tb9FinsD, -0.76, 0.48, -0.46, 0.38, 0.07, 0.56, 0, 0.26, -0.22, 0.95);
    pushRotatedBox(tb9FinsD,  0.76, 0.48, -0.46, 0.38, 0.07, 0.56, 0, -0.26, 0.22, 0.95);
    pushBox(tb9FinsD, 0, 0.90, -1.16, 0.22, 0.20, 0.22, 0.95);
    pushBox(tb9LampD, 0, 0.90, -1.28, 0.18, 0.18, 0.10, 1.0, 1.0);

    // Stage 10: Radiant Aether Core crystal & twin glowing turbine thruster nozzles
    const tb10CoreD = mkMeshAcc();
    pushRotatedBox(tb10CoreD, 0, 1.24, 0.54, 0.24, 0.36, 0.24, 0.18, 0.78, 0.18, 1.0, 1.0);
    pushBox(tb10CoreD, -0.88, 0.64, 0.92, 0.30, 0.30, 0.12, 1.0, 1.0);
    pushBox(tb10CoreD,  0.88, 0.64, 0.92, 0.30, 0.30, 0.12, 1.0, 1.0);

    // Exploration Past Fragment floating relic crystal + bronze gear halo
    const relicCrystD = mkMeshAcc();
    const relicRingD = mkMeshAcc();
    pushRotatedBox(relicCrystD, 0, 0.0, 0, 0.22, 0.48, 0.22, 0.22, 0.78, -0.18, 1.0, 1.0);
    pushRotatedBox(relicRingD,  0, 0.0, 0, 0.46, 0.07, 0.09, 0.35, 0.0, 0.28, 0.95);
    pushRotatedBox(relicRingD,  0, 0.0, 0, 0.09, 0.07, 0.46, 0.35, 0.0, 0.28, 0.95);

    const shipyardBase = createMesh(syBaseD.pos, syBaseD.norm, syBaseD.uv, syBaseD.em);
    const shipyardBlueprint = createMesh(syBpD.pos, syBpD.norm, syBpD.uv, syBpD.em);
    const tbStage1Keel = createMesh(tb1D.pos, tb1D.norm, tb1D.uv, tb1D.em);
    const tbStage2Hull = createMesh(tb2D.pos, tb2D.norm, tb2D.uv, tb2D.em);
    const tbStage3Prow = createMesh(tb3D.pos, tb3D.norm, tb3D.uv, tb3D.em);
    const tbStage4HelmWood = createMesh(tb4WoodD.pos, tb4WoodD.norm, tb4WoodD.uv, tb4WoodD.em);
    const tbStage4HelmMetal = createMesh(tb4MetalD.pos, tb4MetalD.norm, tb4MetalD.uv, tb4MetalD.em);
    const tbStage5TurbL = createMesh(tb5BodyD.pos, tb5BodyD.norm, tb5BodyD.uv, tb5BodyD.em);
    const tbStage5TurbLTrim = createMesh(tb5TrimD.pos, tb5TrimD.norm, tb5TrimD.uv, tb5TrimD.em);
    const tbStage6TurbR = createMesh(tb6BodyD.pos, tb6BodyD.norm, tb6BodyD.uv, tb6BodyD.em);
    const tbStage6TurbRTrim = createMesh(tb6TrimD.pos, tb6TrimD.norm, tb6TrimD.uv, tb6TrimD.em);
    const tbStage6LampOrb = createMesh(tb6LampOrbD.pos, tb6LampOrbD.norm, tb6LampOrbD.uv, tb6LampOrbD.em);
    const tbStage7Rotor = createMesh(tb7RotorD.pos, tb7RotorD.norm, tb7RotorD.uv, tb7RotorD.em);
    const tbStage8Boiler = createMesh(tb8BoilerD.pos, tb8BoilerD.norm, tb8BoilerD.uv, tb8BoilerD.em);
    const tbStage8Pipes = createMesh(tb8PipesD.pos, tb8PipesD.norm, tb8PipesD.uv, tb8PipesD.em);
    const tbStage9Fins = createMesh(tb9FinsD.pos, tb9FinsD.norm, tb9FinsD.uv, tb9FinsD.em);
    const tbStage9Lamp = createMesh(tb9LampD.pos, tb9LampD.norm, tb9LampD.uv, tb9LampD.em);
    const tbStage10Core = createMesh(tb10CoreD.pos, tb10CoreD.norm, tb10CoreD.uv, tb10CoreD.em);
    // 10. Barco de Madeira danificado (antes de entregar 4 tábuas), Tábuas Flutuantes & Boias de Passagem (1.0 <-> 1.1)
    const boatBrkD = mkMeshAcc();
    // Broken partial floor & missing port/starboard planks + snapped ribs (+35% scale)
    pushBox(boatBrkD, 0, 0.02, 0.14, 1.18, 0.075, 1.82, 0.55);
    pushRotatedBox(boatBrkD, -0.60, 0.16, 0.42, 0.09, 0.27, 1.18, 0.08, 0.06, 0.24, 0.55);
    pushRotatedBox(boatBrkD,  0.62, 0.15, -0.34, 0.09, 0.26, 1.08, -0.07, -0.05, -0.26, 0.55);
    pushBox(boatBrkD, 0, 0.17, 0.98, 1.24, 0.27, 0.10, 0.55);
    pushRotatedBox(boatBrkD, -0.28, 0.18, -0.96, 0.09, 0.24, 0.62, 0.05, -0.56, 0.18, 0.55);
    pushRotatedBox(boatBrkD,  0.24, 0.17, -1.04, 0.09, 0.22, 0.50, -0.04, 0.58, -0.16, 0.55);
    pushRotatedBox(boatBrkD, 0.06, 0.21, 0.60, 0.96, 0.06, 0.26, 0.11, 0.18, -0.13, 0.55);
    pushRotatedBox(boatBrkD, -0.44, 0.16, -0.10, 0.06, 0.26, 0.06, 0.04, 0.08, 0.34, 0.55);
    pushRotatedBox(boatBrkD,  0.46, 0.17,  0.28, 0.06, 0.24, 0.06, -0.05, -0.06, -0.32, 0.55);
    const boatBrokenHull = createMesh(boatBrkD.pos, boatBrkD.norm, boatBrkD.uv, boatBrkD.em);

    // Floating wooden plank to fish easily in Area 1.0
    const plankD = mkMeshAcc();
    pushBox(plankD, 0, 0.03, 0, 0.76, 0.08, 0.26, 0.75);
    pushRotatedBox(plankD, 0.04, 0.08, 0.05, 0.58, 0.06, 0.16, 0, 0.22, 0, 0.80);
    const floatingPlank = createMesh(plankD.pos, plankD.norm, plankD.uv, plankD.em);

    // Ambient weathered driftwood log/branch floaters for dynamic water wake interaction across biomes
    const driftD = mkMeshAcc();
    pushRotatedBox(driftD, 0, 0.02, 0, 0.58, 0.09, 0.13, 0.02, 0.08, -0.02, 0.72);
    pushRotatedBox(driftD, 0.16, 0.05, 0.07, 0.22, 0.05, 0.06, 0.05, 0.52, 0.10, 0.76);
    const driftwoodFloat = createMesh(driftD.pos, driftD.norm, driftD.uv, driftD.em);

    // Water passage marker buoy (wood post + glowing lantern top)
    const pBuoyWoodD = mkMeshAcc();
    const pBuoyGlowD = mkMeshAcc();
    pushPrism(pBuoyWoodD, 0, -0.18, 0, 0.36, 0.36, 0.28, 0.28, 0.34, 6, 0.2, 0.75);
    pushBox(pBuoyWoodD, 0, 0.52, 0, 0.16, 1.04, 0.16, 0.75);
    pushBox(pBuoyWoodD, 0, 1.04, 0, 0.32, 0.09, 0.32, 0.85);
    pushBox(pBuoyGlowD, 0, 1.24, 0, 0.24, 0.30, 0.24, 1.0, 1.0);
    const passageBuoyWood = createMesh(pBuoyWoodD.pos, pBuoyWoodD.norm, pBuoyWoodD.uv, pBuoyWoodD.em);
    const passageBuoyGlow = createMesh(pBuoyGlowD.pos, pBuoyGlowD.norm, pBuoyGlowD.uv, pBuoyGlowD.em);

    // Ancient architectural Filgaian portal pillars + broken lintel ruins for area transitions
    const centerPortalCrystalUvs = (d) => {
      for (let i = 0; i < d.uv.length; i += 2) {
        d.uv[i] = 0.28 + 0.44 * Math.min(1, Math.max(0, d.uv[i]));
        d.uv[i + 1] = 0.28 + 0.44 * Math.min(1, Math.max(0, d.uv[i + 1]));
      }
    };
    const pPillarStoneD = mkColAcc();
    const pPillarBronzeD = mkColAcc();
    const pPillarGlowD = mkMeshAcc();
    // Deep submerged stepped stone footing grounded to -4.6m + waterline breakwater collar + sandstone plinth
    pushColBox(pPillarStoneD, 0, -2.45, 0, 1.56, 4.24, 1.56, 0.50, [0.86, 0.90, 0.95]);
    pushColBox(pPillarStoneD, 0, -0.22, 0, 1.28, 0.56, 1.28, 0.54, [0.90, 0.95, 1.0]);
    pushColBox(pPillarStoneD, 0,  0.18, 0, 1.12, 0.34, 1.12, 0.58, [0.96, 0.98, 1.0]);
    // Carved red sandstone belt cornice + fluted main stone shaft + side pilaster ribs
    pushColBox(pPillarStoneD, 0,  0.45, 0, 1.06, 0.18, 1.06, 0.62, [1.22, 0.86, 0.68]);
    pushColBox(pPillarStoneD, 0,  1.42, 0, 0.78, 1.78, 0.78, 0.65, [0.96, 0.98, 1.0]);
    pushColBox(pPillarStoneD, 0,  1.38, 0, 0.88, 1.46, 0.34, 0.64, [0.92, 0.95, 0.98]);
    pushColBox(pPillarStoneD, 0,  1.38, 0, 0.34, 1.46, 0.88, 0.64, [0.92, 0.95, 0.98]);
    // Stepped capital & broken crown block
    pushColBox(pPillarStoneD, 0,  2.38, 0, 1.04, 0.24, 1.04, 0.68, [1.18, 0.84, 0.66]);
    pushColBox(pPillarStoneD, 0,  2.60, 0, 0.82, 0.22, 0.82, 0.70, [0.94, 0.98, 1.0]);
    // Oxidized bronze collars, riveted strap brackets & crown bezel
    pushColBox(pPillarBronzeD, 0, 0.74, 0, 0.86, 0.10, 0.86, 0.82, [0.90, 0.88, 0.72]);
    pushColBox(pPillarBronzeD, 0, 1.98, 0, 0.86, 0.12, 0.86, 0.82, [0.90, 0.88, 0.72]);
    pushColBox(pPillarBronzeD, 0, 2.52, 0, 0.92, 0.08, 0.92, 0.85, [0.94, 0.92, 0.76]);
    // Carved glowing turquoise runes on front, back, and both flanks + floating obelisk beacon
    pushBox(pPillarGlowD, 0, 1.36,  0.415, 0.18, 0.94, 0.045, 1.0, 0.90);
    pushBox(pPillarGlowD, 0, 1.36, -0.415, 0.18, 0.94, 0.045, 1.0, 0.90);
    pushBox(pPillarGlowD,  0.415, 1.36, 0, 0.045, 0.62, 0.16, 1.0, 0.88);
    pushBox(pPillarGlowD, -0.415, 1.36, 0, 0.045, 0.62, 0.16, 1.0, 0.88);
    pushPrism(pPillarGlowD, 0, 2.86, 0, 0.24, 0.24, 0.04, 0.04, 0.66, 6, 0.2, 1.0, 1.0);
    centerPortalCrystalUvs(pPillarGlowD);
    applyRuinWaterWeathering(pPillarStoneD);
    const passagePillarStone = mkColMesh(pPillarStoneD);
    const passagePillarBronze = mkColMesh(pPillarBronzeD);
    const passagePillarGlow = createMesh(pPillarGlowD.pos, pPillarGlowD.norm, pPillarGlowD.uv, pPillarGlowD.em);

    // Canyon South Portal (-4.2, 18.65): broken overhead lintel stubs (y >= 2.75) + sunken flank abutments
    const pFlankD = mkColAcc();
    // Broken overhead arch cantilevers atop West (-5.85) & East (-2.55) pillars (central channel wide open)
    pushColBox(pFlankD, -5.24, 2.86, 18.65, 1.18, 0.36, 0.74, 0.64, [0.94, 0.97, 1.0], 0, 0, -0.06);
    pushColBox(pFlankD, -5.12, 3.10, 18.65, 0.62, 0.18, 0.80, 0.66, [1.16, 0.84, 0.66], 0, 0, -0.08);
    pushColBox(pFlankD, -3.14, 2.82, 18.65, 1.12, 0.34, 0.74, 0.64, [0.94, 0.97, 1.0], 0, 0,  0.05);
    pushColBox(pFlankD, -3.26, 3.06, 18.65, 0.56, 0.18, 0.78, 0.66, [1.16, 0.84, 0.66], 0, 0,  0.07);
    // Wing walls & fallen arch keystones descending firmly into deep south gorge floor
    pushColBox(pFlankD, -6.78, -2.05, 18.65, 0.92, 4.38, 1.18, 0.55, [0.90, 0.94, 0.98]);
    pushColBox(pFlankD, -6.58,  0.34, 18.55, 0.56, 0.54, 0.76, 0.62, [1.12, 0.84, 0.68], 0.08, 0.24, -0.14);
    pushColBox(pFlankD, -6.85, -2.15, 19.65, 1.10, 3.66, 0.84, 0.52, [0.88, 0.93, 0.98], 0.12, -0.32, 0.10);
    pushColBox(pFlankD, -1.62, -2.05, 18.65, 0.92, 4.38, 1.18, 0.55, [0.90, 0.94, 0.98]);
    pushColBox(pFlankD, -1.82,  0.28, 18.75, 0.54, 0.48, 0.72, 0.62, [1.12, 0.84, 0.68], -0.06, -0.18, 0.16);
    pushColBox(pFlankD, -1.55, -2.15, 19.70, 1.08, 3.64, 0.82, 0.52, [0.88, 0.93, 0.98], -0.10, 0.28, -0.08);
    // Submerged threshold sill stones far deeper than boat keel (y = -1.16, skirted down to -4.6m)
    pushColBox(pFlankD, -4.20, -2.80, 18.65, 2.55, 3.50, 1.35, 0.52, [0.84, 0.90, 0.96]);
    applyRuinWaterWeathering(pFlankD);
    const passageFlankRuins = mkColMesh(pFlankD);

    // Moonflow-inspired Area 1.0 Landmarks (Central-West Shrine Islet, Submerged Arches, West Wreck, Lotus)
    const moonIsletStoneD = mkMeshAcc();
    const moonIsletGndD = mkMeshAcc();
    const moonIsletTrunkD = mkMeshAcc();
    const moonIsletLeafD = mkMeshAcc();
    const moonArchD = mkMeshAcc();
    const moonWreckWoodD = mkMeshAcc();
    const moonWreckPropD = mkMeshAcc();
    const moonLotusPadD = mkMeshAcc();
    const moonLotusGlowD = mkMeshAcc();

    const pushOrganicIsland = (stoneAcc, groundAcc, cx, cz, baseY, topY, rx, rz, sides = 16, seed = 1.7) => {
      const rMod = (ang, s) => 1.0 + 0.10 * Math.sin(ang * 2.0 + s) + 0.07 * Math.cos(ang * 3.0 - s * 0.8) + 0.04 * Math.sin(ang * 5.0 + s * 1.9);
      const midY = Math.min(topY - 0.18, 0.06);
      const skirtPts = [];
      const midPts = [];
      const rimPts = [];
      const capPts = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const m = rMod(ang, seed);
        const mSub = rMod(ang + 0.12, seed + 0.6);
        const c = Math.cos(ang), s = Math.sin(ang);
        skirtPts.push([cx + c * rx * 1.18 * mSub, baseY, cz + s * rz * 1.18 * mSub]);
        midPts.push([cx + c * rx * 0.96 * m, midY, cz + s * rz * 0.96 * m]);
        rimPts.push([cx + c * rx * 0.88 * m, topY, cz + s * rz * 0.88 * m]);
        capPts.push([cx + c * rx * 0.83 * m, topY + 0.02, cz + s * rz * 0.83 * m]);
      }
      const addSkirt = (low, high, uvS) => {
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          const u0 = (i / sides) * uvS * 6, u1 = ((i + 1) / sides) * uvS * 6;
          const v0 = low[i][1] * uvS, v1 = high[i][1] * uvS;
          pushTri(stoneAcc, low[i], high[j], low[j], [u0, v0], [u1, v1], [u1, v0], 0);
          pushTri(stoneAcc, low[i], high[i], high[j], [u0, v0], [u0, v1], [u1, v1], 0);
        }
      };
      addSkirt(skirtPts, midPts, 0.48);
      addSkirt(midPts, rimPts, 0.56);
      // Chamfered rocky top ledge under the inset sand cap
      const innerRock = [cx, topY + 0.005, cz];
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        pushTri(stoneAcc, innerRock, rimPts[j], rimPts[i], [0.5, 0.5], [(rimPts[j][0] - cx) * 0.25 + 0.5, (rimPts[j][2] - cz) * 0.25 + 0.5], [(rimPts[i][0] - cx) * 0.25 + 0.5, (rimPts[i][2] - cz) * 0.25 + 0.5], 0);
      }
      // Inset domed organic ground cap (zero 90-degree corners)
      const gCenter = [cx, topY + 0.09, cz];
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const uv0 = [0.5, 0.5];
        const uv1 = [(capPts[j][0] - cx) * 0.32 + 0.5, (capPts[j][2] - cz) * 0.32 + 0.5];
        const uv2 = [(capPts[i][0] - cx) * 0.32 + 0.5, (capPts[i][2] - cz) * 0.32 + 0.5];
        pushTri(groundAcc, gCenter, capPts[j], capPts[i], uv0, uv1, uv2, 0);
      }
    };

    // 1. Central-West Moonflow Shrine Islet at (-18.0, 2.0) — stepped Wild Arms hydraulic pier & grounded island
    pushOrganicIsland(moonIsletStoneD, moonIsletGndD, -18.0, 2.0, -4.4, 0.42, 3.15, 2.85, 16, 1.7);
    // Monumental 4-step submerged stone staircase descending east into water (Depth Absorption + Caustics)
    const moonIsletColD = mkColAcc();
    for (let st = 0; st < moonIsletStoneD.pos.length / 3; st++) {
      moonIsletColD.pos.push(moonIsletStoneD.pos[st * 3], moonIsletStoneD.pos[st * 3 + 1], moonIsletStoneD.pos[st * 3 + 2]);
      moonIsletColD.norm.push(moonIsletStoneD.norm[st * 3], moonIsletStoneD.norm[st * 3 + 1], moonIsletStoneD.norm[st * 3 + 2]);
      moonIsletColD.uv.push(moonIsletStoneD.uv[st * 2], moonIsletStoneD.uv[st * 2 + 1]);
      moonIsletColD.em.push(moonIsletStoneD.em[st]);
      moonIsletColD.ao.push(1.0);
      moonIsletColD.color.push(0.92, 0.94, 0.98);
    }
    [
      [-15.55,  0.04, 2.0, 1.05, 0.24, 2.05],
      [-14.80, -0.18, 2.0, 0.98, 0.24, 1.85],
      [-14.05, -0.40, 2.0, 0.90, 0.24, 1.65],
      [-13.30, -0.62, 2.0, 0.82, 0.24, 1.45]
    ].forEach(([sx, sy, sz, sw, sh, sd]) => {
      pushColBox(moonIsletColD, sx, sy, sz, sw, sh, sd, 0.60, [0.95, 0.97, 1.0]);
    });
    pushColBox(moonIsletColD, -14.45, -1.95, 2.0, 2.95, 3.10, 1.55, 0.50, [0.88, 0.92, 0.96]);
    // Flanking red sandstone stair curbs & bronze mooring rings
    pushColBox(canyonRuinSandstoneD, -14.70, 0.04, 1.04, 2.45, 0.28, 0.24, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, -0.22, 0.90);
    pushColBox(canyonRuinSandstoneD, -14.70, 0.04, 2.96, 2.45, 0.28, 0.24, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, -0.22, 0.90);
    pushColBox(canyonRuinBronzeD, -15.65, 0.24, 1.04, 0.16, 0.16, 0.28, 0.85, [0.96, 1.0, 0.95], 0, 0, 0, 0, 0.92);
    pushColBox(canyonRuinBronzeD, -15.65, 0.24, 2.96, 0.16, 0.16, 0.28, 0.85, [0.96, 1.0, 0.95], 0, 0, 0, 0, 0.92);
    // Stone shrine pedestal, engraved Filgaia stele tablet, dock lantern post, and flagpole at (-16.8, 1.6)
    pushColBox(moonIsletColD, -17.9, 0.62, 0.85, 1.32, 0.44, 1.02, 0.56, [0.96, 0.98, 1.0]);
    pushColBox(canyonRuinSandstoneD, -17.9, 0.90, 0.85, 1.12, 0.16, 0.82, 0.65, [1.0, 0.92, 0.84]);
    pushColBox(moonIsletColD, -17.9, 1.36, 0.85, 0.66, 0.78, 0.22, 0.65, [0.96, 0.98, 1.0]);
    pushColBox(canyonRuinRuneD, -17.9, 1.38, 0.97, 0.42, 0.52, 0.04, 1.0, [0.75, 1.0, 0.98], 0.52);
    pushColBox(moonIsletColD, -16.8, 2.02, 1.60, 0.14, 3.25, 0.14, 0.72, [0.96, 0.98, 1.0]);
    pushColBox(moonIsletColD, -16.8, 0.58, 1.60, 0.52, 0.36, 0.52, 0.62, [0.96, 0.98, 1.0]);
    pushColBox(moonIsletColD, -16.1, 0.92, 2.75, 0.28, 1.08, 0.28, 0.62, [0.96, 0.98, 1.0]);
    pushColBox(canyonRuinBronzeD, -16.1, 1.36, 2.75, 0.34, 0.12, 0.34, 0.85, [0.98, 1.0, 0.95]);
    pushPrism(moonLotusGlowD, -16.1, 1.52, 2.75, 0.22, 0.22, 0.08, 0.08, 0.32, 6, 0.3, 1.0, 1.0);
    pushRuinTuft(-16.1, 0.42, 1.25, 0.95);
    pushRuinTuft(-17.4, 0.44, 0.45, 0.85);
    // Ancient gnarled lakeside tree on the islet (-19.1, 0.42, 2.45)
    pushRotatedBox(moonIsletTrunkD, -19.10, 1.28, 2.45, 0.42, 1.85, 0.42, 0.08, 0.2, -0.10, 0.62);
    pushRotatedBox(moonIsletTrunkD, -18.75, 2.28, 2.25, 0.28, 1.25, 0.28, -0.15, 0.3, -0.35, 0.65);
    pushRotatedBox(moonIsletTrunkD, -19.42, 2.15, 2.65, 0.24, 1.05, 0.24, 0.22, -0.2, 0.32, 0.65);
    [
      [-18.6, 2.95, 2.15, 1.35, 0.68, 1.25],
      [-19.5, 2.78, 2.65, 1.15, 0.62, 1.10],
      [-19.0, 3.25, 2.40, 1.05, 0.56, 1.00]
    ].forEach(([lx, ly, lz, sx, sy, sz]) => {
      pushPrism(moonIsletLeafD, lx, ly, lz, sx, sz, sx * 0.68, sz * 0.68, sy, 7, lx * 0.4, 0.82);
    });

    // 2. Wild Arms Hydraulic Viaduct & Partially Collapsed Aqueduct Arches (NW & SW Spans)
    const moonArchColD = mkColAcc();
    const buildAqueductPier = (px, pz, height, tiltZ = 0, hasBronzePipe = true) => {
      // 3-tier stepped base descending down into sculpted lakebed
      const pierFootY = sampleCanyonLakebedY(px, pz) - 0.55;
      const footH = Math.max(1.30, -0.17 - pierFootY);
      pushColBox(moonArchColD, px, pierFootY + footH * 0.5, pz, 1.85, footH, 1.85, 0.48, [0.92, 0.96, 1.0]);
      pushColBox(moonArchColD, px, 0.02, pz, 1.52, 0.48, 1.52, 0.54, [0.95, 0.98, 1.0]);
      pushColBox(canyonRuinSandstoneD, px, 0.30, pz, 1.38, 0.16, 1.38, 0.62, [1.0, 0.92, 0.86]);
      // Tapered slate shaft + geometric vertical channels + sandstone collar
      const shaftH = height;
      const shaftCy = 0.38 + shaftH * 0.5;
      pushColBox(moonArchColD, px, shaftCy, pz, 1.12, shaftH, 1.12, 0.56, [0.96, 0.98, 1.0], 0, 0, 0, tiltZ);
      pushColBox(canyonRuinSandstoneD, px, 0.38 + shaftH * 0.55, pz, 1.24, 0.24, 1.24, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, tiltZ);
      // Engraved turquoise rune band facing the lake
      pushColBox(canyonRuinRuneD, px, 0.38 + shaftH * 0.36, pz + 0.57, 0.56, 0.46, 0.05, 1.0, [0.75, 1.0, 0.98], 0.55, 0, 0, tiltZ);
      pushColBox(canyonRuinRuneD, px + 0.57, 0.38 + shaftH * 0.36, pz, 0.05, 0.46, 0.56, 1.0, [0.75, 1.0, 0.98], 0.55, 0, 0, tiltZ);
      // Stepped capital & oxidized bronze hydraulic pipe collar
      pushColBox(canyonRuinSandstoneD, px, 0.38 + shaftH + 0.14, pz, 1.36, 0.26, 1.36, 0.62, [1.0, 0.94, 0.88], 0, 0, 0, tiltZ);
      pushColBox(canyonRuinBronzeD, px, 0.38 + shaftH - 0.16, pz, 1.28, 0.14, 1.28, 0.85, [0.96, 1.0, 0.95], 0, 0, 0, tiltZ);
      if (hasBronzePipe) {
        pushColBox(canyonRuinBronzeD, px + 0.68, 0.38 + shaftH * 0.72, pz, 0.64, 0.22, 0.22, 0.85, [0.95, 1.0, 0.96], 0, 0, 0, tiltZ);
      }
      pushRuinTuft(px + 0.42, 0.38, pz + 0.42, 0.9);
    };

    // NW Aqueduct Span (-24.5..-20.5, z = -9.5) — broken arch & submerged eastern stepping piers
    buildAqueductPier(-24.5, -9.5, 2.75, 0.02, true);
    buildAqueductPier(-20.5, -9.5, 2.55, -0.03, true);
    // Segmented voussoir arch stones with eroded keystone gap
    pushColBox(moonArchColD, -23.72, 2.88, -9.5, 1.32, 0.46, 0.98, 0.60, [0.98, 1.0, 1.0], 0, 0, 0, 0.46);
    pushColBox(canyonRuinSandstoneD, -23.02, 3.24, -9.5, 0.82, 0.38, 0.92, 0.65, [1.0, 0.92, 0.86], 0, 0, 0, 0.16);
    pushColBox(moonArchColD, -21.25, 2.80, -9.5, 1.28, 0.46, 0.98, 0.60, [0.98, 1.0, 1.0], 0, 0, 0, -0.48);
    // Broken cantilevered overhang & oxidized bronze tie-pipe
    pushColBox(canyonRuinBronzeD, -22.25, 2.95, -9.5, 1.35, 0.18, 0.20, 0.85, [0.96, 1.0, 0.96], 0, 0.04, 0, -0.10);
    // Engraved stone tablet leaning at the base of the NW pier
    pushColBox(moonArchColD, -20.5, 0.56, -8.52, 0.84, 0.88, 0.22, 0.64, [0.94, 0.98, 1.0], 0, -0.14, 0.18, 0);
    pushColBox(canyonRuinRuneD, -20.5, 0.58, -8.40, 0.52, 0.52, 0.04, 1.0, [0.75, 1.0, 0.98], 0.48, -0.14, 0.18, 0);
    // Submerged eastern continuation piers & flooded stairs descending toward the lagoon center
    pushColBox(moonArchColD, -18.6, -0.48, -9.5, 1.28, 0.54, 1.28, 0.54, [0.92, 0.98, 1.0]);
    pushColBox(moonArchColD, -17.1, -0.68, -9.5, 1.15, 0.48, 1.15, 0.52, [0.92, 0.98, 1.0]);
    pushColBox(moonArchColD, -15.6, -0.88, -9.5, 1.02, 0.44, 1.02, 0.50, [0.92, 0.98, 1.0]);

    // SW Aqueduct Span (-28.0..-24.0, z = 11.5) — partially collapsed hydraulic bridge & tilted pier
    buildAqueductPier(-28.0, 11.5, 2.55, 0.03, true);
    buildAqueductPier(-24.0, 11.5, 1.75, -0.09, false);
    pushColBox(moonArchColD, -27.18, 2.66, 11.5, 1.42, 0.46, 0.96, 0.60, [0.98, 1.0, 1.0], 0, 0, 0, 0.44);
    pushColBox(canyonRuinSandstoneD, -26.25, 2.94, 11.5, 0.68, 0.34, 0.88, 0.65, [1.0, 0.92, 0.86], 0, 0.04, 0, 0.12);
    // Half-collapsed eastern arch beam slanting down toward the water
    pushColBox(moonArchColD, -24.75, 1.98, 11.5, 1.18, 0.44, 0.92, 0.58, [0.96, 0.98, 1.0], 0, 0.08, 0.10, -0.62);
    // Submerged stepped pier stubs continuing east under water
    pushColBox(moonArchColD, -22.2, -0.46, 11.5, 1.18, 0.52, 1.18, 0.52, [0.92, 0.98, 1.0]);
    pushColBox(moonArchColD, -20.6, -0.68, 11.5, 1.04, 0.46, 1.04, 0.50, [0.92, 0.98, 1.0]);

    // 3. Weathered Half-Sunken Wooden Skiff & Crates along West Bank (-33.0, -11.5)
    pushRotatedBox(moonWreckWoodD, -33.0, 0.02, -11.5, 1.25, 0.34, 3.10, 0.18, 0.48, 0.24, 0.58);
    pushRotatedBox(moonWreckWoodD, -33.55, 0.28, -11.2, 0.14, 0.48, 2.80, 0.18, 0.48, 0.34, 0.62);
    pushRotatedBox(moonWreckWoodD, -32.45, 0.06, -11.8, 0.14, 0.42, 2.80, 0.18, 0.48, 0.14, 0.54);
    // Crates & barrel partially submerged nearby
    pushRotatedBox(moonWreckPropD, -31.8, 0.02, -10.2, 0.64, 0.64, 0.64, 0.12, 0.42, -0.14, 0.62);
    pushRotatedBox(moonWreckPropD, -34.2, 0.12, -12.6, 0.58, 0.58, 0.58, -0.08, -0.35, 0.16, 0.64);
    pushPrism(moonWreckPropD, -32.2, -0.12, -12.8, 0.34, 0.34, 0.30, 0.30, 0.72, 8, 0.2, 0.60);

    // 4. Bioluminescent Moonflow Lotus Pads & Blossoms around Islet, Arches, Wreck & Shallow Coves
    [
      [-15.2, 4.1, 0.55], [-15.8, 4.7, 0.42], [-20.6, 3.8, 0.50], [-21.1, 0.3, 0.46],
      [-16.4, -0.6, 0.44], [-22.4, -8.1, 0.52], [-23.1, -10.9, 0.48], [-19.4, -8.8, 0.44],
      [-26.2, 10.1, 0.50], [-25.5, 12.8, 0.46], [-31.2, -11.0, 0.48], [-32.0, -9.4, 0.42],
      // Shallow shoreline & reed cove clusters
      [-2.1, -13.1, 0.52], [-2.8, -13.8, 0.44], [-1.6, -12.4, 0.40],
      [-1.5, 8.7, 0.50], [-2.2, 9.4, 0.44], [-1.9, 10.1, 0.38],
      [-2.5, 14.1, 0.52], [-3.2, 14.8, 0.42], [-9.1, 14.6, 0.50], [-9.8, 15.2, 0.42]
    ].forEach(([lx, lz, lr], li) => {
      pushPrism(moonLotusPadD, lx, 0.025, lz, lr, lr * 0.92, lr, lr * 0.92, 0.03, 7, li * 0.9, 0.85);
      if (li % 2 === 0) {
        pushPrism(moonLotusGlowD, lx, 0.055, lz, 0.14, 0.14, 0.04, 0.04, 0.18, 5, li * 0.7, 1.0, 1.0);
      }
    });

    applyRuinWaterWeathering(moonIsletColD);
    applyRuinWaterWeathering(moonArchColD);
    const canyonMoonIsletStone = mkColMesh(moonIsletColD);
    const canyonMoonIsletGround = createMesh(moonIsletGndD.pos, moonIsletGndD.norm, moonIsletGndD.uv, moonIsletGndD.em);
    const canyonMoonIsletTrunk = createMesh(moonIsletTrunkD.pos, moonIsletTrunkD.norm, moonIsletTrunkD.uv, moonIsletTrunkD.em);
    const canyonMoonIsletLeaves = createMesh(moonIsletLeafD.pos, moonIsletLeafD.norm, moonIsletLeafD.uv, moonIsletLeafD.em);
    const canyonMoonArches = mkColMesh(moonArchColD);
    const canyonMoonWreckWood = createMesh(moonWreckWoodD.pos, moonWreckWoodD.norm, moonWreckWoodD.uv, moonWreckWoodD.em);
    const canyonMoonWreckProps = createMesh(moonWreckPropD.pos, moonWreckPropD.norm, moonWreckPropD.uv, moonWreckPropD.em);
    const canyonMoonLotusPads = createMesh(moonLotusPadD.pos, moonLotusPadD.norm, moonLotusPadD.uv, moonLotusPadD.em);
    const canyonMoonLotusGlow = createMesh(moonLotusGlowD.pos, moonLotusGlowD.norm, moonLotusGlowD.uv, moonLotusGlowD.em);

    const relicCrystal = createMesh(relicCrystD.pos, relicCrystD.norm, relicCrystD.uv, relicCrystD.em);
    const relicRing = createMesh(relicRingD.pos, relicRingD.norm, relicRingD.uv, relicRingD.em);

    // =========================================================================
    // Bloco 4 — Recurso Madeira Velha & Casa do Jogador (HOUSE_LOT)
    // =========================================================================

    // 4.1 oldWoodPile: pilha local centrada em (0,0,0), base y=0, altura ~0.42m, largura ~0.78m
    const woodPileD = mkMeshAcc();
    // Base layer (3 weathered planks)
    pushBox(woodPileD,  0.00, 0.045, -0.18, 0.76, 0.09, 0.16, 0.72);
    pushBox(woodPileD, -0.01, 0.045,  0.00, 0.78, 0.09, 0.17, 0.75);
    pushBox(woodPileD,  0.01, 0.045,  0.18, 0.74, 0.09, 0.16, 0.70);
    // Middle layer (2 planks slightly staggered)
    pushRotatedBox(woodPileD, -0.02, 0.145, -0.09, 0.74, 0.09, 0.16, 0.0,  0.05,  0.01, 0.74);
    pushRotatedBox(woodPileD,  0.02, 0.145,  0.10, 0.72, 0.09, 0.16, 0.0, -0.04, -0.01, 0.72);
    // Top layer (angled weathered plank + short top piece)
    pushRotatedBox(woodPileD,  0.00, 0.250,  0.00, 0.70, 0.09, 0.18, 0.01, 0.07, -0.02, 0.78);
    pushRotatedBox(woodPileD, -0.03, 0.340, -0.01, 0.44, 0.08, 0.15, 0.0, -0.10,  0.02, 0.76);
    // Rope / bronze binding straps wrapping the pile (height reaches ~0.42m)
    [-0.21, 0.21].forEach((bx) => {
      pushBox(woodPileD, bx, 0.16,  0.275, 0.045, 0.30, 0.035, 0.92, 0.04);
      pushBox(woodPileD, bx, 0.16, -0.275, 0.045, 0.30, 0.035, 0.92, 0.04);
      pushBox(woodPileD, bx, 0.31,  0.00,  0.045, 0.04, 0.57,  0.92, 0.04);
      pushBox(woodPileD, bx, 0.02,  0.00,  0.045, 0.03, 0.57,  0.92, 0.04);
      // Small bronze buckle/knot on top edge
      pushBox(woodPileD, bx, 0.395, 0.00,  0.06,  0.05, 0.06,  0.95, 0.06);
    });
    const oldWoodPile = createMesh(woodPileD.pos, woodPileD.norm, woodPileD.uv, woodPileD.em);

    // 4.2 Casa do Jogador — Arquitetura Progressiva Velho Oeste (Nv.1 Cabana de Fronteira -> Nv.2 Posto & Sótão de Cristais)
    const hStoneD = mkMeshAcc();
    const hFloorD = mkColAcc();
    const hWallsD = mkColAcc();
    const hPeelD  = mkColAcc();
    const hRoofD  = mkMeshAcc();
    const hDoorD  = mkMeshAcc();
    const hWindowD = mkMeshAcc();
    const hChimneyD = mkColAcc();
    const hPropsD = mkColAcc();

    const hCX = 15.70, hY0 = 1.31, hYDeck = 1.50;
    const hWallTop = 3.36, hRidgeY = 4.48, hWallCZ = 5.725;

    // 1. Stone Foundation Plinth, Porch Piers & 3 Carved Sandstone Steps (preserved at x=15.25, z=3.22..3.68)
    pushBox(hStoneD, hCX, 1.40, hWallCZ, 3.84, 0.22, 3.48, 0.62);
    pushBox(hStoneD, 15.25, 1.35, 3.24, 1.28, 0.08, 0.22, 0.68);
    pushBox(hStoneD, 15.25, 1.40, 3.45, 1.28, 0.14, 0.22, 0.68);
    pushBox(hStoneD, 15.25, 1.45, 3.66, 1.28, 0.20, 0.22, 0.68);
    [[15.25, 2.98, 1.14, 0.24], [15.05, 2.66, 0.94, 0.24], [14.78, 2.34, 0.84, 0.24]].forEach(([sx, sz, sw, sd]) => {
      pushBox(hStoneD, sx, 1.324, sz, sw, 0.030, sd, 0.68);
    });
    [[13.84, 3.82], [14.60, 3.82], [15.90, 3.82], [17.56, 3.82], [13.84, 7.52], [17.56, 7.52]].forEach(([px, pz]) => {
      pushBox(hStoneD, px, 1.42, pz, 0.30, 0.22, 0.30, 0.78);
    });
    pushBox(hStoneD, 17.65, 1.47, 5.70, 0.50, 0.32, 0.50, 0.72); // Stone chimney pedestal

    // 2. Front Porch Deck, Chamfered Columns, 45deg Knee-Braces, Exposed Porch Rafters & Balustrade
    pushColBox(hFloorD, hCX, (hY0 + hYDeck) * 0.5 + 0.02, 5.625, 4.10, hYDeck - hY0, 3.86, 0.72, [0.92, 0.84, 0.74], 0, 0, 0, 0, 0.85);
    pushColBox(hFloorD, hCX, 1.49, 3.71, 4.18, 0.06, 0.09, 0.85, [0.84, 0.74, 0.64]);
    pushColBox(hFloorD, hCX, 1.49, 7.54, 4.18, 0.06, 0.09, 0.85, [0.84, 0.74, 0.64]);
    [13.84, 17.56].forEach((px) => {
      pushColBox(hFloorD, px, 2.38, 3.82, 0.15, 1.72, 0.15, 0.75, [0.96, 0.88, 0.76]);
      // Knee braces tying porch columns cleanly into overhead header beam
      const dir = px < hCX ? 1 : -1;
      pushColBox(hFloorD, px + dir * 0.22, 3.04, 3.82, 0.40, 0.09, 0.09, 0.75, [0.88, 0.78, 0.66], 0, 0, 0, -dir * 0.76);
    });
    pushColBox(hFloorD, hCX, 3.24, 3.82, 3.92, 0.14, 0.15, 0.78, [0.94, 0.85, 0.74]);
    // Exposed sloped porch rafters visibly carrying porch awning from main wall (z=4.12) out to beam (z=3.70)
    [13.95, 14.65, 15.35, 16.05, 16.75, 17.45].forEach((rx) => {
      pushColBox(hFloorD, rx, 3.30, 3.90, 0.08, 0.09, 0.56, 0.78, [0.88, 0.78, 0.66], 0, -0.26, 0, 0);
    });
    // Porch railings flanking front steps
    pushColBox(hFloorD, 14.23, 2.22, 3.82, 0.80, 0.075, 0.10, 0.78, [0.95, 0.87, 0.75]);
    pushColBox(hFloorD, 14.23, 1.62, 3.82, 0.80, 0.055, 0.08, 0.76, [0.88, 0.78, 0.66]);
    pushColBox(hFloorD, 14.60, 1.92, 3.82, 0.12, 0.82, 0.12, 0.76, [0.92, 0.82, 0.70]);
    [14.04, 14.23, 14.42].forEach(bx => pushColBox(hFloorD, bx, 1.92, 3.82, 0.055, 0.56, 0.055, 0.74, [0.96, 0.88, 0.76]));
    pushColBox(hFloorD, 16.72, 2.22, 3.82, 1.70, 0.075, 0.10, 0.78, [0.95, 0.87, 0.75]);
    pushColBox(hFloorD, 16.72, 1.62, 3.82, 1.70, 0.055, 0.08, 0.76, [0.88, 0.78, 0.66]);
    pushColBox(hFloorD, 15.90, 1.92, 3.82, 0.12, 0.82, 0.12, 0.76, [0.92, 0.82, 0.70]);
    [16.14, 16.38, 16.62, 16.86, 17.10, 17.34].forEach(bx => pushColBox(hFloorD, bx, 1.92, 3.82, 0.055, 0.56, 0.055, 0.74, [0.96, 0.88, 0.76]));
    [13.84, 17.56].forEach(sx => {
      pushColBox(hFloorD, sx, 2.22, 3.96, 0.08, 0.06, 0.30, 0.78, [0.94, 0.86, 0.74]);
      pushColBox(hFloorD, sx, 1.62, 3.96, 0.06, 0.05, 0.30, 0.76, [0.88, 0.78, 0.66]);
    });

    // 3. Cabin Walls, Structural Timbers & Authentic Stepped Wild-West False-Front Silhouette
    pushColBox(hWallsD, hCX, (hYDeck + hWallTop) * 0.5, hWallCZ, 3.60, hWallTop - hYDeck, 3.25, 0.68, [1.0, 0.96, 0.90]);
    // Stepped Wild West false-front parapet wall rising cleanly above porch roof (z = 4.02)
    pushColBox(hWallsD, hCX, 3.66, 4.03, 3.64, 0.64, 0.14, 0.70, [0.98, 0.92, 0.84]);
    pushColBox(hWallsD, hCX, 4.10, 4.03, 2.02, 0.36, 0.14, 0.70, [1.02, 0.95, 0.86]);
    // Exposed vertical structural posts, horizontal waist girts & header beams
    [[13.90, 4.10], [17.50, 4.10], [13.90, 7.35], [17.50, 7.35], [14.68, 4.03], [16.72, 4.03]].forEach(([px, pz]) => {
      const top = pz < 4.06 ? 4.30 : hWallTop + 0.04;
      pushColBox(hWallsD, px, (hYDeck + top) * 0.5, pz, 0.15, top - hYDeck, 0.15, 0.80, [0.76, 0.64, 0.52]);
    });
    pushColBox(hWallsD, hCX, hYDeck + 0.38, hWallCZ, 3.72, 0.08, 3.36, 0.82, [0.74, 0.62, 0.50]);
    pushColBox(hWallsD, hCX, hWallTop - 0.04, hWallCZ, 3.72, 0.11, 3.36, 0.82, [0.74, 0.62, 0.50]);
    pushColBox(hWallsD, hCX, 4.30, 4.01, 2.16, 0.10, 0.20, 0.85, [0.72, 0.60, 0.48]); // False-front center cornice cap
    pushColBox(hWallsD, 14.30, 3.98, 4.01, 0.86, 0.09, 0.18, 0.85, [0.72, 0.60, 0.48]); // Left shoulder cornice cap
    pushColBox(hWallsD, 17.10, 3.98, 4.01, 0.86, 0.09, 0.18, 0.85, [0.72, 0.60, 0.48]); // Right shoulder cornice cap
    // Triangular side gables
    const gZ0 = 4.10, gZ1 = 7.35, gY0 = hWallTop, gY1 = hRidgeY - 0.06;
    [{ x: 13.90, flip: true }, { x: 17.50, flip: false }].forEach(({ x, flip }) => {
      const pA = [x, gY0, gZ0], pB = [x, gY0, gZ1], pC = [x, gY1, hWallCZ];
      const start = hWallsD.pos.length / 3;
      if (flip) pushTri(hWallsD, pB, pA, pC, [0, 0.8], [1.6, 0.8], [0.8, 0]);
      else pushTri(hWallsD, pA, pB, pC, [0, 0.8], [1.6, 0.8], [0.8, 0]);
      for (let i = start; i < hWallsD.pos.length / 3; i++) { hWallsD.ao.push(0.90); hWallsD.color.push(0.94, 0.88, 0.80); }
    });

    // 4. Localized Peeling-Paint Western Trim: Faded Dado Boards, Window Shutters & False-Front Signboard
    pushColBox(hPeelD, hCX, hYDeck + 0.19, hWallCZ, 3.66, 0.36, 3.31, 0.65, [0.94, 0.82, 0.68]); // Painted lower wainscot dado
    pushColBox(hPeelD, hCX, 3.68, 3.94, 1.76, 0.40, 0.04, 0.75, [0.96, 0.86, 0.72]); // Western signboard panel on false-front
    // Shutters flanking front window (16.55) & west window (13.88, 5.70)
    [16.03, 17.07].forEach((sx) => pushColBox(hPeelD, sx, 2.40, 4.05, 0.20, 0.66, 0.05, 0.85, [0.76, 0.64, 0.56]));
    [5.18, 6.22].forEach((sz) => pushColBox(hPeelD, 13.85, 2.40, sz, 0.05, 0.66, 0.20, 0.85, [0.76, 0.64, 0.56]));

    // 5. Aged Shingle/Plank Gable Roof + Front Porch Roof Extension + Exposed King-Post Gable Trusses
    const rLenX = 4.52, rFrontZ = 3.60, rBackZ = 7.93, rEaveY = 3.22;
    const rDz = hWallCZ - rFrontZ, rDy = hRidgeY - rEaveY;
    const rSlopeLen = Math.hypot(rDz, rDy), rPitch = Math.atan2(rDy, rDz);
    pushRotatedBox(hRoofD, hCX, (hRidgeY + rEaveY) * 0.5, (rFrontZ + hWallCZ) * 0.5, rLenX, 0.13, rSlopeLen, -rPitch, 0, 0, 0.88);
    pushRotatedBox(hRoofD, hCX, (hRidgeY + rEaveY) * 0.5, (rBackZ + hWallCZ) * 0.5,  rLenX, 0.13, rSlopeLen,  rPitch, 0, 0, 0.88);
    // Porch sloped timber/shingle roof plane above front deck (z = 3.62..4.12)
    pushRotatedBox(hRoofD, hCX, 3.31, 3.86, 4.18, 0.09, 0.62, -0.26, 0, 0, 0.86);
    pushBox(hRoofD, hCX, hRidgeY + 0.04, hWallCZ, rLenX + 0.10, 0.16, 0.24, 0.88);
    pushBox(hRoofD, 13.40, hRidgeY + 0.10, hWallCZ, 0.12, 0.24, 0.18, 0.90);
    pushBox(hRoofD, 18.00, hRidgeY + 0.10, hWallCZ, 0.12, 0.24, 0.18, 0.90);
    pushBox(hRoofD, hCX, rEaveY - 0.02, rBackZ + 0.01, rLenX + 0.04, 0.09, 0.08, 0.86);
    [13.48, 17.92].forEach((fx) => {
      pushRotatedBox(hRoofD, fx, (hRidgeY + rEaveY) * 0.5, (rFrontZ + hWallCZ) * 0.5, 0.08, 0.20, rSlopeLen + 0.04, -rPitch, 0, 0, 0.86);
      pushRotatedBox(hRoofD, fx, (hRidgeY + rEaveY) * 0.5, (rBackZ + hWallCZ) * 0.5,  0.08, 0.20, rSlopeLen + 0.04,  rPitch, 0, 0, 0.86);
    });
    [13.87, 17.53].forEach((gx) => {
      pushBox(hRoofD, gx, 3.62, hWallCZ, 0.075, 0.09, 2.20, 0.84);
      pushBox(hRoofD, gx, 3.98, hWallCZ, 0.075, 0.72, 0.09, 0.84);
    });

    // 6. Framed Oak Door with Hinges, Escutcheon, Kickplate & Brass Doorknob (15.25, 4.08)
    pushBox(hDoorD, 15.25, 2.18, 4.08, 0.80, 1.38, 0.08, 0.78);
    pushBox(hDoorD, 15.25, 2.50, 4.035, 0.62, 0.48, 0.03, 0.84);
    pushBox(hDoorD, 15.25, 1.88, 4.035, 0.62, 0.48, 0.03, 0.84);
    pushBox(hDoorD, 14.80, 2.20, 4.055, 0.11, 1.46, 0.11, 0.70);
    pushBox(hDoorD, 15.70, 2.20, 4.055, 0.11, 1.46, 0.11, 0.70);
    pushBox(hDoorD, 15.25, 2.92, 4.045, 1.06, 0.12, 0.13, 0.72);
    // Brass doorknob, keyhole plate, long T-strap hinges & brass kickplate (on hChimneyD bronze/brass metal)
    pushColBox(hChimneyD, 15.53, 2.12, 3.99, 0.08, 0.08, 0.09, 0.95, [1.06, 0.92, 0.56], 0.08);
    pushColBox(hChimneyD, 15.53, 2.08, 4.02, 0.05, 0.15, 0.02, 0.95, [0.98, 0.84, 0.50]);
    pushColBox(hChimneyD, 15.04, 2.56, 4.02, 0.36, 0.05, 0.03, 0.94, [0.78, 0.68, 0.48]);
    pushColBox(hChimneyD, 14.86, 2.56, 4.01, 0.04, 0.13, 0.04, 0.94, [0.82, 0.72, 0.50]);
    pushColBox(hChimneyD, 15.04, 1.82, 4.02, 0.36, 0.05, 0.03, 0.94, [0.78, 0.68, 0.48]);
    pushColBox(hChimneyD, 14.86, 1.82, 4.01, 0.04, 0.13, 0.04, 0.94, [0.82, 0.72, 0.50]);
    pushColBox(hChimneyD, 15.25, 1.56, 4.03, 0.72, 0.11, 0.025, 0.94, [0.96, 0.82, 0.48]);
    // Brass fishhook crest on false-front signboard
    pushColBox(hChimneyD, 15.70, 3.68, 3.91, 0.44, 0.07, 0.04, 0.95, [1.04, 0.88, 0.46]);
    pushColBox(hChimneyD, 15.70, 3.74, 3.91, 0.12, 0.24, 0.04, 0.95, [1.04, 0.88, 0.46]);

    // 7. Warm Interior-Mapped Windows + Overhead Porch Lantern
    pushBox(hWindowD, 16.55, 2.40, 4.07, 0.72, 0.62, 0.05, 1.0, 1.0);
    pushBox(hWindowD, 15.82, 2.84, 3.82, 0.12, 0.16, 0.12, 1.0, 1.0);
    pushBox(hWindowD, 16.55, 2.75, 4.045, 0.88, 0.08, 0.09, 0.78);
    pushBox(hWindowD, 16.55, 2.04, 4.035, 0.92, 0.09, 0.12, 0.78);
    pushBox(hWindowD, 16.16, 2.40, 4.045, 0.08, 0.70, 0.09, 0.78);
    pushBox(hWindowD, 16.94, 2.40, 4.045, 0.08, 0.70, 0.09, 0.78);
    pushBox(hWindowD, 16.55, 2.40, 4.038, 0.05, 0.62, 0.06, 0.80);
    pushBox(hWindowD, 16.55, 2.40, 4.038, 0.72, 0.05, 0.06, 0.80);
    // West wall window
    pushBox(hWindowD, 13.88, 2.40, 5.70, 0.05, 0.62, 0.72, 1.0, 1.0);
    pushBox(hWindowD, 13.855, 2.75, 5.70, 0.09, 0.08, 0.88, 0.78);
    pushBox(hWindowD, 13.845, 2.04, 5.70, 0.12, 0.09, 0.92, 0.78);
    pushBox(hWindowD, 13.855, 2.40, 5.31, 0.09, 0.70, 0.08, 0.78);
    pushBox(hWindowD, 13.855, 2.40, 6.09, 0.09, 0.70, 0.08, 0.78);
    pushBox(hWindowD, 13.848, 2.40, 5.70, 0.06, 0.62, 0.05, 0.80);
    pushBox(hWindowD, 13.848, 2.40, 5.70, 0.06, 0.05, 0.72, 0.80);

    // 8. Personal Fisherman Details, Organized Crates, Tools, Porch Bench & Chimney Pipe
    // Water barrel (left of steps), wooden tackle crate (right of steps), porch bench & herb planter
    pushColPrism(hPropsD, 14.18, 1.31, 3.44, 0.21, 0.21, 0.18, 0.18, 0.44, 8, 0.2, 0.72, [0.84, 0.68, 0.52]);
    pushColBox(hPropsD, 14.18, 1.76, 3.44, 0.32, 0.04, 0.32, 0.76, [0.92, 0.78, 0.62]);
    pushColBox(hPropsD, 16.32, 1.44, 3.46, 0.44, 0.26, 0.30, 0.70, [0.86, 0.74, 0.58]);
    pushColBox(hPropsD, 16.32, 1.58, 3.46, 0.48, 0.04, 0.34, 0.78, [0.94, 0.82, 0.66]);
    pushColBox(hPropsD, 16.88, 1.67, 3.96, 0.86, 0.05, 0.24, 0.76, [0.92, 0.80, 0.66]);
    pushColBox(hPropsD, 16.52, 1.57, 3.96, 0.08, 0.18, 0.18, 0.70, [0.80, 0.68, 0.54]);
    pushColBox(hPropsD, 17.24, 1.57, 3.96, 0.08, 0.18, 0.18, 0.70, [0.80, 0.68, 0.54]);
    pushColBox(hPropsD, 16.55, 1.94, 4.00, 0.84, 0.13, 0.16, 0.74, [0.82, 0.68, 0.54]);
    pushColBox(hPropsD, 16.55, 1.99, 4.00, 0.76, 0.05, 0.12, 0.50, [0.46, 0.66, 0.34]); // Herb greenery
    // Leaning bamboo fishing rod with reel in porch corner (17.34, 3.96) + wicker creel on left rail (14.28, 3.74)
    pushColBox(hPropsD, 17.36, 2.22, 3.94, 0.036, 1.48, 0.036, 0.8, [0.96, 0.84, 0.54], 0, 0.14, 0, -0.10);
    pushColBox(hChimneyD, 17.33, 1.88, 3.92, 0.07, 0.07, 0.07, 0.94, [0.95, 0.80, 0.44]); // Brass reel on rod
    pushColBox(hPropsD, 14.26, 1.96, 3.73, 0.24, 0.22, 0.15, 0.8, [0.92, 0.74, 0.46]); // Wicker creel basket
    pushColBox(hPropsD, 14.26, 2.08, 3.73, 0.26, 0.04, 0.17, 0.8, [0.76, 0.46, 0.30]);
    // Hanging red-white fishing bobber float on rail + fisherman's brimmed hat sitting on porch bench + landing net beside barrel
    pushColBox(hPropsD, 14.48, 1.92, 3.73, 0.06, 0.07, 0.06, 1.0, [0.95, 0.24, 0.18]);
    pushColBox(hPropsD, 16.96, 1.72, 3.95, 0.22, 0.03, 0.22, 0.8, [0.58, 0.38, 0.26]); // Hat brim on bench
    pushColBox(hPropsD, 16.96, 1.77, 3.95, 0.13, 0.07, 0.13, 0.8, [0.64, 0.42, 0.28]); // Hat crown
    // Landing net & spare stacked planks beside west eave (13.68, 6.25) + carpenter's saw leaning against front crate
    pushColBox(hPropsD, 14.48, 1.82, 3.95, 0.035, 0.68, 0.035, 0.8, [0.88, 0.74, 0.56], 0, 0.12, 0, 0.18);
    pushColBox(hPropsD, 14.40, 2.15, 3.95, 0.18, 0.18, 0.03, 0.8, [0.78, 0.76, 0.70]);
    pushColBox(hChimneyD, 16.50, 1.66, 3.44, 0.025, 0.38, 0.11, 0.92, [0.76, 0.80, 0.84], 0, 0.18, 0.10, -0.24); // Carpenter hand saw
    pushColBox(hPropsD, 16.46, 1.84, 3.42, 0.04, 0.09, 0.10, 0.8, [0.76, 0.46, 0.28]); // Saw handle
    [0, 0.095].forEach((oy, li) => {
      pushColBox(hPropsD, 13.70, 1.40 + oy, 6.55, 0.34, 0.08, 1.15, 0.72, [0.96 - li * 0.06, 0.86, 0.72]);
    });
    // Hanging porch lantern iron rig, barrel hoops & full east metal stovepipe chimney
    pushColBox(hChimneyD, 15.82, 3.06, 3.82, 0.03, 0.22, 0.03, 0.88, [0.68, 0.66, 0.64]);
    pushColBox(hChimneyD, 15.82, 2.94, 3.82, 0.18, 0.05, 0.18, 0.92, [0.78, 0.72, 0.62]);
    pushColBox(hChimneyD, 15.82, 2.74, 3.82, 0.14, 0.04, 0.14, 0.92, [0.78, 0.72, 0.62]);
    pushColPrism(hChimneyD, 14.18, 1.39, 3.44, 0.215, 0.215, 0.21, 0.21, 0.035, 8, 0.2, 0.92, [0.74, 0.72, 0.70]);
    pushColPrism(hChimneyD, 14.18, 1.62, 3.44, 0.195, 0.195, 0.19, 0.19, 0.035, 8, 0.2, 0.92, [0.74, 0.72, 0.70]);
    pushColPrism(hChimneyD, 17.65, 1.56, 5.70, 0.15, 0.15, 0.145, 0.145, 2.90, 8, 0.2, 0.88, [0.76, 0.72, 0.68]);
    pushColBox(hChimneyD, 17.535, 2.35, 5.70, 0.25, 0.24, 0.24, 0.90, [0.74, 0.70, 0.66]);
    pushColBox(hChimneyD, 17.50,  2.35, 5.70, 0.06, 0.32, 0.32, 0.95, [0.94, 0.84, 0.56], 0.04);
    [2.02, 2.74, 3.44, 4.10].forEach((by) => {
      pushColPrism(hChimneyD, 17.65, by, 5.70, 0.175, 0.175, 0.175, 0.175, 0.075, 8, 0.2, 0.95, [0.96, 0.86, 0.52], 0.06);
      if (by > 2.5 && by < 3.6) {
        pushColBox(hChimneyD, 17.54, by + 0.037, 5.70, 0.16, 0.055, 0.18, 0.95, [0.96, 0.86, 0.52], 0.05);
      }
    });
    [[-0.10, -0.10], [0.10, -0.10], [-0.10, 0.10], [0.10, 0.10]].forEach(([ox, oz]) => {
      pushColBox(hChimneyD, 17.65 + ox, 4.505, 5.70 + oz, 0.03, 0.11, 0.03, 0.90, [0.78, 0.74, 0.70]);
    });
    pushColPrism(hChimneyD, 17.65, 4.55, 5.70, 0.27, 0.27, 0.05, 0.05, 0.10, 8, 0.2, 0.92, [0.80, 0.74, 0.68]);

    // 9. LEVEL 2 ARCHITECTURAL EXPANSION (houseLv >= 2): Upper Watchtower Dormer Loft + Covered East Workshop Wing + Spinning Weathervane
    const h2StoneD  = mkMeshAcc();
    const h2WallsD  = mkColAcc();
    const h2RoofD   = mkMeshAcc();
    const h2WindowD = mkMeshAcc();
    const h2MetalD  = mkColAcc();
    const hVaneD    = mkColAcc();

    // Extended sandstone foundation apron on East Workshop Wing (x: 17.50..18.42, z: 4.35..6.95)
    pushBox(h2StoneD, 17.96, 1.41, 5.65, 0.96, 0.22, 2.66, 0.68);
    // East Workshop Wing timber posts, framing wall, workbench, anvil & corrugated raline roof
    pushColBox(h2WallsD, 17.95, 2.15, 5.65, 0.86, 1.38, 2.48, 0.68, [0.92, 0.96, 1.02]);
    [[18.38, 4.42], [18.38, 6.88]].forEach(([wx, wz]) => {
      pushColBox(h2WallsD, wx, 2.25, wz, 0.13, 1.62, 0.13, 0.8, [0.74, 0.68, 0.62]);
    });
    pushRotatedBox(h2RoofD, 18.02, 3.06, 5.65, 1.18, 0.11, 2.86, 0, 0, -0.34, 0.88);
    pushBox(h2WindowD, 18.39, 2.28, 5.15, 0.04, 0.56, 0.64, 1.0, 1.0); // Workshop luminous window (+X)
    pushBox(h2WindowD, 18.00, 2.28, 4.40, 0.54, 0.52, 0.04, 1.0, 1.0); // Workshop front window (-Z)
    // Upper Watchtower Loft / Dormer rising above main roof ridge (x: 14.88..16.52, y: 3.92..5.18, z: 4.75..6.45)
    pushColBox(h2WallsD, hCX, 4.54, 5.60, 1.64, 1.24, 1.70, 0.70, [0.94, 0.98, 1.04]);
    [[14.90, 4.77], [16.50, 4.77], [14.90, 6.43], [16.50, 6.43]].forEach(([lx, lz]) => {
      pushColBox(h2WallsD, lx, 4.56, lz, 0.13, 1.28, 0.13, 0.82, [0.74, 0.66, 0.56]);
    });
    pushRotatedBox(h2RoofD, hCX - 0.46, 5.34, 5.60, 1.08, 0.11, 1.98, 0, 0, 0.44, 0.90);
    pushRotatedBox(h2RoofD, hCX + 0.46, 5.34, 5.60, 1.08, 0.11, 1.98, 0, 0, -0.44, 0.90);
    pushBox(h2RoofD, hCX, 5.58, 5.60, 0.20, 0.12, 2.04, 0.92);
    // Upper loft crystal-lit lookout window (-Z & +Z) + small front balcony overhang
    pushBox(h2WindowD, hCX, 4.62, 4.74, 0.72, 0.56, 0.05, 1.0, 1.0);
    pushBox(h2WindowD, hCX, 4.62, 6.46, 0.62, 0.50, 0.05, 1.0, 1.0);
    pushColBox(h2WallsD, hCX, 4.02, 4.55, 1.38, 0.08, 0.42, 0.8, [0.84, 0.78, 0.72]);
    // Copper conduits, reinforced eave straps, workshop exhaust vent & roof weathervane spindle
    pushColBox(h2MetalD, hCX, 5.68, 5.60, 0.08, 0.42, 0.08, 0.95, [0.96, 0.86, 0.58]); // Weathervane post (base of rotating vane)
    pushColBox(h2MetalD, 17.56, 3.24, 4.60, 0.12, 1.25, 0.12, 0.92, [0.76, 0.88, 0.82]); // Runic copper conduit pipe
    pushColBox(h2MetalD, 18.04, 3.22, 6.45, 0.22, 0.90, 0.22, 0.90, [0.78, 0.78, 0.76]); // East wing vent stack
    pushColBox(h2MetalD, 18.04, 3.70, 6.45, 0.34, 0.06, 0.34, 0.92, [0.84, 0.82, 0.78]); // Vent cap
    // Porch crystal sconces flanking Level 2 entrance
    [14.55, 15.95].forEach((cx) => {
      pushColBox(h2MetalD, cx, 2.38, 4.00, 0.12, 0.24, 0.12, 0.95, [0.96, 0.88, 0.56]);
    });
    // Spinning Level 2 copper weathervane (local pivot (0,0,0) -> mounted at (15.70, 5.88, 5.60))
    pushColBox(hVaneD, 0, 0, 0, 0.72, 0.035, 0.035, 0.95, [1.04, 0.88, 0.46]);
    pushColBox(hVaneD, 0.30, 0.03, 0, 0.16, 0.18, 0.02, 0.95, [0.92, 0.74, 0.42]); // Tail vane fin
    pushColBox(hVaneD, -0.34, 0, 0, 0.10, 0.09, 0.03, 0.95, [1.08, 0.94, 0.52]); // Arrow pointer

    const houseStone   = createMesh(hStoneD.pos, hStoneD.norm, hStoneD.uv, hStoneD.em, null, buildBaseAo(hStoneD, 1.31, 0.28, 0.62));
    const houseFloor   = mkColMesh(hFloorD);
    const houseWalls   = mkColMesh(hWallsD);
    const housePeelTrim = mkColMesh(hPeelD);
    const houseRoof    = createMesh(hRoofD.pos, hRoofD.norm, hRoofD.uv, hRoofD.em);
    const houseDoor    = createMesh(hDoorD.pos, hDoorD.norm, hDoorD.uv, hDoorD.em, null, buildBaseAo(hDoorD, 1.48, 0.34, 0.68, 3.10));
    const houseWindow  = createMesh(hWindowD.pos, hWindowD.norm, hWindowD.uv, hWindowD.em);
    const houseChimney = mkColMesh(hChimneyD);
    const houseProps   = mkColMesh(hPropsD);
    const houseLv2Stone = createMesh(h2StoneD.pos, h2StoneD.norm, h2StoneD.uv, h2StoneD.em, null, buildBaseAo(h2StoneD, 1.31, 0.26, 0.64));
    const houseLv2Walls = mkColMesh(h2WallsD);
    const houseLv2Roof  = createMesh(h2RoofD.pos, h2RoofD.norm, h2RoofD.uv, h2RoofD.em);
    const houseLv2Window = createMesh(h2WindowD.pos, h2WindowD.norm, h2WindowD.uv, h2WindowD.em);
    const houseLv2Metal = mkColMesh(h2MetalD);
    const houseWeathervane = mkColMesh(hVaneD);

    // ─── PROGRESSIVE TOWN BUILDING: BAIT SHOP (Levels 0..3, local origin (0,0,0), +Z facing road) ───
    // Level 0: Open surveyed plot with corner stakes, hemp twine ropes & front plot sign
    const bs0WoodD = mkColAcc();
    const bs0RopeD = mkColAcc();
    const bs0SignD = mkColAcc();
    [[-1.65, -0.78], [1.65, -0.78], [-1.65, 0.78], [1.65, 0.78]].forEach(([sx, sz]) => {
      pushColBox(bs0WoodD, sx, 0.24, sz, 0.11, 0.48, 0.11, 0.72, [0.96, 0.84, 0.68]);
      pushColBox(bs0RopeD, sx, 0.46, sz, 0.13, 0.06, 0.13, 0.8, [1.0, 0.92, 0.76]);
    });
    pushColBox(bs0RopeD, 0, 0.34, -0.78, 3.30, 0.035, 0.035, 0.8, [0.96, 0.86, 0.68]);
    pushColBox(bs0RopeD, 0, 0.34,  0.78, 3.30, 0.035, 0.035, 0.8, [0.96, 0.86, 0.68]);
    pushColBox(bs0RopeD, -1.65, 0.34, 0, 0.035, 0.035, 1.56, 0.8, [0.96, 0.86, 0.68]);
    pushColBox(bs0RopeD,  1.65, 0.34, 0, 0.035, 0.035, 1.56, 0.8, [0.96, 0.86, 0.68]);
    pushColBox(bs0WoodD, 0.0, 0.36, 0.88, 0.11, 0.72, 0.11, 0.72, [0.90, 0.78, 0.64]);
    pushColBox(bs0SignD, 0.0, 0.64, 0.93, 0.88, 0.36, 0.06, 0.9, [1.02, 0.94, 0.82], -0.10, 0, 0);
    const baitShopLv0Wood = createMesh(bs0WoodD.pos, bs0WoodD.norm, bs0WoodD.uv, bs0WoodD.em, null, buildBaseAo(bs0WoodD, 0.0, 0.24, 0.68), bs0WoodD.color);
    const baitShopLv0Rope = mkColMesh(bs0RopeD);
    const baitShopLv0Sign = mkColMesh(bs0SignD);

    // Level 1: Timber & Canvas Tent Stall (2.9m x 2.4m x 1.65m)
    const bs1WoodD = mkColAcc();
    const bs1ClothD = { pos:[], norm:[], uv:[], em:[], wind:[], color:[] };
    const bs1PropD = mkColAcc();
    const bs1GlowD = { pos:[], norm:[], uv:[], em:[] };
    // Raised timber duckboard floor & counter planks
    pushColBox(bs1WoodD, 0.0, 0.06, 0.0, 2.86, 0.12, 1.60, 0.7, [0.88, 0.76, 0.64]);
    [[-1.34, -0.70, 2.04], [1.34, -0.70, 2.04], [-1.34, 0.70, 2.26], [1.34, 0.70, 2.26]].forEach(([px, pz, ph]) => {
      pushColBox(bs1WoodD, px, ph * 0.5, pz, 0.13, ph, 0.13, 0.72, [0.92, 0.82, 0.68]);
    });
    // Cross lintels & timber counter front
    pushColBox(bs1WoodD, 0.0, 2.18, 0.70, 2.84, 0.11, 0.12, 0.76, [0.96, 0.84, 0.70]);
    pushColBox(bs1WoodD, 0.0, 1.98, -0.70, 2.84, 0.11, 0.12, 0.76, [0.90, 0.78, 0.64]);
    pushColBox(bs1WoodD, 0.0, 0.52, 0.56, 2.52, 0.84, 0.42, 0.72, [0.94, 0.82, 0.68]);
    pushColBox(bs1WoodD, 0.0, 0.96, 0.58, 2.66, 0.08, 0.54, 0.8, [1.04, 0.92, 0.78]);
    // Hanging rustic stall signboard
    pushColBox(bs1WoodD, 0.0, 1.88, 0.76, 1.16, 0.30, 0.06, 0.9, [1.02, 0.92, 0.80]);
    // Sloped striped canvas awning overhead with cloth wind animation
    const bs1ClothStart = bs1ClothD.pos.length / 3;
    const addColClothBox = (cx, cy, cz, w, h, d, col) => {
      const start = bs1ClothD.pos.length / 3;
      pushRotatedBox(bs1ClothD, cx, cy, cz, w, h, d, 0.14, 0, 0, 0.9);
      for (let v = start; v < bs1ClothD.pos.length / 3; v++) {
        bs1ClothD.color.push(col[0], col[1], col[2]);
        const vx = bs1ClothD.pos[v * 3], vz = bs1ClothD.pos[v * 3 + 2];
        const edge = Math.max(0, Math.min(1, (vz + 0.65) / 1.55)) * 0.24 + (Math.abs(vx) > 1.3 ? 0.12 : 0.0);
        bs1ClothD.wind.push(edge);
      }
    };
    addColClothBox(0.0, 2.18, 0.05, 3.06, 0.07, 1.86, [1.0, 0.96, 0.90]);
    // Side backdrop cloth drape
    const bs1BackStart = bs1ClothD.pos.length / 3;
    pushBox(bs1ClothD, 0.0, 1.14, -0.72, 2.62, 1.66, 0.05, 0.8);
    for (let v = bs1BackStart; v < bs1ClothD.pos.length / 3; v++) {
      bs1ClothD.color.push(0.92, 0.86, 0.78);
      bs1ClothD.wind.push(bs1ClothD.pos[v * 3 + 1] < 0.7 ? 0.16 : 0.02);
    }
    // Props: wooden lure crates & colorful jars + oil lantern on left front post
    pushColBox(bs1PropD, -0.92, 1.14, 0.58, 0.34, 0.24, 0.28, 0.76, [0.96, 0.84, 0.68]);
    pushColBox(bs1PropD, -0.58, 1.12, 0.60, 0.14, 0.20, 0.14, 0.9, [0.42, 0.88, 0.96]);
    pushColBox(bs1PropD,  0.86, 1.12, 0.58, 0.38, 0.22, 0.30, 0.76, [0.92, 0.76, 0.56]);
    pushColBox(bs1PropD, -1.34, 1.82, 0.82, 0.16, 0.06, 0.16, 0.9, [0.72, 0.64, 0.52]);
    pushBox(bs1GlowD, -1.34, 1.72, 0.82, 0.12, 0.15, 0.12, 1.0, 1.0);
    const baitShopLv1Wood = createMesh(bs1WoodD.pos, bs1WoodD.norm, bs1WoodD.uv, bs1WoodD.em, null, buildBaseAo(bs1WoodD, 0.0, 0.28, 0.64), bs1WoodD.color);
    const baitShopLv1Cloth = createMesh(bs1ClothD.pos, bs1ClothD.norm, bs1ClothD.uv, bs1ClothD.em, bs1ClothD.wind, null, bs1ClothD.color);
    const baitShopLv1Props = mkColMesh(bs1PropD);
    const baitShopLv1Glow = createMesh(bs1GlowD.pos, bs1GlowD.norm, bs1GlowD.uv, bs1GlowD.em);

    // Level 2: Small Western Frontier Storefront (3.4m x 3.3m x 1.88m)
    const bs2StoneD = mkColAcc();
    const bs2WallsD = mkColAcc();
    const bs2RoofD  = mkColAcc();
    const bs2TrimD  = mkColAcc();
    const bs2WinD   = { pos:[], norm:[], uv:[], em:[] };
    const bs2GlowD  = { pos:[], norm:[], uv:[], em:[] };
    // Raised sandstone plinth + wooden front porch + entry steps (+Z)
    pushColBox(bs2StoneD, 0.0, 0.10, -0.06, 3.44, 0.20, 1.76, 0.58, [1.02, 0.82, 0.68]);
    pushColBox(bs2StoneD, 0.0, 0.07,  1.06, 1.38, 0.14, 0.44, 0.62, [1.05, 0.84, 0.70]);
    pushColBox(bs2WallsD, 0.0, 0.22,  0.76, 3.40, 0.08, 0.66, 0.72, [0.90, 0.80, 0.68]);
    // Main cabin walls & open serving counter bay (+Z)
    pushColBox(bs2WallsD,  0.0, 1.24, -0.68, 3.24, 2.04, 0.24, 0.65, [0.96, 0.88, 0.76]);
    pushColBox(bs2WallsD, -1.52, 1.24, -0.08, 0.24, 2.04, 1.36, 0.65, [0.94, 0.86, 0.74]);
    pushColBox(bs2WallsD,  1.52, 1.24, -0.08, 0.24, 2.04, 1.36, 0.65, [0.94, 0.86, 0.74]);
    // Left display bay wall & open right serving counter wall
    pushColBox(bs2WallsD, -0.88, 1.24,  0.54, 1.18, 2.04, 0.20, 0.65, [0.98, 0.90, 0.78]);
    pushColBox(bs2WallsD,  0.58, 0.64,  0.54, 1.74, 0.82, 0.22, 0.68, [0.96, 0.86, 0.72]);
    pushColBox(bs2TrimD,   0.58, 1.07,  0.58, 1.88, 0.08, 0.38, 0.78, [1.06, 0.92, 0.74]);
    // Characteristic Western stepped false-front facade rising above pitched roof
    pushColBox(bs2WallsD,  0.0, 2.62,  0.56, 3.36, 0.78, 0.22, 0.68, [1.0, 0.90, 0.76]);
    pushColBox(bs2WallsD,  0.0, 3.12,  0.56, 1.86, 0.34, 0.24, 0.70, [1.04, 0.92, 0.78]);
    pushColBox(bs2TrimD,   0.0, 2.64,  0.69, 2.18, 0.42, 0.06, 0.85, [0.96, 0.68, 0.46]); // Signboard
    // Front veranda posts + beam + sloped porch overhang roof
    [-1.54, 1.54].forEach((px) => {
      pushColBox(bs2TrimD, px, 1.22, 0.98, 0.13, 1.96, 0.13, 0.72, [0.88, 0.76, 0.62]);
    });
    pushColBox(bs2RoofD, 0.0, 2.34, -0.10, 3.64, 0.14, 1.72, 1.0, [0.95, 0.92, 0.88], -0.14, 0, 0);
    pushColBox(bs2RoofD, 0.0, 2.18,  0.84, 3.62, 0.09, 0.72, 1.0, [0.92, 0.88, 0.84],  0.22, 0, 0);
    // Warm interior-mapped display window & porch lantern
    pushBox(bs2WinD,  -0.88, 1.38, 0.65, 0.68, 0.74, 0.04, 1.0);
    pushBox(bs2GlowD, -1.54, 1.76, 1.08, 0.13, 0.16, 0.13, 1.0, 1.0);
    pushBox(bs2GlowD,  1.54, 1.76, 1.08, 0.13, 0.16, 0.13, 1.0, 1.0);
    const baitShopLv2Stone = createMesh(bs2StoneD.pos, bs2StoneD.norm, bs2StoneD.uv, bs2StoneD.em, null, buildBaseAo(bs2StoneD, 0.0, 0.24, 0.64), bs2StoneD.color);
    const baitShopLv2Walls = createMesh(bs2WallsD.pos, bs2WallsD.norm, bs2WallsD.uv, bs2WallsD.em, null, buildBaseAo(bs2WallsD, 0.0, 0.34, 0.66), bs2WallsD.color);
    const baitShopLv2Roof  = mkColMesh(bs2RoofD);
    const baitShopLv2Trim  = mkColMesh(bs2TrimD);
    const baitShopLv2Win   = createMesh(bs2WinD.pos, bs2WinD.norm, bs2WinD.uv, bs2WinD.em);
    const baitShopLv2Glow  = createMesh(bs2GlowD.pos, bs2GlowD.norm, bs2GlowD.uv, bs2GlowD.em);

    // Level 3: Refined Brass & Ancient Ether-Tech Emporium (3.8m x 4.1m x 2.10m)
    const bs3StoneD = mkColAcc();
    const bs3WallsD = mkColAcc();
    const bs3RoofD  = mkColAcc();
    const bs3BrassD = mkColAcc();
    const bs3WinD   = { pos:[], norm:[], uv:[], em:[] };
    const bs3GlowD  = { pos:[], norm:[], uv:[], em:[] };
    // Dressed sandstone base + wide timber gallery veranda + carved stairs
    pushColBox(bs3StoneD, 0.0, 0.12, -0.06, 3.84, 0.24, 1.98, 0.58, [1.04, 0.86, 0.72]);
    pushColBox(bs3StoneD, 0.0, 0.08,  1.18, 1.62, 0.16, 0.48, 0.62, [1.06, 0.88, 0.74]);
    pushColBox(bs3WallsD, 0.0, 0.26,  0.84, 3.78, 0.08, 0.76, 0.72, [0.94, 0.84, 0.72]);
    // Reinforced main cabin & upper parapet crown
    pushColBox(bs3WallsD,  0.0, 1.38, -0.76, 3.64, 2.24, 0.26, 0.65, [0.96, 0.90, 0.80]);
    pushColBox(bs3WallsD, -1.70, 1.38, -0.08, 0.26, 2.24, 1.56, 0.65, [0.94, 0.88, 0.78]);
    pushColBox(bs3WallsD,  1.70, 1.38, -0.08, 0.26, 2.24, 1.56, 0.65, [0.94, 0.88, 0.78]);
    pushColBox(bs3WallsD, -1.04, 1.38,  0.60, 1.24, 2.24, 0.22, 0.65, [0.98, 0.92, 0.82]);
    pushColBox(bs3WallsD,  0.64, 0.68,  0.60, 1.96, 0.86, 0.24, 0.68, [0.98, 0.88, 0.76]);
    pushColBox(bs3WallsD,  0.0,  2.88,  0.62, 3.74, 0.88, 0.24, 0.70, [1.02, 0.94, 0.84]);
    pushColBox(bs3WallsD,  0.0,  3.48,  0.62, 2.24, 0.44, 0.26, 0.72, [1.06, 0.96, 0.86]);
    // Stepped shingled roof + dormer loft
    pushColBox(bs3RoofD, 0.0, 2.54, -0.10, 4.02, 0.16, 1.90, 1.0, [0.92, 0.94, 0.98], -0.12, 0, 0);
    pushColBox(bs3RoofD, 0.0, 2.36,  0.94, 3.98, 0.10, 0.78, 1.0, [0.90, 0.92, 0.96],  0.20, 0, 0);
    // Brass corner armor straps, guild crest, cornice trims, condenser pipe & roof ether-collector
    pushColBox(bs3BrassD, 0.64, 1.12, 0.64, 2.08, 0.09, 0.40, 0.85, [1.0, 0.90, 0.66]);
    pushColBox(bs3BrassD, 0.0,  2.88, 0.76, 2.48, 0.48, 0.07, 0.90, [1.0, 0.90, 0.68]);
    pushColBox(bs3BrassD, 0.0,  3.84, 0.62, 0.72, 0.34, 0.32, 0.92, [1.04, 0.92, 0.70]);
    [-1.76, 1.76].forEach((bx) => {
      pushColBox(bs3BrassD, bx, 1.38, 0.68, 0.18, 2.28, 0.18, 0.88, [0.96, 0.86, 0.62]);
      pushColBox(bs3BrassD, bx, 1.32, 1.12, 0.15, 2.10, 0.15, 0.88, [0.96, 0.86, 0.62]);
    });
    // Ether-Tech copper condenser tower & side pressure pipe on East wall (+X)
    pushColBox(bs3BrassD,  1.88, 2.24, -0.35, 0.34, 1.92, 0.34, 0.92, [0.92, 0.82, 0.62]);
    pushColBox(bs3BrassD,  1.56, 2.98, -0.35, 0.68, 0.14, 0.14, 0.92, [0.92, 0.82, 0.62]);
    // Dual illuminated windows + turquoise Ether Rune condenser core + brass lanterns
    pushBox(bs3WinD,  -1.04, 1.48,  0.72, 0.76, 0.84, 0.04, 1.0);
    pushBox(bs3WinD,  -1.84, 1.48, -0.10, 0.04, 0.76, 0.68, 1.0);
    pushBox(bs3GlowD,  0.00, 3.84,  0.79, 0.30, 0.22, 0.05, 1.0, 1.0); // Crest Ether crystal
    pushBox(bs3GlowD,  1.88, 3.30, -0.35, 0.24, 0.32, 0.24, 1.0, 1.0); // Condenser rune core
    pushBox(bs3GlowD, -1.76, 1.92,  1.22, 0.15, 0.18, 0.15, 1.0, 1.0);
    pushBox(bs3GlowD,  1.76, 1.92,  1.22, 0.15, 0.18, 0.15, 1.0, 1.0);
    const baitShopLv3Stone = createMesh(bs3StoneD.pos, bs3StoneD.norm, bs3StoneD.uv, bs3StoneD.em, null, buildBaseAo(bs3StoneD, 0.0, 0.24, 0.64), bs3StoneD.color);
    const baitShopLv3Walls = createMesh(bs3WallsD.pos, bs3WallsD.norm, bs3WallsD.uv, bs3WallsD.em, null, buildBaseAo(bs3WallsD, 0.0, 0.34, 0.66), bs3WallsD.color);
    const baitShopLv3Roof  = mkColMesh(bs3RoofD);
    const baitShopLv3Brass = mkColMesh(bs3BrassD);
    const baitShopLv3Win   = createMesh(bs3WinD.pos, bs3WinD.norm, bs3WinD.uv, bs3WinD.em);
    const baitShopLv3Glow  = createMesh(bs3GlowD.pos, bs3GlowD.norm, bs3GlowD.uv, bs3GlowD.em);

    // ─── BIOME 3: GRUTA CELESTIAL (celestial_grotto) ───
    const gFloorD = mkMeshAcc();
    const gWallsD = mkMeshAcc();
    const gWaterD = mkMeshAcc();
    const gCrystD = mkMeshAcc();
    const gFactoryD = mkMeshAcc();
    const gLeverD = mkMeshAcc();
    const gSpotD = mkMeshAcc();
    const gWhirlD = mkMeshAcc();
    const gDockD = mkMeshAcc();
    const gCeilD = mkMeshAcc();
    const gStalRockD = mkMeshAcc();
    const gStalCrystD = mkMeshAcc();

    // 1. Piso mineral submerso esculpido (-1.05m Margem de Cristais até -5.35m Vórtice do Redemoinho)
    {
      const gfSeg = 32;
      const gfX0 = -24.0, gfX1 = 20.0, gfZ0 = -20.0, gfZ1 = 18.0;
      const gfVert = (ix, iz) => {
        const fx = ix / gfSeg, fz = iz / gfSeg;
        const x = gfX0 + fx * (gfX1 - gfX0);
        const z = gfZ0 + fz * (gfZ1 - gfZ0);
        const y = sampleGrottoLakebedY(x, z);
        const e = 0.45;
        const hx = sampleGrottoLakebedY(x + e, z) - sampleGrottoLakebedY(x - e, z);
        const hz = sampleGrottoLakebedY(x, z + e) - sampleGrottoLakebedY(x, z - e);
        let nx = -hx, ny = 2.0 * e, nz = -hz;
        const nl = Math.hypot(nx, ny, nz) || 1;
        return { x, y, z, nx: nx / nl, ny: ny / nl, nz: nz / nl, u: fx * 12.0, v: fz * 12.0 };
      };
      const pushGf = (v) => {
        gFloorD.pos.push(v.x, v.y, v.z);
        gFloorD.norm.push(v.nx, v.ny, v.nz);
        gFloorD.uv.push(v.u, v.v);
        gFloorD.em.push(0);
      };
      for (let ix = 0; ix < gfSeg; ix++) {
        for (let iz = 0; iz < gfSeg; iz++) {
          const v00 = gfVert(ix, iz), v10 = gfVert(ix + 1, iz), v11 = gfVert(ix + 1, iz + 1), v01 = gfVert(ix, iz + 1);
          pushGf(v00); pushGf(v01); pushGf(v11);
          pushGf(v00); pushGf(v11); pushGf(v10);
        }
      }
    }
    // Terraços minerais discretos no fundo submerso ancorados no leito
    pushBox(gFloorD, 9.5, sampleGrottoLakebedY(9.5, -7.5) - 0.15, -7.5, 11.2, 1.1, 9.4, 0.35, 0.0);
    pushBox(gFloorD, -15.5, sampleGrottoLakebedY(-15.5, -11.5) - 0.15, -11.5, 7.6, 1.2, 6.2, 0.32, 0.0);
    pushBox(gFloorD, -14.8, sampleGrottoLakebedY(-14.8, 9.6) - 0.15, 9.6, 6.4, 1.2, 5.4, 0.32, 0.0);
    pushBox(gFloorD, 11.0, sampleGrottoLakebedY(11.0, 9.8) - 0.15, 9.8, 7.2, 1.1, 5.6, 0.34, 0.0);

    // 2. Plano de água cristalina (x: -22..18, z: -18..16, y: 0.0)
    pushPlane(gWaterD, -2.0, 0.0, -1.0, 40.0, 34.0, 14, 48, 40);

    // 3. Paredes rochosas perimetrais fechadas até a abóbada da caverna (base -5.7m)
    const grottoWallSegs = [
      // Norte (altas, fechando o fundo da caverna até o teto)
      [-21.5, -19.8, 9.6, 13.8, 4.8], [-13.2, -20.2, 10.2, 14.4, 4.6], [-4.2, -20.4, 10.8, 14.0, 4.8],
      [4.8, -20.2, 10.6, 14.5, 4.6], [13.5, -19.8, 10.4, 14.0, 4.8], [19.8, -18.8, 6.8, 13.6, 6.0],
      // Oeste
      [-23.8, -13.5, 4.8, 13.6, 10.8], [-24.2, -3.5, 5.2, 14.0, 11.2], [-23.8, 6.5, 5.0, 13.2, 10.8],
      [-22.8, 14.8, 6.0, 12.6, 8.2],
      // Leste
      [19.8, -11.5, 5.0, 13.8, 10.8], [20.2, -1.5, 5.2, 13.4, 11.0], [19.8, 8.5, 5.0, 12.8, 10.8],
      [19.0, 15.6, 6.0, 12.4, 7.8],
      // Sul (fechando atrás da câmera para nunca expor céu aberto)
      [-15.2, 18.2, 12.2, 12.0, 4.4], [-4.2, 18.6, 12.8, 11.8, 4.2], [7.0, 18.4, 12.4, 12.0, 4.4],
      [15.4, 18.0, 9.0, 12.2, 4.6]
    ];
    grottoWallSegs.forEach(([cx, cz, sx, h, sz]) => {
      const fullH = h + 5.7;
      pushBox(gWallsD, cx, -5.7 + fullH * 0.5, cz, sx, fullH, sz, 0.24, 0.0);
    });

    // Abóbada / Teto rochoso da caverna (alto o bastante p/ nunca bloquear câmera em 3ª pessoa)
    pushBox(gCeilD, -2.0, 13.6, -1.0, 50.0, 2.2, 44.0, 0.14, 0.0);
    // Camadas de abóbada escalonada nas bordas criando silhueta orgânica de cúpula
    [
      [-18.0, 11.4, -14.0, 16.0, 2.6, 14.0], [13.5, 11.6, -14.2, 15.5, 2.5, 14.0],
      [-2.0, 12.0, -16.5, 26.0, 2.4, 10.0], [-20.5, 11.2, 1.5, 10.5, 2.6, 22.0],
      [17.0, 11.3, 1.5, 10.5, 2.4, 22.0], [-2.0, 11.4, 15.8, 36.0, 2.2, 9.0]
    ].forEach(([cx, cy, cz, sx, sy, sz]) => pushBox(gCeilD, cx, cy, cz, sx, sy, sz, 0.18, 0.0));

    // Contrafortes prismáticos nas bordas subindo até a abóbada
    [
      [-21.2, -15.6, 2.6, 2.2, 13.2], [-18.5, -17.6, 2.8, 2.1, 13.6], [-8.8, -17.9, 3.0, 2.2, 13.8],
      [1.2, -17.9, 2.7, 2.1, 13.4], [15.8, -16.8, 2.8, 2.3, 13.6], [-21.4, -7.2, 2.4, 2.5, 12.8],
      [-21.6, 2.2, 2.3, 2.6, 12.6], [17.4, -1.8, 2.3, 2.4, 12.4], [17.4, 5.2, 2.2, 2.3, 11.8]
    ].forEach(([bx, bz, rx, rz, h], i) => {
      pushPrism(gWallsD, bx, -1.75, bz, rx, rz, rx * 0.56, rz * 0.56, h, 6, i * 0.42, 0.26, 0.0);
    });

    // Estalactites rochosas penduradas do teto da caverna
    const stalRockSpots = [
      [-16.5, 12.4, -14.0, 1.15, 3.4], [-11.8, 12.6, -15.5, 0.95, 2.9], [-6.5, 12.8, -16.2, 1.25, 3.8],
      [-1.0, 12.8, -15.8, 1.05, 3.2], [4.5, 12.7, -15.6, 1.20, 3.6], [10.2, 12.5, -14.8, 1.05, 3.1],
      [15.0, 12.4, -13.2, 1.15, 3.5], [-18.2, 12.2, -8.5, 1.10, 3.3], [-19.0, 12.2, -1.5, 1.00, 3.0],
      [-18.0, 12.1, 5.5, 1.12, 3.4], [16.2, 12.2, -6.5, 0.98, 2.8], [16.5, 12.1, 1.8, 1.10, 3.2],
      [15.8, 12.0, 8.2, 0.92, 2.7], [-12.5, 12.6, -9.2, 0.82, 2.4], [-5.2, 12.8, -10.4, 0.90, 2.6],
      [2.2, 12.8, -9.8, 0.85, 2.5], [8.8, 12.6, -8.6, 0.78, 2.2], [-8.8, 12.7, -2.5, 0.74, 2.1],
      [-1.5, 12.8, -4.2, 0.80, 2.3], [6.0, 12.7, -1.2, 0.76, 2.1], [-12.0, 12.5, 5.8, 0.82, 2.4],
      [-4.2, 12.6, 6.4, 0.72, 2.0], [3.5, 12.5, 7.2, 0.76, 2.2], [10.8, 12.4, 6.2, 0.80, 2.3]
    ];
    stalRockSpots.forEach(([sx, topY, sz, r, len], i) => {
      pushPrism(gStalRockD, sx, topY - len, sz, 0.08 * r, 0.08 * r, r * 0.62, r * 0.56, len, 6, i * 0.73, 0.34, 0.0);
    });

    // Estalactites de cristal bioluminescente (teto da Gruta Celestial)
    const stalCrystSpots = [
      [-14.2, 12.4, -12.2, 0.72, 2.6], [-8.5, 12.6, -13.0, 0.66, 2.4], [-2.5, 12.7, -12.6, 0.78, 2.8],
      [3.8, 12.7, -12.4, 0.68, 2.5], [11.5, 12.4, -11.8, 0.74, 2.6], [-15.8, 12.2, -5.2, 0.64, 2.2],
      [-10.4, 12.5, -6.4, 0.70, 2.6], [0.8, 12.7, -6.2, 0.66, 2.3], [13.2, 12.2, -3.5, 0.62, 2.2],
      [-14.8, 12.2, 3.0, 0.60, 2.1], [-6.8, 12.6, 2.4, 0.58, 2.0], [7.2, 12.5, 3.4, 0.62, 2.1]
    ];
    stalCrystSpots.forEach(([sx, topY, sz, r, len], i) => {
      pushPrism(gStalCrystD, sx, topY - len, sz, 0.05 * r, 0.05 * r, r * 0.48, r * 0.44, len, 6, i * 0.91, 0.68, 1.0);
    });

    // Arcos rochosos superiores (costelas de pedra sustentando o teto da caverna)
    const archRibs = [
      [-19.6, 8.8, -15.8, 8.2, 2.6, 2.4, 0.0, 0.65, -0.58],
      [-14.2, 10.2, -17.4, 8.6, 2.3, 2.2, 0.45, 0.22, -0.18],
      [-5.6, 10.6, -17.9, 9.2, 2.2, 2.2, 0.52, 0.0, 0.0],
      [4.2, 10.6, -17.7, 8.8, 2.2, 2.2, 0.50, -0.18, 0.14],
      [15.6, 9.6, -15.4, 8.0, 2.4, 2.3, 0.25, -0.62, 0.52],
      [-21.0, 9.0, -5.8, 7.8, 2.4, 2.6, 0.0, 0.0, -0.56],
      [-20.8, 8.6, 4.6, 7.2, 2.3, 2.5, 0.0, 0.0, -0.54]
    ];
    archRibs.forEach(([x, y, z, len, w, h, rx, ry, rz]) => {
      pushRotatedBox(gWallsD, x, y, z, len, h, w, rx, ry, rz, 0.25, 0.0);
    });

    // Ilhotas rochosas marginais para apoio dos aglomerados de cristais (livres da rota do barco)
    const grottoIslets = [
      [-16.2, -13.2, 2.5, 2.1, 2.2],
      [-15.8, 9.6, 2.3, 1.9, 2.05],
      [-4.2, -14.8, 2.1, 1.7, 1.95],
      [15.2, 3.8, 2.2, 1.8, 2.0]
    ];
    grottoIslets.forEach(([ix, iz, rx, rz, h], idx) => {
      pushPrism(gWallsD, ix, -1.75, iz, rx, rz, rx * 0.72, rz * 0.72, h, 6, idx * 0.55, 0.30, 0.0);
    });

    // 4. 14 aglomerados de cristais luminosos facetados (em = 1.0) nas bordas e ilhotas
    const pushCrystalCluster = (acc, cx, cy, cz, scale, rotBase) => {
      // Cristal principal facetado (ponta afunilada)
      pushPrism(acc, cx, cy, cz, 0.36 * scale, 0.32 * scale, 0.03, 0.03, 1.65 * scale, 6, rotBase, 0.75, 1.0);
      // Dois cristais secundários inclinados
      const ox1 = Math.cos(rotBase + 1.1) * 0.34 * scale, oz1 = Math.sin(rotBase + 1.1) * 0.34 * scale;
      const ox2 = Math.cos(rotBase + 3.4) * 0.28 * scale, oz2 = Math.sin(rotBase + 3.4) * 0.28 * scale;
      pushPrism(acc, cx + ox1, cy - 0.06, cz + oz1, 0.22 * scale, 0.20 * scale, 0.02, 0.02, 1.05 * scale, 5, rotBase + 0.7, 0.75, 1.0);
      pushRotatedBox(acc, cx + ox2, cy + 0.38 * scale, cz + oz2, 0.20 * scale, 0.92 * scale, 0.20 * scale, 0.26, rotBase, -0.22, 0.75, 1.0);
    };
    [
      [-16.2, 0.35, -13.2, 1.25, 0.3],
      [-15.8, 0.22, 9.6, 1.15, 1.4],
      [-4.2, 0.14, -14.8, 1.20, 2.2],
      [15.2, 0.18, 3.8, 1.10, 0.9],
      [-19.6, 0.10, -10.8, 1.05, 0.5],
      [-20.2, 0.05, -2.2, 1.18, 1.8],
      [-19.4, 0.05, 5.4, 0.98, 2.7],
      [-10.6, 0.05, -16.8, 1.30, 0.8],
      [0.8, 0.05, -16.5, 1.15, 2.0],
      [14.8, 0.08, -14.4, 1.12, 1.1],
      [-9.8, 0.02, 14.8, 0.96, 0.4],
      [1.8, 0.02, 15.0, 1.02, 1.9],
      [15.6, 0.05, 13.8, 0.95, 2.5],
      [17.0, 0.05, -5.8, 1.08, 0.6]
    ].forEach(([cx, cy, cz, sc, rot]) => pushCrystalCluster(gCrystD, cx, cy, cz, sc, rot));

    const gPipesD = mkMeshAcc();
    const gDoorGlowD = mkMeshAcc();
    const gBridgeDeckD = mkMeshAcc();
    const gBridgeRailsD = mkMeshAcc();
    const gIslandD = mkMeshAcc();
    const gTerminalD = mkMeshAcc();

    // 5. Fábrica Abandonada estilo Raline Observatory (margem NE: x=9.5, z=-7.5)
    // Base industrial com chapas rebitadas ancorada até y = -1.8
    pushBox(gFactoryD, 9.5, -0.625, -7.5, 9.8, 2.35, 7.8, 0.28, 0.0);
    pushBox(gFactoryD, 9.5, 0.62, -7.5, 9.0, 0.18, 7.0, 0.34, 0.0);
    // Cais de serviço frontal voltado para a alavanca e o lago
    pushBox(gFactoryD, 6.2, -0.65, -5.2, 2.8, 2.30, 2.6, 0.32, 0.0);

    // Paredes traseiras e laterais fechadas (chapas rebitadas olive-verdigris estilo Raline)
    pushBox(gFactoryD, 9.5, 2.85, -10.5, 8.6, 4.4, 0.9, 0.36, 0.0);
    pushBox(gFactoryD, 13.4, 2.85, -7.9, 0.9, 4.4, 5.8, 0.36, 0.0);
    pushBox(gFactoryD, 5.8, 2.85, -9.2, 0.85, 4.4, 2.8, 0.36, 0.0);

    // Portal recuado luminoso (luz vazando de dentro da fábrica, estilo entrada do Raline Observatory)
    pushBox(gDoorGlowD, 9.5, 2.05, -9.98, 2.15, 2.75, 0.14, 1.0, 1.0);
    // Moldura industrial grossa ao redor do portal
    pushBox(gFactoryD, 8.28, 2.1, -9.9, 0.38, 3.05, 0.45, 0.45, 0.0);
    pushBox(gFactoryD, 10.72, 2.1, -9.9, 0.38, 3.05, 0.45, 0.45, 0.0);
    pushBox(gFactoryD, 9.5, 3.55, -9.9, 2.85, 0.42, 0.48, 0.45, 0.0);

    // Pilares industriais frontais robustos
    [[6.2, -10.0], [9.5, -10.0], [12.8, -10.0], [6.2, -5.8], [12.8, -5.8]].forEach(([px, pz]) => {
      pushBox(gFactoryD, px, 2.85, pz, 0.68, 4.30, 0.68, 0.42, 0.0);
      pushBox(gFactoryD, px, 0.92, pz, 0.96, 0.46, 0.96, 0.45, 0.0);
    });
    // Vigas superiores e cobertura industrial inclinada
    pushBox(gFactoryD, 9.5, 4.92, -10.0, 8.0, 0.52, 0.72, 0.42, 0.0);
    pushBox(gFactoryD, 9.5, 4.92, -5.8, 8.0, 0.48, 0.64, 0.42, 0.0);
    pushBox(gFactoryD, 6.2, 4.92, -7.9, 0.62, 0.48, 4.8, 0.42, 0.0);
    pushBox(gFactoryD, 12.8, 4.92, -7.9, 0.62, 0.48, 4.8, 0.42, 0.0);
    pushRotatedBox(gFactoryD, 9.5, 5.38, -8.3, 8.4, 0.28, 5.2, 0.14, 0, 0, 0.38, 0.0);

    // Tubulações grossas paralelas (assinatura visual do Raline Observatory)
    [4.12, 3.62].forEach(py => {
      pushBox(gPipesD, 9.5, py, -10.02, 8.6, 0.28, 0.32, 0.55, 0.0);
      pushBox(gPipesD, 12.92, py, -7.8, 0.30, 0.28, 4.8, 0.55, 0.0);
    });
    // Tubos verticais descendo até a plataforma
    [[5.95, -9.85], [12.92, -6.2], [7.1, -9.85]].forEach(([px, pz]) => {
      pushPrism(gPipesD, px, 0.72, pz, 0.20, 0.20, 0.20, 0.20, 3.6, 8, 0.0, 0.55, 0.0);
    });
    // Duto horizontal levando energia da fábrica até o vão da ponte elevada
    pushBox(gPipesD, 5.8, 3.02, -7.8, 2.2, 0.28, 0.28, 0.55, 0.0);

    // Máquinas e caldeira de processamento
    pushBox(gFactoryD, 11.4, 1.48, -7.6, 2.0, 1.65, 2.2, 0.48, 0.0);
    pushPrism(gPipesD, 10.6, 0.72, -6.2, 0.68, 0.68, 0.68, 0.68, 1.65, 8, 0.2, 0.62, 0.04);
    pushPrism(gPipesD, 10.6, 2.37, -6.2, 0.50, 0.50, 0.34, 0.34, 0.36, 8, 0.2, 0.68, 0.05);

    // DUAS chaminés industriais altas (soltam fumaça contínua via game.js)
    // Chaminé Principal NE: topo em (12.2, 7.95, -9.6)
    pushPrism(gPipesD, 12.2, 0.72, -9.6, 0.80, 0.80, 0.56, 0.56, 7.05, 8, 0.2, 0.52, 0.0);
    pushPrism(gFactoryD, 12.2, 5.35, -9.6, 0.74, 0.74, 0.74, 0.74, 0.30, 8, 0.2, 0.72, 0.04);
    pushPrism(gFactoryD, 12.2, 7.68, -9.6, 0.72, 0.72, 0.54, 0.54, 0.36, 8, 0.2, 0.65, 0.04);
    // Chaminé Secundária NW: topo em (7.1, 6.95, -9.8)
    pushPrism(gPipesD, 7.1, 0.72, -9.8, 0.60, 0.60, 0.42, 0.42, 6.05, 8, 0.1, 0.52, 0.0);
    pushPrism(gFactoryD, 7.1, 4.90, -9.8, 0.58, 0.58, 0.58, 0.58, 0.24, 8, 0.1, 0.72, 0.04);
    pushPrism(gFactoryD, 7.1, 6.68, -9.8, 0.56, 0.56, 0.42, 0.42, 0.30, 8, 0.1, 0.65, 0.04);

    // 5b. Pequena Ilha Central-Noroeste (-4.8, z=-7.8) com deck industrial e terminal do observatório
    pushPrism(gIslandD, -4.8, -1.75, -7.8, 3.05, 2.55, 2.35, 1.95, 2.45, 7, 0.35, 0.30, 0.0);
    // Deck metálico gradeado no topo da ilha
    pushBox(gBridgeDeckD, -4.8, 0.72, -7.8, 3.1, 0.22, 2.4, 0.42, 0.0);
    // Rampa/escada lateral conectando o deck ao pilar oeste da ponte
    pushBox(gBridgeRailsD, -3.45, 1.95, -7.8, 0.55, 2.6, 0.55, 0.45, 0.0);
    // Terminal do Observatório (interact: grotto_terminal)
    pushBox(gTerminalD, -5.3, 1.25, -7.8, 0.92, 1.05, 0.72, 0.48, 0.0);
    pushBox(gDoorGlowD, -5.3, 1.52, -7.42, 0.66, 0.42, 0.08, 1.0, 1.0);
    // Cristal bioluminescente ao lado do terminal
    pushCrystalCluster(gCrystD, -4.1, 0.72, -8.55, 0.92, 1.1);

    // 5c. Ponte Metálica Elevada (da Fábrica x=5.4 até a Ilha x=-2.8, y=3.25 — barco passa por baixo!)
    const brY = 3.25, brZ = -7.8, brLen = 8.4, brX = 1.3;
    // Tabuleiro gradeado (tex.ralineGrate)
    pushBox(gBridgeDeckD, brX, brY, brZ, brLen, 0.26, 2.15, 0.45, 0.0);
    // Vigas inferiores de sustentação
    pushBox(gBridgeRailsD, brX, brY - 0.26, brZ - 0.92, brLen, 0.28, 0.24, 0.42, 0.0);
    pushBox(gBridgeRailsD, brX, brY - 0.26, brZ + 0.92, brLen, 0.28, 0.24, 0.42, 0.0);
    // Guarda-corpos laterais industriais
    pushBox(gBridgeRailsD, brX, brY + 0.72, brZ - 0.98, brLen, 0.14, 0.14, 0.48, 0.0);
    pushBox(gBridgeRailsD, brX, brY + 0.72, brZ + 0.98, brLen, 0.14, 0.14, 0.48, 0.0);
    [-2.4, -0.5, 1.3, 3.1, 4.9].forEach(px => {
      pushBox(gBridgeRailsD, px, brY + 0.36, brZ - 0.98, 0.16, 0.72, 0.16, 0.48, 0.0);
      pushBox(gBridgeRailsD, px, brY + 0.36, brZ + 0.98, 0.16, 0.72, 0.16, 0.48, 0.0);
    });
    // Dois pares de pilares metálicos apenas nas extremidades (x=5.0 e x=-2.4), vão livre de 7.4m p/ o barco!
    [[5.0, brZ - 0.88], [5.0, brZ + 0.88], [-2.4, brZ - 0.88], [-2.4, brZ + 0.88]].forEach(([px, pz]) => {
      pushBox(gBridgeRailsD, px, 0.78, pz, 0.44, 5.05, 0.44, 0.42, 0.0);
      pushBox(gBridgeRailsD, px, -1.52, pz, 0.76, 0.48, 0.76, 0.42, 0.0);
    });
    // Duto gêmeo correndo sob a lateral da ponte (referência Raline Observatory)
    pushBox(gPipesD, brX, brY - 0.50, brZ + 0.65, brLen, 0.18, 0.18, 0.55, 0.0);
    pushBox(gPipesD, brX, brY - 0.50, brZ + 0.38, brLen, 0.18, 0.18, 0.55, 0.0);

    // 6. Alavanca industrial da fábrica em (6.2, 0.55, -5.2)
    pushBox(gLeverD, 6.2, 0.68, -5.2, 0.72, 0.26, 0.58, 0.58, 0.0);
    pushBox(gLeverD, 6.2, 0.86, -5.2, 0.34, 0.18, 0.46, 0.72, 0.05);
    pushRotatedBox(gLeverD, 6.2, 1.32, -5.06, 0.11, 0.96, 0.11, 0.28, 0, 0, 0.82, 0.08);
    pushBox(gLeverD, 6.2, 1.76, -4.92, 0.28, 0.16, 0.20, 0.95, 1.0);

    // 7. Dois postes de holofotes industriais sobre a água na frente da fábrica com lentes emissivas (em = 1.0)
    [
      [4.2, 0.5, -3.5, -0.65],
      [10.2, 0.5, -2.5, -0.45]
    ].forEach(([sx, sy, sz, yaw]) => {
      // Base de concreto/metal ancorada do fundo até y = 0.5
      pushBox(gSpotD, sx, -0.575, sz, 0.88, 2.15, 0.88, 0.45, 0.0);
      pushBox(gSpotD, sx, sy + 0.06, sz, 1.04, 0.16, 1.04, 0.55, 0.0);
      // Mastro vertical e suporte
      pushBox(gSpotD, sx, sy + 1.65, sz, 0.22, 3.15, 0.22, 0.62, 0.0);
      pushRotatedBox(gSpotD, sx, sy + 3.22, sz, 0.68, 0.52, 0.58, 0.26, yaw, 0, 0.62, 0.0);
      // Lente frontal emissiva voltada para o lago (+Z girado por yaw)
      const lx = sx + Math.sin(yaw) * 0.30;
      const lz = sz + Math.cos(yaw) * 0.30;
      pushRotatedBox(gSpotD, lx, sy + 3.16, lz, 0.56, 0.40, 0.10, 0.26, yaw, 0, 1.0, 1.0);
    });

    // 8. Anel/espiral plana do redemoinho centrada em espaço local (0, 0, 0), raio ~5.5m
    // game.js posiciona em (-10.5, 0.08, -7.2) e gira continuamente
    const pushFlatRingBand = (acc, rIn, rOut, segs, a0, a1, emVal) => {
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const ang0 = a0 + (a1 - a0) * t0;
        const ang1 = a0 + (a1 - a0) * t1;
        const c0 = Math.cos(ang0), s0 = Math.sin(ang0);
        const c1 = Math.cos(ang1), s1 = Math.sin(ang1);
        const p0 = [c0 * rIn, 0, s0 * rIn];
        const p1 = [c0 * rOut, 0, s0 * rOut];
        const p2 = [c1 * rOut, 0, s1 * rOut];
        const p3 = [c1 * rIn, 0, s1 * rIn];
        pushTri(acc, p0, p1, p2, [t0, 0], [t0, 1], [t1, 1], emVal);
        pushTri(acc, p0, p2, p3, [t0, 0], [t1, 1], [t1, 0], emVal);
      }
    };
    // Anel externo sutil (r = 4.9..5.5m)
    pushFlatRingBand(gWhirlD, 4.95, 5.50, 28, 0, Math.PI * 2, 0.85);
    // Anel intermediário (r = 2.85..3.32m)
    pushFlatRingBand(gWhirlD, 2.85, 3.32, 22, 0, Math.PI * 2, 0.92);
    // 3 braços espirais convergindo para o centro
    for (let arm = 0; arm < 3; arm++) {
      const baseAng = (arm / 3) * Math.PI * 2;
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const r0 = 0.75 + t0 * 4.65;
        const r1 = 0.75 + t1 * 4.65;
        const w0 = 0.22 + (1 - t0) * 0.26;
        const w1 = 0.22 + (1 - t1) * 0.26;
        const ang0 = baseAng + t0 * 2.55;
        const ang1 = baseAng + t1 * 2.55;
        const p0 = [Math.cos(ang0) * (r0 - w0), 0, Math.sin(ang0) * (r0 - w0)];
        const p1 = [Math.cos(ang0) * (r0 + w0), 0, Math.sin(ang0) * (r0 + w0)];
        const p2 = [Math.cos(ang1) * (r1 + w1), 0, Math.sin(ang1) * (r1 + w1)];
        const p3 = [Math.cos(ang1) * (r1 - w1), 0, Math.sin(ang1) * (r1 - w1)];
        pushTri(gWhirlD, p0, p1, p2, [t0, 0], [t0, 1], [t1, 1], 1.0);
        pushTri(gWhirlD, p0, p2, p3, [t0, 0], [t1, 1], [t1, 0], 1.0);
      }
    }

    // 9. Passagem / Túnel de Caverna de chegada e retorno em (10.5, 0.24, 9.8) (substitui o píer)
    const gCaveGlowD = mkMeshAcc();
    // Pilares laterais de rocha da boca da caverna
    pushBox(gDockD, 8.2, 2.25, 11.4, 2.4, 5.0, 2.6, 0.48, 0.0);
    pushBox(gDockD, 12.8, 2.25, 11.4, 2.4, 5.0, 2.6, 0.48, 0.0);
    // Arco superior de rocha fechando o túnel
    pushBox(gDockD, 10.5, 4.25, 11.4, 7.0, 1.8, 2.9, 0.44, 0.0);
    pushRotatedBox(gDockD, 8.95, 3.35, 11.4, 1.6, 1.3, 2.5, 0, 0, -0.58, 0.46, 0.0);
    pushRotatedBox(gDockD, 12.05, 3.35, 11.4, 1.6, 1.3, 2.5, 0, 0, 0.58, 0.46, 0.0);
    // Paredes profundas do túnel indo para o sul (passagem aquática)
    pushBox(gDockD, 7.8, 2.25, 13.9, 1.5, 5.0, 3.4, 0.38, 0.0);
    pushBox(gDockD, 13.2, 2.25, 13.9, 1.5, 5.0, 3.4, 0.38, 0.0);
    pushBox(gDockD, 10.5, 4.35, 13.9, 6.8, 1.5, 3.4, 0.36, 0.0);
    // Brilho cristalino / véu de água iluminado na entrada da passagem
    pushBox(gCaveGlowD, 10.5, 1.75, 12.6, 3.4, 3.5, 0.22, 1.0, 1.0);
    // Pequenos cristais ciano marcando a entrada da caverna
    pushPrism(gCaveGlowD, 8.85, 0.55, 10.05, 0.36, 0.10, 0.0, 1.35, 0.0, 5, 0.2, 1.0);
    pushPrism(gCaveGlowD, 12.15, 0.62, 10.05, 0.38, 0.10, 0.0, 1.55, 0.0, 5, -0.3, 1.0);
    pushPrism(gCaveGlowD, 10.5, 3.15, 10.12, 0.28, 0.06, 0.0, -0.95, 0.0, 5, 0.4, 1.0);

    const grottoFloor = createMesh(gFloorD.pos, gFloorD.norm, gFloorD.uv, gFloorD.em);
    const grottoWalls = createMesh(gWallsD.pos, gWallsD.norm, gWallsD.uv, gWallsD.em);
    const grottoWater = createMesh(gWaterD.pos, gWaterD.norm, gWaterD.uv, gWaterD.em);
    const grottoCrystals = createMesh(gCrystD.pos, gCrystD.norm, gCrystD.uv, gCrystD.em);
    const grottoFactory = createMesh(gFactoryD.pos, gFactoryD.norm, gFactoryD.uv, gFactoryD.em);
    const grottoFactoryLever = createMesh(gLeverD.pos, gLeverD.norm, gLeverD.uv, gLeverD.em);
    const grottoSpotlights = createMesh(gSpotD.pos, gSpotD.norm, gSpotD.uv, gSpotD.em);
    const grottoWhirlpoolRing = createMesh(gWhirlD.pos, gWhirlD.norm, gWhirlD.uv, gWhirlD.em);
    const grottoDock = createMesh(gDockD.pos, gDockD.norm, gDockD.uv, gDockD.em);
    const grottoCaveGlow = createMesh(gCaveGlowD.pos, gCaveGlowD.norm, gCaveGlowD.uv, gCaveGlowD.em);
    const grottoCeiling = createMesh(gCeilD.pos, gCeilD.norm, gCeilD.uv, gCeilD.em);
    const grottoStalactites = createMesh(gStalRockD.pos, gStalRockD.norm, gStalRockD.uv, gStalRockD.em);
    const grottoCeilCrystals = createMesh(gStalCrystD.pos, gStalCrystD.norm, gStalCrystD.uv, gStalCrystD.em);
    const grottoPipes = createMesh(gPipesD.pos, gPipesD.norm, gPipesD.uv, gPipesD.em);
    const grottoDoorGlow = createMesh(gDoorGlowD.pos, gDoorGlowD.norm, gDoorGlowD.uv, gDoorGlowD.em);
    const grottoBridgeDeck = createMesh(gBridgeDeckD.pos, gBridgeDeckD.norm, gBridgeDeckD.uv, gBridgeDeckD.em);
    const grottoBridgeRails = createMesh(gBridgeRailsD.pos, gBridgeRailsD.norm, gBridgeRailsD.uv, gBridgeRailsD.em);
    const grottoIsland = createMesh(gIslandD.pos, gIslandD.norm, gIslandD.uv, gIslandD.em);
    const grottoTerminal = createMesh(gTerminalD.pos, gTerminalD.norm, gTerminalD.uv, gTerminalD.em);

    // Natural fallen desert tree branches (respawnable firewood)
    const branchD = mkMeshAcc();
    pushRotatedBox(branchD, 0.00, 0.07, 0.00, 0.72, 0.07, 0.08, 0.04, 0.35, 0.05, 0.72);
    pushRotatedBox(branchD, 0.16, 0.10, 0.14, 0.42, 0.05, 0.06, 0.12, -0.58, 0.10, 0.74);
    pushRotatedBox(branchD, -0.18, 0.08, -0.10, 0.46, 0.05, 0.05, -0.06, 0.92, -0.08, 0.70);
    const treeBranchPile = createMesh(branchD.pos, branchD.norm, branchD.uv, branchD.em);

    // --- Boat 02: Wild Arms 2 Steampunk-Wooden Twin-Rear-Turbine Exploration Vessel (~3.12m x 1.98m) ---
    // Completely independent 3D hierarchy from Boat 01, with open central planked fishing deck at y=0.16 (world 0.24)
    const tb2HullD = mkColAcc();
    const tb2BronzeD = mkColAcc();
    const tb2CopperD = mkColAcc();
    const tb2NacelleD = mkColAcc();
    const tb2CoreD = mkColAcc();

    const pushCylAlongZ = (acc, cx, cy, z0, z1, r0, r1, sides, col, em = 0, ao0 = 0.85, ao1 = 0.95, uScale = 1.0) => {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2;
        const a1 = ((i + 1) / sides) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p0 = [cx + c0 * r0, cy + s0 * r0, z0];
        const p1 = [cx + c1 * r0, cy + s1 * r0, z0];
        const p2 = [cx + c1 * r1, cy + s1 * r1, z1];
        const p3 = [cx + c0 * r1, cy + s0 * r1, z1];
        const u0 = (i / sides) * uScale, u1 = ((i + 1) / sides) * uScale;
        pushColQuad2S(acc, p0, p1, p2, p3, u0, u1, 0, 1, col, em, ao0, ao1);
      }
    };

    const pushPipeSeg = (acc, x0, y0, z0, x1, y1, z1, rad, col, ao = 0.92) => {
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const len = Math.hypot(dx, dy, dz) + 0.025;
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
      pushColBox(acc, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, rad * 2, rad * 2, len, 0.8, col, 0, pitch, yaw, 0, ao);
    };

    const tb2Z0 = -1.78, tb2Z1 = 1.30;
    const tb2Station = (t) => {
      const z = tb2Z0 + t * (tb2Z1 - tb2Z0);
      // Sleek hydrodynamic clipper bow widening smoothly into stable aft turbine beam
      const entry = Math.pow(t, 0.58);
      const sternTaper = t > 0.72 ? 1.0 - Math.pow((t - 0.72) / 0.28, 1.5) * 0.16 : 1.0;
      const halfW = t <= 0.001 ? 0.04 : Math.max(0.04, Math.sin(entry * Math.PI * 0.76) * 0.81 * sternTaper);
      const botW = halfW * (0.58 + 0.16 * Math.sin(t * Math.PI));
      const keelY = -0.065 + 0.20 * Math.pow(1 - t, 2.7) + 0.06 * Math.pow(t, 2.5);
      const chineY = keelY + 0.17;
      const sheerY = 0.36 + 0.26 * Math.pow(1 - t, 2.0) + 0.10 * Math.pow(t, 2.2);
      const midY = (chineY + sheerY) * 0.50;
      const midW = halfW * 0.93;
      return { t, z, halfW, midW, botW, keelY, chineY, midY, sheerY };
    };
    const tb2Stations = [];
    for (let i = 0; i <= 11; i++) tb2Stations.push(tb2Station(i / 11));
    const tb2StrakeCols = [
      [0.74, 0.76, 0.78], // lower dark oak + verdigris waterline kiss
      [0.94, 0.88, 0.82], // mid artisanal dark oak strake
      [1.04, 0.98, 0.92]  // upper gunwale strake
    ];
    for (let i = 0; i < tb2Stations.length - 1; i++) {
      const s0 = tb2Stations[i], s1 = tb2Stations[i + 1];
      const u0 = s0.t * 2.8, u1 = s1.t * 2.8;
      [-1, 1].forEach((side) => {
        const rings = [
          [[side * s0.botW, s0.keelY, s0.z], [side * s1.botW, s1.keelY, s1.z], [side * s1.midW, s1.chineY, s1.z], [side * s0.midW, s0.chineY, s0.z], 0.0, 0.33, 0.64, 0.82],
          [[side * s0.midW * 1.01, s0.chineY - 0.008, s0.z], [side * s1.midW * 1.01, s1.chineY - 0.008, s1.z], [side * s1.halfW * 0.99, s1.midY, s1.z], [side * s0.halfW * 0.99, s0.midY, s0.z], 0.33, 0.66, 0.82, 0.94],
          [[side * s0.halfW * 1.00, s0.midY - 0.008, s0.z], [side * s1.halfW * 1.00, s1.midY - 0.008, s1.z], [side * s1.halfW * 1.02, s1.sheerY, s1.z], [side * s0.halfW * 1.02, s0.sheerY, s0.z], 0.66, 1.0, 0.94, 1.0]
        ];
        rings.forEach(([p0, p1, p2, p3, v0, v1, ao0, ao1], ri) => {
          pushColQuad2S(tb2HullD, p0, p1, p2, p3, u0, u1, v0, v1, tb2StrakeCols[ri], 0, ao0, ao1);
        });
        // Aged brass gunwale cap rail
        const gwX = (s0.halfW + s1.halfW) * 0.5 * side;
        const gwY = (s0.sheerY + s1.sheerY) * 0.5 + 0.015;
        const gwZ = (s0.z + s1.z) * 0.5;
        const dx = (s1.halfW - s0.halfW) * side, dy = s1.sheerY - s0.sheerY, dz = s1.z - s0.z;
        const segLen = Math.hypot(dx, dy, dz) + 0.03;
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
        pushColBox(tb2BronzeD, gwX, gwY, gwZ, 0.088, 0.044, segLen, 0.65, [1.02, 0.90, 0.68], 0, pitch, yaw, 0, 0.98);
      });
      // Internal timber frames/ribs visible along open fishing cockpit
      if (i >= 2 && i <= 8) {
        [-1, 1].forEach((side) => {
          pushColBox(tb2HullD, side * (s0.halfW * 0.89), (s0.chineY + s0.sheerY) * 0.5, s0.z, 0.052, s0.sheerY - s0.chineY + 0.03, 0.052, 0.6, [0.76, 0.68, 0.62], 0, 0, 0, side * -0.14, 0.78);
        });
      }
      const bl0 = [-s0.botW, s0.keelY, s0.z], br0 = [s0.botW, s0.keelY, s0.z];
      const br1 = [s1.botW, s1.keelY, s1.z], bl1 = [-s1.botW, s1.keelY, s1.z];
      pushColQuad2S(tb2HullD, bl0, br0, br1, bl1, 0, 1, u0, u1, [0.56, 0.58, 0.60], 0, 0.62, 0.62);
    }

    // Reinforced wooden transom & raised stern machinery platform
    const tb2StS = tb2Stations[tb2Stations.length - 1];
    pushColBox(tb2HullD, 0, (tb2StS.keelY + tb2StS.sheerY) * 0.5, tb2StS.z, tb2StS.halfW * 2.02, tb2StS.sheerY - tb2StS.keelY + 0.03, 0.11, 0.6, [0.84, 0.80, 0.76], 0, 0, 0, 0, 0.88);
    // Open central planked fishing deck at y = 0.16 (flush hero footing at world y = 0.24)
    for (let dx = -0.56; dx <= 0.56; dx += 0.14) {
      const sh = 0.94 + ((Math.round((dx + 1) * 10) % 2) * 0.06);
      pushColBox(tb2HullD, dx, 0.142, -0.10, 0.124, 0.036, 1.48, 0.55, [sh, sh * 0.95, sh * 0.90], 0, 0, 0, 0, 0.95);
    }
    // Raised forward clipper foredeck (z = -1.06 .. -1.66) + small deck hatch + forward equipment chests
    pushColBox(tb2HullD, 0, 0.25, -1.06, 1.06, 0.044, 0.42, 0.55, [0.92, 0.86, 0.80], 0, 0, 0, 0, 0.96);
    pushColBox(tb2HullD, 0, 0.29, -1.42, 0.62, 0.044, 0.36, 0.55, [0.90, 0.84, 0.78], 0, 0, 0, 0, 0.98);
    pushColBox(tb2HullD, 0.28, 0.33, -1.02, 0.24, 0.14, 0.18, 0.65, [0.98, 0.90, 0.76], 0, 0, 0, 0, 0.92);
    pushColBox(tb2BronzeD, 0.28, 0.39, -1.02, 0.255, 0.03, 0.195, 0.8, [1.02, 0.90, 0.68]);
    // Forward anchor winch drum (z = -1.30)
    pushCylAlongZ(tb2BronzeD, 0, 0.35, -1.36, -1.24, 0.075, 0.075, 8, [1.0, 0.88, 0.66], 0, 0.86, 0.94);
    // Raised aft machinery platform & step behind central fishing cockpit (z = +0.62 .. +1.26)
    pushColBox(tb2HullD, 0, 0.20, 0.56, 1.12, 0.10, 0.18, 0.6, [0.88, 0.82, 0.76], 0, 0, 0, 0, 0.88);
    pushColBox(tb2HullD, 0, 0.27, 0.94, 1.16, 0.05, 0.66, 0.55, [0.92, 0.86, 0.80], 0, 0, 0, 0, 0.94);

    // Sleek Brushed-Steel Clipper Bow Sheathing & Wave-Breaker Prow Armor (z = -1.80 .. -1.20)
    pushColBox(tb2NacelleD, 0, 0.32, -1.70, 0.16, 0.44, 0.28, 0.75, [0.94, 0.98, 1.04], 0, 0.38, 0, 0, 0.96);
    pushColBox(tb2NacelleD, 0, 0.54, -1.77, 0.13, 0.26, 0.22, 0.75, [0.98, 1.02, 1.06], 0, 0.24, 0, 0, 1.0);
    pushColBox(tb2BronzeD, 0, 0.44, -1.75, 0.175, 0.07, 0.26, 0.85, [1.06, 0.92, 0.66], 0, 0.30, 0, 0, 1.0);
    // Side brushed-steel chine armor strakes + ancient Filgaia ruin rune frieze plates on bow gunwales
    [-1, 1].forEach((side) => {
      pushColBox(tb2NacelleD, side * 0.44, 0.35, -1.28, 0.048, 0.11, 0.56, 0.7, [0.94, 0.98, 1.02], 0, -0.06, side * 0.34, 0, 0.94);
      pushColBox(tb2NacelleD, side * 0.66, 0.30, -0.78, 0.045, 0.11, 0.48, 0.7, [0.90, 0.94, 0.98], 0, 0, side * 0.18, 0, 0.92);
      // Subtle restrained glowing ancient ruin rune inlays along the bow plates (zero neon excess)
      for (let ri = 0; ri < 3; ri++) {
        const rz = -1.44 + ri * 0.17;
        const rx = side * (0.28 + ri * 0.095);
        pushColBox(tb2CoreD, rx, 0.42 - ri * 0.015, rz, 0.018, 0.028, 0.085, 1.0, [0.34, 0.88, 0.92], 0.72, -0.05, side * 0.34, 0);
      }
      // Subtle brass bow & aft guardrails (keeping central casting zone z = -0.74..+0.50 open)
      [-1.50, -1.16, -0.82].forEach((rz) => {
        const sMatch = tb2Stations.reduce((best, cur) => (Math.abs(cur.z - rz) < Math.abs(best.z - rz) ? cur : best));
        pushColBox(tb2BronzeD, side * sMatch.halfW, sMatch.sheerY + 0.075, rz, 0.028, 0.12, 0.028, 0.8, [1.02, 0.90, 0.68]);
      });
      pushPipeSeg(tb2BronzeD, side * 0.30, 0.61, -1.52, side * 0.68, 0.51, -0.82, 0.018, [1.04, 0.92, 0.70]);
      [0.64, 0.96, 1.24].forEach((rz) => {
        const sMatch = tb2Stations.reduce((best, cur) => (Math.abs(cur.z - rz) < Math.abs(best.z - rz) ? cur : best));
        pushColBox(tb2BronzeD, side * sMatch.halfW, sMatch.sheerY + 0.075, rz, 0.028, 0.12, 0.028, 0.8, [1.02, 0.90, 0.68]);
      });
      pushPipeSeg(tb2BronzeD, side * 0.76, 0.50, 0.64, side * 0.62, 0.54, 1.24, 0.018, [1.04, 0.92, 0.70]);
    });

    // Aft Steampunk Helm Console (z = +0.58, compact & behind the central fishing stance so forward/side casts are unobstructed)
    pushColBox(tb2HullD, 0, 0.39, 0.62, 0.44, 0.24, 0.26, 0.6, [0.88, 0.82, 0.74], 0, 0, 0, 0, 0.92);
    pushColBox(tb2NacelleD, 0, 0.54, 0.61, 0.40, 0.16, 0.22, 0.75, [0.92, 0.96, 1.02], 0, 0.24, 0, 0, 0.95);
    pushColBox(tb2BronzeD, 0, 0.64, 0.58, 0.42, 0.04, 0.18, 0.85, [1.04, 0.90, 0.66], 0, 0.18, 0, 0, 0.98);
    // Brass helm steering wheel & glowing cyan gauge dials facing forward toward the pilot
    pushColBox(tb2CoreD, -0.10, 0.56, 0.50, 0.065, 0.065, 0.025, 1.0, [0.42, 0.95, 0.98], 0.78);
    pushColBox(tb2CoreD,  0.10, 0.56, 0.50, 0.065, 0.065, 0.025, 1.0, [0.96, 0.84, 0.42], 0.72);
    pushCylAlongZ(tb2BronzeD, 0, 0.50, 0.43, 0.49, 0.11, 0.11, 8, [1.06, 0.92, 0.68], 0, 0.88, 0.96);

    // Central Stern Pressurized Condenser Boiler & Sight-Glass Core (z = +1.04)
    pushCylAlongZ(tb2NacelleD, 0, 0.42, 0.80, 1.24, 0.22, 0.20, 10, [0.90, 0.94, 1.0], 0, 0.84, 0.95);
    pushColBox(tb2BronzeD, 0, 0.42, 0.88, 0.47, 0.47, 0.06, 0.85, [1.04, 0.90, 0.66], 0, 0, 0, Math.PI * 0.25);
    pushColBox(tb2BronzeD, 0, 0.42, 1.16, 0.45, 0.45, 0.06, 0.85, [1.04, 0.90, 0.66], 0, 0, 0, Math.PI * 0.25);
    pushColBox(tb2CoreD, 0, 0.54, 1.02, 0.14, 0.09, 0.14, 1.0, [0.36, 0.92, 0.96], 0.82);

    // === HERO FOCAL ELEMENT: Two Symmetrical Deep-Sculpted Rear Steampunk Turbines (x = ±0.88, y = 0.44, z = 0.34..1.42) ===
    [-0.88, 0.88].forEach((tx) => {
      const sgn = tx < 0 ? -1 : 1;
      const ty = 0.44;
      const nz0 = 0.34, nz1 = 1.38;
      // Outer 12-sided brushed-steel shrouded barrel + flared intake lip + tapered exhaust nozzle
      pushCylAlongZ(tb2NacelleD, tx, ty, nz0 - 0.06, nz0, 0.225, 0.268, 12, [0.98, 1.02, 1.06], 0, 0.90, 0.98, 2.0);
      pushCylAlongZ(tb2NacelleD, tx, ty, nz0, nz1, 0.268, 0.260, 12, [0.94, 0.98, 1.04], 0, 0.86, 0.94, 2.0);
      pushCylAlongZ(tb2NacelleD, tx, ty, nz1, nz1 + 0.09, 0.258, 0.212, 12, [0.88, 0.92, 0.98], 0, 0.82, 0.90, 2.0);
      // Recessed hollow dark interior intake & exhaust bores (gives genuine 3D nozzle depth!)
      pushCylAlongZ(tb2NacelleD, tx, ty, nz0 - 0.06, nz0 + 0.28, 0.215, 0.182, 12, [0.32, 0.36, 0.40], 0, 0.45, 0.32, 1.0);
      pushCylAlongZ(tb2NacelleD, tx, ty, nz1 - 0.26, nz1 + 0.09, 0.182, 0.205, 12, [0.28, 0.34, 0.38], 0, 0.32, 0.48, 1.0);

      // Aged brass front/mid/rear riveted compression bands
      pushCylAlongZ(tb2BronzeD, tx, ty, nz0 - 0.02, nz0 + 0.07, 0.278, 0.278, 12, [1.06, 0.93, 0.68], 0, 0.94, 1.0, 2.0);
      pushCylAlongZ(tb2BronzeD, tx, ty, 0.82, 0.92, 0.276, 0.276, 12, [1.04, 0.90, 0.66], 0, 0.92, 0.98, 2.0);
      pushCylAlongZ(tb2BronzeD, tx, ty, nz1 - 0.05, nz1 + 0.03, 0.270, 0.266, 12, [1.06, 0.93, 0.68], 0, 0.92, 0.98, 2.0);

      // Heavy riveted brass mounting cradles gripping the stern hull & transom
      pushPipeSeg(tb2BronzeD, sgn * 0.62, 0.34, 0.56, tx, ty - 0.14, 0.56, 0.048, [1.02, 0.88, 0.64]);
      pushPipeSeg(tb2BronzeD, sgn * 0.58, 0.34, 1.12, tx, ty - 0.14, 1.12, 0.048, [1.02, 0.88, 0.64]);
      pushPipeSeg(tb2BronzeD, sgn * 0.64, 0.24, 0.72, tx, ty, 0.86, 0.038, [0.96, 0.84, 0.62]);

      // Oxidized verdigris copper overhead pressure pipe arch + hull feed manifold per turbine
      pushPipeSeg(tb2CopperD, tx, ty + 0.25, 0.48, tx, ty + 0.34, 0.56, 0.034, [0.96, 0.98, 0.95]);
      pushPipeSeg(tb2CopperD, tx, ty + 0.34, 0.56, tx, ty + 0.34, 1.18, 0.036, [1.0, 1.0, 0.98]);
      pushPipeSeg(tb2CopperD, tx, ty + 0.34, 1.18, tx, ty + 0.25, 1.24, 0.034, [0.96, 0.98, 0.95]);
      // Cross-feed oxidized copper pipe from central stern condenser into nacelle inner wall
      pushPipeSeg(tb2CopperD, sgn * 0.18, 0.44, 0.98, tx - sgn * 0.22, ty + 0.04, 0.92, 0.036, [0.98, 1.0, 0.96]);
      // Side oxidized copper pressure pipe sweeping forward along the outer rear quarter
      pushPipeSeg(tb2CopperD, sgn * 0.77, 0.31, -0.08, sgn * 0.83, 0.33, 0.42, 0.028, [0.96, 0.98, 0.94]);
      pushPipeSeg(tb2CopperD, sgn * 0.83, 0.33, 0.42, tx - sgn * 0.12, ty - 0.14, 0.66, 0.028, [0.96, 0.98, 0.94]);

      // Restrained internal energy core ring recessed deep inside the rear exhaust bore (z = 1.24)
      pushCylAlongZ(tb2CoreD, tx, ty, 1.20, 1.27, 0.142, 0.142, 10, [0.42, 0.94, 0.98], 0.85, 1.0, 1.0);
      // Small restrained sight-glass pulse window on outer turbine casing
      pushColBox(tb2CoreD, tx + sgn * 0.25, ty + 0.06, 0.87, 0.03, 0.075, 0.18, 1.0, [0.38, 0.92, 0.96], 0.76);
    });

    // Subtle hydro-stabilizer trim planes below stern quarters
    pushColBox(tb2NacelleD, -0.82, 0.16, 0.26, 0.28, 0.038, 0.46, 0.8, [0.90, 0.94, 1.0], 0, 0, 0.16, -0.14);
    pushColBox(tb2NacelleD,  0.82, 0.16, 0.26, 0.28, 0.038, 0.46, 0.8, [0.90, 0.94, 1.0], 0, 0, -0.16, 0.14);

    // Starboard stern brass pennant mast at (+0.52, 0.36..1.10, +1.22)
    pushColPrism(tb2BronzeD, 0.52, 0.36, 1.22, 0.030, 0.030, 0.020, 0.020, 0.74, 6, 0, 0.9, [1.04, 0.92, 0.68]);
    pushColPrism(tb2CoreD, 0.52, 1.10, 1.22, 0.034, 0.034, 0.010, 0.010, 0.07, 6, 0, 1.0, [0.46, 0.96, 1.0], 0.86);

    // Sculpted 8-blade pitched turbine impeller rotor + central brass spinner cone (centered at 0,0,0)
    const tb2RotorD = mkColAcc();
    pushCylAlongZ(tb2RotorD, 0, 0, -0.09, 0.04, 0.018, 0.068, 8, [1.06, 0.94, 0.70], 0, 0.90, 1.0);
    pushCylAlongZ(tb2RotorD, 0, 0, 0.04, 0.08, 0.068, 0.056, 8, [0.92, 0.82, 0.62], 0, 0.86, 0.92);
    for (let bi = 0; bi < 8; bi++) {
      const ang = (bi / 8) * Math.PI * 2;
      const bx = Math.cos(ang) * 0.125;
      const by = Math.sin(ang) * 0.125;
      pushColBox(tb2RotorD, bx, by, 0.0, 0.145, 0.036, 0.052, 0.85, bi % 2 === 0 ? [1.04, 0.94, 0.74] : [0.88, 0.92, 0.98], 0, 0.42, 0, ang, 0.96);
    }
    const turbineBoatRotor = mkColMesh(tb2RotorD);

    // Stern pressure governor flywheel centered at (0,0,0), mounted at (0, 0.63, 1.02)
    const tb2GovD = mkColAcc();
    pushCylAlongZ(tb2GovD, 0, 0, -0.025, 0.025, 0.11, 0.11, 10, [1.04, 0.92, 0.68], 0, 0.9, 1.0);
    pushColBox(tb2GovD, 0, 0, 0, 0.24, 0.028, 0.028, 0.8, [1.08, 0.96, 0.72]);
    pushColBox(tb2GovD, 0, 0, 0, 0.028, 0.24, 0.028, 0.8, [1.08, 0.96, 0.72]);
    const turbineBoatGovernor = mkColMesh(tb2GovD);

    // Articulated bronze stern rudder for Boat 02 pivoted locally at (0, 0.22, 1.32)
    const tb2RudderD = mkColAcc();
    pushColBox(tb2RudderD, 0, -0.04, 0.05, 0.07, 0.52, 0.09, 0.85, [0.98, 0.86, 0.64]);
    pushColBox(tb2RudderD, 0, -0.10, 0.23, 0.055, 0.44, 0.32, 0.85, [1.04, 0.92, 0.70]);
    const turbineBoatRudder = mkColMesh(tb2RudderD);

    // Articulated bow brass crest lamp pivoted locally at (0, 0.68, -1.70)
    const tb2LampD = mkColAcc();
    pushColBox(tb2LampD, 0, -0.05, 0.02, 0.07, 0.12, 0.07, 0.9, [0.96, 0.84, 0.62]);
    pushColBox(tb2LampD, 0, 0.04, 0.0, 0.16, 0.12, 0.16, 0.9, [1.04, 0.92, 0.68]);
    pushColPrism(tb2LampD, 0, -0.02, -0.01, 0.068, 0.068, 0.076, 0.076, 0.11, 6, 0.2, 1.0, [1.0, 0.94, 0.74], 0.95);
    const turbineBoatHeadlamp = mkColMesh(tb2LampD);

    const turbineBoatHull = mkColMesh(tb2HullD);
    const turbineBoatBronzework = mkColMesh(tb2BronzeD);
    const turbineBoatCopper = mkColMesh(tb2CopperD);
    const turbineBoatNacelles = mkColMesh(tb2NacelleD);
    const turbineBoatCore = mkColMesh(tb2CoreD);

    // Keep legacy aliases pointing cleanly to the new Boat 02 sub-meshes for compatibility
    const turboBoatBody = turbineBoatNacelles;
    const turboBoatTrim = turbineBoatBronzework;
    const turboBoatGlow = turbineBoatCore;

    // Left-edge pivoted quad for the hero's dynamic flowing crimson scarf tail
    const scarfTail = (() => {
      const w = 0.56, hh = 0.14;
      return createMesh(
        [0, -hh, 0, w, -hh, 0, w, hh, 0, 0, -hh, 0, w, hh, 0, 0, hh, 0],
        [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
        [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0]
      );
    })();

    // === 3D HOUSE INTERIOR DIORAMA (separate cozy PS1 room centered at 0,0,0) ===
    const hiFloorD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(hiFloorD, 0.0, 0.0, 0.0, 7.6, 6.4, 1, 1, 5);
    const hiFloor = createMesh(hiFloorD.pos, hiFloorD.norm, hiFloorD.uv, hiFloorD.em);

    const hiRugD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(hiRugD, 0.0, 0.018, 0.45, 3.0, 2.1, 1, 1, 1);
    const hiRug = createMesh(hiRugD.pos, hiRugD.norm, hiRugD.uv, hiRugD.em);

    const hiWallsD = { pos:[], norm:[], uv:[], em:[] };
    // Back wall (z = -3.1), Left wall (x = -3.7), Right wall (x = +3.7)
    pushBox(hiWallsD, 0.0, 1.80, -3.22, 7.65, 3.60, 0.24, 0.45);
    pushBox(hiWallsD, -3.82, 1.80, 0.0, 0.24, 3.60, 6.68, 0.45);
    pushBox(hiWallsD, 3.82, 1.80, 0.0, 0.24, 3.60, 6.68, 0.45);
    // Subtle outer skirting floor pad so corners look sealed
    pushBox(hiWallsD, 0.0, -0.18, 0.0, 8.0, 0.32, 6.8, 0.3);
    const hiWalls = createMesh(hiWallsD.pos, hiWallsD.norm, hiWallsD.uv, hiWallsD.em);

    const hiBeamsD = { pos:[], norm:[], uv:[], em:[] };
    // Vertical timber corner & mid wall posts
    [-3.66, -0.25, 3.66].forEach(bx => pushBox(hiBeamsD, bx, 1.80, -3.05, 0.22, 3.62, 0.22, 0.55));
    pushBox(hiBeamsD, -3.66, 1.80, 0.0, 0.22, 3.62, 0.22, 0.55);
    pushBox(hiBeamsD, 3.66, 1.80, 0.0, 0.22, 3.62, 0.22, 0.55);
    pushBox(hiBeamsD, -3.66, 1.80, 3.02, 0.22, 3.62, 0.22, 0.55);
    pushBox(hiBeamsD, 3.66, 1.80, 3.02, 0.22, 3.62, 0.22, 0.55);
    // Baseboards & ceiling rafters
    pushBox(hiBeamsD, 0.0, 0.14, -3.06, 7.42, 0.28, 0.14, 0.5);
    pushBox(hiBeamsD, -3.66, 0.14, 0.0, 0.14, 0.28, 6.24, 0.5);
    pushBox(hiBeamsD, 3.66, 0.14, 0.0, 0.14, 0.28, 6.24, 0.5);
    pushBox(hiBeamsD, 0.0, 3.48, -3.04, 7.64, 0.24, 0.26, 0.55);
    pushBox(hiBeamsD, -3.64, 3.48, 0.0, 0.26, 0.24, 6.32, 0.55);
    pushBox(hiBeamsD, 3.64, 3.48, 0.0, 0.26, 0.24, 6.32, 0.55);
    // Center overhead ceiling beam supporting the Lv.2 crystal lamp
    pushBox(hiBeamsD, 0.0, 3.46, -0.35, 7.45, 0.22, 0.26, 0.55);
    const hiBeams = createMesh(hiBeamsD.pos, hiBeamsD.norm, hiBeamsD.uv, hiBeamsD.em);

    // Back-left window looking outside (x = -1.75, y = 2.02, z = -3.06)
    const hiWinFrameD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiWinFrameD, -1.75, 2.74, -3.04, 1.72, 0.14, 0.22, 0.6);
    pushBox(hiWinFrameD, -1.75, 1.30, -3.04, 1.80, 0.16, 0.28, 0.6); // sill
    pushBox(hiWinFrameD, -2.54, 2.02, -3.04, 0.14, 1.50, 0.22, 0.6);
    pushBox(hiWinFrameD, -0.96, 2.02, -3.04, 0.14, 1.50, 0.22, 0.6);
    pushBox(hiWinFrameD, -1.75, 2.02, -3.01, 0.08, 1.36, 0.10, 0.6); // vertical mullion
    pushBox(hiWinFrameD, -1.75, 2.02, -3.01, 1.48, 0.08, 0.10, 0.6); // horizontal mullion
    const hiWinFrame = createMesh(hiWinFrameD.pos, hiWinFrameD.norm, hiWinFrameD.uv, hiWinFrameD.em);

    const hiWinPaneD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiWinPaneD, -1.75, 2.02, -3.08, 1.48, 1.34, 0.04, 0.5, 1.0);
    const hiWinPane = createMesh(hiWinPaneD.pos, hiWinPaneD.norm, hiWinPaneD.uv, hiWinPaneD.em);

    // Volumetric slanted sun/moon beam + floor light patch
    const hiLightShaftD = { pos:[], norm:[], uv:[], em:[] };
    pushRotatedBox(hiLightShaftD, -1.20, 1.25, -1.55, 1.36, 2.85, 0.08, -0.68, 0.18, -0.22, 0.5, 1.0);
    const hiLightShaft = createMesh(hiLightShaftD.pos, hiLightShaftD.norm, hiLightShaftD.uv, hiLightShaftD.em);

    const hiFloorLightD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(hiFloorLightD, -1.10, 0.028, -0.85, 1.85, 1.65, 1, 1, 1);
    const hiFloorLight = createMesh(hiFloorLightD.pos, hiFloorLightD.norm, hiFloorLightD.uv, hiFloorLightD.em);

    // Back-right Fish Trophy Frame (x = 1.05, y = 2.06, z = -3.04)
    const hiFrameWoodD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiFrameWoodD, 1.05, 2.66, -3.02, 1.92, 0.14, 0.16, 0.6);
    pushBox(hiFrameWoodD, 1.05, 1.46, -3.02, 1.92, 0.14, 0.16, 0.6);
    pushBox(hiFrameWoodD, 0.16, 2.06, -3.02, 0.14, 1.28, 0.16, 0.6);
    pushBox(hiFrameWoodD, 1.94, 2.06, -3.02, 0.14, 1.28, 0.16, 0.6);
    const hiFrameWood = createMesh(hiFrameWoodD.pos, hiFrameWoodD.norm, hiFrameWoodD.uv, hiFrameWoodD.em);

    const hiFrameBackD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiFrameBackD, 1.05, 2.06, -3.07, 1.68, 1.10, 0.06, 0.5);
    const hiFrameBack = createMesh(hiFrameBackD.pos, hiFrameBackD.norm, hiFrameBackD.uv, hiFrameBackD.em);

    const hiFrameTrimD = { pos:[], norm:[], uv:[], em:[] };
    // Brass corner plaques on trophy frame
    [[0.20, 2.62], [1.90, 2.62], [0.20, 1.50], [1.90, 1.50]].forEach(([fx, fy]) => {
      pushBox(hiFrameTrimD, fx, fy, -2.93, 0.14, 0.14, 0.06, 0.8);
    });
    pushBox(hiFrameTrimD, 1.05, 1.38, -2.92, 0.68, 0.12, 0.05, 0.8); // bottom brass nameplate
    const hiFrameTrim = createMesh(hiFrameTrimD.pos, hiFrameTrimD.norm, hiFrameTrimD.uv, hiFrameTrimD.em);

    // Small shelf under the fish frame
    const hiShelfD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiShelfD, 1.05, 0.96, -2.86, 1.72, 0.10, 0.42, 0.6);
    pushBox(hiShelfD, 0.42, 0.82, -2.94, 0.10, 0.24, 0.26, 0.6);
    pushBox(hiShelfD, 1.68, 0.82, -2.94, 0.10, 0.24, 0.26, 0.6);
    const hiShelf = createMesh(hiShelfD.pos, hiShelfD.norm, hiShelfD.uv, hiShelfD.em);

    // Straw Bed on the left side (x = -2.35, z = -0.45)
    const hiBedWoodD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiBedWoodD, -2.35, 0.22, -0.45, 1.78, 0.22, 2.38, 0.6);
    pushBox(hiBedWoodD, -2.35, 0.62, -1.62, 1.84, 0.82, 0.14, 0.6); // headboard
    pushBox(hiBedWoodD, -2.35, 0.36, 0.72, 1.80, 0.42, 0.12, 0.6); // footboard
    [[-3.16, -1.56], [-1.54, -1.56], [-3.16, 0.66], [-1.54, 0.66]].forEach(([lx, lz]) => {
      pushBox(hiBedWoodD, lx, 0.12, lz, 0.16, 0.24, 0.16, 0.7);
    });
    const hiBedWood = createMesh(hiBedWoodD.pos, hiBedWoodD.norm, hiBedWoodD.uv, hiBedWoodD.em);

    const hiBedStrawD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiBedStrawD, -2.35, 0.42, -0.45, 1.62, 0.22, 2.18, 0.8);
    const hiBedStraw = createMesh(hiBedStrawD.pos, hiBedStrawD.norm, hiBedStrawD.uv, hiBedStrawD.em);

    const hiBedBlanketD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiBedBlanketD, -2.35, 0.49, 0.02, 1.68, 0.16, 1.24, 0.65);
    const hiBedBlanket = createMesh(hiBedBlanketD.pos, hiBedBlanketD.norm, hiBedBlanketD.uv, hiBedBlanketD.em);

    const hiBedPillowD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiBedPillowD, -2.35, 0.60, -1.16, 0.96, 0.18, 0.46, 0.7);
    const hiBedPillow = createMesh(hiBedPillowD.pos, hiBedPillowD.norm, hiBedPillowD.uv, hiBedPillowD.em);

    // Small nightstand beside bed (x = -1.05, z = -1.25)
    const hiSideTableD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiSideTableD, -1.02, 0.36, -1.32, 0.64, 0.72, 0.56, 0.6);
    pushBox(hiSideTableD, -1.02, 0.74, -1.32, 0.72, 0.08, 0.64, 0.6);
    const hiSideTable = createMesh(hiSideTableD.pos, hiSideTableD.norm, hiSideTableD.uv, hiSideTableD.em);

    // Wooden Chest on the right side (x = 2.65, z = 0.20)
    const hiChestWoodD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiChestWoodD, 2.65, 0.36, 0.20, 1.05, 0.72, 1.50, 0.65);
    pushBox(hiChestWoodD, 2.65, 0.78, 0.20, 1.10, 0.16, 1.54, 0.65);
    const hiChestWood = createMesh(hiChestWoodD.pos, hiChestWoodD.norm, hiChestWoodD.uv, hiChestWoodD.em);

    const hiChestTrimD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiChestTrimD, 2.65, 0.78, -0.35, 1.14, 0.20, 0.10, 0.8);
    pushBox(hiChestTrimD, 2.65, 0.78, 0.75, 1.14, 0.20, 0.10, 0.8);
    pushBox(hiChestTrimD, 2.11, 0.66, 0.20, 0.08, 0.20, 0.22, 0.8); // front brass lock clasp
    const hiChestTrim = createMesh(hiChestTrimD.pos, hiChestTrimD.norm, hiChestTrimD.uv, hiChestTrimD.em);

    // Antique Heater & Metallic Chimney Pipe in back-right corner (x = 2.68, z = -2.18)
    const hiHeaterBodyD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiHeaterBodyD, 2.68, 0.08, -2.18, 1.24, 0.16, 1.24, 0.55); // hearth stone base
    pushPrism(hiHeaterBodyD, 2.68, 0.16, -2.18, 0.48, 0.48, 0.42, 0.42, 0.92, 8, 0.2, 0.6); // stove body
    pushPrism(hiHeaterBodyD, 2.68, 1.08, -2.18, 0.46, 0.46, 0.24, 0.24, 0.22, 8, 0.2, 0.6); // tapered hood
    const hiHeaterBody = createMesh(hiHeaterBodyD.pos, hiHeaterBodyD.norm, hiHeaterBodyD.uv, hiHeaterBodyD.em);

    const hiHeaterEmberD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiHeaterEmberD, 2.38, 0.54, -1.86, 0.34, 0.28, 0.10, 0.5, 1.0);
    const hiHeaterEmber = createMesh(hiHeaterEmberD.pos, hiHeaterEmberD.norm, hiHeaterEmberD.uv, hiHeaterEmberD.em);

    const hiChimneyPipeD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(hiChimneyPipeD, 2.68, 1.28, -2.18, 0.18, 0.18, 0.18, 0.18, 2.40, 8, 0.15, 0.5);
    const hiChimneyPipe = createMesh(hiChimneyPipeD.pos, hiChimneyPipeD.norm, hiChimneyPipeD.uv, hiChimneyPipeD.em);

    const hiChimneyCollarD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(hiChimneyCollarD, 2.68, 2.28, -2.18, 0.22, 0.22, 0.22, 0.22, 0.12, 8, 0.15, 0.6);
    pushPrism(hiChimneyCollarD, 2.68, 3.44, -2.18, 0.30, 0.30, 0.26, 0.26, 0.20, 8, 0.15, 0.6);
    const hiChimneyCollar = createMesh(hiChimneyCollarD.pos, hiChimneyCollarD.norm, hiChimneyCollarD.uv, hiChimneyCollarD.em);

    // Front Exit Doorway mat & flanking jambs at south edge (x = 0, z = 2.86)
    const hiDoorMatD = { pos:[], norm:[], uv:[], em:[] };
    pushPlane(hiDoorMatD, 0.0, 0.022, 2.72, 1.56, 0.78, 1, 1, 1);
    const hiDoorMat = createMesh(hiDoorMatD.pos, hiDoorMatD.norm, hiDoorMatD.uv, hiDoorMatD.em);

    const hiDoorFrameD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiDoorFrameD, -0.88, 0.62, 3.04, 0.18, 1.24, 0.24, 0.6);
    pushBox(hiDoorFrameD, 0.88, 0.62, 3.04, 0.18, 1.24, 0.24, 0.6);
    const hiDoorFrame = createMesh(hiDoorFrameD.pos, hiDoorFrameD.norm, hiDoorFrameD.uv, hiDoorFrameD.em);

    // Level 2 Crystal Workshop Upgrades (hanging cyan lamp & crystal clusters on shelf/corners)
    const hiLv2LampD = { pos:[], norm:[], uv:[], em:[] };
    pushBox(hiLv2LampD, 0.0, 3.02, -0.35, 0.06, 0.88, 0.06, 0.5);
    pushPrism(hiLv2LampD, 0.0, 2.52, -0.35, 0.34, 0.34, 0.16, 0.16, 0.18, 6, 0.3, 0.7);
    const hiLv2Lamp = createMesh(hiLv2LampD.pos, hiLv2LampD.norm, hiLv2LampD.uv, hiLv2LampD.em);

    const hiLv2LampGlowD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(hiLv2LampGlowD, 0.0, 2.16, -0.35, 0.18, 0.18, 0.04, 0.04, 0.38, 6, 0.2, 0.6, 1.0);
    const hiLv2LampGlow = createMesh(hiLv2LampGlowD.pos, hiLv2LampGlowD.norm, hiLv2LampGlowD.uv, hiLv2LampGlowD.em);

    const hiLv2CrystalsD = { pos:[], norm:[], uv:[], em:[] };
    pushPrism(hiLv2CrystalsD, 0.48, 1.00, -2.84, 0.09, 0.09, 0.02, 0.02, 0.36, 5, 0.2, 0.6, 1.0);
    pushPrism(hiLv2CrystalsD, 1.62, 1.00, -2.84, 0.10, 0.10, 0.02, 0.02, 0.42, 5, -0.4, 0.6, 1.0);
    pushPrism(hiLv2CrystalsD, -1.02, 0.78, -1.32, 0.09, 0.09, 0.02, 0.02, 0.32, 5, 0.5, 0.6, 1.0);
    const hiLv2Crystals = createMesh(hiLv2CrystalsD.pos, hiLv2CrystalsD.norm, hiLv2CrystalsD.uv, hiLv2CrystalsD.em);

    // --- Stage 2: Sculpted Map 1.0 Living Lakebed, Biome Algae, Wild Arms Sunken Relics & Micro Fauna ---
    const lbSeed = (() => {
      let s = 42071;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    })();

    // 1. Sculpted 54x54 Map 1.0 lakebed (x in [-38.5..3.8], z in [-22.5..22.5])
    const lbPos = [], lbNorm = [], lbUv = [], lbEm = [], lbAo = [], lbCol = [];
    const lbSeg = 54;
    const lbX0 = -38.5, lbX1 = 3.8, lbZ0 = -22.5, lbZ1 = 22.5;
    const lbVert = (ix, iz) => {
      const fx = ix / lbSeg, fz = iz / lbSeg;
      const x = lbX0 + fx * (lbX1 - lbX0);
      const z = lbZ0 + fz * (lbZ1 - lbZ0);
      const y = sampleCanyonLakebedY(x, z);
      const e = 0.38;
      const hx = sampleCanyonLakebedY(x + e, z) - sampleCanyonLakebedY(x - e, z);
      const hz = sampleCanyonLakebedY(x, z + e) - sampleCanyonLakebedY(x, z - e);
      let nx = -hx, ny = 2.0 * e, nz = -hz;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const avgNb = 0.25 * (
        sampleCanyonLakebedY(x + e * 1.8, z) + sampleCanyonLakebedY(x - e * 1.8, z) +
        sampleCanyonLakebedY(x, z + e * 1.8) + sampleCanyonLakebedY(x, z - e * 1.8)
      );
      const concavity = Math.max(0, Math.min(1, (avgNb - y) * 3.8));
      const depthK = Math.max(0, Math.min(1, (-y - 0.85) / 4.80));
      const r = (0.94 * (1 - depthK) + 0.50 * depthK) * (1.0 - concavity * 0.20);
      const g = (0.87 * (1 - depthK) + 0.56 * depthK) * (1.0 - concavity * 0.16);
      const b = (0.72 * (1 - depthK) + 0.58 * depthK) * (1.0 - concavity * 0.12);
      const ao = Math.max(0.56, 0.98 - depthK * 0.20 - concavity * 0.22);
      return { x, y, z, nx, ny, nz, u: fx * 12.0, v: fz * 12.0, r, g, b, ao };
    };
    const pushLbV = (v) => {
      lbPos.push(v.x, v.y, v.z);
      lbNorm.push(v.nx, v.ny, v.nz);
      lbUv.push(v.u, v.v);
      lbEm.push(0);
      lbAo.push(v.ao);
      lbCol.push(v.r, v.g, v.b);
    };
    for (let ix = 0; ix < lbSeg; ix++) {
      for (let iz = 0; iz < lbSeg; iz++) {
        const v00 = lbVert(ix, iz);
        const v10 = lbVert(ix + 1, iz);
        const v11 = lbVert(ix + 1, iz + 1);
        const v01 = lbVert(ix, iz + 1);
        pushLbV(v00); pushLbV(v01); pushLbV(v11);
        pushLbV(v00); pushLbV(v11); pushLbV(v10);
      }
    }
    const canyonLakebed = createMesh(lbPos, lbNorm, lbUv, lbEm, null, lbAo, lbCol);

    // Helper for multi-blade swaying underwater algae/kelp tufts
    function buildAlgaeTuftBatch(placements, tipEmissive = 0.0) {
      const pos = [], norm = [], uv = [], em = [], wind = [], ao = [], col = [];
      placements.forEach(([cx, baseY, cz, blades, hBase, cBase, cTip]) => {
        for (let bi = 0; bi < blades; bi++) {
          const ang = (bi / blades) * Math.PI * 2 + lbSeed() * 0.7;
          const offR = 0.06 + lbSeed() * 0.26;
          const bx = cx + Math.cos(ang) * offR;
          const bz = cz + Math.sin(ang) * offR;
          const bh = hBase * (0.68 + lbSeed() * 0.56);
          const bw = 0.09 + lbSeed() * 0.06;
          const yaw = ang + (lbSeed() - 0.5) * 1.1;
          const sx = Math.cos(yaw), sz = Math.sin(yaw);
          const nx = -sz, nz = sx;
          const segs = 3;
          const lean = (lbSeed() - 0.5) * 0.24;
          for (let si = 0; si < segs; si++) {
            const t0 = si / segs, t1 = (si + 1) / segs;
            const w0 = bw * (1.0 - t0 * 0.62);
            const w1 = bw * (1.0 - t1 * 0.72);
            const y0 = baseY + t0 * bh;
            const y1 = baseY + t1 * bh;
            const sw0 = Math.sin(t0 * 2.4) * 0.08 + t0 * lean;
            const sw1 = Math.sin(t1 * 2.4) * 0.08 + t1 * lean;
            const p0L = [bx - sx * w0 + nx * sw0, y0, bz - sz * w0 + nz * sw0];
            const p0R = [bx + sx * w0 + nx * sw0, y0, bz + sz * w0 + nz * sw0];
            const p1L = [bx - sx * w1 + nx * sw1, y1, bz - sz * w1 + nz * sw1];
            const p1R = [bx + sx * w1 + nx * sw1, y1, bz + sz * w1 + nz * sw1];
            const cr0 = cBase[0] + (cTip[0] - cBase[0]) * t0;
            const cg0 = cBase[1] + (cTip[1] - cBase[1]) * t0;
            const cb0 = cBase[2] + (cTip[2] - cBase[2]) * t0;
            const cr1 = cBase[0] + (cTip[0] - cBase[0]) * t1;
            const cg1 = cBase[1] + (cTip[1] - cBase[1]) * t1;
            const cb1 = cBase[2] + (cTip[2] - cBase[2]) * t1;
            const wn0 = Math.pow(t0, 1.35) * 1.15;
            const wn1 = Math.pow(t1, 1.35) * 1.15;
            const em0 = t0 > 0.55 ? tipEmissive * t0 : 0.0;
            const em1 = t1 > 0.55 ? tipEmissive * t1 : 0.0;
            const ao0 = 0.62 + 0.34 * t0;
            const ao1 = 0.62 + 0.34 * t1;
            const pushV = (p, u, v, nSign, wn, emv, aov, cr, cg, cb) => {
              pos.push(p[0], p[1], p[2]);
              norm.push(nx * nSign, 0.25, nz * nSign);
              uv.push(u, v);
              em.push(emv);
              wind.push(wn);
              ao.push(aov);
              col.push(cr, cg, cb);
            };
            // Double-sided ribbon (front + back) so algae reads full from any orbit angle
            pushV(p0L, 0, t0, 1, wn0, em0, ao0, cr0, cg0, cb0);
            pushV(p0R, 1, t0, 1, wn0, em0, ao0, cr0, cg0, cb0);
            pushV(p1R, 1, t1, 1, wn1, em1, ao1, cr1, cg1, cb1);
            pushV(p0L, 0, t0, 1, wn0, em0, ao0, cr0, cg0, cb0);
            pushV(p1R, 1, t1, 1, wn1, em1, ao1, cr1, cg1, cb1);
            pushV(p1L, 0, t1, 1, wn1, em1, ao1, cr1, cg1, cb1);

            pushV(p0R, 1, t0, -1, wn0, em0, ao0, cr0, cg0, cb0);
            pushV(p0L, 0, t0, -1, wn0, em0, ao0, cr0, cg0, cb0);
            pushV(p1L, 0, t1, -1, wn1, em1, ao1, cr1, cg1, cb1);
            pushV(p0R, 1, t0, -1, wn0, em0, ao0, cr0, cg0, cb0);
            pushV(p1L, 0, t1, -1, wn1, em1, ao1, cr1, cg1, cb1);
            pushV(p1R, 1, t1, -1, wn1, em1, ao1, cr1, cg1, cb1);
          }
        }
      });
      return createMesh(pos, norm, uv, em, wind, ao, col);
    }

    // 2. Map 1.0 swaying algae clusters (pier, islet, waterfall, arches, wreck, deep pockets)
    const canyonAlgaeSpots = [];
    const algaeCenters = [
      [-1.8, -1.8, 5], [-2.5, 2.2, 5], [-3.2, 7.6, 5], [-4.8, -4.6, 4],
      [-14.5, 1.5, 6], [-16.2, 5.4, 5], [-20.8, 5.0, 5], [-21.6, -0.6, 5], [-17.8, -2.2, 5],
      [-7.8, -15.4, 5], [-2.8, -14.8, 4], [-11.5, -16.2, 4],
      [-23.0, -9.8, 4], [-25.5, -7.2, 4], [-29.0, 3.6, 5], [-26.2, 11.4, 5],
      [-11.8, 9.8, 5], [-13.6, 11.6, 4], [-8.8, 13.8, 4], [-32.4, -10.8, 4],
      [-32.5, 5.2, 4], [-29.0, 15.8, 4], [-19.0, 16.0, 4], [-7.2, 16.8, 4],
      [-6.8, 18.2, 6], [-1.6, 18.2, 6], [-6.4, 19.6, 5], [-1.8, 19.6, 5]
    ];
    algaeCenters.forEach(([cx, cz, cnt], ci) => {
      for (let i = 0; i < cnt; i++) {
        const ax = cx + (lbSeed() - 0.5) * 3.0;
        const az = cz + (lbSeed() - 0.5) * 2.8;
        if (Math.hypot(ax + 18.0, az - 2.0) < 2.95) continue;
        if (Math.abs(ax + 4.2) < 1.45 && az > 16.4) continue;
        const by = sampleCanyonLakebedY(ax, az) - 0.04;
        const cBase = ci % 2 === 0 ? [0.16, 0.34, 0.24] : [0.22, 0.36, 0.20];
        const cTip = ci % 2 === 0 ? [0.34, 0.68, 0.48] : [0.46, 0.68, 0.34];
        const nearSouthFlank = az > 17.2 && Math.abs(ax + 4.2) >= 1.45;
        const hScale = nearSouthFlank ? (0.62 + lbSeed() * 0.65) : (0.42 + lbSeed() * 0.56);
        canyonAlgaeSpots.push([ax, by, az, 3 + Math.floor(lbSeed() * 3), hScale, cBase, cTip]);
      }
    });
    const canyonAlgae = buildAlgaeTuftBatch(canyonAlgaeSpots, 0.0);

    // 3. Map 1.0 Wild Arms sunken wreckage, ancient Golem gear/gauntlet, amphorae & ether crystals
    const cRelicD = mkMeshAcc();
    const cRelicMetD = mkMeshAcc();
    // Sunken Merchant Barge ribs & cargo crates at (-11.8, 9.6)
    const bargeX = -11.8, bargeZ = 9.6;
    const bargeY = sampleCanyonLakebedY(bargeX, bargeZ);
    pushRotatedBox(cRelicD, bargeX, bargeY + 0.14, bargeZ, 0.42, 0.22, 3.85, 0.04, 0.38, 0.08, 0.65);
    for (let ri = -2; ri <= 2; ri++) {
      const rx = bargeX + Math.sin(0.38) * (ri * 0.72);
      const rz = bargeZ + Math.cos(0.38) * (ri * 0.72);
      const ry = sampleCanyonLakebedY(rx, rz);
      pushRotatedBox(cRelicD, rx - 0.58, ry + 0.34, rz + 0.18, 0.14, 0.85, 0.18, 0.12, 0.38, -0.46, 0.58);
      pushRotatedBox(cRelicD, rx + 0.58, ry + 0.30, rz - 0.18, 0.14, 0.78, 0.18, -0.08, 0.38, 0.52, 0.58);
    }
    pushRotatedBox(cRelicD, bargeX + 1.2, sampleCanyonLakebedY(bargeX + 1.2, bargeZ + 0.9) + 0.20, bargeZ + 0.9, 0.68, 0.48, 0.56, 0.08, 0.9, -0.1, 0.72);
    // Iron Anchor resting near barge bow
    const anX = -10.2, anZ = 8.4, anY = sampleCanyonLakebedY(anX, anZ);
    pushRotatedBox(cRelicMetD, anX, anY + 0.14, anZ, 0.14, 0.14, 1.08, 0.12, 0.72, 0.05, 0.6);
    pushRotatedBox(cRelicMetD, anX + 0.32, anY + 0.14, anZ + 0.24, 0.82, 0.14, 0.14, 0.12, 0.72, 0.05, 0.6);
    pushRotatedBox(cRelicMetD, anX - 0.28, anY + 0.18, anZ - 0.22, 0.42, 0.10, 0.10, 0.12, 0.72, 0.05, 0.6);

    // Fallen ancient Filgaia column drums, sunken causeway flagstones & amphorae linking ruin zones
    [
      [-22.2, -9.2, 0.46, 0.78, 0.45], [-21.4, -10.1, 0.42, 0.64, -0.25],
      [-25.8, 11.4, 0.48, 0.82, 0.15], [-26.7, 10.6, 0.38, 0.56, 0.72],
      [-16.4, -6.2, 0.44, 0.62, 0.30], [-19.6, 7.6, 0.46, 0.66, -0.40],
      [-10.8, 14.8, 0.42, 0.58, 0.65]
    ].forEach(([cx, cz, cr, ch, yaw]) => {
      const cy = sampleCanyonLakebedY(cx, cz);
      pushPrism(cRelicD, cx, cy - 0.08, cz, cr, cr, cr * 0.95, cr * 0.95, ch, 8, yaw, 0.5);
    });
    // Submerged hydraulic causeway pavers & sunken stepped footings (navigable clearances kept above -0.58)
    [
      [-18.8, -6.4, 1.45, 0.24, 1.65, 0.18], [-17.4, -3.4, 1.55, 0.24, 1.45, -0.14],
      [-21.2, 6.2, 1.60, 0.26, 1.50, 0.22], [-22.6, 8.6, 1.45, 0.24, 1.65, -0.10],
      [-16.2, 10.4, 1.35, 0.22, 1.35, 0.42], [-11.8, 14.2, 1.55, 0.24, 1.45, 0.62],
      [-8.2, 16.4, 1.45, 0.24, 1.45, 0.38]
    ].forEach(([px, pz, sx, sy, sz, yaw], pi) => {
      const py = Math.min(-0.62, sampleCanyonLakebedY(px, pz) + 0.10);
      pushRotatedBox(cRelicD, px, py, pz, sx, sy, sz, 0.04, yaw, -0.03, 0.55);
      if (pi % 2 === 0) {
        pushColBox(canyonRuinSandstoneD, px, py + 0.11, pz, sx * 0.68, 0.10, sz * 0.68, 0.65, [0.95, 0.85, 0.78], 0, 0.04, yaw, -0.03, 0.82);
      } else {
        pushColBox(canyonRuinBronzeD, px + 0.25, py + 0.12, pz - 0.18, 0.18, 0.18, 1.15, 0.85, [0.88, 0.96, 0.92], 0, 0.06, yaw + 0.35, 0.04, 0.84);
      }
    });
    // Fallen engraved stone tablets on the lakebed with faint underwater rune gleam
    [
      [-16.2, -13.2, 0.42], [-13.6, 4.6, -0.58], [-22.4, -2.6, 0.85], [-6.8, 16.8, 0.24]
    ].forEach(([tx, tz, yaw]) => {
      const ty = Math.min(-0.58, sampleCanyonLakebedY(tx, tz) + 0.12);
      pushRotatedBox(cRelicD, tx, ty, tz, 1.12, 0.22, 0.82, 0.08, yaw, -0.06, 0.62);
      pushColBox(canyonRuinRuneD, tx, ty + 0.12, tz, 0.62, 0.05, 0.42, 0.95, [0.55, 0.96, 0.96], 0.42, 0.08, yaw, -0.06, 0.95);
    });
    [
      [-3.8, -0.8], [-3.2, 6.2], [-15.8, 4.9], [-12.9, 8.9], [-21.8, -8.3]
    ].forEach(([ax, az], ai) => {
      const ay = sampleCanyonLakebedY(ax, az);
      pushPrism(cRelicD, ax, ay - 0.02, az, 0.16, 0.16, 0.24, 0.24, 0.26, 7, ai * 0.6, 0.55);
      pushPrism(cRelicD, ax, ay + 0.22, az, 0.24, 0.24, 0.11, 0.11, 0.22, 7, ai * 0.6, 0.55);
    });

    // Half-buried colossal Golem gear & forearm/gauntlet in West Abyss (-24.5, -7.2) & (-29.2, 3.8)
    const ggX = -24.5, ggZ = -7.2, ggY = sampleCanyonLakebedY(ggX, ggZ);
    for (let gi = 0; gi < 8; gi++) {
      const a = (gi / 8) * Math.PI * 2;
      const gx = ggX + Math.cos(a) * 1.18;
      const gz = ggZ + Math.sin(a) * 1.18;
      pushRotatedBox(cRelicMetD, gx, ggY + 0.34 + Math.sin(a) * 0.26, gz, 0.72, 0.32, 0.38, 0.35, a + 1.57, 0.2, 0.75);
      pushRotatedBox(cRelicMetD, ggX + Math.cos(a) * 1.48, ggY + 0.38 + Math.sin(a) * 0.34, ggZ + Math.sin(a) * 1.48, 0.26, 0.36, 0.26, 0.35, a, 0.2, 0.8);
    }
    // Golem forearm/gauntlet & dormant glowing ether core at (-29.2, 3.8)
    const gaX = -29.2, gaZ = 3.8, gaY = sampleCanyonLakebedY(gaX, gaZ);
    pushRotatedBox(cRelicMetD, gaX, gaY + 0.32, gaZ, 0.88, 0.64, 1.85, -0.22, 0.62, 0.18, 0.82);
    pushRotatedBox(cRelicMetD, gaX + 0.65, gaY + 0.48, gaZ + 0.88, 0.96, 0.56, 0.72, -0.18, 0.62, 0.12, 0.85);
    pushRotatedBox(cRelicMetD, gaX + 0.25, gaY + 0.68, gaZ + 0.32, 0.26, 0.26, 0.26, 0.2, 0.62, 0.3, 1.0, 0.95);
    // Submerged glowing ether crystal clusters in deep pockets
    [
      [-5.8, -15.4, 0.26, 0.82, 0.22], [-4.4, -14.8, 0.22, 0.68, -0.18],
      [-26.8, -5.2, 0.32, 1.05, 0.25], [-25.6, -6.1, 0.24, 0.78, -0.22],
      [-28.2, 4.4, 0.24, 0.74, 0.19]
    ].forEach(([cx, cz, cr, ch, tilt]) => {
      const cy = sampleCanyonLakebedY(cx, cz);
      pushRotatedBox(cRelicMetD, cx, cy + ch * 0.4, cz, cr, ch, cr, tilt, 0.4, -tilt * 0.6, 0.7, 0.85);
    });

    // 3b. Submerged Environmental Storytelling POIs (Buried Staircase, Circular Astrolabe Ring, Mosaic Shards, Sediment-Covered Arch, Occasional Runes)
    // A. Buried ancient staircase descending into silt beside the north-central sandbar (-10.2,-8.0 -> -7.2,-5.4)
    for (let si = 0; si < 6; si++) {
      const st = si / 5;
      const sx = -10.2 + st * 2.85;
      const sz = -8.0 + st * 2.45;
      const bedY = sampleCanyonLakebedY(sx, sz);
      const treadY = Math.min(-0.62, bedY + 0.14 - st * 0.04);
      const yaw = 0.72;
      pushRotatedBox(cRelicD, sx, treadY, sz, 1.85 - st * 0.10, 0.24, 0.64, 0.04, yaw, -0.05, 0.58);
      if (si % 2 === 0) {
        pushColBox(canyonRuinSandstoneD, sx - Math.cos(yaw) * 0.94, treadY + 0.11, sz + Math.sin(yaw) * 0.94, 0.24, 0.22, 0.68, 0.65, [0.96, 0.86, 0.78], 0, 0.04, yaw, -0.05, 0.85);
      }
      if (si === 1 || si === 4) {
        pushColBox(canyonRuinRuneD, sx, treadY + 0.13, sz, 0.34, 0.04, 0.26, 0.95, [0.55, 0.98, 0.96], 0.64, 0.04, yaw, -0.05, 0.95);
      }
    }

    // B. Ancient sunken circular astrolabe structure around (-11.2, 0.2)
    const ringCx = -11.2, ringCz = 0.2, ringR = 2.45;
    for (let ri = 0; ri < 12; ri++) {
      const ang = (ri / 12) * Math.PI * 2;
      const rx = ringCx + Math.cos(ang) * ringR;
      const rz = ringCz + Math.sin(ang) * ringR;
      const ry = Math.min(-0.68, sampleCanyonLakebedY(rx, rz) + (ri % 3 === 0 ? 0.18 : 0.09));
      pushRotatedBox(cRelicD, rx, ry, rz, 0.92, 0.32, 0.62, 0.05 * Math.sin(ri * 2.1), -ang + 1.57, 0.04 * Math.cos(ri), 0.58);
      if (ri % 3 === 0) {
        pushColBox(canyonRuinSandstoneD, rx, ry + 0.14, rz, 0.72, 0.12, 0.54, 0.65, [0.96, 0.86, 0.78], 0, 0.04, -ang + 1.57, 0, 0.86);
      }
      if (ri === 1 || ri === 5 || ri === 9) {
        pushColBox(canyonRuinRuneD, rx, ry + 0.21, rz, 0.32, 0.04, 0.26, 0.95, [0.52, 0.98, 0.96], 0.64, 0, -ang + 1.57, 0, 0.95);
      }
    }
    const ringMidY = Math.min(-0.74, sampleCanyonLakebedY(ringCx, ringCz) + 0.08);
    pushRotatedBox(cRelicD, ringCx, ringMidY, ringCz, 1.35, 0.22, 1.35, 0.02, 0.4, -0.02, 0.62);
    pushColBox(canyonRuinBronzeD, ringCx, ringMidY + 0.13, ringCz, 0.86, 0.08, 0.86, 0.85, [0.90, 0.98, 0.94], 0, 0.02, 0.4, -0.02, 0.88);
    for (let sp = 0; sp < 4; sp++) {
      const sa = sp * (Math.PI * 0.5) + 0.35;
      const sx = ringCx + Math.cos(sa) * 1.25;
      const sz = ringCz + Math.sin(sa) * 1.25;
      const sy = Math.min(-0.72, sampleCanyonLakebedY(sx, sz) + 0.07);
      pushColBox(canyonRuinBronzeD, sx, sy, sz, 1.65, 0.10, 0.20, 0.85, [0.88, 0.96, 0.92], 0, 0.03, -sa, 0.02, 0.84);
    }

    // C. Broken mosaic floor fragments on shallow shelves and beside circular ring
    [
      [-6.8, 3.6, 1.15, 0.95, 0.35], [-7.9, 4.4, 0.92, 0.78, -0.45], [-6.1, 2.5, 0.84, 0.86, 0.92],
      [-11.8, -1.2, 0.88, 0.82, 0.20], [-10.4, 1.3, 0.82, 0.74, -0.65],
      [-14.8, 6.1, 1.08, 0.92, 0.52], [-13.6, 6.9, 0.86, 0.78, -0.28]
    ].forEach(([mx, mz, mw, md, myaw], mi) => {
      const my = Math.min(-0.56, sampleCanyonLakebedY(mx, mz) + 0.06);
      pushRotatedBox(cRelicD, mx, my, mz, mw, 0.14, md, 0.05 * ((mi % 3) - 1), myaw, -0.04, 0.65);
      pushColBox(canyonRuinSandstoneD, mx + 0.08, my + 0.07, mz - 0.05, mw * 0.62, 0.07, md * 0.56, 0.72, [0.98, 0.88, 0.78], 0, 0.05 * ((mi % 3) - 1), myaw, -0.04, 0.86);
      if (mi % 3 === 0) {
        pushColBox(canyonRuinBronzeD, mx - 0.16, my + 0.08, mz + 0.12, 0.28, 0.06, 0.28, 0.88, [0.88, 0.96, 0.92], 0, 0, myaw + 0.78, 0, 0.88);
      }
      if (mi === 1 || mi === 5) {
        pushColBox(canyonRuinRuneD, mx, my + 0.11, mz, 0.28, 0.04, 0.22, 0.95, [0.55, 0.98, 0.96], 0.64, 0, myaw, 0, 0.95);
      }
    });

    // D. Sediment-buried ancient archway around (-23.0, 5.8) (safely submerged under boats, upper haunches & keystone emerging from silt)
    const bArchX = -23.0, bArchZ = 5.8, bArchYaw = 0.42;
    const bArchBaseY = Math.min(-1.12, sampleCanyonLakebedY(bArchX, bArchZ));
    const baCos = Math.cos(bArchYaw), baSin = Math.sin(bArchYaw);
    // Buried pier shoulders & sediment mound collars
    [-1.45, 1.45].forEach((sideOff, si) => {
      const px = bArchX + baCos * sideOff;
      const pz = bArchZ + baSin * sideOff;
      const pBed = sampleCanyonLakebedY(px, pz);
      pushRotatedBox(cRelicD, px, pBed + 0.34, pz, 0.92, 0.95, 0.88, 0.06, bArchYaw, si === 0 ? 0.12 : -0.10, 0.54);
      pushColBox(canyonRuinSandstoneD, px, pBed + 0.74, pz, 1.04, 0.20, 0.96, 0.64, [0.96, 0.88, 0.78], 0, 0.06, bArchYaw, si === 0 ? 0.12 : -0.10, 0.84);
    });
    // Voussoir arch curve emerging above sediment crest (crown capped safely at <= -0.58)
    const archCrownY = Math.min(-0.62, bArchBaseY + 1.02);
    pushRotatedBox(cRelicD, bArchX - baCos * 0.82, archCrownY - 0.16, bArchZ - baSin * 0.82, 1.05, 0.36, 0.78, 0.04, bArchYaw, 0.38, 0.58);
    pushRotatedBox(cRelicD, bArchX + baCos * 0.82, archCrownY - 0.18, bArchZ + baSin * 0.82, 1.02, 0.36, 0.78, 0.04, bArchYaw, -0.36, 0.58);
    pushColBox(canyonRuinSandstoneD, bArchX, archCrownY + 0.02, bArchZ, 0.72, 0.42, 0.84, 0.65, [0.98, 0.88, 0.80], 0, 0.04, bArchYaw, -0.04, 0.90);
    pushColBox(canyonRuinBronzeD, bArchX - baCos * 1.12, archCrownY - 0.22, bArchZ - baSin * 1.12, 0.38, 0.18, 0.92, 0.85, [0.88, 0.96, 0.92], 0, 0.04, bArchYaw, 0.22, 0.86);
    pushColBox(canyonRuinRuneD, bArchX, archCrownY + 0.24, bArchZ, 0.34, 0.04, 0.30, 0.95, [0.55, 0.98, 0.96], 0.66, 0.04, bArchYaw, -0.04, 0.96);

    // E. Small occasional-glowing rune markers tucked near bedrock crevices & submerged ruin shoulders
    [
      [-22.2, 1.5, 0.4], [-12.4, -11.2, -0.6], [-6.6, -2.4, 0.9], [-20.2, -1.8, 1.1]
    ].forEach(([rx, rz, ryaw]) => {
      const ry = Math.min(-0.58, sampleCanyonLakebedY(rx, rz) + 0.08);
      pushRotatedBox(cRelicD, rx, ry, rz, 0.48, 0.14, 0.42, 0.06, ryaw, -0.05, 0.65);
      pushColBox(canyonRuinRuneD, rx, ry + 0.08, rz, 0.26, 0.04, 0.22, 0.95, [0.52, 0.98, 0.96], 0.66, 0.06, ryaw, -0.05, 0.95);
    });

    const canyonLakeRelics = createMesh(cRelicD.pos, cRelicD.norm, cRelicD.uv, cRelicD.em);
    const canyonLakeRelicsMetal = createMesh(cRelicMetD.pos, cRelicMetD.norm, cRelicMetD.uv, cRelicMetD.em);
    applyRuinWaterWeathering(canyonRuinSandstoneD);
    const canyonRuinSandstone = mkColMesh(canyonRuinSandstoneD);
    const canyonRuinBronze = mkColMesh(canyonRuinBronzeD);
    const canyonRuinRunes = mkColMesh(canyonRuinRuneD);
    const canyonRuinFlora = createMesh(canyonRuinFloraD.pos, canyonRuinFloraD.norm, canyonRuinFloraD.uv, canyonRuinFloraD.em, canyonRuinFloraD.wind, canyonRuinFloraD.ao, canyonRuinFloraD.color);

    // 4. Lightweight ambient underwater fauna (instanced in game.js)
    const minnowD = mkMeshAcc();
    const minnowCol = [];
    const addColoredBox = (acc, colOut, cx, cy, cz, sx, sy, sz, cr, cg, cb) => {
      const start = acc.pos.length / 3;
      pushBox(acc, cx, cy, cz, sx, sy, sz, 0.5, 0.0);
      const added = acc.pos.length / 3 - start;
      for (let i = 0; i < added; i++) colOut.push(cr, cg, cb);
    };
    addColoredBox(minnowD, minnowCol, 0.00, 0.00, 0.00, 0.19, 0.065, 0.048, 0.76, 0.90, 0.92);
    addColoredBox(minnowD, minnowCol, -0.13, 0.00, 0.00, 0.09, 0.095, 0.018, 0.54, 0.78, 0.82);
    addColoredBox(minnowD, minnowCol, 0.02, 0.04, 0.00, 0.07, 0.04, 0.016, 0.58, 0.82, 0.86);
    const lakeMinnow = createMesh(minnowD.pos, minnowD.norm, minnowD.uv, minnowD.em, null, null, minnowCol);

    const crabD = mkMeshAcc();
    const crabCol = [];
    addColoredBox(crabD, crabCol, 0.00, 0.04, 0.00, 0.18, 0.07, 0.15, 0.86, 0.42, 0.28);
    addColoredBox(crabD, crabCol, -0.11, 0.05, 0.08, 0.08, 0.045, 0.055, 0.92, 0.48, 0.30);
    addColoredBox(crabD, crabCol, 0.11, 0.05, 0.08, 0.08, 0.045, 0.055, 0.92, 0.48, 0.30);
    [-0.12, 0.12].forEach((lx) => {
      [-0.04, 0.01, 0.05].forEach((lz) => {
        addColoredBox(crabD, crabCol, lx, 0.02, lz, 0.08, 0.024, 0.024, 0.72, 0.34, 0.22);
      });
    });
    const lakeCrab = createMesh(crabD.pos, crabD.norm, crabD.uv, crabD.em, null, null, crabCol);

    // 4b. Wind-swaying shoreline reeds & rushes in shallow bank coves & Moonflow Islet
    const reedSpots = [];
    [
      [-1.0, -4.8, 4], [-0.9, -8.4, 5], [-1.3, -12.8, 6], [-2.2, -16.8, 5],
      [-1.0, 4.6, 4],  [-1.2, 8.6, 6],  [-1.6, 12.8, 5],  [-2.6, 16.4, 5],
      [-8.6, 16.6, 5], [-14.2, 17.0, 4], [-21.4, 16.8, 4], [-15.2, 2.2, 5],
      [-20.8, 1.8, 5], [-17.8, 5.1, 4], [-18.2, -1.2, 4], [-32.2, 8.6, 4]
    ].forEach(([cx, cz, cnt], ri) => {
      for (let i = 0; i < cnt; i++) {
        const rx = cx + (lbSeed() - 0.5) * 1.45;
        const rz = cz + (lbSeed() - 0.5) * 1.45;
        const bedY = sampleCanyonLakebedY(rx, rz);
        const rootY = Math.min(-0.18, Math.max(-0.92, bedY - 0.05));
        const h = 0.85 + lbSeed() * 0.65 - rootY * 0.55;
        const cBase = ri % 2 === 0 ? [0.22, 0.36, 0.18] : [0.26, 0.38, 0.20];
        const cTip = ri % 3 === 0 ? [0.68, 0.62, 0.32] : [0.46, 0.66, 0.30];
        reedSpots.push([rx, rootY, rz, 4 + Math.floor(lbSeed() * 3), h, cBase, cTip]);
      }
    });
    const canyonReeds = buildAlgaeTuftBatch(reedSpots, 0.0);

    // 4c. Damp waterline moss crusts on ruins, pier pilings & Moonflow Islet
    const wetMossD = mkMeshAcc();
    const wetMossCol = [];
    [
      [0.10, 0.08, -1.72, 0.44], [-2.45, 0.06, 1.70, 0.46], [-0.45, 0.07, 1.68, 0.42],
      [-15.3, 0.10, 2.4, 0.62], [-20.5, 0.10, 2.6, 0.58], [-18.1, 0.12, -0.7, 0.55],
      [-5.85, 0.10, 18.65, 0.58], [-2.55, 0.10, 18.65, 0.56],
      [-24.5, 0.12, -9.5, 0.64], [-20.5, 0.12, -9.5, 0.60], [-28.0, 0.12, 11.5, 0.64], [-24.0, 0.12, 11.5, 0.60],
      [-32.8, 0.10, -11.4, 0.58]
    ].forEach(([mx, my, mz, mr], mi) => {
      for (let pi = 0; pi < 3; pi++) {
        const ang = pi * 2.1 + mi * 0.7;
        const ox = mx + Math.cos(ang) * mr * 0.52;
        const oz = mz + Math.sin(ang) * mr * 0.52;
        addColoredBox(wetMossD, wetMossCol, ox, my + (lbSeed() - 0.5) * 0.05, oz, 0.24 + lbSeed() * 0.18, 0.09 + lbSeed() * 0.06, 0.22 + lbSeed() * 0.16, 0.24, 0.44 + lbSeed() * 0.12, 0.20);
      }
    });
    const canyonWetMoss = createMesh(wetMossD.pos, wetMossD.norm, wetMossD.uv, wetMossD.em, null, null, wetMossCol);

    // 4d. Lightweight instanced decorative floater meshes (dry leaf, floating twig debris, detached lotus flower)
    const lakeLeafD = mkMeshAcc();
    const lakeLeafCol = [];
    addColoredBox(lakeLeafD, lakeLeafCol, 0.0, 0.0, 0.0, 0.28, 0.016, 0.14, 0.86, 0.54, 0.24);
    addColoredBox(lakeLeafD, lakeLeafCol, 0.14, 0.008, 0.0, 0.11, 0.014, 0.07, 0.78, 0.44, 0.18);
    addColoredBox(lakeLeafD, lakeLeafCol, -0.15, 0.010, 0.0, 0.09, 0.014, 0.025, 0.58, 0.38, 0.20);
    const lakeLeaf = createMesh(lakeLeafD.pos, lakeLeafD.norm, lakeLeafD.uv, lakeLeafD.em, null, null, lakeLeafCol);

    const lakeDebD = mkMeshAcc();
    const lakeDebCol = [];
    addColoredBox(lakeDebD, lakeDebCol, 0.0, 0.0, 0.0, 0.46, 0.045, 0.055, 0.56, 0.42, 0.28);
    addColoredBox(lakeDebD, lakeDebCol, 0.11, 0.018, 0.08, 0.20, 0.032, 0.032, 0.50, 0.38, 0.25);
    addColoredBox(lakeDebD, lakeDebCol, -0.10, 0.015, -0.06, 0.16, 0.028, 0.028, 0.46, 0.36, 0.24);
    const lakeDebris = createMesh(lakeDebD.pos, lakeDebD.norm, lakeDebD.uv, lakeDebD.em, null, null, lakeDebCol);

    const lakeLotusD = mkMeshAcc();
    const lakeLotusCol = [];
    for (let pi = 0; pi < 6; pi++) {
      const a = (pi / 6) * Math.PI * 2;
      const px = Math.cos(a) * 0.095;
      const pz = Math.sin(a) * 0.095;
      const st = lakeLotusD.pos.length / 3;
      pushRotatedBox(lakeLotusD, px, 0.028, pz, 0.10, 0.03, 0.065, 0.0, -a, 0.24, 0.72, 0.15);
      const cnt = lakeLotusD.pos.length / 3 - st;
      for (let k = 0; k < cnt; k++) lakeLotusCol.push(0.96, 0.86, 0.92);
    }
    addColoredBox(lakeLotusD, lakeLotusCol, 0.0, 0.048, 0.0, 0.08, 0.05, 0.08, 0.98, 0.92, 0.56);
    const lakeLotusFlower = createMesh(lakeLotusD.pos, lakeLotusD.norm, lakeLotusD.uv, lakeLotusD.em, null, null, lakeLotusCol);

    // 5. Sculpted lakebed flora & relics for Area 1.1 (sunken_bell) & Area 2.0 (celestial_grotto)
    const sancAlgaeSpots = [];
    [
      [-11.8, -5.2], [-6.8, -11.4], [-14.2, -9.8], [-15.8, -2.5], [-16.2, 4.2],
      [-7.8, 4.5], [1.4, -7.8], [3.6, 3.8], [8.8, 3.4], [8.2, -3.5], [11.5, 5.2], [-3.2, 9.6]
    ].forEach(([cx, cz]) => {
      for (let i = 0; i < 2; i++) {
        const ax = cx + (lbSeed() - 0.5) * 3.0;
        const az = cz + (lbSeed() - 0.5) * 3.0;
        const ay = sampleSanctuaryLakebedY(ax, az) - 0.04;
        sancAlgaeSpots.push([ax, ay, az, 3 + Math.floor(lbSeed() * 2), 0.58 + lbSeed() * 0.52, [0.14, 0.34, 0.26], [0.30, 0.72, 0.52]]);
      }
    });
    const sancAlgae = buildAlgaeTuftBatch(sancAlgaeSpots, 0.0);

    const sancRelicD = mkMeshAcc();
    [[-6.4, -3.8, 0.4], [-13.8, 2.2, -0.5], [2.2, 7.6, 0.8]].forEach(([bx, bz, tilt]) => {
      const by = sampleSanctuaryLakebedY(bx, bz) + 0.04;
      pushPrism(sancRelicD, bx, by, bz, 0.52, 0.52, 0.28, 0.28, 0.72, 8, tilt, 0.6);
      pushBox(sancRelicD, bx + 0.85, by + 0.14, bz + 0.45, 0.92, 0.28, 0.64, 0.5);
    });
    const sancLakeRelics = createMesh(sancRelicD.pos, sancRelicD.norm, sancRelicD.uv, sancRelicD.em);

    const grottoAlgaeSpots = [];
    [
      [-11.2, -5.8], [-9.2, 4.8], [-12.8, 6.2], [-4.2, -8.5], [2.8, -4.2],
      [4.5, 4.6], [8.8, 4.8], [6.2, -2.5], [-6.8, -1.2], [-14.0, -2.8]
    ].forEach(([cx, cz]) => {
      for (let i = 0; i < 2; i++) {
        const ax = cx + (lbSeed() - 0.5) * 3.0;
        const az = cz + (lbSeed() - 0.5) * 3.0;
        const ay = sampleGrottoLakebedY(ax, az) - 0.04;
        grottoAlgaeSpots.push([ax, ay, az, 3 + Math.floor(lbSeed() * 2), 0.62 + lbSeed() * 0.52, [0.16, 0.28, 0.48], [0.34, 0.88, 0.96]]);
      }
    });
    const grottoAlgae = buildAlgaeTuftBatch(grottoAlgaeSpots, 0.65);

    const grottoRelicD = mkMeshAcc();
    [[-8.5, -4.2, 0.3], [3.6, -3.5, -0.4], [-3.2, 5.8, 0.7]].forEach(([px, pz, yaw]) => {
      const py = sampleGrottoLakebedY(px, pz) + 0.12;
      pushRotatedBox(grottoRelicD, px, py, pz, 0.34, 0.34, 2.25, 0.08, yaw, 0.12, 0.75);
      pushPrism(grottoRelicD, px + 0.9, py - 0.1, pz + 0.5, 0.68, 0.68, 0.64, 0.64, 0.22, 8, yaw, 0.7);
    });
    const grottoLakeRelics = createMesh(grottoRelicD.pos, grottoRelicD.norm, grottoRelicD.uv, grottoRelicD.em);

    return {
      canyon, ground, waterfall, upperRiver, foam, runes, pier, bucket, rust, lantern,
      canyonLakebed, canyonAlgae, canyonReeds, canyonWetMoss, canyonLakeRelics, canyonLakeRelicsMetal,
      lakeMinnow, lakeCrab, lakeLeaf, lakeDebris, lakeLotusFlower,
      sancAlgae, sancLakeRelics, grottoAlgae, grottoLakeRelics,
      boatHull, boatStripe, boatChest, boatRopes, boatTrim, boatOars, boatOarL, boatOarR, boatRudder, boatLantern, boatBrokenHull,
      turbineBoatHull, turbineBoatBronzework, turbineBoatCopper, turbineBoatNacelles, turbineBoatCore, turbineBoatRotor, turbineBoatGovernor, turbineBoatRudder, turbineBoatHeadlamp,
      turboBoatBody, turboBoatTrim, turboBoatGlow, treeBranchPile,
      floatingPlank, driftwoodFloat, passageBuoyWood, passageBuoyGlow, passagePillarStone, passagePillarBronze, passagePillarGlow, passageFlankRuins,
      canyonMoonIsletStone, canyonMoonIsletGround, canyonMoonIsletTrunk, canyonMoonIsletLeaves,
      canyonMoonArches, canyonMoonWreckWood, canyonMoonWreckProps, canyonMoonLotusPads, canyonMoonLotusGlow,
      canyonRuinSandstone, canyonRuinBronze, canyonRuinRunes, canyonRuinFlora,
      oldWoodPile,
      houseStone, houseFloor, houseWalls, housePeelTrim, houseRoof, houseDoor, houseWindow, houseChimney, houseProps,
      houseLv2Stone, houseLv2Walls, houseLv2Roof, houseLv2Window, houseLv2Metal, houseWeathervane,
      hiFloor, hiRug, hiWalls, hiBeams, hiWinFrame, hiWinPane, hiLightShaft, hiFloorLight,
      hiFrameWood, hiFrameBack, hiFrameTrim, hiShelf,
      hiBedWood, hiBedStraw, hiBedBlanket, hiBedPillow, hiSideTable,
      hiChestWood, hiChestTrim,
      hiHeaterBody, hiHeaterEmber, hiChimneyPipe, hiChimneyCollar,
      hiDoorMat, hiDoorFrame, hiLv2Lamp, hiLv2LampGlow, hiLv2Crystals,
      shipyardBase, shipyardBlueprint,
      tbStage1Keel, tbStage2Hull, tbStage3Prow,
      tbStage4HelmWood, tbStage4HelmMetal,
      tbStage5TurbL, tbStage5TurbLTrim,
      tbStage6TurbR, tbStage6TurbRTrim, tbStage6LampOrb,
      tbStage7Rotor,
      tbStage8Boiler, tbStage8Pipes,
      tbStage9Fins, tbStage9Lamp,
      tbStage10Core,
      relicCrystal, relicRing,
      sunkenFloor, sunkenWater, sunkenCliffs, sunkenRuins, sunkenBellBronze,
      sunkenBellChime, sunkenBellChimeOrb,
      sunkenRunes, sunkenCrystals, sunkenDockWood, sunkenDockLantern,
      grottoFloor, grottoWalls, grottoWater, grottoCrystals, grottoFactory,
      grottoFactoryLever, grottoSpotlights, grottoWhirlpoolRing, grottoDock, grottoCaveGlow,
      grottoCeiling, grottoStalactites, grottoCeilCrystals,
      grottoPipes, grottoDoorGlow, grottoBridgeDeck, grottoBridgeRails, grottoIsland, grottoTerminal,
      sancIslandBase, sancIslandGrass, sancIslandDeck, sancIslandBeaconPost, sancIslandBeaconOrb,
      sancIslandTent, sancIslandTentInt, sancIslandTentPoles,
      sancIslandFireStone, sancIslandFireLogs, sancIslandTripod, sancIslandPot, sancIslandBoard,
      cacti, trunks, leaves, desertGrass, water,
      campPath, campPathTrim, campSignFaces, campSignBrass, pathLanternPosts, pathLanternOrbs, houseLotMarkers, houseLotStone, houseLotTools, houseLotGlow,
      campOutpostWood, campOutpostStone, campOutpostMetal, campOutpostCopper, campOutpostCloth, campOutpostMap, campOutpostGlow,
      arkPlatformRunes, arkPlatformGlow, vesperCompassNeedle,
      tent, tentInterior, tentPoles, campfireStone, campfireLogs,
      campfireTripod, campfirePot,
      windmillStone, windmillTower, windmillWindow, windmillMetal, windmillBlades, windmillBladesMetal, windmillBladesRope, windmillSailCloth, etherCrystals,
      showcaseGantryWood, showcaseGantryMetal,
      flameQuad: pushQuad(0.88, 1.05, 1.0),
      robotBody, robotGlow, robotScarf, robotHead, robotHeadGlow, robotArmL, robotArmLGlow, robotArmR, robotArmRGlow,
      waterfallRuins, waterfallCanalStone, waterfallCanalBronze, waterfallCanalRunes, golemPit, golemDoorL, golemDoorR,
      leverBase, leverGearA, leverGearB, leverConduitStages, leverArm, leverOrb,
      ancientGolemBody, ancientGolemTrim, ancientGolemRunes,
      ancientGolemTorsoBody, ancientGolemTorsoTrim, ancientGolemTorsoRunes,
      ancientGolemHeadBody, ancientGolemHeadEyes,
      ancientGolemArmUpperBody, ancientGolemArmUpperTrim,
      ancientGolemArmForeBody, ancientGolemArmForeTrim, ancientGolemArmForeRunes,
      skyDome, horizonMesas, horizonMonuments, canyonHorizonMid, canyonHorizonFar, canyonBuriedGolem, canyonHorizonGlow, canyonDistWaterfalls, mossRocks, abyssRuins,
      pierRope, pierMoorRope, pierPlanks, pierWetWood, pierRocks, shoreFoam, lightShaft,
      trophyPosts, trophyBoard, trophyTrim, trophyRoofShingles, trophyFramesWood, trophyFramesBrass, trophySlotQuad: pushCenteredQuad(0.42, 0.34, 1.0),
      campBarrel, campBarrelTrim, campBarrel2,
      arkBoiler, arkBoilerGlow,
      merchantChest, merchantChestTrim,
      arkLanternPost, arkLanternOrb, guildPole,
      baitShopLv0Wood, baitShopLv0Rope, baitShopLv0Sign,
      baitShopLv1Wood, baitShopLv1Cloth, baitShopLv1Props, baitShopLv1Glow,
      baitShopLv2Stone, baitShopLv2Walls, baitShopLv2Roof, baitShopLv2Trim, baitShopLv2Win, baitShopLv2Glow,
      baitShopLv3Stone, baitShopLv3Walls, baitShopLv3Roof, baitShopLv3Brass, baitShopLv3Win, baitShopLv3Glow,
      shopIcon: pushQuad(0.55, 0.55, 1.0),
      walkRing: pushCenteredQuad(0.75, 0.75, 1.0),
      skyQuad: pushCenteredQuad(1.0, 1.0, 1.0),
      shadowQuad: pushCenteredQuad(1.0, 1.0, 0.0),
      hero: pushQuad(1.38, 1.62),
      heroVolume: pushHeroVolume(1.38, 1.62),
      scarfTail,
      cartographerQuad: pushQuad(1.22, 1.56),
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
      rodReelQuad: pushCenteredQuad(0.38, 0.38),
      lureQuad: pushCenteredQuad(0.36, 0.36),
      tentFlag: pushQuad(0.68, 0.36, 1.0),
      dynLine: createMesh(new Array(180).fill(0), new Array(180).fill(1), new Array(120).fill(0), new Array(60).fill(0)),
      campTrailStones,
      smallPebble,
      trailPebbleSpecs,
      campSoilPatches,
      campMounds,
      campPropsWood,
      campPropsCloth,
      campPropsMetal,
      campPropsGlow,
      campFlowers,
      fishModels: (window.WildApp.Fish3D && window.WildApp.Fish3D.createFishModels)
        ? window.WildApp.Fish3D.createFishModels(createMesh, window.WildApp.Data && window.WildApp.Data.SPECIES_DEFS)
        : {},
      treeCoords,
      grassCoords,
      sancGrassCoords,
      sancTreeCoords
    };
  }

  window.WildApp.World = { createWorld, sampleCanyonLakebedY, sampleSanctuaryLakebedY, sampleGrottoLakebedY };
})();
