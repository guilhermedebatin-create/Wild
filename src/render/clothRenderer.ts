import { ClothGrid } from '../physics/clothSim';
import { drawMesh, type GlMesh, type RenderContext } from './webglHelpers';

interface ClothMeshEntry {
  grid: ClothGrid;
  mesh: GlMesh;
  posArr: Float32Array;
  normArr: Float32Array;
  uvArr: Float32Array;
  emArr: Float32Array;
  lastStepAt: number;
}

const clothEntries = new Map<string, ClothMeshEntry>();

function buildClothEntry(gl: WebGLRenderingContext, grid: ClothGrid): ClothMeshEntry {
  const triVertCount = grid.indices.length * 2; // double-sided
  const posArr = new Float32Array(triVertCount * 3);
  const normArr = new Float32Array(triVertCount * 3);
  const uvArr = new Float32Array(triVertCount * 2);
  const emArr = new Float32Array(triVertCount);

  const vboPos = gl.createBuffer()!;
  const vboNorm = gl.createBuffer()!;
  const vboUv = gl.createBuffer()!;
  const vboEm = gl.createBuffer()!;

  // Pre-fill static UVs (front + back) and emissives
  for (let i = 0; i < grid.indices.length; i++) {
    const vi = grid.indices[i];
    const u = grid.uvs[vi * 2];
    const v = grid.uvs[vi * 2 + 1];
    uvArr[i * 2] = u;
    uvArr[i * 2 + 1] = v;
  }
  const halfVerts = grid.indices.length;
  for (let i = 0; i < halfVerts; i += 3) {
    // Reversed winding for back-face
    const b0 = grid.indices[i];
    const b1 = grid.indices[i + 2];
    const b2 = grid.indices[i + 1];
    const o = halfVerts + i;
    uvArr[o * 2] = grid.uvs[b0 * 2];
    uvArr[o * 2 + 1] = grid.uvs[b0 * 2 + 1];
    uvArr[(o + 1) * 2] = grid.uvs[b1 * 2];
    uvArr[(o + 1) * 2 + 1] = grid.uvs[b1 * 2 + 1];
    uvArr[(o + 2) * 2] = grid.uvs[b2 * 2];
    uvArr[(o + 2) * 2 + 1] = grid.uvs[b2 * 2 + 1];
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, vboUv);
  gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, vboEm);
  gl.bufferData(gl.ARRAY_BUFFER, emArr, gl.STATIC_DRAW);

  const mesh: GlMesh = {
    vboPos,
    vboNorm,
    vboUv,
    vboEm,
    count: triVertCount,
  };

  return { grid, mesh, posArr, normArr, uvArr, emArr, lastStepAt: -1 };
}

function uploadClothGeometry(gl: WebGLRenderingContext, entry: ClothMeshEntry): void {
  const { grid, posArr, normArr, mesh } = entry;
  const idx = grid.indices;
  const p = grid.pos;
  const half = idx.length;

  for (let i = 0; i < half; i += 3) {
    const i0 = idx[i] * 3;
    const i1 = idx[i + 1] * 3;
    const i2 = idx[i + 2] * 3;

    const ax = p[i0], ay = p[i0 + 1], az = p[i0 + 2];
    const bx = p[i1], by = p[i1 + 1], bz = p[i1 + 2];
    const cx = p[i2], cy = p[i2 + 1], cz = p[i2 + 2];

    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;

    // Front triangle
    const f0 = i * 3;
    posArr[f0] = ax; posArr[f0 + 1] = ay; posArr[f0 + 2] = az;
    posArr[f0 + 3] = bx; posArr[f0 + 4] = by; posArr[f0 + 5] = bz;
    posArr[f0 + 6] = cx; posArr[f0 + 7] = cy; posArr[f0 + 8] = cz;
    for (let k = 0; k < 3; k++) {
      normArr[f0 + k * 3] = nx;
      normArr[f0 + k * 3 + 1] = ny;
      normArr[f0 + k * 3 + 2] = nz;
    }

    // Back triangle (flipped winding + flipped normal)
    const b0 = (half + i) * 3;
    posArr[b0] = ax; posArr[b0 + 1] = ay; posArr[b0 + 2] = az;
    posArr[b0 + 3] = cx; posArr[b0 + 4] = cy; posArr[b0 + 5] = cz;
    posArr[b0 + 6] = bx; posArr[b0 + 7] = by; posArr[b0 + 8] = bz;
    for (let k = 0; k < 3; k++) {
      normArr[b0 + k * 3] = -nx;
      normArr[b0 + k * 3 + 1] = -ny;
      normArr[b0 + k * 3 + 2] = -nz;
    }
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboPos);
  gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboNorm);
  gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.DYNAMIC_DRAW);
}

export function stepAndDrawCloth(
  ctx: RenderContext,
  key: string,
  texImg: WebGLTexture,
  opts: {
    cols: number;
    rows: number;
    width: number;
    height: number;
    origin: [number, number, number];
    dirX: number;
    dirZ: number;
    windX: number;
    windY?: number;
    windZ: number;
    turbulence?: number;
    gravity?: number;
    tNow: number;
    tint?: [number, number, number];
    alphaTest?: number;
  },
): void {
  let entry = clothEntries.get(key);
  if (!entry) {
    const grid = new ClothGrid({
      cols: opts.cols,
      rows: opts.rows,
      width: opts.width,
      height: opts.height,
      origin: opts.origin,
      gravity: opts.gravity ?? -5.6,
      damping: 0.94,
      iterations: 4,
      pinLeftEdge: true,
    });
    entry = buildClothEntry(ctx.gl, grid);
    clothEntries.set(key, entry);
  }

  const dt = entry.lastStepAt < 0 ? 0.016 : Math.min(0.033, Math.max(0.001, opts.tNow - entry.lastStepAt));
  entry.lastStepAt = opts.tNow;

  entry.grid.step({
    dt,
    time: opts.tNow,
    windX: opts.windX,
    windY: opts.windY ?? 0,
    windZ: opts.windZ,
    turbulence: opts.turbulence ?? 1.2,
    anchorOrigin: opts.origin,
    dirX: opts.dirX,
    dirZ: opts.dirZ,
  });

  uploadClothGeometry(ctx.gl, entry);
  drawMesh(
    ctx,
    entry.mesh,
    texImg,
    ctx.M.id(),
    1,
    opts.alphaTest ?? 0.4,
    0,
    [0, 0],
    opts.tint || [1, 1, 1],
    0,
    null,
    'cloth',
  );
}
