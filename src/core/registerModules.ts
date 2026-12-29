import { wrapAngleRad, lerpAngle, resolveHeroViewDir } from './mathUtils';
import { chooseFishSwimTarget, fishTargetTurn } from '../world/fishSwim';
import { sampleGerstnerWave } from '../physics/gerstnerWaves';
import { getCameraPose, getCamRay, raySphere, raycastWater } from './camera';
import { openBestiaryModal, formatBestiarySeqHtml } from '../ui/bestiaryModal';
import {
  getTimePhase,
  getTimePhaseInfo,
  getTimePhaseBadge,
  getPhaseFaunaHint,
  syncTimeBadge,
  setTimePhase,
  advanceTimePhase,
  setWeather,
  updateWeatherSystem,
} from './timeWeather';
import {
  spawnWildlife,
  spawnFlyingGolem,
  updateWildlife,
  updateBirdThief,
} from '../world/wildlife';
import {
  createLakeEcosystemState,
  updateLakeEcosystem,
} from '../world/lakeEcosystem';
import {
  isOctopusArena,
  buildBossTentacles,
  updateBossHUD,
  enterOctopusArena,
  exitOctopusArena,
  getBossTargetTentacle,
  tryHookBossTentacle,
  updateOctopusBoss,
} from '../world/bossOctopus';
import {
  spawnWaterSign,
  calcWaterPan,
  pushWaterImpulse,
  stepWaterImpulses,
  getAmbientFloaters,
  updateTrailPebbles,
  updateAmbientFloaters,
  updateWaterStructures,
  updateWaterSigns,
} from '../world/waterFieldFx';
import {
  updateLegendarySystem,
  updateHotspotSystem,
} from '../world/hotspotLegendary';
import {
  drawMesh,
  drawFish3D,
  drawRodLine,
} from '../render/webglHelpers';
import { stepAndDrawCloth } from '../render/clothRenderer';
import { syncInstancedUniforms, drawInstancedBatch } from '../render/instancedRenderer';
import {
  parseGlbGeometry,
  uploadParsedGeometry,
  loadGlbMesh,
  loadGlbCatalog,
} from '../render/glbLoader';
import { drawRaymarchedClouds, resolveCloudParams } from '../render/cloudRenderer';
import { emitGpuParticleBurst, drawGpuParticles } from '../render/gpuParticles';
import {
  ensurePostPipeline,
  drawShadowCaster,
  isWorldPointInFront,
  projectWorldToScreen,
  runBloomAndGodRaysPass,
} from '../render/postPipeline';
import { solveFabrikChain } from '../physics/ikFabrik';
import { drawFractalLightning } from '../render/fractalLightning';
import { spawnVoronoiFracture, stepAndDrawVoronoiShards } from '../physics/voronoiFracture';
import {
  flashVignette,
  triggerImpactFlash,
  hideBanner,
  showBanner,
  triggerAreaTitleCard,
  openGrottoTerminalModal,
  openSanctuaryTipBoardModal,
} from '../ui/overlays';
import {
  isModalOpen,
  drawRobotPortrait,
  showSimpleModal,
  closeModal,
} from '../ui/modalShell';
import {
  updateAimZoneHUD,
  updateBattleArtifactHUD,
  updateHUD,
} from '../ui/hudController';
import {
  setOctopusBossMusic,
  playInkLaunch,
  playInkHit,
  playBossTired,
  playTentacleCut,
  playBossVictory,
} from '../audio/bossAudio';
import {
  FISH_SOUND_CFG,
  playFishSignature,
  playFishThrash,
} from '../audio/fishSignatures';
import { mapHeroColor } from '../render/textures/heroSkins';
import { BIOME_REGISTRY, getBiomeDef, isBoatNavigationBiome } from '../data/biomeRegistry';
import { resolveInteractPrompt } from '../data/interactRegistry';
import { gameEvents } from '../data/eventBus';
import {
  LURE_PHYSICS_PROFILES,
  sampleWhirlpoolField,
  computeLineCatenary,
} from '../physics/waterSim';
import {
  getRarityIndex,
  getFishSizeFactor,
  computeBattleRounds,
  getReactionWindow,
  getDirChangeInterval,
  getRoundTargetDist,
} from '../fishing/battleMath';

window.WildApp = window.WildApp || {};

