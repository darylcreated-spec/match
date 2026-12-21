import { mulberry32, hashString } from './rng';

export type GlazeKind = 0 | 1 | 2 | 3 | 4 | 5;
export type SpecialKind = 'none' | 'lineH' | 'lineV' | 'burst' | 'prism';

export interface CascadeCell {
  id: number;
  kind: GlazeKind;
  special: SpecialKind;
  frost: number; // 0 = clear, 1 = frosted, 2 = double-frosted
  recallGold: boolean; // hidden 3x Recall Underside tile
}

export interface GlazeCascadeState {
  size: number; // 7x7
  level: number;
  movesLeft: number;
  score: number;
  bestCombo: number;
  frostRemaining: number;
  cells: CascadeCell[];
  selectedIdx: number;
  peekingRecall: boolean;
  recallHits: number;
  levelCleared: boolean;
  gameOver: boolean;
  nextId: number;
  rngState: () => number;
}

export interface SwapResolution {
  valid: boolean;
  steps: CascadeStep[];
  totalCleared: number;
  pointsEarned: number;
  recallTriggered: number;
  reshuffled: boolean;
  levelCleared: boolean;
  gameOver: boolean;
}

export interface CascadeStep {
  clearedIndices: number[];
  specialsCreated: { idx: number; kind: GlazeKind; special: SpecialKind }[];
  combo: number;
  stepPoints: number;
  recallHits: number;
  beforeBoard: CascadeCell[];
  afterBoard: CascadeCell[];
  droppedIndices: number[];
}

export const BOARD_SIZE = 7;

export const GLAZE_META: readonly {
  name: string;
  bg: string;
  border: string;
  ink: string;
  symbol: string;
}[] = [
  { name: 'Ruby Gem', bg: 'linear-gradient(145deg, #FB4C68 0%, #E11D48 100%)', border: '#BE123C', ink: '#FFFFFF', symbol: 'rosette' },
  { name: 'Emerald Gem', bg: 'linear-gradient(145deg, #22C58B 0%, #059669 100%)', border: '#047857', ink: '#FFFFFF', symbol: 'pine' },
  { name: 'Amber Gem', bg: 'linear-gradient(145deg, #FBBF24 0%, #D97706 100%)', border: '#B45309', ink: '#0F172A', symbol: 'sun' },
  { name: 'Sapphire Gem', bg: 'linear-gradient(145deg, #38BDF8 0%, #2563EB 100%)', border: '#1D4ED8', ink: '#FFFFFF', symbol: 'diamond' },
  { name: 'Amethyst Gem', bg: 'linear-gradient(145deg, #A855F7 0%, #7C3AED 100%)', border: '#6D28D9', ink: '#FFFFFF', symbol: 'trefoil' },
  { name: 'Pearl Frost', bg: 'linear-gradient(145deg, #FFFFFF 0%, #CBD5E1 100%)', border: '#94A3B8', ink: '#0F172A', symbol: 'snowflake' },
];

export function levelConfig(level: number): {
  moves: number;
  frostPattern: number[];
  doubleFrost: number[];
  colors: number;
} {
  const colors = level === 1 ? 5 : 6;
  const moves = Math.max(16, 22 - Math.min(4, Math.floor((level - 1) / 2)));
  const frostPattern: number[] = [];
  const doubleFrost: number[] = [];

  if (level % 3 === 1) {
    // Center 3x3 frosted hearth
    for (let r = 2; r <= 4; r++) {
      for (let c = 2; c <= 4; c++) {
        frostPattern.push(r * BOARD_SIZE + c);
      }
    }
    if (level >= 4) doubleFrost.push(24); // center tile double frosted
  } else if (level % 3 === 2) {
    // Diamond frost wreath
    const coords = [
      [1, 3], [2, 2], [2, 3], [2, 4],
      [3, 1], [3, 2], [3, 3], [3, 4], [3, 5],
      [4, 2], [4, 3], [4, 4], [5, 3],
    ];
    for (const [r, c] of coords) {
      frostPattern.push(r * BOARD_SIZE + c);
    }
    if (level >= 2) doubleFrost.push(24, 17, 31);
  } else {
    // Twin vertical frost columns + center bar
    for (let r = 1; r <= 5; r++) {
      frostPattern.push(r * BOARD_SIZE + 1);
      frostPattern.push(r * BOARD_SIZE + 5);
    }
    frostPattern.push(3 * BOARD_SIZE + 2, 3 * BOARD_SIZE + 3, 3 * BOARD_SIZE + 4);
    doubleFrost.push(3 * BOARD_SIZE + 1, 3 * BOARD_SIZE + 3, 3 * BOARD_SIZE + 5);
  }

  return { moves, frostPattern, doubleFrost, colors };
}

