import type { GameState, LureDef, RodDef, Species } from './game';

export interface WildDebugApi {
  game: GameState;
  SPECIES: Species[];
  RODS: RodDef[];
  LURES: LureDef[];
  BIOMES?: Record<string, unknown>;
  startGameFromTitle?: () => void;
  travelToBiome?: (biome: string) => void;
  setTimePhase?: (phase: string) => void;
  setWeather?: (weather: string) => void;
  applyGfxMode?: (mode: string) => void;
  spawnFishes?: () => void;
  updateHUD?: () => void;
  recordBestiary?: (sp: Species, cm: number, kg: number) => unknown;
  openHouseWardrobeModal?: () => void;
  openRobotShop?: (tab?: string) => void;
  openStatusModal?: () => void;
  setPlayerPos?: (x: number, z: number) => { x: number; z: number };
  setBoatPos?: (x: number, z: number) => { x: number; z: number };
  selectBoat?: (boatId: string, forceUnlock?: boolean) => boolean;
  getActiveBoatId?: () => string;
  getActiveBoatConfig?: () => Record<string, unknown>;
  listBoats?: () => Array<{ id: string; name: string; shortName: string; icon: string; unlocked: boolean }>;
  setTurbinePowerOverride?: (override: boolean | null) => boolean;
  resetGolemEvent?: () => unknown;
  showBanner?: (msg: string, dur?: number) => void;
  [key: string]: unknown;
}

export interface WildAppNamespace {
  Audio?: {
    playUiBlip?: (freq?: number) => void;
    playFishSignature?: (sp: Species) => void;
    getVolumes?: () => { enabled: boolean };
    [key: string]: unknown;
  };
  Boats?: Record<string, unknown>;
  Textures?: Record<string, unknown>;
  Fish3D?: Record<string, unknown>;
  World?: Record<string, unknown>;
  Data?: Record<string, unknown>;
  Physics?: Record<string, unknown>;
  Systems?: Record<string, unknown>;
  Fishing?: Record<string, unknown>;
  Gfx?: Record<string, unknown>;
  game?: GameState;
  Debug?: WildDebugApi;
  [key: string]: unknown;
}

declare global {
  interface Window {
    WildApp: WildAppNamespace;
  }
}

declare module '*/prototype/*.js' {}

export {};
