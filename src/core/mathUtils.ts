export function wrapAngleRad(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function lerpAngle(a: number, b: number, k: number): number {
  const d = ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  return a + d * k;
}

export function resolveHeroViewDir(
  dirX: number,
  dirZ: number,
  billA: number,
): { viewDir: 'FRONT' | 'BACK' | 'SIDE'; scaleX: number } {
  const dl = Math.hypot(dirX || 0, dirZ || 0);
  const ux = dl > 1e-4 ? dirX / dl : -1;
  const uz = dl > 1e-4 ? dirZ / dl : 0;
  const toCamX = Math.sin(billA);
  const toCamZ = Math.cos(billA);
  const scrRightX = Math.cos(billA);
  const scrRightZ = -Math.sin(billA);
  const dotCam = ux * toCamX + uz * toCamZ;
  const dotRight = ux * scrRightX + uz * scrRightZ;
  if (Math.abs(dotCam) >= Math.abs(dotRight)) {
    return { viewDir: dotCam >= 0 ? 'FRONT' : 'BACK', scaleX: 1 };
  }
  return { viewDir: 'SIDE', scaleX: dotRight > 0 ? -1 : 1 };
}
