import type { GameState } from '../types';
import {
  TOWN_COMPASS,
  computeRotatedWorldRect,
  createInitialTownGridState,
  getTownState,
  type BuildingColliderSpec,
  type BuildingDimensions,
  type CardinalDirection,
  type TownBuildingPlacement,
  type TownGridState,
} from './townGrid';

export interface ProgressiveBuildingCost {
  coins: number;
  oldWood?: number;
  materials?: Record<string, number>;
  grottoCrystals?: number;
  grottoIron?: number;
}

export interface ProgressiveBuildingUnlockReq {
  minLevel?: number;
  woodBoatRepaired?: boolean;
  storyStep?: number;
  rankLv?: number;
  octopusBossDefeated?: boolean;
  desc?: string;
}

export interface ProgressiveBuildingLevelDef {
  level: number;
  name: string;
  subtitle: string;
  visualKey: string;
  dimensions: BuildingDimensions;
  collider: {
    active: boolean;
    shape?: 'box' | 'circle';
    hx?: number;
    hz?: number;
    radius?: number;
  };
  cost: ProgressiveBuildingCost;
  unlockReq: ProgressiveBuildingUnlockReq;
  benefits: string;
  npcGreeting?: string;
}

export interface ProgressiveBuildingDef {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  category: TownBuildingPlacement['category'];
  plotId: string;
  anchorCell: string;
  colSpan: number;
  rowSpan: number;
  cells: string[];
  position: { x: number; y: number; z: number };
  rotationY: number;
  facing: CardinalDirection;
  maxLevel: number;
  npc?: {
    id: string;
    name: string;
    role: string;
    activeFromLevel: number;
    localOffset: { x: number; y: number; z: number };
    localOffsetsByLevel?: Record<number, { x: number; y: number; z: number }>;
    texKeys: [string, string];
  };
  interact: {
    id: string;
    localOffset: { x: number; y: number; z: number };
    radius: number;
    labelFn: (lv: number, def: ProgressiveBuildingDef) => string;
  };
  levels: ProgressiveBuildingLevelDef[];
}

export function rotateLocalOffset(
  origin: { x: number; y: number; z: number },
  local: { x: number; y: number; z: number },
  rotationY: number,
): { x: number; y: number; z: number } {
  const c = Math.cos(rotationY);
  const s = Math.sin(rotationY);
  return {
    x: Number((origin.x + local.x * c + local.z * s).toFixed(3)),
    y: Number((origin.y + local.y).toFixed(3)),
    z: Number((origin.z - local.x * s + local.z * c).toFixed(3)),
  };
}

