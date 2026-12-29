import type { GameState } from '../types';

export interface CameraPose {
  ex: number;
  ey: number;
  ez: number;
  tx: number;
  ty: number;
  tz: number;
  fx: number;
  fy: number;
  fz: number;
  rx?: number;
  ry?: number;
  rz?: number;
  ux?: number;
  uy?: number;
  uz?: number;
}

export interface CameraStateBag {
  camYaw: number;
  camPitch: number;
  camDist: number;
  camTarget: [number, number, number];
  fpMode: boolean;
  fpYaw: number;
  fpPitch: number;
}

export interface CameraContext {
  game: GameState;
  cam: CameraStateBag;
  canvas: HTMLCanvasElement;
  isSanctuary: () => boolean;
  isCelestialGrotto: () => boolean;
  isSailingBoat: () => boolean;
  getBiomeCfg: () => { waterBounds: { minX: number; maxX: number; minZ: number; maxZ: number } };
  clampToRiver: (x: number, z: number) => { x: number; z: number };
}

interface CamBox {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

const CAMP_OCCLUDERS: CamBox[] = [
  { minX: 7.65, minY: 1.30, minZ: 6.50, maxX: 10.10, maxY: 7.20, maxZ: 8.70 }, // Windmill tower
  { minX: 11.05, minY: 1.30, minZ: -7.25, maxX: 14.15, maxY: 3.60, maxZ: -4.90 }, // Camp tent
  { minX: 4.75, minY: 1.30, minZ: 4.45, maxX: 6.15, maxY: 3.35, maxZ: 5.95 }, // Bestiary gallery
  { minX: 19.45, minY: 0.0, minZ: -14.0, maxX: 26.0, maxY: 9.0, maxZ: 14.0 }, // East canyon wall
];

const HOUSE_OCCLUDER: CamBox = { minX: 13.15, minY: 1.30, minZ: 3.35, maxX: 18.25, maxY: 5.85, maxZ: 8.15 };

function segmentIntersectsAABB(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  box: CamBox,
): number | null {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  let tmin = 0.0;
  let tmax = 1.0;

  const axes: Array<[number, number, number, number]> = [
    [ax, dx, box.minX, box.maxX],
    [ay, dy, box.minY, box.maxY],
    [az, dz, box.minZ, box.maxZ],
  ];
  for (let i = 0; i < 3; i++) {
    const [o, d, bMin, bMax] = axes[i];
    if (Math.abs(d) < 1e-6) {
      if (o < bMin || o > bMax) return null;
    } else {
      let t1 = (bMin - o) / d;
      let t2 = (bMax - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin > 0.02 && tmin < 0.98 ? tmin : null;
}

export function getCameraPose(ctx: CameraContext, t = 0, sx = 0, sy = 0): CameraPose {
  const { game, cam } = ctx;
  let ex: number;
  let ey: number;
  let ez: number;
  let tx: number;
  let ty: number;
  let tz: number;
  let fx: number;
  let fy: number;
  let fz: number;

  if (game.inHouse) {
    const px = game.player ? game.player.x : 0;
    const pz = game.player ? game.player.z : 0;
    tx = px * 0.22;
    ty = 1.05;
    tz = -0.55 + pz * 0.14;
    ex = px * 0.28 + sx;
    ey = 4.45 + sy;
    ez = 6.95 + pz * 0.12;
    const dx = tx - ex;
    const dy = ty - ey;
    const dz = tz - ez;
    const dl = Math.hypot(dx, dy, dz) || 1;
    fx = dx / dl;
    fy = dy / dl;
    fz = dz / dl;
    return { ex, ey, ez, tx, ty, tz, fx, fy, fz };
  }

  if (cam.fpMode) {
    const spdNorm = !game.rodEquipped ? Math.min(1, (game.player.speed || 0) / 3.35) : 0;
    const headBob =
      Math.sin(game.player.walkPhase * 2) * 0.042 * spdNorm + Math.sin(t * 1.8) * 0.012 * (1 - spdNorm);
    ex = game.player.x + sx;
    ey = game.player.y + 1.38 + headBob + sy;
    ez = game.player.z;
    fx = -Math.sin(cam.fpYaw) * Math.cos(cam.fpPitch);
    fy = Math.sin(cam.fpPitch);
    fz = -Math.cos(cam.fpYaw) * Math.cos(cam.fpPitch);
    tx = ex + fx;
    ty = ey + fy;
    tz = ez + fz;
  } else {
    ex = cam.camTarget[0] + Math.sin(cam.camYaw) * Math.cos(cam.camPitch) * cam.camDist + sx;
    ey = cam.camTarget[1] + Math.sin(cam.camPitch) * cam.camDist + sy;
    ez = cam.camTarget[2] + Math.cos(cam.camYaw) * Math.cos(cam.camPitch) * cam.camDist;
    tx = cam.camTarget[0] + sx;
    ty = cam.camTarget[1] + sy;
    tz = cam.camTarget[2];
    if (ctx.isSanctuary() && !game.titleScreen) {
      ex = Math.max(-22.2, Math.min(13.1, ex));
      ez = Math.max(-19.2, Math.min(15.4, ez));
      ey = Math.max(2.6, ey);
    } else if (ctx.isCelestialGrotto() && !game.titleScreen) {
      ex = Math.max(-20.2, Math.min(16.2, ex));
      ez = Math.max(-16.8, Math.min(14.8, ez));
      ey = Math.max(2.4, Math.min(9.8, ey));
    } else if (!game.titleScreen) {
      // Canyon cliff & waterfall containment: prevent camera eye from penetrating canyon rock faces or cascade curtain
      ey = Math.max(ctx.isSailingBoat() ? 1.85 : 1.55, ey);
      if (ex < -34.6 && ey < 7.8) ex = -34.6;
      if (ex > -14.0 && ex < 3.4) {
        if (ez < -18.35 && ey < 8.4) ez = -18.35;
      } else if (ez < -19.2 && ey < 5.6) {
        ez = -19.2;
      }
      if (ez > 20.6 && ey < 4.6 && Math.abs(ex + 4.2) > 1.85) {
        ez = 20.6;
      } else if (ez > 23.2 && ey < 5.0) {
        ez = 23.2;
      }
      if (!ctx.isSailingBoat() && tx > 2.2) {
        let bestU = 1.0;
        for (let i = 0; i < CAMP_OCCLUDERS.length; i++) {
          const box = CAMP_OCCLUDERS[i];
          if (ey > box.maxY + 0.85) continue;
          const hit = segmentIntersectsAABB(tx, ty, tz, ex, ey, ez, box);
          if (hit !== null && hit < bestU) bestU = hit;
        }
        if ((Number(game.houseLv) || 0) >= 1 && ey <= HOUSE_OCCLUDER.maxY + 0.85) {
          const houseHit = segmentIntersectsAABB(tx, ty, tz, ex, ey, ez, HOUSE_OCCLUDER);
          if (houseHit !== null && houseHit < bestU) bestU = houseHit;
        }
        if (bestU < 0.98) {
          const pullU = Math.max(0.12, bestU - 0.04);
          ex = tx + (ex - tx) * pullU;
          ez = tz + (ez - tz) * pullU;
          ey = Math.max(ty + (ey - ty) * pullU, ty + 0.72 + (1 - pullU) * 0.65);
        }
        if (ex > 3.6 && Math.abs(ez) < 9.8) {
          ey = Math.max(2.05, ey);
        }
      }
    }
    fx = tx - ex;
    fy = ty - ey;
    fz = tz - ez;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl;
    fy /= fl;
    fz /= fl;
  }

  let rx = -fz;
  const ry = 0;
  let rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;
  return { ex, ey, ez, tx, ty, tz, fx, fy, fz, rx, ry, rz, ux, uy, uz };
}

export interface Ray3D {
  ex: number;
  ey: number;
  ez: number;
  dx: number;
  dy: number;
  dz: number;
}

export function getCamRay(ctx: CameraContext, clientX: number, clientY: number): Ray3D {
  const rect = ctx.canvas.getBoundingClientRect();
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
  const cp = getCameraPose(ctx, 0, 0, 0);
  const tanHalf = Math.tan(((50 * Math.PI) / 180) / 2);
  const asp = ctx.canvas.width / ctx.canvas.height;
  return {
    ex: cp.ex,
    ey: cp.ey,
    ez: cp.ez,
    dx: cp.fx + (cp.rx || 0) * (ndcX * asp * tanHalf) + (cp.ux || 0) * (ndcY * tanHalf),
    dy: cp.fy + (cp.ry || 0) * (ndcX * asp * tanHalf) + (cp.uy || 0) * (ndcY * tanHalf),
    dz: cp.fz + (cp.rz || 0) * (ndcX * asp * tanHalf) + (cp.uz || 0) * (ndcY * tanHalf),
  };
}

export function raySphere(ray: Ray3D, cx: number, cy: number, cz: number, r: number): number | null {
  const ocX = ray.ex - cx;
  const ocY = ray.ey - cy;
  const ocZ = ray.ez - cz;
  const a = ray.dx * ray.dx + ray.dy * ray.dy + ray.dz * ray.dz;
  const b = 2 * (ocX * ray.dx + ocY * ray.dy + ocZ * ray.dz);
  const c = ocX * ocX + ocY * ocY + ocZ * ocZ - r * r;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t > 0 ? t : null;
}

export function raycastWater(
  ctx: CameraContext,
  clientX: number,
  clientY: number,
): { x: number; z: number } | null {
  const ray = getCamRay(ctx, clientX, clientY);
  if (ray.dy >= -0.04) return null;
  const tHit = -ray.ey / ray.dy;
  if (tHit <= 0 || tHit > 75) return null;
  const hx = ray.ex + tHit * ray.dx;
  const hz = ray.ez + tHit * ray.dz;
  const wb = ctx.getBiomeCfg().waterBounds;
  if (hx > wb.maxX || hx < wb.minX || hz < wb.minZ || hz > wb.maxZ) return null;
  if (ctx.isSailingBoat() && Math.hypot(hx - ctx.game.boat.x, hz - ctx.game.boat.z) < 1.25) return null;
  return ctx.clampToRiver(hx, hz);
}
