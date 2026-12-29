import type { GameState } from '../types';

export type CardinalDirection = 'NORTH' | 'SOUTH' | 'EAST' | 'WEST';

export interface CompassAxisMeta {
  direction: CardinalDirection;
  labelPt: string;
  axis: '-Z' | '+Z' | '+X' | '-X';
  dx: number;
  dz: number;
  yaw: number;
  description: string;
}

/**
 * Documented compass convention for Wild Waters • Filgaia (Area 1.0 Canyon plateau).
 * World origin places the lagoon west (-X) and the frontier plateau east (+X):
 * - NORTH (-Z): Waterfall, Ancient Golem Shrine & Ark/Shipyard North Plaza
 * - SOUTH (+Z): South Passage (1.1), Boat Berth, Windmill, Campfire & House
 * - EAST  (+X): Eastern Frontier Trail & Canyon Wall Gate
 * - WEST  (-X): Pier & Main Canyon Lagoon
 */
export const TOWN_COMPASS: Record<CardinalDirection, CompassAxisMeta> = {
  NORTH: {
    direction: 'NORTH',
    labelPt: 'Norte (-Z)',
    axis: '-Z',
    dx: 0,
    dz: -1,
    yaw: Math.PI,
    description: 'Rumo à Cachoeira, Santuário do Golem e Setor Norte do Acampamento (-Z)',
  },
  SOUTH: {
    direction: 'SOUTH',
    labelPt: 'Sul (+Z)',
    axis: '+Z',
    dx: 0,
    dz: 1,
    yaw: 0,
    description: 'Rumo à Passagem Sul (1.1), Embarcadouro, Moinho e Casa (+Z)',
  },
  EAST: {
    direction: 'EAST',
    labelPt: 'Leste (+X)',
    axis: '+X',
    dx: 1,
    dz: 0,
    yaw: Math.PI * 0.5,
    description: 'Rumo ao Planalto da Cidade e Portão da Fronteira Leste (+X)',
  },
  WEST: {
    direction: 'WEST',
    labelPt: 'Oeste (-X)',
    axis: '-X',
    dx: -1,
    dz: 0,
    yaw: -Math.PI * 0.5,
    description: 'Rumo ao Píer de Pesca e Grande Lago do Cânion (-X)',
  },
};

export const TOWN_GRID_CONFIG = {
  cols: 10,
  rows: 10,
  colLabels: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const,
  cellSize: 2.0,
  originX: 0.0,
  originZ: -10.0,
  plateauY: 1.31,
  pierY: 0.54,
  waterY: 0.08,
  /** Buildable east-camp plateau bounds matching WALK_RECTS.camp */
  plateauBounds: { minX: 4.12, maxX: 19.60, minZ: -10.80, maxZ: 10.80 },
} as const;

export type CellTerrainKind = 'WATER' | 'SLOPE' | 'PIER_WOOD' | 'ROAD' | 'PLATEAU';
export type CellStatus = 'FREE' | 'OCCUPIED' | 'RESERVED' | 'PATH' | 'WATER' | 'BLOCKED_TERRAIN';

export interface ParsedGridCoord {
  coord: string;
  col: number;
  row: number;
  colLabel: string;
  rowLabel: number;
}

export interface WorldCellBounds {
  coord: string;
  col: number;
  row: number;
  x: number;
  y: number;
  z: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  terrain: CellTerrainKind;
}

export interface BuildingDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface BuildingColliderSpec {
  shape: 'circle' | 'box';
  x: number;
  z: number;
  radius?: number;
  hx?: number;
  hz?: number;
}

export interface TownBuildingPlacement {
  id: string;
  name: string;
  category: 'civic' | 'commerce' | 'maritime' | 'housing' | 'workshop' | 'infrastructure' | 'landmark';
  preserved: boolean;
  anchorCell: string;
  colSpan: number;
  rowSpan: number;
  cells: string[];
  facing: CardinalDirection;
  position: { x: number; y: number; z: number };
  rotationY: number;
  dimensions: BuildingDimensions;
  worldRect: { minX: number; maxX: number; minZ: number; maxZ: number };
  collider?: BuildingColliderSpec;
  collisionActive: boolean;
  notes: string;
}

export interface TownReservePlot {
  id: string;
  name: string;
  cells: string[];
  facing: CardinalDirection;
  recommendedSize: BuildingDimensions;
  notes: string;
}

export interface TownCellState extends WorldCellBounds {
  status: CellStatus;
  walkable: boolean;
  buildable: boolean;
  buildingId: string | null;
  reservedPlotId: string | null;
}

export interface TownGridState {
  townStage: number;
  placedBuildings: Record<string, TownBuildingPlacement>;
  buildingLevels: Record<string, number>;
  reservedLotsUnlocked: string[];
}

