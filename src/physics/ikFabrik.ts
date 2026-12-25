export type Vec3 = [number, number, number];

/**
 * Solves a 3D multi-joint chain using FABRIK (Forward And Backward Reaching Inverse Kinematics).
 * Preserves segment lengths while reaching `target` from a pinned `base` joint.
 */
export function solveFabrikChain(
  joints: readonly Vec3[],
  target: Vec3,
  lengths: readonly number[],
  iterations = 6,
): Vec3[] {
  const n = joints.length;
  if (n < 2) return joints.map((j) => [j[0], j[1], j[2]]);

  const out: Vec3[] = joints.map((j) => [j[0], j[1], j[2]]);
  const base: Vec3 = [out[0][0], out[0][1], out[0][2]];

  let totalLen = 0;
  for (let i = 0; i < lengths.length; i++) totalLen += lengths[i];

  const dxT = target[0] - base[0];
  const dyT = target[1] - base[1];
  const dzT = target[2] - base[2];
  const distToTarget = Math.hypot(dxT, dyT, dzT);

  // If target is out of reach, stretch straight toward target
  if (distToTarget >= totalLen && distToTarget > 0.0001) {
    const ux = dxT / distToTarget;
    const uy = dyT / distToTarget;
    const uz = dzT / distToTarget;
    for (let i = 0; i < n - 1; i++) {
      const len = lengths[i] ?? 0.5;
      out[i + 1] = [
        out[i][0] + ux * len,
        out[i][1] + uy * len,
        out[i][2] + uz * len,
      ];
    }
    return out;
  }

  for (let iter = 0; iter < iterations; iter++) {
    // Forward pass: pull end-effector to target
    out[n - 1] = [target[0], target[1], target[2]];
    for (let i = n - 2; i >= 0; i--) {
      const len = lengths[i] ?? 0.5;
      const vx = out[i][0] - out[i + 1][0];
      const vy = out[i][1] - out[i + 1][1];
      const vz = out[i][2] - out[i + 1][2];
      const d = Math.hypot(vx, vy, vz) || 0.0001;
      out[i] = [
        out[i + 1][0] + (vx / d) * len,
        out[i + 1][1] + (vy / d) * len,
        out[i + 1][2] + (vz / d) * len,
      ];
    }

    // Backward pass: re-pin base and propagate outward
    out[0] = [base[0], base[1], base[2]];
    for (let i = 0; i < n - 1; i++) {
      const len = lengths[i] ?? 0.5;
      const vx = out[i + 1][0] - out[i][0];
      const vy = out[i + 1][1] - out[i][1];
      const vz = out[i + 1][2] - out[i][2];
      const d = Math.hypot(vx, vy, vz) || 0.0001;
      out[i + 1] = [
        out[i][0] + (vx / d) * len,
        out[i][1] + (vy / d) * len,
        out[i][2] + (vz / d) * len,
      ];
    }
  }

  return out;
}
