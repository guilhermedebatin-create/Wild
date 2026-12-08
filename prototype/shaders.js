window.WildApp = window.WildApp || {};

(function () {
  const VS_SOURCE = `
    precision mediump float;

    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec2 aUv;
    attribute float aEmissive;

    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    uniform float uPs1Snap;
    uniform float uTime;
    uniform float uWaveAmp;
    uniform vec2 uUvOffset;
    uniform float uPlanetCurve;
    uniform vec2 uCurveCenter;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;

    void main() {
      vec3 pos = aPos;
      if (uWaveAmp > 0.0) {
        pos.y += sin(pos.x * 1.4 + uTime * 2.5) * cos(pos.z * 1.3 + uTime * 2.0) * uWaveAmp;
      }
      vec4 worldPos = uModel * vec4(pos, 1.0);
      vec3 normW = (uModel * vec4(aNormal, 0.0)).xyz;
      if (uPlanetCurve > 0.0001) {
        vec2 dC = worldPos.xz - uCurveCenter;
        float r2 = dot(dC, dC);
        float outerR = max(0.0, length(dC) - 6.2);
        worldPos.y -= uPlanetCurve * (0.28 * r2 + 1.15 * outerR * outerR);
        normW = normalize(normW + vec3(dC.x, 0.0, dC.y) * (uPlanetCurve * 1.35));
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
    }
  `;

  const FS_SOURCE = `
    precision mediump float;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying float vDist;
    varying float vEmissive;

    uniform sampler2D uTex;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uAmbientColor;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform vec3 uLanternPos;
    uniform vec3 uLanternColor;
    uniform vec3 uCampfirePos;
    uniform vec3 uCampfireColor;
    uniform float uAlpha;
    uniform float uAlphaTest;
    uniform float uDither;
    uniform float uTime;
    uniform vec3 uTintColor;
    uniform vec3 uCamPos;
    uniform float uWaterMode;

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

    void main() {
      vec4 texColor = texture2D(uTex, vUv);
      if (uAlphaTest > 0.5 && texColor.a < 0.4) discard;
      texColor.rgb *= uTintColor;

      vec3 n = normalize(vNormal);
      float ndotl = max(dot(n, normalize(uSunDir)), 0.0);

      vec3 toLight = uLanternPos - vWorldPos;
      float distL = length(toLight);
      float atten = clamp(1.0 - distL / 7.5, 0.0, 1.0);
      float ldot = max(dot(n, normalize(toLight)), 0.15);
      vec3 lantern = uLanternColor * (atten * atten) * ldot * 1.6;

      vec3 toFire = uCampfirePos - vWorldPos;
      float distF = length(toFire);
      float attenF = clamp(1.0 - distF / 9.0, 0.0, 1.0);
      float fdot = max(dot(n, normalize(toFire)), 0.18);
      vec3 fireLight = uCampfireColor * (attenF * attenF) * fdot * 1.9;

      vec3 lit = texColor.rgb * (uAmbientColor + uSunColor * ndotl + lantern + fireLight);

      if (vEmissive > 0.5) {
        float pulse = 0.85 + 0.15 * sin(uTime * 3.0);
        lit = mix(lit, texColor.rgb * 1.3 * pulse, 0.85);
      }

      if (uWaterMode > 0.5) {
        float dAbyss = clamp(1.0 - length(vWorldPos.xz - vec2(-7.1, -3.4)) / 3.8, 0.0, 1.0);
        float dGolem = clamp(1.0 - length(vWorldPos.xz - vec2(-9.6, -7.8)) / 3.2, 0.0, 1.0);
        float dWest = clamp((-vWorldPos.x - 1.2) / 7.0, 0.0, 1.0);
        float depthF = clamp(max(dWest * 0.65, max(dAbyss, dGolem)), 0.0, 1.0);
        vec3 abyssCol = vec3(0.04, 0.16, 0.22) * (uAmbientColor + uSunColor * 0.45);
        lit = mix(lit, abyssCol, depthF * 0.52);

        vec3 wn = normalize(vec3(sin(vWorldPos.x * 2.6 + uTime * 2.3) * 0.14, 1.0, cos(vWorldPos.z * 2.4 - uTime * 1.9) * 0.14));
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(wn, H), 0.0), 26.0);
        lit += uSunColor * spec * 0.85;

        lit += uLanternColor * (atten * atten) * (0.45 + 0.35 * sin(vWorldPos.z * 5.0 + uTime * 3.5));
        lit += uCampfireColor * (attenF * attenF) * (0.35 + 0.25 * cos(vWorldPos.x * 4.5 - uTime * 3.0));

        float eastFoam = smoothstep(0.65, 0.02, abs(vWorldPos.x - 0.35)) * step(-8.5, vWorldPos.z) * step(vWorldPos.z, 6.8);
        float westFoam = smoothstep(-8.8, -9.8, vWorldPos.x);
        float wfFoam = smoothstep(2.5, 0.6, length(vWorldPos.xz - vec2(-2.2, -9.1)));
        float foamWave = 0.55 + 0.45 * sin(vWorldPos.z * 3.2 + vWorldPos.x * 2.4 - uTime * 2.6);
        float foamAmt = clamp(max(wfFoam, max(eastFoam, westFoam)) * foamWave, 0.0, 1.0);
        vec3 foamLight = vec3(0.76, 0.96, 0.98) * (uAmbientColor + uSunColor * 0.65);
        lit = mix(lit, foamLight, foamAmt * 0.55);
      }

      float fogFactor = clamp((vDist - uFogStart) / (uFogEnd - uFogStart), 0.0, 1.0);
      vec3 col = mix(lit, uFogColor, fogFactor);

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

  function initWebGL(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return null;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS_SOURCE));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS_SOURCE));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const loc = {};
    ['aPos','aNormal','aUv','aEmissive'].forEach(k => loc[k] = gl.getAttribLocation(prog, k));
    ['uModel','uView','uProj','uPs1Snap','uTime','uWaveAmp','uUvOffset','uPlanetCurve','uCurveCenter','uTex','uSunDir','uSunColor','uAmbientColor','uFogColor','uFogStart','uFogEnd','uLanternPos','uLanternColor','uCampfirePos','uCampfireColor','uAlpha','uAlphaTest','uDither','uTintColor','uCamPos','uWaterMode'].forEach(k => loc[k] = gl.getUniformLocation(prog, k));

    return { gl, loc };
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
    look: (e,t,u) => {
      let zx=e[0]-t[0],zy=e[1]-t[1],zz=e[2]-t[2],zl=Math.hypot(zx,zy,zz)||1; zx/=zl;zy/=zl;zz/=zl;
      let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx,xl=Math.hypot(xx,xy,xz)||1; xx/=xl;xy/=xl;xz/=xl;
      let yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
      return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1]);
    }
  };

  window.WildApp.Gfx = { initWebGL, Math3D };
})();