export interface PlaceBuildingInput {
  id: string;
  name: string;
  category?: TownBuildingPlacement['category'];
  anchorCell: string;
  colSpan?: number;
  rowSpan?: number;
  facing?: CardinalDirection;
  rotationY?: number;
  dimensions: BuildingDimensions;
  position?: { x: number; y: number; z: number };
  allowReservedPlotId?: string;
  allowPath?: boolean;
  collisionActive?: boolean;
  colliderShape?: 'box' | 'circle';
  notes?: string;
}

export interface PlacementValidationResult {
  ok: boolean;
  reason?: string;
  cells: string[];
  blockedCells: string[];
  worldRect: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export function formatGridCoord(col: number, row: number): string | null {
  if (!Number.isInteger(col) || !Number.isInteger(row)) return null;
  if (col < 0 || col >= TOWN_GRID_CONFIG.cols || row < 0 || row >= TOWN_GRID_CONFIG.rows) return null;
  return `${TOWN_GRID_CONFIG.colLabels[col]}${row + 1}`;
}

export function parseGridCoord(coord: string): ParsedGridCoord | null {
  if (typeof coord !== 'string') return null;
  const trimmed = coord.trim().toUpperCase();
  const match = /^([A-J])(10|[1-9])$/.exec(trimmed);
  if (!match) return null;
  const colLabel = match[1];
  const rowLabel = Number(match[2]);
  const col = TOWN_GRID_CONFIG.colLabels.indexOf(colLabel as (typeof TOWN_GRID_CONFIG.colLabels)[number]);
  const row = rowLabel - 1;
  if (col < 0 || row < 0 || row >= TOWN_GRID_CONFIG.rows) return null;
  return { coord: `${colLabel}${rowLabel}`, col, row, colLabel, rowLabel };
}

export function getTerrainKindForCell(col: number, row: number): CellTerrainKind {
  const coord = formatGridCoord(col, row);
  if (!coord) return 'WATER';

  // Column A (x = 0..2): water shoreline + wooden fishing pier & boat berth
  if (col === 0) {
    if (row >= 3 && row <= 7) return 'PIER_WOOD'; // A4..A8
    return 'WATER'; // A1..A3, A9..A10
  }

  // Column B (x = 2..4): embankment/cliff dropoff + central gangway + north/south lookouts
  if (col === 1) {
    if (row === 2 || row === 4 || row === 5 || row === 7) return 'PIER_WOOD'; // B3, B5, B6, B8
    if (row === 0 || row === 1 || row === 8 || row === 9) return 'WATER';
    return 'SLOPE'; // B4, B7 rocky embankments flanking the gangway
  }

  // East Canyon Cliff / Frontier Perimeter Wall on extreme J rim (outside road exit J5/J6)
  if (col === 9 && (row <= 3 || row >= 6)) {
    return 'SLOPE';
  }

  // Dirt Road Corridors on the town plateau (C..J, y = 1.31)
  if (ROAD_CELLS.has(coord)) return 'ROAD';

  return 'PLATEAU';
}

export function getElevationForTerrain(kind: CellTerrainKind, col: number, row: number): number {
  if (kind === 'WATER') return TOWN_GRID_CONFIG.waterY;
  if (kind === 'PIER_WOOD') {
    if (col === 0 && row === 7) return 0.24; // south boat berth step (A8)
    if (col === 1 && (row === 4 || row === 5)) return 0.92; // gangway ramp (B5, B6)
    return TOWN_GRID_CONFIG.pierY;
  }
  if (kind === 'SLOPE') {
    return col === 1 ? 0.92 : TOWN_GRID_CONFIG.plateauY;
  }
  return TOWN_GRID_CONFIG.plateauY;
}

export function cellToWorld(coord: string): WorldCellBounds | null {
  const parsed = parseGridCoord(coord);
  if (!parsed) return null;
  const s = TOWN_GRID_CONFIG.cellSize;
  const minX = TOWN_GRID_CONFIG.originX + parsed.col * s;
  const maxX = minX + s;
  const minZ = TOWN_GRID_CONFIG.originZ + parsed.row * s;
  const maxZ = minZ + s;
  const terrain = getTerrainKindForCell(parsed.col, parsed.row);
  return {
    coord: parsed.coord,
    col: parsed.col,
    row: parsed.row,
    x: Number((minX + s * 0.5).toFixed(3)),
    y: getElevationForTerrain(terrain, parsed.col, parsed.row),
    z: Number((minZ + s * 0.5).toFixed(3)),
    minX,
    maxX,
    minZ,
    maxZ,
    terrain,
  };
}

export function worldToCell(x: number, z: number): string | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const s = TOWN_GRID_CONFIG.cellSize;
  const col = Math.floor((x - TOWN_GRID_CONFIG.originX) / s);
  const row = Math.floor((z - TOWN_GRID_CONFIG.originZ) / s);
  return formatGridCoord(col, row);
}