function randomKind(rng: () => number, colors: number): GlazeKind {
  return Math.floor(rng() * colors) as GlazeKind;
}

export function countFrost(cells: CascadeCell[]): number {
  let total = 0;
  for (const c of cells) total += c.frost;
  return total;
}

export function createGlazeCascadeState(
  level = 1,
  carryScore = 0,
  seed?: number,
): GlazeCascadeState {
  const actualSeed = seed ?? hashString(`recall-glaze-L${level}-${Date.now()}`);
  const rng = mulberry32(actualSeed);
  const cfg = levelConfig(level);
  const frostSet = new Set(cfg.frostPattern);
  const doubleSet = new Set(cfg.doubleFrost);
  let nextId = 1;

  const cells: CascadeCell[] = new Array(BOARD_SIZE * BOARD_SIZE);

  // Fill board avoiding any pre-existing 3-in-a-row
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const idx = r * BOARD_SIZE + c;
      let kind = randomKind(rng, cfg.colors);
      let guard = 0;
      while (guard < 20) {
        const left2 =
          c >= 2 &&
          cells[idx - 1].kind === kind &&
          cells[idx - 2].kind === kind;
        const up2 =
          r >= 2 &&
          cells[idx - BOARD_SIZE].kind === kind &&
          cells[idx - BOARD_SIZE * 2].kind === kind;
        if (!left2 && !up2) break;
        kind = ((kind + 1) % cfg.colors) as GlazeKind;
        guard++;
      }
      cells[idx] = {
        id: nextId++,
        kind,
        special: 'none',
        frost: doubleSet.has(idx) ? 2 : frostSet.has(idx) ? 1 : 0,
        recallGold: false,
      };
    }
  }

  // Place 3 hidden Recall Gold Underside tiles
  const candidates = cells.map((_, idx) => idx);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (let k = 0; k < 3; k++) {
    cells[candidates[k]].recallGold = true;
  }

  const state: GlazeCascadeState = {
    size: BOARD_SIZE,
    level,
    movesLeft: cfg.moves,
    score: carryScore,
    bestCombo: 0,
    frostRemaining: countFrost(cells),
    cells,
    selectedIdx: -1,
    peekingRecall: true,
    recallHits: 0,
    levelCleared: false,
    gameOver: false,
    nextId,
    rngState: rng,
  };

  if (!hasAnyValidMove(state)) {
    reshuffleBoard(state);
  }
  return state;
}

export function areAdjacent(a: number, b: number): boolean {
  const ra = Math.floor(a / BOARD_SIZE);
  const ca = a % BOARD_SIZE;
  const rb = Math.floor(b / BOARD_SIZE);
  const cb = b % BOARD_SIZE;
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
}

interface MatchGroup {
  indices: number[];
  kind: GlazeKind;
  orientation: 'h' | 'v' | 'mixed';
}