export const TOWN_BUILDING_CATALOG: Record<string, ProgressiveBuildingDef> = {
  bait_shop: {
    id: 'bait_shop',
    name: 'Empório das Iscas da Fronteira',
    shortName: 'Loja de Iscas',
    icon: '🪝',
    category: 'commerce',
    plotId: 'lot_northeast_plaza',
    anchorCell: 'H3',
    colSpan: 2,
    rowSpan: 1,
    cells: ['H3', 'I3'],
    position: { x: 16.0, y: 1.31, z: -5.0 },
    rotationY: 0,
    facing: 'SOUTH',
    maxLevel: 3,
    npc: {
      id: 'talia_bait',
      name: 'Talia (Mestre das Iscas)',
      role: 'Artesã de Iscas & Mercadora da Praça',
      activeFromLevel: 1,
      localOffset: { x: 0.0, y: 0.0, z: 0.14 },
      localOffsetsByLevel: {
        2: { x: 0.54, y: 0.20, z: 0.14 },
        3: { x: 0.58, y: 0.24, z: 0.14 },
      },
      texKeys: ['baitVendor0', 'baitVendor1'],
    },
    interact: {
      id: 'town_building:bait_shop',
      localOffset: { x: 0.0, y: 0.0, z: 1.56 },
      radius: 2.55,
      labelFn: (lv) => {
        if (lv <= 0) return '🏗️ [E] Lote Praça Nordeste — Construir Loja de Iscas';
        if (lv === 1) return '🪝 [E] Talia • Barraca de Iscas (Nv.1) — Loja & Melhoria';
        if (lv === 2) return '🏪 [E] Talia • Loja Western de Iscas (Nv.2) — Loja & Melhoria';
        return '✨ [E] Talia • Empório Rúnico de Iscas (Nv.3 MÁX)';
      },
    },
    levels: [
      {
        level: 0,
        name: 'Terreno Demarcado (Vazio)',
        subtitle: 'Lote Praça Nordeste • H3–I3',
        visualKey: 'baitShopLv0',
        dimensions: { width: 3.6, height: 0.6, depth: 1.8 },
        collider: { active: false },
        cost: { coins: 0 },
        unlockReq: { desc: 'Lote demarcado pronto para a primeira construção.' },
        benefits: 'Estacas e placa demarcando o terreno livre para erguer a Barraca de Iscas.',
        npcGreeting: 'O lote aguarda madeira e moedas para receber o primeiro balcão da praça.',
      },
      {
        level: 1,
        name: 'Barraca de Madeira e Tecido',
        subtitle: 'Estrutura Inicial • Nível 1/3',
        visualKey: 'baitShopLv1',
        dimensions: { width: 2.9, height: 2.4, depth: 1.65 },
        collider: { active: true, shape: 'box', hx: 1.48, hz: 0.84 },
        cost: { coins: 80, oldWood: 3 },
        unlockReq: { minLevel: 0, desc: 'Disponível desde o início do acampamento.' },
        benefits: 'Talia se instala no balcão com -5% de desconto na compra de iscas.',
        npcGreeting: '"Armei a lona hoje cedo! Minhas iscas já pegam a brisa do cânion."',
      },
      {
        level: 2,
        name: 'Pequena Loja Western',
        subtitle: 'Comércio da Fronteira • Nível 2/3',
        visualKey: 'baitShopLv2',
        dimensions: { width: 3.4, height: 3.3, depth: 1.88 },
        collider: { active: true, shape: 'box', hx: 1.74, hz: 0.96 },
        cost: { coins: 220, oldWood: 5, materials: { frontier_herbs: 1 } },
        unlockReq: {
          minLevel: 1,
          woodBoatRepaired: true,
          desc: 'Requer Loja Nv.1 e o Barco de Madeira reparado.',
        },
        benefits: 'Fachada western com varanda iluminada: -10% em iscas e +10% atração de peixes.',
        npcGreeting: '"Com varanda e estoque seco de ervas, essas iscas atraem até os mais ariscos!"',
      },
      {
        level: 3,
        name: 'Empório Rúnico de Latão e Éter',
        subtitle: 'Oficina Ancestral Refinada • Nível 3/3',
        visualKey: 'baitShopLv3',
        dimensions: { width: 3.8, height: 4.1, depth: 2.10 },
        collider: { active: true, shape: 'box', hx: 1.92, hz: 1.08 },
        cost: { coins: 480, oldWood: 6, materials: { ether_salt: 1 } },
        unlockReq: {
          minLevel: 2,
          woodBoatRepaired: true,
          storyStep: 4,
          desc: 'Requer Loja Nv.2 e progresso na campanha (Cap. 5+ com o Ark).',
        },
        benefits: 'Molduras de latão e capacitor de Éter: -15% em iscas, +10% atração e +0.10s na barra SINC.',
        npcGreeting: '"O condensador rúnico equilibra cada anzol com Éter antigo — o melhor da fronteira!"',
      },
    ],
  },
};

export function listBuildingDefs(): ProgressiveBuildingDef[] {
  return Object.values(TOWN_BUILDING_CATALOG);
}

export function getBuildingDef(id: string): ProgressiveBuildingDef | null {
  return TOWN_BUILDING_CATALOG[id] || null;
}

export function ensureTownState(game?: Partial<GameState> | null): TownGridState {
  const st = getTownState(game);
  if (!st.buildingLevels || typeof st.buildingLevels !== 'object') {
    st.buildingLevels = {};
  }
  if (game && !(game as { townState?: TownGridState }).townState) {
    (game as { townState?: TownGridState }).townState = st;
  }
  return st;
}

export function getBuildingLevel(game: Partial<GameState> | null | undefined, id: string): number {
  const def = getBuildingDef(id);
  if (!def) return 0;
  const st = getTownState(game);
  const raw = st.buildingLevels && typeof st.buildingLevels[id] === 'number' ? st.buildingLevels[id] : 0;
  return Math.max(0, Math.min(def.maxLevel, Math.floor(raw)));
}

export function getBuildingLevelDef(
  game: Partial<GameState> | null | undefined,
  id: string,
  overrideLv?: number,
): ProgressiveBuildingLevelDef | null {
  const def = getBuildingDef(id);
  if (!def) return null;
  const lv = overrideLv !== undefined
    ? Math.max(0, Math.min(def.maxLevel, Math.floor(overrideLv)))
    : getBuildingLevel(game, id);
  return def.levels[lv] || def.levels[0] || null;
}