export function spanToCells(anchorCoord: string, colSpan = 1, rowSpan = 1): string[] {
  const parsed = parseGridCoord(anchorCoord);
  if (!parsed || colSpan < 1 || rowSpan < 1) return [];
  const cells: string[] = [];
  for (let dc = 0; dc < colSpan; dc++) {
    for (let dr = 0; dr < rowSpan; dr++) {
      const c = formatGridCoord(parsed.col + dc, parsed.row + dr);
      if (!c) return []; // Out of grid bounds
      cells.push(c);
    }
  }
  return cells;
}

export function computeRotatedWorldRect(
  centerX: number,
  centerZ: number,
  width: number,
  depth: number,
  rotationY = 0,
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const c = Math.abs(Math.cos(rotationY));
  const s = Math.abs(Math.sin(rotationY));
  const halfX = (width * c + depth * s) * 0.5;
  const halfZ = (width * s + depth * c) * 0.5;
  return {
    minX: Number((centerX - halfX).toFixed(3)),
    maxX: Number((centerX + halfX).toFixed(3)),
    minZ: Number((centerZ - halfZ).toFixed(3)),
    maxZ: Number((centerZ + halfZ).toFixed(3)),
  };
}

export function rectToCells(minX: number, maxX: number, minZ: number, maxZ: number): string[] {
  const cells: string[] = [];
  for (let row = 0; row < TOWN_GRID_CONFIG.rows; row++) {
    for (let col = 0; col < TOWN_GRID_CONFIG.cols; col++) {
      const coord = formatGridCoord(col, row);
      if (!coord) continue;
      const cell = cellToWorld(coord);
      if (!cell) continue;
      if (cell.maxX > minX + 1e-4 && cell.minX < maxX - 1e-4 && cell.maxZ > minZ + 1e-4 && cell.minZ < maxZ - 1e-4) {
        cells.push(coord);
      }
    }
  }
  return cells;
}

/**
 * Existing road & boardwalk corridors on the camp plateau (always walkable, never overwritten by buildings).
 */
export const ROAD_CELLS = new Set<string>([
  // Main East-West Avenue: Gangway -> Frontier Gate (z = -2..+2, centered around z = 0.25)
  'C5', 'D5', 'E5', 'F5', 'G5', 'H5', 'I5',
  'C6', 'D6', 'E6', 'F6', 'G6', 'H6', 'I6',
  // North Plaza Branch: Crossroads -> Ark & Shipyard
  'E3', 'E4',
  // South Plaza Loop: Bestiary / Vesper -> Windmill / Campfire -> House Front Porch
  'E7', 'F7', 'G7', 'H7', 'I7',
  'G8',
]);

/**
 * Reserved plots designated for progressive Western town expansion across the campaign.
 * All plots sit on flat y=1.31 PLATEAU cells clear of existing trees, cacti, and main roads.
 */
export const INITIAL_RESERVED_PLOTS: TownReservePlot[] = [
  {
    id: 'lot_northwest_bluff',
    name: 'Lote Mirante Noroeste (2x1)',
    cells: ['C2', 'D2'],
    facing: 'SOUTH',
    recommendedSize: { width: 3.6, height: 3.2, depth: 1.8 },
    notes: 'Lote reservado ao lado do Estaleiro com vista para a cachoeira e lago.',
  },
  {
    id: 'lot_northeast_plaza',
    name: 'Lote Praça Nordeste (2x1)',
    cells: ['H3', 'I3'],
    facing: 'SOUTH',
    recommendedSize: { width: 3.8, height: 3.6, depth: 2.0 },
    notes: 'Lote principal de expansão urbana da campanha (Saloon / Guilda / Mercado).',
  },
  {
    id: 'lot_south_fair',
    name: 'Lote Largo Sul (1x2)',
    cells: ['F8', 'F9'],
    facing: 'NORTH',
    recommendedSize: { width: 1.9, height: 3.0, depth: 3.6 },
    notes: 'Lote comercial entre o Moinho (E9) e a Fogueira Comunitária (G9).',
  },
];

/**
 * Complete initial occupancy map of the Filgaia Canyon Camp -> Town Grid.
 * Every existing POI (ARK, Vesper, Player House, Bestiary, Windmill, Pier) preserves its exact 3D position.
 */
