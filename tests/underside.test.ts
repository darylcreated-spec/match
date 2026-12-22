import { describe, expect, it } from 'vitest';
import {
  buildSolutionGrid,
  computeKilnCrossScore,
  createKilnCrossGame,
  evaluateBoardFeedback,
  formatKilnCrossShare,
  KILN_CROSS_PUZZLES,
  swapKilnTiles,
} from '../src/game/kilnCross';
import {
  areAdjacent,
  createGlazeCascadeState,
  hasAnyValidMove,
  performCascadeSwap,
} from '../src/game/glazeCascade';
import {
  computeMarbleLevelPoints,
  createMarbleMazeState,
  MARBLE_LEVELS,
  stepMarblePhysics,
} from '../src/game/lanternMaze';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAGES } from '../src/themes';
import { createBoard, evaluateRank, tapTile } from '../src/game/engine';
import {
  buildChallengeUrl,
  evaluateChallengeVerdict,
  parseChallengeParam,
} from '../src/game/challenge';
import { getDailySeed, getDailyStageId } from '../src/game/rng';

describe('Underside Stage & Motif Registry', () => {
  it('registers all 16 stages with exact pair counts summing to 214 unique motifs', () => {
    const expectedCounts = [6, 8, 8, 10, 10, 12, 12, 15, 18, 24, 10, 12, 15, 18, 24, 12];
    expect(STAGES).toHaveLength(16);

    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    let totalMotifs = 0;

    STAGES.forEach((stage, i) => {
      const expected = expectedCounts[i];
      expect(stage.id).toBe(i + 1);
      expect(stage.pairCount).toBe(expected);
      expect((stage.cols * stage.rows) / 2).toBe(expected);
      expect(stage.motifs).toHaveLength(expected);

      for (const motif of stage.motifs) {
        expect(motif.id.trim().length).toBeGreaterThan(0);
        expect(motif.name.trim().length).toBeGreaterThan(0);
        expect(seenIds.has(motif.id)).toBe(false);
        expect(seenNames.has(motif.name.toLowerCase())).toBe(false);
        seenIds.add(motif.id);
        seenNames.add(motif.name.toLowerCase());
        totalMotifs += 1;
      }
    });

    expect(totalMotifs).toBe(214);
  });
});

