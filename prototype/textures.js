window.WildApp = window.WildApp || {};

(function () {
  function createTextures(gl) {
    const paintedTexList = [];
    let currentSmoothFilter = true;

    function setFilterMode(smooth) {
      currentSmoothFilter = Boolean(smooth);
      const filt = currentSmoothFilter ? gl.LINEAR : gl.NEAREST;
      for (let i = 0; i < paintedTexList.length; i++) {
        gl.bindTexture(gl.TEXTURE_2D, paintedTexList[i]);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      }
    }

    function makeTexRect(w, h, fn, repeat = false, withUrl = false, smooth = false) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = smooth;
      fn(g, w, h);
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      const filt = smooth ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, (repeat === true || repeat === 'u') ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat === true ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      if (smooth) paintedTexList.push(t);
      return withUrl ? { tex: t, url: c.toDataURL() } : t;
    }

    function makeTex(size, fn, repeat = true) {
      return makeTexRect(size, size, (g, w) => fn(g, w), repeat, false, false);
    }

    function makePaintedTex(size, fn, repeat = true) {
      return makeTexRect(size, size, (g, w) => fn(g, w), repeat, false, true);
    }

    function makeTexWithUrl(size, fn, repeat = false) {
      return makeTexRect(size, size, (g, w) => fn(g, w), repeat, true, false);
    }

    function watercolorizeSpriteCanvas(src, scale = 2) {
      const w = src.width, h = src.height;
      const gSrc = src.getContext('2d');
      const d = gSrc.getImageData(0, 0, w, h).data;
      const dw = w * scale, dh = h * scale;
      const dst = document.createElement('canvas');
      dst.width = dw; dst.height = dh;
      const gDst = dst.getContext('2d');
      const outImg = gDst.createImageData(dw, dh);
      const out = outImg.data;

      const clsGrid = new Uint8Array(w * h);
      for (let i = 0, p = 0; i < w * h; i++, p += 4) {
        const a = d[p + 3];
        if (a < 120) clsGrid[i] = 0;
        else if (d[p] < 48 && d[p + 1] < 38 && d[p + 2] < 44) clsGrid[i] = 1;
        else clsGrid[i] = 2;
      }
      const getCls = (x, y) => (x < 0 || x >= w || y < 0 || y >= h) ? 0 : clsGrid[y * w + x];

      // Pre-bevel 2x2 logical stairsteps on 128px+ sprite sheets while preserving 1x1 eye/sparkle pixels
      const srcIdx = new Int32Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          srcIdx[y * w + x] = y * w + x;
        }
      }
      if (w >= 128) {
        for (let sy = 2; sy < h - 2; sy += 2) {
          for (let sx = 2; sx < w - 2; sx += 2) {
            const c0 = getCls(sx, sy);
            // Only bevel if the 2x2 cell is uniform in class
            if (getCls(sx + 1, sy) !== c0 || getCls(sx, sy + 1) !== c0 || getCls(sx + 1, sy + 1) !== c0) continue;
            const cU = getCls(sx, sy - 2), cD = getCls(sx, sy + 2);
            const cL = getCls(sx - 2, sy), cR = getCls(sx + 2, sy);
            if (cU === cL && cU !== cR && cL !== cD) srcIdx[sy * w + sx] = (sy - 2) * w + sx;
            if (cU === cR && cU !== cL && cR !== cD) srcIdx[sy * w + (sx + 1)] = (sy - 2) * w + (sx + 1);
            if (cD === cL && cD !== cR && cL !== cU) srcIdx[(sy + 1) * w + sx] = (sy + 2) * w + sx;
            if (cD === cR && cD !== cL && cR !== cU) srcIdx[(sy + 1) * w + (sx + 1)] = (sy + 2) * w + (sx + 1);
          }
        }
      }

      for (let sy = 0; sy < h; sy++) {
        for (let sx = 0; sx < w; sx++) {
          const baseMapped = srcIdx[sy * w + sx];
          const mx = baseMapped % w, my = (baseMapped / w) | 0;
          const cU = getCls(mx, my - 1);
          const cD = getCls(mx, my + 1);
          const cL = getCls(mx - 1, my);
          const cR = getCls(mx + 1, my);
          for (let qy = 0; qy < scale; qy++) {
            for (let qx = 0; qx < scale; qx++) {
              let px = mx, py = my;
              if (scale === 2) {
                if (qx === 0 && qy === 0 && cU === cL && cU !== cR && cL !== cD) { py = my - 1; }
                else if (qx === 1 && qy === 0 && cU === cR && cU !== cL && cR !== cD) { py = my - 1; }
                else if (qx === 0 && qy === 1 && cD === cL && cD !== cR && cL !== cU) { py = my + 1; }
                else if (qx === 1 && qy === 1 && cD === cR && cD !== cL && cR !== cU) { py = my + 1; }
              }
              const dx = sx * scale + qx;
              const dy = sy * scale + qy;
              const oi = (dy * dw + dx) * 4;
              const cPick = getCls(px, py);
              if (cPick === 0) {
                out[oi] = 0; out[oi + 1] = 0; out[oi + 2] = 0; out[oi + 3] = 0;
              } else if (cPick === 1) {
                const wave = Math.sin(dx * 0.42 + dy * 0.36) * 6;
                out[oi] = Math.max(0, Math.min(255, 62 + wave));
                out[oi + 1] = Math.max(0, Math.min(255, 36 + wave * 0.65));
                out[oi + 2] = Math.max(0, Math.min(255, 44 + wave * 0.8));
                out[oi + 3] = 255;
              } else {
                const si = (py * w + px) * 4;
                const r0 = d[si], g0 = d[si + 1], b0 = d[si + 2];
                let sr = r0 * 3, sg = g0 * 3, sb = b0 * 3, sw = 3;
                let nearInk = false;
                const nbs = [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]];
                for (let k = 0; k < 4; k++) {
                  const nx = nbs[k][0], ny = nbs[k][1];
                  const nc = getCls(nx, ny);
                  if (nc === 1) nearInk = true;
                  else if (nc === 2) {
                    const ni = (ny * w + nx) * 4;
                    const diff = Math.abs(d[ni] - r0) + Math.abs(d[ni + 1] - g0) + Math.abs(d[ni + 2] - b0);
                    if (diff < 115) {
                      sr += d[ni]; sg += d[ni + 1]; sb += d[ni + 2]; sw += 1;
                    }
                  }
                }
                let rr = sr / sw, gg = sg / sw, bb = sb / sw;
                if (nearInk) { rr *= 0.93; gg *= 0.92; bb *= 0.95; }
                const washY = (0.5 - dy / dh) * 10;
                const tooth = (((dx * 17 + dy * 31) % 7) - 3) * 1.4;
                out[oi] = Math.max(0, Math.min(255, rr + washY + tooth));
                out[oi + 1] = Math.max(0, Math.min(255, gg + washY * 0.55 + tooth));
                out[oi + 2] = Math.max(0, Math.min(255, bb - washY * 0.45 + tooth));
                out[oi + 3] = 255;
              }
            }
          }
        }
      }
      gDst.putImageData(outImg, 0, 0);
      return dst;
    }

    let lastPaintedCanvas = null;
    let skipGlUpload = false;
    function makePaintedSprite(w, h, fn, repeat = false, scale = 2) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      fn(g, w, h);
      const wcCanvas = watercolorizeSpriteCanvas(c, scale);
      lastPaintedCanvas = wcCanvas;
      if (skipGlUpload) return null;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wcCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      return t;
    }

    // Deterministic seeded PRNG & Wild Arms 3 Watercolor Canvas Primitives
    function wcRng(seed) {
      let s = (seed >>> 0) || 1;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }

    function hexToRgba(hex, a) {
      if (!hex || hex[0] !== '#') return hex;
      const n = parseInt(hex.slice(1), 16);
      const r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
      return `rgba(${r},${gg},${b},${a})`;
    }

    // Soft elliptical watercolor wash with characteristic outer pigment pooling ring
    function wcWash(g, cx, cy, rx, ry, colHex, alpha = 0.28, edgeDarkHex = null, wrap = 0, rot = 0) {
      const offsets = wrap > 0 ? [-wrap, 0, wrap] : [0];
      for (const ox of offsets) {
        for (const oy of offsets) {
          g.save();
          g.translate(cx + ox, cy + oy);
          if (rot) g.rotate(rot);
          g.scale(1, ry / Math.max(1, rx));
          const gr = g.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
          gr.addColorStop(0.0, hexToRgba(colHex, alpha));
          gr.addColorStop(0.72, hexToRgba(colHex, alpha * 0.88));
          gr.addColorStop(0.90, hexToRgba(edgeDarkHex || colHex, Math.min(0.95, alpha * 1.18)));
          gr.addColorStop(1.0, hexToRgba(edgeDarkHex || colHex, 0.0));
          g.fillStyle = gr;
          g.beginPath();
          g.arc(0, 0, rx, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
    }

    // Hand-painted tapered brushstroke with subtle dry-edge pooling
    function wcStroke(g, x0, y0, cx, cy, x1, y1, width, colHex, alpha = 0.35, wrap = 0) {
      const offsets = wrap > 0 ? [-wrap, 0, wrap] : [0];
      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const ox of offsets) {
        for (const oy of offsets) {
          g.strokeStyle = hexToRgba(colHex, alpha);
          g.lineWidth = width;
          g.beginPath();
          g.moveTo(x0 + ox, y0 + oy);
          g.quadraticCurveTo(cx + ox, cy + oy, x1 + ox, y1 + oy);
          g.stroke();
        }
      }
      g.restore();
    }

    // Fine hand-inked sepia/plum line with organic jitter
    function wcInkLine(g, x0, y0, x1, y1, colHex = '#3c2520', width = 1.6, alpha = 0.52, seed = 17, wrap = 0) {
      const rnd = wcRng(seed);
      const mx = (x0 + x1) * 0.5 + (rnd() - 0.5) * 3.5;
      const my = (y0 + y1) * 0.5 + (rnd() - 0.5) * 3.5;
      wcStroke(g, x0, y0, mx, my, x1, y1, width, colHex, alpha, wrap);
    }

    // Subtle cold-pressed paper tooth & pigment granulation overlay
    function wcPaperGrain(g, s, seed = 101, strength = 0.065) {
      const rnd = wcRng(seed);
      for (let i = 0; i < Math.floor(s * 3.2); i++) {
        const x = rnd() * s;
        const y = rnd() * s;
        const r = 1.5 + rnd() * 5.0;
        g.fillStyle = rnd() > 0.5 ? `rgba(255,244,226,${strength})` : `rgba(48,30,44,${strength * 0.9})`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }

    const sand = makePaintedTex(256, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.00, '#96492d');
      gr.addColorStop(0.24, '#b5633d');
      gr.addColorStop(0.50, '#8e452b');
      gr.addColorStop(0.78, '#aa5937');
      gr.addColorStop(1.00, '#96492d');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      const rnd = wcRng(301);
      const strataCols = ['#743424', '#c9794c', '#9e4c32', '#5b2920', '#d68a58'];
      for (let i = 0; i < 28; i++) {
        const y = (i / 28) * s;
        const x = rnd() * s;
        wcWash(g, x, y, 54 + rnd() * 48, 8 + rnd() * 7, strataCols[i % strataCols.length], 0.28, '#4a211c', s, (rnd() - 0.5) * 0.06);
      }
      for (let y = 24; y < s; y += 32) {
        const w1 = y + (rnd() - 0.5) * 4;
        wcInkLine(g, 0, w1, s * 0.52, w1 + (rnd() - 0.5) * 3, '#46211d', 1.8, 0.42, 400 + y, s);
        wcInkLine(g, s * 0.5, w1 + (rnd() - 0.5) * 3, s, w1, '#46211d', 1.6, 0.38, 500 + y, s);
        wcStroke(g, 0, w1 + 3, s * 0.5, w1 + 4, s, w1 + 3, 2.2, '#e6a574', 0.16, s);
      }
      wcPaperGrain(g, s, 313, 0.06);
    });

    const ground = makePaintedTex(256, (g, s) => {
      // Sun-washed Filgaia ochre canyon earth with subtle asymmetric Voronoi dry-soil fissures
      g.fillStyle = '#cc814c'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(409);
      const washes = ['#d88e58', '#bd7340', '#cf854e', '#df9b66', '#b66b3a'];
      for (let i = 0; i < 14; i++) {
        wcWash(g, rnd() * s, rnd() * s, 58 + rnd() * 48, 34 + rnd() * 30, washes[i % washes.length], 0.20, '#a66034', s, (rnd() - 0.5) * 0.6);
      }
      for (let i = 0; i < 10; i++) {
        const x = rnd() * s, y = rnd() * s, len = 48 + rnd() * 54;
        wcStroke(g, x, y, x + len * 0.5, y + (rnd() - 0.5) * 7, x + len, y + 1, 2.4, i % 2 === 0 ? '#e3a572' : '#a35d33', 0.16, s);
      }

      // Seamless jittered grid Voronoi dry-earth cracks (asymmetric cell sizes, ~30% sepia opacity)
      const cols = 5, rows = 5;
      const pts = [];
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const jx = (gx + 0.18 + rnd() * 0.64) * (s / cols);
          const jy = (gy + 0.18 + rnd() * 0.64) * (s / rows);
          pts.push([jx, jy, 0.78 + rnd() * 0.44]);
        }
      }
      const img = g.getImageData(0, 0, s, s);
      const px = img.data;
      const twoPi = Math.PI * 2;
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          let d1 = 1e9, d2 = 1e9;
          for (let k = 0; k < pts.length; k++) {
            let dx = Math.abs(x - pts[k][0]);
            let dy = Math.abs(y - pts[k][1]);
            if (dx > s * 0.5) dx = s - dx;
            if (dy > s * 0.5) dy = s - dy;
            const d = Math.hypot(dx, dy) * pts[k][2];
            if (d < d1) { d2 = d1; d1 = d; }
            else if (d < d2) { d2 = d; }
          }
          const wob = Math.sin((x / s) * twoPi * 3 + (y / s) * twoPi * 2) * 0.95 + Math.cos((x / s) * twoPi * 5 - (y / s) * twoPi * 4) * 0.65;
          const gap = (d2 - d1) + wob;
          const idx = (y * s + x) * 4;
          if (gap < 1.85) {
            // Subtle warm sepia dry-soil fissure (~30% max opacity)
            const t = Math.max(0, 1.0 - gap / 1.85) * 0.30;
            px[idx]     = Math.round(px[idx]     * (1 - t) + 78 * t);
            px[idx + 1] = Math.round(px[idx + 1] * (1 - t) + 42 * t);
            px[idx + 2] = Math.round(px[idx + 2] * (1 - t) + 28 * t);
          } else if (gap < 3.6) {
            // Soft sunlit baked crust rim beside cracks
            const h = (1.0 - (gap - 1.85) / 1.75) * 0.11;
            px[idx]     = Math.min(255, Math.round(px[idx]     * (1 + h)));
            px[idx + 1] = Math.min(255, Math.round(px[idx + 1] * (1 + h * 0.9)));
            px[idx + 2] = Math.min(255, Math.round(px[idx + 2] * (1 + h * 0.7)));
          }
        }
      }
      g.putImageData(img, 0, 0);

      // Few sparse dry desert scrub flecks & sunlit grains
      for (let i = 0; i < 8; i++) {
        const fx = rnd() * s, fy = rnd() * s;
        wcStroke(g, fx, fy, fx + 3, fy - 4, fx + 6, fy - 2, 1.3, '#6d7841', 0.34, s);
      }
      wcPaperGrain(g, s, 421, 0.045);
    });

    const runes = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#4c5966'; g.fillRect(0, 0, s, s);
      wcWash(g, s * 0.3, s * 0.35, 34, 26, '#627280', 0.42, '#2f3943', s);
      wcWash(g, s * 0.72, s * 0.72, 30, 24, '#3a4652', 0.42, '#242c35', s);
      for (let y = 32; y < s; y += 32) wcInkLine(g, 0, y, s, y, '#242c36', 2.0, 0.58, 900 + y, s);
      wcInkLine(g, 10, 10, s - 10, 10, '#7b8b99', 1.4, 0.38, 912);
      wcInkLine(g, 10, s - 10, s - 10, s - 10, '#232b34', 1.8, 0.60, 915);
      g.save();
      g.strokeStyle = '#22f7e0'; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round';
      g.shadowColor = '#22f7e0'; g.shadowBlur = 8;
      g.beginPath();
      g.moveTo(s * 0.38, s * 0.18); g.lineTo(s * 0.62, s * 0.18);
      g.moveTo(s * 0.50, s * 0.18); g.lineTo(s * 0.50, s * 0.50);
      g.moveTo(s * 0.30, s * 0.38); g.lineTo(s * 0.70, s * 0.38);
      g.moveTo(s * 0.22, s * 0.22); g.lineTo(s * 0.22, s * 0.32);
      g.moveTo(s * 0.78, s * 0.22); g.lineTo(s * 0.78, s * 0.32);
      g.stroke();
      g.fillStyle = '#7bfef0';
      g.beginPath(); g.arc(s * 0.50, s * 0.68, 11, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2adbc8'; g.lineWidth = 2.2;
      g.beginPath(); g.arc(s * 0.50, s * 0.68, 18, 0.35, Math.PI * 1.65); g.stroke();
      g.restore();
      wcPaperGrain(g, s, 444, 0.055);
    });

    const wood = makePaintedTex(256, (g, s) => {
      // Sun-bleached honey-ochre & light frontier chestnut planks
      g.fillStyle = '#c48f5a'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(523);
      const plankColors = ['#cc9862', '#be8854', '#d5a36d', '#b8824e'];
      const plankH = 42.666; // 6 crisp wider planks per tile
      for (let idx = 0; idx < 6; idx++) {
        const y = Math.round(idx * plankH);
        const h = Math.round((idx + 1) * plankH) - y;
        g.fillStyle = plankColors[idx % plankColors.length];
        g.fillRect(0, y, s, h);
        for (let k = 0; k < 4; k++) {
          const wx = rnd() * s;
          const wy = y + 8 + rnd() * (h - 16);
          wcWash(g, wx, wy, 42 + rnd() * 34, 6 + rnd() * 5, k % 2 === 0 ? '#dfb17a' : '#a87444', 0.24, '#8d5d33', s);
        }
        for (let k = 0; k < 5; k++) {
          const gx = rnd() * s;
          const gy = y + 7 + rnd() * (h - 14);
          wcStroke(g, gx, gy, gx + 32, gy + (rnd() - 0.5) * 4, gx + 68, gy, 1.3, '#8f5e35', 0.22, s);
        }
        wcStroke(g, 0, y + 3, s * 0.5, y + 3.5, s, y + 3, 2.0, '#ecc48e', 0.28, s);
        wcInkLine(g, 0, y, s, y, '#694124', 1.6, 0.45, 600 + idx, s);
        const knotX = (idx * 57 + 44) % s;
        wcWash(g, knotX, y + h * 0.52, 8, 4.5, '#8a5832', 0.36, '#5c381e', s);
        const seamX = (idx * 89 + 36) % s;
        wcInkLine(g, seamX, y + 1, seamX, y + h - 1, '#694124', 1.5, 0.42, 700 + idx, s);
        g.fillStyle = 'rgba(72, 42, 22, 0.62)';
        [y + 8, y + h - 9].forEach(ny => {
          g.beginPath(); g.arc((seamX + 9) % s, ny, 1.8, 0, Math.PI * 2); g.fill();
        });
      }
      wcPaperGrain(g, s, 541, 0.045);
    });

    const plank = makeTexRect(256, 128, (g, w, h) => {
      // Dedicated single sun-bleached honey-ochre plank (1 full board per 0..1 V span)
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0.00, '#e8bf8a');
      gr.addColorStop(0.16, '#d6a26c');
      gr.addColorStop(0.78, '#c28c56');
      gr.addColorStop(1.00, '#9c6a3d');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const rnd = wcRng(577);
      for (let k = 0; k < 7; k++) {
        wcWash(g, rnd() * w, 24 + rnd() * (h - 48), 46 + rnd() * 42, 12 + rnd() * 12, k % 2 === 0 ? '#eab984' : '#ab7645', 0.24, '#8b5c34', w);
      }
      for (let k = 0; k < 10; k++) {
        const gy = 16 + rnd() * (h - 32);
        const gx = rnd() * w;
        wcStroke(g, gx, gy, gx + 48, gy + (rnd() - 0.5) * 6, gx + 96, gy, 1.6, '#875731', 0.22, w);
      }
      // Subtle oval wood knot
      wcWash(g, w * 0.62, h * 0.48, 18, 9, '#8b5932', 0.34, '#5e381d');
      // Soft sunlit top bevel & warm sepia perimeter border
      wcStroke(g, 0, 6, w * 0.5, 6, w, 6, 3.0, '#f4d3a4', 0.36);
      wcInkLine(g, 0, 2, w, 2, '#694022', 2.0, 0.48, 581);
      wcInkLine(g, 0, h - 2, w, h - 2, '#5a351c', 2.4, 0.55, 582);
      wcInkLine(g, 2, 0, 2, h, '#694022', 2.0, 0.44, 583);
      wcInkLine(g, w - 2, 0, w - 2, h, '#694022', 2.0, 0.44, 584);
      // Pair of small iron nails near each board end
      [[18, 30], [18, h - 30], [w - 18, 30], [w - 18, h - 30]].forEach(([nx, ny]) => {
        wcWash(g, nx, ny, 4.5, 4.5, '#593b2a', 0.72, '#342016');
      });
      wcPaperGrain(g, w, 589, 0.04);
    }, false, false, true);

    const water = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#1fa39c'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(613);
      const cols = ['#168984', '#31bfb6', '#5ad6cb', '#229e98'];
      for (let i = 0; i < 36; i++) {
        wcWash(g, rnd() * s, rnd() * s, 26 + rnd() * 34, 10 + rnd() * 14, cols[i % cols.length], 0.26, '#10716e', s, (rnd() - 0.5) * 0.45);
      }
      for (let i = 0; i < 34; i++) {
        const x = rnd() * s, y = rnd() * s, len = 24 + rnd() * 34;
        wcStroke(g, x, y, x + len * 0.5, y - 4 + rnd() * 8, x + len, y, 2.2 + rnd() * 1.8, i % 3 === 0 ? '#b2f7ef' : '#6be3d8', 0.28, s);
      }
      wcPaperGrain(g, s, 619, 0.045);
    });

    const waterfall = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#32c0be'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(701);
      for (let i = 0; i < 30; i++) {
        const x = rnd() * s, y = rnd() * s;
        wcWash(g, x, y, 9 + rnd() * 10, 40 + rnd() * 36, i % 2 === 0 ? '#5adbd7' : '#249fa2', 0.30, '#198186', s);
      }
      for (let i = 0; i < 40; i++) {
        const x = (i / 40) * s + (rnd() - 0.5) * 5;
        const y = rnd() * s;
        const len = 36 + rnd() * 48;
        wcStroke(g, x, y, x + (rnd() - 0.5) * 4, y + len * 0.5, x, y + len, 2.2 + rnd() * 2.4, i % 3 === 0 ? '#e6fffe' : '#8bf2ee', 0.42, s);
      }
      wcPaperGrain(g, s, 709, 0.04);
    });

    const foam = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = 'rgba(235,255,255,0.85)'; g.beginPath(); g.arc(16, 16, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(120,240,240,0.6)'; g.beginPath(); g.arc(16, 16, 15, 0, Math.PI * 2); g.fill();
    }, false);

    const cactus = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#3b7d42'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(811);
      for (let x = 8; x < s; x += 24) {
        wcWash(g, x, s * 0.5, 11, s * 0.55, '#59a35a', 0.42, '#285c2f', s);
        wcInkLine(g, x + 11, 0, x + 11, s, '#204524', 1.4, 0.45, 820 + x, s);
      }
      for (let i = 0; i < 24; i++) {
        const sx = rnd() * s, sy = rnd() * s;
        wcStroke(g, sx, sy, sx + 2, sy - 2, sx + 4, sy - 3, 1.3, '#e2f2b0', 0.65, s);
      }
      wcPaperGrain(g, s, 829, 0.05);
    });

    const desertCanopy = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#53602f'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(907);
      const leafPalette = ['#39431f', '#5c6932', '#7a823c', '#9d9a4a', '#c0ad5d'];
      for (let i = 0; i < 64; i++) {
        const lx = rnd() * s, ly = rnd() * s;
        const r = 16 + rnd() * 22;
        const col = leafPalette[Math.floor((i / 64) * leafPalette.length)];
        wcWash(g, lx, ly, r, r * (0.65 + rnd() * 0.35), col, 0.42, '#2f3819', s, rnd() * Math.PI);
      }
      for (let i = 0; i < 30; i++) {
        const lx = rnd() * s, ly = rnd() * s;
        wcStroke(g, lx - 10, ly, lx, ly - 5, lx + 10, ly + 1, 1.5, i % 3 === 0 ? '#d8c572' : '#2a3316', 0.34, s);
      }
      wcPaperGrain(g, s, 911, 0.06);
    });
    const pine = desertCanopy;

    const campDirtTex = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#9c5d36'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1007);
      const soils = ['#7f4828', '#b06f44', '#8e522e', '#c07f50'];
      for (let i = 0; i < 18; i++) {
        wcWash(g, rnd() * s, rnd() * s, 38 + rnd() * 34, 24 + rnd() * 24, soils[i % soils.length], 0.28, '#63351d', s, rnd() * Math.PI);
      }
      wcPaperGrain(g, s, 1008, 0.05);
    });

    const campPathTex = makeTexRect(512, 256, (g, w, h) => {
      // Natural compacted canyon earth matching surrounding ground (zero painted stones)
      g.fillStyle = '#9f613b'; g.fillRect(0, 0, w, h);
      const rnd = wcRng(1019);
      const dirtCols = ['#8e5330', '#ad6e44', '#965934', '#b87a4e'];
      for (let i = 0; i < 28; i++) {
        wcWash(g, rnd() * w, 16 + rnd() * (h - 32), 42 + rnd() * 44, 18 + rnd() * 18, dirtCols[i % dirtCols.length], 0.24, null, w);
      }

      // Subtle worn usage ruts / tracks (two faint longitudinal bands + soft center wear)
      for (const ox of [-w, 0, w]) {
        g.save();
        // Soft compacted lighter center
        const cg = g.createLinearGradient(0, 48, 0, 208);
        cg.addColorStop(0, 'rgba(142, 83, 48, 0.0)');
        cg.addColorStop(0.25, 'rgba(182, 122, 78, 0.16)');
        cg.addColorStop(0.5, 'rgba(190, 130, 84, 0.20)');
        cg.addColorStop(0.75, 'rgba(182, 122, 78, 0.16)');
        cg.addColorStop(1, 'rgba(142, 83, 48, 0.0)');
        g.fillStyle = cg;
        g.fillRect(ox, 48, w, 160);

        // Two subtle worn ruts along the trail
        [92, 164].forEach((rutY, ri) => {
          g.strokeStyle = 'rgba(112, 62, 34, 0.24)';
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath();
          for (let x = 0; x <= w; x += 24) {
            const u = (x / w) * Math.PI * 2;
            const yy = rutY + Math.sin(u * 2 + ri * 1.4) * 3.5 + Math.cos(u * 5) * 1.5;
            if (x === 0) g.moveTo(ox + x, yy);
            else g.lineTo(ox + x, yy);
          }
          g.stroke();

          g.strokeStyle = 'rgba(196, 138, 92, 0.18)';
          g.lineWidth = 4;
          g.beginPath();
          for (let x = 0; x <= w; x += 24) {
            const u = (x / w) * Math.PI * 2;
            const yy = rutY - 5 + Math.sin(u * 2 + ri * 1.4) * 3.0;
            if (x === 0) g.moveTo(ox + x, yy);
            else g.lineTo(ox + x, yy);
          }
          g.stroke();
        });
        g.restore();
      }

      // Fine natural dust flecks (no stone outlines)
      for (let i = 0; i < 90; i++) {
        const fx = rnd() * w;
        const fy = 26 + rnd() * (h - 52);
        const fr = 1.2 + rnd() * 2.4;
        g.fillStyle = i % 3 === 0 ? 'rgba(210, 152, 102, 0.22)' : 'rgba(104, 56, 30, 0.18)';
        g.beginPath();
        g.arc(fx, fy, fr, 0, Math.PI * 2);
        g.fill();
      }
      wcPaperGrain(g, w, 1029, 0.045);

      // Organic wavy alpha mask so path borders never look straight
      const maskC = document.createElement('canvas');
      maskC.width = w; maskC.height = h;
      const mg = maskC.getContext('2d');
      mg.fillStyle = '#000000'; mg.fillRect(0, 0, w, h);
      mg.fillStyle = '#ffffff';
      mg.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const u = (x / w) * Math.PI * 2;
        const topY = 30 + Math.sin(u * 2) * 11 + Math.cos(u * 5 + 0.7) * 6;
        if (x === 0) mg.moveTo(x, topY);
        else mg.lineTo(x, topY);
      }
      for (let x = w; x >= 0; x -= 12) {
        const u = (x / w) * Math.PI * 2;
        const botY = 226 + Math.cos(u * 2 + 1.3) * 11 + Math.sin(u * 4 + 0.4) * 6;
        mg.lineTo(x, botY);
      }
      mg.closePath();
      mg.fill();

      const mainImg = g.getImageData(0, 0, w, h);
      const maskImg = mg.getImageData(0, 0, w, h).data;
      const md = mainImg.data;
      for (let i = 0; i < md.length; i += 4) {
        md[i + 3] = maskImg[i] >= 128 ? 255 : 0;
      }
      g.putImageData(mainImg, 0, 0);
    }, 'u', false, true);

    const windmillSailTex = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#e8d9b8'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1103);
      for (let i = 0; i < 20; i++) {
        wcWash(g, rnd() * s, rnd() * s, 32 + rnd() * 34, 24 + rnd() * 26, i % 2 === 0 ? '#d8c295' : '#f5ebd1', 0.30, '#a8875a', s);
      }
      for (let y = 0; y < s; y += 8) {
        wcStroke(g, 0, y, s * 0.5, y + 1, s, y, 1.1, '#a98558', 0.14, s);
      }
      wcInkLine(g, 4, 4, s - 4, 4, '#5a3b24', 4.0, 0.72, 1111);
      wcInkLine(g, 4, s - 4, s - 4, s - 4, '#5a3b24', 4.0, 0.72, 1112);
      wcInkLine(g, 4, 4, 4, s - 4, '#5a3b24', 4.0, 0.72, 1113);
      wcInkLine(g, s - 4, 4, s - 4, s - 4, '#5a3b24', 4.0, 0.72, 1114);
      wcInkLine(g, 0, s * 0.33, s, s * 0.33, '#6f4b2f', 2.6, 0.58, 1115);
      wcInkLine(g, 0, s * 0.67, s, s * 0.67, '#6f4b2f', 2.6, 0.58, 1116);
      [[18, 18], [s - 18, 18], [18, s - 18], [s - 18, s - 18]].forEach(([gx, gy]) => {
        wcWash(g, gx, gy, 7, 7, '#dfae54', 0.85, '#5a3a18');
      });
      wcPaperGrain(g, s, 1117, 0.055);
    });

    const housePlankTex = makePaintedTex(256, (g, s) => {
      // Frontier western siding: sun-bleached ochre/terracotta/cream boards with localized worn pigment
      g.fillStyle = '#ba8552'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1151);
      const boardCols = ['#c99560', '#b77f4d', '#cf9f6e', '#a97245', '#c28c59'];
      const rowH = 32;
      for (let r = 0; r < 8; r++) {
        const y = r * rowH;
        g.fillStyle = boardCols[r % boardCols.length];
        g.fillRect(0, y, s, rowH);
        // Localized faded western cream/ochre paint patches (peels cleanly under peeling_paint shader too)
        if (r % 2 === 0 || rnd() > 0.35) {
          wcWash(g, rnd() * s, y + rowH * 0.5, 58 + rnd() * 34, 11, '#dec096', 0.34, '#8b5b34', s);
        }
        wcWash(g, rnd() * s, y + rowH * 0.5, 36 + rnd() * 26, 9, '#935c35', 0.28, '#5b341b', s);
        for (let k = 0; k < 4; k++) {
          const gx = rnd() * s, gy = y + 6 + rnd() * (rowH - 12);
          wcStroke(g, gx, gy, gx + 28, gy + (rnd() - 0.5) * 4, gx + 58, gy, 1.2, '#7d4d2a', 0.24, s);
        }
        // Overlap lip highlight + shadow line
        wcStroke(g, 0, y + 2, s * 0.5, y + 2.5, s, y + 2, 1.8, '#edd0a4', 0.34, s);
        wcInkLine(g, 0, y, s, y, '#59341c', 1.9, 0.56, 1160 + r, s);
        const seamX = (r * 73 + 28) % s;
        wcInkLine(g, seamX, y + 1, seamX, y + rowH - 1, '#59341c', 1.5, 0.48, 1180 + r, s);
        g.fillStyle = 'rgba(54, 30, 16, 0.68)';
        [y + 7, y + rowH - 7].forEach(ny => {
          g.beginPath(); g.arc((seamX + 7) % s, ny, 1.7, 0, Math.PI * 2); g.fill();
        });
      }
      wcPaperGrain(g, s, 1193, 0.055);
    });

    const houseShingleTex = makePaintedTex(256, (g, s) => {
      // Overlapping aged western cedar & slate shakes with warm terracotta & lichen weathering
      g.fillStyle = '#604b43'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1195);
      const shakeCols = ['#6c5349', '#594740', '#765b4c', '#4e413c', '#685046', '#7a6152'];
      const rows = 8;
      const rowH = s / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = Math.round(r * rowH);
        const h = Math.round((r + 1) * rowH) - y0;
        const offset = (r % 2) * 20;
        for (let x = -offset; x < s; x += 40) {
          const sx = Math.max(0, x);
          const sw = Math.min(s, x + 40) - sx;
          if (sw <= 0) continue;
          const col = shakeCols[(r * 5 + Math.floor((x + 40) / 40)) % shakeCols.length];
          g.fillStyle = col;
          g.fillRect(sx, y0, sw, h);
          wcWash(g, sx + sw * 0.5, y0 + h * 0.45, sw * 0.45, h * 0.4, rnd() > 0.35 ? '#876b59' : '#4a3d38', 0.30, '#362925', s);
          if (rnd() > 0.72) {
            wcWash(g, sx + sw * 0.65, y0 + h * 0.68, 12, 8, '#5a6b42', 0.24, '#3b4829', s);
          }
          wcInkLine(g, sx, y0, sx, y0 + h, '#31231e', 1.7, 0.55, 1210 + r * 17 + x, s);
        }
        wcStroke(g, 0, y0 + 2, s * 0.5, y0 + 2, s, y0 + 2, 1.5, '#a38977', 0.22, s);
        wcInkLine(g, 0, y0 + h - 1, s, y0 + h - 1, '#291c18', 2.4, 0.65, 1250 + r, s);
      }
      wcPaperGrain(g, s, 1261, 0.06);
    });

    const pierWetWoodTex = makePaintedTex(256, (g, s) => {
      // Moisture-darkened harbor timber & mossy waterline algae wash
      g.fillStyle = '#5c4633'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1271);
      const cols = ['#664e38', '#4f3c2c', '#574a35', '#42362a'];
      for (let i = 0; i < 6; i++) {
        const y = Math.round((i / 6) * s);
        const h = Math.round(((i + 1) / 6) * s) - y;
        g.fillStyle = cols[i % cols.length];
        g.fillRect(0, y, s, h);
        wcWash(g, rnd() * s, y + h * 0.5, 48, 9, '#394f42', 0.34, '#24352c', s);
        wcStroke(g, 0, y + 6, s * 0.5, y + 7, s, y + 6, 1.5, '#7c6248', 0.22, s);
        wcInkLine(g, 0, y, s, y, '#291d14', 1.8, 0.58, 1280 + i, s);
      }
      wcPaperGrain(g, s, 1291, 0.06);
    });

    const rust = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#683a28'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1201);
      for (let i = 0; i < 22; i++) {
        wcWash(g, rnd() * s, rnd() * s, 14 + rnd() * 20, 12 + rnd() * 16, i % 3 === 0 ? '#9c5638' : (i % 2 === 0 ? '#502a1e' : '#b26842'), 0.36, '#391d16', s);
      }
      wcInkLine(g, 0, s * 0.5, s, s * 0.5, '#331a15', 1.8, 0.55, 1205, s);
      wcPaperGrain(g, s, 1207, 0.06);
    });

    const bucket = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#86532f'; g.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 20) {
        wcWash(g, x + 10, s * 0.5, 10, s * 0.6, x % 40 === 0 ? '#9d663c' : '#734424', 0.35, '#462614', s);
        wcInkLine(g, x, 0, x, s, '#3b1f14', 1.8, 0.65, 1310 + x, s);
      }
      [20, s - 28].forEach((hy, hi) => {
        g.fillStyle = '#485262'; g.fillRect(0, hy, s, 12);
        wcWash(g, s * 0.45, hy + 6, 34, 6, '#6d7a8e', 0.42, '#282e3b', s);
        wcInkLine(g, 0, hy, s, hy, '#251e28', 1.8, 0.72, 1320 + hi, s);
        wcInkLine(g, 0, hy + 12, s, hy + 12, '#251e28', 1.8, 0.72, 1330 + hi, s);
      });
      wcPaperGrain(g, s, 1333, 0.055);
    });

    const lantern = makePaintedTex(64, (g, s) => {
      const gr = g.createRadialGradient(s * 0.5, s * 0.5, 4, s * 0.5, s * 0.5, s * 0.55);
      gr.addColorStop(0.0, '#fff9d6');
      gr.addColorStop(0.55, '#ffd056');
      gr.addColorStop(1.0, '#e08e26');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      wcInkLine(g, 2, 2, s - 2, 2, '#5a3216', 2.0, 0.55, 1401);
      wcInkLine(g, 2, s - 2, s - 2, s - 2, '#5a3216', 2.0, 0.55, 1402);
    });

    function getHeroPoseMetrics(pose) {
      const isIdle1 = pose === 'IDLE1';
      const isIdle2 = pose === 'IDLE2';
      const isWalk = pose.startsWith('WALK');
      const walkIdx = isWalk ? parseInt(pose.slice(4), 10) : 0;
      const isAim = pose === 'AIM';
      const isAlertStance = pose === 'ALERT_STANCE';
      const isCharge0 = pose === 'CHARGE0';
      const isCharge1 = pose === 'CHARGE1' || pose === 'CHARGE';
      const isChargeMax = pose === 'CHARGE_MAX';
      const isCharge = isCharge0 || isCharge1 || isChargeMax;
      const isCastSwing = pose === 'CAST_SWING';
      const isCastFollow = pose === 'CAST_FOLLOW';
      const isStrike = pose === 'STRIKE';
      const isTwitchL = pose === 'TWITCH_L';
      const isTwitchR = pose === 'TWITCH_R';
      const isTechUp = pose === 'TECH_UP';
      const isTechDown = pose === 'TECH_DOWN';
      const isReel = pose === 'REEL' || pose.startsWith('REEL');
      const reelIdx = pose.startsWith('REEL') && pose.length > 4 ? (parseInt(pose.slice(4), 10) || 0) : 0;
      const isPull0 = pose === 'PULL0' || pose === 'PULL';
      const isPull1 = pose === 'PULL1';
      const isPull = isPull0 || isPull1;
      const isFightLeanL = pose === 'FIGHT_LEAN_L';
      const isFightLeanR = pose === 'FIGHT_LEAN_R';
      const isFightBrace = pose === 'FIGHT_BRACE';
      const isFightJumpCrit = pose === 'FIGHT_JUMP_CRIT';
      const isReactMiss = pose === 'REACT_MISS';
      const isShowcaseSmall = pose === 'SHOWCASE' || pose === 'SHOWCASE_SMALL';
      const isShowcaseMedium = pose === 'SHOWCASE_MEDIUM';
      const isShowcaseGiant = pose === 'SHOWCASE_GIANT';
      const isShowcase = isShowcaseSmall || isShowcaseMedium || isShowcaseGiant;

      let bob = 0;
      if (isWalk) bob = (walkIdx === 1 || walkIdx === 3) ? -2 : 1;
      else if (isIdle1) bob = 1;
      else if (isCharge0 || (isReel && reelIdx === 1) || isShowcaseMedium || isCastFollow) bob = 1;
      else if (isPull0 || isAlertStance || isChargeMax || isFightLeanL) bob = 2;
      else if (isPull1 || isFightLeanR || isTechDown) bob = 3;
      else if (isFightBrace) bob = 5;
      else if (isCastSwing || isReactMiss || isTechUp) bob = -1;
      else if (isFightJumpCrit) bob = -2;

      let lean = 0;
      if (isWalk) lean = (walkIdx === 0 || walkIdx === 2) ? -2 : -1;
      else if (isCharge0) lean = 2;
      else if (isCharge1) lean = 5;
      else if (isChargeMax) lean = 7;
      else if (isAim || isCastSwing || isAlertStance || isTechDown) lean = -3;
      else if (isCastFollow || isStrike) lean = -5;
      else if (isFightLeanL) lean = -7;
      else if (isFightLeanR) lean = 8;
      else if (isFightBrace) lean = 4;
      else if (isFightJumpCrit) lean = -4;
      else if (isTwitchL || isTechUp) lean = -2;
      else if (isTwitchR) lean = 2;
      else if (isReel) lean = reelIdx === 1 ? 2 : 1;
      else if (isPull0) lean = 3;
      else if (isPull1) lean = 5;
      else if (isReactMiss) lean = 4;
      else if (isShowcaseSmall) lean = -1;
      else if (isShowcaseMedium) lean = -2;
      else if (isShowcaseGiant) lean = 2;

      const wind = (isIdle1 || isStrike || isCastSwing || (isWalk && walkIdx % 2 === 1) || isPull1 || isReactMiss || isFightLeanL || isFightLeanR || isFightBrace || isFightJumpCrit) ? -1 : 1;

      let fStep = 0, bStep = 0, fLift = 0, bLift = 0;
      if (isWalk) {
        if (walkIdx === 0) { fStep = -7; bStep = 6; fLift = -3; bLift = 0; }
        else if (walkIdx === 1) { fStep = -2; bStep = 2; fLift = 0; bLift = -2; }
        else if (walkIdx === 2) { fStep = 6; bStep = -6; fLift = 0; bLift = -3; }
        else { fStep = 2; bStep = -2; fLift = -2; bLift = 0; }
      } else if (isFightLeanL) {
        fStep = -7; bStep = 4;
      } else if (isFightLeanR) {
        fStep = -5; bStep = 6;
      } else if (isFightBrace) {
        fStep = -6; bStep = 6;
      } else if (isFightJumpCrit) {
        fStep = -3; bStep = 3;
      } else if (isStrike || isCastSwing || isCastFollow) {
        fStep = -4; bStep = 3;
      } else if (isAlertStance || isTechDown) {
        fStep = -3; bStep = 2;
      } else if (isPull || isReactMiss) {
        fStep = -2; bStep = (isPull1 || isReactMiss) ? 4 : 2;
      } else if (isCharge1 || isChargeMax) {
        fStep = 1; bStep = isChargeMax ? 5 : 3;
      } else if (isShowcaseMedium) {
        fStep = -3; bStep = 3;
      } else if (isShowcaseGiant) {
        fStep = -1; bStep = 1;
      }

      return {
        isIdle1, isIdle2, isWalk, walkIdx, isAim, isAlertStance,
        isCharge0, isCharge1, isChargeMax, isCharge,
        isCastSwing, isCastFollow, isStrike,
        isTwitchL, isTwitchR, isTechUp, isTechDown,
        isReel, reelIdx, isPull0, isPull1, isPull,
        isFightLeanL, isFightLeanR, isFightBrace, isFightJumpCrit,
        isReactMiss, isShowcase, isShowcaseSmall, isShowcaseMedium, isShowcaseGiant,
        bob, lean, wind, fStep, bStep, fLift, bLift
      };
    }

    let activeHeroOutfit = null;
    function mapHeroColor(c, inHat = false) {
      const mod = window.WildApp && window.WildApp.TextureMods;
      return mod ? mod.mapHeroColor(c, activeHeroOutfit, inHat) : c;
    }

    function makeHeroSprite(pose) {
      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const m = getHeroPoseMetrics(pose);
        const {
          isIdle1, isIdle2, isWalk, isAim, isAlertStance,
          isCharge, isCharge1, isChargeMax, isCastSwing, isCastFollow, isStrike,
          isTwitchL, isTwitchR, isTechUp, isTechDown, isReel, reelIdx, isPull, isPull1,
          isFightLeanL, isFightLeanR, isFightBrace, isFightJumpCrit,
          isReactMiss, isShowcase, isShowcaseMedium, isShowcaseGiant,
          bob, lean, fStep, bStep, fLift, bLift
        } = m;

        let inHat = false;
        const px = (x, y, w, h, c) => { g.fillStyle = mapHeroColor(c, inHat); g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };
        const pxHi = (x, y, w, h, c) => { g.fillStyle = mapHeroColor(c, inHat); g.fillRect(Math.round(x), Math.round(y), w, h); };

        // Startled sweat drop on fish escape / line snap reaction
        if (isReactMiss) {
          px(15 + lean, 9 + bob, 3, 5, '#0284c7');
          px(16 + lean, 10 + bob, 2, 3, '#bae6fd');
          px(16 + lean, 10 + bob, 1, 1, '#ffffff');
        }

        // Crisp #140b0e PS1 pixel outline silhouette
        px(19 + fStep, 51 + fLift, 9, 11, '#140b0e');
        px(33 + bStep, 50 + bLift, 10, 12, '#140b0e');
        px(21 + Math.round(lean * 0.4), 38, 17, 15, '#140b0e');
        px(33 + lean, 32 + Math.min(2, bob), 16, 15, '#140b0e');
        px(22 + lean, 21 + bob, 19, 18, '#140b0e');
        if (isCharge) px(34 + lean, 14 + bob, 12, 11, '#140b0e');
        else if (isFightJumpCrit || isTechUp) px(11 + lean, 10 + bob, 12, 13, '#140b0e');
        else if (isStrike || isCastSwing || isCastFollow) px(8, 18 + bob, 15, 7, '#140b0e');
        else if (isFightLeanL) px(6, 19 + bob, 16, 7, '#140b0e');
        else if (isFightLeanR) px(13 + lean, 20 + bob, 15, 8, '#140b0e');
        else if (isFightBrace) px(12 + lean, 24 + bob, 16, 8, '#140b0e');
        else if (isTechDown) px(11 + lean, 27 + bob, 13, 8, '#140b0e');
        else if (isShowcaseMedium) {
          px(8, 29 + bob, 15, 7, '#140b0e');
          px(17, 23 + bob, 7, 12, '#140b0e');
        } else if (isShowcaseGiant) px(15 + lean, 24 + bob, 10, 12, '#140b0e');
        else if (isShowcase) px(9, 20 + bob, 14, 7, '#140b0e');
        else if (isWalk) px(17 + Math.round(fStep * 0.7), 24 + bob + Math.round(fLift * 0.5), 11, 7, '#140b0e');
        else px(11 + lean, 23 + bob, 13, 8, '#140b0e');
        px(34 + lean, 18 + bob, 16, 7, '#140b0e');
        px(21 + lean, 10 + bob, 14, 12, '#140b0e');
        const hatTilt = isShowcase ? -1 : (isReactMiss ? -2 : (isFightBrace ? 1 : (isFightJumpCrit ? -1 : 0)));
        px(16 + lean, 6 + bob + hatTilt, 23, 6, '#140b0e');
        px(21 + lean, 3 + bob + hatTilt, 14, 5, '#140b0e');

        // Frontier leather boots + cuff/spur crisp highlights
        const fBootX = 20 + fStep;
        const bBootX = 34 + bStep;
        px(fBootX, 52 + fLift, 7, 9, '#5c2c16'); px(fBootX, 52 + fLift, 3, 7, '#7d3e20'); px(fBootX, 59 + fLift, 7, 2, '#2a140a');
        pxHi(fBootX * 2, (52 + fLift) * 2, 14, 1, '#9a512a');
        pxHi((fBootX + 6) * 2, (57 + fLift) * 2, 2, 2, '#facc15');
        px(bBootX, 51 + bLift, 8, 10, '#4a2311'); px(bBootX + 1, 51 + bLift, 3, 7, '#6b341a'); px(bBootX, 59 + bLift, 8, 2, '#2a140a');
        pxHi((bBootX + 1) * 2, (51 + bLift) * 2, 12, 1, '#824122');

        // Denim trousers
        const legX = Math.round(lean * 0.4);
        px(22 + legX + Math.round(fStep * 0.5), 39, 6, 13 + fLift, '#25334a'); px(23 + legX + Math.round(fStep * 0.5), 39, 2, 11 + fLift, '#364969');
        px(31 + legX + Math.round(bStep * 0.5), 39, 6, 12 + bLift, '#1c2638'); px(33 + legX + Math.round(bStep * 0.5), 39, 2, 10 + bLift, '#2b3b54');

        // Flowing Filgaia duster coat tail (flares wider on intense anime pulls!)
        const tailLen = (isStrike || isCastSwing || isPull || isFightLeanL || isFightLeanR || isFightBrace || isFightJumpCrit) ? 15 : (isIdle1 || isWalk || isCastFollow ? 13 : 11);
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
          const lift = isChargeMax ? -4 : (isCharge1 ? -2 : 0);
          px(35 + lean, 18 + bob + lift, 8, 7, '#294d7d');
          px(40 + lean, 16 + bob + lift, 4, 4, '#451a03');
          px(41 + lean, 15 + bob + lift, 3, 2, '#facc15');
        } else if (isFightJumpCrit || isTechUp) {
          // Explosive skyward arm yank
          px(16 + lean, 14 + bob, 6, 10, '#294d7d');
          px(13 + lean, 11 + bob, 5, 5, '#451a03');
          px(13 + lean, 10 + bob, 4, 2, '#facc15');
        } else if (isFightLeanL) {
          // Deep left-lunging two-handed haul
          px(8, 20 + bob, 14, 5, '#294d7d');
          px(6, 20 + bob, 5, 4, '#451a03');
          px(7, 19 + bob, 3, 2, '#facc15');
        } else if (isFightLeanR) {
          // Deep tug-of-war lean back-right hauling rod across chest
          px(15 + lean, 21 + bob, 12, 5, '#294d7d');
          px(13 + lean, 21 + bob, 5, 5, '#451a03');
          px(14 + lean, 20 + bob, 4, 2, '#facc15');
        } else if (isFightBrace) {
          // Low double-handed grip braced tight at chest
          px(15 + lean, 25 + bob, 11, 6, '#294d7d');
          px(13 + lean, 26 + bob, 5, 5, '#451a03');
          px(15 + lean, 25 + bob, 4, 2, '#facc15');
        } else if (isTechDown) {
          // Sharp downward drop-rod snap
          px(14 + lean, 26 + bob, 9, 5, '#294d7d');
          px(12 + lean, 29 + bob, 4, 4, '#451a03');
          px(12 + lean, 28 + bob, 3, 2, '#facc15');
        } else if (isStrike || isCastSwing || isCastFollow) {
          const fy = isCastFollow ? 21 : 19;
          px(10, fy + bob, 12, 4, '#294d7d');
          px(8, fy + bob, 4, 4, '#451a03');
          px(8, (fy - 1) + bob, 3, 2, '#facc15');
        } else if (isShowcaseMedium) {
          px(10, 30 + bob, 12, 4, '#1e3a8a');
          px(9, 31 + bob, 4, 4, '#d49a73');
          px(18, 24 + bob, 5, 8, '#294d7d');
          px(14, 30 + bob, 9, 4, '#294d7d');
          px(13, 30 + bob, 4, 4, '#f4c7a1');
          px(16, 29 + bob, 3, 2, '#facc15');
        } else if (isShowcaseGiant) {
          px(19 + lean, 25 + bob, 4, 8, '#294d7d');
          px(18 + lean, 30 + bob, 6, 4, '#294d7d');
          px(16 + lean, 30 + bob, 4, 4, '#f4c7a1');
          px(18 + lean, 29 + bob, 3, 2, '#facc15');
        } else if (isShowcase) {
          px(12, 22 + bob, 10, 4, '#294d7d');
          px(10, 21 + bob, 4, 4, '#f4c7a1');
          px(11, 20 + bob, 3, 2, '#facc15');
        } else if (isWalk) {
          const ax = 19 + Math.round(fStep * 0.5);
          px(ax, 26 + bob, 7, 4, '#294d7d');
          px(ax - 1, 28 + bob, 4, 4, '#f4c7a1');
        } else if (isTwitchL) {
          px(13 + lean, 22 + bob, 10, 4, '#294d7d');
          px(11 + lean, 21 + bob, 4, 4, '#451a03');
        } else if (isTwitchR) {
          px(17 + lean, 27 + bob, 9, 4, '#294d7d');
          px(15 + lean, 27 + bob, 4, 4, '#451a03');
        } else if (isReel) {
          const crankOff = [[0, -1], [2, 1], [-1, 2]][reelIdx % 3];
          px(15 + lean, 24 + bob, 9, 4, '#294d7d');
          px(13 + lean, 24 + bob, 4, 4, '#451a03');
          px(14 + lean + crankOff[0], 25 + bob + crankOff[1], 4, 3, '#facc15');
          pxHi((15 + lean + crankOff[0]) * 2, (25 + bob + crankOff[1]) * 2, 4, 2, '#fef08a');
        } else if (isReactMiss) {
          px(14 + lean, 22 + bob, 9, 4, '#294d7d');
          px(12 + lean, 20 + bob, 4, 4, '#f4c7a1');
        } else {
          const ay = (isAim || isAlertStance) ? 23 : 25;
          px(15 + lean, ay + bob, 9, 4, '#294d7d');
          px(13 + lean, ay + bob, 4, 4, '#451a03');
          px(13 + lean, (ay - 1) + bob, 3, 2, '#facc15');
        }

        // Crimson frontier scarf collar (tail continues dynamically in 3D via scarfTail mesh!)
        px(23 + lean, 19 + bob, 12, 3, '#dc2626');
        px(25 + lean, 20 + bob, 8, 2, '#ef4444');
        pxHi((24 + lean) * 2, (19 + bob) * 2, 18, 1, '#fca5a5');
        px(35 + lean, 19 + bob, 10, 4, '#b91c1c');
        px(36 + lean, 19 + bob, 8, 2, '#ef4444');

        // Face, anime hair & expressive eyes per pose
        px(22 + lean, 11 + bob, 11, 8, '#f4c7a1');
        px(28 + lean, 12 + bob, 5, 7, '#d49a73');
        if (isIdle2) {
          px(23 + lean, 15 + bob, 2, 1, '#1e1b4b');
        } else if (isPull1 || isFightLeanL || isFightLeanR || isFightBrace || isChargeMax) {
          // Intense anime battle grit squint & clenched mouth
          px(22 + lean, 14 + bob, 3, 1, '#1e1b4b');
          px(23 + lean, 15 + bob, 2, 1, '#1e1b4b');
          px(23 + lean, 17 + bob, 3, 1, '#991b1b');
          if (isFightBrace) pxHi((23 + lean) * 2, (17 + bob) * 2, 4, 2, '#ffffff');
        } else if (isAlertStance || isFightJumpCrit || isStrike) {
          // Sharp focused eyes locked on target
          px(22 + lean, 13 + bob, 3, 1, '#7c2d12');
          px(23 + lean, 14 + bob, 2, 2, '#1e1b4b');
          px(24 + lean, 14 + bob, 1, 1, '#fef08a');
        } else if (isReactMiss) {
          // Startled wide eye & "o" mouth
          px(22 + lean, 13 + bob, 3, 3, '#ffffff');
          px(23 + lean, 14 + bob, 1, 2, '#1e1b4b');
          px(23 + lean, 17 + bob, 2, 2, '#7f1d1d');
        } else {
          px(23 + lean, 14 + bob, 2, 2, '#1e1b4b');
          px(24 + lean, 14 + bob, 1, 1, '#ffffff');
        }
        if (isShowcase) px(23 + lean, 17 + bob, 2, 1, '#991b1b');
        px(20 + lean, 10 + bob, 4, 4, '#c2591b');
        px(24 + lean, 10 + bob, 10, 3, '#d97724');
        px(31 + lean, 12 + bob, 4, 6, '#9a4012');

        // Wide-brim Wild Arms cowboy hat
        inHat = true;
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
      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const m = getHeroPoseMetrics(pose);
        const {
          isWalk, isAim, isAlertStance, isCharge, isCharge1, isChargeMax, isCastSwing, isCastFollow, isStrike,
          isTwitchL, isTwitchR, isTechUp, isTechDown, isReel, reelIdx,
          isFightLeanL, isFightLeanR, isFightBrace, isFightJumpCrit,
          isReactMiss, isShowcase, isShowcaseMedium, isShowcaseGiant, bob, lean, fStep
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
          const lift = isChargeMax ? -4 : (isCharge1 ? -2 : 0);
          px(34 + lean, 17 + bob + lift, 10, 9, '#140b0e');
          px(35 + lean, 18 + bob + lift, 8, 7, '#294d7d');
          px(40 + lean, 16 + bob + lift, 4, 4, '#451a03');
          px(41 + lean, 15 + bob + lift, 3, 2, '#facc15');
        } else if (isFightJumpCrit || isTechUp) {
          px(12 + lean, 10 + bob, 11, 14, '#140b0e');
          px(16 + lean, 14 + bob, 6, 10, '#294d7d');
          px(13 + lean, 11 + bob, 5, 5, '#451a03');
          px(13 + lean, 10 + bob, 4, 2, '#facc15');
        } else if (isFightLeanL) {
          px(5, 19 + bob, 17, 7, '#140b0e');
          px(8, 20 + bob, 14, 5, '#294d7d');
          px(6, 20 + bob, 5, 4, '#451a03');
          px(7, 19 + bob, 3, 2, '#facc15');
        } else if (isFightLeanR) {
          px(12 + lean, 20 + bob, 16, 7, '#140b0e');
          px(15 + lean, 21 + bob, 12, 5, '#294d7d');
          px(13 + lean, 21 + bob, 5, 5, '#451a03');
          px(14 + lean, 20 + bob, 4, 2, '#facc15');
        } else if (isFightBrace) {
          px(12 + lean, 24 + bob, 15, 8, '#140b0e');
          px(15 + lean, 25 + bob, 11, 6, '#294d7d');
          px(13 + lean, 26 + bob, 5, 5, '#451a03');
          px(15 + lean, 25 + bob, 4, 2, '#facc15');
        } else if (isTechDown) {
          px(11 + lean, 25 + bob, 13, 9, '#140b0e');
          px(14 + lean, 26 + bob, 9, 5, '#294d7d');
          px(12 + lean, 29 + bob, 4, 4, '#451a03');
          px(12 + lean, 28 + bob, 3, 2, '#facc15');
        } else if (isStrike || isCastSwing || isCastFollow) {
          const fy = isCastFollow ? 21 : 19;
          px(7, (fy - 1) + bob, 16, 6, '#140b0e');
          px(10, fy + bob, 12, 4, '#294d7d');
          px(8, fy + bob, 4, 4, '#451a03');
          px(8, (fy - 1) + bob, 3, 2, '#facc15');
        } else if (isShowcaseMedium) {
          px(17, 23 + bob, 7, 12, '#140b0e');
          px(11, 29 + bob, 13, 7, '#140b0e');
          px(18, 24 + bob, 5, 8, '#294d7d');
          px(14, 30 + bob, 9, 4, '#294d7d');
          px(13, 30 + bob, 4, 4, '#f4c7a1');
          px(16, 29 + bob, 3, 2, '#facc15');
        } else if (isShowcaseGiant) {
          px(15 + lean, 24 + bob, 10, 12, '#140b0e');
          px(19 + lean, 25 + bob, 4, 8, '#294d7d');
          px(18 + lean, 30 + bob, 6, 4, '#294d7d');
          px(16 + lean, 30 + bob, 4, 4, '#f4c7a1');
          px(18 + lean, 29 + bob, 3, 2, '#facc15');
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
          px(10 + lean, 20 + bob, 14, 6, '#140b0e');
          px(13 + lean, 22 + bob, 10, 4, '#294d7d');
          px(11 + lean, 21 + bob, 4, 4, '#451a03');
        } else if (isTwitchR) {
          px(14 + lean, 26 + bob, 13, 6, '#140b0e');
          px(17 + lean, 27 + bob, 9, 4, '#294d7d');
          px(15 + lean, 27 + bob, 4, 4, '#451a03');
        } else if (isReel) {
          const crankOff = [[0, -1], [2, 1], [-1, 2]][reelIdx % 3];
          px(12 + lean, 23 + bob, 13, 7, '#140b0e');
          px(15 + lean, 24 + bob, 9, 4, '#294d7d');
          px(13 + lean, 24 + bob, 4, 4, '#451a03');
          px(14 + lean + crankOff[0], 25 + bob + crankOff[1], 4, 3, '#facc15');
        } else if (isReactMiss) {
          px(11 + lean, 19 + bob, 13, 7, '#140b0e');
          px(14 + lean, 22 + bob, 9, 4, '#294d7d');
          px(12 + lean, 20 + bob, 4, 4, '#f4c7a1');
        } else {
          const ay = (isAim || isAlertStance) ? 23 : 25;
          px(12 + lean, (ay - 1) + bob, 13, 6, '#140b0e');
          px(15 + lean, ay + bob, 9, 4, '#294d7d');
          px(13 + lean, ay + bob, 4, 4, '#451a03');
          px(13 + lean, (ay - 1) + bob, 3, 2, '#facc15');
        }

        // Front crimson scarf wrap
        px(23 + lean, 19 + bob, 12, 3, '#dc2626');
        px(25 + lean, 20 + bob, 8, 2, '#ef4444');
        pxHi((24 + lean) * 2, (19 + bob) * 2, 18, 1, '#fca5a5');
        px(35 + lean, 19 + bob, 10, 4, '#b91c1c');
        px(36 + lean, 19 + bob, 8, 2, '#ef4444');

        // Wide-brim Wild Arms cowboy hat (frontmost silhouette)
        const hatTilt = isShowcase ? -1 : (isReactMiss ? -2 : (isFightBrace ? 1 : (isFightJumpCrit ? -1 : 0)));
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

    // 4-Directional Wild ARMs 2 Front Sprites (facing camera: FRONT_IDLE0..2, FRONT_WALK0..3)
    function makeHeroFrontSprite(pose, reliefOnly = false) {
      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const isWalk = pose.startsWith('FRONT_WALK');
        const wIdx = isWalk ? (parseInt(pose.slice(10), 10) || 0) : 0;
        const isIdle1 = pose === 'FRONT_IDLE1';
        const isBlink = pose === 'FRONT_IDLE2';
        const bob = isWalk ? ((wIdx === 1 || wIdx === 3) ? -2 : 1) : (isIdle1 ? 1 : 0);
        const lLift = isWalk ? (wIdx === 0 ? -4 : (wIdx === 1 ? -1 : (wIdx === 2 ? 1 : -1))) : 0;
        const rLift = isWalk ? (wIdx === 2 ? -4 : (wIdx === 3 ? -1 : (wIdx === 0 ? 1 : -1))) : 0;
        const lArmY = isWalk ? (wIdx === 0 ? 3 : (wIdx === 1 ? 1 : (wIdx === 2 ? -3 : -1))) : 0;
        const rArmY = isWalk ? (wIdx === 2 ? 3 : (wIdx === 3 ? 1 : (wIdx === 0 ? -3 : -1))) : 0;
        let inHat = false;
        const px = (x, y, w, h, c) => { g.fillStyle = mapHeroColor(c, inHat); g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };
        const pxHi = (x, y, w, h, c) => { g.fillStyle = mapHeroColor(c, inHat); g.fillRect(Math.round(x), Math.round(y), w, h); };

        if (!reliefOnly) {
          // Outline silhouette
          px(21, 50 + lLift, 9, 12, '#140b0e');
          px(34, 50 + rLift, 9, 12, '#140b0e');
          px(22, 37, 20, 15, '#140b0e');
          px(19, 22 + bob, 26, 18, '#140b0e');
          px(15, 24 + bob + lArmY, 7, 13, '#140b0e');
          px(42, 24 + bob + rArmY, 7, 13, '#140b0e');
          px(22, 10 + bob, 20, 12, '#140b0e');
          px(16, 6 + bob, 32, 6, '#140b0e');
          px(22, 3 + bob, 20, 5, '#140b0e');

          // Frontier leather boots (left & right alternating forward step)
          px(22, 51 + lLift, 7, 10, '#5c2c16'); px(23, 51 + lLift, 3, 7, '#7d3e20'); px(22, 59 + lLift, 7, 2, '#2a140a');
          pxHi(44, (51 + lLift) * 2, 14, 1, '#9a512a');
          px(35, 51 + rLift, 7, 10, '#5c2c16'); px(36, 51 + rLift, 3, 7, '#7d3e20'); px(35, 59 + rLift, 7, 2, '#2a140a');
          pxHi(70, (51 + rLift) * 2, 14, 1, '#9a512a');

          // Denim trousers
          px(23, 39, 7, 13 + Math.min(0, lLift), '#25334a'); px(24, 39, 2, 10, '#364969');
          px(34, 39, 7, 13 + Math.min(0, rLift), '#25334a'); px(35, 39, 2, 10, '#364969');

          // Open duster coat skirts on sides
          px(20, 34 + bob, 4, 11, '#1e3a5f'); px(20, 43 + bob, 4, 2, '#eab308');
          px(40, 34 + bob, 4, 11, '#1e3a5f'); px(40, 43 + bob, 4, 2, '#eab308');

          // Torso: royal-blue frontier vest over cream shirt
          px(21, 22 + bob, 22, 14, '#1e3a5f');
          px(22, 23 + bob, 5, 11, '#294d7d');
          px(37, 23 + bob, 5, 11, '#294d7d');
          px(27, 22 + bob, 10, 12, '#f3ead8');
          pxHi(56, (23 + bob) * 2, 6, 18, '#fffaf0');
          // Diagonal strap & brass belt buckle
          px(23, 24 + bob, 18, 3, '#78350f');
          px(30, 24 + bob, 4, 3, '#facc15');
          px(22, 34 + bob, 20, 3, '#6b3416');
          px(29, 34 + bob, 6, 3, '#facc15');

          // Left & right arms swinging
          px(16, 25 + bob + lArmY, 5, 8, '#294d7d'); px(17, 32 + bob + lArmY, 4, 4, '#f4c7a1');
          px(43, 25 + bob + rArmY, 5, 8, '#294d7d'); px(43, 32 + bob + rArmY, 4, 4, '#f4c7a1');

          // Crimson frontier scarf collar
          px(22, 19 + bob, 20, 3, '#dc2626');
          px(24, 20 + bob, 16, 2, '#ef4444');
          pxHi(46, (19 + bob) * 2, 32, 1, '#fca5a5');

          // Face, auburn bangs & expressive eyes
          px(24, 11 + bob, 16, 8, '#f4c7a1');
          px(24, 17 + bob, 16, 2, '#e2b28b');
          if (isBlink) {
            px(26, 15 + bob, 3, 1, '#1e1b4b');
            px(35, 15 + bob, 3, 1, '#1e1b4b');
          } else {
            px(26, 14 + bob, 3, 2, '#1e1b4b'); px(27, 14 + bob, 1, 1, '#ffffff');
            px(35, 14 + bob, 3, 2, '#1e1b4b'); px(36, 14 + bob, 1, 1, '#ffffff');
          }
          // Hair bangs framing cheeks
          px(23, 10 + bob, 18, 3, '#d97724');
          px(23, 11 + bob, 3, 5, '#c2591b');
          px(38, 11 + bob, 3, 5, '#c2591b');
          px(29, 10 + bob, 6, 4, '#c2591b');
        }

        // Front relief elements (hat brim/crown + scarf knot + belt buckle)
        px(29, 34 + bob, 6, 3, '#facc15');
        px(22, 19 + bob, 20, 3, '#dc2626');
        px(24, 20 + bob, 16, 2, '#ef4444');
        inHat = true;
        px(16, 6 + bob, 32, 5, '#140b0e');
        px(22, 3 + bob, 20, 5, '#140b0e');
        px(17, 7 + bob, 30, 3, '#633018');
        px(19, 7 + bob, 26, 1, '#8c4826');
        pxHi(36, (7 + bob) * 2, 54, 1, '#b5663b');
        px(23, 4 + bob, 18, 4, '#4a2210');
        pxHi(48, (4 + bob) * 2, 32, 1, '#75391d');
        px(23, 6 + bob, 18, 2, '#dc2626');
        px(30, 6 + bob, 4, 2, '#facc15');
      }, false);
    }

    // 4-Directional Wild ARMs 2 Back Sprites (facing away from camera: BACK_IDLE0..1, BACK_WALK0..3)
    function makeHeroBackSprite(pose, reliefOnly = false) {
      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const isWalk = pose.startsWith('BACK_WALK');
        const wIdx = isWalk ? (parseInt(pose.slice(9), 10) || 0) : 0;
        const isIdle1 = pose === 'BACK_IDLE1';
        const bob = isWalk ? ((wIdx === 1 || wIdx === 3) ? -2 : 1) : (isIdle1 ? 1 : 0);
        const lLift = isWalk ? (wIdx === 0 ? -4 : (wIdx === 1 ? -1 : (wIdx === 2 ? 1 : -1))) : 0;
        const rLift = isWalk ? (wIdx === 2 ? -4 : (wIdx === 3 ? -1 : (wIdx === 0 ? 1 : -1))) : 0;
        const coatSway = isWalk ? (wIdx === 0 ? -2 : (wIdx === 1 ? -1 : (wIdx === 2 ? 2 : 1))) : 0;
        const lArmY = isWalk ? (wIdx === 0 ? -3 : (wIdx === 1 ? -1 : (wIdx === 2 ? 3 : 1))) : 0;
        const rArmY = isWalk ? (wIdx === 2 ? -3 : (wIdx === 3 ? -1 : (wIdx === 0 ? 3 : 1))) : 0;
        let inHat = false;
        const px = (x, y, w, h, c) => { g.fillStyle = mapHeroColor(c, inHat); g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };
        const pxHi = (x, y, w, h, c) => { g.fillStyle = mapHeroColor(c, inHat); g.fillRect(Math.round(x), Math.round(y), w, h); };

        if (!reliefOnly) {
          // Outline silhouette
          px(21, 50 + lLift, 9, 12, '#140b0e');
          px(34, 50 + rLift, 9, 12, '#140b0e');
          px(21 + coatSway, 35 + bob, 22, 16, '#140b0e');
          px(19, 21 + bob, 26, 20, '#140b0e');
          px(15, 24 + bob + lArmY, 7, 13, '#140b0e');
          px(42, 24 + bob + rArmY, 7, 13, '#140b0e');
          px(22, 10 + bob, 20, 12, '#140b0e');
          px(16, 6 + bob, 32, 6, '#140b0e');
          px(22, 3 + bob, 20, 5, '#140b0e');

          // Boots seen from behind
          px(22, 51 + lLift, 7, 10, '#4a2311'); px(23, 51 + lLift, 3, 7, '#6b341a'); px(22, 59 + lLift, 7, 2, '#2a140a');
          px(35, 51 + rLift, 7, 10, '#4a2311'); px(36, 51 + rLift, 3, 7, '#6b341a'); px(35, 59 + rLift, 7, 2, '#2a140a');

          // Trousers
          px(23, 44, 7, 8 + Math.min(0, lLift), '#1c2638');
          px(34, 44, 7, 8 + Math.min(0, rLift), '#1c2638');

          // Arms
          px(16, 25 + bob + lArmY, 5, 8, '#294d7d'); px(17, 32 + bob + lArmY, 4, 4, '#d49a73');
          px(43, 25 + bob + rArmY, 5, 8, '#294d7d'); px(43, 32 + bob + rArmY, 4, 4, '#d49a73');

          // Full Filgaia royal-blue duster coat back + gold hem trim + center vent
          px(20, 22 + bob, 24, 15, '#1e3a5f');
          px(22, 23 + bob, 9, 13, '#294d7d');
          px(33, 23 + bob, 9, 13, '#244570');
          px(21 + coatSway, 35 + bob, 22, 11, '#1e3a5f');
          px(23 + coatSway, 35 + bob, 8, 9, '#294d7d');
          px(31 + coatSway, 37 + bob, 2, 9, '#122238'); // Coat back vent
          px(21 + coatSway, 44 + bob, 22, 2, '#eab308');
          pxHi((21 + coatSway) * 2, (44 + bob) * 2, 44, 1, '#fef08a');
          // Leather belt & diagonal shoulder strap across back
          px(21, 34 + bob, 22, 3, '#6b3416');
          px(22, 23 + bob, 4, 3, '#78350f'); px(26, 26 + bob, 4, 3, '#78350f');
          px(30, 29 + bob, 4, 3, '#78350f'); px(34, 32 + bob, 5, 3, '#78350f');
          // Auburn hair nape
          px(24, 11 + bob, 16, 9, '#c2591b');
          px(26, 11 + bob, 12, 6, '#d97724');
          px(25, 16 + bob, 14, 3, '#9a4012');
        }

        // Relief elements on back: crimson scarf knot + cowboy hat crown/brim
        px(22, 19 + bob, 20, 3, '#dc2626');
        px(28, 20 + bob, 8, 4, '#b91c1c');
        px(29, 20 + bob, 6, 2, '#ef4444');
        inHat = true;
        px(16, 6 + bob, 32, 5, '#140b0e');
        px(22, 3 + bob, 20, 5, '#140b0e');
        px(17, 7 + bob, 30, 3, '#5c2c16');
        px(19, 7 + bob, 26, 1, '#854222');
        pxHi(36, (7 + bob) * 2, 54, 1, '#a15832');
        px(23, 4 + bob, 18, 4, '#4a2210');
        pxHi(48, (4 + bob) * 2, 32, 1, '#6e351a');
        px(23, 6 + bob, 18, 2, '#dc2626');
      }, false);
    }

    // Back-holstered equipped rod overlays (128x128 matching hero quad):
    // view === 'BACK' draws full diagonal rod strapped across back;
    // view === 'SIDE' draws upper rod tip & lower handle peeking cleanly behind shoulder (never crossing face!)
    function makeBackRodOverlay(rodId, view = 'BACK') {
      const pal = {
        bamboo: { dark: '#5c3309', mid: '#c28836', hi: '#f6d27a', grip: '#4a2511', accent: '#eab308', glow: null },
        filgaia: { dark: '#162944', mid: '#3b82c4', hi: '#93c5fd', grip: '#5c2c16', accent: '#facc15', glow: null },
        steam: { dark: '#3b1506', mid: '#b45309', hi: '#fb923c', grip: '#27272a', accent: '#f59e0b', glow: '#fde047' },
        rune: { dark: '#1c1917', mid: '#44403c', hi: '#a8a29e', grip: '#292524', accent: '#facc15', glow: '#22f7e0' }
      }[rodId] || { dark: '#5c3309', mid: '#c28836', hi: '#f6d27a', grip: '#4a2511', accent: '#eab308', glow: null };

      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };

        const drawSeg = (x0, y0, x1, y1, steps, thick, colOutline, colMain, colHi) => {
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const x = Math.round(x0 + (x1 - x0) * u);
            const y = Math.round(y0 + (y1 - y0) * u);
            px(x - 1, y - 1, thick + 2, thick + 2, colOutline);
          }
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const x = Math.round(x0 + (x1 - x0) * u);
            const y = Math.round(y0 + (y1 - y0) * u);
            px(x, y, thick, thick, colMain);
            px(x, y, 1, 1, colHi);
          }
        };

        if (view === 'BACK') {
          // Full diagonal rod strapped across back from lower-left hip (18, 43) up past right shoulder (48, 4)
          drawSeg(18, 43, 25, 34, 9, 3, '#140b0e', pal.grip, pal.accent);
          drawSeg(25, 34, 48, 4, 26, 2, '#140b0e', pal.mid, pal.hi);
          // Ferrule rings & reel housing
          px(24, 33, 4, 4, '#140b0e'); px(25, 34, 2, 2, pal.accent);
          px(33, 22, 3, 3, pal.accent);
          px(41, 12, 3, 3, pal.accent);
          if (pal.glow) {
            px(46, 2, 6, 6, '#140b0e');
            px(47, 3, 4, 4, pal.glow);
            px(48, 4, 2, 2, '#ffffff');
          } else {
            px(47, 3, 3, 3, pal.hi);
          }
        } else {
          // SIDE / FRONT behind-body silhouette: upper rod tip rising behind back shoulder + handle peeking at lower back
          drawSeg(39, 17, 50, 3, 14, 2, '#140b0e', pal.mid, pal.hi);
          drawSeg(26, 37, 20, 44, 7, 3, '#140b0e', pal.grip, pal.accent);
          px(44, 10, 3, 3, pal.accent);
          if (pal.glow) {
            px(48, 1, 6, 6, '#140b0e');
            px(49, 2, 4, 4, pal.glow);
            px(50, 3, 2, 2, '#ffffff');
          } else {
            px(49, 2, 3, 3, pal.hi);
          }
        }
      }, false);
    }

    // 3-frame flowing pixel-art crimson scarf tail (64x32, left edge attaches cleanly to neck/collar)
    function makeScarfTailTex(frame = 0) {
      return makePaintedSprite(64, 64, (g, s) => {
        g.clearRect(0, 0, s, s);
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
        const ph = (frame / 3) * Math.PI * 2;
        // Draw wavy ribbon from x=0 (collar) to x=60 (fluttering notched tips)
        for (let x = 0; x < 58; x += 2) {
          const u = x / 58;
          const wave = Math.sin(u * 4.8 - ph) * (2.5 + u * 5.2);
          const cy = Math.round(30 + wave + u * 3.0);
          const thick = Math.max(4, Math.round(11 - u * 4.5));
          px(x, cy - Math.floor(thick / 2) - 2, 4, thick + 4, '#140b0e');
        }
        for (let x = 0; x < 56; x += 2) {
          const u = x / 56;
          const wave = Math.sin(u * 4.8 - ph) * (2.5 + u * 5.2);
          const cy = Math.round(30 + wave + u * 3.0);
          const thick = Math.max(4, Math.round(11 - u * 4.5));
          const col = u > 0.65 ? '#991b1b' : (u > 0.30 ? '#b91c1c' : '#dc2626');
          px(x, cy - Math.floor(thick / 2), 4, thick, col);
          px(x, cy - Math.floor(thick / 2), 4, Math.max(2, Math.floor(thick * 0.36)), '#ef4444');
          if (u < 0.72) px(x, cy - Math.floor(thick / 2), 2, 1, '#fca5a5');
        }
        // Secondary fluttering lower ribbon split near tip
        for (let x = 22; x < 50; x += 2) {
          const u = (x - 22) / 28;
          const wave = Math.sin(u * 4.2 - ph + 1.2) * (2.0 + u * 3.5);
          const cy = Math.round(37 + wave + u * 4.0);
          px(x, cy - 3, 4, 7, '#140b0e');
        }
        for (let x = 22; x < 48; x += 2) {
          const u = (x - 22) / 26;
          const wave = Math.sin(u * 4.2 - ph + 1.2) * (2.0 + u * 3.5);
          const cy = Math.round(37 + wave + u * 4.0);
          px(x, cy - 1, 4, 3, '#991b1b');
          px(x, cy - 1, 4, 1, '#dc2626');
        }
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

    const tent = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#ead8b8'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1501);
      for (let i = 0; i < 24; i++) {
        wcWash(g, rnd() * s, rnd() * s, 32 + rnd() * 34, 24 + rnd() * 26, i % 2 === 0 ? '#dfc597' : '#f7ebd4', 0.30, '#ae8c5e', s);
      }
      for (let x = 0; x < s; x += 32) {
        wcStroke(g, x + 2, 0, x + 4, s * 0.5, x + 2, s, 6, '#d6ba88', 0.28, s);
        wcInkLine(g, x, 0, x, s, '#6c4932', 1.4, 0.32, 1510 + x, s);
      }
      // Hand-painted terracotta & indigo trim bands + golden stitching
      g.fillStyle = '#a4442b'; g.fillRect(0, 192, s, 26);
      wcWash(g, s * 0.5, 205, 80, 14, '#bf573b', 0.35, '#6d2a1b', s);
      g.fillStyle = '#244169'; g.fillRect(0, 222, s, 18);
      wcInkLine(g, 0, 192, s, 192, '#442419', 2.0, 0.62, 1521, s);
      wcInkLine(g, 0, 218, s, 218, '#381e1a', 1.8, 0.58, 1522, s);
      for (let x = 10; x < s; x += 28) {
        wcWash(g, x + 6, 205, 8, 4, '#f0be4a', 0.82, '#8a5d16', s);
      }
      wcPaperGrain(g, s, 1531, 0.055);
    });

    const tentDark = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#291a1c'; g.fillRect(0, 0, s, s);
      wcWash(g, s * 0.5, s * 0.5, s * 0.44, s * 0.44, '#3e2729', 0.48, '#1a1014');
      wcPaperGrain(g, s, 1541, 0.05);
    }, false);

    const stone = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#5a5d66'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1601);
      const blocks = [
        [6, 6, 114, 112], [130, 6, 118, 112],
        [6, 130, 114, 118], [130, 130, 118, 118]
      ];
      blocks.forEach(([bx, by, bw, bh], bi) => {
        wcWash(g, bx + bw * 0.5, by + bh * 0.5, bw * 0.52, bh * 0.50, bi % 2 === 0 ? '#777b85' : '#686d78', 0.65, '#3b3e48', s);
        wcInkLine(g, bx, by, bx + bw, by, '#2a2832', 2.4, 0.68, 1610 + bi, s);
        wcInkLine(g, bx, by, bx, by + bh, '#2a2832', 2.4, 0.68, 1620 + bi, s);
        if (rnd() > 0.25) {
          wcInkLine(g, bx + 20, by + 30 + bi * 8, bx + bw - 26, by + 48, '#32303c', 1.4, 0.42, 1630 + bi);
        }
      });
      wcPaperGrain(g, s, 1641, 0.06);
    });

    const stoneGray = makePaintedTex(256, (g, s) => {
      // Bright neutral mineral-gray WA3 watercolor wash so GLB vertex grays read cleanly
      g.fillStyle = '#c4c7cd'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1651);
      for (let i = 0; i < 36; i++) {
        const col = i % 3 === 0 ? '#a8aeb7' : (i % 3 === 1 ? '#d7dae0' : '#b7bcc4');
        wcWash(g, rnd() * s, rnd() * s, 22 + rnd() * 38, 18 + rnd() * 32, col, 0.34, '#8d939c', s);
      }
      // Fine mineral speckle & delicate drybrush strata
      for (let i = 0; i < 240; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(82,86,96,0.16)' : 'rgba(244,246,249,0.22)';
        const rx = rnd() * s, ry = rnd() * s, rw = 1 + rnd() * 2.5, rh = 1 + rnd() * 2.0;
        g.fillRect(rx, ry, rw, rh);
      }
      for (let i = 0; i < 10; i++) {
        const x0 = rnd() * s, y0 = rnd() * s;
        wcInkLine(g, x0, y0, x0 + (rnd() - 0.5) * 90, y0 + (rnd() - 0.5) * 55, '#595e68', 1.1, 0.24, 1660 + i, s);
      }
      wcPaperGrain(g, s, 1679, 0.065);
    });

    const wcFoliage = makePaintedTex(256, (g, s) => {
      // Bright neutral warm-ivory watercolor brushstroke paper so GLB foliage/flower hues shine
      g.fillStyle = '#eef0ea'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1683);
      for (let i = 0; i < 40; i++) {
        const col = i % 3 === 0 ? '#d8ddd2' : (i % 3 === 1 ? '#f8f9f4' : '#e2e6db');
        wcWash(g, rnd() * s, rnd() * s, 18 + rnd() * 34, 12 + rnd() * 26, col, 0.34, '#b8bfb1', s);
      }
      for (let i = 0; i < 24; i++) {
        const x0 = rnd() * s, y0 = rnd() * s;
        const dx = 18 + rnd() * 36, dy = (rnd() - 0.5) * 28;
        wcStroke(g, x0, y0, x0 + dx * 0.5, y0 + dy * 0.4 + 4, x0 + dx, y0 + dy, 3 + rnd() * 4, '#cfd5c8', 0.26, s);
      }
      wcPaperGrain(g, s, 1697, 0.065);
    });

    const algaeTex = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#c8ded2'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1703);
      for (let i = 0; i < 18; i++) {
        const x = (i / 18) * s + (rnd() - 0.5) * 6;
        wcStroke(g, x, 0, x + (rnd() - 0.5) * 14, s * 0.5, x + (rnd() - 0.5) * 10, s, 5 + rnd() * 5, i % 2 === 0 ? '#9cc2ad' : '#dcece3', 0.48, s);
      }
      wcPaperGrain(g, s, 1713, 0.06);
    });

    const boatWoodWc = makePaintedTex(256, (g, s) => {
      // Warm weathered frontier oak/chestnut/ochre/beige clinker planks for strong contrast vs turquoise water
      const plankCols = ['#a97648', '#bc8a56', '#9a683f', '#c79b68', '#a16e43', '#b58452'];
      const plankH = s / plankCols.length;
      const rnd = wcRng(1721);
      for (let i = 0; i < plankCols.length; i++) {
        const y0 = i * plankH;
        g.fillStyle = plankCols[i];
        g.fillRect(0, y0, s, plankH + 1);
        // Wet-on-wet watercolor brushwork & sun-bleached ochre patches
        for (let k = 0; k < 5; k++) {
          const wx = rnd() * s;
          const wy = y0 + plankH * (0.25 + rnd() * 0.5);
          const col = k % 2 === 0 ? '#d8b482' : '#7a4d2c';
          wcWash(g, wx, wy, 28 + rnd() * 34, 6 + rnd() * 7, col, 0.22, '#694022', s);
        }
        // Organic wood grain strokes along plank length
        for (let gr = 0; gr < 5; gr++) {
          const gy = y0 + 6 + rnd() * (plankH - 12);
          wcStroke(g, 0, gy, s * 0.42, gy + (rnd() - 0.5) * 7, s, gy + (rnd() - 0.5) * 5, 1.5 + rnd() * 1.8, '#5f3820', 0.24, s);
        }
        // Subtle water-wear darkening along lower lapstrake edge
        const stain = g.createLinearGradient(0, y0 + plankH - 12, 0, y0 + plankH);
        stain.addColorStop(0, 'rgba(66,39,25,0)');
        stain.addColorStop(1, 'rgba(66,39,25,0.28)');
        g.fillStyle = stain;
        g.fillRect(0, y0 + plankH - 12, s, 12);
        // Hand-inked sepia plank seam & iron rivet nails
        wcInkLine(g, 0, y0, s, y0, '#422719', 2.2, 0.68, 1730 + i, s);
        const buttX = ((i * 89 + 42) % (s - 40)) + 20;
        wcInkLine(g, buttX, y0, buttX, y0 + plankH, '#422719', 1.6, 0.52, 1740 + i, s);
        [buttX - 8, buttX + 8].forEach((nx) => {
          [y0 + 10, y0 + plankH - 10].forEach((ny) => {
            g.fillStyle = 'rgba(42,26,18,0.68)';
            g.beginPath(); g.arc(nx, ny, 2.0, 0, Math.PI * 2); g.fill();
          });
        });
      }
      wcPaperGrain(g, s, 1759, 0.06);
    });

    const boatTrimRedWc = makePaintedTex(128, (g, s) => {
      // Weathered burnt-red watercolor band (used for gunwale stripe and two-tone buoys via aColor)
      g.fillStyle = '#b44331'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1763);
      for (let i = 0; i < 18; i++) {
        const col = i % 3 === 0 ? '#cc5c42' : (i % 3 === 1 ? '#8f2e20' : '#d89b6d');
        wcWash(g, rnd() * s, rnd() * s, 20 + rnd() * 26, 8 + rnd() * 14, col, 0.28, '#6e2116', s);
      }
      for (let i = 0; i < 8; i++) {
        const gy = rnd() * s;
        wcStroke(g, 0, gy, s * 0.5, gy + (rnd() - 0.5) * 6, s, gy, 1.6, '#5c1f16', 0.24, s);
      }
      wcInkLine(g, 0, 2, s, 2, '#4a1b14', 2.0, 0.55, 1771, s);
      wcInkLine(g, 0, s - 2, s, s - 2, '#4a1b14', 2.0, 0.55, 1772, s);
      wcPaperGrain(g, s, 1777, 0.055);
    });

    const boatChestWood = makePaintedTex(128, (g, s) => {
      // Aged chestnut fishing tackle chest with iron straps & brass clasp
      g.fillStyle = '#8e5e38'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1781);
      for (let i = 0; i < 16; i++) {
        wcWash(g, rnd() * s, rnd() * s, 22 + rnd() * 22, 10 + rnd() * 12, i % 2 === 0 ? '#ab7749' : '#704628', 0.32, '#4f2f1a', s);
      }
      for (let y = 0; y < s; y += 32) {
        wcInkLine(g, 0, y, s, y, '#382014', 2.0, 0.65, 1789 + y, s);
      }
      // Weathered dark iron strap bands & subtle brass rivets
      [18, s - 30].forEach((sx) => {
        g.fillStyle = '#4f4a48'; g.fillRect(sx, 0, 12, s);
        wcInkLine(g, sx, 0, sx, s, '#252122', 1.5, 0.72, 1795 + sx);
        wcInkLine(g, sx + 12, 0, sx + 12, s, '#252122', 1.5, 0.72, 1796 + sx);
        [20, 64, 108].forEach((ry) => {
          g.fillStyle = '#d3a252';
          g.beginPath(); g.arc(sx + 6, ry, 2.2, 0, Math.PI * 2); g.fill();
        });
      });
      // Center tarnished brass latch
      g.fillStyle = '#c8923e'; g.fillRect(s * 0.5 - 8, s * 0.5 - 10, 16, 20);
      g.strokeStyle = '#3b2412'; g.lineWidth = 2; g.strokeRect(s * 0.5 - 8, s * 0.5 - 10, 16, 20);
      wcPaperGrain(g, s, 1801, 0.055);
    });

    const boatPennantTex = makeTexRect(128, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const drawPennantPath = () => {
        g.beginPath();
        g.moveTo(0, 4);
        g.lineTo(w - 2, 12);
        g.lineTo(w - 30, h * 0.5);
        g.lineTo(w - 2, h - 12);
        g.lineTo(0, h - 4);
        g.closePath();
      };
      g.save();
      drawPennantPath();
      g.clip();
      g.fillStyle = '#b43d2a'; g.fillRect(0, 0, w, h);
      const rnd = wcRng(1811);
      for (let i = 0; i < 16; i++) {
        wcWash(g, rnd() * w, rnd() * h, 18 + rnd() * 20, 10 + rnd() * 14, i % 2 === 0 ? '#cf543a' : '#8d2a1c', 0.35, '#681c14');
      }
      // Golden-ochre weathered borders & small frontier sun-emblem
      g.fillStyle = '#e6b355';
      g.fillRect(0, 4, w, 9);
      g.fillRect(0, h - 13, w, 9);
      wcWash(g, 28, h * 0.5, 11, 11, '#f0c76e', 0.85, '#6d2e1b');
      wcPaperGrain(g, w, 1823, 0.05);
      g.restore();
      g.strokeStyle = '#3f1e18';
      g.lineWidth = 3.2;
      g.lineJoin = 'round';
      drawPennantPath();
      g.stroke();
    }, false, false, true);

    // Boat 02 (Wild Arms 2 Twin-Turbine Exploration Vessel):
    // 1. Dark artisanal aged-oak hull planks with organic watercolor grain, crisp ink seams, brass rivets & subtle verdigris waterline trim
    const turbineHullWc = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#3b281e';
      g.fillRect(0, 0, s, s);
      const rnd = wcRng(2207);
      const plankN = 6;
      const ph = s / plankN;
      const tones = ['#4e3528', '#3e291e', '#473024', '#36241b', '#52382b', '#412c21'];
      for (let i = 0; i < plankN; i++) {
        const y0 = i * ph;
        g.fillStyle = tones[i % tones.length];
        g.fillRect(0, y0, s, ph);
        for (let w = 0; w < 12; w++) {
          wcWash(
            g,
            rnd() * s,
            y0 + rnd() * ph,
            28 + rnd() * 38,
            6 + rnd() * 8,
            w % 4 === 0 ? '#2b1b14' : (w % 2 === 0 ? '#684736' : '#3a261d'),
            0.30,
            '#1d130f'
          );
        }
        // Horizontal wood fiber streaks + subtle verdigris mineral kiss on lower strake (i === 0)
        if (i === 0) {
          g.fillStyle = 'rgba(54, 118, 108, 0.34)';
          g.fillRect(0, y0, s, ph * 0.55);
        }
        // Crisp dark ink pixel-contour plank seam
        g.fillStyle = '#18100c';
        g.fillRect(0, y0, s, 2.5);
        g.fillStyle = 'rgba(130, 96, 72, 0.28)';
        g.fillRect(0, y0 + 2.5, s, 1.5);
        // Aged brass rivet studs along vertical butt joints
        for (let rx = 18 + (i % 2) * 16; rx < s; rx += 42) {
          g.fillStyle = '#241812';
          g.fillRect(rx - 2, y0 + ph * 0.45 - 2, 5, 5);
          g.fillStyle = '#c89e52';
          g.fillRect(rx - 1, y0 + ph * 0.45 - 1, 3, 3);
        }
      }
      wcPaperGrain(g, s, 2219, 0.055);
    });

    // 2. Brushed steel, aged brass plates, riveted seams & ancient technological ruin trim with restrained rune band
    const turbineMetalTex = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#5c6670';
      g.fillRect(0, 0, s, s);
      const rnd = wcRng(2291);
      // Brushed horizontal steel sheen washes
      for (let i = 0; i < 28; i++) {
        wcWash(
          g,
          rnd() * s,
          rnd() * s,
          36 + rnd() * 54,
          6 + rnd() * 10,
          i % 2 === 0 ? '#74808c' : '#434b54',
          0.26,
          '#272d34'
        );
      }
      // Steampunk panel grid with crisp dark ink contours & rivet rows
      const cell = 64;
      for (let py = 0; py < s; py += cell) {
        for (let px = 0; px < s; px += cell) {
          g.strokeStyle = '#1f242b';
          g.lineWidth = 2.5;
          g.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          g.strokeStyle = 'rgba(212, 224, 234, 0.22)';
          g.lineWidth = 1.2;
          g.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
          // Aged brass corner rivets
          const pts = [[px + 7, py + 7], [px + cell - 9, py + 7], [px + 7, py + cell - 9], [px + cell - 9, py + cell - 9]];
          pts.forEach(([rx, ry]) => {
            g.fillStyle = '#2c2214';
            g.fillRect(rx - 1, ry - 1, 5, 5);
            g.fillStyle = '#d4a656';
            g.fillRect(rx, ry, 3, 3);
          });
          // Subtle oxidized verdigris stain near panel corners
          g.fillStyle = 'rgba(60, 128, 118, 0.22)';
          g.fillRect(px + 4, py + cell - 12, 16, 8);
        }
      }
      // Subtle Wild Arms 2 ancient ruin geometric motif band across mid-band (v ~ 0.45..0.55)
      g.fillStyle = '#2b323b';
      g.fillRect(0, 112, s, 26);
      g.fillStyle = '#c3974d';
      g.fillRect(0, 112, s, 3);
      g.fillRect(0, 135, s, 3);
      g.strokeStyle = 'rgba(116, 224, 218, 0.62)';
      g.lineWidth = 2;
      for (let gx = 10; gx < s; gx += 32) {
        g.beginPath();
        g.moveTo(gx, 125);
        g.lineTo(gx + 6, 119);
        g.lineTo(gx + 14, 119);
        g.lineTo(gx + 20, 125);
        g.lineTo(gx + 14, 131);
        g.lineTo(gx + 6, 131);
        g.closePath();
        g.stroke();
        g.fillStyle = 'rgba(236, 206, 138, 0.52)';
        g.fillRect(gx + 9, 124, 3, 3);
      }
      wcPaperGrain(g, s, 2309, 0.05);
    });

    // 3. Oxidized verdigris copper manifolds, boiler seams & aged bronze piping
    const turbineCopperTex = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#9b5c3b';
      g.fillRect(0, 0, s, s);
      const rnd = wcRng(2333);
      for (let i = 0; i < 18; i++) {
        wcWash(
          g,
          rnd() * s,
          rnd() * s,
          18 + rnd() * 26,
          8 + rnd() * 14,
          i % 3 === 0 ? '#3f8c80' : (i % 2 === 0 ? '#b7744c' : '#6f3e26'),
          0.34,
          '#2f2018'
        );
      }
      // Riveted copper collars + verdigris patina streaks along joints
      for (let py = 0; py < s; py += 32) {
        g.fillStyle = '#2c1c14';
        g.fillRect(0, py, s, 2.5);
        g.fillStyle = 'rgba(72, 152, 138, 0.55)';
        g.fillRect(0, py + 2.5, s, 4);
        for (let rx = 8; rx < s; rx += 16) {
          g.fillStyle = '#dfb56a';
          g.fillRect(rx, py + 7, 3, 3);
        }
      }
      wcPaperGrain(g, s, 2347, 0.05);
    });

    // 4. Boat 02 Wild Arms 2 navy-cobalt, oxidized copper & brass swallowtail pennant
    const turbinePennantTex = makeTexRect(128, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const drawPennantPath = () => {
        g.beginPath();
        g.moveTo(0, 4);
        g.lineTo(w - 2, 11);
        g.lineTo(w - 30, h * 0.5);
        g.lineTo(w - 2, h - 11);
        g.lineTo(0, h - 4);
        g.closePath();
      };
      g.save();
      drawPennantPath();
      g.clip();
      g.fillStyle = '#193a52';
      g.fillRect(0, 0, w, h);
      const rnd = wcRng(2237);
      for (let i = 0; i < 16; i++) {
        wcWash(g, rnd() * w, rnd() * h, 18 + rnd() * 20, 10 + rnd() * 14, i % 2 === 0 ? '#245878' : '#10283a', 0.36, '#0a1b28');
      }
      g.fillStyle = '#c89b49';
      g.fillRect(0, 4, w, 7);
      g.fillRect(0, h - 11, w, 7);
      g.fillStyle = '#3c857a';
      g.fillRect(0, 11, w, 2);
      g.fillRect(0, h - 13, w, 2);
      // Restrained ancient Filgaia ARM diamond crest near hoist
      g.fillStyle = '#d4a656';
      g.beginPath();
      g.moveTo(28, h * 0.5 - 12);
      g.lineTo(40, h * 0.5);
      g.lineTo(28, h * 0.5 + 12);
      g.lineTo(16, h * 0.5);
      g.closePath();
      g.fill();
      g.fillStyle = '#67e8f9';
      g.beginPath();
      g.moveTo(28, h * 0.5 - 7);
      g.lineTo(35, h * 0.5);
      g.lineTo(28, h * 0.5 + 7);
      g.lineTo(21, h * 0.5);
      g.closePath();
      g.fill();
      wcPaperGrain(g, w, 2251, 0.05);
      g.restore();
      g.strokeStyle = '#121b24';
      g.lineWidth = 3.2;
      g.lineJoin = 'round';
      drawPennantPath();
      g.stroke();
    }, false, false, true);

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

    const robotArmor = makePaintedTex(256, (g, s) => {
      // Ark's hand-painted porcelain-steel & tarnished brass golem plates
      g.fillStyle = '#d3d9df'; g.fillRect(0, 0, s, s);
      wcWash(g, 128, 36, 120, 38, '#e8edf2', 0.55, '#9aa5b2', s);
      g.fillStyle = '#5e6f82'; g.fillRect(0, 82, s, 86);
      wcWash(g, 90, 124, 72, 34, '#73869b', 0.48, '#394656', s);
      g.fillStyle = '#404e60'; g.fillRect(0, 168, s, 88);
      wcWash(g, 170, 212, 82, 36, '#506074', 0.42, '#273140', s);
      // Sepia-plum inked plate seams
      wcInkLine(g, 0, 80, s, 80, '#2a222c', 3.0, 0.78, 1701, s);
      wcInkLine(g, 0, 168, s, 168, '#2a222c', 3.0, 0.78, 1702, s);
      wcInkLine(g, 82, 0, 82, s, '#2a222c', 2.8, 0.72, 1703, s);
      wcInkLine(g, 174, 0, 174, s, '#2a222c', 2.8, 0.72, 1704, s);
      // Brass belt & painted copper rivets
      g.fillStyle = '#cf923e'; g.fillRect(0, 152, s, 14);
      wcInkLine(g, 0, 152, s, 152, '#4a2b14', 2.0, 0.65, 1705, s);
      [[22, 22], [104, 22], [198, 22], [28, 112], [206, 112]].forEach(([rx, ry], ri) => {
        wcWash(g, rx, ry, 10, 10, '#e0a248', 0.88, '#4a2a14');
      });
      wcWash(g, 128, 232, 110, 24, '#b8643a', 0.24, '#6b341c', s);
      wcPaperGrain(g, s, 1711, 0.055);
    });

    const robotCore = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#1b2432'; g.fillRect(0, 0, s, s);
      const gr = g.createRadialGradient(s * 0.5, s * 0.5, 6, s * 0.5, s * 0.5, s * 0.45);
      gr.addColorStop(0.0, '#e2fefc');
      gr.addColorStop(0.45, '#2cf7e4');
      gr.addColorStop(0.82, '#0c8b9c');
      gr.addColorStop(1.0, '#1b2432');
      g.fillStyle = gr; g.fillRect(8, 8, s - 16, s - 16);
      wcInkLine(g, 10, 10, s - 10, 10, '#111924', 3.0, 0.72, 1721);
      wcInkLine(g, 10, s - 10, s - 10, s - 10, '#111924', 3.0, 0.72, 1722);
    }, false);

    const robotScarf = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#bf2327'; g.fillRect(0, 0, s, s);
      wcWash(g, 64, 34, 62, 26, '#e23a36', 0.48, '#7a151b', s);
      wcWash(g, 40, 82, 56, 22, '#991b22', 0.42, '#5c1016', s);
      g.fillStyle = '#eab328'; g.fillRect(0, 104, s, 16);
      wcInkLine(g, 0, 104, s, 104, '#4e2412', 2.2, 0.65, 1731, s);
      wcPaperGrain(g, s, 1733, 0.05);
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

    const ruinStone = makePaintedTex(256, (g, s) => {
      // Wild Arms weathered blue-grey slate masonry with eroded borders, moss & carved notches
      g.fillStyle = '#586673'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1801);
      const slabs = [[6, 6, 118, 116], [132, 6, 118, 116], [6, 132, 118, 118], [132, 132, 118, 118]];
      slabs.forEach(([bx, by, bw, bh], bi) => {
        const baseTone = bi % 2 === 0 ? '#6f7e8d' : '#61707f';
        wcWash(g, bx + bw * 0.5, by + bh * 0.5, bw * 0.54, bh * 0.52, baseTone, 0.72, '#38434e', s);
        // Subtle sandstone mineral fleck + damp moss bloom in corners
        wcWash(g, bx + bw * 0.74, by + bh * 0.30, 18, 12, '#8b6f5e', 0.24, '#4e413b');
        wcWash(g, bx + 22 + bi * 10, by + bh - 26, 24, 15, '#4c6b53', 0.38, '#2d4334');
        // Recessed Wild Arms geometric inner frame
        wcInkLine(g, bx + 12, by + 12, bx + bw - 12, by + 12, '#3e4a56', 1.5, 0.52, 1805 + bi);
        wcInkLine(g, bx + 12, by + 12, bx + 12, by + bh - 12, '#3e4a56', 1.5, 0.52, 1808 + bi);
        // Eroded diagonal stone fracture + faded glyph trace
        wcInkLine(g, bx + 24, by + 44, bx + bw - 22, by + 58 + (rnd() - 0.5) * 16, '#2e3742', 1.8, 0.56, 1830 + bi);
        if (bi === 1 || bi === 2) {
          wcStroke(g, bx + 36, by + 76, bx + bw * 0.52, by + 70, bx + bw - 34, by + 78, 2.0, '#448a86', 0.34);
        }
        // Dark mortar seam + eroded highlight lip
        wcInkLine(g, bx, by, bx + bw, by, '#27303a', 2.8, 0.78, 1810 + bi, s);
        wcInkLine(g, bx, by, bx, by + bh, '#27303a', 2.8, 0.78, 1820 + bi, s);
        wcInkLine(g, bx + 4, by + 3, bx + bw - 6, by + 3, '#9aa8b6', 1.2, 0.36, 1845 + bi, s);
      });
      wcPaperGrain(g, s, 1841, 0.065);
    });

    const ruinSandstone = makePaintedTex(256, (g, s) => {
      // Filgaia terracotta-ochre carved sandstone for monumental ruin buttresses & capstones
      g.fillStyle = '#9b5c3e'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(1901);
      for (let row = 0; row < 4; row++) {
        const y0 = row * 64;
        wcWash(g, s * 0.5, y0 + 32, s * 0.48, 28, row % 2 === 0 ? '#b77250' : '#a36041', 0.65, '#683a26', s);
        wcInkLine(g, 0, y0, s, y0, '#5a3120', 2.4, 0.72, 1910 + row, s);
        wcInkLine(g, 6, y0 + 4, s - 8, y0 + 4, '#d39370', 1.2, 0.34, 1920 + row, s);
        const off = (row % 2) * 64;
        wcInkLine(g, 64 + off, y0, 64 + off, y0 + 64, '#5a3120', 2.2, 0.66, 1930 + row, s);
        // Eroded Filgaian chevron/geometric relief
        if (row === 1 || row === 2) {
          wcInkLine(g, 24 + off, y0 + 24, 52 + off, y0 + 24, '#6e3d28', 1.8, 0.48, 1940 + row);
          wcInkLine(g, 24 + off, y0 + 42, 52 + off, y0 + 42, '#417f7b', 1.5, 0.28, 1950 + row);
        }
        if (rnd() > 0.45) {
          wcWash(g, 40 + rnd() * 170, y0 + 46, 16, 10, '#4f684c', 0.28, '#31422e');
        }
      }
      wcPaperGrain(g, s, 1961, 0.06);
    });

    const ancientBronze = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#745636'; g.fillRect(0, 0, s, s);
      wcWash(g, s * 0.5, s * 0.5, s * 0.46, s * 0.46, '#9a7446', 0.65, '#46301b', s);
      // Verdigris turquoise watercolor patina blooms
      wcWash(g, 24, 28, 18, 14, '#3d7d74', 0.55, '#224a45', s);
      wcWash(g, 92, 82, 22, 16, '#458a7f', 0.52, '#224a45', s);
      wcInkLine(g, 0, s * 0.5, s, s * 0.5, '#3b2816', 2.4, 0.72, 1851, s);
      [[18, 18], [s - 18, 18]].forEach(([rx, ry]) => wcWash(g, rx, ry, 6, 6, '#cda058', 0.85, '#3b2816'));
      wcPaperGrain(g, s, 1855, 0.055);
    });

    const vaultAbyss = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#09101a'; g.fillRect(0, 0, s, s);
      wcWash(g, s * 0.5, s * 0.5, s * 0.44, s * 0.44, '#112536', 0.72, '#060a12');
      wcStroke(g, 18, s * 0.5, s * 0.5, s * 0.48, s - 18, s * 0.5, 4.5, '#197b84', 0.85);
      wcStroke(g, s * 0.5, 18, s * 0.52, s * 0.5, s * 0.5, s - 18, 4.5, '#197b84', 0.85);
      wcPaperGrain(g, s, 1861, 0.04);
    });

    // Raline Observatory (Wild Arms 2/3) painted verdigris-olive riveted steel plates
    const ralineMetal = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#313c34'; g.fillRect(0, 0, s, s);
      const drawPlate = (px, py, pw, ph, base, hi, patina, seed) => {
        g.fillStyle = base; g.fillRect(px + 3, py + 3, pw - 6, ph - 6);
        wcWash(g, px + pw * 0.45, py + ph * 0.45, pw * 0.42, ph * 0.40, hi, 0.48, '#232c25');
        wcWash(g, px + pw * 0.72, py + ph * 0.72, pw * 0.25, ph * 0.22, patina, 0.42, '#1f2620');
        wcInkLine(g, px + 2, py + 2, px + pw - 2, py + 2, '#1d241f', 2.6, 0.78, seed);
        wcInkLine(g, px + 2, py + 2, px + 2, py + ph - 2, '#1d241f', 2.6, 0.78, seed + 1);
        [[px + 12, py + 12], [px + pw - 14, py + 12], [px + 12, py + ph - 14], [px + pw - 14, py + ph - 14]].forEach(([rx, ry]) => {
          wcWash(g, rx, ry, 5, 5, '#9aa890', 0.85, '#1a201c');
        });
      };
      drawPlate(2, 2, 124, 124, '#506050', '#6d7e66', '#356b5d', 1901);
      drawPlate(130, 2, 124, 124, '#4c594a', '#6b775f', '#734d34', 1903);
      drawPlate(2, 130, 124, 124, '#48564a', '#677562', '#6b4931', 1905);
      drawPlate(130, 130, 124, 124, '#536453', '#72836c', '#336c62', 1907);
      for (let vy = 42; vy <= 92; vy += 16) wcInkLine(g, 34, vy, 92, vy, '#1a221b', 5.0, 0.82, 1910 + vy);
      for (let vy = 170; vy <= 220; vy += 16) wcInkLine(g, 162, vy, 220, vy, '#1a221b', 5.0, 0.82, 1950 + vy);
      wcPaperGrain(g, s, 1991, 0.05);
    });

    const ralineGrate = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#28302b'; g.fillRect(0, 0, s, s);
      wcWash(g, 128, 128, 120, 120, '#5a6658', 0.72, '#242c27');
      for (let x = 32; x < s - 32; x += 24) {
        g.fillStyle = '#181e1b'; g.fillRect(x, 32, 12, 80); g.fillRect(x, 144, 12, 80);
      }
      wcInkLine(g, 0, 126, s, 126, '#1f2622', 6.0, 0.85, 1995, s);
      wcPaperGrain(g, s, 1997, 0.05);
    });

    const ralinePipe = makePaintedTex(128, (g, s) => {
      g.fillStyle = '#2a3630'; g.fillRect(0, 0, s, s);
      wcWash(g, s * 0.5, s * 0.5, s * 0.6, s * 0.38, '#4e6c5e', 0.82, '#202b25', s);
      wcStroke(g, 0, 36, s * 0.5, 36, s, 36, 10, '#789682', 0.45, s);
      g.fillStyle = '#6b472e'; g.fillRect(40, 0, 18, s);
      wcInkLine(g, 58, 0, 58, s, '#1b241f', 3.0, 0.78, 1998, s);
      wcPaperGrain(g, s, 1999, 0.05);
    });

    const mossRock = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#53514d'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(2001);
      for (let i = 0; i < 20; i++) {
        wcWash(g, rnd() * s, rnd() * s, 36 + rnd() * 36, 28 + rnd() * 28, i % 2 === 0 ? '#68635b' : '#43413d', 0.48, '#2b2928', s);
      }
      for (let i = 0; i < 16; i++) {
        wcWash(g, rnd() * s, rnd() * s, 26 + rnd() * 30, 18 + rnd() * 22, i % 3 === 0 ? '#4a7040' : '#32522f', 0.46, '#213822', s);
      }
      wcInkLine(g, 16, 86, 140, 104, '#2c2927', 2.2, 0.52, 2011, s);
      wcInkLine(g, 120, 180, 236, 196, '#2c2927', 2.0, 0.48, 2012, s);
      wcPaperGrain(g, s, 2019, 0.06);
    });

    const skyDay = makePaintedTex(128, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, '#4d607c');
      gr.addColorStop(0.45, '#968989');
      gr.addColorStop(0.78, '#d4a67c');
      gr.addColorStop(1.0, '#e0b488');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      wcPaperGrain(g, s, 2021, 0.04);
    }, false);

    const skyNight = makePaintedTex(128, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, '#070d1e');
      gr.addColorStop(0.5, '#11203d');
      gr.addColorStop(1.0, '#223b5a');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      wcPaperGrain(g, s, 2023, 0.035);
    }, false);

    const skyDawn = makePaintedTex(128, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, '#2a3a60');
      gr.addColorStop(0.36, '#75628b');
      gr.addColorStop(0.68, '#d3847f');
      gr.addColorStop(0.88, '#f4b584');
      gr.addColorStop(1.0, '#fde2ab');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      wcPaperGrain(g, s, 2025, 0.04);
    }, false);

    const skyDusk = makePaintedTex(128, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, '#221f48');
      gr.addColorStop(0.35, '#6e3654');
      gr.addColorStop(0.66, '#cb593a');
      gr.addColorStop(0.88, '#f1903d');
      gr.addColorStop(1.0, '#fbc662');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      wcPaperGrain(g, s, 2027, 0.04);
    }, false);

    const distantHaze = makePaintedTex(256, (g, s) => {
      g.fillStyle = '#9b7c6e'; g.fillRect(0, 0, s, s);
      const bands = [
        [24, 20, '#856558', '#684e43'],
        [62, 18, '#b28f7e', '#8b6a5b'],
        [104, 22, '#7d5f54', '#5c443b'],
        [150, 20, '#a68575', '#7e6155'],
        [196, 22, '#8b6c5f', '#654b41'],
        [236, 18, '#ae8d7d', '#866658']
      ];
      bands.forEach(([cy, bh, c0, c1], bi) => {
        wcWash(g, s * 0.5, cy, s * 0.62, bh, c0, 0.55, c1, s);
        wcInkLine(g, 0, cy + bh * 0.45, s, cy + bh * 0.45, '#59423a', 1.4, 0.28, 2031 + bi, s);
      });
      for (let i = 0; i < 14; i++) {
        const vx = (i * 23 + 11) % s;
        wcStroke(g, vx, 0, vx + ((i % 3) - 1) * 8, s * 0.5, vx, s, 6, i % 2 === 0 ? '#72564b' : '#b79684', 0.22, s);
      }
      wcPaperGrain(g, s, 2031, 0.05);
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

    const rope = makePaintedTex(64, (g, s) => {
      g.fillStyle = '#85653e'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < s; i += 14) {
        wcStroke(g, i, 0, i + 4, s * 0.5, i, s, 5, '#b89464', 0.62, s);
        wcInkLine(g, i + 6, 0, i + 6, s, '#4a321a', 1.6, 0.55, 2040 + i, s);
      }
      wcPaperGrain(g, s, 2049, 0.05);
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
        lambari:              { top:'#0369a1', mid:'#38bdf8', bot:'#f8fafc', fin:'#0284c7', accent:'#ef4444', eye:'#fde047', em:0 },
        trout:                { top:'#3f6212', mid:'#94a3b8', bot:'#f8fafc', fin:'#fb7185', accent:'#f472b6', eye:'#fef08a', em:0 },
        tilapia:              { top:'#365314', mid:'#658354', bot:'#dce6cd', fin:'#b91c1c', accent:'#1a2e05', eye:'#fbbf24', em:0 },
        bass:                 { top:'#14532d', mid:'#22c55e', bot:'#ecfccb', fin:'#15803d', accent:'#052e16', eye:'#f59e0b', em:0 },
        carp:                 { top:'#9a3412', mid:'#f59e0b', bot:'#fef3c7', fin:'#dc2626', accent:'#b45309', eye:'#fef08a', em:0 },
        catfish:              { top:'#3b281a', mid:'#6b4c35', bot:'#cbb39a', fin:'#4a3322', accent:'#facc15', eye:'#fef08a', em:0 },
        sand_trout:           { top:'#7c2d12', mid:'#ea580c', bot:'#fed7aa', fin:'#9a3412', accent:'#22f7e0', eye:'#67e8f9', em:1 },
        dorado:               { top:'#b45309', mid:'#facc15', bot:'#fef9c3', fin:'#dc2626', accent:'#f97316', eye:'#fef08a', em:0 },
        rune_eel:             { top:'#0f172a', mid:'#1e3a5f', bot:'#334155', fin:'#0891b2', accent:'#22f7e0', eye:'#cffafe', em:1 },
        prisma_caverna:       { top:'#3730a3', mid:'#38bdf8', bot:'#e0f2fe', fin:'#a855f7', accent:'#67e8f9', eye:'#f5d0fe', em:1 },
        automato_escamado:    { top:'#3f4d43', mid:'#9a7340', bot:'#5a6b5f', fin:'#2d6a62', accent:'#22f7e0', eye:'#fde047', em:1 },
        rebitado_usina:       { top:'#363f38', mid:'#6e7a6d', bot:'#96a392', fin:'#805336', accent:'#d97706', eye:'#fef08a', em:0 },
        lascazul:             { top:'#0e7490', mid:'#22d3ee', bot:'#cffafe', fin:'#6366f1', accent:'#a5f3fc', eye:'#ffffff', em:1 },
        carapaca_valvula:     { top:'#233d33', mid:'#4d6e5d', bot:'#8c9e8b', fin:'#925a34', accent:'#38bdf8', eye:'#facc15', em:1 },
        leviata_fenda:        { top:'#111827', mid:'#2d3c47', bot:'#4c635f', fin:'#7c532d', accent:'#22f7e0', eye:'#67e8f9', em:1 },
        pirarucu:             { top:'#1e293b', mid:'#64748b', bot:'#cbd5e1', fin:'#b91c1c', accent:'#ef4444', eye:'#fbbf24', em:1 },
        ether_manta:          { top:'#1e3a8a', mid:'#38bdf8', bot:'#e0f2fe', fin:'#0284c7', accent:'#22f7e0', eye:'#fef08a', em:1 },
        bronze_nautilus:      { top:'#78350f', mid:'#b45309', bot:'#e7c89b', fin:'#2d6a62', accent:'#22f7e0', eye:'#cffafe', em:1 },
        abyss_lantern:        { top:'#1e1b4b', mid:'#312e81', bot:'#475569', fin:'#4f46e5', accent:'#22f7e0', eye:'#fde047', em:1 },
        leviathan:            { top:'#78350f', mid:'#eab308', bot:'#fef08a', fin:'#b91c1c', accent:'#22f7e0', eye:'#fef08a', em:1 },
        stone_guardian:       { top:'#383b42', mid:'#646873', bot:'#a39b8e', fin:'#8c6239', accent:'#22f7e0', eye:'#cffafe', em:1 },
        riscafio:             { top:'#0e5263', mid:'#1d8ca1', bot:'#cffafe', fin:'#60a5fa', accent:'#fb923c', eye:'#fde047', em:0.25 },
        cascudo_campanario:   { top:'#4b382a', mid:'#78716c', bot:'#d6c2a8', fin:'#92400e', accent:'#d97706', eye:'#fcd34d', em:0 },
        lucio_vidralume:      { top:'#475569', mid:'#93c5fd', bot:'#f1f5f9', fin:'#a78bfa', accent:'#cffafe', eye:'#e9d5ff', em:0.7 },
        raia_veu_cinzento:    { top:'#334155', mid:'#64748b', bot:'#f1f5f9', fin:'#475569', accent:'#67e8f9', eye:'#a5f3fc', em:0.6 },
        coroa_de_ambar:       { top:'#92400e', mid:'#f59e0b', bot:'#fffbeb', fin:'#fbbf24', accent:'#fde047', eye:'#fef08a', em:0.85 },
        soberano_sino_afogado:{ top:'#0f172a', mid:'#273449', bot:'#92400e', fin:'#1e293b', accent:'#38bdf8', eye:'#bae6fd', em:1 }
      };
      const cfg = specs[spId] || specs.lambari;

      const drawProfile = (g, frame, silOnly) => {
        g.clearRect(0, 0, 128, 128);
        const px = (x, y, w, h, c) => {
          const rw = Math.round(w), rh = Math.round(h);
          if (rw <= 0 || rh <= 0) return;
          g.fillStyle = c;
          g.fillRect(Math.round(x), Math.round(y), rw, rh);
        };
        const out = silOnly ? '#101c3d' : '#140b0e';
        const silD = '#1d3266';
        const silL = '#2d4b94';
        const wag = frame === 1 ? 4 : -2;
        const finLift = frame === 1 ? -2 : 2;

        // Smooth pixel-stepped contour helper with crisp 2px outline
        const drawTaperedBody = (x0, x1, midYFn, halfHFn, colFn, outlineW = 2) => {
          for (let x = x0; x <= x1; x += 2) {
            const t = (x - x0) / Math.max(1, x1 - x0);
            const cy = Math.round(midYFn(t));
            const hh = Math.max(2, Math.round(halfHFn(t)));
            px(x - outlineW, cy - hh - outlineW, 2 + outlineW * 2, hh * 2 + outlineW * 2, out);
          }
          for (let x = x0; x <= x1; x += 2) {
            const t = (x - x0) / Math.max(1, x1 - x0);
            const cy = Math.round(midYFn(t));
            const hh = Math.max(2, Math.round(halfHFn(t)));
            if (silOnly) {
              px(x, cy - hh, 3, hh * 2, t > 0.48 ? silL : silD);
            } else {
              const topH = Math.max(2, Math.round(hh * 0.58));
              const botH = Math.max(2, Math.round(hh * 0.48));
              px(x, cy - hh, 3, hh * 2, cfg.mid);
              px(x, cy - hh, 3, topH, cfg.top);
              px(x, cy + hh - botH, 3, botH, cfg.bot);
              if (colFn) colFn(t, x, cy, hh);
            }
          }
        };

        // Shared pixel-stepped fin triangle/fan builder
        const drawFinFan = (pts, col, edgeCol = out, hiCol = null) => {
          let minX = 128, maxX = 0, minY = 128, maxY = 0;
          pts.forEach(([x, y]) => {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          });
          const xStart = Math.max(0, Math.floor(minX) - 2);
          const xEnd = Math.min(126, Math.ceil(maxX) + 2);
          const scanTri = (fn) => {
            for (let y = Math.max(2, Math.floor(minY)); y <= Math.min(125, Math.ceil(maxY)); y += 2) {
              let lx = 999, rx = -999;
              for (let i = 0; i < pts.length; i++) {
                const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
                if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
                  const ix = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
                  if (ix < lx) lx = ix; if (ix > rx) rx = ix;
                }
              }
              if (rx >= lx) fn(Math.max(xStart, Math.round(lx)), y, Math.min(xEnd - lx, Math.max(2, Math.round(rx - lx))));
            }
          };
          scanTri((sx, sy, sw) => px(sx - 2, sy - 2, sw + 4, 6, edgeCol));
          scanTri((sx, sy, sw) => {
            px(sx, sy, sw, 2, silOnly ? silD : col);
            if (!silOnly && hiCol && sw > 4) px(sx + 2, sy, Math.max(2, Math.round(sw * 0.45)), 1, hiCol);
          });
        };

        const drawEye = (ex, ey, r = 5, cEye = cfg.eye, cRing = '#140b0e') => {
          if (silOnly) return;
          px(ex - r, ey - r, r * 2, r * 2, cRing);
          px(ex - r + 2, ey - r + 2, Math.max(2, r * 2 - 4), Math.max(2, r * 2 - 4), cEye);
          px(ex - 1, ey - 1, Math.max(2, Math.round(r * 0.6)), Math.max(2, Math.round(r * 0.6)), '#0f172a');
          px(ex - r + 2, ey - r + 2, 2, 2, '#ffffff');
        };

        // ---- 1. RAYS / MANTAS (ether_manta, raia_veu_cinzento) ----
        if (spId === 'ether_manta' || spId === 'raia_veu_cinzento') {
          const isVeil = spId === 'raia_veu_cinzento';
          const wingY = finLift * 2;
          // Whip tail + crystal barb (Raia) or rune node (Manta)
          for (let tx = 8; tx <= 42; tx += 2) {
            const tt = (tx - 8) / 34;
            const ty = Math.round(64 + Math.sin(tt * 3.8 + frame * 1.4) * (4 + (1 - tt) * 4) + wag * (1 - tt));
            px(tx - 2, ty - 2, 5, 5, out);
          }
          if (isVeil) {
            // Crystal-tipped whip tail + soft scalloped cloak wings + luminous dots & ruin scroll motifs
            drawFinFan([[4, 64 + wag], [16, 59 + wag], [14, 69 + wag]], cfg.accent, out, '#ffffff');
            for (let tx = 14; tx <= 42; tx += 2) {
              const tt = (tx - 14) / 28;
              const ty = Math.round(64 + Math.sin(tt * 3.8 + frame * 1.4) * 4 + wag * (1 - tt));
              px(tx, ty - 1, 3, 2, silOnly ? silD : cfg.top);
            }
            drawFinFan([[40, 62], [68, 16 + wingY], [96, 46], [88, 70]], cfg.top, out, cfg.mid);
            drawFinFan([[40, 66], [88, 60], [98, 80], [64, 112 - wingY]], cfg.mid, out, cfg.bot);
            drawTaperedBody(36, 102, () => 64, (t) => 10 + Math.sin(t * Math.PI) * 14, (t, x, cy, hh) => {
              px(x, cy + hh - 6, 3, 6, cfg.bot);
              if (x % 12 === 0 && t > 0.15 && t < 0.8) px(x, cy - 3, 4, 4, cfg.accent);
            });
            if (!silOnly) {
              // Flowing white mantle under-edge + cyan bioluminescent dots + subtle ruin linework
              [[58, 30 + wingY], [68, 24 + wingY], [76, 34 + wingY], [60, 96 - wingY], [72, 92 - wingY], [80, 82 - wingY]].forEach(([dx, dy]) => {
                px(dx - 2, dy - 2, 5, 5, '#0e7490');
                px(dx - 1, dy - 1, 3, 3, cfg.accent);
              });
              px(52, 58, 22, 2, '#94a3b8'); px(58, 54, 2, 12, '#94a3b8');
              px(56, 70, 18, 2, '#e2e8f0');
              drawEye(90, 56, 4, cfg.eye);
            }
            return;
          }
          // Ether Manta
          for (let tx = 8; tx <= 42; tx += 2) {
            const tt = (tx - 8) / 34;
            const ty = Math.round(64 + Math.sin(tt * 4.2 + frame * 1.6) * 5 + wag * (1 - tt));
            px(tx, ty - 1, 3, 2, silOnly ? silD : cfg.fin);
            if (!silOnly && tx % 10 === 0) px(tx - 1, ty - 2, 4, 4, cfg.accent);
          }
          drawFinFan([[38, 62], [62, 12 + wingY], [88, 52]], cfg.top, out, '#60a5fa');
          drawFinFan([[38, 66], [88, 76], [62, 116 - wingY]], cfg.mid, out, cfg.bot);
          drawTaperedBody(36, 102, () => 64, (t) => 10 + Math.sin(t * Math.PI) * 16);
          // Cephalic horns
          drawFinFan([[96, 52], [114, 44], [104, 58]], cfg.mid, out, cfg.accent);
          drawFinFan([[96, 76], [114, 84], [104, 70]], cfg.mid, out, cfg.accent);
          if (!silOnly) {
            px(60, 56, 20, 16, '#0891b2');
            px(64, 59, 12, 10, cfg.accent);
            px(68, 62, 4, 4, '#cffafe');
            drawEye(96, 55, 4, cfg.eye);
            drawEye(96, 72, 4, cfg.eye);
          }
          return;
        }

        // ---- 2. BRONZE NAUTILUS ----
        if (spId === 'bronze_nautilus') {
          const cx = 52, cy = 62, rad = 38;
          for (let y = cy - rad - 3; y <= cy + rad + 3; y += 2) {
            for (let x = cx - rad - 3; x <= cx + rad + 3; x += 2) {
              const d = Math.hypot((x - cx) * 0.96, (y - cy) * 0.92);
              if (d <= rad + 3) px(x, y, 2, 2, out);
            }
          }
          for (let ti = 0; ti < 5; ti++) {
            const sway = ti % 2 === 0 ? wag : -wag;
            const tyBase = 44 + ti * 11;
            for (let tx = 80; tx <= 118; tx += 2) {
              const tt = (tx - 80) / 38;
              const ty = Math.round(tyBase + Math.sin(tt * 3.4 + ti + frame * 1.4) * (3 + tt * 3) + sway * tt);
              px(tx - 2, ty - 4, 5, 8, out);
            }
          }
          if (silOnly) {
            for (let y = cy - rad; y <= cy + rad; y += 2) {
              for (let x = cx - rad; x <= cx + rad; x += 2) {
                if (Math.hypot((x - cx) * 0.96, (y - cy) * 0.92) <= rad) px(x, y, 2, 2, x > cx ? silL : silD);
              }
            }
            for (let ti = 0; ti < 5; ti++) {
              const sway = ti % 2 === 0 ? wag : -wag;
              for (let tx = 80; tx <= 118; tx += 2) {
                const tt = (tx - 80) / 38;
                const ty = Math.round(44 + ti * 11 + Math.sin(tt * 3.4 + ti + frame * 1.4) * (3 + tt * 3) + sway * tt);
                px(tx, ty - 2, 3, 4, silD);
              }
            }
            return;
          }
          for (let y = cy - rad; y <= cy + rad; y += 2) {
            for (let x = cx - rad; x <= cx + rad; x += 2) {
              const d = Math.hypot((x - cx) * 0.96, (y - cy) * 0.92);
              if (d <= rad) {
                const col = d > 28 ? cfg.top : d > 17 ? cfg.mid : d > 8 ? cfg.bot : '#0891b2';
                px(x, y, 2, 2, col);
              }
            }
          }
          // Brass chamber suture arcs & verdigris oxidation seams
          for (let a = 0; a < 7; a++) {
            const ang = a * 0.85;
            px(cx + Math.cos(ang) * 20, cy + Math.sin(ang) * 20, 4, 4, cfg.fin);
            px(cx + Math.cos(ang + 0.3) * 31, cy + Math.sin(ang + 0.3) * 31, 4, 4, '#2d6a62');
          }
          px(cx - 5, cy - 5, 10, 10, cfg.accent);
          px(cx - 2, cy - 2, 4, 4, '#cffafe');
          for (let ti = 0; ti < 5; ti++) {
            const sway = ti % 2 === 0 ? wag : -wag;
            for (let tx = 80; tx <= 118; tx += 2) {
              const tt = (tx - 80) / 38;
              const ty = Math.round(44 + ti * 11 + Math.sin(tt * 3.4 + ti + frame * 1.4) * (3 + tt * 3) + sway * tt);
              px(tx, ty - 2, 3, 4, tx > 110 ? cfg.accent : (ti % 2 === 0 ? cfg.bot : '#b47b44'));
            }
          }
          drawEye(78, 49, 6, cfg.eye);
          return;
        }

        // ---- 3. ABYSS LANTERN ----
        if (spId === 'abyss_lantern') {
          drawFinFan([[12, 64 + wag], [32, 46 + wag], [32, 82 + wag]], cfg.fin, out, '#818cf8');
          drawFinFan([[44, 34 + finLift], [62, 22 + finLift], [72, 38]], cfg.fin, out, '#818cf8');
          // Arching antenna & radiant lure bulb
          for (let lx = 70; lx <= 108; lx += 2) {
            const lt = (lx - 70) / 38;
            const ly = Math.round(32 - Math.sin(lt * Math.PI) * 14 + lt * 18);
            px(lx - 2, ly - 2, 5, 5, out);
          }
          px(100, 42, 16, 16, out);
          drawTaperedBody(28, 92, (t) => 64 + (t - 0.5) * 4, (t) => 12 + Math.sin(Math.pow(t, 0.72) * Math.PI) * 20, (t, x, cy, hh) => {
            if (x % 14 === 0 && t > 0.25 && t < 0.78) px(x, cy + 4, 5, 5, cfg.accent);
          });
          if (!silOnly) {
            for (let lx = 70; lx <= 108; lx += 2) {
              const lt = (lx - 70) / 38;
              const ly = Math.round(32 - Math.sin(lt * Math.PI) * 14 + lt * 18);
              px(lx, ly, 3, 2, '#67e8f9');
            }
            px(102, 44, 12, 12, cfg.accent);
            px(105, 47, 6, 6, '#fef08a');
            // Toothed abyssal jaw
            px(82, 69, 14, 15, '#140b0e');
            px(85, 69, 3, 6, '#f8fafc'); px(91, 70, 3, 6, '#f8fafc');
            px(88, 78, 3, 5, '#e2e8f0');
            drawEye(76, 52, 6, cfg.eye);
          }
          return;
        }

        // ---- 4. RUNE EEL ----
        if (spId === 'rune_eel') {
          const midY = (t) => 64 + Math.sin(t * Math.PI * 3.1 + frame * 1.45) * (10 - t * 3);
          const halfH = (t) => 5 + t * 8;
          // Continuous undulating dorsal ribbon
          for (let x = 14; x <= 110; x += 2) {
            const t = (x - 14) / 96;
            const cy = Math.round(midY(t));
            const hh = Math.round(halfH(t));
            px(x - 2, cy - hh - 9 + finLift * 0.4, 4, 9, out);
          }
          drawTaperedBody(10, 114, midY, halfH, (t, x, cy, hh) => {
            px(x, cy - hh - 6 + finLift * 0.4, 3, 5, cfg.fin);
            if (x % 18 === 0 && t > 0.12 && t < 0.86) {
              px(x - 2, cy - 3, 7, 5, cfg.accent);
              px(x, cy - 1, 3, 2, '#cffafe');
            }
          });
          if (!silOnly) {
            px(108, midY(0.95) + 4, 10, 3, cfg.accent);
            drawEye(104, midY(0.92) - 2, 4, cfg.eye);
          }
          return;
        }

        // ---- 5. COROA DE AMBAR (Único: golden pearl body, sweeping dorsal crown rays, cheek filaments, inscribed scales) ----
        if (spId === 'coroa_de_ambar') {
          // Crown Dorsal Fin: 6 long radiating golden-amber spines fanning upward like a Filgaia royal diadem
          const crownTips = [[36, 30 + finLift], [46, 20 + finLift], [58, 13 + finLift], [72, 11 + finLift], [84, 18 + finLift], [94, 28 + finLift]];
          crownTips.forEach(([tx, ty], i) => {
            const bx = 46 + i * 9;
            drawFinFan([[bx - 3, 46], [tx, ty], [bx + 5, 44]], i % 2 === 0 ? '#fde047' : cfg.fin, out, '#fffbeb');
          });
          drawFinFan([[12, 64 + wag], [30, 42 + wag], [34, 64], [30, 86 + wag]], cfg.fin, out, '#fef9c3');
          drawFinFan([[44, 80], [32, 99 - finLift], [58, 86]], cfg.fin, out, '#fef3c7');
          drawTaperedBody(28, 112, (t) => 64 - Math.sin(t * Math.PI) * 2, (t) => 7 + Math.sin(Math.pow(t, 0.72) * Math.PI) * 16, (t, x, cy, hh) => {
            // Subtle geometric Filgaia inscription diamonds on pearlescent flank
            if (x % 12 === 0 && t > 0.22 && t < 0.78) {
              px(x - 1, cy - 5, 5, 5, '#fef08a');
              px(x + 1, cy - 3, 2, 2, '#b45309');
            }
            if (x % 8 === 0 && t > 0.16 && t < 0.8) px(x, cy + hh - 6, 4, 2, '#ffffff');
          });
          if (!silOnly) {
            // Delicate flowing cheek filaments
            for (let fi = 0; fi < 2; fi++) {
              for (let fx = 66 - fi * 8; fx <= 88 - fi * 2; fx += 2) {
                const fy = Math.round(74 + fi * 5 + Math.sin((88 - fx) * 0.22 + frame * 1.4) * 3);
                px(fx, fy - 1, 3, 2, '#fef08a');
              }
            }
            px(92, 54, 2, 20, '#92400e');
            drawEye(99, 57, 5, cfg.eye, '#78350f');
          }
          return;
        }

        // ---- 6. SOBERANO DO SINO AFOGADO (Lendário: Prehistoric colossal armored catfish/coelacanth, broken crown plates, ancient glowing inscriptions) ----
        if (spId === 'soberano_sino_afogado') {
          // Massive swept paddle tail & broad pectoral/pelvic lobed fins
          drawFinFan([[6, 62 + wag], [24, 34 + wag], [30, 62], [24, 90 + wag]], '#1e293b', out, '#64748b');
          // Broken-crown armored dorsal crest: jagged asymmetric bronze/iron monolith plates along neck & spine
          drawFinFan([[44, 42], [49, 24], [58, 36]], '#b45309', out, '#fde68a');
          drawFinFan([[58, 39], [66, 16 + finLift], [75, 34]], '#92400e', out, '#fbbf24');
          drawFinFan([[77, 36], [85, 22], [93, 38]], '#78350f', out, '#d97706');
          drawFinFan([[92, 41], [98, 28], [105, 44]], '#b45309', out, '#fcd34d');
          drawFinFan([[34, 80], [24, 102 - finLift], [54, 88]], '#1e293b', out, '#64748b');
          drawFinFan([[66, 78], [48, 108 - finLift], [82, 86]], '#92400e', out, '#fbbf24');

          // Massive deep prehistoric body + flat armored bottom-dweller shovel head
          drawTaperedBody(24, 114, (t) => 64 + (t > 0.72 ? (t - 0.72) * 8 : 0), (t) => {
            if (t > 0.72) return 26 - (t - 0.72) * 32;
            return 10 + Math.sin(Math.pow(t, 0.75) * Math.PI) * 20;
          }, (t, x, cy, hh) => {
            // Armored carapace scutes & ancient glowing blue Filgaia inscription lines
            if (x % 16 === 0 && t > 0.14 && t < 0.72) px(x, cy - hh + 4, 2, hh * 2 - 8, '#020617');
            if (t > 0.16 && t < 0.76) {
              px(x, cy - 3, 3, 4, cfg.accent);
              if (x % 14 === 0) px(x - 1, cy - 9, 4, 4, '#cffafe');
            }
          });
          if (!silOnly) {
            // Engraved drowned-bell glowing sigil on mid-flank
            px(58, 52, 14, 16, '#92400e');
            px(61, 55, 8, 10, '#0891b2');
            px(63, 57, 4, 6, '#38bdf8');
            px(64, 66, 2, 3, '#cffafe');
            // Broad weathered bronze head carapace + 4 majestic long sensory barbels
            px(86, 46, 24, 14, '#78350f');
            px(90, 48, 16, 4, '#b45309');
            px(86, 56, 2, 22, '#020617');
            [0, 1].forEach((bi) => {
              for (let bx = 110; bx <= 125; bx += 2) {
                const bt = (bx - 110) / 15;
                const by = Math.round(70 + bi * 7 + Math.sin(bt * 3 + frame * 1.3 + bi) * 3);
                px(bx - 1, by - 1, 3, 3, '#140b0e');
                px(bx, by, 2, 2, bi === 0 ? '#fde68a' : '#38bdf8');
              }
            });
            drawEye(102, 56, 5, cfg.eye, '#0f172a');
          } else {
            // Silhouetted long barbels so showcase/bestiary silhouette looks monumental
            px(110, 68, 14, 3, out); px(110, 76, 12, 3, out);
          }
          return;
        }

        // ---- 7. CASCUDO CAMPANARIO (Comum: flattened armored plates, bell markings, rounded dorsal sail, bottom sucker barbels) ----
        if (spId === 'cascudo_campanario') {
          drawFinFan([[12, 68 + wag], [28, 50 + wag], [28, 86 + wag]], cfg.fin, out, '#fbbf24');
          drawFinFan([[50, 46], [56, 26 + finLift], [74, 24 + finLift], [82, 46]], cfg.fin, out, '#e7c89b');
          drawFinFan([[66, 82], [54, 96], [78, 86]], cfg.top, out, '#d6c2a8');
          // Flat ventral profile + arched armored back
          drawTaperedBody(26, 108, (t) => 70 - Math.sin(Math.pow(t, 0.7) * Math.PI) * 8, (t) => 6 + Math.sin(Math.pow(t, 0.72) * Math.PI) * 14, (t, x, cy, hh) => {
            // Overlapping rock-brown and aged-copper armor scutes
            if (x % 12 === 0 && t > 0.14 && t < 0.8) {
              px(x, cy - hh + 2, 2, hh * 2 - 4, '#29201a');
              if (x % 24 === 0) {
                px(x + 2, cy - 5, 7, 7, '#b45309');
                px(x + 4, cy - 3, 3, 3, '#fde68a');
              }
            }
          });
          if (!silOnly) {
            px(96, 75, 10, 3, '#140b0e');
            px(102, 77, 8, 2, '#d6c2a8'); px(100, 80, 7, 2, '#d6c2a8');
            drawEye(93, 60, 4, cfg.eye);
          }
          return;
        }

        // ---- 8. LUCIO DE VIDRALUME (Raro: Sleek silver-lavender pike, tall pointed crystal-veined dorsal/anal blades, duckbill predator snout) ----
        if (spId === 'lucio_vidralume') {
          drawFinFan([[10, 64 + wag], [26, 44 + wag], [22, 64], [26, 84 + wag]], cfg.fin, out, '#cffafe');
          // Signature tall pointed dorsal & matching sharp rear anal blade
          drawFinFan([[42, 52], [44, 20 + finLift], [62, 50]], cfg.fin, out, '#ffffff');
          drawFinFan([[42, 74], [46, 98 - finLift], [60, 74]], cfg.fin, out, '#cffafe');
          drawFinFan([[78, 72], [68, 92], [86, 76]], '#38bdf8', out, '#ffffff');
          drawTaperedBody(24, 116, () => 64, (t) => (t > 0.78 ? 14 - (t - 0.78) * 38 : 6 + Math.sin(Math.pow(t, 0.85) * Math.PI) * 10), (t, x, cy, hh) => {
            if (t > 0.15 && t < 0.85) {
              if (x % 10 === 0) px(x, cy - 4, 5, 3, '#e0f2fe');
              if (x % 16 === 0) px(x + 2, cy + 1, 4, 2, '#c084fc');
            }
          });
          if (!silOnly) {
            px(98, 64, 16, 2, '#1e293b');
            px(92, 54, 2, 18, '#475569');
            drawEye(99, 58, 4, cfg.eye);
          }
          return;
        }

        // ---- 9. RISCAFIO (Comum: Narrow swift petrol-blue stream runner, vivid glowing orange stripe, golden translucent fins, big curious eye) ----
        if (spId === 'riscafio') {
          drawFinFan([[14, 64 + wag], [30, 48 + wag], [26, 64], [30, 80 + wag]], cfg.fin, out, '#fde047');
          drawFinFan([[56, 52], [62, 34 + finLift], [74, 52]], '#93c5fd', out, '#facc15');
          drawFinFan([[66, 74], [58, 86], [76, 76]], '#93c5fd', out, '#fde047');
          drawTaperedBody(28, 108, () => 64, (t) => 4 + Math.sin(Math.pow(t, 0.72) * Math.PI) * 9, (t, x, cy, hh) => {
            if (t > 0.12 && t < 0.88) {
              px(x, cy - 2, 3, 4, cfg.accent);
              if (x % 10 === 0) px(x, cy - 2, 3, 2, '#fef08a');
            }
          });
          if (!silOnly) {
            px(86, 57, 2, 13, '#083344');
            // Expressive large curious eye
            drawEye(94, 61, 6, cfg.eye);
          }
          return;
        }

        // ---- 10. CLASSIC CATFISH ----
        if (spId === 'catfish') {
          drawFinFan([[12, 64 + wag], [28, 46 + wag], [28, 82 + wag]], cfg.fin, out, '#facc15');
          drawFinFan([[54, 48 + finLift], [64, 34 + finLift], [76, 48]], cfg.fin, out);
          drawFinFan([[36, 78], [46, 92], [58, 78]], cfg.fin, out);
          drawTaperedBody(24, 110, (t) => 65 + (t > 0.7 ? (t - 0.7) * 5 : 0), (t) => 8 + Math.sin(Math.pow(t, 0.72) * Math.PI) * 14, (t, x, cy, hh) => {
            if (x % 14 === 0 && t > 0.16 && t < 0.74) px(x, cy - 4, 4, 4, cfg.top);
          });
          if (!silOnly) {
            px(92, 54, 2, 18, '#291a10');
            [68, 74].forEach((by, bi) => {
              for (let bx = 108; bx <= 122; bx += 2) {
                const ty = Math.round(by + Math.sin((bx - 108) * 0.25 + frame + bi) * 2);
                px(bx - 1, ty - 1, 3, 3, '#140b0e');
                px(bx, ty, 2, 2, bi === 0 ? '#facc15' : '#e7c89b');
              }
            });
            drawEye(99, 57, 4, cfg.eye);
          } else {
            px(108, 67, 13, 3, out); px(108, 73, 11, 3, out);
          }
          return;
        }

        // ---- 11..21 REMAINING BESPOKE ANATOMIES (lambari, trout, tilapia, bass, carp, sand_trout, dorado, pirarucu, leviathan, stone_guardian) ----
        const isPredator = spId === 'dorado' || spId === 'bass' || spId === 'pirarucu';
        const isDeep = spId === 'tilapia' || spId === 'carp' || spId === 'stone_guardian' || spId === 'leviathan';
        const xStart = spId === 'pirarucu' || spId === 'leviathan' ? 24 : 28;
        const xEnd = spId === 'dorado' || spId === 'pirarucu' ? 112 : 108;
        const maxHH = spId === 'lambari' ? 13 : (spId === 'trout' ? 15 : (isDeep ? 24 : 19));

        // Tail silhouette
        if (spId === 'pirarucu') {
          drawFinFan([[12, 64 + wag], [28, 46 + wag], [28, 82 + wag]], cfg.fin, out, '#fca5a5');
        } else {
          drawFinFan([[10, 44 + wag], [28, 58 + wag * 0.4], [28, 70 + wag * 0.4], [10, 84 + wag]], cfg.fin, out, cfg.accent);
        }

        // Dorsal & ventral fins per species
        if (spId === 'leviathan') {
          [44, 58, 72, 86].forEach((dx, i) => drawFinFan([[dx, 42], [dx + 5, 21 + finLift + i * 2], [dx + 11, 42]], i % 2 === 0 ? '#facc15' : cfg.fin, out, '#fef08a'));
        } else if (spId === 'stone_guardian') {
          drawFinFan([[46, 40], [50, 26], [84, 24], [88, 40]], '#8c6239', out, '#22f7e0');
        } else if (spId === 'dorado') {
          drawFinFan([[42, 46], [52, 25 + finLift], [72, 46]], cfg.fin, out, '#fef08a');
        } else {
          drawFinFan([[48, 44], [58, 28 + finLift], [78, 44]], cfg.fin, out, cfg.accent);
        }
        drawFinFan([[56, 78], [46, 94 - finLift * 0.5], [72, 82]], cfg.fin, out);

        drawTaperedBody(
          xStart, xEnd,
          (t) => 64 - (spId === 'carp' || spId === 'tilapia' ? Math.sin(t * Math.PI) * 3 : 0),
          (t) => 6 + Math.sin(Math.pow(t, spId === 'pirarucu' ? 0.55 : 0.74) * Math.PI) * maxHH,
          (t, x, cy, hh) => {
            if (spId === 'lambari' && t > 0.14 && t < 0.85) {
              px(x, cy - 2, 3, 4, '#e0f2fe');
            } else if (spId === 'trout' && t > 0.14 && t < 0.85) {
              px(x, cy - 2, 3, 4, cfg.accent);
              if (x % 10 === 0) px(x, cy - 9, 3, 3, '#140b0e');
            } else if (spId === 'tilapia' && x % 14 === 0 && t > 0.14 && t < 0.78) {
              px(x, cy - hh + 4, 4, hh * 2 - 8, cfg.accent);
            } else if (spId === 'bass' && x % 14 === 0 && t > 0.14 && t < 0.78) {
              px(x, cy - 5 + ((x / 14) % 2) * 4, 7, 7, cfg.accent);
            } else if ((spId === 'carp' || spId === 'dorado') && x % 10 === 0 && t > 0.16 && t < 0.8) {
              px(x, cy - 4 + ((x / 10) % 2) * 5, 5, 4, '#fef9c3');
            } else if (spId === 'sand_trout' && t > 0.2 && t < 0.76) {
              if (x % 16 === 0) { px(x, cy - hh + 2, 8, 8, '#7c2d12'); px(x + 2, cy - 2, 5, 5, cfg.accent); }
            } else if (spId === 'pirarucu' && t > 0.08 && t < 0.52) {
              px(x, cy - hh + 6, 3, hh * 2 - 12, '#b91c1c');
              if (x % 10 === 0) px(x, cy - 4, 5, 5, '#fca5a5');
            } else if (spId === 'leviathan' && x % 14 === 0 && t > 0.18 && t < 0.78) {
              px(x, cy - 5, 6, 6, cfg.accent);
              px(x + 2, cy - 3, 2, 2, '#cffafe');
            } else if (spId === 'stone_guardian') {
              if (x % 18 === 0 && t > 0.18 && t < 0.76) px(x, cy - hh + 3, 2, hh * 2 - 6, '#14171c');
            }
          }
        );

        if (!silOnly) {
          if (spId === 'stone_guardian') {
            px(56, 52, 16, 16, '#0891b2'); px(59, 55, 10, 10, cfg.accent); px(62, 58, 4, 4, '#cffafe');
          }
          if (isPredator) px(xEnd - 12, 66, 10, 3, '#140b0e');
          px(xEnd - 20, 52, 2, 22, '#140b0e');
          drawEye(xEnd - 11, 57, spId === 'dorado' || spId === 'leviathan' ? 5 : 4, cfg.eye);
        }
      };

      const makeSwim = (frame) => makeTexRect(128, 128, (g) => {
        g.clearRect(0, 0, 128, 128);
        const px = (x, y, w, h, c) => {
          const rw = Math.round(w), rh = Math.round(h);
          if (rw <= 0 || rh <= 0) return;
          g.fillStyle = c;
          g.fillRect(Math.round(x), Math.round(y), rw, rh);
        };
        const edgeCol = '#050c18';
        const wag = frame === 1 ? 5 : -3;
        const finSway = frame === 1 ? 4 : -2;

        if (spId === 'ether_manta' || spId === 'raia_veu_cinzento') {
          const isVeil = spId === 'raia_veu_cinzento';
          px(6, 61 + wag, 34, 6, edgeCol);
          px(34, 40, 54, 48, edgeCol);
          px(48, 14 - finSway, 28, 100 + finSway * 2, edgeCol);
          px(86, 46, 22, 36, edgeCol);
          px(8, 62 + wag, 30, 4, isVeil ? cfg.top : cfg.fin);
          if (isVeil) px(6, 61 + wag, 8, 6, cfg.accent);
          px(36, 42, 50, 44, cfg.top);
          px(50, 16 - finSway, 24, 96 + finSway * 2, cfg.mid);
          px(56, 24 - finSway, 12, 80 + finSway * 2, isVeil ? '#cbd5e1' : '#38bdf8');
          px(88, 48, 18, 32, cfg.top);
          px(60, 58, 14, 12, cfg.accent);
          return;
        }

        if (spId === 'bronze_nautilus') {
          px(18, 30, 60, 68, edgeCol);
          for (let ti = 0; ti < 4; ti++) px(74, 40 + ti * 13 + (ti % 2 ? wag : -wag), 40, 6, edgeCol);
          px(22, 34, 52, 60, cfg.mid);
          px(32, 38, 32, 52, cfg.bot);
          px(40, 52, 16, 24, cfg.accent);
          for (let ti = 0; ti < 4; ti++) px(76, 41 + ti * 13 + (ti % 2 ? wag : -wag), 36, 4, ti % 2 ? cfg.bot : '#9c7853');
          return;
        }

        if (spId === 'rune_eel') {
          for (let i = 0; i < 5; i++) {
            const sx = 10 + i * 21, sy = 56 + (i % 2 ? wag : -wag);
            px(sx - 2, sy - 2, 24, 16, edgeCol);
          }
          for (let i = 0; i < 5; i++) {
            const sx = 10 + i * 21, sy = 56 + (i % 2 ? wag : -wag);
            px(sx, sy, 20, 12, cfg.mid);
            px(sx + 6, sy + 4, 8, 4, cfg.accent);
          }
          return;
        }

        // Dorsal top-down swim silhouette proportional to body type
        const isHuge = spId === 'soberano_sino_afogado' || spId === 'leviathan' || spId === 'stone_guardian' || spId === 'pirarucu';
        const isNarrow = spId === 'lambari' || spId === 'riscafio' || spId === 'lucio_vidralume' || spId === 'trout';
        const x = isHuge ? 22 : 28;
        const w = spId === 'lucio_vidralume' ? 80 : (isHuge ? 84 : 68);
        const h = isHuge ? 38 : (isNarrow ? 22 : (spId === 'cascudo_campanario' ? 36 : 32));
        const y = Math.round(64 - h / 2);

        px(x - 20, y + 4 + wag, 22, h - 8, edgeCol);
        px(x - 2, y - 3, w + 12, h + 6, edgeCol);
        px(x + w * 0.45, y - 10 - finSway, 16, 10, edgeCol);
        px(x + w * 0.45, y + h + finSway, 16, 10, edgeCol);

        px(x - 18, y + 6 + wag, 18, h - 12, cfg.fin);
        px(x, y, w, h, cfg.top);
        px(x + 6, y + 4, w - 12, h - 8, cfg.mid);
        px(x + w - 2, y + Math.round(h * 0.18), 10, Math.round(h * 0.64), cfg.top);
        px(x + w * 0.47, y - 8 - finSway, 12, 8, cfg.fin);
        px(x + w * 0.47, y + h + finSway, 12, 8, cfg.fin);
        px(x + 12, Math.round(62), w - 22, 4, spId === 'riscafio' || cfg.em ? cfg.accent : cfg.bot);
        if (spId === 'catfish' || spId === 'soberano_sino_afogado') {
          px(x + w + 6, 46, 16, 4, cfg.accent);
          px(x + w + 6, 78, 16, 4, cfg.accent);
        }
      }, false, false);

      const caught0Obj = makeTexWithUrl(128, (g) => drawProfile(g, 0, false), false);
      const caught1 = makeTexRect(128, 128, (g) => drawProfile(g, 1, false), false, false);
      const silUrl = makeTexWithUrl(128, (g) => drawProfile(g, 0, true), false).url;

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
        } else if (lureId === 'silk_veil') {
          // Pearlescent silver-white teardrop head + gold wrap + flowing lavender/white silk ribbons
          px(17, 7, 14, 15, '#140b0e');
          px(19, 9, 10, 11, '#cbd5e1'); px(20, 10, 6, 7, '#f8fafc');
          px(18, 19, 12, 3, '#b45309'); px(19, 19, 10, 2, '#facc15');
          // Flowing twin silk ribbons
          px(14, 22, 20, 15, '#140b0e');
          px(16, 22, 6, 13, '#ddd6fe'); px(17, 23, 3, 10, '#f8fafc');
          px(24, 22, 7, 14, '#c4b5fd'); px(26, 24, 3, 9, '#f5f3ff');
          px(21, 25, 4, 13, '#a78bfa');
          px(22, 34, 4, 7, '#140b0e'); px(19, 39, 9, 2, '#e2e8f0'); px(18, 37, 2, 3, '#ffffff'); px(27, 37, 2, 3, '#ffffff');
        } else if (lureId === 'bright_rapids') {
          // Faceted cyan-silver diamond flash blade + sunrise-orange stripe + turquoise tail feather
          px(12, 11, 24, 19, '#140b0e');
          px(14, 15, 20, 11, '#0891b2'); px(16, 13, 16, 15, '#22d3ee');
          px(18, 14, 12, 7, '#cffafe'); px(21, 15, 5, 4, '#ffffff');
          // Diagonal sunrise-orange stripe & eye
          px(18, 19, 5, 6, '#ea580c'); px(22, 17, 6, 5, '#fb923c'); px(26, 15, 4, 4, '#fde047');
          px(14, 19, 3, 3, '#140b0e'); px(15, 20, 1, 1, '#fef08a');
          // Turquoise feather + hook
          px(34, 17, 9, 8, '#140b0e'); px(35, 19, 7, 4, '#2dd4bf'); px(37, 20, 4, 2, '#f97316');
          px(21, 30, 4, 8, '#140b0e'); px(18, 36, 10, 3, '#e2e8f0');
        } else if (lureId === 'bronze_bell') {
          // Sculpted oxidized-bronze miniature bell with glowing cyan Filgaia rune slit & clapper
          px(12, 9, 24, 24, '#140b0e');
          px(18, 11, 12, 5, '#92400e'); px(20, 11, 8, 3, '#d97706');
          px(15, 15, 18, 10, '#78350f'); px(17, 16, 14, 8, '#b45309'); px(18, 16, 6, 7, '#f59e0b');
          px(13, 24, 22, 7, '#92400e'); px(15, 25, 18, 4, '#d97706'); px(16, 29, 16, 2, '#451a03');
          // Glowing cyan rune slit in bell center
          px(21, 17, 6, 8, '#0f172a'); px(22, 18, 4, 6, '#22f7e0'); px(23, 19, 2, 4, '#cffafe');
          // Bronze clapper & treble hook
          px(21, 31, 6, 9, '#140b0e'); px(22, 32, 4, 4, '#fbbf24');
          px(18, 37, 12, 3, '#d97706'); px(17, 35, 2, 3, '#fde047'); px(29, 35, 2, 3, '#fde047');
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
      const isEm = (lureId === 'rune' || lureId === 'bright_rapids' || lureId === 'bronze_bell') ? 1 : 0;
      return { sprite: spriteObj.tex, iconUrl: spriteObj.url, emissive: isEm };
    }

    const lures = {
      popper: makeLureAssets('popper'),
      minnow: makeLureAssets('minnow'),
      jigger: makeLureAssets('jigger'),
      rune: makeLureAssets('rune'),
      silk_veil: makeLureAssets('silk_veil'),
      bright_rapids: makeLureAssets('bright_rapids'),
      bronze_bell: makeLureAssets('bronze_bell')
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

    const campSandstoneTex = makePaintedTex(256, (g, s) => {
      // Weathered reddish Filgaia sandstone masonry blocks for outpost plinths, steps & retaining curbs
      g.fillStyle = '#9b5236'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(3081);
      const rowH = 64;
      for (let r = 0; r < 4; r++) {
        const y0 = r * rowH;
        const off = (r % 2) * 44;
        for (let bx = -off; bx < s; bx += 86) {
          const bw = 82;
          const col = ((r + Math.floor(bx / 86)) % 3 === 0)
            ? '#b86845'
            : (((r + Math.floor(bx / 86)) % 2 === 0) ? '#a35638' : '#8d462d');
          wcWash(g, bx + bw * 0.5, y0 + rowH * 0.5, bw * 0.48, rowH * 0.46, col, 0.72, '#5a2a1b', s);
          wcInkLine(g, bx, y0, bx + bw, y0, '#3a1b13', 2.4, 0.62, 3090 + r * 7 + bx, s);
          wcInkLine(g, bx, y0, bx, y0 + rowH, '#3a1b13', 2.2, 0.58, 3110 + r * 5 + bx, s);
          wcStroke(g, bx + 6, y0 + 5, bx + bw * 0.5, y0 + 6, bx + bw - 8, y0 + 5, 2.0, '#d88d64', 0.24, s);
          if (rnd() > 0.35) {
            wcInkLine(g, bx + 14, y0 + 22 + rnd() * 14, bx + bw - 18, y0 + 36, '#4d241a', 1.3, 0.36, 3140 + r * 11);
          }
        }
      }
      wcPaperGrain(g, s, 3157, 0.06);
    });

    const campAwningTex = makePaintedTex(256, (g, s) => {
      // Sun-bleached frontier awning canvas: faded parchment, weathered terracotta & muted ochre stripes
      g.fillStyle = '#dec9a4'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(3163);
      const stripeCols = ['#dec9a4', '#9e4730', '#dec9a4', '#b88342'];
      const sw = s / 4;
      for (let i = 0; i < 4; i++) {
        g.fillStyle = stripeCols[i];
        g.fillRect(i * sw, 0, sw, s);
        for (let k = 0; k < 6; k++) {
          wcWash(g, i * sw + rnd() * sw, rnd() * s, 26 + rnd() * 24, 24 + rnd() * 28, i % 2 === 0 ? '#efe0c2' : '#783423', 0.26, '#582e1e', s);
        }
        wcInkLine(g, i * sw, 0, i * sw, s, '#4d2c1d', 1.8, 0.45, 3170 + i, s);
      }
      // Subtle sun-faded horizontal patches & brass corner grommets
      wcInkLine(g, 0, s - 12, s, s - 12, '#3d2217', 2.2, 0.52, 3181, s);
      for (let gx = 16; gx < s; gx += 48) {
        g.fillStyle = '#3b2416'; g.fillRect(gx - 3, s - 18, 6, 6);
        g.fillStyle = '#cfa04e'; g.fillRect(gx - 2, s - 17, 4, 4);
      }
      wcPaperGrain(g, s, 3189, 0.055);
    });

    const campCartoMapTex = makePaintedTex(128, (g, s) => {
      // Hand-drawn Filgaia Canyon parchment map for Vesper's drafting table
      g.fillStyle = '#ebd7b0'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(3197);
      for (let i = 0; i < 12; i++) {
        wcWash(g, rnd() * s, rnd() * s, 24 + rnd() * 22, 18 + rnd() * 20, i % 2 === 0 ? '#d8bd8c' : '#f4e6c8', 0.34, '#9a7a4f');
      }
      // Aged ink border & Filgaia canyon river/lagoon sketch
      g.strokeStyle = '#4f3321'; g.lineWidth = 3; g.strokeRect(6, 6, s - 12, s - 12);
      g.strokeStyle = '#2d6878'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(22, 16); g.quadraticCurveTo(38, 44, 34, 72); g.quadraticCurveTo(28, 96, 52, 114); g.stroke();
      g.fillStyle = 'rgba(54, 134, 148, 0.45)';
      g.beginPath(); g.ellipse(42, 64, 24, 30, 0.2, 0, Math.PI * 2); g.fill();
      // Topography canyon contours + red X survey marks
      g.strokeStyle = '#7c4829'; g.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) {
        g.beginPath(); g.moveTo(74, 24 + k * 18); g.quadraticCurveTo(96, 20 + k * 18, 112, 30 + k * 18); g.stroke();
      }
      g.strokeStyle = '#b83228'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(28, 32); g.lineTo(38, 42); g.moveTo(38, 32); g.lineTo(28, 42); g.stroke();
      // Brass compass rose at bottom-right
      g.strokeStyle = '#8b6324'; g.lineWidth = 2;
      g.beginPath(); g.arc(96, 94, 14, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#c8953e';
      g.beginPath(); g.moveTo(96, 76); g.lineTo(100, 94); g.lineTo(96, 112); g.lineTo(92, 94); g.closePath(); g.fill();
      wcPaperGrain(g, s, 3209, 0.055);
    }, false);

    const trophyPlaqueTex = makePaintedTex(128, (g, s) => {
      // Hand-painted oak & brass Bestiary Hunter's Board with 6 mounting bays & Filgaia Guild header
      g.fillStyle = '#3a2214'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(3221);
      for (let row = 0; row < 5; row++) {
        const y0 = 6 + row * 23;
        g.fillStyle = row % 2 === 0 ? '#5c3721' : '#51301c';
        g.fillRect(6, y0, s - 12, 22);
        wcWash(g, 40 + rnd() * 48, y0 + 11, 36, 8, '#73482c', 0.35, '#3b2113');
        g.fillStyle = '#24140b'; g.fillRect(6, y0 + 21, s - 12, 2);
      }
      // Brass rim frame & corner rivets
      g.strokeStyle = '#c6913a'; g.lineWidth = 4; g.strokeRect(4, 4, s - 8, s - 8);
      g.strokeStyle = '#24140b'; g.lineWidth = 1.5; g.strokeRect(7, 7, s - 14, s - 14);
      // Filgaia Guild Crest Banner at top center
      g.fillStyle = '#153252'; g.fillRect(28, 9, 72, 16);
      g.strokeStyle = '#e0b354'; g.lineWidth = 2; g.strokeRect(28, 9, 72, 16);
      g.fillStyle = '#facc15';
      g.beginPath(); g.moveTo(64, 11); g.lineTo(71, 17); g.lineTo(64, 23); g.lineTo(57, 17); g.closePath(); g.fill();
      // Mounting plaque felt backings for the 6 trophy fish frames (3x2 grid)
      [28, 64, 100].forEach((px) => {
        [47, 91].forEach((py) => {
          g.fillStyle = '#2c1910'; g.fillRect(px - 14, py - 14, 28, 28);
          g.strokeStyle = '#9c6e2f'; g.lineWidth = 1.5; g.strokeRect(px - 14, py - 14, 28, 28);
        });
      });
      wcPaperGrain(g, s, 3233, 0.05);
    }, false);

    const trophyLockedTex = makePaintedTex(128, (g, s) => {
      // Undiscovered Bestiary plaque: dark smoked cedar backing, brass keyhole rim & muted fish silhouette
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#251712'; g.fillRect(6, 10, s - 12, s - 20);
      wcWash(g, 64, 64, 48, 36, '#36221a', 0.48, '#1a100c');
      g.strokeStyle = '#8b6327'; g.lineWidth = 4; g.strokeRect(8, 12, s - 16, s - 24);
      g.strokeStyle = '#180e0a'; g.lineWidth = 1.5; g.strokeRect(11, 15, s - 22, s - 30);
      // Muted fish silhouette outline (locked species)
      g.fillStyle = '#130c09';
      g.beginPath();
      g.ellipse(58, 64, 28, 14, 0, 0, Math.PI * 2);
      g.moveTo(82, 64); g.lineTo(100, 50); g.lineTo(96, 64); g.lineTo(100, 78); g.closePath();
      g.fill();
      g.strokeStyle = '#5c4632'; g.lineWidth = 2; g.stroke();
      // Subtle "?" parchment seal & brass padlock indicator at bottom center
      g.fillStyle = '#cfa04e';
      g.beginPath(); g.arc(64, 63, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#24140b';
      g.font = 'bold 14px Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('?', 64, 64);
      wcPaperGrain(g, s, 3249, 0.045);
    }, false);

    const arkRunePlinthTex = makePaintedTex(256, (g, s) => {
      // Ark's Golem sandstone dais with engraved Filgaia Arm concentric rune ring & brass corner inlays
      g.fillStyle = '#995035'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(3261);
      for (let i = 0; i < 16; i++) {
        wcWash(g, rnd() * s, rnd() * s, 36 + rnd() * 34, 28 + rnd() * 28, i % 2 === 0 ? '#b46542' : '#7e3f28', 0.44, '#4e2417', s);
      }
      // Concentric engraved Filgaia stone-and-ether ring
      g.strokeStyle = '#381d15'; g.lineWidth = 6;
      g.beginPath(); g.arc(128, 128, 92, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#4ecbc4'; g.lineWidth = 2.6;
      g.beginPath(); g.arc(128, 128, 86, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#c4913f'; g.lineWidth = 3;
      g.beginPath(); g.arc(128, 128, 62, 0, Math.PI * 2); g.stroke();
      // 8 cardinal rune notches & corner brass plates
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const x0 = 128 + Math.cos(a) * 68, y0 = 128 + Math.sin(a) * 68;
        const x1 = 128 + Math.cos(a) * 84, y1 = 128 + Math.sin(a) * 84;
        g.strokeStyle = k % 2 === 0 ? '#67e8f9' : '#e0b254';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      }
      [[18, 18], [226, 18], [18, 226], [226, 226]].forEach(([rx, ry]) => {
        g.fillStyle = '#a87933'; g.fillRect(rx - 8, ry - 8, 28, 28);
        g.strokeStyle = '#361e12'; g.lineWidth = 2; g.strokeRect(rx - 8, ry - 8, 28, 28);
      });
      wcPaperGrain(g, s, 3271, 0.055);
    }, false);

    const campSignTex = makePaintedTex(128, (g, s) => {
      // Frontier wooden wayfinding plank with ochre border & carved directional trim
      g.fillStyle = '#6f4428'; g.fillRect(0, 0, s, s);
      const rnd = wcRng(3283);
      for (let i = 0; i < 8; i++) {
        wcWash(g, rnd() * s, 18 + i * 14, 48, 8, i % 2 === 0 ? '#875736' : '#59341d', 0.4, '#361d10', s);
        wcInkLine(g, 4, 14 + i * 15, s - 4, 14 + i * 15, '#3b2112', 1.4, 0.35, 3290 + i, s);
      }
      g.strokeStyle = '#d4a349'; g.lineWidth = 4; g.strokeRect(6, 6, s - 12, s - 12);
      g.strokeStyle = '#24140b'; g.lineWidth = 2; g.strokeRect(10, 10, s - 20, s - 20);
      // Center frontier diamond badge + horizontal painted guide bands
      g.fillStyle = '#183758'; g.fillRect(22, 42, s - 44, 44);
      g.strokeStyle = '#facc15'; g.lineWidth = 2; g.strokeRect(22, 42, s - 44, 44);
      g.fillStyle = '#facc15';
      g.beginPath(); g.moveTo(64, 48); g.lineTo(78, 64); g.lineTo(64, 80); g.lineTo(50, 64); g.closePath(); g.fill();
      g.fillStyle = '#22d3ee';
      g.beginPath(); g.moveTo(64, 54); g.lineTo(72, 64); g.lineTo(64, 74); g.lineTo(56, 64); g.closePath(); g.fill();
      wcPaperGrain(g, s, 3299, 0.05);
    }, false);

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
    [
      'lambari', 'trout', 'tilapia', 'bass', 'carp', 'catfish', 'sand_trout',
      'dorado', 'rune_eel', 'pirarucu', 'ether_manta',
      'bronze_nautilus', 'abyss_lantern', 'leviathan', 'stone_guardian',
      'riscafio', 'cascudo_campanario', 'lucio_vidralume', 'raia_veu_cinzento',
      'coroa_de_ambar', 'soberano_sino_afogado',
      'prisma_caverna', 'automato_escamado',
      'rebitado_usina', 'lascazul', 'carapaca_valvula', 'leviata_fenda'
    ].forEach(id => { fishAssets[id] = makeFishSpeciesAssets(id); });

    const heroCharge1 = makeHeroSprite('CHARGE1');
    const heroPull0 = makeHeroSprite('PULL0');
    const heroReel0 = makeHeroSprite('REEL0');
    const heroReel1 = makeHeroSprite('REEL1');
    const heroReel2 = makeHeroSprite('REEL2');
    const heroReactMiss = makeHeroSprite('REACT_MISS');
    const heroShowcaseSmall = makeHeroSprite('SHOWCASE_SMALL');
    const heroShowcaseMedium = makeHeroSprite('SHOWCASE_MEDIUM');
    const heroShowcaseGiant = makeHeroSprite('SHOWCASE_GIANT');
    const reliefCharge1 = makeHeroReliefSprite('CHARGE1');
    const reliefPull0 = makeHeroReliefSprite('PULL0');
    const reliefReel0 = makeHeroReliefSprite('REEL0');
    const reliefShowcaseSmall = makeHeroReliefSprite('SHOWCASE_SMALL');
    const heroRelief = {
      IDLE0: makeHeroReliefSprite('IDLE0'),
      IDLE1: makeHeroReliefSprite('IDLE1'),
      IDLE2: makeHeroReliefSprite('IDLE2'),
      WALK0: makeHeroReliefSprite('WALK0'),
      WALK1: makeHeroReliefSprite('WALK1'),
      WALK2: makeHeroReliefSprite('WALK2'),
      WALK3: makeHeroReliefSprite('WALK3'),
      FRONT_IDLE0: makeHeroFrontSprite('FRONT_IDLE0', true),
      FRONT_IDLE1: makeHeroFrontSprite('FRONT_IDLE1', true),
      FRONT_IDLE2: makeHeroFrontSprite('FRONT_IDLE2', true),
      FRONT_WALK0: makeHeroFrontSprite('FRONT_WALK0', true),
      FRONT_WALK1: makeHeroFrontSprite('FRONT_WALK1', true),
      FRONT_WALK2: makeHeroFrontSprite('FRONT_WALK2', true),
      FRONT_WALK3: makeHeroFrontSprite('FRONT_WALK3', true),
      BACK_IDLE0: makeHeroBackSprite('BACK_IDLE0', true),
      BACK_IDLE1: makeHeroBackSprite('BACK_IDLE1', true),
      BACK_WALK0: makeHeroBackSprite('BACK_WALK0', true),
      BACK_WALK1: makeHeroBackSprite('BACK_WALK1', true),
      BACK_WALK2: makeHeroBackSprite('BACK_WALK2', true),
      BACK_WALK3: makeHeroBackSprite('BACK_WALK3', true),
      AIM: makeHeroReliefSprite('AIM'),
      ALERT_STANCE: makeHeroReliefSprite('ALERT_STANCE'),
      CHARGE0: makeHeroReliefSprite('CHARGE0'),
      CHARGE1: reliefCharge1,
      CHARGE_MAX: makeHeroReliefSprite('CHARGE_MAX'),
      CHARGE: reliefCharge1,
      CAST_SWING: makeHeroReliefSprite('CAST_SWING'),
      CAST_FOLLOW: makeHeroReliefSprite('CAST_FOLLOW'),
      STRIKE: makeHeroReliefSprite('STRIKE'),
      TWITCH_L: makeHeroReliefSprite('TWITCH_L'),
      TWITCH_R: makeHeroReliefSprite('TWITCH_R'),
      TECH_UP: makeHeroReliefSprite('TECH_UP'),
      TECH_DOWN: makeHeroReliefSprite('TECH_DOWN'),
      REEL: reliefReel0,
      REEL0: reliefReel0,
      REEL1: makeHeroReliefSprite('REEL1'),
      REEL2: makeHeroReliefSprite('REEL2'),
      PULL0: reliefPull0,
      PULL1: makeHeroReliefSprite('PULL1'),
      PULL: reliefPull0,
      FIGHT_LEAN_L: makeHeroReliefSprite('FIGHT_LEAN_L'),
      FIGHT_LEAN_R: makeHeroReliefSprite('FIGHT_LEAN_R'),
      FIGHT_BRACE: makeHeroReliefSprite('FIGHT_BRACE'),
      FIGHT_JUMP_CRIT: makeHeroReliefSprite('FIGHT_JUMP_CRIT'),
      REACT_MISS: makeHeroReliefSprite('REACT_MISS'),
      SHOWCASE: reliefShowcaseSmall,
      SHOWCASE_SMALL: reliefShowcaseSmall,
      SHOWCASE_MEDIUM: makeHeroReliefSprite('SHOWCASE_MEDIUM'),
      SHOWCASE_GIANT: makeHeroReliefSprite('SHOWCASE_GIANT')
    };
    const backRodBack = {
      bamboo: makeBackRodOverlay('bamboo', 'BACK'),
      filgaia: makeBackRodOverlay('filgaia', 'BACK'),
      steam: makeBackRodOverlay('steam', 'BACK'),
      rune: makeBackRodOverlay('rune', 'BACK')
    };
    const backRodSide = {
      bamboo: makeBackRodOverlay('bamboo', 'SIDE'),
      filgaia: makeBackRodOverlay('filgaia', 'SIDE'),
      steam: makeBackRodOverlay('steam', 'SIDE'),
      rune: makeBackRodOverlay('rune', 'SIDE')
    };
    const scarfTail0 = makeScarfTailTex(0);
    const scarfTail1 = makeScarfTailTex(1);
    const scarfTail2 = makeScarfTailTex(2);
    function makeCartographerSprite(frame) {
      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const bob = frame === 1 ? 1 : 0;
        const lanSw = frame === 1 ? 1 : 0;
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };
        const pxHi = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

        // Crisp dark PS1 outline silhouette
        px(20, 50, 9, 12, '#140b0e');
        px(32, 50, 9, 12, '#140b0e');
        px(20, 22 + bob, 22, 29, '#140b0e');
        px(36, 18 + bob, 8, 17, '#140b0e'); // Map tube cylinder
        px(10, 26 + bob + lanSw, 12, 13, '#140b0e'); // Extended arm + lantern
        px(21, 9 + bob, 16, 13, '#140b0e'); // Head
        px(14, 7 + bob, 30, 5, '#140b0e'); // Wide explorer brim
        px(20, 2 + bob, 18, 7, '#140b0e'); // Hat crown

        // Frontier leather boots
        px(21, 51, 7, 10, '#4a2511'); px(22, 51, 3, 8, '#6b361a'); px(21, 59, 7, 2, '#241208');
        px(33, 51, 7, 10, '#3f1e0d'); px(34, 51, 3, 8, '#5c2d15'); px(33, 59, 7, 2, '#241208');

        // Dark indigo trousers
        px(22, 40, 6, 11, '#1e293b'); px(32, 40, 6, 11, '#172030');

        // Rolled parchment map scroll slung on shoulder/back
        px(37, 19 + bob, 6, 15, '#7c2d12');
        px(38, 19 + bob, 4, 15, '#d6b47c');
        pxHi(76, (19 + bob) * 2, 3, 28, '#fef3c7');
        px(36, 22 + bob, 8, 2, '#b45309');
        px(36, 30 + bob, 8, 2, '#b45309');

        // Traveler ochre/olive cloak & frontier vest
        px(21, 23 + bob, 18, 19, '#6b5324');
        px(23, 23 + bob, 8, 18, '#8a6c2f');
        pxHi(48, (24 + bob) * 2, 4, 34, '#b38b40');
        px(25, 23 + bob, 6, 12, '#365314');
        px(22, 36 + bob, 16, 3, '#451a03'); // Utility belt
        px(26, 36 + bob, 4, 3, '#facc15');  // Brass buckle

        // Left arm extending forward with brass handle/hook holding glowing amber explorer lantern
        px(14, 27 + bob, 8, 4, '#6b5324');
        px(13, 28 + bob, 3, 3, '#f2c99e');
        // Crisp dark outline + brass handle/bail connecting hand (x=13..16, y=28..31) to lantern cap (y=30+bob+lanSw)
        px(13, 29 + bob, 4, 2 + lanSw, '#140b0e');
        pxHi(28, (29 + bob) * 2, 4, 2 + lanSw * 2, '#facc15'); // Top brass grip loop inside hand
        pxHi(26, (30 + bob) * 2, 2, 2 + lanSw * 2, '#b45309'); // Left bail wire
        pxHi(32, (30 + bob) * 2, 2, 2 + lanSw * 2, '#b45309'); // Right bail wire
        pxHi(29, (29 + bob + lanSw) * 2, 2, 4, '#fde047');     // Central brass hook pin to cap
        // Brass cap, side cage bars, base plate, and centered luminous core at (15, 34+bob+lanSw)
        px(11, 30 + bob + lanSw, 8, 1, '#b45309');
        px(12, 30 + bob + lanSw, 6, 1, '#f59e0b');
        px(11, 31 + bob + lanSw, 8, 6, '#78350f');
        px(12, 31 + bob + lanSw, 6, 6, '#f59e0b');
        px(13, 32 + bob + lanSw, 4, 4, '#fef08a');
        px(11, 37 + bob + lanSw, 8, 1, '#92400e');
        pxHi(28, (33 + bob + lanSw) * 2, 4, 4, '#ffffff');     // Exact center: (30, (34+bob+lanSw)*2) -> logical (15, 34+bob+lanSw)

        // Head, bearded explorer face & brass goggles
        px(23, 12 + bob, 12, 10, '#e8be94');
        px(23, 18 + bob, 10, 4, '#78350f'); // Short trim beard/stubble
        px(25, 14 + bob, 2, 2, '#0f172a');
        px(29, 14 + bob, 2, 2, '#0f172a');
        // Indigo scarf
        px(22, 21 + bob, 14, 3, '#1d4ed8');
        px(24, 21 + bob, 10, 1, '#60a5fa');

        // Wide-brimmed Wild ARMs explorer hat + brass goggles on forehead
        px(15, 8 + bob, 28, 3, '#1e293b');
        px(17, 9 + bob, 24, 1, '#475569');
        px(21, 3 + bob, 16, 6, '#1e3a5f');
        px(22, 4 + bob, 10, 4, '#2d5282');
        px(21, 7 + bob, 16, 2, '#b45309'); // Hat band
        px(23, 6 + bob, 5, 3, '#fbbf24');  // Left goggle rim
        px(29, 6 + bob, 5, 3, '#fbbf24');  // Right goggle rim
        px(24, 7 + bob, 3, 1, '#38bdf8');  // Cyan lens glint
        px(30, 7 + bob, 3, 1, '#38bdf8');
      }, false);
    }

    function makeBaitVendorSprite(frame) {
      return makePaintedSprite(128, 128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const bob = frame === 1 ? 1 : 0;
        const jarSw = frame === 1 ? -1 : 0;
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2)); };

        // PS1 dark outline silhouette
        px(21, 50, 8, 12, '#140b0e');
        px(32, 50, 8, 12, '#140b0e');
        px(20, 22 + bob, 22, 29, '#140b0e');
        px(11, 25 + bob + jarSw, 10, 11, '#140b0e'); // Bait basket / jar hand
        px(41, 26 + bob, 7, 13, '#140b0e');
        px(21, 10 + bob, 16, 12, '#140b0e'); // Head
        px(14, 7 + bob, 30, 5, '#140b0e');   // Wide straw frontier hat brim
        px(20, 3 + bob, 18, 6, '#140b0e');   // Hat crown

        // Boots & frontier skirt/trousers
        px(22, 51, 6, 10, '#5c2d15'); px(33, 51, 6, 10, '#4a2511');
        px(22, 41, 17, 10, '#1e3a5f'); px(24, 41, 7, 10, '#2b4f7e');

        // Terracotta frontier tunic & leather tackle apron with brass clips
        px(21, 23 + bob, 19, 19, '#9a3412');
        px(23, 24 + bob, 8, 16, '#c2410c');
        px(24, 29 + bob, 14, 14, '#78350f'); // Tackle apron
        px(25, 30 + bob, 12, 11, '#92400e');
        px(26, 33 + bob, 4, 4, '#b45309');   // Apron pockets
        px(32, 33 + bob, 4, 4, '#b45309');
        px(25, 29 + bob, 2, 2, '#fbbf24');   // Brass clips
        px(35, 29 + bob, 2, 2, '#fbbf24');
        // Turquoise neck scarf
        px(23, 21 + bob, 14, 3, '#0e7490');
        px(25, 21 + bob, 10, 1, '#22d3ee');

        // Left arm holding glowing ether-bait jar
        px(15, 26 + bob, 7, 4, '#c2410c');
        px(13, 27 + bob + jarSw, 3, 3, '#f2c99e');
        px(12, 29 + bob + jarSw, 6, 6, '#155e75');
        px(13, 30 + bob + jarSw, 4, 4, '#67e8f9');
        px(12, 28 + bob + jarSw, 6, 2, '#d97706'); // Brass lid

        // Face, warm auburn hair & bright eyes
        px(23, 12 + bob, 12, 10, '#f0c8a0');
        px(21, 13 + bob, 3, 9, '#7c2d12');
        px(34, 13 + bob, 3, 9, '#7c2d12');
        px(25, 15 + bob, 2, 2, '#0f172a');
        px(30, 15 + bob, 2, 2, '#0f172a');

        // Sun-bleached ochre western straw hat + turquoise feather accent
        px(15, 8 + bob, 28, 3, '#b45309');
        px(17, 9 + bob, 24, 1, '#eab308');
        px(21, 4 + bob, 16, 5, '#ca8a04');
        px(22, 4 + bob, 10, 3, '#facc15');
        px(21, 7 + bob, 16, 2, '#9a3412');
        px(34, 4 + bob, 5, 3, '#22d3ee'); // Turquoise feather
      }, false);
    }

    const clueIcon = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#0f172a'; g.fillRect(2, 3, 28, 20); g.fillRect(12, 23, 8, 5);
      g.fillStyle = '#fbbf24'; g.fillRect(3, 4, 26, 2); g.fillRect(3, 20, 26, 2);
      g.fillStyle = '#1e293b'; g.fillRect(4, 6, 24, 14);
      // Rolled parchment & cyan seal inside
      g.fillStyle = '#fef3c7'; g.fillRect(8, 8, 16, 10);
      g.fillStyle = '#d97706'; g.fillRect(7, 8, 3, 10); g.fillRect(22, 8, 3, 10);
      g.fillStyle = '#22d3ee'; g.fillRect(13, 11, 6, 4);
      g.fillStyle = '#0891b2'; g.fillRect(14, 12, 4, 2);
    }, false);

    const bellIcon = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#0f172a'; g.fillRect(2, 3, 28, 20); g.fillRect(12, 23, 8, 5);
      g.fillStyle = '#22f7e0'; g.fillRect(3, 4, 26, 2); g.fillRect(3, 20, 26, 2);
      g.fillStyle = '#1e293b'; g.fillRect(4, 6, 24, 14);
      // Bronze bell silhouette & cyan resonance pulse
      g.fillStyle = '#d97706'; g.fillRect(13, 7, 6, 3); g.fillRect(11, 10, 10, 6); g.fillRect(9, 15, 14, 3);
      g.fillStyle = '#fde047'; g.fillRect(13, 10, 4, 5); g.fillRect(15, 18, 2, 2);
      g.fillStyle = '#22f7e0'; g.fillRect(7, 11, 2, 4); g.fillRect(23, 11, 2, 4);
    }, false);

    const questBangIcon = makeTex(32, (g, s) => {
      g.clearRect(0, 0, s, s);
      // Warm glowing golden diamond-badge with bold RPG "!"
      g.fillStyle = '#0f172a'; g.fillRect(7, 2, 18, 22); g.fillRect(12, 24, 8, 6);
      g.fillStyle = '#f59e0b'; g.fillRect(8, 3, 16, 20); g.fillRect(13, 24, 6, 4);
      g.fillStyle = '#1e1b4b'; g.fillRect(10, 5, 12, 16);
      // Crisp bright yellow "!" stem and dot
      g.fillStyle = '#fef08a'; g.fillRect(14, 6, 4, 9);
      g.fillStyle = '#fde047'; g.fillRect(14, 17, 4, 3);
      g.fillStyle = '#ffffff'; g.fillRect(15, 7, 2, 4);
    }, false);

    // --- Bloco 3.1: Fauna de Fronteira & Golem Antigo Voador ---
    function makeWolfSprite(frame) {
      return makePaintedSprite(64, 64, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const out = '#1b1410';
        const coatDark = '#5c4c3c';
        const coatMid = '#8a7358';
        const coatLight = '#b59c78';
        const belly = '#dfd3be';
        const noseCol = '#201814';
        const eyeCol = '#f59e0b';
        const eyeHot = '#fef08a';
        const bob = frame === 1 ? -2 : 0;

        const px = (x, y, rw, rh, c) => { g.fillStyle = c; g.fillRect(x, y + bob, rw, rh); };
        const box = (x, y, rw, rh, fill) => {
          px(x - 1, y - 1, rw + 2, rh + 2, out);
          px(x, y, rw, rh, fill);
        };

        // Fluffy tail (behind body)
        if (frame === 0) {
          box(7, 29, 9, 6, coatDark);
          box(11, 27, 8, 6, coatMid);
          px(8, 30, 5, 3, belly);
          px(12, 28, 5, 2, coatLight);
        } else {
          box(6, 33, 10, 6, coatDark);
          box(11, 30, 8, 6, coatMid);
          px(7, 35, 5, 2, belly);
          px(12, 31, 5, 2, coatLight);
        }

        // Far-side legs (darker)
        if (frame === 0) {
          // Back far leg tucked forward
          box(20, 42, 4, 11, coatDark);
          box(23, 50, 5, 4, coatDark);
          // Front far leg stepping back
          box(36, 42, 4, 11, coatDark);
          box(38, 50, 5, 4, coatDark);
        } else {
          // Back far leg stretched back
          box(13, 41, 5, 9, coatDark);
          box(10, 48, 5, 4, coatDark);
          // Front far leg reaching forward
          box(43, 40, 5, 9, coatDark);
          box(46, 46, 6, 4, coatDark);
        }

        // Main torso (ochre-grey wolf facing +X)
        box(16, 28, 22, 13, coatMid);
        box(32, 26, 13, 15, coatMid);
        // Back ridge & shading
        px(16, 28, 24, 3, coatDark);
        px(20, 29, 18, 2, coatLight);
        px(32, 26, 11, 3, coatLight);
        // Lighter chest & belly ruff
        px(35, 33, 10, 8, belly);
        px(22, 38, 16, 3, belly);
        px(18, 36, 10, 3, coatLight);
        // Shoulder mane texture
        px(31, 30, 4, 5, coatLight);
        px(34, 31, 3, 4, coatDark);
        px(24, 33, 5, 2, coatDark);

        // Near-side legs
        if (frame === 0) {
          // Back near leg pushed back
          box(15, 39, 6, 9, coatMid);
          box(12, 46, 4, 9, coatMid);
          box(12, 53, 6, 4, coatLight);
          px(12, 55, 6, 2, coatDark);
          // Front near leg extended forward
          box(40, 38, 5, 10, coatMid);
          box(43, 45, 5, 9, coatMid);
          box(45, 52, 6, 4, coatLight);
          px(45, 54, 6, 2, coatDark);
        } else {
          // Back near leg swinging forward
          box(20, 40, 6, 8, coatMid);
          box(23, 46, 4, 8, coatMid);
          box(24, 52, 6, 4, coatLight);
          px(24, 54, 6, 2, coatDark);
          // Front near leg pushing back
          box(36, 39, 5, 9, coatMid);
          box(34, 46, 5, 8, coatMid);
          box(33, 52, 6, 4, coatLight);
          px(33, 54, 6, 2, coatDark);
        }

        // Neck & head (+X profile)
        box(39, 20, 10, 12, coatMid);
        px(41, 25, 8, 6, belly);
        box(44, 17, 11, 10, coatMid);
        // Pointed ears
        box(43, 10, 4, 8, coatDark);
        px(44, 12, 2, 5, coatLight);
        box(48, 11, 4, 7, coatMid);
        px(49, 13, 2, 4, belly);
        // Snout & muzzle
        box(52, 20, 8, 5, coatLight);
        px(52, 23, 7, 2, belly);
        px(58, 20, 3, 3, noseCol);
        // Dark forehead & jaw contour
        px(44, 17, 10, 2, coatDark);
        px(48, 25, 6, 1, out);
        // Amber glowing wolf eye
        px(50, 20, 3, 2, eyeCol);
        px(51, 20, 1, 1, eyeHot);
        // Collar / cheek fur tufts
        px(43, 24, 3, 3, belly);
        px(45, 22, 3, 2, coatLight);
      }, false);
    }

    function makeRabbitSprite(frame) {
      return makePaintedSprite(48, 48, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const out = '#241a12';
        const sandDark = '#9d815d';
        const sandMid = '#cbb088';
        const sandLight = '#e8d7b9';
        const earInner = '#d9a79c';
        const tailWhite = '#f8f5ee';
        const eyeCol = '#2a1a12';
        const lift = frame === 1 ? -6 : 0;

        const px = (x, y, rw, rh, c) => { g.fillStyle = c; g.fillRect(x, y + lift, rw, rh); };
        const box = (x, y, rw, rh, fill) => {
          px(x - 1, y - 1, rw + 2, rh + 2, out);
          px(x, y, rw, rh, fill);
        };

        // White cotton tail
        box(9, 27 + (frame === 1 ? 2 : 0), 6, 6, tailWhite);
        px(10, 28 + (frame === 1 ? 2 : 0), 3, 3, '#ffffff');

        // Hind leg (extended in jump frame)
        if (frame === 0) {
          box(14, 32, 10, 7, sandDark);
          box(18, 36, 9, 4, sandLight);
        } else {
          box(10, 31, 9, 6, sandDark);
          box(5, 36, 10, 4, sandLight);
        }

        // Body
        box(14, 24, 15, 11, sandMid);
        px(15, 24, 13, 3, sandLight);
        px(17, 32, 11, 3, tailWhite);
        px(15, 29, 4, 2, sandDark);

        // Front paws
        if (frame === 0) {
          box(25, 33, 5, 7, sandMid);
          px(26, 38, 5, 2, sandLight);
        } else {
          box(27, 30, 7, 5, sandMid);
          px(32, 32, 4, 3, sandLight);
        }

        // Head (+X profile)
        box(25, 17, 10, 9, sandMid);
        px(27, 17, 7, 3, sandLight);
        px(32, 22, 4, 3, tailWhite);
        // Nose
        px(34, 21, 2, 2, '#9f6b60');
        // Dark eye with specular dot
        px(30, 19, 2, 2, eyeCol);
        px(30, 19, 1, 1, '#fef9c3');

        // Long desert hare ears
        if (frame === 0) {
          box(23, 5, 4, 13, sandDark);
          px(24, 7, 2, 9, earInner);
          box(27, 6, 4, 12, sandMid);
          px(28, 8, 2, 8, earInner);
        } else {
          // Slightly swept back while leaping
          box(19, 7, 4, 12, sandDark);
          px(20, 9, 2, 8, earInner);
          box(24, 6, 4, 12, sandMid);
          px(25, 8, 2, 8, earInner);
        }
      }, false);
    }

    function makeHawkSprite(frame) {
      return makePaintedSprite(64, 48, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const out = '#120d0a';
        const dark = '#2b2019';
        const mid = '#4a3525';
        const tipGold = '#b07b38';
        const tipBright = '#e0ad58';
        const beak = '#f59e0b';

        const px = (x, y, rw, rh, c) => { g.fillStyle = c; g.fillRect(x, y, rw, rh); };
        const box = (x, y, rw, rh, fill) => {
          px(x - 1, y - 1, rw + 2, rh + 2, out);
          px(x, y, rw, rh, fill);
        };

        // Fan tail
        box(27, 30, 10, 7, dark);
        px(28, 35, 8, 2, tipGold);
        px(26, 36, 3, 2, out);
        px(35, 36, 3, 2, out);

        // Torso & head
        box(27, 19, 10, 12, dark);
        px(29, 21, 6, 7, mid);
        box(29, 14, 6, 6, dark);
        px(31, 12, 2, 2, beak); // hooked beak silhouette

        if (frame === 0) {
          // Glide: wide soaring wings raised gently
          // Left wing
          box(15, 16, 13, 8, dark);
          box(7, 13, 10, 7, mid);
          box(2, 11, 7, 5, tipGold);
          px(2, 12, 4, 2, tipBright);
          px(1, 10, 3, 2, out);
          px(12, 20, 14, 2, mid);
          // Right wing
          box(36, 16, 13, 8, dark);
          box(47, 13, 10, 7, mid);
          box(55, 11, 7, 5, tipGold);
          px(58, 12, 4, 2, tipBright);
          px(60, 10, 3, 2, out);
          px(38, 20, 14, 2, mid);
        } else {
          // Soft down-flap
          // Left wing
          box(15, 20, 13, 8, dark);
          box(7, 23, 10, 7, mid);
          box(3, 27, 7, 5, tipGold);
          px(4, 29, 4, 2, tipBright);
          px(12, 22, 14, 2, mid);
          // Right wing
          box(36, 20, 13, 8, dark);
          box(47, 23, 10, 7, mid);
          box(54, 27, 7, 5, tipGold);
          px(56, 29, 4, 2, tipBright);
          px(38, 22, 14, 2, mid);
        }
      }, false);
    }

    function makeFlyingGolemSprite() {
      return makePaintedSprite(128, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const out = '#121820';
        const stoneDark = '#3f4954';
        const stoneMid = '#63707d';
        const stoneLight = '#8b99a8';
        const brassDark = '#785020';
        const brassMid = '#b57f34';
        const brassLight = '#e8ba61';
        const runeDeep = '#0891b2';
        const runeGlow = '#22f7e0';
        const runeCore = '#ecfeff';

        const px = (x, y, rw, rh, c) => { g.fillStyle = c; g.fillRect(x, y, rw, rh); };
        const box = (x, y, rw, rh, fill) => {
          px(x - 1, y - 1, rw + 2, rh + 2, out);
          px(x, y, rw, rh, fill);
        };
        const poly = (pts, fill, stroke = out) => {
          g.beginPath();
          pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
          g.closePath();
          g.fillStyle = fill;
          g.fill();
          if (stroke) {
            g.lineWidth = 2;
            g.strokeStyle = stroke;
            g.stroke();
          }
        };

        // --- Geometric Relic Wings (symmetric, Wild Arms 2 ancient tech vibe) ---
        [-1, 1].forEach(dir => {
          const cx = 64;
          // Outer upper wing blade (stone)
          poly([
            [cx + dir * 16, 36],
            [cx + dir * 48, 16],
            [cx + dir * 61, 22],
            [cx + dir * 56, 46],
            [cx + dir * 24, 54]
          ], stoneMid);
          // Secondary lower geometric vane
          poly([
            [cx + dir * 20, 52],
            [cx + dir * 52, 48],
            [cx + dir * 44, 68],
            [cx + dir * 18, 62]
          ], stoneDark);
          // Inner brass frame struts
          poly([
            [cx + dir * 18, 40],
            [cx + dir * 46, 21],
            [cx + dir * 50, 27],
            [cx + dir * 24, 48]
          ], brassMid);
          // Glowing cyan relic wing channels
          poly([
            [cx + dir * 28, 40],
            [cx + dir * 51, 28],
            [cx + dir * 49, 34],
            [cx + dir * 30, 44]
          ], runeGlow, runeDeep);
          poly([
            [cx + dir * 26, 54],
            [cx + dir * 44, 53],
            [cx + dir * 41, 59],
            [cx + dir * 24, 58]
          ], runeGlow, runeDeep);
          // Brass tip rivets
          px(dir < 0 ? cx - 57 : cx + 52, 23, 5, 4, brassLight);
          px(dir < 0 ? cx - 44 : cx + 39, 62, 5, 4, brassLight);
        });

        // --- Broad Colossus Shoulders (stone & bronze pauldrons) ---
        box(34, 34, 60, 26, stoneMid);
        px(36, 34, 56, 5, stoneLight);
        px(36, 55, 56, 5, stoneDark);

        [-1, 1].forEach(dir => {
          const sx = dir < 0 ? 22 : 84;
          box(sx, 31, 22, 24, stoneMid);
          box(sx + 2, 33, 18, 6, brassMid);
          px(sx + 3, 34, 16, 2, brassLight);
          px(sx + 4, 45, 14, 3, stoneDark);
          // Shoulder rune slit
          px(sx + 7, 42, 8, 2, runeGlow);
          // Floating forearm gauntlets
          const ax = dir < 0 ? 24 : 88;
          box(ax, 59, 16, 24, stoneDark);
          box(ax + 1, 63, 14, 6, brassMid);
          px(ax + 2, 64, 12, 2, brassLight);
          box(ax + 2, 76, 12, 9, stoneLight);
          px(ax + 5, 71, 6, 3, runeGlow);
        });

        // --- Tapered Ancient Stone Torso & Waist ---
        poly([
          [42, 58], [86, 58], [76, 86], [52, 86]
        ], stoneMid);
        poly([
          [49, 60], [79, 60], [71, 83], [57, 83]
        ], stoneDark);
        // Brass ribplates
        box(48, 64, 32, 5, brassMid);
        px(50, 65, 28, 2, brassLight);
        box(52, 74, 24, 4, brassDark);

        // --- Floating Lower Monolith / Greaves ---
        poly([
          [53, 88], [75, 88], [69, 114], [59, 114]
        ], stoneDark);
        poly([
          [57, 90], [71, 90], [67, 108], [61, 108]
        ], brassMid);
        px(62, 94, 4, 10, runeGlow);
        px(63, 96, 2, 6, runeCore);
        // Levitation halo ring at base
        px(48, 116, 32, 3, runeDeep);
        px(53, 117, 22, 2, runeGlow);
        px(59, 117, 10, 1, runeCore);

        // --- Central Glowing Runic Core ---
        box(54, 42, 20, 20, brassDark);
        box(56, 44, 16, 16, brassMid);
        px(57, 45, 14, 2, brassLight);
        box(58, 46, 12, 12, runeDeep);
        px(60, 48, 8, 8, runeGlow);
        px(62, 50, 4, 4, runeCore);

        // --- Head / Crown Crest ---
        box(54, 20, 20, 17, stoneMid);
        px(55, 20, 18, 4, stoneLight);
        // Brass horned relic crown
        poly([[53, 21], [47, 11], [57, 17]], brassMid);
        poly([[75, 21], [81, 11], [71, 17]], brassMid);
        box(60, 13, 8, 8, brassLight);
        px(62, 15, 4, 4, runeGlow);
        // Glowing visor eyes
        px(56, 28, 16, 4, out);
        px(57, 29, 5, 2, runeGlow);
        px(66, 29, 5, 2, runeGlow);
        px(58, 29, 2, 1, runeCore);
        px(67, 29, 2, 1, runeCore);
        // Vertical chin rune
        px(63, 33, 2, 3, runeDeep);
      }, false);
    }

    function makeOctopusBodySprite(isTired = false) {
      return makePaintedSprite(192, 192, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const outline = '#160824';
        const darkPurple = '#38125c';
        const midPurple = '#6d28a8';
        const lightPurple = '#9d4edd';
        const hiPurple = '#c084fc';
        const specPurple = '#f3e8ff';
        const bellyPurple = '#b794f4';
        const brassDark = '#5c3415';
        const brassMid = '#c98f3a';
        const brassLight = '#f2cf7e';
        const runeDeep = '#0e7490';
        const runeGlow = '#22f7e0';
        const runeCore = '#ecfeff';

        const drawCircle = (cx, cy, r, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.fill();
        };

        const drawEllipse = (cx, cy, rx, ry, rot, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
          g.fill();
        };

        const drawPoly = (pts, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
          g.closePath();
          g.fill();
        };

        // --- Subtle aura glow behind crown / rune plates ---
        if (!isTired) {
          drawEllipse(96, 46, 46, 26, 0, 'rgba(34, 247, 224, 0.14)');
        }

        // --- Stubby rear tentacle shoulders at base (silhouette anchor) ---
        drawPoly([
          [18, 174], [34, 138], [58, 130], [72, 168], [54, 184], [24, 184]
        ], outline);
        drawPoly([
          [24, 174], [38, 142], [56, 136], [66, 168], [52, 180], [28, 180]
        ], darkPurple);
        drawPoly([
          [30, 166], [42, 144], [54, 142], [52, 168]
        ], midPurple);

        drawPoly([
          [174, 174], [158, 138], [134, 130], [120, 168], [138, 184], [168, 184]
        ], outline);
        drawPoly([
          [168, 174], [154, 142], [136, 136], [126, 168], [140, 180], [164, 180]
        ], darkPurple);
        drawPoly([
          [162, 166], [150, 144], [138, 142], [140, 168]
        ], midPurple);

        // --- Main Bulbous Head Silhouette (PS1 dark outline) ---
        drawEllipse(96, 94, 62, 56, 0, outline);
        drawEllipse(54, 72, 34, 30, -0.35, outline);
        drawEllipse(138, 72, 34, 30, 0.35, outline);
        drawEllipse(96, 56, 46, 36, 0, outline);
        drawEllipse(96, 142, 54, 34, 0, outline);

        // Base dark purple fill
        drawEllipse(96, 94, 57, 51, 0, darkPurple);
        drawEllipse(54, 72, 29, 25, -0.35, darkPurple);
        drawEllipse(138, 72, 29, 25, 0.35, darkPurple);
        drawEllipse(96, 56, 41, 31, 0, darkPurple);
        drawEllipse(96, 142, 49, 29, 0, darkPurple);

        // Vibrant mid-purple body
        drawEllipse(96, 91, 51, 45, 0, midPurple);
        drawEllipse(56, 70, 24, 21, -0.32, midPurple);
        drawEllipse(136, 70, 24, 21, 0.32, midPurple);
        drawEllipse(96, 55, 36, 27, 0, midPurple);
        drawEllipse(96, 138, 43, 25, 0, midPurple);

        // Lighter dome & bulbous cheek lobes
        drawEllipse(94, 78, 42, 32, -0.05, lightPurple);
        drawEllipse(60, 64, 18, 15, -0.3, lightPurple);
        drawEllipse(132, 66, 16, 14, 0.3, lightPurple);
        drawEllipse(96, 144, 34, 16, 0, bellyPurple);

        // Specular highlights on crown of mantle
        drawEllipse(80, 56, 22, 11, -0.25, hiPurple);
        drawEllipse(74, 52, 10, 5, -0.25, specPurple);
        drawCircle(116, 56, 5, hiPurple);
        drawCircle(49, 64, 7, hiPurple);
        drawCircle(140, 67, 5, hiPurple);

        // Subtle organic spots/warts on dome (classic FF6 octopus charm)
        drawCircle(48, 86, 5, darkPurple);
        drawCircle(47, 85, 3, lightPurple);
        drawCircle(144, 88, 6, darkPurple);
        drawCircle(143, 87, 3, lightPurple);
        drawCircle(66, 48, 4, darkPurple);
        drawCircle(126, 49, 4, darkPurple);

        // --- Mantle Collar Skirt / Lower Brass Rim (Wild Arms 2) ---
        drawPoly([
          [42, 146], [150, 146], [158, 160], [140, 166], [96, 170], [52, 166], [34, 160]
        ], outline);
        drawPoly([
          [46, 149], [146, 149], [153, 159], [138, 163], [96, 166], [54, 163], [39, 159]
        ], brassDark);
        drawPoly([
          [49, 151], [143, 151], [149, 157], [136, 160], [96, 163], [56, 160], [43, 157]
        ], brassMid);
        g.fillStyle = brassLight;
        g.fillRect(56, 152, 80, 2);

        // Glowing cyan runes along brass collar
        const collarRunes = [58, 76, 96, 116, 134];
        collarRunes.forEach((rx) => {
          drawCircle(rx, 158, 4, outline);
          drawCircle(rx, 158, 3, isTired ? runeDeep : runeGlow);
          if (!isTired) drawCircle(rx, 157, 1.5, runeCore);
        });

        // --- Ornamental Brass Side Cheek Plates with Cyan Runes ---
        // Left plate
        drawPoly([[32, 96], [48, 92], [52, 126], [38, 132], [28, 116]], outline);
        drawPoly([[35, 99], [46, 96], [49, 124], [39, 128], [32, 115]], brassDark);
        drawPoly([[37, 101], [44, 99], [47, 121], [40, 125], [35, 114]], brassMid);
        g.fillStyle = brassLight;
        g.fillRect(37, 102, 4, 12);
        g.fillStyle = isTired ? runeDeep : runeGlow;
        g.fillRect(39, 106, 4, 11);
        if (!isTired) {
          g.fillStyle = runeCore;
          g.fillRect(40, 108, 2, 6);
        }

        // Right plate
        drawPoly([[160, 96], [144, 92], [140, 126], [154, 132], [164, 116]], outline);
        drawPoly([[157, 99], [146, 96], [143, 124], [153, 128], [160, 115]], brassDark);
        drawPoly([[155, 101], [148, 99], [145, 121], [152, 125], [157, 114]], brassMid);
        g.fillStyle = brassLight;
        g.fillRect(151, 102, 4, 12);
        g.fillStyle = isTired ? runeDeep : runeGlow;
        g.fillRect(149, 106, 4, 11);
        if (!isTired) {
          g.fillStyle = runeCore;
          g.fillRect(150, 108, 2, 6);
        }

        // --- Brass Crown with Runic Gem (Wild Arms 2) ---
        g.save();
        if (isTired) {
          g.translate(96, 42);
          g.rotate(-0.12);
          g.translate(-96, -42);
        }
        // Outer silhouette
        drawPoly([
          [54, 48], [46, 22], [68, 34], [96, 8], [124, 34], [146, 22], [138, 48], [120, 56], [72, 56]
        ], outline);
        // Dark brass body
        drawPoly([
          [58, 46], [51, 26], [70, 38], [96, 14], [122, 38], [141, 26], [134, 46], [118, 52], [74, 52]
        ], brassDark);
        // Mid brass sheen
        drawPoly([
          [61, 44], [55, 29], [72, 40], [96, 19], [120, 40], [137, 29], [131, 44], [117, 49], [75, 49]
        ], brassMid);
        // Gold rim highlight
        drawPoly([[74, 41], [96, 20], [118, 41], [114, 44], [96, 26], [78, 44]], brassLight);
        // Crown side rivets
        drawCircle(63, 45, 2.5, brassLight);
        drawCircle(129, 45, 2.5, brassLight);
        drawCircle(55, 28, 3, brassLight);
        drawCircle(137, 28, 3, brassLight);
        // Central forehead rune diamond
        drawPoly([[96, 25], [107, 40], [96, 55], [85, 40]], outline);
        drawPoly([[96, 29], [103, 40], [96, 51], [89, 40]], isTired ? runeDeep : runeGlow);
        drawPoly([[96, 33], [100, 40], [96, 47], [92, 40]], isTired ? '#38bdf8' : runeCore);
        g.restore();

        // --- Facial Expression ---
        if (!isTired) {
          // Mischievous / menacing glowing yellow eyes
          // Eye sockets
          drawEllipse(74, 102, 18, 16, 0.14, outline);
          drawEllipse(118, 102, 18, 16, -0.14, outline);

          // Yellow sclera
          drawEllipse(74, 103, 14, 12, 0.14, '#facc15');
          drawEllipse(118, 103, 14, 12, -0.14, '#facc15');
          drawEllipse(74, 100, 12, 8, 0.14, '#fef08a');
          drawEllipse(118, 100, 12, 8, -0.14, '#fef08a');

          // Menacing slit pupils
          drawEllipse(77, 104, 5, 9, 0.08, '#1b0726');
          drawEllipse(115, 104, 5, 9, -0.08, '#1b0726');

          // Eye glints
          drawCircle(72, 99, 3, '#ffffff');
          drawCircle(112, 99, 3, '#ffffff');

          // Heavy angled mischievous brows
          drawPoly([[50, 84], [91, 96], [89, 103], [48, 92]], outline);
          drawPoly([[52, 86], [88, 97], [87, 100], [51, 90]], darkPurple);
          drawPoly([[142, 84], [101, 96], [103, 103], [144, 92]], outline);
          drawPoly([[140, 86], [104, 97], [105, 100], [141, 90]], darkPurple);

          // Smirking wide mouth / beak with roguish grin
          drawPoly([
            [68, 126], [96, 134], [126, 122], [120, 140], [96, 146], [74, 140]
          ], outline);
          drawPoly([
            [73, 129], [96, 136], [121, 126], [117, 137], [96, 142], [77, 137]
          ], '#2b0736');
          // Cheeky fangs / teeth highlights
          drawPoly([[78, 131], [86, 133], [83, 139]], '#f8fafc');
          drawPoly([[107, 132], [116, 129], [112, 138]], '#f8fafc');
        } else {
          // Vulnerable / Tired phase: dizzy spiral eyes & panting mouth!
          drawCircle(74, 103, 18, outline);
          drawCircle(118, 103, 18, outline);
          drawCircle(74, 103, 14.5, '#fef3c7');
          drawCircle(118, 103, 14.5, '#fef3c7');

          // Crisp spiral swirls inside both eyes
          const drawSpiral = (cx, cy, phase) => {
            g.strokeStyle = '#1b0726';
            g.lineWidth = 2.8;
            g.lineCap = 'round';
            g.beginPath();
            for (let a = 0; a < Math.PI * 5.2; a += 0.25) {
              const r = (a / (Math.PI * 5.2)) * 12;
              const px = cx + Math.cos(a + phase) * r;
              const py = cy + Math.sin(a + phase) * r;
              if (a === 0) g.moveTo(px, py);
              else g.lineTo(px, py);
            }
            g.stroke();
          };
          drawSpiral(74, 103, 0.2);
          drawSpiral(118, 103, 2.4);

          // Droopy tired eyelids
          drawPoly([[54, 92], [88, 86], [88, 92], [54, 98]], darkPurple);
          drawPoly([[138, 92], [104, 86], [104, 92], [138, 98]], darkPurple);

          // Sweat drops on sides of head
          const drawDrop = (dx, dy, s) => {
            drawPoly([[dx, dy - 10 * s], [dx + 6 * s, dy + 2 * s], [dx, dy + 8 * s], [dx - 6 * s, dy + 2 * s]], outline);
            drawPoly([[dx, dy - 7 * s], [dx + 4 * s, dy + 2 * s], [dx, dy + 5 * s], [dx - 4 * s, dy + 2 * s]], '#38bdf8');
            drawCircle(dx - 1.5 * s, dy + 1 * s, 1.5 * s, '#e0f2fe');
          };
          drawDrop(44, 62, 1.0);
          drawDrop(150, 74, 0.85);

          // Open panting mouth + drooping tongue
          drawEllipse(96, 134, 18, 12, 0, outline);
          drawEllipse(96, 134, 14, 9, 0, '#2b0736');
          drawEllipse(96, 139, 9, 5, 0, '#f43f5e');
          drawEllipse(96, 138, 6, 2.5, 0, '#fda4af');
        }
      }, false);
    }

    function makeOctopusTentacleSprite() {
      return makePaintedSprite(64, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const outline = '#160824';
        const darkPurple = '#38125c';
        const midPurple = '#6d28a8';
        const lightPurple = '#9d4edd';
        const innerPurple = '#d8b4fe';
        const suckerFill = '#f5d0fe';
        const suckerRing = '#581c87';
        const tipGold = '#fbbf24';
        const tipGoldHi = '#fef08a';
        const tipCyan = '#22f7e0';
        const tipCore = '#ecfeff';

        const drawCircle = (cx, cy, r, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.fill();
        };

        // Helper to stroke curved tentacle spine
        const drawSpine = (widthBase, widthTip, color, shiftX = 0) => {
          const steps = 32;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const y = 122 - t * 102;
            const x = 32 + Math.sin(t * Math.PI * 1.45 - 0.3) * 12 + shiftX;
            const r = widthBase + (widthTip - widthBase) * Math.pow(t, 0.85);
            drawCircle(x, y, r, color);
          }
        };

        // Subtle luminous halo at tip (targetable weak-point cue)
        drawCircle(24, 21, 18, 'rgba(34, 247, 224, 0.28)');
        drawCircle(24, 21, 13, 'rgba(250, 204, 21, 0.34)');

        // Tentacle outline & main purple body
        drawSpine(20, 9.5, outline, 0);
        drawSpine(16.5, 6.8, darkPurple, 0);
        drawSpine(13.5, 5.5, midPurple, -1);
        drawSpine(9.0, 3.8, lightPurple, -3);

        // Lighter inner ridge facing suckers
        const innerSteps = 22;
        for (let i = 0; i <= innerSteps; i++) {
          const t = i / innerSteps;
          const y = 118 - t * 88;
          const x = 32 + Math.sin(t * Math.PI * 1.45 - 0.3) * 12 + 4.5 * (1 - t * 0.45);
          const r = 6.2 - t * 3.0;
          drawCircle(x, y, r, innerPurple);
        }

        // Cream/lilac suckers along inner edge
        const suckers = [0.10, 0.24, 0.38, 0.52, 0.65, 0.77];
        suckers.forEach((t) => {
          const y = 122 - t * 102;
          const sx = 32 + Math.sin(t * Math.PI * 1.45 - 0.3) * 12 + 7.5 * (1 - t * 0.38);
          const r = 5.4 - t * 2.2;
          drawCircle(sx, y, r + 1.4, outline);
          drawCircle(sx, y, r, suckerFill);
          drawCircle(sx + 0.6, y + 0.4, r * 0.52, suckerRing);
          drawCircle(sx - 0.7, y - 0.7, r * 0.24, '#ffffff');
        });

        // Brass band collar near tip (Wild Arms 2 relic ornament)
        const collarT = 0.80;
        const cy = 122 - collarT * 102;
        const cx = 32 + Math.sin(collarT * Math.PI * 1.45 - 0.3) * 12;
        g.save();
        g.translate(cx, cy);
        g.rotate(0.28);
        g.fillStyle = outline;
        g.fillRect(-10, -4, 20, 8);
        g.fillStyle = '#c98f3a';
        g.fillRect(-8, -2.5, 16, 5);
        g.fillStyle = tipGoldHi;
        g.fillRect(-6, -2, 12, 2);
        g.restore();

        // Highlighted luminous golden/cyan tip
        const tx = 32 + Math.sin(1.0 * Math.PI * 1.45 - 0.3) * 12;
        const ty = 20;
        drawCircle(tx, ty, 10.5, outline);
        drawCircle(tx, ty, 8.2, tipGold);
        drawCircle(tx, ty, 6.2, tipGoldHi);
        drawCircle(tx, ty, 4.4, tipCyan);
        drawCircle(tx - 1, ty - 1, 2.2, tipCore);
      }, false);
    }

    function makeInkBoltSprite() {
      return makeTexRect(48, 48, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const drawCircle = (cx, cy, r, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.fill();
        };

        // Soft outer violet aura
        drawCircle(24, 24, 22, 'rgba(139, 92, 246, 0.25)');
        drawCircle(24, 24, 18, 'rgba(88, 28, 135, 0.45)');

        // Ink droplets flying off perimeter
        drawCircle(9, 14, 3.2, '#1a072d');
        drawCircle(39, 12, 2.6, '#2e1065');
        drawCircle(40, 34, 3.0, '#1a072d');
        drawCircle(11, 36, 2.4, '#2e1065');

        // Crisp dark outline & core ink sphere
        drawCircle(24, 24, 15.5, '#090310');
        drawCircle(24, 24, 13.5, '#190829');
        drawCircle(23, 23, 10.5, '#2b0b47');

        // Violet inner rim & specular highlight
        drawCircle(20, 19, 6.8, '#581c87');
        drawCircle(19, 18, 4.2, '#a855f7');
        drawCircle(17.5, 16.5, 2.2, '#e9d5ff');
        drawCircle(16.5, 15.5, 1.0, '#ffffff');
        // Secondary bottom-right bounce glint
        drawCircle(31, 30, 2.0, 'rgba(192, 132, 252, 0.65)');
      }, false);
    }

    function makeTrophyKrakenSprite(withUrl = false) {
      return makeTexRect(96, 64, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const outline = '#160824';
        const brassDark = '#5c3415';
        const brassMid = '#c98f3a';
        const brassLight = '#f2cf7e';
        const goldBright = '#fde047';
        const purpleDark = '#3b0764';
        const purpleMid = '#7e22ce';
        const purpleLight = '#c084fc';
        const runeGlow = '#22f7e0';
        const runeCore = '#ecfeff';

        const drawCircle = (cx, cy, r, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.fill();
        };
        const drawEllipse = (cx, cy, rx, ry, rot, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
          g.fill();
        };
        const drawPoly = (pts, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
          g.closePath();
          g.fill();
        };

        // --- Ornate wooden/brass backing plaque ---
        drawPoly([
          [8, 8], [88, 8], [92, 14], [92, 50], [86, 56], [10, 56], [4, 50], [4, 14]
        ], outline);
        drawPoly([
          [10, 10], [86, 10], [89, 15], [89, 49], [84, 53], [12, 53], [7, 49], [7, 15]
        ], '#3b2110');
        drawPoly([
          [12, 12], [84, 12], [86, 16], [86, 47], [82, 50], [14, 50], [10, 47], [10, 16]
        ], '#1e1b4b');

        // Brass frame trim & corner rivets
        g.strokeStyle = brassMid;
        g.lineWidth = 2;
        g.strokeRect(12, 12, 72, 38);
        [[14, 14], [82, 14], [14, 48], [82, 48]].forEach(([rx, ry]) => {
          drawCircle(rx, ry, 2, brassLight);
        });

        // --- Curled golden-purple trophy tentacles flanking center ---
        const drawCurl = (dir) => {
          const steps = 16;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = 48 + dir * (12 + t * 20 + Math.sin(t * Math.PI * 1.4) * 4);
            const y = 41 - t * 14 + Math.cos(t * Math.PI * 1.6) * 6;
            const r = 6.2 - t * 2.8;
            drawCircle(x, y, r + 1.2, outline);
            drawCircle(x, y, r, t > 0.68 ? goldBright : purpleMid);
            drawCircle(x, y - 0.8, r * 0.55, t > 0.68 ? '#fef9c3' : purpleLight);
          }
          // Glowing sucker tips
          const ex = 48 + dir * 32;
          const ey = 28;
          drawCircle(ex, ey, 3.2, goldBright);
          drawCircle(ex, ey, 1.8, runeGlow);
        };
        drawCurl(-1);
        drawCurl(1);

        // --- Central gilded-purple octopus crest ---
        drawEllipse(48, 30, 15, 14, 0, outline);
        drawEllipse(48, 30, 13, 12, 0, purpleDark);
        drawEllipse(48, 29, 11, 10, 0, purpleMid);
        drawEllipse(45, 25, 6, 4.5, -0.3, purpleLight);

        // Mini brass crown atop crest
        drawPoly([[38, 21], [36, 13], [43, 17], [48, 9], [53, 17], [60, 13], [58, 21]], outline);
        drawPoly([[39, 20], [38, 15], [44, 18], [48, 11], [52, 18], [58, 15], [57, 20]], brassMid);
        drawPoly([[41, 19], [48, 13], [55, 19]], goldBright);
        drawCircle(48, 17, 2.2, runeGlow);
        drawCircle(48, 17, 1.0, runeCore);

        // Fierce golden trophy eyes
        drawEllipse(43, 31, 3.5, 2.8, 0.2, outline);
        drawEllipse(53, 31, 3.5, 2.8, -0.2, outline);
        drawEllipse(43, 31, 2.3, 1.8, 0.2, goldBright);
        drawEllipse(53, 31, 2.3, 1.8, -0.2, goldBright);

        // Brass trophy nameplate at bottom
        g.fillStyle = outline;
        g.fillRect(30, 44, 36, 8);
        g.fillStyle = brassDark;
        g.fillRect(31, 45, 34, 6);
        g.fillStyle = brassMid;
        g.fillRect(32, 46, 32, 4);
        g.fillStyle = brassLight;
        g.fillRect(34, 46, 28, 1.5);
      }, false, withUrl);
    }

    const wolf0 = makeWolfSprite(0);
    const wolf1 = makeWolfSprite(1);
    const rabbit0 = makeRabbitSprite(0);
    const rabbit1 = makeRabbitSprite(1);
    const hawk0 = makeHawkSprite(0);
    const hawk1 = makeHawkSprite(1);
    const flyingGolem = makeFlyingGolemSprite();
    const octopusBody = makeOctopusBodySprite(false);
    const octopusBodyTired = makeOctopusBodySprite(true);
    const octopusTentacle = makeOctopusTentacleSprite();
    const inkBolt = makeInkBoltSprite();
    const trophyKrakenAsset = makeTrophyKrakenSprite(true);
    const trophyKraken = trophyKrakenAsset.tex;
    const trophyKrakenUrl = trophyKrakenAsset.url;

    const rods = {
      bamboo: makeRodAssets('bamboo'),
      filgaia: makeRodAssets('filgaia'),
      steam: makeRodAssets('steam'),
      rune: makeRodAssets('rune')
    };

    const fishAtlas = makeTexRect(512, 512, (g, s) => {
      const bH = s / 8; // 64px per band (v=0..1 top-to-bottom)
      const rnd = wcRng(2401);
      // 0: Hand-painted iridescent fish scales (ivory/silver base for vertex color)
      g.fillStyle = '#e2dfd7'; g.fillRect(0, 0, s, bH);
      for (let i = 0; i < 16; i++) {
        wcWash(g, (i * 47) % s, bH * 0.5, 42, 22, i % 2 === 0 ? '#f4f1ea' : '#cac5ba', 0.32, '#8b8a92', s);
      }
      g.save();
      g.beginPath(); g.rect(0, 0, s, bH); g.clip();
      for (let row = 0; row < 5; row++) {
        const cy = 6 + row * 13;
        for (let cx = (row % 2 === 0 ? 0 : 12); cx < s + 24; cx += 24) {
          g.strokeStyle = 'rgba(54, 42, 56, 0.30)';
          g.lineWidth = 1.4;
          g.beginPath(); g.arc(cx, cy, 11, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
          g.strokeStyle = 'rgba(255, 252, 244, 0.45)';
          g.lineWidth = 1.5;
          g.beginPath(); g.arc(cx, cy - 2, 9, 0.20 * Math.PI, 0.80 * Math.PI); g.stroke();
        }
      }
      g.restore();

      // 1: Watercolor translucent fin membrane with fine sepia/ivory rays
      g.fillStyle = '#dadce3'; g.fillRect(0, bH, s, bH);
      for (let i = 0; i < 12; i++) {
        wcWash(g, (i * 53) % s, bH * 1.5, 34, 24, i % 2 === 0 ? '#eef0f6' : '#c0c4d0', 0.32, '#7d8496', s);
      }
      for (let x = 0; x < s; x += 10) {
        wcStroke(g, x, bH + 2, x + 1, bH + bH * 0.5, x, bH + bH - 2, 1.5, '#f8fafc', 0.45, s);
        wcStroke(g, x + 4, bH + 2, x + 5, bH + bH * 0.5, x + 4, bH + bH - 2, 1.2, '#4a3d52', 0.25, s);
      }

      // 2: Hand-painted brushed brass / bronze armor plates with sepia seams & rivets
      g.fillStyle = '#cdc5b4'; g.fillRect(0, bH * 2, s, bH);
      for (let x = 0; x < s; x += 64) {
        wcWash(g, x + 32, bH * 2.5, 30, 26, '#dfd6c2', 0.48, '#7a6c56');
        wcStroke(g, x + 3, bH * 2 + 6, x + 32, bH * 2 + 7, x + 61, bH * 2 + 6, 3.0, '#fbf5e4', 0.42);
        wcInkLine(g, x, bH * 2, x, bH * 3, '#3c2a1e', 2.2, 0.58, 2500 + x);
        wcInkLine(g, x, bH * 3 - 2, x + 64, bH * 3 - 2, '#3c2a1e', 2.2, 0.58, 2520 + x);
        [[x + 10, bH * 2 + 12], [x + 54, bH * 2 + 12], [x + 10, bH * 3 - 12], [x + 54, bH * 3 - 12]].forEach(([rx, ry]) => {
          wcWash(g, rx, ry, 4.5, 4.5, '#f8f0d8', 0.90, '#3c2a1e');
        });
      }

      // 3: Hand-painted forged factory iron / steel plates
      g.fillStyle = '#9ca5b0'; g.fillRect(0, bH * 3, s, bH);
      for (let x = 0; x < s; x += 48) {
        wcWash(g, x + 24, bH * 3.5, 24, 26, '#b4beca', 0.45, '#4c5562');
        wcStroke(g, x + 3, bH * 3 + 5, x + 24, bH * 3 + 6, x + 45, bH * 3 + 5, 2.2, '#e4edf7', 0.35);
        wcInkLine(g, x, bH * 3, x, bH * 4, '#242934', 2.2, 0.62, 2600 + x);
        wcInkLine(g, x, bH * 4 - 2, x + 48, bH * 4 - 2, '#242934', 2.2, 0.62, 2620 + x);
        [[x + 8, bH * 3 + 11], [x + 40, bH * 3 + 11]].forEach(([rx, ry]) => {
          wcWash(g, rx, ry, 4.0, 4.0, '#e2e8f0', 0.88, '#1e2430');
        });
      }

      // 4: Painted Filgaia sandstone / living rock strata
      g.fillStyle = '#b9ab9b'; g.fillRect(0, bH * 4, s, bH);
      for (let i = 0; i < 18; i++) {
        wcWash(g, rnd() * s, bH * 4 + 10 + rnd() * (bH - 20), 34 + rnd() * 26, 9 + rnd() * 7, i % 2 === 0 ? '#ccbeae' : '#968678', 0.38, '#5a4a3f', s);
      }
      for (let y = bH * 4 + 12; y < bH * 5; y += 16) {
        wcInkLine(g, 0, y, s, y, '#42332a', 1.7, 0.42, 2700 + y, s);
      }

      // 5: Glowing crystal / rune energy wash (pair with aEmissive = 1.0)
      g.fillStyle = '#ccf9ff'; g.fillRect(0, bH * 5, s, bH);
      g.fillStyle = '#ffffff'; g.fillRect(0, bH * 5 + 16, s, bH - 32);
      for (let x = 0; x < s; x += 32) {
        wcWash(g, x + 16, bH * 5.5, 14, 24, '#ffffff', 0.65, '#82dcff');
      }

      // 6: Hand-painted glossy fish eye & sepia-indigo iris ring
      g.fillStyle = '#e8eaef'; g.fillRect(0, bH * 6, s, bH);
      for (let x = 0; x < s; x += 64) {
        wcWash(g, x + 32, bH * 6 + 32, 25, 25, '#526074', 0.85, '#2b2434');
        wcWash(g, x + 32, bH * 6 + 32, 19, 19, '#f8fafc', 0.96, '#cbd5e1');
        wcWash(g, x + 32, bH * 6 + 32, 11, 11, '#221c2c', 0.98, '#0f172a');
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(x + 26, bH * 6 + 26, 4.5, 0, Math.PI * 2); g.fill();
      }

      // 7: Smooth cream-ivory watercolor belly skin gradient
      g.fillStyle = '#f1ede3'; g.fillRect(0, bH * 7, s, bH);
      wcWash(g, s * 0.5, bH * 7 + 16, s * 0.48, 16, '#fffdf7', 0.42, '#e2ddd2', s);
      wcWash(g, s * 0.5, bH * 8 - 10, s * 0.48, 14, '#cfc9c4', 0.25, '#9e97a2', s);
    }, false, false);

    function rebuildHeroTextures(texObj, outfit) {
      if (!texObj) return;
      activeHeroOutfit = outfit || null;
      const swap = (k, fn) => {
        const old = texObj[k];
        texObj[k] = fn();
        if (old && old !== texObj[k] && gl.isTexture(old)) {
          try { gl.deleteTexture(old); } catch (e) {}
        }
      };
      const poseMap = {
        heroIdle0: () => makeHeroSprite('IDLE0'),
        heroIdle1: () => makeHeroSprite('IDLE1'),
        heroIdle2: () => makeHeroSprite('IDLE2'),
        heroWalk0: () => makeHeroSprite('WALK0'),
        heroWalk1: () => makeHeroSprite('WALK1'),
        heroWalk2: () => makeHeroSprite('WALK2'),
        heroWalk3: () => makeHeroSprite('WALK3'),
        heroFrontIdle0: () => makeHeroFrontSprite('FRONT_IDLE0', false),
        heroFrontIdle1: () => makeHeroFrontSprite('FRONT_IDLE1', false),
        heroFrontIdle2: () => makeHeroFrontSprite('FRONT_IDLE2', false),
        heroFrontWalk0: () => makeHeroFrontSprite('FRONT_WALK0', false),
        heroFrontWalk1: () => makeHeroFrontSprite('FRONT_WALK1', false),
        heroFrontWalk2: () => makeHeroFrontSprite('FRONT_WALK2', false),
        heroFrontWalk3: () => makeHeroFrontSprite('FRONT_WALK3', false),
        heroBackIdle0: () => makeHeroBackSprite('BACK_IDLE0', false),
        heroBackIdle1: () => makeHeroBackSprite('BACK_IDLE1', false),
        heroBackWalk0: () => makeHeroBackSprite('BACK_WALK0', false),
        heroBackWalk1: () => makeHeroBackSprite('BACK_WALK1', false),
        heroBackWalk2: () => makeHeroBackSprite('BACK_WALK2', false),
        heroBackWalk3: () => makeHeroBackSprite('BACK_WALK3', false),
        heroAim: () => makeHeroSprite('AIM'),
        heroAlertStance: () => makeHeroSprite('ALERT_STANCE'),
        heroCharge0: () => makeHeroSprite('CHARGE0'),
        heroCharge1: () => makeHeroSprite('CHARGE1'),
        heroChargeMax: () => makeHeroSprite('CHARGE_MAX'),
        heroCastSwing: () => makeHeroSprite('CAST_SWING'),
        heroCastFollow: () => makeHeroSprite('CAST_FOLLOW'),
        heroStrike: () => makeHeroSprite('STRIKE'),
        heroTwitchL: () => makeHeroSprite('TWITCH_L'),
        heroTwitchR: () => makeHeroSprite('TWITCH_R'),
        heroTechUp: () => makeHeroSprite('TECH_UP'),
        heroTechDown: () => makeHeroSprite('TECH_DOWN'),
        heroReel0: () => makeHeroSprite('REEL0'),
        heroReel1: () => makeHeroSprite('REEL1'),
        heroReel2: () => makeHeroSprite('REEL2'),
        heroPull0: () => makeHeroSprite('PULL0'),
        heroPull1: () => makeHeroSprite('PULL1'),
        heroFightLeanL: () => makeHeroSprite('FIGHT_LEAN_L'),
        heroFightLeanR: () => makeHeroSprite('FIGHT_LEAN_R'),
        heroFightBrace: () => makeHeroSprite('FIGHT_BRACE'),
        heroFightJumpCrit: () => makeHeroSprite('FIGHT_JUMP_CRIT'),
        heroReactMiss: () => makeHeroSprite('REACT_MISS'),
        heroShowcaseSmall: () => makeHeroSprite('SHOWCASE_SMALL'),
        heroShowcaseMedium: () => makeHeroSprite('SHOWCASE_MEDIUM'),
        heroShowcaseGiant: () => makeHeroSprite('SHOWCASE_GIANT')
      };
      Object.keys(poseMap).forEach(k => swap(k, poseMap[k]));
      texObj.heroCharge = texObj.heroCharge1;
      texObj.heroReel = texObj.heroReel0;
      texObj.heroPull = texObj.heroPull0;
      texObj.heroShowcase = texObj.heroShowcaseSmall;
      activeHeroOutfit = null;
    }

    function renderHeroPreview(canvasEl, outfit) {
      if (!canvasEl) return;
      const g = canvasEl.getContext('2d');
      if (!g) return;
      activeHeroOutfit = outfit || null;
      skipGlUpload = true;
      makeHeroFrontSprite('FRONT_IDLE1', false);
      skipGlUpload = false;
      activeHeroOutfit = null;
      g.clearRect(0, 0, canvasEl.width, canvasEl.height);
      if (lastPaintedCanvas) {
        g.imageSmoothingEnabled = false;
        g.drawImage(lastPaintedCanvas, 0, 0, canvasEl.width, canvasEl.height);
      }
    }

    return {
      sand, ground, campPathTex, campDirtTex, runes, wood, plank, water, waterfall, foam, cactus, pine, desertCanopy, windmillSailTex, rust, bucket, lantern,
      fishAtlas, setFilterMode,
      mossRock, skyDay, skyNight, skyDawn, skyDusk, distantHaze, lightShaft, rope,
      techTwitch, techDouble, techDrop, techStopGo,
      heroIdle0: makeHeroSprite('IDLE0'),
      heroIdle1: makeHeroSprite('IDLE1'),
      heroIdle2: makeHeroSprite('IDLE2'),
      heroWalk0: makeHeroSprite('WALK0'),
      heroWalk1: makeHeroSprite('WALK1'),
      heroWalk2: makeHeroSprite('WALK2'),
      heroWalk3: makeHeroSprite('WALK3'),
      heroFrontIdle0: makeHeroFrontSprite('FRONT_IDLE0', false),
      heroFrontIdle1: makeHeroFrontSprite('FRONT_IDLE1', false),
      heroFrontIdle2: makeHeroFrontSprite('FRONT_IDLE2', false),
      heroFrontWalk0: makeHeroFrontSprite('FRONT_WALK0', false),
      heroFrontWalk1: makeHeroFrontSprite('FRONT_WALK1', false),
      heroFrontWalk2: makeHeroFrontSprite('FRONT_WALK2', false),
      heroFrontWalk3: makeHeroFrontSprite('FRONT_WALK3', false),
      heroBackIdle0: makeHeroBackSprite('BACK_IDLE0', false),
      heroBackIdle1: makeHeroBackSprite('BACK_IDLE1', false),
      heroBackWalk0: makeHeroBackSprite('BACK_WALK0', false),
      heroBackWalk1: makeHeroBackSprite('BACK_WALK1', false),
      heroBackWalk2: makeHeroBackSprite('BACK_WALK2', false),
      heroBackWalk3: makeHeroBackSprite('BACK_WALK3', false),
      heroAim: makeHeroSprite('AIM'),
      heroAlertStance: makeHeroSprite('ALERT_STANCE'),
      heroCharge0: makeHeroSprite('CHARGE0'),
      heroCharge1,
      heroChargeMax: makeHeroSprite('CHARGE_MAX'),
      heroCharge: heroCharge1,
      heroCastSwing: makeHeroSprite('CAST_SWING'),
      heroCastFollow: makeHeroSprite('CAST_FOLLOW'),
      heroStrike: makeHeroSprite('STRIKE'),
      heroTwitchL: makeHeroSprite('TWITCH_L'),
      heroTwitchR: makeHeroSprite('TWITCH_R'),
      heroTechUp: makeHeroSprite('TECH_UP'),
      heroTechDown: makeHeroSprite('TECH_DOWN'),
      heroReel: heroReel0,
      heroReel0,
      heroReel1,
      heroReel2,
      heroPull0,
      heroPull1: makeHeroSprite('PULL1'),
      heroPull: heroPull0,
      heroFightLeanL: makeHeroSprite('FIGHT_LEAN_L'),
      heroFightLeanR: makeHeroSprite('FIGHT_LEAN_R'),
      heroFightBrace: makeHeroSprite('FIGHT_BRACE'),
      heroFightJumpCrit: makeHeroSprite('FIGHT_JUMP_CRIT'),
      heroReactMiss,
      heroShowcase: heroShowcaseSmall,
      heroShowcaseSmall,
      heroShowcaseMedium,
      heroShowcaseGiant,
      heroRelief,
      backRodBack,
      backRodSide,
      scarfTail0,
      scarfTail1,
      scarfTail2,
      cartographer0: makeCartographerSprite(0),
      cartographer1: makeCartographerSprite(1),
      baitVendor0: makeBaitVendorSprite(0),
      baitVendor1: makeBaitVendorSprite(1),
      rods,
      lures,
      bobberFloat,
      tentFlagTex,
      trophyPlaqueTex,
      trophyLockedTex,
      arkRunePlinthTex,
      campSignTex,
      campSandstoneTex,
      campAwningTex,
      campCartoMapTex,
      housePlankTex,
      houseShingleTex,
      pierWetWoodTex,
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
      wolf0, wolf1, rabbit0, rabbit1, hawk0, hawk1, flyingGolem,
      octopusBody, octopusBodyTired, octopusTentacle, inkBolt, trophyKraken, trophyKrakenUrl,
      tent, tentDark, stone, stoneGray, wcFoliage, algaeTex,
      boatWoodWc, boatTrimRedWc, boatChestWood, boatPennantTex,
      turbineHullWc, turbineMetalTex, turbineCopperTex, turbinePennantTex,
      flame0: makeFlameTex(false),
      flame1: makeFlameTex(true),
      robotArmor, robotCore, robotScarf, shopIcon, clueIcon, bellIcon, questBangIcon, walkRing,
      sun, moon, cloud, star, shadow, glowOrb,
      ruinStone, ruinSandstone, ancientBronze, vaultAbyss, ralineMetal, ralineGrate, ralinePipe,
      getHeroPoseMetrics,
      rebuildHeroTextures,
      renderHeroPreview
    };
  }

  window.WildApp.Textures = { createTextures };
})();
