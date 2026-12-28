import type { GameState } from '../types';
import type { BoatId, BoatPrefabDef } from './boatTypes';
import { WOOD_STARTER_BOAT_PREFAB } from './prefabs/woodFishingBoat';
import { TWIN_TURBINE_BOAT_PREFAB } from './prefabs/twinTurbineBoat';

const BOAT_PREFAB_MAP = new Map<BoatId, BoatPrefabDef>();

export function registerBoatPrefab(prefab: BoatPrefabDef): void {
  BOAT_PREFAB_MAP.set(prefab.id, prefab);
}

// Register built-in independent boat prefabs
registerBoatPrefab(WOOD_STARTER_BOAT_PREFAB);
registerBoatPrefab(TWIN_TURBINE_BOAT_PREFAB);

export function getBoatPrefab(id: BoatId | null | undefined): BoatPrefabDef {
  if (id && BOAT_PREFAB_MAP.has(id)) {
    return BOAT_PREFAB_MAP.get(id)!;
  }
  return WOOD_STARTER_BOAT_PREFAB;
}

export function hasBoatPrefab(id: string): boolean {
  return BOAT_PREFAB_MAP.has(id);
}

export function listBoatPrefabs(): BoatPrefabDef[] {
  return Array.from(BOAT_PREFAB_MAP.values());
}

export function listAvailableBoatPrefabs(game: GameState): BoatPrefabDef[] {
  return listBoatPrefabs().filter((p) => p.isUnlocked(game));
}
