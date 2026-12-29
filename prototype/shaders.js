window.WildApp = window.WildApp || {};

(function () {
  const VS_SOURCE = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec2 aUv;
    attribute float aEmissive;
    attribute float aWind;
    attribute float aAo;
    attribute vec3 aColor;
    attribute float aFishFlex;

    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    uniform float uPs1Snap;
    uniform float uTime;
    uniform float uWaveAmp;
    uniform vec2 uUvOffset;
    uniform float uPlanetCurve;
    uniform vec2 uCurveCenter;
    uniform vec3 uWindParams;
    uniform float uWindGust;
    uniform vec4 uPlayerPush;
    uniform vec4 uTreeImpulse;
    uniform vec4 uFishAnim;
    uniform sampler2D uWaterFieldTex;
    uniform vec4 uWaterFieldBounds;
    uniform float uUseVertexWater;
    uniform float uSurfaceMode;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;
    varying float vAo;
    varying vec3 vColor;
    varying float vRawY;

    void main() {
      vec3 pos = aPos;
      if (uSurfaceMode > 3.5 && uSurfaceMode < 4.5) {
        float dispAmp = uPs1Snap > 1.5 ? 0.028 : 0.068;
        float ridge = sin(pos.x * 1.85 + pos.z * 1.35) * cos(pos.y * 2.1 - pos.x * 0.95) * 0.65
                    + sin(pos.z * 3.4 - pos.y * 2.7) * 0.35;
        vec3 nSafe = length(aNormal) > 0.01 ? normalize(aNormal) : vec3(0.0, 1.0, 0.0);
        pos += nSafe * (ridge * dispAmp);
      }
      if (aFishFlex > 0.001 && abs(uFishAnim.x) > 0.0001) {
        float wPhase = uFishAnim.z - aFishFlex * 3.6;
        pos.z += sin(wPhase) * uFishAnim.x * aFishFlex;
        pos.y += cos(wPhase * 0.5) * uFishAnim.w * aFishFlex;
      }
      if (uWaveAmp > 0.0) {
        vec4 wBase = uModel * vec4(pos, 1.0);
        float wWind = 0.55 + clamp(uWindParams.x, 0.0, 2.0) * 0.65;
        float ps1Damp = uPs1Snap > 1.5 ? 0.42 : 1.0;
        float gScale = clamp(uWaveAmp / 0.05, 0.35, 1.6) * wWind * ps1Damp;
        vec2 gDirs[4];
        gDirs[0] = vec2(0.82, 0.57);
        gDirs[1] = vec2(-0.60, 0.80);
        gDirs[2] = vec2(0.35, -0.94);
        gDirs[3] = vec2(-0.91, -0.41);
        float gSteep[4];
        gSteep[0] = 0.16; gSteep[1] = 0.13; gSteep[2] = 0.10; gSteep[3] = 0.08;
        float gLen[4];
        gLen[0] = 5.4; gLen[1] = 3.6; gLen[2] = 2.3; gLen[3] = 1.5;
        float gSpd[4];
        gSpd[0] = 1.05; gSpd[1] = 1.25; gSpd[2] = 1.45; gSpd[3] = 1.70;
        for (int gi = 0; gi < 4; gi++) {
          float k = 6.283185 / gLen[gi];
          float c = sqrt(9.8 / k) * gSpd[gi];
          float f = k * (dot(gDirs[gi], wBase.xz) - c * uTime * 0.55);
          float a = (gSteep[gi] / k) * 0.28 * gScale;
          pos.x += gDirs[gi].x * (a * cos(f));
          pos.z += gDirs[gi].y * (a * cos(f));
          pos.y += a * sin(f);
        }
        if (uUseVertexWater > 0.5) {
          vec4 wTmp = uModel * vec4(pos, 1.0);
          vec2 wfUv = (wTmp.xz - uWaterFieldBounds.xy) * uWaterFieldBounds.zw;
          if (wfUv.x > 0.01 && wfUv.x < 0.99 && wfUv.y > 0.01 && wfUv.y < 0.99) {
            float wfH = (texture2D(uWaterFieldTex, wfUv).r - 0.5) * 0.72;
            pos.y += wfH;
          }
        }
      }
      vec4 worldPos = uModel * vec4(pos, 1.0);
      vec3 normW = (uModel * vec4(aNormal, 0.0)).xyz;
      if (aWind > 0.001) {
        if (uWindParams.x > 0.001) {
          float wStr = uWindParams.x;
          vec2 wDir = uWindParams.yz;
          float ph = worldPos.x * 0.52 + worldPos.z * 0.44;
          float gustWave = sin(uTime * 1.35 + ph) * 0.45 + 0.55 + uWindGust * 0.85;
          float bend = (0.04 + 0.075 * wStr) * gustWave * aWind;
          float leafK = smoothstep(0.24, 0.92, aWind);
          float flutter = sin(uTime * (4.6 + wStr * 1.4) + worldPos.x * 2.3 + worldPos.z * 2.9) * (0.014 + 0.022 * wStr) * leafK;
          vec2 perp = vec2(-wDir.y, wDir.x);
          worldPos.xz += wDir * bend + perp * flutter;
          worldPos.y -= min(0.18, abs(bend) * 0.16 * aWind);
        }
        if (uPlayerPush.w > 0.01 && worldPos.y < uPlayerPush.y + 1.25) {
          vec2 dP = worldPos.xz - uPlayerPush.xz;
          float distP = length(dP);
          if (distP < 1.35) {
            float pushK = smoothstep(1.35, 0.08, distP) * uPlayerPush.w * min(aWind, 1.0);
            vec2 pushDir = distP > 0.02 ? (dP / distP) : vec2(1.0, 0.0);
            worldPos.xz += pushDir * pushK * 0.36;
            worldPos.y -= pushK * 0.09;
          }
        }
        if (uTreeImpulse.w > 0.005) {
          float distT = length(worldPos.xz - uTreeImpulse.xz);
          if (distT < 4.2) {
            float impK = smoothstep(4.2, 0.4, distT) * uTreeImpulse.w * aWind;
            float impVib = sin(uTime * 26.0 + worldPos.x * 3.1 + worldPos.z * 2.7);
            float impVibZ = cos(uTime * 23.0 + worldPos.z * 2.9);
            worldPos.xz += vec2(impVib, impVibZ) * impK * 0.15;
          }
        }
      }
      float rawWorldY = worldPos.y;
      if (uPlanetCurve > 0.0001) {
        vec2 dC = worldPos.xz - uCurveCenter;
        float rLen = length(dC);
        float effR = rLen <= 34.0 ? rLen : (34.0 + 14.0 * ((rLen - 34.0) / (14.0 + (rLen - 34.0))));
        float r2 = effR * effR;
        float outerR = max(0.0, effR - 6.2);
        worldPos.y -= uPlanetCurve * (0.28 * r2 + 1.15 * outerR * outerR);
        float normScale = rLen > 0.001 ? (effR / rLen) : 1.0;
        normW = normalize(normW + vec3(dC.x, 0.0, dC.y) * (uPlanetCurve * 1.35 * normScale));
      }
      vec4 viewPos = uView * worldPos;
      vec4 clipPos = uProj * viewPos;

      if (uPs1Snap > 0.5 && clipPos.w > 0.1) {
        float snapX = 480.0;
        float snapY = 270.0;
        if (uPs1Snap > 1.5) {
          snapX = 160.0;
          snapY = 90.0;
        }
        vec4 snapped = clipPos;
        snapped.xyz = clipPos.xyz / clipPos.w;
        snapped.x = floor(snapX * snapped.x + 0.5) / snapX;
        snapped.y = floor(snapY * snapped.y + 0.5) / snapY;
        snapped.xyz *= clipPos.w;
        gl_Position = snapped;
      } else {
        gl_Position = clipPos;
      }

      vUv = aUv + uUvOffset;
      vNormal = normW;
      vWorldPos = worldPos.xyz;
      vDist = length(viewPos.xyz);
      vEmissive = aEmissive;
      vAo = aAo;
      vColor = aColor;
      vRawY = rawWorldY;
    }
  `;

  const VS_INSTANCED_SOURCE = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec2 aUv;
    attribute float aEmissive;
    attribute float aWind;
    attribute float aAo;
    attribute vec3 aColor;
    attribute float aFishFlex;

    attribute vec4 aInstCol0;
    attribute vec4 aInstCol1;
    attribute vec4 aInstCol2;
    attribute vec4 aInstCol3;
    attribute vec3 aInstTint;

    uniform mat4 uView;
    uniform mat4 uProj;
    uniform float uPs1Snap;
    uniform float uTime;
    uniform float uWaveAmp;
    uniform vec2 uUvOffset;
    uniform float uPlanetCurve;
    uniform vec2 uCurveCenter;
    uniform vec3 uWindParams;
    uniform float uWindGust;
    uniform vec4 uPlayerPush;
    uniform vec4 uTreeImpulse;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;
    varying float vAo;
    varying vec3 vColor;
    varying float vRawY;

    void main() {
      mat4 instModel = mat4(aInstCol0, aInstCol1, aInstCol2, aInstCol3);
      vec3 pos = aPos;
      if (uWaveAmp > 0.0) {
        pos.y += sin(pos.x * 1.4 + uTime * 2.5) * cos(pos.z * 1.3 + uTime * 2.0) * uWaveAmp;
      }
      vec4 worldPos = instModel * vec4(pos, 1.0);
      vec3 normW = (instModel * vec4(aNormal, 0.0)).xyz;
      if (aWind > 0.001) {
        if (uWindParams.x > 0.001) {
          float wStr = uWindParams.x;
          vec2 wDir = uWindParams.yz;
          float ph = worldPos.x * 0.52 + worldPos.z * 0.44;
          float gustWave = sin(uTime * 1.35 + ph) * 0.45 + 0.55 + uWindGust * 0.85;
          float bend = (0.04 + 0.075 * wStr) * gustWave * aWind;
          float leafK = smoothstep(0.24, 0.92, aWind);
          float flutter = sin(uTime * (4.6 + wStr * 1.4) + worldPos.x * 2.3 + worldPos.z * 2.9) * (0.014 + 0.022 * wStr) * leafK;
          vec2 perp = vec2(-wDir.y, wDir.x);
          worldPos.xz += wDir * bend + perp * flutter;
          worldPos.y -= min(0.18, abs(bend) * 0.16 * aWind);
        }
        if (uPlayerPush.w > 0.01 && worldPos.y < uPlayerPush.y + 1.25) {
          vec2 dP = worldPos.xz - uPlayerPush.xz;
          float distP = length(dP);
          if (distP < 1.35) {
            float pushK = smoothstep(1.35, 0.08, distP) * uPlayerPush.w * min(aWind, 1.0);
            vec2 pushDir = distP > 0.02 ? (dP / distP) : vec2(1.0, 0.0);
            worldPos.xz += pushDir * pushK * 0.36;
            worldPos.y -= pushK * 0.09;
          }
        }
      }
      float rawWorldY = worldPos.y;
      if (uPlanetCurve > 0.0001) {
        vec2 dC = worldPos.xz - uCurveCenter;
        float rLen = length(dC);
        float effR = rLen <= 34.0 ? rLen : (34.0 + 14.0 * ((rLen - 34.0) / (14.0 + (rLen - 34.0))));
        float r2 = effR * effR;
        float outerR = max(0.0, effR - 6.2);
        worldPos.y -= uPlanetCurve * (0.28 * r2 + 1.15 * outerR * outerR);
        float normScale = rLen > 0.001 ? (effR / rLen) : 1.0;
        normW = normalize(normW + vec3(dC.x, 0.0, dC.y) * (uPlanetCurve * 1.35 * normScale));
      }
      vec4 viewPos = uView * worldPos;
      vec4 clipPos = uProj * viewPos;

      if (uPs1Snap > 0.5 && clipPos.w > 0.1) {
        float snapX = 480.0;
        float snapY = 270.0;
        if (uPs1Snap > 1.5) {
          snapX = 160.0;
          snapY = 90.0;
        }
        vec4 snapped = clipPos;
        snapped.xyz = clipPos.xyz / clipPos.w;
        snapped.x = floor(snapX * snapped.x + 0.5) / snapX;
        snapped.y = floor(snapY * snapped.y + 0.5) / snapY;
        snapped.xyz *= clipPos.w;
        gl_Position = snapped;
      } else {
        gl_Position = clipPos;
      }

      vUv = aUv + uUvOffset;
      vNormal = normW;
      vWorldPos = worldPos.xyz;
      vDist = length(viewPos.xyz);
      vEmissive = aEmissive;
      vAo = aAo;
      vColor = aColor * aInstTint;
      vRawY = rawWorldY;
    }
  `;

  const FS_SOURCE = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;
    varying float vAo;
    varying vec3 vColor;
    varying float vRawY;

    uniform sampler2D uTex;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uAmbientColor;
    uniform vec3 uSkyBounceColor;
    uniform vec3 uGroundBounceColor;
    uniform float uRealismLevel;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform vec3 uLanternPos;
    uniform vec3 uLanternColor;
    uniform vec3 uCampfirePos;
    uniform vec3 uCampfireColor;
    uniform vec3 uExtraLightPos[6];
    uniform vec4 uExtraLightColor[6];
    uniform float uAlpha;
    uniform float uAlphaTest;
    uniform float uDither;
    uniform float uTime;
    uniform vec3 uTintColor;
    uniform vec3 uCamPos;
    uniform float uWaterMode;
    uniform float uWatercolor;
    uniform vec4 uMatPbr;
    uniform sampler2D uShadowTex;
    uniform mat4 uLightVP;
    uniform float uShadowStrength;
    uniform float uClipY;
    uniform float uSurfaceMode;

    float unpackDepthRGBA(vec4 v) {
      return dot(v, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0));
    }

    float sampleSoftShadow(vec3 worldPos, float ndotl) {
      if (uShadowStrength <= 0.01) return 1.0;
      vec4 lp = uLightVP * vec4(worldPos, 1.0);
      vec3 proj = lp.xyz / max(lp.w, 0.0001);
      proj = proj * 0.5 + 0.5;
      if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995 || proj.z < 0.0) {
        return 1.0;
      }
      float bias = max(0.0045 * (1.0 - ndotl), 0.0018);
      float texel = 1.0 / 1024.0;
      float occ = 0.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          float sd = unpackDepthRGBA(texture2D(uShadowTex, proj.xy + vec2(float(x), float(y)) * (texel * 1.25)));
          occ += (proj.z - bias > sd) ? 0.0 : 1.0;
        }
      }
      float pcf = occ / 9.0;
      float edgeFade = smoothstep(0.01, 0.08, proj.x) * smoothstep(0.99, 0.92, proj.x)
                     * smoothstep(0.01, 0.08, proj.y) * smoothstep(0.99, 0.92, proj.y);
      return mix(1.0, pcf, clamp(uShadowStrength, 0.0, 0.85) * edgeFade);
    }

    float bayer4x4(vec2 p) {
      float x = floor(mod(p.x, 4.0));
      float y = floor(mod(p.y, 4.0));
      float idx = y * 4.0 + x;
      if (idx < 0.5) return 0.0/16.0;
      if (idx < 1.5) return 8.0/16.0;
      if (idx < 2.5) return 2.0/16.0;
      if (idx < 3.5) return 10.0/16.0;
      if (idx < 4.5) return 12.0/16.0;
      if (idx < 5.5) return 4.0/16.0;
      if (idx < 6.5) return 14.0/16.0;
      if (idx < 7.5) return 6.0/16.0;
      if (idx < 8.5) return 3.0/16.0;
      if (idx < 9.5) return 11.0/16.0;
      if (idx < 10.5) return 1.0/16.0;
      if (idx < 11.5) return 9.0/16.0;
      if (idx < 12.5) return 15.0/16.0;
      if (idx < 13.5) return 7.0/16.0;
      if (idx < 14.5) return 13.0/16.0;
      return 5.0/16.0;
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float wcNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float voronoiCaustic(vec2 p, float t) {
      vec2 n = floor(p);
      vec2 f = fract(p);
      float md = 8.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(17.3, 31.7)));
          o = 0.5 + 0.42 * sin(t * 1.45 + 6.2831 * o);
          vec2 r = g + o - f;
          md = min(md, dot(r, r));
        }
      }
      return pow(clamp(1.0 - sqrt(md), 0.0, 1.0), 3.0);
    }

    vec3 calcPointLight(vec3 n, vec3 pos, vec3 lPos, vec3 lCol, float radius, float boost) {
      if (radius <= 0.01) return vec3(0.0);
      vec3 toL = lPos - pos;
      float d = length(toL);
      float u = clamp(1.0 - d / radius, 0.0, 1.0);
      if (u <= 0.001) return vec3(0.0);
      float att = (u * u) / (1.0 + 0.08 * d * d);
      float ndl = clamp((dot(n, toL / max(d, 0.001)) + 0.25) / 1.25, 0.0, 1.0);
      return lCol * att * mix(0.18, 1.0, ndl) * boost;
    }

    float dispHeight(vec3 p) {
      return sin(p.x * 1.85 + p.z * 1.35) * cos(p.y * 2.1 - p.x * 0.95) * 0.55
           + wcNoise(p.xz * 2.4 + p.xy * 1.7) * 0.45;
    }

    vec2 gerstnerSlope(vec2 xz, float t) {
      vec2 sl = vec2(0.0);
      float ph0 = (6.283185 / 5.4) * (dot(vec2(0.82, 0.57), xz) - sqrt(9.8 * 5.4 / 6.283185) * 1.05 * t * 0.55);
      sl -= vec2(0.82, 0.57) * (0.16 * 0.35 * cos(ph0));
      float ph1 = (6.283185 / 3.6) * (dot(vec2(-0.60, 0.80), xz) - sqrt(9.8 * 3.6 / 6.283185) * 1.25 * t * 0.55);
      sl -= vec2(-0.60, 0.80) * (0.13 * 0.35 * cos(ph1));
      float ph2 = (6.283185 / 2.3) * (dot(vec2(0.35, -0.94), xz) - sqrt(9.8 * 2.3 / 6.283185) * 1.45 * t * 0.55);
      sl -= vec2(0.35, -0.94) * (0.10 * 0.35 * cos(ph2));
      float ph3 = (6.283185 / 1.5) * (dot(vec2(-0.91, -0.41), xz) - sqrt(9.8 * 1.5 / 6.283185) * 1.70 * t * 0.55);
      sl -= vec2(-0.91, -0.41) * (0.08 * 0.35 * cos(ph3));
      return sl;
    }

    void main() {
      vec4 texColor;
      if (uWaterMode > 3.5) {
        // Dual-phase Flow Map: horizontal upperRiver (+Z toward lip) vs vertical waterfall (-Y drop)
        float isHoriz = step(0.55, abs(vNormal.y));
        float lipAccel = mix(1.0 + smoothstep(2.6, 0.2, vWorldPos.y) * 0.85, 1.0 + smoothstep(-14.0, -9.2, vWorldPos.z) * 0.75, isHoriz);
        vec2 rockSwirl = vec2(sin(vWorldPos.z * 2.3 + vWorldPos.y * 1.5), cos(vWorldPos.x * 2.5 - vWorldPos.y * 1.2)) * 0.26;
        vec2 dropFlow = normalize(vec2(rockSwirl.x, -0.88 * lipAccel + rockSwirl.y * 0.35)) * (0.24 * lipAccel);
        vec2 riverFlow = normalize(vec2(rockSwirl.x * 0.45, 0.90 * lipAccel)) * (0.18 * lipAccel);
        vec2 flowVec = mix(dropFlow, riverFlow, isHoriz);
        float ph0 = fract(uTime * 0.78);
        float ph1 = fract(uTime * 0.78 + 0.5);
        float wBlend = abs(ph0 * 2.0 - 1.0);
        vec4 c0 = texture2D(uTex, vUv + flowVec * ph0);
        vec4 c1 = texture2D(uTex, vUv + flowVec * ph1);
        texColor = mix(c0, c1, wBlend);
      } else {
        texColor = texture2D(uTex, vUv);
      }
      if (uAlphaTest > 0.5 && texColor.a < 0.4) discard;
      if (uClipY > -100.0 && vWorldPos.y < uClipY) discard;
      texColor.rgb *= uTintColor * vColor;

      vec3 n = normalize(vNormal);
      vec3 sunD = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);
      float realK = clamp(uRealismLevel, 0.0, 1.0);
      float wcK = clamp(uWatercolor, 0.0, 1.0);

      float brushN = wcK > 0.01 ? wcNoise(vWorldPos.xz * 2.1 + vWorldPos.xy * 1.15) : 0.5;
      float paperG = wcK > 0.01 ? (wcNoise(gl_FragCoord.xy * 0.26) * 0.65 + wcNoise(gl_FragCoord.xy * 0.68) * 0.35) : 0.5;

      float decalWetBoost = 0.0;
      float pbrRoughDelta = 0.0;
      float pbrMetalDelta = 0.0;
      float pbrSpecDelta = 0.0;
      float winEmissiveBoost = 0.0;
      if (uSurfaceMode > 0.5 && uSurfaceMode < 1.5) {
        // Mode 1: Terrain Texture Splatting (dry ground vs 6-material submerged lakebed) + Decal Projection
        if (vRawY < -0.18) {
          float subD = max(0.0, -vRawY);
          float macroN = wcNoise(vWorldPos.xz * 0.34 + vec2(3.1, -2.4)) * 0.62 + wcNoise(vWorldPos.xz * 0.96) * 0.38;
          float fineGravel = wcNoise(vWorldPos.xz * 5.8 + vec2(1.7, 4.3)) * 0.65 + wcNoise(vWorldPos.xz * 13.5) * 0.35;
          float rippleWave = 0.5 + 0.5 * sin(vWorldPos.x * 4.8 + vWorldPos.z * 2.9 + macroN * 3.4);

          // 1. Light sand on shallow banks & sandbars
          float lightSandW = smoothstep(1.38, 0.58, subD + (macroN - 0.5) * 0.36);
          vec3 lightSandCol = texColor.rgb * mix(vec3(1.06, 0.99, 0.84), vec3(1.16, 1.09, 0.93), rippleWave * 0.65);

          // 2. Dark organic silt pooling in deep basins & crevices
          float siltW = smoothstep(1.22, 2.25, subD + (0.5 - macroN) * 0.42);
          vec3 darkSiltCol = vec3(0.18, 0.24, 0.24) * (0.82 + 0.36 * fineGravel);

          // 3. Gravel bands across mid-depth transitions & shoal flanks
          float midBand = smoothstep(0.65, 1.15, subD) * (1.0 - smoothstep(1.65, 2.35, subD));
          float gravelW = clamp((midBand * 0.78 + smoothstep(0.56, 0.84, fineGravel) * 0.55) * smoothstep(0.35, 0.74, macroN), 0.0, 1.0);
          vec3 gravelCol = mix(vec3(0.46, 0.42, 0.36), vec3(0.30, 0.31, 0.33), step(0.56, fineGravel)) * (0.86 + 0.28 * wcNoise(vWorldPos.xz * 9.5));

          // 4. Wet exposed bedrock on steep walls, crater shoulders & crevices
          float wetRockW = smoothstep(0.955, 0.74, abs(n.y)) + smoothstep(0.76, 0.92, macroN) * 0.24;
          wetRockW = clamp(wetRockW, 0.0, 1.0);
          vec3 wetRockCol = vec3(0.28, 0.33, 0.37) * (0.82 + 0.32 * wcNoise(vWorldPos.xz * 2.6));

          // 5. Underwater moss patches clinging to mid-depth stones & shelves
          float mossN = wcNoise(vWorldPos.xz * 0.78 + vec2(-5.4, 7.2)) * 0.68 + wcNoise(vWorldPos.xz * 2.2) * 0.32;
          float mossW = smoothstep(0.54, 0.78, mossN) * smoothstep(2.35, 0.80, subD) * (0.55 + 0.45 * wetRockW);
          vec3 mossCol = vec3(0.20, 0.38, 0.22) * (0.84 + 0.34 * fineGravel);

          // 6. Worn ancient paving tiles peeking near submerged Filgaian zones
          float dRing = length(vWorldPos.xz - vec2(-11.2, 0.2));
          float dStair = length(vWorldPos.xz - vec2(-8.7, -6.7));
          float dArch = length(vWorldPos.xz - vec2(-23.0, 5.8));
          float dVault = length(vWorldPos.xz - vec2(-18.6, -15.5));
          float ruinZone = max(max(smoothstep(5.4, 1.8, dRing), smoothstep(4.2, 1.4, dStair)), max(smoothstep(4.4, 1.5, dArch), smoothstep(4.8, 1.6, dVault)));
          vec2 tileUv = fract((vWorldPos.xz + (macroN - 0.5) * 0.16) * 1.15);
          float grout = 1.0 - smoothstep(0.03, 0.11, min(min(tileUv.x, 1.0 - tileUv.x), min(tileUv.y, 1.0 - tileUv.y)));
          float wornSlabW = clamp(ruinZone * smoothstep(0.36, 0.66, macroN) * (1.0 - wetRockW * 0.45), 0.0, 0.85);
          vec3 slabCol = mix(vec3(0.42, 0.46, 0.50), vec3(0.56, 0.41, 0.33), step(0.55, hash21(floor(vWorldPos.xz * 1.15)))) * (1.0 - grout * 0.38);

          vec3 bedCol = mix(texColor.rgb, lightSandCol, lightSandW * 0.72);
          bedCol = mix(bedCol, gravelCol, gravelW * 0.68);
          bedCol = mix(bedCol, wetRockCol, wetRockW * 0.78);
          bedCol = mix(bedCol, mossCol, mossW * 0.66);
          bedCol = mix(bedCol, slabCol, wornSlabW);
          bedCol = mix(bedCol, darkSiltCol, siltW * 0.72);
          texColor.rgb = bedCol;
          pbrRoughDelta = mix(0.10, -0.18, wetRockW);
          pbrSpecDelta = wetRockW * 0.16;
        } else {
          float splatN = wcNoise(vWorldPos.xz * 0.72) * 0.65 + wcNoise(vWorldPos.xz * 2.3) * 0.35;
          float shoreW = smoothstep(0.42, -0.05, vWorldPos.y);
          float slopeW = smoothstep(0.84, 0.42, abs(n.y));
          float dryPatchW = smoothstep(0.46, 0.76, splatN) * (1.0 - shoreW);
          vec3 dampSandCol = texColor.rgb * vec3(0.68, 0.64, 0.60);
          vec3 stoneSplatCol = vec3(0.54, 0.46, 0.40) * (0.85 + 0.30 * splatN);
          vec3 warmSandCol = texColor.rgb * vec3(1.06, 0.99, 0.90);
          texColor.rgb = mix(texColor.rgb, warmSandCol, dryPatchW * 0.45);
          texColor.rgb = mix(texColor.rgb, dampSandCol, shoreW * 0.68);
          texColor.rgb = mix(texColor.rgb, stoneSplatCol, slopeW * 0.62);

          // Decal 1: Campfire ash / scorch ring projected around uCampfirePos
          float dFire = length(vWorldPos.xz - uCampfirePos.xz);
          float ashMask = smoothstep(1.55, 0.35, dFire) * step(0.15, vWorldPos.y);
          texColor.rgb = mix(texColor.rgb, vec3(0.22, 0.17, 0.14), ashMask * 0.55);

          // Decal 2: Wet rain puddles on flat terrain & camp trails when wet/raining
          if (uMatPbr.w > 0.25) {
            float puddleN = wcNoise(vWorldPos.xz * 0.95 + vec2(4.2, -3.1));
            float puddleMask = smoothstep(0.60, 0.74, puddleN) * smoothstep(1.75, 1.32, vWorldPos.y) * smoothstep(0.65, 0.92, abs(n.y)) * smoothstep(0.25, 0.7, uMatPbr.w);
            texColor.rgb = mix(texColor.rgb, texColor.rgb * vec3(0.62, 0.68, 0.74), puddleMask * 0.65);
            decalWetBoost = puddleMask * 0.85;
          }

          // Decal 3: Ancient rune ring near Golem sanctuary (-18.6, -17.8)
          float dRune = length(vWorldPos.xz - vec2(-18.6, -17.8));
          float runeRing = smoothstep(0.14, 0.02, abs(dRune - 2.6)) * smoothstep(1.0, 0.0, vWorldPos.y);
          texColor.rgb = mix(texColor.rgb, vec3(0.32, 0.92, 1.0), runeRing * 0.42);
        }
      } else if (uSurfaceMode > 1.5 && uSurfaceMode < 2.5) {
        // Mode 2: Peeling Paint exposing underlying timber / oxidized rust + PBR & flake lip normal
        float peelN = wcNoise(vWorldPos.xz * 6.2 + vWorldPos.xy * 4.8) * 0.65 + wcNoise(vWorldPos.xz * 15.0) * 0.35;
        float wearEdge = clamp((1.0 - vAo) * 0.65 + (1.0 - abs(n.y)) * 0.25, 0.0, 1.0);
        float peelMask = smoothstep(0.56, 0.70, peelN + wearEdge * 0.24);
        float lipMask = smoothstep(0.06, 0.0, abs((peelN + wearEdge * 0.24) - 0.58));
        if (uMatPbr.y > 0.35) {
          vec3 rustUnder = mix(texColor.rgb * vec3(0.55, 0.34, 0.22), vec3(0.52, 0.24, 0.12), 0.55);
          texColor.rgb = mix(texColor.rgb, rustUnder, peelMask * 0.84);
          pbrMetalDelta = -0.55 * peelMask;
          pbrRoughDelta = mix(-0.18, 0.22, peelMask);
          pbrSpecDelta = mix(0.28, -0.18, peelMask);
        } else {
          vec3 underLayer = texColor.rgb * vec3(0.54, 0.40, 0.29);
          texColor.rgb = mix(texColor.rgb, underLayer, peelMask * 0.80);
          pbrRoughDelta = mix(-0.22, 0.16, peelMask);
          pbrSpecDelta = mix(0.36, -0.16, peelMask);
        }
        texColor.rgb += vec3(0.14, 0.11, 0.08) * lipMask * (1.0 - peelMask * 0.45);
        n = normalize(n + vec3(lipMask * 0.22, lipMask * 0.14, -lipMask * 0.18));
      } else if (uSurfaceMode > 2.5 && uSurfaceMode < 3.5) {
        // Mode 3: Interior Mapping (tangent-space parallax room behind windows)
        vec3 wRight = normalize(abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 1.0, 0.0), n));
        vec3 wUp = normalize(cross(n, wRight));
        vec2 winUv = fract(vUv * vec2(2.0, 2.0)) * 2.0 - 1.0;
        float viewDepth = max(0.22, dot(V, n));
        vec2 par = vec2(dot(-V, wRight), dot(-V, wUp)) / viewDepth * 0.42;
        vec2 roomUv = clamp(winUv + par, -0.96, 0.96);
        float borderFrame = step(0.86, max(abs(winUv.x), abs(winUv.y)));
        float muntin = clamp(borderFrame + (1.0 - step(0.055, min(abs(winUv.x), abs(winUv.y)))) * 0.65, 0.0, 1.0);
        float floorBand = smoothstep(-0.42, -0.26, roomUv.y);
        float ceilBand = smoothstep(0.68, 0.48, roomUv.y);
        float shelf = smoothstep(0.08, 0.015, abs(roomUv.y + 0.08)) * step(abs(roomUv.x), 0.66);
        float beam = smoothstep(0.06, 0.01, abs(roomUv.x - 0.34)) * step(roomUv.y, 0.72);
        float lampGlow = exp(-dot(roomUv - vec2(-0.18, 0.24), roomUv - vec2(-0.18, 0.24)) * 3.8);
        vec3 roomCol = mix(vec3(0.20, 0.12, 0.08), vec3(0.72, 0.46, 0.24), floorBand);
        roomCol = mix(vec3(0.26, 0.16, 0.10), roomCol, ceilBand);
        roomCol = mix(roomCol, vec3(0.18, 0.11, 0.07), max(shelf * 0.85, beam * 0.45));
        roomCol += vec3(1.0, 0.78, 0.38) * lampGlow * 1.15;
        float glassFres = pow(1.0 - max(dot(n, V), 0.0), 3.0) * 0.25;
        roomCol = roomCol * texColor.rgb + mix(uSkyBounceColor, uSunColor, 0.35) * glassFres;
        texColor.rgb = mix(roomCol, texColor.rgb * 0.36, muntin);
        pbrRoughDelta = -0.55;
        pbrSpecDelta = 0.65;
        winEmissiveBoost = (1.0 - muntin) * (0.28 + 0.55 * smoothstep(0.35, -0.15, sunD.y));
      } else if (uSurfaceMode > 3.5 && uSurfaceMode < 4.5) {
        // Mode 4: Displacement Mapping procedural normal-bump matching vertex rock strata
        float h0 = dispHeight(vWorldPos);
        float e = 0.09;
        vec3 grad = vec3(
          dispHeight(vWorldPos + vec3(e, 0.0, 0.0)) - h0,
          dispHeight(vWorldPos + vec3(0.0, e, 0.0)) - h0,
          dispHeight(vWorldPos + vec3(0.0, 0.0, e)) - h0
        ) / e;
        n = normalize(n - (grad - n * dot(grad, n)) * mix(0.26, 0.48, realK));
        texColor.rgb *= 0.90 + 0.18 * h0;
      } else if (uSurfaceMode > 4.5 && uSurfaceMode < 5.5) {
        // Mode 5: Atmospheric Scattering (Rayleigh + dual-lobe Mie & lunar halo) on Sky Dome
        vec3 rdSky = normalize(vWorldPos - uCamPos);
        float mu = max(0.04, rdSky.y);
        float airMass = 1.0 / (mu + 0.14);
        float dayK = clamp((sunD.y + 0.12) / 0.65, 0.0, 1.0);
        float twiK = max(0.0, 1.0 - abs(sunD.y - 0.12) * 2.8);
        vec3 rayleigh = vec3(
          min(1.0, 0.24 * airMass * (0.42 + twiK * 1.65) * dayK + 0.04),
          min(1.0, 0.36 * airMass * (0.48 + twiK * 0.72) * dayK + 0.06),
          min(1.0, 0.60 * pow(airMass, 0.65) * (0.80 - twiK * 0.30) * dayK + 0.10)
        );
        float cosS = dot(rdSky, sunD);
        float gM1 = 0.74;
        float gM2 = 0.91;
        float mie1 = ((1.0 - gM1 * gM1) / pow(max(0.08, 1.0 + gM1 * gM1 - 2.0 * gM1 * cosS), 1.5)) * 0.12 * dayK;
        float mie2 = ((1.0 - gM2 * gM2) / pow(max(0.06, 1.0 + gM2 * gM2 - 2.0 * gM2 * cosS), 1.5)) * 0.075 * dayK;
        float nightHalo = (1.0 - smoothstep(0.05, 0.32, dayK)) * pow(max(dot(rdSky, normalize(vec3(-sunD.x, abs(sunD.y) + 0.35, -sunD.z))), 0.0), 10.0) * 0.22;
        vec3 scatterCol = clamp(rayleigh + uSunColor * (mie1 + mie2) + vec3(0.45, 0.76, 0.92) * nightHalo, 0.0, 1.0);
        texColor.rgb = mix(texColor.rgb, scatterCol, 0.62);
        float horFadeSky = smoothstep(0.24, -0.02, rdSky.y);
        texColor.rgb = mix(texColor.rgb, uFogColor, horFadeSky * 0.92);
      } else if (uSurfaceMode > 5.5) {
        // Mode 6: Procedural eroded sedimentary canyon strata for mid/far mesas & ranges
        float wBandN = wcNoise(vWorldPos.xz * 0.09 + vec2(2.4, -1.7));
        float strataWave = 0.5 + 0.5 * sin(vWorldPos.y * 1.18 + wBandN * 4.2);
        float benchLayer = pow(0.5 + 0.5 * cos(vWorldPos.y * 0.44 + wBandN * 2.1), 1.6);
        float cliffDet = wcNoise(vWorldPos.xz * 0.24 + vWorldPos.y * 0.19);
        vec3 warmBand = mix(vec3(0.88, 0.80, 0.76), vec3(1.16, 1.07, 0.96), strataWave * 0.65 + benchLayer * 0.35);
        texColor.rgb *= warmBand * (0.90 + 0.22 * cliffDet);
        pbrRoughDelta = 0.14;
      }

      float rawNdotL = dot(n, sunD);
      float ndotl = max(rawNdotL, 0.0);
      float wrapNdotL = clamp((rawNdotL + 0.34) / 1.34, 0.0, 1.0);
      float sunTerm = mix(ndotl, wrapNdotL, 0.20 * realK);

      // Wild Arms 3 stepped watercolor wash lighting + pigment edge pooling
      float celFactor = clamp(rawNdotL * 0.5 + 0.5 + (brushN - 0.5) * 0.14, 0.0, 1.0);
      float aoFactor = mix(1.0, clamp(vAo, 0.45, 1.0), 0.55 + 0.45 * realK);
      celFactor = clamp(celFactor * mix(0.76, 1.06, aoFactor), 0.0, 1.0);
      float celMid = smoothstep(0.35, 0.47, celFactor);
      float celHi = smoothstep(0.64, 0.77, celFactor);
      float wcSun = mix(0.06, 0.52, celMid) + 0.52 * celHi;
      sunTerm = mix(sunTerm, wcSun, wcK * 0.84);

      float hemiK = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 hemiColor = mix(uGroundBounceColor, uSkyBounceColor, hemiK);
      vec3 ambientLight = mix(uAmbientColor, hemiColor, 0.16 + 0.42 * realK);

      vec3 lantern = calcPointLight(n, vWorldPos, uLanternPos, uLanternColor, 8.2, 1.65);
      vec3 fireLight = calcPointLight(n, vWorldPos, uCampfirePos, uCampfireColor, 9.8, 1.95);
      vec3 extraLight = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        extraLight += calcPointLight(n, vWorldPos, uExtraLightPos[i], uExtraLightColor[i].rgb, uExtraLightColor[i].a, 1.35);
      }

      vec3 pointSum = lantern + fireLight + extraLight;

      // Stylized PBR (Roughness, Metallic, SpecStrength, Wetness/Iridescence)
      float matRough = clamp((uMatPbr.x > 0.01 ? uMatPbr.x : 0.78) + pbrRoughDelta, 0.08, 0.98);
      float matMetal = clamp(uMatPbr.y + pbrMetalDelta, 0.0, 1.0);
      float matSpecK = clamp((uMatPbr.z > 0.001 ? uMatPbr.z : 0.32) + pbrSpecDelta, 0.0, 1.6);
      float matWet = clamp(uMatPbr.w + decalWetBoost, 0.0, 1.0);

      float effRough = clamp(mix(matRough, min(matRough, 0.22), matWet * 0.65), 0.08, 0.98);
      vec3 H = normalize(sunD + V);
      float NdotV = max(dot(n, V), 0.001);
      float NdotH = max(dot(n, H), 0.0);
      float HdotV = max(dot(H, V), 0.0);

      float pbrAlpha = effRough * effRough;
      float a2 = pbrAlpha * pbrAlpha;
      float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
      float D = a2 / (3.14159 * denom * denom + 0.0001);

      vec3 F0 = mix(vec3(0.04), texColor.rgb, matMetal);
      vec3 F = F0 + (vec3(1.0) - F0) * pow(1.0 - HdotV, 5.0);
      vec3 kD = (vec3(1.0) - F) * (1.0 - matMetal * 0.72);

      float specScalar = clamp(D * ndotl * 0.14 * matSpecK, 0.0, 2.2);
      float wcSpec = smoothstep(0.16, 0.36, specScalar + (brushN - 0.5) * 0.14) * 0.68 + specScalar * 0.32;
      float finalSpec = mix(specScalar, wcSpec, wcK * 0.75);
      float shadowVis = vEmissive > 0.5 ? 1.0 : sampleSoftShadow(vWorldPos, ndotl);
      vec3 specTerm = F * uSunColor * finalSpec * mix(0.65, 1.0, aoFactor) * shadowVis;
      vec3 wetSheen = mix(uSkyBounceColor, vec3(0.55, 0.92, 1.0), 0.45) * pow(1.0 - NdotV, 3.0) * matWet * 0.28;

      vec3 lit = texColor.rgb * kD * ((ambientLight + uSunColor * sunTerm * shadowVis * mix(0.76, 1.0, aoFactor)) * aoFactor + pointSum);
      if (uSurfaceMode > 4.5 && uSurfaceMode < 5.5) {
        lit = texColor.rgb;
      } else if (vEmissive < 0.5) {
        lit += specTerm + wetSheen;
      }
      if (winEmissiveBoost > 0.005) {
        lit += texColor.rgb * winEmissiveBoost;
      }
      if (uSurfaceMode > 5.5) {
        // Mode 6: Atmospheric perspective for mid/far mountain ranges & mesas
        float horDist = clamp(0.20 + 0.80 * smoothstep(18.0, 118.0, vDist), 0.20, 1.0);
        float horLum = dot(lit, vec3(0.299, 0.587, 0.114));
        vec3 desatHor = mix(lit, vec3(horLum), horDist * 0.36);
        vec3 skyMist = mix(uFogColor, uSkyBounceColor * 0.86 + uAmbientColor * 0.38, 0.46);
        vec3 shadowFloor = mix(skyMist, uAmbientColor + uFogColor * 0.55, 0.35);
        desatHor = max(desatHor, shadowFloor * (0.76 + 0.22 * horDist));
        float valleyHaze = smoothstep(4.5, -3.5, vWorldPos.y) * (0.34 + 0.44 * horDist);
        lit = mix(desatHor, skyMist, clamp(horDist * 0.46 + valleyHaze * 0.44, 0.0, 0.74));
      }

      if (wcK > 0.01 && vEmissive < 0.5 && uSurfaceMode < 4.5) {
        // Cool indigo/violet watercolor shadows & warm sunlit pigment balance
        float shadowBand = clamp((1.0 - celMid) * (1.0 - clamp(length(pointSum) * 0.65, 0.0, 0.85)), 0.0, 1.0);
        float poolLine = exp(-pow((celFactor - 0.41) * 11.0, 2.0)) * (1.0 - clamp(length(pointSum) * 0.6, 0.0, 0.8));
        vec3 wcTint = mix(vec3(1.03, 1.00, 0.94), vec3(0.72, 0.70, 0.96), shadowBand * 0.62);
        lit *= mix(vec3(1.0), wcTint, wcK);
        lit *= 1.0 - wcK * poolLine * 0.15;

        // Subtle Wild Arms 3 pencil/ink hatching in shadow zones
        float hatchStrength = shadowBand * (uAlphaTest > 0.5 ? 0.30 : 0.82) * wcK;
        if (hatchStrength > 0.08) {
          float h1 = smoothstep(0.70, 0.94, abs(sin(((gl_FragCoord.x + gl_FragCoord.y) * 0.33 + (brushN - 0.5) * 1.1) * 3.14159)));
          float h2 = smoothstep(0.76, 0.96, abs(sin(((gl_FragCoord.x - gl_FragCoord.y) * 0.33 + (paperG - 0.5) * 1.0) * 3.14159)));
          float deepMask = smoothstep(0.38, 0.85, shadowBand);
          float hatchAmt = (h1 * 0.14 + h2 * deepMask * 0.11) * hatchStrength * (0.72 + 0.55 * paperG);
          lit = mix(lit, lit * vec3(0.28, 0.22, 0.40), clamp(hatchAmt, 0.0, 0.28));
        }

        // Cold-pressed paper tooth & pigment wash variation
        float paperMod = 1.0 + (paperG - 0.5) * 0.08 * wcK + (brushN - 0.5) * 0.06 * wcK;
        lit *= paperMod;
      }

      if (vEmissive > 0.5 && uSurfaceMode < 4.5) {
        float nightBoost = smoothstep(0.35, -0.15, sunD.y) * 0.28 + (vWorldPos.y < 0.05 ? 0.22 : 0.0);
        float bioWave = 0.78 + 0.34 * sin(uTime * 2.8 + vWorldPos.x * 1.4 + vWorldPos.z * 1.1);
        float subRuneOcc = vRawY < -0.20 ? (0.28 + 0.72 * smoothstep(0.20, 0.94, sin(uTime * 0.62 + vWorldPos.x * 1.37 - vWorldPos.z * 1.13))) : 1.0;
        float pulse = (0.85 + 0.15 * sin(uTime * 3.0)) * mix(1.0, bioWave, clamp(nightBoost * 2.0, 0.0, 1.0)) * subRuneOcc;
        lit = mix(lit, texColor.rgb * (1.3 + nightBoost) * pulse, 0.85);
      } else if (uAlpha > 0.98 && uSurfaceMode < 4.5) {
        // Sepia ink silhouette contour on 3D geometry (excluded on flat ground & alpha-tested sprite quads)
        if (wcK > 0.01 && uAlphaTest < 0.5 && abs(n.y) < 0.92) {
          float inkGrazing = smoothstep(0.66, 0.88, 1.0 - max(dot(n, V), 0.0));
          float inkVar = 0.72 + 0.28 * brushN;
          lit = mix(lit, lit * vec3(0.28, 0.18, 0.22), inkGrazing * inkVar * 0.62 * wcK);
        }
      }

      // Beer-Lambert underwater depth absorption + Gerstner-coupled Voronoi caustics + deep desaturation (1m..5.6m range)
      if (vRawY < -0.02 && uSurfaceMode < 4.5) {
        float subDepth = max(0.0, -vRawY);
        float cFade = exp(-subDepth * 0.24) * smoothstep(0.0, 0.14, subDepth);
        vec2 gSlope = gerstnerSlope(vWorldPos.xz, uTime);
        float cPattern = voronoiCaustic(vWorldPos.xz * 0.86 + gSlope * 0.88 + vec2(uTime * 0.08, -uTime * 0.06), uTime);
        float sunVis = clamp(sunD.y * 1.6 + 0.25, 0.18, 1.0);
        vec3 cColor = mix(vec3(0.24, 0.86, 1.0), uSunColor * 1.12, clamp(sunD.y * 1.4, 0.0, 0.85));
        lit += cColor * cPattern * cFade * sunVis * 0.44 * max(0.18, n.y * 0.5 + 0.5);

        float subPath = subDepth / max(abs(V.y), 0.30);
        vec3 subTrans = exp(-vec3(0.56, 0.22, 0.11) * subPath * 0.62);
        subTrans = mix(subTrans, vec3(1.0), 0.48 * clamp(vEmissive, 0.0, 1.0));
        vec3 subScatter = vec3(0.03, 0.16, 0.24) * (uAmbientColor + uSunColor * 0.35) * (1.0 - subTrans);
        lit = lit * subTrans + subScatter;

        float depthDesat = smoothstep(1.10, 4.65, subDepth) * (1.0 - 0.55 * clamp(vEmissive, 0.0, 1.0));
        float lumSub = dot(lit, vec3(0.299, 0.587, 0.114));
        vec3 desatCol = mix(lit, vec3(lumSub * 0.86, lumSub * 0.96, lumSub * 1.06), depthDesat * 0.50);
        lit = mix(desatCol, subScatter + vec3(0.03, 0.11, 0.16) * (uAmbientColor + uSunColor * 0.25), depthDesat * 0.22);
      }

      float hFog = clamp(1.06 - max(vWorldPos.y, 0.0) * 0.032, 0.78, 1.06);
      float fogFactor = clamp(((vDist - uFogStart) / max(uFogEnd - uFogStart, 0.01)) * hFog, 0.0, 1.0);
      float sunScatter = pow(max(dot(-V, sunD), 0.0), 4.0) * fogFactor * 0.20 * realK;
      vec3 fogOut = uFogColor + uSunColor * sunScatter;
      vec3 col = mix(lit, fogOut, fogFactor);

      vec3 over = max(col - vec3(0.86), vec3(0.0));
      col = col - over * (0.34 / (vec3(1.0) + over));

      float ps1Grade = 1.0 - clamp(uWatercolor, 0.0, 1.0);
      if (ps1Grade > 0.05) {
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 steelTint = col * vec3(0.91, 0.95, 1.07);
        col = mix(col, steelTint, (1.0 - smoothstep(0.15, 0.65, lum)) * 0.24 * ps1Grade);
      }

      if (uDither > 0.2) {
        float d = (bayer4x4(gl_FragCoord.xy) - 0.5) / 24.0;
        if (uDither > 0.8) {
          col = floor((col + d) * 31.0 + 0.5) / 31.0;
        } else {
          col = floor((col + d * 0.45) * 95.0 + 0.5) / 95.0;
        }
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), texColor.a * uAlpha);
    }
  `;

  const FS_WATER = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;
    varying float vAo;
    varying vec3 vColor;

    uniform sampler2D uTex;
    uniform float uPs1Snap;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uAmbientColor;
    uniform vec3 uSkyBounceColor;
    uniform vec3 uGroundBounceColor;
    uniform float uRealismLevel;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform vec3 uLanternPos;
    uniform vec3 uLanternColor;
    uniform vec3 uCampfirePos;
    uniform vec3 uCampfireColor;
    uniform vec3 uExtraLightPos[6];
    uniform vec4 uExtraLightColor[6];
    uniform float uAlpha;
    uniform float uDither;
    uniform float uTime;
    uniform vec3 uTintColor;
    uniform vec3 uCamPos;
    uniform float uWaterMode;
    uniform float uWatercolor;
    uniform vec4 uWaterImpulses[8];
    uniform vec4 uWaterWake;
    uniform vec4 uWaterWakeMeta;
    uniform vec4 uLeylinePos;
    uniform sampler2D uWaterFieldTex;
    uniform vec4 uWaterFieldBounds;
    uniform sampler2D uReflTex;
    uniform float uReflStrength;
    uniform vec2 uResolution;

    float bayer4x4(vec2 p) {
      float x = floor(mod(p.x, 4.0));
      float y = floor(mod(p.y, 4.0));
      float idx = y * 4.0 + x;
      if (idx < 0.5) return 0.0/16.0;
      if (idx < 1.5) return 8.0/16.0;
      if (idx < 2.5) return 2.0/16.0;
      if (idx < 3.5) return 10.0/16.0;
      if (idx < 4.5) return 12.0/16.0;
      if (idx < 5.5) return 4.0/16.0;
      if (idx < 6.5) return 14.0/16.0;
      if (idx < 7.5) return 6.0/16.0;
      if (idx < 8.5) return 3.0/16.0;
      if (idx < 9.5) return 11.0/16.0;
      if (idx < 10.5) return 1.0/16.0;
      if (idx < 11.5) return 9.0/16.0;
      if (idx < 12.5) return 15.0/16.0;
      if (idx < 13.5) return 7.0/16.0;
      if (idx < 14.5) return 13.0/16.0;
      return 5.0/16.0;
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float wcNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float waterCollar(vec2 p, vec2 c, float r, vec2 flowDir, float lapWave, vec2 boatPos, float boatSpd) {
      vec2 rel = p - c;
      float maxR = r + r * 2.2 + 0.95;
      float d2 = dot(rel, rel);
      if (d2 > maxR * maxR) return 0.0;
      float d = sqrt(d2);
      float bu = clamp(1.0 - abs(d - r) / 0.42, 0.0, 1.0);
      float band = bu * bu;
      float dBoat = length(c - boatPos);
      float boatLap = boatSpd > 0.05 ? clamp(1.0 - dBoat / 4.8, 0.0, 1.0) * boatSpd * 0.75 : 0.0;
      float eddy = 0.0;
      float fLen2 = dot(flowDir, flowDir);
      if (fLen2 > 0.0002) {
        vec2 fd = flowDir * inversesqrt(fLen2);
        float along = dot(rel, fd);
        float maxAlong = r * 2.6 + 0.85;
        if (along > 0.0 && along < maxAlong) {
          float side = abs(dot(rel, vec2(-fd.y, fd.x)));
          float spread = max(r * 0.78 + along * 0.22, 0.24);
          float su = clamp(1.0 - side / spread, 0.0, 1.0);
          eddy = su * su * (1.0 - along / maxAlong) * 0.65;
        }
      }
      return clamp((band * (0.62 + 0.38 * lapWave) + eddy * (0.55 + 0.45 * lapWave)) * (1.0 + boatLap), 0.0, 1.25);
    }

    float voronoiCaustic(vec2 p, float t) {
      vec2 n = floor(p);
      vec2 f = fract(p);
      float md = 8.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(17.3, 31.7)));
          o = 0.5 + 0.42 * sin(t * 1.45 + 6.2831 * o);
          vec2 r = g + o - f;
          md = min(md, dot(r, r));
        }
      }
      return pow(clamp(1.0 - sqrt(md), 0.0, 1.0), 3.0);
    }

    float distToSegWater(vec2 p, vec2 a, vec2 b) {
      vec2 ab = b - a;
      float u = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
      return length(p - (a + ab * u));
    }

    float sampleCanyonBedDepth(vec2 xz) {
      float x = xz.x;
      float z = xz.y;
      float h = -2.45;
      float eastS = clamp((x + 6.2) / 7.2, 0.0, 1.0);
      h += eastS * (0.42 + 0.58 * eastS) * 1.48;
      float westS = clamp((-31.8 - x) / 5.4, 0.0, 1.0);
      h += westS * westS * 1.35;
      float northS = clamp((-15.0 - z) / 6.0, 0.0, 1.0);
      h += northS * northS * 0.92;
      float southS = clamp((z - 14.8) / 6.2, 0.0, 1.0);
      h += southS * southS * 0.88;
      float tSw = max(0.0, 1.0 - length(xz - vec2(-29.8, 14.0)) / 6.4);
      h += tSw * tSw * 1.25;
      float tIsl = max(0.0, 1.0 - length(xz - vec2(-18.0, 2.0)) / 7.2);
      h += tIsl * tIsl * 1.55;

      float bar1X = -8.6 - 2.4 * sin((z + 5.0) * 0.28);
      float wB1 = max(0.0, 1.0 - abs(x - bar1X) / 3.6);
      float fadeB1 = clamp((z + 11.5) / 3.0, 0.0, 1.0) * clamp((4.5 - z) / 3.0, 0.0, 1.0);
      h += wB1 * wB1 * 0.96 * fadeB1;

      float bar2Z = 12.6 + 1.2 * cos((x + 12.0) * 0.36);
      float wB2 = max(0.0, 1.0 - abs(z - bar2Z) / 3.2);
      float fadeB2 = clamp((x + 20.5) / 3.0, 0.0, 1.0) * clamp((-6.0 - x) / 3.0, 0.0, 1.0);
      h += wB2 * wB2 * 0.88 * fadeB2;

      float tWf = max(0.0, 1.0 - length(xz - vec2(-5.2, -15.8)) / 7.6);
      h -= tWf * tWf * 2.55;
      float tGol = max(0.0, 1.0 - length(xz - vec2(-18.6, -17.8)) / 5.8);
      h -= tGol * tGol * 2.25;
      vec2 abClamped = vec2(clamp(x, -29.2, -26.4), clamp(z, -5.6, 3.8));
      float tAb = max(0.0, 1.0 - length(xz - abClamped) / 8.4);
      h -= tAb * tAb * 3.15;
      float tSo = max(0.0, 1.0 - length(xz - vec2(-4.2, 16.2)) / 5.8);
      h -= tSo * tSo * 1.95;

      float tF1 = max(0.0, 1.0 - distToSegWater(xz, vec2(-24.5, 4.2), vec2(-19.2, -2.2)) / 2.10);
      h -= pow(tF1, 1.75) * 1.05;
      float tF2 = max(0.0, 1.0 - distToSegWater(xz, vec2(-14.8, -13.2), vec2(-9.8, -9.4)) / 1.95);
      h -= pow(tF2, 1.75) * 0.96;

      h += 0.18 * sin(x * 0.25 + z * 0.18) + 0.10 * cos(x * 0.45 - z * 0.34);
      return clamp((-h - 0.85) / 4.80, 0.03, 1.0);
    }

    void main() {
      vec4 texColor = texture2D(uTex, vUv);
      texColor.rgb *= uTintColor * vColor;

      vec3 sunD = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);
      float realK = clamp(uRealismLevel, 0.0, 1.0);
      float wcK = clamp(uWatercolor, 0.0, 1.0);
      float brushN = wcK > 0.01 ? wcNoise(vWorldPos.xz * 2.1) : 0.5;
      float paperG = wcK > 0.01 ? wcNoise(gl_FragCoord.xy * 0.34) : 0.5;

      float sunTerm = mix(max(sunD.y, 0.0), 0.75, wcK * 0.45);
      vec3 baseLit = texColor.rgb * (uAmbientColor + uSunColor * sunTerm);

      float depthF = 0.2;
      float foamAmt = 0.0;
      float windAg = clamp(uWaterWakeMeta.y, 0.0, 1.5);
      float pulseAg = clamp(uWaterWakeMeta.z, 0.0, 1.5);
      float boatSpd = uWaterWakeMeta.w > 0.5 ? clamp(uWaterWakeMeta.x, 0.0, 1.5) : 0.0;
      vec2 boatPos = uWaterWake.xy;
      vec2 boatFwd = uWaterWake.zw;
      float lapWave = 0.52 + 0.48 * sin(vWorldPos.z * 3.4 + vWorldPos.x * 2.5 - uTime * (2.6 + windAg * 1.1));
      float structFoam = 0.0;

      float shWestWall = 0.0;
      float shNorth = 0.0;
      float shSouth = 0.0;

      if (uWaterMode < 1.5) {
        float nShore = (wcNoise(vWorldPos.xz * 0.18) - 0.5) * 2.4 + (wcNoise(vWorldPos.xz * 0.52) - 0.5) * 0.7;
        shWestWall = smoothstep(-31.0, -36.0, vWorldPos.x + nShore * 0.7);
        shNorth = smoothstep(-15.5, -20.0, vWorldPos.z + nShore * 0.7);
        shSouth = smoothstep(15.5, 20.0, vWorldPos.z + nShore * 0.7);
        depthF = sampleCanyonBedDepth(vWorldPos.xz);
        float wfFoam = smoothstep(2.9, 0.65, length(vWorldPos.xz - vec2(-5.2, -19.15))) * (0.65 + 0.35 * wcNoise(vWorldPos.xz * 1.6));
        if (vWorldPos.x > -0.8) {
          vec2 cFlow = vec2(-0.18, 0.96);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(0.65, -2.35), 0.38, cFlow, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(0.65, 2.35), 0.38, cFlow * 0.35, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.90, -2.35), 0.32, cFlow * 0.45, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.90, 2.35), 0.32, cFlow * 0.25, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.28, -5.00), 0.30, cFlow * 0.70, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.28, -4.00), 0.30, cFlow * 0.65, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.28, 3.60), 0.30, cFlow * 0.45, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.28, 4.60), 0.30, cFlow * 0.40, lapWave, boatPos, boatSpd) * 0.55);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.02, 5.72), 0.34, vec2(0.0, 0.25), lapWave, boatPos, boatSpd) * 0.55);
        } else if (vWorldPos.x < -14.0 && vWorldPos.z < -13.0) {
          structFoam = waterCollar(vWorldPos.xz, vec2(-18.60, -17.80), 2.10, vec2(0.45, 0.65), lapWave, boatPos, boatSpd) * 0.45 * wcNoise(vWorldPos.xz * 1.4);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-15.95, -16.25), 0.78, vec2(0.25, 0.35), lapWave, boatPos, boatSpd) * 0.34 * wcNoise(vWorldPos.xz * 1.5));
        } else if (vWorldPos.x < -18.5 && abs(vWorldPos.z + 9.5) < 3.0) {
          float nAqN = smoothstep(0.26, 0.78, wcNoise(vWorldPos.xz * 1.5));
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-24.5, -9.5), 0.95, vec2(0.18, 0.22), lapWave, boatPos, boatSpd) * 0.32 * nAqN);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-20.5, -9.5), 0.95, vec2(0.18, 0.22), lapWave, boatPos, boatSpd) * 0.32 * nAqN);
        } else if (vWorldPos.x < -22.0 && abs(vWorldPos.z - 11.5) < 3.0) {
          float nAqS = smoothstep(0.26, 0.78, wcNoise(vWorldPos.xz * 1.5));
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-28.0, 11.5), 0.95, vec2(0.12, 0.14), lapWave, boatPos, boatSpd) * 0.32 * nAqS);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-24.0, 11.5), 0.95, vec2(0.12, 0.14), lapWave, boatPos, boatSpd) * 0.32 * nAqS);
        } else if (abs(vWorldPos.x + 31.4) < 2.4 && abs(vWorldPos.z + 4.1) < 2.4) {
          float nAb = smoothstep(0.26, 0.78, wcNoise(vWorldPos.xz * 1.5));
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-31.4, -4.1), 0.72, vec2(0.14, 0.10), lapWave, boatPos, boatSpd) * 0.34 * nAb);
        } else if (abs(vWorldPos.x + 4.2) < 3.6 && abs(vWorldPos.z - 18.65) < 2.4) {
          float nSp = smoothstep(0.26, 0.78, wcNoise(vWorldPos.xz * 1.6));
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-5.85, 18.65), 0.65, vec2(0.08, 0.15), lapWave, boatPos, boatSpd) * 0.30 * nSp);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-2.55, 18.65), 0.65, vec2(0.08, 0.15), lapWave, boatPos, boatSpd) * 0.30 * nSp);
        }
        // Very soft noise-broken shoreline around Moonflow shrine islet (no oval halo ring)
        if (abs(vWorldPos.x + 18.0) < 4.5 && abs(vWorldPos.z - 2.0) < 4.5) {
          float nIsl = smoothstep(0.32, 0.78, wcNoise(vWorldPos.xz * 1.4));
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-18.0, 2.0), 2.75, vec2(0.0, 0.0), lapWave, boatPos, boatSpd) * 0.18 * nIsl);
        }
        foamAmt = clamp(max(wfFoam * lapWave, structFoam * (0.72 + windAg * 0.35)), 0.0, 0.92);
      } else if (uWaterMode < 2.5) {
        float dBell = clamp(1.0 - length(vWorldPos.xz - vec2(-9.5, -8.5)) / 5.4, 0.0, 1.0);
        float dCol = clamp(1.0 - length(vWorldPos.xz - vec2(-17.5, -4.0)) / 5.5, 0.0, 1.0);
        depthF = clamp(max(dBell, dCol * 0.85), 0.0, 1.0);
        float bellFoam = smoothstep(2.1, 0.4, length(vWorldPos.xz - vec2(-9.5, -8.5))) * wcNoise(vWorldPos.xz * 1.4);
        vec2 archFlow = vec2(-0.18, 0.98);
        if (vWorldPos.z < -4.5) {
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(1.6, -11.5), 1.45, archFlow, lapWave, boatPos, boatSpd) * 0.52);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(9.4, -11.5), 1.45, archFlow, lapWave, boatPos, boatSpd) * 0.52);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-9.5, -8.5), 2.75, vec2(0.65, -0.65), lapWave, boatPos, boatSpd) * 0.45);
        }
        if (vWorldPos.x < -9.5) {
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-17.5, -5.5), 1.12, vec2(0.25, 0.65), lapWave, boatPos, boatSpd) * 0.45);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-17.5, 1.0), 1.12, vec2(0.25, 0.65), lapWave, boatPos, boatSpd) * 0.45);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-13.8, 10.2), 2.85, vec2(0.0, 0.0), lapWave, boatPos, boatSpd) * 0.25 * wcNoise(vWorldPos.xz * 1.4));
        } else if (vWorldPos.x > 1.5 && abs(vWorldPos.z) < 5.5) {
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(6.2, 0.2), 3.15, vec2(0.0, 0.0), lapWave, boatPos, boatSpd) * 0.24 * wcNoise(vWorldPos.xz * 1.4));
        }
        foamAmt = clamp(max(bellFoam * 0.48 * lapWave, structFoam * (0.72 + windAg * 0.35)), 0.0, 0.85);
      } else {
        float dWhirl = clamp(1.0 - length(vWorldPos.xz - vec2(-10.5, -7.2)) / 6.2, 0.0, 1.0);
        depthF = clamp(dWhirl * 0.9, 0.0, 1.0);
        float whirlFoam = smoothstep(3.6, 0.8, length(vWorldPos.xz - vec2(-10.5, -7.2))) * (0.6 + 0.4 * wcNoise(vWorldPos.xz * 1.2));
        float bankFoam = smoothstep(0.78, 0.05, abs(vWorldPos.x - 13.8)) * step(-6.0, vWorldPos.z) * step(vWorldPos.z, 8.0) * 0.55;
        if (vWorldPos.z < -2.0) {
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-4.8, -7.8), 2.05, vec2(-0.55, 0.45), lapWave, boatPos, boatSpd) * 0.45);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(-2.4, -7.8), 0.70, vec2(-0.55, 0.35), lapWave, boatPos, boatSpd) * 0.45);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(5.0, -7.8), 0.70, vec2(-0.45, 0.25), lapWave, boatPos, boatSpd) * 0.45);
        } else if (vWorldPos.z > 6.5 && vWorldPos.x > 4.0) {
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(8.2, 11.4), 1.18, vec2(0.0, 0.0), lapWave, boatPos, boatSpd) * 0.45);
          structFoam = max(structFoam, waterCollar(vWorldPos.xz, vec2(12.8, 11.4), 1.18, vec2(0.0, 0.0), lapWave, boatPos, boatSpd) * 0.45);
        }
        foamAmt = clamp(max(max(whirlFoam * 0.65, bankFoam * 0.52) * lapWave, structFoam * (0.76 + windAg * 0.30)), 0.0, 0.90);
      }

      vec3 abyssCol = (uWaterMode > 2.5 ? vec3(0.03, 0.14, 0.26) : vec3(0.04, 0.16, 0.22)) * (uAmbientColor + uSunColor * 0.45);
      float wcDepth = depthF;
      vec3 sigmaAbs = uWaterMode > 2.5
        ? vec3(0.88, 0.34, 0.12)
        : (uWaterMode > 1.5 ? vec3(0.76, 0.26, 0.13) : vec3(0.68, 0.27, 0.14));
      float waterColDepth = 0.28 + wcDepth * 4.85;
      float opticalDepth = waterColDepth / max(abs(V.y), 0.26);
      vec3 beerTrans = exp(-sigmaAbs * opticalDepth * 0.42);
      vec3 lit = baseLit * beerTrans + abyssCol * (1.0 - beerTrans);

      float chopScale = 1.0 + windAg * 0.58 + pulseAg * 0.42;
      float wNx = (sin(vWorldPos.x * 2.5 + uTime * 0.72) * 0.085 + cos(vWorldPos.z * 4.1 - vWorldPos.x * 1.9 + uTime * 0.95) * 0.045) * chopScale;
      float wNz = (cos(vWorldPos.z * 2.3 - uTime * 0.62) * 0.085 + sin(vWorldPos.x * 3.8 + vWorldPos.z * 2.2 - uTime * 0.82) * 0.045) * chopScale;
      {
        float gScaleN = (0.55 + clamp(windAg, 0.0, 1.5) * 0.65) * (uPs1Snap > 1.5 ? 0.42 : 1.0);
        vec2 gDirs[4];
        gDirs[0] = vec2(0.82, 0.57); gDirs[1] = vec2(-0.60, 0.80);
        gDirs[2] = vec2(0.35, -0.94); gDirs[3] = vec2(-0.91, -0.41);
        float gSteep[4];
        gSteep[0] = 0.16; gSteep[1] = 0.13; gSteep[2] = 0.10; gSteep[3] = 0.08;
        float gLen[4];
        gLen[0] = 5.4; gLen[1] = 3.6; gLen[2] = 2.3; gLen[3] = 1.5;
        float gSpd[4];
        gSpd[0] = 1.05; gSpd[1] = 1.25; gSpd[2] = 1.45; gSpd[3] = 1.70;
        for (int gi = 0; gi < 4; gi++) {
          float k = 6.283185 / gLen[gi];
          float c = sqrt(9.8 / k) * gSpd[gi];
          float f = k * (dot(gDirs[gi], vWorldPos.xz) - c * uTime * 0.55);
          float wa = gSteep[gi] * 0.35 * gScaleN * cos(f);
          wNx -= gDirs[gi].x * wa;
          wNz -= gDirs[gi].y * wa;
        }
      }

      if (uWaterMode > 2.5) {
        vec2 dw = vWorldPos.xz - vec2(-10.5, -7.2);
        float rw2 = dot(dw, dw);
        if (rw2 < 40.96 && rw2 > 0.02) {
          float rw = sqrt(rw2);
          float swAmp = (1.0 - smoothstep(0.8, 6.4, rw)) * 0.22;
          vec2 tang = vec2(-dw.y, dw.x) / rw;
          float spir = sin(rw * 4.2 - uTime * 3.2);
          wNx += tang.x * spir * swAmp;
          wNz += tang.y * spir * swAmp;
        }
      } else if (uWaterMode < 1.5) {
        vec2 dWf = vWorldPos.xz - vec2(-5.2, -19.15);
        float rWf2 = dot(dWf, dWf);
        if (rWf2 < 23.04 && rWf2 > 0.004) {
          float rWf = sqrt(rWf2);
          float wfRipple = sin(rWf * 7.5 - uTime * 6.5) * (1.0 - smoothstep(0.5, 4.8, rWf)) * 0.22;
          wNx += (dWf.x / rWf) * wfRipple;
          wNz += (dWf.y / rWf) * wfRipple;
        }
      }

      float dynFoam = 0.0;
      if (uWaterWakeMeta.w > 0.5 && dot(boatFwd, boatFwd) > 0.04) {
        vec2 relB = vWorldPos.xz - boatPos;
        if (dot(relB, relB) < 82.0) {
          vec2 bDir = normalize(boatFwd);
          vec2 bSide = vec2(-bDir.y, bDir.x);
          float aft = dot(relB, -bDir);
          float lat = dot(relB, bSide);
          float isTwinJet = step(1.5, uWaterWakeMeta.w);
          float halfHullW = mix(0.78, 0.92, isTwinJet);
          float halfHullL = mix(1.34, 1.58, isTwinJet);
          // Subtle hull-waterline contact ripple & delicate watercolor foam kiss (also active at rest)
          float hullDist = length(vec2(lat / halfHullW, (aft + 0.16) / halfHullL));
          if (hullDist > 0.72 && hullDist < 1.40) {
            float ringK = exp(-pow((hullDist - 1.00) * 6.0, 2.0));
            float rippleWave = sin(hullDist * 18.0 - uTime * (2.5 + boatSpd * 3.0)) * ringK * (0.042 + boatSpd * 0.036);
            vec2 rDir = normalize(relB + vec2(1e-4, 0.0));
            wNx += rDir.x * rippleWave;
            wNz += rDir.y * rippleWave;
            float nKiss = wcNoise(vWorldPos.xz * 2.6 + uTime * 0.25);
            dynFoam = max(dynFoam, ringK * (0.13 + 0.09 * nKiss));
          }
          if (boatSpd > 0.04) {
            if (isTwinJet > 0.5) {
              // Bow foam along sleek hydrodynamic clipper prow
              if (aft > -1.78 && aft < -0.78 && abs(lat) < 0.86) {
                float bowQ = clamp(1.0 - abs(abs(lat) - max(0.0, (aft + 1.72) * 0.58)) / 0.26, 0.0, 1.0);
                float bowEnv = bowQ * bowQ * smoothstep(-1.78, -1.48, aft) * (1.0 - smoothstep(-1.02, -0.78, aft)) * clamp(boatSpd, 0.0, 1.35);
                float nBow = 0.65 + 0.35 * wcNoise(vWorldPos.xz * 2.8 - bDir * uTime * 1.5);
                dynFoam = max(dynFoam, bowEnv * 0.66 * nBow);
              }
              // Gentle lateral hull Kelvin ripples
              if (aft > -1.68 && aft < 7.8) {
                float armPos = 0.36 + max(0.0, aft + 1.52) * 0.34;
                float armDiff = abs(lat) - armPos;
                float armW = 0.36 + max(0.0, aft) * 0.070;
                float armQ = clamp(1.0 - abs(armDiff) / armW, 0.0, 1.0);
                float armEnv = armQ * armQ * (1.0 - smoothstep(1.4, 7.8, aft)) * smoothstep(-1.68, -0.35, aft) * clamp(boatSpd, 0.0, 1.35);
                float armSlope = -armDiff * 3.4 * armEnv * sign(lat + 1e-4);
                wNx += bSide.x * armSlope * 0.20 - bDir.x * armEnv * 0.07;
                wNz += bSide.y * armSlope * 0.20 - bDir.y * armEnv * 0.07;
                dynFoam = max(dynFoam, armEnv * 0.64);
              }
              // Two independent wakes aligned with rear turbines (lat = +-0.88) that progressively converge aft
              if (aft > 0.78 && aft < 8.8) {
                float mergeT = smoothstep(0.95, 5.2, aft);
                float jetLat = mix(0.88, 0.16, mergeT);
                float jetW = mix(0.24, 0.62, mergeT);
                float jetD = min(abs(lat - jetLat), abs(lat + jetLat));
                float jetQ = clamp(1.0 - jetD / jetW, 0.0, 1.0);
                float jetEnv = jetQ * jetQ * smoothstep(0.78, 1.35, aft) * (1.0 - smoothstep(4.2, 8.8, aft)) * clamp(boatSpd, 0.0, 1.45);
                float jetChop = sin(aft * 10.5 - uTime * 11.5 + jetD * 4.5) * jetEnv;
                float nJet = 0.68 + 0.32 * wcNoise(vWorldPos.xz * 3.2 - bDir * uTime * 2.2);
                wNx += bDir.x * jetChop * 0.16 + bSide.x * sign(lat) * jetEnv * 0.08;
                wNz += bDir.y * jetChop * 0.16 + bSide.y * sign(lat) * jetEnv * 0.08;
                dynFoam = max(dynFoam, clamp(jetEnv * 0.96 * nJet, 0.0, 1.05));
              }
            } else {
              // Subtle curved bow contact foam fillet
              if (aft > -1.44 && aft < -0.62 && abs(lat) < 0.72) {
                float bowQ = clamp(1.0 - abs(abs(lat) - max(0.0, (aft + 1.36) * 0.62)) / 0.26, 0.0, 1.0);
                float bowEnv = bowQ * bowQ * smoothstep(-1.44, -1.20, aft) * (1.0 - smoothstep(-0.82, -0.62, aft)) * clamp(boatSpd, 0.0, 1.25);
                float nBow = 0.65 + 0.35 * wcNoise(vWorldPos.xz * 2.8 - bDir * uTime * 1.4);
                dynFoam = max(dynFoam, bowEnv * 0.58 * nBow);
              }
              if (aft > -1.40 && aft < 7.4) {
                float armPos = 0.34 + max(0.0, aft + 1.25) * 0.38;
                float armDiff = abs(lat) - armPos;
                float armW = 0.38 + max(0.0, aft) * 0.075;
                float armQ = clamp(1.0 - abs(armDiff) / armW, 0.0, 1.0);
                float armEnv = armQ * armQ * (1.0 - smoothstep(1.0, 7.4, aft)) * smoothstep(-1.40, -0.25, aft) * clamp(boatSpd, 0.0, 1.35);
                float armSlope = -armDiff * 3.8 * armEnv * sign(lat + 1e-4);
                wNx += bSide.x * armSlope * 0.24 - bDir.x * armEnv * 0.09;
                wNz += bSide.y * armSlope * 0.24 - bDir.y * armEnv * 0.09;

                float sternQ = clamp(1.0 - abs(lat) / 0.82, 0.0, 1.0);
                float sternEnv = sternQ * sternQ * smoothstep(0.0, 0.72, aft) * (1.0 - smoothstep(1.1, 4.2, aft)) * clamp(boatSpd, 0.0, 1.35);
                float sternChop = sin(aft * 9.0 - uTime * 10.5 + lat * 3.8) * sternEnv;
                wNx += bDir.x * sternChop * 0.15;
                wNz += bDir.y * sternChop * 0.15;
                dynFoam = max(dynFoam, clamp(armEnv * 0.82 + sternEnv * (0.44 + 0.24 * sin(aft * 6.0 - uTime * 8.5)), 0.0, 1.05));
              }
            }
          }
        }
      }

      for (int i = 0; i < 8; i++) {
        vec4 imp = uWaterImpulses[i];
        if (imp.w > 0.002) {
          vec2 dVec = vWorldPos.xz - imp.xy;
          float rad = 0.12 + imp.z * (1.55 + imp.w * 1.15);
          float maxR = rad + 0.82;
          float d2 = dot(dVec, dVec);
          if (d2 < maxR * maxR) {
            float dist = sqrt(d2);
            float ringDiff = dist - rad;
            if (abs(ringDiff) < 0.80) {
              float fade = (1.0 - imp.z) * imp.w;
              float u1 = clamp(1.0 - abs(ringDiff) / 0.48, 0.0, 1.0);
              float u2 = clamp(1.0 - abs(ringDiff + 0.34) / 0.38, 0.0, 1.0);
              float env = u1 * u1 * fade;
              float sec = u2 * u2 * fade * 0.55;
              float waveEnv = env + sec;
              float slope = (-ringDiff * 4.8 * env - (ringDiff + 0.34) * 3.8 * sec);
              vec2 rDir = dist > 0.03 ? (dVec / dist) : vec2(1.0, 0.0);
              wNx += rDir.x * slope * 0.14;
              wNz += rDir.y * slope * 0.14;
            }
          }
        }
      }

      vec2 wfUv = (vWorldPos.xz - uWaterFieldBounds.xy) * uWaterFieldBounds.zw;
      float jacFoam = 0.0;
      if (wfUv.x > 0.02 && wfUv.x < 0.98 && wfUv.y > 0.02 && wfUv.y < 0.98) {
        vec4 wf = texture2D(uWaterFieldTex, wfUv);
        wNx += (wf.g - 0.5) * 1.95;
        wNz += (wf.b - 0.5) * 1.95;
        dynFoam = max(dynFoam, wf.a * 0.42);

        // Jacobian determinant of wave surface compression (subtle crest foam)
        float eps = 1.0 / 64.0;
        vec2 wfR = texture2D(uWaterFieldTex, wfUv + vec2(eps, 0.0)).gb - 0.5;
        vec2 wfL = texture2D(uWaterFieldTex, wfUv - vec2(eps, 0.0)).gb - 0.5;
        vec2 wfU = texture2D(uWaterFieldTex, wfUv + vec2(0.0, eps)).gb - 0.5;
        vec2 wfD = texture2D(uWaterFieldTex, wfUv - vec2(0.0, eps)).gb - 0.5;
        float jScale = 2.2;
        float jxx = 1.0 - jScale * (wfR.x - wfL.x);
        float jzz = 1.0 - jScale * (wfU.y - wfD.y);
        float jxz = -jScale * 0.5 * ((wfU.x - wfD.x) + (wfR.y - wfL.y));
        float jacobian = jxx * jzz - jxz * jxz;
        jacFoam = clamp(smoothstep(0.68, 0.18, jacobian) * 0.52, 0.0, 0.52);
      }
      // Subtle procedural wave-crest foam fallback across open water
      float slopeSq = wNx * wNx + wNz * wNz;
      float procJac = clamp(smoothstep(0.24, 0.56, slopeSq) * (0.55 + 0.45 * brushN), 0.0, 0.34);
      jacFoam = max(jacFoam, procJac);

      vec3 wn = normalize(vec3(wNx, 1.0, wNz));
      float NdotV = max(dot(wn, V), 0.03);
      float omnv = 1.0 - NdotV;
      float omnv2 = omnv * omnv;
      float fresnel = clamp(0.03 + 0.56 * omnv2 * omnv2, 0.0, 0.66);
      vec3 R = reflect(-V, wn);
      vec3 skyRefl = mix(uFogColor * 0.94, uSkyBounceColor * 1.12, clamp(R.y * 1.35, 0.0, 1.0));
      if (uReflStrength > 0.01 && uResolution.x > 1.0 && uResolution.y > 1.0) {
        vec2 screenUv = gl_FragCoord.xy / uResolution;
        float edgeX = smoothstep(0.0, 0.12, screenUv.x) * smoothstep(1.0, 0.88, screenUv.x);
        float edgeY = smoothstep(0.0, 0.14, screenUv.y) * smoothstep(1.0, 0.86, screenUv.y);
        float wallClear = uWaterMode < 1.5 ? (1.0 - clamp(max(shWestWall, max(shNorth, shSouth)) * 0.72, 0.0, 0.72)) : 1.0;
        vec2 reflUv = clamp(vec2(screenUv.x, 1.0 - screenUv.y) + vec2(wNx, wNz) * 0.024, 0.006, 0.994);
        vec3 planarCol = texture2D(uReflTex, reflUv).rgb;
        float reflWeight = clamp(uReflStrength, 0.0, 0.36) * edgeX * edgeY * wallClear;
        skyRefl = mix(skyRefl, planarCol, reflWeight);
      }
      lit = mix(lit, skyRefl, fresnel * (0.18 + 0.30 * realK));

      float vCaus = voronoiCaustic(vWorldPos.xz * 0.76 + vec2(wNx, wNz) * 0.95 + vec2(uTime * 0.09, -uTime * 0.07), uTime);
      float softCaus = pow(clamp(vCaus, 0.0, 1.0), 0.82);
      float shallowVis = (1.0 - smoothstep(0.06, 0.46, wcDepth));
      float dayVis = clamp(sunD.y * 1.5 + 0.25, 0.22, 1.0);
      lit += mix(vec3(0.28, 0.86, 0.98), uSunColor * 1.06, 0.50) * softCaus * shallowVis * dayVis * (0.12 + 0.14 * realK);

      // Smooth dual-lobe GGX specular reflection moving continuously with sun/moon arc
      vec3 H = normalize(sunD + V);
      float NdotH = max(dot(wn, H), 0.0);
      float NdotL = max(dot(wn, sunD), 0.05);
      float rTight = mix(0.12, 0.23, clamp(windAg * 0.65, 0.0, 1.0));
      float aT2 = rTight * rTight;
      float dT = NdotH * NdotH * (aT2 - 1.0) + 1.0;
      float ggxTight = aT2 / (3.14159 * dT * dT + 0.0005);
      float rBroad = 0.36;
      float aB2 = rBroad * rBroad;
      float dB = NdotH * NdotH * (aB2 - 1.0) + 1.0;
      float ggxBroad = aB2 / (3.14159 * dB * dB + 0.0005);
      float daySunK = smoothstep(-0.05, 0.28, sunD.y);
      float nightMoonK = 1.0 - daySunK;
      vec3 sunSpecTint = mix(uSunColor, vec3(1.0, 0.90, 0.68), 0.32);
      vec3 moonSpecTint = vec3(0.68, 0.84, 1.0);
      vec3 specColor = mix(moonSpecTint, sunSpecTint, daySunK);
      float ggxAmt = (ggxTight * 0.09 + ggxBroad * 0.12) * NdotL * (0.48 + 0.40 * realK);
      float specCap = mix(0.18, 0.36, daySunK) * (1.0 - 0.25 * wcK);
      lit += specColor * min(ggxAmt * (0.65 + 0.35 * nightMoonK), specCap);

      vec3 dL = uLanternPos - vWorldPos;
      float lDist = length(dL);
      float lAtt = clamp(1.0 - lDist / 8.2, 0.0, 1.0);
      if (lAtt > 0.002) {
        float lSpec = pow(max(dot(wn, normalize(dL / max(lDist, 0.001) + V)), 0.0), 18.0);
        lit += uLanternColor * (lAtt * lAtt) * (0.34 + 0.20 * sin(vWorldPos.z * 5.0 + uTime * 3.2) + lSpec * 0.62 * realK);
      }

      vec3 dF = uCampfirePos - vWorldPos;
      float fDist = length(dF);
      float fAtt = clamp(1.0 - fDist / 9.8, 0.0, 1.0);
      if (fAtt > 0.002) {
        float fSpec = pow(max(dot(wn, normalize(dF / max(fDist, 0.001) + V)), 0.0), 16.0);
        lit += uCampfireColor * (fAtt * fAtt) * (0.28 + 0.18 * cos(vWorldPos.x * 4.5 - uTime * 2.8) + fSpec * 0.56 * realK);
      }

      for (int i = 0; i < 6; i++) {
        float rad = uExtraLightColor[i].a;
        if (rad > 0.01) {
          vec3 dE = uExtraLightPos[i] - vWorldPos;
          float eDist = length(dE);
          float eAtt = clamp(1.0 - eDist / rad, 0.0, 1.0);
          if (eAtt > 0.002) {
            float eSpec = pow(max(dot(wn, normalize(dE / max(eDist, 0.001) + V)), 0.0), 16.0);
            lit += uExtraLightColor[i].rgb * (eAtt * eAtt) * (0.22 + eSpec * 0.62 * realK);
          }
        }
      }

      float totalFoam = clamp(max(foamAmt, max(dynFoam, jacFoam)), 0.0, 0.90);
      float wcFoam = mix(totalFoam, smoothstep(0.28, 0.56, totalFoam + (brushN - 0.5) * 0.12), wcK * 0.55);
      vec3 foamLight = vec3(0.86, 0.98, 1.0) * (uAmbientColor + uSunColor * 0.68 + uSkyBounceColor * 0.24);
      lit = mix(lit, foamLight, clamp(wcFoam * 0.52, 0.0, 0.68));
      // Subtle bioluminescent plankton triggered by boat wake & deep currents at night or in Celestial Grotto
      float nightBio = smoothstep(0.30, -0.10, sunD.y);
      float grottoBio = uWaterMode > 2.5 ? 0.82 : 0.0;
      float bioMask = clamp(max(nightBio, grottoBio), 0.0, 1.0);
      if (bioMask > 0.02) {
        float bioSpark = 0.55 + 0.45 * sin(vWorldPos.x * 5.2 + vWorldPos.z * 4.7 - uTime * 3.8);
        float bioEnergy = clamp(dynFoam * 0.85 + jacFoam * 0.35 + wcDepth * 0.14, 0.0, 0.85);
        vec3 bioCol = uWaterMode > 2.5 ? vec3(0.24, 0.86, 1.0) : vec3(0.16, 0.96, 0.78);
        lit += bioCol * (bioEnergy * bioSpark * bioMask * 0.40);
      }
      if (wcK > 0.01) {
        lit *= 1.0 + (paperG - 0.5) * 0.04 * wcK;
      }

      float fogFactor = clamp((vDist - uFogStart) / max(uFogEnd - uFogStart, 0.01), 0.0, 1.0);
      vec3 col = mix(lit, uFogColor, fogFactor);
      vec3 over = max(col - vec3(0.86), vec3(0.0));
      col = col - over * (0.34 / (vec3(1.0) + over));

      float ps1Grade = 1.0 - wcK;
      if (ps1Grade > 0.05) {
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 steelTint = col * vec3(0.91, 0.95, 1.07);
        col = mix(col, steelTint, (1.0 - smoothstep(0.15, 0.65, lum)) * 0.22 * ps1Grade);
      }

      if (uDither > 0.2) {
        float d = (bayer4x4(gl_FragCoord.xy) - 0.5) / 24.0;
        if (uDither > 0.8) {
          col = floor((col + d) * 31.0 + 0.5) / 31.0;
        } else {
          col = floor((col + d * 0.45) * 95.0 + 0.5) / 95.0;
        }
      }

      float absOpacity = 1.0 - dot(beerTrans, vec3(0.333));
      float baseCurve = smoothstep(0.06, 0.76, absOpacity);
      float targetAlpha = clamp(mix(0.26, 0.84, baseCurve) + wcFoam * 0.25 + fresnel * 0.10, 0.25, 0.89);
      float alphaScale = clamp(uAlpha / 0.56, 0.48, 1.06);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(texColor.a * targetAlpha * alphaScale, 0.0, 0.90));
    }
  `;

  const FS_CLOUDS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;
    varying float vAo;
    varying vec3 vColor;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uAmbientColor;
    uniform vec3 uSkyBounceColor;
    uniform vec3 uFogColor;
    uniform vec3 uTintColor;
    uniform vec3 uWindParams;
    uniform vec4 uCloudParams;
    uniform float uTime;
    uniform float uWatercolor;
    uniform float uDither;
    uniform float uAlpha;
    uniform float uCloudQuality;

    float cHash(vec3 p) {
      p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    float cNoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(
          mix(cHash(i + vec3(0,0,0)), cHash(i + vec3(1,0,0)), f.x),
          mix(cHash(i + vec3(0,1,0)), cHash(i + vec3(1,1,0)), f.x),
          f.y
        ),
        mix(
          mix(cHash(i + vec3(0,0,1)), cHash(i + vec3(1,0,1)), f.x),
          mix(cHash(i + vec3(0,1,1)), cHash(i + vec3(1,1,1)), f.x),
          f.y
        ),
        f.z
      );
    }

    float cloudFbm(vec3 p) {
      float v = 0.0;
      float a = 0.52;
      for (int i = 0; i < 3; i++) {
        v += a * cNoise(p);
        p = p * 2.07 + vec3(13.1, 7.7, 5.3);
        a *= 0.48;
      }
      return v;
    }

    float sampleCloudDensity(vec3 p, float minY, float maxY, float coverage, vec2 windDrift) {
      float h = clamp((p.y - minY) / (maxY - minY), 0.0, 1.0);
      float heightProfile = smoothstep(0.0, 0.24, h) * smoothstep(1.0, 0.45, h);
      if (heightProfile <= 0.001) return 0.0;
      vec3 q = vec3((p.x + windDrift.x) * 0.022, p.y * 0.045, (p.z + windDrift.y) * 0.022);
      float n = cloudFbm(q);
      float detail = cNoise(q * 2.6 + vec3(0.0, uTime * 0.04, 0.0)) * 0.16;
      float base = n - detail * (1.0 - h);
      return max(0.0, (base - (1.0 - coverage)) / max(coverage, 0.1)) * heightProfile;
    }

    float hgPhase(float cosTheta, float g) {
      float g2 = g * g;
      return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.05), 1.5));
    }

    float bayer4x4Cloud(vec2 p) {
      float x = mod(floor(p.x), 4.0);
      float y = mod(floor(p.y), 4.0);
      float idx = x + y * 4.0;
      float m = 0.0;
      if (idx < 0.5) m = 0.0; else if (idx < 1.5) m = 8.0; else if (idx < 2.5) m = 2.0; else if (idx < 3.5) m = 10.0;
      else if (idx < 4.5) m = 12.0; else if (idx < 5.5) m = 4.0; else if (idx < 6.5) m = 14.0; else if (idx < 7.5) m = 6.0;
      else if (idx < 8.5) m = 3.0; else if (idx < 9.5) m = 11.0; else if (idx < 10.5) m = 1.0; else if (idx < 11.5) m = 9.0;
      else if (idx < 12.5) m = 15.0; else if (idx < 13.5) m = 7.0; else if (idx < 14.5) m = 13.0; else m = 5.0;
      return m / 16.0;
    }

    void main() {
      vec3 rd = normalize(vWorldPos - uCamPos);
      if (rd.y <= 0.03) discard;

      float minY = 18.0;
      float maxY = 44.0;
      float tMin = (minY - uCamPos.y) / rd.y;
      float tMax = (maxY - uCamPos.y) / rd.y;
      float tStart = max(0.0, min(tMin, tMax));
      float tEnd = min(220.0, max(tMin, tMax));
      if (tEnd <= tStart) discard;

      float coverage = clamp(uCloudParams.x, 0.15, 0.92);
      float densityMul = clamp(uCloudParams.y, 0.2, 1.8);
      float windSpd = uCloudParams.z;
      float nightK = clamp(uCloudParams.w, 0.0, 1.0);
      vec2 windDir = length(uWindParams.yz) > 0.01 ? normalize(uWindParams.yz) : vec2(-0.8, 0.5);
      vec2 windDrift = windDir * (uTime * (2.2 + windSpd * 2.4));

      vec3 sunD = normalize(uSunDir);
      float cosSun = dot(rd, sunD);
      float phase = mix(0.28, hgPhase(cosSun, 0.60) * 2.05, 0.78);

      bool lowQ = uCloudQuality < 0.75;
      int activeSteps = lowQ ? 5 : 10;
      int activeLightSteps = lowQ ? 1 : 3;
      float dt = (tEnd - tStart) / float(activeSteps);
      float jitter = bayer4x4Cloud(gl_FragCoord.xy) * dt * 0.65;

      float transmittance = 1.0;
      vec3 accumLight = vec3(0.0);

      for (int i = 0; i < 10; i++) {
        if (i >= activeSteps) break;
        float tRay = tStart + (float(i) + 0.25) * dt + jitter;
        vec3 pos = uCamPos + rd * tRay;
        float dens = sampleCloudDensity(pos, minY, maxY, coverage, windDrift) * densityMul;
        if (dens > 0.004) {
          float lightOptical = 0.0;
          for (int j = 0; j < 3; j++) {
            if (j >= activeLightSteps) break;
            vec3 lPos = pos + sunD * (float(j + 1) * 3.8);
            lightOptical += sampleCloudDensity(lPos, minY, maxY, coverage, windDrift) * 3.8;
          }
          float sunTrans = exp(-lightOptical * 0.48);
          float powder = 1.0 - exp(-dens * dt * 0.24);
          float energy = mix(sunTrans, sunTrans * (0.42 + 1.05 * powder), 0.62);

          vec3 shadowBelly = uSkyBounceColor * 0.52 + uAmbientColor * 0.34;
          vec3 baseCloud = mix(shadowBelly, uTintColor, 0.58);
          vec3 litStep = baseCloud + uSunColor * (energy * phase * 1.08);
          litStep = mix(litStep, baseCloud * 0.70 + vec3(0.05, 0.09, 0.17), nightK * 0.70);

          float stepAlpha = 1.0 - exp(-dens * dt * 0.125);
          accumLight += transmittance * litStep * stepAlpha;
          transmittance *= (1.0 - stepAlpha);
          if (transmittance < 0.03) break;
        }
      }

      float cloudAlpha = clamp((1.0 - transmittance) * smoothstep(0.02, 0.16, rd.y) * uAlpha, 0.0, 0.92);
      if (cloudAlpha <= 0.01) discard;

      float wcK = clamp(uWatercolor, 0.0, 1.0);
      vec3 col = accumLight / max(1.0 - transmittance, 0.001);
      // Soft atmospheric horizon blend
      float horFade = smoothstep(0.015, 0.30, rd.y);
      col = mix(uFogColor, col, horFade);

      if (wcK > 0.05) {
        // Stylized watercolor cel-puff warmth & paper tooth
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        float qLum = mix(lum, floor(lum * 5.0 + 0.5) / 5.0, 0.36 * wcK);
        col *= qLum / max(lum, 0.001);
      }

      if (uDither > 0.2) {
        float d = (bayer4x4Cloud(gl_FragCoord.xy) - 0.5) / 24.0;
        col = floor((col + d) * 31.0 + 0.5) / 31.0;
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), cloudAlpha);
    }
  `;

  const VS_GPU_PARTICLES = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    attribute vec3 aPos;
    attribute vec2 aUv;

    attribute vec3 aPOrigin;
    attribute vec3 aPVel;
    attribute vec4 aPMeta;
    attribute vec3 aPColor;

    uniform mat4 uView;
    uniform mat4 uProj;
    uniform vec3 uCamPos;
    uniform float uTime;
    uniform vec3 uWindParams;
    uniform float uPlanetCurve;
    uniform vec2 uCurveCenter;
    uniform float uPs1Snap;
    uniform vec4 uGpuPWeather;

    varying vec2 vUv;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vDist;
    varying float vKind;

    void main() {
      float kind = aPMeta.w;
      float size = aPMeta.z;
      float life = max(aPMeta.y, 0.01);
      float spawnT = aPMeta.x;
      vec3 centerPos = aPOrigin;
      float pAlpha = 1.0;
      float sx = size;
      float sy = size;

      vec2 windDir = length(uWindParams.yz) > 0.01 ? normalize(uWindParams.yz) : vec2(-0.8, 0.5);
      float windSpd = 0.6 + uWindParams.x * 1.4;

      if (kind < 0.5) {
        // Kind 0: Ambient canyon wind motes / pollen wrapping around focus
        pAlpha = uGpuPWeather.y;
        if (pAlpha <= 0.01) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vec3 box = vec3(28.0, 5.5, 28.0);
        vec3 drift = vec3(windDir.x * windSpd * 1.15, 0.14, windDir.y * windSpd * 1.15) * uTime;
        vec3 rel = mod(aPOrigin + drift - vec3(uCurveCenter.x, 0.6, uCurveCenter.y) + box * 0.5, box) - box * 0.5;
        centerPos = vec3(uCurveCenter.x, 2.4, uCurveCenter.y) + rel;
        centerPos.y += sin(uTime * 1.8 + aPVel.x * 6.28) * 0.32;
        centerPos.x += cos(uTime * 1.3 + aPVel.y * 6.28) * 0.22;
        pAlpha *= 0.45 + 0.55 * abs(sin(uTime * 1.4 + aPVel.z * 6.28));
      } else if (kind < 1.5) {
        // Kind 1: GPU Rain / Ether-Rain streaks wrapping around camera
        pAlpha = uGpuPWeather.x;
        if (pAlpha <= 0.01) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vec3 box = vec3(26.0, 14.0, 26.0);
        vec3 fall = vec3(windDir.x * windSpd * 2.2, -13.5, windDir.y * windSpd * 2.2) * uTime;
        vec3 camCenter = vec3(uCamPos.x, max(4.0, uCamPos.y + 1.5), uCamPos.z);
        vec3 rel = mod(aPOrigin + fall - camCenter + box * 0.5, box) - box * 0.5;
        centerPos = camCenter + rel;
        sx = size * 0.22;
        sy = size * 4.2;
      } else if (kind < 2.5) {
        // Kind 2: Night / Dusk fireflies & ether wisps
        pAlpha = uGpuPWeather.z;
        if (pAlpha <= 0.01) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        centerPos.x += sin(uTime * 1.2 + aPVel.x * 6.28) * 0.85;
        centerPos.y += sin(uTime * 1.9 + aPVel.y * 6.28) * 0.35;
        centerPos.z += cos(uTime * 1.1 + aPVel.z * 6.28) * 0.85;
        float blink = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * 3.4 + spawnT * 6.28), 2.0);
        pAlpha *= blink;
      } else if (kind < 3.5) {
        // Kind 3: Ballistic GPU burst particles (splashes, sparks, smoke)
        float age = uTime - spawnT;
        if (age < 0.0 || age >= life) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        float u = age / life;
        float grav = aPVel.y > 0.0 ? -4.8 : -2.6;
        centerPos = aPOrigin + aPVel * age + vec3(0.0, 0.5 * grav * age * age, 0.0);
        float scFade = mix(1.0, 0.22, u);
        sx = size * scFade;
        sy = size * scFade;
        pAlpha = 1.0 - u * u;
      } else {
        // Kind 4: Soft wind-blown path dust skimming camp trails and plateau ground
        pAlpha = uGpuPWeather.w;
        if (pAlpha <= 0.01) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vec3 boxMin = vec3(4.9, 1.35, -6.0);
        vec3 boxSpan = vec3(13.6, 0.42, 13.2);
        vec3 drift = vec3(windDir.x * windSpd * 0.72, 0.0, windDir.y * windSpd * 0.72) * uTime;
        centerPos = boxMin + mod(aPOrigin - boxMin + drift, boxSpan);
        centerPos.y += abs(sin(uTime * 0.95 + aPVel.x * 6.28)) * 0.14;
        float dCam = length(centerPos - uCamPos);
        float distFade = 1.0 - smoothstep(10.0, 23.0, dCam);
        float pulse = 0.55 + 0.45 * sin(uTime * 1.1 + aPVel.y * 6.28);
        float wPulse = 0.85 + 0.25 * sin(uTime * 0.75 + aPVel.z * 6.28);
        sx = size * wPulse;
        sy = size * 0.48 * wPulse;
        pAlpha *= distFade * pulse;
      }

      if (uPlanetCurve > 0.0001) {
        vec2 dC = centerPos.xz - uCurveCenter;
        float r2 = dot(dC, dC);
        float outerR = max(0.0, length(dC) - 6.2);
        centerPos.y -= uPlanetCurve * (0.28 * r2 + 1.15 * outerR * outerR);
      }

      vec3 camRight = vec3(uView[0][0], uView[1][0], uView[2][0]);
      vec3 camUp = kind > 0.5 && kind < 1.5
        ? normalize(vec3(-windDir.x * windSpd * 0.16, 1.0, -windDir.y * windSpd * 0.16))
        : vec3(uView[0][1], uView[1][1], uView[2][1]);
      vec3 worldPos = centerPos + camRight * (aPos.x * sx) + camUp * (aPos.y * sy);
      vec4 viewPos = uView * vec4(worldPos, 1.0);
      vec4 clipPos = uProj * viewPos;

      if (uPs1Snap > 0.5 && clipPos.w > 0.1) {
        float snapX = uPs1Snap > 1.5 ? 160.0 : 480.0;
        float snapY = uPs1Snap > 1.5 ? 90.0 : 270.0;
        vec4 snapped = clipPos;
        snapped.xyz = clipPos.xyz / clipPos.w;
        snapped.x = floor(snapX * snapped.x + 0.5) / snapX;
        snapped.y = floor(snapY * snapped.y + 0.5) / snapY;
        snapped.xyz *= clipPos.w;
        gl_Position = snapped;
      } else {
        gl_Position = clipPos;
      }

      vUv = aUv;
      vColor = aPColor;
      vAlpha = pAlpha;
      vDist = length(viewPos.xyz);
      vKind = kind;
    }
  `;

  const FS_GPU_PARTICLES = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    varying vec2 vUv;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vDist;
    varying float vKind;

    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform float uAlpha;
    uniform float uDither;

    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float shapeA = 1.0;
      if (vKind > 0.5 && vKind < 1.5) {
        // Vertical rain streak
        float core = 1.0 - smoothstep(0.15, 0.85, abs(p.x));
        float tip = 1.0 - smoothstep(0.35, 1.0, abs(p.y));
        shapeA = core * tip;
      } else if (vKind > 1.5 && vKind < 2.5) {
        // Soft glowing firefly orb
        float r = length(p);
        shapeA = exp(-r * r * 3.6);
      } else if (vKind > 3.5) {
        // Soft diffused wind-blown camp dust puff
        float r = length(p);
        shapeA = exp(-r * r * 2.3) * 0.52;
      } else {
        // Soft diamond/circle mote or spark
        float r = length(p);
        shapeA = 1.0 - smoothstep(0.25, 0.98, r);
      }

      float a = shapeA * vAlpha * uAlpha;
      if (a <= 0.02) discard;

      float fogFactor = clamp((vDist - uFogStart) / max(uFogEnd - uFogStart, 0.01), 0.0, 1.0);
      vec3 col = mix(vColor, uFogColor, fogFactor * 0.72);

      if (uDither > 0.8) {
        float lum = floor((dot(col, vec3(0.333))) * 31.0 + 0.5) / 31.0;
        col *= lum / max(dot(col, vec3(0.333)), 0.001);
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(a, 0.0, 1.0));
    }
  `;

  const VS_SHADOW = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    attribute vec3 aPos;
    attribute vec2 aUv;
    uniform mat4 uModel;
    uniform mat4 uLightVP;
    varying vec2 vUv;
    void main() {
      vUv = aUv;
      gl_Position = uLightVP * uModel * vec4(aPos, 1.0);
    }
  `;

  const FS_SHADOW = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform float uAlphaTest;
    vec4 packDepthRGBA(float depth) {
      const vec4 bitShift = vec4(1.0, 255.0, 65025.0, 16581375.0);
      const vec4 bitMask = vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
      vec4 res = fract(depth * bitShift);
      res -= res.yzww * bitMask;
      return res;
    }
    void main() {
      if (uAlphaTest > 0.5 && texture2D(uTex, vUv).a < 0.4) discard;
      gl_FragColor = packDepthRGBA(gl_FragCoord.z);
    }
  `;

  const VS_POST = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FS_BRIGHT_GODRAYS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uSceneTex;
    uniform vec4 uPostParams; // x: threshold, y: godRayStrength, z: wfShaftStrength, w: nightK
    uniform vec2 uSunScreenPos;
    uniform vec2 uWfScreenPos;
    uniform vec3 uSunColor;
    void main() {
      vec3 col = texture2D(uSceneTex, vUv).rgb;
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float thr = max(uPostParams.x, 0.35);
      float soft = clamp((lum - thr) / max(1.0 - thr, 0.05), 0.0, 1.0);
      vec3 bright = col * (soft * soft * 1.35);

      // Radial Volumetric God Rays from Sun/Moon
      vec3 rays = vec3(0.0);
      if (uPostParams.y > 0.005) {
        vec2 delta = (vUv - uSunScreenPos) * (1.0 / 8.0) * 0.88;
        vec2 uvR = vUv;
        float decay = 1.0;
        for (int i = 0; i < 8; i++) {
          uvR -= delta;
          vec3 s = texture2D(uSceneTex, clamp(uvR, 0.002, 0.998)).rgb;
          float sLum = dot(s, vec3(0.299, 0.587, 0.114));
          float skyMask = smoothstep(0.55, 0.88, sLum);
          rays += s * skyMask * decay * 0.125;
          decay *= 0.84;
        }
        float sunDist = length(vUv - uSunScreenPos);
        rays *= uSunColor * uPostParams.y * smoothstep(1.35, 0.05, sunDist);
      }

      // Waterfall Mist Volumetric Shaft
      vec3 wfRay = vec3(0.0);
      if (uPostParams.z > 0.005) {
        vec2 dWf = vUv - uWfScreenPos;
        dWf.x *= 1.8;
        float wfMask = exp(-dot(dWf, dWf) * 14.0);
        wfRay = mix(vec3(0.42, 0.86, 1.0), uSunColor, 0.45) * wfMask * uPostParams.z;
      }

      gl_FragColor = vec4(clamp(bright + rays + wfRay, 0.0, 1.0), 1.0);
    }
  `;

  const FS_BLUR = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uBlurDir;
    void main() {
      vec3 sum = texture2D(uTex, vUv).rgb * 0.227027;
      sum += texture2D(uTex, clamp(vUv + uBlurDir * 1.3846, 0.002, 0.998)).rgb * 0.316216;
      sum += texture2D(uTex, clamp(vUv - uBlurDir * 1.3846, 0.002, 0.998)).rgb * 0.316216;
      sum += texture2D(uTex, clamp(vUv + uBlurDir * 3.2307, 0.002, 0.998)).rgb * 0.070270;
      sum += texture2D(uTex, clamp(vUv - uBlurDir * 3.2307, 0.002, 0.998)).rgb * 0.070270;
      gl_FragColor = vec4(sum, 1.0);
    }
  `;

  const FS_COMPOSITE = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uSceneTex;
    uniform sampler2D uBloomTex;
    uniform float uBloomStrength;
    void main() {
      vec3 base = texture2D(uSceneTex, vUv).rgb;
      vec3 bloom = texture2D(uBloomTex, vUv).rgb;
      vec3 col = base + bloom * uBloomStrength;
      vec3 over = max(col - vec3(0.92), vec3(0.0));
      col = col - over * (0.45 / (vec3(1.0) + over));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function initWebGL(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return null;

    const shaderErrors = [];
    let programCount = 0;

    function compile(type, src, label) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s) || 'Unknown shader compile error';
        shaderErrors.push(`${label || (type === gl.VERTEX_SHADER ? 'VS' : 'FS')}: ${log}`);
        console.error(log);
      }
      return s;
    }

    function buildProg(fsSrc, extraUniNames = [], vsSrc = VS_SOURCE, extraAttribNames = [], label = 'prog') {
      const p = gl.createProgram();
      programCount += 1;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc, `${label}:VS`));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc, `${label}:FS`));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(p) || 'Unknown program link error';
        shaderErrors.push(`${label}:LINK: ${log}`);
        console.error(log);
      }
      const l = {};
      ['aPos','aNormal','aUv','aEmissive','aWind','aAo','aColor','aFishFlex'].concat(extraAttribNames).forEach(k => l[k] = gl.getAttribLocation(p, k));
      [
        'uModel','uView','uProj','uPs1Snap','uTime','uWaveAmp','uUvOffset','uPlanetCurve','uCurveCenter',
        'uWindParams','uWindGust','uPlayerPush','uTreeImpulse','uFishAnim',
        'uTex','uSunDir','uSunColor','uAmbientColor','uSkyBounceColor','uGroundBounceColor','uRealismLevel',
        'uFogColor','uFogStart','uFogEnd','uLanternPos','uLanternColor','uCampfirePos','uCampfireColor',
        'uAlpha','uAlphaTest','uDither','uTintColor','uCamPos','uWaterMode','uWatercolor','uMatPbr',
        'uWaterFieldTex','uWaterFieldBounds','uUseVertexWater',
        'uShadowTex','uLightVP','uShadowStrength','uClipY','uSurfaceMode'
      ].concat(extraUniNames).forEach(k => l[k] = gl.getUniformLocation(p, k));
      l.uExtraLightPos = gl.getUniformLocation(p, 'uExtraLightPos[0]');
      l.uExtraLightColor = gl.getUniformLocation(p, 'uExtraLightColor[0]');
      return { p, l };
    }

    function buildSimpleProg(vsSrc, fsSrc, attribNames, uniNames, label = 'simple') {
      const p = gl.createProgram();
      programCount += 1;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc, `${label}:VS`));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc, `${label}:FS`));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(p) || 'Unknown program link error';
        shaderErrors.push(`${label}:LINK: ${log}`);
        console.error(log);
      }
      const l = {};
      attribNames.forEach(k => l[k] = gl.getAttribLocation(p, k));
      uniNames.forEach(k => l[k] = gl.getUniformLocation(p, k));
      return { p, l };
    }

    const main = buildProg(FS_SOURCE, [], VS_SOURCE, [], 'main');
    const water = buildProg(FS_WATER, ['uWaterWake', 'uWaterWakeMeta', 'uLeylinePos', 'uReflTex', 'uReflStrength', 'uResolution'], VS_SOURCE, [], 'water');
    water.l.uWaterImpulses = gl.getUniformLocation(water.p, 'uWaterImpulses[0]');
    const clouds = buildProg(FS_CLOUDS, ['uCloudParams', 'uCloudQuality'], VS_SOURCE, [], 'clouds');
    const instExt = gl.getExtension('ANGLE_instanced_arrays');
    const inst = instExt ? buildProg(FS_SOURCE, [], VS_INSTANCED_SOURCE, ['aInstCol0', 'aInstCol1', 'aInstCol2', 'aInstCol3', 'aInstTint'], 'instanced') : null;
    const gpuParticles = instExt ? buildProg(FS_GPU_PARTICLES, ['uGpuPWeather'], VS_GPU_PARTICLES, ['aPOrigin', 'aPVel', 'aPMeta', 'aPColor'], 'gpuParticles') : null;
    const shadow = buildSimpleProg(VS_SHADOW, FS_SHADOW, ['aPos', 'aUv'], ['uModel', 'uLightVP', 'uTex', 'uAlphaTest'], 'shadow');
    const bright = buildSimpleProg(VS_POST, FS_BRIGHT_GODRAYS, ['aPos'], ['uSceneTex', 'uPostParams', 'uSunScreenPos', 'uWfScreenPos', 'uSunColor'], 'bright');
    const blur = buildSimpleProg(VS_POST, FS_BLUR, ['aPos'], ['uTex', 'uBlurDir'], 'blur');
    const composite = buildSimpleProg(VS_POST, FS_COMPOSITE, ['aPos'], ['uSceneTex', 'uBloomTex', 'uBloomStrength'], 'composite');
    const maxVertexTexUnits = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) || 0;
    const hasVertexTex = maxVertexTexUnits > 0;
    const uintExt = gl.getExtension('OES_element_index_uint');
    const derivExt = gl.getExtension('OES_standard_derivatives');
    const auditInfo = {
      webglVersion: gl.getParameter(gl.VERSION) || 'WebGL 1.0',
      glslVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION) || '',
      renderer: gl.getParameter(gl.RENDERER) || '',
      vendor: gl.getParameter(gl.VENDOR) || '',
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0,
      maxVertexTexUnits,
      hasVertexTex,
      instancing: !!instExt,
      gpuParticles: !!(gpuParticles && instExt),
      uintIndices: !!uintExt,
      standardDerivatives: !!derivExt,
      programCount,
      shaderErrors,
      supportedExtensions: gl.getSupportedExtensions() || []
    };

    gl.useProgram(main.p);
    return {
      gl,
      loc: main.l,
      mainProg: main.p,
      waterProg: water.p,
      waterLoc: water.l,
      cloudProg: clouds.p,
      cloudLoc: clouds.l,
      instProg: inst ? inst.p : null,
      instLoc: inst ? inst.l : null,
      gpuParticleProg: gpuParticles ? gpuParticles.p : null,
      gpuParticleLoc: gpuParticles ? gpuParticles.l : null,
      shadowProg: shadow.p,
      shadowLoc: shadow.l,
      brightProg: bright.p,
      brightLoc: bright.l,
      blurProg: blur.p,
      blurLoc: blur.l,
      compositeProg: composite.p,
      compositeLoc: composite.l,
      instExt: instExt || null,
      hasVertexTex,
      auditInfo
    };
  }

  const Math3D = {
    id: () => new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
    tr: (x,y,z) => new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),
    sc: (x,y,z) => new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]),
    ry: (r) => { const c=Math.cos(r),s=Math.sin(r); return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]); },
    rx: (r) => { const c=Math.cos(r),s=Math.sin(r); return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]); },
    rz: (r) => { const c=Math.cos(r),s=Math.sin(r); return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]); },
    mul: (a,b) => {
      const o=new Float32Array(16);
      for(let c=0;c<4;c++)for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
      return o;
    },
    persp: (fov,asp,n,f) => { const k=1/Math.tan(fov*Math.PI/360),nf=1/(n-f); return new Float32Array([k/asp,0,0,0,0,k,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0]); },
    ortho: (l,r,b,t,n,f) => {
      const rl=1/(r-l), tb=1/(t-b), fn=1/(f-n);
      return new Float32Array([2*rl,0,0,0, 0,2*tb,0,0, 0,0,-2*fn,0, -(r+l)*rl,-(t+b)*tb,-(f+n)*fn,1]);
    },
    look: (e,t,u) => {
      let zx=e[0]-t[0],zy=e[1]-t[1],zz=e[2]-t[2],zl=Math.hypot(zx,zy,zz)||1; zx/=zl;zy/=zl;zz/=zl;
      let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx,xl=Math.hypot(xx,xy,xz)||1; xx/=xl;xy/=xl;xz/=xl;
      let yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
      return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1]);
    }
  };

  window.WildApp.Gfx = { initWebGL, Math3D };
})();
