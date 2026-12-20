import type {
  BoardState,
  Difficulty,
  GameMode,
  RankEvaluation,
  SerializedSession,
  StageMechanic,
  StageTheme,
  TapOutcome,
  TileState,
} from '../types/game';
import { mulberry32, shuffleWithRng } from './rng';

export function getTimeLimitMs(pairCount: number): number {
  const rawSec = pairCount * 9.5 + Math.max(0, pairCount - 8) * 2.5;
  const roundedSec = Math.max(45, Math.ceil(rawSec / 5) * 5);
  return roundedSec * 1000;
}

export function evaluateRank(flips: number, pairCount: number): RankEvaluation {
  const minFlips = pairCount * 2;
  if (flips <= minFlips) {
    return { rank: 'Photographic', stars: 3, minFlips };
  }
  if (flips <= Math.round(pairCount * 2.5)) {
    return { rank: 'Razor Sharp', stars: 3, minFlips };
  }
  if (flips <= Math.round(pairCount * 3.3)) {
    return { rank: 'Clean Sweep', stars: 2, minFlips };
  }
  return { rank: 'Board Cleared', stars: 1, minFlips };
}

export function createBoard(params: {
  mode: GameMode;
  difficulty?: Difficulty;
  theme: StageTheme;
  cols?: number;
  rows?: number;
  seed: number;
  dateKey?: string;
}): BoardState {
  const difficulty: Difficulty = params.difficulty ?? 'easy';
  const cols = params.cols ?? params.theme.cols;
  const rows = params.rows ?? params.theme.rows;
  const totalTiles = cols * rows;
  if (totalTiles % 2 !== 0) {
    throw new Error(`Grid ${cols}x${rows} must have an even tile count`);
  }
  const pairCount = totalTiles / 2;
  if (pairCount > params.theme.motifs.length) {
    throw new Error(
      `Stage ${params.theme.id} has ${params.theme.motifs.length} motifs, fewer than required ${pairCount}`,
    );
  }

  const rng = mulberry32(params.seed);
  // Select motifs deterministically if playing a smaller grid on a larger theme
  const motifIndices = Array.from({ length: params.theme.motifs.length }, (_, i) => i);
  const chosenIndices =
    pairCount === params.theme.motifs.length
      ? motifIndices
      : shuffleWithRng(motifIndices, rng).slice(0, pairCount);

  const rawPairs: Array<{ motifIndex: number }> = [];
  for (const mIdx of chosenIndices) {
    rawPairs.push({ motifIndex: mIdx }, { motifIndex: mIdx });
  }

  // Pick the best of several independent shuffles to minimize adjacent matching pairs
  // so frequent players cannot rely on accidental neighbor clusters or predictable layouts.
  const countAdjacentPairs = (arr: Array<{ motifIndex: number }>): number => {
    let adj = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const m = arr[idx].motifIndex;
        if (c + 1 < cols && arr[idx + 1].motifIndex === m) adj += 1;
        if (r + 1 < rows && arr[idx + cols].motifIndex === m) adj += 1;
      }
    }
    return adj;
  };

  let shuffled = shuffleWithRng(rawPairs, rng);
  let bestAdj = countAdjacentPairs(shuffled);
  for (let attempt = 0; attempt < 12 && bestAdj > 0; attempt++) {
    const candidate = shuffleWithRng(rawPairs, rng);
    const adj = countAdjacentPairs(candidate);
    if (adj < bestAdj) {
      shuffled = candidate;
      bestAdj = adj;
    }
  }

  const mechanic: StageMechanic = params.theme.mechanic ?? 'standard';
  const sealedIndices = new Set<number>();
  if (mechanic === 'wax-seal' || mechanic === 'flash-seal') {
    // Seal the 4 corner tiles so they unlock as orthogonal neighbors are cleared
    sealedIndices.add(0);
    sealedIndices.add(cols - 1);
    sealedIndices.add((rows - 1) * cols);
    sealedIndices.add(rows * cols - 1);
  }

  const tiles: TileState[] = shuffled.map((entry, index) => {
    const motif = params.theme.motifs[entry.motifIndex];
    return {
      index,
      patternId: motif.id,
      motifIndex: entry.motifIndex,
      name: motif.name,
      pigment: motif.pigment,
      matched: false,
      inspected: false,
      sealed: sealedIndices.has(index),
    };
  });

  return {
    mode: params.mode,
    difficulty,
    mechanic,
    stageId: params.theme.id,
    cols,
    rows,
    pairCount,
    seed: params.seed,
    dateKey: params.dateKey,
    tiles,
    activeIdx: -1,
    flips: 0,
    matchedPairs: 0,
    streak: 0,
    bestStreak: 0,
    elapsedMs: 0,
    timeLimitMs: difficulty === 'easy' ? null : getTimeLimitMs(pairCount),
    started: false,
    completed: false,
    failedReason: null,
    trace: [],
    lastClosedName: null,
  };
}

