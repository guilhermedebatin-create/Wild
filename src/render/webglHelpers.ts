import type { GameState, RewardSkinDef, Species } from '../types';
import { resolvePbrMaterial, type PbrMaterialName, type PbrMaterialVec } from './pbrMaterials';
import { resolveSurfaceMode, type SurfaceModeName } from './surfaceEffects';
import { drawFractalLightning } from './fractalLightning';

export interface GlMesh {
  vboPos: WebGLBuffer;
  vboNorm: WebGLBuffer;
  vboUv: WebGLBuffer;
  vboEm: WebGLBuffer;
  vboWind?: WebGLBuffer;
  vboAo?: WebGLBuffer;
  vboColor?: WebGLBuffer;
  vboFishFlex?: WebGLBuffer;
  count: number;
}

export interface ShaderLocs {
  uModel: WebGLUniformLocation | null;
  uView?: WebGLUniformLocation | null;
  uProj?: WebGLUniformLocation | null;
  uCamPos?: WebGLUniformLocation | null;
  uAlpha: WebGLUniformLocation | null;
  uAlphaTest?: WebGLUniformLocation | null;
  uWaveAmp: WebGLUniformLocation | null;
  uUvOffset: WebGLUniformLocation | null;
  uTintColor: WebGLUniformLocation | null;
  uWaterMode?: WebGLUniformLocation | null;
  uFishAnim?: WebGLUniformLocation | null;
  uMatPbr?: WebGLUniformLocation | null;
  uTex: WebGLUniformLocation | null;
  uTime?: WebGLUniformLocation | null;
  uPs1Snap?: WebGLUniformLocation | null;
  uDither?: WebGLUniformLocation | null;
  uWatercolor?: WebGLUniformLocation | null;
  uRealismLevel?: WebGLUniformLocation | null;
  uPlanetCurve?: WebGLUniformLocation | null;
  uCurveCenter?: WebGLUniformLocation | null;
  uWindParams?: WebGLUniformLocation | null;
  uWindGust?: WebGLUniformLocation | null;
  uPlayerPush?: WebGLUniformLocation | null;
  uSunDir?: WebGLUniformLocation | null;
  uSunColor?: WebGLUniformLocation | null;
  uAmbientColor?: WebGLUniformLocation | null;
  uSkyBounceColor?: WebGLUniformLocation | null;
  uGroundBounceColor?: WebGLUniformLocation | null;
  uFogColor?: WebGLUniformLocation | null;
  uFogStart?: WebGLUniformLocation | null;
  uFogEnd?: WebGLUniformLocation | null;
  uLanternPos?: WebGLUniformLocation | null;
  uLanternColor?: WebGLUniformLocation | null;
  uCampfirePos?: WebGLUniformLocation | null;
  uCampfireColor?: WebGLUniformLocation | null;
  uExtraLightPos?: WebGLUniformLocation | null;
  uExtraLightColor?: WebGLUniformLocation | null;
  uCloudParams?: WebGLUniformLocation | null;
  uCloudQuality?: WebGLUniformLocation | null;
  uGpuPWeather?: WebGLUniformLocation | null;
  uShadowTex?: WebGLUniformLocation | null;
  uLightVP?: WebGLUniformLocation | null;
  uShadowStrength?: WebGLUniformLocation | null;
  uClipY?: WebGLUniformLocation | null;
  uReflTex?: WebGLUniformLocation | null;
  uReflStrength?: WebGLUniformLocation | null;
  uResolution?: WebGLUniformLocation | null;
  uSceneTex?: WebGLUniformLocation | null;
  uBloomTex?: WebGLUniformLocation | null;
  uBloomStrength?: WebGLUniformLocation | null;
  uPostParams?: WebGLUniformLocation | null;
  uSunScreenPos?: WebGLUniformLocation | null;
  uWfScreenPos?: WebGLUniformLocation | null;
  uBlurDir?: WebGLUniformLocation | null;
  uSurfaceMode?: WebGLUniformLocation | null;
  aPos: number;
  aNormal: number;
  aUv: number;
  aEmissive: number;
  aWind?: number;
  aAo?: number;
  aColor?: number;
  aFishFlex?: number;
  aInstCol0?: number;
  aInstCol1?: number;
  aInstCol2?: number;
  aInstCol3?: number;
  aInstTint?: number;
  aPOrigin?: number;
  aPVel?: number;
  aPMeta?: number;
  aPColor?: number;
}

