window.WildApp = window.WildApp || {};

// Especialista de Pesca e Combate (wild-fishing)
// Ciclo completo do lançamento à captura: atração, comportamento pré-fisgada (stalk/finta),
// técnicas W/A/S/D + barra SINC (4 níveis), briga multi-rodada, sonar e vitrine de captura.
(function () {
  function createFishing(ctx) {
    const { game, Audio, tex, canvas, Data, SPECIES } = ctx;
    const {
      BOF_SPAM_SEC, BOF_SWEET_MIN, BOF_SWEET_MAX, BOF_BAR_MAX, BOF_GRACE_SEC,
      NORMAL_ZONE, LEGEND_ZONES, MAX_ACTIVE_FISH, NORMAL_FISH_CAP,
      MICRO_HABITATS, HABITAT_SPAWN_BIAS, BIOMES,
      DIR_TO_KEY, TECH_PILLS, TECH_STEP_TIMEOUT_HIGH, TECH_STEP_TIMEOUT_NORMAL,
      TECH_INPUT_COOLDOWN, TECH_SPECIAL_META,
      getShowcasePoseTier, getSpeciesBehavior, getSpeciesEcology
    } = Data;

    // Cross-module delegates (late-bound via ctx)
    const isSanctuary = () => ctx.isSanctuary();
    const isCelestialGrotto = () => (ctx.isCelestialGrotto ? ctx.isCelestialGrotto() : game.biome === 'celestial_grotto');
    const isSailingBoat = () => ctx.isSailingBoat();
    const getTimePhase = () => ctx.Core.getTimePhase();
    const getCam = () => ctx.Core.getCam();
    const setCam = (p) => ctx.Core.setCam(p);
    const getActiveYaw = () => ctx.Core.getActiveYaw();
    const saveCamSnapshot = () => ctx.Core.saveCamSnapshot();
    const updateHUD = (...a) => ctx.Core.updateHUD(...a);
    const showBanner = (...a) => ctx.Core.showBanner(...a);
    const hideBanner = (...a) => ctx.Core.hideBanner(...a);
    const flashVignette = (...a) => ctx.Core.flashVignette(...a);
    const triggerImpactFlash = (...a) => ctx.Core.triggerImpactFlash(...a);
    const spawnSplashBurst = (...a) => ctx.Core.spawnSplashBurst(...a);
    const spawnWaterSign = (...a) => ctx.Core.spawnWaterSign(...a);
    const getWaterRegion = (...a) => ctx.Physics.getWaterRegion(...a);
    const getMicroHabitat = (...a) => ctx.Physics.getMicroHabitat(...a);
    const getLureAnchor = (...a) => ctx.Physics.getLureAnchor(...a);
    const clampToRiver = (...a) => ctx.Physics.clampToRiver(...a);
    const isSanctuarySpotBlocked = (...a) => ctx.Physics.isSanctuarySpotBlocked(...a);
    const isCanyonGolemBlocked = (...a) => ctx.Physics.isCanyonGolemBlocked(...a);
    const isModalOpen = () => ctx.Systems.isModalOpen();
    const getAttractRadius = () => ctx.Systems.getAttractRadius();
    const getBiteMult = () => ctx.Systems.getBiteMult();
    const getValueMult = () => ctx.Systems.getValueMult();
    const getEchoDetectRadius = () => ctx.Systems.getEchoDetectRadius();
    const getActiveWaterEchoes = () => ctx.Systems.getActiveWaterEchoes();
    const getRankInfo = (...a) => ctx.Systems.getRankInfo(...a);

    const _fishMod = window.WildApp.FishingMods;
    function getRarityIndex(sp) { return _fishMod.getRarityIndex(sp); }
    function getFishSizeFactor(sp, catchRoll) { return _fishMod.getFishSizeFactor(sp, catchRoll); }
    function computeBattleRounds(sp, wDist, catchRoll) { return _fishMod.computeBattleRounds(sp, wDist, catchRoll); }
    function getReactionWindow(sp, catchRoll) { return _fishMod.getReactionWindow(sp, catchRoll, game.upgrades.lineLv || 0); }
    function getDirChangeInterval(sp, catchRoll, round = 1) { return _fishMod.getDirChangeInterval(sp, catchRoll, round); }
    function getRoundTargetDist() { return _fishMod.getRoundTargetDist(game.fight.totalRounds, game.fight.round, game.fight.startDist || game.fight.dist); }
    function advanceBattleRound(f, clampToTarget = true) {
      const tot = Math.max(1, game.fight.totalRounds || 1);
      if (game.fight.round >= tot) return false;
      const reachedDist = getRoundTargetDist();
      if (clampToTarget) game.fight.dist = reachedDist;
      game.fight.round += 1;
      game.fight.swapsInRound = 0;
      game.fight.roundTargetDist = getRoundTargetDist();
      game.fight.tension = Math.max(8, game.fight.tension - 12);
      game.fight.fishDir = Math.random() < 0.5 ? -1 : 1;
      game.fight.dirTimer = getDirChangeInterval(f && f.sp, game.fight.catchRoll, game.fight.round);
      game.fight.graceTimer = getReactionWindow(f && f.sp, game.fight.catchRoll) * 1.15;
      game.fight.burstTimer = 0.65;
      game.fight.lastOkTilt = false;
      Audio.playCounterSuccess();
      spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 10, [0.45, 0.98, 0.85], 2.5);
      return true;
    }
    function getLureBehaviorEffect(lure, sp) {
      const none = {
        matched: false, kind: null, attractMult: 1.0, obsMult: 1.0, approachMult: 1.0,
        pauseMult: 1.0, nibbleDelta: 0, fakeDelta: 0, calmSpook: false, priorityBoost: 0
      };
      if (!lure || !sp || !lure.behaviorTrait) return none;
      const tr = lure.behaviorTrait;
      const beh = getSpeciesBehavior(sp);
      const inTargetSp = Array.isArray(tr.targetSpecies) && tr.targetSpecies.includes(sp.id);
      const isSig = Array.isArray(tr.signatureSpecies) && tr.signatureSpecies.includes(sp.id);
      if (tr.kind === 'CALM_CAUTIOUS') {
        const matched = inTargetSp || (Array.isArray(tr.targetProfiles) && tr.targetProfiles.includes(beh.profile));
        if (!matched) return none;
        return {
          matched: true, kind: 'CALM_CAUTIOUS',
          attractMult: isSig ? 1.28 : 1.18,
          obsMult: isSig ? 0.56 : 0.66,
          approachMult: 1.08,
          pauseMult: 0.78,
          nibbleDelta: -1,
          fakeDelta: -1,
          calmSpook: true,
          priorityBoost: isSig ? 1.05 : 0.72
        };
      }
      if (tr.kind === 'TRIGGER_PREDATOR') {
        const matched = inTargetSp || (Array.isArray(tr.targetProfiles) && tr.targetProfiles.includes(beh.profile));
        if (!matched) return none;
        return {
          matched: true, kind: 'TRIGGER_PREDATOR',
          attractMult: isSig ? 1.32 : 1.20,
          obsMult: isSig ? 0.50 : 0.62,
          approachMult: isSig ? 1.48 : 1.35,
          pauseMult: 0.64,
          nibbleDelta: -1,
          fakeDelta: -1,
          calmSpook: false,
          priorityBoost: isSig ? 1.05 : 0.72
        };
      }
      if (tr.kind === 'DEEP_VIBRATION') {
        const matched = inTargetSp || (typeof sp.y === 'number' && sp.y <= -0.80) || sp.type === 'LENDÁRIO';
        if (!matched) return none;
        return {
          matched: true, kind: 'DEEP_VIBRATION',
          attractMult: isSig ? 1.52 : 1.38,
          obsMult: isSig ? 0.68 : 0.76,
          approachMult: 1.25,
          pauseMult: 0.80,
          nibbleDelta: 0,
          fakeDelta: -1,
          calmSpook: false,
          priorityBoost: isSig ? 1.45 : 1.10
        };
      }
      return none;
    }
    function getAttractRadiusForFish(f) {
      const baseR = getAttractRadius();
      if (!f || !f.sp) return baseR;
      const eff = getLureBehaviorEffect(game.equippedLure, f.sp);
      return baseR * (eff.matched ? eff.attractMult : 1.0);
    }
    function hasLureTechSynergy(styleKey) {
      return Boolean(styleKey && game.equippedLure && Array.isArray(game.equippedLure.bonusStyles) && game.equippedLure.bonusStyles.includes(styleKey));
    }
    function getTechStepTimeout() {
      const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
      const base = (tf && (tf.sp.type === 'LENDÁRIO' || tf.sp.type === 'ÚNICO')) ? TECH_STEP_TIMEOUT_HIGH : TECH_STEP_TIMEOUT_NORMAL;
      return base + (game.campBuff === 'canyon_roast' ? 0.8 : 0);
    }
    function resetTechState() {
      game.targetFish = null;
      game.targetSeqIdx = 0;
      game.stalkFish = null;
      game.strikeActive = false;
      game.strikeAlertTimer = 0;
      game.attractPulseTimer = 0;
      if (game.lure) {
        game.lure.bobberDip = 0;
        game.lure.bobberWobble = 0;
        game.lure.bobberRecoil = 0;
        game.lure.linePulse = 0;
        game.lure.vibTimer = 0;
      }
      game.techCombo = { seq: [], timer: 0, activeTech: null, activeTimer: 0, synergyTimer: 0 };
      game.tech = {
        score: 0, level: 0, lastInputAt: 0, elapsed: 0, graceTimer: 0,
        reelDownAt: 0, style: null, lastDir: null, lastScoredStyle: null, lastDoneStyle: null, sameStyleCount: 0, streak: 0,
        stepBuf: [],
        stepTimer: 0, stepTimerMax: TECH_STEP_TIMEOUT_NORMAL,
        hadMistake: false, mistakeCount: 0, maxMistakes: 1, perfectSeqBonus: false, lastSynergyCrit: false, synergyCount: 0,
        unfocusedQueue: ['TWITCHING', 'PULO_DUPLO', 'QUEDA_FUNDO', 'ONDA_TRIPLA'],
        sincState: 'idle', sincStateTimer: 0, sincKeyLabel: '',
        feedback: 'Técnicas: pressione W / A / S / D em sequência',
        feedbackKind: 'idle', feedbackTimer: 0, sparkTimer: 0
      };
    }
    function getTechWindow(lv = game.tech.level) {
      const table = [
        { min: 0.45, max: 1.35, spam: 0.26, grace: 2.75 },
        { min: 0.56, max: 1.26, spam: 0.34, grace: 2.60 },
        { min: 0.64, max: 1.20, spam: 0.38, grace: 2.45 },
        { min: 0.70, max: 1.16, spam: 0.42, grace: 2.35 },
        { min: 0.74, max: 1.14, spam: 0.46, grace: 2.25 }
      ];
      const base = table[Math.min(4, Math.max(0, lv))];
      const lr = game.equippedLure;
      const rankExtra = game.rankLv >= 4 ? 0.08 : 0;
      const extra = (lr.id === 'rune' ? 0.10 : 0) + rankExtra;
      return {
        min: Math.max(base.spam + 0.05, base.min - extra * 0.5),
        max: Math.min(BOF_BAR_MAX - 0.05, base.max + extra * 0.5),
        spam: base.spam,
        grace: base.grace + (lr.graceBonus || 0)
      };
    }
    function getEffectiveTechForFish(f) {
      const bonus = (f.sp.reqTech && game.techCombo.activeTimer > 0 && game.techCombo.activeTech === f.sp.reqTech) ? 1 : 0;
      return game.tech.level + bonus;
    }
    function rollFishCatch(sp, isPerfect, inHotspot = false) {
      const rankLuck = game.rankLv >= 5 ? 0.06 : 0;
      const campLuck = game.campBuff === 'canyon_roast' ? 0.03 : 0;
      const luck = (inHotspot ? 0.08 : 0) + (isPerfect ? 0.14 : 0) + rankLuck + campLuck;
      const bell = (Math.random() + Math.random()) * 0.5;
      const trophyPush = Math.random() < (0.07 + luck * 0.45) ? (0.76 + Math.random() * 0.24) : null;
      const norm = Math.max(0.02, Math.min(1.0, trophyPush !== null ? trophyPush : bell * (0.86 + luck * 0.35) + luck * 0.14));

      const minCm = sp.minCm || Math.max(8, Math.round(sp.baseCm * 0.72));
      const avgCm = sp.avgCm || sp.baseCm;
      const maxCm = sp.maxCm || Math.round(sp.baseCm * 1.42);
      const cmRaw = norm <= 0.5
        ? minCm + (avgCm - minCm) * (norm * 2)
        : avgCm + (maxCm - avgCm) * ((norm - 0.5) * 2);
      const cm = Math.max(8, Math.round(cmRaw));

      const minKg = sp.minKg || Math.max(0.04, +(sp.baseKg * 0.42).toFixed(2));
      const maxKg = sp.maxKg || +(sp.baseKg * 2.15).toFixed(2);
      const kgRaw = minKg + (maxKg - minKg) * Math.pow(norm, 2.15);
      const kg = Math.max(0.04, +(kgRaw < 1 ? kgRaw.toFixed(3) : kgRaw.toFixed(2)));

      let grade = 'Normal', badge = sp.type, valMult = 1.0;
      if (norm < 0.28) { grade = 'Pequeno'; badge = 'PEQUENO'; valMult = 0.85; }
      else if (norm >= 0.86) { grade = 'Troféu 👑'; badge = '👑 TROFÉU'; valMult = 1.90; }
      else if (norm >= 0.66) { grade = 'Grande ★'; badge = '★ GRANDE'; valMult = 1.38; }
      const scaleMult = +(0.78 + norm * 0.60).toFixed(3);

      return {
        sp,
        tex: sp.tex,
        cm,
        kg,
        grade,
        badge,
        val: Math.round(sp.val * valMult),
        scaleMult,
        poseTier: getShowcasePoseTier(sp, cm)
      };
    }
    function drawDepthSonar(radarR, lureReg) {
      const cv = document.getElementById('sonarCanvas');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      const w = cv.width, h = cv.height;
      const cx = Math.floor(w / 2);
      const mapY = valY => 12 + (Math.max(0, Math.min(1.25, -valY)) / 1.25) * 72;
      const mapFishY = valY => {
        if (valY >= -0.85) return mapY(valY);
        const deepStart = mapY(-0.85);
        const deepT = Math.max(0, Math.min(1, (-valY - 0.85) / 3.80));
        return deepStart + deepT * (83 - deepStart);
      };

      ctx.fillStyle = '#041524';
      ctx.fillRect(0, 0, w, h);

      // Layered PS1 depth strata
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 10, w, 26);
      ctx.fillStyle = '#075985';
      ctx.fillRect(0, 36, w, 25);
      ctx.fillStyle = '#082f49';
      ctx.fillRect(0, 61, w, 25);

      // Surface ripple & rocky riverbed
      ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.fillRect(0, 9, w, 2);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 86, w, 12);
      ctx.fillStyle = '#44403c';
      for (let rx = 0; rx < w; rx += 8) {
        const bump = (rx % 16 === 0) ? 2 : 0;
        ctx.fillRect(rx, 85 - bump, 6, 3 + bump);
      }

      // Zone dividers (Superfície/Meia-Água & Meia-Água/Fundo)
      const yMid = Math.round(mapY(-0.45));
      const yDeep = Math.round(mapY(-0.85));
      ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
      for (let dx = 2; dx < w - 2; dx += 6) {
        ctx.fillRect(dx, yMid, 3, 1);
        ctx.fillRect(dx, yDeep, 3, 1);
      }

      // Center sonar axis
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(cx, 11, 1, 74);

      // Optimal lure depth zone indicator strip along left edge
      const lr = game.equippedLure;
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = lr.sonarColor;
      ctx.fillRect(0, lr.zoneBand[0], 3, lr.zoneBand[1]);
      ctx.globalAlpha = 1;

      // Nearby fishes at true vertical depth & horizontal offset from lure
      const blink = Math.floor(performance.now() / 120) % 2 === 0;
      game.fishes.forEach(f => {
        if (f.fleeTimer > 0) return;
        if (getWaterRegion(f.x, f.z) !== lureReg) return;
        const dx = f.x - game.lure.x;
        const dz = f.z - game.lure.z;
        const d = Math.hypot(dx, dz);
        if (d > radarR) return;
        const rel = Math.abs(dx) >= Math.abs(dz) ? dx : dz;
        const fx = Math.max(7, Math.min(w - 7, Math.round(cx + (Math.max(-radarR, Math.min(radarR, rel)) / radarR) * (cx - 9))));
        const fy = Math.round(mapFishY(f.y));
        const isBiting = (game.strikeActive && game.targetFish === f) || (game.state === 'BITE' && game.fight.fish === f) || (game.state === 'FAKE_BITE' && game.fakeBite.fish === f);
        const isChasing = (f.interest || 0) > 0.2 || game.stalkFish === f || game.targetFish === f;
        const needsTech = getEffectiveTechForFish(f) < (f.sp.reqTechLv || 0);

        let col = '#bae6fd';
        let rad = 2.5;
        if (isBiting) {
          col = blink ? '#f43f5e' : '#fde047';
          rad = 4.2;
        } else if (isChasing) {
          col = f.sp.tier === 'HARD' ? '#fde047' : '#34d399';
          rad = 3.4;
        } else if (needsTech) {
          col = '#fbbf24';
          rad = 2.7;
        }

        if (isChasing && Math.abs(fx - cx) > 3) {
          ctx.fillStyle = 'rgba(110, 231, 183, 0.75)';
          const dirStep = fx < cx ? 4 : -6;
          ctx.fillRect(fx + dirStep, fy, 2, 1);
        }

        if (game.campaign && game.campaign.sonarCalibrated && (f.sp.id === 'lucio_vidralume' || f.sp.id === 'coroa_de_ambar' || f.sp.id === 'soberano_sino_afogado')) {
          ctx.save();
          ctx.strokeStyle = f.sp.id === 'coroa_de_ambar' ? 'rgba(251, 191, 36, 0.72)' : (f.sp.id === 'lucio_vidralume' ? 'rgba(167, 139, 250, 0.72)' : 'rgba(56, 189, 248, 0.78)');
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(fx, fy, rad + 3.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (f.sp.type === 'LENDÁRIO') {
          const pulseL = 0.55 + 0.35 * Math.sin(performance.now() * 0.006);
          ctx.save();
          ctx.globalAlpha = pulseL * (f.fadeAlpha ?? 1);
          ctx.fillStyle = '#020617';
          ctx.fillRect(fx - 5, fy - 3, 11, 7);
          ctx.fillStyle = isBiting ? (blink ? '#f43f5e' : '#fde047') : (isChasing ? '#fde047' : '#2dd4bf');
          ctx.fillRect(fx - 4, fy - 2, 9, 5);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(fx - 2, fy - 1, 5, 2);
          ctx.restore();
        } else {
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.arc(fx, fy, rad + 1, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(fx, fy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Fishing line & lure
      const ly = Math.round(mapY(game.lure.y));
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.fillRect(cx, 0, 1, ly);

      if (game.campaign && game.campaign.sonarCalibrated) {
        const rPhase = (performance.now() * 0.0009) % 1;
        const rRad = 6 + rPhase * 22;
        ctx.save();
        ctx.strokeStyle = `rgba(34, 211, 238, ${(0.55 * (1 - rPhase)).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, ly, rRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#22f7e0';
        ctx.fillRect(w - 6, 3, 4, 4);
        ctx.restore();
      }

      if (game.tech.level >= 2 || lr.id === 'rune') {
        ctx.fillStyle = (game.tech.level >= 4 || lr.id === 'rune') ? 'rgba(253, 224, 71, 0.36)' : 'rgba(34, 211, 238, 0.34)';
        ctx.beginPath();
        ctx.arc(cx, ly, 5 + Math.max(1, game.tech.level) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#020617';
      ctx.fillRect(cx - 3, ly - 3, 7, 7);
      ctx.fillStyle = lr.sonarColor;
      ctx.fillRect(cx - 2, ly - 2, 5, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx - 1, ly + 1, 3, 2);
    }
    function updateDepthHUD() {
      if (game.showSonar) {
        const radarR = (game.campaign && game.campaign.sonarCalibrated) ? 2.85 : 2.45;
        const lureReg = getWaterRegion(game.lure.x, game.lure.z);
        drawDepthSonar(radarR, lureReg);
      }
      updateTechHUD();
    }
    function getConfidenceMult(f) {
      if (!f) return 1.0;
      let mult = 1.0;
      if (game.perfectCast) mult *= 0.85;
      const lureY = game.lure ? game.lure.y : f.y;
      if (Math.abs(lureY - f.y) < 0.26 || (lureY <= -0.82 && f.y <= -0.82)) mult *= 0.84;
      const lv = (game.upgrades && game.upgrades.lureLv) || 0;
      mult *= Math.max(0.75, 1.0 - lv * 0.06);
      return Math.max(0.58, Math.min(1.0, mult));
    }
    function buildStalkPlan(f) {
      const beh = getSpeciesBehavior(f.sp);
      const conf = getConfidenceMult(f);
      const lureEff = getLureBehaviorEffect(game.equippedLure, f.sp);
      const rawObs = Array.isArray(beh.observeDur) ? beh.observeDur : [0.5, 1.0];
      const obsDur = Math.max(0.12, (rawObs[0] + Math.random() * Math.max(0, rawObs[1] - rawObs[0])) * conf * lureEff.obsMult);
      const nLo = Array.isArray(beh.nibbles) ? beh.nibbles[0] : (beh.nibbles || 0);
      const nHi = Array.isArray(beh.nibbles) ? beh.nibbles[1] : nLo;
      let nibbles = Math.max(0, (nLo + Math.floor(Math.random() * (Math.max(nLo, nHi) - nLo + 1))) + (lureEff.nibbleDelta || 0));
      const fLo = Array.isArray(beh.fakeBites) ? beh.fakeBites[0] : (beh.fakeBites || 0);
      const fHi = Array.isArray(beh.fakeBites) ? beh.fakeBites[1] : fLo;
      const minFake = (lureEff.kind === 'DEEP_VIBRATION' && f.sp.type === 'LENDÁRIO') ? 1 : 0;
      let fakeBites = Math.max(minFake, (fLo + Math.floor(Math.random() * (Math.max(fLo, fHi) - fLo + 1))) + (lureEff.fakeDelta || 0));
      if (conf <= 0.74 && nibbles > 1) nibbles = Math.max(1, nibbles - 1);
      const steps = ['INVESTIGATE'];
      const total = Math.max(nibbles, fakeBites);
      for (let i = 0; i < total; i++) {
        if (i < nibbles) steps.push('TOUCH', 'PAUSE');
        if (i < fakeBites) steps.push('FAKE_BITE', 'PAUSE');
      }
      steps.push('STRIKE');
      return {
        profile: beh.profile,
        beh,
        lureEff,
        silkGraceUsed: false,
        stage: 'APPROACH',
        plan: steps,
        stepIdx: 0,
        timer: 0,
        obsDur,
        conf,
        orbitAngle: Math.atan2(f.z - game.lure.z, f.x - game.lure.x),
        orbitDir: Math.random() < 0.5 ? 1 : -1,
        cueFired: false
      };
    }
    function beginFishStalk(f) {
      if (!f || game.state !== 'FISHING' || game.strikeActive) return null;
      if (game.stalkFish && game.stalkFish !== f) {
        game.stalkFish.stalk = null;
      }
      game.stalkFish = f;
      f.stalk = buildStalkPlan(f);
      f.interest = Math.max(f.interest || 0, 0.25);
      f.wasChasing = true;
      return f.stalk;
    }
    function acquireStalkFish(isLanding = false) {
      if (game.state !== 'FISHING' || game.strikeActive) return null;
      const lureReg = getWaterRegion(game.lure.x, game.lure.z);
      if (game.stalkFish && game.fishes.includes(game.stalkFish)) {
        const sf = game.stalkFish;
        const sd = Math.hypot(sf.x - game.lure.x, sf.z - game.lure.z);
        if (!sf.jumping && !(sf.fleeTimer > 0) && !(sf.disinterestTimer > 0) &&
            getWaterRegion(sf.x, sf.z) === lureReg && sd <= Math.max(getAttractRadiusForFish(sf) * 1.45, 2.8)) {
          if (!sf.stalk) sf.stalk = buildStalkPlan(sf);
          return sf;
        }
        sf.stalk = null;
        game.stalkFish = null;
      }

      const eligible = game.fishes.filter(f =>
        !f.jumping && !(f.fleeTimer > 0) && !(f.disinterestTimer > 0) &&
        getWaterRegion(f.x, f.z) === lureReg
      ).map(f => {
        const eff = getLureBehaviorEffect(game.equippedLure, f.sp);
        const maxR = Math.max(getAttractRadiusForFish(f), isLanding ? 1.85 : 0);
        return {
          f,
          d: Math.hypot(f.x - game.lure.x, f.z - game.lure.z),
          eff,
          maxR
        };
      }).filter(item => item.d <= item.maxR);

      if (!eligible.length) return null;

      eligible.sort((a, b) => {
        const aTier = a.f.sp.type === 'LENDÁRIO' ? 0 : (a.eff.matched ? (a.f.sp.type === 'ÚNICO' ? 0.5 : 1.5) : (a.f.sp.type === 'ÚNICO' ? 1 : 2));
        const bTier = b.f.sp.type === 'LENDÁRIO' ? 0 : (b.eff.matched ? (b.f.sp.type === 'ÚNICO' ? 0.5 : 1.5) : (b.f.sp.type === 'ÚNICO' ? 1 : 2));
        if (aTier !== bTier) return aTier - bTier;
        return (a.d - (a.eff.priorityBoost || 0)) - (b.d - (b.eff.priorityBoost || 0));
      });

      const primary = eligible[0].f;
      let chosen = primary;
      const forceRareFocus = (game.campBuff === 'ether_broth' && (primary.sp.type === 'LENDÁRIO' || primary.sp.type === 'ÚNICO')) || Boolean(eligible[0].eff.matched);
      const alts = eligible.filter(item => item.f !== primary && item.d <= 1.85).sort((a, b) => a.d - b.d);
      if (!forceRareFocus && alts.length > 0 && Math.random() >= 0.80) {
        chosen = alts[0].f;
      }

      beginFishStalk(chosen);
      return chosen;
    }
    function acquireFishFocus(isLanding = false) {
      return acquireStalkFish(isLanding);
    }
    function beginEffectiveAttack(f) {
      if (!f || game.state !== 'FISHING') return false;
      if (f.stalk) f.stalk.stage = 'STRIKE';
      game.stalkFish = null;
      game.targetFish = f;
      game.targetSeqIdx = 0;
      game.strikeActive = true;
      game.strikeAlertTimer = 0.90;
      game.reeling = false;
      game.tech.stepBuf = [];
      game.tech.hadMistake = false;
      game.tech.mistakeCount = 0;
      game.tech.maxMistakes = (f.sp.type === 'COMUM' || f.sp.type === 'RARO') ? 1 : 0;
      game.tech.perfectSeqBonus = false;
      f.perfectSeq = false;
      f.techOk = true;
      f.interest = 1.0;
      f.wasChasing = true;
      f.dir = game.lure.x >= f.x ? 1 : -1;
      game.tech.sincState = 'active';
      game.tech.sincStateTimer = 0;
      game.tech.sincKeyLabel = '';
      const stepT = getTechStepTimeout();
      game.tech.stepTimerMax = stepT;
      game.tech.stepTimer = stepT;
      game.lure.bobberDip = -0.18;
      game.lure.bobberRecoil = 0.24;
      game.lure.bobberWobble = 0.45;
      game.lure.linePulse = 1.0;
      game.lure.splash = 0.95;
      game.strikeTimer = 0.28;
      game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 1.0, tint: [1.0, 0.88, 0.35] });
      spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 12, [0.95, 0.98, 1.0], 2.5);
      if (Audio.playStrikeAlert) {
        Audio.playStrikeAlert(f.sp.tier === 'HARD' || f.sp.type === 'ÚNICO' || f.sp.type === 'LENDÁRIO');
      }
      updateTechHUD();
      return true;
    }
    function getActiveTechQueue() {
      const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
      if (tf && Array.isArray(tf.sp.techOrder)) {
        return tf.sp.techOrder.slice(game.targetSeqIdx);
      }
      if (!Array.isArray(game.tech.unfocusedQueue) || !game.tech.unfocusedQueue.length) {
        game.tech.unfocusedQueue = ['TWITCHING', 'PULO_DUPLO', 'QUEDA_FUNDO', 'ONDA_TRIPLA'];
      }
      return game.tech.unfocusedQueue;
    }
    function renderTechKeysHtml(pillCfg, isCurrentTech, buf, holdingDir) {
      const arr = Array.isArray(buf) ? buf : [];
      let matchedLen = 0;
      let nextExpectedIdx = -1;
      if (isCurrentTech) {
        if (pillCfg.mode === 'ALT') {
          const last = arr.length ? arr[arr.length - 1] : null;
          return `<span class="tech-keys">${pillCfg.keys.map((k, ki) => {
            const dirForK = k === 'A' ? 'LEFT' : 'RIGHT';
            const isHit = (last === 'LEFT' && k === 'A') || (last === 'RIGHT' && k === 'D');
            const isExpectedNext = !last ? ki === 0 : ((last === 'LEFT' && k === 'D') || (last === 'RIGHT' && k === 'A'));
            const isHolding = holdingDir && dirForK === holdingDir && (isExpectedNext || !last);
            const cls = isHit ? 'tech-key-hit' : (isHolding ? 'tech-key-holding' : (isExpectedNext ? 'tech-key-next' : ''));
            const sep = ki > 0 ? '<span class="tech-key-arr">→</span>' : '';
            return `${sep}<kbd class="tech-key${cls ? ' ' + cls : ''}">${k}</kbd>`;
          }).join('')}</span>`;
        }
        matchedLen = Math.min(pillCfg.keys.length, arr.length);
        nextExpectedIdx = matchedLen < pillCfg.keys.length ? matchedLen : -1;
      }
      return `<span class="tech-keys">${pillCfg.keys.map((k, ki) => {
        const sep = ki > 0 ? '<span class="tech-key-arr">→</span>' : '';
        let cls = '';
        if (isCurrentTech) {
          const expectedDir = pillCfg.reqDirs && pillCfg.reqDirs[ki];
          if (ki < matchedLen) cls = 'tech-key-hit';
          else if (ki === nextExpectedIdx && holdingDir && holdingDir === expectedDir) cls = 'tech-key-holding';
          else if (ki === nextExpectedIdx) cls = 'tech-key-next';
        }
        return `${sep}<kbd class="tech-key${cls ? ' ' + cls : ''}">${k}</kbd>`;
      }).join('')}</span>`;
    }
    function updateSincBarHUD() {
      const wrap = document.getElementById('sincBarWrap');
      const fill = document.getElementById('sincBarFill');
      const timerFill = document.getElementById('sincTimerFill');
      const titleEl = document.getElementById('sincBarTitle');
      const pipsEl = document.getElementById('sincSeqPips');
      const keyEl = document.getElementById('sincBarKey');
      const stEl = document.getElementById('sincBarState');
      if (!wrap || !fill || !keyEl || !stEl) return;

      const show = game.rodEquipped && game.state === 'FISHING' && game.strikeActive && !isModalOpen() && !game.titleScreen;
      wrap.classList.toggle('hidden', !show);
      if (!show) return;

      const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
      if (pipsEl) {
        if (tf && Array.isArray(tf.sp.techOrder)) {
          pipsEl.innerHTML = tf.sp.techOrder.map((_, idx) => {
            if (idx < game.targetSeqIdx) return '<span class="sinc-pip sinc-pip-done">◆</span>';
            if (idx === game.targetSeqIdx) return '<span class="sinc-pip sinc-pip-curr">◆</span>';
            return '<span class="sinc-pip">◇</span>';
          }).join('');
        } else {
          const lv = Math.min(4, Math.max(0, game.tech.level || 0));
          pipsEl.innerHTML = [0, 1, 2, 3].map(idx => {
            if (idx < lv) return '<span class="sinc-pip sinc-pip-done">◆</span>';
            if (idx === lv) return '<span class="sinc-pip sinc-pip-curr">◆</span>';
            return '<span class="sinc-pip">◇</span>';
          }).join('');
        }
      }

      const queue = getActiveTechQueue();
      const activeStyle = queue[0] || null;

      if (game.tech.sincState === 'done' && game.tech.sincStateTimer > 0) {
        const donePill = TECH_PILLS.find(p => p.key === game.tech.lastDoneStyle) || TECH_PILLS[0];
        wrap.className = game.tech.lastSynergyCrit ? 'sinc-bar-wrap sinc-bar-done sinc-bar-synergy' : 'sinc-bar-wrap sinc-bar-done';
        fill.style.width = '100%';
        if (timerFill) timerFill.style.width = '0%';
        if (titleEl) titleEl.innerText = donePill.name.toUpperCase();
        keyEl.innerHTML = `<span class="tech-keys">${donePill.keys.map((k, ki) => `${ki > 0 ? '<span class="tech-key-arr">→</span>' : ''}<kbd class="tech-key tech-key-hit">${k}</kbd>`).join('')}</span>`;
        stEl.innerText = 'OK!';
        return;
      }

      if (!activeStyle) {
        wrap.className = 'sinc-bar-wrap sinc-bar-done sinc-bar-synergy';
        fill.style.width = '100%';
        if (timerFill) timerFill.style.width = '0%';
        if (titleEl) titleEl.innerText = 'COMBO';
        keyEl.innerText = 'PRONTO!';
        stEl.innerText = game.tech.perfectSeqBonus ? '★OK' : 'OK';
        return;
      }

      const currPill = TECH_PILLS.find(p => p.key === activeStyle) || TECH_PILLS[0];
      const totalSteps = currPill.keys.length;
      const doneSteps = Math.min(totalSteps, (game.tech.stepBuf || []).length);
      const pct = Math.round((doneSteps / totalSteps) * 100);
      const isWarn = game.tech.sincState === 'warn' && game.tech.sincStateTimer > 0;
      const isSynergy = hasLureTechSynergy(activeStyle);
      wrap.className = (isWarn ? 'sinc-bar-wrap sinc-bar-warn' : (doneSteps > 0 ? 'sinc-bar-wrap sinc-bar-active' : 'sinc-bar-wrap'))
        + (isSynergy ? ' sinc-bar-synergy' : '');
      fill.style.width = `${isWarn ? 100 : pct}%`;
      if (timerFill) {
        const tPct = (!isWarn && game.tech.stepTimer > 0 && game.tech.stepTimerMax > 0)
          ? Math.max(0, Math.min(100, Math.round((game.tech.stepTimer / game.tech.stepTimerMax) * 100)))
          : 0;
        timerFill.style.width = `${tPct}%`;
      }
      if (titleEl) titleEl.innerText = currPill.name.toUpperCase();
      keyEl.innerHTML = renderTechKeysHtml(currPill, true, game.tech.stepBuf, null);
      stEl.innerText = isWarn ? '!' : `${doneSteps}/${totalSteps}`;
    }
    function updateTechHUD() {
      // Center Horizontal Combo Box: exact keys needed right now
      updateSincBarHUD();
    }
    function scareFish(f) {
      if (!f) return;
      f.stalk = null;
      if (game.stalkFish === f) game.stalkFish = null;
      if (game.targetFish === f) {
        game.targetFish = null;
        game.targetSeqIdx = 0;
        game.strikeActive = false;
        game.strikeAlertTimer = 0;
        game.tech.stepBuf = [];
        game.tech.stepTimer = 0;
        game.tech.hadMistake = false;
        game.tech.mistakeCount = 0;
        game.tech.perfectSeqBonus = false;
        game.tech.sincState = 'idle';
        game.tech.sincStateTimer = 0;
      }
      const dx = f.x - game.lure.x, dz = f.z - game.lure.z;
      const len = Math.hypot(dx, dz) || 1;
      f.fleeDx = Math.abs(dx / len) > 0.2 ? dx / len : -1;
      f.fleeDz = dz / len;
      f.dir = f.fleeDx >= 0 ? 1 : -1;
      f.fleeTimer = 2.8;
      f.escapeWakeTimer = 0.9;
      f.techOk = false;
      f.interest = 0;
      f.wasChasing = false;
      f.disinterestTimer = 0;
      f.fakesLeft = undefined;
      if (f.isLegendary) {
        f.stayTimer = Math.min(f.stayTimer || 2.0, 1.8);
        game.legendary.cooldown = 18 + Math.random() * 14;
      }
      game.extraRings.push({ x: f.x, z: f.z, life: 0.9, tint: [1.0, 0.55, 0.35] });
      spawnSplashBurst(f.x, 0.05, f.z, 8, [0.95, 0.98, 1.0], 2.4);
      updateTechHUD();
    }
    function triggerFishEscape(f, reason = 'EARLY') {
      if (!f) return;
      if (Audio.playFishEscape) Audio.playFishEscape();
      else Audio.playErrorBeep();
      game.lure.bobberRecoil = 0.28;
      game.lure.bobberWobble = 0.55;
      game.lure.bobberDip = 0.08;
      game.lure.linePulse = 0.7;
      game.strikeTimer = 0.24;
      game.player.missReactTimer = 0.85;
      flashVignette('#f43f5e', 0.22);
      scareFish(f);
    }
    function triggerFishBackoff(f) {
      if (!f) return;
      const dx = f.x - game.lure.x, dz = f.z - game.lure.z;
      const len = Math.hypot(dx, dz) || 1;
      const pushX = Math.abs(dx / len) > 0.15 ? dx / len : -1;
      const pushZ = dz / len;
      const cl = clampToRiver(f.x + pushX * 0.65, f.z + pushZ * 0.65);
      f.x = cl.x;
      f.z = cl.z;
      f.dir = pushX >= 0 ? 1 : -1;
      const beh = getSpeciesBehavior(f.sp);
      if (!f.stalk) f.stalk = buildStalkPlan(f);
      f.stalk.stage = 'APPROACH';
      f.stalk.stepIdx = 0;
      f.stalk.timer = beh.backoffSec || 0.85;
      f.stalk.cueFired = false;
      f.interest = Math.max(0.15, (f.interest || 0.3) * 0.55);
      game.lure.bobberWobble = 0.35;
      game.lure.bobberRecoil = 0.14;
      game.extraRings.push({ x: f.x, z: f.z, life: 0.65, tint: [0.65, 0.92, 1.0] });
      if (Audio.playFakeBiteTug) Audio.playFakeBiteTug(0.45);
    }
    function getSpeciesTimeWeatherMult(sp) {
      const eco = getSpeciesEcology(sp);
      const pm = (eco.phase && eco.phase[getTimePhase()]) || 1.0;
      const wm = (eco.weather && eco.weather[game.weather.type]) || 1.0;
      return pm * wm;
    }
    function getBiomeSpeciesWeight(sp) {
      const baseW = sp.spawnWeight || 1;
      const timeWeatherMult = getSpeciesTimeWeatherMult(sp);
      let storyMult = 1.0;
      if (game.order && !game.order.done) {
        if (game.order.id === 'c7_sonar') {
          if (sp.id === 'riscafio' && !game.campaign.c7Riscafio) storyMult = 1.85;
          else if (sp.id === 'cascudo_campanario' && !game.campaign.c7Cascudo) storyMult = 1.85;
        } else if (game.order.id === 'c8_vidralume' && sp.id === 'lucio_vidralume') {
          storyMult = 2.4;
        } else if (game.order.id === 'c9_ambar' && game.campaign.amberClueFound && !game.campaign.c9AmberCaught && sp.id === 'coroa_de_ambar') {
          storyMult = 2.5;
        }
      }
      if (isCelestialGrotto()) {
        const grottoFocus = {
          rebitado_usina: 3.8, lascazul: 3.8,
          carapaca_valvula: 3.2, prisma_caverna: 3.1,
          automato_escamado: 2.8, leviata_fenda: 2.6,
          abyss_lantern: 0.9, rune_eel: 0.9, bronze_nautilus: 0.85,
          raia_veu_cinzento: 0.8, lucio_vidralume: 0.75
        };
        return baseW * (grottoFocus[sp.id] || 0.35) * timeWeatherMult * storyMult;
      }
      if (!isSanctuary()) return baseW * timeWeatherMult * storyMult;
      const sanctuaryFocus = {
        soberano_sino_afogado: 2.35, coroa_de_ambar: 2.15, raia_veu_cinzento: 2.0,
        lucio_vidralume: 1.75, cascudo_campanario: 1.6, ether_manta: 1.5,
        bronze_nautilus: 1.45, abyss_lantern: 1.4, riscafio: 1.25
      };
      return baseW * (sanctuaryFocus[sp.id] || 0.72) * timeWeatherMult * storyMult;
    }
    function getBiomeSpeciesPool(isLeg = false) {
      const nightNow = getTimePhase() === 'NIGHT';
      return SPECIES.filter(s => {
        if (isLeg) {
          if (s.type !== 'LENDÁRIO') return false;
          if (isCelestialGrotto()) return s.id === 'leviata_fenda';
          if (isSanctuary()) return s.id === 'soberano_sino_afogado';
          return (!s.golemOnly || game.golemEvent.phase === 'AWAKENED');
        }
        if (s.type === 'LENDÁRIO') return false;
        if (s.biomeOnly && s.biomeOnly !== game.biome) return false;
        if (!(s.time === 'BOTH' || (nightNow ? s.time === 'NIGHT' : s.time === 'DAY'))) return false;
        if ((isSanctuary() || isCelestialGrotto()) && (s.id === 'lambari' || s.id === 'sand_trout')) return false;
        return true;
      });
    }
    function pickSpawnPoint(visibleBias = false, sp = null, forceHabId = null, forceRect = null) {
      const biomeKey = isCelestialGrotto() ? 'celestial_grotto' : (isSanctuary() ? 'sanctuary' : 'canyon');
      const habMap = MICRO_HABITATS[biomeKey] || MICRO_HABITATS.canyon;
      const prefHab = forceHabId || (sp ? getSpeciesEcology(sp).hab : 'OPEN');
      const usePref = forceHabId ? true : (Math.random() < (prefHab === 'ABYSS' ? 0.82 : HABITAT_SPAWN_BIAS));
      const chosenHabId = (usePref && habMap[prefHab]) ? prefHab : 'OPEN';
      const nz = isCelestialGrotto() ? BIOMES.celestial_grotto.normalZone : (isSanctuary() ? BIOMES.sunken_bell.normalZone : NORMAL_ZONE);
      const chosenRect = forceRect || ((usePref && habMap[chosenHabId] && habMap[chosenHabId].rect)
        ? habMap[chosenHabId].rect
        : nz);

      let minX = chosenRect.minX, maxX = chosenRect.maxX;
      let minZ = chosenRect.minZ, maxZ = chosenRect.maxZ;
      if (visibleBias && !forceRect && chosenHabId === 'OPEN') {
        if (isSanctuary() || isCelestialGrotto()) {
          minX = Math.max(nz.minX, game.boat.x - 9.5);
          maxX = Math.min(nz.maxX, game.boat.x + 9.5);
          minZ = Math.max(nz.minZ, game.boat.z - 9.5);
          maxZ = Math.min(nz.maxZ, game.boat.z + 9.5);
        } else if (!isSailingBoat()) {
          minX = Math.max(chosenRect.minX, -11.5);
          maxX = Math.min(chosenRect.maxX, -1.0);
          minZ = Math.max(chosenRect.minZ, -6.5);
          maxZ = Math.min(chosenRect.maxZ, 6.5);
        }
      }

      const cObs = Data.CANYON_LAKE_OBSTACLES || [];
      const isCanyonObsBlocked = (px, pz) => {
        for (let oi = 0; oi < cObs.length; oi++) {
          const o = cObs[oi];
          if (o.r !== undefined && Math.hypot(px - o.x, pz - o.z) < o.r + 0.9) return true;
          if (o.hx !== undefined && Math.abs(px - o.x) < o.hx + 0.9 && Math.abs(pz - o.z) < o.hz + 0.9) return true;
        }
        return false;
      };

      let bestX = (minX + maxX) * 0.5;
      let bestZ = (minZ + maxZ) * 0.5;
      let bestMinD = -1;
      const isLeg = Boolean(sp && sp.type === 'LENDÁRIO');
      for (let attempt = 0; attempt < 24; attempt++) {
        const cx = minX + Math.random() * Math.max(0.5, maxX - minX);
        const cz = minZ + Math.random() * Math.max(0.5, maxZ - minZ);
        if (isSanctuary() && isSanctuarySpotBlocked(cx, cz, 0.7)) continue;
        if (!isSanctuary() && !isCelestialGrotto()) {
          if (!isLeg && isCanyonGolemBlocked(cx, cz, 0.15)) continue;
          if (isCanyonObsBlocked(cx, cz)) continue;
        }
        let minD = 99;
        for (let fi = 0; fi < game.fishes.length; fi++) {
          const d = Math.hypot(cx - game.fishes[fi].x, cz - game.fishes[fi].z);
          if (d < minD) minD = d;
        }
        if (minD > bestMinD) { bestMinD = minD; bestX = cx; bestZ = cz; }
        if (minD >= 3.2) break;
      }
      return { x: bestX, z: bestZ, habId: chosenHabId, roamZone: { ...chosenRect } };
    }
    function pickWeightedSpecies(pool) {
      if (!pool || !pool.length) return SPECIES[0];
      let total = 0;
      for (let i = 0; i < pool.length; i++) total += getBiomeSpeciesWeight(pool[i]);
      let r = Math.random() * total;
      for (let i = 0; i < pool.length; i++) {
        r -= getBiomeSpeciesWeight(pool[i]);
        if (r <= 0) return pool[i];
      }
      return pool[pool.length - 1];
    }
    function getNormalFishCap() {
      if (isCelestialGrotto()) return Math.min(MAX_ACTIVE_FISH, 15);
      if (isSanctuary()) return Math.min(MAX_ACTIVE_FISH, 15);
      return Math.min(MAX_ACTIVE_FISH, NORMAL_FISH_CAP);
    }
    function clampFishSpawnY(spY, x, z) {
      const W = window.WildApp && window.WildApp.World;
      let bedY = -2.0;
      if (W) {
        if (isCelestialGrotto() && typeof W.sampleGrottoLakebedY === 'function') bedY = W.sampleGrottoLakebedY(x, z);
        else if (isSanctuary() && typeof W.sampleSanctuaryLakebedY === 'function') bedY = W.sampleSanctuaryLakebedY(x, z);
        else if (typeof W.sampleCanyonLakebedY === 'function') bedY = W.sampleCanyonLakebedY(x, z);
      }
      return Math.max(bedY + 0.34, Math.min(-0.20, spY));
    }
    function spawnFishes(keepLegendary = false) {
      const kept = keepLegendary ? game.fishes.filter(f => f.isLegendary) : [];
      game.fishes = kept;
      const pool = getBiomeSpeciesPool(false);
      const cap = getNormalFishCap();
      const isCanyonNow = !isSanctuary() && !isCelestialGrotto();
      const subzones = Data.CANYON_SPAWN_SUBZONES;

      if (isCanyonNow && Array.isArray(subzones) && subzones.length > 0) {
        // Guarantee 5 fish near the pier for foot fishing, and spread remaining ~19 across all 6 lagoon zones
        const plan = [];
        const pierSub = subzones[0];
        for (let i = 0; i < 5; i++) plan.push(pierSub);
        const others = subzones.slice(1);
        for (let round = 0; plan.length < cap && round < 8; round++) {
          for (let oi = 0; oi < others.length && plan.length < cap; oi++) {
            plan.push(others[oi]);
          }
        }
        for (let pi = 0; pi < plan.length && game.fishes.length < MAX_ACTIVE_FISH; pi++) {
          const sz = plan[pi];
          const subPool = pool.filter(s => getSpeciesEcology(s).hab === sz.hab);
          const sp = pickWeightedSpecies(subPool.length ? subPool : pool);
          const pt = pickSpawnPoint(false, sp, sz.hab, sz.rect);
          game.fishes.push({
            sp, x: pt.x, y: clampFishSpawnY(sp.y, pt.x, pt.z), z: pt.z,
            dir: Math.random() < 0.5 ? 1 : -1,
            isLegendary: false,
            techOk: false,
            interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
            habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
          });
        }
        return;
      }

      const seedHabs = ['SHALLOWS', 'ROCKY', 'OPEN', 'ABYSS'];
      for (let hi = 0; hi < seedHabs.length; hi++) {
        if (game.fishes.filter(f => !f.isLegendary).length >= cap || game.fishes.length >= MAX_ACTIVE_FISH) break;
        const hId = seedHabs[hi];
        const subPool = pool.filter(s => getSpeciesEcology(s).hab === hId);
        const sp = pickWeightedSpecies(subPool.length ? subPool : pool);
        const pt = pickSpawnPoint(false, sp, hId);
        game.fishes.push({
          sp, x: pt.x, y: clampFishSpawnY(sp.y, pt.x, pt.z), z: pt.z,
          dir: Math.random() < 0.5 ? 1 : -1,
          isLegendary: false,
          techOk: false,
          interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
          habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
        });
      }
      while (game.fishes.filter(f => !f.isLegendary).length < cap && game.fishes.length < MAX_ACTIVE_FISH) {
        const sp = pickWeightedSpecies(pool);
        const pt = pickSpawnPoint(false, sp);
        game.fishes.push({
          sp, x: pt.x, y: clampFishSpawnY(sp.y, pt.x, pt.z), z: pt.z,
          dir: Math.random() < 0.5 ? 1 : -1,
          isLegendary: false,
          techOk: false,
          interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
          habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
        });
      }
    }
    function replenishOneFish(visibleBias = true) {
      const normalCount = game.fishes.filter(f => !f.isLegendary).length;
      const cap = getNormalFishCap();
      if (normalCount >= cap || game.fishes.length >= MAX_ACTIVE_FISH) return false;
      const pool = getBiomeSpeciesPool(false);
      const sp = pickWeightedSpecies(pool);
      const isCanyonNow = !isSanctuary() && !isCelestialGrotto();
      const subzones = Data.CANYON_SPAWN_SUBZONES;
      let pt;
      if (isCanyonNow && Array.isArray(subzones) && subzones.length > 0 && (isSailingBoat() || !visibleBias)) {
        const sz = subzones[Math.floor(Math.random() * subzones.length)];
        pt = pickSpawnPoint(false, sp, sz.hab, sz.rect);
      } else {
        pt = pickSpawnPoint(visibleBias, sp);
      }
      game.fishes.push({
        sp, x: pt.x, y: clampFishSpawnY(sp.y, pt.x, pt.z), z: pt.z,
        dir: Math.random() < 0.5 ? 1 : -1,
        isLegendary: false,
        techOk: false,
        interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
        habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
      });
      return true;
    }
    function enterShowcase(sp, catchData, rec = null, xpGain = 0) {
      if (!sp || !catchData) return;
      const poseTier = catchData.poseTier || getShowcasePoseTier(sp, catchData.cm);
      const camNow = getCam();
      const wasFpMode = Boolean(camNow.fpMode);
      if (!game.savedCam) {
        saveCamSnapshot();
      }
      if (wasFpMode) {
        setCam({ fpMode: false, camYaw: 0.42, camPitch: 0.24, camDist: 6.2, camTarget: [game.player.x, game.player.y + 0.9, game.player.z] });
        const btnCam = document.getElementById('btnCamPreset');
        if (btnCam) btnCam.innerText = '🎥 Câmera';
      }
      const baseYaw = wasFpMode ? 0.42 : (Math.abs(camNow.camYaw) > 1.35 ? 0.44 : camNow.camYaw);
      const recSafe = rec || {
        isNew: false,
        isRecord: false,
        prevMaxCm: 0,
        maxCm: catchData.cm,
        recordDeltaCm: 0
      };
      hideBanner();
      clearTechFloatTexts();
      game.state = 'SHOWCASE';
      game.reeling = false;
      game.rodTilt = 0;
      game.padY = 0;
      game.camRestoreTimer = 0;
      game.showcase = {
        active: true,
        sp,
        catchData,
        rec: recSafe,
        xpGain: xpGain || 0,
        poseTier,
        timer: 0,
        elapsed: 0,
        camYaw: baseYaw,
        inspectYaw: 0,
        inspectPitch: 0,
        thrashCooldown: 0.75,
        wasFpMode
      };
      Audio.playVictoryFanfare();
      if (Audio.playFishSignature) {
        setTimeout(() => {
          if (game.state === 'SHOWCASE' && Audio.playFishSignature) Audio.playFishSignature(sp.id, 'showcase');
        }, 210);
      }
      if (recSafe.isRecord && Audio.playRecordChime) {
        setTimeout(() => {
          if (game.state === 'SHOWCASE' && Audio.playRecordChime) Audio.playRecordChime();
        }, 480);
      }
      updateHUD();
    }
    function exitShowcase() {
      if (game.state !== 'SHOWCASE') return false;
      const restoreFp = Boolean(game.showcase && game.showcase.wasFpMode);
      if (game.showcase) game.showcase.active = false;
      game.state = 'IDLE';
      game.reeling = false;
      game.camRestoreTimer = restoreFp ? 0 : 1.2;
      if (restoreFp) {
        setCam({ fpMode: true, camPreset: 3 });
        const btnCam = document.getElementById('btnCamPreset');
        if (btnCam) btnCam.innerText = '👁️ 1ª Pessoa';
      }
      Audio.playUiBlip(620);
      updateHUD();
      return true;
    }
    function checkPrematureStalkSpook(radius = 1.4) {
      if (game.strikeActive || game.state !== 'FISHING') return false;
      const sf = game.stalkFish;
      if (!sf || !game.fishes.includes(sf)) return false;
      const st = sf.stalk;
      const d = Math.hypot(sf.x - game.lure.x, sf.z - game.lure.z);
      if ((st && st.stage && st.stage !== 'APPROACH') || d < radius) {
        const beh = (st && st.beh) || getSpeciesBehavior(sf.sp);
        if (beh.spookOnEarly === 'FLEE') {
          if (st && st.lureEff && st.lureEff.calmSpook && !st.silkGraceUsed) {
            st.silkGraceUsed = true;
            triggerFishBackoff(sf);
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.72, tint: [0.92, 0.88, 1.0] });
          } else {
            triggerFishEscape(sf, 'EARLY');
          }
        } else {
          triggerFishBackoff(sf);
        }
        return true;
      }
      return false;
    }
    function hookAndStartFight(f) {
      if (!f) return false;
      game.fight.fish = f;
      const hadPerfectSeq = Boolean(f && f.perfectSeq);
      saveCamSnapshot();
      game.camRestoreTimer = 0;
      hideBanner();
      clearTechFloatTexts();
      game.state = 'FIGHTING';
      const anc = getLureAnchor(game.lure.x, game.lure.z);
      const lureOriginX = anc.x, lureOriginZ = anc.z;
      const dx = game.lure.x - lureOriginX, dz = game.lure.z - lureOriginZ;
      const wDist = Math.hypot(dx, dz) || 1;
      const catchRoll = rollFishCatch(f.sp, game.perfectCast, game.inHotspot);
      game.fight.catchRoll = catchRoll;
      game.fight.dirX = dx / wDist; game.fight.dirZ = dz / wDist; game.fight.sideOffset = 0;
      game.fight.sideVel = 0; game.fight.burstTimer = 0.50; game.fight.diveDepth = 0;
      game.fight.dist = Math.max(3.6, wDist * 1.25 * (hadPerfectSeq ? 0.85 : 1.0));
      game.fight.startDist = game.fight.dist;
      game.fight.startWDist = wDist;
      game.fight.totalRounds = computeBattleRounds(f.sp, wDist, catchRoll);
      game.fight.round = 1;
      game.fight.swapsInRound = 0;
      game.fight.reqSwapsInRound = 1 + Math.min(3, Math.floor(getRarityIndex(f.sp) * 0.8 + getFishSizeFactor(f.sp, catchRoll) * 0.6));
      game.fight.roundTargetDist = getRoundTargetDist();
      game.fight.tension = hadPerfectSeq ? 12 : 20;
      game.fight.fishDir = Math.random() < 0.5 ? -1 : 1;
      game.fight.dirTimer = getDirChangeInterval(f.sp, catchRoll, 1);
      game.fight.hookSlowTimer = 1.15;
      game.fight.graceTimer = Math.max(0.45, getReactionWindow(f.sp, catchRoll) + 0.20);
      game.fight.wakeTimer = 0;
      game.fight.isJumping = false;
      game.fight.airT = 0;
      game.fight.jumpTimer = 2.2 + Math.random() * 2.2;
      game.fight.lastOkTilt = false;
      game.fight.jumpCritUsed = false;
      game.fight.calmBonus = 0;
      game.fight.jumpsLeft = 0;
      game.fight.chainJumpTimer = 0;
      game.fight.heavyDive = false;
      game.fight.diveTimer = 0;
      game.fight.diveCooldown = 4.2 + Math.random() * 1.8;
      game.fight.specialCooldown = 3.6 + Math.random() * 1.8;
      game.fight.runicShock = false;
      game.fight.shockTimer = 0;
      game.fight.armorBrace = false;
      game.fight.braceTimer = 0;
      game.fight.braceDir = 1;
      game.fight.artifactCharging = false;
      game.fight.artifactCharge = 0;
      game.fight.artifactLastKey = null;
      game.fight.artifactSlotCds = [0, 0, 0];
      game.fight.activeArtifactSlot = -1;
      game.fight.activeArtifactId = null;
      game.fight.stunTimer = 0;
      game.fight.shockLineTimer = 0;
      game.strikeTimer = 0.45; game.shakeTimer = 0.28; game.shakePower = 0.16;
      game.player.jumpCritPoseTimer = 0; game.player.techPoseTimer = 0; game.player.techPose = null; game.player.missReactTimer = 0;
      game.hitstopTimer = 0.06;
      game.hookStar = { x: game.lure.x, y: 0.45, z: game.lure.z, timer: 0.55 };
      game.hookWave = 1.0;
      flashVignette('#facc15', 0.32);
      if (f.sp.tier === 'HARD') triggerImpactFlash('cyan', 0.34);
      spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 18, [1.0, 0.9, 0.42], 3.3);
      Audio.playHookSound();
      Audio.setBattleMusic(true, f.sp.tier === 'HARD', f.sp.type === 'LENDÁRIO');
      resetTechState();
      updateHUD();
      return true;
    }
    function tryJumpCrit() {
      if (game.state !== 'FIGHTING' || !game.fight.isJumping || game.fight.jumpCritUsed) return false;
      if (game.fight.airT < 0.08 || game.fight.airT > 0.85) return false;
      game.fight.jumpCritUsed = true;
      game.fight.diveDepth = 0;
      game.fight.dist = Math.max(0.5, game.fight.dist - 2.8);
      game.fight.tension = Math.max(5, game.fight.tension - 14);
      game.fight.fishDir = 0;
      game.fight.dirTimer = 2.4;
      game.strikeTimer = 0.35; game.shakeTimer = 0.22; game.shakePower = 0.14;
      game.player.jumpCritPoseTimer = 0.42;
      game.hitstopTimer = 0.065;
      game.hookStar = { x: game.lure.x, y: Math.max(0.45, game.lure.y), z: game.lure.z, timer: 0.5 };
      flashVignette('#facc15', 0.35);
      triggerImpactFlash('gold', 0.38);
      spawnSplashBurst(game.lure.x, Math.max(0.15, game.lure.y), game.lure.z, 14, [1.0, 0.92, 0.35], 3.0);
      Audio.playCritStrike();
      if (game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= getRoundTargetDist()) {
        advanceBattleRound(game.fight.fish, false);
      }
      return true;
    }
    function advanceStepBuffer(buf, dir, reqStyle) {
      const arr = Array.isArray(buf) ? [...buf] : [];
      if (reqStyle === 'TWITCHING') {
        if (arr.length === 0) {
          if (dir === 'LEFT' || dir === 'RIGHT') return { ok: true, done: false, nextBuf: [dir] };
          return { ok: false, done: false, nextBuf: [], expectedKey: 'A ou D' };
        }
        if (arr[0] === 'LEFT' && dir === 'RIGHT') return { ok: true, done: true, nextBuf: [] };
        if (arr[0] === 'RIGHT' && dir === 'LEFT') return { ok: true, done: true, nextBuf: [] };
        return { ok: false, done: false, nextBuf: [], expectedKey: arr[0] === 'LEFT' ? 'D' : 'A' };
      }
      const cfg = TECH_PILLS.find(p => p.key === reqStyle);
      const reqDirs = (cfg && cfg.reqDirs) || ['UP', 'UP'];
      const expectedDir = reqDirs[arr.length];
      if (dir === expectedDir) {
        arr.push(dir);
        if (arr.length >= reqDirs.length) return { ok: true, done: true, nextBuf: [] };
        return { ok: true, done: false, nextBuf: arr };
      }
      return { ok: false, done: false, nextBuf: [], expectedKey: DIR_TO_KEY[expectedDir] || '?' };
    }
    function matchGenericSeq(seq) {
      if (!Array.isArray(seq) || seq.length < 2) return null;
      if (seq.length >= 3) {
        const a = seq[seq.length - 3], b = seq[seq.length - 2], c = seq[seq.length - 1];
        if (a === 'LEFT' && b === 'DOWN' && c === 'RIGHT') return 'ONDA_TRIPLA';
      }
      const p = seq[seq.length - 2], d = seq[seq.length - 1];
      if ((p === 'LEFT' && d === 'RIGHT') || (p === 'RIGHT' && d === 'LEFT')) return 'TWITCHING';
      if (p === 'UP' && d === 'UP') return 'PULO_DUPLO';
      if (p === 'DOWN' && d === 'DOWN') return 'QUEDA_FUNDO';
      return null;
    }
    function spawnTechFloatText(styleKey, wx, wy, wz, isCrit = false) {
      const layer = document.getElementById('techFloatLayer');
      if (!layer) return;
      game.techFloatingTexts.forEach(prev => {
        prev.offsetY = (prev.offsetY || 0) - 26;
        prev.timer = Math.min(prev.timer, 0.55);
      });
      while (game.techFloatingTexts.length >= 2) {
        const oldest = game.techFloatingTexts.shift();
        if (oldest && oldest.el && oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el);
      }
      const meta = TECH_SPECIAL_META[styleKey] || { title: 'TÉCNICA', color: '#67e8f9' };
      const el = document.createElement('div');
      if (isCrit) {
        el.className = 'tech-float-label tech-float-crit';
        el.innerText = `⚡ ${meta.title} • CRÍTICO!`;
        el.style.color = '#fde047';
      } else {
        el.className = 'tech-float-label';
        el.innerText = meta.title;
        el.style.color = meta.color;
      }
      layer.appendChild(el);
      game.techFloatingTexts.push({
        el,
        wx, wy, wz,
        offsetY: 0,
        timer: 1.15,
        maxTimer: 1.15
      });
    }
    function clearTechFloatTexts() {
      while (game.techFloatingTexts.length > 0) {
        const oldest = game.techFloatingTexts.shift();
        if (oldest && oldest.el && oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el);
      }
      const layer = document.getElementById('techFloatLayer');
      if (layer) layer.innerHTML = '';
    }
    function spawnBattleFloatText() {
      // Suppressed: battle remains visual-only in 3D without floating text messages
    }
    function updateTechFloatTexts(dt, vpMat) {
      if (game.state === 'FIGHTING') {
        if (game.techFloatingTexts.length > 0) clearTechFloatTexts();
        return;
      }
      const layer = document.getElementById('techFloatLayer');
      if (!layer) return;
      const rect = layer.getBoundingClientRect();
      const w = rect.width || 960;
      const h = rect.height || 540;
      const alive = [];
      for (let i = 0; i < game.techFloatingTexts.length; i++) {
        const it = game.techFloatingTexts[i];
        it.timer -= dt;
        if (it.timer <= 0 || isModalOpen() || game.titleScreen) {
          if (it.el && it.el.parentNode) it.el.parentNode.removeChild(it.el);
          continue;
        }
        const prog = Math.max(0, Math.min(1, 1 - (it.timer / it.maxTimer)));
        let px = w * 0.5, py = h * 0.45;
        if (vpMat) {
          const cx = vpMat[0] * it.wx + vpMat[4] * it.wy + vpMat[8] * it.wz + vpMat[12];
          const cy = vpMat[1] * it.wx + vpMat[5] * it.wy + vpMat[9] * it.wz + vpMat[13];
          const cw = vpMat[3] * it.wx + vpMat[7] * it.wy + vpMat[11] * it.wz + vpMat[15];
          if (cw > 0.1) {
            const nx = cx / cw, ny = cy / cw;
            px = (nx * 0.5 + 0.5) * w;
            py = (0.5 - ny * 0.5) * h;
          }
        }
        px = Math.max(78, Math.min(w - 78, px));
        py = Math.max(44, Math.min(h - 46, py));
        // Phase 1 (0%..45%): smooth growth from 0.70x -> 1.45x at full opacity; Phase 2 (45%..100%): gradual fade-out
        const scale = prog < 0.45 ? (0.70 + (prog / 0.45) * 0.75) : (1.45 + ((prog - 0.45) / 0.55) * 0.12);
        const liftY = prog * 34 - (it.offsetY || 0);
        const alpha = prog < 0.45 ? 1.0 : Math.max(0, 1 - (prog - 0.45) / 0.55);
        it.el.style.transform = `translate(-50%, -50%) translate3d(${px.toFixed(1)}px, ${(py - liftY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        it.el.style.opacity = alpha.toFixed(3);
        alive.push(it);
      }
      game.techFloatingTexts = alive;
    }
    function triggerTechSpecialFx(styleKey, progRatio = 1, isCrit = false) {
      const meta = TECH_SPECIAL_META[styleKey] || TECH_SPECIAL_META.TWITCHING;
      const lx = game.lure.x, ly = Math.max(0.18, game.lure.y + 0.34), lz = game.lure.z;
      spawnTechFloatText(styleKey, lx, ly, lz, isCrit);
      Audio.playTechSpecial(styleKey);
      triggerImpactFlash(meta.flash, styleKey === 'ONDA_TRIPLA' ? 0.44 : 0.36);
      flashVignette(isCrit ? '#fde047' : meta.vig, 0.26);
      if (isCrit) {
        spawnSplashBurst(lx, Math.max(0.12, game.lure.y + 0.16), lz, 10, [1.0, 0.92, 0.32], 2.9, 'star');
      }

      if (styleKey === 'TWITCHING') {
        game.shakeTimer = Math.max(game.shakeTimer, 0.13);
        game.shakePower = Math.max(game.shakePower, 0.085);
        game.lure.splash = 0.95;
        game.extraRings.push({ x: lx, z: lz, life: 0.75, decay: 1.5, tint: [0.32, 0.98, 1.0] });
        game.extraRings.push({ x: lx, z: lz, life: 0.55, decay: 1.1, tint: [1.0, 0.92, 0.36] });
        spawnSplashBurst(lx, 0.08, lz, 14, [0.35, 0.98, 1.0], 2.7, 'star');
      } else if (styleKey === 'PULO_DUPLO') {
        game.lure.vy = Math.max(game.lure.vy, 1.65);
        game.lure.splash = 1.0;
        game.extraRings.push({ x: lx, z: lz, life: 0.90, decay: 1.15, tint: [0.86, 0.98, 1.0] });
        game.extraRings.push({ x: lx, z: lz, life: 0.70, decay: 1.45, tint: [1.0, 0.92, 0.48] });
        spawnSplashBurst(lx, 0.12, lz, 16, [0.88, 0.98, 1.0], 3.1, 'drop');
      } else if (styleKey === 'QUEDA_FUNDO') {
        game.lure.vy = -1.95;
        game.shakeTimer = Math.max(game.shakeTimer, 0.22);
        game.shakePower = Math.max(game.shakePower, 0.12);
        game.extraRings.push({ x: lx, z: lz, life: 1.0, decay: 0.95, tint: [0.28, 0.62, 1.0] });
        spawnSplashBurst(lx, Math.max(-0.6, game.lure.y), lz, 16, [0.95, 0.76, 0.34], 2.4, 'drop');
      } else if (styleKey === 'ONDA_TRIPLA') {
        game.hitstopTimer = Math.max(game.hitstopTimer, 0.04);
        game.shakeTimer = Math.max(game.shakeTimer, 0.16);
        game.shakePower = Math.max(game.shakePower, 0.10);
        game.extraRings.push({ x: lx, z: lz, life: 1.05, decay: 0.95, tint: [0.28, 0.98, 0.92] });
        game.extraRings.push({ x: lx, z: lz, life: 0.85, decay: 1.15, tint: [0.76, 0.48, 1.0] });
        game.extraRings.push({ x: lx, z: lz, life: 0.65, decay: 1.35, tint: [1.0, 0.90, 0.36] });
        spawnSplashBurst(lx, Math.max(0.08, game.lure.y + 0.12), lz, 18, [0.42, 0.98, 0.94], 2.9, 'star');
      }

      const techIconMap = {
        TWITCHING: tex.techTwitch,
        PULO_DUPLO: tex.techDouble,
        QUEDA_FUNDO: tex.techDrop,
        ONDA_TRIPLA: tex.techStopGo
      };
      game.techWave = 0.95;
      game.techPop = {
        tex: techIconMap[styleKey] || tex.techTwitch,
        x: lx, y: Math.max(0.28, game.lure.y + 0.32), z: lz,
        timer: 0.90, maxTimer: 0.90,
        tint: progRatio >= 1 ? [1.0, 0.92, 0.34] : [0.35, 1.0, 0.96]
      };
    }
    function applyTechLureImpulse(dir, mult = 1.0) {
      const shoreX = game.player.x - 1.2, shoreZ = game.player.z;
      const dxS = shoreX - game.lure.x, dzS = shoreZ - game.lure.z;
      const dS = Math.hypot(dxS, dzS) || 1;
      const ux = dxS / dS, uz = dzS / dS;
      const activeYaw = getActiveYaw(); const rX = Math.cos(activeYaw), rZ = -Math.sin(activeYaw);
      const lr = game.equippedLure;
      const hasFocus = !!(game.targetFish && game.fishes.includes(game.targetFish));
      const pullBack = (hasFocus ? 0.14 : 0.34) * mult;
      const sidePull = (hasFocus ? 0.38 : 0.78) * mult;

      if (dir === 'LEFT') {
        game.lure.vx += ux * pullBack - rX * sidePull;
        game.lure.vz += uz * pullBack - rZ * sidePull;
        game.lure.vy = Math.max(game.lure.vy, 0.22 * mult);
      } else if (dir === 'RIGHT') {
        game.lure.vx += ux * pullBack + rX * sidePull;
        game.lure.vz += uz * pullBack + rZ * sidePull;
        game.lure.vy = Math.max(game.lure.vy, 0.22 * mult);
      } else if (dir === 'UP') {
        game.lure.vx += ux * (hasFocus ? 0.16 : 0.42) * mult;
        game.lure.vz += uz * (hasFocus ? 0.16 : 0.42) * mult;
        game.lure.vy = (((lr.id === 'jigger' || lr.id === 'bronze_bell') && game.lure.y <= -0.92) ? 0.85 : (lr.id === 'silk_veil' ? 0.72 : 1.05)) * mult;
      } else if (dir === 'DOWN') {
        game.lure.vx += ux * (hasFocus ? 0.10 : 0.26) * mult;
        game.lure.vz += uz * (hasFocus ? 0.10 : 0.26) * mult;
        if (lr.id === 'popper') game.lure.vy = -0.65 * mult;
        else if ((lr.id === 'jigger' || lr.id === 'bronze_bell') && game.lure.y <= -0.92) game.lure.vy = 0.48 * mult;
        else game.lure.vy = -1.65 * mult;
      }

      const techTint = dir === 'UP' ? [1.0, 0.88, 0.36]
        : (dir === 'DOWN' ? [0.46, 0.82, 1.0]
        : [0.42, 0.98, 0.88]);
      const lureBurstTint = lr.id === 'rune' ? [0.72, 0.56, 1.0]
        : (lr.id === 'silk_veil' ? [0.92, 0.88, 1.0]
        : (lr.id === 'bright_rapids' ? [0.48, 0.96, 1.0]
        : (lr.id === 'bronze_bell' ? [0.95, 0.76, 0.34] : techTint)));
      Audio.playLureAction(lr.id);
      const isSubtle = mult < 0.99;
      game.lure.splash = isSubtle ? (0.45 * mult + 0.25) : 0.85;
      game.strikeTimer = isSubtle ? (0.14 * mult) : 0.20;
      game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: isSubtle ? 0.45 : 0.65, tint: lureBurstTint });
      const trailCnt = isSubtle ? 2 : 4;
      for (let ti = 0; ti < trailCnt; ti++) {
        game.trail.push({
          x: game.lure.x - game.lure.vx * 0.05 * ti,
          y: Math.max(0.05, game.lure.y + 0.08 + (dir === 'UP' ? ti * 0.06 : 0)),
          z: game.lure.z - game.lure.vz * 0.05 * ti,
          life: 0.38 - ti * 0.06, maxLife: 0.38, tint: lureBurstTint
        });
      }
      const pMult = isSubtle ? 0.5 : 1.0;
      if ((lr.id === 'jigger' || lr.id === 'bronze_bell') && game.lure.y <= -0.82 && (dir === 'UP' || dir === 'DOWN')) {
        if (lr.id === 'bronze_bell') {
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.92, decay: 0.65, scale: 1.15, alpha: 0.88, tint: [0.95, 0.76, 0.34] });
          spawnSplashBurst(game.lure.x, 0.04, game.lure.z, Math.max(2, Math.round(6 * pMult)), [0.95, 0.78, 0.38], 1.8, 'drop');
        } else {
          spawnSplashBurst(game.lure.x, 0.04, game.lure.z, Math.max(2, Math.round(6 * pMult)), [0.92, 0.76, 0.44], 1.6, 'drop');
        }
      } else if (lr.id === 'popper' && dir !== 'DOWN') {
        spawnSplashBurst(game.lure.x, 0.05, game.lure.z, Math.max(3, Math.round(9 * pMult)), [0.80, 0.98, 1.0], 2.2, 'drop');
      } else if (lr.id === 'bright_rapids') {
        spawnWaterSign(game.lure.x, game.lure.z, 'prism', { tint: [0.55, 0.96, 1.0], sz: 0.34, life: 0.65, alpha: 0.9 });
        spawnSplashBurst(game.lure.x, 0.05, game.lure.z, Math.max(2, Math.round(6 * pMult)), [0.48, 0.96, 1.0], 2.0, 'star');
      } else if (lr.id === 'silk_veil') {
        spawnSplashBurst(game.lure.x, Math.max(0.05, game.lure.y + 0.10), game.lure.z, Math.max(2, Math.round(4 * pMult)), [0.92, 0.88, 1.0], 1.2, 'star');
      } else if (lr.id === 'rune' || game.tech.level >= 2) {
        spawnSplashBurst(game.lure.x, Math.max(0.05, game.lure.y + 0.12), game.lure.z, Math.max(2, Math.round(6 * pMult)), lureBurstTint, 1.6, 'star');
      } else {
        spawnSplashBurst(game.lure.x, 0.04, game.lure.z, Math.max(2, Math.round(5 * pMult)), techTint, 1.8, 'drop');
      }
    }
    function registerTechInput(dir) {
      if (!['LEFT', 'RIGHT', 'UP', 'DOWN'].includes(dir)) return;
      const nowS = performance.now() * 0.001;
      const hasPrev = game.tech.lastInputAt > 0;
      const elapsed = hasPrev ? (nowS - game.tech.lastInputAt) : 99;
      if (hasPrev && elapsed < TECH_INPUT_COOLDOWN) return;

      const prevLv = game.tech.level;
      const lr = game.equippedLure;
      const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;

      if (tf && Array.isArray(tf.sp.techOrder)) {
        const seq = tf.sp.techOrder;
        if (game.targetSeqIdx >= seq.length) return;
        const reqStyle = seq[game.targetSeqIdx] || seq[0];
        const reqPill = TECH_PILLS.find(p => p.key === reqStyle) || TECH_PILLS[0];
        const stepRes = advanceStepBuffer(game.tech.stepBuf, dir, reqStyle);

        game.tech.lastInputAt = nowS;
        game.tech.elapsed = 0;
        game.tech.lastDir = dir;
        game.tech.graceTimer = 4.8;

        if (!stepRes.ok) {
          game.tech.stepBuf = [];
          game.tech.hadMistake = true;
          game.tech.mistakeCount = (game.tech.mistakeCount || 0) + 1;
          tf.perfectSeq = false;
          if (game.tech.mistakeCount > (game.tech.maxMistakes ?? 0)) {
            triggerFishEscape(tf, 'MISTAKE');
            return;
          }
          game.tech.stepTimerMax = getTechStepTimeout();
          game.tech.stepTimer = game.tech.stepTimerMax;
          game.tech.sincState = 'warn';
          game.tech.sincStateTimer = 0.45;
          game.tech.sincKeyLabel = 'ERRO';
          game.tech.feedback = `⚠️ Esperava [${stepRes.expectedKey}] em ${reqPill.name}!`;
          game.tech.feedbackKind = 'warn';
          game.tech.feedbackTimer = 1.15;
          Audio.playTechBeat(prevLv, 'REPEAT');
        } else if (!stepRes.done) {
          game.tech.stepBuf = stepRes.nextBuf;
          game.tech.stepTimerMax = getTechStepTimeout();
          game.tech.stepTimer = game.tech.stepTimerMax;
          game.tech.sincState = 'active';
          game.tech.sincStateTimer = 0;
          game.tech.sincKeyLabel = '';
          tf.interest = Math.min(0.95, Math.max(tf.interest || 0, 0.16) + 0.07);
          tf.wasChasing = true;
          tf.techOk = true;
          game.tech.feedback = `✨ [${DIR_TO_KEY[dir]}] ok!`;
          game.tech.feedbackKind = 'good';
          game.tech.feedbackTimer = 1.0;
          Audio.playTechBeat(Math.max(1, game.tech.level), 'GOOD');
        } else {
          game.tech.stepBuf = [];
          game.tech.stepTimer = 0;
          const isSynergy = hasLureTechSynergy(reqStyle);
          game.tech.lastSynergyCrit = isSynergy;
          if (isSynergy) {
            game.tech.synergyCount = (game.tech.synergyCount || 0) + 1;
            game.techCombo.synergyTimer = 3.2;
          }
          game.tech.lastDoneStyle = reqStyle;
          game.tech.sincState = 'done';
          game.tech.sincStateTimer = 0.42;
          game.tech.sincKeyLabel = reqPill.name.toUpperCase();
          game.targetSeqIdx = Math.min(seq.length, game.targetSeqIdx + 1);
          const prog = game.targetSeqIdx / seq.length;
          tf.interest = Math.min(1.0, Math.max(tf.interest || 0, 0.16 + prog * 0.84) + (isSynergy ? 0.18 : 0));
          tf.wasChasing = true;
          tf.techOk = true;
          const dxT = game.lure.x - tf.x, dzT = game.lure.z - tf.z, dT = Math.hypot(dxT, dzT) || 1;
          if (dT > 0.36) {
            const pullFrac = isSynergy ? 0.50 : 0.35;
            const pullCap = isSynergy ? 0.36 : 0.24;
            tf.x += (dxT / dT) * Math.min(pullCap, dT * pullFrac);
            tf.z += (dzT / dT) * Math.min(pullCap, dT * pullFrac);
          }
          game.tech.lastScoredStyle = reqStyle;
          game.tech.sameStyleCount = 1;
          game.tech.streak = (game.tech.streak || 0) + 1;
          const reqLv = tf.sp.reqTechLv || seq.length;
          const newLv = Math.min(4, Math.max(game.tech.level, Math.max(1, Math.round(prog * reqLv))));
          game.tech.level = newLv;
          game.tech.score = Math.max(game.tech.score, newLv + 0.05);
          game.tech.style = reqStyle;
          game.techCombo.activeTech = reqStyle;
          game.techCombo.activeTimer = 2.8;
          game.techCombo.seq = [];

          triggerTechSpecialFx(reqStyle, prog, isSynergy);

          if (game.targetSeqIdx >= seq.length) {
            tf.interest = 1.0;
            tf.perfectSeq = !game.tech.hadMistake;
            game.tech.perfectSeqBonus = tf.perfectSeq;
            game.tech.feedback = tf.perfectSeq ? '🌟 SEQUÊNCIA PERFEITA!' : '🔥 ORDEM COMPLETA!';
            game.tech.feedbackKind = 'perfect';
            game.tech.feedbackTimer = 1.25;
            if (game.tech.level > prevLv) {
              Audio.playTechLevelUp(game.tech.level);
              game.techWave = 1.0;
            }
            hookAndStartFight(tf);
            return;
          }
          const nextStepT = getTechStepTimeout();
          game.tech.stepTimerMax = nextStepT;
          game.tech.stepTimer = nextStepT;
          game.tech.feedback = isSynergy ? `⚡ ${reqPill.name} CRÍTICO!` : `✨ ${reqPill.name} executada!`;
          game.tech.feedbackKind = 'perfect';
          game.tech.feedbackTimer = 1.25;
        }
      } else {
        // Unfocused dynamic queue mode: follow top technique in unfocusedQueue
        const queue = getActiveTechQueue();
        const reqStyle = queue[0] || 'TWITCHING';
        const reqPill = TECH_PILLS.find(p => p.key === reqStyle) || TECH_PILLS[0];
        const stepRes = advanceStepBuffer(game.tech.stepBuf, dir, reqStyle);

        game.tech.lastInputAt = nowS;
        game.tech.elapsed = 0;
        game.tech.lastDir = dir;
        game.tech.graceTimer = 4.8;

        if (!stepRes.ok) {
          game.tech.stepBuf = [];
          game.tech.stepTimer = 0;
          game.tech.hadMistake = true;
          game.tech.sincState = 'warn';
          game.tech.sincStateTimer = 0.55;
          game.tech.sincKeyLabel = 'ERRO';
          game.tech.feedback = `⚠️ Esperava [${stepRes.expectedKey}] em ${reqPill.name}!`;
          game.tech.feedbackKind = 'warn';
          game.tech.feedbackTimer = 1.1;
          Audio.playTechBeat(prevLv, 'REPEAT');
          showBanner(`⚠️ ${reqPill.name} (${reqPill.label}): pressione [${stepRes.expectedKey}]!`, 1.0);
        } else if (!stepRes.done) {
          game.tech.stepBuf = stepRes.nextBuf;
          game.tech.stepTimerMax = getTechStepTimeout();
          game.tech.stepTimer = game.tech.stepTimerMax;
          game.tech.sincState = 'active';
          game.tech.sincStateTimer = 0;
          game.tech.sincKeyLabel = '';
          game.tech.feedback = `🎯 [${DIR_TO_KEY[dir]}] ok — continue!`;
          game.tech.feedbackKind = 'good';
          game.tech.feedbackTimer = 1.05;
          Audio.playTechBeat(game.tech.level, 'GOOD');
        } else {
          game.tech.stepBuf = [];
          game.tech.stepTimer = 0;
          const isSynergy = hasLureTechSynergy(reqStyle);
          game.tech.lastSynergyCrit = isSynergy;
          if (isSynergy) {
            game.tech.synergyCount = (game.tech.synergyCount || 0) + 1;
            game.techCombo.synergyTimer = 3.2;
          }
          game.tech.lastDoneStyle = reqStyle;
          game.tech.sincState = 'done';
          game.tech.sincStateTimer = 0.42;
          game.tech.sincKeyLabel = reqPill.name.toUpperCase();
          if (Array.isArray(game.tech.unfocusedQueue) && game.tech.unfocusedQueue.length > 1) {
            game.tech.unfocusedQueue.push(game.tech.unfocusedQueue.shift());
          }
          game.tech.lastScoredStyle = reqStyle;
          game.tech.sameStyleCount = 1;
          game.tech.streak = (game.tech.streak || 0) + 1;
          const lureBonus = lr.bonusStyles.includes(reqStyle) ? lr.techBonus : (lr.id === 'rune' ? 0.10 : 0);
          const synBonus = isSynergy ? 0.25 : 0;
          const gain = prevLv === 0 ? 1.04 : Math.max(1.02, 0.78 + lureBonus + Math.min(0.26, game.tech.streak * 0.08));
          game.tech.score = Math.min(4.65, Math.floor(game.tech.score) + gain + synBonus);
          game.tech.level = Math.min(4, Math.floor(game.tech.score));
          game.tech.style = reqStyle;
          game.techCombo.activeTech = reqStyle;
          game.techCombo.activeTimer = 2.8;
          game.techCombo.seq = [];
          triggerTechSpecialFx(reqStyle, game.tech.level / 4, isSynergy);
          game.tech.feedback = isSynergy ? `⚡ ${reqPill.name} CRÍTICO!` : `✨ ${reqPill.name} executada!`;
          game.tech.feedbackKind = 'perfect';
          game.tech.feedbackTimer = 1.25;
        }
      }

      if (game.tech.level > prevLv) {
        Audio.playTechLevelUp(game.tech.level);
        game.techWave = 1.0;
        const ringTint = game.tech.level >= 4 ? [1.0, 0.88, 0.30] : [0.28, 0.98, 0.94];
        game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: ringTint });
        spawnSplashBurst(game.lure.x, 0.06, game.lure.z, game.tech.level >= 4 ? 12 : 7, ringTint, 2.1);
        if (game.tech.level === 3) {
          flashVignette('#22d3ee', 0.22);
          showBanner('⚡ TECH 3! Peixes raros atraídos!', 1.15);
        } else if (game.tech.level === 4) {
          flashVignette('#facc15', 0.28);
          showBanner('✨ TECH 4 MAX! Atração Máxima!', 1.35);
        }
      }
      updateTechHUD();
    }
    function triggerTech(dir) {
      if (!game.rodEquipped || game.state !== 'FISHING') return;
      if (!['LEFT', 'RIGHT', 'UP', 'DOWN'].includes(dir)) return;
      const nowS = performance.now() * 0.001;
      if (!game.strikeActive) {
        const prevPre = game.tech.lastPreTwitchAt || 0;
        if (prevPre > 0 && (nowS - prevPre) < TECH_INPUT_COOLDOWN) return;
        game.tech.lastPreTwitchAt = nowS;
        game.player.techPose = dir;
        game.player.techPoseTimer = 0.28;
        applyTechLureImpulse(dir, 0.45);
        game.attractPulseTimer = Math.max(game.attractPulseTimer || 0, 1.4);
        checkPrematureStalkSpook(1.42);
        return;
      }
      const hasPrev = game.tech.lastInputAt > 0;
      if (hasPrev && (nowS - game.tech.lastInputAt) < TECH_INPUT_COOLDOWN) return;
      game.player.techPose = dir;
      game.player.techPoseTimer = 0.28;
      applyTechLureImpulse(dir, 1.0);
      registerTechInput(dir);
    }

    return {
      getRarityIndex,
      getFishSizeFactor,
      computeBattleRounds,
      getReactionWindow,
      getDirChangeInterval,
      getRoundTargetDist,
      advanceBattleRound,
      getLureBehaviorEffect,
      getAttractRadiusForFish,
      hasLureTechSynergy,
      getTechStepTimeout,
      resetTechState,
      getTechWindow,
      getEffectiveTechForFish,
      rollFishCatch,
      drawDepthSonar,
      updateDepthHUD,
      getConfidenceMult,
      buildStalkPlan,
      beginFishStalk,
      acquireStalkFish,
      acquireFishFocus,
      beginEffectiveAttack,
      getActiveTechQueue,
      renderTechKeysHtml,
      updateSincBarHUD,
      updateTechHUD,
      scareFish,
      triggerFishEscape,
      triggerFishBackoff,
      getSpeciesTimeWeatherMult,
      getBiomeSpeciesWeight,
      getBiomeSpeciesPool,
      pickSpawnPoint,
      pickWeightedSpecies,
      spawnFishes,
      replenishOneFish,
      enterShowcase,
      exitShowcase,
      checkPrematureStalkSpook,
      hookAndStartFight,
      tryJumpCrit,
      advanceStepBuffer,
      matchGenericSeq,
      spawnTechFloatText,
      clearTechFloatTexts,
      spawnBattleFloatText,
      updateTechFloatTexts,
      triggerTechSpecialFx,
      applyTechLureImpulse,
      registerTechInput,
      triggerTech
    };
  }

  window.WildApp.Fishing = { createFishing };
})();