/**
 * Core single-glance reveal state transition.
 * At most one unmatched tile is ever face-up at a time.
 */
export function tapTile(state: BoardState, tileIndex: number): TapOutcome {
  if (state.completed || state.failedReason !== null) {
    return { kind: 'ignored' };
  }
  const target = state.tiles[tileIndex];
  if (!target || target.matched) {
    return { kind: 'ignored' };
  }

  if (target.sealed) {
    return { kind: 'sealed', index: tileIndex };
  }

  // Re-tapping the already-open tile: tactile micro-pulse, no flip increment, no streak reset
  if (state.activeIdx === tileIndex) {
    return { kind: 'retap', index: tileIndex, patternName: target.name };
  }

  // Hard mode Single-Look rule: a previously inspected tile may only be tapped to complete a match
  if (state.difficulty === 'hard' && target.inspected) {
    const isMatchingOpen =
      state.activeIdx >= 0 && state.tiles[state.activeIdx].patternId === target.patternId;
    if (!isMatchingOpen) {
      state.started = true;
      state.failedReason = 'relook';
      return { kind: 'relook-fail', index: tileIndex, patternName: target.name };
    }
  }

  const isFirstFlip = !state.started;
  state.started = true;
  state.flips += 1;
  target.inspected = true;

  // No tile currently open
  if (state.activeIdx === -1) {
    state.activeIdx = tileIndex;
    state.lastClosedName = null;
    return {
      kind: 'open',
      index: tileIndex,
      patternName: target.name,
      isFirstFlip,
    };
  }

  const openTile = state.tiles[state.activeIdx];

  // Match!
  if (openTile.patternId === target.patternId) {
    const firstIndex = openTile.index;
    const secondIndex = target.index;
    openTile.matched = true;
    target.matched = true;
    // Immediately release activeIdx so fast players can tap the next tile mid-animation
    state.activeIdx = -1;
    state.matchedPairs += 1;
    state.streak += 1;
    if (state.streak > state.bestStreak) {
      state.bestStreak = state.streak;
    }
    state.lastClosedName = null;
    state.trace.push({
      hit: true,
      pigment: target.pigment,
      patternId: target.patternId,
    });

    // Unlock any wax-sealed tiles orthogonally adjacent to either matched tile
    const unsealedIndices: number[] = [];
    const unlockNeighbors = (idx: number) => {
      const r = Math.floor(idx / state.cols);
      const c = idx % state.cols;
      const neighbors = [
        r > 0 ? idx - state.cols : -1,
        r + 1 < state.rows ? idx + state.cols : -1,
        c > 0 ? idx - 1 : -1,
        c + 1 < state.cols ? idx + 1 : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && state.tiles[n]?.sealed) {
          state.tiles[n].sealed = false;
          unsealedIndices.push(n);
        }
      }
    };
    unlockNeighbors(firstIndex);
    unlockNeighbors(secondIndex);

    // Safety fallback: if only sealed tiles remain unmatched, unlock them all so the board is never stuck
    const remainingUnmatched = state.tiles.filter((t) => !t.matched);
    if (remainingUnmatched.length > 0 && remainingUnmatched.every((t) => t.sealed)) {
      for (const t of remainingUnmatched) {
        t.sealed = false;
        unsealedIndices.push(t.index);
      }
    }

    if (state.matchedPairs >= state.pairCount) {
      state.completed = true;
    }

    return {
      kind: 'match',
      firstIndex,
      secondIndex,
      patternId: target.patternId,
      patternName: target.name,
      pigment: target.pigment,
      streak: state.streak,
      completed: state.completed,
      unsealedIndices,
    };
  }

  // Mismatch: immediately close openTile and keep newly tapped target open
  const closedIndex = openTile.index;
  const closedName = openTile.name;
  state.activeIdx = tileIndex;
  state.streak = 0;
  state.lastClosedName = closedName;
  state.trace.push({
    hit: false,
    pigment: '#9E9689',
    patternId: target.patternId,
  });

  return {
    kind: 'mismatch',
    closedIndex,
    closedName,
    openedIndex: tileIndex,
    openedName: target.name,
  };
}

