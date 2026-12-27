import type { GlMesh } from './webglHelpers';

export type GlbPaletteMode =
  | 'none'
  | 'gray_rock'
  | 'cactus'
  | 'xerophyte'
  | 'dry_bush'
  | 'underwater_algae';

export interface GlbParseOptions {
  paletteMap?: GlbPaletteMode;
  targetHeight?: number;
  targetRadius?: number;
  uvScale?: number;
  windStrength?: number;
  windExp?: number;
  emissive?: number;
}

export interface GlbCatalogSpec extends GlbParseOptions {
  url: string;
}

export interface ParsedGlbGeometry {
  pos: Float32Array;
  norm: Float32Array;
  uv: Float32Array;
  em: Float32Array;
  wind: Float32Array;
  ao: Float32Array;
  color: Float32Array;
  count: number;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
}

interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4';
}

interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
}

interface GltfMaterial {
  name?: string;
  pbrMetallicRoughness?: {
    baseColorFactor?: [number, number, number, number];
  };
}

interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
}

interface GltfMesh {
  name?: string;
  primitives: GltfPrimitive[];
}

interface GltfNode {
  name?: string;
  children?: number[];
  mesh?: number;
  matrix?: number[];
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
}

interface GltfScene {
  nodes?: number[];
}

interface GltfJson {
  scene?: number;
  scenes?: GltfScene[];
  nodes?: GltfNode[];
  meshes?: GltfMesh[];
  materials?: GltfMaterial[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
}

const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_BIN = 0x004e4942; // 'BIN\0'

const TYPE_COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16,
};

