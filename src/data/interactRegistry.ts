import type { GameState } from '../types';
import { getBuildingDef, getBuildingLevel } from '../world/townCatalog';

export interface InteractPromptContext {
  game: GameState;
  PAST_FRAGMENTS: Array<{ id: string; name: string; icon: string }>;
  WOOD_PLANKS_NEEDED: number;
  HOUSE_OLD_WOOD_NEEDED: number;
  carryCnt: number;
  boatStageNow: number;
  isCelestialGrotto: boolean;
}

type PromptResolver = (ctx: InteractPromptContext, near: string) => string;

const STATIC_INTERACT_PROMPTS: Record<string, PromptResolver> = {
  robot: ({ game, WOOD_PLANKS_NEEDED, carryCnt, boatStageNow }) => {
    if (!game.arkIntroDone) return '❗ [E] Falar com Ark (Introdução!)';
    if (!game.woodBoatRepaired && (game.woodPlanks as number) >= WOOD_PLANKS_NEEDED) {
      return `🔨 [E] Ark — Entregar ${WOOD_PLANKS_NEEDED} Tábuas (Reparar Barco!)`;
    }
    if (carryCnt > 0) {
      return `🤖 [E] Ark — Entregar ${carryCnt} Fragmento${carryCnt > 1 ? 's' : ''}! (${boatStageNow}/10)`;
    }
    return '🤖 [E] Ark (Oficina & Barco)';
  },
  shipyard: ({ game, PAST_FRAGMENTS, carryCnt, boatStageNow }) => {
    if (carryCnt > 0) {
      return `🔧 [E] Estaleiro — Montar ${carryCnt} Fragmento${carryCnt > 1 ? 's' : ''} (${boatStageNow}/10)`;
    }
    if (boatStageNow >= PAST_FRAGMENTS.length) {
      return game.octopusBossDefeated
        ? '🚀 [E] Barco Turbo 10/10 (Zarpar para Gruta Celestial 2.0)'
        : '🐙 [E] Barco Turbo 10/10 (Enfrentar Oráculo da Fenda → 2.0)';
    }
    return `⛵ [E] Estaleiro do Ark (Barco Turbina ${boatStageNow}/10)`;
  },
  relic_canyon: ({ PAST_FRAGMENTS }) => {
    const rFrag = PAST_FRAGMENTS.find((f) => f.id === 'frag_turb_l');
    return `🏺 [E] Coletar Fragmento: ${rFrag ? rFrag.name : 'Relíquia'}`;
  },
  relic_sanctuary: ({ PAST_FRAGMENTS }) => {
    const rFrag = PAST_FRAGMENTS.find((f) => f.id === 'frag_boiler');
    return `🏺 [E] Coletar Fragmento: ${rFrag ? rFrag.name : 'Relíquia'}`;
  },
  cartographer: () => '🧭 [E] Vesper (Cartógrafo & Pistas)',
  campfire: () => '🔥 [E] Fogueira (Vender & Horário)',
  sanc_campfire: () => '🔥 [E] Fogueira da Ilha (Descansar & Cozinhar)',
  sanc_tipboard: () => '📖 [E] Diário de Dicas (Espécies Raras)',
  trophy: () => '🏆 [E] Mural de Troféus (Bestiário)',
  grotto_lever: ({ game }) =>
    game.grottoFactoryPowered
      ? '⚙️ [E] Fábrica Ligada (Holofotes Ativos)'
      : '🔌 [E] Puxar Alavanca da Fábrica Abandonada',
  grotto_terminal: () => '📟 [E] Ler Terminal do Observatório',
  house_door: () => '🏠 [E] Entrar na Cabana do Pescador',
  hi_bed: () => '💤 [E] Cama de Palha — Dormir / Salvar Jogo',
  hi_frame: () => '🖼️ [E] Quadro de Peixe — Escolher Espécie Exposta',
  hi_chest: () => '🪞 [E] Provador de Skins & Estante',
  hi_heater: ({ game }) => (((game.houseLv as number) || 0) >= 2 ? '💠 [E] Caldeira de Cristal (Nv.2)' : '🔥 [E] Aquecedor Antigo'),
  hi_window: () => '🪟 [E] Observar Janela (Luz & Clima)',
  hi_door: () => '🚪 [E] Sair da Casa para o Acampamento',
  boat: ({ game, WOOD_PLANKS_NEEDED }) =>
    !game.woodBoatRepaired
      ? `🪵 [E] Barco Danificado (${game.woodPlanks}/${WOOD_PLANKS_NEEDED} Tábuas p/ Ark)`
      : '⛵ [E] Embarcar e Navegar (Área 1.0 → Sul p/ 1.1)',
  canyon_dock: () => '🪵 [E] Atracamento — Desembarcar ao lado do Barco',
  canyon_lever: () => '⚙️ [E] Acionar Alavanca Antiga (Mecanismo da Cachoeira)',
  canyon_south_passage: () => '⛵ Mudança de Área → Área 1.1 (Sino Afogado) • Clique nos pilares ou pressione [E]',
  waterfall_ascent: ({ game, boatStageNow }) => {
    const canClimb = boatStageNow >= 10 && (!game.selectedBoatId || game.selectedBoatId === 'twin_turbine');
    if (!canClimb) {
      return boatStageNow >= 10
        ? '🔒 Cachoeira (Subida requer Barco 02: Turbinas) • Clique ou [E]'
        : `🔒 Cachoeira Antiga (Requer Barco Turbo ${boatStageNow}/10) • Clique ou [E]`;
    }
    return game.octopusBossDefeated
      ? '🚀 Subir Cachoeira → Área 2.0 (Gruta Celestial) • Clique ou [E]'
      : '🚀 Subir Cachoeira (Ativar Turbo!) → Área 2.0 • Clique ou [E]';
  },
  sanctuary_return_passage: () => '⛵ Mudança de Área → Área 1.0 (Cânion de Filgaia) • Clique nos pilares ou pressione [E]',
  expedition_dock: ({ isCelestialGrotto }) =>
    isCelestialGrotto
      ? '🌊 Mudança de Área → Área 1.0 (Cânion de Filgaia) • Clique ou pressione [E]'
      : '⛵ Ancoradouro (Mudança de Área / Mapa) • Clique ou pressione [E]',
  bell_chime: () => '🔔 [E] Tocar Sino Afogado (Invocar Soberano)',
  ruin_stele: () => '🪨 [E] Inspecionar Estela das Ruínas',
  shock_artifact_1_1: () => '⚡ [E] Recolher Artefato Antigo (Bobina Voltaica)',
};

