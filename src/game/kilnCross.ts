import { mulberry32, hashString } from './rng';

export interface KilnCrossPuzzle {
  id: number;
  title: string;
  seasonal?: boolean;
  across: [string, string, string]; // rows 0, 2, 4
  down: [string, string, string];   // cols 0, 2, 4
}

export type TileFeedback = 'correct' | 'word' | 'elsewhere';

export interface KilnCrossState {
  puzzle: KilnCrossPuzzle;
  mode: 'daily' | 'endless';
  recallFlip: boolean;
  dateKey?: string;
  /** 25-cell 5x5 grid; null for the 4 recessed cutouts (6, 8, 16, 18) */
  solution: (string | null)[];
  current: (string | null)[];
  /** Indices currently face-down in Recall Flip mode */
  hiddenIndices: Set<number>;
  /** Indices currently revealed via temporary flash/peek */
  peeking: boolean;
  selectedIdx: number;
  swapsUsed: number;
  maxSwaps: number;
  peeksUsed: number;
  recallBonusCount: number;
  completed: boolean;
  failed: boolean;
}

export const CUTOUT_INDICES = new Set([6, 8, 16, 18]);
export const GOLD_INTERSECTIONS = new Set([2, 10, 12, 14, 22]);
export const MAX_SWAPS = 15;

export const LETTER_POINTS: Record<string, number> = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1,
  J: 8, K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1,
  S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export const WORD_LINES: readonly number[][] = [
  [0, 1, 2, 3, 4],     // across 0
  [10, 11, 12, 13, 14], // across 2
  [20, 21, 22, 23, 24], // across 4
  [0, 5, 10, 15, 20],  // down 0
  [2, 7, 12, 17, 22],  // down 2
  [4, 9, 14, 19, 24],  // down 4
];

export const KILN_CROSS_PUZZLES: readonly KilnCrossPuzzle[] = [
  {
    id: 1,
    title: 'Winter Frost',
    seasonal: true,
    across: ['FROST', 'LINEN', 'EARTH'],
    down: ['FALSE', 'OWNER', 'TENTH'],
  },
  {
    id: 2,
    title: 'Holiday Carol',
    seasonal: true,
    across: ['CAROL', 'ANGEL', 'TREES'],
    down: ['CRAFT', 'ROGUE', 'LULLS'],
  },
  {
    id: 3,
    title: 'Winter Bells',
    seasonal: true,
    across: ['BIRDS', 'LLAMA', 'SATIN'],
    down: ['BELLS', 'ROAST', 'SPAWN'],
  },
  {
    id: 4,
    title: 'Studio Glaze',
    across: ['GLAZE', 'EPOCH', 'TONER'],
    down: ['GREAT', 'ACORN', 'ETHER'],
  },
  {
    id: 5,
    title: 'Morning Steam',
    across: ['SPOTS', 'EXTRA', 'MERGE'],
    down: ['STEAM', 'OTTER', 'SHARE'],
  },
  {
    id: 6,
    title: 'Cedar & Image',
    across: ['CLIMB', 'DRAFT', 'REELS'],
    down: ['CEDAR', 'IMAGE', 'BITES'],
  },
  {
    id: 7,
    title: 'Botanical Atlas',
    across: ['PLANT', 'INLET', 'EASEL'],
    down: ['PRIDE', 'ATLAS', 'TOTAL'],
  },
  {
    id: 8,
    title: 'Stone Courtyard',
    across: ['STONE', 'ARENA', 'LASTS'],
    down: ['SHALL', 'OPENS', 'EXAMS'],
  },
  {
    id: 9,
    title: 'Bakery & Bloom',
    across: ['BREAD', 'OASIS', 'MILES'],
    down: ['BLOOM', 'EASEL', 'DISCS'],
  },
  {
    id: 10,
    title: 'Amber Orbit',
    across: ['CROWN', 'AMBER', 'TOTES'],
    down: ['CHART', 'ORBIT', 'NORMS'],
  },
  {
    id: 11,
    title: 'Lantern Light',
    across: ['LIGHT', 'ALERT', 'SANDS'],
    down: ['LOADS', 'GLEAN', 'TOTES'],
  },
  {
    id: 12,
    title: 'Coastal Pearl',
    across: ['PEARL', 'OCEAN', 'SHARE'],
    down: ['PROPS', 'ARENA', 'LUNGE'],
  },
  {
    id: 13,
    title: 'Maple Prose',
    across: ['MAPLE', 'ALOFT', 'SHEEN'],
    down: ['MEALS', 'PROSE', 'EATEN'],
  },
  {
    id: 14,
    title: 'Ceramic Chime',
    across: ['CHIME', 'IDEAS', 'DATES'],
    down: ['CHILD', 'INERT', 'EASES'],
  },
  {
    id: 15,
    title: 'Brass & Stars',
    across: ['BRASS', 'OPERA', 'NOTES'],
    down: ['BROWN', 'ALERT', 'STARS'],
  },
  {
    id: 16,
    title: 'Evening Shine',
    across: ['SHINE', 'EVOKE', 'TASTY'],
    down: ['SWEET', 'IRONS', 'EVERY'],
  },
];

