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
  /** Uncollected Brass Key cell indices */
  keys: Set<number>;
  keysTotal: number;
  keysCollected: number;
  /** Uncollected Oil Flask cell indices (+8 oil each) */
  oilFlasks: Set<number>;
  /** Optional linked brass portal pair [idxA, idxB] on Level 3+ */
  portals: [number, number] | null;
  parSteps: number;
  steps: number;
  oilLeft: number;
  maxOil: number;
  elapsedMs: number;
  started: boolean;
  lanternFog: boolean;
  peeking: boolean;
  peeksUsed: number;
  score: number;
  levelCleared: boolean;
  failed: boolean;
}

export interface MazeMoveResult {
  moved: boolean;
  stepsTaken: number;
  pickedKey: boolean;
  unlockedGate: boolean;
  pickedOil: boolean;
  warpedPortal: boolean;
  hitLockedGate: boolean;
  reachedExit: boolean;
  outOfOil: boolean;
}

export function mazeSizeForLevel(level: number): number {
  if (level === 1) return 7;
  if (level <= 3) return 9;
  if (level <= 6) return 11;
  if (level <= 9) return 13;
  return 15;
}

export function cellIndex(r: number, c: number, size: number): number {
  return r * size + c;
}

/**
 * Generates a 100% solvable labyrinth using deterministic Mulberry32 iterative
 * recursive backtracker, with selective extra loops on higher levels.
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

  // On Level 3+, add a few internal loops for genuine route optimization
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
 * Computes BFS distance map from any start cell index.
 */
function bfsDistancesFrom(cells: MazeCell[], size: number, startIdx: number): Int32Array {
  const dist = new Int32Array(size * size).fill(-1);
  const queue: number[] = [startIdx];
  dist[startIdx] = 0;
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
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
  return dist;
}

/**
 * Exact BFS shortest-path length from (0,0) to (exitR, exitC).
 */
export function computeShortestPathSteps(
  cells: MazeCell[],
  size: number,
  exitR: number,
  exitC: number,
): number {
  const dist = bfsDistancesFrom(cells, size, 0);
  return dist[exitR * size + exitC];
}

/**
 * Exact shortest route visiting every key in any order, then reaching exit.
 * (Since keysTotal <= 3, exact permutation check is instantaneous!)
 */