describe('Single-Glance Reveal Engine', () => {
  it('enforces single-reveal mismatch chaining, instant match unlock, and retap neutrality', () => {
    const theme = STAGES[0];
    const board = createBoard({ mode: 'atlas', theme, seed: 42 });

    // Find two mismatching tiles and a matching pair
    const firstIdx = 0;
    const firstId = board.tiles[firstIdx].patternId;
    const matchIdx = board.tiles.findIndex((t, i) => i !== firstIdx && t.patternId === firstId);
    const mismatchIdx = board.tiles.findIndex((t) => t.patternId !== firstId);
    const mismatchPartnerIdx = board.tiles.findIndex(
      (t, i) => i !== mismatchIdx && t.patternId === board.tiles[mismatchIdx].patternId,
    );

    expect(matchIdx).toBeGreaterThan(0);
    expect(mismatchIdx).toBeGreaterThan(0);
    expect(mismatchPartnerIdx).toBeGreaterThanOrEqual(0);

    // 1. Open first tile
    const o1 = tapTile(board, firstIdx);
    expect(o1.kind).toBe('open');
    expect(board.activeIdx).toBe(firstIdx);
    expect(board.flips).toBe(1);
    expect(board.started).toBe(true);

    // 2. Re-tapping open tile must NOT increment flips or reset activeIdx
    const oRetap = tapTile(board, firstIdx);
    expect(oRetap.kind).toBe('retap');
    expect(board.flips).toBe(1);
    expect(board.activeIdx).toBe(firstIdx);

    // 3. Mismatch hides firstIdx and keeps mismatchIdx open as activeIdx
    const oMiss = tapTile(board, mismatchIdx);
    expect(oMiss.kind).toBe('mismatch');
    if (oMiss.kind === 'mismatch') {
      expect(oMiss.closedIndex).toBe(firstIdx);
      expect(oMiss.openedIndex).toBe(mismatchIdx);
    }
    expect(board.activeIdx).toBe(mismatchIdx);
    expect(board.flips).toBe(2);
    expect(board.streak).toBe(0);

    // 4. Chain directly into matching partner of mismatchIdx
    const oMatch = tapTile(board, mismatchPartnerIdx);
    expect(oMatch.kind).toBe('match');
    expect(board.activeIdx).toBe(-1); // Immediately unlocked
    expect(board.tiles[mismatchIdx].matched).toBe(true);
    expect(board.tiles[mismatchPartnerIdx].matched).toBe(true);
    expect(board.matchedPairs).toBe(1);
    expect(board.streak).toBe(1);
    expect(board.flips).toBe(3);

    // 5. Tapping an already matched tile is ignored
    const oIgnored = tapTile(board, mismatchIdx);
    expect(oIgnored.kind).toBe('ignored');
    expect(board.flips).toBe(3);
  });

  it('awards exact mastery ranks according to flip thresholds', () => {
    expect(evaluateRank(12, 6)).toEqual({ rank: 'Photographic', stars: 3, minFlips: 12 });
    expect(evaluateRank(15, 6)).toEqual({ rank: 'Razor Sharp', stars: 3, minFlips: 12 });
    expect(evaluateRank(20, 6)).toEqual({ rank: 'Clean Sweep', stars: 2, minFlips: 12 });
    expect(evaluateRank(21, 6)).toEqual({ rank: 'Board Cleared', stars: 1, minFlips: 12 });
  });

  it('enforces Medium countdown limit and Hard single-look rule', () => {
    const theme = STAGES[0];
    const easyBoard = createBoard({ mode: 'atlas', difficulty: 'easy', theme, seed: 7 });
    expect(easyBoard.timeLimitMs).toBeNull();

    const medBoard = createBoard({ mode: 'atlas', difficulty: 'medium', theme, seed: 7 });
    expect(medBoard.timeLimitMs).toBeGreaterThan(0);

    const hardBoard = createBoard({ mode: 'atlas', difficulty: 'hard', theme, seed: 7 });
    expect(hardBoard.timeLimitMs).toBeGreaterThan(0);

    const a = 0;
    const aPartner = hardBoard.tiles.findIndex((t, i) => i !== a && t.patternId === hardBoard.tiles[a].patternId);
    const other = hardBoard.tiles.findIndex((t) => t.patternId !== hardBoard.tiles[a].patternId);

    // Inspect a, then mismatch onto other (a closes, now inspected=true; other is open)
    expect(tapTile(hardBoard, a).kind).toBe('open');
    expect(hardBoard.tiles[a].inspected).toBe(true);
    expect(tapTile(hardBoard, other).kind).toBe('mismatch');

    // Tapping a again while non-matching `other` is open must trigger relook-fail
    const fail = tapTile(hardBoard, a);
    expect(fail.kind).toBe('relook-fail');
    expect(hardBoard.failedReason).toBe('relook');

    // Fresh hard board: tapping already-inspected `a` DOES succeed when its partner `aPartner` is open!
    const hard2 = createBoard({ mode: 'atlas', difficulty: 'hard', theme, seed: 7 });
    expect(tapTile(hard2, a).kind).toBe('open');
    expect(tapTile(hard2, other).kind).toBe('mismatch');
    expect(tapTile(hard2, aPartner).kind).toBe('mismatch');
    expect(tapTile(hard2, a).kind).toBe('match');
    expect(hard2.failedReason).toBeNull();
  });

  it('enforces Wax-Sealed corner locking and unlocks orthogonally adjacent seals on match', () => {
    const copperStage = STAGES[10]; // Stage 11: Copperplate Press (4x5, wax-seal)
    expect(copperStage.mechanic).toBe('wax-seal');
    const board = createBoard({ mode: 'atlas', theme: copperStage, seed: 1234 });

    // Corner 0 starts sealed
    expect(board.tiles[0].sealed).toBe(true);
    expect(tapTile(board, 0).kind).toBe('sealed');

    // Find neighbor tile 1 (unsealed) and its matching partner (ensure partner isn't sealed)
    const neighborIdx = 1;
    expect(board.tiles[neighborIdx].sealed).toBe(false);
    const partnerIdx = board.tiles.findIndex(
      (t, i) => i !== neighborIdx && t.patternId === board.tiles[neighborIdx].patternId,
    );
    // Unseal partner if it happened to land in a corner just for this deterministic test
    board.tiles[partnerIdx].sealed = false;

    expect(tapTile(board, neighborIdx).kind).toBe('open');
    const matchOut = tapTile(board, partnerIdx);
    expect(matchOut.kind).toBe('match');
    if (matchOut.kind === 'match') {
      expect(matchOut.unsealedIndices).toContain(0);
    }
    expect(board.tiles[0].sealed).toBe(false);
  });
});

