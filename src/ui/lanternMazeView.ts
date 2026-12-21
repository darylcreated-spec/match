import type { PersistedData } from '../types/game';
import type { SoundEngine } from '../audio/soundEngine';
import {
  cellIndex,
  createLanternMazeState,
  moveMazePlayer,
  moveMazeTowardCell,
  type Dir,
  type LanternMazeState,
  type MazeMoveResult,
} from '../game/lanternMaze';
import {
  isLeaderboardConfigured,
  sanitizePlayerName,
  submitLeaderboardScore,
} from '../services/leaderboard';
import { STAGES } from '../themes';
import { icons } from './icons';
import type { CelebrationEngine } from './celebrations';

export const LANTERN_MAZE_STAGE_ID = 99;

export interface LanternMazeHost {
  data: PersistedData;
  sound: SoundEngine;
  celebrations: CelebrationEngine;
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

interface DustMote {
  angle: number;
  dist: number;
  speed: number;
  r: number;
  phase: number;
}

export function buildLanternMazeView(host: LanternMazeHost): LanternMazeView {
  const wrap = document.createElement('div');
  wrap.className = 'lm-wrap';

  let lanternFog = true;
  let state: LanternMazeState;
  let peekTimer: number | null = null;
  let startTimeMs = 0;
  let dragStart: { x: number; y: number } | null = null;
  let visR = 0;
  let visC = 0;
  let shakeMag = 0;
  let rafId = 0;
  let destroyed = false;

  const dustMotes: DustMote[] = Array.from({ length: 14 }, (_, i) => ({
    angle: (i / 14) * Math.PI * 2,
    dist: 0.35 + (i % 5) * 0.34,
    speed: 0.25 + (i % 4) * 0.14,
    r: 1.0 + (i % 3) * 0.55,
    phase: i * 1.1,
  }));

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

  // Metric Strip: Level, Keys, Lantern Oil, Score
  const statsBar = document.createElement('div');
  statsBar.className = 'bg-stats gc-stats';
  statsBar.innerHTML = `
    <div class="bg-stat"><span class="stat-label">Level</span><span class="stat-value tabular" id="lm-level">1</span></div>
    <div class="bg-stat"><span class="stat-label">Keys</span><span class="stat-value tabular" id="lm-keys">0/1</span></div>
    <div class="bg-stat"><span class="stat-label">Oil</span><span class="stat-value tabular" id="lm-oil">24</span></div>
    <div class="bg-stat"><span class="stat-label">Score</span><span class="stat-value tabular" id="lm-score">0</span></div>
  `;
  wrap.appendChild(statsBar);

  const statusEl = document.createElement('div');
  statusEl.className = 'bg-status lm-status';
  wrap.appendChild(statusEl);

  // High-DPI 3D-Lit Canvas Frame
  const canvasFrame = document.createElement('div');
  canvasFrame.className = 'lm-canvas-frame';
  const canvas = document.createElement('canvas');
  canvas.className = 'lm-canvas';
  canvas.setAttribute('aria-label', 'Lantern Maze ceramic labyrinth');
  canvasFrame.appendChild(canvas);
  wrap.appendChild(canvasFrame);

  // Compact Legend
  const legendEl = document.createElement('div');
  legendEl.className = 'kc-legend lm-legend';
  legendEl.innerHTML = `
    <span class="kc-leg-item"><i class="lm-dot key"></i>Brass Key</span>
    <span class="kc-leg-item"><i class="lm-dot oil"></i>+8 Oil</span>
    <span class="kc-leg-item"><i class="lm-dot portal"></i>Portal</span>
    <span class="kc-leg-item"><i class="lm-dot exit"></i>Exit Gate</span>
  `;
  wrap.appendChild(legendEl);

  // Modern Circular Tactile SVG D-Pad
  const dpad = document.createElement('div');
  dpad.className = 'lm-dpad';
  dpad.innerHTML = `
    <button type="button" class="lm-dir-btn lm-up" data-dir="N" aria-label="Move up">${icons.chevronUp}</button>
    <div class="lm-dpad-mid">
      <button type="button" class="lm-dir-btn" data-dir="W" aria-label="Move left">${icons.chevronLeft}</button>
      <button type="button" class="lm-dir-btn" data-dir="S" aria-label="Move down">${icons.chevronDown}</button>
      <button type="button" class="lm-dir-btn" data-dir="E" aria-label="Move right">${icons.chevronRight}</button>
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
  const elKeys = statsBar.querySelector('#lm-keys')!;
  const elOil = statsBar.querySelector('#lm-oil')!;
  const elScore = statsBar.querySelector('#lm-score')!;
  const fogBtn = controlsBar.querySelector('#lm-fog-btn') as HTMLButtonElement;
  const peekBtn = controlsBar.querySelector('#lm-peek-btn') as HTMLButtonElement;

  function renderPostScore(score: number, elapsedMs: number): void {
    postBox.innerHTML = '';
    if (score < 12 || !isLeaderboardConfigured()) return;

    const clampedScore = Math.max(12, Math.min(488, Math.round(score)));
    const encodedFlips = 500 - clampedScore;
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

  let cachedCssSize = 0;

  function drawMaze(nowMs: number): void {
    const t = nowMs * 0.001;
    const cssSize = Math.min(344, Math.max(240, canvasFrame.clientWidth - 16 || 316));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cssSize !== cachedCssSize) {
      cachedCssSize = cssSize;
      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);
      canvas.style.width = `${cssSize}px`;
      canvas.style.height = `${cssSize}px`;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Smoothly interpolate player position & decay wall bump shake
    const lerpSpeed = host.data.settings.reducedMotion ? 1 : 0.28;
    visR += (state.playerR - visR) * lerpSpeed;
    visC += (state.playerC - visC) * lerpSpeed;
    if (Math.abs(state.playerR - visR) < 0.004) visR = state.playerR;
    if (Math.abs(state.playerC - visC) < 0.004) visC = state.playerC;

    let sxOff = 0;
    let syOff = 0;
    if (shakeMag > 0.15) {
      sxOff = Math.sin(t * 68) * shakeMag;
      syOff = Math.cos(t * 54) * shakeMag * 0.6;
      shakeMag *= 0.82;
    } else {
      shakeMag = 0;
    }

    ctx.setTransform(dpr, 0, 0, dpr, sxOff * dpr, syOff * dpr);

    const pad = 11;
    const inner = cssSize - pad * 2;
    const cellSize = inner / state.size;

    // Sleek modern architectural obsidian-slate floor
    const floorGrad = ctx.createLinearGradient(0, 0, cssSize, cssSize);
    floorGrad.addColorStop(0, '#131F36');
    floorGrad.addColorStop(1, '#0B1221');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-6, -6, cssSize + 12, cssSize + 12);

    // Subtle geometric grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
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
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, cellSize * 0.095), 0, Math.PI * 2);
      ctx.fill();
    }

    // Linked Brass Portals (counter-rotating rune rings)
    if (state.portals) {
      for (const pIdx of state.portals) {
        const pr = Math.floor(pIdx / state.size);
        const pc = pIdx % state.size;
        const cx = pad + (pc + 0.5) * cellSize;
        const cy = pad + (pr + 0.5) * cellSize;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = 'rgba(72, 169, 166, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.36, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(t * 1.4);
        ctx.strokeStyle = '#62C2BE';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.rotate(-t * 2.8);
        ctx.strokeStyle = '#F6D169';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Oil Flasks (+8 Lantern Oil)
    for (const fIdx of state.oilFlasks) {
      const fr = Math.floor(fIdx / state.size);
      const fc = fIdx % state.size;
      const cx = pad + (fc + 0.5) * cellSize;
      const cy = pad + (fr + 0.5) * cellSize + Math.sin(t * 3 + fIdx) * 1.2;
      const r = cellSize * 0.22;

      ctx.fillStyle = 'rgba(230, 145, 42, 0.24)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#EB9B34';
      ctx.strokeStyle = '#FCE6B8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.15);
      ctx.quadraticCurveTo(cx + r * 1.05, cy + r * 0.1, cx, cy + r * 0.95);
      ctx.quadraticCurveTo(cx - r * 1.05, cy + r * 0.1, cx, cy - r * 1.15);
      ctx.fill();
      ctx.stroke();
    }

    // Brass Keys (glinting bobbing gold key emblem)
    for (const kIdx of state.keys) {
      const kr = Math.floor(kIdx / state.size);
      const kc = kIdx % state.size;
      const cx = pad + (kc + 0.5) * cellSize;
      const cy = pad + (kr + 0.5) * cellSize + Math.sin(t * 3.4 + kIdx) * 1.5;
      const s = cellSize * 0.26;

      ctx.fillStyle = 'rgba(246, 209, 105, 0.24)';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#F6D169';
      ctx.fillStyle = '#DDA333';
      ctx.lineWidth = Math.max(1.8, cellSize * 0.075);
      ctx.lineCap = 'round';
      // Key bow
      ctx.beginPath();
      ctx.arc(cx - s * 0.35, cy, s * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      // Key shaft & teeth
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.08, cy);
      ctx.lineTo(cx + s * 0.95, cy);
      ctx.moveTo(cx + s * 0.6, cy);
      ctx.lineTo(cx + s * 0.6, cy + s * 0.38);
      ctx.moveTo(cx + s * 0.9, cy);
      ctx.lineTo(cx + s * 0.9, cy + s * 0.32);
      ctx.stroke();
    }

    // Exit Gate (Crimson Padlocked -> Shimmering Gold Unlocked!)
    const gateUnlocked = state.keysCollected >= state.keysTotal;
    const ex = pad + (state.exitC + 0.5) * cellSize;
    const ey = pad + (state.exitR + 0.5) * cellSize;
    const pulse = 1 + Math.sin(t * 3.6) * 0.08;

    ctx.fillStyle = gateUnlocked
      ? 'rgba(246, 209, 105, 0.28)'
      : 'rgba(224, 83, 74, 0.24)';
    ctx.beginPath();
    ctx.arc(ex, ey, cellSize * 0.38 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = gateUnlocked ? '#F6D169' : '#E0534A';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(ex, ey, cellSize * 0.27, 0, Math.PI * 2);
    ctx.stroke();

    if (gateUnlocked) {
      ctx.fillStyle = '#FCF9F3';
      ctx.beginPath();
      ctx.moveTo(ex, ey - cellSize * 0.16);
      ctx.lineTo(ex + cellSize * 0.14, ey);
      ctx.lineTo(ex, ey + cellSize * 0.16);
      ctx.lineTo(ex - cellSize * 0.14, ey);
      ctx.closePath();
      ctx.fill();
    } else {
      // Crisp miniature crimson padlock
      const pw = cellSize * 0.22;
      const ph = cellSize * 0.18;
      ctx.fillStyle = '#E0534A';
      ctx.fillRect(ex - pw / 2, ey - ph * 0.15, pw, ph);
      ctx.strokeStyle = '#FCF9F3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex, ey - ph * 0.2, pw * 0.32, Math.PI, 0);
      ctx.stroke();
    }

    // Modern elevated rounded architectural block walls
    const wallW = Math.max(3, Math.min(4.8, cellSize * 0.155));
    const drawAllWalls = (ox: number, oy: number, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const cell of state.cells) {
        const x = pad + cell.c * cellSize + ox;
        const y = pad + cell.r * cellSize + oy;
        if (cell.walls.N) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + cellSize, y);
        }
        if (cell.walls.W) {
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + cellSize);
        }
        if (cell.r === state.size - 1 && cell.walls.S) {
          ctx.moveTo(x, y + cellSize);
          ctx.lineTo(x + cellSize, y + cellSize);
        }
        if (cell.c === state.size - 1 && cell.walls.E) {
          ctx.moveTo(x + cellSize, y);
          ctx.lineTo(x + cellSize, y + cellSize);
        }
      }
      ctx.stroke();
    };

    drawAllWalls(2, 2.8, 'rgba(2, 6, 23, 0.72)', wallW + 1.2);
    drawAllWalls(0, 0, '#94A3B8', wallW);
    drawAllWalls(-0.5, -0.6, 'rgba(248, 250, 252, 0.75)', Math.max(1.1, wallW * 0.34));

    // Player coordinates (smoothly interpolated)
    const px = pad + (visC + 0.5) * cellSize;
    const py = pad + (visR + 0.5) * cellSize;

    // Lantern Fog of War with breathing candlelight & drifting dust motes
    if (state.lanternFog && !state.peeking && !state.levelCleared && !state.failed) {
      const flicker = 1 + Math.sin(t * 6.2) * 0.03 + Math.cos(t * 11.4) * 0.015;
      const oilRatio = Math.max(0.35, state.oilLeft / Math.max(1, state.maxOil));
      const outerR = cellSize * (2.05 + oilRatio * 0.5) * flicker;
      const innerR = cellSize * 0.72 * flicker;

      const fog = ctx.createRadialGradient(px, py, innerR, px, py, outerR);
      fog.addColorStop(0, 'rgba(10, 22, 17, 0)');
      fog.addColorStop(0.58, 'rgba(10, 22, 17, 0.72)');
      fog.addColorStop(1, 'rgba(9, 19, 14, 0.965)');
      ctx.fillStyle = fog;
      ctx.fillRect(-6, -6, cssSize + 12, cssSize + 12);

      // Warm candlelight tint around player
      const candle = ctx.createRadialGradient(px, py, 2, px, py, outerR * 0.75);
      candle.addColorStop(0, 'rgba(246, 209, 105, 0.22)');
      candle.addColorStop(1, 'rgba(246, 209, 105, 0)');
      ctx.fillStyle = candle;
      ctx.beginPath();
      ctx.arc(px, py, outerR * 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Subtle floating dust motes inside lantern pool
      for (const m of dustMotes) {
        const ang = m.angle + t * m.speed;
        const d = cellSize * m.dist;
        const mx = px + Math.cos(ang) * d;
        const my = py + Math.sin(ang * 0.85) * d;
        const alpha = 0.25 + 0.25 * Math.sin(t * 2.4 + m.phase);
        ctx.fillStyle = `rgba(252, 232, 178, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint distant exit glint through the fog
      const exitGlow = ctx.createRadialGradient(ex, ey, 1, ex, ey, cellSize * 0.85);
      exitGlow.addColorStop(
        0,
        gateUnlocked ? 'rgba(246, 209, 105, 0.55)' : 'rgba(224, 83, 74, 0.42)',
      );
      exitGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = exitGlow;
      ctx.beginPath();
      ctx.arc(ex, ey, cellSize * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player sculpted brass lantern token (always crisp on top)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(px + 1.5, py + 2, cellSize * 0.29, 0, Math.PI * 2);
    ctx.fill();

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

  function animLoop(now: number): void {
    if (destroyed) return;
    drawMaze(now);
    rafId = window.requestAnimationFrame(animLoop);
  }

  function syncUi(statusOverride?: string): void {
    elLevel.textContent = `${state.level} (${state.size}×${state.size})`;
    elKeys.textContent = `${state.keysCollected}/${state.keysTotal}`;
    elKeys.classList.toggle('accent', state.keysCollected < state.keysTotal);
    elOil.textContent = String(state.oilLeft);
    elOil.classList.toggle('accent', state.oilLeft <= 8 && !state.levelCleared);
    elScore.textContent = String(state.score);

    peekBtn.disabled = !state.lanternFog || state.peeking || state.levelCleared || state.failed;
    peekBtn.style.display = state.lanternFog ? '' : 'none';

    if (statusOverride !== undefined) {
      statusEl.textContent = statusOverride;
    } else if (state.levelCleared) {
      statusEl.textContent = `Exit unlocked & cleared in ${state.steps} steps (Par ${state.parSteps}) · ${state.score} pts`;
    } else if (state.failed) {
      statusEl.textContent = `Lantern oil exhausted — retry Level ${state.level} with a tighter route`;
    } else if (state.peeking && state.lanternFog) {
      statusEl.textContent = `Memorize the ${state.keysTotal === 1 ? 'Brass Key' : `${state.keysTotal} Brass Keys`} & route before the lantern dims…`;
    } else if (state.keysCollected < state.keysTotal) {
      const rem = state.keysTotal - state.keysCollected;
      statusEl.textContent = `Collect ${rem} more Brass ${rem === 1 ? 'Key' : 'Keys'} to unlock the Exit Gate`;
    } else {
      statusEl.textContent = 'Exit Gate unlocked — head to the gilded bottom-right corner';
    }

    actionsEl.innerHTML = '';
    if (state.levelCleared) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill-btn primary';
      nextBtn.textContent = `Next Labyrinth (Level ${state.level + 1})`;
      nextBtn.addEventListener('click', () => startLevel(state.level + 1, state.score));
      actionsEl.appendChild(nextBtn);
    } else if (state.failed) {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'pill-btn primary';
      retryBtn.innerHTML = `${icons.restart}<span>Retry Level ${state.level}</span>`;
      retryBtn.addEventListener('click', () =>
        startLevel(state.level, state.level === 1 ? 0 : state.score),
      );
      actionsEl.appendChild(retryBtn);
    } else {
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'pill-btn';
      restartBtn.innerHTML = `${icons.restart}<span>New Maze</span>`;
      restartBtn.addEventListener('click', () =>
        startLevel(state.level, state.level === 1 ? 0 : state.score),
      );
      actionsEl.appendChild(restartBtn);
    }
  }

  function startLevel(level: number, carryScore: number): void {
    clearPeekTimer();
    postBox.innerHTML = '';
    startTimeMs = performance.now();
    state = createLanternMazeState({ level, carryScore, lanternFog });
    visR = state.playerR;
    visC = state.playerC;
    shakeMag = 0;
    syncUi();

    if (state.lanternFog) {
      peekTimer = window.setTimeout(() => {
        peekTimer = null;
        state.peeking = false;
        syncUi();
      }, 3200);
    }
  }

  function processMoveResult(res: MazeMoveResult): void {
    if (!res.moved) {
      shakeMag = 3.5;
      host.sound.playWallBump();
      if (res.hitLockedGate) {
        const rem = state.keysTotal - state.keysCollected;
        syncUi(`Gate locked — collect ${rem} more Brass ${rem === 1 ? 'Key' : 'Keys'} first`);
      }
      return;
    }

    if (res.reachedExit) {
      state.elapsedMs = Math.max(3000, performance.now() - startTimeMs);
      host.sound.playComplete(MAZE_ACOUSTICS);
      const isBest = state.score > host.data.lanternMazeBest;
      if (isBest) {
        host.data.lanternMazeBest = state.score;
        host.onPersist();
      }
      host.celebrations.triggerVictoryBurst(['#14B8A6', '#FBBF24', '#38BDF8', '#10B981']);
      host.celebrations.showAchievement(
        isBest
          ? 'New Personal Best'
          : state.steps <= state.parSteps
            ? 'Perfect Par Run'
            : `Labyrinth ${state.level} Cleared`,
        `${state.steps} steps (Par ${state.parSteps}) · ${state.score} pts`,
        '#14B8A6',
      );
      syncUi();
      renderPostScore(state.score, state.elapsedMs);
    } else if (res.outOfOil) {
      shakeMag = 4.5;
      host.sound.playWallBump();
      if (state.score > host.data.lanternMazeBest) {
        host.data.lanternMazeBest = state.score;
        host.onPersist();
      }
      syncUi();
      if (state.score >= 12) {
        renderPostScore(state.score, Math.max(3000, performance.now() - startTimeMs));
      }
    } else if (res.unlockedGate) {
      host.sound.playGateUnlock();
      host.celebrations.triggerElementBurst(canvasFrame, ['#FBBF24', '#10B981', '#FFFFFF'], 22);
      host.celebrations.showAchievement('Exit Gate Unlocked', 'All Brass Keys collected — race to the exit', '#10B981');
      syncUi('All Brass Keys collected — Exit Gate unlocked!');
    } else if (res.pickedKey) {
      host.sound.playKeyPickup();
      host.celebrations.triggerElementBurst(canvasFrame, ['#FBBF24', '#F59E0B', '#FFFFFF'], 16);
      syncUi();
    } else if (res.warpedPortal) {
      visR = state.playerR;
      visC = state.playerC;
      host.sound.playPortalWarp();
      host.celebrations.triggerElementBurst(canvasFrame, ['#38BDF8', '#14B8A6', '#FBBF24'], 16);
      syncUi('Warped through linked Brass Portal');
    } else if (res.pickedOil) {
      host.sound.playOilRefill();
      host.celebrations.triggerElementBurst(canvasFrame, ['#F59E0B', '#FBBF24'], 12);
      syncUi('Oil Flask collected · +8 Lantern Oil');
    } else {
      host.sound.playStep(state.steps);
      syncUi();
    }
  }

  function handleMove(dir: Dir, glide: boolean): void {
    if (state.levelCleared || state.failed) return;
    host.sound.unlock();
    processMoveResult(moveMazePlayer(state, dir, glide));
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
    if (!state.lanternFog || state.peeking || state.levelCleared || state.failed) return;
    host.sound.unlock();
    host.sound.playOilRefill();
    state.peeksUsed += 1;
    state.peeking = true;
    syncUi('Lantern flared — keys & walls illuminated briefly…');
    clearPeekTimer();
    peekTimer = window.setTimeout(() => {
      peekTimer = null;
      state.peeking = false;
      syncUi();
    }, 2100);
  });

  dpad.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleMove(btn.dataset.dir as Dir, true);
    });
  });

  // Canvas swipe + direct corridor tap
  canvas.addEventListener('pointerdown', (e) => {
    if (state.levelCleared || state.failed) return;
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
    if (state.levelCleared || state.failed) return;
    const rect = canvas.getBoundingClientRect();
    const pad = 11;
    const inner = rect.width - pad * 2;
    const cellSize = inner / state.size;
    const c = Math.floor((e.clientX - rect.left - pad) / cellSize);
    const r = Math.floor((e.clientY - rect.top - pad) / cellSize);
    if (
      r >= 0 &&
      r < state.size &&
      c >= 0 &&
      c < state.size &&
      cellIndex(r, c, state.size) !== cellIndex(state.playerR, state.playerC, state.size)
    ) {
      host.sound.unlock();
      processMoveResult(moveMazeTowardCell(state, r, c));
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
  rafId = window.requestAnimationFrame(animLoop);

  return {
    element: wrap,
    cleanup: () => {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      clearPeekTimer();
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
