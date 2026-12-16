window.WildApp = window.WildApp || {};

// Especialista de Física do Jogo (wild-physics)
// Colisões, altura de terreno, navegação de barco/jogador, regiões de água, balística de lançamento
// e ganchos prontos para simulação física contínua (Fase 3: correnteza, flutuabilidade, catenária, hidrodinâmica).
(function () {
  function createPhysics(ctx) {
    const { game, Data } = ctx;
    const {
      BIOMES,
      LEGEND_ZONES,
      MICRO_HABITATS,
      BELL_TOWER_POS,
      SANCTUARY_OBSTACLES,
      CARTOGRAPHER_POS,
      WALK_RECTS,
      PLAYER_OBSTACLES
    } = Data;

    const isSanctuary = () => ctx.isSanctuary();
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
      const biomeKey = isSanctuary() ? 'sanctuary' : 'canyon';
      const hb = MICRO_HABITATS[biomeKey];
      const inRect = (r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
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

    function clampToRiver(x, z) {
      if (!isSanctuary()) {
        let cx = Math.max(-16.0, Math.min(0.1, x));
        let cz = Math.max(-9.2, Math.min(9.2, z));
        if (game.canyonBoatMode) {
          const dx = cx - game.boat.x, dz = cz - game.boat.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.35) {
            const inv = d > 0.01 ? (1 / d) : 1;
            const ux = d > 0.01 ? dx * inv : -Math.sin(game.boat.yaw);
            const uz = d > 0.01 ? dz * inv : -Math.cos(game.boat.yaw);
            cx = Math.max(-16.0, Math.min(0.1, game.boat.x + ux * 1.45));
            cz = Math.max(-9.2, Math.min(9.2, game.boat.z + uz * 1.45));
          }
        }
        return { x: cx, z: cz };
      }
      const cb = BIOMES.sunken_bell.clampBounds;
      let cx = Math.max(cb.minX, Math.min(cb.maxX, x));
      let cz = Math.max(cb.minZ, Math.min(cb.maxZ, z));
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

    function clampBoatPos(x, z) {
      if (!isSanctuary()) {
        const bb = BIOMES.canyon.boatBounds;
        let cx = Math.max(bb.minX, Math.min(bb.maxX, x));
        let cz = Math.max(bb.minZ, Math.min(bb.maxZ, z));
        // Allow docking gently into the South Pier boat alcove (z around 5.35)
        if (cz >= 4.45 && cz <= 6.20 && x > bb.maxX) {
          cx = Math.min(0.10, x);
        }
        // Keep boat clear of the Golem pit / waterfall cliff corner
        if (cx < -7.2 && cz < -6.2) {
          if (Math.abs(cx + 7.2) < Math.abs(cz + 6.2)) cx = -7.2;
          else cz = -6.2;
        }
        return { x: cx, z: cz };
      }
      const bb = BIOMES.sunken_bell.boatBounds;
      const boatR = 0.95;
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
      const dynamicObs = isCartographerPresent() ? [...PLAYER_OBSTACLES, [CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.z, 0.48]] : PLAYER_OBSTACLES;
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

    // Gancho de extensão para Fase 3 (correnteza de cachoeira e campos radiais como o redemoinho do Mundo 2).
    // Na Fase 2 retorna vetor neutro para preservar 100% de paridade comportamental.
    function sampleWaterCurrent(biome = game.biome, x = 0, z = 0, t = 0) {
      return { vx: 0, vz: 0, strength: 0 };
    }

    return {
      getTerrainY,
      getWaterRegion,
      getMicroHabitat,
      getLureAnchor,
      isSanctuarySpotBlocked,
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
      sampleWaterCurrent
    };
  }

  window.WildApp.Physics = { createPhysics };
})();