export function buildSolutionGrid(puzzle: KilnCrossPuzzle): (string | null)[] {
  const grid: (string | null)[] = new Array(25).fill(null);
  const acrossRows = [0, 2, 4];
  const downCols = [0, 2, 4];

  for (let w = 0; w < 3; w++) {
    const r = acrossRows[w];
    for (let c = 0; c < 5; c++) {
      grid[r * 5 + c] = puzzle.across[w][c];
    }
  }
  for (let w = 0; w < 3; w++) {
    const c = downCols[w];
    for (let r = 0; r < 5; r++) {
      grid[r * 5 + c] = puzzle.down[w][r];
    }
  }
  return grid;
}

/**
 * Generates a deterministic scramble solvable in at most 10 swaps:
 * Keep 5 anchor tiles locked (center + 4 corners/anchors) and apply
 * disjoint derangement cycles across the remaining movable tiles so
 * the optimal swap count is cleanly 9-10 swaps.
 */
function createSolvableScramble(
  solution: (string | null)[],
  seed: number,
): (string | null)[] {
  const rng = mulberry32(seed);
  const current = [...solution];

  // Lock 5 anchor positions (center + 4 corners) so players immediately have footholds
  const locked = new Set<number>([0, 4, 12, 20, 24]);
  const movable: number[] = [];
  for (let i = 0; i < 25; i++) {
    if (solution[i] !== null && !locked.has(i)) {
      movable.push(i);
    }
  }

  // Shuffle movable indices deterministically
  for (let i = movable.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [movable[i], movable[j]] = [movable[j], movable[i]];
  }

  // Build 4 small cycles totaling 14 tiles -> exactly 10 swaps optimal (sum of (len - 1) = 3+3+2+2 = 10)
  // Leave 2 movable tiles in place so ~7 green anchors start solved
  const cycleSizes = [4, 4, 3, 3];
  let cursor = 0;
  for (const size of cycleSizes) {
    const slice = movable.slice(cursor, cursor + size);
    cursor += size;
    if (slice.length < 2) continue;
    const saved = current[slice[0]];
    for (let k = 0; k < slice.length - 1; k++) {
      current[slice[k]] = current[slice[k + 1]];
    }
    current[slice[slice.length - 1]] = saved;
  }

  return current;
}

export function getDailyKilnCrossPuzzle(dateKey: string): {
  puzzle: KilnCrossPuzzle;
  seed: number;
} {
  const seed = hashString(`recall-kiln-cross-${dateKey}`);
  const idx = seed % KILN_CROSS_PUZZLES.length;
  return { puzzle: KILN_CROSS_PUZZLES[idx], seed };
}

export function createKilnCrossGame(opts: {
  mode: 'daily' | 'endless';
  recallFlip: boolean;
  puzzleIndex?: number;
  dateKey?: string;
  seed?: number;
}): KilnCrossState {
  let puzzle: KilnCrossPuzzle;
  let seed: number;

  if (opts.mode === 'daily' && opts.dateKey) {
    const daily = getDailyKilnCrossPuzzle(opts.dateKey);
    puzzle = daily.puzzle;
    seed = daily.seed;
  } else {
    const idx = ((opts.puzzleIndex ?? 0) % KILN_CROSS_PUZZLES.length + KILN_CROSS_PUZZLES.length) % KILN_CROSS_PUZZLES.length;
    puzzle = KILN_CROSS_PUZZLES[idx];
    seed = opts.seed ?? hashString(`recall-kiln-endless-${puzzle.id}-${Date.now()}`);
  }

  const solution = buildSolutionGrid(puzzle);
  const current = createSolvableScramble(solution, seed);

  // Choose 4 non-green tiles to flip face-down in Recall Flip mode
  const hiddenIndices = new Set<number>();
  if (opts.recallFlip) {
    const rng = mulberry32(seed ^ 0x51a7b3);
    const wrongIndices: number[] = [];
    for (let i = 0; i < 25; i++) {
      if (solution[i] !== null && current[i] !== solution[i]) {
        wrongIndices.push(i);
      }
    }
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    for (let k = 0; k < Math.min(4, wrongIndices.length); k++) {
      hiddenIndices.add(wrongIndices[k]);
    }
  }

  return {
    puzzle,
    mode: opts.mode,
    recallFlip: opts.recallFlip,
    dateKey: opts.dateKey,
    solution,
    current,
    hiddenIndices,
    peeking: opts.recallFlip, // starts with brief opening glance
    selectedIdx: -1,
    swapsUsed: 0,
    maxSwaps: MAX_SWAPS,
    peeksUsed: 0,
    recallBonusCount: 0,
    completed: false,
    failed: false,
  };
}

/**
 * Computes exact Waffle-style tile color feedback for every cell:
 * - 'correct'   (emerald glaze): exact slot match
 * - 'word'      (antique gold):  letter belongs in an across or down word through this cell
 * - 'elsewhere' (warm stone):    letter belongs in another word on the board
 */