describe('Deterministic Daily Seeding', () => {
  it('returns identical layouts for the same date and distinct layouts across dates', () => {
    const dateA = '2026-12-14';
    const dateB = '2026-12-15';

    const stageA = STAGES[getDailyStageId(dateA) - 1];
    const b1 = createBoard({ mode: 'daily', theme: stageA, seed: getDailySeed(dateA), dateKey: dateA });
    const b2 = createBoard({ mode: 'daily', theme: stageA, seed: getDailySeed(dateA), dateKey: dateA });
    expect(b1.tiles.map((t) => t.patternId)).toEqual(b2.tiles.map((t) => t.patternId));

    const stageB = STAGES[getDailyStageId(dateB) - 1];
    const b3 = createBoard({ mode: 'daily', theme: stageB, seed: getDailySeed(dateB), dateKey: dateB });
    expect(b1.tiles.map((t) => t.patternId)).not.toEqual(b3.tiles.map((t) => t.patternId));
  });
});

describe('Instant Challenge Links & Verdicts', () => {
  it('round-trips challenge URLs and evaluates head-to-head outcomes accurately', () => {
    const theme = STAGES[1];
    const board = createBoard({ mode: 'atlas', difficulty: 'medium', theme, seed: 987654 });
    board.flips = 20;
    board.elapsedMs = 64000;

    const url = buildChallengeUrl(board, 'Daryl', 'https://play-recall.vercel.app');
    const param = new URL(url).searchParams.get('c');
    const parsed = parseChallengeParam(param);

    expect(parsed).not.toBeNull();
    expect(parsed!.challenger).toBe('Daryl');
    expect(parsed!.stageId).toBe(2);
    expect(parsed!.difficulty).toBe('medium');
    expect(parsed!.seed).toBe(987654);
    expect(parsed!.targetFlips).toBe(20);
    expect(parsed!.targetTimeMs).toBe(64000);

    // Fewer flips wins
    const winBoard = { ...board, flips: 18, elapsedMs: 70000 };
    expect(evaluateChallengeVerdict(winBoard, parsed!).outcome).toBe('win');

    // Tied flips, faster time wins
    const fastTieBoard = { ...board, flips: 20, elapsedMs: 55000 };
    expect(evaluateChallengeVerdict(fastTieBoard, parsed!).outcome).toBe('win');

    // Exact tie
    expect(evaluateChallengeVerdict(board, parsed!).outcome).toBe('tie');

    // More flips loses
    const lossBoard = { ...board, flips: 24, elapsedMs: 40000 };
    expect(evaluateChallengeVerdict(lossBoard, parsed!).outcome).toBe('loss');
  });
});

