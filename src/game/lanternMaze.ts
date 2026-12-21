import { mulberry32, hashString } from './rng';

export type Dir = 'N' | 'E' | 'S' | 'W';

export interface MazeCell {
  r: number;
  c: number;
  walls: { N: boolean; E: boolean; S: boolean; W: boolean };
  visited: boolean;
}

export interface LanternMazeState {
  level: number;
  size: number;
  cells: MazeCell[];
  playerR: number;
  playerC: number;
  exitR: number;
  exitC: number;
  parSteps: number;
  steps: number;
  elapsedMs: number;
  started: boolean;
  lanternFog: boolean;
  peeking: boolean;
  peeksUsed: number;
  score: number;
  levelCleared: boolean;
}

export function mazeSizeForLevel(level: number): number {
  if (level <= 2) return 7;
  if (level <= 4) return 9;
  if (level <= 7) return 11;
  if (level <= 10) return 13;
  return 15;
}

export function cellIndex(r: number, c: number, size: number): number {
  return r * size + c;
}

/**
 * Generates a 100% solvable spanning-tree labyrinth using deterministic
 * Mulberry32 iterative recursive backtracker, plus a few strategic extra
 * loops on higher levels (Level 3+) so players have genuine route choices.
 */
export function generateMazeGrid(size: number, seed: number, level = 1): MazeCell[] {
  const rng = mulberry32(seed);
  const cells: MazeCell[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      cells.push({
        r,
        c,
        walls: { N: true, E: true, S: true, W: true },
        visited: false,
      });
    }
  }

  const carved = new Uint8Array(size * size);
  const stack: number[] = [0];
  carved[0] = 1;

  const dirs: { d: Dir; opp: Dir; dr: number; dc: number }[] = [
    { d: 'N', opp: 'S', dr: -1, dc: 0 },
    { d: 'E', opp: 'W', dr: 0, dc: 1 },
    { d: 'S', opp: 'N', dr: 1, dc: 0 },
    { d: 'W', opp: 'E', dr: 0, dc: -1 },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const cr = Math.floor(cur / size);
    const cc = cur % size;

    const neighbors: { next: number; d: Dir; opp: Dir }[] = [];
    for (const dir of dirs) {
      const nr = cr + dir.dr;
      const nc = cc + dir.dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        const ni = nr * size + nc;
        if (!carved[ni]) {
          neighbors.push({ next: ni, d: dir.d, opp: dir.opp });
        }
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      cells[cur].walls[pick.d] = false;
      cells[pick.next].walls[pick.opp] = false;
      carved[pick.next] = 1;
      stack.push(pick.next);
    }
  }

  // On Level 3+, open a few extra internal passages for alternate routes
  if (level >= 3) {
    const extraOpenings = Math.min(6, Math.floor(size / 2));
    for (let k = 0; k < extraOpenings; k++) {
      const r = 1 + Math.floor(rng() * (size - 2));
      const c = 1 + Math.floor(rng() * (size - 2));
      const idx = r * size + c;
      const horiz = rng() < 0.5;
      if (horiz && cells[idx].walls.E) {
        cells[idx].walls.E = false;
        cells[idx + 1].walls.W = false;
      } else if (!horiz && cells[idx].walls.S) {
        cells[idx].walls.S = false;
        cells[idx + size].walls.N = false;
      }
    }
  }

  cells[0].visited = true;
  return cells;
}

/**
 * Exact BFS shortest-path length from (0,0) to (exitR, exitC).
 * Returns -1 only if unreachable (never happens on valid mazes).
 */
export function computeShortestPathSteps(
  cells: MazeCell[],
  size: number,
  exitR: number,
  exitC: number,
): number {
  const dist = new Int32Array(size * size).fill(-1);
  const queue: number[] = [0];
  dist[0] = 0;
  let head = 0;
  const target = exitR * size + exitC;

  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === target) return dist[cur];
    const cell = cells[cur];
    const d = dist[cur] + 1;

    const tryPush = (nr: number, nc: number, blocked: boolean) => {
      if (blocked) return;
      const ni = nr * size + nc;
      if (dist[ni] === -1) {
        dist[ni] = d;
        queue.push(ni);
      }
    };

    if (cell.r > 0) tryPush(cell.r - 1, cell.c, cell.walls.N);
    if (cell.c + 1 < size) tryPush(cell.r, cell.c + 1, cell.walls.E);
    if (cell.r + 1 < size) tryPush(cell.r + 1, cell.c, cell.walls.S);
    if (cell.c > 0) tryPush(cell.r, cell.c - 1, cell.walls.W);
  }
  return -1;
}