export const INITIAL_TOWN_BUILDINGS: TownBuildingPlacement[] = [
  {
    id: 'pier_dock',
    name: 'Píer de Pesca e Atracadouro',
    category: 'maritime',
    preserved: true,
    anchorCell: 'A5',
    colSpan: 2,
    rowSpan: 5,
    cells: ['A4', 'A5', 'A6', 'A7', 'A8', 'B3', 'B5', 'B6', 'B8'],
    facing: 'WEST',
    position: { x: 1.38, y: 0.54, z: 0.0 },
    rotationY: 0,
    dimensions: { width: 2.8, height: 1.2, depth: 9.8 },
    worldRect: { minX: -0.25, maxX: 4.15, minZ: -5.05, maxZ: 5.78 },
    collisionActive: false,
    notes: 'Píer principal de pesca, mirantes norte/sul, passarela, balde (2.35, 0.55) e doca do barco (-0.08, 5.35).',
  },
  {
    id: 'shipyard_bay',
    name: 'Estaleiro Ancestral',
    category: 'workshop',
    preserved: true,
    anchorCell: 'D3',
    colSpan: 1,
    rowSpan: 1,
    cells: ['D3'],
    facing: 'SOUTH',
    position: { x: 7.45, y: 1.31, z: -5.25 },
    rotationY: 1.24,
    dimensions: { width: 2.4, height: 1.6, depth: 2.2 },
    worldRect: computeRotatedWorldRect(7.45, -5.25, 2.4, 2.2, 1.24),
    collider: { shape: 'circle', x: 7.45, z: -5.25, radius: 1.25 },
    collisionActive: false,
    notes: 'Cavalete de montagem dos 10 Fragmentos do Barco Turbo (SHIPYARD_POS).',
  },
  {
    id: 'ark_workshop',
    name: 'Oficina do ARK (Golem Mercador)',
    category: 'workshop',
    preserved: true,
    anchorCell: 'F3',
    colSpan: 1,
    rowSpan: 2,
    cells: ['F3', 'F4'],
    facing: 'WEST',
    position: { x: 10.20, y: 1.31, z: -4.25 },
    rotationY: -0.85,
    dimensions: { width: 2.0, height: 2.4, depth: 3.4 },
    worldRect: { minX: 9.8, maxX: 12.1, minZ: -5.2, maxZ: -1.3 },
    collider: { shape: 'circle', x: 10.20, z: -4.25, radius: 0.76 },
    collisionActive: false,
    notes: 'Posto do ARK (ROBOT_POS), caldeira a vapor, barris e baú de comércio.',
  },
  {
    id: 'ark_tent',
    name: 'Tenda de Suprimentos da Expedição',
    category: 'commerce',
    preserved: true,
    anchorCell: 'G2',
    colSpan: 1,
    rowSpan: 2,
    cells: ['G2', 'G3'],
    facing: 'SOUTH',
    position: { x: 12.60, y: 1.31, z: -6.10 },
    rotationY: 0,
    dimensions: { width: 3.1, height: 2.4, depth: 2.4 },
    worldRect: { minX: 11.05, maxX: 14.15, minZ: -7.25, maxZ: -4.90 },
    collider: { shape: 'circle', x: 12.60, z: -6.10, radius: 1.60 },
    collisionActive: false,
    notes: 'Tenda oeste/norte ao lado da oficina do ARK.',
  },
  {
    id: 'vesper_post',
    name: 'Posto de Cartografia do Vesper',
    category: 'civic',
    preserved: true,
    anchorCell: 'D7',
    colSpan: 1,
    rowSpan: 1,
    cells: ['D7'],
    facing: 'WEST',
    position: { x: 6.45, y: 1.31, z: 2.05 },
    rotationY: 0,
    dimensions: { width: 2.2, height: 2.3, depth: 2.1 },
    worldRect: { minX: 6.0, maxX: 8.3, minZ: 1.35, maxZ: 3.25 },
    collider: { shape: 'circle', x: 7.48, z: 2.15, radius: 0.56 },
    collisionActive: false,
    notes: 'Tenda, mesa de mapas, bússola e NPC Cartógrafo Vesper (CARTOGRAPHER_POS).',
  },
  {
    id: 'bestiary_gallery',
    name: 'Pavilhão do Bestiário & Mastro da Guilda',
    category: 'civic',
    preserved: true,
    anchorCell: 'C7',
    colSpan: 1,
    rowSpan: 2,
    cells: ['C7', 'C8'],
    facing: 'WEST',
    position: { x: 5.55, y: 1.31, z: 5.20 },
    rotationY: -Math.PI * 0.5,
    dimensions: { width: 2.4, height: 2.1, depth: 1.4 },
    worldRect: { minX: 4.75, maxX: 6.35, minZ: 3.65, maxZ: 6.05 },
    collider: { shape: 'circle', x: 5.55, z: 5.20, radius: 0.92 },
    collisionActive: false,
    notes: 'Exposição física de espécimes (TROPHY_POS) e Mastro da Guilda ARMS (5.55, 3.85).',
  },
  {
    id: 'windmill_tower',
    name: 'Moinho Western de Filgaia',
    category: 'landmark',
    preserved: true,
    anchorCell: 'E9',
    colSpan: 1,
    rowSpan: 2,
    cells: ['E9', 'E10'],
    facing: 'WEST',
    position: { x: 8.90, y: 1.31, z: 7.60 },
    rotationY: 0,
    dimensions: { width: 2.6, height: 6.0, depth: 2.6 },
    worldRect: { minX: 7.60, maxX: 10.20, minZ: 6.30, maxZ: 8.90 },
    collider: { shape: 'circle', x: 8.90, z: 7.60, radius: 1.28 },
    collisionActive: false,
    notes: 'Moinho decorativo de madeira e arenito (WINDMILL_POS).',
  },
  {
    id: 'campfire_hearth',
    name: 'Fogueira Comunitária',
    category: 'infrastructure',
    preserved: true,
    anchorCell: 'G9',
    colSpan: 1,
    rowSpan: 1,
    cells: ['G9'],
    facing: 'NORTH',
    position: { x: 12.10, y: 1.31, z: 6.45 },
    rotationY: 0,
    dimensions: { width: 1.8, height: 1.4, depth: 1.8 },
    worldRect: { minX: 11.20, maxX: 13.00, minZ: 5.55, maxZ: 7.35 },
    collider: { shape: 'circle', x: 12.10, z: 6.45, radius: 0.88 },
    collisionActive: false,
    notes: 'Fogueira de descanso, culinária e passagem de tempo (CAMPFIRE_POS).',
  },
  {
    id: 'player_house',
    name: 'Casa do Pescador',
    category: 'housing',
    preserved: true,
    anchorCell: 'H8',
    colSpan: 2,
    rowSpan: 2,
    cells: ['H8', 'I8', 'H9', 'I9'],
    facing: 'NORTH',
    position: { x: 15.70, y: 1.31, z: 5.70 },
    rotationY: 0,
    dimensions: { width: 4.4, height: 3.8, depth: 4.0 },
    worldRect: { minX: 13.20, maxX: 18.48, minZ: 3.20, maxZ: 8.20 },
    collider: { shape: 'box', x: 15.70, z: 5.69, hx: 2.19, hz: 1.93 },
    collisionActive: false,
    notes: 'Residência construível Nv.1/Nv.2 (HOUSE_CENTER); porta frontal voltada para o Norte em H7 (15.25, 3.65).',
  },
  {
    id: 'frontier_gate',
    name: 'Portão da Fronteira Leste',
    category: 'infrastructure',
    preserved: true,
    anchorCell: 'J5',
    colSpan: 1,
    rowSpan: 2,
    cells: ['J5', 'J6'],
    facing: 'WEST',
    position: { x: 19.85, y: 1.31, z: 0.25 },
    rotationY: Math.PI * 0.5,
    dimensions: { width: 2.8, height: 2.9, depth: 1.4 },
    worldRect: { minX: 19.15, maxX: 20.55, minZ: -1.15, maxZ: 1.65 },
    collisionActive: false,
    notes: 'Arco de entrada da trilha leste (ENTRANCE_POS), mantendo o vão central z ∈ [-0.85, 1.35] livre para circulação.',
  },
];

