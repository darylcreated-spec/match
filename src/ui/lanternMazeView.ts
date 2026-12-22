import type { PersistedData } from '../types/game';
import type { SoundEngine } from '../audio/soundEngine';
import {
  createMarbleMazeState,
  MARBLE_LEVELS,
  stepMarblePhysics,
  type MarbleMazeState,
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

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function buildLanternMazeView(host: LanternMazeHost): LanternMazeView {
  const wrap = document.createElement('div');
  wrap.className = 'lm-wrap';

  let state: MarbleMazeState = createMarbleMazeState(1, 0);
  let rafId = 0;
  let lastFrameMs = 0;
  let destroyed = false;

  // Sensor & Input state
  let tiltSensorActive = false;
  let sensorTiltX = 0;
  let sensorTiltY = 0;
  let neutralBeta: number | null = null;
  let neutralGamma: number | null = null;

  // Pointer drag-to-tilt
  let dragging = false;
  let dragOrigin: { x: number; y: number } | null = null;
  let dragCurrent: { x: number; y: number } | null = null;
  let dragTiltX = 0;
  let dragTiltY = 0;

  // Keyboard & D-Pad continuous hold state
  const heldDirs = new Set<'N' | 'S' | 'E' | 'W'>();

  // Rate-limited audio & feedback timestamps
  let lastClackAt = 0;
  let lastWallAt = 0;
  let shakeMag = 0;
  let cachedCssSize = 0;
  let lastTimerText = '';

  // Top Controls (Phone Tilt Sensor + Recenter + Restart Level)
  const controlsBar = document.createElement('div');
  controlsBar.className = 'kc-controls';
  controlsBar.innerHTML = `
    <button type="button" class="pill-btn kc-twist-btn lm-tilt-btn" id="lm-tilt-btn" aria-pressed="false">
      <span>Enable Phone Tilt</span>
    </button>
    <button type="button" class="pill-btn" id="lm-recenter-btn" style="display:none;">Recenter Tilt</button>
    <button type="button" class="pill-btn" id="lm-retry-top-btn">Reset Level</button>
  `;
  wrap.appendChild(controlsBar);

  // Metric Strip: Level, Blockers, Time, Score
  const statsBar = document.createElement('div');
  statsBar.className = 'bg-stats gc-stats';
  statsBar.innerHTML = `
    <div class="bg-stat"><span class="stat-label">Level</span><span class="stat-value tabular" id="lm-level">1/8</span></div>
    <div class="bg-stat"><span class="stat-label">Blockers</span><span class="stat-value tabular" id="lm-blockers">1</span></div>
    <div class="bg-stat"><span class="stat-label">Time</span><span class="stat-value tabular" id="lm-time">0:00</span></div>
    <div class="bg-stat"><span class="stat-label">Score</span><span class="stat-value tabular" id="lm-score">0</span></div>
  `;
  wrap.appendChild(statsBar);

  const statusEl = document.createElement('div');
  statusEl.className = 'bg-status lm-status';
  wrap.appendChild(statusEl);

  // High-DPI 3D Marble Labyrinth Canvas Frame
  const canvasFrame = document.createElement('div');
  canvasFrame.className = 'lm-canvas-frame';
  const canvas = document.createElement('canvas');
  canvas.className = 'lm-canvas';
  canvas.setAttribute('aria-label', 'Marble Maze tilt-physics labyrinth');
  canvasFrame.appendChild(canvas);
  wrap.appendChild(canvasFrame);

  // Compact Legend
  const legendEl = document.createElement('div');
  legendEl.className = 'kc-legend lm-legend';
  legendEl.innerHTML = `
    <span class="kc-leg-item"><i class="lm-dot hero"></i>Your Marble</span>
    <span class="kc-leg-item"><i class="lm-dot blocker"></i>Blocker</span>
    <span class="kc-leg-item"><i class="lm-dot bumper"></i>Bumper</span>
    <span class="kc-leg-item"><i class="lm-dot trap"></i>Trap Pit</span>
    <span class="kc-leg-item"><i class="lm-dot exit"></i>Exit Hole</span>
  `;
  wrap.appendChild(legendEl);

  // Modern Circular Tactile Hold-to-Tilt SVG D-Pad
  const dpad = document.createElement('div');
  dpad.className = 'lm-dpad';
  dpad.innerHTML = `
    <button type="button" class="lm-dir-btn lm-up" data-dir="N" aria-label="Tilt up">${icons.chevronUp}</button>
    <div class="lm-dpad-mid">
      <button type="button" class="lm-dir-btn" data-dir="W" aria-label="Tilt left">${icons.chevronLeft}</button>
      <button type="button" class="lm-dir-btn" data-dir="S" aria-label="Tilt down">${icons.chevronDown}</button>
      <button type="button" class="lm-dir-btn" data-dir="E" aria-label="Tilt right">${icons.chevronRight}</button>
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
  const elBlockers = statsBar.querySelector('#lm-blockers')!;
  const elTime = statsBar.querySelector('#lm-time')!;
  const elScore = statsBar.querySelector('#lm-score')!;
  const tiltBtn = controlsBar.querySelector('#lm-tilt-btn') as HTMLButtonElement;
  const recenterBtn = controlsBar.querySelector('#lm-recenter-btn') as HTMLButtonElement;
  const retryTopBtn = controlsBar.querySelector('#lm-retry-top-btn') as HTMLButtonElement;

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

  function syncHud(): void {
    const activeBlockers = state.marbles.filter((m) => m.kind === 'blocker' && m.active).length;
    elLevel.textContent = `${state.level}/${MARBLE_LEVELS.length}`;
    elBlockers.textContent = String(activeBlockers);
    elScore.textContent = String(state.score);
    const tStr = formatElapsed(state.elapsedMs);
    if (tStr !== lastTimerText) {
      lastTimerText = tStr;
      elTime.textContent = tStr;
    }
  }

  function startLevel(level: number, carryScore: number): void {
    state = createMarbleMazeState(level, carryScore);
    heldDirs.clear();
    dragging = false;
    dragOrigin = null;
    dragCurrent = null;
    dragTiltX = 0;
    dragTiltY = 0;
    actionsEl.innerHTML = '';
    postBox.innerHTML = '';
    lastTimerText = '';
    const hasTraps = state.holes.some((h) => h.kind === 'trap');
    statusEl.textContent = hasTraps
      ? `Level ${state.level}: ${state.title} — Push blocker marbles aside or drop them into Trap Pits.`
      : `Level ${state.level}: ${state.title} — Tilt your phone, drag on the board, or use keys to roll into the green Exit Hole.`;
    syncHud();
  }

  function showTrapRetry(): void {
    actionsEl.innerHTML = '';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'pill-btn primary';
    retryBtn.textContent = `Retry Level ${state.level}`;
    retryBtn.addEventListener('click', () => {
      host.sound.unlock();
      startLevel(state.level, state.score);
    });
    actionsEl.appendChild(retryBtn);
  }

  function showLevelComplete(): void {
    actionsEl.innerHTML = '';
    const isFinal = state.level >= MARBLE_LEVELS.length;

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'pill-btn primary';
    nextBtn.textContent = isFinal ? 'Play Again from Level 1' : `Next · Level ${state.level + 1}`;
    nextBtn.addEventListener('click', () => {
      host.sound.unlock();
      if (isFinal) {
        startLevel(1, 0);
      } else {
        startLevel(state.level + 1, state.score);
      }
    });

    const ranksBtn = document.createElement('button');
    ranksBtn.type = 'button';
    ranksBtn.className = 'pill-btn';
    ranksBtn.textContent = 'Global Ranks';
    ranksBtn.addEventListener('click', () => host.onOpenMazeRanks());

    actionsEl.append(nextBtn, ranksBtn);
  }

  // Phone Orientation Handler (Gyroscope / Tilt)
  const onDeviceOrientation = (e: DeviceOrientationEvent): void => {
    if (!tiltSensorActive) return;
    const rawBeta = typeof e.beta === 'number' ? e.beta : null;
    const rawGamma = typeof e.gamma === 'number' ? e.gamma : null;
    if (rawBeta === null || rawGamma === null) return;

    if (neutralBeta === null || neutralGamma === null) {
      neutralBeta = clamp(rawBeta, -15, 65);
      neutralGamma = clamp(rawGamma, -20, 20);
    }

    const dGamma = rawGamma - neutralGamma;
    const dBeta = rawBeta - neutralBeta;
    const deadzone = 2.4;

    const gx = Math.abs(dGamma) < deadzone ? 0 : dGamma;
    const gy = Math.abs(dBeta) < deadzone ? 0 : dBeta;

    sensorTiltX = clamp(gx / 28, -1, 1);
    sensorTiltY = clamp(gy / 28, -1, 1);
  };

  const setTiltSensor = (enabled: boolean): void => {
    tiltSensorActive = enabled;
    tiltBtn.classList.toggle('active', enabled);
    tiltBtn.setAttribute('aria-pressed', String(enabled));
    tiltBtn.querySelector('span')!.textContent = enabled ? 'Phone Tilt: On' : 'Enable Phone Tilt';
    recenterBtn.style.display = enabled ? '' : 'none';
    if (enabled) {
      neutralBeta = null;
      neutralGamma = null;
      window.addEventListener('deviceorientation', onDeviceOrientation);
    } else {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      sensorTiltX = 0;
      sensorTiltY = 0;
    }
  };

  tiltBtn.addEventListener('click', async () => {
    host.sound.unlock();
    if (tiltSensorActive) {
      setTiltSensor(false);
      host.onToast('Phone tilt paused — drag or use keys anytime.');
      return;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      host.onToast('Motion sensor unavailable on this device — drag on the board or use keys.');
      return;
    }

    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      try {
        const perm = await DOE.requestPermission();
        if (perm !== 'granted') {
          host.onToast('Motion permission declined — drag on the board to tilt.');
          return;
        }
      } catch {
        host.onToast('Could not access motion sensor — drag on the board to tilt.');
        return;
      }
    }

    setTiltSensor(true);
    host.onToast('Phone tilt active — tilt gently to roll your marble.');
  });

  recenterBtn.addEventListener('click', () => {
    neutralBeta = null;
    neutralGamma = null;
    host.onToast('Neutral holding angle recalibrated.');
  });

  retryTopBtn.addEventListener('click', () => {
    host.sound.unlock();
    startLevel(state.level, state.score);
  });

  // Pointer drag-to-tilt directly on the board
  const updateDragTilt = (clientX: number, clientY: number) => {
    if (!dragOrigin) return;
    dragCurrent = { x: clientX, y: clientY };
    const dx = clientX - dragOrigin.x;
    const dy = clientY - dragOrigin.y;
    const maxPull = 76;
    dragTiltX = clamp(dx / maxPull, -1, 1);
    dragTiltY = clamp(dy / maxPull, -1, 1);
  };

  canvas.addEventListener('pointerdown', (e) => {
    host.sound.unlock();
    dragging = true;
    dragOrigin = { x: e.clientX, y: e.clientY };
    dragCurrent = { x: e.clientX, y: e.clientY };
    dragTiltX = 0;
    dragTiltY = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateDragTilt(e.clientX, e.clientY);
  });

  const endDrag = () => {
    dragging = false;
    dragOrigin = null;
    dragCurrent = null;
    dragTiltX = 0;
    dragTiltY = 0;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Hold-to-tilt D-Pad controls
  dpad.querySelectorAll<HTMLButtonElement>('.lm-dir-btn').forEach((btn) => {
    const dir = btn.dataset.dir as 'N' | 'S' | 'E' | 'W';
    const press = (e: Event) => {
      e.preventDefault();
      host.sound.unlock();
      heldDirs.add(dir);
      btn.classList.add('pressed');
    };
    const release = () => {
      heldDirs.delete(dir);
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  });

  // Smooth Keyboard Arrow / WASD controls
  const keyToDir = (key: string): 'N' | 'S' | 'E' | 'W' | null => {
    if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'N';
    if (key === 'ArrowDown' || key === 's' || key === 'S') return 'S';
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'W';
    if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'E';
    return null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const dir = keyToDir(e.key);
    if (!dir) return;
    e.preventDefault();
    host.sound.unlock();
    heldDirs.add(dir);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const dir = keyToDir(e.key);
    if (!dir) return;
    heldDirs.delete(dir);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function computeTargetTilt(): { tx: number; ty: number } {
    let tx = 0;
    let ty = 0;
    if (heldDirs.has('W')) tx -= 0.92;
    if (heldDirs.has('E')) tx += 0.92;
    if (heldDirs.has('N')) ty -= 0.92;
    if (heldDirs.has('S')) ty += 0.92;

    if (tx !== 0 || ty !== 0) {
      const mag = Math.hypot(tx, ty);
      if (mag > 1) {
        tx /= mag;
        ty /= mag;
      }
      return { tx, ty };
    }

    if (dragging) {
      return { tx: dragTiltX, ty: dragTiltY };
    }

    if (tiltSensorActive) {
      return { tx: sensorTiltX, ty: sensorTiltY };
    }

    return { tx: 0, ty: 0 };
  }

  function drawBoard(nowMs: number): void {
    const t = nowMs * 0.001;
    const cssSize = Math.min(356, Math.max(250, canvasFrame.clientWidth - 20 || 320));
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

    let sxOff = 0;
    let syOff = 0;
    if (shakeMag > 0.15) {
      sxOff = Math.sin(t * 72) * shakeMag;
      syOff = Math.cos(t * 58) * shakeMag * 0.65;
      shakeMag *= 0.82;
    } else {
      shakeMag = 0;
    }

    ctx.setTransform(dpr, 0, 0, dpr, sxOff * dpr, syOff * dpr);

    const pad = 12;
    const inner = cssSize - pad * 2;
    const toPx = (norm: number) => pad + norm * inner;
    const scalePx = (norm: number) => norm * inner;

    // 1. Sleek obsidian-slate board floor with tilt-responsive directional sheen
    const lightX = cssSize * (0.5 - state.tiltX * 0.35);
    const lightY = cssSize * (0.5 - state.tiltY * 0.35);
    const floorGrad = ctx.createRadialGradient(
      lightX,
      lightY,
      cssSize * 0.08,
      cssSize * 0.5,
      cssSize * 0.5,
      cssSize * 0.85,
    );
    floorGrad.addColorStop(0, '#1B2B4B');
    floorGrad.addColorStop(0.55, '#111C33');
    floorGrad.addColorStop(1, '#09101E');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-6, -6, cssSize + 12, cssSize + 12);

    // Subtle precision micro-grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = 1;
    const gridSteps = 10;
    for (let i = 0; i <= gridSteps; i++) {
      const p = pad + (inner * i) / gridSteps;
      ctx.beginPath();
      ctx.moveTo(p, pad);
      ctx.lineTo(p, pad + inner);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad, p);
      ctx.lineTo(pad + inner, p);
      ctx.stroke();
    }

    // Outer recessed tray border
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad - 1, pad - 1, inner + 2, inner + 2, 10);
    ctx.stroke();

    // 2. Holes (Exit Hole & Trap Pits)
    for (const h of state.holes) {
      const hx = toPx(h.x);
      const hy = toPx(h.y);
      const hr = scalePx(h.r);

      if (h.kind === 'exit') {
        const pulse = 1 + Math.sin(t * 3.8) * 0.07;
        // Soft emerald ambient beacon
        const glow = ctx.createRadialGradient(hx, hy, hr * 0.3, hx, hy, hr * 1.9 * pulse);
        glow.addColorStop(0, 'rgba(16, 185, 129, 0.48)');
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.9 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Deep concave exit socket
        const holeGrad = ctx.createRadialGradient(hx + hr * 0.15, hy + hr * 0.15, hr * 0.1, hx, hy, hr);
        holeGrad.addColorStop(0, '#020617');
        holeGrad.addColorStop(0.72, '#064E3B');
        holeGrad.addColorStop(1, '#10B981');
        ctx.fillStyle = holeGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();

        // Crisp emerald + gold rim ring
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.22, t * 0.8, t * 0.8 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.plugged) {
        // Trap Pit permanently plugged by a Blocker Marble (safe to roll across!)
        const capGrad = ctx.createRadialGradient(hx - hr * 0.25, hy - hr * 0.25, hr * 0.1, hx, hy, hr);
        capGrad.addColorStop(0, '#94A3B8');
        capGrad.addColorStop(0.65, '#475569');
        capGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 0.96, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Active open crimson Trap Pit
        const pitGrad = ctx.createRadialGradient(hx + hr * 0.12, hy + hr * 0.12, hr * 0.1, hx, hy, hr);
        pitGrad.addColorStop(0, '#020617');
        pitGrad.addColorStop(0.72, '#450A0A');
        pitGrad.addColorStop(1, '#EF4444');
        ctx.fillStyle = pitGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. Elevated 3D Architectural Walls with tilt-shifted shadows
    const shX = 2.5 + state.tiltX * 3.5;
    const shY = 3.2 + state.tiltY * 3.5;
    for (const w of state.walls) {
      const wx = toPx(w.x);
      const wy = toPx(w.y);
      const ww = scalePx(w.w);
      const wh = scalePx(w.h);
      const rad = Math.min(7, ww * 0.4, wh * 0.4);

      // Cast drop shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
      ctx.beginPath();
      ctx.roundRect(wx + shX, wy + shY, ww, wh, rad);
      ctx.fill();

      // Brushed slate-ceramic wall body
      const wallGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      wallGrad.addColorStop(0, '#64748B');
      wallGrad.addColorStop(0.45, '#475569');
      wallGrad.addColorStop(1, '#334155');
      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.roundRect(wx, wy, ww, wh, rad);
      ctx.fill();

      // Top highlight bevel
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(wx + 0.6, wy + 0.6, Math.max(1, ww - 1.2), Math.max(1, wh - 1.2), rad);
      ctx.stroke();
    }

    // 4. Brass Bumper Pegs
    for (const peg of state.bumpers) {
      const px = toPx(peg.x);
      const py = toPx(peg.y);
      const pr = scalePx(peg.r);

      if (peg.flash > 0.02) {
        ctx.fillStyle = `rgba(251, 191, 36, ${peg.flash * 0.45})`;
        ctx.beginPath();
        ctx.arc(px, py, pr * (1.45 + peg.flash * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.beginPath();
      ctx.arc(px + shX * 0.7, py + shY * 0.7, pr, 0, Math.PI * 2);
      ctx.fill();

      const pegGrad = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
      pegGrad.addColorStop(0, peg.flash > 0.2 ? '#FEF3C7' : '#FDE68A');
      pegGrad.addColorStop(0.55, '#F59E0B');
      pegGrad.addColorStop(1, '#92400E');
      ctx.fillStyle = pegGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Marbles (Blocker Marbles first, then Hero Marble on top)
    for (const m of state.marbles) {
      if (!m.active) continue;
      if (m.kind === 'hero' && state.fellInTrap) continue;

      const mx = toPx(m.x);
      const my = toPx(m.y);
      const sinkScale = m.kind === 'hero' && state.levelCleared ? Math.max(0.18, 1 - state.sinkProgress * 0.82) : 1;
      const mr = scalePx(m.r) * sinkScale;

      // Dynamic cast shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.56)';
      ctx.beginPath();
      ctx.arc(mx + shX * 0.85, my + shY * 0.85, mr * 0.98, 0, Math.PI * 2);
      ctx.fill();

      if (m.kind === 'blocker') {
        // Heavy Brushed Steel Blocker Marble
        const bGrad = ctx.createRadialGradient(mx - mr * 0.34, my - mr * 0.34, mr * 0.1, mx, my, mr);
        bGrad.addColorStop(0, '#E2E8F0');
        bGrad.addColorStop(0.38, '#94A3B8');
        bGrad.addColorStop(0.8, '#475569');
        bGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();

        // Dark inlaid industrial ring to distinguish from Hero
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
        ctx.lineWidth = Math.max(1.5, mr * 0.16);
        ctx.beginPath();
        ctx.arc(mx, my, mr * 0.55, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp specular glint
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(mx - mr * 0.32, my - mr * 0.34, mr * 0.22, mr * 0.13, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Glossy Coral-to-Gold Hero Marble
        const heroGlow = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 1.8);
        heroGlow.addColorStop(0, 'rgba(244, 63, 94, 0.42)');
        heroGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = heroGlow;
        ctx.beginPath();
        ctx.arc(mx, my, mr * 1.8, 0, Math.PI * 2);
        ctx.fill();

        const hGrad = ctx.createRadialGradient(mx - mr * 0.35, my - mr * 0.35, mr * 0.08, mx, my, mr);
        hGrad.addColorStop(0, '#FFF1F2');
        hGrad.addColorStop(0.28, '#FB7185');
        hGrad.addColorStop(0.68, '#E11D48');
        hGrad.addColorStop(1, '#881337');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();

        // Specular highlight dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.ellipse(mx - mr * 0.32, my - mr * 0.32, mr * 0.25, mr * 0.15, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Drag-to-tilt visual guide arrow while dragging
    if (dragging && dragOrigin && dragCurrent) {
      const rect = canvas.getBoundingClientRect();
      const ox = dragOrigin.x - rect.left;
      const oy = dragOrigin.y - rect.top;
      const cx = dragCurrent.x - rect.left;
      const cy = dragCurrent.y - rect.top;
      const dist = Math.hypot(cx - ox, cy - oy);
      if (dist > 6) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.88)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. Live Spirit-Level Tilt Indicator (top-right corner)
    const lvR = 13;
    const lvX = cssSize - pad - lvR - 6;
    const lvY = pad + lvR + 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(lvX, lvY, lvR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = Math.hypot(state.tiltX, state.tiltY) > 0.08 ? '#38BDF8' : '#64748B';
    ctx.beginPath();
    ctx.arc(lvX + state.tiltX * (lvR - 4.5), lvY + state.tiltY * (lvR - 4.5), 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function frame(nowMs: number): void {
    if (destroyed) return;
    if (lastFrameMs === 0) lastFrameMs = nowMs;
    const dtSec = Math.min(0.04, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    // Smoothly approach target tilt for tactile physical weight
    const { tx, ty } = computeTargetTilt();
    const smooth = Math.min(1, dtSec * 14);
    state.tiltX += (tx - state.tiltX) * smooth;
    state.tiltY += (ty - state.tiltY) * smooth;
    if (Math.abs(state.tiltX) < 0.004 && tx === 0) state.tiltX = 0;
    if (Math.abs(state.tiltY) < 0.004 && ty === 0) state.tiltY = 0;

    const ev = stepMarblePhysics(state, dtSec);

    if (ev.marbleClack > 0 && nowMs - lastClackAt > 85) {
      lastClackAt = nowMs;
      host.sound.playFlip(MAZE_ACOUSTICS);
    }
    if (ev.wallBump > 0.35 && nowMs - lastWallAt > 125) {
      lastWallAt = nowMs;
      shakeMag = Math.min(3.2, ev.wallBump * 2.8);
      host.sound.playWallBump();
    }
    if (ev.bumperHit) {
      host.sound.playKeyPickup();
    }
    if (ev.trapPlugged) {
      host.sound.playGateUnlock();
      host.celebrations.triggerElementBurst(canvasFrame, ['#10B981', '#38BDF8', '#94A3B8'], 16);
      host.celebrations.showAchievement(
        'Trap Pit Plugged',
        'Blocker marble sealed the hazard (+18 pts)',
        '#10B981',
      );
      statusEl.textContent = 'Trap pit sealed! You can now roll safely right over it.';
      syncHud();
    }
    if (ev.fellInTrap) {
      host.sound.playMismatch(MAZE_ACOUSTICS);
      shakeMag = 4.5;
      statusEl.textContent = 'Your marble fell into a trap pit — plug pits with blocker marbles or roll around them.';
      showTrapRetry();
    }
    if (ev.reachedExit) {
      host.sound.playComplete(MAZE_ACOUSTICS);
      host.celebrations.triggerVictoryBurst(['#10B981', '#F59E0B', '#F43F5E', '#38BDF8']);
      host.celebrations.showAchievement(
        `Level ${state.level} Cleared`,
        `${state.title} · Total Score ${state.score} pts`,
        '#10B981',
      );
      if (state.score > host.data.lanternMazeBest) {
        host.data.lanternMazeBest = state.score;
        host.onPersist();
      }
      statusEl.textContent = `Level ${state.level} cleared in ${formatElapsed(state.elapsedMs)}! Score: ${state.score} pts.`;
      syncHud();
      showLevelComplete();
      renderPostScore(state.score, state.elapsedMs);
    }

    syncHud();
    drawBoard(nowMs);
    rafId = window.requestAnimationFrame(frame);
  }

  startLevel(1, 0);
  rafId = window.requestAnimationFrame(frame);

  return {
    element: wrap,
    cleanup: () => {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      setTiltSensor(false);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
