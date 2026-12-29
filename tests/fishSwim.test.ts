import { describe, expect, it } from 'vitest';
import { chooseFishSwimTarget, fishTargetTurn } from '../src/world/fishSwim';
import { wrapAngleRad } from '../src/core/mathUtils';

const zone = { minX: -8, maxX: 0, minZ: -6, maxZ: 6 };

describe('fish swimming targets', () => {
  it('keeps destinations inside the zone even when starting at a corner', () => {
    const target = chooseFishSwimTarget(0, 6, 0.7, zone, () => 0.5);
    expect(target.x).toBeGreaterThan(zone.minX);
    expect(target.x).toBeLessThan(zone.maxX);
    expect(target.z).toBeGreaterThan(zone.minZ);
    expect(target.z).toBeLessThan(zone.maxZ);
    expect(Math.hypot(target.x, target.z - 6)).toBeGreaterThan(2);
  });

  it('turns across the angle boundary by the shorter direction', () => {
    const turn = fishTargetTurn(0, 0, Math.PI - 0.1, { x: -4, z: -0.4 });
    expect(turn).toBeGreaterThan(0);
    expect(turn).toBeLessThan(0.5);
  });

  it('swims toward a destination without sustained circling', () => {
    let x = 0, z = 0, heading = Math.PI * 0.75, turnVelocity = 0;
    const target = { x: 5, z: 0 };
    for (let i = 0; i < 1200 && Math.hypot(target.x - x, target.z - z) > 0.85; i++) {
      const dt = 1 / 60;
      const turn = fishTargetTurn(x, z, heading, target, Math.sin(i * dt) * 0.12);
      turnVelocity += (turn - turnVelocity) * Math.min(1, dt * 3.8);
      heading = wrapAngleRad(heading + turnVelocity * dt);
      x += Math.cos(heading) * 0.34 * dt;
      z += Math.sin(heading) * 0.34 * dt;
    }
    expect(Math.hypot(target.x - x, target.z - z)).toBeLessThan(0.85);
  });
});