export function createInitialTownGridState(): TownGridState {
  const placedBuildings: Record<string, TownBuildingPlacement> = {};
  for (const b of INITIAL_TOWN_BUILDINGS) {
    placedBuildings[b.id] = {
      ...b,
      cells: [...b.cells],
      position: { ...b.position },
      dimensions: { ...b.dimensions },
      worldRect: { ...b.worldRect },
      collider: b.collider ? { ...b.collider } : undefined,
    };
  }
  return {
    townStage: 0,
    placedBuildings,
    buildingLevels: {},
    reservedLotsUnlocked: [],
  };
}

export function getTownState(game?: Partial<GameState> | null): TownGridState {
  const raw = game && (game as { townState?: TownGridState }).townState;
  if (raw && typeof raw === 'object' && raw.placedBuildings && typeof raw.placedBuildings === 'object') {
    return raw;
  }
  return createInitialTownGridState();
}

export function getAllTownCells(game?: Partial<GameState> | null): TownCellState[] {
  const state = getTownState(game);
  const occupiedByCell = new Map<string, TownBuildingPlacement>();
  for (const b of Object.values(state.placedBuildings)) {
    for (const c of b.cells) {
      if (!occupiedByCell.has(c)) occupiedByCell.set(c, b);
    }
  }

  const reservedByCell = new Map<string, TownReservePlot>();
  for (const plot of INITIAL_RESERVED_PLOTS) {
    for (const c of plot.cells) {
      if (!reservedByCell.has(c)) reservedByCell.set(c, plot);
    }
  }

  const cells: TownCellState[] = [];
  for (let row = 0; row < TOWN_GRID_CONFIG.rows; row++) {
    for (let col = 0; col < TOWN_GRID_CONFIG.cols; col++) {
      const coord = formatGridCoord(col, row)!;
      const base = cellToWorld(coord)!;
      const bld = occupiedByCell.get(coord) || null;
      const resPlot = reservedByCell.get(coord) || null;

      let status: CellStatus;
      if (bld) {
        status = 'OCCUPIED';
      } else if (base.terrain === 'WATER') {
        status = 'WATER';
      } else if (base.terrain === 'SLOPE') {
        status = 'BLOCKED_TERRAIN';
      } else if (base.terrain === 'ROAD' || base.terrain === 'PIER_WOOD') {
        status = 'PATH';
      } else if (resPlot) {
        status = 'RESERVED';
      } else {
        status = 'FREE';
      }

      const walkable = base.terrain === 'PLATEAU' || base.terrain === 'ROAD' || base.terrain === 'PIER_WOOD';
      const buildable = !bld && base.terrain === 'PLATEAU';

      cells.push({
        ...base,
        status,
        walkable,
        buildable,
        buildingId: bld ? bld.id : null,
        reservedPlotId: !bld && resPlot ? resPlot.id : null,
      });
    }
  }
  return cells;
}

