window.WildApp = window.WildApp || {};

// Especialista de Física do Jogo (wild-physics)
// Colisões, altura de terreno, navegação de barco/jogador, regiões de água, balística de lançamento
// e simulação física contínua (Fase 3: correnteza, vórtice, flutuabilidade/arrasto de isca, catenária e hidrodinâmica).
(function () {
  const MAX_DT = 0.05;
  const TWO_PI = Math.PI * 2;

  function safeNum(v, fallback = 0) {
    return Number.isFinite(v) ? v : fallback;
  }

  function clamp(v, lo, hi) {
    const n = safeNum(v, lo);
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function clampDt(dt) {
    return Number.isFinite(dt) ? Math.max(0, Math.min(MAX_DT, dt)) : 0;
  }

  function smoothstep(edge0, edge1, x) {
    if (edge0 === edge1) return x < edge0 ? 0 : 1;
    const u = clamp((safeNum(x, edge0) - edge0) / (edge1 - edge0), 0, 1);
    return u * u * (3 - 2 * u);
  }

  function angleDiff(a, b) {
    let d = (safeNum(b, 0) - safeNum(a, 0)) % TWO_PI;
    if (d > Math.PI) d -= TWO_PI;
    if (d < -Math.PI) d += TWO_PI;
    return d;
  }

  function lerpAngle(a, b, alpha) {
    const t = clamp(alpha, 0, 1);
    return safeNum(a, 0) + angleDiff(a, b) * t;
  }

  // Perfis físicos por categoria de isca (calibração compatível com LURES em data.js e amortecimento vy = exp(-5.8 * dt)).
  // targetY: profundidade alvo de equilíbrio (null = afundamento contínuo até minY).
  const LURE_PHYSICS_PROFILES = Object.freeze({
    popper: Object.freeze({
      targetY: -0.04,
      buoyancy: 8.5,
      sinkRate: 0.0,
      reelLift: 1.4,
      waterDrag: 3.6,
      currentScale: 0.85,
      bobAmp: 0.045,
      bobFreq: 3.8,
      entryDamp: 0.32
    }),
    minnow: Object.freeze({
      targetY: -0.52,
      buoyancy: 3.8,
      sinkRate: 0.35,
      reelLift: -0.95,
      waterDrag: 3.2,
      currentScale: 0.58,
      bobAmp: 0.030,
      bobFreq: 3.1,
      entryDamp: 0.45
    }),
    jigger: Object.freeze({
      targetY: null,
      buoyancy: 0.0,
      sinkRate: 2.85,
      reelLift: 2.40,
      waterDrag: 2.9,
      currentScale: 0.32,
      bobAmp: 0.015,
      bobFreq: 1.9,
      entryDamp: 0.62
    }),
    silk_veil: Object.freeze({
      targetY: -0.76,
      buoyancy: 2.2,
      sinkRate: 0.42,
      reelLift: 1.15,
      waterDrag: 4.4,
      currentScale: 0.62,
      bobAmp: 0.028,
      bobFreq: 2.2,
      entryDamp: 0.42
    }),
    bright_rapids: Object.freeze({
      targetY: -0.32,
      buoyancy: 4.8,
      sinkRate: 0.45,
      reelLift: 1.45,
      waterDrag: 3.1,
      currentScale: 0.50,
      bobAmp: 0.032,
      bobFreq: 4.4,
      entryDamp: 0.48
    }),
    bronze_bell: Object.freeze({
      targetY: null,
      buoyancy: 0.0,
      sinkRate: 3.65,
      reelLift: 1.95,
      waterDrag: 2.6,
      currentScale: 0.24,
      bobAmp: 0.012,
      bobFreq: 1.6,
      entryDamp: 0.68
    }),
    rune: Object.freeze({
      targetY: -0.58,
      buoyancy: 2.4,
      sinkRate: 0.48,
      reelLift: 1.55,
      waterDrag: 3.0,
      currentScale: 0.38,
      bobAmp: 0.026,
      bobFreq: 3.0,
      entryDamp: 0.50
    })
  });

  const _physMod = window.WildApp.PhysicsMods;
  function sampleWhirlpoolField(cx, cz, radius, swirlSpd, pullSpd, x, z) {
    return _physMod.sampleWhirlpoolField(cx, cz, radius, swirlSpd, pullSpd, x, z);
  }
  function computeLineCatenary(tip, lure, opts = {}) {
    return _physMod.computeLineCatenary(tip, lure, opts);
  }

  function createPhysics(ctx) {
    const { game, Data } = ctx;
    const {
      BIOMES,
      LEGEND_ZONES,
      MICRO_HABITATS,
      BELL_TOWER_POS,
      SANCTUARY_DOCK_POS,
      SANCTUARY_OBSTACLES,
      CANYON_LAKE_OBSTACLES,
      GROTTO_OBSTACLES,
      CARTOGRAPHER_POS,
      WATERFALL_POS,
      WALK_RECTS,
      PLAYER_OBSTACLES,
      CANYON_CAMP_TREES,
      CANYON_CAMP_CACTI,
      LURES,
      GROTTO_WHIRLPOOL_POS
    } = Data;
    const campVegetationObstacles = [
      ...CANYON_CAMP_TREES.map(([x, , z, s]) => [x, z, 0.27 * s]),
      ...CANYON_CAMP_CACTI.map(([x, , z, s]) => [x, z, 0.30 * s])
    ];
    const canyonWalkObstacles = [...PLAYER_OBSTACLES, ...campVegetationObstacles];
    const wfOrigin = WATERFALL_POS || { x: -2.2, z: -9.15 };
    const dockOrigin = SANCTUARY_DOCK_POS || { x: 11.8, z: 10.6 };

    const isSanctuary = () => ctx.isSanctuary();
    const isCelestialGrotto = () => (ctx.isCelestialGrotto ? ctx.isCelestialGrotto() : game.biome === 'celestial_grotto');
    const isSailingBoat = () => ctx.isSailingBoat();
    const isCartographerPresent = () => (ctx.Systems ? ctx.Systems.isCartographerPresent() : false);

    function getTerrainY(x, z = game.player.z) {
      if (isSailingBoat()) return 0.24;
      if (x <= 0.92 && z >= 4.90 && z <= 5.80) return 0.24;
      if (x <= 2.95) return 0.54;
      if (x >= 4.05) return 1.31;
      return 0.54 + ((x - 2.95) / 1.10) * 0.77;
    }

    function getWaterRegion(x, z) {
      if (isCelestialGrotto()) {
        if (Math.hypot(x - GROTTO_WHIRLPOOL_POS.x, z - GROTTO_WHIRLPOOL_POS.z) < 6.4) return 'whirlpool';
        if (x >= 2.0 && z <= -1.5) return 'abandoned_factory';
        if (x >= 8.5) return 'crystal_bank';
        return 'grotto_lake';
      }
      if (isSanctuary()) {
        if (Math.hypot(x - BELL_TOWER_POS.x, z - BELL_TOWER_POS.z) < 6.8) return 'drowned_belfry';
        if (x >= 0.0 && x <= 11.8 && z <= -6.8 && z >= -16.8) return 'sunken_arch';
        if (x <= -14.0) return 'sunken_colonnade';
        return 'sanctuary_basin';
      }
      const gp = LEGEND_ZONES.golem_pool;
      if (x >= gp.minX && x <= gp.maxX && z >= gp.minZ && z <= gp.maxZ) return 'golem_pool';
      const ra = LEGEND_ZONES.ruins_abyss;
      if (x >= ra.minX && x <= ra.maxX && z >= ra.minZ && z <= ra.maxZ) return 'ruins_abyss';
      return 'normal';
    }

    function getMicroHabitat(x, z) {
      const biomeKey = isCelestialGrotto() ? 'celestial_grotto' : (isSanctuary() ? 'sanctuary' : 'canyon');
      const hb = MICRO_HABITATS[biomeKey] || MICRO_HABITATS.canyon;
      const inRect = (r) => r && x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
      if (isCelestialGrotto()) {
        if (inRect(hb.ABYSS.rect)) return hb.ABYSS;
        if (inRect(hb.ROCKY.rect)) return hb.ROCKY;
        if (inRect(hb.SHALLOWS.rect)) return hb.SHALLOWS;
        return hb.OPEN;
      }
      if (isSanctuary()) {
        if (Math.hypot(x - BELL_TOWER_POS.x, z - BELL_TOWER_POS.z) < 6.8) return hb.ABYSS;
        if (inRect(hb.SHALLOWS.rect)) return hb.SHALLOWS;
        if (inRect(hb.ROCKY.rect)) return hb.ROCKY;
        return hb.OPEN;
      }
      if (inRect(hb.ABYSS.rect)) return hb.ABYSS;
      if (inRect(hb.SHALLOWS.rect)) return hb.SHALLOWS;
      if (inRect(hb.ROCKY.rect)) return hb.ROCKY;
      return hb.OPEN;
    }

    function getLureAnchor(tx = game.aim.x, tz = game.aim.z) {
      if (isSailingBoat()) {
        const bx = game.boat.x, bz = game.boat.z;
        const dx = tx - bx, dz = tz - bz;
        const dl = Math.hypot(dx, dz) || 1;
        return { x: bx + (dx / dl) * 0.95, z: bz + (dz / dl) * 0.95 };
      }
      return { x: Math.min(-0.05, game.player.x - 1.2), z: game.player.z };
    }

    function isSanctuarySpotBlocked(x, z, pad = 0.75) {
      for (let i = 0; i < SANCTUARY_OBSTACLES.length; i++) {
        const o = SANCTUARY_OBSTACLES[i];
        if (o.hx) {
          if (Math.abs(x - o.x) < o.hx + pad && Math.abs(z - o.z) < o.hz + pad) return true;
        } else if (Math.hypot(x - o.x, z - o.z) < (o.r || 1.4) + pad) {
          return true;
        }
      }
      return false;
    }

    function isCanyonGolemBlocked(x, z, pad = 0.15) {
      const gp = LEGEND_ZONES.golem_pool;
      return x >= gp.minX - pad && x <= gp.maxX + pad && z >= gp.minZ - pad && z <= gp.maxZ + pad;
    }

    function castPowerToDist(p, maxD = game.equippedRod.maxDist) {
      return maxD * Math.pow(Math.max(0, Math.min(1, p)), 1.55);
    }

    function distToCastPower(d, maxD = game.equippedRod.maxDist) {
      return Math.max(0.10, Math.min(0.95, Math.pow(Math.max(0, Math.min(1, d / maxD)), 1 / 1.55)));
    }

    function getCastTol() {
      return Math.min(game.equippedRod.tol, Math.max(0.08, game.equippedRod.tol * (0.52 + 0.48 * game.aim.reqPower)));
    }

    function updateAimReqPower() {
      const px = isSailingBoat() ? game.boat.x : game.player.x;
      const pz = isSailingBoat() ? game.boat.z : game.player.z;
      const d = Math.hypot(game.aim.x - px, game.aim.z - pz);
      game.aim.outOfRange = d > game.equippedRod.maxDist + 0.04;
      game.aim.reqPower = distToCastPower(d, game.equippedRod.maxDist);
    }

    function getCastZone() {
      const diff = game.castPower - game.aim.reqPower;
      const tol = getCastTol();
      if (diff < -tol) return 'YELLOW';
      if (diff <= tol) return 'GREEN';
      return 'RED';
    }

    function resolveSolidObstacles(x, z, list, pad = 0.42, passes = 2) {
      let cx = x, cz = z;
      if (!Array.isArray(list)) return { x: cx, z: cz, hit: false, nx: 0, nz: 0 };
      let hit = false, nx = 0, nz = 0;
      for (let pass = 0; pass < passes; pass++) {
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (o.hx) {
            const ex = o.hx + pad, ez = o.hz + pad;
            const dx = cx - o.x, dz = cz - o.z;
            if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
              const penX = ex - Math.abs(dx), penZ = ez - Math.abs(dz);
              if (penX < penZ) {
                const s = dx >= 0 ? 1 : -1;
                cx = o.x + s * ex;
                nx = s; nz = 0;
              } else {
                const s = dz >= 0 ? 1 : -1;
                cz = o.z + s * ez;
                nx = 0; nz = s;
              }
              hit = true;
            }
          } else {
            const minR = (o.r || 1.0) + pad;
            const dx = cx - o.x, dz = cz - o.z;
            const d = Math.hypot(dx, dz);
            if (d < minR) {
              const inv = d > 1e-4 ? (1 / d) : 1;
              const ux = d > 1e-4 ? dx * inv : 0;
              const uz = d > 1e-4 ? dz * inv : 1;
              cx = o.x + ux * minR;
              cz = o.z + uz * minR;
              nx = ux; nz = uz;
              hit = true;
            }
          }
        }
      }
      return { x: cx, z: cz, hit, nx, nz };
    }

    function isGrottoSpotBlocked(x, z, pad = 0.6) {
      return resolveSolidObstacles(x, z, GROTTO_OBSTACLES, pad, 1).hit;
    }

    function clampToRiver(x, z) {
      if (isCelestialGrotto()) {
        const cb = BIOMES.celestial_grotto.clampBounds;
        let cx = Math.max(cb.minX, Math.min(cb.maxX, x));
        let cz = Math.max(cb.minZ, Math.min(cb.maxZ, z));
        const resG = resolveSolidObstacles(cx, cz, GROTTO_OBSTACLES, 0.42, 2);
        cx = Math.max(cb.minX, Math.min(cb.maxX, resG.x));
        cz = Math.max(cb.minZ, Math.min(cb.maxZ, resG.z));
        const dx = cx - game.boat.x, dz = cz - game.boat.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.35) {
          const inv = d > 0.01 ? (1 / d) : 1;
          const ux = d > 0.01 ? dx * inv : -Math.sin(game.boat.yaw);
          const uz = d > 0.01 ? dz * inv : -Math.cos(game.boat.yaw);
          cx = Math.max(cb.minX, Math.min(cb.maxX, game.boat.x + ux * 1.45));
          cz = Math.max(cb.minZ, Math.min(cb.maxZ, game.boat.z + uz * 1.45));
        }
        return { x: cx, z: cz };
      }
      if (!isSanctuary()) {
        // Use the full canyon bounds shared by spawning and navigation.
        const cb = BIOMES.canyon.clampBounds;
        let cx = Math.max(cb.minX, Math.min(cb.maxX, x));
        let cz = Math.max(cb.minZ, Math.min(cb.maxZ, z));
        if (game.canyonBoatMode) {
          const dx = cx - game.boat.x, dz = cz - game.boat.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.35) {
            const inv = d > 0.01 ? (1 / d) : 1;
            const ux = d > 0.01 ? dx * inv : -Math.sin(game.boat.yaw);
            const uz = d > 0.01 ? dz * inv : -Math.cos(game.boat.yaw);
            const cCb = BIOMES.canyon.clampBounds;
            cx = Math.max(cCb.minX, Math.min(cCb.maxX, game.boat.x + ux * 1.45));
            cz = Math.max(cCb.minZ, Math.min(cCb.maxZ, game.boat.z + uz * 1.45));
          }
        }
        if (CANYON_LAKE_OBSTACLES && CANYON_LAKE_OBSTACLES.length) {
          const cCb = BIOMES.canyon.clampBounds;
          const resCL = resolveSolidObstacles(cx, cz, CANYON_LAKE_OBSTACLES, 0.42, 2);
          cx = Math.max(cCb.minX, Math.min(cCb.maxX, resCL.x));
          cz = Math.max(cCb.minZ, Math.min(cCb.maxZ, resCL.z));
        }
        return { x: cx, z: cz };
      }
      const cb = BIOMES.sunken_bell.clampBounds;
      let cx = Math.max(cb.minX, Math.min(cb.maxX, x));
      let cz = Math.max(cb.minZ, Math.min(cb.maxZ, z));
      const resS = resolveSolidObstacles(cx, cz, SANCTUARY_OBSTACLES, 0.42, 2);
      cx = Math.max(cb.minX, Math.min(cb.maxX, resS.x));
      cz = Math.max(cb.minZ, Math.min(cb.maxZ, resS.z));
      const dx = cx - game.boat.x, dz = cz - game.boat.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.35) {
        const inv = d > 0.01 ? (1 / d) : 1;
        const ux = d > 0.01 ? dx * inv : -Math.sin(game.boat.yaw);
        const uz = d > 0.01 ? dz * inv : -Math.cos(game.boat.yaw);
        cx = Math.max(cb.minX, Math.min(cb.maxX, game.boat.x + ux * 1.45));
        cz = Math.max(cb.minZ, Math.min(cb.maxZ, game.boat.z + uz * 1.45));
      }
      return { x: cx, z: cz };
    }

    function getActiveBoatRadius(customRadius) {
      if (typeof customRadius === 'number' && Number.isFinite(customRadius)) return customRadius;
      const bm = window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager;
      if (bm) {
        const pref = bm.getActivePrefab({ game, audio: window.WildApp.Audio });
        if (pref && pref.movement && Number.isFinite(pref.movement.collisionRadius)) {
          return pref.movement.collisionRadius;
        }
      }
      return 1.08;
    }

    function clampBoatPos(x, z, customRadius) {
      const boatR = getActiveBoatRadius(customRadius);
      if (isCelestialGrotto()) {
        const bb = BIOMES.celestial_grotto.boatBounds;
        const cx0 = Math.max(bb.minX, Math.min(bb.maxX, x));
        const cz0 = Math.max(bb.minZ, Math.min(bb.maxZ, z));
        const resG = resolveSolidObstacles(cx0, cz0, GROTTO_OBSTACLES, boatR, 2);
        return {
          x: Math.max(bb.minX, Math.min(bb.maxX, resG.x)),
          z: Math.max(bb.minZ, Math.min(bb.maxZ, resG.z))
        };
      }
      if (!isSanctuary()) {
        const bb = BIOMES.canyon.boatBounds;
        let cx = Math.max(bb.minX, Math.min(bb.maxX, x));
        let cz = Math.max(bb.minZ, Math.min(bb.maxZ, z));
        // Allow docking gently into the South Pier boat alcove (z around 5.35) without clipping wider hull
        if (cz >= 4.35 && cz <= 6.35 && x > bb.maxX) {
          cx = Math.min(-0.06 - Math.max(0, boatR - 1.08), x);
        }
        // Keep boat clear of the Golem pit / lever pedestal at (-18.6, -17.8) .. (-15.95, -16.25)
        if (cx > -20.8 && cx < -15.0 && cz < -15.2) {
          const dLeft = Math.abs(cx + 20.8);
          const dRight = Math.abs(cx + 15.0);
          const dFront = Math.abs(cz + 15.2);
          if (dFront <= dLeft && dFront <= dRight) cz = -15.2;
          else if (dLeft < dRight) cx = -20.8;
          else cx = -15.0;
        }
        const cObs = (typeof CANYON_LAKE_OBSTACLES !== 'undefined') ? CANYON_LAKE_OBSTACLES : [];
        if (cObs.length) {
          const resC = resolveSolidObstacles(cx, cz, cObs, boatR, 2);
          cx = Math.max(bb.minX, Math.min(bb.maxX, resC.x));
          cz = Math.max(bb.minZ, Math.min(bb.maxZ, resC.z));
        }
        return { x: cx, z: cz };
      }
      const bb = BIOMES.sunken_bell.boatBounds;
      let cx = Math.max(bb.minX, Math.min(bb.maxX, x));
      let cz = Math.max(bb.minZ, Math.min(bb.maxZ, z));
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < SANCTUARY_OBSTACLES.length; i++) {
          const o = SANCTUARY_OBSTACLES[i];
          if (o.hx) {
            const ex = o.hx + boatR, ez = o.hz + boatR;
            const dx = cx - o.x, dz = cz - o.z;
            if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
              const penX = ex - Math.abs(dx), penZ = ez - Math.abs(dz);
              if (penX < penZ) cx = o.x + (dx >= 0 ? ex : -ex);
              else cz = o.z + (dz >= 0 ? ez : -ez);
            }
          } else {
            const minR = (o.r || 1.4) + boatR;
            const dx = cx - o.x, dz = cz - o.z;
            const d = Math.hypot(dx, dz);
            if (d < minR) {
              const inv = d > 0.001 ? 1 / d : 1;
              const ux = d > 0.001 ? dx * inv : 1;
              const uz = d > 0.001 ? dz * inv : 0;
              cx = o.x + ux * minR;
              cz = o.z + uz * minR;
            }
          }
        }
        cx = Math.max(bb.minX, Math.min(bb.maxX, cx));
        cz = Math.max(bb.minZ, Math.min(bb.maxZ, cz));
      }
      return { x: cx, z: cz };
    }

    function walkRegionOf(x, z = game.player.z) {
      if (x < 0.92 && z >= 4.90) return 5;
      if (x < 4.12) {
        if (z < -3.0) return 3;
        if (z > 3.0) return 4;
        return x < 2.05 ? 0 : 1;
      }
      return 2;
    }

    function projectToWalkable(x, z) {
      let best = null, bestD = Infinity;
      for (let i = 0; i < WALK_RECTS.length; i++) {
        const r = WALK_RECTS[i];
        const px = Math.max(r.minX, Math.min(r.maxX, x));
        const pz = Math.max(r.minZ, Math.min(r.maxZ, z));
        const d = (px - x) * (px - x) + (pz - z) * (pz - z);
        if (d < bestD) { bestD = d; best = { x: px, z: pz }; }
      }
      return best;
    }

    function isWalkable(x, z) {
      for (let i = 0; i < WALK_RECTS.length; i++) {
        const r = WALK_RECTS[i];
        if (x >= r.minX - 1e-4 && x <= r.maxX + 1e-4 && z >= r.minZ - 1e-4 && z <= r.maxZ + 1e-4) return true;
      }
      return false;
    }

    function clampPlayerPos(nx, nz) {
      const px = game.player.x, pz = game.player.z;
      let x = nx, z = nz;
      const stepX = nx - px;
      // Beveled funnels: slide sideways into the narrow gangway instead of snagging on its corners.
      const funnel = (edgeX, movingIn) => {
        const az = Math.abs(z);
        if (movingIn && az > 0.82 && az < 1.12 && Math.abs(x - edgeX) < 0.18) {
          const push = Math.max(0.012, Math.abs(stepX) * 1.15);
          z = Math.sign(z) * Math.max(0.80, az - push);
        }
      };
      funnel(2.05, stepX > 0 && px <= 2.06);
      funnel(4.15, stepX < 0 && px >= 4.14);

      let p = projectToWalkable(x, z);
      x = p.x; z = p.z;

      const mvx = nx - px, mvz = nz - pz, mvLen = Math.hypot(mvx, mvz);
      const baseObs = !isSanctuary() && !isCelestialGrotto() ? canyonWalkObstacles : PLAYER_OBSTACLES;
      const dynamicObs = isCartographerPresent() ? [...baseObs, [CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.z, 0.48]] : baseObs;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < dynamicObs.length; i++) {
          const [ox, oz, rad] = dynamicObs[i];
          const dx = x - ox, dz = z - oz;
          const dist = Math.hypot(dx, dz);
          if (dist >= rad) continue;
          const nxn = dist > 0.001 ? dx / dist : 0, nzn = dist > 0.001 ? dz / dist : -1;
          const sx0 = ox + nxn * rad, sz0 = oz + nzn * rad;
          const tx = -nzn, tz = nxn;
          const tDot = tx * mvx + tz * mvz;
          let sgn = tDot >= 0 ? 1 : -1;
          // Prefer the tangent side whose clearance past the obstacle stays comfortably inside walkable ground.
          const clear = s => isWalkable(ox + tx * s * (rad + 0.12), oz + tz * s * (rad + 0.12)) && isWalkable(sx0 + tx * s * 0.35, sz0 + tz * s * 0.35);
          if (!clear(sgn) && clear(-sgn)) sgn = -sgn;
          // Only glide on genuine step-sized motions (not teleports); cap glide to step size.
          const glide = (pass === 0 && mvLen <= 0.5) ? Math.min(0.25, Math.max(Math.abs(tDot), mvLen * 0.72)) : 0;
          x = sx0 + tx * sgn * glide; z = sz0 + tz * sgn * glide;
        }
        // Solid cabin walls when Player House is built (steps & door z < 3.74 remain walkable; Lv.2 east wing reaches 18.48)
        if (game.houseLv >= 1) {
          const hx0 = 13.52, hx1 = game.houseLv >= 2 ? 18.48 : 17.90, hz0 = 3.76, hz1 = 7.62;
          if (x > hx0 && x < hx1 && z > hz0 && z < hz1) {
            const dL = Math.abs(x - hx0), dR = Math.abs(hx1 - x);
            const dF = Math.abs(z - hz0), dB = Math.abs(hz1 - z);
            const mD = Math.min(dL, dR, dF, dB);
            if (mD === dF) z = hz0;
            else if (mD === dL) x = hx0;
            else if (mD === dR) x = hx1;
            else z = hz1;
          }
        }
        // Dynamic campaign buildings placed on the alphanumeric town grid
        const townGridApi = window.WildApp && window.WildApp.TownGrid;
        if (townGridApi && typeof townGridApi.getDynamicBuildingColliders === 'function') {
          const dynCols = townGridApi.getDynamicBuildingColliders(game);
          for (let ci = 0; ci < dynCols.length; ci++) {
            const col = dynCols[ci];
            if (col.shape === 'box') {
              const bx0 = col.x - (col.hx || 0.8), bx1 = col.x + (col.hx || 0.8);
              const bz0 = col.z - (col.hz || 0.8), bz1 = col.z + (col.hz || 0.8);
              if (x > bx0 && x < bx1 && z > bz0 && z < bz1) {
                const dL = Math.abs(x - bx0), dR = Math.abs(bx1 - x);
                const dF = Math.abs(z - bz0), dB = Math.abs(bz1 - z);
                const mD = Math.min(dL, dR, dF, dB);
                if (mD === dF) z = bz0;
                else if (mD === dL) x = bx0;
                else if (mD === dR) x = bx1;
                else z = bz1;
              }
            } else {
              const rDyn = col.radius || 1.0;
              const dxD = x - col.x, dzD = z - col.z;
              const dD = Math.hypot(dxD, dzD);
              if (dD < rDyn) {
                const invD = dD > 0.001 ? (1 / dD) : 1;
                x = col.x + (dD > 0.001 ? dxD * invD : 0) * rDyn;
                z = col.z + (dD > 0.001 ? dzD * invD : -1) * rDyn;
              }
            }
          }
        }
        p = projectToWalkable(x, z);
        x = p.x; z = p.z;
      }
      return { x, z };
    }

    // Click-to-move routing through the gangway, coastal boardwalks, and boat dock without corner snags.
    function getSteerTarget(tx, tz) {
      const pr = walkRegionOf(game.player.x, game.player.z), tr = walkRegionOf(tx, tz);
      if (pr === tr) return { x: tx, z: tz };
      if (pr === 5 && tr !== 5) return { x: 1.45, z: 5.35 };
      if (tr === 5 && pr !== 5) {
        if (pr === 4) return { x: 1.45, z: 5.35 };
        if (pr === 2) return { x: 4.0, z: 4.10 };
        return { x: 1.60, z: 2.35 };
      }
      if (pr === 2 && tr === 3) return { x: 4.0, z: -4.50 };
      if (pr === 2 && tr === 4) return { x: 4.0, z: 4.10 };
      if ((pr === 3 || pr === 4) && tr === 2) return { x: 4.35, z: pr === 3 ? -4.50 : 4.10 };
      if ((pr === 3 || pr === 4) && tr < 2) return { x: 1.60, z: pr === 3 ? -2.0 : 2.0 };
      if (pr === 2 && tr < 2) return { x: 4.0, z: Math.max(-0.55, Math.min(0.55, game.player.z * 0.2)) };
      if (pr === 0 && tr === 3) return { x: 1.60, z: -2.25 };
      if (pr === 0 && tr === 4) return { x: 1.60, z: 2.25 };
      if (pr === 0 && tr > 0) return { x: 2.2, z: Math.max(-0.55, Math.min(0.55, game.player.z * 0.2)) };
      if (pr === 1 && tr === 0) return Math.abs(game.player.z) <= 0.82 ? { x: 1.9, z: Math.max(-0.75, Math.min(0.75, tz)) } : { x: tx, z: tz };
      return { x: tx, z: tz };
    }

    // Correnteza removida a pedido do usuário (mantida assinatura neutra para compatibilidade).
    function sampleWaterCurrent() {
      return { vx: 0, vz: 0, strength: 0 };
    }

    // Catálogo de estruturas fixas na água por bioma (pilares do píer, rochas, ruínas, colunas, ilha)
    // usadas para deflexão de correnteza, espuma direcional e resposta à marola do barco.
    function getWaterStructures(biome = game.biome) {
      const b = biome || (game && game.biome) || 'canyon';
      if (b === 'canyon') {
        return [
          { x: 0.65, z: -2.35, r: 0.42, kind: 'pier_piling' },
          { x: 0.65, z: 2.35, r: 0.42, kind: 'pier_piling' },
          { x: 1.90, z: -2.35, r: 0.34, kind: 'pier_piling' },
          { x: 1.90, z: 2.35, r: 0.34, kind: 'pier_piling' },
          { x: 2.75, z: -0.95, r: 0.54, kind: 'shore_rock' },
          { x: 2.75, z: 0.95, r: 0.56, kind: 'shore_rock' },
          { x: 1.28, z: -5.00, r: 0.32, kind: 'pier_piling' },
          { x: 1.28, z: -4.00, r: 0.32, kind: 'pier_piling' },
          { x: 1.28, z: 3.60, r: 0.32, kind: 'pier_piling' },
          { x: 1.28, z: 4.60, r: 0.32, kind: 'pier_piling' },
          { x: 1.02, z: 5.72, r: 0.36, kind: 'pier_piling' },
          { x: -18.60, z: -17.80, r: 2.15, kind: 'ruin_rock' },
          ...(CANYON_LAKE_OBSTACLES || []).map(o => ({
            x: o.x,
            z: o.z,
            r: o.r || 1.1,
            kind: o.r && o.r > 2.2 ? 'island' : 'ruin_pillar'
          }))
        ];
      }
      if (b === 'sunken_bell') {
        return (SANCTUARY_OBSTACLES || []).map(o => ({
          x: o.x,
          z: o.z,
          r: o.hx ? Math.max(o.hx, o.hz) * 0.85 : (o.r || 1.3),
          kind: o.r && o.r > 2.5 ? 'island' : 'ruin_pillar'
        }));
      }
      if (b === 'celestial_grotto') {
        const list = (GROTTO_OBSTACLES || []).map(o => ({
          x: o.x,
          z: o.z,
          r: o.hx ? Math.max(o.hx, o.hz) * 0.82 : (o.r || 1.1),
          kind: o.hx ? 'factory_pier' : 'cavern_pillar'
        }));
        return list;
      }
      return [];
    }

    // Amostra o nível de agitação local da água em (x, z): correnteza, impacto de cachoeira/redemoinho,
    // rajadas de vento e proximidade da esteira do barco em movimento.
    function sampleWaterAgitation(biome = game.biome, x = 0, z = 0, t = 0, boatState = null) {
      const b = biome || (game && game.biome) || 'canyon';
      const sx = safeNum(x, 0);
      const sz = safeNum(z, 0);
      const st = safeNum(t, 0);
      const cur = sampleWaterCurrent(b, sx, sz, st);

      let plungeK = 0;
      if (b === 'canyon') {
        const dWf = Math.hypot(sx - wfOrigin.x, sz - wfOrigin.z);
        plungeK = Math.max(0, 1 - smoothstep(0.6, 4.4, dWf)) * 0.85;
      } else if (b === 'celestial_grotto' && GROTTO_WHIRLPOOL_POS) {
        const dWp = Math.hypot(sx - GROTTO_WHIRLPOOL_POS.x, sz - GROTTO_WHIRLPOOL_POS.z);
        plungeK = Math.max(0, 1 - smoothstep(0.8, 6.2, dWp)) * 0.78;
      } else if (b === 'sunken_bell' && BELL_TOWER_POS) {
        const dBell = Math.hypot(sx - BELL_TOWER_POS.x, sz - BELL_TOWER_POS.z);
        plungeK = Math.max(0, 1 - smoothstep(2.2, 6.8, dBell)) * 0.42;
      }

      const windStr = game && game.wind ? safeNum(game.wind.strength, 0.35) : 0.35;
      const windGust = game && game.wind ? safeNum(game.wind.gust, 0) : 0;
      const rainBoost = game && game.weather && (game.weather.type === 'RAIN' || game.weather.type === 'ETHER_RAIN') ? 0.24 : 0;
      const windK = clamp(windStr * 0.26 + windGust * 0.22 + rainBoost, 0, 0.68);

      let wakeK = 0;
      let wakeVx = 0;
      let wakeVz = 0;
      const bs = boatState || (isSailingBoat() && game ? game.boat : null);
      if (bs && safeNum(bs.speed, 0) > 0.35) {
        const dx = sx - safeNum(bs.x, 0);
        const dz = sz - safeNum(bs.z, 0);
        const distB = Math.hypot(dx, dz);
        if (distB < 5.2 && distB > 1e-4) {
          const spdN = clamp(bs.speed / 5.4, 0, 1.3);
          const fwdX = -Math.sin(safeNum(bs.yaw, 0));
          const fwdZ = -Math.cos(safeNum(bs.yaw, 0));
          const sideX = -fwdZ;
          const sideZ = fwdX;
          const aft = -(dx * fwdX + dz * fwdZ);
          const lat = dx * sideX + dz * sideZ;
          // Cone de Kelvin atrás da proa + onda de deslocamento radial próxima ao casco
          const vLine = Math.max(0, aft + 0.85) * 0.42;
          const kelvinMatch = aft > -0.85 ? Math.exp(-Math.pow((Math.abs(lat) - vLine) * 1.45, 2)) : 0;
          const hullHalo = Math.exp(-distB * distB * 0.34);
          const falloff = 1 - smoothstep(0.6, 5.2, distB);
          wakeK = clamp((hullHalo * 0.85 + kelvinMatch * 0.72) * spdN * falloff, 0, 1.25);
          const pushX = dx / distB;
          const pushZ = dz / distB;
          const pushSpd = (0.55 + spdN * 1.15) * wakeK;
          wakeVx = (pushX * 0.78 - fwdX * 0.22) * pushSpd;
          wakeVz = (pushZ * 0.78 - fwdZ * 0.22) * pushSpd;
        }
      }

      const level = clamp(cur.strength * 0.55 + plungeK * 0.65 + windK * 0.45 + wakeK * 0.85, 0, 1.5);
      return {
        level,
        current: cur,
        plungeK,
        windK,
        wakeK,
        wakeVx: safeNum(wakeVx, 0),
        wakeVz: safeNum(wakeVz, 0)
      };
    }

    // Integração física contínua da isca na água (arrasto exponencial, deriva de correnteza,
    // resposta à marola do barco e vento fora da janela SINC, flutuabilidade e limites de rio/profundidade).
    function stepLurePhysics(dt, t, opts = {}) {
      const safeDt = clampDt(dt);
      const safeT = safeNum(t, 0);
      const lure = game.lure;
      const lr = game.equippedLure || (LURES && LURES[0]) || { id: 'popper', minY: -0.42, maxY: 0.02 };
      const profile = LURE_PHYSICS_PROFILES[lr.id] || LURE_PHYSICS_PROFILES.popper;

      lure.x = safeNum(lure.x, -2.0);
      lure.y = safeNum(lure.y, -0.05);
      lure.z = safeNum(lure.z, 0.0);
      lure.vx = safeNum(lure.vx, 0);
      lure.vy = safeNum(lure.vy, 0);
      lure.vz = safeNum(lure.vz, 0);

      const {
        reeling = false,
        strikeActive = false,
        stalkActive = false,
        reelMult = 1,
        anchorX,
        anchorZ,
        boatWake = null
      } = opts || {};

      const fallbackAnchor = (!Number.isFinite(anchorX) || !Number.isFinite(anchorZ))
        ? getLureAnchor(lure.x, lure.z)
        : null;
      const ax = Number.isFinite(anchorX) ? anchorX : fallbackAnchor.x;
      const az = Number.isFinite(anchorZ) ? anchorZ : fallbackAnchor.z;

      const prevX = lure.x;
      const prevZ = lure.z;

      const ag = sampleWaterAgitation(game.biome, lure.x, lure.z, safeT, boatWake);
      const current = ag.current;
      // Proteção absoluta à janela de SINC (strikeActive => deriva 0) e atenuação durante investigação (stalkActive => 0.16)
      const currentFactor = strikeActive ? 0.0 : (stalkActive ? 0.16 : 1.0);
      const wakeFactor = strikeActive ? 0.0 : (stalkActive ? 0.10 : (lure.y > -0.35 ? 1.0 : 0.42));
      const curVx = current.vx * profile.currentScale * currentFactor + ag.wakeVx * 0.46 * wakeFactor;
      const curVz = current.vz * profile.currentScale * currentFactor + ag.wakeVz * 0.46 * wakeFactor;

      // Arrasto hidrodinâmico horizontal exponencial independente de FPS
      const hDamp = Math.exp(-profile.waterDrag * safeDt);
      lure.vx *= hDamp;
      lure.vz *= hDamp;

      lure.x += (lure.vx + curVx) * safeDt;
      lure.z += (lure.vz + curVz) * safeDt;

      // Recolhimento horizontal + comportamento vertical por perfil de isca e agitação da superfície
      const waveAmpMult = 1 + ag.windK * 1.15 + ag.wakeK * 1.45 + ag.plungeK * 0.85;
      if (reeling) {
        const dxA = ax - lure.x;
        const dzA = az - lure.z;
        const distA = Math.hypot(dxA, dzA);
        const pullSpd = 1.85 * Math.max(0.1, safeNum(reelMult, 1));
        if (distA > 0.02) {
          const stepDist = Math.min(distA, pullSpd * safeDt);
          lure.x += (dxA / distA) * stepDist;
          lure.z += (dzA / distA) * stepDist;
        }
        if (profile.targetY !== null) {
          lure.vy += (profile.reelLift + (profile.targetY - lure.y) * (profile.buoyancy * 0.65)) * safeDt;
        } else {
          lure.vy += profile.reelLift * safeDt;
        }
      } else {
        const wfLureH = strikeActive ? 0 : sampleWaterField(lure.x, lure.z).h * 0.75;
        if (profile.targetY !== null) {
          const bob = Math.sin(safeT * (profile.bobFreq + ag.windK * 1.4) + lure.x * 0.7) * profile.bobAmp * waveAmpMult;
          const desiredY = profile.targetY + bob + wfLureH;
          lure.vy += ((desiredY - lure.y) * profile.buoyancy - profile.sinkRate) * safeDt;
        } else {
          const bob = Math.sin(safeT * profile.bobFreq) * profile.bobAmp * 1.2 * Math.min(1.6, waveAmpMult);
          lure.vy += (-profile.sinkRate + bob + wfLureH * 0.5) * safeDt;
        }
      }

      lure.y += lure.vy * safeDt;
      lure.vy *= Math.exp(-5.8 * safeDt);

      // Balanço extra na boia causado por vento/marola quando não há fisgada em curso
      if (!strikeActive && ag.wakeK + ag.windK > 0.25 && lure.y > -0.24) {
        lure.bobberWobble = Math.min(0.45, Math.max(safeNum(lure.bobberWobble, 0), (ag.wakeK * 0.28 + ag.windK * 0.14)));
      }

      // Clamp horizontal (respeitando margem do píer e obstáculos sólidos) com quique/desvio suave
      const rawLx = lure.x, rawLz = lure.z;
      const clL = clampToRiver(lure.x, lure.z);
      const nextLx = isSailingBoat()
        ? clL.x
        : Math.min(-0.05, Math.min(game.player.x - 1.15, clL.x));
      const nextLz = clL.z;
      const corrX = nextLx - rawLx, corrZ = nextLz - rawLz;
      const corrD = Math.hypot(corrX, corrZ);
      if (corrD > 0.015) {
        const nx = corrX / corrD, nz = corrZ / corrD;
        const vn = lure.vx * nx + lure.vz * nz;
        if (vn < 0) {
          lure.vx -= 1.45 * vn * nx;
          lure.vz -= 1.45 * vn * nz;
        }
        lure.vx *= 0.72;
        lure.vz *= 0.72;
      }
      lure.x = nextLx;
      lure.z = nextLz;

      const minY = Number.isFinite(lr.minY) ? lr.minY : -1.25;
      const maxY = Number.isFinite(lr.maxY) ? lr.maxY : 0.02;
      if (lure.y < minY) {
        lure.y = minY;
        if (lure.vy < 0) lure.vy = 0;
      } else if (lure.y > maxY) {
        lure.y = maxY;
        if (lure.vy > 0) lure.vy = 0;
      }

      const distShore = Math.hypot(lure.x - ax, lure.z - az);
      const hSpd = safeDt > 1e-5
        ? Math.hypot(lure.x - prevX, lure.z - prevZ) / safeDt
        : Math.hypot(lure.vx + curVx, lure.vz + curVz);

      return {
        current,
        agitation: ag,
        distShore: safeNum(distShore, 0),
        hSpd: safeNum(hSpd, 0),
        profile
      };
    }

    // Efeitos de correnteza e dispersão de peixes por barco removidos a pedido do usuário.
    function stepFishWaterPhysics() {
      return { drifted: false, wakePush: 0, scattered: false, currentStrength: 0 };
    }

    // Física para objetos flutuantes (tábuas da missão, galhos/detritos ambientais e boias):
    // oscilação vertical por agitação da água, deriva por correnteza/vórtice e empurrão/giro pela onda do barco.
    function stepFloatingBodyPhysics(body, dt, t, opts = {}) {
      if (!body) return { bob: 0, roll: 0, pitch: 0, boatHit: false, wakeEnergy: 0 };
      const safeDt = clampDt(dt);
      const safeT = safeNum(t, 0);
      const {
        biome = game.biome,
        boat = null,
        sailing = false,
        canDrift = true,
        anchorPos = null,
        maxDriftRadius = 2.4
      } = opts || {};

      body.x = safeNum(body.x, 0);
      body.z = safeNum(body.z, 0);
      body.vx = safeNum(body.vx, 0);
      body.vz = safeNum(body.vz, 0);
      body.rot = safeNum(body.rot, 0);
      body.angVel = safeNum(body.angVel, 0);
      body.phase = safeNum(body.phase, 0);
      body.hitCooldown = Math.max(0, safeNum(body.hitCooldown, 0) - safeDt);

      const ag = sampleWaterAgitation(biome, body.x, body.z, safeT, sailing ? boat : null);
      const massScale = clamp(safeNum(body.mass, 1.0), 0.4, 3.0);
      const invMass = 1.0 / massScale;

      if (canDrift) {
        // Deriva suave na correnteza + brisa + onda da marola do barco
        const windX = game && game.wind ? safeNum(game.wind.dirX, 0) * ag.windK * 0.14 : 0;
        const windZ = game && game.wind ? safeNum(game.wind.dirZ, 0) * ag.windK * 0.14 : 0;
        const targetFlowX = (ag.current.vx * 0.48 + windX) * invMass;
        const targetFlowZ = (ag.current.vz * 0.48 + windZ) * invMass;
        body.vx += (targetFlowX - body.vx) * Math.min(1, 2.2 * safeDt);
        body.vz += (targetFlowZ - body.vz) * Math.min(1, 2.2 * safeDt);
      } else {
        body.vx *= Math.exp(-3.5 * safeDt);
        body.vz *= Math.exp(-3.5 * safeDt);
      }

      let boatHit = false;
      if (sailing && boat) {
        const dx = body.x - safeNum(boat.x, 0);
        const dz = body.z - safeNum(boat.z, 0);
        const dist = Math.hypot(dx, dz);
        const hullRad = safeNum(body.radius, 0.55) + 1.05;
        if (dist < hullRad + 1.35 && dist > 1e-4) {
          const ux = dx / dist;
          const uz = dz / dist;
          if (dist < hullRad && canDrift) {
            const overlap = hullRad - dist;
            body.x += ux * overlap * 0.85;
            body.z += uz * overlap * 0.85;
            const bSpd = safeNum(boat.speed, 0);
            body.vx += ux * (0.9 + bSpd * 0.55) * invMass;
            body.vz += uz * (0.9 + bSpd * 0.55) * invMass;
            body.angVel += (ux * safeNum(boat.vz, 0) - uz * safeNum(boat.vx, 0)) * 0.85 * invMass;
            if (body.hitCooldown <= 0 && bSpd > 0.65) {
              body.hitCooldown = 0.65;
              boatHit = true;
            }
          } else if (ag.wakeK > 0.16) {
            if (canDrift) {
              body.vx += ag.wakeVx * 0.65 * invMass * safeDt * 4.0;
              body.vz += ag.wakeVz * 0.65 * invMass * safeDt * 4.0;
            }
            body.angVel += (ag.wakeVx * Math.cos(body.rot) - ag.wakeVz * Math.sin(body.rot)) * 0.35 * invMass * safeDt * 3.0;
            if (body.hitCooldown <= 0 && ag.wakeK > 0.42) {
              body.hitCooldown = 0.85;
              boatHit = true;
            }
          }
        }
      }

      if (canDrift) {
        body.x += body.vx * safeDt;
        body.z += body.vz * safeDt;
        // Mola suave mantendo detritos próximos ao ponto seguro de origem para não bloquear rotas ou sair do rio
        if (anchorPos) {
          const adx = anchorPos.x - body.x;
          const adz = anchorPos.z - body.z;
          const ad = Math.hypot(adx, adz);
          if (ad > maxDriftRadius * 0.6) {
            const pull = clamp((ad - maxDriftRadius * 0.6) / Math.max(0.4, maxDriftRadius * 0.4), 0, 1.5);
            body.vx += (adx / ad) * pull * 0.52 * safeDt;
            body.vz += (adz / ad) * pull * 0.52 * safeDt;
          }
        }
        const clB = clampToRiver(body.x, body.z);
        if (Math.hypot(clB.x - body.x, clB.z - body.z) > 0.02) {
          body.x = clB.x;
          body.z = clB.z;
          body.vx *= -0.35;
          body.vz *= -0.35;
        }
      }

      body.rot += body.angVel * safeDt;
      body.angVel *= Math.exp(-3.4 * safeDt);
      body.vx *= Math.exp(-1.4 * safeDt);
      body.vz *= Math.exp(-1.4 * safeDt);

      const waveScale = 1 + ag.windK * 1.1 + ag.wakeK * 1.85 + ag.plungeK * 0.9;
      const bob = Math.sin(safeT * (2.5 + ag.windK * 1.1) + body.phase) * 0.032 * waveScale;
      const roll = Math.sin(safeT * 2.1 + body.phase * 1.3) * 0.075 * waveScale + clamp(body.angVel * 0.08, -0.22, 0.22);
      const pitch = Math.cos(safeT * 1.8 + body.phase * 0.7) * 0.055 * waveScale;

      return {
        bob,
        roll,
        pitch,
        boatHit,
        wakeEnergy: ag.wakeK,
        agitation: ag.level
      };
    }

    // Hidrodinâmica do barco: aceleração progressiva, arrasto anisotrópico de quilha (lateral > longitudinal),
    // deriva sutil de correnteza (0.38x), colisão via clampBoatPos, leme suave e atitude física (pitch/roll/bob).
    function stepBoatHydrodynamics(boat, input = {}, dt, t = 0) {
      if (!boat) {
        return {
          speed: 0,
          current: { vx: 0, vz: 0, strength: 0 },
          pitch: 0,
          roll: 0,
          bob: 0
        };
      }

      const bm = window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager;
      if (bm) {
        return bm.stepHydrodynamics(
          { game, audio: window.WildApp.Audio },
          boat,
          input || {},
          dt,
          t,
          {
            wind: game ? game.wind : undefined,
            sampleWaterField,
            sampleWaterCurrent: (wx, wz, tm) => sampleWaterCurrent(game.biome, wx, wz, tm),
            clampPosition: (nx, nz, rad) => clampBoatPos(nx, nz, rad)
          }
        );
      }

      const safeDt = clampDt(dt);
      const safeT = safeNum(t, 0);

      boat.x = safeNum(boat.x, 0);
      boat.z = safeNum(boat.z, 0);
      boat.vx = safeNum(boat.vx, 0);
      boat.vz = safeNum(boat.vz, 0);
      boat.yaw = safeNum(boat.yaw, 0);
      boat.physPitch = safeNum(boat.physPitch, 0);
      boat.physRoll = safeNum(boat.physRoll, 0);
      boat.physBob = safeNum(boat.physBob, 0);
      boat.yawRate = safeNum(boat.yawRate, 0);
      boat.rudderAngle = safeNum(boat.rudderAngle, 0);
      boat.lanternSwingX = safeNum(boat.lanternSwingX, 0);
      boat.lanternSwingZ = safeNum(boat.lanternSwingZ, 0);

      const {
        wantX = 0,
        wantZ = 0,
        wantMag = 0,
        anchored = false,
        maxSpeed = 4.6
      } = input || {};

      const wx = safeNum(wantX, 0);
      const wz = safeNum(wantZ, 0);
      const wMag = clamp(safeNum(wantMag, 0), 0, 1);
      const vMax = Math.max(0.5, safeNum(maxSpeed, 4.6));

      const current = sampleWaterCurrent(game.biome, boat.x, boat.z, safeT);
      const windWaveK = game && game.wind ? (safeNum(game.wind.strength, 0.3) * 0.014 + safeNum(game.wind.gust, 0) * 0.012) : 0;
      const waveBob = Math.sin(safeT * 2.15 + boat.x * 0.25 + boat.z * 0.22) * (0.022 + current.strength * 0.014 + windWaveK);

      const fwdX0 = -Math.sin(boat.yaw);
      const fwdZ0 = -Math.cos(boat.yaw);
      const rightX0 = -fwdZ0;
      const rightZ0 = fwdX0;
      const wfBow = sampleWaterField(boat.x + fwdX0 * 1.35, boat.z + fwdZ0 * 1.35);
      const wfStern = sampleWaterField(boat.x - fwdX0 * 1.10, boat.z - fwdZ0 * 1.10);
      const wfPort = sampleWaterField(boat.x - rightX0 * 0.72, boat.z - rightZ0 * 0.72);
      const wfStbd = sampleWaterField(boat.x + rightX0 * 0.72, boat.z + rightZ0 * 0.72);
      const wfAvgH = (wfBow.h + wfStern.h + wfPort.h + wfStbd.h) * 0.25;
      const wfWavePitch = clamp((wfBow.h - wfStern.h) * 0.42, -0.14, 0.14);
      const wfWaveRoll = clamp((wfStbd.h - wfPort.h) * 0.55, -0.18, 0.18);

      const secAlpha = 1 - Math.exp(-5.2 * safeDt);
      if (anchored) {
        const kd = Math.exp(-6.5 * safeDt);
        boat.vx *= kd;
        boat.vz *= kd;
        let spd = Math.hypot(boat.vx, boat.vz);
        if (spd < 0.03) {
          boat.vx = 0;
          boat.vz = 0;
          spd = 0;
        }
        boat.speed = spd;
        const attAlphaIdle = 1 - Math.exp(-5.0 * safeDt);
        const idlePitch = clamp(Math.sin(safeT * 1.55 + boat.x * 0.2) * 0.010 + wfWavePitch * 0.30, -0.032, 0.032);
        const idleRoll = clamp(Math.cos(safeT * 1.35 + boat.z * 0.22) * 0.014 + wfWaveRoll * 0.32, -0.032, 0.032);
        boat.physPitch += (idlePitch - boat.physPitch) * attAlphaIdle;
        boat.physRoll += (idleRoll - boat.physRoll) * attAlphaIdle;
        boat.physBob = waveBob * 0.55 + wfAvgH * 0.35;
        boat.yawRate *= Math.exp(-6.0 * safeDt);
        const idleRudder = Math.sin(safeT * 1.1) * 0.06;
        boat.rudderAngle += (idleRudder - boat.rudderAngle) * secAlpha;
        const lgtX = clamp(-boat.physPitch * 1.8 + Math.sin(safeT * 2.3) * 0.035, -0.28, 0.28);
        const lgtZ = clamp(-boat.physRoll * 2.0 + Math.cos(safeT * 1.9) * 0.042, -0.28, 0.28);
        boat.lanternSwingX += (lgtX - boat.lanternSwingX) * secAlpha;
        boat.lanternSwingZ += (lgtZ - boat.lanternSwingZ) * secAlpha;
        return {
          speed: boat.speed,
          current,
          pitch: boat.physPitch,
          roll: boat.physRoll,
          bob: boat.physBob,
          yawRate: boat.yawRate
        };
      }

      // Base local do casco (proa aponta para (-sin(yaw), -cos(yaw)))
      const fwdX = fwdX0;
      const fwdZ = fwdZ0;
      const rightX = rightX0;
      const rightZ = rightZ0;

      const prevSpeed = Math.hypot(boat.vx, boat.vz);
      const vWaterX = current.vx * 0.38;
      const vWaterZ = current.vz * 0.38;

      // Arrasto anisotrópico sobre a velocidade relativa à água (lateral > longitudinal para curvas limpas)
      const relX = boat.vx - vWaterX;
      const relZ = boat.vz - vWaterZ;
      const relLong = relX * fwdX + relZ * fwdZ;
      const relLat = relX * rightX + relZ * rightZ;

      const kLong = wMag > 0.01 ? 2.55 : 2.80;
      const kLat = 4.8 + Math.min(2.6, prevSpeed * 0.65);

      const dampedLong = relLong * Math.exp(-kLong * safeDt);
      const dampedLat = relLat * Math.exp(-kLat * safeDt);

      boat.vx = vWaterX + dampedLong * fwdX + dampedLat * rightX;
      boat.vz = vWaterZ + dampedLong * fwdZ + dampedLat * rightZ;

      // Empuxo progressivo com integração analítica independente de framerate
      if (wMag > 0.001) {
        const wLen = Math.hypot(wx, wz);
        if (wLen > 1e-4) {
          const thrustGain = vMax * wMag * (1 - Math.exp(-kLong * safeDt));
          boat.vx += (wx / wLen) * thrustGain;
          boat.vz += (wz / wLen) * thrustGain;
        }
      }

      let spd = Math.hypot(boat.vx, boat.vz);
      if (wMag < 0.01 && current.strength < 0.02 && spd < 0.04) {
        boat.vx = 0;
        boat.vz = 0;
        spd = 0;
      }

      // Integração espacial e colisão via clampBoatPos
      if (spd > 0.001 && safeDt > 0) {
        const nx = boat.x + boat.vx * safeDt;
        const nz = boat.z + boat.vz * safeDt;
        const cl = clampBoatPos(nx, nz);
        if (Math.abs(cl.x - nx) > 1e-4) boat.vx = 0;
        if (Math.abs(cl.z - nz) > 1e-4) boat.vz = 0;
        boat.x = cl.x;
        boat.z = cl.z;
        spd = Math.hypot(boat.vx, boat.vz);
      }

      // Rotação suave do casco via lerpAngle
      const prevYaw = boat.yaw;
      if (spd > 0.14 || wMag > 0.05) {
        const steerX = spd > 0.25 ? boat.vx : (boat.vx + wx * 0.55);
        const steerZ = spd > 0.25 ? boat.vz : (boat.vz + wz * 0.55);
        if (Math.hypot(steerX, steerZ) > 0.05) {
          const targetYaw = Math.atan2(-steerX, -steerZ);
          boat.yaw = lerpAngle(boat.yaw, targetYaw, 1 - Math.exp(-5.5 * safeDt));
        }
      }
      const yawDelta = angleDiff(prevYaw, boat.yaw);
      const yawRateRaw = safeDt > 1e-4 ? (yawDelta / safeDt) : 0;
      boat.yawRate += (yawRateRaw - boat.yawRate) * (1 - Math.exp(-8.0 * safeDt));

      // Atitude física: proa sobe na aceleração/cruzeiro, casco inclina nas curvas (yawRate * speed)
      const speedRatio = clamp(spd / vMax, 0, 1.25);
      const accelLong = safeDt > 1e-4 ? (spd - prevSpeed) / safeDt : 0;

      const targetPitch = clamp(
        0.048 * speedRatio + clamp(accelLong * 0.018, -0.045, 0.065) + Math.sin(safeT * 1.85 + boat.x * 0.2) * 0.012 + wfWavePitch,
        -0.16,
        0.18
      );
      const targetRoll = clamp(
        boat.yawRate * spd * 0.028 + Math.cos(safeT * 1.65 + boat.z * 0.22) * (0.014 + current.strength * 0.008) + wfWaveRoll,
        -0.20,
        0.20
      );

      const attAlpha = 1 - Math.exp(-6.5 * safeDt);
      boat.physPitch += (targetPitch - boat.physPitch) * attAlpha;
      boat.physRoll += (targetRoll - boat.physRoll) * attAlpha;
      boat.physBob = waveBob + wfAvgH * 0.85 + Math.sin(safeT * 5.2 + spd * 0.6) * 0.010 * speedRatio;
      boat.speed = spd;

      const targetRudder = spd > 0.15
        ? clamp(-boat.yawRate * 0.42, -0.52, 0.52)
        : Math.sin(safeT * 1.1) * 0.06;
      boat.rudderAngle += (targetRudder - boat.rudderAngle) * secAlpha;
      const targetLgtX = clamp(
        -boat.physPitch * 1.9 + clamp(accelLong * 0.028, -0.10, 0.10) + Math.sin(safeT * 2.5) * 0.032,
        -0.28,
        0.28
      );
      const targetLgtZ = clamp(
        -boat.physRoll * 2.1 - boat.yawRate * spd * 0.035 + Math.cos(safeT * 2.1) * 0.038,
        -0.28,
        0.28
      );
      boat.lanternSwingX += (targetLgtX - boat.lanternSwingX) * secAlpha;
      boat.lanternSwingZ += (targetLgtZ - boat.lanternSwingZ) * secAlpha;

      return {
        speed: boat.speed,
        current,
        pitch: boat.physPitch,
        roll: boat.physRoll,
        bob: boat.physBob,
        yawRate: boat.yawRate
      };
    }

    // ─── Simulação Real de Equação de Ondas 2D (Heightfield 64x64) ───
    const WF_N = 64;
    const WF_MIN = -38.0;
    const WF_MIN_Z = -24.0;
    const WF_SIZE = 48.0;
    const WF_CELL = WF_SIZE / WF_N;
    const waterField = {
      n: WF_N,
      min: WF_MIN,
      minX: WF_MIN,
      minZ: WF_MIN_Z,
      size: WF_SIZE,
      invSize: 1.0 / WF_SIZE,
      biome: null,
      h: new Float32Array(WF_N * WF_N),
      v: new Float32Array(WF_N * WF_N),
      foam: new Float32Array(WF_N * WF_N),
      solid: new Uint8Array(WF_N * WF_N),
      texBytes: new Uint8Array(WF_N * WF_N * 4)
    };

    function rebuildWaterFieldObstacles(biome) {
      waterField.biome = biome;
      waterField.minX = (biome === 'sunken_bell' || biome === 'celestial_grotto') ? -26.0 : -38.0;
      waterField.minZ = -24.0;
      waterField.min = waterField.minX;
      waterField.h.fill(0);
      waterField.v.fill(0);
      waterField.foam.fill(0);
      waterField.solid.fill(0);
      const structs = getWaterStructures(biome);
      for (let iz = 0; iz < WF_N; iz++) {
        const wz = waterField.minZ + (iz + 0.5) * WF_CELL;
        for (let ix = 0; ix < WF_N; ix++) {
          const wx = waterField.minX + (ix + 0.5) * WF_CELL;
          for (let si = 0; si < structs.length; si++) {
            const s = structs[si];
            if (Math.hypot(wx - s.x, wz - s.z) < (s.r || 0.5) + 0.25) {
              waterField.solid[iz * WF_N + ix] = 1;
              break;
            }
          }
        }
      }
    }

    function injectWaterFieldImpulse(wx, wz, strength = 0.6, radius = 1.6) {
      const rCells = Math.max(1, Math.ceil(radius / WF_CELL));
      const cx = (wx - waterField.minX) / WF_CELL - 0.5;
      const cz = (wz - waterField.minZ) / WF_CELL - 0.5;
      const ix0 = Math.max(1, Math.floor(cx - rCells));
      const ix1 = Math.min(WF_N - 2, Math.ceil(cx + rCells));
      const iz0 = Math.max(1, Math.floor(cz - rCells));
      const iz1 = Math.min(WF_N - 2, Math.ceil(cz + rCells));
      const invR2 = 1.0 / Math.max(0.25, radius * radius);
      const str = clamp(safeNum(strength, 0.5), -2.5, 2.5);
      for (let iz = iz0; iz <= iz1; iz++) {
        const dz = (waterField.minZ + (iz + 0.5) * WF_CELL) - wz;
        for (let ix = ix0; ix <= ix1; ix++) {
          const idx = iz * WF_N + ix;
          if (waterField.solid[idx]) continue;
          const dx = (waterField.minX + (ix + 0.5) * WF_CELL) - wx;
          const d2 = dx * dx + dz * dz;
          if (d2 < radius * radius) {
            const w = Math.exp(-d2 * invR2 * 2.2);
            waterField.v[idx] = clamp(waterField.v[idx] - str * w * 1.45, -2.6, 2.6);
            waterField.foam[idx] = Math.min(1.0, waterField.foam[idx] + Math.abs(str) * w * 0.42);
          }
        }
      }
    }

    function applyBoatToWaterField(boat, dt, t, sailing) {
      if (!boat) return;
      const bx = safeNum(boat.x, 0);
      const bz = safeNum(boat.z, 0);
      const yaw = safeNum(boat.yaw, 0);
      const spd = sailing ? safeNum(boat.speed, 0) : 0;
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const rgtX = Math.cos(yaw);
      const rgtZ = -Math.sin(yaw);

      const hullPress = -0.18 - Math.min(0.28, spd * 0.06);
      const bowX = bx + fwdX * 1.05, bowZ = bz + fwdZ * 1.05;
      const sternX = bx - fwdX * 0.95, sternZ = bz - fwdZ * 0.95;

      const addHullBlob = (px, pz, rad, velDelta, foamAdd = 0) => {
        const cx = (px - waterField.minX) / WF_CELL - 0.5;
        const cz = (pz - waterField.minZ) / WF_CELL - 0.5;
        const rC = Math.ceil(rad / WF_CELL);
        const ix0 = Math.max(1, Math.floor(cx - rC));
        const ix1 = Math.min(WF_N - 2, Math.ceil(cx + rC));
        const iz0 = Math.max(1, Math.floor(cz - rC));
        const iz1 = Math.min(WF_N - 2, Math.ceil(cz + rC));
        const invR2 = 1.0 / Math.max(0.2, rad * rad);
        for (let iz = iz0; iz <= iz1; iz++) {
          const dz = (waterField.minZ + (iz + 0.5) * WF_CELL) - pz;
          for (let ix = ix0; ix <= ix1; ix++) {
            const idx = iz * WF_N + ix;
            if (waterField.solid[idx]) continue;
            const dx = (waterField.minX + (ix + 0.5) * WF_CELL) - px;
            const d2 = dx * dx + dz * dz;
            if (d2 < rad * rad) {
              const w = Math.exp(-d2 * invR2 * 2.4);
              waterField.v[idx] = clamp(waterField.v[idx] + velDelta * w * dt * 10.0, -2.5, 2.5);
              if (foamAdd > 0) waterField.foam[idx] = Math.min(1.0, waterField.foam[idx] + foamAdd * w * dt * 4.5);
            }
          }
        }
      };

      addHullBlob(bx, bz, 1.05, hullPress + Math.sin(t * 2.2) * 0.04, 0.02);

      if (spd > 0.12) {
        const spK = clamp(spd / 4.6, 0.05, 1.35);
        addHullBlob(bowX, bowZ, 0.95, 1.45 * spK, 0.42 * spK);
        addHullBlob(sternX, sternZ, 0.92, -1.15 * spK, 0.55 * spK);
        addHullBlob(bx + rgtX * 0.85 - fwdX * 0.35, bz + rgtZ * 0.85 - fwdZ * 0.35, 0.82, 0.65 * spK, 0.25 * spK);
        addHullBlob(bx - rgtX * 0.85 - fwdX * 0.35, bz - rgtZ * 0.85 - fwdZ * 0.35, 0.82, 0.65 * spK, 0.25 * spK);
      }

      const roll = safeNum(boat.physRoll, 0);
      if (Math.abs(roll) > 0.015) {
        addHullBlob(bx + rgtX * 0.55, bz + rgtZ * 0.55, 0.75, -roll * 1.4, 0.08);
        addHullBlob(bx - rgtX * 0.55, bz - rgtZ * 0.55, 0.75, roll * 1.4, 0.08);
      }
    }

    function stepWaterHeightfield(dt, t, biome, boat, sailing) {
      const b = biome || (game && game.biome) || 'canyon';
      if (waterField.biome !== b) rebuildWaterFieldObstacles(b);
      const safeDt = clampDt(dt);
      const safeT = safeNum(t, 0);

      applyBoatToWaterField(boat, safeDt, safeT, sailing);

      if (b === 'canyon') {
        const pulse = Math.sin(safeT * 9.5) * 0.55 + Math.cos(safeT * 6.2) * 0.35;
        injectWaterFieldImpulse(wfOrigin.x, wfOrigin.z + 0.45, 0.32 * pulse * safeDt * 18.0, 1.85);
      } else if (b === 'celestial_grotto' && GROTTO_WHIRLPOOL_POS) {
        const ang = safeT * 2.4;
        injectWaterFieldImpulse(
          GROTTO_WHIRLPOOL_POS.x + Math.cos(ang) * 1.1,
          GROTTO_WHIRLPOOL_POS.z + Math.sin(ang) * 1.1,
          0.26 * safeDt * 16.0,
          1.6
        );
      }

      const h = waterField.h;
      const v = waterField.v;
      const foam = waterField.foam;
      const solid = waterField.solid;
      const subDt = Math.min(0.018, safeDt * 0.5);
      const c2 = 16.0;
      const baseDamp = Math.pow(0.80, subDt);

      for (let step = 0; step < 2; step++) {
        for (let iz = 1; iz < WF_N - 1; iz++) {
          const row = iz * WF_N;
          const edgeZ = (iz <= 2 || iz >= WF_N - 3);
          for (let ix = 1; ix < WF_N - 1; ix++) {
            const i = row + ix;
            if (solid[i]) {
              h[i] = 0; v[i] = 0;
              continue;
            }
            const hc = h[i];
            const hL = solid[i - 1] ? hc : h[i - 1];
            const hR = solid[i + 1] ? hc : h[i + 1];
            const hU = solid[i - WF_N] ? hc : h[i - WF_N];
            const hD = solid[i + WF_N] ? hc : h[i + WF_N];
            const lap = (hL + hR + hU + hD) - 4.0 * hc;
            const dmp = (edgeZ || ix <= 2 || ix >= WF_N - 3) ? baseDamp * 0.90 : baseDamp;
            v[i] = clamp((v[i] + c2 * lap * subDt) * dmp, -2.8, 2.8);
          }
        }
        for (let iz = 1; iz < WF_N - 1; iz++) {
          const row = iz * WF_N;
          for (let ix = 1; ix < WF_N - 1; ix++) {
            const i = row + ix;
            if (!solid[i]) h[i] = clamp(h[i] + v[i] * subDt, -0.34, 0.34);
          }
        }
      }

      const bytes = waterField.texBytes;
      const foamDecay = Math.exp(-1.65 * safeDt);
      for (let iz = 0; iz < WF_N; iz++) {
        const row = iz * WF_N;
        const izU = Math.max(0, iz - 1);
        const izD = Math.min(WF_N - 1, iz + 1);
        for (let ix = 0; ix < WF_N; ix++) {
          const i = row + ix;
          const ixL = Math.max(0, ix - 1);
          const ixR = Math.min(WF_N - 1, ix + 1);
          const dhdx = (h[row + ixR] - h[row + ixL]) / (2.0 * WF_CELL);
          const dhdz = (h[izD * WF_N + ix] - h[izU * WF_N + ix]) / (2.0 * WF_CELL);
          const slopeMag = Math.hypot(dhdx, dhdz);
          foam[i] = clamp(foam[i] * foamDecay + Math.max(0, slopeMag - 0.14) * 0.35, 0, 1);

          const o = i * 4;
          bytes[o] = clamp(Math.round(((h[i] / 0.36) * 0.5 + 0.5) * 255), 0, 255);
          bytes[o + 1] = clamp(Math.round((clamp(dhdx * 0.85, -1, 1) * 0.5 + 0.5) * 255), 0, 255);
          bytes[o + 2] = clamp(Math.round((clamp(dhdz * 0.85, -1, 1) * 0.5 + 0.5) * 255), 0, 255);
          bytes[o + 3] = clamp(Math.round(foam[i] * 255), 0, 255);
        }
      }
      return waterField;
    }

    function sampleWaterField(wx, wz) {
      const gx = clamp((safeNum(wx, 0) - waterField.minX) / WF_CELL - 0.5, 0, WF_N - 1.001);
      const gz = clamp((safeNum(wz, 0) - waterField.minZ) / WF_CELL - 0.5, 0, WF_N - 1.001);
      const x0 = Math.floor(gx), z0 = Math.floor(gz);
      const x1 = Math.min(WF_N - 1, x0 + 1), z1 = Math.min(WF_N - 1, z0 + 1);
      const fx = gx - x0, fz = gz - z0;
      const h = waterField.h;
      const i00 = z0 * WF_N + x0, i10 = z0 * WF_N + x1;
      const i01 = z1 * WF_N + x0, i11 = z1 * WF_N + x1;
      const h0 = h[i00] * (1 - fx) + h[i10] * fx;
      const h1 = h[i01] * (1 - fx) + h[i11] * fx;
      const hc = h0 * (1 - fz) + h1 * fz;
      const nx = (h[i10] - h[i00]) / WF_CELL;
      const nz = (h[i01] - h[i00]) / WF_CELL;
      return { h: hc, nx, nz };
    }

    return {
      LURE_PHYSICS_PROFILES,
      sampleWhirlpoolField,
      computeLineCatenary,
      getTerrainY,
      getWaterRegion,
      getMicroHabitat,
      getLureAnchor,
      isSanctuarySpotBlocked,
      isGrottoSpotBlocked,
      isCanyonGolemBlocked,
      castPowerToDist,
      distToCastPower,
      getCastTol,
      updateAimReqPower,
      getCastZone,
      clampToRiver,
      clampBoatPos,
      walkRegionOf,
      projectToWalkable,
      isWalkable,
      clampPlayerPos,
      getSteerTarget,
      sampleWaterCurrent,
      getWaterStructures,
      sampleWaterAgitation,
      stepLurePhysics,
      stepFishWaterPhysics,
      stepFloatingBodyPhysics,
      stepBoatHydrodynamics,
      waterField,
      injectWaterFieldImpulse,
      stepWaterHeightfield,
      sampleWaterField
    };
  }

  window.WildApp.Physics = {
    createPhysics,
    LURE_PHYSICS_PROFILES,
    sampleWhirlpoolField,
    computeLineCatenary
  };
})();
