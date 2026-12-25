import { drawInstancedBatch, type InstanceData } from '../render/instancedRenderer';
import type { GlMesh, RenderContext } from '../render/webglHelpers';

export interface VoronoiShard {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  life: number;
  maxLife: number;
  tint: [number, number, number];
}

export interface VoronoiFractureOpts {
  count?: number;
  radius?: number;
  speed?: number;
  upBoost?: number;
  life?: number;
  scale?: number;
  tint?: [number, number, number];
}

const _shardPools = new WeakMap<object, VoronoiShard[]>();

function getPool(key: object): VoronoiShard[] {
  let pool = _shardPools.get(key);
  if (!pool) {
    pool = [];
    _shardPools.set(key, pool);
  }
  return pool;
}

/**
 * Generates polygonal Voronoi-cell shards radiating from an impact/fracture origin.
 */
export function generateVoronoiShards(
  origin: readonly [number, number, number],
  opts: VoronoiFractureOpts = {},
): VoronoiShard[] {
  const count = Math.max(4, Math.min(32, opts.count ?? 14));
  const radius = opts.radius ?? 0.65;
  const speed = opts.speed ?? 3.6;
  const upBoost = opts.upBoost ?? 3.2;
  const life = opts.life ?? 1.25;
  const baseSc = opts.scale ?? 0.34;
  const tint = opts.tint ?? [0.82, 0.88, 0.96];

  const shards: VoronoiShard[] = [];
  for (let i = 0; i < count; i++) {
    const phi = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const cosTheta = (Math.random() - 0.25) * 1.2;
    const sinTheta = Math.sqrt(Math.max(0.05, 1 - cosTheta * cosTheta * 0.5));
    const dirX = Math.cos(phi) * sinTheta;
    const dirY = Math.max(0.15, Math.abs(cosTheta));
    const dirZ = Math.sin(phi) * sinTheta;
    const rOff = radius * (0.2 + Math.random() * 0.8);
    const spd = speed * (0.55 + Math.random() * 0.75);

    shards.push({
      x: origin[0] + dirX * rOff,
      y: origin[1] + dirY * rOff * 0.6,
      z: origin[2] + dirZ * rOff,
      vx: dirX * spd,
      vy: dirY * upBoost + Math.random() * 1.5,
      vz: dirZ * spd,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      vrx: (Math.random() - 0.5) * 9.0,
      vry: (Math.random() - 0.5) * 9.0,
      vrz: (Math.random() - 0.5) * 9.0,
      scaleX: baseSc * (0.55 + Math.random() * 0.85),
      scaleY: baseSc * (0.35 + Math.random() * 0.75),
      scaleZ: baseSc * (0.55 + Math.random() * 0.85),
      life,
      maxLife: life,
      tint: [
        tint[0] * (0.85 + Math.random() * 0.3),
        tint[1] * (0.85 + Math.random() * 0.3),
        tint[2] * (0.85 + Math.random() * 0.3),
      ],
    });
  }
  return shards;
}

export function spawnVoronoiFracture(
  ctxKey: object,
  origin: readonly [number, number, number],
  opts: VoronoiFractureOpts = {},
): number {
  const pool = getPool(ctxKey);
  const shards = generateVoronoiShards(origin, opts);
  for (let i = 0; i < shards.length; i++) {
    if (pool.length >= 120) pool.shift();
    pool.push(shards[i]);
  }
  return shards.length;
}

export function stepAndDrawVoronoiShards(
  ctx: RenderContext,
  ctxKey: object,
  shardMesh: GlMesh | undefined,
  texImg: WebGLTexture | undefined,
  dt: number,
): number {
  const pool = getPool(ctxKey);
  if (!pool.length || !shardMesh || !texImg) return 0;

  const { M } = ctx;
  const instances: InstanceData[] = [];
  for (let i = pool.length - 1; i >= 0; i--) {
    const s = pool[i];
    s.life -= dt;
    if (s.life <= 0) {
      pool.splice(i, 1);
      continue;
    }
    s.vy -= 9.8 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.rx += s.vrx * dt;
    s.ry += s.vry * dt;
    s.rz += s.vrz * dt;

    const fade = Math.min(1, s.life / (s.maxLife * 0.35));
    const mat = M.mul(
      M.tr(s.x, s.y, s.z),
      M.mul(
        M.ry(s.ry),
        M.mul(M.rx(s.rx), M.mul(M.rz(s.rz), M.sc(s.scaleX * fade, s.scaleY * fade, s.scaleZ * fade))),
      ),
    );
    instances.push({ mat, tint: s.tint });
  }

  if (instances.length > 0) {
    drawInstancedBatch(ctx, 'voronoiShards', shardMesh, texImg, instances, { pbr: 'stone' });
  }
  return instances.length;
}
