export type BiomeId =
  | 'canyon'
  | 'sanctuary'
  | 'celestial_grotto'
  | 'octopus_arena'
  | 'shipyard'
  | 'house'
  | (string & {});

export type GfxMode = 'HD_RETRO' | 'PS1_CLASSIC' | 'CLEAN_HD';
export type TimePhase = 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT';
export type WeatherType = 'CLEAR' | 'WIND' | 'RAIN' | 'ETHER_RAIN';

export type GamePlayState =
  | 'IDLE'
  | 'CASTING'
  | 'LURE'
  | 'BITE'
  | 'FIGHT'
  | 'SHOWCASE'
  | (string & {});

export type SkinCategory =
  | 'hat'
  | 'shirt'
  | 'pants'
  | 'shoes'
  | 'rod'
  | 'lure'
  | 'boat';

export interface Species {
  id: string;
  name: string;
  rarity: string;
  biome?: string;
  minCm: number;
  maxCm: number;
  goalMinCm: number;
  goalMaxCm: number;
  tokenReward: number;
  baseKg: number;
  val: number;
  color?: string;
  accentColor?: string;
  [key: string]: unknown;
}

export interface RodDef {
  id: string;
  name: string;
  tier: number;
  price: number;
  power: number;
  artifactSlots: number;
  [key: string]: unknown;
}

export interface LureDef {
  id: string;
  name: string;
  price: number;
  depth?: string;
  [key: string]: unknown;
}

export interface ArtifactDef {
  id: string;
  name: string;
  kind: 'active' | 'passive';
  desc: string;
  [key: string]: unknown;
}

export interface RewardSkinDef {
  id: string;
  slot: SkinCategory;
  name: string;
  cost: number;
  palette?: Record<string, string>;
  tint?: number[];
  lineTint?: number[];
  hullTint?: number[];
  trimTint?: number[];
  desc?: string;
}

export interface HouseCollectibleDef {
  id: string;
  name: string;
  cost: number;
  color: string;
  desc?: string;
}

export interface BestiaryEntry {
  count?: number;
  caught?: number;
  minCm: number;
  maxCm: number;
  maxKg: number;
  trophy?: boolean;
  goalMinHit: boolean;
  goalMaxHit: boolean;
  [key: string]: unknown;
}

export type EquippedSkins = Record<SkinCategory, string | null>;

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  facing: number;
  dirX: number;
  dirZ: number;
  viewDir: string;
  activePose: string;
  walkPhase: number;
  moving: boolean;
  vx: number;
  vz: number;
  speed: number;
  [key: string]: unknown;
}

export interface BoatState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  yaw: number;
  [key: string]: unknown;
}

export interface GameState {
  biome: BiomeId;
  canyonBoatMode: boolean;
  selectedBoatId?: string | null;
  timePhase: TimePhase;
  lightSnap: boolean;
  gfxMode: GfxMode;
  ps1Filter: boolean;
  showSonar: boolean;
  coins: number;
  xp: number;
  rankLv: number;
  trophyTokens: number;
  unlockedSkins: string[];
  equippedSkins: EquippedSkins;
  houseCollectibles: string[];
  ownedArtifacts: string[];
  rodArtifacts: Record<string, string[]>;
  equippedRod: RodDef;
  equippedLure: LureDef;
  rods: RodDef[];
  lures: LureDef[];
  rodEquipped: boolean;
  inHouse?: boolean;
  state: GamePlayState;
  titleScreen: boolean;
  player: PlayerState;
  boat: BoatState;
  weather: { type: WeatherType; timer: number; dropTimer: number };
  upgrades: Record<string, number>;
  bestiary: Record<string, BestiaryEntry>;
  bucket: unknown[];
  townState?: unknown;
  debugTownGrid?: boolean;
  [key: string]: unknown;
}