export interface RenderContext {
  gl: WebGLRenderingContext;
  mainProg: WebGLProgram;
  waterProg: WebGLProgram | null;
  cloudProg?: WebGLProgram | null;
  instProg?: WebGLProgram | null;
  gpuParticleProg?: WebGLProgram | null;
  shadowProg?: WebGLProgram | null;
  brightProg?: WebGLProgram | null;
  blurProg?: WebGLProgram | null;
  compositeProg?: WebGLProgram | null;
  loc: ShaderLocs;
  waterLoc: ShaderLocs | null;
  cloudLoc?: ShaderLocs | null;
  instLoc?: ShaderLocs | null;
  gpuParticleLoc?: ShaderLocs | null;
  shadowLoc?: ShaderLocs | null;
  brightLoc?: ShaderLocs | null;
  blurLoc?: ShaderLocs | null;
  compositeLoc?: ShaderLocs | null;
  instExt?: ANGLE_instanced_arrays | null;
  M: {
    id: () => number[];
    mul: (a: number[], b: number[]) => number[];
    tr: (x: number, y: number, z: number) => number[];
    rx: (a: number) => number[];
    ry: (a: number) => number[];
    rz: (a: number) => number[];
    sc: (x: number, y: number, z: number) => number[];
  };
  meshes: {
    fishModels?: Record<
      string,
      {
        main: GlMesh;
        parts?: Array<{
          mesh: GlMesh;
          pivot?: [number, number, number];
          kind: string;
          speed?: number;
          amp?: number;
          axis?: string;
          phase?: number;
          tint?: [number, number, number];
        }>;
      }
    >;
    dynLine: GlMesh;
    rodReelQuad?: GlMesh;
    skyQuad?: GlMesh;
    splashRing?: GlMesh;
  };
  tex: {
    fishAtlas?: WebGLTexture;
    rods?: Record<string, { shaft: WebGLTexture; reel0: WebGLTexture; reel1: WebGLTexture }>;
    lantern: WebGLTexture;
    robotCore: WebGLTexture;
    glowOrb: WebGLTexture;
    ring: WebGLTexture;
  };
  game: GameState;
  REWARD_SKINS: RewardSkinDef[];
  getFpMode: () => boolean;
  isOctopusArena: () => boolean;
  sampleWaterCurrent: (biome: string, x: number, z: number, t: number) => unknown;
  computeLineCatenary: (
    a: [number, number, number],
    b: [number, number, number],
    opts: Record<string, unknown>,
  ) => { points: Array<[number, number, number]> };
  getArtifactDef?: (id: string) => { vfx?: Record<string, unknown> } | null;
  getEquippedActiveArtifactSlots?: () => Array<{ slotIdx: number; art?: { vfx?: Record<string, unknown> } }>;
}