function computeOptimalMultiKeyPar(
  cells: MazeCell[],
  size: number,
  keyIndices: number[],
  exitIdx: number,
): number {
  if (keyIndices.length === 0) {
    return bfsDistancesFrom(cells, size, 0)[exitIdx];
  }
  const nodes = [0, ...keyIndices, exitIdx];
  const distMaps = nodes.map((idx) => bfsDistancesFrom(cells, size, idx));

  const perms: number[][] = [];
  const kCount = keyIndices.length;
  const used = new Array<boolean>(kCount).fill(false);
  const cur: number[] = [];
  const buildPerms = () => {
    if (cur.length === kCount) {
      perms.push([...cur]);
      return;
    }
    for (let i = 0; i < kCount; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i + 1); // index into `nodes`
      buildPerms();
      cur.pop();
      used[i] = false;
    }
  };
  buildPerms();

  let best = Infinity;
  const exitNode = nodes.length - 1;
  for (const order of perms) {
    let total = 0;
    let prevNode = 0;
    for (const nextNode of order) {
      total += distMaps[prevNode][nodes[nextNode]];
      prevNode = nextNode;
    }
    total += distMaps[prevNode][nodes[exitNode]];
    if (total < best) best = total;
  }
  return Number.isFinite(best) ? best : bfsDistancesFrom(cells, size, 0)[exitIdx];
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
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const cells = generateMazeGrid(size, seed, level);
  const exitR = size - 1;
  const exitC = size - 1;
  const exitIdx = exitR * size + exitC;

  // Prefer dead-end cells (3 walls) far from start & exit for Brass Keys
  const distStart = bfsDistancesFrom(cells, size, 0);
  const occupied = new Set<number>([0, exitIdx]);

  const candidates = cells
    .map((c, idx) => {
      const wallCount =
        (c.walls.N ? 1 : 0) +
        (c.walls.E ? 1 : 0) +
        (c.walls.S ? 1 : 0) +
        (c.walls.W ? 1 : 0);
      return { idx, wallCount, dist: distStart[idx] };
    })
    .filter((x) => !occupied.has(x.idx) && x.dist >= Math.max(3, Math.floor(size * 0.55)));

  // Sort dead-ends first, then medium-to-far distance with slight deterministic tie-break
  candidates.sort((a, b) => {
    if (b.wallCount !== a.wallCount) return b.wallCount - a.wallCount;
    return b.dist - a.dist;
  });

  const keysTotal = level === 1 ? 1 : level <= 4 ? 2 : 3;
  const keys = new Set<number>();
  for (const cand of candidates) {
    if (keys.size >= keysTotal) break;
    // Keep keys reasonably spaced apart
    const cr = Math.floor(cand.idx / size);
    const cc = cand.idx % size;
    let tooClose = false;
    for (const kIdx of keys) {
      const kr = Math.floor(kIdx / size);
      const kc = kIdx % size;
      if (Math.abs(cr - kr) + Math.abs(cc - kc) < Math.max(3, Math.floor(size / 3))) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      keys.add(cand.idx);
      occupied.add(cand.idx);
    }
  }
  // Fallback if spacing filtered too tightly
  for (const cand of candidates) {
    if (keys.size >= keysTotal) break;
    if (!occupied.has(cand.idx)) {
      keys.add(cand.idx);
      occupied.add(cand.idx);
    }
  }

  // Place 1-2 Oil Flasks on Level 2+
  const oilFlasks = new Set<number>();
  const flaskCount = level === 1 ? 0 : level <= 5 ? 1 : 2;
  const openPool = cells
    .map((_, idx) => idx)
    .filter((idx) => !occupied.has(idx) && distStart[idx] >= 4);
  for (let i = openPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [openPool[i], openPool[j]] = [openPool[j], openPool[i]];
  }
  for (let k = 0; k < Math.min(flaskCount, openPool.length); k++) {
    oilFlasks.add(openPool[k]);
    occupied.add(openPool[k]);
  }

  // Place 1 Linked Brass Portal Pair on Level 3+
  let portals: [number, number] | null = null;
  if (level >= 3) {
    const portalPool = openPool.filter((idx) => !occupied.has(idx));
    if (portalPool.length >= 2) {
      const a = portalPool[0];
      const ar = Math.floor(a / size);
      const ac = a % size;
      const b =
        portalPool.find((idx) => {
          const br = Math.floor(idx / size);
          const bc = idx % size;
          return Math.abs(ar - br) + Math.abs(ac - bc) >= Math.floor(size * 0.7);
        }) ?? portalPool[1];
      portals = [a, b];
      occupied.add(a);
      occupied.add(b);
    }
  }

  const parSteps = Math.max(1, computeOptimalMultiKeyPar(cells, size, [...keys], exitIdx));
  const oilFactor = level === 1 ? 1.55 : level <= 3 ? 1.42 : 1.32;
  const maxOil = Math.ceil(parSteps * oilFactor) + 5;
  const lanternFog = opts.lanternFog ?? true;

  return {
    level,
    size,
    cells,
    playerR: 0,
    playerC: 0,
    exitR,
    exitC,
    keys,
    keysTotal: keys.size,
    keysCollected: 0,
    oilFlasks,
    portals,
    parSteps,
    steps: 0,
    oilLeft: maxOil,
    maxOil,
    elapsedMs: 0,
    started: false,
    lanternFog,
    peeking: lanternFog,
    peeksUsed: 0,
    score: opts.carryScore ?? 0,
    levelCleared: false,
    failed: false,
  };
}

export function canStep(state: LanternMazeState, dir: Dir): boolean {
  const cell = state.cells[cellIndex(state.playerR, state.playerC, state.size)];
  return !cell.walls[dir];
}

export function computeLevelMazePoints(state: LanternMazeState): number {
  const ratio = state.parSteps / Math.max(state.parSteps, state.steps);
  const base = 36 + state.level * 14;
  const efficiencyBonus = Math.round(ratio * 28);
  const fogBonus = state.lanternFog ? 25 : 0;
  const peekPenalty = state.peeksUsed * 10;
  return Math.max(18, base + efficiencyBonus + fogBonus - peekPenalty);
}

/**
 * Moves the player 1 cell (or glides through straight corridors if glide=true).
 * Stops automatically on keys, oil flasks, portals, junctions, or the exit.
 */
