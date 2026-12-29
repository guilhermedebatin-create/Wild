window.WildApp = window.WildApp || {};

// Especialista de História, Narrativa, Progressão & Sistemas (wild-systems)
// Campanha (Cap. 1–10+), NPCs (Ark & Vesper), loja sequencial, 10 Fragmentos & Estaleiro,
// fogueira, bestiário/recordes, mapa de expedição, modais e persistência (wild_waters_save_v1).
(function () {
  function createSystems(ctx) {
    const { game, Audio, tex, Data, SPECIES } = ctx;
    const {
      ROBOT_POS, CAMPFIRE_POS, BUCKET_POS, LEVER_POS, GOLEM_POS, TROPHY_POS,
      BOAT_POS, CARTOGRAPHER_POS, RUIN_CLUE_POS, BELL_CHIME_POS, WATERFALL_POS,
      SHIPYARD_POS, ENTRANCE_POS, BOAT_DOCK_SIDE, WOOD_PLANKS_NEEDED,
      HOUSE_CENTER, HOUSE_DOOR_POS, HOUSE_CHIMNEY_POS, HOUSE_OLD_WOOD_NEEDED,
      HOUSE_BUILD_COST, OLD_WOOD_SPOTS, CAMP_UPGRADES,
      SAVE_KEY, RODS, ARTIFACTS, REWARD_SKINS, HOUSE_COLLECTIBLES, SANCTUARY_SHOCK_ARTIFACT_POS, LURES, UPGRADES, ARK_MATERIALS, CAMPFIRE_RECIPES,
      TIME_PHASES, TIME_PHASE_INFO, MICRO_HABITATS, MAX_ACTIVE_FISH, ORDER_POOL, RANKS, STORY_CONTRACTS,
      BESTIARY_MILESTONES, SHOWCASE_POSE_LIMITS, SANCTUARY_DOCK_POS, BELL_TOWER_POS,
      BIOMES, GROTTO_FACTORY_LEVER_POS, GROTTO_CRYSTAL_SPOTS, WORLD_ROADMAP, PAST_FRAGMENTS, FRAGMENT_CLUE_PACKS, PLANK_SPOTS,
      TECH_PILLS, formatFishWeight, getSpeciesEcology
    } = Data;

    // Cross-module delegates (late-bound via ctx)
    const isCanyon = () => (ctx.isCanyon ? ctx.isCanyon() : game.biome === 'canyon');
    const isSanctuary = () => ctx.isSanctuary();
    const isCelestialGrotto = () => (ctx.isCelestialGrotto ? ctx.isCelestialGrotto() : game.biome === 'celestial_grotto');
    const isSailingBoat = () => ctx.isSailingBoat();
    const initGameAudio = () => ctx.Core.initGameAudio();
    const getTimePhase = () => ctx.Core.getTimePhase();
    const getTimePhaseInfo = (...a) => ctx.Core.getTimePhaseInfo(...a);
    const getTimePhaseBadge = (...a) => ctx.Core.getTimePhaseBadge(...a);
    const getPhaseFaunaHint = (...a) => ctx.Core.getPhaseFaunaHint(...a);
    const setTimePhase = (...a) => ctx.Core.setTimePhase(...a);
    const advanceTimePhase = (...a) => ctx.Core.advanceTimePhase(...a);
    const setWeather = (...a) => ctx.Core.setWeather(...a);
    const applyGfxMode = (...a) => ctx.Core.applyGfxMode(...a);
    const updateHUD = (...a) => ctx.Core.updateHUD(...a);
    const showBanner = (...a) => ctx.Core.showBanner(...a);
    const hideBanner = (...a) => ctx.Core.hideBanner(...a);
    const flashVignette = (...a) => ctx.Core.flashVignette(...a);
    const triggerImpactFlash = (...a) => ctx.Core.triggerImpactFlash(...a);
    const spawnSplashBurst = (...a) => ctx.Core.spawnSplashBurst(...a);
    const saveCamSnapshot = () => ctx.Core.saveCamSnapshot();
    const startGameFromTitle = (...a) => ctx.Core.startGameFromTitle(...a);
    const travelToBiome = (...a) => ctx.Core.travelToBiome(...a);
    const enterOctopusArena = (...a) => ctx.Core.enterOctopusArena(...a);
    const getFishAsset = (...a) => ctx.Core.getFishAsset(...a);
    const getTerrainY = (...a) => ctx.Physics.getTerrainY(...a);
    const getMicroHabitat = (...a) => ctx.Physics.getMicroHabitat(...a);
    const clampPlayerPos = (...a) => ctx.Physics.clampPlayerPos(...a);
    const clampToRiver = (...a) => ctx.Physics.clampToRiver(...a);
    const isSanctuarySpotBlocked = (...a) => ctx.Physics.isSanctuarySpotBlocked(...a);
    const updateAimReqPower = (...a) => ctx.Physics.updateAimReqPower(...a);
    const resetTechState = (...a) => ctx.Fishing.resetTechState(...a);
    const spawnFishes = (...a) => ctx.Fishing.spawnFishes(...a);

    function getRankInfo(xp = game.xp) {
      let cur = RANKS[0];
      for (let i = 0; i < RANKS.length; i++) {
        if (xp >= RANKS[i].xp) cur = RANKS[i];
      }
      const next = RANKS.find(r => r.lv === cur.lv + 1) || null;
      const prog = next ? Math.min(1, Math.max(0, (xp - cur.xp) / (next.xp - cur.xp))) : 1;
      return { cur, next, prog };
    }
    function grantXp(amount, sourceLabel = '') {
      if (!amount || amount <= 0) return 0;
      const prevLv = game.rankLv || getRankInfo().cur.lv;
      game.xp = Math.max(0, Math.floor((game.xp || 0) + amount));
      const info = getRankInfo(game.xp);
      game.rankLv = info.cur.lv;
      if (info.cur.lv > prevLv) {
        let bonusCoins = 0;
        for (let lv = prevLv + 1; lv <= info.cur.lv; lv++) {
          const rk = RANKS.find(r => r.lv === lv);
          if (rk) bonusCoins += rk.coins;
          if (lv === 2) game.showSonar = true;
        }
        if (bonusCoins > 0) game.coins += bonusCoins;
        Audio.playVictoryFanfare();
        flashVignette('#facc15', 0.48);
        triggerImpactFlash('gold', 0.45);
        spawnSplashBurst(game.player.x, game.player.y + 1.0, game.player.z, 16, [1.0, 0.90, 0.32], 3.0, 'star');
        showBanner(`⭐ NOVA PATENTE: Nv.${info.cur.lv} ${info.cur.name}!${bonusCoins ? ` (+🪙${bonusCoins})` : ''}`, 3.4);
      }
      return amount;
    }
    function getShopPrice(basePrice) {
      const disc = (game.rankLv >= 6 ? 0.85 : (game.rankLv >= 3 ? 0.90 : 1.0));
      return Math.max(10, Math.round(basePrice * disc));
    }
    function getLureShopPrice(basePrice) {
      const baseDisc = getShopPrice(basePrice);
      const tc = window.WildApp && window.WildApp.TownCatalog;
      const townDisc = (tc && typeof tc.getTownLureDiscount === 'function') ? tc.getTownLureDiscount(game) : 0;
      return Math.max(8, Math.round(baseDisc * (1 - townDisc)));
    }
    function getBucketMax() { return [5, 8, 12, 16, 20][game.upgrades.bucketLv] || 5; }
    function getReelMult() {
      const rankBonus = game.rankLv >= 6 ? 1.25 : (game.rankLv >= 4 ? 1.15 : 1.0);
      return game.equippedRod.reelMult * (1 + game.upgrades.reelLv * 0.15) * rankBonus;
    }
    function getTensionMult() {
      const buffMult = game.campBuff === 'frontier_stew' ? 0.80 : 1.0;
      const artMods = typeof getEquippedArtifactMods === 'function' ? getEquippedArtifactMods() : null;
      return game.equippedRod.tensionMult * Math.pow(0.88, game.upgrades.lineLv) * buffMult * (artMods ? artMods.tensionMult : 1.0);
    }
    function getGraceDur() {
      const artMods = typeof getEquippedArtifactMods === 'function' ? getEquippedArtifactMods() : null;
      const tc = window.WildApp && window.WildApp.TownCatalog;
      const townGrace = (tc && typeof tc.getTownGraceBonus === 'function') ? tc.getTownGraceBonus(game) : 0;
      return 0.75 + game.upgrades.lineLv * 0.15 + (artMods ? artMods.graceBonus : 0) + townGrace;
    }
    function getAttractRadius() {
      const rankBonus = game.rankLv >= 2 ? 1.10 : 1.0;
      const weatherBonus = game.weather.type === 'ETHER_RAIN' ? 1.25 : 1.0;
      const pulseBonus = (game.attractPulseTimer || 0) > 0 ? 1.18 : 1.0;
      const artMods = typeof getEquippedArtifactMods === 'function' ? getEquippedArtifactMods() : null;
      const tc = window.WildApp && window.WildApp.TownCatalog;
      const townAttract = (tc && typeof tc.getTownLureAttractBonus === 'function') ? tc.getTownLureAttractBonus(game) : 1.0;
      return (2.6 + game.upgrades.lureLv * 0.85) * rankBonus * weatherBonus * pulseBonus * (artMods ? artMods.attractMult : 1.0) * townAttract;
    }
    function getBiteMult() { return 1 + game.upgrades.lureLv * 0.20; }
    function getValueMult() {
      const rankBonus = game.rankLv >= 6 ? 0.20 : (game.rankLv >= 3 ? 0.10 : 0);
      return 1 + game.upgrades.valueLv * 0.20 + rankBonus;
    }
    function cycleOwnedLure() {
      if (game.state !== 'IDLE') {
        Audio.playErrorBeep();
        showBanner('⚠️ Recolha a linha antes de trocar a isca!', 1.2);
        return;
      }
      const owned = game.lures.filter(l => l.owned);
      const cur = owned.findIndex(l => l.id === game.equippedLure.id);
      const next = owned[(cur + 1) % owned.length];
      game.equippedLure = next;
      Audio.playUiBlip(760);
      updateHUD();
      showBanner(`${next.icon} Isca: ${next.name} (${next.zone})`, 1.25);
    }
    function equipLureByIndex(idx) {
      const lure = game.lures[idx];
      if (!lure) return;
      if (game.state !== 'IDLE') {
        Audio.playErrorBeep();
        showBanner('⚠️ Recolha a linha antes de trocar a isca!', 1.2);
        return;
      }
      if (!lure.owned) {
        Audio.playErrorBeep();
        showBanner(`🔒 Compre ${lure.name} (🪙 ${lure.price}) na Oficina do Ark!`, 1.35);
        return;
      }
      game.equippedLure = lure;
      Audio.playUiBlip(760);
      updateHUD();
      showBanner(`${lure.icon} Isca: ${lure.name} (${lure.zone})`, 1.25);
    }
    function activateWaterfallLever() {
      if (game.golemEvent.phase !== 'DORMANT') return;
      const ge = game.golemEvent;
      ge.phase = 'LEVER_PULL';
      ge.t = 0;
      ge.leverAngle = -0.58;
      ge.gearAngle = ge.gearAngle || 0;
      ge.energySeq = 0;
      ge.energyProgress = 0;
      ge.doorOpen = 0;
      ge.riseT = 0;
      ge.headLift = 0;
      ge.eyeGlow = 0;
      ge.corePulse = 0.25;
      ge.poseT = 0;
      ge.runeGlow = 0.25;
      ge.dustTimer = 0;
      ge.waveTimer = 0;
      ge.surgeStep = 0;
      ge.boltTimer = 0;
      ge._fractured = false;
      ge._fractured2 = false;
      ge._revealBolt = false;
      saveCamSnapshot();
      game.camRestoreTimer = 0;
      if (game.boat) {
        game.boat.moveTarget = null;
        game.boat.pendingInteract = null;
      }
      if (game.player) {
        game.player.moveTarget = null;
        game.player.pendingInteract = null;
      }
      game.state = 'IDLE';
      game.reeling = false;
      game.perfectCast = false;
      game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      resetTechState();
      game.shakeTimer = 0.36; game.shakePower = 0.13;
      flashVignette('#22d3ee', 0.35);
      spawnSplashBurst(LEVER_POS.x, LEVER_POS.y + 0.45, LEVER_POS.z, 12, [0.22, 0.98, 0.92], 2.5);
      Audio.playLeverActivate();
      showBanner('⚙️ Mecanismo antigo ativado!', 1.5);
      if (game.order && game.order.id === 'c5_golem' && !game.order.done) {
        game.order.prog = 1;
        game.order.done = true;
        setTimeout(() => showBanner('📜 Contrato "Segredo da Cachoeira" pronto! Resgate com o Ark!', 2.2), 1800);
      }
      saveProgress();
      updateHUD();
    }
    function saveProgress() {
      try {
        if (typeof localStorage === 'undefined') return;
        const data = {
          coins: game.coins,
          xp: game.xp,
          rankLv: game.rankLv,
          storyStep: game.storyStep,
          claimedMilestones: game.claimedMilestones,
          isNight: game.isNight,
          timePhase: game.timePhase,
          showSonar: !!game.showSonar,
          upgrades: game.upgrades,
          materials: game.materials,
          pantry: game.pantry,
          campBuff: game.campBuff,
          ownedRods: game.rods.filter(r => r.owned).map(r => r.id),
          equippedRodId: game.equippedRod.id,
          ownedLures: game.lures.filter(l => l.owned).map(l => l.id),
          equippedLureId: game.equippedLure.id,
          ownedArtifacts: Array.isArray(game.ownedArtifacts) ? [...game.ownedArtifacts] : [],
          rodArtifacts: game.rodArtifacts && typeof game.rodArtifacts === 'object' ? game.rodArtifacts : {},
          trophyTokens: Math.max(0, Math.floor(game.trophyTokens || 0)),
          unlockedSkins: Array.isArray(game.unlockedSkins) ? [...game.unlockedSkins] : [],
          equippedSkins: game.equippedSkins && typeof game.equippedSkins === 'object' ? { ...game.equippedSkins } : {},
          houseCollectibles: Array.isArray(game.houseCollectibles) ? [...game.houseCollectibles] : [],
          golemAwakened: Boolean(game.golemEvent && game.golemEvent.phase !== 'DORMANT'),
          campaign: { ...game.campaign },
          pastFragments: {
            found: [...game.pastFragments.found],
            installed: [...game.pastFragments.installed],
            lastDeliveredId: game.pastFragments.lastDeliveredId || null
          },
          arkIntroDone: Boolean(game.arkIntroDone),
          woodPlanks: Math.max(0, Math.min(WOOD_PLANKS_NEEDED, Math.floor(game.woodPlanks || 0))),
          woodBoatRepaired: Boolean(game.woodBoatRepaired),
          oldWood: Math.max(0, Math.floor(game.oldWood || 0)),
          collectedWoodSpots: Array.isArray(game.collectedWoodSpots)
            ? Array.from(new Set(game.collectedWoodSpots.filter(i => Number.isInteger(i) && i >= 0 && i < OLD_WOOD_SPOTS.length)))
            : [],
          houseLv: Math.max(0, Math.floor(game.houseLv || 0)),
          houseFrameFishId: game.houseFrameFishId || null,
          octopusBossDefeated: Boolean(game.octopusBossDefeated),
          grottoFactoryPowered: Boolean(game.grottoFactoryPowered),
          grottoCrystals: Math.max(0, Math.floor(game.grottoCrystals || 0)),
          grottoIron: Math.max(0, Math.floor(game.grottoIron || 0)),
          collectedGrottoSpots: Array.isArray(game.collectedGrottoSpots)
            ? Array.from(new Set(game.collectedGrottoSpots.filter(i => Number.isInteger(i) && i >= 0 && i < GROTTO_CRYSTAL_SPOTS.length)))
            : [],
          unlockedCluePacks: Math.max(0, Math.min(FRAGMENT_CLUE_PACKS.length, Math.floor(game.unlockedCluePacks || 0))),
          canyonBoatMode: Boolean(game.canyonBoatMode),
          selectedBoatId: game.selectedBoatId || null,
          biome: game.biome,
          boatX: game.boat.x,
          boatZ: game.boat.z,
          boatYaw: game.boat.yaw,
          townState: (window.WildApp && window.WildApp.TownGrid && typeof window.WildApp.TownGrid.serializeTownState === 'function')
            ? window.WildApp.TownGrid.serializeTownState(game)
            : null,
          order: game.order,
          bestiary: game.bestiary,
          bucket: game.bucket.map(b => ({
            spId: b.sp.id, cm: b.cm, kg: b.kg, grade: b.grade,
            badge: b.badge, val: b.val, scaleMult: b.scaleMult
          }))
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      } catch (e) {}
    }
    function loadProgress() {
      try {
        if (typeof localStorage === 'undefined') return;
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) {
          game.oldWood = Math.max(0, Math.floor(game.oldWood || 0));
          game.collectedWoodSpots = Array.isArray(game.collectedWoodSpots) ? game.collectedWoodSpots : [];
          game.houseLv = Math.max(0, Math.floor(game.houseLv || 0));
          game.houseFrameFishId = game.houseFrameFishId || null;
          game.grottoFactoryPowered = false;
          game.grottoCrystals = Math.max(0, Math.floor(game.grottoCrystals || 0));
          game.grottoIron = Math.max(0, Math.floor(game.grottoIron || 0));
          game.collectedGrottoSpots = Array.isArray(game.collectedGrottoSpots) ? game.collectedGrottoSpots : [];
          game.inHouse = false;
          if (window.WildApp && window.WildApp.TownGrid && typeof window.WildApp.TownGrid.createInitialTownGridState === 'function') {
            game.townState = window.WildApp.TownGrid.createInitialTownGridState();
          }
          if (window.WildApp && window.WildApp.TownCatalog && typeof window.WildApp.TownCatalog.syncAllTownCatalogBuildings === 'function') {
            window.WildApp.TownCatalog.syncAllTownCatalogBuildings(game);
          }
          ensureFloatingPlanks();
          return;
        }
        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object') return;
        if (typeof data.coins === 'number') game.coins = Math.max(0, Math.floor(data.coins));
        if (typeof data.xp === 'number') game.xp = Math.max(0, Math.floor(data.xp));
        game.rankLv = getRankInfo(game.xp).cur.lv;
        if (typeof data.storyStep === 'number') {
          game.storyStep = Math.max(0, Math.min(STORY_CONTRACTS.length, Math.floor(data.storyStep)));
        }
        if (Array.isArray(data.claimedMilestones)) {
          game.claimedMilestones = data.claimedMilestones.filter(id => BESTIARY_MILESTONES.some(m => m.id === id));
        }
        if (typeof data.timePhase === 'string' && TIME_PHASE_INFO[data.timePhase]) setTimePhase(data.timePhase, true);
        else if (typeof data.isNight === 'boolean') setTimePhase(data.isNight ? 'NIGHT' : 'DAY', true);
        if (typeof data.showSonar === 'boolean') game.showSonar = data.showSonar;
        if (game.rankLv >= 2 && data.showSonar === undefined) game.showSonar = true;
        if (data.upgrades && typeof data.upgrades === 'object') {
          Object.keys(game.upgrades).forEach(k => {
            if (typeof data.upgrades[k] === 'number') game.upgrades[k] = data.upgrades[k];
          });
        }
        if (data.materials && typeof data.materials === 'object') {
          Object.keys(game.materials).forEach(k => {
            if (typeof data.materials[k] === 'number') game.materials[k] = Math.max(0, Math.floor(data.materials[k]));
          });
        }
        if (data.pantry && typeof data.pantry === 'object') {
          game.pantry = data.pantry;
        }
        if (typeof data.campBuff === 'string' && CAMPFIRE_RECIPES.some(r => r.id === data.campBuff)) {
          game.campBuff = data.campBuff;
        }
        if (Array.isArray(data.ownedRods)) {
          game.rods.forEach(r => { if (data.ownedRods.includes(r.id)) r.owned = true; });
        }
        if (data.equippedRodId) {
          const er = game.rods.find(r => r.id === data.equippedRodId && r.owned);
          if (er) game.equippedRod = er;
        }
        if (Array.isArray(data.ownedLures)) {
          game.lures.forEach(l => { if (data.ownedLures.includes(l.id)) l.owned = true; });
        }
        if (data.equippedLureId) {
          const el = game.lures.find(l => l.id === data.equippedLureId && l.owned);
          if (el) game.equippedLure = el;
        }
        if (Array.isArray(data.ownedArtifacts)) {
          game.ownedArtifacts = data.ownedArtifacts.filter(id => ARTIFACTS.some(a => a.id === id));
        }
        if (data.rodArtifacts && typeof data.rodArtifacts === 'object') {
          game.rodArtifacts = data.rodArtifacts;
        }
        if (typeof data.trophyTokens === 'number') {
          game.trophyTokens = Math.max(0, Math.floor(data.trophyTokens));
        }
        if (Array.isArray(data.unlockedSkins)) {
          game.unlockedSkins = data.unlockedSkins.filter(id => REWARD_SKINS.some(s => s.id === id) || HOUSE_COLLECTIBLES.some(c => c.id === id));
        }
        if (data.equippedSkins && typeof data.equippedSkins === 'object') {
          game.equippedSkins = { hat: null, shirt: null, pants: null, shoes: null, rod: null, lure: null, boat: null, ...data.equippedSkins };
          if (tex.rebuildHeroTextures && (game.equippedSkins.hat || game.equippedSkins.shirt || game.equippedSkins.pants || game.equippedSkins.shoes)) {
            tex.rebuildHeroTextures(tex, game.equippedSkins);
          }
        }
        if (Array.isArray(data.houseCollectibles)) {
          game.houseCollectibles = data.houseCollectibles.filter(id => HOUSE_COLLECTIBLES.some(c => c.id === id));
        }
        if (data.golemAwakened) {
          game.golemEvent = {
            phase: 'AWAKENED', t: 0, leverAngle: 0.58, gearAngle: 6.28,
            energySeq: 4, energyProgress: 1, doorOpen: 1, riseT: 1,
            headLift: 1, eyeGlow: 1, corePulse: 0.9, poseT: 1,
            runeGlow: 0.9, dustTimer: 0, waveTimer: 0, surgeStep: 3, boltTimer: 0,
            _fractured: true, _fractured2: true, _revealBolt: true
          };
        }
        if (data.campaign && typeof data.campaign === 'object') {
          Object.keys(game.campaign).forEach(k => {
            if (typeof data.campaign[k] === 'boolean') game.campaign[k] = data.campaign[k];
          });
        }
        if (data.pastFragments && typeof data.pastFragments === 'object') {
          const validIds = new Set(PAST_FRAGMENTS.map(f => f.id));
          const inst = Array.isArray(data.pastFragments.installed)
            ? Array.from(new Set(data.pastFragments.installed.filter(id => validIds.has(id))))
            : [];
          const fnd = Array.isArray(data.pastFragments.found)
            ? Array.from(new Set([...inst, ...data.pastFragments.found.filter(id => validIds.has(id))]))
            : [...inst];
          game.pastFragments = {
            found: fnd,
            installed: inst,
            lastDeliveredId: validIds.has(data.pastFragments.lastDeliveredId) ? data.pastFragments.lastDeliveredId : null
          };
        }
        // Backwards-compatible migration for legacy saves
        const legacyProgress = data.biome === 'sunken_bell' || game.storyStep >= 1 || game.pastFragments.found.length > 0;
        game.arkIntroDone = typeof data.arkIntroDone === 'boolean' ? data.arkIntroDone : legacyProgress;
        game.woodBoatRepaired = typeof data.woodBoatRepaired === 'boolean' ? data.woodBoatRepaired : legacyProgress;
        game.woodPlanks = typeof data.woodPlanks === 'number'
          ? Math.max(0, Math.min(WOOD_PLANKS_NEEDED, Math.floor(data.woodPlanks)))
          : (game.woodBoatRepaired ? WOOD_PLANKS_NEEDED : 0);
        game.oldWood = typeof data.oldWood === 'number' ? Math.max(0, Math.floor(data.oldWood)) : 0;
        game.collectedWoodSpots = Array.isArray(data.collectedWoodSpots)
          ? Array.from(new Set(data.collectedWoodSpots.filter(i => Number.isInteger(i) && i >= 0 && i < OLD_WOOD_SPOTS.length)))
          : [];
        game.houseLv = typeof data.houseLv === 'number' ? Math.max(0, Math.floor(data.houseLv)) : 0;
        game.houseFrameFishId = (typeof data.houseFrameFishId === 'string' && SPECIES.some(s => s.id === data.houseFrameFishId))
          ? data.houseFrameFishId
          : null;
        game.octopusBossDefeated = Boolean(data.octopusBossDefeated);
        game.grottoFactoryPowered = Boolean(data.grottoFactoryPowered);
        game.grottoCrystals = typeof data.grottoCrystals === 'number' ? Math.max(0, Math.floor(data.grottoCrystals)) : 0;
        game.grottoIron = typeof data.grottoIron === 'number' ? Math.max(0, Math.floor(data.grottoIron)) : 0;
        game.collectedGrottoSpots = Array.isArray(data.collectedGrottoSpots)
          ? Array.from(new Set(data.collectedGrottoSpots.filter(i => Number.isInteger(i) && i >= 0 && i < GROTTO_CRYSTAL_SPOTS.length)))
          : [];
        game.inHouse = false;
        if (typeof data.unlockedCluePacks === 'number') {
          game.unlockedCluePacks = Math.max(0, Math.min(FRAGMENT_CLUE_PACKS.length, Math.floor(data.unlockedCluePacks)));
        } else if (game.pastFragments.found.length > 0) {
          const maxStage = game.pastFragments.found.reduce((mx, id) => {
            const fr = PAST_FRAGMENTS.find(f => f.id === id);
            return Math.max(mx, fr ? fr.stage : 0);
          }, 0);
          game.unlockedCluePacks = maxStage >= 10 ? 4 : (maxStage >= 7 ? 3 : (maxStage >= 4 ? 2 : (maxStage >= 1 ? 1 : 0)));
        }
        game.canyonBoatMode = Boolean(data.canyonBoatMode) && game.woodBoatRepaired;
        if (game.storyStep >= 7) game.campaign.sonarCalibrated = true;
        if (game.storyStep >= 10) game.campaign.chronicleDone = true;
        const grottoUnlocked = getInstalledBoatStage() >= PAST_FRAGMENTS.length && Boolean(data.octopusBossDefeated);
        game.biome = (data.biome === 'celestial_grotto' && grottoUnlocked)
          ? 'celestial_grotto'
          : ((data.biome === 'sunken_bell' && game.woodBoatRepaired) ? 'sunken_bell' : 'canyon');
        if (typeof data.boatX === 'number' && typeof data.boatZ === 'number') {
          const bb = isCelestialGrotto()
            ? BIOMES.celestial_grotto.boatBounds
            : (isSanctuary() ? BIOMES.sunken_bell.boatBounds : BIOMES.canyon.boatBounds);
          game.boat.x = Math.max(bb.minX, Math.min(bb.maxX, data.boatX));
          game.boat.z = Math.max(bb.minZ, Math.min(bb.maxZ, data.boatZ));
        } else {
          game.boat.x = isCelestialGrotto() ? 7.4 : (isSanctuary() ? 8.8 : BOAT_POS.x);
          game.boat.z = isCelestialGrotto() ? 9.4 : (isSanctuary() ? 10.6 : BOAT_POS.z);
        }
        if (typeof data.boatYaw === 'number') game.boat.yaw = data.boatYaw;
        if (typeof data.selectedBoatId === 'string' && data.selectedBoatId) {
          game.selectedBoatId = data.selectedBoatId;
        } else {
          game.selectedBoatId = isTurbineBoatComplete() ? 'twin_turbine' : 'wood_starter';
        }
        if (window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager) {
          window.WildApp.Boats.boatManager.getActiveInstance({ game, audio: Audio });
        }
        if (isCelestialGrotto()) {
          game.canyonBoatMode = true;
          game.player.x = game.boat.x;
          game.player.y = 0.24;
          game.player.z = game.boat.z;
          game.rodEquipped = false;
          if (game.aim) {
            game.aim.x = Math.max(-20.5, Math.min(16.5, game.boat.x - 4.2));
            game.aim.z = Math.max(-16.5, Math.min(14.5, game.boat.z - 3.2));
          }
        } else if (isSanctuary()) {
          game.canyonBoatMode = false;
          game.player.x = game.boat.x;
          game.player.y = 0.24;
          game.player.z = game.boat.z;
          game.rodEquipped = true;
          if (game.aim) {
            game.aim.x = Math.max(-23.0, Math.min(16.0, game.boat.x - 4.2));
            game.aim.z = Math.max(-19.5, Math.min(15.5, game.boat.z));
          }
        } else if (game.canyonBoatMode) {
          game.player.x = game.boat.x;
          game.player.y = 0.24;
          game.player.z = game.boat.z;
          game.rodEquipped = false;
        } else if (game.arkIntroDone) {
          game.player.x = 1.65; game.player.y = 0.54; game.player.z = 0.05;
          game.rodEquipped = true;
        }
        if (data.bestiary && typeof data.bestiary === 'object') {
          game.bestiary = data.bestiary;
        }
        const allOrders = [...STORY_CONTRACTS, ...ORDER_POOL];
        if (data.order && typeof data.order === 'object' && allOrders.some(o => o.id === data.order.id)) {
          game.order = {
            id: data.order.id,
            prog: Math.max(0, Math.floor(data.order.prog || 0)),
            done: !!data.order.done
          };
        }
        if (game.storyStep === 6 && !STORY_CONTRACTS.some(o => o.id === game.order.id)) {
          game.order = { id: 'c7_sonar', prog: 0, done: false };
        }
        if (game.order.id === 'c5_golem' && game.golemEvent.phase === 'AWAKENED') {
          game.order.prog = 1;
          game.order.done = true;
        }
        syncCampaignOrderProgress(null, true);
        if (Array.isArray(data.bucket)) {
          game.bucket = data.bucket.map(b => {
            const sp = SPECIES.find(s => s.id === b.spId);
            if (!sp) return null;
            return {
              sp, tex: sp.tex, cm: b.cm || sp.avgCm || sp.baseCm, kg: b.kg || sp.baseKg,
              grade: b.grade || 'Normal', badge: b.badge || sp.type,
              val: b.val || sp.val, scaleMult: b.scaleMult || 1.0
            };
          }).filter(Boolean);
        }
        if (window.WildApp && window.WildApp.TownGrid && typeof window.WildApp.TownGrid.hydrateTownState === 'function') {
          game.townState = window.WildApp.TownGrid.hydrateTownState(data.townState);
        }
        if (window.WildApp && window.WildApp.TownCatalog && typeof window.WildApp.TownCatalog.syncAllTownCatalogBuildings === 'function') {
          window.WildApp.TownCatalog.syncAllTownCatalogBuildings(game);
        }
        ensureFloatingPlanks();
      } catch (e) {}
    }
    function resetSaveProgress() {
      try { if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY); } catch (e) {}
      game.biome = 'canyon';
      game.canyonBoatMode = false;
      game.selectedBoatId = 'wood_starter';
      if (window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager) {
        window.WildApp.Boats.boatManager.stopRuntimeEffects({ game, audio: Audio });
        window.WildApp.Boats.boatManager.selectBoat('wood_starter', { game, audio: Audio });
      }
      if (window.WildApp && window.WildApp.TownGrid && typeof window.WildApp.TownGrid.createInitialTownGridState === 'function') {
        game.townState = window.WildApp.TownGrid.createInitialTownGridState();
      }
      if (window.WildApp && window.WildApp.TownCatalog && typeof window.WildApp.TownCatalog.syncAllTownCatalogBuildings === 'function') {
        window.WildApp.TownCatalog.syncAllTownCatalogBuildings(game);
      }
      game.passageCooldown = 0;
      game.arkIntroDone = false;
      game.woodPlanks = 0;
      game.woodBoatRepaired = false;
      game.oldWood = 0;
      game.collectedWoodSpots = [];
      game.houseLv = 0;
      game.houseFrameFishId = null;
      game.octopusBossDefeated = false;
      game.grottoFactoryPowered = false;
      game.grottoCrystals = 0;
      game.grottoIron = 0;
      game.collectedGrottoSpots = [];
      game.inHouse = false;
      const hoEl = document.getElementById('houseOverlay');
      if (hoEl) hoEl.classList.add('hidden');
      const hpEl = document.getElementById('houseFramePicker');
      if (hpEl) hpEl.classList.add('hidden');
      game.unlockedCluePacks = 0;
      game.floatingPlanks = [];
      game.boat.x = BOAT_POS.x; game.boat.z = BOAT_POS.z; game.boat.vx = 0; game.boat.vz = 0;
      game.boat.speed = 0; game.boat.yaw = Math.PI * 0.5;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = ENTRANCE_POS.x; game.player.y = ENTRANCE_POS.y; game.player.z = ENTRANCE_POS.z;
      game.player.dirX = -1; game.player.dirZ = 0; game.player.viewDir = 'SIDE';
      game.player.rodDrawTimer = 0; game.player.missReactTimer = 0;
      game.player.techPoseTimer = 0; game.player.techPose = null;
      game.player.jumpCritPoseTimer = 0; game.player.battleLean = 0; game.player.castElapsed = 0;
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      game.rodEquipped = false;
      if (game.aim) { game.aim.x = -5.5; game.aim.z = 0; }
      game.coins = 0;
      game.xp = 0;
      game.rankLv = 1;
      game.storyStep = 0;
      game.claimedMilestones = [];
      setTimePhase('DAY', true);
      game.bucket = [];
      game.upgrades = { bucketLv: 0, reelLv: 0, lineLv: 0, lureLv: 0, valueLv: 0 };
      game.materials = { coffee_beans: 0, frontier_herbs: 0, ether_salt: 0 };
      game.pantry = {};
      game.campBuff = null;
      game.rods.forEach(r => { r.owned = (r.id === 'bamboo'); });
      game.equippedRod = game.rods[0];
      game.lures.forEach(l => { l.owned = (l.id === 'popper' || l.id === 'minnow'); });
      game.equippedLure = game.lures[1];
      game.bestiary = {};
      game.order = { id: STORY_CONTRACTS[0].id, prog: 0, done: false };
      game.golemEvent = {
        phase: 'DORMANT', t: 0, leverAngle: -0.58, gearAngle: 0,
        energySeq: 0, energyProgress: 0, doorOpen: 0, riseT: 0,
        headLift: 0, eyeGlow: 0, corePulse: 0.15, poseT: 0,
        runeGlow: 0.15, dustTimer: 0, waveTimer: 0, surgeStep: 0, boltTimer: 0,
        _fractured: false, _fractured2: false, _revealBolt: false
      };
      game.bellEvent = { phase: 'IDLE', t: 0, swayAmp: 0, cooldown: 0, ringPulseTimer: 0 };
      game.campaign = {
        c7Riscafio: false, c7Cascudo: false, sonarCalibrated: false,
        c8TrackedGlint: false,
        vesperMet: false, ruinSteleRead: false, amberClueFound: false, c9AmberCaught: false,
        bellRung: false, c10SovereignCaught: false, chronicleDone: false
      };
      game.pastFragments = { found: [], installed: [], lastDeliveredId: null };
      game.inEchoId = null;
      game.shipyardFocus = { active: false, timer: 0, total: 0, isFinal: false, revTimer: 0, rotorAngle: 0, popTimer: 0, popStage: 0, sparkTimer: 0 };
      game.legendary = { cooldown: 11 + Math.random() * 8, rippleTimer: 0 };
      game.waterSigns = [];
      game.waterSignT = 0;
      game.inHotspot = false;
      if (game.state === 'SHOWCASE') { game.state = 'IDLE'; game.showcase.active = false; }
      ensureFloatingPlanks();
      spawnFishes(false);
      updateAimReqPower();
      updateHUD();
      closeModal();
      showBanner('🗑️ Progresso reiniciado! Fale com o Ark (!) no acampamento.', 2.0);
    }
    function isRodUnlocked(idx) {
      if (idx <= 0) return true;
      const prev = game.rods[idx - 1];
      return Boolean(prev && prev.owned);
    }
    function isLureUnlocked(idx) {
      if (idx <= 0) return true;
      const prev = game.lures[idx - 1];
      return Boolean(prev && prev.owned);
    }
    function getFragmentPackIndex(stage) {
      if (stage <= 3) return 1;
      if (stage <= 6) return 2;
      if (stage <= 9) return 3;
      return 4;
    }
    function isFragmentClueUnlocked(frag) {
      if (!frag) return false;
      return (game.unlockedCluePacks || 0) >= getFragmentPackIndex(frag.stage);
    }
    function shouldShowArkBang() {
      if (!game.arkIntroDone) return true;
      if (!game.woodBoatRepaired && game.woodPlanks >= WOOD_PLANKS_NEEDED) return true;
      if (getCarriedFragments().length > 0) return true;
      return false;
    }
    function buyCluePack(packNum) {
      const def = FRAGMENT_CLUE_PACKS.find(p => p.pack === packNum);
      if (!def) return false;
      if (game.unlockedCluePacks >= packNum) return false;
      if (packNum !== game.unlockedCluePacks + 1) {
        Audio.playErrorBeep();
        showBanner(`🔒 Compre antes o Lote ${packNum - 1} de pistas!`, 1.6);
        return false;
      }
      const price = getShopPrice(def.price);
      if (game.coins < price) {
        Audio.playErrorBeep();
        showBanner(`🪙 Precisa de ${price} moedas para o ${def.title}!`, 1.5);
        return false;
      }
      game.coins -= price;
      game.unlockedCluePacks = packNum;
      if (Audio.playSonarCalibrate) Audio.playSonarCalibrate();
      else Audio.playUpgradeBuy();
      Audio.playRobotReaction('cheer');
      game.robotAnim.cheerT = 1.5;
      flashVignette('#c084fc', 0.36);
      spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 14, [0.92, 0.72, 1.0], 2.7, 'star');
      showBanner(`🗺️ ${def.title} desbloqueado! Novos Fragmentos do Passado surgiram no mapa!`, 2.6);
      saveProgress();
      updateHUD();
      return true;
    }
    function ensureFloatingPlanks() {
      if (game.woodBoatRepaired || game.woodPlanks >= WOOD_PLANKS_NEEDED) {
        game.floatingPlanks = [];
        return;
      }
      const need = Math.min(3, WOOD_PLANKS_NEEDED - game.woodPlanks);
      while (game.floatingPlanks.length > need) game.floatingPlanks.pop();
      let tries = 0;
      while (game.floatingPlanks.length < need && tries < 24) {
        tries++;
        const sp = PLANK_SPOTS[(game.floatingPlanks.length + tries) % PLANK_SPOTS.length];
        const px = sp.x + (Math.random() - 0.5) * 0.55;
        const pz = sp.z + (Math.random() - 0.5) * 0.55;
        if (game.floatingPlanks.some(p => Math.hypot(p.x - px, p.z - pz) < 1.15)) continue;
        game.floatingPlanks.push({
          id: `plank_${Date.now()}_${tries}_${Math.floor(Math.random() * 999)}`,
          x: px, z: pz, rot: Math.random() * Math.PI * 2, phase: Math.random() * Math.PI * 2
        });
      }
    }
    function getFloatingPlankAt(x, z) {
      if (isSanctuary() || game.woodBoatRepaired || game.woodPlanks >= WOOD_PLANKS_NEEDED) return null;
      for (let i = 0; i < game.floatingPlanks.length; i++) {
        const pl = game.floatingPlanks[i];
        if (Math.hypot(x - pl.x, z - pl.z) <= 1.48) return pl;
      }
      return null;
    }
    function awardWoodPlank(wx = game.lure.x, wz = game.lure.z, source = 'drift') {
      if (game.woodBoatRepaired || game.woodPlanks >= WOOD_PLANKS_NEEDED) return false;
      game.woodPlanks = Math.min(WOOD_PLANKS_NEEDED, (game.woodPlanks || 0) + 1);
      if (Audio.playClueChime) Audio.playClueChime();
      else Audio.playUiBlip(820);
      spawnSplashBurst(wx, 0.12, wz, 10, [1.0, 0.84, 0.36], 2.2, 'star');
      flashVignette('#f59e0b', 0.25);
      const done = game.woodPlanks >= WOOD_PLANKS_NEEDED;
      showBanner(
        done
          ? `🪵 Tábua de Madeira (${game.woodPlanks}/${WOOD_PLANKS_NEEDED})! Todas coletadas — leve ao Ark (!) para reparar o barco!`
          : `🪵 Pescou Tábua de Madeira! (${game.woodPlanks}/${WOOD_PLANKS_NEEDED} p/ reparar o barco)`,
        2.6
      );
      ensureFloatingPlanks();
      saveProgress();
      updateHUD();
      return true;
    }
    function collectFloatingPlank(plank) {
      if (!plank) return false;
      game.floatingPlanks = game.floatingPlanks.filter(p => p !== plank);
      return awardWoodPlank(plank.x, plank.z, 'drift');
    }
    function deliverWoodPlanks() {
      if (game.woodBoatRepaired) return false;
      if ((game.woodPlanks || 0) < WOOD_PLANKS_NEEDED) {
        Audio.playErrorBeep();
        showBanner(`🪵 Faltam ${WOOD_PLANKS_NEEDED - (game.woodPlanks || 0)} tábua(s) de madeira! Pesque as tábuas perto do píer.`, 1.8);
        return false;
      }
      game.woodBoatRepaired = true;
      game.arkIntroDone = true;
      game.floatingPlanks = [];
      grantXp(90, 'wood_boat_repair');
      initGameAudio();
      if (Audio.playBoatAssemble) Audio.playBoatAssemble(4, false);
      else Audio.playUpgradeBuy();
      Audio.playRobotTalk();
      game.robotAnim.cheerT = 2.0;
      flashVignette('#facc15', 0.45);
      triggerImpactFlash('gold', 0.45);
      spawnSplashBurst(BOAT_POS.x, BOAT_POS.y + 0.55, BOAT_POS.z, 20, [1.0, 0.88, 0.34], 2.8, 'star');
      spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [0.45, 0.96, 1.0], 2.4, 'star');
      showBanner('⛵ BARCO DE MADEIRA REPARADO! Embarque no píer sul para navegar na Área 1.0 e seguir ao sul rumo à Área 1.1!', 3.8);
      saveProgress();
      updateHUD();
      return true;
    }
    function boardCanyonBoat() {
      if (isSanctuary() || game.canyonBoatMode) return false;
      if (!game.woodBoatRepaired) {
        Audio.playErrorBeep();
        showBanner(`🪵 Barco de Madeira danificado! Pesque e entregue 4 tábuas ao Ark (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}).`, 2.2);
        return false;
      }
      game.canyonBoatMode = true;
      game.rodEquipped = false;
      game.passageCooldown = 1.2;
      game.boat.x = -0.65; game.boat.y = 0.08; game.boat.z = BOAT_POS.z;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
      game.boat.yaw = Math.PI * 0.5;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = game.boat.x; game.player.y = 0.24; game.player.z = game.boat.z;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      const bm = window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager;
      const activePref = bm ? bm.getActivePrefab({ game, audio: Audio }) : null;
      if (activePref && activePref.audio && activePref.audio.accelBurst && activePref.audio.accelBurst.enabled && Audio.playBoatAccelBurst) {
        Audio.playBoatAccelBurst(0.65, false, 0);
      } else {
        Audio.playBoatOarStroke();
      }
      const bTitle = activePref ? `${activePref.icon} ${activePref.name}` : '⛵ Barco';
      showBanner(`${bTitle} na Área 1.0! Use WASD/clique na água • Navegue ao SUL para a Área 1.1 ou [Q] para pescar.`, 2.6);
      saveProgress();
      updateHUD();
      return true;
    }
    function disembarkCanyonBoat() {
      if (!game.canyonBoatMode) return false;
      game.canyonBoatMode = false;
      game.rodEquipped = false;
      const bm = window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager;
      if (bm) bm.stopRuntimeEffects({ game, audio: Audio });
      game.boat.x = BOAT_POS.x; game.boat.z = BOAT_POS.z;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      const dest = clampPlayerPos(BOAT_DOCK_SIDE.x, BOAT_DOCK_SIDE.z);
      game.player.x = dest.x; game.player.z = dest.z; game.player.y = getTerrainY(dest.x, dest.z);
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      Audio.playFootstep(true);
      const activePref = bm ? bm.getActivePrefab({ game, audio: Audio }) : null;
      showBanner(`⚓ Atracou ${activePref ? activePref.name : 'a embarcação'} e desembarcou no píer sul!`, 1.8);
      saveProgress();
      updateHUD();
      return true;
    }
    function openArkIntroModal() {
      initGameAudio();
      Audio.playRobotTalk();
      game.robotAnim.waveT = 1.6;
      game.arkIntroDone = true;
      ensureFloatingPlanks();
      saveProgress();
      updateHUD();
      const html = `
        <div class="shop-counter-bar">
          <span><b>"Bip-bop! Bem-vindo à Área 1.0 — Deserto de Filgaia!"</b></span>
          <span class="rod-meta">Sou o <b>Ark</b>, mecânico do acampamento. Aqui você pesca no píer usando <b>[Q]</b> para sacar a vara, <b>Espaço / clique na água</b> para arremessar e as técnicas <b>W / A / S / D</b> no ritmo da barra <b>SINC</b>!</span>
          <span class="rod-meta">🪵 <b>Primeira Missão — Reparar o Barco de Madeira:</b> nosso barco no píer sul está quebrado. Vá até o píer e <b>pesque 4 Tábuas de Madeira</b> (há tábuas boiando bem perto da margem e peixes também trazem madeira!). Traga as 4 tábuas para eu consertar o barco e liberar a navegação até a <b>Área 1.1</b>!</span>
        </div>`;
      showSimpleModal('🤖 Ark — Boas-vindas a Filgaia', 'ÁREA 1.0 • INTRODUÇÃO', html, [
        { label: '⚙️ Ver Oficina do Ark', fn: () => { closeModal(); openRobotShop('upgrades', true); } },
        { label: '🪵 Ir pescar 4 Tábuas!', primary: true, fn: () => { closeModal(); showBanner('🪵 Vá até o píer, saque a vara [Q] e pesque 4 Tábuas de Madeira!', 2.6); } }
      ]);
      drawRobotPortrait();
      document.getElementById('modalPortrait').classList.remove('hidden');
    }
    function isFragmentFound(id) {
      return game.pastFragments.found.includes(id);
    }
    function isFragmentInstalled(id) {
      return game.pastFragments.installed.includes(id);
    }
    function getInstalledBoatStage() {
      return game.pastFragments.installed.length;
    }
    function getCarriedFragments() {
      return PAST_FRAGMENTS.filter(f => isFragmentFound(f.id) && !isFragmentInstalled(f.id));
    }
    function isTurbineBoatComplete() {
      return getInstalledBoatStage() >= PAST_FRAGMENTS.length;
    }
    function getEchoDetectRadius() {
      return getInstalledBoatStage() >= 3 ? 2.15 : 1.75;
    }
    function isFragmentConditionMet(frag) {
      if (!frag || frag.biome !== game.biome) return false;
      if (isFragmentFound(frag.id)) return false;
      if (!isFragmentClueUnlocked(frag)) return false;
      if (!frag.phases && !frag.weather) return true;
      const ph = getTimePhase();
      const w = game.weather ? game.weather.type : 'CLEAR';
      const phOk = frag.phases ? frag.phases.includes(ph) : false;
      const wOk = frag.weather ? frag.weather.includes(w) : false;
      return phOk || wOk;
    }
    function getActiveWaterEchoes() {
      return PAST_FRAGMENTS.filter(f => f.mode === 'fish' && isFragmentConditionMet(f));
    }
    function getActiveExploreRelics() {
      return PAST_FRAGMENTS.filter(f => f.mode === 'explore' && f.biome === game.biome && !isFragmentFound(f.id) && isFragmentClueUnlocked(f));
    }
    function getEchoAt(x, z) {
      const r = getEchoDetectRadius();
      const list = getActiveWaterEchoes();
      let best = null, bestD = r;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const d = Math.hypot(x - f.spot.x, z - f.spot.z);
        if (d <= bestD) { bestD = d; best = f; }
      }
      return best;
    }
    function collectPastFragment(fragId, source = 'fish') {
      const frag = PAST_FRAGMENTS.find(f => f.id === fragId);
      if (!frag || isFragmentFound(frag.id)) return null;
      game.pastFragments.found.push(frag.id);
      if (Audio.playFragmentFound) Audio.playFragmentFound();
      else Audio.playClueChime();
      flashVignette('#c084fc', 0.42);
      triggerImpactFlash('gold', 0.40);
      const sx = source === 'explore' ? frag.spot.x : game.lure.x;
      const sy = source === 'explore' ? (frag.spot.y || 0.6) + 0.4 : 0.25;
      const sz = source === 'explore' ? frag.spot.z : game.lure.z;
      spawnSplashBurst(sx, sy, sz, 16, [0.95, 0.78, 1.0], 2.9, 'star');
      spawnSplashBurst(sx, sy + 0.15, sz, 10, [1.0, 0.88, 0.30], 2.4, 'star');
      const carryCnt = getCarriedFragments().length;
      showBanner(`🏺 FRAGMENTO DO PASSADO: ${frag.icon} ${frag.name}! Leve ao Ark (${carryCnt} na bolsa)`, 3.2);
      saveProgress();
      updateHUD();
      return frag;
    }
    function startShipyardFocus(durationSec = 2.6, isFinal = false, revSec = 0) {
      if (!game.savedCam && isCanyon()) {
        saveCamSnapshot();
      }
      game.shipyardFocus.active = true;
      game.shipyardFocus.timer = durationSec;
      game.shipyardFocus.total = durationSec;
      game.shipyardFocus.isFinal = isFinal;
      if (revSec > 0) game.shipyardFocus.revTimer = Math.max(game.shipyardFocus.revTimer, revSec);
    }
    function deliverPastFragments(silentCam = false) {
      const carried = getCarriedFragments();
      if (!carried.length) return { delivered: [], stage: getInstalledBoatStage(), isFinal: false };
      const prevStage = getInstalledBoatStage();
      carried.forEach(f => {
        if (!isFragmentInstalled(f.id)) game.pastFragments.installed.push(f.id);
        game.pastFragments.lastDeliveredId = f.id;
      });
      const newStage = getInstalledBoatStage();
      const isFinal = newStage >= PAST_FRAGMENTS.length;
      const hitM3 = prevStage < 3 && newStage >= 3;
      const hitM6 = prevStage < 6 && newStage >= 6;
      const xpReward = carried.length * 45 + (isFinal ? 250 : 0);
      grantXp(xpReward, 'shipyard');

      initGameAudio();
      if (Audio.playBoatAssemble) Audio.playBoatAssemble(newStage, isFinal);
      else Audio.playUpgradeBuy();
      Audio.playRobotTalk();
      game.robotAnim.cheerT = isFinal ? 2.8 : 1.8;
      game.shipyardFocus.popTimer = 1.25;
      game.shipyardFocus.popStage = newStage;
      if (hitM6) game.shipyardFocus.revTimer = Math.max(game.shipyardFocus.revTimer, 1.8);
      if (isFinal) game.shipyardFocus.revTimer = 3.8;

      flashVignette(isFinal ? '#facc15' : '#38bdf8', isFinal ? 0.55 : 0.36);
      triggerImpactFlash(isFinal ? 'gold' : 'cyan', isFinal ? 0.65 : 0.35);
      spawnSplashBurst(SHIPYARD_POS.x, SHIPYARD_POS.y + 0.85, SHIPYARD_POS.z, isFinal ? 26 : 16, [1.0, 0.86, 0.32], 3.2, 'star');
      spawnSplashBurst(SHIPYARD_POS.x, SHIPYARD_POS.y + 0.70, SHIPYARD_POS.z, 12, [0.35, 0.96, 1.0], 2.5, 'star');
      spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 10, [1.0, 0.90, 0.38], 2.3, 'star');

      let msg = `🔧 Ark instalou ${carried.length} peça${carried.length > 1 ? 's' : ''} no Barco Turbina (${newStage}/10)!`;
      if (isFinal) {
        game.selectedBoatId = 'twin_turbine';
        if (window.WildApp && window.WildApp.Boats && window.WildApp.Boats.boatManager) {
          window.WildApp.Boats.boatManager.selectBoat('twin_turbine', { game, audio: Audio });
        }
        msg = '🚀 BARCO ESCALADOR DE CACHOEIRA 10/10 COMPLETO! As 2 turbinas estão prontas para a Gruta Celestial!';
      } else if (hitM6) {
        msg = `⚡ Marco 6/10! 2ª Turbina instalada + Oficina iluminada & ignição-teste (${newStage}/10)!`;
      } else if (hitM3) {
        msg = `📡 Marco 3/10! Proa reforçada + Radar de Ecos calibrado na água (${newStage}/10)!`;
      }
      showBanner(msg, isFinal ? 4.2 : 2.8);
      saveProgress();
      updateHUD();

      if (!silentCam && isCanyon()) {
        closeModal();
        startShipyardFocus(isFinal ? 3.6 : 2.3, isFinal, isFinal ? 3.6 : (hitM6 ? 1.8 : 0));
      }
      return { delivered: carried.map(c => c.id), stage: newStage, isFinal };
    }
    function triggerTurbineTest(withCam = true) {
      const st = getInstalledBoatStage();
      if (st < 6) {
        Audio.playErrorBeep();
        showBanner('⚙️ Instale ao menos 6 peças (as 2 turbinas) para testar a ignição!', 1.8);
        return false;
      }
      initGameAudio();
      const isFull = st >= PAST_FRAGMENTS.length;
      if (Audio.playTurbineRev) Audio.playTurbineRev(isFull ? 1.15 : 0.65);
      Audio.playRobotReaction('cheer');
      game.robotAnim.cheerT = 1.6;
      game.shipyardFocus.revTimer = isFull ? 3.2 : 1.9;
      game.shakeTimer = isFull ? 0.42 : 0.20;
      game.shakePower = isFull ? 0.09 : 0.04;
      spawnSplashBurst(SHIPYARD_POS.x, SHIPYARD_POS.y + 0.72, SHIPYARD_POS.z, 18, [0.42, 0.96, 1.0], 3.1, 'star');
      showBanner(
        isFull
          ? '🔥 TURBINAS DUPLAS EM POTÊNCIA MÁXIMA! Barco pronto para escalar a cachoeira rumo à Gruta Celestial!'
          : `⚡ Ignição-teste do estaleiro (${st}/10)! Faltam ${10 - st} peça(s) para potência total.`,
        2.6
      );
      if (withCam && isCanyon()) {
        closeModal();
        startShipyardFocus(isFull ? 3.0 : 2.0, isFull, isFull ? 3.0 : 1.9);
      }
      return true;
    }
    function buildBoatBlueprintSvg(stageCount) {
      const on = idx => stageCount >= idx;
      const stStyle = (idx, fillOn, strokeOn) => on(idx)
        ? `fill="${fillOn}" stroke="${strokeOn}" stroke-width="1.6"`
        : `fill="rgba(15,23,42,0.45)" stroke="rgba(148,163,184,0.42)" stroke-width="1.2" stroke-dasharray="3 2"`;
      return `<svg class="boat-blueprint-svg" viewBox="0 0 180 116" xmlns="http://www.w3.org/2000/svg">
        <!-- Grid lines -->
        <line x1="12" y1="58" x2="168" y2="58" stroke="rgba(56,189,248,0.16)" stroke-dasharray="3 3"/>
        <line x1="90" y1="8" x2="90" y2="108" stroke="rgba(56,189,248,0.16)" stroke-dasharray="3 3"/>
        <!-- Stage 9: Climbing Stabilizer Fins -->
        <polygon points="108,33 130,22 135,34 114,40" ${stStyle(9, '#d97706', '#fde047')}/>
        <polygon points="108,83 130,94 135,82 114,76" ${stStyle(9, '#d97706', '#fde047')}/>
        <!-- Stage 5: Port Metallic Turbine -->
        <rect x="44" y="12" width="46" height="17" rx="4" ${stStyle(5, '#64748b', '#e2e8f0')}/>
        <!-- Stage 6: Starboard Metallic Turbine -->
        <rect x="44" y="87" width="46" height="17" rx="4" ${stStyle(6, '#64748b', '#e2e8f0')}/>
        <!-- Stage 7: Twin Spinning Rotors -->
        <line x1="40" y1="15" x2="40" y2="26" ${stStyle(7, 'none', '#38bdf8')}/>
        <line x1="40" y1="90" x2="40" y2="101" ${stStyle(7, 'none', '#38bdf8')}/>
        <circle cx="88" cy="20.5" r="4" ${stStyle(7, '#38bdf8', '#e0f2fe')}/>
        <circle cx="88" cy="95.5" r="4" ${stStyle(7, '#38bdf8', '#e0f2fe')}/>
        <!-- Stage 2: Wooden Curved Hull -->
        <path d="M 38 35 L 116 35 Q 146 37 160 58 Q 146 79 116 81 L 38 81 Z" ${stStyle(2, '#92400e', '#fbbf24')}/>
        <!-- Stage 1: Fossil Cedar Keel -->
        <rect x="44" y="54" width="102" height="8" rx="3" ${stStyle(1, '#b45309', '#fde68a')}/>
        <!-- Stage 3: Bronze Waterfall Prow -->
        <polygon points="140,42 167,58 140,74 147,58" ${stStyle(3, '#d97706', '#fef08a')}/>
        <!-- Stage 4: Helm & Rudder -->
        <rect x="24" y="53" width="14" height="10" rx="2" ${stStyle(4, '#b45309', '#facc15')}/>
        <circle cx="118" cy="58" r="8" ${stStyle(4, '#78350f', '#fde047')}/>
        <!-- Stage 8: Boiler & Copper Pipes -->
        <line x1="67" y1="29" x2="67" y2="87" ${stStyle(8, 'none', '#f59e0b')}/>
        <circle cx="67" cy="58" r="13" ${stStyle(8, '#475569', '#fbbf24')}/>
        <!-- Stage 9: Amber Headlamp -->
        <circle cx="163" cy="58" r="4" ${stStyle(9, '#fde047', '#ffffff')}/>
        <!-- Stage 10: Aether Core & Twin Thruster Glow -->
        <polygon points="67,49 75,58 67,67 59,58" ${stStyle(10, '#22d3ee', '#fef08a')}/>
        <polygon points="43,15 31,20.5 43,26" ${stStyle(10, '#38bdf8', '#fef08a')}/>
        <polygon points="43,90 31,95.5 43,101" ${stStyle(10, '#38bdf8', '#fef08a')}/>
      </svg>`;
    }
    function openShipyardModal() {
      openRobotShop('boat', false);
    }
    function isCartographerPresent() {
      const ph = getTimePhase();
      return isCanyon() && (ph === 'NIGHT' || ph === 'DUSK');
    }
    function syncCampaignOrderProgress(cd = null, silent = false) {
      if (!game.order) return;
      const def = getCurrentOrderDef();
      const wasDone = !!game.order.done;
      if (def.id === 'c7_sonar') {
        if (cd && cd.sp.id === 'riscafio') game.campaign.c7Riscafio = true;
        if (cd && cd.sp.id === 'cascudo_campanario') game.campaign.c7Cascudo = true;
        game.order.prog = (game.campaign.c7Riscafio ? 1 : 0) + (game.campaign.c7Cascudo ? 1 : 0);
        game.order.done = game.order.prog >= 2;
      } else if (def.id === 'c9_ambar') {
        if (cd && cd.sp.id === 'coroa_de_ambar') game.campaign.c9AmberCaught = true;
        game.order.prog = (game.campaign.amberClueFound ? 1 : 0) + (game.campaign.c9AmberCaught ? 1 : 0);
        game.order.done = game.order.prog >= 2;
      } else if (def.id === 'c10_soberano') {
        if (cd && cd.sp.id === 'soberano_sino_afogado') game.campaign.c10SovereignCaught = true;
        game.order.prog = (game.campaign.bellRung ? 1 : 0) + (game.campaign.c10SovereignCaught ? 1 : 0);
        game.order.done = game.order.prog >= 2;
      }
      if (!wasDone && game.order.done && !silent) {
        showBanner(`📜 Contrato Cap.${def.cap} pronto! Resgate com o Ark!`, 2.2);
      }
    }
    function discoverAmberClue(source = 'vesper') {
      const hadBoth = Boolean(game.campaign.vesperMet && game.campaign.ruinSteleRead);
      if (source === 'vesper') game.campaign.vesperMet = true;
      else if (source === 'stele') game.campaign.ruinSteleRead = true;
      game.campaign.amberClueFound = true;
      const nowBoth = Boolean(game.campaign.vesperMet && game.campaign.ruinSteleRead);
      if (!hadBoth && nowBoth) {
        grantXp(50, 'lore');
        showBanner('📜 Ambas as pistas do Sino Afogado foram reunidas! (+50 XP)', 2.4);
      }
      syncCampaignOrderProgress(null, false);
      saveProgress();
      updateHUD();
    }
    function summonSovereignAtBell() {
      const sovSp = SPECIES.find(s => s.id === 'soberano_sino_afogado');
      if (!sovSp) return null;
      game.fishes = game.fishes.filter(f => !f.isLegendary || f.sp.id === 'soberano_sino_afogado');
      let sx = -5.2, sz = -3.2;
      for (let attempt = 0; attempt < 16; attempt++) {
        const cx = -6.0 + Math.random() * 1.9;
        const cz = -4.6 + Math.random() * 2.8;
        if (!isSanctuarySpotBlocked(cx, cz, 0.55)) {
          const cl = clampToRiver(cx, cz);
          sx = cl.x; sz = cl.z;
          break;
        }
      }
      const existing = game.fishes.find(f => f.isLegendary && f.sp.id === 'soberano_sino_afogado');
      if (existing) {
        existing.stayTimer = 95;
        existing.fadeAlpha = Math.max(0.55, existing.fadeAlpha || 0.55);
        existing.x = sx; existing.z = sz;
        existing.interest = Math.max(existing.interest || 0, 0.25);
        return existing;
      }
      if (game.fishes.length >= MAX_ACTIVE_FISH) {
        const rmIdx = game.fishes.findIndex(f => !f.isLegendary && f !== game.targetFish && f !== game.stalkFish);
        if (rmIdx >= 0) game.fishes.splice(rmIdx, 1);
      }
      const sovFish = {
        sp: sovSp, x: sx, y: sovSp.y, z: sz, dir: 1,
        isLegendary: true, fadeAlpha: 0.14, stayTimer: 95,
        bellEchoTimer: 7.5, techOk: false, interest: 0.25,
        wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
        habitat: 'ABYSS', roamZone: { ...MICRO_HABITATS.sanctuary.ABYSS.rect }, signTimer: 0.4
      };
      game.fishes.push(sovFish);
      return sovFish;
    }
    function ringSunkenBell(source = 'cast') {
      if (!isSanctuary() || game.state === 'FIGHTING' || game.state === 'SHOWCASE' || game.bellEvent.phase !== 'IDLE') return false;
      const hasSov = game.fishes.some(f => f.isLegendary && f.sp.id === 'soberano_sino_afogado');
      if (game.bellEvent.cooldown > 0 && hasSov) {
        Audio.playSunkenBellToll(118.0, 2.2, 0.08);
        game.bellEvent.swayAmp = 0.22;
        showBanner('🔔 O Soberano já ronda as águas ao redor da Torre do Sino!', 2.0);
        return false;
      }
      saveCamSnapshot();
      game.camRestoreTimer = 0;
      game.state = 'IDLE';
      game.reeling = false;
      game.perfectCast = false;
      game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      resetTechState();
      game.bellEvent = { phase: 'TOLLING', t: 0, swayAmp: 0.44, cooldown: 14, ringPulseTimer: 0 };
      if (Audio.playBellRitualSummon) Audio.playBellRitualSummon();
      else Audio.playSunkenBellToll(98.0, 3.6, 0.12);
      game.shakeTimer = 0.55;
      game.shakePower = 0.14;
      flashVignette('#38bdf8', 0.42);
      triggerImpactFlash('cyan', 0.48);
      game.extraRings.push({ x: BELL_CHIME_POS.x, z: BELL_CHIME_POS.z, life: 1.35, decay: 0.45, scale: 1.85, alpha: 0.95, tint: [0.98, 0.84, 0.34] });
      game.extraRings.push({ x: BELL_TOWER_POS.x, z: BELL_TOWER_POS.z, life: 1.45, decay: 0.42, scale: 2.35, alpha: 0.85, tint: [0.28, 0.92, 1.0] });
      game.extraRings.push({ x: BELL_CHIME_POS.x + 0.3, z: BELL_CHIME_POS.z - 0.3, life: 1.15, decay: 0.56, scale: 1.35, alpha: 0.9, tint: [0.32, 0.98, 0.95] });
      spawnSplashBurst(BELL_CHIME_POS.x, 0.25, BELL_CHIME_POS.z, 14, [0.35, 0.96, 1.0], 2.8, 'star');
      summonSovereignAtBell();
      game.campaign.bellRung = true;
      syncCampaignOrderProgress(null, false);
      saveProgress();
      updateHUD();
      showBanner('🔔 O SINO AFOGADO ECOOU! O Soberano emergiu das profundezas!', 2.8);
      return true;
    }
    function updateBellEvent(dt) {
      const be = game.bellEvent;
      if (!be) return;
      if (be.cooldown > 0) be.cooldown = Math.max(0, be.cooldown - dt);
      if (be.phase === 'TOLLING') {
        be.t += dt;
        be.swayAmp = Math.max(0.05, 0.44 * (1 - be.t / 2.8));
        be.ringPulseTimer -= dt;
        if (be.ringPulseTimer <= 0) {
          be.ringPulseTimer = 0.55;
          game.extraRings.push({
            x: BELL_TOWER_POS.x + (Math.random() - 0.5) * 0.8,
            z: BELL_TOWER_POS.z + (Math.random() - 0.5) * 0.8,
            life: 1.25, decay: 0.48, scale: 2.05, alpha: 0.88, tint: [0.30, 0.92, 1.0]
          });
        }
        if (be.t >= 2.6) {
          be.phase = 'IDLE';
          be.swayAmp = 0;
          game.camRestoreTimer = 1.4;
        }
      }
    }
    function drawCartographerPortrait() {
      const c = document.getElementById('modalPortrait');
      if (!c) return;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 48, 48);
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, 48, 48);
      g.fillStyle = '#1e293b';
      for (let y = 0; y < 48; y += 6) g.fillRect(0, y, 48, 1);
      // Cloak & map tube behind shoulder
      g.fillStyle = '#7c2d12'; g.fillRect(34, 24, 7, 22);
      g.fillStyle = '#d6b47c'; g.fillRect(35, 25, 5, 19);
      g.fillStyle = '#6b5324'; g.fillRect(7, 30, 32, 18);
      g.fillStyle = '#8a6c2f'; g.fillRect(9, 32, 26, 14);
      g.fillStyle = '#1d4ed8'; g.fillRect(12, 27, 22, 6);
      g.fillStyle = '#60a5fa'; g.fillRect(14, 28, 18, 2);
      // Bearded face
      g.fillStyle = '#e8be94'; g.fillRect(15, 13, 18, 15);
      g.fillStyle = '#78350f'; g.fillRect(15, 22, 18, 6);
      g.fillStyle = '#0f172a'; g.fillRect(18, 18, 3, 3); g.fillRect(27, 18, 3, 3);
      // Explorer wide hat & brass goggles
      g.fillStyle = '#1e293b'; g.fillRect(6, 11, 36, 4);
      g.fillStyle = '#1e3a5f'; g.fillRect(12, 4, 24, 8);
      g.fillStyle = '#b45309'; g.fillRect(12, 10, 24, 2);
      g.fillStyle = '#fbbf24'; g.fillRect(15, 7, 7, 4); g.fillRect(26, 7, 7, 4);
      g.fillStyle = '#38bdf8'; g.fillRect(17, 8, 3, 2); g.fillRect(28, 8, 3, 2);
    }
    function drawBaitVendorPortrait() {
      const c = document.getElementById('modalPortrait');
      if (!c) return;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 48, 48);
      g.fillStyle = '#18141c'; g.fillRect(0, 0, 48, 48);
      g.fillStyle = '#292030';
      for (let y = 0; y < 48; y += 6) g.fillRect(0, y, 48, 1);
      // Warm apron & frontier vest
      g.fillStyle = '#9a3412'; g.fillRect(9, 29, 30, 19);
      g.fillStyle = '#f5e6c8'; g.fillRect(15, 31, 18, 17);
      g.fillStyle = '#b45309'; g.fillRect(12, 29, 4, 15); g.fillRect(32, 29, 4, 15);
      // Neck & face
      g.fillStyle = '#f1c29b'; g.fillRect(16, 13, 16, 16);
      g.fillStyle = '#0f172a'; g.fillRect(19, 19, 3, 3); g.fillRect(26, 19, 3, 3);
      g.fillStyle = '#ea580c'; g.fillRect(18, 23, 2, 2); g.fillRect(28, 23, 2, 2);
      // Braided auburn hair & frontier kerchief + brass goggle pin
      g.fillStyle = '#7c2d12'; g.fillRect(13, 10, 22, 7);
      g.fillStyle = '#9a3412'; g.fillRect(11, 15, 5, 16); g.fillRect(32, 15, 5, 16);
      g.fillStyle = '#0f766e'; g.fillRect(11, 9, 26, 5);
      g.fillStyle = '#2dd4bf'; g.fillRect(14, 10, 20, 2);
      g.fillStyle = '#fbbf24'; g.fillRect(29, 9, 5, 4);
    }
    function openCartographerModal() {
      initGameAudio();
      const firstVesperClue = !(game.campaign && game.campaign.vesperMet);
      discoverAmberClue('vesper');
      if (Audio.playVesperTalk) Audio.playVesperTalk();
      if (firstVesperClue && Audio.playClueChime) setTimeout(() => Audio.playClueChime(), 220);
      const btns = [];
      if (getTimePhase() !== 'DUSK') {
        btns.push({
          label: '🌇 Aguardar Entardecer',
          primary: true,
          fn: () => {
            setTimePhase('DUSK', false);
            spawnFishes(true);
            saveProgress();
            updateHUD();
            closeModal();
            showBanner('🌇 O Entardecer Dourado caiu sobre Filgaia! Coroa de Âmbar ativa!', 2.2);
          }
        });
      }
      if (game.storyStep >= 8) {
        btns.push({
          label: '⛵ Mapa de Expedição',
          primary: getTimePhase() === 'DUSK',
          fn: () => { closeModal(); openExpeditionMap(); }
        });
      }
      btns.push({ label: 'Fechar', fn: closeModal });
      const html =
        `<p>"Boas águas, viajante! Sou <b>Vesper</b>, cartógrafo das ruínas de Filgaia. Minhas anotações confirmam os relatos da fogueira..."</p>` +
        `<div class="clue-scroll-box">` +
          `<div class="clue-scroll-title">📜 Carta do Cartógrafo — Coroa de Âmbar &amp; Sino Afogado</div>` +
          `<div class="clue-scroll-line">• <b>Coroa de Âmbar (ÚNICO):</b> emerge ao <b>Entardecer (Golden Hour)</b> ou sob <b>Chuva de Éter</b> nas profundezas do <b>Abismo das Ruínas</b> ou no <b>Arco de Filgaia</b> (Santuário) — prepare-se para <b>3 técnicas</b> de precisão.</div>` +
          `<div class="clue-scroll-line">• <b>Segredo do Soberano (LENDÁRIO):</b> acerte com a isca ou interaja no <b>Carrilhão do Sino Afogado</b> na Torre Oeste do Santuário para fazê-lo emergir!</div>` +
        `</div>`;
      showSimpleModal('🧭 Vesper, o Cartógrafo', 'FOGUEIRA • PISTAS', html, btns, false);
      drawCartographerPortrait();
      document.getElementById('modalPortrait').classList.remove('hidden');
    }
    function inspectRuinStele() {
      discoverAmberClue('stele');
      if (Audio.playClueChime) Audio.playClueChime();
      spawnSplashBurst(RUIN_CLUE_POS.x, 1.35, RUIN_CLUE_POS.z, 12, [0.35, 0.96, 1.0], 2.2, 'star');
      const btns = [];
      if (getTimePhase() !== 'DUSK') {
        btns.push({
          label: '🌇 Sintonizar Entardecer',
          primary: true,
          fn: () => {
            setTimePhase('DUSK', false);
            spawnFishes(true);
            saveProgress();
            updateHUD();
            closeModal();
            showBanner('🌇 Entardecer Dourado sintonizado pela Estela Antiga!', 2.2);
          }
        });
      }
      btns.push({ label: 'Fechar', fn: closeModal });
      const html =
        `<p>Runas de bronze gravadas na pedra submersa vibram suavemente ao toque do barco:</p>` +
        `<div class="clue-scroll-box">` +
          `<div class="clue-scroll-title">🏛️ Inscrição do Santuário de Filgaia</div>` +
          `<div class="clue-scroll-line">"Quando o sol poente tinge o <b>Entardecer</b> de âmbar, ou quando a <b>Chuva de Éter</b> desperta a bacia, a <b>Coroa de Âmbar</b> atravessa o <b>Arco de Pedra</b>."</div>` +
          `<div class="clue-scroll-line">"Na Torre ao noroeste, faça ressoar o <b>Carrilhão de Bronze</b> diante do sino — e o antigo <b>Soberano do Sino Afogado</b> responderá ao chamado."</div>` +
        `</div>`;
      showSimpleModal('🪨 Estela das Ruínas Submersas', 'INSCRIÇÃO ANTIGA', html, btns, false);
    }
    function getCurrentOrderDef() {
      return STORY_CONTRACTS.find(o => o.id === game.order.id)
        || ORDER_POOL.find(o => o.id === game.order.id)
        || STORY_CONTRACTS[0];
    }
    function advanceOrderProgress(cd) {
      const def = getCurrentOrderDef();
      if (def.id === 'c7_sonar' || def.id === 'c9_ambar' || def.id === 'c10_soberano') {
        syncCampaignOrderProgress(cd, false);
        return;
      }
      if (!game.order.done && def.check(cd, game.isNight)) {
        game.order.prog = Math.min(def.target, game.order.prog + 1);
        if (game.order.prog >= def.target) {
          game.order.done = true;
          showBanner(`📜 ${def.cap ? `Contrato Cap.${def.cap}` : 'Encomenda'} pronto! Resgate com o Ark!`, 2.2);
        }
      }
    }
    function claimOrderReward() {
      const def = getCurrentOrderDef();
      if (!game.order.done) return;
      game.coins += def.reward;
      Audio.playUpgradeBuy();
      Audio.playRobotReaction('cheer');
      game.robotAnim.cheerT = 1.5;
      flashVignette('#facc15', 0.35);
      spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [1.0, 0.9, 0.35], 2.5, 'star');
      const xpGain = def.xp || 60;
      grantXp(xpGain, 'contract');

      if (def.id === 'c7_sonar') {
        game.campaign.sonarCalibrated = true;
        game.showSonar = true;
        if (Audio.playSonarCalibrate) Audio.playSonarCalibrate();
      } else if (def.id === 'c10_soberano') {
        game.campaign.chronicleDone = true;
        triggerImpactFlash('gold', 0.65);
      }

      if (def.cap && game.storyStep < STORY_CONTRACTS.length) {
        game.storyStep = Math.max(game.storyStep + 1, def.cap);
        if (game.storyStep < STORY_CONTRACTS.length) {
          const nextC = STORY_CONTRACTS[game.storyStep];
          const preDone = nextC.id === 'c5_golem' && game.golemEvent.phase === 'AWAKENED';
          game.order = { id: nextC.id, prog: preDone ? 1 : 0, done: preDone };
          syncCampaignOrderProgress(null, true);
        } else {
          const nextO = ORDER_POOL[0];
          game.order = { id: nextO.id, prog: 0, done: false };
        }
      } else {
        const others = ORDER_POOL.filter(o => o.id !== def.id);
        const next = others[Math.floor(Math.random() * others.length)] || ORDER_POOL[0];
        game.order = { id: next.id, prog: 0, done: false };
      }
      saveProgress();
      updateHUD();
      if (def.id === 'c7_sonar') {
        showBanner(`📡 Sonar de Ressonância do Ark Calibrado! +🪙${def.reward} • +${xpGain} XP`, 2.4);
      } else if (def.id === 'c10_soberano') {
        showBanner(`👑 CRÔNICA COMPLETA: O Mistério do Sino Afogado! +🪙${def.reward} • +${xpGain} XP`, 2.8);
      } else {
        showBanner(`🎁 ${def.cap ? `Contrato Cap.${def.cap}` : 'Encomenda'} entregue! +🪙${def.reward} • +${xpGain} XP`, 2.0);
      }
    }
    function recordBestiary(cd) {
      const id = cd.sp.id;
      const prev = game.bestiary[id];
      const isNew = !prev || !prev.count;
      const prevMaxCm = prev && prev.maxCm ? Number(prev.maxCm) : 0;
      const prevMinCm = prev && prev.minCm ? Number(prev.minCm) : 0;
      const isRecord = !isNew && cd.cm > prevMaxCm;
      const newMaxCm = Math.max(prevMaxCm, cd.cm);
      const newMinCm = prevMinCm > 0 ? Math.min(prevMinCm, cd.cm) : cd.cm;
      const prevGoalMin = Boolean(prev && prev.goalMinHit);
      const prevGoalMax = Boolean(prev && prev.goalMaxHit);
      const hitGoalMinNow = !prevGoalMin && Boolean(cd.sp.goalMinCm && cd.cm <= cd.sp.goalMinCm);
      const hitGoalMaxNow = !prevGoalMax && Boolean(cd.sp.goalMaxCm && cd.cm >= cd.sp.goalMaxCm);
      const rewardPerGoal = cd.sp.tokenReward || 1;
      let tokensGained = 0;
      if (hitGoalMinNow) tokensGained += rewardPerGoal;
      if (hitGoalMaxNow) tokensGained += rewardPerGoal;
      if (tokensGained > 0) {
        game.trophyTokens = Math.max(0, Math.floor(game.trophyTokens || 0)) + tokensGained;
        const gLbl = (hitGoalMinNow && hitGoalMaxNow) ? 'Metas Mín & Máx' : (hitGoalMinNow ? 'Meta Mínima 🔬' : 'Meta Máxima 👑');
        setTimeout(() => {
          showBanner(`🏅 ${gLbl} de ${cd.sp.name}! +${tokensGained} Selo(s) de Coleção (Troque na Cabana)!`, 2.8);
        }, 650);
      }
      game.bestiary[id] = {
        count: (prev ? prev.count : 0) + 1,
        maxCm: newMaxCm,
        minCm: newMinCm,
        maxKg: Math.max(prev ? (prev.maxKg || 0) : 0, cd.kg),
        trophy: (prev ? prev.trophy : false) || cd.grade === 'Troféu 👑',
        goalMinHit: prevGoalMin || hitGoalMinNow,
        goalMaxHit: prevGoalMax || hitGoalMaxNow
      };
      return {
        isNew,
        isRecord,
        prevMaxCm,
        maxCm: newMaxCm,
        minCm: newMinCm,
        hitGoalMinNow,
        hitGoalMaxNow,
        tokensGained,
        recordDeltaCm: isRecord ? Math.max(1, cd.cm - prevMaxCm) : 0
      };
    }
    function getBestiaryCounts() {
      const entries = Object.values(game.bestiary);
      return {
        species: entries.filter(e => e && e.count > 0).length,
        totalCatches: entries.reduce((s, e) => s + (e ? e.count : 0), 0),
        trophies: entries.filter(e => e && e.trophy).length
      };
    }
    function getDisplayTrophies(limit = 4) {
      const list = [];
      SPECIES.forEach(sp => {
        const rec = game.bestiary[sp.id];
        if (!rec || !rec.count) return;
        const isLeg = sp.type === 'LENDÁRIO';
        const isTrophy = !!rec.trophy;
        const score = (isLeg ? 10000 : 0) + (isTrophy ? 5000 : 0) + (sp.type === 'ÚNICO' ? 1000 : 0) + sp.val + (rec.maxCm || 0);
        list.push({ sp, isTrophy, isLegendary: isLeg, score });
      });
      list.sort((a, b) => b.score - a.score);
      return list.slice(0, Math.max(1, limit));
    }
    function checkBestiaryMilestones() {
      const counts = getBestiaryCounts();
      let unlockedNow = [];
      BESTIARY_MILESTONES.forEach(m => {
        if (game.claimedMilestones.includes(m.id)) return;
        const curVal = m.kind === 'trophies' ? counts.trophies : counts.species;
        if (curVal >= m.req) {
          game.claimedMilestones.push(m.id);
          game.coins += m.coins;
          grantXp(m.xp, 'milestone');
          unlockedNow.push(m);
        }
      });
      if (unlockedNow.length > 0) {
        const last = unlockedNow[unlockedNow.length - 1];
        Audio.playUpgradeBuy();
        flashVignette('#34d399', 0.42);
        setTimeout(() => showBanner(`📖 Marco do Bestiário: ${last.title}! +🪙${last.coins} • +${last.xp} XP`, 2.6), 900);
      }
      return unlockedNow;
    }
    function formatBestiarySeqHtml(seq) {
      return window.WildApp?.UI?.formatBestiarySeqHtml(seq, TECH_PILLS) || '';
    }
    function openBestiaryModal() {
      return window.WildApp?.UI?.openBestiaryModal({
        game, SPECIES, TECH_PILLS, BESTIARY_MILESTONES, MICRO_HABITATS, Audio,
        getBestiaryCounts, getFishAsset, getSpeciesEcology, formatFishWeight, resetSaveProgress, closeModal
      });
    }
    const _uiMod = () => window.WildApp && window.WildApp.UI;
    function isModalOpen() { return _uiMod() ? _uiMod().isModalOpen() : !document.getElementById('modalOverlay').classList.contains('hidden'); }
    function drawRobotPortrait() { if (_uiMod()) _uiMod().drawRobotPortrait(); }
    function showSimpleModal(t, b, html, btns, showPortrait = false) {
      if (_uiMod()) return _uiMod().showSimpleModal(t, b, html, btns, showPortrait, () => Audio.playUiBlip());
    }
    function closeModal() { if (_uiMod()) _uiMod().closeModal(); }
    function hasArtifact(id) {
      return Array.isArray(game.ownedArtifacts) && game.ownedArtifacts.includes(id);
    }
    function getRodArtifactSlots(rod) {
      return rod && typeof rod.artifactSlots === 'number' ? rod.artifactSlots : 0;
    }
    function getRodEquippedArtifacts(rodId) {
      const rod = game.rods.find(r => r.id === rodId);
      const count = getRodArtifactSlots(rod);
      if (count <= 0) return [];
      if (!game.rodArtifacts || typeof game.rodArtifacts !== 'object') game.rodArtifacts = {};
      const cur = Array.isArray(game.rodArtifacts[rodId]) ? game.rodArtifacts[rodId] : [];
      const arr = [];
      for (let i = 0; i < count; i++) arr.push(cur[i] || null);
      game.rodArtifacts[rodId] = arr;
      return arr;
    }
    function isArtifactEquippedOnCurrentRod(id) {
      if (!game.equippedRod) return false;
      return getRodEquippedArtifacts(game.equippedRod.id).includes(id);
    }
    function getArtifactDef(id) {
      return id ? (ARTIFACTS.find(a => a.id === id) || null) : null;
    }
    function getEquippedActiveArtifactSlots() {
      if (!game.equippedRod) return [];
      const keys = ['E', 'R', 'T'];
      const eq = getRodEquippedArtifacts(game.equippedRod.id);
      const out = [];
      eq.forEach((artId, slotIdx) => {
        const art = getArtifactDef(artId);
        if (art && art.kind !== 'passive') {
          out.push({ slotIdx, keyLabel: keys[slotIdx] || `${slotIdx + 1}`, art });
        }
      });
      return out;
    }
    function getEquippedArtifactMods() {
      const mods = { tensionMult: 1.0, graceBonus: 0, attractMult: 1.0, sonarRadiusBonus: 0 };
      if (!game.equippedRod) return mods;
      const eq = getRodEquippedArtifacts(game.equippedRod.id);
      eq.forEach(artId => {
        const art = getArtifactDef(artId);
        const pm = art && art.passiveMods;
        if (!pm) return;
        if (typeof pm.tensionMult === 'number') mods.tensionMult *= pm.tensionMult;
        if (typeof pm.graceBonus === 'number') mods.graceBonus += pm.graceBonus;
        if (typeof pm.attractMult === 'number') mods.attractMult *= pm.attractMult;
        if (typeof pm.sonarRadiusBonus === 'number') mods.sonarRadiusBonus += pm.sonarRadiusBonus;
      });
      return mods;
    }
    function cycleRodArtifactSlot(rodId, slotIdx) {
      const owned = Array.isArray(game.ownedArtifacts) ? game.ownedArtifacts : [];
      const arr = getRodEquippedArtifacts(rodId);
      if (slotIdx < 0 || slotIdx >= arr.length) return;
      if (owned.length === 0) {
        Audio.playErrorBeep();
        showBanner('⚡ Nenhum Artefato encontrado! Explore a Área 1.1 com o Sonar (F).', 2.0);
        return;
      }
      const curId = arr[slotIdx];
      const candidates = [null, ...owned.filter(id => id === curId || !arr.includes(id))];
      const curPos = candidates.indexOf(curId);
      const nextId = candidates[(curPos + 1) % candidates.length] || null;
      arr[slotIdx] = nextId;
      Audio.playUiBlip(nextId ? 960 : 620);
      saveProgress();
      updateHUD();
    }
    function setRodArtifactSlot(rodId, slotIdx, artifactId) {
      const arr = getRodEquippedArtifacts(rodId);
      if (slotIdx < 0 || slotIdx >= arr.length) return false;
      if (artifactId) {
        if (!hasArtifact(artifactId)) return false;
        // Remove duplicate if already in another slot of the same rod
        for (let i = 0; i < arr.length; i++) {
          if (i !== slotIdx && arr[i] === artifactId) arr[i] = null;
        }
      }
      arr[slotIdx] = artifactId || null;
      Audio.playUiBlip(artifactId ? 980 : 600);
      saveProgress();
      updateHUD();
      return true;
    }
    function renderArkRodManager(list, onRefresh) {
      if (!game.arkRodSelectedId || !game.rods.some(r => r.id === game.arkRodSelectedId)) {
        game.arkRodSelectedId = (game.equippedRod && game.equippedRod.id) || game.rods[0].id;
      }
      const selRod = game.rods.find(r => r.id === game.arkRodSelectedId) || game.equippedRod;
      const slotsCount = getRodArtifactSlots(selRod);
      const eqArr = getRodEquippedArtifacts(selRod.id);
      if (typeof game.arkRodSelectedSlot !== 'number' || game.arkRodSelectedSlot >= slotsCount) {
        const firstEmpty = eqArr.findIndex(x => !x);
        game.arkRodSelectedSlot = firstEmpty >= 0 ? firstEmpty : 0;
      }

      const wrap = document.createElement('div');
      wrap.className = 'ark-rod-manager';

      // 1. Selected Rod Header + Artifact Slots
      const tensPct = Math.round((1 - selRod.tensionMult) * 100);
      const isEqSel = game.equippedRod && game.equippedRod.id === selRod.id;
      const rodIconHtml = (tex.rods && tex.rods[selRod.id])
        ? `<img src="${tex.rods[selRod.id].iconUrl}" class="rod-card-icon pixelated" alt="${selRod.short}" />`
        : '';

      const heroCard = document.createElement('div');
      heroCard.className = 'ark-rod-hero';
      heroCard.innerHTML =
        `<div class="ark-rod-hero-top">` +
          `${rodIconHtml}` +
          `<div class="rod-info">` +
            `<b>🎣 ${selRod.name} ${isEqSel ? '<span class="ark-eq-pill">EQUIPADA</span>' : ''}</b>` +
            `<span class="rod-meta">${selRod.desc}</span>` +
            `<span class="rod-meta">Alcance: ${selRod.maxDist}m • Alívio Tensão: +${tensPct}% • Carretilha: ${Math.round(selRod.reelMult * 100)}% • Slots de Relíquia: ${slotsCount}</span>` +
          `</div>` +
        `</div>`;

      // Rod selector pills
      const selRow = document.createElement('div');
      selRow.className = 'ark-rod-selector';
      game.rods.forEach(r => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ark-rod-pill ${r.id === selRod.id ? 'is-active' : ''} ${!r.owned ? 'is-locked' : ''}`;
        const rSlots = getRodArtifactSlots(r);
        const eqCount = getRodEquippedArtifacts(r.id).filter(Boolean).length;
        b.innerText = `${r.short}${r.owned ? (rSlots > 0 ? ` (${eqCount}/${rSlots})` : '') : ' 🔒'}`;
        b.onclick = () => {
          Audio.playUiBlip(740);
          game.arkRodSelectedId = r.id;
          game.arkRodSelectedSlot = 0;
          onRefresh();
        };
        selRow.appendChild(b);
      });
      heroCard.appendChild(selRow);

      // Slots detail for selected rod
      const slotsSection = document.createElement('div');
      slotsSection.className = 'ark-slots-section';
      if (!selRod.owned) {
        slotsSection.innerHTML = `<div class="ark-empty-note">🔒 Compre esta vara abaixo para desbloquear e gerenciar seus ${slotsCount} slot(s) de relíquia.</div>`;
      } else if (slotsCount <= 0) {
        slotsSection.innerHTML = `<div class="ark-empty-note">ℹ️ Varas comuns (Bambu) não possuem slots de relíquia. Adquira varas superiores (Filgaia, Vapor ou Runas) para equipar relíquias!</div>`;
      } else {
        eqArr.forEach((artId, sIdx) => {
          const art = artId ? ARTIFACTS.find(a => a.id === artId) : null;
          const isSelSlot = game.arkRodSelectedSlot === sIdx;
          const sCard = document.createElement('div');
          sCard.className = `ark-slot-detail ${art ? 'is-filled' : ''} ${isSelSlot ? 'is-selected' : ''}`;
          sCard.onclick = () => {
            Audio.playUiBlip(700);
            game.arkRodSelectedSlot = sIdx;
            onRefresh();
          };
          const sInfo = document.createElement('div');
          sInfo.className = 'rod-info';
          if (art) {
            sInfo.innerHTML = `<b>Slot ${sIdx + 1}: ${art.icon} ${art.name}</b><span class="rod-meta">${art.desc}</span><span class="rod-meta">Recarga: ${art.cooldown}s • Atordoamento: ${art.stunDur}s • Alívio Tensão: -${art.tensionDrop}%</span>`;
          } else {
            sInfo.innerHTML = `<b>Slot ${sIdx + 1}: Vazio</b><span class="rod-meta">${isSelSlot ? 'Selecione uma relíquia abaixo para equipar neste slot.' : 'Clique para selecionar este slot.'}</span>`;
          }
          sCard.appendChild(sInfo);
          if (art) {
            const unBtn = document.createElement('button');
            unBtn.type = 'button';
            unBtn.className = 'btn-tool';
            unBtn.innerText = 'Desequipar';
            unBtn.onclick = (ev) => {
              ev.stopPropagation();
              setRodArtifactSlot(selRod.id, sIdx, null);
              onRefresh();
            };
            sCard.appendChild(unBtn);
          }
          slotsSection.appendChild(sCard);
        });
      }
      heroCard.appendChild(slotsSection);
      wrap.appendChild(heroCard);

      // 2. Relics / Artifacts Inventory & Effect Inspector
      const relTitle = document.createElement('div');
      relTitle.className = 'ark-section-title';
      relTitle.innerText = '⚡ Relíquias & Artefatos Descobertos';
      wrap.appendChild(relTitle);

      const relGrid = document.createElement('div');
      relGrid.className = 'ark-relic-list';
      ARTIFACTS.forEach(art => {
        const owned = hasArtifact(art.id);
        const eqIdx = selRod.owned ? eqArr.indexOf(art.id) : -1;
        const eqElsewhere = game.rods
          .filter(r => r.owned && r.id !== selRod.id && getRodEquippedArtifacts(r.id).includes(art.id))
          .map(r => r.short);

        const rCard = document.createElement('div');
        rCard.className = `rod-card ${eqIdx >= 0 ? 'rod-card-active' : ''} ${!owned ? 'rod-card-locked' : ''}`;
        const rInfo = document.createElement('div');
        rInfo.className = 'rod-info';
        if (owned) {
          const whereNote = eqIdx >= 0
            ? `<span class="rod-meta" style="color:#38bdf8">✓ Equipada em ${selRod.short} (Slot ${eqIdx + 1})</span>`
            : (eqElsewhere.length > 0 ? `<span class="rod-meta">Também equipada em: ${eqElsewhere.join(', ')}</span>` : '');
          rInfo.innerHTML =
            `<b>${art.icon} ${art.name}</b>` +
            `<span class="rod-meta">${art.desc}</span>` +
            `<span class="rod-meta">Efeito: Ativa [E] + alterna A ↔ D • Choque ${art.stunDur}s • -${art.tensionDrop}% tensão • Recarga ${art.cooldown}s</span>` +
            whereNote;
        } else {
          rInfo.innerHTML =
            `<b>🔒 ${art.name}</b>` +
            `<span class="rod-meta">Relíquia perdida nas ruínas submersas da Área 1.1 (Santuário do Sino Afogado).</span>` +
            `<span class="rod-lock-note">Use o Sonar (F) na Área 1.1 para localizar e coletar.</span>`;
        }
        rCard.appendChild(rInfo);

        if (owned && selRod.owned && slotsCount > 0) {
          const actBtn = document.createElement('button');
          actBtn.type = 'button';
          if (eqIdx >= 0) {
            actBtn.className = 'btn-tool';
            actBtn.innerText = 'Desequipar';
            actBtn.onclick = () => {
              setRodArtifactSlot(selRod.id, eqIdx, null);
              onRefresh();
            };
          } else {
            const targetSlot = (typeof game.arkRodSelectedSlot === 'number' && game.arkRodSelectedSlot < slotsCount)
              ? game.arkRodSelectedSlot
              : 0;
            actBtn.className = 'btn-primary';
            actBtn.innerText = `Equipar (Slot ${targetSlot + 1})`;
            actBtn.onclick = () => {
              setRodArtifactSlot(selRod.id, targetSlot, art.id);
              onRefresh();
            };
          }
          rCard.appendChild(actBtn);
        }
        relGrid.appendChild(rCard);
      });
      wrap.appendChild(relGrid);

      // 3. All Rods Catalog (buy / equip / manage)
      const rodsTitle = document.createElement('div');
      rodsTitle.className = 'ark-section-title';
      rodsTitle.innerText = '🎣 Catálogo & Troca de Varas';
      wrap.appendChild(rodsTitle);

      const rodsGrid = document.createElement('div');
      rodsGrid.className = 'modal-list-grid';
      renderRodCards(rodsGrid, onRefresh);
      wrap.appendChild(rodsGrid);

      list.classList.remove('modal-list-grid');
      list.appendChild(wrap);
    }
    function collectSanctuaryShockArtifact() {
      if (hasArtifact('voltaic_coil')) return false;
      if (!Array.isArray(game.ownedArtifacts)) game.ownedArtifacts = [];
      game.ownedArtifacts.push('voltaic_coil');
      Audio.playUpgradeBuy();
      if (Audio.playDiscovery) Audio.playDiscovery();
      flashVignette('#38bdf8', 0.45);
      spawnSplashBurst(SANCTUARY_SHOCK_ARTIFACT_POS.x, 0.85, SANCTUARY_SHOCK_ARTIFACT_POS.z, 18, [0.35, 0.96, 1.0], 3.2, 'star');
      saveProgress();
      updateHUD();
      showSimpleModal(
        '⚡ Artefato Antigo: Bobina Voltaica!',
        'Relíquia recuperada das ruínas da Área 1.1',
        'Você encontrou a Bobina Voltaica! Equipe-a em um Slot de Artefato de uma vara superior (Filgaia, Vapor ou Runas) no menu Varas. Na batalha, aperte [E] e alterne A ↔ D para eletrizar a linha e atordoar o peixe!',
        [
          { label: '⚡ Abrir Varas (Equipar)', primary: true, fn: () => { closeModal(); openRodModal(); } },
          { label: 'Continuar', fn: () => closeModal() }
        ]
      );
      return true;
    }

    function renderRodCards(list, onRefresh) {
      game.rods.forEach((rod, idx) => {
        const isEq = game.equippedRod.id === rod.id;
        const unlocked = rod.owned || isRodUnlocked(idx);
        const prevRod = idx > 0 ? game.rods[idx - 1] : null;
        const slotsCount = getRodArtifactSlots(rod);
        const card = document.createElement('div');
        card.className = `rod-card ${isEq ? 'rod-card-active' : ''} ${!unlocked ? 'rod-card-locked' : ''}`;
        if (tex.rods && tex.rods[rod.id]) {
          const ic = document.createElement('img');
          ic.className = 'rod-card-icon pixelated';
          ic.src = tex.rods[rod.id].iconUrl;
          ic.alt = rod.short;
          card.appendChild(ic);
        }
        const info = document.createElement('div');
        info.className = 'rod-info';
        const tensPct = Math.round((1 - rod.tensionMult) * 100);
        const lockHtml = !unlocked && prevRod
          ? `<span class="rod-lock-note">🔒 Compre antes: ${prevRod.name}</span>`
          : '';
        const slotMeta = slotsCount > 0 ? ` • Slots: ${slotsCount}` : ' • Sem slots';
        info.innerHTML = `<b>${rod.name}</b><span class="rod-meta">${rod.desc}</span><span class="rod-meta">Alcance: ${rod.maxDist}m • Alívio Tensão: +${tensPct}% • Carretilha: ${Math.round(rod.reelMult * 100)}%${slotMeta}</span>${lockHtml}`;

        if (rod.owned && slotsCount > 0) {
          const slotRow = document.createElement('div');
          slotRow.className = 'rod-artifact-slots';
          const eqArr = getRodEquippedArtifacts(rod.id);
          eqArr.forEach((artId, sIdx) => {
            const art = artId ? ARTIFACTS.find(a => a.id === artId) : null;
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `rod-slot-chip ${art ? 'is-filled' : ''}`;
            chip.title = art ? `${art.name}: ${art.desc} (clique p/ trocar/remover)` : `Slot ${sIdx + 1} vazio (clique p/ equipar artefato)`;
            chip.innerText = art ? `${art.icon} ${art.short}` : `+ Slot ${sIdx + 1}`;
            chip.onclick = (ev) => {
              ev.stopPropagation();
              cycleRodArtifactSlot(rod.id, sIdx);
              onRefresh();
            };
            slotRow.appendChild(chip);
          });
          info.appendChild(slotRow);
        }

        const btn = document.createElement('button');
        if (isEq) {
          btn.className = 'btn-tool'; btn.innerText = 'Equipada'; btn.disabled = true;
        } else if (rod.owned) {
          btn.className = 'btn-primary'; btn.innerText = 'Equipar';
          btn.onclick = () => { Audio.playUiBlip(820); game.equippedRod = rod; updateAimReqPower(); updateHUD(); saveProgress(); onRefresh(); };
        } else if (!unlocked) {
          btn.className = 'btn-tool'; btn.innerText = '🔒 Bloqueada'; btn.disabled = true;
        } else {
          const pPrice = getShopPrice(rod.price);
          btn.className = game.coins >= pPrice ? 'btn-primary' : 'btn-tool';
          btn.innerText = `🪙 ${pPrice}`;
          btn.onclick = () => {
            if (!isRodUnlocked(idx)) {
              Audio.playErrorBeep();
              showBanner(`🔒 Compre antes: ${prevRod ? prevRod.name : 'vara anterior'}!`, 1.4);
              return;
            }
            if (game.coins >= pPrice) {
              game.coins -= pPrice; rod.owned = true; game.equippedRod = rod;
              Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
              game.robotAnim.cheerT = 1.4;
              flashVignette('#facc15', 0.3);
              spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.1, ROBOT_POS.z, 12, [1.0, 0.90, 0.35], 2.5, 'star');
              updateAimReqPower(); updateHUD(); saveProgress(); onRefresh();
            } else {
              Audio.playErrorBeep();
              showBanner(`🪙 Precisa de ${pPrice} moedas!`, 1.3);
            }
          };
        }
        card.appendChild(info); card.appendChild(btn); list.appendChild(card);
      });
    }
    function renderLureCards(list, onRefresh, fxOrigin = ROBOT_POS) {
      const tc = window.WildApp && window.WildApp.TownCatalog;
      const townDisc = (tc && typeof tc.getTownLureDiscount === 'function') ? tc.getTownLureDiscount(game) : 0;
      const fx = fxOrigin || ROBOT_POS;
      game.lures.forEach((lure, idx) => {
        const isEq = game.equippedLure.id === lure.id;
        const unlocked = lure.owned || isLureUnlocked(idx);
        const prevLure = idx > 0 ? game.lures[idx - 1] : null;
        const card = document.createElement('div');
        card.className = `rod-card ${isEq ? 'rod-card-active' : ''} ${!unlocked ? 'rod-card-locked' : ''}`;
        if (tex.lures && tex.lures[lure.id]) {
          const ic = document.createElement('img');
          ic.className = 'rod-card-icon pixelated';
          ic.src = tex.lures[lure.id].iconUrl;
          ic.alt = lure.short;
          card.appendChild(ic);
        }
        const info = document.createElement('div');
        info.className = 'rod-info';
        const attPct = Math.round((lure.attractMult - 1) * 100);
        const traitHtml = lure.behaviorTrait ? `<span class="lure-trait-badge ${lure.behaviorTrait.css || ''}">${lure.behaviorTrait.badge}</span>` : '';
        const lockHtml = !unlocked && prevLure
          ? `<span class="rod-lock-note">🔒 Compre antes: ${prevLure.name}</span>`
          : '';
        info.innerHTML = `<b>${lure.name}${traitHtml}</b><span class="rod-meta">${lure.desc}</span><span class="rod-meta">Zona: ${lure.zone} • Atração: +${attPct}% • Ritmo: ${lure.id === 'rune' ? 'Ampliado ★' : 'Padrão'}${townDisc > 0 && !lure.owned ? ` • 🪝-${Math.round(townDisc * 100)}%` : ''}</span>${lockHtml}`;

        const btn = document.createElement('button');
        if (isEq) {
          btn.className = 'btn-tool'; btn.innerText = 'Equipada'; btn.disabled = true;
        } else if (lure.owned) {
          btn.className = 'btn-primary'; btn.innerText = 'Equipar';
          btn.onclick = () => { Audio.playUiBlip(820); game.equippedLure = lure; updateHUD(); saveProgress(); onRefresh(); };
        } else if (!unlocked) {
          btn.className = 'btn-tool'; btn.innerText = '🔒 Bloqueada'; btn.disabled = true;
        } else {
          const pPrice = getLureShopPrice(lure.price);
          btn.className = game.coins >= pPrice ? 'btn-primary' : 'btn-tool';
          btn.innerText = `🪙 ${pPrice}`;
          btn.onclick = () => {
            if (!isLureUnlocked(idx)) {
              Audio.playErrorBeep();
              showBanner(`🔒 Compre antes: ${prevLure ? prevLure.name : 'isca anterior'}!`, 1.4);
              return;
            }
            if (game.coins >= pPrice) {
              game.coins -= pPrice; lure.owned = true; game.equippedLure = lure;
              Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
              game.robotAnim.cheerT = 1.4;
              flashVignette('#facc15', 0.3);
              spawnSplashBurst(fx.x, (fx.y || 1.3) + 1.1, fx.z, 12, [1.0, 0.90, 0.35], 2.5, 'star');
              updateHUD(); saveProgress(); onRefresh();
            } else {
              Audio.playErrorBeep();
              showBanner(`🪙 Precisa de ${pPrice} moedas!`, 1.3);
            }
          };
        }
        card.appendChild(info); card.appendChild(btn); list.appendChild(card);
      });
    }
    function getOrderSubgoalsHtml(oDef) {
      if (!oDef) return '';
      const c = game.campaign || {};
      const chip = (done, lbl) => `<span class="campaign-chip ${done ? 'is-done' : ''}">${done ? '✓' : '○'} ${lbl}</span>`;
      if (oDef.id === 'c7_sonar') {
        return `<div class="campaign-subgoals">${chip(c.c7Riscafio, 'Riscafio (Corredeira)')}${chip(c.c7Cascudo, 'Cascudo Campanário (Fundo)')}</div>`;
      }
      if (oDef.id === 'c8_vidralume') {
        return `<div class="campaign-subgoals">${chip(c.c8TrackedGlint, 'Reflexos da Cachoeira')}${chip(game.order.done, 'Lúcio de Vidralume')}</div>`;
      }
      if (oDef.id === 'c9_ambar') {
        return `<div class="campaign-subgoals">${chip(c.amberClueFound, 'Pista (Vesper ou Estela)')}${chip(c.c9AmberCaught, 'Coroa de Âmbar')}</div>`;
      }
      if (oDef.id === 'c10_soberano') {
        return `<div class="campaign-subgoals">${chip(c.bellRung, 'Tocar Sino Afogado')}${chip(c.c10SovereignCaught, 'Soberano do Sino Afogado')}</div>`;
      }
      return '';
    }
    function openRobotShop(tab = game.shopTab || 'upgrades', silent = false) {
      if (!game.arkIntroDone && !silent) {
        openArkIntroModal();
        return;
      }
      game.shopTab = tab;
      if (!silent) {
        initGameAudio();
        Audio.playRobotTalk();
        game.robotAnim.waveT = 1.2;
      }
      document.getElementById('modalCard').classList.add('modal-card-lg');
      drawRobotPortrait();
      document.getElementById('modalPortrait').classList.remove('hidden');
      document.getElementById('modalTitle').innerText = '⚙️ Oficina do Ark';
      document.getElementById('modalBadge').innerText = `🪙 ${game.coins}`;
      const oDef = getCurrentOrderDef();
      const orderSp = oDef.id === 'catfish_1' ? SPECIES.find(s => s.id === 'catfish') : (oDef.id === 'carp_1' ? SPECIES.find(s => s.id === 'carp') : null);
      const orderFa = getFishAsset(orderSp);
      const orderIconHtml = orderFa ? `<img src="${orderFa.iconUrl}" class="pixelated" style="width:18px;height:18px;vertical-align:middle;margin-right:4px" alt="" />` : '';
      const capTag = oDef.cap ? `Contrato Cap.${oDef.cap}/${STORY_CONTRACTS.length}` : 'Encomenda';
      const discNote = game.rankLv >= 3 ? ` (Desconto Nv.${game.rankLv} ativo!)` : '';
      const greetLine = oDef.arkIntro
        ? `"${oDef.arkIntro}"`
        : `"Caldeiras aquecidas! Aqui é o Ark — escolha seu equipamento de fronteira:${discNote}"`;
      const woodReady = !game.woodBoatRepaired && (game.woodPlanks || 0) >= WOOD_PLANKS_NEEDED;
      const woodRepairHtml = !game.woodBoatRepaired
        ? `<div class="wood-repair-bar">` +
            `<span>🪵 <b>Barco de Madeira (Área 1.0 → 1.1):</b> ${game.woodPlanks}/${WOOD_PLANKS_NEEDED} tábuas coletadas ${woodReady ? '— pronto para reparar!' : '— pesque tábuas flutuantes perto do píer!'}</span>` +
            `<button id="btnRepairWoodBoat" type="button" class="${woodReady ? 'btn-primary' : 'btn-tool'}" ${woodReady ? '' : 'disabled'}>${woodReady ? '🔨 Reparar Barco de Madeira' : `🪵 ${game.woodPlanks}/${WOOD_PLANKS_NEEDED}`}</button>` +
          `</div>`
        : '';
      document.getElementById('modalBody').innerHTML =
        `<div class="shop-counter-bar">` +
          `<span>${greetLine}</span>` +
          `<span class="rod-meta">${orderIconHtml}📜 <b>${capTag} — ${oDef.title}:</b> ${oDef.desc} — <b>${game.order.prog}/${oDef.target}</b> (+🪙${oDef.reward} • +${oDef.xp || 60} XP)${getOrderSubgoalsHtml(oDef)}</span>` +
        `</div>` +
        woodRepairHtml;

      const btnWoodRep = document.getElementById('btnRepairWoodBoat');
      if (btnWoodRep) {
        btnWoodRep.addEventListener('click', () => {
          if (deliverWoodPlanks()) openRobotShop(tab, true);
        });
      }

      const tabsEl = document.getElementById('modalTabs');
      tabsEl.classList.remove('hidden');
      tabsEl.innerHTML = '';
      const boatStage = getInstalledBoatStage();
      const carriedFrags = getCarriedFragments();
      const boatTabLbl = carriedFrags.length > 0
        ? `⛵ Barco (${boatStage}/10 • +${carriedFrags.length}!)`
        : `⛵ Barco (${boatStage}/10)`;
      [
        { id: 'upgrades', label: '⚙️ Upgrades' },
        { id: 'lures', label: '🪝 Iscas' },
        { id: 'rods', label: '🎣 Varas & Relíquias' },
        { id: 'materials', label: '🧂 Suprimentos' },
        { id: 'boat', label: boatTabLbl },
        { id: 'camp', label: '🏠 Acampamento' }
      ].forEach(tb => {
        const b = document.createElement('button');
        b.className = `modal-tab ${tab === tb.id ? 'modal-tab-active' : ''}`;
        b.innerText = tb.label;
        b.onclick = () => { Audio.playUiBlip(); openRobotShop(tb.id, true); };
        tabsEl.appendChild(b);
      });

      const list = document.getElementById('modalList');
      list.innerHTML = '';
      list.classList.add('modal-list-grid');

      if (tab === 'upgrades') {
        UPGRADES.forEach(upg => {
          const lv = game.upgrades[upg.key] || 0;
          const isMax = lv >= upg.max;
          const price = isMax ? 0 : (upg.fixedPrice ? upg.prices[lv] : getShopPrice(upg.prices[lv]));
          const card = document.createElement('div');
          card.className = `rod-card ${isMax ? 'rod-card-active' : ''}`;
          const info = document.createElement('div');
          info.className = 'rod-info';
          info.innerHTML = `<b>${upg.name} (Nv.${lv}/${upg.max})</b><span class="rod-meta">${isMax ? 'Capacidade máxima instalada!' : upg.descFn(lv)}</span>`;
          const btn = document.createElement('button');
          if (isMax) {
            btn.className = 'btn-tool'; btn.innerText = 'MÁX'; btn.disabled = true;
          } else {
            btn.className = game.coins >= price ? 'btn-primary' : 'btn-tool';
            btn.innerText = `🪙 ${price}`;
            btn.onclick = () => {
              if (game.coins >= price) {
                game.coins -= price;
                game.upgrades[upg.key] = lv + 1;
                Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
                game.robotAnim.cheerT = 1.4;
                flashVignette('#22d3ee', 0.35);
                spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [0.22, 0.98, 0.92], 2.7, 'star');
                spawnSplashBurst(game.player.x, game.player.y + 0.8, game.player.z, 8, [1.0, 0.9, 0.35], 2.3, 'star');
                showBanner(`⚙️ ${upg.name} Nv.${lv + 1}!`, 1.3);
                updateHUD(); saveProgress(); openRobotShop('upgrades', true);
              } else {
                Audio.playErrorBeep();
                showBanner(`🪙 Precisa de ${price} moedas!`, 1.3);
              }
            };
          }
          card.appendChild(info); card.appendChild(btn); list.appendChild(card);
        });
      } else if (tab === 'lures') {
        renderLureCards(list, () => openRobotShop('lures', true));
      } else if (tab === 'materials') {
        ARK_MATERIALS.forEach(mat => {
          const ownQty = game.materials[mat.id] || 0;
          const price = getShopPrice(mat.price);
          const card = document.createElement('div');
          card.className = `rod-card ${ownQty > 0 ? 'rod-card-active' : ''}`;
          const info = document.createElement('div');
          info.className = 'rod-info';
          info.innerHTML = `<b>${mat.icon} ${mat.name} (x${ownQty})</b><span class="rod-meta">${mat.desc}</span>`;
          const btn = document.createElement('button');
          btn.className = game.coins >= price ? 'btn-primary' : 'btn-tool';
          btn.innerText = `🪙 ${price}`;
          btn.onclick = () => {
            if (game.coins >= price) {
              game.coins -= price;
              game.materials[mat.id] = ownQty + 1;
              Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
              game.robotAnim.cheerT = 1.2;
              flashVignette('#22d3ee', 0.25);
              showBanner(`${mat.icon} Comprou ${mat.name}!`, 1.3);
              updateHUD(); saveProgress(); openRobotShop('materials', true);
            } else {
              Audio.playErrorBeep();
              showBanner(`🪙 Precisa de ${price} moedas!`, 1.3);
            }
          };
          card.appendChild(info); card.appendChild(btn); list.appendChild(card);
        });
      } else if (tab === 'boat') {
        const wrap = document.createElement('div');
        wrap.className = 'boat-blueprint-wrap';
        const pct = Math.round((boatStage / PAST_FRAGMENTS.length) * 100);
        const isDone = boatStage >= PAST_FRAGMENTS.length;
        const top = document.createElement('div');
        top.className = 'boat-blueprint-top';
        top.innerHTML =
          `<div class="boat-blueprint-svg-box">` +
            buildBoatBlueprintSvg(boatStage) +
            `<div class="boat-bp-caption">${isDone ? '🚀 Turbinas Prontas!' : `Planta 3D • ${boatStage}/10`}</div>` +
          `</div>` +
          `<div class="boat-blueprint-meta">` +
            `<div class="boat-blueprint-head">` +
              `<span>⛵ Barco Escalador de Cachoeira (2 Turbinas)</span>` +
              `<span id="boatStagePct">${boatStage}/10 (${pct}%)</span>` +
            `</div>` +
            `<div class="boat-progress-track"><div class="boat-progress-fill" style="width:${pct}%"></div></div>` +
            `<div class="rod-meta">${isDone
              ? '<b>Montagem concluída!</b> O barco de madeira com 2 turbinas metálicas está pronto no estaleiro para escalar a cachoeira rumo ao <b>Mundo 2: Gruta Celestial</b>.'
              : 'Compre os <b>Lotes de Pistas (3 em 3 + Final)</b> abaixo para fazer os Fragmentos do Passado surgirem no mapa e entregue ao Ark para montar o barco no estaleiro.'}</div>` +
            `<div class="boat-milestones">` +
              `<span class="boat-ms-chip ${boatStage >= 3 ? 'is-done' : ''}">${boatStage >= 3 ? '✓' : '○'} 3/10 Radar de Ecos</span>` +
              `<span class="boat-ms-chip ${boatStage >= 6 ? 'is-done' : ''}">${boatStage >= 6 ? '✓' : '○'} 6/10 2ª Turbina & Ignição</span>` +
              `<span class="boat-ms-chip ${isDone ? 'is-final' : ''}">${isDone ? '★' : '○'} 10/10 Gruta Celestial</span>` +
            `</div>` +
            `<div class="boat-deliver-bar">` +
              (carriedFrags.length > 0
                ? `<button id="btnDeliverFragments" type="button" class="btn-primary">🔧 Entregar ${carriedFrags.length} Fragmento${carriedFrags.length > 1 ? 's' : ''} ao Ark</button>`
                : `<span class="rod-meta">🎒 Na bolsa: <b>0</b> fragmentos pendentes</span>`) +
              (boatStage >= 6
                ? `<button id="btnTestTurbines" type="button" class="${isDone ? 'btn-primary' : 'btn-tool'}">${isDone ? '🔥 Testar Turbinas (Potência Máx.)' : '⚡ Testar Ignição'}</button>`
                : '') +
            `</div>` +
          `</div>`;
        wrap.appendChild(top);

        // Modular Vessel Selector (automatically lists every registered BoatPrefabDef)
        const boatsApi = window.WildApp && window.WildApp.Boats;
        if (boatsApi && boatsApi.boatManager && boatsApi.listBoatPrefabs) {
          const bm = boatsApi.boatManager;
          const activeId = bm.getActiveBoatId({ game, audio: Audio });
          const selSec = document.createElement('div');
          selSec.className = 'clue-pack-section';
          selSec.innerHTML = `<div class="clue-pack-title"><span>⚓ Embarcações Disponíveis</span><span>Ativa: ${bm.getActivePrefab({ game, audio: Audio }).shortName}</span></div>`;
          const selGrid = document.createElement('div');
          selGrid.className = 'clue-pack-grid';
          boatsApi.listBoatPrefabs().forEach((pref) => {
            const unlocked = pref.isUnlocked(game);
            const isActive = activeId === pref.id;
            const bCard = document.createElement('div');
            bCard.className = `clue-pack-card ${isActive ? 'is-owned' : (unlocked ? 'is-next' : 'is-locked')}`;
            const wfTag = pref.movement.canClimbWaterfall ? ' • Escalada de Cachoeira' : ' • Remo Silencioso';
            bCard.innerHTML =
              `<div><b>${pref.icon} ${pref.name}</b>` +
              `<div class="rod-meta">${pref.description}</div>` +
              `<div class="rod-meta">Vel. Máx: <b>${pref.movement.maxSpeed.toFixed(1)} m/s</b>${wfTag}</div></div>`;
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            if (isActive) {
              sBtn.className = 'btn-tool';
              sBtn.innerText = '✓ Em Uso';
              sBtn.disabled = true;
            } else if (unlocked) {
              sBtn.className = 'btn-primary';
              sBtn.innerText = '⚓ Usar Barco';
              sBtn.onclick = () => {
                bm.selectBoat(pref.id, { game, audio: Audio });
                Audio.playUiBlip(760);
                showBanner(`${pref.icon} ${pref.name} selecionada!`, 2.0);
                saveProgress();
                updateHUD();
                openRobotShop('boat', true);
              };
            } else {
              sBtn.className = 'btn-tool';
              sBtn.innerText = pref.id === 'wood_starter' ? '🔒 Repare com 4 Tábuas' : `🔒 Estaleiro (${boatStage}/10)`;
              sBtn.disabled = true;
            }
            bCard.appendChild(sBtn);
            selGrid.appendChild(bCard);
          });
          selSec.appendChild(selGrid);
          wrap.appendChild(selSec);
        }

        // 4 Lotes de Pistas sequenciais (3 + 3 + 3 + 1)
        const packSec = document.createElement('div');
        packSec.className = 'clue-pack-section';
        packSec.innerHTML = `<div class="clue-pack-title"><span>🗺️ Pistas dos Artefatos (3 em 3 + Final)</span><span>Desbloqueados: ${game.unlockedCluePacks}/4</span></div>`;
        const packGrid = document.createElement('div');
        packGrid.className = 'clue-pack-grid';
        FRAGMENT_CLUE_PACKS.forEach(pk => {
          const owned = game.unlockedCluePacks >= pk.pack;
          const isNext = pk.pack === game.unlockedCluePacks + 1;
          const pPrice = getShopPrice(pk.price);
          const pc = document.createElement('div');
          pc.className = `clue-pack-card ${owned ? 'is-owned' : (isNext ? 'is-next' : 'is-locked')}`;
          pc.innerHTML = `<div><b>${pk.title}</b><div class="rod-meta">${pk.desc}</div></div>`;
          const pBtn = document.createElement('button');
          pBtn.id = `btnBuyCluePack${pk.pack}`;
          pBtn.type = 'button';
          if (owned) {
            pBtn.className = 'btn-tool'; pBtn.innerText = '✓ Ativo no Mapa'; pBtn.disabled = true;
          } else if (isNext) {
            pBtn.className = game.coins >= pPrice ? 'btn-primary' : 'btn-tool';
            pBtn.innerText = `🗺️ 🪙 ${pPrice}`;
            pBtn.onclick = () => { if (buyCluePack(pk.pack)) openRobotShop('boat', true); };
          } else {
            pBtn.className = 'btn-tool'; pBtn.innerText = `🔒 Lote ${pk.pack - 1}`; pBtn.disabled = true;
          }
          pc.appendChild(pBtn);
          packGrid.appendChild(pc);
        });
        packSec.appendChild(packGrid);
        wrap.appendChild(packSec);

        const fragGrid = document.createElement('div');
        fragGrid.className = 'boat-frag-grid';
        PAST_FRAGMENTS.forEach(fr => {
          const inst = isFragmentInstalled(fr.id);
          const fnd = isFragmentFound(fr.id);
          const carried = fnd && !inst;
          const clueOpen = fnd || isFragmentClueUnlocked(fr);
          const pIdx = getFragmentPackIndex(fr.stage);
          const card = document.createElement('div');
          card.className = `boat-frag-card ${inst ? 'is-installed' : (carried ? 'is-carried' : (!clueOpen ? 'rod-card-locked' : ''))}`;
          const stBadge = inst
            ? `<span class="boat-frag-status st-installed">✓ Montado</span>`
            : (carried
              ? `<span class="boat-frag-status st-carried">🎒 Na Bolsa</span>`
              : (!clueOpen
                ? `<span class="boat-frag-status st-missing">🔒 Lote ${pIdx}</span>`
                : `<span class="boat-frag-status st-missing">${fr.mode === 'explore' ? '🧭 Exploração' : '🎣 Pesca'}</span>`));
          card.innerHTML =
            `<div class="boat-frag-head"><span>${fr.icon} #${fr.stage} ${clueOpen ? fr.name : 'Fragmento Desconhecido'}</span>${stBadge}</div>` +
            `<div class="boat-frag-part">${fr.partLabel}</div>` +
            `<div class="boat-frag-clue">${inst
              ? fr.lore
              : (carried
                ? 'Entregue ao Ark para instalar esta peça no estaleiro!'
                : (!clueOpen
                  ? `🔒 Compre o <b>Lote ${pIdx} de Pistas</b> acima para revelar este fragmento no mapa.`
                  : `📍 <b>${fr.regionLabel}:</b> ${fr.clue}`))}</div>`;
          fragGrid.appendChild(card);
        });
        wrap.appendChild(fragGrid);
        list.appendChild(wrap);

        const delBtn = document.getElementById('btnDeliverFragments');
        if (delBtn) delBtn.addEventListener('click', () => deliverPastFragments(false));
        const revBtn = document.getElementById('btnTestTurbines');
        if (revBtn) revBtn.addEventListener('click', () => triggerTurbineTest(true));
      } else if (tab === 'camp') {
        const curWood = Math.max(0, Math.floor(game.oldWood || 0));
        const curHouseLv = Math.max(0, Math.floor(game.houseLv || 0));
        const curCrystals = Math.max(0, Math.floor(game.grottoCrystals || 0));
        const curIron = Math.max(0, Math.floor(game.grottoIron || 0));
        const collectedCnt = Array.isArray(game.collectedWoodSpots) ? game.collectedWoodSpots.length : 0;
        const canBuild = curHouseLv === 0 && curWood >= HOUSE_OLD_WOOD_NEEDED && game.coins >= HOUSE_BUILD_COST;
        const canUpgradeLv2 = curHouseLv === 1 && curCrystals >= 3 && curIron >= 3;

        const wrap = document.createElement('div');
        wrap.className = 'camp-tab-wrap';
        wrap.style.gridColumn = '1 / -1';
        wrap.style.display = 'flex';
        wrap.style.flexDirection = 'column';
        wrap.style.gap = '10px';

        const statusBar = document.createElement('div');
        statusBar.className = 'shop-counter-bar';
        statusBar.innerHTML =
          `<span><b>🏠 Casa do Jogador:</b> ${curHouseLv === 0 ? 'Lote vazio no Acampamento (Nv.0)' : (curHouseLv >= 2 ? 'Oficina de Cristais (Nv.2) ✓' : `Cabana Inicial do Pescador (Nv.${curHouseLv}) ✓`)}</span>` +
          `<span class="rod-meta">🪵 <b>Madeira Velha:</b> ${curWood}/${HOUSE_OLD_WOOD_NEEDED} (Pontos: ${collectedCnt}/${OLD_WOOD_SPOTS.length}) • 💎 <b>Cristais:</b> ${curCrystals}/3 • 🔩 <b>Ferro:</b> ${curIron}/3 • 🪙 <b>${game.coins}/${HOUSE_BUILD_COST}G</b></span>`;
        wrap.appendChild(statusBar);

        CAMP_UPGRADES.forEach(upg => {
          const isLv2 = upg.lv === 2;
          const isBuilt = curHouseLv >= upg.lv;
          const isLocked = isLv2 ? (!isBuilt && !canUpgradeLv2) : Boolean(upg.locked);
          const card = document.createElement('div');
          card.className = `rod-card ${isBuilt ? 'rod-card-active' : ''} ${isLocked ? 'rod-card-locked' : ''}`;

          const info = document.createElement('div');
          info.className = 'rod-info';
          if (upg.lv === 1) {
            info.innerHTML =
              `<b>🏠 Nv.1 — ${upg.name}</b>` +
              `<span class="rod-meta">${upg.desc}</span>` +
              `<span class="rod-meta">${isBuilt
                ? '✓ Cabana construída no lote leste do acampamento! Aproxime-se da porta e pressione [E] para entrar.'
                : `Requer: 🪵 ${upg.wood} Madeira Velha (${curWood}/${upg.wood}) • 🪙 ${upg.gold}G`}</span>`;
          } else {
            info.innerHTML =
              `<b>${isBuilt ? '💎' : (canUpgradeLv2 ? '✨' : '🔒')} Nv.${upg.lv} — ${upg.name}</b>` +
              `<span class="rod-meta">${upg.desc}</span>` +
              `<span class="${isBuilt || canUpgradeLv2 ? 'rod-meta' : 'rod-lock-note'}">${isBuilt
                ? '✓ Oficina de Cristais instalada! Recursos da Gruta Celestial integrados.'
                : `Requer: Cabana Nv.1 (${curHouseLv >= 1 ? '✓' : '✗'}) • 💎 Cristais (${curCrystals}/3) • 🔩 Ferro (${curIron}/3)`}</span>`;
          }

          const btn = document.createElement('button');
          btn.type = 'button';
          if (isBuilt) {
            btn.className = 'btn-tool';
            btn.innerText = isLv2 ? '✓ Expandida' : '✓ Construída';
            btn.disabled = true;
          } else if (isLv2) {
            btn.id = 'btnBuildHouseLv2';
            btn.className = canUpgradeLv2 ? 'btn-primary' : 'btn-tool';
            btn.innerText = canUpgradeLv2
              ? 'EXPANSÃO OFICINA DE CRISTAIS (Nv.2)'
              : '🔒 EXPANSÃO OFICINA DE CRISTAIS (Nv.2)';
            btn.disabled = !canUpgradeLv2;
            btn.onclick = () => { buildOrUpgradeHouse(); };
          } else {
            btn.id = 'btnBuildHouseLv1';
            btn.className = canBuild ? 'btn-primary' : 'btn-tool';
            btn.innerText = `CONSTRUIR CABANA (${HOUSE_OLD_WOOD_NEEDED} 🪵 • ${HOUSE_BUILD_COST}G)`;
            btn.disabled = !canBuild;
            btn.onclick = () => { buildOrUpgradeHouse(); };
          }

          card.appendChild(info);
          card.appendChild(btn);
          wrap.appendChild(card);
        });

        const tc = window.WildApp && window.WildApp.TownCatalog;
        if (tc && typeof tc.listBuildingDefs === 'function') {
          const defs = tc.listBuildingDefs();
          if (defs.length > 0) {
            const hdr = document.createElement('div');
            hdr.className = 'shop-counter-bar';
            hdr.innerHTML =
              `<span><b>🏗️ Construções da Cidade (Grade Espacial de Filgaia):</b></span>` +
              `<span class="rod-meta">Lotes demarcados crescem progressivamente — interaja no lote com [E] ou gerencie por aqui.</span>`;
            wrap.appendChild(hdr);
            defs.forEach(def => {
              const curBldLv = tc.getBuildingLevel(game, def.id);
              const curLvDef = tc.getBuildingLevelDef(game, def.id, curBldLv);
              const nextLv = curBldLv < def.maxLevel ? curBldLv + 1 : null;
              const nextDef = nextLv !== null ? tc.getBuildingLevelDef(game, def.id, nextLv) : null;
              const unlock = nextLv !== null ? tc.checkBuildingUnlock(game, def.id, nextLv) : { unlocked: true, missingReasons: [] };
              const afford = nextLv !== null ? tc.checkBuildingCost(game, def.id, nextLv) : { affordable: false, missingText: [] };
              const costLine = nextDef ? tc.formatBuildingCostShort(nextDef.cost) : 'Nível Máximo';

              const card = document.createElement('div');
              card.className = `rod-card ${curBldLv > 0 ? 'rod-card-active' : ''}`;
              const info = document.createElement('div');
              info.className = 'rod-info';
              info.innerHTML =
                `<b>${def.icon} ${def.name} (Nv.${curBldLv}/${def.maxLevel})</b>` +
                `<span class="rod-meta">Lote ${def.cells.join(', ')} • Estado atual: <b>${curLvDef ? curLvDef.name : '—'}</b></span>` +
                `<span class="${!unlock.unlocked ? 'rod-lock-note' : 'rod-meta'}">${nextDef
                  ? (!unlock.unlocked
                    ? `🔒 Próx. Nv.${nextLv} (${nextDef.name}): ${unlock.missingReasons.join(', ')}`
                    : `Próx. Nv.${nextLv} — ${nextDef.name}: ${costLine}${!afford.affordable ? ` • Falta: ${afford.missingText.join(', ')}` : ''}`)
                  : `✓ Estrutura máxima concluída — ${curLvDef ? curLvDef.benefits : ''}`}</span>`;

              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = (nextLv !== null && unlock.unlocked && afford.affordable) ? 'btn-primary' : 'btn-tool';
              btn.innerText = nextLv !== null ? '🏗️ Gerenciar' : '🏪 Abrir';
              btn.onclick = () => { Audio.playUiBlip(); openTownBuildingModal(def.id, true); };
              card.appendChild(info);
              card.appendChild(btn);
              wrap.appendChild(card);
            });
          }
        }

        list.appendChild(wrap);
      } else {
        renderArkRodManager(list, () => openRobotShop('rods', true));
      }

      const act = document.getElementById('modalActions');
      act.innerHTML = '';
      if (woodReady) {
        const quickWood = document.createElement('button');
        quickWood.className = 'btn-primary';
        quickWood.innerText = '🔨 Reparar Barco de Madeira (4/4)';
        quickWood.onclick = () => { if (deliverWoodPlanks()) openRobotShop(tab, true); };
        act.appendChild(quickWood);
      }
      if (carriedFrags.length > 0 && tab !== 'boat') {
        const quickDel = document.createElement('button');
        quickDel.className = 'btn-primary';
        quickDel.innerText = `🔧 Entregar ${carriedFrags.length} Fragmento${carriedFrags.length > 1 ? 's' : ''} (Barco)`;
        quickDel.onclick = () => deliverPastFragments(false);
        act.appendChild(quickDel);
      }
      if (game.order.done) {
        const claimBtn = document.createElement('button');
        claimBtn.className = 'btn-primary';
        claimBtn.innerText = `🎁 Resgatar +🪙${oDef.reward} (+${oDef.xp || 60} XP)`;
        claimBtn.onclick = () => { claimOrderReward(); openRobotShop(tab, true); };
        act.appendChild(claimBtn);
      }
      if (game.bucket.length > 0) {
        const sellVal = Math.round(game.bucket.reduce((s, f) => s + f.val, 0) * getValueMult());
        const sellBtn = document.createElement('button');
        sellBtn.className = 'btn-primary';
        sellBtn.innerText = `🪙 Vender Balde (+${sellVal})`;
        sellBtn.onclick = () => {
          const cnt = game.bucket.length;
          game.bucket.forEach(f => { game.pantry[f.sp.id] = (game.pantry[f.sp.id] || 0) + 1; });
          game.coins += sellVal; game.bucket = [];
          Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
          game.robotAnim.cheerT = 1.4;
          spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [1.0, 0.9, 0.35], 2.5, 'star');
          flashVignette('#facc15', 0.3);
          showBanner(`🪙 Vendeu ${cnt} peixe(s) por ${sellVal}!`, 1.3);
          updateHUD(); saveProgress(); openRobotShop(tab, true);
        };
        act.appendChild(sellBtn);
      }
      const ok = document.createElement('button');
      ok.className = 'btn-tool'; ok.innerText = 'Fechar';
      ok.onclick = () => { Audio.playUiBlip(540); closeModal(); };
      act.appendChild(ok);
      document.getElementById('modalOverlay').classList.remove('hidden');
    }
    function openRodModal() {
      openRobotShop('rods', true);
    }
    function openLureModal() {
      openRobotShop('lures', true);
    }
    function openStatusModal(tab = 'status') {
      Audio.playUiBlip(680);
      document.getElementById('modalCard').classList.add('modal-card-lg');
      document.getElementById('modalPortrait').classList.add('hidden');
      document.getElementById('modalTitle').innerText = '🎒 Menu do Pescador';
      document.getElementById('modalBadge').innerText = `🪙 ${game.coins}`;

      const tabsEl = document.getElementById('modalTabs');
      tabsEl.classList.remove('hidden');
      tabsEl.innerHTML = '';
      [
        { id: 'status', label: '🎒 Status & Balde' },
        { id: 'chronicle', label: '📜 Crônica' },
        { id: 'guide', label: '📖 Técnicas & Controles' },
        { id: 'audio', label: '🔊 Áudio' }
      ].forEach(tb => {
        const b = document.createElement('button');
        b.className = `modal-tab ${tab === tb.id ? 'modal-tab-active' : ''}`;
        b.innerText = tb.label;
        b.onclick = () => { Audio.playUiBlip(); openStatusModal(tb.id); };
        tabsEl.appendChild(b);
      });

      const list = document.getElementById('modalList');
      list.innerHTML = '';
      const useGrid = (tab === 'guide') || (tab === 'chronicle') || (tab === 'status' && game.bucket.length > 0);
      list.classList.toggle('modal-list-grid', useGrid);

      if (tab === 'audio') {
        const vols = Audio.getVolumes ? Audio.getVolumes() : { enabled: true, master: 0.9, music: 0.78, ambience: 0.85, sfx: 0.92 };
        const st = Audio.getAudioState ? Audio.getAudioState() : { samplesLoaded: 0, samplesTotal: 27, arkVoiceCount: 6 };
        document.getElementById('modalBody').innerHTML =
          `<b>Mixagem &amp; Áudio Espacial de Filgaia:</b> ajuste os canais separadamente (salvo automaticamente) ou teste os efeitos de cenário.`;

        const wrap = document.createElement('div');
        wrap.className = 'audio-mixer-wrap';

        const topBar = document.createElement('div');
        topBar.className = 'audio-status-bar';
        topBar.innerHTML =
          `<span id="audioSampleSummary">🎧 Amostras CC0: <b>${st.samplesLoaded}/${st.samplesTotal}</b> • Vozes do Ark: <b>${st.arkVoiceCount || 6}</b></span>` +
          `<button id="btnAudioModalToggle" type="button" class="${vols.enabled ? 'btn-primary' : 'btn-tool'}">${vols.enabled ? '🔊 Som: ON' : '🔇 Som: OFF'}</button>`;
        wrap.appendChild(topBar);

        const sliderGrid = document.createElement('div');
        sliderGrid.className = 'audio-slider-grid';
        [
          { key: 'master', id: 'volSliderMaster', label: '🎚️ Volume Geral (Master)', val: vols.master },
          { key: 'music', id: 'volSliderMusic', label: '🎵 Música & Violão', val: vols.music },
          { key: 'ambience', id: 'volSliderAmbience', label: '🌊 Ambiente (Fogo, Água, Clima)', val: vols.ambience },
          { key: 'sfx', id: 'volSliderSfx', label: '🔔 Efeitos & Vozes', val: vols.sfx }
        ].forEach(cfg => {
          const card = document.createElement('div');
          card.className = 'audio-slider-card';
          const pct = Math.round((cfg.val || 0) * 100);
          card.innerHTML =
            `<div class="audio-slider-head"><span>${cfg.label}</span><span id="${cfg.id}Pct" class="audio-slider-pct">${pct}%</span></div>` +
            `<input id="${cfg.id}" class="audio-range" type="range" min="0" max="100" step="1" value="${pct}" />`;
          const inp = card.querySelector('input');
          const pctEl = card.querySelector('.audio-slider-pct');
          inp.addEventListener('input', () => {
            initGameAudio();
            const nVal = Math.max(0, Math.min(100, parseInt(inp.value || '0', 10) || 0));
            pctEl.innerText = `${nVal}%`;
            if (Audio.setVolume) Audio.setVolume(cfg.key, nVal / 100);
          });
          sliderGrid.appendChild(card);
        });
        wrap.appendChild(sliderGrid);

        const testGrid = document.createElement('div');
        testGrid.className = 'audio-test-grid';
        testGrid.innerHTML =
          `<button id="btnTestArkVoice" type="button" class="btn-tool">🤖 Testar Voz Ark</button>` +
          `<button id="btnTestCampfire" type="button" class="btn-tool">🔥 Testar Fogueira</button>` +
          `<button id="btnTestBucket" type="button" class="btn-tool">🪣 Testar Balde</button>`;
        wrap.appendChild(testGrid);

        const fb = document.createElement('div');
        fb.id = 'audioTestFeedback';
        fb.className = 'audio-status-bar';
        fb.innerHTML = `<span>Clique em qualquer botão acima para ouvir um som no canal correspondente.</span>`;
        wrap.appendChild(fb);
        list.appendChild(wrap);

        const btnMuteModal = document.getElementById('btnAudioModalToggle');
        btnMuteModal.addEventListener('click', () => {
          initGameAudio();
          const on = Audio.toggleAudio();
          btnMuteModal.className = on ? 'btn-primary' : 'btn-tool';
          btnMuteModal.innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
          const topBtn = document.getElementById('btnAudio');
          if (topBtn) topBtn.innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
          if (on) Audio.playUiBlip();
        });

        document.getElementById('btnTestArkVoice').addEventListener('click', () => {
          initGameAudio();
          const v = Audio.testArkVoice ? Audio.testArkVoice() : Audio.playRobotTalk();
          const cur = Audio.getAudioState ? Audio.getAudioState() : st;
          fb.innerHTML = `<span>🤖 Ark emitiu voz #${(v ? v.index : 0) + 1}/6: <b>${v ? v.label : 'OK'}</b></span><span>Amostras: ${cur.samplesLoaded}/${cur.samplesTotal}</span>`;
        });
        document.getElementById('btnTestCampfire').addEventListener('click', () => {
          initGameAudio();
          if (Audio.testCampfireCue) Audio.testCampfireCue();
          else Audio.playCampfireCrackle(1.2);
          fb.innerHTML = `<span>🔥 Reproduzindo estalo de brasa &amp; fogueira no canal Ambiente.</span>`;
        });
        document.getElementById('btnTestBucket').addEventListener('click', () => {
          initGameAudio();
          if (Audio.testFishBucketCue) Audio.testFishBucketCue();
          fb.innerHTML = `<span>🪣 Reproduzindo peixes se debatendo dentro do balde.</span>`;
        });
      } else if (tab === 'guide') {
        document.getElementById('modalBody').innerHTML =
          `<b>Ritmo estilo Breath of Fire IV:</b> acompanhe o pulso verde na isca ou na barra <b>SINC</b> e <b>varie</b> os estilos abaixo após atingir TECH 1 para subir até <b>TECH 4 ★</b>.`;
        [
          { title: '⚡ Twitching — A ↔ D', meta: 'Alterne esquerda/direita no ritmo verde (Superfície/Meia-água).' },
          { title: '⬆️ Pulo Duplo — W → W', meta: 'Dois puxões curtos p/ cima no ritmo (bom p/ Enguia & Lúcio).' },
          { title: '⬇️ Queda Funda — S → S', meta: 'Dois toques p/ baixo no ritmo (ideal p/ Bagre, Pirarucu & Guardião).' },
          { title: '🌊 Stop & Go — Espaço → Espaço', meta: 'Toques curtos no Espaço/Recolher intercalados com pausa.' },
          { title: '🎮 Atalhos Rápidos', meta: 'V = 1ª/3ª Pessoa • Q = Guardar Vara • E = Interagir • R = Relançar • L / 1-7 = Iscas • B = Bestiário' }
        ].forEach(item => {
          const card = document.createElement('div');
          card.className = 'rod-card';
          card.innerHTML = `<div class="rod-info"><b>${item.title}</b><span class="rod-meta">${item.meta}</span></div>`;
          list.appendChild(card);
        });
      } else if (tab === 'chronicle') {
        const camp = game.campaign || {};
        const oDef = getCurrentOrderDef();
        const doneCaps = Math.min(STORY_CONTRACTS.length, game.storyStep || 0);
        const sonarTxt = camp.sonarCalibrated ? '📡 Sonar de Ressonância Calibrado ★ (2.85m)' : '📡 Sonar Padrão (Calibre no Cap. 7)';
        const cluesTxt = `${camp.vesperMet ? '✅ Vesper' : '⬜ Vesper'} • ${camp.ruinSteleRead ? '✅ Estela das Ruínas' : '⬜ Estela das Ruínas'} • ${camp.bellRung ? '✅ Sino Tocado' : '⬜ Sino Afogado'}`;
        document.getElementById('modalBody').innerHTML =
          `<div class="status-order-box">` +
            `<b>📜 Crônica de Filgaia (${doneCaps}/${STORY_CONTRACTS.length} Capítulos)</b><br>` +
            `<span class="rod-meta">${sonarTxt}</span><br>` +
            `<span class="rod-meta">🔍 Pistas &amp; Rituais: ${cluesTxt}</span>` +
          `</div>`;

        const renderArc = (hdrText, contracts) => {
          const hdr = document.createElement('div');
          hdr.className = 'chronicle-arc-hdr';
          hdr.innerText = hdrText;
          list.appendChild(hdr);
          contracts.forEach(c => {
            const isDone = game.storyStep >= c.cap;
            const isAct = !isDone && oDef.id === c.id;
            const card = document.createElement('div');
            card.className = `chronicle-item ${isDone ? 'is-done' : (isAct ? 'is-active' : 'is-locked')}`;
            const stText = isDone ? '✓ Concluído' : (isAct ? (game.order.done ? '🎁 Resgatar!' : `${game.order.prog}/${c.target}`) : '🔒 Futuro');
            const subHtml = isAct ? getOrderSubgoalsHtml(c) : '';
            card.innerHTML =
              `<div class="rod-info">` +
                `<b>Cap.${c.cap} — ${c.title}</b>` +
                `<span class="rod-meta">${c.desc}</span>` +
                subHtml +
                `<span class="rod-meta" style="color:#fde68a">Recompensa: +🪙${c.reward} • +${c.xp} XP</span>` +
              `</div>` +
              `<span class="chronicle-status">${stText}</span>`;
            list.appendChild(card);
          });
        };
        renderArc('⚔️ Ato I — Crônica do Cânion (Capítulos 1 a 6)', STORY_CONTRACTS.filter(c => c.cap <= 6));
        renderArc('🔔 Ato II — O Mistério do Sino Afogado (Capítulos 7 a 10)', STORY_CONTRACTS.filter(c => c.cap >= 7));
      } else {
        const bMax = getBucketMax();
        const sellVal = Math.round(game.bucket.reduce((s, f) => s + f.val, 0) * getValueMult());
        const oDef = getCurrentOrderDef();
        const rk = getRankInfo(game.xp);
        const capTag = oDef.cap ? `Contrato Cap.${oDef.cap}/${STORY_CONTRACTS.length}` : 'Encomenda';
        const wMap = { CLEAR: '🌤️ Limpo', WIND: '🍃 Vento', RAIN: '🌧️ Chuva', ETHER_RAIN: '✨ Éter' };
        const wLbl = wMap[game.weather.type] || '🌤️ Limpo';

        document.getElementById('modalBody').innerHTML =
          `<div class="rank-card">` +
            `<div class="rank-card-head">` +
              `<b>⭐ Patente Nv.${rk.cur.lv} — ${rk.cur.name}</b>` +
              `<span class="rod-meta">${rk.next ? `${game.xp}/${rk.next.xp} XP` : `${game.xp} XP (MÁX ★)`}</span>` +
            `</div>` +
            `<div class="xp-bar-wrap"><div class="xp-bar-fill" style="width:${Math.round(rk.prog * 100)}%"></div></div>` +
            `<span class="rod-meta">🎁 <b>Benefício:</b> ${rk.cur.perk}</span>` +
          `</div>` +
          `<div class="status-grid">` +
            `<div class="status-tile"><span class="status-tile-lbl">🪙 Moedas</span><span class="status-tile-val text-amber">${game.coins}</span></div>` +
            `<div class="status-tile"><span class="status-tile-lbl">🪣 Balde</span><span class="status-tile-val text-emerald">${game.bucket.length}/${bMax} ${sellVal > 0 ? `(+🪙${sellVal})` : ''}</span></div>` +
            `<div class="status-tile"><span class="status-tile-lbl">🎣 Equipamento</span><span class="status-tile-val">${game.equippedRod.short} • ${game.equippedLure.icon} ${game.equippedLure.short}</span></div>` +
            `<div class="status-tile"><span class="status-tile-lbl">⛵ Barco Turbina</span><span class="status-tile-val">${getInstalledBoatStage()}/10${getCarriedFragments().length > 0 ? ` (+${getCarriedFragments().length} bolsa)` : ''} • ${getTimePhaseBadge()}</span></div>` +
          `</div>` +
          `<div class="status-order-box ${game.order.done ? 'status-order-ready' : ''}">` +
            (game.order.done
              ? `🎁 <b>${capTag} Pronto (${oDef.title})!</b> Resgate <b>+🪙${oDef.reward} • +${oDef.xp || 60} XP</b> com o <b>Ark</b>.`
              : `📜 <b>${capTag} (${oDef.title}):</b> ${oDef.desc} — <b>${game.order.prog}/${oDef.target}</b> (+🪙${oDef.reward} • +${oDef.xp || 60} XP)`) +
            getOrderSubgoalsHtml(oDef) +
          `</div>`;

        if (game.bucket.length === 0) {
          const emptyCard = document.createElement('div');
          emptyCard.className = 'rod-card';
          emptyCard.innerHTML = `<div class="rod-info"><b>🪣 Balde vazio</b><span class="rod-meta">Segure na água para mirar e arremessar a isca.</span></div>`;
          list.appendChild(emptyCard);
        } else {
          game.bucket.forEach(c => {
            const card = document.createElement('div');
            card.className = `rod-card ${c.sp.type === 'LENDÁRIO' ? 'bestiary-legend' : ''}`;
            const val = Math.round(c.val * getValueMult());
            const fa = getFishAsset(c.sp);
            const icHtml = fa ? `<img class="fish-list-icon pixelated" src="${fa.iconUrl}" alt="" />` : '';
            card.innerHTML =
              icHtml +
              `<div class="rod-info"><b>${c.sp.name}</b><span class="rod-meta">${c.cm} cm • ${c.kg} kg • ${c.grade}</span></div>` +
              `<div class="bestiary-stats">🪙 ${val}</div>`;
            list.appendChild(card);
          });
        }
      }

      const act = document.getElementById('modalActions');
      act.innerHTML = '';
      [
        { label: '📖 Bestiário', fn: () => { Audio.playUiBlip(); openBestiaryModal(); } },
        { label: '🪝 Iscas', fn: () => { Audio.playUiBlip(); openLureModal(); } },
        { label: '🎣 Varas', fn: () => { Audio.playUiBlip(); openRodModal(); } },
        { label: '🏕️ Base', fn: () => { goToBase(false); } },
        { label: game.showSonar ? '📡 Sonar: ON' : '📡 Sonar: OFF', fn: () => { Audio.playUiBlip(); game.showSonar = !game.showSonar; saveProgress(); updateHUD(); openStatusModal(tab); } }
      ].forEach(b => {
        const el = document.createElement('button');
        el.className = 'btn-tool';
        el.innerText = b.label;
        el.onclick = b.fn;
        act.appendChild(el);
      });
      const ok = document.createElement('button');
      ok.className = 'btn-primary';
      ok.innerText = 'Fechar';
      ok.onclick = () => { Audio.playUiBlip(540); closeModal(); };
      act.appendChild(ok);
      document.getElementById('modalOverlay').classList.remove('hidden');
    }
    function getAvailableFishQty(fishId) {
      const pQty = game.pantry[fishId] || 0;
      const bQty = game.bucket.filter(b => b.sp.id === fishId).length;
      return pQty + bQty;
    }
    function cookCampfireRecipe(recipeId) {
      const rec = CAMPFIRE_RECIPES.find(r => r.id === recipeId);
      if (!rec) return false;
      const fishQty = getAvailableFishQty(rec.fishId);
      const matQty = game.materials[rec.matId] || 0;
      if (fishQty <= 0 || matQty <= 0) {
        Audio.playErrorBeep();
        showBanner(`⚠️ Requer 1x ${rec.fishName} e 1x ${rec.matName}!`, 1.5);
        return false;
      }
      if ((game.pantry[rec.fishId] || 0) > 0) {
        game.pantry[rec.fishId]--;
      } else {
        const idx = game.bucket.findIndex(b => b.sp.id === rec.fishId);
        if (idx >= 0) game.bucket.splice(idx, 1);
      }
      game.materials[rec.matId] = Math.max(0, matQty - 1);
      game.campBuff = rec.id;
      if (rec.id === 'ether_broth') {
        setWeather('ETHER_RAIN', 90);
      }
      Audio.playUpgradeBuy();
      flashVignette(rec.id === 'ether_broth' ? '#22d3ee' : '#fbbf24', 0.35);
      spawnSplashBurst(CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.75, CAMPFIRE_POS.z, 12, [1.0, 0.85, 0.35], 2.4, 'star');
      showBanner(`${rec.icon} ${rec.name} pronto! ${rec.desc}`, 2.1);
      updateHUD();
      saveProgress();
      return true;
    }
    function renderCampfireRecipes(listEl, statusSummaryHtml) {
      const baseSummary = typeof statusSummaryHtml === 'function' ? statusSummaryHtml() : statusSummaryHtml;
      const curPhase = getTimePhase();
      const modalBody = document.getElementById('modalBody');
      const vesperBar = isCartographerPresent()
        ? `<div class="campfire-vesper-bar"><span>🧭 <b>Vesper (Cartógrafo):</b> ${game.campaign.vesperMet ? 'Estudando cartas da Costa Submersa junto à fogueira.' : 'Um cartógrafo chegou à fogueira com relatos das ruínas!'}</span><button type="button" class="btn-primary" data-talk-vesper="1">🧭 Falar c/ Vesper</button></div>`
        : '';
      modalBody.innerHTML =
        baseSummary +
        `<div class="phase-picker-row"><span style="font-size:11px;opacity:.88">⏳ Aguardar horário:</span>` +
        ['DAWN', 'DAY', 'DUSK', 'NIGHT'].map(ph => {
          const inf = TIME_PHASE_INFO[ph];
          const act = ph === curPhase;
          return `<button type="button" class="phase-pick-btn${act ? ' is-active' : ''}" data-phase-pick="${ph}"${act ? ' disabled' : ''}>${inf.icon} ${inf.label}</button>`;
        }).join('') +
        `</div>` +
        vesperBar +
        `<div style="margin-top:8px;font-weight:700;color:#fde68a">🍲 Culinária de Acampamento (1 Bônus por Turno):</div>`;
      modalBody.querySelectorAll('[data-phase-pick]').forEach(btn => {
        btn.onclick = () => {
          const ph = btn.getAttribute('data-phase-pick');
          setTimePhase(ph, false);
          spawnFishes(true);
          updateHUD();
          saveProgress();
          Audio.playUiBlip(640);
          const badgeEl = document.getElementById('modalBadge');
          if (badgeEl) badgeEl.innerText = getTimePhaseBadge().toUpperCase();
          renderCampfireRecipes(listEl, statusSummaryHtml);
        };
      });
      modalBody.querySelectorAll('[data-talk-vesper]').forEach(btn => {
        btn.onclick = () => { openCartographerModal(); };
      });
      listEl.innerHTML = '';
      listEl.classList.add('modal-list-grid');
      CAMPFIRE_RECIPES.forEach(rec => {
        const fQty = getAvailableFishQty(rec.fishId);
        const mQty = game.materials[rec.matId] || 0;
        const isActive = game.campBuff === rec.id;
        const canCook = fQty > 0 && mQty > 0;
        const card = document.createElement('div');
        card.className = `rod-card ${isActive ? 'rod-card-active' : ''}`;
        const info = document.createElement('div');
        info.className = 'rod-info';
        info.innerHTML =
          `<b>${rec.icon} ${rec.name}${isActive ? ' ✓ ATIVO' : ''}</b>` +
          `<span class="rod-meta">${rec.desc}</span>` +
          `<span class="rod-meta">🐟 ${rec.fishName}: <b>${fQty}/1</b> • 🧂 ${rec.matName}: <b>${mQty}/1</b></span>`;
        const btn = document.createElement('button');
        if (isActive) {
          btn.className = 'btn-tool';
          btn.innerText = 'ATIVO';
          btn.disabled = true;
        } else {
          btn.className = canCook ? 'btn-primary' : 'btn-tool';
          btn.innerText = canCook ? 'Cozinhar' : 'Falta item';
          btn.onclick = () => {
            if (cookCampfireRecipe(rec.id)) {
              renderCampfireRecipes(listEl, statusSummaryHtml);
            }
          };
        }
        card.appendChild(info); card.appendChild(btn); listEl.appendChild(card);
      });
    }
    function goToBase(fromCampfire = false) {
      let rawSum = 0;
      game.bucket.forEach(f => {
        rawSum += f.val;
        game.pantry[f.sp.id] = (game.pantry[f.sp.id] || 0) + 1;
      });
      const sum = Math.round(rawSum * getValueMult());
      const cnt = game.bucket.length; game.coins += sum; game.bucket = [];
      game.campBuff = null;
      advanceTimePhase(); game.state = 'IDLE'; game.reeling = false;
      game.perfectCast = false; game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      resetTechState();
      Audio.setBattleMusic(false);
      Audio.updateLineTensionAudio(false, 0, false, false);
      Audio.updateCastChargeAudio(false, 0, 'YELLOW');
      if (cnt > 0) {
        Audio.playUpgradeBuy();
        game.robotAnim.cheerT = 1.65;
        Audio.playRobotReaction('cheer');
        spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.45, ROBOT_POS.z, 8, [1.0, 0.88, 0.35], 1.7, 'star');
      } else Audio.playUiBlip();
      spawnFishes(true); updateHUD(); saveProgress();
      const soldPrefix = cnt > 0 ? `Vendeu <b>${cnt} peixe(s)</b> por <b>🪙 ${sum}</b> (armazenados na despensa da fogueira)!<br>` : '';
      const buildSummaryHtml = () =>
        soldPrefix +
        `Descansou na fogueira! O tempo virou para <b>${getTimePhaseBadge()}</b>.<br><span style="opacity:.85">${getPhaseFaunaHint()}</span>`;
      showSimpleModal(
        fromCampfire ? '🔥 Fogueira do Acampamento' : '🏕️ Rancho do Cânion',
        getTimePhaseBadge().toUpperCase(),
        buildSummaryHtml(),
        [{ label: 'Continuar', primary: true, fn: closeModal }]
      );
      document.getElementById('modalCard').classList.add('modal-card-lg');
      renderCampfireRecipes(document.getElementById('modalList'), buildSummaryHtml);
    }
    function openExpeditionMap() {
      if (game.titleScreen) startGameFromTitle(true);
      if (game.state !== 'IDLE' || game.biomeTravel.active) {
        Audio.playErrorBeep();
        showBanner('⚠️ Termine a ação atual antes de viajar!', 1.2);
        return;
      }
      const loc = game.biome;
      const isSancQuest = game.order && (game.order.id === 'c9_ambar' || game.order.id === 'c10_soberano') && !game.order.done;
      const boatSt = getInstalledBoatStage();
      const boatReady = boatSt >= PAST_FRAGMENTS.length;
      const bossPending = boatReady && !game.octopusBossDefeated;
      const grottoUnlocked = boatReady && Boolean(game.octopusBossDefeated);
      const carryCnt = getCarriedFragments().length;
      const woodReady = Boolean(game.woodBoatRepaired);
      const html = `
        <div class="expedition-grid">
          <div class="expedition-card ${loc === 'canyon' ? 'is-current' : ''}">
            <div>
              <div class="expedition-head">
                <span class="expedition-title">🏞️ Área 1.0 • Cânion de Filgaia</span>
                <span class="expedition-state">${loc === 'canyon' ? 'Local Atual' : 'Acessível'}</span>
              </div>
              <p class="expedition-desc">Acampamento base do Mundo 1 (Deserto de Filgaia) com oficina &amp; estaleiro do Ark, barco de madeira navegável, fogueira, mural e cachoeira. Navegue ao sul para a Área 1.1!</p>
              <div class="expedition-tags">
                <span class="expedition-tag">Oficina &amp; Estaleiro Ark</span>
                <span class="expedition-tag">Barco Navegável 1.0</span>
                <span class="expedition-tag">Passagem Sul → 1.1</span>
              </div>
            </div>
            <button class="expedition-go-btn" data-biome-go="canyon" ${loc === 'canyon' ? 'disabled' : ''}>
              ${loc === 'canyon' ? '✓ Você está aqui' : '⛵ Retornar à Área 1.0 (Píer do Barco)'}
            </button>
          </div>
          <div class="expedition-card ${loc === 'sunken_bell' ? 'is-current' : ''}">
            <div>
              <div class="expedition-head">
                <span class="expedition-title">🔔 Área 1.1 • Santuário do Sino Afogado</span>
                <span class="expedition-state">${loc === 'sunken_bell' ? 'Local Atual' : (woodReady ? 'Desbloqueada' : `🔒 Barco ${game.woodPlanks}/${WOOD_PLANKS_NEEDED}`)}</span>
              </div>
              ${isSancQuest ? `<span class="expedition-quest-pill">📜 Missão Ativa • Cap.${getCurrentOrderDef().cap}</span>` : ''}
              <p class="expedition-desc">${woodReady
                ? 'Bacia alagada com torre submersa, arco de pedra e colunata antiga. Navegue livremente de barco, pesque em 360° ou cruze a Passagem de Retorno ao sudeste para voltar à Área 1.0.'
                : `O Barco de Madeira no píer sul está avariado. Pesque ${WOOD_PLANKS_NEEDED} Tábuas de Madeira (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}) e entregue ao Ark para reparar o barco e navegar até a Área 1.1.`}</p>
              <div class="expedition-tags">
                <span class="expedition-tag">Navegação Livre de Barco</span>
                <span class="expedition-tag">Pesca 360°</span>
                <span class="expedition-tag">Retorno Sudeste → 1.0</span>
              </div>
            </div>
            <button class="expedition-go-btn" data-biome-go="sunken_bell" ${(loc === 'sunken_bell' || !woodReady) ? 'disabled' : ''}>
              ${loc === 'sunken_bell' ? '✓ Você está aqui' : (woodReady ? '⛵ Zarpar para a Área 1.1' : `🔒 Requer Barco Reparado (${game.woodPlanks}/${WOOD_PLANKS_NEEDED} tábuas)`)}
            </button>
          </div>
          <div class="expedition-card expedition-card-next ${loc === 'celestial_grotto' ? 'is-current' : ((grottoUnlocked || bossPending) ? 'is-ready' : '')}">
            <div>
              <div class="expedition-head">
                <span class="expedition-title">💎 Área 2.0 • Gruta Celestial</span>
                <span class="expedition-state">${loc === 'celestial_grotto' ? 'Local Atual' : (grottoUnlocked ? 'Desbloqueada' : (bossPending ? '🐙 Chefe Pendente' : `🔒 Barco Turbo ${boatSt}/10`))}</span>
              </div>
              <p class="expedition-desc">${grottoUnlocked
                ? 'Caverna cristalina com lago interno, fábrica abandonada de mineração de cristais, jazidas de Cristais e Ferro e o redemoinho misterioso para a Fase 3!'
                : (bossPending
                  ? 'Seu Barco com Turbo (10/10) está pronto! Mas na primeira travessia você precisa derrotar o Oráculo da Fenda (Área 1.2) para liberar a passagem à Gruta Celestial.'
                  : `Acima da grande cachoeira repousa uma caverna cristalina com uma antiga fábrica abandonada. Reúna os 10 Fragmentos do Passado (${boatSt}/10 montados${carryCnt > 0 ? `, ${carryCnt} na bolsa` : ''}) para montar o Barco Turbo e enfrentar o Oráculo da Fenda.`)}</p>
              <div class="expedition-tags">
                <span class="expedition-tag">Barco Turbo 10/10</span>
                <span class="expedition-tag">${game.octopusBossDefeated ? '✓ Oráculo Derrotado' : 'Chefe: Oráculo da Fenda'}</span>
                <span class="expedition-tag">Cristais &amp; Ferro</span>
              </div>
            </div>
            ${bossPending
              ? `<button class="expedition-go-btn" data-boss-go="octopus_arena">🐙 Zarpar c/ Barco Turbo → Chefe Oráculo da Fenda (1.2)</button>`
              : `<button class="expedition-go-btn" data-biome-go="celestial_grotto" ${(loc === 'celestial_grotto' || !grottoUnlocked) ? 'disabled' : ''}>
                  ${loc === 'celestial_grotto' ? '✓ Você está aqui' : (grottoUnlocked ? '💎 Entrar na Área 2.0 (Gruta Celestial)' : `🔒 Requer Barco Turbo (${boatSt}/10)`)}
                </button>`}
          </div>
        </div>`;
      showSimpleModal('⛵ Mapa de Expedição', 'MUNDO 1 (1.0 & 1.1) • MUNDO 2 (2.0)', html, [{ label: 'Fechar', fn: closeModal }]);
      document.getElementById('modalCard').classList.add('modal-card-lg');
      document.querySelectorAll('[data-biome-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          const dest = btn.getAttribute('data-biome-go');
          if (!dest || dest === game.biome || btn.disabled) return;
          closeModal();
          travelToBiome(dest, false);
        });
      });
      document.querySelectorAll('[data-boss-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          closeModal();
          if (game.state !== 'IDLE' || game.biomeTravel.active) {
            Audio.playErrorBeep();
            showBanner('⚠️ Termine a ação atual antes de zarpar!', 1.2);
            return;
          }
          enterOctopusArena();
        });
      });
      const w2Btn = document.getElementById('btnWorld2Action');
      if (w2Btn) {
        w2Btn.addEventListener('click', () => {
          closeModal();
          if (boatReady) {
            travelToBiome('celestial_grotto', false);
          } else {
            openRobotShop('boat', false);
          }
        });
      }
    }

    function collectOldWoodSpot(idx) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= OLD_WOOD_SPOTS.length) return false;
      if (!Array.isArray(game.collectedWoodSpots)) game.collectedWoodSpots = [];
      if (game.collectedWoodSpots.includes(idx)) return false;
      game.collectedWoodSpots.push(idx);
      game.oldWood = Math.max(0, Math.floor(game.oldWood || 0)) + 1;
      if (Audio.playPickup) Audio.playPickup();
      else if (Audio.playCoin) Audio.playCoin();
      else if (Audio.playClueChime) Audio.playClueChime();
      else Audio.playUiBlip(820);
      const spot = OLD_WOOD_SPOTS[idx];
      if (spot) {
        spawnSplashBurst(spot[0], spot[1] + 0.35, spot[2], 10, [0.95, 0.78, 0.38], 2.2, 'star');
      }
      flashVignette('#f59e0b', 0.22);
      const ready = (game.houseLv || 0) === 0 && game.oldWood >= HOUSE_OLD_WOOD_NEEDED;
      showBanner(
        ready
          ? `🪵 Madeira Velha (${game.oldWood}/${HOUSE_OLD_WOOD_NEEDED})! Fale com o Ark (aba 🏠 Acampamento) para construir sua cabana!`
          : `🪵 Coletou Madeira Velha! (${game.oldWood}/${HOUSE_OLD_WOOD_NEEDED} p/ construir a cabana)`,
        2.5
      );
      saveProgress();
      updateHUD();
      return true;
    }

    function buildOrUpgradeHouse() {
      const curLv = Math.max(0, Math.floor(game.houseLv || 0));
      if (curLv === 1) {
        const curCrystals = Math.max(0, Math.floor(game.grottoCrystals || 0));
        const curIron = Math.max(0, Math.floor(game.grottoIron || 0));
        if (curCrystals < 3 || curIron < 3) {
          Audio.playErrorBeep();
          showBanner(`💎 Faltam recursos da Gruta Celestial (Cristais ${curCrystals}/3 • Ferro ${curIron}/3)!`, 2.0);
          return false;
        }
        game.grottoCrystals = curCrystals - 3;
        game.grottoIron = curIron - 3;
        game.houseLv = 2;
        initGameAudio();
        if (Audio.playSuccess) Audio.playSuccess();
        else if (Audio.playLevelUp) Audio.playLevelUp();
        else Audio.playVictoryFanfare();
        Audio.playRobotReaction('cheer');
        game.robotAnim.cheerT = 2.2;
        flashVignette('#38bdf8', 0.45);
        triggerImpactFlash('cyan', 0.45);
        spawnSplashBurst(HOUSE_CENTER.x, HOUSE_CENTER.y + 1.3, HOUSE_CENTER.z, 22, [0.42, 0.96, 1.0], 3.2, 'star');
        showBanner('💎 OFICINA DE CRISTAIS (Nv.2) CONSTRUÍDA! Sua cabana foi expandida com energia da Gruta Celestial!', 3.6);
        saveProgress();
        updateHUD();
        if (isModalOpen()) openRobotShop('camp', true);
        return true;
      }
      if (curLv !== 0) {
        Audio.playErrorBeep();
        showBanner('💎 Sua Oficina de Cristais (Nv.2) já foi construída!', 1.5);
        return false;
      }
      const curWood = Math.max(0, Math.floor(game.oldWood || 0));
      if (curWood < HOUSE_OLD_WOOD_NEEDED) {
        Audio.playErrorBeep();
        showBanner(`🪵 Faltam ${HOUSE_OLD_WOOD_NEEDED - curWood} Madeira(s) Velha(s)! Colete ao redor do acampamento.`, 1.8);
        return false;
      }
      if ((game.coins || 0) < HOUSE_BUILD_COST) {
        Audio.playErrorBeep();
        showBanner(`🪙 Precisa de ${HOUSE_BUILD_COST}G para construir a Cabana Inicial!`, 1.8);
        return false;
      }
      game.oldWood = curWood - HOUSE_OLD_WOOD_NEEDED;
      game.coins -= HOUSE_BUILD_COST;
      game.houseLv = 1;
      initGameAudio();
      if (Audio.playSuccess) Audio.playSuccess();
      else if (Audio.playLevelUp) Audio.playLevelUp();
      else Audio.playVictoryFanfare();
      Audio.playRobotReaction('cheer');
      game.robotAnim.cheerT = 2.0;
      flashVignette('#facc15', 0.45);
      triggerImpactFlash('gold', 0.42);
      spawnSplashBurst(HOUSE_CENTER.x, HOUSE_CENTER.y + 1.2, HOUSE_CENTER.z, 20, [1.0, 0.88, 0.34], 3.0, 'star');
      spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [0.45, 0.96, 1.0], 2.4, 'star');
      showBanner('🏠 CABANA INICIAL CONSTRUÍDA! Entre pela porta no lote leste para descansar, salvar e exibir seu peixe favorito!', 3.6);
      saveProgress();
      updateHUD();
      if (isModalOpen()) openRobotShop('camp', true);
      return true;
    }

    function buildOrUpgradeTownBuilding(buildingId = 'bait_shop') {
      const tc = window.WildApp && window.WildApp.TownCatalog;
      if (!tc || typeof tc.upgradeTownBuilding !== 'function') return false;
      const res = tc.upgradeTownBuilding(game, buildingId);
      if (!res.ok) {
        Audio.playErrorBeep();
        showBanner(`⚠️ ${res.reason || 'Não foi possível melhorar.'}`, 2.2);
        return false;
      }
      const def = res.def;
      const lvDef = res.levelDef;
      const pose = def ? tc.getBuildingWorldPose(def) : null;
      initGameAudio();
      if (Audio.playSuccess) Audio.playSuccess();
      else if (Audio.playLevelUp) Audio.playLevelUp();
      else Audio.playVictoryFanfare();
      if (Audio.playWoodCreak) Audio.playWoodCreak(0.32);
      flashVignette(res.level >= 3 ? '#38bdf8' : '#facc15', 0.42);
      triggerImpactFlash(res.level >= 3 ? 'cyan' : 'gold', 0.38);
      if (pose) {
        const col = res.level >= 3 ? [0.42, 0.96, 1.0] : [1.0, 0.88, 0.34];
        spawnSplashBurst(pose.position.x, pose.position.y + 1.25, pose.position.z, 20, col, 3.0, 'star');
      }
      showBanner(`${def ? def.icon : '🏗️'} ${def ? def.shortName : 'Construção'} Nv.${res.level}: ${lvDef ? lvDef.name : 'Concluída'}!`, 3.4);
      saveProgress();
      updateHUD();
      return true;
    }

    function openTownBuildingModal(buildingId = 'bait_shop', silent = false) {
      const tc = window.WildApp && window.WildApp.TownCatalog;
      if (!tc || typeof tc.getBuildingDef !== 'function') return;
      const def = tc.getBuildingDef(buildingId);
      if (!def) return;
      const curLv = tc.getBuildingLevel(game, buildingId);
      const lvDef = tc.getBuildingLevelDef(game, buildingId, curLv);
      const pose = tc.getBuildingWorldPose(def);
      const nextLv = curLv < def.maxLevel ? curLv + 1 : null;
      const nextDef = nextLv !== null ? tc.getBuildingLevelDef(game, buildingId, nextLv) : null;

      if (!silent) {
        initGameAudio();
        if (Audio.playUiBlip) Audio.playUiBlip(curLv >= 1 ? 740 : 580);
      }

      document.getElementById('modalCard').classList.add('modal-card-lg');
      const hasNpc = Boolean(def.npc && curLv >= def.npc.activeFromLevel);
      if (hasNpc) {
        drawBaitVendorPortrait();
        document.getElementById('modalPortrait').classList.remove('hidden');
      } else {
        document.getElementById('modalPortrait').classList.add('hidden');
      }
      document.getElementById('modalTitle').innerText = `${def.icon} ${def.name}`;
      document.getElementById('modalBadge').innerText = `Nv.${curLv}/${def.maxLevel} • 🪙 ${game.coins}`;

      const herbs = Math.max(0, Math.floor((game.materials && game.materials.frontier_herbs) || 0));
      const salt = Math.max(0, Math.floor((game.materials && game.materials.ether_salt) || 0));
      const curWood = Math.max(0, Math.floor(game.oldWood || 0));
      const greetText = lvDef && lvDef.npcGreeting ? lvDef.npcGreeting : '';
      document.getElementById('modalBody').innerHTML =
        `<div class="shop-counter-bar">` +
          `<span>${hasNpc ? `<b>${def.npc.name}:</b> ${greetText}` : `<b>Lote ${def.cells.join('–')} (${def.facing}):</b> ${greetText}`}</span>` +
          `<span class="rod-meta">📐 <b>Estado Atual:</b> ${lvDef ? lvDef.name : '—'} — ${lvDef ? lvDef.benefits : ''}</span>` +
          `<span class="rod-meta">🎒 <b>Estoque:</b> 🪙 ${game.coins} • 🪵 Madeira Velha: ${curWood} • 🌿 Ervas: ${herbs} • 💎 Sal de Éter: ${salt}</span>` +
        `</div>`;

      const tabsEl = document.getElementById('modalTabs');
      tabsEl.classList.remove('hidden');
      tabsEl.innerHTML = '';
      const tabBtn = document.createElement('button');
      tabBtn.className = 'modal-tab modal-tab-active';
      tabBtn.innerText = `${def.icon} ${def.shortName} (Nv.${curLv}/${def.maxLevel})`;
      tabsEl.appendChild(tabBtn);

      const list = document.getElementById('modalList');
      list.innerHTML = '';
      list.classList.add('modal-list-grid');

      const progWrap = document.createElement('div');
      progWrap.style.gridColumn = '1 / -1';
      progWrap.style.display = 'flex';
      progWrap.style.flexDirection = 'column';
      progWrap.style.gap = '8px';

      const stepsHtml = def.levels.map(l => {
        const cls = l.level <= curLv ? 'is-done' : '';
        return `<span class="campaign-chip ${cls}">${l.level <= curLv ? '✓' : `Nv.${l.level}`} ${l.name}</span>`;
      }).join('');
      const strip = document.createElement('div');
      strip.className = 'shop-counter-bar';
      strip.innerHTML = `<div class="campaign-subgoals">${stepsHtml}</div>`;
      progWrap.appendChild(strip);

      const upgCard = document.createElement('div');
      if (nextDef) {
        const unlock = tc.checkBuildingUnlock(game, buildingId, nextLv);
        const afford = tc.checkBuildingCost(game, buildingId, nextLv);
        const canDo = unlock.unlocked && afford.affordable;
        upgCard.className = `rod-card ${canDo ? 'rod-card-active' : (!unlock.unlocked ? 'rod-card-locked' : '')}`;
        const info = document.createElement('div');
        info.className = 'rod-info';
        info.innerHTML =
          `<b>${unlock.unlocked ? '🔨' : '🔒'} Próxima Obra — Nv.${nextLv}: ${nextDef.name}</b>` +
          `<span class="rod-meta">${nextDef.benefits}</span>` +
          `<span class="${!unlock.unlocked ? 'rod-lock-note' : 'rod-meta'}">` +
            `Custo: <b>${tc.formatBuildingCostShort(nextDef.cost)}</b>` +
            `${!unlock.unlocked ? ` • 🔒 ${unlock.missingReasons.join(', ')}` : (!afford.affordable ? ` • Falta: ${afford.missingText.join(', ')}` : ' • Pronto para construir!')}` +
          `</span>`;
        const btn = document.createElement('button');
        btn.id = 'btnUpgradeTownBuilding';
        btn.type = 'button';
        btn.className = canDo ? 'btn-primary' : 'btn-tool';
        btn.disabled = !canDo;
        btn.innerText = nextLv === 1 ? '🔨 Construir Nv.1' : `⬆️ Melhorar Nv.${nextLv}`;
        btn.onclick = () => {
          if (buildOrUpgradeTownBuilding(buildingId)) {
            openTownBuildingModal(buildingId, true);
          }
        };
        upgCard.appendChild(info);
        upgCard.appendChild(btn);
      } else {
        upgCard.className = 'rod-card rod-card-active';
        const info = document.createElement('div');
        info.className = 'rod-info';
        info.innerHTML =
          `<b>✨ Estrutura no Nível Máximo (Nv.${curLv}/${def.maxLevel})</b>` +
          `<span class="rod-meta">${lvDef ? lvDef.benefits : ''}</span>`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-tool';
        btn.disabled = true;
        btn.innerText = '✓ Máximo';
        upgCard.appendChild(info);
        upgCard.appendChild(btn);
      }
      progWrap.appendChild(upgCard);
      list.appendChild(progWrap);

      if (buildingId === 'bait_shop') {
        if (curLv >= 1) {
          renderLureCards(list, () => openTownBuildingModal(buildingId, true), pose.position);
        } else {
          const lockedNote = document.createElement('div');
          lockedNote.className = 'shop-counter-bar';
          lockedNote.style.gridColumn = '1 / -1';
          lockedNote.innerHTML =
            `<span>🪝 <b>Vitrine de Iscas da Talia:</b> construa a <b>Barraca de Madeira e Tecido (Nv.1)</b> acima para liberar o balcão de iscas com desconto progressivo!</span>`;
          list.appendChild(lockedNote);
        }
      }

      const act = document.getElementById('modalActions');
      act.innerHTML = '';
      const ok = document.createElement('button');
      ok.className = 'btn-tool';
      ok.innerText = 'Fechar';
      ok.onclick = () => { Audio.playUiBlip(540); closeModal(); };
      act.appendChild(ok);
      document.getElementById('modalOverlay').classList.remove('hidden');
    }

    function setHouseFeedback(msg) {
      const fb = document.getElementById('houseFeedback');
      if (fb) fb.innerText = msg || '';
    }

    function renderHouseInterior() {
      const overlay = document.getElementById('houseOverlay');
      if (!overlay) return;
      const phase = getTimePhase();
      const wx = (game.weather && game.weather.type) ? game.weather.type : 'CLEAR';
      const phaseClasses = ['phase-DAWN', 'phase-DAY', 'phase-DUSK', 'phase-NIGHT'];
      const wxClasses = ['wx-CLEAR', 'wx-RAIN', 'wx-ETHER_RAIN', 'wx-WIND'];
      phaseClasses.forEach(c => overlay.classList.remove(c));
      wxClasses.forEach(c => overlay.classList.remove(c));
      overlay.classList.add(`phase-${phase}`);
      overlay.classList.add(`wx-${wx}`);

      const phInfo = TIME_PHASE_INFO[phase] || TIME_PHASE_INFO.DAY;
      const wxMap = { CLEAR: 'Céu Limpo', RAIN: 'Chuva', ETHER_RAIN: 'Chuva de Éter', WIND: 'Vento Forte' };
      const wxLbl = wxMap[wx] || 'Céu Limpo';
      const winText = `${phInfo.icon} ${phInfo.label} • ${wxLbl}`;
      const winEl = document.getElementById('houseWindowText') || document.getElementById('houseWindowStatus');
      if (winEl) winEl.innerText = winText;
      const timeBadgeEl = document.getElementById('houseTimeBadge');
      if (timeBadgeEl) timeBadgeEl.innerText = winText;
      const winLblEl = document.getElementById('houseWindowLabel');
      if (winLblEl) {
        winLblEl.innerText = wx === 'ETHER_RAIN'
          ? 'Chuva de Éter'
          : (phase === 'NIGHT' ? 'Luz da Lua' : (phase === 'DAWN' ? 'Amanhecer' : (phase === 'DUSK' ? 'Entardecer' : 'Luz do Sol')));
      }
      const roomEl = document.getElementById('houseRoom');
      if (roomEl) {
        phaseClasses.forEach(c => roomEl.classList.remove(c));
        wxClasses.forEach(c => roomEl.classList.remove(c));
        roomEl.classList.add(`phase-${phase}`);
        roomEl.classList.add(`wx-${wx}`);
      }

      const houseLv = Math.max(0, Math.floor(game.houseLv || 0));
      const isLv2 = houseLv >= 2;
      overlay.classList.toggle('house-lv2', isLv2);
      const titleEl = document.getElementById('houseTitleText');
      if (titleEl) titleEl.innerText = isLv2 ? '💎 OFICINA DE CRISTAIS' : '🏠 CABANA DO PESCADOR';
      const badgeEl = document.getElementById('houseLvBadge');
      if (badgeEl) badgeEl.innerText = isLv2 ? 'NV.2 • CRISTAIS' : `NV.${Math.max(1, houseLv)}`;
      const grottoPill = document.getElementById('houseGrottoPill');
      if (grottoPill) {
        grottoPill.innerText = `💎 ${Math.max(0, Math.floor(game.grottoCrystals || 0))} • 🔩 ${Math.max(0, Math.floor(game.grottoIron || 0))}`;
      }
      const lampEl = document.getElementById('houseCrystalLamp');
      if (lampEl) lampEl.classList.toggle('hidden', !isLv2);

      const isCold = phase === 'NIGHT' || phase === 'DUSK' || phase === 'DAWN' || wx === 'RAIN' || wx === 'ETHER_RAIN';
      const heaterEl = document.getElementById('houseHeaterState') || document.getElementById('houseHeaterStatus');
      if (heaterEl) {
        if (isLv2) {
          heaterEl.innerText = isCold
            ? '💠 Caldeira de Cristal ativa — calor suave & chaminé reforçada'
            : '💠 Núcleo de Cristal em espera (Oficina Nv.2)';
        } else {
          heaterEl.innerText = isCold
            ? '🔥 Aquecedor aceso — fumaça subindo pela chaminé metálica'
            : '🪵 Aquecedor em brasa baixa (dia claro)';
        }
        heaterEl.classList.toggle('is-lit', isCold || isLv2);
      }
      overlay.classList.toggle('heater-on', isCold || isLv2);

      const frameEl = document.getElementById('houseFrameFish');
      const frameImg = document.getElementById('houseFrameImg');
      const frameLbl = document.getElementById('houseFrameLabel');
      const frameEmpty = document.getElementById('houseFrameEmpty');
      const frameCap = document.getElementById('houseFrameCaption');
      const fid = game.houseFrameFishId;
      const sp = fid ? SPECIES.find(s => s.id === fid) : null;
      const rec = (sp && game.bestiary) ? game.bestiary[sp.id] : null;
      const fa = sp ? getFishAsset(sp) : null;
      if (sp && rec && rec.count > 0) {
        const cmTxt = rec.maxCm ? `${rec.maxCm} cm` : '';
        const text = `${sp.name}${cmTxt ? ` — ${cmTxt}` : ''}`;
        if (frameImg) {
          if (fa && fa.iconUrl) frameImg.src = fa.iconUrl;
          frameImg.alt = sp.name;
          frameImg.classList.remove('hidden');
        }
        if (frameEmpty) frameEmpty.classList.add('hidden');
        if (frameCap) frameCap.innerText = `🖼️ ${text}`;
        if (frameLbl) frameLbl.innerText = text;
        if (frameEl && !frameImg && !frameLbl) {
          frameEl.innerHTML =
            (fa && fa.iconUrl ? `<img class="pixelated house-frame-sprite" src="${fa.iconUrl}" alt="${sp.name}" />` : '') +
            `<div class="house-frame-caption">${text}</div>`;
        }
      } else {
        if (frameImg) frameImg.classList.add('hidden');
        if (frameEmpty) frameEmpty.classList.remove('hidden');
        if (frameCap) frameCap.innerText = '🖼️ Quadro de Peixe';
        if (frameLbl) frameLbl.innerText = 'Quadro vazio — clique para exibir um peixe';
        if (frameEl && !frameImg && !frameLbl) {
          frameEl.innerHTML = `<div class="house-frame-caption">Quadro vazio — clique para exibir um peixe</div>`;
        }
      }
    }

    function enterPlayerHouse() {
      if ((game.houseLv || 0) < 1) {
        Audio.playErrorBeep();
        showBanner('🏠 Construa sua Cabana Inicial na aba Acampamento do Ark primeiro!', 1.9);
        return false;
      }
      if (isModalOpen()) closeModal();
      if (game.player && !game.inHouse) {
        game.houseReturnPos = {
          x: game.player.x,
          y: game.player.y,
          z: game.player.z,
          yaw: game.player.yaw || 0
        };
      }
      game.inHouse = true;
      game.mode = 'EXPLORE';
      game.state = 'IDLE';
      game.reeling = false;
      if (game.player) {
        game.player.x = 0.0;
        game.player.y = 0.0;
        game.player.z = 1.95;
        game.player.yaw = Math.PI;
        game.player.moveTarget = null;
        game.player.pendingInteract = null;
        game.player.vx = 0;
        game.player.vz = 0;
        game.player.speed = 0;
      }
      // Hide old 2D overlay — the WebGL canvas now renders the 3D house interior!
      const overlay = document.getElementById('houseOverlay');
      if (overlay) overlay.classList.add('hidden');
      const picker = document.getElementById('houseFramePicker');
      if (picker) picker.classList.add('hidden');
      showBanner((game.houseLv || 0) >= 2
        ? '💎 Oficina de Cristais (Nv.2) — WASD/clique para andar • E para interagir • Esc/porta para sair'
        : '🏠 Cabana do Pescador — WASD/clique para andar • E para interagir • Esc/porta para sair', 3.0);
      renderHouseInterior();
      Audio.playUiBlip(620);
      if (updateHUD) updateHUD();
      return true;
    }

    function exitPlayerHouse() {
      game.inHouse = false;
      const overlay = document.getElementById('houseOverlay');
      if (overlay) overlay.classList.add('hidden');
      const picker = document.getElementById('houseFramePicker');
      if (picker) picker.classList.add('hidden');
      if (game.player) {
        const ret = game.houseReturnPos;
        if (ret) {
          game.player.x = ret.x;
          game.player.y = ret.y;
          game.player.z = ret.z;
          game.player.yaw = ret.yaw || 0;
        }
        game.player.moveTarget = null;
        game.player.pendingInteract = null;
        game.player.vx = 0;
        game.player.vz = 0;
        game.player.speed = 0;
      }
      Audio.playUiBlip(500);
      if (updateHUD) updateHUD();
      return true;
    }

    function sleepInHouseBed() {
      saveProgress();
      advanceTimePhase();
      spawnFishes(true);
      const ph = getTimePhase();
      const phInfo = TIME_PHASE_INFO[ph] || TIME_PHASE_INFO.DAY;
      const wx = (game.weather && game.weather.type) ? game.weather.type : 'CLEAR';
      const wxMap = { CLEAR: 'céu limpo', RAIN: 'chuva suave', ETHER_RAIN: 'chuva de éter ✨', WIND: 'vento fresco' };
      const wxDesc = wxMap[wx] || 'céu limpo';
      const msg = `💤 Jogo salvo! Você acordou no ${phInfo.icon} ${phInfo.label} (${wxDesc}). ${getPhaseFaunaHint()}`;
      setHouseFeedback(msg);
      showBanner(msg, 3.2);
      if (Audio.playClueChime) Audio.playClueChime();
      else Audio.playUiBlip(680);
      renderHouseInterior();
      updateHUD();
      saveProgress();
      return true;
    }

    function openHouseFramePicker() {
      const picker = document.getElementById('houseFramePicker');
      if (!picker) return false;
      // Temporarily show parent overlay container in pass-through mode only if picker lives inside #houseOverlay
      const overlay = document.getElementById('houseOverlay');
      if (overlay && overlay.contains(picker)) {
        overlay.classList.remove('hidden');
        overlay.classList.add('is-picker-only');
      }
      const listEl = document.getElementById('houseFramePickerList') || document.getElementById('houseFramePickerGrid') || picker;
      if (listEl !== picker) listEl.innerHTML = '';
      const captured = SPECIES.filter(sp => game.bestiary && game.bestiary[sp.id] && game.bestiary[sp.id].count > 0);
      if (captured.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'rod-meta';
        empty.innerText = 'Nenhum peixe registrado no Bestiário ainda. Pesque uma espécie para emoldurar!';
        listEl.appendChild(empty);
      } else {
        captured.forEach(sp => {
          const rec = game.bestiary[sp.id];
          const fa = getFishAsset(sp);
          const item = document.createElement('button');
          item.type = 'button';
          item.className = `rod-card house-frame-option ${game.houseFrameFishId === sp.id ? 'rod-card-active' : ''}`;
          item.innerHTML =
            (fa && fa.iconUrl ? `<img class="fish-list-icon pixelated" src="${fa.iconUrl}" alt="${sp.name}" />` : '') +
            `<div class="rod-info"><b>${sp.name}</b><span class="rod-meta">Recorde: ${rec.maxCm || sp.avgCm || sp.baseCm} cm${rec.trophy ? ' 👑' : ''}</span></div>`;
          item.onclick = () => { selectHouseFrameFish(sp.id); };
          listEl.appendChild(item);
        });
      }
      picker.classList.remove('hidden');
      Audio.playUiBlip(640);
      return true;
    }

    function selectHouseFrameFish(id) {
      const valid = id && SPECIES.some(s => s.id === id);
      game.houseFrameFishId = valid ? id : null;
      saveProgress();
      const picker = document.getElementById('houseFramePicker');
      if (picker) picker.classList.add('hidden');
      const overlay = document.getElementById('houseOverlay');
      if (overlay) {
        overlay.classList.remove('is-picker-only');
        if (game.inHouse) overlay.classList.add('hidden');
      }
      renderHouseInterior();
      if (valid) {
        const sp = SPECIES.find(s => s.id === id);
        const rec = game.bestiary ? game.bestiary[id] : null;
        const msg = `🖼️ ${sp.name}${rec && rec.maxCm ? ` (${rec.maxCm} cm)` : ''} colocado no quadro da parede!`;
        setHouseFeedback(msg);
        showBanner(msg, 2.5);
      }
      Audio.playUiBlip(780);
      return true;
    }

    function openHouseWardrobeModal(tab = game.wardrobeTab || 'hat', previewId = null) {
      game.wardrobeTab = tab;
      if (!Array.isArray(game.unlockedSkins)) game.unlockedSkins = [];
      if (!game.equippedSkins || typeof game.equippedSkins !== 'object') {
        game.equippedSkins = { hat: null, shirt: null, pants: null, shoes: null, rod: null, lure: null, boat: null };
      }
      if (!Array.isArray(game.houseCollectibles)) game.houseCollectibles = [];

      document.getElementById('modalCard').classList.add('modal-card-lg');
      document.getElementById('modalPortrait').classList.add('hidden');
      document.getElementById('modalTitle').innerText = '🪞 Provador & Estante da Cabana';
      document.getElementById('modalBadge').innerText = `🏅 ${game.trophyTokens || 0} Selos`;

      const tabsEl = document.getElementById('modalTabs');
      tabsEl.classList.remove('hidden');
      tabsEl.innerHTML = '';
      const tabDefs = [
        { id: 'hat', label: '🎩 Chapéu' },
        { id: 'shirt', label: '🧥 Camisa' },
        { id: 'pants', label: '👖 Calça' },
        { id: 'shoes', label: '👢 Sapatos' },
        { id: 'rod', label: '🎣 Vara' },
        { id: 'lure', label: '🪝 Isca' },
        { id: 'boat', label: '⛵ Barco' },
        { id: 'house', label: '🏺 Casa' }
      ];
      tabDefs.forEach(tb => {
        const b = document.createElement('button');
        b.className = `modal-tab ${tab === tb.id ? 'modal-tab-active' : ''}`;
        b.innerText = tb.label;
        b.onclick = () => { Audio.playUiBlip(); openHouseWardrobeModal(tb.id, null); };
        tabsEl.appendChild(b);
      });

      const previewOutfit = { ...game.equippedSkins };
      if (previewId && ['hat', 'shirt', 'pants', 'shoes'].includes(tab)) {
        previewOutfit[tab] = previewId === '__default__' ? null : previewId;
      }

      document.getElementById('modalBody').innerHTML =
        `<div class="wardrobe-top-bar">` +
          `<span>Troque seus <b>🏅 Selos de Coleção</b> (obtidos ao bater Metas Mínimas 🔬 e Máximas 👑) por skins e relíquias para sua cabana!</span>` +
        `</div>`;

      const list = document.getElementById('modalList');
      list.innerHTML = '';
      list.classList.remove('modal-list-grid');

      const layout = document.createElement('div');
      layout.className = 'wardrobe-layout';

      // Left: Live Front-Facing Player Preview
      const prevPane = document.createElement('div');
      prevPane.className = 'wardrobe-preview-pane';
      const prevCanvas = document.createElement('canvas');
      prevCanvas.id = 'wardrobePreviewCanvas';
      prevCanvas.width = 160;
      prevCanvas.height = 160;
      prevCanvas.className = 'pixelated wardrobe-preview-canvas';
      prevPane.appendChild(prevCanvas);
      const prevLbl = document.createElement('div');
      prevLbl.className = 'wardrobe-preview-label';
      prevLbl.innerHTML = `<b>Prévia do Pescador</b><span class="rod-meta">🏅 Selos: ${game.trophyTokens || 0}</span>`;
      prevPane.appendChild(prevLbl);
      if (tex.renderHeroPreview) tex.renderHeroPreview(prevCanvas, previewOutfit);
      layout.appendChild(prevPane);

      // Right: Items for active tab
      const itemsPane = document.createElement('div');
      itemsPane.className = 'wardrobe-items-pane';

      if (tab === 'house') {
        HOUSE_COLLECTIBLES.forEach(col => {
          const owned = game.unlockedSkins.includes(col.id);
          const placed = game.houseCollectibles.includes(col.id);
          const card = document.createElement('div');
          card.className = `rod-card ${placed ? 'rod-card-active' : ''} ${!owned ? 'rod-card-locked' : ''}`;
          const info = document.createElement('div');
          info.className = 'rod-info';
          info.innerHTML = `<b>${col.icon} ${col.name}</b><span class="rod-meta">${col.desc}</span>`;
          const btn = document.createElement('button');
          btn.type = 'button';
          if (!owned) {
            btn.className = (game.trophyTokens || 0) >= col.cost ? 'btn-primary' : 'btn-tool';
            btn.innerText = `🏅 ${col.cost}`;
            btn.onclick = () => {
              if ((game.trophyTokens || 0) >= col.cost) {
                game.trophyTokens -= col.cost;
                game.unlockedSkins.push(col.id);
                game.houseCollectibles.push(col.id);
                Audio.playUpgradeBuy();
                saveProgress(); updateHUD(); renderHouseInterior();
                openHouseWardrobeModal('house', null);
              } else {
                Audio.playErrorBeep();
                showBanner(`🏅 Precisa de ${col.cost} Selos de Coleção!`, 1.5);
              }
            };
          } else {
            btn.className = placed ? 'btn-tool' : 'btn-primary';
            btn.innerText = placed ? '✓ Na Estante' : 'Colocar na Casa';
            btn.onclick = () => {
              if (placed) game.houseCollectibles = game.houseCollectibles.filter(id => id !== col.id);
              else game.houseCollectibles.push(col.id);
              Audio.playUiBlip(placed ? 620 : 880);
              saveProgress(); renderHouseInterior();
              openHouseWardrobeModal('house', null);
            };
          }
          card.appendChild(info); card.appendChild(btn); itemsPane.appendChild(card);
        });
      } else {
        // Default option card
        const curEquipped = game.equippedSkins[tab] || null;
        const defCard = document.createElement('div');
        defCard.className = `rod-card ${!curEquipped ? 'rod-card-active' : ''}`;
        defCard.innerHTML = `<div class="rod-info"><b>Visual Padrão de Filgaia</b><span class="rod-meta">Aparência clássica original.</span></div>`;
        const defBtn = document.createElement('button');
        defBtn.type = 'button';
        defBtn.className = !curEquipped ? 'btn-tool' : 'btn-primary';
        defBtn.innerText = !curEquipped ? '✓ Equipada' : 'Equipar';
        defBtn.disabled = !curEquipped;
        defBtn.onclick = () => {
          game.equippedSkins[tab] = null;
          if (['hat', 'shirt', 'pants', 'shoes'].includes(tab) && tex.rebuildHeroTextures) {
            tex.rebuildHeroTextures(tex, game.equippedSkins);
          }
          Audio.playUiBlip(740);
          saveProgress(); updateHUD();
          openHouseWardrobeModal(tab, '__default__');
        };
        defCard.appendChild(defBtn);
        defCard.onclick = () => {
          if (['hat', 'shirt', 'pants', 'shoes'].includes(tab) && tex.renderHeroPreview) {
            tex.renderHeroPreview(prevCanvas, { ...game.equippedSkins, [tab]: null });
          }
        };
        itemsPane.appendChild(defCard);

        REWARD_SKINS.filter(s => s.slot === tab).forEach(sk => {
          const owned = game.unlockedSkins.includes(sk.id);
          const isEq = curEquipped === sk.id;
          const card = document.createElement('div');
          card.className = `rod-card ${isEq ? 'rod-card-active' : ''} ${!owned ? 'rod-card-locked' : ''}`;
          card.innerHTML = `<div class="rod-info"><b>${sk.name}</b><span class="rod-meta">${sk.desc}</span></div>`;
          card.onclick = () => {
            if (['hat', 'shirt', 'pants', 'shoes'].includes(tab) && tex.renderHeroPreview) {
              tex.renderHeroPreview(prevCanvas, { ...game.equippedSkins, [tab]: sk.id });
            }
          };
          const btn = document.createElement('button');
          btn.type = 'button';
          if (!owned) {
            btn.className = (game.trophyTokens || 0) >= sk.cost ? 'btn-primary' : 'btn-tool';
            btn.innerText = `🏅 ${sk.cost}`;
            btn.onclick = (ev) => {
              ev.stopPropagation();
              if ((game.trophyTokens || 0) >= sk.cost) {
                game.trophyTokens -= sk.cost;
                game.unlockedSkins.push(sk.id);
                game.equippedSkins[tab] = sk.id;
                if (['hat', 'shirt', 'pants', 'shoes'].includes(tab) && tex.rebuildHeroTextures) {
                  tex.rebuildHeroTextures(tex, game.equippedSkins);
                }
                Audio.playUpgradeBuy();
                saveProgress(); updateHUD();
                openHouseWardrobeModal(tab, sk.id);
              } else {
                Audio.playErrorBeep();
                showBanner(`🏅 Precisa de ${sk.cost} Selos de Coleção!`, 1.5);
              }
            };
          } else {
            btn.className = isEq ? 'btn-tool' : 'btn-primary';
            btn.innerText = isEq ? '✓ Equipada' : 'Equipar';
            btn.disabled = isEq;
            btn.onclick = (ev) => {
              ev.stopPropagation();
              game.equippedSkins[tab] = sk.id;
              if (['hat', 'shirt', 'pants', 'shoes'].includes(tab) && tex.rebuildHeroTextures) {
                tex.rebuildHeroTextures(tex, game.equippedSkins);
              }
              Audio.playUiBlip(880);
              saveProgress(); updateHUD();
              openHouseWardrobeModal(tab, sk.id);
            };
          }
          card.appendChild(btn);
          itemsPane.appendChild(card);
        });
      }

      layout.appendChild(itemsPane);
      list.appendChild(layout);

      const act = document.getElementById('modalActions');
      act.innerHTML = '';
      const closeBtn = document.createElement('button');
      closeBtn.className = 'btn-primary'; closeBtn.innerText = 'Fechar';
      closeBtn.onclick = () => { Audio.playUiBlip(); closeModal(); };
      act.appendChild(closeBtn);

      document.getElementById('modalOverlay').classList.remove('hidden');
      Audio.playUiBlip(680);
    }

    function interactHouseChest() {
      openHouseWardrobeModal(game.wardrobeTab || 'hat', null);
      return true;
    }

    function collectGrottoResource(idx) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= GROTTO_CRYSTAL_SPOTS.length) return false;
      if (!Array.isArray(game.collectedGrottoSpots)) game.collectedGrottoSpots = [];
      if (game.collectedGrottoSpots.includes(idx)) return false;
      game.collectedGrottoSpots.push(idx);
      const gainCrystal = 1;
      const gainIron = 1;
      game.grottoCrystals = Math.max(0, Math.floor(game.grottoCrystals || 0)) + gainCrystal;
      game.grottoIron = Math.max(0, Math.floor(game.grottoIron || 0)) + gainIron;
      if (Audio.playPickup) Audio.playPickup();
      else if (Audio.playClueChime) Audio.playClueChime();
      else Audio.playUiBlip(880);
      const spot = GROTTO_CRYSTAL_SPOTS[idx];
      if (spot) {
        spawnSplashBurst(spot[0], spot[1] + 0.35, spot[2], 14, [0.42, 0.96, 1.0], 2.5, 'star');
      }
      flashVignette('#38bdf8', 0.28);
      const readyLv2 = (game.houseLv || 0) === 1 && game.grottoCrystals >= 3 && game.grottoIron >= 3;
      showBanner(
        readyLv2
          ? `💎 +${gainCrystal} Cristal & 🔩 +${gainIron} Ferro! Recursos completos para a Oficina de Cristais (Nv.2) no Ark!`
          : `💎 +${gainCrystal} Cristal (${game.grottoCrystals}/3) & 🔩 +${gainIron} Ferro (${game.grottoIron}/3) coletados na Gruta Celestial!`,
        2.6
      );
      saveProgress();
      updateHUD();
      return true;
    }

    function toggleGrottoFactoryLever() {
      game.grottoFactoryPowered = !game.grottoFactoryPowered;
      const powered = Boolean(game.grottoFactoryPowered);
      initGameAudio();
      if (Audio.playLeverActivate) Audio.playLeverActivate();
      else Audio.playUiBlip(powered ? 720 : 420);
      game.shakeTimer = 0.28;
      game.shakePower = 0.08;
      flashVignette(powered ? '#22d3ee' : '#64748b', 0.32);
      spawnSplashBurst(
        GROTTO_FACTORY_LEVER_POS.x,
        GROTTO_FACTORY_LEVER_POS.y + 0.45,
        GROTTO_FACTORY_LEVER_POS.z,
        14,
        powered ? [0.28, 0.98, 0.96] : [0.58, 0.64, 0.72],
        2.4,
        'star'
      );
      showBanner(
        powered
          ? '⚙️ Fábrica de Cristais RELIGADA! As luzes e turbinas da Gruta Celestial voltaram à vida!'
          : '⚙️ Energia da Fábrica de Cristais desligada.',
        2.5
      );
      saveProgress();
      updateHUD();
      return powered;
    }

    return {
      getRankInfo,
      grantXp,
      getShopPrice,
      getLureShopPrice,
      getBucketMax,
      getReelMult,
      getTensionMult,
      getGraceDur,
      getAttractRadius,
      getBiteMult,
      getValueMult,
      cycleOwnedLure,
      equipLureByIndex,
      activateWaterfallLever,
      saveProgress,
      loadProgress,
      resetSaveProgress,
      isRodUnlocked,
      isLureUnlocked,
      getFragmentPackIndex,
      isFragmentClueUnlocked,
      shouldShowArkBang,
      buyCluePack,
      ensureFloatingPlanks,
      getFloatingPlankAt,
      awardWoodPlank,
      collectFloatingPlank,
      deliverWoodPlanks,
      boardCanyonBoat,
      disembarkCanyonBoat,
      openArkIntroModal,
      isFragmentFound,
      isFragmentInstalled,
      getInstalledBoatStage,
      getCarriedFragments,
      isTurbineBoatComplete,
      getEchoDetectRadius,
      isFragmentConditionMet,
      getActiveWaterEchoes,
      getActiveExploreRelics,
      getEchoAt,
      collectPastFragment,
      startShipyardFocus,
      deliverPastFragments,
      triggerTurbineTest,
      buildBoatBlueprintSvg,
      openShipyardModal,
      isCartographerPresent,
      syncCampaignOrderProgress,
      discoverAmberClue,
      summonSovereignAtBell,
      ringSunkenBell,
      updateBellEvent,
      drawCartographerPortrait,
      openCartographerModal,
      inspectRuinStele,
      getCurrentOrderDef,
      advanceOrderProgress,
      claimOrderReward,
      recordBestiary,
      getBestiaryCounts,
      getDisplayTrophies,
      checkBestiaryMilestones,
      formatBestiarySeqHtml,
      openBestiaryModal,
      isModalOpen,
      drawRobotPortrait,
      showSimpleModal,
      closeModal,
      renderRodCards,
      hasArtifact,
      getRodArtifactSlots,
      getRodEquippedArtifacts,
      isArtifactEquippedOnCurrentRod,
      getArtifactDef,
      getEquippedActiveArtifactSlots,
      getEquippedArtifactMods,
      cycleRodArtifactSlot,
      collectSanctuaryShockArtifact,
      renderLureCards,
      getOrderSubgoalsHtml,
      openRobotShop,
      openRodModal,
      openLureModal,
      openStatusModal,
      getAvailableFishQty,
      cookCampfireRecipe,
      renderCampfireRecipes,
      goToBase,
      openExpeditionMap,
      collectOldWoodSpot,
      buildOrUpgradeHouse,
      buildOrUpgradeTownBuilding,
      openTownBuildingModal,
      drawBaitVendorPortrait,
      renderHouseInterior,
      enterPlayerHouse,
      exitPlayerHouse,
      sleepInHouseBed,
      openHouseFramePicker,
      selectHouseFrameFish,
      interactHouseChest,
      openHouseWardrobeModal,
      collectGrottoResource,
      toggleGrottoFactoryLever
    };
  }

  window.WildApp.Systems = { createSystems };
})();