export function getBuildingWorldPose(def: ProgressiveBuildingDef, level = 1): {
  position: { x: number; y: number; z: number };
  rotationY: number;
  npcWorldPos: { x: number; y: number; z: number } | null;
  interactWorldPos: { x: number; y: number; z: number };
} {
  const ry = Number.isFinite(def.rotationY) ? def.rotationY : TOWN_COMPASS[def.facing].yaw;
  return {
    position: { ...def.position },
    rotationY: ry,
    npcWorldPos: def.npc && level >= def.npc.activeFromLevel
      ? rotateLocalOffset(def.position, def.npc.localOffsetsByLevel?.[level] ?? def.npc.localOffset, ry)
      : null,
    interactWorldPos: rotateLocalOffset(def.position, def.interact.localOffset, ry),
  };
}

export function syncBuildingInTownGrid(game: Partial<GameState> | null | undefined, id: string): void {
  const def = getBuildingDef(id);
  if (!def || !game) return;
  const st = ensureTownState(game);
  const lv = getBuildingLevel(game, id);
  const lvDef = getBuildingLevelDef(game, id, lv);
  if (!lvDef || lv <= 0) {
    if (st.placedBuildings[id] && !st.placedBuildings[id].preserved) {
      delete st.placedBuildings[id];
    }
    return;
  }

  const ry = Number.isFinite(def.rotationY) ? def.rotationY : TOWN_COMPASS[def.facing].yaw;
  const worldRect = computeRotatedWorldRect(def.position.x, def.position.z, lvDef.dimensions.width, lvDef.dimensions.depth, ry);
  const hx = lvDef.collider.hx ?? Math.max(0.45, (worldRect.maxX - worldRect.minX) * 0.5);
  const hz = lvDef.collider.hz ?? Math.max(0.45, (worldRect.maxZ - worldRect.minZ) * 0.5);

  const collider: BuildingColliderSpec | undefined = lvDef.collider.active
    ? lvDef.collider.shape === 'circle'
      ? { shape: 'circle', x: def.position.x, z: def.position.z, radius: lvDef.collider.radius ?? Math.max(hx, hz) }
      : { shape: 'box', x: def.position.x, z: def.position.z, hx, hz }
    : undefined;

  st.placedBuildings[id] = {
    id: def.id,
    name: lvDef.name,
    category: def.category,
    preserved: false,
    anchorCell: def.anchorCell,
    colSpan: def.colSpan,
    rowSpan: def.rowSpan,
    cells: [...def.cells],
    facing: def.facing,
    position: { ...def.position },
    rotationY: ry,
    dimensions: { ...lvDef.dimensions },
    worldRect,
    collider,
    collisionActive: Boolean(lvDef.collider.active),
    notes: `${def.name} — Nível ${lv}/${def.maxLevel}`,
  };
  if (!st.reservedLotsUnlocked.includes(def.plotId)) {
    st.reservedLotsUnlocked.push(def.plotId);
  }
}

export function syncAllTownCatalogBuildings(game: Partial<GameState> | null | undefined): void {
  if (!game) return;
  const st = ensureTownState(game);
  let totalLevel = 0;
  for (const def of listBuildingDefs()) {
    syncBuildingInTownGrid(game, def.id);
    totalLevel += getBuildingLevel(game, def.id);
  }
  st.townStage = totalLevel;
}

export function setTownBuildingLevel(game: Partial<GameState>, id: string, level: number): boolean {
  const def = getBuildingDef(id);
  if (!def) return false;
  const st = ensureTownState(game);
  const clamped = Math.max(0, Math.min(def.maxLevel, Math.floor(level)));
  st.buildingLevels[id] = clamped;
  syncAllTownCatalogBuildings(game);
  return true;
}

