import { wrapAngleRad } from '../core/mathUtils';

export interface SwimBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SwimTarget {
  x: number;
  z: number;
}

// Pick a destination several body lengths away so a fish can swim straight
// for a while between turns. Candidates near an edge are kept inside its zone.
export function chooseFishSwimTarget(
  x: number, z: number, heading: number, zone: SwimBounds, random = Math.random,
): SwimTarget {
  const insetX = Math.min(0.65, (zone.maxX - zone.minX) * 0.2);
  const insetZ = Math.min(0.65, (zone.maxZ - zone.minZ) * 0.2);
  let best = { x, z };
  let bestDistance = -1;
  for (let i = 0; i < 8; i++) {
    const angle = heading + (random() - 0.5) * Math.PI * 1.8;
    const distance = 3 + random() * 3.5;
    const tx = Math.max(zone.minX + insetX, Math.min(zone.maxX - insetX, x + Math.cos(angle) * distance));
    const tz = Math.max(zone.minZ + insetZ, Math.min(zone.maxZ - insetZ, z + Math.sin(angle) * distance));
    const actualDistance = Math.hypot(tx - x, tz - z);
    if (actualDistance > bestDistance) {
      best = { x: tx, z: tz };
      bestDistance = actualDistance;
    }
    if (actualDistance >= 2.8) return best;
  }
  // A fish at a corner can receive only outward random candidates.
  for (const tx of [zone.minX + insetX, zone.maxX - insetX]) {
    for (const tz of [zone.minZ + insetZ, zone.maxZ - insetZ]) {
      const distance = Math.hypot(tx - x, tz - z);
      if (distance > bestDistance) {
        best = { x: tx, z: tz };
        bestDistance = distance;
      }
    }
  }
  return best;
}

export function fishTargetTurn(
  x: number, z: number, heading: number, target: SwimTarget, weave = 0,
): number {
  const dx = target.x - x;
  const dz = target.z - z;
  if (Math.hypot(dx, dz) < 0.001) return 0;
  const diff = wrapAngleRad(Math.atan2(dz, dx) + weave - heading);
  return Math.max(-1.65, Math.min(1.65, diff * 1.9));
}