export function createLanternMazeState(opts: {
  level?: number;
  carryScore?: number;
  lanternFog?: boolean;
  seed?: number;
}): LanternMazeState {
  const level = opts.level ?? 1;
  const size = mazeSizeForLevel(level);
  const seed = opts.seed ?? hashString(`puzzle-hub-maze-L${level}-${Date.now()}`);
  const cells = generateMazeGrid(size, seed, level);
  const exitR = size - 1;
  const exitC = size - 1;
  const parSteps = computeShortestPathSteps(cells, size, exitR, exitC);
  const lanternFog = opts.lanternFog ?? true;

  return {
    level,
    size,
    cells,
    playerR: 0,
    playerC: 0,
    exitR,
    exitC,
    parSteps: Math.max(1, parSteps),
    steps: 0,
    elapsedMs: 0,
    started: false,
    lanternFog,
    peeking: lanternFog, // brief opening illumination
    peeksUsed: 0,
    score: opts.carryScore ?? 0,
    levelCleared: false,
  };
}

export function canStep(state: LanternMazeState, dir: Dir): boolean {
  const cell = state.cells[cellIndex(state.playerR, state.playerC, state.size)];
  return !cell.walls[dir];
}

export function computeLevelMazePoints(state: LanternMazeState): number {
  const ratio = state.parSteps / Math.max(state.parSteps, state.steps);
  const base = 35 + state.level * 12;
  const efficiencyBonus = Math.round(ratio * 25);
  const fogBonus = state.lanternFog ? 25 : 0;
  const peekPenalty = state.peeksUsed * 10;
  return Math.max(15, base + efficiencyBonus + fogBonus - peekPenalty);
}

/**
 * Moves the player 1 cell (or glides through straight corridors if glide=true).
 * Returns whether the player moved and whether they reached the Exit Gate.
 */
export function moveMazePlayer(
  state: LanternMazeState,
  dir: Dir,
  glide = false,
): { moved: boolean; stepsTaken: number; reachedExit: boolean } {
  if (state.levelCleared || !canStep(state, dir)) {
    return { moved: false, stepsTaken: 0, reachedExit: false };
  }

  state.started = true;
  state.peeking = false;

  const delta: Record<Dir, [number, number]> = {
    N: [-1, 0],
    E: [0, 1],
    S: [1, 0],
    W: [0, -1],
  };
  const opp: Record<Dir, Dir> = { N: 'S', E: 'W', S: 'N', W: 'E' };

  let stepsTaken = 0;
  let curDir: Dir = dir;

  while (true) {
    const [dr, dc] = delta[curDir];
    const curCell = state.cells[cellIndex(state.playerR, state.playerC, state.size)];
    if (curCell.walls[curDir]) break;

    state.playerR += dr;
    state.playerC += dc;
    state.steps += 1;
    stepsTaken += 1;

    const nextCell = state.cells[cellIndex(state.playerR, state.playerC, state.size)];
    nextCell.visited = true;

    if (state.playerR === state.exitR && state.playerC === state.exitC) {
      state.levelCleared = true;
      state.peeking = true;
      state.score = Math.min(488, state.score + computeLevelMazePoints(state));
      return { moved: true, stepsTaken, reachedExit: true };
    }

    if (!glide) break;

    // Continue gliding only if this cell is a straight corridor (exactly 2 open exits: where we came from + forward)
    const openDirs = (['N', 'E', 'S', 'W'] as Dir[]).filter((d) => !nextCell.walls[d]);
    if (openDirs.length === 2 && openDirs.includes(curDir) && openDirs.includes(opp[curDir])) {
      continue;
    }
    break;
  }

  return { moved: stepsTaken > 0, stepsTaken, reachedExit: false };
}

/**
 * Allows tapping any cell in the same row/column if an unobstructed straight line exists.
 */
export function moveMazeTowardCell(
  state: LanternMazeState,
  targetR: number,
  targetC: number,
): { moved: boolean; stepsTaken: number; reachedExit: boolean } {
  if (state.levelCleared) return { moved: false, stepsTaken: 0, reachedExit: false };
  if (targetR === state.playerR && targetC === state.playerC) {
    return { moved: false, stepsTaken: 0, reachedExit: false };
  }

  let dir: Dir | null = null;
  let dist = 0;
  if (targetR === state.playerR) {
    dir = targetC > state.playerC ? 'E' : 'W';
    dist = Math.abs(targetC - state.playerC);
  } else if (targetC === state.playerC) {
    dir = targetR > state.playerR ? 'S' : 'N';
    dist = Math.abs(targetR - state.playerR);
  }
  if (!dir || dist === 0) return { moved: false, stepsTaken: 0, reachedExit: false };

  let totalSteps = 0;
  for (let i = 0; i < dist; i++) {
    const res = moveMazePlayer(state, dir, false);
    if (!res.moved) break;
    totalSteps += res.stepsTaken;
    if (res.reachedExit) {
      return { moved: true, stepsTaken: totalSteps, reachedExit: true };
    }
  }
  return { moved: totalSteps > 0, stepsTaken: totalSteps, reachedExit: false };
}
