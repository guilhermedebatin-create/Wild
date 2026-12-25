import { wrapAngleRad, lerpAngle, resolveHeroViewDir } from './mathUtils';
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
};

window.WildApp.WorldSystems = {
  spawnWildlife,
  spawnFlyingGolem,
  updateWildlife,
  updateBirdThief,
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