function findMatchGroups(cells: CascadeCell[]): MatchGroup[] {
  const horizRuns: { indices: number[]; kind: GlazeKind }[] = [];
  const vertRuns: { indices: number[]; kind: GlazeKind }[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const start = r * BOARD_SIZE + c;
      const k = cells[start].kind;
      const run = [start];
      let nc = c + 1;
      while (nc < BOARD_SIZE && cells[r * BOARD_SIZE + nc].kind === k) {
        run.push(r * BOARD_SIZE + nc);
        nc++;
      }
      if (run.length >= 3) horizRuns.push({ indices: run, kind: k });
      c = nc;
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const start = r * BOARD_SIZE + c;
      const k = cells[start].kind;
      const run = [start];
      let nr = r + 1;
      while (nr < BOARD_SIZE && cells[nr * BOARD_SIZE + c].kind === k) {
        run.push(nr * BOARD_SIZE + c);
        nr++;
      }
      if (run.length >= 3) vertRuns.push({ indices: run, kind: k });
      r = nr;
    }
  }

  // Merge intersecting runs of the same kind (L / T / + shapes)
  const usedV = new Set<number>();
  const groups: MatchGroup[] = [];

  for (const hr of horizRuns) {
    const set = new Set(hr.indices);
    let merged = false;
    for (let vi = 0; vi < vertRuns.length; vi++) {
      if (usedV.has(vi)) continue;
      const vr = vertRuns[vi];
      if (vr.kind !== hr.kind) continue;
      if (vr.indices.some((idx) => set.has(idx))) {
        vr.indices.forEach((idx) => set.add(idx));
        usedV.add(vi);
        merged = true;
      }
    }
    groups.push({
      indices: [...set],
      kind: hr.kind,
      orientation: merged ? 'mixed' : 'h',
    });
  }

  for (let vi = 0; vi < vertRuns.length; vi++) {
    if (!usedV.has(vi)) {
      groups.push({
        indices: vertRuns[vi].indices,
        kind: vertRuns[vi].kind,
        orientation: 'v',
      });
    }
  }

  return groups;
}

export function hasAnyValidMove(state: GlazeCascadeState): boolean {
  const { cells } = state;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].special === 'prism') return true;
    const r = Math.floor(i / BOARD_SIZE);
    const c = i % BOARD_SIZE;
    const neighbors: number[] = [];
    if (c + 1 < BOARD_SIZE) neighbors.push(i + 1);
    if (r + 1 < BOARD_SIZE) neighbors.push(i + BOARD_SIZE);

    for (const j of neighbors) {
      if (cells[i].special !== 'none' && cells[j].special !== 'none') return true;
      // Trial swap
      const tmp = cells[i];
      cells[i] = cells[j];
      cells[j] = tmp;
      const hasMatch = findMatchGroups(cells).length > 0;
      cells[j] = cells[i];
      cells[i] = tmp;
      if (hasMatch) return true;
    }
  }
  return false;
}

export function reshuffleBoard(state: GlazeCascadeState): void {
  const rng = state.rngState;
  const kinds = state.cells.map((c) => c.kind);
  for (let attempt = 0; attempt < 24; attempt++) {
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    for (let i = 0; i < state.cells.length; i++) {
      state.cells[i].kind = kinds[i];
    }
    if (findMatchGroups(state.cells).length === 0 && hasAnyValidMove(state)) {
      return;
    }
  }
  // Deterministic fallback: ensure an adjacent swap creates a horizontal match
  const k = state.cells[0].kind;
  state.cells[1].kind = k;
  state.cells[2 + BOARD_SIZE].kind = k;
}

function expandSpecialTriggers(
  cells: CascadeCell[],
  toClear: Set<number>,
): void {
  const queue = [...toClear];
  const triggered = new Set<number>();

  while (queue.length > 0) {
    const idx = queue.pop()!;
    if (triggered.has(idx)) continue;
    const cell = cells[idx];
    if (!cell || cell.special === 'none') continue;
    triggered.add(idx);

    const r = Math.floor(idx / BOARD_SIZE);
    const c = idx % BOARD_SIZE;

    const add = (target: number) => {
      if (target >= 0 && target < cells.length && !toClear.has(target)) {
        toClear.add(target);
        queue.push(target);
      }
    };

    if (cell.special === 'lineH') {
      for (let col = 0; col < BOARD_SIZE; col++) add(r * BOARD_SIZE + col);
    } else if (cell.special === 'lineV') {
      for (let row = 0; row < BOARD_SIZE; row++) add(row * BOARD_SIZE + c);
    } else if (cell.special === 'burst') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
            add(nr * BOARD_SIZE + nc);
          }
        }
      }
    } else if (cell.special === 'prism') {
      const targetKind = cell.kind;
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].kind === targetKind) add(i);
      }
    }
  }
}