export function drawMesh(
  ctx: RenderContext,
  m: GlMesh,
  tImg: WebGLTexture,
  mat: number[] | Float32Array,
  alpha = 1,
  alphaTest = 0,
  wave = 0,
  uvOff: [number, number] = [0, 0],
  tint: [number, number, number] = [1, 1, 1],
  waterMode = 0,
  fishAnim: [number, number, number, number] | null = null,
  pbr?: PbrMaterialName | PbrMaterialVec | null,
  surfaceMode?: SurfaceModeName | number | null,
): void {
  const { gl, mainProg, waterProg, loc, waterLoc } = ctx;
  const useW = waterMode > 0.5 && waterMode < 3.5 && Boolean(waterProg) && Boolean(waterLoc);
  const L = useW && waterLoc ? waterLoc : loc;
  if (useW && waterProg) gl.useProgram(waterProg);
  gl.uniformMatrix4fv(L.uModel, false, mat);
  gl.uniform1f(L.uAlpha, alpha);
  if (L.uAlphaTest !== undefined && L.uAlphaTest !== null) gl.uniform1f(L.uAlphaTest, alphaTest);
  gl.uniform1f(L.uWaveAmp, wave);
  gl.uniform2f(L.uUvOffset, uvOff[0], uvOff[1]);
  gl.uniform3f(L.uTintColor, tint[0], tint[1], tint[2]);
  if (L.uWaterMode !== undefined && L.uWaterMode !== null) gl.uniform1f(L.uWaterMode, waterMode);
  if (L.uSurfaceMode !== undefined && L.uSurfaceMode !== null) {
    gl.uniform1f(L.uSurfaceMode, resolveSurfaceMode(surfaceMode));
  }
  if (L.uMatPbr !== undefined && L.uMatPbr !== null) {
    const pv = resolvePbrMaterial(pbr);
    gl.uniform4f(L.uMatPbr, pv[0], pv[1], pv[2], pv[3]);
  }
  if (L.uFishAnim !== undefined && L.uFishAnim !== null) {
    if (fishAnim) gl.uniform4f(L.uFishAnim, fishAnim[0] || 0, fishAnim[1] || 0, fishAnim[2] || 0, fishAnim[3] || 0);
    else gl.uniform4f(L.uFishAnim, 0, 0, 0, 0);
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tImg);
  gl.uniform1i(L.uTex, 0);
  const bind = (b: WebGLBuffer, l: number, s: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
  };
  bind(m.vboPos, L.aPos, 3);
  bind(m.vboNorm, L.aNormal, 3);
  bind(m.vboUv, L.aUv, 2);
  bind(m.vboEm, L.aEmissive, 1);
  if (L.aWind !== undefined && L.aWind >= 0) {
    if (m.vboWind) bind(m.vboWind, L.aWind, 1);
    else {
      gl.disableVertexAttribArray(L.aWind);
      gl.vertexAttrib1f(L.aWind, 0.0);
    }
  }
  if (L.aAo !== undefined && L.aAo >= 0) {
    if (m.vboAo) bind(m.vboAo, L.aAo, 1);
    else {
      gl.disableVertexAttribArray(L.aAo);
      gl.vertexAttrib1f(L.aAo, 1.0);
    }
  }
  if (L.aColor !== undefined && L.aColor >= 0) {
    if (m.vboColor) bind(m.vboColor, L.aColor, 3);
    else {
      gl.disableVertexAttribArray(L.aColor);
      gl.vertexAttrib3f(L.aColor, 1.0, 1.0, 1.0);
    }
  }
  if (L.aFishFlex !== undefined && L.aFishFlex >= 0) {
    if (m.vboFishFlex) bind(m.vboFishFlex, L.aFishFlex, 1);
    else {
      gl.disableVertexAttribArray(L.aFishFlex);
      gl.vertexAttrib1f(L.aFishFlex, 0.0);
    }
  }
  gl.drawArrays(gl.TRIANGLES, 0, m.count);
  if (useW) gl.useProgram(mainProg);
}

export interface DrawFishOpts {
  alpha?: number;
  tint?: [number, number, number];
  flexAmp?: number;
  flexFreq?: number;
  flexPhase?: number;
  arch?: number;
  t?: number;
  thrashK?: number;
  jawOpen?: number;
  wingFlap?: number;
  spinPhase?: number;
  swingPhase?: number;
  pbr?: PbrMaterialName | PbrMaterialVec;
}

