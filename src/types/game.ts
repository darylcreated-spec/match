export type GrainPreset =
  | 'stoneware'
  | 'washi'
  | 'walnut'
  | 'linen'
  | 'limestone'
  | 'teak'
  | 'slate'
  | 'vellum'
  | 'porcelain';

export interface AcousticProfile {
  clickFreq: number;
  clickQ: number;
  bodyFreq: number;
  bodyDecay: number;
  tuckFreq: number;
  brightness: number;
  chordRoot: number;
  material: 'ceramic' | 'wood' | 'brass' | 'stone' | 'glass' | 'porcelain';
}

export interface StagePalette {
  deskBg: string;
  deskVignette: string;
  trayOuter: string;
  trayBevelLight: string;
  trayBevelDark: string;
  trayInner: string;
  socketFill: string;
  socketStroke: string;
  tileEdge: string;
  tileEdgeShade: string;
  tileBack: string;
  tileBackRelief: string;
  tileBackBorder: string;
  tileFace: string;
  tileFaceBorder: string;
  inkPrimary: string;
  inkSecondary: string;
  inkAccent: string;
  inkMuted: string;
  matchGold: string;
  coordInk: string;
  hudBg: string;
  hudSurface: string;
  hudCard: string;
  hudBorder: string;
  hudInk: string;
  hudMuted: string;
  hudAccent: string;
  themeColor: string;
}

export interface MotifSpec {
  id: string;
  name: string;
  pigment: string;
  draw: (ctx: CanvasRenderingContext2D, palette: StagePalette) => void;
}

export type StageMechanic = 'standard' | 'wax-seal' | 'flash-glance' | 'flash-seal';

export interface StageTheme {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  cols: number;
  rows: number;
  pairCount: number;
  mechanic?: StageMechanic;
  flashDurationMs?: number;
  seasonal?: boolean;
  snowfall?: boolean;
  grainDesk: GrainPreset;
  grainTray: GrainPreset;
  grainBack: GrainPreset;
  grainFace: GrainPreset;
  palette: StagePalette;
  acoustics: AcousticProfile;
  drawBackRelief: (ctx: CanvasRenderingContext2D, palette: StagePalette) => void;
  motifs: MotifSpec[];
}

export type GameMode = 'atlas' | 'daily' | 'free';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type ColorTheme = 'suite' | 'parchment' | 'midnight' | 'sage' | 'christmas' | 'cobalt';

export type FailReason = 'time' | 'relook';

export type MasteryRank =
  | 'Photographic'
  | 'Razor Sharp'
  | 'Clean Sweep'
  | 'Board Cleared';

export interface RankEvaluation {
  rank: MasteryRank;
  stars: 1 | 2 | 3;
  minFlips: number;
}

export interface TileState {
  index: number;
  patternId: string;
  motifIndex: number;
  name: string;
  pigment: string;
  matched: boolean;
  inspected: boolean;
  sealed: boolean;
}

export interface FlipTraceEntry {
  hit: boolean;
  pigment: string;
  patternId: string;
}

export interface BoardState {
  mode: GameMode;
  difficulty: Difficulty;
  mechanic: StageMechanic;
  stageId: number;
  cols: number;
  rows: number;
  pairCount: number;
  seed: number;
  dateKey?: string;
  tiles: TileState[];
  activeIdx: number;
  flips: number;
  matchedPairs: number;
  streak: number;
  bestStreak: number;
  elapsedMs: number;
  timeLimitMs: number | null;
  started: boolean;
  completed: boolean;
  failedReason: FailReason | null;
  trace: FlipTraceEntry[];
  lastClosedName: string | null;
}

export type TapOutcome =
  | { kind: 'ignored' }
  | { kind: 'sealed'; index: number }
  | { kind: 'retap'; index: number; patternName: string }
  | { kind: 'open'; index: number; patternName: string; isFirstFlip: boolean }
  | {
      kind: 'match';
      firstIndex: number;
      secondIndex: number;
      patternId: string;
      patternName: string;
      pigment: string;
      streak: number;
      completed: boolean;
      unsealedIndices: number[];
    }
  | {
      kind: 'mismatch';
      closedIndex: number;
      closedName: string;
      openedIndex: number;
      openedName: string;
    }
  | {
      kind: 'relook-fail';
      index: number;
      patternName: string;
    };

export interface StageRecord {
  completed: boolean;
  bestFlips: number | null;
  bestTimeMs: number | null;
  bestStars: 0 | 1 | 2 | 3;
}

export interface DailyRecord {
  completedDates: string[];
  currentStreak: number;
  bestStreak: number;
  bestByDate: Record<string, { flips: number; timeMs: number; stars: 1 | 2 | 3 }>;
}

export interface AppSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  unlockAllStages: boolean;
  difficulty: Difficulty;
  colorTheme: ColorTheme;
}

export interface SerializedSession {
  mode: GameMode;
  difficulty: Difficulty;
  stageId: number;
  cols: number;
  rows: number;
  seed: number;
  dateKey?: string;
  matchedIndices: number[];
  inspectedIndices: number[];
  activeIdx: number;
  flips: number;
  streak: number;
  bestStreak: number;
  elapsedMs: number;
  started: boolean;
  trace: FlipTraceEntry[];
}

export interface PersistedData {
  version: number;
  unlockedStage: number;
  stages: Record<number, StageRecord>;
  daily: DailyRecord;
  settings: AppSettings;
  activeSession: SerializedSession | null;
  tutorialStep: number;
  playerName: string;
  imprintBest: number;
  echoBest: number;
  kilnCrossBest: number;
  glazeCascadeBest: number;
  lanternMazeBest: number;
}

export interface GridOption {
  cols: number;
  rows: number;
  label: string;
  pairs: number;
}

export const GRID_OPTIONS: GridOption[] = [
  { cols: 4, rows: 3, label: '4×3', pairs: 6 },
  { cols: 4, rows: 4, label: '4×4', pairs: 8 },
  { cols: 4, rows: 5, label: '4×5', pairs: 10 },
  { cols: 4, rows: 6, label: '4×6', pairs: 12 },
  { cols: 5, rows: 6, label: '5×6', pairs: 15 },
  { cols: 6, rows: 6, label: '6×6', pairs: 18 },
  { cols: 6, rows: 8, label: '6×8', pairs: 24 },
];
