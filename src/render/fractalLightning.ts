import type { Vec3 } from '../physics/ikFabrik';
import type { RenderContext } from './webglHelpers';

export interface LightningSegment {
  a: Vec3;
  b: Vec3;
  thickness: number;
}

export interface FractalLightningOpts {
  generations?: number;
  displacement?: number;
  branchChance?: number;
  seed?: number;
  thickness?: number;
  color?: [number, number, number];
}

function seededNoise(s: number): number {
  const x = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Generates a 3D branched fractal lightning bolt using recursive midpoint displacement.
 */
export function generateFractalLightning(
  start: Vec3,
  end: Vec3,
  opts: FractalLightningOpts = {},
): LightningSegment[] {
  const gens = Math.max(1, Math.min(5, opts.generations ?? 4));
  let disp = opts.displacement ?? 0.55;
  const branchChance = opts.branchChance ?? 0.35;
  const baseThick = opts.thickness ?? 0.032;
  let seed = opts.seed ?? 1.0;

  let segs: LightningSegment[] = [{ a: start, b: end, thickness: baseThick }];

  for (let g = 0; g < gens; g++) {
    const next: LightningSegment[] = [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const mx = (s.a[0] + s.b[0]) * 0.5 + seededNoise(seed++) * disp;
      const my = (s.a[1] + s.b[1]) * 0.5 + seededNoise(seed++) * disp * 0.75;
      const mz = (s.a[2] + s.b[2]) * 0.5 + seededNoise(seed++) * disp;
      const mid: Vec3 = [mx, my, mz];

      next.push({ a: s.a, b: mid, thickness: s.thickness });
      next.push({ a: mid, b: s.b, thickness: s.thickness });

      // Spawn secondary fractal fork
      if (g < gens - 1 && Math.abs(seededNoise(seed++)) < branchChance) {
        const bx = mid[0] + (s.b[0] - s.a[0]) * 0.55 + seededNoise(seed++) * disp * 1.3;
        const by = mid[1] + (s.b[1] - s.a[1]) * 0.55 + seededNoise(seed++) * disp * 1.1;
        const bz = mid[2] + (s.b[2] - s.a[2]) * 0.55 + seededNoise(seed++) * disp * 1.3;
        next.push({ a: mid, b: [bx, by, bz], thickness: s.thickness * 0.55 });
      }
    }
    segs = next;
    disp *= 0.52;
  }

  return segs;
}

/**
 * Renders 3D fractal lightning segments onto the active WebGL context using dynLine mesh.
 */
export function drawFractalLightning(
  ctx: RenderContext,
  start: Vec3,
  end: Vec3,
  camEye: Vec3,
  opts: FractalLightningOpts = {},
): number {
  const { gl, loc, meshes, tex } = ctx;
  const dynLine = meshes.dynLine;
  if (!dynLine) return 0;

  const segs = generateFractalLightning(start, end, opts);
  const posArr = new Float32Array(segs.length * 18);
  const normArr = new Float32Array(segs.length * 18);
  const uvArr = new Float32Array(segs.length * 12);
  const emArr = new Float32Array(segs.length * 6);
  emArr.fill(1.0);

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    const ax = seg.a[0], ay = seg.a[1], az = seg.a[2];
    const bx = seg.b[0], by = seg.b[1], bz = seg.b[2];
    const tx = bx - ax, ty = by - ay, tz = bz - az;
    const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, mz = (az + bz) * 0.5;
    const vx = camEye[0] - mx, vy = camEye[1] - my, vz = camEye[2] - mz;
    let sx = ty * vz - tz * vy;
    let sy = tz * vx - tx * vz;
    let sz = tx * vy - ty * vx;
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx = (sx / sl) * seg.thickness;
    sy = (sy / sl) * seg.thickness;
    sz = (sz / sl) * seg.thickness;

    const p0 = i * 18;
    posArr[p0 + 0] = ax - sx; posArr[p0 + 1] = ay - sy; posArr[p0 + 2] = az - sz;
    posArr[p0 + 3] = ax + sx; posArr[p0 + 4] = ay + sy; posArr[p0 + 5] = az + sz;
    posArr[p0 + 6] = bx + sx; posArr[p0 + 7] = by + sy; posArr[p0 + 8] = bz + sz;
    posArr[p0 + 9] = ax - sx; posArr[p0 + 10] = ay - sy; posArr[p0 + 11] = az - sz;
    posArr[p0 + 12] = bx + sx; posArr[p0 + 13] = by + sy; posArr[p0 + 14] = bz + sz;
    posArr[p0 + 15] = bx - sx; posArr[p0 + 16] = by - sy; posArr[p0 + 17] = bz - sz;

    for (let v = 0; v < 6; v++) {
      normArr[p0 + v * 3 + 1] = 1.0;
    }
    const u0 = i * 12;
    uvArr[u0 + 0] = 0; uvArr[u0 + 1] = 0;
    uvArr[u0 + 2] = 1; uvArr[u0 + 3] = 0;
    uvArr[u0 + 4] = 1; uvArr[u0 + 5] = 1;
    uvArr[u0 + 6] = 0; uvArr[u0 + 7] = 0;
    uvArr[u0 + 8] = 1; uvArr[u0 + 9] = 1;
    uvArr[u0 + 10] = 0; uvArr[u0 + 11] = 1;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, dynLine.vboPos);
  gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(loc.aPos);

  gl.bindBuffer(gl.ARRAY_BUFFER, dynLine.vboNorm);
  gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(loc.aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(loc.aNormal);

  gl.bindBuffer(gl.ARRAY_BUFFER, dynLine.vboUv);
  gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(loc.aUv);

  gl.bindBuffer(gl.ARRAY_BUFFER, dynLine.vboEm);
  gl.bufferData(gl.ARRAY_BUFFER, emArr, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(loc.aEmissive, 1, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(loc.aEmissive);

  const col = opts.color ?? [0.55, 0.96, 1.0];
  gl.uniformMatrix4fv(loc.uModel, false, ctx.M.id());
  gl.uniform1f(loc.uAlpha, 1.0);
  if (loc.uAlphaTest !== undefined && loc.uAlphaTest !== null) gl.uniform1f(loc.uAlphaTest, 0.0);
  gl.uniform1f(loc.uWaveAmp, 0.0);
  gl.uniform2f(loc.uUvOffset, 0.0, 0.0);
  gl.uniform3f(loc.uTintColor, col[0], col[1], col[2]);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex.robotCore);
  gl.uniform1i(loc.uTex, 0);

  gl.drawArrays(gl.TRIANGLES, 0, segs.length * 6);
  return segs.length;
}