export function drawFish3D(
  ctx: RenderContext,
  sp: Species | null | undefined,
  mat: number[],
  opts: DrawFishOpts = {},
): boolean {
  const { M, meshes, tex } = ctx;
  const models = meshes.fishModels;
  const fm = models && sp && (models[sp.id] || models._default);
  const atlas = tex.fishAtlas;
  if (!fm || !fm.main || !atlas) return false;
  const alpha = opts.alpha !== undefined ? opts.alpha : 1.0;
  const tint: [number, number, number] = opts.tint || [1, 1, 1];
  const fishPbr = opts.pbr || 'fish';
  const fAnim: [number, number, number, number] = [
    opts.flexAmp || 0,
    opts.flexFreq || 0,
    opts.flexPhase || 0,
    opts.arch || 0,
  ];
  drawMesh(ctx, fm.main, atlas, mat, alpha, 0, 0, [0, 0], tint, 0, fAnim, fishPbr);
  if (fm.parts && fm.parts.length) {
    const tNow = opts.t || 0;
    const thrashK = opts.thrashK || 0;
    fm.parts.forEach((pt) => {
      if (!pt || !pt.mesh) return;
      const [px, py, pz] = pt.pivot || [0, 0, 0];
      let local = M.id();
      const k = pt.kind;
      if (k === 'jaw') {
        const jAng =
          opts.jawOpen !== undefined
            ? opts.jawOpen
            : 0.06 +
              Math.max(0, Math.sin(tNow * (pt.speed || 3.4) + thrashK * 4.0)) * (pt.amp || 0.24) +
              thrashK * 0.2;
        local = M.mul(M.tr(px, py, pz), M.mul(M.rz(-jAng), M.tr(-px, -py, -pz)));
      } else if (k === 'wingL' || k === 'wingR') {
        const sign = k === 'wingL' ? 1 : -1;
        const flap =
          opts.wingFlap !== undefined
            ? opts.wingFlap
            : Math.sin(tNow * (pt.speed || 4.2) + (opts.flexPhase || 0)) * (pt.amp || 0.26);
        local = M.mul(M.tr(px, py, pz), M.mul(M.rx(sign * flap), M.tr(-px, -py, -pz)));
      } else if (k === 'gear' || k === 'turbine') {
        const ang = (opts.spinPhase !== undefined ? opts.spinPhase : tNow * (pt.speed || 2.8)) * (1 + thrashK * 1.2);
        const rotM = pt.axis === 'z' ? M.rz(ang) : pt.axis === 'y' ? M.ry(ang) : M.rx(ang);
        local = M.mul(M.tr(px, py, pz), M.mul(rotM, M.tr(-px, -py, -pz)));
      } else if (k === 'lantern' || k === 'clapper') {
        const ph = (opts.swingPhase !== undefined ? opts.swingPhase : tNow * (pt.speed || 3.2)) + thrashK * 2.5;
        const rz = Math.sin(ph) * (pt.amp || 0.34) * (1 + thrashK * 0.8);
        const rx = Math.cos(ph * 0.72) * (pt.amp || 0.22);
        local = M.mul(M.tr(px, py, pz), M.mul(M.rz(rz), M.mul(M.rx(rx), M.tr(-px, -py, -pz))));
      } else if (k === 'barbelL' || k === 'barbelR') {
        const sign = k === 'barbelL' ? 1 : -1;
        const sw = Math.sin(tNow * (pt.speed || 4.8) + sign * 1.1) * (pt.amp || 0.24) * (1 + thrashK);
        local = M.mul(M.tr(px, py, pz), M.mul(M.ry(sw), M.mul(M.rz(sw * 0.5), M.tr(-px, -py, -pz))));
      } else if (k === 'valve') {
        const lift = Math.max(0, Math.sin(tNow * (pt.speed || 3.8) + (pt.phase || 0))) * (pt.amp || 0.045) * (1 + thrashK);
        local = M.tr(0, lift, 0);
      }
      const pTint: [number, number, number] = pt.tint
        ? [tint[0] * pt.tint[0], tint[1] * pt.tint[1], tint[2] * pt.tint[2]]
        : tint;
      const partPbr: PbrMaterialName | PbrMaterialVec =
        k === 'gear' || k === 'turbine' || k === 'valve'
          ? 'brass'
          : k === 'lantern' || k === 'clapper'
            ? 'metal'
            : fishPbr;
      drawMesh(ctx, pt.mesh, atlas, M.mul(mat, local), alpha, 0, 0, [0, 0], pTint, 0, fAnim, partPbr);
    });
  }
  return true;
}

