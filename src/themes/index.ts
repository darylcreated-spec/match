import type { StageTheme } from '../types/game';
import { stage01KilnCobalt } from './stage01_kilnCobalt';
import { stage02KyotoIndigo } from './stage02_kyotoIndigo';
import { stage03BrassObservatory } from './stage03_brassObservatory';
import { stage04DesertWeave } from './stage04_desertWeave';
import { stage05HerbariumPress } from './stage05_herbariumPress';
import { stage06MosaicCourtyard } from './stage06_mosaicCourtyard';
import { stage07HarborFlags } from './stage07_harborFlags';
import { stage08AlabasterInk } from './stage08_alabasterInk';
import { stage09StainedCloister } from './stage09_stainedCloister';
import { stage10RoyalPorcelain } from './stage10_royalPorcelain';
import { stage11CopperplatePress } from './stage11_copperplatePress';
import { stage12AmberIvory } from './stage12_amberIvory';
import { stage13LacquerBox } from './stage13_lacquerBox';
import { stage14NordicBirch } from './stage14_nordicBirch';
import { stage15ObsidianAstrolabe } from './stage15_obsidianAstrolabe';
import { stage16WinterHearth } from './stage16_winterSolstice';

export const STAGES: StageTheme[] = [
  stage01KilnCobalt,
  stage02KyotoIndigo,
  stage03BrassObservatory,
  stage04DesertWeave,
  stage05HerbariumPress,
  stage06MosaicCourtyard,
  stage07HarborFlags,
  stage08AlabasterInk,
  stage09StainedCloister,
  stage10RoyalPorcelain,
  stage11CopperplatePress,
  stage12AmberIvory,
  stage13LacquerBox,
  stage14NordicBirch,
  stage15ObsidianAstrolabe,
  stage16WinterHearth,
];

export const SEASONAL_STAGE_ID = 16;

export function getStageById(id: number): StageTheme {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
