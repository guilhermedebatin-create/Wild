import type { GameState, Species } from '../types';

export interface HudContext {
  game: GameState;
  BIOMES: Record<string, { shortName: string }>;
  PAST_FRAGMENTS: Array<{ id: string; name: string; icon: string }>;
  WOOD_PLANKS_NEEDED: number;
  HOUSE_OLD_WOOD_NEEDED: number;
  expeditionMapBtn: HTMLElement | null;
  toggleBtn: HTMLElement;
  hudToggleBtn: HTMLElement;
  interactPrompt: HTMLElement;
  reelBtn: HTMLElement;
  syncTimeBadge: () => void;
  updateHabitatBadge: () => void;
  getRankInfo: (xp: number) => { cur: { lv: number; short: string }; next?: { xp: number } | null };
  getBucketMax: () => number;
  getAimZoneInfo: (x: number, z: number) => { text: string; cls: string };
  isSanctuary: () => boolean;
  isSailingBoat: () => boolean;
  isCelestialGrotto: () => boolean;
  isOctopusArena: () => boolean;
  getActiveInteract: () => string | null;
  getCarriedFragments: () => unknown[];
  getInstalledBoatStage: () => number;
  getFishAsset: (sp: Species) => { iconUrl: string } | null;
  formatFishWeight: (kg: number) => string;
  updateSincBarHUD: () => void;
  updateDepthHUD: () => void;
  getFpMode: () => boolean;
  getEquippedActiveArtifactSlots?: () => Array<{
    slotIdx: number;
    keyLabel: string;
    art: { id: string; icon: string; short: string };
  }>;
  initGameAudio: () => void;
  activateBattleArtifactSlot: (slotIdx: number) => void;
}

export function updateAimZoneHUD(ctx: HudContext): void {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('aimZoneLine');
  if (!el) return;
  ctx.updateHabitatBadge();
  const { game } = ctx;
  const aimZoneState = game.aimZoneState as { lastText: string; timer: number };
  const aim = game.aim as { x: number; z: number };
  const show = game.rodEquipped && (game.state === 'IDLE' || game.state === 'CHARGING');
  if (!show) {
    el.classList.add('hidden');
    el.classList.remove('hud-toast-fading');
    aimZoneState.lastText = '';
    aimZoneState.timer = 0;
    return;
  }
  const z = ctx.getAimZoneInfo(aim.x, aim.z);
  if (z.text !== aimZoneState.lastText) {
    aimZoneState.lastText = z.text;
    aimZoneState.timer = 3.0;
    el.innerText = z.text;
    el.className = `aim-zone-line aim-zone-pill hud-toast ${z.cls}`;
  }
}

export function updateBattleArtifactHUD(ctx: HudContext): void {
  if (typeof document === 'undefined') return;
  const artBox = document.getElementById('fightArtifactBox');
  if (!artBox) return;
  const { game } = ctx;
  const activeSlots =
    game.state === 'FIGHTING' && ctx.getEquippedActiveArtifactSlots ? ctx.getEquippedActiveArtifactSlots() : [];
  const showArt = game.state === 'FIGHTING' && activeSlots.length > 0;
  artBox.classList.toggle('hidden', !showArt);
  if (!showArt) return;
  const slotsEl = document.getElementById('fightArtifactSlots');
  const artTrack = document.getElementById('fightArtifactTrack');
  const artFill = document.getElementById('fightArtifactFill');
  const fight = game.fight as Record<string, unknown>;
  const cds = Array.isArray(fight.artifactSlotCds) ? (fight.artifactSlotCds as number[]) : [0, 0, 0];
  if (slotsEl) {
    const sig = activeSlots.map((s) => `${s.slotIdx}:${s.art.id}`).join('|');
    if (slotsEl.dataset.sig !== sig) {
      slotsEl.dataset.sig = sig;
      slotsEl.innerHTML = '';
      activeSlots.forEach((s) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fight-artifact-btn';
        btn.dataset.slot = String(s.slotIdx);
        btn.onclick = (ev) => {
          ev.stopPropagation();
          ctx.initGameAudio();
          ctx.activateBattleArtifactSlot(s.slotIdx);
        };
        slotsEl.appendChild(btn);
      });
    }
    activeSlots.forEach((s) => {
      const btn = slotsEl.querySelector(`button[data-slot="${s.slotIdx}"]`) as HTMLElement | null;
      if (!btn) return;
      const isChargingThis = Boolean(fight.artifactCharging && fight.activeArtifactSlot === s.slotIdx);
      const cd = cds[s.slotIdx] || 0;
      btn.classList.toggle('is-charging', isChargingThis);
      btn.classList.toggle('is-cd', cd > 0);
      if (isChargingThis) btn.innerText = `${s.art.icon} Alterne A ↔ D! (${Math.round((fight.artifactCharge as number) || 0)}%)`;
      else if (cd > 0) btn.innerText = `${s.art.icon} ${s.art.short} (${Math.ceil(cd)}s)`;
      else btn.innerText = `${s.art.icon} [${s.keyLabel}] ${s.art.short}`;
    });
  }
  if (artTrack) artTrack.classList.toggle('hidden', !fight.artifactCharging);
  if (artFill) artFill.style.width = `${Math.min(100, Math.max(0, (fight.artifactCharge as number) || 0))}%`;
}