export function drawRodLine(
  ctx: RenderContext,
  hx: number,
  hy: number,
  hz: number,
  tx: number,
  ty: number,
  tz: number,
  bend = 0.25,
  taut = false,
  rodTint: [number, number, number] = [1, 1, 1],
  lineVib = 0,
  lineTint: [number, number, number] = [1, 1, 1],
  camEye: [number, number, number] = [0, 2, 5],
  tNow = 0,
): void {
  const { gl, loc, M, meshes, tex, game, REWARD_SKINS } = ctx;
  const fpMode = ctx.getFpMode();
  const rodAsset = (tex.rods && tex.rods[game.equippedRod.id]) || null;
  const isRune = game.equippedRod.id === 'rune';
  const segs = 8;
  const verts: number[] = [];
  const uvs: number[] = [];
  const ems: number[] = [];

  const cx = (hx + tx) * 0.5;
  const cy = Math.max(hy, ty) + bend;
  const cz = (hz + tz) * 0.5;
  const evalRod = (u: number): [number, number, number] => {
    const iu = 1 - u;
    return [
      iu * iu * hx + 2 * iu * u * cx + u * u * tx,
      iu * iu * hy + 2 * iu * u * cy + u * u * ty,
      iu * iu * hz + 2 * iu * u * cz + u * u * tz,
    ];
  };
  const evalTan = (u: number): [number, number, number] => {
    const dx = 2 * (1 - u) * (cx - hx) + 2 * u * (tx - cx);
    const dy = 2 * (1 - u) * (cy - hy) + 2 * u * (ty - cy);
    const dz = 2 * (1 - u) * (cz - hz) + 2 * u * (tz - cz);
    const l = Math.hypot(dx, dy, dz) || 1;
    return [dx / l, dy / l, dz / l];
  };
  const sideOf = (p: [number, number, number], tan: [number, number, number]): [number, number, number] => {
    const vx = camEye[0] - p[0];
    const vy = camEye[1] - p[1];
    const vz = camEye[2] - p[2];
    const sx = vy * tan[2] - vz * tan[1];
    const sy = vz * tan[0] - vx * tan[2];
    const sz = vx * tan[1] - vy * tan[0];
    const sl = Math.hypot(sx, sy, sz) || 1;
    return [sx / sl, sy / sl, sz / sl];
  };

  const baseW = fpMode ? 0.062 : 0.092;
  const tipW = fpMode ? 0.018 : 0.028;
  const emVal = isRune ? 1.0 : 0.0;
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs;
    const u1 = (i + 1) / segs;
    const p0 = evalRod(u0);
    const p1 = evalRod(u1);
    const s0 = sideOf(p0, evalTan(u0));
    const s1 = sideOf(p1, evalTan(u1));
    const w0 = baseW * (1 - u0) + tipW * u0;
    const w1 = baseW * (1 - u1) + tipW * u1;

    const a = [p0[0] - s0[0] * w0, p0[1] - s0[1] * w0, p0[2] - s0[2] * w0];
    const b = [p0[0] + s0[0] * w0, p0[1] + s0[1] * w0, p0[2] + s0[2] * w0];
    const c = [p1[0] + s1[0] * w1, p1[1] + s1[1] * w1, p1[2] + s1[2] * w1];
    const d = [p1[0] - s1[0] * w1, p1[1] - s1[1] * w1, p1[2] - s1[2] * w1];

    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    uvs.push(u0, 1, u0, 0, u1, 0, u0, 1, u1, 0, u1, 1);
    for (let k = 0; k < 6; k++) ems.push(emVal);
  }

  const fightMouthPos = game.fightMouthPos as { x: number; y: number; z: number } | undefined;
  const lureObj = game.lure as { x: number; y: number; z: number };
  const fight = game.fight as Record<string, unknown>;
  const useMouth = game.state === 'FIGHTING' && Boolean(fightMouthPos);
  const lx = useMouth && fightMouthPos ? fightMouthPos.x : lureObj.x;
  const ly = useMouth && fightMouthPos ? fightMouthPos.y : lureObj.y;
  const lz = useMouth && fightMouthPos ? fightMouthPos.z : lureObj.z;
  const lineSegs = 6;
  const lineCur =
    game.state === 'FISHING' || game.state === 'FAKE_BITE'
      ? ctx.sampleWaterCurrent(game.biome, lx, lz, tNow)
      : null;
  const cat = ctx.computeLineCatenary([tx, ty, tz], [lx, ly, lz], {
    taut: taut || Boolean(game.reeling),
    tension: game.state === 'FIGHTING' ? (fight.tension as number) || 0 : game.reeling ? 32 : 0,
    lineVib,
    current: lineCur,
    tNow,
    segs: lineSegs,
  });
  const eqActives = ctx.getEquippedActiveArtifactSlots ? ctx.getEquippedActiveArtifactSlots() : [];
  const activeArt =
    ctx.getArtifactDef && fight.activeArtifactId
      ? ctx.getArtifactDef(fight.activeArtifactId as string)
      : eqActives[0]?.art || null;
  const artVfx = (activeArt && activeArt.vfx) || {};
  const shockActive =
    game.state === 'FIGHTING' && (((fight.shockLineTimer as number) || 0) > 0 || ((fight.stunTimer as number) || 0) > 0);
  const shockZap = game.state === 'FIGHTING' && ((fight.shockLineTimer as number) || 0) > 0;
  const jAmp = shockZap ? ((artVfx.jitter as number) || 0.055) : 0;
  for (let i = 0; i < lineSegs; i++) {
    const p0: [number, number, number] = [...cat.points[i]];
    const p1: [number, number, number] = [...cat.points[i + 1]];
    if (shockZap) {
      if (i > 0) {
        p0[0] += Math.sin(tNow * 68 + i * 2.7) * jAmp;
        p0[1] += Math.cos(tNow * 74 + i * 3.1) * (jAmp * 0.82);
        p0[2] += Math.sin(tNow * 61 + i * 1.9) * jAmp;
      }
      if (i + 1 < lineSegs) {
        p1[0] += Math.sin(tNow * 68 + (i + 1) * 2.7) * jAmp;
        p1[1] += Math.cos(tNow * 74 + (i + 1) * 3.1) * (jAmp * 0.82);
        p1[2] += Math.sin(tNow * 61 + (i + 1) * 1.9) * jAmp;
      }
    }
    verts.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
    uvs.push(0.5, 0.5, 0.5, 0.5);
    ems.push(shockActive ? 1.0 : 0, shockActive ? 1.0 : 0);
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboPos);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboUv);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboEm);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ems), gl.DYNAMIC_DRAW);

  gl.uniformMatrix4fv(loc.uModel, false, M.id());
  gl.uniform1f(loc.uAlpha, 1);
  if (loc.uAlphaTest !== undefined && loc.uAlphaTest !== null) gl.uniform1f(loc.uAlphaTest, rodAsset ? 1 : 0);
  gl.uniform1f(loc.uWaveAmp, 0);
  gl.uniform2f(loc.uUvOffset, 0, 0);
  if (loc.uWaterMode !== undefined && loc.uWaterMode !== null) gl.uniform1f(loc.uWaterMode, 0);
  if (loc.uFishAnim !== undefined && loc.uFishAnim !== null) gl.uniform4f(loc.uFishAnim, 0, 0, 0, 0);
  const rodSkin = game.equippedSkins?.rod ? REWARD_SKINS.find((s) => s.id === game.equippedSkins.rod) : null;
  if (rodAsset) {
    const rt = rodSkin && rodSkin.tint ? rodSkin.tint : [1, 1, 1];
    gl.uniform3f(loc.uTintColor, rt[0], rt[1], rt[2]);
  } else {
    const rt = rodSkin && rodSkin.tint ? rodSkin.tint : [1, 1, 1];
    gl.uniform3f(loc.uTintColor, rodTint[0] * rt[0], rodTint[1] * rt[1], rodTint[2] * rt[2]);
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, rodAsset ? rodAsset.shaft : tex.lantern);
  const bind = (b: WebGLBuffer, l: number, s: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
  };
  bind(meshes.dynLine.vboPos, loc.aPos, 3);
  bind(meshes.dynLine.vboNorm, loc.aNormal, 3);
  bind(meshes.dynLine.vboUv, loc.aUv, 2);
  bind(meshes.dynLine.vboEm, loc.aEmissive, 1);
  if (loc.aWind !== undefined && loc.aWind >= 0) {
    gl.disableVertexAttribArray(loc.aWind);
    gl.vertexAttrib1f(loc.aWind, 0.0);
  }
  if (loc.aAo !== undefined && loc.aAo >= 0) {
    gl.disableVertexAttribArray(loc.aAo);
    gl.vertexAttrib1f(loc.aAo, 1.0);
  }
  if (loc.aColor !== undefined && loc.aColor >= 0) {
    gl.disableVertexAttribArray(loc.aColor);
    gl.vertexAttrib3f(loc.aColor, 1.0, 1.0, 1.0);
  }
  if (loc.aFishFlex !== undefined && loc.aFishFlex >= 0) {
    gl.disableVertexAttribArray(loc.aFishFlex);
    gl.vertexAttrib1f(loc.aFishFlex, 0.0);
  }
  gl.drawArrays(gl.TRIANGLES, 0, segs * 6);

  const boss = game.boss as { phase?: string } | undefined;
  const bossReeling = ctx.isOctopusArena() && boss?.phase === 'REELING_TENTACLE';
  if ((game.state !== 'IDLE' && game.state !== 'CHARGING' && game.state !== 'SHOWCASE') || bossReeling) {
    if (loc.uAlphaTest !== undefined && loc.uAlphaTest !== null) gl.uniform1f(loc.uAlphaTest, 0);
    gl.bindTexture(gl.TEXTURE_2D, shockActive ? tex.robotCore : tex.lantern);
    const baseLineTint = rodSkin && rodSkin.lineTint ? rodSkin.lineTint : lineTint;
    const effLineTint = shockActive
      ? (artVfx.lineTint as number[]) || [0.35, 0.98, 1.0]
      : game.state === 'FIGHTING' && fight.artifactCharging
        ? (artVfx.chargeLineTint as number[]) || [1.0, 0.92, 0.35]
        : baseLineTint;
    gl.uniform3f(loc.uTintColor, effLineTint[0], effLineTint[1], effLineTint[2]);
    gl.drawArrays(gl.LINES, segs * 6, lineSegs * 2);
    if (shockZap) {
      gl.uniformMatrix4fv(loc.uModel, false, M.tr(0.025 * Math.sin(tNow * 80), 0.025, 0.025 * Math.cos(tNow * 80)));
      gl.drawArrays(gl.LINES, segs * 6, lineSegs * 2);
      drawFractalLightning(
        ctx,
        [cat.points[0][0], cat.points[0][1], cat.points[0][2]],
        [tx, ty, tz],
        [camEye[0], camEye[1], camEye[2]],
        {
          generations: 4,
          displacement: 0.42,
          branchChance: 0.45,
          seed: Math.floor(tNow * 24) + 1,
          thickness: 0.036,
          color: (artVfx.lineTint as [number, number, number]) || [0.55, 0.96, 1.0],
        },
      );
    }
  }

  if (rodAsset && meshes.rodReelQuad) {
    const reelSpinning =
      Boolean(game.reeling) || game.state === 'CASTING' || (game.state === 'FIGHTING' && fight.fishDir !== 0);
    const reelTex = reelSpinning && Math.floor(tNow * 14) % 2 === 1 ? rodAsset.reel1 : rodAsset.reel0;
    const hiltP = evalRod(0.14);
    const rYaw = Math.atan2(camEye[0] - hiltP[0], camEye[2] - hiltP[2]);
    const rSc = fpMode ? 0.56 : 0.72;
    const rMat = M.mul(M.tr(hiltP[0], hiltP[1], hiltP[2]), M.mul(M.ry(rYaw), M.sc(rSc, rSc, 1)));
    drawMesh(ctx, meshes.rodReelQuad, reelTex, rMat, 1, 1, 0, [0, 0], [1, 1, 1]);

    if (eqActives.length > 0 && meshes.skyQuad) {
      const cds = Array.isArray(fight.artifactSlotCds) ? (fight.artifactSlotCds as number[]) : [0, 0, 0];
      const anyReady = eqActives.some((s) => (cds[s.slotIdx] || 0) <= 0);
      const glowCol = (
        game.state === 'FIGHTING' && fight.artifactCharging
          ? (artVfx.chargeLineTint as number[]) || [1.0, 0.92, 0.35]
          : (artVfx.reelGlow as number[]) || [0.35, 0.96, 1.0]
      ) as [number, number, number];
      const gAlpha =
        game.state === 'FIGHTING' && (fight.artifactCharging || ((fight.shockLineTimer as number) || 0) > 0)
          ? 0.68 + 0.28 * Math.sin(tNow * 24.0)
          : anyReady
            ? 0.28 + 0.14 * Math.sin(tNow * 4.5)
            : 0.08;
      const gSc = game.state === 'FIGHTING' && fight.artifactCharging ? 0.42 : 0.28;
      const orbMat = M.mul(M.tr(hiltP[0], hiltP[1] + 0.04, hiltP[2]), M.mul(M.ry(rYaw), M.sc(gSc, gSc, 1)));
      drawMesh(ctx, meshes.skyQuad, tex.glowOrb, orbMat, gAlpha, 1, 0, [0, 0], glowCol);
    }

    if (
      game.state === 'FIGHTING' &&
      fight.fishDir === 0 &&
      !fight.heavyDive &&
      !fight.runicShock &&
      !fight.armorBrace &&
      Math.abs((game.rodTilt as number) || 0) <= 0.36 &&
      meshes.splashRing
    ) {
      const ringPulse = 0.56 + 0.24 * Math.sin(tNow * 9.0);
      const ringSc = (fpMode ? 0.36 : 0.48) * (0.94 + 0.08 * Math.sin(tNow * 9.0));
      const dirC = [camEye[0] - hiltP[0], camEye[1] - hiltP[1], camEye[2] - hiltP[2]];
      const dL = Math.hypot(dirC[0], dirC[1], dirC[2]) || 1;
      const gMat = M.mul(
        M.tr(hiltP[0] + (dirC[0] / dL) * 0.04, hiltP[1] + (dirC[1] / dL) * 0.04, hiltP[2] + (dirC[2] / dL) * 0.04),
        M.mul(M.ry(rYaw), M.mul(M.rx(Math.PI * 0.5), M.sc(ringSc, ringSc, ringSc))),
      );
      drawMesh(ctx, meshes.splashRing, tex.ring, gMat, ringPulse, 0, 0, [0, 0], [0.22, 1.0, 0.54]);
    }
  }
}