window.WildApp.Core = {
  wrapAngleRad,
  lerpAngle,
  resolveHeroViewDir,
  getTimePhase,
  getTimePhaseInfo,
  getTimePhaseBadge,
  getPhaseFaunaHint,
  syncTimeBadge,
  setTimePhase,
  advanceTimePhase,
  setWeather,
  updateWeatherSystem,
  getCameraPose,
  getCamRay,
  raySphere,
  raycastWater,
};

window.WildApp.WorldSystems = {
  chooseFishSwimTarget,
  fishTargetTurn,
  spawnWildlife,
  spawnFlyingGolem,
  updateWildlife,
  updateBirdThief,
  createLakeEcosystemState,
  updateLakeEcosystem,
  isOctopusArena,
  buildBossTentacles,
  updateBossHUD,
  enterOctopusArena,
  exitOctopusArena,
  getBossTargetTentacle,
  tryHookBossTentacle,
  updateOctopusBoss,
  spawnWaterSign,
  calcWaterPan,
  pushWaterImpulse,
  stepWaterImpulses,
  getAmbientFloaters,
  updateTrailPebbles,
  updateAmbientFloaters,
  updateWaterStructures,
  updateWaterSigns,
  updateLegendarySystem,
  updateHotspotSystem,
};

window.WildApp.Render = {
  drawMesh,
  drawFish3D,
  drawRodLine,
  stepAndDrawCloth,
  syncInstancedUniforms,
  drawInstancedBatch,
  parseGlbGeometry,
  uploadParsedGeometry,
  loadGlbMesh,
  loadGlbCatalog,
  drawRaymarchedClouds,
  resolveCloudParams,
  emitGpuParticleBurst,
  drawGpuParticles,
  ensurePostPipeline,
  drawShadowCaster,
  isWorldPointInFront,
  projectWorldToScreen,
  runBloomAndGodRaysPass,
  drawFractalLightning,
  spawnVoronoiFracture,
  stepAndDrawVoronoiShards,
};

window.WildApp.UI = {
  flashVignette,
  triggerImpactFlash,
  hideBanner,
  showBanner,
  triggerAreaTitleCard,
  openGrottoTerminalModal,
  openSanctuaryTipBoardModal,
  isModalOpen,
  drawRobotPortrait,
  showSimpleModal,
  closeModal,
  updateAimZoneHUD,
  updateBattleArtifactHUD,
  updateHUD,
  openBestiaryModal,
  formatBestiarySeqHtml,
};

window.WildApp.AudioMods = {
  setOctopusBossMusic,
  playInkLaunch,
  playInkHit,
  playBossTired,
  playTentacleCut,
  playBossVictory,
  FISH_SOUND_CFG,
  playFishSignature,
  playFishThrash,
};

window.WildApp.TextureMods = {
  mapHeroColor,
};

window.WildApp.Registries = {
  BIOME_REGISTRY,
  getBiomeDef,
  isBoatNavigationBiome,
  resolveInteractPrompt,
  gameEvents,
};

window.WildApp.PhysicsMods = {
  LURE_PHYSICS_PROFILES,
  sampleWhirlpoolField,
  computeLineCatenary,
  sampleGerstnerWave,
  solveFabrikChain,
};

window.WildApp.FishingMods = {
  getRarityIndex,
  getFishSizeFactor,
  computeBattleRounds,
  getReactionWindow,
  getDirChangeInterval,
  getRoundTargetDist,
};

import {
  BoatManager,
  boatManager,
  createBoatInstance,
  destroyBoatInstance,
  registerBoatPrefab,
  getBoatPrefab,
  hasBoatPrefab,
  listBoatPrefabs,
  listAvailableBoatPrefabs,
  createTwinTurbineThrusterComponent,
  WOOD_STARTER_BOAT_PREFAB,
  TWIN_TURBINE_BOAT_PREFAB,
} from '../boats';

import * as TownGrid from '../world/townGrid';
import { drawTownGridDebugOverlay } from '../world/townGridDebug';
import * as TownCatalog from '../world/townCatalog';

window.WildApp.TownGrid = {
  ...TownGrid,
  drawTownGridDebugOverlay,
};

window.WildApp.TownCatalog = TownCatalog;

window.WildApp.Boats = {
  BoatManager,
  boatManager,
  createBoatInstance,
  destroyBoatInstance,
  registerBoatPrefab,
  getBoatPrefab,
  hasBoatPrefab,
  listBoatPrefabs,
  listAvailableBoatPrefabs,
  createTwinTurbineThrusterComponent,
  WOOD_STARTER_BOAT_PREFAB,
  TWIN_TURBINE_BOAT_PREFAB,
};