export function updateHUD(ctx: HudContext): void {
  if (typeof document === 'undefined') return;
  const { game } = ctx;
  ctx.syncTimeBadge();
  ctx.updateHabitatBadge();
  const wMap: Record<string, string> = {
    CLEAR: '🌤️ Limpo',
    WIND: '🍃 Vento',
    RAIN: '🌧️ Chuva',
    ETHER_RAIN: '✨ Chuva de Éter',
  };
  const weatherEl = document.getElementById('weatherBadge');
  if (weatherEl) weatherEl.innerText = wMap[game.weather.type] || '🌤️ Limpo';
  const rk = ctx.getRankInfo(game.xp);
  const rankEl = document.getElementById('rankBadge');
  if (rankEl) {
    rankEl.innerText = `⭐ Nv.${rk.cur.lv} • ${rk.cur.short}${rk.next ? ` (${game.xp}/${rk.next.xp} XP)` : ' ★MÁX'}`;
  }
  const order = game.order as { done?: boolean };
  const menuAlert = Boolean(order.done) || game.bucket.length >= ctx.getBucketMax();
  const statusMenuBtn = document.getElementById('btnStatusMenu');
  if (statusMenuBtn) statusMenuBtn.className = `hud-menu-btn ${menuAlert ? 'hud-menu-btn-alert' : ''}`;
  const statusMenuLbl = document.getElementById('statusMenuLbl');
  if (statusMenuLbl) statusMenuLbl.innerText = menuAlert ? 'MENU !' : 'MENU';
  const crtEl = document.getElementById('crtOverlay');
  if (crtEl) {
    crtEl.classList.toggle('hidden', game.gfxMode === 'CLEAN_HD');
    crtEl.classList.toggle('crt-classic', game.gfxMode === 'PS1_CLASSIC');
    crtEl.classList.toggle('crt-watercolor', game.gfxMode === 'HD_RETRO');
  }
  const btnSearchEl = document.getElementById('btnSearch');
  if (btnSearchEl) btnSearchEl.classList.toggle('hidden', !(game.upgrades && (game.upgrades.sonarLv || 0) >= 1));
  updateAimZoneHUD(ctx);

  if (ctx.expeditionMapBtn) {
    const bMeta = ctx.BIOMES[game.biome] || ctx.BIOMES.canyon;
    const bIcon = game.biome === 'celestial_grotto' ? '💎' : game.biome === 'octopus_arena' ? '🐙' : '⛵';
    ctx.expeditionMapBtn.innerText = `${bIcon} ${bMeta.shortName}`;
    ctx.expeditionMapBtn.classList.toggle('badge-map-sanctuary', ctx.isSanctuary());
  }

  const isWalk = !game.rodEquipped;
  if (ctx.isSailingBoat()) {
    ctx.toggleBtn.innerText = isWalk ? '🎣 Ancorar e Pescar (Q)' : '🚣 Navegar Barco (Q)';
    ctx.hudToggleBtn.innerText = isWalk ? '🎣 Ancorar' : '🚣 Navegar';
  } else {
    ctx.toggleBtn.innerText = isWalk ? '🎣 Equipar Vara (Q)' : '🎒 Guardar Vara (Q)';
    ctx.hudToggleBtn.innerText = isWalk ? '🎣 Equipar Vara' : '🎒 Guardar Vara';
  }
  ctx.toggleBtn.className = `btn-tool ${isWalk ? 'btn-mode-walk' : 'btn-mode-fish'}`;
  ctx.hudToggleBtn.className = `hud-mode-btn ${isWalk ? 'walk-active' : ''}`;

  const padLbl = document.getElementById('padLabel');
  const rodKnob = document.getElementById('rodKnob');
  if (padLbl && rodKnob) {
    if (isWalk) {
      padLbl.innerText = ctx.isSailingBoat() ? 'NAVEGAR' : 'ANDAR';
      rodKnob.innerText = ctx.isSailingBoat() ? '⛵' : '🚶';
    } else {
      padLbl.innerText = 'SWIPE/VARA';
      rodKnob.innerText = '🎣';
    }
  }

  const near = ctx.getActiveInteract();
  const carryCnt = ctx.getCarriedFragments().length;
  const boatStageNow = ctx.getInstalledBoatStage();
  const ip = ctx.interactPrompt;
  if (near === 'robot') {
    if (!game.arkIntroDone) {
      ip.innerText = '❗ [E] Falar com Ark (Introdução!)';
    } else if (!game.woodBoatRepaired && (game.woodPlanks as number) >= ctx.WOOD_PLANKS_NEEDED) {
      ip.innerText = `🔨 [E] Ark — Entregar ${ctx.WOOD_PLANKS_NEEDED} Tábuas (Reparar Barco!)`;
    } else if (carryCnt > 0) {
      ip.innerText = `🤖 [E] Ark — Entregar ${carryCnt} Fragmento${carryCnt > 1 ? 's' : ''}! (${boatStageNow}/10)`;
    } else {
      ip.innerText = '🤖 [E] Ark (Oficina & Barco)';
    }
    ip.classList.remove('hidden');
  } else if (near === 'shipyard') {
    if (carryCnt > 0) {
      ip.innerText = `🔧 [E] Estaleiro — Montar ${carryCnt} Fragmento${carryCnt > 1 ? 's' : ''} (${boatStageNow}/10)`;
    } else if (boatStageNow >= ctx.PAST_FRAGMENTS.length) {
      ip.innerText = game.octopusBossDefeated
        ? '🚀 [E] Barco Turbo 10/10 (Zarpar para Gruta Celestial 2.0)'
        : '🐙 [E] Barco Turbo 10/10 (Enfrentar Oráculo da Fenda → 2.0)';
    } else {
      ip.innerText = `⛵ [E] Estaleiro do Ark (Barco Turbina ${boatStageNow}/10)`;
    }
    ip.classList.remove('hidden');
  } else if (near === 'relic_canyon' || near === 'relic_sanctuary') {
    const rFrag = ctx.PAST_FRAGMENTS.find((f) => f.id === (near === 'relic_canyon' ? 'frag_turb_l' : 'frag_boiler'));
    ip.innerText = `🏺 [E] Coletar Fragmento: ${rFrag ? rFrag.name : 'Relíquia'}`;
    ip.classList.remove('hidden');
  } else if (near === 'cartographer') {
    ip.innerText = '🧭 [E] Vesper (Cartógrafo & Pistas)';
    ip.classList.remove('hidden');
  } else if (near === 'campfire') {
    ip.innerText = '🔥 [E] Fogueira (Vender & Horário)';
    ip.classList.remove('hidden');
  } else if (near === 'sanc_campfire') {
    ip.innerText = '🔥 [E] Fogueira da Ilha (Descansar & Cozinhar)';
    ip.classList.remove('hidden');
  } else if (near === 'sanc_tipboard') {
    ip.innerText = '📖 [E] Diário de Dicas (Espécies Raras)';
    ip.classList.remove('hidden');
  } else if (near === 'trophy') {
    ip.innerText = '🏆 [E] Mural de Troféus (Bestiário)';
    ip.classList.remove('hidden');
  } else if (near === 'grotto_lever') {
    ip.innerText = game.grottoFactoryPowered
      ? '⚙️ [E] Fábrica Ligada (Holofotes Ativos)'
      : '🔌 [E] Puxar Alavanca da Fábrica Abandonada';
    ip.classList.remove('hidden');
  } else if (near === 'grotto_terminal') {
    ip.innerText = '📟 [E] Ler Terminal do Observatório';
    ip.classList.remove('hidden');
  } else if (near && near.startsWith('grotto_res:')) {
    ip.innerText = '💎 [E] Coletar Cristal & Ferro Antigo';
    ip.classList.remove('hidden');
  } else if (near === 'house_door') {
    ip.innerText = '🏠 [E] Entrar na Cabana do Pescador';
    ip.classList.remove('hidden');
  } else if (near === 'hi_bed') {
    ip.innerText = '💤 [E] Cama de Palha — Dormir / Salvar Jogo';
    ip.classList.remove('hidden');
  } else if (near === 'hi_frame') {
    ip.innerText = '🖼️ [E] Quadro de Peixe — Escolher Espécie Exposta';
    ip.classList.remove('hidden');
  } else if (near === 'hi_chest') {
    ip.innerText = '🪞 [E] Provador de Skins & Estante';
    ip.classList.remove('hidden');
  } else if (near === 'hi_heater') {
    ip.innerText = ((game.houseLv as number) || 0) >= 2 ? '💠 [E] Caldeira de Cristal (Nv.2)' : '🔥 [E] Aquecedor Antigo';
    ip.classList.remove('hidden');
  } else if (near === 'hi_window') {
    ip.innerText = '🪟 [E] Observar Janela (Luz & Clima)';
    ip.classList.remove('hidden');
  } else if (near === 'hi_door') {
    ip.innerText = '🚪 [E] Sair da Casa para o Acampamento';
    ip.classList.remove('hidden');
  } else if (near && near.startsWith('old_wood:')) {
    ip.innerText = `🪵 [E] Coletar Madeira Velha (${(game.oldWood as number) || 0}/${ctx.HOUSE_OLD_WOOD_NEEDED})`;
    ip.classList.remove('hidden');
  } else if (near && near.startsWith('tree_branch:')) {
    ip.innerText = `🌿 [E] Coletar Galhos Caídos (+1 Madeira • ${(game.oldWood as number) || 0}/${ctx.HOUSE_OLD_WOOD_NEEDED})`;
    ip.classList.remove('hidden');
  } else if (near === 'boat') {
    ip.innerText = !game.woodBoatRepaired
      ? `🪵 [E] Barco Danificado (${game.woodPlanks}/${ctx.WOOD_PLANKS_NEEDED} Tábuas p/ Ark)`
      : '⛵ [E] Embarcar e Navegar (Área 1.0 → Sul p/ 1.1)';
    ip.classList.remove('hidden');
  } else if (near === 'canyon_dock') {
    ip.innerText = '🪵 [E] Atracamento — Desembarcar ao lado do Barco';
    ip.classList.remove('hidden');
  } else if (near === 'canyon_south_passage') {
    ip.innerText = '⛵ [E] Passagem Sul → Área 1.1 (Sino Afogado)';
    ip.classList.remove('hidden');
  } else if (near === 'waterfall_ascent') {
    ip.innerText = game.octopusBossDefeated
      ? '🚀 [E] Subir Cachoeira (Barco Turbo) → Gruta Celestial (2.0)'
      : '🚀 [E] Subir Cachoeira (Barco Turbo) → Enfrentar o Guardião';
    ip.classList.remove('hidden');
  } else if (near === 'sanctuary_return_passage') {
    ip.innerText = '⛵ [E] Passagem de Retorno → Área 1.0 (Cânion)';
    ip.classList.remove('hidden');
  } else if (near === 'expedition_dock') {
    ip.innerText = ctx.isCelestialGrotto()
      ? '🌊 [E] Passagem da Caverna (Descer p/ Área 1.0)'
      : '⛵ [E] Ancoradouro (Mapa / Voltar à Área 1.0)';
    ip.classList.remove('hidden');
  } else if (near === 'bell_chime') {
    ip.innerText = '🔔 [E] Tocar Sino Afogado (Invocar Soberano)';
    ip.classList.remove('hidden');
  } else if (near === 'ruin_stele') {
    ip.innerText = '🪨 [E] Inspecionar Estela das Ruínas';
    ip.classList.remove('hidden');
  } else if (near === 'shock_artifact_1_1') {
    ip.innerText = '⚡ [E] Recolher Artefato Antigo (Bobina Voltaica)';
    ip.classList.remove('hidden');
  } else {
    ip.classList.add('hidden');
  }

  updateBattleArtifactHUD(ctx);

  const fbox = document.getElementById('hudFightBox');
  const cwrap = document.getElementById('castBarWrap');
  const bwrap = document.getElementById('biteBarWrap');
  const ccard = document.getElementById('catchSideCard');
  const rIcon = document.getElementById('reelIcon');
  const rLbl = document.getElementById('reelLabel');
  const isShowcase = game.state === 'SHOWCASE';

  cwrap?.classList.toggle('hidden', game.state !== 'CHARGING');
  bwrap?.classList.toggle('hidden', game.state !== 'BITE');
  fbox?.classList.toggle('hidden', game.state !== 'FIGHTING');
  const fpCh = document.getElementById('fpCrosshair');
  const showFpCh = ctx.getFpMode() && (game.state === 'IDLE' || game.state === 'CHARGING');
  if (fpCh) {
    fpCh.classList.toggle('hidden', !showFpCh);
    if (showFpCh) {
      const kCls = game.fpAimKind && game.fpAimKind !== 'water' ? `fp-crosshair-${game.fpAimKind}` : '';
      fpCh.className = `fp-crosshair ${kCls}`;
    }
  }

  const catchIcon = document.getElementById('catchFishIcon') as HTMLImageElement | null;
  const showcase = game.showcase as {
    sp?: Species & { type?: string; lore?: string; sizeLabel?: string };
    catchData?: {
      cm: number;
      kg: number;
      val: number;
      grade?: string;
      badge?: string;
      foundFragment?: { icon: string; name: string };
    };
    rec?: { isRecord?: boolean; isNew?: boolean; prevMaxCm?: number; recordDeltaCm?: number; maxCm?: number };
    xpGain?: number;
  };
  if (isShowcase && showcase.sp && showcase.catchData && ccard) {
    const spS = showcase.sp;
    const cdS = showcase.catchData;
    const recS = showcase.rec || {};
    const rarityCls =
      {
        COMUM: 'catch-rarity-comum',
        RARO: 'catch-rarity-raro',
        ÚNICO: 'catch-rarity-unico',
        LENDÁRIO: 'catch-rarity-lendario',
      }[spS.type || 'COMUM'] || 'catch-rarity-comum';
    ccard.className = `catch-side-card ${rarityCls}`;

    const recBanner = document.getElementById('catchRecordBanner');
    if (recBanner) {
      if (recS.isRecord) {
        recBanner.innerText = '🏆 NOVO RECORDE DA ESPÉCIE!';
        recBanner.className = 'catch-record-banner is-record';
      } else if (recS.isNew) {
        recBanner.innerText = '✨ NOVA ESPÉCIE CATALOGADA!';
        recBanner.className = 'catch-record-banner is-new';
      } else {
        recBanner.className = 'catch-record-banner hidden';
      }
    }

    const rarBadge = document.getElementById('catchRarityBadge');
    if (rarBadge) rarBadge.innerText = spS.type || '';

    const gradeBadge = document.getElementById('catchGradeBadge');
    if (gradeBadge) {
      if (cdS.grade && cdS.grade !== 'Normal') {
        gradeBadge.innerText = cdS.badge || cdS.grade;
        gradeBadge.classList.remove('hidden');
      } else {
        gradeBadge.classList.add('hidden');
      }
    }

    const fa = ctx.getFishAsset(spS);
    if (catchIcon) {
      if (fa) {
        catchIcon.src = fa.iconUrl;
        catchIcon.classList.remove('hidden');
      } else {
        catchIcon.classList.add('hidden');
      }
    }
    const fishNameEl = document.getElementById('catchFishName');
    if (fishNameEl) fishNameEl.innerText = spS.name;

    const loreEl = document.getElementById('catchFishLore');
    if (loreEl) {
      if (cdS.foundFragment) {
        loreEl.innerText = `🏺 Fragmento resgatado: ${cdS.foundFragment.icon} ${cdS.foundFragment.name} — leve ao Ark!`;
        loreEl.classList.remove('hidden');
      } else if (spS.lore) {
        loreEl.innerText = spS.lore;
        loreEl.classList.remove('hidden');
      } else {
        loreEl.classList.add('hidden');
      }
    }

    const sizeLbl = document.getElementById('catchSizeLabel');
    if (sizeLbl) sizeLbl.innerText = (spS.sizeLabel || 'Tamanho').toUpperCase();
    const sizeEl = document.getElementById('catchFishSize');
    if (sizeEl) sizeEl.innerText = `${cdS.cm} cm`;

    const weightEl = document.getElementById('catchFishWeight');
    if (weightEl) weightEl.innerText = ctx.formatFishWeight(cdS.kg);

    const recMeta = document.getElementById('catchRecordMeta');
    if (recMeta) {
      if (recS.isRecord) {
        recMeta.innerText = `Anterior: ${recS.prevMaxCm} cm (+${recS.recordDeltaCm} cm)`;
      } else if (recS.isNew) {
        recMeta.innerText = `Primeiro registro • ${cdS.cm} cm`;
      } else {
        const bestCm = recS.maxCm || (game.bestiary[spS.id] && game.bestiary[spS.id].maxCm) || cdS.cm;
        recMeta.innerText = `Recorde: ${bestCm} cm`;
      }
    }

    const xpLine = document.getElementById('catchXpLine');
    if (xpLine) {
      const xpV = showcase.xpGain || 0;
      xpLine.innerText = xpV ? `+${xpV} XP • +🪙${cdS.val}` : `+🪙${cdS.val}`;
    }
  } else {
    ccard?.classList.add('hidden');
    if (catchIcon) catchIcon.classList.add('hidden');
  }

  const showFishHud = game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE';
  document.getElementById('leftMetersDock')?.classList.toggle('hidden', game.state !== 'FIGHTING');
  document.getElementById('tensionCol')?.classList.toggle('vmeter-dim', game.state !== 'FIGHTING');
  if (game.state !== 'FIGHTING') {
    const tf = document.getElementById('tensionFill');
    if (tf) {
      tf.style.height = '0%';
      tf.className = 'vmeter-fill bg-emerald';
    }
  }
  document.getElementById('rodPad')?.classList.toggle('hidden', isShowcase);
  ctx.hudToggleBtn?.classList.toggle('hidden', isShowcase);
  statusMenuBtn?.classList.toggle('hidden', isShowcase);
  ctx.reelBtn?.classList.toggle('hidden', isShowcase);
  document.getElementById('sonarDock')?.classList.toggle('hidden', !(showFishHud && game.showSonar));
  document.getElementById('btnQuickRecast')?.classList.toggle('hidden', !(game.rodEquipped && (game.state === 'FISHING' || game.state === 'FAKE_BITE')));
  ctx.updateSincBarHUD();
  if (showFishHud) ctx.updateDepthHUD();

  if (game.state !== 'FIGHTING') ctx.reelBtn.className = isShowcase ? 'reel-btn hidden' : 'reel-btn';

  if (rIcon && rLbl) {
    if (ctx.isOctopusArena()) {
      const bp = (game.boss as { phase?: string })?.phase;
      if (bp === 'TIRED') { rIcon.innerText = '🎣'; rLbl.innerText = 'FISGAR!'; }
      else if (bp === 'REELING_TENTACLE') { rIcon.innerText = '⚡'; rLbl.innerText = 'PUXAR!'; }
      else if (bp === 'VICTORY') { rIcon.innerText = '🏆'; rLbl.innerText = 'VITÓRIA!'; }
      else if (bp === 'DEFEAT') { rIcon.innerText = '💦'; rLbl.innerText = 'DERROTA'; }
      else { rIcon.innerText = '💨'; rLbl.innerText = 'DESVIE!'; }
    } else if (isWalk) {
      if (near === 'robot') { rIcon.innerText = '🤖'; rLbl.innerText = 'LOJA'; }
      else if (near === 'campfire') { rIcon.innerText = '🔥'; rLbl.innerText = 'FOGUEIRA'; }
      else if (near === 'trophy') { rIcon.innerText = '🏆'; rLbl.innerText = 'MURAL'; }
      else { rIcon.innerText = '🚶'; rLbl.innerText = 'EXPLORAR'; }
    } else if (game.state === 'IDLE') { rIcon.innerText = '🎯'; rLbl.innerText = 'ARREMESSAR'; }
    else if (game.state === 'CHARGING') { rIcon.innerText = '⚡'; rLbl.innerText = 'SOLTE!'; }
    else if (game.state === 'CASTING') { rIcon.innerText = '⏳'; rLbl.innerText = 'VOANDO'; }
    else if (game.state === 'FISHING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (game.state === 'FAKE_BITE') { rIcon.innerText = '❓'; rLbl.innerText = 'AGUARDE!'; }
    else if (game.state === 'BITE') { rIcon.innerText = '❗'; rLbl.innerText = 'FISGAR!'; }
    else if (game.state === 'FIGHTING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (isShowcase) { rIcon.innerText = '🏆'; rLbl.innerText = 'CAPTURADO!'; }
  }
}
