import type { BoardState, Difficulty, StageTheme } from '../types/game';
import { formatTime } from './engine';

export interface ActiveChallenge {
  challenger: string;
  stageId: number;
  cols: number;
  rows: number;
  difficulty: Difficulty;
  seed: number;
  targetFlips: number;
  targetTimeMs: number;
  source: 'link' | 'leaderboard';
  dateKey?: string;
}

export interface ChallengeVerdict {
  outcome: 'win' | 'tie' | 'loss';
  headline: string;
  detail: string;
}

const DIFF_TO_CODE: Record<Difficulty, string> = {
  easy: 'e',
  medium: 'm',
  hard: 'h',
};

const CODE_TO_DIFF: Record<string, Difficulty> = {
  e: 'easy',
  m: 'medium',
  h: 'hard',
};

/**
 * Encodes a self-contained 1v1 challenge link (?c=...) that reproduces
 * the exact board layout, difficulty, and target score to beat.
 */
export function buildChallengeUrl(
  board: BoardState,
  challengerName: string,
  origin: string = typeof window !== 'undefined' ? window.location.origin : 'https://play-puzzle-hub.vercel.app',
): string {
  const cleanName = (challengerName.trim() || 'A friend').slice(0, 18);
  const diffCode = DIFF_TO_CODE[board.difficulty];
  const seed36 = (board.seed >>> 0).toString(36);
  const flips = Math.round(board.flips);
  const timeSec = Math.max(1, Math.round(board.elapsedMs / 1000));
  const payload = [
    board.stageId,
    board.cols,
    board.rows,
    diffCode,
    seed36,
    flips,
    timeSec,
    encodeURIComponent(cleanName),
  ].join('.');

  return `${origin.replace(/\/+$/, '')}/?c=${payload}`;
}

export function parseChallengeParam(raw: string | null): ActiveChallenge | null {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length < 8) return null;

  const stageId = Number(parts[0]);
  const cols = Number(parts[1]);
  const rows = Number(parts[2]);
  const difficulty = CODE_TO_DIFF[parts[3]];
  const seed = parseInt(parts[4], 36) >>> 0;
  const targetFlips = Number(parts[5]);
  const targetTimeSec = Number(parts[6]);
  let challenger = 'A friend';
  try {
    challenger = decodeURIComponent(parts.slice(7).join('.')).trim().slice(0, 18) || 'A friend';
  } catch {
    challenger = 'A friend';
  }

  if (
    !Number.isInteger(stageId) ||
    stageId < 1 ||
    stageId > 100 ||
    !Number.isInteger(cols) ||
    !Number.isInteger(rows) ||
    cols < 2 ||
    rows < 2 ||
    (cols * rows) % 2 !== 0 ||
    !difficulty ||
    !Number.isFinite(seed) ||
    seed === 0 ||
    !Number.isFinite(targetFlips) ||
    targetFlips < cols * rows ||
    !Number.isFinite(targetTimeSec) ||
    targetTimeSec < 1
  ) {
    return null;
  }

  return {
    challenger,
    stageId,
    cols,
    rows,
    difficulty,
    seed,
    targetFlips,
    targetTimeMs: targetTimeSec * 1000,
    source: 'link',
  };
}

export function evaluateChallengeVerdict(
  board: BoardState,
  challenge: ActiveChallenge,
): ChallengeVerdict {
  const myFlips = board.flips;
  const myTimeMs = Math.round(board.elapsedMs);
  const myTimeSec = Math.round(myTimeMs / 1000);
  const targetTimeSec = Math.round(challenge.targetTimeMs / 1000);

  if (myFlips < challenge.targetFlips) {
    const diff = challenge.targetFlips - myFlips;
    return {
      outcome: 'win',
      headline: `You beat ${challenge.challenger}`,
      detail: `${diff} fewer ${diff === 1 ? 'flip' : 'flips'} (${myFlips} vs ${challenge.targetFlips})`,
    };
  }

  if (myFlips === challenge.targetFlips) {
    if (myTimeSec < targetTimeSec) {
      return {
        outcome: 'win',
        headline: `You beat ${challenge.challenger} on time`,
        detail: `Tied at ${myFlips} flips · ${formatTime(myTimeMs)} vs ${formatTime(challenge.targetTimeMs)}`,
      };
    }
    if (myTimeSec === targetTimeSec) {
      return {
        outcome: 'tie',
        headline: `Dead heat with ${challenge.challenger}`,
        detail: `Exact tie at ${myFlips} flips in ${formatTime(myTimeMs)}`,
      };
    }
    return {
      outcome: 'loss',
      headline: `${challenge.challenger} wins on time`,
      detail: `Tied at ${myFlips} flips · ${formatTime(myTimeMs)} vs ${formatTime(challenge.targetTimeMs)}`,
    };
  }

  const diff = myFlips - challenge.targetFlips;
  return {
    outcome: 'loss',
    headline: `${challenge.challenger} holds the mark`,
    detail: `${diff} more ${diff === 1 ? 'flip' : 'flips'} (${myFlips} vs ${challenge.targetFlips})`,
  };
}

export function formatChallengeSummary(
  challenge: ActiveChallenge,
  theme: StageTheme,
): string {
  const diffLabel = challenge.difficulty[0].toUpperCase() + challenge.difficulty.slice(1);
  return `Stage ${theme.id} · ${theme.name} (${challenge.cols}×${challenge.rows}) · ${diffLabel}`;
}
