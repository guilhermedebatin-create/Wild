import type { GameState, Species } from '../types';

export interface BestiaryContext {
  game: GameState;
  SPECIES: Array<Species & { type?: string; lore?: string; sizeLabel?: string; zoneHint?: string; techOrder?: string[]; time?: string; golemOnly?: boolean }>;
  TECH_PILLS: Array<{ key: string; icon: string; label: string }>;
  BESTIARY_MILESTONES: Array<{ id: string; kind: string; req: number; title: string; coins: number }>;
  MICRO_HABITATS: Record<string, Record<string, { icon: string; short: string }>>;
  Audio: {
    playUiBlip: (freq?: number) => void;
    playErrorBeep: () => void;
  };
  getBestiaryCounts: () => { species: number; totalCatches: number; trophies: number };
  getFishAsset: (sp: Species) => { iconUrl: string; silUrl: string } | null;
  getSpeciesEcology: (sp: Species) => { hab: string; peakLabel?: string };
  formatFishWeight: (kg: number) => string;
  resetSaveProgress: () => void;
  closeModal: () => void;
}

export function formatBestiarySeqHtml(
  seq: string[] | undefined,
  TECH_PILLS: Array<{ key: string; icon: string; label: string }>,
): string {
  if (!Array.isArray(seq) || !seq.length) return '';
  return `<div class="bestiary-seq">${seq
    .map((k, idx) => {
      const cfg = TECH_PILLS.find((p) => p.key === k) || TECH_PILLS[0];
      return `<span class="bestiary-seq-step">${idx + 1}.${cfg.icon} ${cfg.label}</span>`;
    })
    .join('')}</div>`;
}

