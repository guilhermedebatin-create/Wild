export interface ClothOptions {
  cols: number;
  rows: number;
  width: number;
  height: number;
  origin: [number, number, number];
  gravity?: number;
  damping?: number;
  iterations?: number;
  pinLeftEdge?: boolean;
  pinTopLeft?: boolean;
}

export interface ClothStepParams {
  dt: number;
  time: number;
  windX: number;
  windY?: number;
  windZ: number;
  turbulence?: number;
  anchorOffsets?: Array<{ idx: number; x: number; y: number; z: number }>;
  anchorOrigin?: [number, number, number];
  dirX?: number;
  dirZ?: number;
}

interface Constraint {
  a: number;
  b: number;
  rest: number;
  stiffness: number;
}

export class ClothGrid {
  readonly cols: number;
  readonly rows: number;
  readonly count: number;
  readonly pos: Float32Array;
  readonly oldPos: Float32Array;
  readonly pinned: Uint8Array;
  readonly uvs: Float32Array;
  readonly indices: Uint16Array;
  readonly constraints: Constraint[] = [];
  readonly gravity: number;
  readonly damping: number;
  readonly iterations: number;

  private readonly restPositions: Float32Array;
  private initialized = false;

  constructor(opts: ClothOptions) {
    this.cols = Math.max(2, opts.cols);
    this.rows = Math.max(2, opts.rows);
    this.count = this.cols * this.rows;
    this.gravity = opts.gravity ?? -6.2;
    this.damping = opts.damping ?? 0.96;
    this.iterations = opts.iterations ?? 4;

    this.pos = new Float32Array(this.count * 3);
    this.oldPos = new Float32Array(this.count * 3);
    this.restPositions = new Float32Array(this.count * 3);
    this.pinned = new Uint8Array(this.count);
    this.uvs = new Float32Array(this.count * 2);

    const dx = opts.width / (this.cols - 1);
    const dy = opts.height / (this.rows - 1);

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const idx = r * this.cols + c;
        const x = opts.origin[0] + c * dx;
        const y = opts.origin[1] - r * dy;
        const z = opts.origin[2];

        this.pos[idx * 3] = x;
        this.pos[idx * 3 + 1] = y;
        this.pos[idx * 3 + 2] = z;
        this.oldPos[idx * 3] = x;
        this.oldPos[idx * 3 + 1] = y;
        this.oldPos[idx * 3 + 2] = z;
        this.restPositions[idx * 3] = c * dx;
        this.restPositions[idx * 3 + 1] = -r * dy;
        this.restPositions[idx * 3 + 2] = 0;

        this.uvs[idx * 2] = c / (this.cols - 1);
        this.uvs[idx * 2 + 1] = r / (this.rows - 1);

        if (opts.pinLeftEdge && c === 0) this.pinned[idx] = 1;
        else if (opts.pinTopLeft && c === 0 && r === 0) this.pinned[idx] = 1;
      }
    }

    const addConstraint = (a: number, b: number, stiffness: number) => {
      const ddx = this.pos[b * 3] - this.pos[a * 3];
      const ddy = this.pos[b * 3 + 1] - this.pos[a * 3 + 1];
      const ddz = this.pos[b * 3 + 2] - this.pos[a * 3 + 2];
      const rest = Math.hypot(ddx, ddy, ddz);
      if (rest > 1e-5) this.constraints.push({ a, b, rest, stiffness });
    };

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const idx = r * this.cols + c;
        if (c + 1 < this.cols) addConstraint(idx, idx + 1, 1.0);
        if (r + 1 < this.rows) addConstraint(idx, idx + this.cols, 1.0);
        if (c + 1 < this.cols && r + 1 < this.rows) {
          addConstraint(idx, idx + this.cols + 1, 0.72);
          addConstraint(idx + 1, idx + this.cols, 0.72);
        }
        if (c + 2 < this.cols) addConstraint(idx, idx + 2, 0.38);
        if (r + 2 < this.rows) addConstraint(idx, idx + this.cols * 2, 0.38);
      }
    }

    const triList: number[] = [];
    for (let r = 0; r < this.rows - 1; r++) {
      for (let c = 0; c < this.cols - 1; c++) {
        const i00 = r * this.cols + c;
        const i10 = i00 + 1;
        const i01 = i00 + this.cols;
        const i11 = i01 + 1;
        triList.push(i00, i01, i10, i10, i01, i11);
      }
    }
    this.indices = new Uint16Array(triList);
    this.initialized = true;
  }

  resetAt(origin: [number, number, number], dirX = 1, dirZ = 0): void {
    const len = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / len;
    const uz = dirZ / len;
    for (let i = 0; i < this.count; i++) {
      const rx = this.restPositions[i * 3];
      const ry = this.restPositions[i * 3 + 1];
      const x = origin[0] + ux * rx;
      const y = origin[1] + ry;
      const z = origin[2] + uz * rx;
      this.pos[i * 3] = x;
      this.pos[i * 3 + 1] = y;
      this.pos[i * 3 + 2] = z;
      this.oldPos[i * 3] = x;
      this.oldPos[i * 3 + 1] = y;
      this.oldPos[i * 3 + 2] = z;
    }
    this.initialized = true;
  }

  step(params: ClothStepParams): void {
    const dt = Math.max(0.001, Math.min(0.033, params.dt));
    const dt2 = dt * dt;
    const turb = params.turbulence ?? 0.35;

    if (params.anchorOrigin) {
      if (!this.initialized) {
        this.resetAt(params.anchorOrigin, params.dirX ?? 1, params.dirZ ?? 0);
      }
      const ax = params.anchorOrigin[0];
      const ay = params.anchorOrigin[1];
      const az = params.anchorOrigin[2];
      // Teleport guard if anchor jumped far (e.g. biome switch)
      const dxJump = ax - this.pos[0];
      const dyJump = ay - this.pos[1];
      const dzJump = az - this.pos[2];
      if (dxJump * dxJump + dyJump * dyJump + dzJump * dzJump > 9.0) {
        this.resetAt(params.anchorOrigin, params.dirX ?? 1, params.dirZ ?? 0);
      }
    }

    for (let i = 0; i < this.count; i++) {
      if (this.pinned[i]) continue;
      const ix = i * 3;
      const x = this.pos[ix];
      const y = this.pos[ix + 1];
      const z = this.pos[ix + 2];
      const vx = (x - this.oldPos[ix]) * this.damping;
      const vy = (y - this.oldPos[ix + 1]) * this.damping;
      const vz = (z - this.oldPos[ix + 2]) * this.damping;

      this.oldPos[ix] = x;
      this.oldPos[ix + 1] = y;
      this.oldPos[ix + 2] = z;

      const c = i % this.cols;
      const r = Math.floor(i / this.cols);
      const flutter = Math.sin(params.time * 7.5 + c * 1.15 + r * 0.8) * turb;
      const flutterZ = Math.cos(params.time * 6.2 + c * 0.95 - r * 0.6) * turb * 0.75;

      const ax = params.windX + flutter;
      const ay = this.gravity + (params.windY ?? 0) + flutter * 0.35;
      const az = params.windZ + flutterZ;

      this.pos[ix] = x + vx + ax * dt2;
      this.pos[ix + 1] = y + vy + ay * dt2;
      this.pos[ix + 2] = z + vz + az * dt2;
    }

    const applyPinTargets = () => {
      if (params.anchorOrigin) {
        const ax = params.anchorOrigin[0];
        const ay = params.anchorOrigin[1];
        const az = params.anchorOrigin[2];
        const ux = params.dirX ?? 1;
        const uz = params.dirZ ?? 0;
        const uLen = Math.hypot(ux, uz) || 1;
        const nx = ux / uLen;
        const nz = uz / uLen;
        for (let i = 0; i < this.count; i++) {
          if (!this.pinned[i]) continue;
          const rx = this.restPositions[i * 3];
          const ry = this.restPositions[i * 3 + 1];
          this.pos[i * 3] = ax + nx * rx;
          this.pos[i * 3 + 1] = ay + ry;
          this.pos[i * 3 + 2] = az + nz * rx;
        }
      }
      if (params.anchorOffsets) {
        for (const a of params.anchorOffsets) {
          this.pos[a.idx * 3] = a.x;
          this.pos[a.idx * 3 + 1] = a.y;
          this.pos[a.idx * 3 + 2] = a.z;
        }
      }
    };

    applyPinTargets();

    for (let it = 0; it < this.iterations; it++) {
      for (let k = 0; k < this.constraints.length; k++) {
        const ct = this.constraints[k];
        const ia = ct.a * 3;
        const ib = ct.b * 3;
        const dx = this.pos[ib] - this.pos[ia];
        const dy = this.pos[ib + 1] - this.pos[ia + 1];
        const dz = this.pos[ib + 2] - this.pos[ia + 2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 1e-6) continue;
        const diff = ((dist - ct.rest) / dist) * ct.stiffness;
        const pinA = this.pinned[ct.a] === 1;
        const pinB = this.pinned[ct.b] === 1;
        if (pinA && pinB) continue;
        if (pinA) {
          this.pos[ib] -= dx * diff;
          this.pos[ib + 1] -= dy * diff;
          this.pos[ib + 2] -= dz * diff;
        } else if (pinB) {
          this.pos[ia] += dx * diff;
          this.pos[ia + 1] += dy * diff;
          this.pos[ia + 2] += dz * diff;
        } else {
          const half = diff * 0.5;
          this.pos[ia] += dx * half;
          this.pos[ia + 1] += dy * half;
          this.pos[ia + 2] += dz * half;
          this.pos[ib] -= dx * half;
          this.pos[ib + 1] -= dy * half;
          this.pos[ib + 2] -= dz * half;
        }
      }
      applyPinTargets();
    }
  }
}
