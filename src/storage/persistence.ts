import type {
  AppSettings,
  PersistedData,
  RankEvaluation,
  SerializedSession,
  StageRecord,
} from '../types/game';

const STORAGE_KEY = 'recall.save.v1';
const SCHEMA_VERSION = 1;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createDefaultData(): PersistedData {
  return {
    version: SCHEMA_VERSION,
    unlockedStage: 1,
    stages: {},
    daily: {
      completedDates: [],
      currentStreak: 0,
      bestStreak: 0,
      bestByDate: {},
    },
    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
      reducedMotion: prefersReducedMotion(),
      unlockAllStages: false,
      difficulty: 'easy',
      colorTheme: 'parchment',
    },
    activeSession: null,
    tutorialStep: 0,
    playerName: '',
    imprintBest: 0,
    echoBest: 0,
    kilnCrossBest: 0,
    glazeCascadeBest: 0,
    lanternMazeBest: 0,
  };
}

export function loadPersistedData(): PersistedData {
  const defaults = createDefaultData();
  try {
    if (typeof localStorage === 'undefined') {
      return defaults;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedData> & {
      christmasDefaultV1?: boolean;
      modernThemeV2?: boolean;
    };
    if (!parsed || typeof parsed !== 'object') {
      return defaults;
    }
    const savedTheme = parsed.settings?.colorTheme;
    const validTheme =
      savedTheme === 'parchment' ||
      savedTheme === 'midnight' ||
      savedTheme === 'sage' ||
      savedTheme === 'christmas' ||
      savedTheme === 'cobalt' ||
      savedTheme === 'suite'
        ? savedTheme
        : 'parchment';
    const resolvedTheme = !parsed.modernThemeV2 ? 'parchment' : validTheme;
    return {
      version: SCHEMA_VERSION,
      unlockedStage:
        typeof parsed.unlockedStage === 'number' && parsed.unlockedStage >= 1
          ? Math.min(100, Math.floor(parsed.unlockedStage))
          : 1,
      stages: parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
      daily: {
        completedDates: Array.isArray(parsed.daily?.completedDates)
          ? parsed.daily.completedDates
          : [],
        currentStreak:
          typeof parsed.daily?.currentStreak === 'number' ? parsed.daily.currentStreak : 0,
        bestStreak:
          typeof parsed.daily?.bestStreak === 'number' ? parsed.daily.bestStreak : 0,
        bestByDate:
          parsed.daily?.bestByDate && typeof parsed.daily.bestByDate === 'object'
            ? parsed.daily.bestByDate
            : {},
      },
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? defaults.settings.soundEnabled,
        hapticsEnabled: parsed.settings?.hapticsEnabled ?? defaults.settings.hapticsEnabled,
        reducedMotion: parsed.settings?.reducedMotion ?? defaults.settings.reducedMotion,
        unlockAllStages: parsed.settings?.unlockAllStages ?? false,
        difficulty:
          parsed.settings?.difficulty === 'medium' || parsed.settings?.difficulty === 'hard'
            ? parsed.settings.difficulty
            : 'easy',
        colorTheme: resolvedTheme,
      },
      activeSession:
        parsed.activeSession && typeof parsed.activeSession === 'object'
          ? parsed.activeSession
          : null,
      tutorialStep: typeof parsed.tutorialStep === 'number' ? parsed.tutorialStep : 0,
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName.slice(0, 18) : '',
      imprintBest: typeof parsed.imprintBest === 'number' ? Math.max(0, parsed.imprintBest) : 0,
      echoBest: typeof parsed.echoBest === 'number' ? Math.max(0, parsed.echoBest) : 0,
      kilnCrossBest:
        typeof parsed.kilnCrossBest === 'number' ? Math.max(0, parsed.kilnCrossBest) : 0,
      glazeCascadeBest:
        typeof parsed.glazeCascadeBest === 'number' ? Math.max(0, parsed.glazeCascadeBest) : 0,
      lanternMazeBest:
        typeof parsed.lanternMazeBest === 'number' ? Math.max(0, parsed.lanternMazeBest) : 0,
    };
  } catch {
    return defaults;
  }
}

export function savePersistedData(data: PersistedData): void {
  try {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...data, christmasDefaultV1: true, modernThemeV2: true }),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function getStageRecord(data: PersistedData, stageId: number): StageRecord {
  return (
    data.stages[stageId] ?? {
      completed: false,
      bestFlips: null,
      bestTimeMs: null,
      bestStars: 0,
    }
  );
}

export function isStageUnlocked(
  data: PersistedData,
  stageId: number,
  seasonal = false,
): boolean {
  if (seasonal || data.settings.unlockAllStages) {
    return true;
  }
  return stageId <= data.unlockedStage;
}

export function recordAtlasCompletion(
  data: PersistedData,
  stageId: number,
  flips: number,
  timeMs: number,
  evalResult: RankEvaluation,
): boolean {
  const prev = getStageRecord(data, stageId);
  const isNewBestFlips = prev.bestFlips === null || flips < prev.bestFlips;
  const next: StageRecord = {
    completed: true,
    bestFlips: prev.bestFlips === null ? flips : Math.min(prev.bestFlips, flips),
    bestTimeMs: prev.bestTimeMs === null ? timeMs : Math.min(prev.bestTimeMs, timeMs),
    bestStars: Math.max(prev.bestStars, evalResult.stars) as 0 | 1 | 2 | 3,
  };
  data.stages[stageId] = next;
  if (stageId >= data.unlockedStage) {
    data.unlockedStage = stageId + 1;
  }
  data.activeSession = null;
  savePersistedData(data);
  return isNewBestFlips;
}

function daysBetween(dateA: string, dateB: string): number {
  const [ya, ma, da] = dateA.split('-').map(Number);
  const [yb, mb, db] = dateB.split('-').map(Number);
  const utcA = Date.UTC(ya, ma - 1, da);
  const utcB = Date.UTC(yb, mb - 1, db);
  return Math.round((utcB - utcA) / 86400000);
}

export function computeDailyStreak(dates: string[]): { current: number; best: number } {
  if (dates.length === 0) {
    return { current: 0, best: 0 };
  }
  const sorted = Array.from(new Set(dates)).sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (daysBetween(sorted[i - 1], sorted[i]) === 1) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }
  return { current: run, best };
}

export function recordDailyCompletion(
  data: PersistedData,
  dateKey: string,
  flips: number,
  timeMs: number,
  evalResult: RankEvaluation,
): void {
  if (!data.daily.completedDates.includes(dateKey)) {
    data.daily.completedDates.push(dateKey);
  }
  const prev = data.daily.bestByDate[dateKey];
  if (!prev || flips < prev.flips || (flips === prev.flips && timeMs < prev.timeMs)) {
    data.daily.bestByDate[dateKey] = {
      flips,
      timeMs,
      stars: evalResult.stars,
    };
  }
  const streaks = computeDailyStreak(data.daily.completedDates);
  data.daily.currentStreak = streaks.current;
  data.daily.bestStreak = Math.max(data.daily.bestStreak, streaks.best);
  data.activeSession = null;
  savePersistedData(data);
}

export function saveActiveSession(
  data: PersistedData,
  session: SerializedSession | null,
): void {
  data.activeSession = session;
  savePersistedData(data);
}

export function updateSettings(
  data: PersistedData,
  patch: Partial<AppSettings>,
): AppSettings {
  data.settings = { ...data.settings, ...patch };
  savePersistedData(data);
  return data.settings;
}
