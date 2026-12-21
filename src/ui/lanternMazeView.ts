import type { PersistedData } from '../types/game';
import type { SoundEngine } from '../audio/soundEngine';
import {
  cellIndex,
  createLanternMazeState,
  moveMazePlayer,
  moveMazeTowardCell,
  type Dir,
  type LanternMazeState,
} from '../game/lanternMaze';
import {
  isLeaderboardConfigured,
  sanitizePlayerName,
  submitLeaderboardScore,
} from '../services/leaderboard';
import { STAGES } from '../themes';
import { icons } from './icons';

export const LANTERN_MAZE_STAGE_ID = 99;

export interface LanternMazeHost {
  data: PersistedData;
  sound: SoundEngine;
  onPersist: () => void;
  onToast: (msg: string) => void;
  onSavePlayerName: (name: string) => void;
  onOpenMazeRanks: () => void;
}

export interface LanternMazeView {
  element: HTMLElement;
  cleanup: () => void;
}

const MAZE_ACOUSTICS = STAGES[0].acoustics;

export function buildLanternMazeView(host: LanternMazeHost): LanternMazeView {
  const wrap = document.createElement('div');
  wrap.className = 'lm-wrap';

  let lanternFog = true;
  let state: LanternMazeState;
  let peekTimer: number | null = null;
  let startTimeMs = 0;
  let dragStart: { x: number; y: number } | null = null;

  const clearPeekTimer = () => {
    if (peekTimer !== null) {
      window.clearTimeout(peekTimer);
      peekTimer = null;
    }
  };

  // Top Controls (Lantern Fog toggle + Flare Peek)
  const controlsBar = document.createElement('div');
  controlsBar.className = 'kc-controls';
  controlsBar.innerHTML = `
    <button type="button" class="pill-btn kc-twist-btn active" id="lm-fog-btn" aria-pressed="true">
      <span>Lantern Fog: On</span>
    </button>
    <button type="button" class="pill-btn" id="lm-peek-btn">Flare Peek (-10 pts)</button>
  `;
  wrap.appendChild(controlsBar);

  // Metric Strip
  const statsBar = document.createElement('div');
  statsBar.className = 'bg-stats gc-stats';
  statsBar.innerHTML = `
    <div class="bg-stat"><span class="stat-label">Level</span><span class="stat-value tabular" id="lm-level">1</span></div>
    <div class="bg-stat"><span class="stat-label">Steps</span><span class="stat-value tabular" id="lm-steps">0</span></div>
    <div class="bg-stat"><span class="stat-label">Par</span><span class="stat-value tabular" id="lm-par">12</span></div>
    <div class="bg-stat"><span class="stat-label">Score</span><span class="stat-value tabular" id="lm-score">0</span></div>
  `;
  wrap.appendChild(statsBar);

  const statusEl = document.createElement('div');
  statusEl.className = 'bg-status lm-status';
  wrap.appendChild(statusEl);

  // High-DPI Canvas Frame
  const canvasFrame = document.createElement('div');
  canvasFrame.className = 'lm-canvas-frame';
  const canvas = document.createElement('canvas');
  canvas.className = 'lm-canvas';
  canvas.setAttribute('aria-label', 'Lantern Maze ceramic labyrinth');
  canvasFrame.appendChild(canvas);
  wrap.appendChild(canvasFrame);

  // Compact Tactile D-Pad for Mobile & Mouse
  const dpad = document.createElement('div');
  dpad.className = 'lm-dpad';
  dpad.innerHTML = `
    <button type="button" class="lm-dir-btn lm-up" data-dir="N" aria-label="Move up">▲</button>
    <div class="lm-dpad-mid">
      <button type="button" class="lm-dir-btn" data-dir="W" aria-label="Move left">◀</button>
      <button type="button" class="lm-dir-btn" data-dir="S" aria-label="Move down">▼</button>
      <button type="button" class="lm-dir-btn" data-dir="E" aria-label="Move right">▶</button>
    </div>
  `;
  wrap.appendChild(dpad);

  const actionsEl = document.createElement('div');
  actionsEl.className = 'bg-actions';
  wrap.appendChild(actionsEl);

  const postBox = document.createElement('div');
  postBox.className = 'bg-post-wrap';
  wrap.appendChild(postBox);

  const elLevel = statsBar.querySelector('#lm-level')!;
  const elSteps = statsBar.querySelector('#lm-steps')!;
  const elPar = statsBar.querySelector('#lm-par')!;
  const elScore = statsBar.querySelector('#lm-score')!;
  const fogBtn = controlsBar.querySelector('#lm-fog-btn') as HTMLButtonElement;
  const peekBtn = controlsBar.querySelector('#lm-peek-btn') as HTMLButtonElement;

  function renderPostScore(score: number, elapsedMs: number): void {
    postBox.innerHTML = '';
    if (score < 12 || !isLeaderboardConfigured()) return;

    const clampedScore = Math.max(12, Math.min(488, Math.round(score)));
    const encodedFlips = 500 - clampedScore; // leaderboard_scores ranks flips ASC -> highest score #1
    const safeTime = Math.max(3000, Math.round(elapsedMs));
    const stars: 1 | 2 | 3 = clampedScore >= 260 ? 3 : clampedScore >= 140 ? 2 : 1;

    const box = document.createElement('div');
    box.className = 'submit-score-box';
    box.style.width = '100%';
    const row = document.createElement('div');
    row.className = 'submit-score-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'name-input';
    input.maxLength = 18;
    input.placeholder = 'Username to list score';
    input.value = host.data.playerName;
    input.setAttribute('aria-label', 'Username for global leaderboard');

    const postBtn = document.createElement('button');
    postBtn.type = 'button';
    postBtn.className = 'pill-btn primary';
    postBtn.textContent = 'List Score';

    const note = document.createElement('div');
    note.className = 'submit-score-note';

    const doPost = async (rawName: string) => {
      const clean = sanitizePlayerName(rawName);
      if (clean.length < 2) {
        note.textContent = 'Add a username (2+ characters) to list globally.';
        input.focus();
        return;
      }
      host.onSavePlayerName(clean);
      input.value = clean;
      postBtn.disabled = true;
      postBtn.textContent = 'Listing…';
      note.textContent = '';

      const res = await submitLeaderboardScore({
        playerName: clean,
        mode: 'atlas',
        stageId: LANTERN_MAZE_STAGE_ID,
        difficulty: 'easy',
        flips: encodedFlips,
        timeMs: safeTime,
        stars,
      });
      if (res.status === 'ok') {
        postBtn.textContent = 'Listed';
        input.disabled = true;
        note.innerHTML = '';
        const span = document.createElement('span');
        span.textContent = `Listed globally as ${clean}. `;
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'inline-link-btn';
        link.textContent = 'View Ranks';
        link.addEventListener('click', () => host.onOpenMazeRanks());
        note.append(span, link);
      } else if (res.status === 'offline') {
        postBtn.disabled = false;
        postBtn.textContent = 'List Score';
        note.textContent = 'Offline — reconnect to list your score.';
      } else {
        postBtn.disabled = false;
        postBtn.textContent = 'List Score';
        note.textContent = res.status === 'error' ? res.message : 'Could not list score.';
      }
    };

    postBtn.addEventListener('click', () => void doPost(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void doPost(input.value);
      }
    });

    row.append(input, postBtn);
    box.append(row, note);
    postBox.appendChild(box);

    if (sanitizePlayerName(host.data.playerName).length >= 2) {
      void doPost(host.data.playerName);
    }
  }

  function drawMaze(): void {
    const cssSize = Math.min(340, Math.max(240, canvasFrame.clientWidth - 16 || 312));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    canvas.style.width = `${cssSize}px`;
    canvas.style.height = `${cssSize}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 10;
    const inner = cssSize - pad * 2;
    const cellSize = inner / state.size;

    // Recessed dark pine stoneware floor
    ctx.fillStyle = '#14261E';
    ctx.fillRect(0, 0, cssSize, cssSize);

    // Subtle tile grid grout
    ctx.strokeStyle = 'rgba(247, 243, 234, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= state.size; i++) {
      const p = pad + i * cellSize;
      ctx.beginPath();
      ctx.moveTo(p, pad);
      ctx.lineTo(p, pad + inner);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad, p);
      ctx.lineTo(pad + inner, p);
      ctx.stroke();
    }

    // Visited breadcrumb dots
    for (const cell of state.cells) {
      if (!cell.visited) continue;
      if (cell.r === state.playerR && cell.c === state.playerC) continue;
      const cx = pad + (cell.c + 0.5) * cellSize;
      const cy = pad + (cell.r + 0.5) * cellSize;
      ctx.fillStyle = 'rgba(214, 157, 38, 0.42)';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, cellSize * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }

    // Start marker (top-left)
    const sx = pad + 0.5 * cellSize;
    const sy = pad + 0.5 * cellSize;
    ctx.strokeStyle = 'rgba(247, 243, 234, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, cellSize * 0.24, 0, Math.PI * 2);
    ctx.stroke();

    // Gilded Exit Gate (bottom-right)
    const ex = pad + (state.exitC + 0.5) * cellSize;
    const ey = pad + (state.exitR + 0.5) * cellSize;
    ctx.fillStyle = 'rgba(214, 157, 38, 0.24)';
    ctx.beginPath();
    ctx.arc(ex, ey, cellSize * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#DDA333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, cellSize * 0.27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FCF9F3';
    ctx.beginPath();
    ctx.moveTo(ex, ey - cellSize * 0.16);
    ctx.lineTo(ex + cellSize * 0.14, ey);
    ctx.lineTo(ex, ey + cellSize * 0.16);
    ctx.lineTo(ex - cellSize * 0.14, ey);
    ctx.closePath();
    ctx.fill();

    // Carved ceramic maze walls
    ctx.strokeStyle = '#E8DFCF';
    ctx.lineWidth = Math.max(2, Math.min(3.4, cellSize * 0.11));
    ctx.lineCap = 'round';

    for (const cell of state.cells) {
      const x = pad + cell.c * cellSize;
      const y = pad + cell.r * cellSize;
      if (cell.walls.N) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cellSize, y);
        ctx.stroke();
      }
      if (cell.walls.W) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + cellSize);
        ctx.stroke();
      }
      if (cell.r === state.size - 1 && cell.walls.S) {
        ctx.beginPath();
        ctx.moveTo(x, y + cellSize);
        ctx.lineTo(x + cellSize, y + cellSize);
        ctx.stroke();
      }
      if (cell.c === state.size - 1 && cell.walls.E) {
        ctx.beginPath();
        ctx.moveTo(x + cellSize, y);
        ctx.lineTo(x + cellSize, y + cellSize);
        ctx.stroke();
      }
    }

    // Player brass lantern token
    const px = pad + (state.playerC + 0.5) * cellSize;
    const py = pad + (state.playerR + 0.5) * cellSize;

    // Lantern Fog of War (Recall Twist)
    if (state.lanternFog && !state.peeking && !state.levelCleared) {
      const fog = ctx.createRadialGradient(
        px,
        py,
        cellSize * 0.9,
        px,
        py,
        cellSize * 2.65,
      );
      fog.addColorStop(0, 'rgba(14, 28, 22, 0)');
      fog.addColorStop(0.65, 'rgba(14, 28, 22, 0.72)');
      fog.addColorStop(1, 'rgba(14, 28, 22, 0.95)');
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, cssSize, cssSize);

      // Subtle distant exit beacon glint through the fog
      const exitGlow = ctx.createRadialGradient(ex, ey, 1, ex, ey, cellSize * 0.9);
      exitGlow.addColorStop(0, 'rgba(221, 163, 51, 0.55)');
      exitGlow.addColorStop(1, 'rgba(221, 163, 51, 0)');
      ctx.fillStyle = exitGlow;
      ctx.beginPath();
      ctx.arc(ex, ey, cellSize * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw player token cleanly on top of fog
    ctx.fillStyle = '#E0534A';
    ctx.strokeStyle = '#F6D169';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, py, cellSize * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FCF9F3';
    ctx.beginPath();
    ctx.arc(px, py, cellSize * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  function syncUi(statusOverride?: string): void {
    elLevel.textContent = `${state.level} (${state.size}×${state.size})`;
    elSteps.textContent = String(state.steps);
    elPar.textContent = String(state.parSteps);
    elScore.textContent = String(state.score);
    peekBtn.disabled = !state.lanternFog || state.peeking || state.levelCleared;
    peekBtn.style.display = state.lanternFog ? '' : 'none';

    if (statusOverride !== undefined) {
      statusEl.textContent = statusOverride;
    } else if (state.levelCleared) {
      statusEl.textContent = `Exit reached in ${state.steps} steps (Par ${state.parSteps}) · ${state.score} pts`;
    } else if (state.peeking && state.lanternFog) {
      statusEl.textContent = 'Study the labyrinth route before the lantern dims…';
    } else {
      statusEl.textContent = 'Swipe, tap a corridor, or use arrows to reach the gilded exit';
    }

    drawMaze();

    actionsEl.innerHTML = '';
    if (state.levelCleared) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill-btn primary';
      nextBtn.textContent = `Next Labyrinth (Level ${state.level + 1})`;
      nextBtn.addEventListener('click', () => startLevel(state.level + 1, state.score));
      actionsEl.appendChild(nextBtn);
    } else {
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'pill-btn';
      restartBtn.innerHTML = `${icons.restart}<span>New Maze</span>`;
      restartBtn.addEventListener('click', () => startLevel(state.level, state.level === 1 ? 0 : state.score));
      actionsEl.appendChild(restartBtn);
    }
  }

  function startLevel(level: number, carryScore: number): void {
    clearPeekTimer();
    postBox.innerHTML = '';
    startTimeMs = performance.now();
    state = createLanternMazeState({ level, carryScore, lanternFog });
    syncUi();

    if (state.lanternFog) {
      peekTimer = window.setTimeout(() => {
        peekTimer = null;
        state.peeking = false;
        syncUi();
      }, 3200);
    }
  }

  function handleMove(dir: Dir, glide: boolean): void {
    if (state.levelCleared) return;
    host.sound.unlock();
    const res = moveMazePlayer(state, dir, glide);
    if (!res.moved) {
      host.sound.playRetap(MAZE_ACOUSTICS);
      return;
    }

    if (res.reachedExit) {
      state.elapsedMs = Math.max(3000, performance.now() - startTimeMs);
      host.sound.playComplete(MAZE_ACOUSTICS);
      if (state.score > host.data.lanternMazeBest) {
        host.data.lanternMazeBest = state.score;
        host.onPersist();
      }
      syncUi();
      renderPostScore(state.score, state.elapsedMs);
    } else {
      host.sound.playFlip(MAZE_ACOUSTICS);
      syncUi();
    }
  }

  // Controls binding
  fogBtn.addEventListener('click', () => {
    lanternFog = !lanternFog;
    fogBtn.classList.toggle('active', lanternFog);
    fogBtn.setAttribute('aria-pressed', String(lanternFog));
    fogBtn.innerHTML = `<span>Lantern Fog: ${lanternFog ? 'On' : 'Off'}</span>`;
    startLevel(state.level, state.level === 1 ? 0 : state.score);
  });

  peekBtn.addEventListener('click', () => {
    if (!state.lanternFog || state.peeking || state.levelCleared) return;
    host.sound.unlock();
    host.sound.playFlip(MAZE_ACOUSTICS);
    state.peeksUsed += 1;
    state.peeking = true;
    syncUi('Lantern flared — route illuminated briefly…');
    clearPeekTimer();
    peekTimer = window.setTimeout(() => {
      peekTimer = null;
      state.peeking = false;
      syncUi();
    }, 2000);
  });

  dpad.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = btn.dataset.dir as Dir;
      handleMove(dir, true);
    });
  });

  // Canvas swipe + direct corridor tap
  canvas.addEventListener('pointerdown', (e) => {
    if (state.levelCleared) return;
    dragStart = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    if (Math.hypot(dx, dy) < 22) return;
    dragStart = null;
    const dir: Dir =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
    handleMove(dir, true);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!dragStart) return;
    dragStart = null;
    if (state.levelCleared) return;
    const rect = canvas.getBoundingClientRect();
    const pad = 10;
    const inner = rect.width - pad * 2;
    const cellSize = inner / state.size;
    const c = Math.floor((e.clientX - rect.left - pad) / cellSize);
    const r = Math.floor((e.clientY - rect.top - pad) / cellSize);
    if (r >= 0 && r < state.size && c >= 0 && c < state.size) {
      host.sound.unlock();
      const res = moveMazeTowardCell(state, r, c);
      if (res.moved) {
        if (res.reachedExit) {
          state.elapsedMs = Math.max(3000, performance.now() - startTimeMs);
          host.sound.playComplete(MAZE_ACOUSTICS);
          if (state.score > host.data.lanternMazeBest) {
            host.data.lanternMazeBest = state.score;
            host.onPersist();
          }
          syncUi();
          renderPostScore(state.score, state.elapsedMs);
        } else {
          host.sound.playFlip(MAZE_ACOUSTICS);
          syncUi();
        }
      } else if (cellIndex(r, c, state.size) !== cellIndex(state.playerR, state.playerC, state.size)) {
        host.sound.playRetap(MAZE_ACOUSTICS);
      }
    }
  });
  canvas.addEventListener('pointercancel', () => {
    dragStart = null;
  });

  // Keyboard support (Arrows / WASD)
  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const map: Record<string, Dir> = {
      ArrowUp: 'N',
      w: 'N',
      W: 'N',
      ArrowRight: 'E',
      d: 'E',
      D: 'E',
      ArrowDown: 'S',
      s: 'S',
      S: 'S',
      ArrowLeft: 'W',
      a: 'W',
      A: 'W',
    };
    const dir = map[e.key];
    if (dir) {
      e.preventDefault();
      handleMove(dir, false);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  startLevel(1, 0);

  return {
    element: wrap,
    cleanup: () => {
      clearPeekTimer();
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