function applyGravityAndRefill(
  state: GlazeCascadeState,
  cleared: Set<number>,
  spawned: Map<number, { kind: GlazeKind; special: SpecialKind }>,
): void {
  const cfg = levelConfig(state.level);
  const { cells } = state;

  // Preserve frost layer per board slot (frost lives on the tray socket!)
  const frostLayer = cells.map((c) => c.frost);
  for (const idx of cleared) {
    if (frostLayer[idx] > 0) {
      frostLayer[idx] -= 1;
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    const survivors: CascadeCell[] = [];
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const idx = r * BOARD_SIZE + c;
      if (spawned.has(idx)) {
        const sp = spawned.get(idx)!;
        survivors.push({
          id: state.nextId++,
          kind: sp.kind,
          special: sp.special,
          frost: 0,
          recallGold: false,
        });
      } else if (!cleared.has(idx)) {
        survivors.push(cells[idx]);
      }
    }
    while (survivors.length < BOARD_SIZE) {
      survivors.push({
        id: state.nextId++,
        kind: randomKind(state.rngState, cfg.colors),
        special: 'none',
        frost: 0,
        recallGold: false,
      });
    }
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const idx = r * BOARD_SIZE + c;
      const tile = survivors[BOARD_SIZE - 1 - r];
      tile.frost = frostLayer[idx];
      cells[idx] = tile;
    }
  }
}