export function serializeBoard(state: BoardState): SerializedSession | null {
  if (!state.started || state.completed || state.failedReason !== null) {
    return null;
  }
  return {
    mode: state.mode,
    difficulty: state.difficulty,
    stageId: state.stageId,
    cols: state.cols,
    rows: state.rows,
    seed: state.seed,
    dateKey: state.dateKey,
    matchedIndices: state.tiles.filter((t) => t.matched).map((t) => t.index),
    inspectedIndices: state.tiles.filter((t) => t.inspected).map((t) => t.index),
    activeIdx: state.activeIdx,
    flips: state.flips,
    streak: state.streak,
    bestStreak: state.bestStreak,
    elapsedMs: state.elapsedMs,
    started: state.started,
    trace: state.trace.slice(),
  };
}

export function restoreBoard(session: SerializedSession, theme: StageTheme): BoardState {
  const board = createBoard({
    mode: session.mode,
    difficulty: session.difficulty ?? 'easy',
    theme,
    cols: session.cols,
    rows: session.rows,
    seed: session.seed,
    dateKey: session.dateKey,
  });
  const matchedSet = new Set(session.matchedIndices);
  const inspectedSet = new Set(session.inspectedIndices ?? []);
  let matchedCount = 0;
  for (const tile of board.tiles) {
    if (matchedSet.has(tile.index)) {
      tile.matched = true;
      tile.inspected = true;
      tile.sealed = false;
      matchedCount += 1;
    } else if (inspectedSet.has(tile.index)) {
      tile.inspected = true;
      tile.sealed = false;
    }
  }
  // Re-evaluate wax seals based on already-matched orthogonal neighbors
  for (const tile of board.tiles) {
    if (!tile.sealed) continue;
    const r = Math.floor(tile.index / board.cols);
    const c = tile.index % board.cols;
    const adj = [
      r > 0 ? tile.index - board.cols : -1,
      r + 1 < board.rows ? tile.index + board.cols : -1,
      c > 0 ? tile.index - 1 : -1,
      c + 1 < board.cols ? tile.index + 1 : -1,
    ];
    if (adj.some((n) => n >= 0 && board.tiles[n]?.matched)) {
      tile.sealed = false;
    }
  }
  board.matchedPairs = Math.floor(matchedCount / 2);
  board.activeIdx =
    session.activeIdx >= 0 &&
    session.activeIdx < board.tiles.length &&
    !board.tiles[session.activeIdx].matched
      ? session.activeIdx
      : -1;
  board.flips = session.flips;
  board.streak = session.streak;
  board.bestStreak = session.bestStreak;
  board.elapsedMs = session.elapsedMs;
  board.started = session.started;
  board.completed = board.matchedPairs >= board.pairCount;
  board.trace = Array.isArray(session.trace) ? session.trace.slice() : [];
  return board;
}

export function formatTime(ms: number): string {
  const totalSec = Math.floor(Math.max(0, ms) / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatShareText(
  state: BoardState,
  stageName: string,
  evalResult: RankEvaluation,
): string {
  const diffSuffix =
    state.difficulty === 'hard'
      ? ' · Hard'
      : state.difficulty === 'medium'
        ? ' · Medium'
        : '';
  const header =
    state.mode === 'daily' && state.dateKey
      ? `PUZZLE HUB · Daily ${state.dateKey}${diffSuffix}`
      : `PUZZLE HUB · ${stageName} (${state.cols}×${state.rows})${diffSuffix}`;
  const stars = '◆'.repeat(evalResult.stars) + '◇'.repeat(3 - evalResult.stars);
  const traceStr = state.trace.map((e) => (e.hit ? '▪' : '·')).join('');
  return [
    header,
    `${evalResult.rank} ${stars} · ${state.flips} flips · ${formatTime(state.elapsedMs)}`,
    traceStr,
  ].join('\n');
}
