import { describe, expect, it } from 'vitest';
import {
  INITIAL_RESERVED_PLOTS,
  INITIAL_TOWN_BUILDINGS,
  TOWN_COMPASS,
  canPlaceBuilding,
  cellToWorld,
  computeRotatedWorldRect,
  createInitialTownGridState,
  formatGridCoord,
  getAllTownCells,
  getCellState,
  getCityOccupancySummary,
  getDynamicBuildingColliders,
  hydrateTownState,
  parseGridCoord,
  placeTownBuilding,
  removeTownBuilding,
  serializeTownState,
  spanToCells,
  worldToCell,
} from '../src/world/townGrid';

describe('Town Spatial Grid (A1..J10)', () => {
  it('rejects physical footprints outside the declared cells, including after rotation', () => {
    const game = { townState: createInitialTownGridState() };
    const base = { id: 'test_plot', name: 'Teste', anchorCell: 'H4', dimensions: { width: 3, height: 2, depth: 1 } };
    expect(canPlaceBuilding(base, game).ok).toBe(false);
    expect(canPlaceBuilding({ ...base, rotationY: Math.PI / 2 }, game).ok).toBe(false);
    expect(canPlaceBuilding({ ...base, anchorCell: 'J10', dimensions: { width: 4, height: 2, depth: 4 } }, game).ok).toBe(false);
    expect(canPlaceBuilding({ ...base, dimensions: { width: 1, height: 2, depth: 1 } }, game).ok).toBe(true);
  });

  it('maps alphanumeric coordinates to 3D world positions with documented N/S/E/W compass', () => {
    expect(TOWN_COMPASS.NORTH.axis).toBe('-Z');
    expect(TOWN_COMPASS.SOUTH.axis).toBe('+Z');
    expect(TOWN_COMPASS.EAST.axis).toBe('+X');
    expect(TOWN_COMPASS.WEST.axis).toBe('-X');

    expect(parseGridCoord('A1')).toEqual({ coord: 'A1', col: 0, row: 0, colLabel: 'A', rowLabel: 1 });
    expect(parseGridCoord('b2')).toEqual({ coord: 'B2', col: 1, row: 1, colLabel: 'B', rowLabel: 2 });
    expect(parseGridCoord('J10')).toEqual({ coord: 'J10', col: 9, row: 9, colLabel: 'J', rowLabel: 10 });
    expect(parseGridCoord('K1')).toBeNull();
    expect(parseGridCoord('A11')).toBeNull();
    expect(formatGridCoord(2, 2)).toBe('C3');

    const a1 = cellToWorld('A1')!;
    const c3 = cellToWorld('C3')!;
    expect(a1.x).toBe(1.0);
    expect(a1.z).toBe(-9.0);
    expect(a1.terrain).toBe('WATER');

    expect(c3.x).toBe(5.0);
    expect(c3.z).toBe(-5.0);
    expect(c3.y).toBe(1.31);
    expect(c3.terrain).toBe('PLATEAU');

    // East Gate (ENTRANCE_POS = 19.85, 0.25) -> J6; Player House (15.70, 5.70) -> H8
    expect(worldToCell(19.85, 0.25)).toBe('J6');
    expect(worldToCell(15.70, 5.70)).toBe('H8');
    expect(worldToCell(6.45, 2.05)).toBe('D7');
    expect(worldToCell(10.20, -4.25)).toBe('F3');
  });

  it('preserves initial camp buildings (ARK, Vesper, House, Bestiary, Windmill, Pier) across 100 cells', () => {
    const game = { townState: createInitialTownGridState() };
    const cells = getAllTownCells(game);
    expect(cells).toHaveLength(100);

    const summary = getCityOccupancySummary(game);
    expect(summary.buildingCount).toBe(INITIAL_TOWN_BUILDINGS.length);
    const ids = new Set(summary.buildings.map((b) => b.id));
    expect(ids.has('ark_workshop')).toBe(true);
    expect(ids.has('vesper_post')).toBe(true);
    expect(ids.has('player_house')).toBe(true);
    expect(ids.has('bestiary_gallery')).toBe(true);
    expect(ids.has('windmill_tower')).toBe(true);
    expect(ids.has('pier_dock')).toBe(true);

    // Multi-cell Player House spans H8, I8, H9, I9
    expect(getCellState('H8', game)?.buildingId).toBe('player_house');
    expect(getCellState('I9', game)?.buildingId).toBe('player_house');
    // Paths & Water classification
    expect(getCellState('E5', game)?.status).toBe('PATH');
    expect(getCellState('A1', game)?.status).toBe('WATER');
    expect(getCellState('B4', game)?.status).toBe('BLOCKED_TERRAIN');
    // Reserved expansion lots
    expect(getCellState('H3', game)?.status).toBe('RESERVED');
    expect(getCellState('H3', game)?.reservedPlotId).toBe('lot_northeast_plaza');
    // Free interior plot
    expect(getCellState('H4', game)?.status).toBe('FREE');
  });

  it('validates multi-cell placement, rotation dimensions, terrain/path protection, and dynamic colliders', () => {
    const game: { townState: ReturnType<typeof createInitialTownGridState> } = {
      townState: createInitialTownGridState(),
    };

    expect(spanToCells('H8', 2, 2)).toEqual(['H8', 'H9', 'I8', 'I9']);
    const rotRect = computeRotatedWorldRect(10, 0, 4.0, 2.0, Math.PI * 0.5);
    expect(rotRect.maxX - rotRect.minX).toBeCloseTo(2.0, 2);
    expect(rotRect.maxZ - rotRect.minZ).toBeCloseTo(4.0, 2);

    // Reject water, slope, road, occupied, and mismatched reserved plot
    expect(canPlaceBuilding({ id: 'bad_w', name: 'X', anchorCell: 'A1', dimensions: { width: 1.5, height: 2, depth: 1.5 } }, game).ok).toBe(false);
    expect(canPlaceBuilding({ id: 'bad_s', name: 'X', anchorCell: 'B4', dimensions: { width: 1.5, height: 2, depth: 1.5 } }, game).ok).toBe(false);
    expect(canPlaceBuilding({ id: 'bad_p', name: 'X', anchorCell: 'E5', dimensions: { width: 1.5, height: 2, depth: 1.5 } }, game).ok).toBe(false);
    expect(canPlaceBuilding({ id: 'bad_o', name: 'X', anchorCell: 'H8', dimensions: { width: 1.5, height: 2, depth: 1.5 } }, game).ok).toBe(false);
    expect(canPlaceBuilding({ id: 'bad_r', name: 'X', anchorCell: 'H3', colSpan: 2, rowSpan: 1, dimensions: { width: 3.6, height: 3, depth: 1.8 } }, game).ok).toBe(false);

    // Authorized placement on reserved 2x1 lot (H3, I3) creates active collider
    const saloon = placeTownBuilding(game, {
      id: 'frontier_saloon',
      name: 'Saloon Estrela do Cânion',
      category: 'commerce',
      anchorCell: 'H3',
      colSpan: 2,
      rowSpan: 1,
      facing: 'SOUTH',
      dimensions: { width: 3.6, height: 3.4, depth: 1.8 },
      allowReservedPlotId: INITIAL_RESERVED_PLOTS[1].id,
    });
    expect(saloon.ok).toBe(true);
    expect(saloon.placement?.cells).toEqual(['H3', 'I3']);
    expect(getCellState('H3', game)?.status).toBe('OCCUPIED');
    expect(getCellState('I3', game)?.buildingId).toBe('frontier_saloon');

    const cols = getDynamicBuildingColliders(game);
    expect(cols).toHaveLength(1);
    expect(cols[0].shape).toBe('box');

    // Cannot remove preserved camp buildings, can remove newly placed building
    expect(removeTownBuilding(game, 'ark_workshop')).toBe(false);
    expect(removeTownBuilding(game, 'frontier_saloon')).toBe(true);
    expect(getDynamicBuildingColliders(game)).toHaveLength(0);
  });

  it('serializes and hydrates townState with backward compatibility for legacy saves', () => {
    const legacy = hydrateTownState(undefined);
    expect(Object.keys(legacy.placedBuildings)).toHaveLength(INITIAL_TOWN_BUILDINGS.length);

    const game = { townState: createInitialTownGridState() };
    game.townState.townStage = 2;
    placeTownBuilding(game, {
      id: 'guild_annex',
      name: 'Anexo da Guilda',
      anchorCell: 'C2',
      colSpan: 2,
      rowSpan: 1,
      facing: 'SOUTH',
      dimensions: { width: 3.2, height: 2.8, depth: 1.8 },
      allowReservedPlotId: 'lot_northwest_bluff',
    });

    const saved = serializeTownState(game);
    expect(saved.townStage).toBe(2);
    expect(saved.customBuildings).toHaveLength(1);

    const restored = hydrateTownState(saved);
    expect(restored.townStage).toBe(2);
    expect(restored.placedBuildings.guild_annex?.cells).toEqual(['C2', 'D2']);
    expect(restored.placedBuildings.ark_workshop?.preserved).toBe(true);
  });
});