export function getCellState(coord: string, game?: Partial<GameState> | null): TownCellState | null {
  const parsed = parseGridCoord(coord);
  if (!parsed) return null;
  const all = getAllTownCells(game);
  return all[parsed.row * TOWN_GRID_CONFIG.cols + parsed.col] || null;
}

export function getCellsByStatus(status: CellStatus, game?: Partial<GameState> | null): TownCellState[] {
  return getAllTownCells(game).filter((c) => c.status === status);
}

export function resolveBuildingCellsAndRect(input: PlaceBuildingInput): {
  cells: string[];
  position: { x: number; y: number; z: number };
  rotationY: number;
  worldRect: { minX: number; maxX: number; minZ: number; maxZ: number };
} | null {
  const colSpan = Math.max(1, Math.floor(input.colSpan ?? 1));
  const rowSpan = Math.max(1, Math.floor(input.rowSpan ?? 1));
  const cells = spanToCells(input.anchorCell, colSpan, rowSpan);
  if (!cells.length) return null;

  const first = cellToWorld(cells[0])!;
  const last = cellToWorld(cells[cells.length - 1])!;
  const rotationY = input.rotationY ?? (input.facing ? TOWN_COMPASS[input.facing].yaw : 0);
  const pos = input.position
    ? { ...input.position }
    : {
        x: Number(((first.minX + last.maxX) * 0.5).toFixed(3)),
        y: first.y,
        z: Number(((first.minZ + last.maxZ) * 0.5).toFixed(3)),
      };
  const worldRect = computeRotatedWorldRect(pos.x, pos.z, input.dimensions.width, input.dimensions.depth, rotationY);
  return { cells, position: pos, rotationY, worldRect };
}

