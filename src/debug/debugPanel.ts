import type { BiomeId, GfxMode, TimePhase, WeatherType, WildDebugApi } from '../types';

const DEBUG_STYLE = `
#wildDebugPanel {
  position: fixed;
  top: 54px;
  right: 14px;
  width: 320px;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
  z-index: 9999;
  background: rgba(18, 22, 32, 0.94);
  border: 1px solid rgba(236, 198, 122, 0.55);
  border-radius: 10px;
  color: #f4efe6;
  font: 12px/1.4 system-ui, -apple-system, sans-serif;
  padding: 10px 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
}
#wildDebugPanel.hidden { display: none; }
#wildDebugPanel h3 {
  margin: 0 0 8px;
  font-size: 13px;
  color: #f3c978;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255,255,255,0.12);
  padding-bottom: 6px;
}
#wildDebugPanel .dbg-sec {
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}
#wildDebugPanel .dbg-sec:last-child { border-bottom: none; margin-bottom: 0; }
#wildDebugPanel .dbg-lbl {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #a9b4c7;
  margin-bottom: 5px;
}
#wildDebugPanel .dbg-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
#wildDebugPanel button {
  background: rgba(255,255,255,0.08);
  color: #f4efe6;
  border: 1px solid rgba(255,255,255,0.16);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  cursor: pointer;
}
#wildDebugPanel button:hover {
  background: rgba(243, 201, 120, 0.22);
  border-color: rgba(243, 201, 120, 0.65);
}
#wildDebugPanel select {
  width: 100%;
  background: rgba(12, 15, 22, 0.9);
  color: #f4efe6;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 6px;
  padding: 4px 6px;
  font-size: 11px;
  margin-bottom: 6px;
}
#wildDebugPanel .dbg-stat {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: #cfe3ff;
  background: rgba(0,0,0,0.28);
  padding: 6px;
  border-radius: 6px;
  white-space: pre-line;
}
`;

function injectStyles(): void {
  if (document.getElementById('wild-debug-styles')) return;
  const style = document.createElement('style');
  style.id = 'wild-debug-styles';
  style.textContent = DEBUG_STYLE;
  document.head.appendChild(style);
}

function getDbg(): WildDebugApi | undefined {
  return window.WildApp?.Debug;
}

function applyUrlPresets(dbg: WildDebugApi): void {
  const params = new URLSearchParams(window.location.search);
  if (!params.toString()) return;

  if (params.get('skipTitle') === '1' || params.get('debug') === '1') {
    if (dbg.game.titleScreen && dbg.startGameFromTitle) {
      dbg.startGameFromTitle();
    }
  }
  const biome = params.get('biome') as BiomeId | null;
  if (biome && dbg.travelToBiome) {
    dbg.travelToBiome(biome);
  }
  const time = params.get('time') as TimePhase | null;
  if (time && dbg.setTimePhase) {
    dbg.setTimePhase(time);
  }
  const weather = params.get('weather') as WeatherType | null;
  if (weather && dbg.setWeather) {
    dbg.setWeather(weather);
  }
  const gfx = params.get('gfx') as GfxMode | null;
  if (gfx && dbg.applyGfxMode) {
    dbg.applyGfxMode(gfx);
  }
  const tokens = Number(params.get('tokens'));
  if (Number.isFinite(tokens) && tokens > 0) {
    dbg.game.trophyTokens = (dbg.game.trophyTokens || 0) + tokens;
    dbg.updateHUD?.();
  }
  const boatParam = params.get('boat');
  if (boatParam && dbg.selectBoat) {
    dbg.selectBoat(boatParam, true);
  }
  if (params.get('townGrid') === '1') {
    (dbg as unknown as { toggleTownGrid?: (v?: boolean) => boolean }).toggleTownGrid?.(true);
  }
}