describe('Repository Copy & Aesthetic Hygiene', () => {
  it('contains zero emojis or forbidden promotional/tooling terms in source and public files', () => {
    const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const scanDirs = [join(rootDir, 'src'), join(rootDir, 'public')];
    const files: string[] = [join(rootDir, 'index.html')];

    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        const st = statSync(full);
        if (st.isDirectory()) walk(full);
        else if (/\.(ts|css|html|svg|webmanifest|json)$/i.test(entry)) {
          files.push(full);
        }
      }
    };
    scanDirs.forEach(walk);

    // Emoji range check (pictographs, emoticons, symbols)
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    const forbiddenRe = /\b(llm|llms|openai|chatgpt|claude|gemini|anthropic|copilot|antigravity|artificial intelligence)\b/i;

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      expect(emojiRe.test(content), `Unexpected emoji in ${file}`).toBe(false);
      expect(forbiddenRe.test(content), `Forbidden term in ${file}`).toBe(false);
    }
  });
});

describe('Kiln Cross Word Puzzle Integrity & Engine', () => {
  it('validates all 16 interlocking 5x5 puzzles across all 9 intersections', () => {
    expect(KILN_CROSS_PUZZLES.length).toBeGreaterThanOrEqual(16);
    for (const p of KILN_CROSS_PUZZLES) {
      expect(p.across.length).toBe(3);
      expect(p.down.length).toBe(3);
      for (const w of [...p.across, ...p.down]) {
        expect(w).toMatch(/^[A-Z]{5}$/);
      }
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          expect(
            p.across[r][c * 2],
            `Puzzle ${p.id} (${p.title}) mismatch at across[${r}][${c * 2}] vs down[${c}][${r * 2}]`,
          ).toBe(p.down[c][r * 2]);
        }
      }
      const grid = buildSolutionGrid(p);
      expect(grid.filter((x) => x !== null).length).toBe(21);
    }
  });

  it('produces deterministic daily scrambles and valid swap/feedback transitions', () => {
    const g1 = createKilnCrossGame({ mode: 'daily', recallFlip: true, dateKey: '2026-12-20' });
    const g2 = createKilnCrossGame({ mode: 'daily', recallFlip: true, dateKey: '2026-12-20' });
    expect(g1.puzzle.id).toBe(g2.puzzle.id);
    expect(g1.current).toEqual(g2.current);
    expect(g1.hiddenIndices.size).toBe(4);

    const fb = evaluateBoardFeedback(g1);
    expect(fb.filter((x) => x === 'correct').length).toBeGreaterThanOrEqual(5);

    const unlocked = g1.current
      .map((ch, idx) => (ch !== null && ch !== g1.solution[idx] ? idx : -1))
      .filter((idx) => idx >= 0);
    expect(unlocked.length).toBeGreaterThanOrEqual(2);
    const res = swapKilnTiles(g1, unlocked[0], unlocked[1]);
    expect(res.swapped).toBe(true);
    expect(g1.swapsUsed).toBe(1);
    expect(computeKilnCrossScore(g1)).toBeGreaterThanOrEqual(1);
    expect(formatKilnCrossShare(g1)).toContain('PUZZLE HUB · Kiln Cross');
  });
});

describe('Glaze Cascade Match-3 Engine', () => {
  it('generates valid initial boards with frost, 3 Recall Gold tiles, and playable moves', () => {
    const state = createGlazeCascadeState(1, 0, 123456);
    expect(state.cells.length).toBe(49);
    expect(state.frostRemaining).toBe(9);
    expect(state.cells.filter((c) => c.recallGold).length).toBe(3);
    expect(hasAnyValidMove(state)).toBe(true);

    // Find a valid adjacent swap and verify move decrement + score gain
    let swapped = false;
    for (let i = 0; i < 49 && !swapped; i++) {
      for (const j of [i + 1, i + 7]) {
        if (j < 49 && areAdjacent(i, j)) {
          const prevMoves = state.movesLeft;
          const res = performCascadeSwap(state, i, j);
          if (res.valid) {
            expect(state.movesLeft).toBe(prevMoves - 1);
            expect(res.totalCleared).toBeGreaterThanOrEqual(3);
            expect(res.pointsEarned).toBeGreaterThan(0);
            expect(state.score).toBeGreaterThan(0);
            swapped = true;
            break;
          }
        }
      }
    }
    expect(swapped).toBe(true);
  });
});

