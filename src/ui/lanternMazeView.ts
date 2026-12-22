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

interface CanvasSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TrailDot {
  x: number;
  y: number;
  life: number;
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

  // Visual FX state (sparks, bumper shockwaves, hero motion trail, marble roll phase)
  const sparks: CanvasSpark[] = [];
  const shockRings: ShockRing[] = [];
  const heroTrail: TrailDot[] = [];
  const rollAngle = new Map<number, { ax: number; ay: number }>();

  // Cached procedural tabletop surface (offscreen canvas for crisp 60fps performance)
  let boardTexCanvas: HTMLCanvasElement | null = null;
  let boardTexSize = 0;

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

  // Top Controls (Phone Tilt Sensor + Recenter + Reset Level)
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

  // High-DPI 3D Sculpted Tabletop Marble Canvas Frame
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

  function spawnSparks(
    normX: number,
    normY: number,
    colors: string[],
    count: number,
    speed = 0.28,
  ): void {
    if (host.data.settings.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.85);
      sparks.push({
        x: normX,
        y: normY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 1.4 + Math.random() * 1.9,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.28 + Math.random() * 0.22,
      });
    }
  }

  function spawnShockRing(normX: number, normY: number, color: string, maxR = 0.095): void {
    if (host.data.settings.reducedMotion) return;
    shockRings.push({
      x: normX,
      y: normY,
      r: 0.025,
      maxR,
      color,
      life: 0,
      maxLife: 0.34,
    });
  }

  /**
   * Builds a richly textured walnut-and-brass recessed tabletop surface once per
   * canvas resize so 60fps rendering stays silky smooth.
   */
  function ensureBoardTexture(cssSize: number, dpr: number): HTMLCanvasElement {
    const pxSize = Math.round(cssSize * dpr);
    if (boardTexCanvas && boardTexSize === pxSize) return boardTexCanvas;

    const tex = document.createElement('canvas');
    tex.width = pxSize;
    tex.height = pxSize;
    const tctx = tex.getContext('2d');
    if (!tctx) return tex;

    tctx.scale(dpr, dpr);

    const frameW = 14;
    const inner = cssSize - frameW * 2;

    // 1. Outer sculpted walnut mahogany frame
    const frameGrad = tctx.createLinearGradient(0, 0, cssSize, cssSize);
    frameGrad.addColorStop(0, '#5C3A21');
    frameGrad.addColorStop(0.5, '#3E2514');
    frameGrad.addColorStop(1, '#26150B');
    tctx.fillStyle = frameGrad;
    tctx.fillRect(0, 0, cssSize, cssSize);

    // Subtle brushed-brass miter lines & corner pins on outer frame
    tctx.strokeStyle = 'rgba(245, 208, 128, 0.35)';
    tctx.lineWidth = 1.1;
    tctx.beginPath();
    tctx.roundRect(2, 2, cssSize - 4, cssSize - 4, 12);
    tctx.stroke();

    const pinInset = 7;
    const pins: [number, number][] = [
      [pinInset, pinInset],
      [cssSize - pinInset, pinInset],
      [pinInset, cssSize - pinInset],
      [cssSize - pinInset, cssSize - pinInset],
    ];
    for (const [px, py] of pins) {
      const pGrad = tctx.createRadialGradient(px - 1, py - 1, 0.4, px, py, 3.2);
      pGrad.addColorStop(0, '#FEF3C7');
      pGrad.addColorStop(0.55, '#D97706');
      pGrad.addColorStop(1, '#78350F');
      tctx.fillStyle = pGrad;
      tctx.beginPath();
      tctx.arc(px, py, 2.7, 0, Math.PI * 2);
      tctx.fill();
    }

    // 2. Inner inlaid maple/birch parquet playing floor
    tctx.save();
    tctx.beginPath();
    tctx.roundRect(frameW, frameW, inner, inner, 8);
    tctx.clip();

    const floorBase = tctx.createLinearGradient(frameW, frameW, cssSize - frameW, cssSize - frameW);
    floorBase.addColorStop(0, '#DFC39D');
    floorBase.addColorStop(0.5, '#CFA97B');
    floorBase.addColorStop(1, '#BA8F5E');
    tctx.fillStyle = floorBase;
    tctx.fillRect(frameW, frameW, inner, inner);

    // Procedural fine woodgrain fibers (deterministic)
    for (let i = 0; i < 64; i++) {
      const y = frameW + (inner * i) / 64;
      const alpha = 0.032 + ((i * 19) % 7) * 0.008;
      tctx.strokeStyle = i % 2 === 0 ? `rgba(92, 54, 24, ${alpha})` : `rgba(255, 244, 224, ${alpha * 0.7})`;
      tctx.lineWidth = 1 + (i % 3) * 0.4;
      tctx.beginPath();
      tctx.moveTo(frameW, y);
      const wave = Math.sin(i * 0.65) * 4.5;
      tctx.bezierCurveTo(
        frameW + inner * 0.33,
        y + wave,
        frameW + inner * 0.66,
        y - wave,
        frameW + inner,
        y + Math.cos(i * 0.4) * 2,
      );
      tctx.stroke();
    }

    // Precision inlaid brass reference grid (10x10 fine inlay)
    tctx.strokeStyle = 'rgba(120, 72, 32, 0.14)';
    tctx.lineWidth = 0.85;
    for (let i = 1; i < 10; i++) {
      const p = frameW + (inner * i) / 10;
      tctx.beginPath();
      tctx.moveTo(p, frameW);
      tctx.lineTo(p, frameW + inner);
      tctx.stroke();
      tctx.beginPath();
      tctx.moveTo(frameW, p);
      tctx.lineTo(frameW + inner, p);
      tctx.stroke();
    }

    // Subtle inlaid center compass rosette medallion
    const cx = frameW + inner * 0.5;
    const cy = frameW + inner * 0.5;
    tctx.strokeStyle = 'rgba(120, 72, 32, 0.16)';
    tctx.lineWidth = 1.2;
    tctx.beginPath();
    tctx.arc(cx, cy, inner * 0.18, 0, Math.PI * 2);
    tctx.stroke();
    tctx.beginPath();
    tctx.arc(cx, cy, inner * 0.145, 0, Math.PI * 2);
    tctx.stroke();

    // Recessed inner cavity shadow cast by the raised walnut frame walls
    const topSh = tctx.createLinearGradient(0, frameW, 0, frameW + 14);
    topSh.addColorStop(0, 'rgba(28, 14, 5, 0.46)');
    topSh.addColorStop(1, 'rgba(28, 14, 5, 0)');
    tctx.fillStyle = topSh;
    tctx.fillRect(frameW, frameW, inner, 14);

    const leftSh = tctx.createLinearGradient(frameW, 0, frameW + 14, 0);
    leftSh.addColorStop(0, 'rgba(28, 14, 5, 0.36)');
    leftSh.addColorStop(1, 'rgba(28, 14, 5, 0)');
    tctx.fillStyle = leftSh;
    tctx.fillRect(frameW, frameW, 14, inner);

    const botSh = tctx.createLinearGradient(0, frameW + inner - 10, 0, frameW + inner);
    botSh.addColorStop(0, 'rgba(28, 14, 5, 0)');
    botSh.addColorStop(1, 'rgba(28, 14, 5, 0.24)');
    tctx.fillStyle = botSh;
    tctx.fillRect(frameW, frameW + inner - 10, inner, 10);

    const rightSh = tctx.createLinearGradient(frameW + inner - 10, 0, frameW + inner, 0);
    rightSh.addColorStop(0, 'rgba(28, 14, 5, 0)');
    rightSh.addColorStop(1, 'rgba(28, 14, 5, 0.22)');
    tctx.fillStyle = rightSh;
    tctx.fillRect(frameW + inner - 10, frameW, 10, inner);

    tctx.restore();

    // Crisp inner brass bezel lip around the cavity
    tctx.strokeStyle = 'rgba(245, 208, 128, 0.52)';
    tctx.lineWidth = 1.5;
    tctx.beginPath();
    tctx.roundRect(frameW - 0.5, frameW - 0.5, inner + 1, inner + 1, 8.5);
    tctx.stroke();

    boardTexCanvas = tex;
    boardTexSize = pxSize;
    return tex;
  }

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
    sparks.length = 0;
    shockRings.length = 0;
    heroTrail.length = 0;
    rollAngle.clear();
    actionsEl.innerHTML = '';
    postBox.innerHTML = '';
    lastTimerText = '';
    const hasTraps = state.holes.some((h) => h.kind === 'trap');
    statusEl.textContent = hasTraps
      ? `Level ${state.level}: ${state.title} — Push steel blockers aside or drop them into Trap Pits.`
      : `Level ${state.level}: ${state.title} — Tilt your phone, drag on the board, or use keys to roll into the Exit Hole.`;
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
    const maxPull = 74;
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

  function drawBoard(nowMs: number, dtSec: number): void {
    const t = nowMs * 0.001;
    const cssSize = Math.min(358, Math.max(254, canvasFrame.clientWidth - 20 || 324));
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

    const frameW = 14;
    const inner = cssSize - frameW * 2;
    const toPx = (norm: number) => frameW + norm * inner;
    const scalePx = (norm: number) => norm * inner;

    // 1. Blit cached sculpted walnut-and-maple tabletop texture
    const tex = ensureBoardTexture(cssSize, dpr);
    ctx.drawImage(tex, 0, 0, cssSize, cssSize);

    // Dynamic overhead studio spotlight sheen that glides with board tilt
    const spotX = cssSize * (0.42 - state.tiltX * 0.32);
    const spotY = cssSize * (0.36 - state.tiltY * 0.32);
    const sheen = ctx.createRadialGradient(spotX, spotY, cssSize * 0.05, spotX, spotY, cssSize * 0.68);
    sheen.addColorStop(0, 'rgba(255, 250, 235, 0.24)');
    sheen.addColorStop(0.55, 'rgba(255, 245, 220, 0.05)');
    sheen.addColorStop(1, 'rgba(20, 10, 2, 0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(frameW, frameW, inner, inner);

    // 2. Sculpted Recessed Holes (Exit Hole & Trap Pits)
    for (const h of state.holes) {
      const hx = toPx(h.x);
      const hy = toPx(h.y);
      const hr = scalePx(h.r);

      if (h.kind === 'exit') {
        const pulse = 1 + Math.sin(t * 3.4) * 0.06;

        // Warm emerald ambient halo on the wood floor
        const aura = ctx.createRadialGradient(hx, hy, hr * 0.5, hx, hy, hr * 1.95 * pulse);
        aura.addColorStop(0, 'rgba(16, 185, 129, 0.36)');
        aura.addColorStop(0.6, 'rgba(52, 211, 153, 0.12)');
        aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.95 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Raised machined brass bezel collar around the Exit Hole
        const brassRim = ctx.createLinearGradient(hx - hr, hy - hr, hx + hr, hy + hr);
        brassRim.addColorStop(0, '#FEF08A');
        brassRim.addColorStop(0.45, '#D97706');
        brassRim.addColorStop(1, '#78350F');
        ctx.fillStyle = brassRim;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // Deep concave emerald well
        const wellGrad = ctx.createRadialGradient(hx + hr * 0.2, hy + hr * 0.22, hr * 0.08, hx, hy, hr);
        wellGrad.addColorStop(0, '#02120E');
        wellGrad.addColorStop(0.62, '#064E3B');
        wellGrad.addColorStop(0.88, '#10B981');
        wellGrad.addColorStop(1, '#047857');
        ctx.fillStyle = wellGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 0.98, 0, Math.PI * 2);
        ctx.fill();

        // Rotating inner golden target ticks
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(t * 0.9);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, hr * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Glowing center diamond beacon
        ctx.fillStyle = '#6EE7B7';
        ctx.beginPath();
        ctx.moveTo(hx, hy - hr * 0.28);
        ctx.lineTo(hx + hr * 0.22, hy);
        ctx.lineTo(hx, hy + hr * 0.28);
        ctx.lineTo(hx - hr * 0.22, hy);
        ctx.closePath();
        ctx.fill();
      } else if (h.plugged) {
        // Trap Pit permanently plugged by a recessed steel Blocker Marble
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.12, 0, Math.PI * 2);
        ctx.fill();

        const capGrad = ctx.createRadialGradient(hx - hr * 0.3, hy - hr * 0.3, hr * 0.08, hx, hy, hr * 0.95);
        capGrad.addColorStop(0, '#CBD5E1');
        capGrad.addColorStop(0.55, '#64748B');
        capGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 0.94, 0, Math.PI * 2);
        ctx.fill();

        // Emerald locked-safe seal ring
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.04, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Active open iron-rimmed crimson Trap Pit
        const ironCollar = ctx.createLinearGradient(hx - hr, hy - hr, hx + hr, hy + hr);
        ironCollar.addColorStop(0, '#991B1B');
        ironCollar.addColorStop(0.5, '#450A0A');
        ironCollar.addColorStop(1, '#1C1917');
        ctx.fillStyle = ironCollar;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.15, 0, Math.PI * 2);
        ctx.fill();

        const pitGrad = ctx.createRadialGradient(hx + hr * 0.2, hy + hr * 0.22, hr * 0.1, hx, hy, hr);
        pitGrad.addColorStop(0, '#090202');
        pitGrad.addColorStop(0.68, '#2C0606');
        pitGrad.addColorStop(0.92, '#B91C1C');
        pitGrad.addColorStop(1, '#EF4444');
        ctx.fillStyle = pitGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 0.96, 0, Math.PI * 2);
        ctx.fill();

        // Subtle danger ring ticks
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(hx, hy, hr * 1.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 3. True Pseudo-3D Extruded Hardwood & Brass-Capped Architectural Walls
    const shX = 3.2 + state.tiltX * 4.2;
    const shY = 4.5 + state.tiltY * 4.2;
    const wallLift = 3.2;

    for (const w of state.walls) {
      const wx = toPx(w.x);
      const wy = toPx(w.y);
      const ww = scalePx(w.w);
      const wh = scalePx(w.h);
      const rad = Math.min(6, ww * 0.36, wh * 0.36);

      // Soft cast shadow on the maple floor
      ctx.fillStyle = 'rgba(38, 18, 6, 0.36)';
      ctx.beginPath();
      ctx.roundRect(wx + shX, wy + shY, ww, wh, rad);
      ctx.fill();

      // Extruded 3D dark-walnut side base (gives physical block thickness)
      ctx.fillStyle = '#2B180C';
      ctx.beginPath();
      ctx.roundRect(wx, wy + 1.5, ww, wh + wallLift * 0.55, rad);
      ctx.fill();

      // Sculpted rich walnut top face
      const topGrad = ctx.createLinearGradient(wx, wy - wallLift * 0.5, wx, wy + wh);
      topGrad.addColorStop(0, '#784C2C');
      topGrad.addColorStop(0.42, '#57341C');
      topGrad.addColorStop(1, '#3B2211');
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.roundRect(wx, wy - wallLift * 0.45, ww, wh, rad);
      ctx.fill();

      // Inlaid brushed-brass top ridge highlight
      ctx.strokeStyle = 'rgba(253, 224, 150, 0.46)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(wx + 0.8, wy - wallLift * 0.45 + 0.8, Math.max(1, ww - 1.6), Math.max(1, wh - 1.6), Math.max(1, rad - 0.5));
      ctx.stroke();

      // Tiny decorative brass end rivets on longer walls
      if (ww > wh * 2.1 || wh > ww * 2.1) {
        const horiz = ww > wh;
        const inset = Math.min(ww, wh) * 0.5;
        const r1x = horiz ? wx + inset : wx + ww * 0.5;
        const r1y = horiz ? wy - wallLift * 0.45 + wh * 0.5 : wy - wallLift * 0.45 + inset;
        const r2x = horiz ? wx + ww - inset : wx + ww * 0.5;
        const r2y = horiz ? wy - wallLift * 0.45 + wh * 0.5 : wy - wallLift * 0.45 + wh - inset;
        ctx.fillStyle = 'rgba(245, 208, 128, 0.65)';
        ctx.beginPath();
        ctx.arc(r1x, r1y, 1.7, 0, Math.PI * 2);
        ctx.arc(r2x, r2y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Machined Brass Bumper Pegs with Rubberized Ring & Flash Glow
    for (const peg of state.bumpers) {
      const px = toPx(peg.x);
      const py = toPx(peg.y);
      const pr = scalePx(peg.r);

      if (peg.flash > 0.02) {
        ctx.fillStyle = `rgba(251, 191, 36, ${peg.flash * 0.5})`;
        ctx.beginPath();
        ctx.arc(px, py, pr * (1.55 + peg.flash * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      // Grounded cast shadow
      ctx.fillStyle = 'rgba(38, 18, 6, 0.42)';
      ctx.beginPath();
      ctx.arc(px + shX * 0.65, py + shY * 0.65, pr * 1.04, 0, Math.PI * 2);
      ctx.fill();

      // Outer dark rubberized bumper cushion
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(px, py, pr * 1.03, 0, Math.PI * 2);
      ctx.fill();

      // Domed solid brass cap
      const pegGrad = ctx.createRadialGradient(px - pr * 0.32, py - pr * 0.32, pr * 0.08, px, py, pr * 0.88);
      pegGrad.addColorStop(0, peg.flash > 0.2 ? '#FFFFFF' : '#FEF3C7');
      pegGrad.addColorStop(0.45, '#F59E0B');
      pegGrad.addColorStop(0.85, '#B45309');
      pegGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = pegGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr * 0.86, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Subtle Hero Marble Motion Trail
    for (let i = heroTrail.length - 1; i >= 0; i--) {
      const td = heroTrail[i];
      td.life -= dtSec * 3.8;
      if (td.life <= 0) {
        heroTrail.splice(i, 1);
        continue;
      }
      const tx = toPx(td.x);
      const ty = toPx(td.y);
      const tr = scalePx(0.024) * td.life;
      ctx.fillStyle = `rgba(244, 63, 94, ${td.life * 0.24})`;
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Photorealistic 3D Marbles (Chrome-Steel Blockers + Ruby-Glass Hero Marble)
    for (const m of state.marbles) {
      if (!m.active) continue;
      if (m.kind === 'hero' && state.fellInTrap) continue;

      // Track cumulative rolling angle for subtle internal surface rotation
      let rot = rollAngle.get(m.id);
      if (!rot) {
        rot = { ax: 0, ay: 0 };
        rollAngle.set(m.id, rot);
      }
      rot.ax += (m.vx * dtSec) / m.r;
      rot.ay += (m.vy * dtSec) / m.r;

      const mx = toPx(m.x);
      const my = toPx(m.y);
      const sinkScale = m.kind === 'hero' && state.levelCleared ? Math.max(0.16, 1 - state.sinkProgress * 0.84) : 1;
      const mr = scalePx(m.r) * sinkScale;

      // Grounded directional drop shadow + contact ambient occlusion
      ctx.fillStyle = 'rgba(32, 15, 4, 0.44)';
      ctx.beginPath();
      ctx.ellipse(mx + shX * 0.78, my + shY * 0.78, mr * 1.02, mr * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(20, 10, 2, 0.34)';
      ctx.beginPath();
      ctx.arc(mx + 1, my + 1.5, mr * 0.96, 0, Math.PI * 2);
      ctx.fill();

      if (m.kind === 'blocker') {
        // Heavy Machined Chrome-Steel Ball Bearing
        const bGrad = ctx.createRadialGradient(mx - mr * 0.34, my - mr * 0.36, mr * 0.06, mx, my, mr);
        bGrad.addColorStop(0, '#FFFFFF');
        bGrad.addColorStop(0.22, '#E2E8F0');
        bGrad.addColorStop(0.52, '#64748B');
        bGrad.addColorStop(0.78, '#1E293B');
        bGrad.addColorStop(0.94, '#475569'); // subtle warm wood bounce rim
        bGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();

        // Subtle rolling machined equatorial groove & brass rivet mark
        const offX = Math.sin(rot.ax) * mr * 0.32;
        const offY = Math.sin(rot.ay) * mr * 0.32;
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, mr * 0.95, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
        ctx.lineWidth = Math.max(1.4, mr * 0.14);
        ctx.beginPath();
        ctx.arc(mx + offX * 0.5, my + offY * 0.5, mr * 0.56, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(245, 208, 128, 0.65)';
        ctx.beginPath();
        ctx.arc(mx + offX, my + offY, mr * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Studio softbox top-left specular highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.ellipse(mx - mr * 0.33, my - mr * 0.34, mr * 0.25, mr * 0.14, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Radiant 3D Ruby-Amber Cat's-Eye Glass Hero Marble
        // Colored glass caustic focal spot inside the shadow!
        ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
        ctx.beginPath();
        ctx.arc(mx + shX * 0.52, my + shY * 0.52, mr * 0.54, 0, Math.PI * 2);
        ctx.fill();

        const hGrad = ctx.createRadialGradient(mx - mr * 0.34, my - mr * 0.36, mr * 0.06, mx, my, mr);
        hGrad.addColorStop(0, '#FFF1F2');
        hGrad.addColorStop(0.24, '#FB7185');
        hGrad.addColorStop(0.58, '#E11D48');
        hGrad.addColorStop(0.86, '#9F1239');
        hGrad.addColorStop(1, '#4C0519');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();

        // Swirling golden cat's-eye ribbon inside the glass sphere (rolls with movement!)
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, mr * 0.92, 0, Math.PI * 2);
        ctx.clip();
        const swirlX = Math.sin(rot.ax * 0.8) * mr * 0.38;
        const swirlY = Math.sin(rot.ay * 0.8) * mr * 0.38;
        const coreGrad = ctx.createLinearGradient(
          mx - mr + swirlX,
          my - mr + swirlY,
          mx + mr + swirlX,
          my + mr + swirlY,
        );
        coreGrad.addColorStop(0, 'rgba(253, 224, 71, 0)');
        coreGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.62)');
        coreGrad.addColorStop(0.58, 'rgba(255, 255, 255, 0.52)');
        coreGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.ellipse(mx + swirlX * 0.45, my + swirlY * 0.45, mr * 0.78, mr * 0.28, Math.PI / 4 + rot.ax * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp translucent bottom-right rim caustic crescent
        ctx.strokeStyle = 'rgba(253, 164, 175, 0.68)';
        ctx.lineWidth = Math.max(1.2, mr * 0.12);
        ctx.beginPath();
        ctx.arc(mx, my, mr * 0.78, 0.15, 1.35);
        ctx.stroke();

        // Primary studio specular highlight + secondary pin highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.ellipse(mx - mr * 0.33, my - mr * 0.33, mr * 0.27, mr * 0.15, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(mx - mr * 0.12, my - mr * 0.48, mr * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. In-Canvas Shockwave Rings & Metallic Collision Sparks
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.life += dtSec;
      if (sr.life >= sr.maxLife) {
        shockRings.splice(i, 1);
        continue;
      }
      const p = sr.life / sr.maxLife;
      const rad = scalePx(sr.r + (sr.maxR - sr.r) * (1 - Math.pow(1 - p, 2)));
      ctx.strokeStyle = sr.color;
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.lineWidth = 2.2 * (1 - p) + 0.6;
      ctx.beginPath();
      ctx.arc(toPx(sr.x), toPx(sr.y), rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life += dtSec;
      if (sp.life >= sp.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dtSec;
      sp.y += sp.vy * dtSec;
      sp.vx *= 0.92;
      sp.vy *= 0.92;
      const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(toPx(sp.x), toPx(sp.y), sp.r * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 8. Drag-to-tilt luminous vector guide while dragging
    if (dragging && dragOrigin && dragCurrent) {
      const rect = canvas.getBoundingClientRect();
      const ox = dragOrigin.x - rect.left;
      const oy = dragOrigin.y - rect.top;
      const cx = dragCurrent.x - rect.left;
      const cy = dragCurrent.y - rect.top;
      const dist = Math.hypot(cx - ox, cy - oy);
      if (dist > 6) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.fillStyle = '#F43F5E';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 9. Brass-Bezel Liquid Spirit-Level Tilt Gauge (top-right corner)
    const lvR = 14;
    const lvX = cssSize - frameW - lvR - 6;
    const lvY = frameW + lvR + 6;

    const bezelGrad = ctx.createLinearGradient(lvX - lvR, lvY - lvR, lvX + lvR, lvY + lvR);
    bezelGrad.addColorStop(0, '#FEF08A');
    bezelGrad.addColorStop(0.5, '#D97706');
    bezelGrad.addColorStop(1, '#78350F');
    ctx.fillStyle = bezelGrad;
    ctx.beginPath();
    ctx.arc(lvX, lvY, lvR + 1.8, 0, Math.PI * 2);
    ctx.fill();

    const glassGrad = ctx.createRadialGradient(lvX - 3, lvY - 3, 2, lvX, lvY, lvR);
    glassGrad.addColorStop(0, '#0F766E');
    glassGrad.addColorStop(0.75, '#134E4A');
    glassGrad.addColorStop(1, '#042F2E');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.arc(lvX, lvY, lvR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle target crosshairs
    ctx.strokeStyle = 'rgba(204, 251, 241, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(lvX - lvR + 3, lvY);
    ctx.lineTo(lvX + lvR - 3, lvY);
    ctx.moveTo(lvX, lvY - lvR + 3);
    ctx.lineTo(lvX, lvY + lvR - 3);
    ctx.stroke();

    // Glowing air bubble
    const bx = lvX + state.tiltX * (lvR - 4.5);
    const by = lvY + state.tiltY * (lvR - 4.5);
    ctx.fillStyle = Math.hypot(state.tiltX, state.tiltY) > 0.08 ? '#5EEAD4' : '#99F6E4';
    ctx.beginPath();
    ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(bx - 1.1, by - 1.1, 1.2, 0, Math.PI * 2);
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

    // Emit subtle motion trail behind fast-moving Hero Marble
    const hero = state.marbles[0];
    if (!state.levelCleared && !state.fellInTrap && Math.hypot(hero.vx, hero.vy) > 0.24) {
      if (heroTrail.length === 0 || Math.hypot(hero.x - heroTrail[heroTrail.length - 1].x, hero.y - heroTrail[heroTrail.length - 1].y) > 0.016) {
        heroTrail.push({ x: hero.x, y: hero.y, life: 1 });
        if (heroTrail.length > 12) heroTrail.shift();
      }
    }

    if (ev.marbleClack > 0 && nowMs - lastClackAt > 85) {
      lastClackAt = nowMs;
      host.sound.playFlip(MAZE_ACOUSTICS);
      spawnSparks(hero.x, hero.y, ['#FEF08A', '#FFFFFF', '#CBD5E1'], 7, 0.26);
    }
    if (ev.wallBump > 0.35 && nowMs - lastWallAt > 125) {
      lastWallAt = nowMs;
      shakeMag = Math.min(3.0, ev.wallBump * 2.5);
      host.sound.playWallBump();
    }
    if (ev.bumperHit) {
      host.sound.playKeyPickup();
      const litPeg = state.bumpers.find((p) => p.flash > 0.8);
      if (litPeg) {
        spawnShockRing(litPeg.x, litPeg.y, '#FBBF24', 0.095);
        spawnSparks(litPeg.x, litPeg.y, ['#FEF08A', '#F59E0B', '#FFFFFF'], 10, 0.34);
      }
    }
    if (ev.trapPlugged) {
      host.sound.playGateUnlock();
      const plugged = state.holes.find((h) => h.kind === 'trap' && h.plugged);
      if (plugged) {
        spawnShockRing(plugged.x, plugged.y, '#10B981', 0.11);
        spawnSparks(plugged.x, plugged.y, ['#34D399', '#FEF08A', '#E2E8F0'], 14, 0.32);
      }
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
      const exit = state.holes[0];
      spawnShockRing(exit.x, exit.y, '#34D399', 0.14);
      spawnSparks(exit.x, exit.y, ['#34D399', '#FEF08A', '#FB7185', '#FFFFFF'], 18, 0.38);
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
    drawBoard(nowMs, dtSec);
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
