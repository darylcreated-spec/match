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
];

export function getStageById(id: number): StageTheme {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