export function performCascadeSwap(
  state: GlazeCascadeState,
  idxA: number,
  idxB: number,
): SwapResolution {
  if (
    state.levelCleared ||
    state.gameOver ||
    !areAdjacent(idxA, idxB)
  ) {
    return {
      valid: false,
      steps: [],
      totalCleared: 0,
      pointsEarned: 0,
      recallTriggered: 0,
      reshuffled: false,
      levelCleared: state.levelCleared,
      gameOver: state.gameOver,
    };
  }

  const { cells } = state;
  const frostA = cells[idxA].frost;
  const frostB = cells[idxB].frost;

  // Swap tile objects while keeping tray socket frost fixed
  const tmp = cells[idxA];
  cells[idxA] = cells[idxB];
  cells[idxB] = tmp;
  cells[idxA].frost = frostA;
  cells[idxB].frost = frostB;

  const cellA = cells[idxA];
  const cellB = cells[idxB];

  // Check special-tile direct combos (Prism or Special+Special)
  const forcedClear = new Set<number>();
  let isSpecialCombo = false;

  if (cellA.special === 'prism' || cellB.special === 'prism') {
    isSpecialCombo = true;
    forcedClear.add(idxA);
    forcedClear.add(idxB);
    const otherKind = cellA.special === 'prism' ? cellB.kind : cellA.kind;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i].kind === otherKind) forcedClear.add(i);
    }
  } else if (cellA.special !== 'none' && cellB.special !== 'none') {
    isSpecialCombo = true;
    forcedClear.add(idxA);
    forcedClear.add(idxB);
  }

  const initialGroups = findMatchGroups(cells);
  if (!isSpecialCombo && initialGroups.length === 0) {
    // Revert invalid swap
    const revert = cells[idxA];
    cells[idxA] = cells[idxB];
    cells[idxB] = revert;
    cells[idxA].frost = frostA;
    cells[idxB].frost = frostB;
    state.selectedIdx = -1;
    return {
      valid: false,
      steps: [],
      totalCleared: 0,
      pointsEarned: 0,
      recallTriggered: 0,
      reshuffled: false,
      levelCleared: false,
      gameOver: false,
    };
  }

  // Commit move
  state.movesLeft = Math.max(0, state.movesLeft - 1);
  state.selectedIdx = -1;
  state.peekingRecall = false;

  const steps: CascadeStep[] = [];
  let totalCleared = 0;
  let pointsEarned = 0;
  let recallTriggered = 0;
  let combo = 0;

  while (true) {
    const groups = combo === 0 ? initialGroups : findMatchGroups(cells);
    if (groups.length === 0 && (combo > 0 || forcedClear.size === 0)) {
      break;
    }

    combo += 1;
    const toClear = new Set<number>(combo === 0 ? [] : []);
    if (combo === 1) {
      for (const idx of forcedClear) toClear.add(idx);
    }

    const spawned = new Map<number, { kind: GlazeKind; special: SpecialKind }>();
    const specialsCreated: { idx: number; kind: GlazeKind; special: SpecialKind }[] = [];

    for (const g of groups) {
      for (const idx of g.indices) toClear.add(idx);

      // Determine special power tile creation (Candy Crush Soda rules)
      let newSpecial: SpecialKind = 'none';
      if (g.indices.length >= 5 && g.orientation !== 'mixed') {
        newSpecial = 'prism';
      } else if (g.orientation === 'mixed' && g.indices.length >= 5) {
        newSpecial = 'burst';
      } else if (g.indices.length === 4) {
        newSpecial = g.orientation === 'h' ? 'lineV' : 'lineH';
      }

      if (newSpecial !== 'none') {
        // Prefer placing special on one of the swapped tiles if present
        const anchor =
          combo === 1 && g.indices.includes(idxB)
            ? idxB
            : combo === 1 && g.indices.includes(idxA)
              ? idxA
              : g.indices[Math.floor(g.indices.length / 2)];
        spawned.set(anchor, { kind: g.kind, special: newSpecial });
        specialsCreated.push({ idx: anchor, kind: g.kind, special: newSpecial });
      }
    }

    // Trigger any special tiles caught inside the clear set
    expandSpecialTriggers(cells, toClear);

    // Count Recall Gold underside hits
    let stepRecallHits = 0;
    for (const idx of toClear) {
      if (cells[idx].recallGold) {
        stepRecallHits += 1;
      }
    }

    // Bonus: each Recall Gold hit cracks 1 extra frosted cell on the board!
    if (stepRecallHits > 0) {
      recallTriggered += stepRecallHits;
      state.recallHits += stepRecallHits;
      for (let h = 0; h < stepRecallHits; h++) {
        const extraFrost = cells.findIndex((c, i) => c.frost > 0 && !toClear.has(i));
        if (extraFrost >= 0) {
          cells[extraFrost].frost = Math.max(0, cells[extraFrost].frost - 1);
        }
      }
    }

    const beforeBoard = cells.map((c) => ({ ...c }));
    const prevIds = cells.map((c) => c.id);

    const basePts = toClear.size * 2 * combo;
    const stepPoints = stepRecallHits > 0 ? basePts * 3 : basePts;
    totalCleared += toClear.size;
    pointsEarned += stepPoints;

    applyGravityAndRefill(state, toClear, spawned);

    const afterBoard = cells.map((c) => ({ ...c }));
    const droppedIndices: number[] = [];
    for (let i = 0; i < cells.length; i++) {
      if (cells[i].id !== prevIds[i]) {
        droppedIndices.push(i);
      }
    }

    steps.push({
      clearedIndices: [...toClear],
      specialsCreated,
      combo,
      stepPoints,
      recallHits: stepRecallHits,
      beforeBoard,
      afterBoard,
      droppedIndices,
    });
  }

  state.score = Math.min(500, state.score + pointsEarned);
  state.bestCombo = Math.max(state.bestCombo, combo);
  state.frostRemaining = countFrost(cells);

  if (state.frostRemaining === 0) {
    state.levelCleared = true;
    state.score = Math.min(500, state.score + 30 + state.movesLeft * 3);
  } else if (state.movesLeft <= 0) {
    state.gameOver = true;
  }

  let reshuffled = false;
  if (!state.levelCleared && !state.gameOver && !hasAnyValidMove(state)) {
    reshuffleBoard(state);
    reshuffled = true;
  }

  return {
    valid: true,
    steps,
    totalCleared,
    pointsEarned,
    recallTriggered,
    reshuffled,
    levelCleared: state.levelCleared,
    gameOver: state.gameOver,
  };
}