const PREFIX_INTERACT_PROMPTS: Array<{ prefix: string; resolve: PromptResolver }> = [
  { prefix: 'grotto_res:', resolve: () => '💎 [E] Coletar Cristal & Ferro Antigo' },
  {
    prefix: 'old_wood:',
    resolve: ({ game, HOUSE_OLD_WOOD_NEEDED }) =>
      `🪵 [E] Coletar Madeira Velha (${(game.oldWood as number) || 0}/${HOUSE_OLD_WOOD_NEEDED})`,
  },
  {
    prefix: 'tree_branch:',
    resolve: ({ game, HOUSE_OLD_WOOD_NEEDED }) =>
      `🌿 [E] Coletar Galhos Caídos (+1 Madeira • ${(game.oldWood as number) || 0}/${HOUSE_OLD_WOOD_NEEDED})`,
  },
  {
    prefix: 'town_building:',
    resolve: ({ game }, near) => {
      const bId = near.slice('town_building:'.length);
      const def = getBuildingDef(bId);
      if (!def) return '🏗️ [E] Inspecionar Construção';
      const lv = getBuildingLevel(game as Partial<GameState>, bId);
      return def.interact.labelFn(lv, def);
    },
  },
];

export function resolveInteractPrompt(near: string | null, ctx: InteractPromptContext): string | null {
  if (!near) return null;
  const exact = STATIC_INTERACT_PROMPTS[near];
  if (exact) return exact(ctx, near);
  for (const entry of PREFIX_INTERACT_PROMPTS) {
    if (near.startsWith(entry.prefix)) return entry.resolve(ctx, near);
  }
  return null;
}