function mat4Identity(): Float32Array {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function mat4Mul(a: ArrayLike<number>, b: ArrayLike<number>): Float32Array {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[r] * b[c * 4] +
        a[4 + r] * b[c * 4 + 1] +
        a[8 + r] * b[c * 4 + 2] +
        a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

function mat4FromTRS(
  t: [number, number, number] = [0, 0, 0],
  q: [number, number, number, number] = [0, 0, 0, 1],
  s: [number, number, number] = [1, 1, 1],
): Float32Array {
  const [qx, qy, qz, qw] = q;
  const x2 = qx + qx;
  const y2 = qy + qy;
  const z2 = qz + qz;
  const xx = qx * x2;
  const xy = qx * y2;
  const xz = qx * z2;
  const yy = qy * y2;
  const yz = qy * z2;
  const zz = qz * z2;
  const wx = qw * x2;
  const wy = qw * y2;
  const wz = qw * z2;
  const [sx, sy, sz] = s;

  const out = new Float32Array(16);
  out[0] = (1 - (yy + zz)) * sx;
  out[1] = (xy + wz) * sx;
  out[2] = (xz - wy) * sx;
  out[3] = 0;
  out[4] = (xy - wz) * sy;
  out[5] = (1 - (xx + zz)) * sy;
  out[6] = (yz + wx) * sy;
  out[7] = 0;
  out[8] = (xz + wy) * sz;
  out[9] = (yz - wx) * sz;
  out[10] = (1 - (xx + yy)) * sz;
  out[11] = 0;
  out[12] = t[0];
  out[13] = t[1];
  out[14] = t[2];
  out[15] = 1;
  return out;
}

function normalMat3FromMat4(m: ArrayLike<number>): Float32Array {
  // Upper 3x3 inverse-transpose in column-major order
  const a00 = m[0], a01 = m[4], a02 = m[8];
  const a10 = m[1], a11 = m[5], a12 = m[9];
  const a20 = m[2], a21 = m[6], a22 = m[10];

  const b01 = a22 * a11 - a12 * a21;
  const b11 = -a22 * a10 + a12 * a20;
  const b21 = a21 * a10 - a11 * a20;
  let det = a00 * b01 + a01 * b11 + a02 * b21;
  if (Math.abs(det) < 1e-12) {
    return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  }
  det = 1.0 / det;

  const out = new Float32Array(9);
  // Inverse-transpose of column-major 3x3: rows of inverse = columns of inverse-transpose
  out[0] = b01 * det;
  out[1] = b11 * det;
  out[2] = b21 * det;
  out[3] = (-a22 * a01 + a02 * a21) * det;
  out[4] = (a22 * a00 - a02 * a20) * det;
  out[5] = (-a21 * a00 + a01 * a20) * det;
  out[6] = (a12 * a01 - a02 * a11) * det;
  out[7] = (-a12 * a00 + a02 * a10) * det;
  out[8] = (a11 * a00 - a01 * a10) * det;
  return out;
}

function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function readAccessorValues(
  view: DataView,
  binByteOffset: number,
  json: GltfJson,
  accessorIdx: number,
): Float32Array | Uint32Array {
  const acc = json.accessors?.[accessorIdx];
  if (!acc || acc.bufferView === undefined) {
    throw new Error(`Invalid glTF accessor ${accessorIdx}`);
  }
  const bv = json.bufferViews?.[acc.bufferView];
  if (!bv) {
    throw new Error(`Invalid glTF bufferView ${acc.bufferView}`);
  }
  const compCount = TYPE_COMPONENTS[acc.type] ?? 1;
  const baseOffset = binByteOffset + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);

  if (acc.type === 'SCALAR' && acc.componentType !== 5126) {
    const out = new Uint32Array(acc.count);
    const elemSize = acc.componentType === 5121 ? 1 : acc.componentType === 5123 ? 2 : 4;
    const stride = bv.byteStride && bv.byteStride > 0 ? bv.byteStride : elemSize;
    for (let i = 0; i < acc.count; i++) {
      const off = baseOffset + i * stride;
      if (acc.componentType === 5121) out[i] = view.getUint8(off);
      else if (acc.componentType === 5123) out[i] = view.getUint16(off, true);
      else if (acc.componentType === 5125) out[i] = view.getUint32(off, true);
      else throw new Error(`Unsupported index componentType ${acc.componentType}`);
    }
    return out;
  }

  if (acc.componentType !== 5126) {
    throw new Error(`Unsupported float accessor componentType ${acc.componentType}`);
  }
  const stride = bv.byteStride && bv.byteStride > 0 ? bv.byteStride : compCount * 4;
  const out = new Float32Array(acc.count * compCount);
  for (let i = 0; i < acc.count; i++) {
    const off = baseOffset + i * stride;
    for (let k = 0; k < compCount; k++) {
      out[i * compCount + k] = view.getFloat32(off + k * 4, true);
    }
  }
  return out;
}

function mapVertexColor(
  palette: GlbPaletteMode,
  matName: string,
  baseSrgb: [number, number, number],
  ny: number,
  hNorm: number,
): [number, number, number] {
  const [r, g, b] = baseSrgb;
  const nameL = matName.toLowerCase();
  const isAccentFlower =
    nameL.includes('pink') ||
    nameL.includes('flower') ||
    nameL.includes('orange') ||
    nameL.includes('yellow') ||
    nameL.includes('red') ||
    r > g * 1.18;

  if (palette === 'none') {
    return [clamp01(r), clamp01(g), clamp01(b)];
  }
  if (palette === 'gray_rock') {
    const shade = 0.76 + 0.12 * Math.max(0, ny) + 0.06 * hNorm;
    const warmLift = 0.014 * (0.5 - Math.max(0, ny));
    return [
      clamp01(Math.min(0.94, shade + warmLift)),
      clamp01(Math.min(0.94, shade)),
      clamp01(Math.min(0.94, shade - warmLift + 0.016)),
    ];
  }
  if (palette === 'cactus') {
    if (isAccentFlower) {
      return [
        clamp01(Math.min(1, r * 1.18 + 0.08)),
        clamp01(Math.min(1, g * 1.12 + 0.05)),
        clamp01(Math.min(1, b * 1.15 + 0.06)),
      ];
    }
    const lift = 0.84 + 0.24 * hNorm + 0.10 * Math.max(0, ny);
    return [
      clamp01(0.42 * lift),
      clamp01(0.62 * lift),
      clamp01(0.36 * lift),
    ];
  }
  if (palette === 'xerophyte') {
    if (isAccentFlower) {
      return [
        clamp01(Math.min(1, r * 1.18 + 0.08)),
        clamp01(Math.min(1, g * 1.12 + 0.05)),
        clamp01(Math.min(1, b * 1.15 + 0.06)),
      ];
    }
    if (nameL.includes('wood') || nameL.includes('stem') || nameL.includes('bark')) {
      const lift = 0.86 + 0.20 * hNorm;
      return [clamp01(0.56 * lift), clamp01(0.43 * lift), clamp01(0.30 * lift)];
    }
    const lift = 0.84 + 0.24 * hNorm + 0.10 * Math.max(0, ny);
    if (nameL.includes('dark')) {
      return [clamp01(0.36 * lift), clamp01(0.52 * lift), clamp01(0.39 * lift)];
    }
    if (nameL.includes('leave')) {
      return [clamp01(0.54 * lift), clamp01(0.58 * lift), clamp01(0.36 * lift)];
    }
    return [clamp01(0.45 * lift), clamp01(0.60 * lift), clamp01(0.42 * lift)];
  }
  if (palette === 'dry_bush') {
    if (isAccentFlower) {
      return [clamp01(r * 1.1), clamp01(g * 1.05), clamp01(b * 0.95)];
    }
    const cr = 0.44 + 0.20 * hNorm + 0.05 * Math.max(0, ny);
    const cg = 0.40 + 0.18 * hNorm + 0.04 * Math.max(0, ny);
    const cb = 0.27 + 0.11 * hNorm;
    return [clamp01(cr), clamp01(cg), clamp01(cb)];
  }
  // underwater_algae
  const lift = 0.72 + 0.36 * hNorm;
  return [clamp01(0.20 * lift), clamp01(0.56 * lift), clamp01(0.44 * lift)];
}

/**
 * Parses a binary glTF 2.0 (.glb) buffer into a flat WebGL1-ready triangle mesh,
 * baking scene hierarchy transforms (Z-up rotations/scales), normalizing base Y=0
 * and XZ center, converting linear baseColorFactor -> sRGB aColor with Filgaia palette
 * mapping, generating triplanar UVs when absent, and computing aAo & height-based aWind.
 */
export function parseGlbGeometry(
  buffer: ArrayBuffer | Uint8Array,
  opts: GlbParseOptions = {},
): ParsedGlbGeometry {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (bytes.byteLength < 20) throw new Error('GLB too short');
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  if (magic !== GLB_MAGIC) throw new Error(`Invalid GLB magic: 0x${magic.toString(16)}`);
  if (version !== 2) throw new Error(`Unsupported GLB version: ${version}`);

  let offset = 12;
  let json: GltfJson | null = null;
  let binByteOffset = -1;

  while (offset + 8 <= bytes.byteLength) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (chunkType === CHUNK_JSON) {
      const jsonBytes = bytes.subarray(dataStart, dataStart + chunkLen);
      const text = new TextDecoder('utf-8').decode(jsonBytes);
      json = JSON.parse(text) as GltfJson;
    } else if (chunkType === CHUNK_BIN) {
      binByteOffset = dataStart;
    }
    offset = dataStart + chunkLen;
  }

  if (!json) throw new Error('GLB missing JSON chunk');
  if (binByteOffset < 0) throw new Error('GLB missing BIN chunk');

  const outPos: number[] = [];
  const outNorm: number[] = [];
  const outUv: number[] = [];
  const hasAnyUv: boolean[] = [];
  const outMatNames: string[] = [];
  const outMatSrgb: Array<[number, number, number]> = [];

  const nodes = json.nodes ?? [];
  const meshes = json.meshes ?? [];
  const materials = json.materials ?? [];

  const emitPrimitive = (prim: GltfPrimitive, worldMat: Float32Array) => {
    if (prim.mode !== undefined && prim.mode !== 4) return;
    const posIdx = prim.attributes.POSITION;
    if (posIdx === undefined) return;
    const positions = readAccessorValues(view, binByteOffset, json!, posIdx) as Float32Array;
    const normIdx = prim.attributes.NORMAL;
    const normals = normIdx !== undefined
      ? (readAccessorValues(view, binByteOffset, json!, normIdx) as Float32Array)
      : null;
    const uvIdx = prim.attributes.TEXCOORD_0;
    const uvs = uvIdx !== undefined
      ? (readAccessorValues(view, binByteOffset, json!, uvIdx) as Float32Array)
      : null;
    const indices = prim.indices !== undefined
      ? (readAccessorValues(view, binByteOffset, json!, prim.indices) as Uint32Array)
      : null;

    const nMat = normalMat3FromMat4(worldMat);
    const mat = prim.material !== undefined ? materials[prim.material] : undefined;
    const matName = mat?.name ?? '';
    const bcf = mat?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
    const baseSrgb: [number, number, number] = [
      linearToSrgb(bcf[0]),
      linearToSrgb(bcf[1]),
      linearToSrgb(bcf[2]),
    ];

    const vCount = indices ? indices.length : positions.length / 3;
    const triCount = Math.floor(vCount / 3);

    const xformPos = (vi: number): [number, number, number] => {
      const px = positions[vi * 3];
      const py = positions[vi * 3 + 1];
      const pz = positions[vi * 3 + 2];
      return [
        worldMat[0] * px + worldMat[4] * py + worldMat[8] * pz + worldMat[12],
        worldMat[1] * px + worldMat[5] * py + worldMat[9] * pz + worldMat[13],
        worldMat[2] * px + worldMat[6] * py + worldMat[10] * pz + worldMat[14],
      ];
    };

    const xformNorm = (vi: number, flat: [number, number, number]): [number, number, number] => {
      if (!normals) return flat;
      const nx = normals[vi * 3];
      const ny = normals[vi * 3 + 1];
      const nz = normals[vi * 3 + 2];
      const tx = nMat[0] * nx + nMat[3] * ny + nMat[6] * nz;
      const ty = nMat[1] * nx + nMat[4] * ny + nMat[7] * nz;
      const tz = nMat[2] * nx + nMat[5] * ny + nMat[8] * nz;
      const len = Math.hypot(tx, ty, tz);
      return len > 1e-6 ? [tx / len, ty / len, tz / len] : flat;
    };

    for (let t = 0; t < triCount; t++) {
      const i0 = indices ? indices[t * 3] : t * 3;
      const i1 = indices ? indices[t * 3 + 1] : t * 3 + 1;
      const i2 = indices ? indices[t * 3 + 2] : t * 3 + 2;
      const p0 = xformPos(i0);
      const p1 = xformPos(i1);
      const p2 = xformPos(i2);
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let fnx = uy * vz - uz * vy;
      let fny = uz * vx - ux * vz;
      let fnz = ux * vy - uy * vx;
      const flen = Math.hypot(fnx, fny, fnz) || 1;
      fnx /= flen;
      fny /= flen;
      fnz /= flen;
      const flat: [number, number, number] = [fnx, fny, fnz];

      const vIds = [i0, i1, i2];
      const pts = [p0, p1, p2];
      for (let k = 0; k < 3; k++) {
        const vi = vIds[k];
        const pt = pts[k];
        const nm = xformNorm(vi, flat);
        outPos.push(pt[0], pt[1], pt[2]);
        outNorm.push(nm[0], nm[1], nm[2]);
        if (uvs) {
          outUv.push(uvs[vi * 2], uvs[vi * 2 + 1]);
          hasAnyUv.push(true);
        } else {
          outUv.push(0, 0);
          hasAnyUv.push(false);
        }
        outMatNames.push(matName);
        outMatSrgb.push(baseSrgb);
      }
    }
  };

  const visitNode = (nodeIdx: number, parentWorld: Float32Array) => {
    const node = nodes[nodeIdx];
    if (!node) return;
    const local = node.matrix && node.matrix.length === 16
      ? Float32Array.from(node.matrix)
      : mat4FromTRS(node.translation, node.rotation, node.scale);
    const world = mat4Mul(parentWorld, local);
    if (node.mesh !== undefined && meshes[node.mesh]) {
      for (const prim of meshes[node.mesh].primitives) {
        emitPrimitive(prim, world);
      }
    }
    if (node.children) {
      for (const childIdx of node.children) visitNode(childIdx, world);
    }
  };

  const activeScene = json.scenes?.[json.scene ?? 0];
  let rootIndices = activeScene?.nodes ?? [];
  if (rootIndices.length === 0 && nodes.length > 0) {
    const childSet = new Set<number>();
    for (const n of nodes) {
      if (n.children) for (const c of n.children) childSet.add(c);
    }
    rootIndices = nodes.map((_, idx) => idx).filter((idx) => !childSet.has(idx));
  }
  const idMat = mat4Identity();
  for (const rIdx of rootIndices) visitNode(rIdx, idMat);

  const count = outPos.length / 3;
  if (count === 0) throw new Error('GLB produced zero vertices');

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = outPos[i * 3];
    const y = outPos[i * 3 + 1];
    const z = outPos[i * 3 + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const rawH = Math.max(1e-5, maxY - minY);
  const rawR = Math.max(1e-5, (maxX - minX) * 0.5, (maxZ - minZ) * 0.5);
  let uniScale = 1.0;
  if (opts.targetHeight !== undefined && opts.targetHeight > 0) {
    uniScale = opts.targetHeight / rawH;
  } else if (opts.targetRadius !== undefined && opts.targetRadius > 0) {
    uniScale = opts.targetRadius / rawR;
  }

  const finalH = rawH * uniScale;
  const uvScale = opts.uvScale ?? 1.2;
  const palette = opts.paletteMap ?? 'none';
  const windStrength = opts.windStrength ?? 0;
  const windExp = opts.windExp ?? 1.45;
  const emissiveVal = opts.emissive ?? 0;

  const posArr = new Float32Array(count * 3);
  const normArr = new Float32Array(count * 3);
  const uvArr = new Float32Array(count * 2);
  const emArr = new Float32Array(count);
  const windArr = new Float32Array(count);
  const aoArr = new Float32Array(count);
  const colorArr = new Float32Array(count * 3);

  let bMinX = Infinity, bMaxX = -Infinity;
  let bMinY = Infinity, bMaxY = -Infinity;
  let bMinZ = Infinity, bMaxZ = -Infinity;

  for (let i = 0; i < count; i++) {
    const x = (outPos[i * 3] - cx) * uniScale;
    const y = (outPos[i * 3 + 1] - minY) * uniScale;
    const z = (outPos[i * 3 + 2] - cz) * uniScale;
    posArr[i * 3] = x;
    posArr[i * 3 + 1] = y;
    posArr[i * 3 + 2] = z;
    if (x < bMinX) bMinX = x;
    if (x > bMaxX) bMaxX = x;
    if (y < bMinY) bMinY = y;
    if (y > bMaxY) bMaxY = y;
    if (z < bMinZ) bMinZ = z;
    if (z > bMaxZ) bMaxZ = z;

    const nx = outNorm[i * 3];
    const ny = outNorm[i * 3 + 1];
    const nz = outNorm[i * 3 + 2];
    const nLen = Math.hypot(nx, ny, nz) || 1;
    const unx = nx / nLen;
    const uny = ny / nLen;
    const unz = nz / nLen;
    normArr[i * 3] = unx;
    normArr[i * 3 + 1] = uny;
    normArr[i * 3 + 2] = unz;

    if (hasAnyUv[i]) {
      uvArr[i * 2] = outUv[i * 2];
      uvArr[i * 2 + 1] = outUv[i * 2 + 1];
    } else {
      const ax = Math.abs(unx);
      const ay = Math.abs(uny);
      const az = Math.abs(unz);
      if (ay >= ax && ay >= az) {
        uvArr[i * 2] = x * uvScale;
        uvArr[i * 2 + 1] = z * uvScale;
      } else if (ax >= az) {
        uvArr[i * 2] = z * uvScale;
        uvArr[i * 2 + 1] = y * uvScale;
      } else {
        uvArr[i * 2] = x * uvScale;
        uvArr[i * 2 + 1] = y * uvScale;
      }
    }

    const hNorm = clamp01(y / Math.max(1e-5, finalH));
    emArr[i] = emissiveVal;
    aoArr[i] = Math.max(0.55, Math.min(1.0, 0.58 + 0.42 * (hNorm * 0.7 + Math.max(0, uny) * 0.3)));
    windArr[i] = windStrength > 0 ? Math.pow(hNorm, windExp) * windStrength : 0;

    const col = mapVertexColor(palette, outMatNames[i], outMatSrgb[i], uny, hNorm);
    colorArr[i * 3] = col[0];
    colorArr[i * 3 + 1] = col[1];
    colorArr[i * 3 + 2] = col[2];
  }

  return {
    pos: posArr,
    norm: normArr,
    uv: uvArr,
    em: emArr,
    wind: windArr,
    ao: aoArr,
    color: colorArr,
    count,
    bounds: { minX: bMinX, maxX: bMaxX, minY: bMinY, maxY: bMaxY, minZ: bMinZ, maxZ: bMaxZ },
  };
}

export function uploadParsedGeometry(
  gl: WebGLRenderingContext,
  geom: ParsedGlbGeometry,
): GlMesh {
  const makeBuf = (data: Float32Array): WebGLBuffer => {
    const b = gl.createBuffer();
    if (!b) throw new Error('Failed to create WebGL buffer for GLB mesh');
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };
  return {
    vboPos: makeBuf(geom.pos),
    vboNorm: makeBuf(geom.norm),
    vboUv: makeBuf(geom.uv),
    vboEm: makeBuf(geom.em),
    vboWind: makeBuf(geom.wind),
    vboAo: makeBuf(geom.ao),
    vboColor: makeBuf(geom.color),
    count: geom.count,
  };
}

export async function loadGlbMesh(
  gl: WebGLRenderingContext,
  url: string,
  opts: GlbParseOptions = {},
): Promise<GlMesh> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} loading GLB ${url}`);
  const buf = await res.arrayBuffer();
  const geom = parseGlbGeometry(buf, opts);
  return uploadParsedGeometry(gl, geom);
}

export async function loadGlbCatalog(
  gl: WebGLRenderingContext,
  specs: Record<string, GlbCatalogSpec>,
): Promise<Record<string, GlMesh>> {
  const out: Record<string, GlMesh> = {};
  const entries = Object.entries(specs);
  await Promise.all(
    entries.map(async ([key, spec]) => {
      try {
        out[key] = await loadGlbMesh(gl, spec.url, spec);
      } catch (err) {
        console.error(`[glbLoader] Failed to load "${key}" from ${spec.url}:`, err);
      }
    }),
  );
  return out;
}