export function checkBuildingUnlock(
  game: Partial<GameState> | null | undefined,
  id: string,
  targetLevel: number,
): { unlocked: boolean; missingReasons: string[] } {
  const def = getBuildingDef(id);
  if (!def) return { unlocked: false, missingReasons: ['Edifício desconhecido.'] };
  const lvDef = def.levels[targetLevel];
  if (!lvDef) return { unlocked: false, missingReasons: ['Nível inexistente.'] };
  const curLv = getBuildingLevel(game, id);
  const missing: string[] = [];
  const req = lvDef.unlockReq || {};

  if (req.minLevel !== undefined && curLv < req.minLevel) {
    missing.push(`Requer Nível ${req.minLevel}`);
  }
  if (req.woodBoatRepaired && !(game as { woodBoatRepaired?: boolean } | null)?.woodBoatRepaired) {
    missing.push('Reparar o Barco de Madeira (4 tábuas p/ Ark)');
  }
  if (req.storyStep !== undefined && ((game as { storyStep?: number } | null)?.storyStep || 0) < req.storyStep) {
    missing.push(`Avançar Campanha até Cap. ${req.storyStep + 1}`);
  }
  if (req.rankLv !== undefined && ((game?.rankLv as number) || 1) < req.rankLv) {
    missing.push(`Patente Nv.${req.rankLv}`);
  }
  if (req.octopusBossDefeated && !(game as { octopusBossDefeated?: boolean } | null)?.octopusBossDefeated) {
    missing.push('Vencer o Guardião Polvo');
  }
  return { unlocked: missing.length === 0, missingReasons: missing };
}

export function checkBuildingCost(
  game: Partial<GameState> | null | undefined,
  id: string,
  targetLevel: number,
): { affordable: boolean; missingText: string[] } {
  const def = getBuildingDef(id);
  const lvDef = def?.levels[targetLevel];
  if (!lvDef) return { affordable: false, missingText: ['Nível inválido'] };

  const missing: string[] = [];
  const gCoins = Math.max(0, Math.floor((game?.coins as number) || 0));
  const gWood = Math.max(0, Math.floor(((game as { oldWood?: number } | null)?.oldWood) || 0));
  const gMats = ((game as { materials?: Record<string, number> } | null)?.materials) || {};
  const gCrys = Math.max(0, Math.floor(((game as { grottoCrystals?: number } | null)?.grottoCrystals) || 0));
  const gIron = Math.max(0, Math.floor(((game as { grottoIron?: number } | null)?.grottoIron) || 0));
  const c = lvDef.cost;

  if (c.coins > 0 && gCoins < c.coins) missing.push(`🪙 ${gCoins}/${c.coins} Moedas`);
  if ((c.oldWood || 0) > 0 && gWood < (c.oldWood || 0)) missing.push(`🪵 ${gWood}/${c.oldWood} Madeira Antiga`);
  if (c.materials) {
    for (const [mKey, reqQty] of Object.entries(c.materials)) {
      const own = Math.max(0, Math.floor(gMats[mKey] || 0));
      if (own < reqQty) {
        const label = mKey === 'frontier_herbs' ? '🌿 Ervas da Fronteira' : (mKey === 'ether_salt' ? '💎 Sal de Éter' : mKey);
        missing.push(`${label} ${own}/${reqQty}`);
      }
    }
  }
  if ((c.grottoCrystals || 0) > 0 && gCrys < (c.grottoCrystals || 0)) {
    missing.push(`💠 ${gCrys}/${c.grottoCrystals} Cristais`);
  }
  if ((c.grottoIron || 0) > 0 && gIron < (c.grottoIron || 0)) {
    missing.push(`🔩 ${gIron}/${c.grottoIron} Ferro`);
  }
  return { affordable: missing.length === 0, missingText: missing };
}

export function formatBuildingCostShort(cost: ProgressiveBuildingCost): string {
  const parts: string[] = [];
  if (cost.coins > 0) parts.push(`🪙 ${cost.coins}`);
  if (cost.oldWood && cost.oldWood > 0) parts.push(`🪵 ${cost.oldWood}`);
  if (cost.materials) {
    for (const [k, qty] of Object.entries(cost.materials)) {
      if (qty <= 0) continue;
      const ico = k === 'frontier_herbs' ? '🌿' : (k === 'ether_salt' ? '💎' : '📦');
      parts.push(`${ico} ${qty}`);
    }
  }
  if (cost.grottoCrystals && cost.grottoCrystals > 0) parts.push(`💠 ${cost.grottoCrystals}`);
  if (cost.grottoIron && cost.grottoIron > 0) parts.push(`🔩 ${cost.grottoIron}`);
  return parts.join(' • ') || 'Gratuito';
}