export function canPlaceBuilding(
  input: PlaceBuildingInput,
  game?: Partial<GameState> | null,
): PlacementValidationResult {
  const resolved = resolveBuildingCellsAndRect(input);
  if (!resolved) {
    return {
      ok: false,
      reason: `Coordenada ou dimensão de células inválida fora da grade A1–J10 (${input.anchorCell}).`,
      cells: [],
      blockedCells: [input.anchorCell],
      worldRect: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
    };
  }

  const state = getTownState(game);
  if (state.placedBuildings[input.id]) {
    return {
      ok: false,
      reason: `Já existe um edifício registrado com id "${input.id}".`,
      cells: resolved.cells,
      blockedCells: [...resolved.cells],
      worldRect: resolved.worldRect,
    };
  }

  const allCells = getAllTownCells(game);
  const byCoord = new Map(allCells.map((c) => [c.coord, c]));
  const blockedCells: string[] = [];
  const reasons: string[] = [];

  // The declared cells must cover the actual rotated footprint. Otherwise a
  // building can extend onto a road or another lot without reserving it.
  const rect = resolved.worldRect;
  const gridMinX = TOWN_GRID_CONFIG.originX;
  const gridMinZ = TOWN_GRID_CONFIG.originZ;
  const gridMaxX = gridMinX + TOWN_GRID_CONFIG.cols * TOWN_GRID_CONFIG.cellSize;
  const gridMaxZ = gridMinZ + TOWN_GRID_CONFIG.rows * TOWN_GRID_CONFIG.cellSize;
  const epsilon = 0.001;
  if (![rect.minX, rect.maxX, rect.minZ, rect.maxZ].every(Number.isFinite) ||
      input.dimensions.width <= 0 || input.dimensions.depth <= 0 ||
      rect.minX < gridMinX - epsilon || rect.maxX > gridMaxX + epsilon ||
      rect.minZ < gridMinZ - epsilon || rect.maxZ > gridMaxZ + epsilon) {
    return {
      ok: false, reason: 'A área física do edifício ultrapassa a grade ou é inválida.',
      cells: resolved.cells, blockedCells: [...resolved.cells], worldRect: rect,
    };
  }
  const declared = new Set(resolved.cells);
  const spill = rectToCells(rect.minX + epsilon, rect.maxX - epsilon, rect.minZ + epsilon, rect.maxZ - epsilon)
    .filter((coord) => !declared.has(coord));
  if (spill.length) {
    return {
      ok: false, reason: `A área física ocupa células não declaradas: ${spill.join(', ')}.`,
      cells: resolved.cells, blockedCells: spill, worldRect: rect,
    };
  }

  for (const coord of resolved.cells) {
    const cell = byCoord.get(coord);
    if (!cell) {
      blockedCells.push(coord);
      reasons.push(`${coord}: fora da grade`);
      continue;
    }
    if (cell.status === 'OCCUPIED') {
      blockedCells.push(coord);
      reasons.push(`${coord}: ocupado por ${cell.buildingId}`);
    } else if (cell.status === 'WATER') {
      blockedCells.push(coord);
      reasons.push(`${coord}: área de água`);
    } else if (cell.status === 'BLOCKED_TERRAIN') {
      blockedCells.push(coord);
      reasons.push(`${coord}: encosta/terreno bloqueado`);
    } else if (cell.status === 'PATH' && !input.allowPath) {
      blockedCells.push(coord);
      reasons.push(`${coord}: caminho/píer preservado`);
    } else if (cell.status === 'RESERVED' && cell.reservedPlotId !== input.allowReservedPlotId) {
      blockedCells.push(coord);
      reasons.push(`${coord}: reservado para ${cell.reservedPlotId}`);
    }
  }

  if (blockedCells.length > 0) {
    return {
      ok: false,
      reason: reasons.join('; '),
      cells: resolved.cells,
      blockedCells,
      worldRect: resolved.worldRect,
    };
  }

  return {
    ok: true,
    cells: resolved.cells,
    blockedCells: [],
    worldRect: resolved.worldRect,
  };
}

export function placeTownBuilding(
  game: Partial<GameState>,
  input: PlaceBuildingInput,
): { ok: boolean; reason?: string; placement?: TownBuildingPlacement } {
  const check = canPlaceBuilding(input, game);
  if (!check.ok) return { ok: false, reason: check.reason };

  const resolved = resolveBuildingCellsAndRect(input)!;
  const state = getTownState(game);
  const facing = input.facing ?? 'SOUTH';
  const hx = Math.max(0.35, (resolved.worldRect.maxX - resolved.worldRect.minX) * 0.5);
  const hz = Math.max(0.35, (resolved.worldRect.maxZ - resolved.worldRect.minZ) * 0.5);

  const collider: BuildingColliderSpec =
    input.colliderShape === 'circle'
      ? {
          shape: 'circle',
          x: resolved.position.x,
          z: resolved.position.z,
          radius: Number(Math.max(hx, hz).toFixed(3)),
        }
      : {
          shape: 'box',
          x: resolved.position.x,
          z: resolved.position.z,
          hx: Number(hx.toFixed(3)),
          hz: Number(hz.toFixed(3)),
        };

  const placement: TownBuildingPlacement = {
    id: input.id,
    name: input.name,
    category: input.category ?? 'civic',
    preserved: false,
    anchorCell: input.anchorCell.trim().toUpperCase(),
    colSpan: Math.max(1, Math.floor(input.colSpan ?? 1)),
    rowSpan: Math.max(1, Math.floor(input.rowSpan ?? 1)),
    cells: resolved.cells,
    facing,
    position: resolved.position,
    rotationY: resolved.rotationY,
    dimensions: { ...input.dimensions },
    worldRect: resolved.worldRect,
    collider,
    collisionActive: input.collisionActive !== false,
    notes: input.notes ?? '',
  };

  const mutableGame = game as { townState?: TownGridState };
  if (!mutableGame.townState) mutableGame.townState = state;
  mutableGame.townState.placedBuildings[placement.id] = placement;
  if (input.allowReservedPlotId && !mutableGame.townState.reservedLotsUnlocked.includes(input.allowReservedPlotId)) {
    mutableGame.townState.reservedLotsUnlocked.push(input.allowReservedPlotId);
  }
  return { ok: true, placement };
}