export function moveMazePlayer(
  state: LanternMazeState,
  dir: Dir,
  glide = false,
): MazeMoveResult {
  const empty: MazeMoveResult = {
    moved: false,
    stepsTaken: 0,
    pickedKey: false,
    unlockedGate: false,
    pickedOil: false,
    warpedPortal: false,
    hitLockedGate: false,
    reachedExit: false,
    outOfOil: false,
  };

  if (state.levelCleared || state.failed || !canStep(state, dir)) {
    return empty;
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
  let pickedKey = false;
  let unlockedGate = false;
  let pickedOil = false;
  let warpedPortal = false;
  let hitLockedGate = false;

  while (true) {
    const [dr, dc] = delta[dir];
    const curCell = state.cells[cellIndex(state.playerR, state.playerC, state.size)];
    if (curCell.walls[dir]) break;

    const nr = state.playerR + dr;
    const nc = state.playerC + dc;

    // Prevent entering locked exit gate before all Brass Keys are collected
    if (nr === state.exitR && nc === state.exitC && state.keysCollected < state.keysTotal) {
      hitLockedGate = true;
      break;
    }

    state.playerR = nr;
    state.playerC = nc;
    state.steps += 1;
    state.oilLeft = Math.max(0, state.oilLeft - 1);
    stepsTaken += 1;

    const curIdx = cellIndex(state.playerR, state.playerC, state.size);
    const nextCell = state.cells[curIdx];
    nextCell.visited = true;

    // Check Brass Key pickup
    if (state.keys.has(curIdx)) {
      state.keys.delete(curIdx);
      state.keysCollected += 1;
      pickedKey = true;
      if (state.keysCollected >= state.keysTotal) {
        unlockedGate = true;
      }
      break;
    }

    // Check Oil Flask pickup
    if (state.oilFlasks.has(curIdx)) {
      state.oilFlasks.delete(curIdx);
      state.oilLeft = Math.min(state.maxOil + 8, state.oilLeft + 8);
      pickedOil = true;
      break;
    }

    // Check Linked Brass Portal warp
    if (state.portals && (curIdx === state.portals[0] || curIdx === state.portals[1])) {
      const destIdx = curIdx === state.portals[0] ? state.portals[1] : state.portals[0];
      state.playerR = Math.floor(destIdx / state.size);
      state.playerC = destIdx % state.size;
      state.cells[destIdx].visited = true;
      warpedPortal = true;
      break;
    }

    // Check Exit Gate reached (unlocked!)
    if (state.playerR === state.exitR && state.playerC === state.exitC) {
      state.levelCleared = true;
      state.peeking = true;
      state.score = Math.min(488, state.score + computeLevelMazePoints(state));
      return {
        moved: true,
        stepsTaken,
        pickedKey,
        unlockedGate,
        pickedOil,
        warpedPortal,
        hitLockedGate: false,
        reachedExit: true,
        outOfOil: false,
      };
    }

    // Check Lantern Oil exhausted
    if (state.oilLeft <= 0) {
      state.failed = true;
      state.peeking = true;
      return {
        moved: true,
        stepsTaken,
        pickedKey,
        unlockedGate,
        pickedOil,
        warpedPortal,
        hitLockedGate: false,
        reachedExit: false,
        outOfOil: true,
      };
    }

    if (!glide) break;

    const openDirs = (['N', 'E', 'S', 'W'] as Dir[]).filter((d) => !nextCell.walls[d]);
    if (openDirs.length === 2 && openDirs.includes(dir) && openDirs.includes(opp[dir])) {
      continue;
    }
    break;
  }

  return {
    moved: stepsTaken > 0,
    stepsTaken,
    pickedKey,
    unlockedGate,
    pickedOil,
    warpedPortal,
    hitLockedGate,
    reachedExit: false,
    outOfOil: state.failed,
  };
}

/**
 * Moves toward a tapped corridor cell in the same row or column.
 */
export function moveMazeTowardCell(
  state: LanternMazeState,
  targetR: number,
  targetC: number,
): MazeMoveResult {
  const combined: MazeMoveResult = {
    moved: false,
    stepsTaken: 0,
    pickedKey: false,
    unlockedGate: false,
    pickedOil: false,
    warpedPortal: false,
    hitLockedGate: false,
    reachedExit: false,
    outOfOil: false,
  };

  if (state.levelCleared || state.failed) return combined;
  if (targetR === state.playerR && targetC === state.playerC) return combined;

  let dir: Dir | null = null;
  let dist = 0;
  if (targetR === state.playerR) {
    dir = targetC > state.playerC ? 'E' : 'W';
    dist = Math.abs(targetC - state.playerC);
  } else if (targetC === state.playerC) {
    dir = targetR > state.playerR ? 'S' : 'N';
    dist = Math.abs(targetR - state.playerR);
  }
  if (!dir || dist === 0) return combined;

  for (let i = 0; i < dist; i++) {
    const res = moveMazePlayer(state, dir, false);
    if (res.hitLockedGate) combined.hitLockedGate = true;
    if (!res.moved) break;
    combined.moved = true;
    combined.stepsTaken += res.stepsTaken;
    if (res.pickedKey) combined.pickedKey = true;
    if (res.unlockedGate) combined.unlockedGate = true;
    if (res.pickedOil) combined.pickedOil = true;
    if (res.warpedPortal) {
      combined.warpedPortal = true;
      break;
    }
    if (res.reachedExit) {
      combined.reachedExit = true;
      break;
    }
    if (res.outOfOil) {
      combined.outOfOil = true;
      break;
    }
  }
  return combined;
}