export function evaluateBoardFeedback(state: KilnCrossState): (TileFeedback | null)[] {
  const result: (TileFeedback | null)[] = new Array(25).fill(null);

  for (let i = 0; i < 25; i++) {
    if (state.solution[i] === null) continue;
    result[i] = state.current[i] === state.solution[i] ? 'correct' : 'elsewhere';
  }

  for (const line of WORD_LINES) {
    const remaining: Record<string, number> = {};
    for (const idx of line) {
      const sol = state.solution[idx]!;
      const cur = state.current[idx]!;
      if (cur !== sol) {
        remaining[sol] = (remaining[sol] ?? 0) + 1;
      }
    }
    for (const idx of line) {
      if (result[idx] === 'correct') continue;
      const cur = state.current[idx]!;
      if ((remaining[cur] ?? 0) > 0) {
        result[idx] = 'word';
        remaining[cur] -= 1;
      }
    }
  }

  return result;
}

export function isBoardSolved(state: KilnCrossState): boolean {
  for (let i = 0; i < 25; i++) {
    if (state.solution[i] !== null && state.current[i] !== state.solution[i]) {
      return false;
    }
  }
  return true;
}

export function computeKilnCrossScore(state: KilnCrossState): number {
  let pts = 0;
  for (let i = 0; i < 25; i++) {
    const ch = state.current[i];
    if (ch && ch === state.solution[i]) {
      const base = LETTER_POINTS[ch] ?? 1;
      pts += GOLD_INTERSECTIONS.has(i) ? base * 4 : base * 2;
    }
  }
  if (state.completed) {
    const swapsLeft = Math.max(0, state.maxSwaps - state.swapsUsed);
    pts += 80 + swapsLeft * 20;
  }
  pts += state.recallBonusCount * 25;
  pts -= state.peeksUsed * 10;
  return Math.max(1, Math.min(500, Math.round(pts)));
}

export function computeKilnCrossStars(state: KilnCrossState): number {
  if (!state.completed) return 0;
  const left = Math.max(0, state.maxSwaps - state.swapsUsed);
  return Math.max(1, Math.min(5, left));
}

export function swapKilnTiles(
  state: KilnCrossState,
  idxA: number,
  idxB: number,
): {
  swapped: boolean;
  newlyLocked: number[];
  solved: boolean;
  failed: boolean;
} {
  if (state.completed || state.failed || idxA === idxB) {
    return { swapped: false, newlyLocked: [], solved: false, failed: false };
  }
  if (
    state.solution[idxA] === null ||
    state.solution[idxB] === null ||
    state.current[idxA] === state.solution[idxA] ||
    state.current[idxB] === state.solution[idxB]
  ) {
    return { swapped: false, newlyLocked: [], solved: false, failed: false };
  }

  const wasHiddenA = state.hiddenIndices.has(idxA);
  const wasHiddenB = state.hiddenIndices.has(idxB);

  // Swap letters
  const tmp = state.current[idxA];
  state.current[idxA] = state.current[idxB];
  state.current[idxB] = tmp;

  // Move hidden markers along with the ceramic tiles
  state.hiddenIndices.delete(idxA);
  state.hiddenIndices.delete(idxB);
  if (wasHiddenA) state.hiddenIndices.add(idxB);
  if (wasHiddenB) state.hiddenIndices.add(idxA);

  state.swapsUsed += 1;
  state.selectedIdx = -1;

  const newlyLocked: number[] = [];
  for (const idx of [idxA, idxB]) {
    if (state.current[idx] === state.solution[idx]) {
      newlyLocked.push(idx);
      if (state.hiddenIndices.has(idx)) {
        state.hiddenIndices.delete(idx);
        state.recallBonusCount += 1;
      }
    }
  }

  const solved = isBoardSolved(state);
  if (solved) {
    state.completed = true;
    state.hiddenIndices.clear();
  } else if (state.swapsUsed >= state.maxSwaps) {
    state.failed = true;
    state.hiddenIndices.clear();
  }

  return { swapped: true, newlyLocked, solved, failed: state.failed };
}

export function formatKilnCrossShare(state: KilnCrossState): string {
  const stars = computeKilnCrossStars(state);
  const starStr = '◆'.repeat(stars) + '◇'.repeat(5 - stars);
  const left = Math.max(0, state.maxSwaps - state.swapsUsed);
  const score = computeKilnCrossScore(state);
  const label =
    state.mode === 'daily' && state.dateKey
      ? `PUZZLE HUB · Kiln Cross Daily (${state.dateKey})`
      : `PUZZLE HUB · Kiln Cross — ${state.puzzle.title}`;
  const modeTag = state.recallFlip ? 'Recall Flip' : 'Standard';
  const fb = evaluateBoardFeedback(state);
  const rows: string[] = [];
  for (let r = 0; r < 5; r++) {
    let line = '';
    for (let c = 0; c < 5; c++) {
      const f = fb[r * 5 + c];
      if (f === null) line += ' ';
      else if (f === 'correct') line += '■';
      else if (f === 'word') line += '◈';
      else line += '□';
    }
    rows.push(line);
  }
  return [
    label,
    `${starStr} · ${score} pts · ${left} swaps left (${modeTag})`,
    ...rows,
    'https://play-puzzle-hub.vercel.app/',
  ].join('\n');
}