describe('Marble Maze Tilt-Physics Labyrinth Engine', () => {
  it('validates all 8 handcrafted levels, tilt rolling, marble-to-marble collisions, trap plugging, and exit capture', () => {
    expect(MARBLE_LEVELS.length).toBe(8);
    for (const def of MARBLE_LEVELS) {
      const m = createMarbleMazeState(def.level, 0);
      expect(m.marbles[0].kind).toBe('hero');
      expect(m.marbles.length).toBe(1 + def.blockers.length);
      expect(m.holes[0].kind).toBe('exit');
      expect(m.holes.length).toBe(1 + def.traps.length);
      // Verify hero and blockers are within valid board interior [0..1]
      for (const body of m.marbles) {
        expect(body.x).toBeGreaterThan(body.r);
        expect(body.x).toBeLessThan(1 - body.r);
        expect(body.y).toBeGreaterThan(body.r);
        expect(body.y).toBeLessThan(1 - body.r);
      }
    }

    // 1. Tilt gravity accelerates hero smoothly
    const s = createMarbleMazeState(1, 0);
    const startX = s.marbles[0].x;
    s.tiltX = 0.85;
    s.tiltY = 0;
    for (let i = 0; i < 12; i++) stepMarblePhysics(s, 0.016);
    expect(s.marbles[0].x).toBeGreaterThan(startX + 0.02);
    expect(s.started).toBe(true);

    // 2. Hero colliding with a Blocker Marble transfers momentum to the Blocker
    const colState = createMarbleMazeState(1, 0);
    colState.walls = [];
    const hero = colState.marbles[0];
    const blocker = colState.marbles[1];
    hero.x = 0.3;
    hero.y = 0.5;
    hero.vx = 0.8;
    hero.vy = 0;
    blocker.x = 0.3 + hero.r + blocker.r + 0.01;
    blocker.y = 0.5;
    blocker.vx = 0;
    blocker.vy = 0;
    let clacked = false;
    for (let i = 0; i < 10; i++) {
      const ev = stepMarblePhysics(colState, 0.016);
      if (ev.marbleClack > 0) clacked = true;
    }
    expect(clacked).toBe(true);
    expect(blocker.vx).toBeGreaterThan(0.15);

    // 3. Blocker rolling into a Trap Pit permanently plugs it
    const trapState = createMarbleMazeState(3, 0);
    const trap = trapState.holes.find((h) => h.kind === 'trap')!;
    const b = trapState.marbles[1];
    b.x = trap.x;
    b.y = trap.y;
    const trapEv = stepMarblePhysics(trapState, 0.016);
    expect(trapEv.trapPlugged).toBe(true);
    expect(trap.plugged).toBe(true);
    expect(b.active).toBe(false);
    expect(trapState.trapsPlugged).toBe(1);

    // 4. Hero rolling into Exit Hole clears the level and awards points
    const winState = createMarbleMazeState(1, 0);
    winState.elapsedMs = 8000;
    winState.marbles[0].x = winState.holes[0].x;
    winState.marbles[0].y = winState.holes[0].y;
    const winEv = stepMarblePhysics(winState, 0.016);
    expect(winEv.reachedExit).toBe(true);
    expect(winState.levelCleared).toBe(true);
    expect(winState.score).toBe(computeMarbleLevelPoints(winState));
    expect(winState.score).toBeGreaterThan(40);
  });
});