export function initDebugTools(): void {
  if (typeof document === 'undefined') return;
  injectStyles();

  const panel = document.createElement('aside');
  panel.id = 'wildDebugPanel';
  panel.className = 'hidden';
  panel.innerHTML = `
    <h3>
      <span>🛠️ Wild Waters Debug (F9)</span>
      <button type="button" data-dbg-close>✕</button>
    </h3>
    <div class="dbg-sec">
      <div class="dbg-lbl">Teleporte de Bioma</div>
      <div class="dbg-grid">
        <button type="button" data-biome="canyon">1.0 Cânion</button>
        <button type="button" data-biome="sanctuary">1.1 Santuário</button>
        <button type="button" data-biome="celestial_grotto">Gruta Celestial</button>
        <button type="button" data-action="house">Cabana</button>
      </div>
    </div>
    <div class="dbg-sec">
      <div class="dbg-lbl">⛵ Embarcações (Sistema Modular)</div>
      <select id="dbgBoatSelect"></select>
      <div class="dbg-grid" style="margin-bottom:6px;">
        <button type="button" data-action="switchBoat">⚓ Ativar Barco</button>
        <button type="button" data-action="embarkNow">🌊 Embarcar</button>
        <button type="button" data-action="turbAuto">Turb: Auto</button>
        <button type="button" data-action="turbOff">Turb: Off</button>
      </div>
      <div style="font-size:10px;color:#cbd5e1;display:grid;gap:3px;">
        <label style="display:flex;justify-content:space-between;align-items:center;">
          <span>Vel. Máx (<b id="dbgValSpd">5.4</b>)</span>
          <input id="dbgRangeSpd" type="range" min="2.5" max="10.0" step="0.1" value="5.4" style="width:130px;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;">
          <span>Flutuação (<b id="dbgValBob">1.00</b>)</span>
          <input id="dbgRangeBob" type="range" min="0.2" max="2.2" step="0.05" value="1.0" style="width:130px;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;">
          <span>Água/Esteira (<b id="dbgValWake">1.00</b>)</span>
          <input id="dbgRangeWake" type="range" min="0.3" max="2.2" step="0.05" value="1.0" style="width:130px;">
        </label>
      </div>
    </div>
    <div class="dbg-sec">
      <div class="dbg-lbl">Tempo, Clima &amp; Render</div>
      <div class="dbg-grid" style="margin-bottom:5px;">
        <button type="button" data-time="DAWN">Alvorada</button>
        <button type="button" data-time="DAY">Dia</button>
        <button type="button" data-time="DUSK">Entardecer</button>
        <button type="button" data-time="NIGHT">Noite</button>
      </div>
      <div class="dbg-grid" style="margin-bottom:5px;">
        <button type="button" data-weather="CLEAR">Limpo</button>
        <button type="button" data-weather="RAIN">Chuva</button>
        <button type="button" data-weather="ETHER_RAIN">Chuva de Éter</button>
        <button type="button" data-weather="STORM">Tempestade</button>
        <button type="button" data-weather="MIST">Neblina</button>
      </div>
      <div class="dbg-grid">
        <button type="button" data-gfx="HD_RETRO">Aquarela WA3</button>
        <button type="button" data-gfx="PS1_CLASSIC">PS1 Clássico</button>
        <button type="button" data-gfx="CLEAN_HD">Clean HD</button>
      </div>
    </div>
    <div class="dbg-sec">
      <div class="dbg-lbl">Testar Fases A–D (VFX / Física / Cidade)</div>
      <div class="dbg-grid">
        <button type="button" data-action="bossArena">🐙 Arena Chefe (IK)</button>
        <button type="button" data-action="testShock">⚡ Choque / Raio</button>
        <button type="button" data-action="testVoronoi">💎 Fratura Voronoi</button>
        <button type="button" data-action="resetGolem">🗿 Resetar Golem</button>
        <button type="button" data-action="toggleTownGrid">🗺️ Grade Cidade (A1–J10)</button>
        <button type="button" data-action="cycleBaitShop">🪝 Ciclo Loja Iscas (0→3)</button>
        <button type="button" data-action="openBaitShop">🏪 Abrir Loja Iscas</button>
      </div>
    </div>
    <div class="dbg-sec">
      <div class="dbg-lbl">Recursos &amp; Menus</div>
      <div class="dbg-grid">
        <button type="button" data-action="coins">+1000 Moedas</button>
        <button type="button" data-action="tokens">+10 🏅 Selos</button>
        <button type="button" data-action="wardrobe">Provador</button>
        <button type="button" data-action="shop">Loja Ark</button>
        <button type="button" data-action="skipTitle">Pular Título</button>
      </div>
    </div>
    <div class="dbg-sec">
      <div class="dbg-lbl">Testar Bestiário &amp; Metas</div>
      <select id="dbgSpeciesSelect"></select>
      <div class="dbg-grid">
        <button type="button" data-action="catchMin">Registrar Meta Mín</button>
        <button type="button" data-action="catchMax">Registrar Meta Máx</button>
      </div>
    </div>
    <div class="dbg-sec">
      <div class="dbg-lbl">Estado ao Vivo</div>
      <div class="dbg-stat" id="dbgLiveStat">Aguardando...</div>
    </div>
  `;
  document.body.appendChild(panel);

  const select = panel.querySelector<HTMLSelectElement>('#dbgSpeciesSelect');
  const boatSelect = panel.querySelector<HTMLSelectElement>('#dbgBoatSelect');
  const rangeSpd = panel.querySelector<HTMLInputElement>('#dbgRangeSpd');
  const rangeBob = panel.querySelector<HTMLInputElement>('#dbgRangeBob');
  const rangeWake = panel.querySelector<HTMLInputElement>('#dbgRangeWake');
  const valSpd = panel.querySelector<HTMLElement>('#dbgValSpd');
  const valBob = panel.querySelector<HTMLElement>('#dbgValBob');
  const valWake = panel.querySelector<HTMLElement>('#dbgValWake');
  const statEl = panel.querySelector<HTMLDivElement>('#dbgLiveStat');

  const syncBoatControls = () => {
    const dbg = getDbg();
    if (!dbg || !boatSelect) return;
    const boats = dbg.listBoats?.() ?? [];
    if (boatSelect.options.length !== boats.length) {
      boatSelect.innerHTML = '';
      for (const b of boats) {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = `${b.icon} ${b.shortName}`;
        boatSelect.appendChild(opt);
      }
    }
    const activeId = dbg.getActiveBoatId?.() ?? 'wood_starter';
    boatSelect.value = activeId;
    const cfg = dbg.getActiveBoatConfig?.() as {
      movement?: { maxSpeed?: number };
      floatation?: { bobIntensity?: number };
      water?: { wakeIntensity?: number };
    } | null;
    if (cfg) {
      if (rangeSpd && valSpd && cfg.movement?.maxSpeed !== undefined) {
        rangeSpd.value = String(cfg.movement.maxSpeed);
        valSpd.textContent = cfg.movement.maxSpeed.toFixed(1);
      }
      if (rangeBob && valBob && cfg.floatation?.bobIntensity !== undefined) {
        rangeBob.value = String(cfg.floatation.bobIntensity);
        valBob.textContent = cfg.floatation.bobIntensity.toFixed(2);
      }
      if (rangeWake && valWake && cfg.water?.wakeIntensity !== undefined) {
        rangeWake.value = String(cfg.water.wakeIntensity);
        valWake.textContent = cfg.water.wakeIntensity.toFixed(2);
      }
    }
  };

  panel.addEventListener('input', (ev) => {
    const dbg = getDbg();
    const cfg = dbg?.getActiveBoatConfig?.() as {
      movement?: { maxSpeed: number };
      floatation?: { bobIntensity: number };
      water?: { wakeIntensity: number };
    } | null;
    if (!cfg) return;
    const el = ev.target as HTMLInputElement | null;
    if (!el) return;
    if (el === rangeSpd && rangeSpd && cfg.movement) {
      cfg.movement.maxSpeed = Number(rangeSpd.value);
      if (valSpd) valSpd.textContent = cfg.movement.maxSpeed.toFixed(1);
    } else if (el === rangeBob && rangeBob && cfg.floatation) {
      cfg.floatation.bobIntensity = Number(rangeBob.value);
      if (valBob) valBob.textContent = cfg.floatation.bobIntensity.toFixed(2);
    } else if (el === rangeWake && rangeWake && cfg.water) {
      cfg.water.wakeIntensity = Number(rangeWake.value);
      if (valWake) valWake.textContent = cfg.water.wakeIntensity.toFixed(2);
    }
  });

  const syncSpeciesOptions = () => {
    const dbg = getDbg();
    if (!dbg || !select || select.options.length > 0) return;
    for (const sp of dbg.SPECIES) {
      const opt = document.createElement('option');
      opt.value = sp.id;
      opt.textContent = `${sp.name} (${sp.goalMinCm}–${sp.goalMaxCm}cm)`;
      select.appendChild(opt);
    }
  };

  const refreshLiveStat = () => {
    const dbg = getDbg();
    if (!dbg || !statEl || panel.classList.contains('hidden')) return;
    const g = dbg.game;
    const bId = dbg.getActiveBoatId?.() ?? 'wood_starter';
    const turb = (dbg.getTurbineState as (() => { poweredOn?: boolean; intensity?: number } | null) | undefined)?.();
    const turbTxt = turb ? ` | Turb: ${turb.poweredOn ? `${Math.round((turb.intensity || 0) * 100)}%` : 'OFF'}` : '';
    const golemPhase = (dbg.game as unknown as { golemEvent?: { phase?: string } }).golemEvent?.phase ?? 'DORMANT';
    const tg = (window.WildApp as unknown as {
      TownGrid?: {
        worldToCell?: (x: number, z: number) => string | null;
        getCellState?: (coord: string, g: unknown) => { status?: string } | null;
      };
    })?.TownGrid;
    const cellCoord = g.biome === 'canyon' && tg?.worldToCell ? tg.worldToCell(g.player.x, g.player.z) : null;
    const cellInfo = cellCoord && tg?.getCellState ? tg.getCellState(cellCoord, g) : null;
    const gridTxt = cellCoord ? ` | Grade: ${cellCoord} (${cellInfo?.status ?? '?'})` : '';
    statEl.textContent =
      `Bioma: ${g.biome} | Estado: ${g.state} | Golem: ${golemPhase}\n` +
      `Barco: ${bId} (${g.boat.speed.toFixed(2)} m/s)${turbTxt}\n` +
      `Player: (${g.player.x.toFixed(2)}, ${g.player.y.toFixed(2)}, ${g.player.z.toFixed(2)})${gridTxt}\n` +
      `Moedas: ${g.coins} | 🏅 Selos: ${g.trophyTokens || 0} | Gfx: ${g.gfxMode}`;
  };

  let statTimer: number | null = null;
  const togglePanel = (forceOpen?: boolean) => {
    const willOpen = forceOpen !== undefined ? forceOpen : panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      syncSpeciesOptions();
      syncBoatControls();
      refreshLiveStat();
      if (statTimer === null) {
        statTimer = window.setInterval(refreshLiveStat, 250);
      }
    } else if (statTimer !== null) {
      window.clearInterval(statTimer);
      statTimer = null;
    }
  };

  panel.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    const btn = target?.closest('button');
    if (!btn) return;
    const dbg = getDbg();
    if (!dbg) return;

    if (btn.hasAttribute('data-dbg-close')) {
      togglePanel(false);
      return;
    }
    const biome = btn.getAttribute('data-biome');
    if (biome) {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      dbg.travelToBiome?.(biome);
      refreshLiveStat();
      return;
    }
    const time = btn.getAttribute('data-time');
    if (time) {
      dbg.setTimePhase?.(time);
      dbg.game.lightSnap = true;
      refreshLiveStat();
      return;
    }
    const weather = btn.getAttribute('data-weather');
    if (weather) {
      dbg.setWeather?.(weather);
      refreshLiveStat();
      return;
    }
    const gfx = btn.getAttribute('data-gfx');
    if (gfx) {
      dbg.applyGfxMode?.(gfx);
      refreshLiveStat();
      return;
    }
    const action = btn.getAttribute('data-action');
    if (action === 'coins') {
      dbg.game.coins += 1000;
      dbg.updateHUD?.();
    } else if (action === 'tokens') {
      dbg.game.trophyTokens = (dbg.game.trophyTokens || 0) + 10;
      dbg.updateHUD?.();
    } else if (action === 'wardrobe') {
      dbg.openHouseWardrobeModal?.();
    } else if (action === 'shop') {
      dbg.openRobotShop?.();
    } else if (action === 'house') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      const enter = dbg.enterPlayerHouse as (() => void) | undefined;
      enter?.();
    } else if (action === 'skipTitle') {
      dbg.startGameFromTitle?.();
    } else if (action === 'bossArena') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      const isArena = (dbg.isOctopusArena as (() => boolean) | undefined)?.();
      if (isArena) {
        (dbg.exitOctopusArena as (() => void) | undefined)?.();
      } else {
        (dbg.enterOctopusArena as (() => void) | undefined)?.();
      }
    } else if (action === 'testShock') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      if (dbg.game.state === 'FIGHTING' && dbg.game.fight) {
        const fight = dbg.game.fight as Record<string, unknown>;
        fight.shockLineTimer = 1.8;
        fight.stunTimer = 3.2;
      } else {
        dbg.setWeather?.('ETHER_RAIN');
        const gAny = dbg.game as unknown as Record<string, unknown>;
        gAny._skyBoltActive = 0.65;
        gAny._skyBoltX = dbg.game.player.x - 2.0;
        gAny._skyBoltZ = dbg.game.player.z - 12.0;
      }
    } else if (action === 'testVoronoi') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      const renderNs = window.WildApp?.Render as {
        spawnVoronoiFracture?: (
          key: object,
          origin: [number, number, number],
          opts?: Record<string, unknown>,
        ) => number;
      } | undefined;
      renderNs?.spawnVoronoiFracture?.(
        dbg.game,
        [dbg.game.player.x, Math.max(0.8, dbg.game.player.y + 0.8), dbg.game.player.z - 1.5],
        { count: 18, speed: 4.2, scale: 0.38, tint: [0.45, 0.92, 1.0] },
      );
    } else if (action === 'resetGolem') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      dbg.resetGolemEvent?.();
    } else if (action === 'toggleTownGrid') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      (dbg as unknown as { toggleTownGrid?: () => boolean }).toggleTownGrid?.();
    } else if (action === 'cycleBaitShop') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      const dbgTown = dbg as unknown as {
        getTownBuildingLevel?: (id: string) => number;
        setTownBuildingLevel?: (id: string, lv: number) => boolean;
      };
      const cur = dbgTown.getTownBuildingLevel?.('bait_shop') ?? 0;
      dbgTown.setTownBuildingLevel?.('bait_shop', (cur + 1) % 4);
    } else if (action === 'openBaitShop') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      (dbg as unknown as { openTownBuildingModal?: (id: string) => void }).openTownBuildingModal?.('bait_shop');
    } else if (action === 'switchBoat') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      if (boatSelect?.value) {
        dbg.selectBoat?.(boatSelect.value, true);
        syncBoatControls();
      }
    } else if (action === 'embarkNow') {
      if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
      (dbg.game as unknown as Record<string, unknown>).woodBoatRepaired = true;
      if (boatSelect?.value) dbg.selectBoat?.(boatSelect.value, true);
      const board = dbg.boardCanyonBoat as (() => void) | undefined;
      board?.();
      syncBoatControls();
    } else if (action === 'turbAuto') {
      dbg.setTurbinePowerOverride?.(null);
    } else if (action === 'turbOff') {
      dbg.setTurbinePowerOverride?.(false);
    } else if (action === 'catchMin' || action === 'catchMax') {
      const sp = dbg.SPECIES.find((s) => s.id === select?.value);
      if (sp && dbg.recordBestiary) {
        const cm = action === 'catchMin' ? sp.goalMinCm : sp.goalMaxCm;
        dbg.recordBestiary(sp, cm, sp.baseKg);
        dbg.updateHUD?.();
      }
    }
    refreshLiveStat();
  });

  boatSelect?.addEventListener('change', () => {
    const dbg = getDbg();
    if (!dbg || !boatSelect.value) return;
    if (dbg.game.titleScreen) dbg.startGameFromTitle?.();
    dbg.selectBoat?.(boatSelect.value, true);
    syncBoatControls();
    refreshLiveStat();
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'F9') {
      ev.preventDefault();
      togglePanel();
    }
  });

  const dbg = getDbg();
  if (dbg) {
    applyUrlPresets(dbg);
    if (new URLSearchParams(window.location.search).get('debug') === '1') {
      togglePanel(true);
    }
  }
}
