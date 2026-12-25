import type { GameState } from '../types';

let areaCardHideTimer: number | null = null;

export function flashVignette(game: GameState, color: string, sec = 0.28): void {
  game.vignetteFlash = { color, timer: sec };
}

export function triggerImpactFlash(game: GameState, kind = 'gold', dur = 0.36): void {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('impactFlash');
  if (!el) return;
  el.className = `impact-flash impact-flash-${kind}`;
  el.style.opacity = '0.92';
  game.impactFlashTimer = dur;
}

export function hideBanner(game: GameState): void {
  if (typeof document !== 'undefined') {
    const b = document.getElementById('centerBanner');
    if (b) b.classList.add('hidden');
  }
  game.bannerTimer = 0;
}

export function showBanner(game: GameState, txt: string): void {
  if (game.state === 'FIGHTING') return;
  if (typeof document !== 'undefined') {
    const b = document.getElementById('centerBanner');
    if (b) {
      b.innerText = txt;
      b.classList.remove('hidden', 'hud-toast-fading');
    }
  }
  game.bannerTimer = 3.0;
}

export function triggerAreaTitleCard(
  biome: string,
  AREA_CARDS: Record<string, { eyebrow: string; name: string; sub: string }>,
  playAreaChime?: (biome: string) => void,
  playChime = true,
): void {
  if (typeof document === 'undefined') return;
  const card = document.getElementById('areaTitleCard');
  if (!card) return;
  const info = AREA_CARDS[biome] || AREA_CARDS.canyon;
  const eb = document.getElementById('areaEyebrow');
  const nm = document.getElementById('areaName');
  const sb = document.getElementById('areaSub');
  if (eb) eb.textContent = info.eyebrow;
  if (nm) nm.textContent = info.name;
  if (sb) sb.textContent = info.sub;
  card.classList.remove('hidden');
  void card.offsetWidth;
  card.classList.add('is-visible');
  if (playChime && playAreaChime) playAreaChime(biome);
  if (areaCardHideTimer !== null) window.clearTimeout(areaCardHideTimer);
  areaCardHideTimer = window.setTimeout(() => {
    card.classList.remove('is-visible');
    window.setTimeout(() => {
      if (!card.classList.contains('is-visible')) card.classList.add('hidden');
    }, 420);
  }, 3400);
}

export function openGrottoTerminalModal(
  game: GameState,
  showSimpleModal: (
    title: string,
    badge: string,
    html: string,
    btns: Array<{ label: string; primary?: boolean; fn: () => void }>,
  ) => void,
  closeModal: () => void,
): void {
  const statusLine = game.grottoFactoryPowered
    ? '<span style="color:#5eead4;font-weight:700">STATUS: CALDEIRA ATIVA • TURBINAS EM PRESSÃO MÍNIMA</span>'
    : '<span style="color:#fbbf24;font-weight:700">STATUS: ENERGIA AUXILIAR • CHAMINÉS EM EXAUSTÃO PASSIVA</span>';
  const html =
    `<div style="padding:8px 10px;border:1px solid rgba(94,234,212,0.35);border-radius:8px;margin-bottom:8px;background:rgba(12,24,26,0.72);font-size:12px;color:#cbd5e1;line-height:1.45">` +
    `${statusLine}<br><br>` +
    `<b style="color:#e2e8f0">REGISTRO #42 — OBSERVATÓRIO DA FENDA</b><br>` +
    `Os rebites da estrutura externa ainda seguram a pressão subterrânea. Os cristais de ciano continuam emanando pó para o lago, e a fauna mudou: ` +
    `peixes com placas metálicas (<b>Rebitado da Usina</b> e <b>Carapaça-Válvula</b>) vivem sob a ponte, enquanto o <b>Lascazul</b> brilha junto às margens.` +
    `<br><br><i style="color:#7dd3fc">“Algo imenso gira no fundo do redemoinho a oeste... o Leviatã da Fenda responde à vibração da usina.”</i></div>`;
  showSimpleModal('📟 TERMINAL DO OBSERVATÓRIO', 'ÁREA 2.0 • REGISTRO DE MINERAÇÃO', html, [
    { label: 'FECHAR', primary: true, fn: closeModal },
  ]);
}

export function openSanctuaryTipBoardModal(
  showSimpleModal: (
    title: string,
    badge: string,
    html: string,
    btns: Array<{ label: string; primary?: boolean; fn: () => void }>,
  ) => void,
  closeModal: () => void,
): void {
  const entries = [
    { name: 'Lúcio de Vidralume', badge: 'RARO', tip: 'Perto de águas frias e da cachoeira/arcos. Procure reflexos prismáticos na superfície.' },
    { name: 'Raia do Véu Cinzento', badge: 'RARO', tip: 'Extremamente cautelosa! Prefere a Isca Sutil de Seda e apresentações lentas junto às ruínas.' },
    { name: 'Coroa de Âmbar', badge: 'ÚNICO', tip: 'Mais ativa no Entardecer (Golden Hour) e sob Chuva de Éter perto do Arco de Pedra Leste.' },
    { name: 'Soberano do Sino Afogado', badge: 'LENDÁRIO', tip: 'Toque o Sino Antigo no abismo a oeste e use a Isca Sino de Bronze para despertar o colosso.' },
  ];
  const html = entries
    .map(
      (e) =>
        `<div style="padding:8px 10px;border:1px solid rgba(250,204,21,0.28);border-radius:8px;margin-bottom:6px;background:rgba(15,23,42,0.55)">` +
        `<div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;color:#fde68a;font-size:13px">${e.name}<span style="font-size:10px;padding:1px 6px;border-radius:99px;background:rgba(56,189,248,0.22);color:#bae6fd">${e.badge}</span></div>` +
        `<div style="color:#e2e8f0;font-size:12px;margin-top:3px;line-height:1.35">${e.tip}</div></div>`,
    )
    .join('');
  showSimpleModal('📖 DIÁRIO DO SANTUÁRIO', 'ÁREA 1.1 • NOTAS DE CAMPO', html, [
    { label: 'FECHAR', primary: true, fn: closeModal },
  ]);
}