export function openBestiaryModal(ctx: BestiaryContext): void {
  if (typeof document === 'undefined') return;
  const { game, SPECIES, TECH_PILLS, BESTIARY_MILESTONES, MICRO_HABITATS, Audio } = ctx;
  Audio.playUiBlip();
  document.getElementById('modalCard')?.classList.add('modal-card-lg');
  const counts = ctx.getBestiaryCounts();
  const disc = counts.species;
  const totalCatches = counts.totalCatches;
  const trophies = counts.trophies;

  document.getElementById('modalPortrait')?.classList.add('hidden');
  document.getElementById('modalTabs')?.classList.add('hidden');
  const titleEl = document.getElementById('modalTitle');
  const badgeEl = document.getElementById('modalBadge');
  if (titleEl) titleEl.innerText = '📖 Bestiário de Filgaia';
  if (badgeEl) badgeEl.innerText = `${disc}/${SPECIES.length}`;

  const claimed = (game.claimedMilestones as string[]) || [];
  const msChips = BESTIARY_MILESTONES.map((m) => {
    const done = claimed.includes(m.id);
    const cur = m.kind === 'trophies' ? trophies : disc;
    return `<span class="milestone-chip ${done ? 'milestone-done' : ''}">${done ? '✓ ' : ''}${m.title} (${Math.min(cur, m.req)}/${m.req}) +🪙${m.coins}</span>`;
  }).join('');

  const bodyEl = document.getElementById('modalBody');
  if (bodyEl) {
    bodyEl.innerHTML =
      `<div>Espécies descobertas: <b>${disc}/${SPECIES.length}</b> • Capturas: <b>${totalCatches}</b> • Troféus 👑: <b>${trophies}</b> • Selos 🏅: <b>${game.trophyTokens || 0}</b></div>` +
      `<div class="milestone-strip">${msChips}</div>`;
  }

  const list = document.getElementById('modalList');
  if (list) {
    list.innerHTML = '';
    list.classList.add('modal-list-grid');
    SPECIES.forEach((sp) => {
      const rec = game.bestiary[sp.id] as
        | { count: number; minCm?: number; maxCm: number; maxKg: number; trophy?: boolean; goalMinHit?: boolean; goalMaxHit?: boolean }
        | undefined;
      const found = Boolean(rec && rec.count > 0);
      const card = document.createElement('div');
      card.className = `rod-card ${!found ? 'bestiary-locked' : sp.type === 'LENDÁRIO' ? 'bestiary-legend' : ''}`;
      const fa = ctx.getFishAsset(sp);
      if (fa) {
        const ic = document.createElement('img');
        ic.className = 'fish-list-icon pixelated';
        ic.src = found ? fa.iconUrl : fa.silUrl;
        ic.alt = found ? sp.name : '???';
        card.appendChild(ic);
      }
      const info = document.createElement('div');
      info.className = 'rod-info';
      const right = document.createElement('div');
      right.className = 'bestiary-stats';

      const eco = ctx.getSpeciesEcology(sp);
      const habInfo = MICRO_HABITATS.canyon[eco.hab] || MICRO_HABITATS.canyon.OPEN;
      const ecoTag = `${habInfo.icon} ${habInfo.short}${eco.peakLabel ? ` • ${eco.peakLabel}` : ''}`;
      const goalTag = `<div class="rod-meta">🔬 Mín ≤${sp.goalMinCm}cm (${rec && rec.goalMinHit ? '✓' : '○'}) • 👑 Máx ≥${sp.goalMaxCm}cm (${rec && rec.goalMaxHit ? '✓' : '○'}) (+${sp.tokenReward || 1}🏅)</div>`;

      if (found && rec) {
        const loreLine = sp.lore ? `<div class="rod-meta" style="font-style:italic;opacity:0.86">${sp.lore}</div>` : '';
        const szTag = sp.sizeLabel || 'Recorde';
        const minTxt = rec.minCm ? ` • Mín: ${rec.minCm}cm` : '';
        info.innerHTML = `<b>${sp.type === 'LENDÁRIO' ? '👑 ' : ''}${sp.name}</b><span class="rod-meta">${sp.type} • ${sp.zoneHint || ''} • ${ecoTag}</span>${goalTag}${loreLine}${formatBestiarySeqHtml(sp.techOrder, TECH_PILLS)}`;
        right.innerHTML = `<div>${szTag}: <b>${rec.maxCm}cm</b>${minTxt}</div><div>${ctx.formatFishWeight(rec.maxKg)} • x${rec.count} ${rec.trophy ? '👑' : ''}</div>`;
      } else {
        const golemEvent = game.golemEvent as { phase?: string } | undefined;
        const sealed = Boolean(sp.golemOnly && golemEvent?.phase !== 'AWAKENED');
        const hint = sealed
          ? 'Região selada — desperte o mecanismo antigo próximo à cachoeira...'
          : `${sp.zoneHint || ''}${sp.zoneHint ? ' • ' : ''}${ecoTag}`;
        info.innerHTML = `<b>??? (${sp.type})</b><span class="rod-meta">${hint}</span>${goalTag}${sealed ? '' : formatBestiarySeqHtml(sp.techOrder, TECH_PILLS)}`;
        right.innerText = sp.time === 'NIGHT' ? '🌙 Noite' : sp.time === 'DAY' ? '☀️ Dia' : '🕒 Dia/Noite';
      }
      card.appendChild(info);
      card.appendChild(right);
      list.appendChild(card);
    });
  }

  const act = document.getElementById('modalActions');
  if (act) {
    act.innerHTML = '';
    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn-tool';
    resetBtn.innerText = '🗑️ Resetar Save';
    let armed = false;
    resetBtn.onclick = () => {
      if (!armed) {
        armed = true;
        Audio.playUiBlip(420);
        resetBtn.innerText = '⚠️ Confirmar Reset?';
      } else {
        Audio.playErrorBeep();
        ctx.resetSaveProgress();
      }
    };
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn-primary';
    closeBtn.innerText = 'Fechar';
    closeBtn.onclick = () => {
      Audio.playUiBlip(540);
      ctx.closeModal();
    };
    act.appendChild(resetBtn);
    act.appendChild(closeBtn);
  }
  document.getElementById('modalOverlay')?.classList.remove('hidden');
}