export function upgradeTownBuilding(
  game: Partial<GameState>,
  id: string,
): {
  ok: boolean;
  reason?: string;
  level: number;
  def: ProgressiveBuildingDef | null;
  levelDef: ProgressiveBuildingLevelDef | null;
} {
  const def = getBuildingDef(id);
  if (!def) return { ok: false, reason: 'Edifício não encontrado.', level: 0, def: null, levelDef: null };

  const curLv = getBuildingLevel(game, id);
  if (curLv >= def.maxLevel) {
    return {
      ok: false,
      reason: `${def.name} já atingiu o nível máximo (Nv.${def.maxLevel}).`,
      level: curLv,
      def,
      levelDef: def.levels[curLv] || null,
    };
  }

  const nextLv = curLv + 1;
  const unlock = checkBuildingUnlock(game, id, nextLv);
  if (!unlock.unlocked) {
    return {
      ok: false,
      reason: `Bloqueado: ${unlock.missingReasons.join(', ')}.`,
      level: curLv,
      def,
      levelDef: def.levels[nextLv] || null,
    };
  }

  const afford = checkBuildingCost(game, id, nextLv);
  if (!afford.affordable) {
    return {
      ok: false,
      reason: `Recursos insuficientes: ${afford.missingText.join(', ')}.`,
      level: curLv,
      def,
      levelDef: def.levels[nextLv] || null,
    };
  }

  const cost = def.levels[nextLv].cost;
  const gMut = game as {
    coins: number;
    oldWood?: number;
    materials?: Record<string, number>;
    grottoCrystals?: number;
    grottoIron?: number;
    player?: { x: number; z: number };
  };
  gMut.coins = Math.max(0, Math.floor((gMut.coins || 0) - cost.coins));
  if (cost.oldWood) gMut.oldWood = Math.max(0, Math.floor((gMut.oldWood || 0) - cost.oldWood));
  if (cost.materials && gMut.materials) {
    for (const [k, qty] of Object.entries(cost.materials)) {
      gMut.materials[k] = Math.max(0, Math.floor((gMut.materials[k] || 0) - qty));
    }
  }
  if (cost.grottoCrystals) gMut.grottoCrystals = Math.max(0, Math.floor((gMut.grottoCrystals || 0) - cost.grottoCrystals));
  if (cost.grottoIron) gMut.grottoIron = Math.max(0, Math.floor((gMut.grottoIron || 0) - cost.grottoIron));

  setTownBuildingLevel(game, id, nextLv);

  // If the player was standing inside the newly constructed footprint, step safely to the front interact apron
  const pose = getBuildingWorldPose(def);
  const lvDef = def.levels[nextLv];
  if (gMut.player && lvDef.collider.active) {
    const hx = lvDef.collider.hx ?? 1.4;
    const hz = lvDef.collider.hz ?? 0.9;
    if (Math.abs(gMut.player.x - def.position.x) < hx + 0.12 && Math.abs(gMut.player.z - def.position.z) < hz + 0.12) {
      gMut.player.x = pose.interactWorldPos.x;
      gMut.player.z = pose.interactWorldPos.z;
    }
  }

  return { ok: true, level: nextLv, def, levelDef: lvDef };
}

export function getTownLureDiscount(game?: Partial<GameState> | null): number {
  const lv = getBuildingLevel(game, 'bait_shop');
  if (lv >= 3) return 0.15;
  if (lv === 2) return 0.10;
  if (lv === 1) return 0.05;
  return 0;
}

export function getTownLureAttractBonus(game?: Partial<GameState> | null): number {
  const lv = getBuildingLevel(game, 'bait_shop');
  return lv >= 2 ? 1.10 : 1.0;
}

export function getTownGraceBonus(game?: Partial<GameState> | null): number {
  const lv = getBuildingLevel(game, 'bait_shop');
  return lv >= 3 ? 0.10 : 0.0;
}

export function getDynamicTownInteractPoints(game?: Partial<GameState> | null): Array<{
  interactId: string;
  buildingId: string;
  level: number;
  x: number;
  z: number;
  radius: number;
  prompt: string;
}> {
  return listBuildingDefs().map((def) => {
    const lv = getBuildingLevel(game, def.id);
    const pose = getBuildingWorldPose(def);
    return {
      interactId: def.interact.id,
      buildingId: def.id,
      level: lv,
      x: pose.interactWorldPos.x,
      z: pose.interactWorldPos.z,
      radius: def.interact.radius,
      prompt: def.interact.labelFn(lv, def),
    };
  });
}

// Unused helper export reference guard for future rotated placement expansions
export type { TownBuildingPlacement };