export function removeTownBuilding(game: Partial<GameState>, id: string): boolean {
  const state = getTownState(game);
  const target = state.placedBuildings[id];
  if (!target || target.preserved) return false;
  delete state.placedBuildings[id];
  return true;
}

export function getDynamicBuildingColliders(game?: Partial<GameState> | null): BuildingColliderSpec[] {
  const state = getTownState(game);
  const out: BuildingColliderSpec[] = [];
  for (const b of Object.values(state.placedBuildings)) {
    if (!b.collisionActive || !b.collider) continue;
    out.push(b.collider);
  }
  return out;
}

export function getCityOccupancySummary(game?: Partial<GameState> | null): {
  totalCells: number;
  counts: Record<CellStatus, number>;
  buildingCount: number;
  buildings: Array<{
    id: string;
    name: string;
    cells: string[];
    position: { x: number; y: number; z: number };
    rotationY: number;
    dimensions: BuildingDimensions;
    facing: CardinalDirection;
    preserved: boolean;
  }>;
  reservedPlots: TownReservePlot[];
  compass: typeof TOWN_COMPASS;
} {
  const all = getAllTownCells(game);
  const counts: Record<CellStatus, number> = {
    FREE: 0,
    OCCUPIED: 0,
    RESERVED: 0,
    PATH: 0,
    WATER: 0,
    BLOCKED_TERRAIN: 0,
  };
  for (const c of all) counts[c.status]++;
  const state = getTownState(game);
  return {
    totalCells: all.length,
    counts,
    buildingCount: Object.keys(state.placedBuildings).length,
    buildings: Object.values(state.placedBuildings).map((b) => ({
      id: b.id,
      name: b.name,
      cells: [...b.cells],
      position: { ...b.position },
      rotationY: b.rotationY,
      dimensions: { ...b.dimensions },
      facing: b.facing,
      preserved: b.preserved,
    })),
    reservedPlots: INITIAL_RESERVED_PLOTS.map((p) => ({ ...p, cells: [...p.cells], recommendedSize: { ...p.recommendedSize } })),
    compass: TOWN_COMPASS,
  };
}

export function serializeTownState(game?: Partial<GameState> | null): {
  townStage: number;
  buildingLevels: Record<string, number>;
  customBuildings: TownBuildingPlacement[];
  reservedLotsUnlocked: string[];
} {
  const state = getTownState(game);
  const customBuildings = Object.values(state.placedBuildings)
    .filter((b) => !b.preserved)
    .map((b) => ({
      ...b,
      cells: [...b.cells],
      position: { ...b.position },
      dimensions: { ...b.dimensions },
      worldRect: { ...b.worldRect },
      collider: b.collider ? { ...b.collider } : undefined,
    }));
  const buildingLevels: Record<string, number> = {};
  if (state.buildingLevels && typeof state.buildingLevels === 'object') {
    for (const [k, v] of Object.entries(state.buildingLevels)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        buildingLevels[k] = Math.max(0, Math.floor(v));
      }
    }
  }
  return {
    townStage: Math.max(0, Math.floor(state.townStage || 0)),
    buildingLevels,
    customBuildings,
    reservedLotsUnlocked: Array.isArray(state.reservedLotsUnlocked) ? [...state.reservedLotsUnlocked] : [],
  };
}

export function hydrateTownState(raw: unknown): TownGridState {
  const base = createInitialTownGridState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as {
    townStage?: unknown;
    buildingLevels?: unknown;
    customBuildings?: unknown;
    reservedLotsUnlocked?: unknown;
  };
  if (typeof obj.townStage === 'number' && Number.isFinite(obj.townStage)) {
    base.townStage = Math.max(0, Math.floor(obj.townStage));
  }
  if (obj.buildingLevels && typeof obj.buildingLevels === 'object') {
    for (const [k, v] of Object.entries(obj.buildingLevels as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        base.buildingLevels[k] = Math.max(0, Math.floor(v));
      }
    }
  }
  if (Array.isArray(obj.reservedLotsUnlocked)) {
    base.reservedLotsUnlocked = obj.reservedLotsUnlocked.filter((id): id is string => typeof id === 'string');
  }
  if (Array.isArray(obj.customBuildings)) {
    for (const item of obj.customBuildings) {
      if (!item || typeof item !== 'object') continue;
      const b = item as TownBuildingPlacement;
      if (typeof b.id !== 'string' || !b.id || base.placedBuildings[b.id]) continue;
      if (!Array.isArray(b.cells) || !b.cells.length) continue;
      base.placedBuildings[b.id] = {
        ...b,
        preserved: false,
        cells: b.cells.filter((c) => Boolean(parseGridCoord(c))),
      };
    }
  }
  return base;
}
