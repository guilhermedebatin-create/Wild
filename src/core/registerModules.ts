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
};
