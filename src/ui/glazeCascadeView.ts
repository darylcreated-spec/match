import type { PersistedData } from '../types/game';
import type { SoundEngine } from '../audio/soundEngine';
import {
  areAdjacent,
  BOARD_SIZE,
  createGlazeCascadeState,
  GLAZE_META,
  performCascadeSwap,
  type CascadeCell,
  type GlazeCascadeState,
  type GlazeKind,
  type SpecialKind,
} from '../game/glazeCascade';
import {
  isLeaderboardConfigured,
  sanitizePlayerName,
  submitBrainGameScore,
  type BrainGameId,
} from '../services/leaderboard';
import { STAGES } from '../themes';
import { icons } from './icons';
import type { CelebrationEngine } from './celebrations';

export interface GlazeCascadeHost {
  data: PersistedData;
  sound: SoundEngine;
  celebrations: CelebrationEngine;
  onPersist: () => void;
  onToast: (msg: string) => void;
  onSavePlayerName: (name: string) => void;
  onOpenRanks: (gameId: BrainGameId) => void;
}

export interface GlazeCascadeView {
  element: HTMLElement;
  cleanup: () => void;
}

const CASCADE_ACOUSTICS = STAGES[0].acoustics;

function motifSvg(kind: GlazeKind, special: SpecialKind): string {
  if (special === 'prism') {
    return `<svg viewBox="0 0 28 28" class="gc-svg" aria-hidden="true">
      <circle cx="14" cy="14" r="10.5" fill="#1E3352" stroke="#F0C85B" stroke-width="2"/>
      <path d="M14 5 L16.8 11.2 L23 14 L16.8 16.8 L14 23 L11.2 16.8 L5 14 L11.2 11.2 Z" fill="#F0C85B"/>
      <circle cx="14" cy="14" r="2.8" fill="#E0534A"/>
    </svg>`;
  }

  let body = '';
  switch (kind) {
    case 0: // Holly Ruby rosette
      body = `<circle cx="14" cy="14" r="7.5" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d="M14 6.5V21.5M6.5 14H21.5M8.7 8.7L19.3 19.3M19.3 8.7L8.7 19.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="14" cy="14" r="2.5" fill="currentColor"/>`;
      break;
    case 1: // Pine Emerald cypress
      body = `<path d="M14 5.5L20 13H16.8L21 19H7L11.2 13H8Z" fill="currentColor"/>
        <rect x="12.7" y="19" width="2.6" height="3.2" rx="0.7" fill="currentColor"/>`;
      break;
    case 2: // Antique Amber sunburst
      body = `<circle cx="14" cy="14" r="5" fill="currentColor"/>
        <path d="M14 4.5V7.2M14 20.8V23.5M4.5 14H7.2M20.8 14H23.5M7.3 7.3L9.2 9.2M18.8 18.8L20.7 20.7M20.7 7.3L18.8 9.2M9.2 18.8L7.3 20.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
      break;
    case 3: // Kiln Cobalt compass diamond
      body = `<path d="M14 5L22 14L14 23L6 14Z" stroke="currentColor" stroke-width="1.8" fill="none"/>
        <path d="M14 9L18 14L14 19L10 14Z" fill="currentColor"/>`;
      break;
    case 4: // Mulberry Plum trefoil
      body = `<circle cx="14" cy="9.5" r="3.6" fill="currentColor"/>
        <circle cx="9.8" cy="16.5" r="3.6" fill="currentColor"/>
        <circle cx="18.2" cy="16.5" r="3.6" fill="currentColor"/>
        <circle cx="14" cy="14" r="1.8" fill="currentColor"/>`;
      break;
    case 5: // Frost Ivory snowflake
      body = `<path d="M14 5V23M6.2 9.5L21.8 18.5M21.8 9.5L6.2 18.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="14" cy="14" r="2.2" fill="currentColor"/>`;
      break;
  }

  let overlay = '';
  if (special === 'lineH') {
    overlay = `<path d="M3 14H25M6 11L3 14L6 17M22 11L25 14L22 17" stroke="#F6D169" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  } else if (special === 'lineV') {
    overlay = `<path d="M14 3V25M11 6L14 3L17 6M11 22L14 25L17 22" stroke="#F6D169" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  } else if (special === 'burst') {
    overlay = `<circle cx="14" cy="14" r="11" stroke="#F6D169" stroke-width="2.2" stroke-dasharray="3.2 2.2" fill="none"/>`;
  }

  return `<svg viewBox="0 0 28 28" class="gc-svg" aria-hidden="true">${body}${overlay}</svg>`;
}

export function buildGlazeCascadeView(host: GlazeCascadeHost): GlazeCascadeView {
  const wrap = document.createElement('div');
  wrap.className = 'gc-wrap';

  let state: GlazeCascadeState;
  let glanceTimer: number | null = null;
  let dragStart: { idx: number; x: number; y: number } | null = null;
  let invalidPair: [number, number] | null = null;
  let invalidTimer: number | null = null;
  let isAnimating = false;
  const animTimers = new Set<number>();

  const scheduleAnim = (fn: () => void, ms: number): void => {
    const id = window.setTimeout(() => {
      animTimers.delete(id);
      fn();
    }, ms);
    animTimers.add(id);
  };

  const clearTimers = () => {
    if (glanceTimer !== null) {
      window.clearTimeout(glanceTimer);
      glanceTimer = null;
    }
    if (invalidTimer !== null) {
      window.clearTimeout(invalidTimer);
      invalidTimer = null;
    }
    for (const id of animTimers) window.clearTimeout(id);
    animTimers.clear();
    isAnimating = false;
  };

  // Top stats strip
  const statsBar = document.createElement('div');
  statsBar.className = 'bg-stats gc-stats';
  statsBar.innerHTML = `
    <div class="bg-stat"><span class="stat-label">Level</span><span class="stat-value tabular" id="gc-level">1</span></div>
    <div class="bg-stat"><span class="stat-label">Frost</span><span class="stat-value tabular" id="gc-frost">9</span></div>
    <div class="bg-stat"><span class="stat-label">Moves</span><span class="stat-value tabular" id="gc-moves">22</span></div>
    <div class="bg-stat"><span class="stat-label">Score</span><span class="stat-value tabular" id="gc-score">0</span></div>
  `;
  wrap.appendChild(statsBar);

  const statusEl = document.createElement('div');
  statusEl.className = 'bg-status gc-status';
  wrap.appendChild(statusEl);

  // 7x7 Ceramic Match-3 Tray + Shatter Particle Layer
  const boardStage = document.createElement('div');
  boardStage.className = 'gc-board-stage';
  const gridEl = document.createElement('div');
  gridEl.className = 'gc-grid';
  const shardLayer = document.createElement('div');
  shardLayer.className = 'gc-shard-layer';
  shardLayer.setAttribute('aria-hidden', 'true');
  boardStage.append(gridEl, shardLayer);
  wrap.appendChild(boardStage);

  // Compact power legend
  const legendEl = document.createElement('div');
  legendEl.className = 'kc-legend gc-legend';
  legendEl.innerHTML = `
    <span class="kc-leg-item"><strong>4</strong> Line</span>
    <span class="kc-leg-item"><strong>L/T</strong> 3×3 Burst</span>
    <span class="kc-leg-item"><strong>5</strong> Wild Seal</span>
    <span class="kc-leg-item"><strong>3×</strong> Recall Gold</span>
  `;
  wrap.appendChild(legendEl);

  const actionsEl = document.createElement('div');
  actionsEl.className = 'bg-actions';
  wrap.appendChild(actionsEl);

  const postBox = document.createElement('div');
  postBox.className = 'bg-post-wrap';
  wrap.appendChild(postBox);

  const elLevel = statsBar.querySelector('#gc-level')!;
  const elFrost = statsBar.querySelector('#gc-frost')!;
  const elMoves = statsBar.querySelector('#gc-moves')!;
  const elScore = statsBar.querySelector('#gc-score')!;

  function renderPostScore(score: number): void {
    postBox.innerHTML = '';
    if (score < 1 || !isLeaderboardConfigured()) return;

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

      const res = await submitBrainGameScore({
        playerName: clean,
        gameId: 'glaze_flip',
        score,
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
        link.addEventListener('click', () => host.onOpenRanks('glaze_flip'));
        note.append(span, link);
      } else if (res.status === 'offline') {
        postBtn.disabled = false;
        postBtn.textContent = 'List Score';
        note.textContent = 'Offline — reconnect to list your score.';
      } else {
        postBtn.disabled = false;
        postBtn.textContent = 'List Score';
        note.textContent = res.message ?? 'Could not list score.';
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

  function startLevel(level: number, carryScore: number): void {
    clearTimers();
    postBox.innerHTML = '';
    invalidPair = null;
    state = createGlazeCascadeState(level, carryScore);
    render('Memorize the 3 gilded 3× Recall tiles…');
    glanceTimer = window.setTimeout(() => {
      glanceTimer = null;
      state.peekingRecall = false;
      render(`Level ${state.level} — swap adjacent tiles to clear all frosted sockets`);
    }, 2800);
  }

  function spawnFloatingScore(indices: number[], text: string, isGold: boolean): void {
    const stageRect = boardStage.getBoundingClientRect();
    const tiles = gridEl.querySelectorAll<HTMLButtonElement>('.gc-tile');
    if (stageRect.width === 0 || indices.length === 0) return;

    let sumX = 0;
    let sumY = 0;
    let count = 0;
    for (const idx of indices) {
      const el = tiles[idx];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      sumX += r.left - stageRect.left + r.width / 2;
      sumY += r.top - stageRect.top + r.height / 2;
      count++;
    }
    if (count === 0) return;

    const pop = document.createElement('div');
    pop.className = `gc-float-score${isGold ? ' gold' : ''}`;
    pop.textContent = text;
    pop.style.left = `${(sumX / count).toFixed(1)}px`;
    pop.style.top = `${(sumY / count).toFixed(1)}px`;
    shardLayer.appendChild(pop);
    scheduleAnim(() => pop.remove(), 760);
  }

  function spawnShatterShards(indices: number[], boardSnapshot: CascadeCell[]): void {
    const stageRect = boardStage.getBoundingClientRect();
    const tiles = gridEl.querySelectorAll<HTMLButtonElement>('.gc-tile');
    if (stageRect.width === 0) return;

    for (const idx of indices) {
      const tileEl = tiles[idx];
      const cell = boardSnapshot[idx];
      if (!tileEl || !cell) continue;
      const meta = GLAZE_META[cell.kind];
      const r = tileEl.getBoundingClientRect();
      const cx = r.left - stageRect.left + r.width / 2;
      const cy = r.top - stageRect.top + r.height / 2;

      const shardCount = cell.frost > 0 ? 9 : 7;
      for (let s = 0; s < shardCount; s++) {
        const shard = document.createElement('span');
        const isFrostShard = cell.frost > 0 && s >= 6;
        const isGoldShard = !isFrostShard && s === 0 && (cell.recallGold || cell.special !== 'none');
        shard.className = `gc-shard${isFrostShard ? ' frost-shard' : isGoldShard ? ' gold-shard' : ''}`;
        const angle = (Math.PI * 2 * s) / shardCount + (s % 2 === 0 ? 0.18 : -0.18);
        const dist = 24 + (s % 3) * 14;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 8;
        const rot = ((s % 2 === 0 ? 1 : -1) * (95 + s * 32));
        const size = isFrostShard ? 6 : 6 + (s % 3) * 2.5;

        shard.style.left = `${cx}px`;
        shard.style.top = `${cy}px`;
        shard.style.width = `${size}px`;
        shard.style.height = `${size * 0.85}px`;
        shard.style.setProperty('--dx', `${dx.toFixed(1)}px`);
        shard.style.setProperty('--dy', `${dy.toFixed(1)}px`);
        shard.style.setProperty('--rot', `${rot}deg`);
        if (!isFrostShard && !isGoldShard) {
          shard.style.background = s % 2 === 0 ? meta.border : meta.ink;
        }
        shardLayer.appendChild(shard);
        scheduleAnim(() => shard.remove(), 460);
      }
    }
  }

  function executeSwap(idxA: number, idxB: number): void {
    if (isAnimating) return;
    host.sound.unlock();
    const res = performCascadeSwap(state, idxA, idxB);
    if (!res.valid) {
      host.sound.playRetap(CASCADE_ACOUSTICS);
      invalidPair = [idxA, idxB];
      render('Swap must match 3+ tiles or trigger a special');
      if (invalidTimer !== null) window.clearTimeout(invalidTimer);
      invalidTimer = window.setTimeout(() => {
        invalidTimer = null;
        invalidPair = null;
        render();
      }, 280);
      return;
    }

    const finalize = () => {
      isAnimating = false;
      const comboCount = res.steps.length;
      if (res.levelCleared) {
        host.sound.playComplete(CASCADE_ACOUSTICS);
        const isBest = state.score > host.data.glazeCascadeBest;
        if (isBest) {
          host.data.glazeCascadeBest = state.score;
          host.onPersist();
        }
        host.celebrations.triggerVictoryBurst(['#F43F5E', '#F59E0B', '#10B981', '#38BDF8', '#A855F7']);
        host.celebrations.showAchievement(
          isBest ? 'New Personal Best' : `Level ${state.level} Cleared`,
          `${state.score} pts · All frost shattered`,
          '#F43F5E',
        );
        render(`Level ${state.level} cleared · +${res.pointsEarned} pts`);
        renderPostScore(state.score);
      } else if (res.gameOver) {
        host.sound.playMismatch(CASCADE_ACOUSTICS);
        if (state.score > host.data.glazeCascadeBest) {
          host.data.glazeCascadeBest = state.score;
          host.onPersist();
        }
        render(`Out of moves · Final score ${state.score} pts`);
        renderPostScore(state.score);
      } else {
        let msg =
          comboCount >= 2
            ? `${comboCount}× Cascade · +${res.pointsEarned} pts`
            : `+${res.pointsEarned} pts`;
        if (res.recallTriggered > 0) {
          msg = `3× Recall Surge · cracked extra frost · +${res.pointsEarned} pts`;
        } else if (res.reshuffled) {
          msg = `Board reshuffled · +${res.pointsEarned} pts`;
        }
        render(msg);
      }
    };

    if (host.data.settings.reducedMotion || res.steps.length === 0) {
      host.sound.playMatch(CASCADE_ACOUSTICS, Math.min(8, res.steps.length));
      finalize();
      return;
    }

    // Play step-by-step: 1) Form the 3+ match -> 2) Shatter into ceramic shards -> 3) Drop & refill
    isAnimating = true;
    const playStep = (stepIdx: number) => {
      if (stepIdx >= res.steps.length) {
        finalize();
        return;
      }
      const step = res.steps[stepIdx];
      const clearedSet = new Set(step.clearedIndices);
      const stepMsg =
        step.recallHits > 0
          ? `3× Recall Surge · +${step.stepPoints} pts`
          : step.combo >= 2
            ? `${step.combo}× Cascade · +${step.stepPoints} pts`
            : `Match · +${step.stepPoints} pts`;

      // Phase 1: Show the formed 3+ match highlighted on the board
      render(stepMsg, {
        boardOverride: step.beforeBoard,
        matchedSet: clearedSet,
      });

      // Phase 2: Shatter matched ceramic tiles & spray glaze shards + floating score
      scheduleAnim(() => {
        host.sound.playShatter(step.combo, step.recallHits > 0);
        render(stepMsg, {
          boardOverride: step.beforeBoard,
          shatteringSet: clearedSet,
        });
        spawnShatterShards(step.clearedIndices, step.beforeBoard);
        const popLabel =
          step.recallHits > 0
            ? `3× Recall +${step.stepPoints}`
            : step.combo >= 2
              ? `${step.combo}× +${step.stepPoints}`
              : `+${step.stepPoints}`;
        spawnFloatingScore(step.clearedIndices, popLabel, step.recallHits > 0 || step.combo >= 2);

        if (step.clearedIndices.length >= 4 || step.recallHits > 0) {
          boardStage.classList.remove('gc-impact');
          void boardStage.offsetWidth;
          boardStage.classList.add('gc-impact');
          host.celebrations.triggerElementBurst(
            boardStage,
            ['#F43F5E', '#F59E0B', '#38BDF8', '#10B981'],
            step.recallHits > 0 ? 22 : 14,
          );
        }
        if (step.recallHits > 0) {
          host.celebrations.showAchievement('3× Recall Surge', 'Triple points & bonus frost crack', '#F59E0B');
        } else if (step.combo === 3) {
          host.celebrations.showAchievement('3× Cascade Combo', 'Chain reaction multiplier', '#38BDF8');
        }

        // Phase 3: Gravity drop & refill into cleared sockets
        scheduleAnim(() => {
          render(stepMsg, {
            boardOverride: step.afterBoard,
            droppingSet: new Set(step.droppedIndices),
          });
          scheduleAnim(() => playStep(stepIdx + 1), 210);
        }, 260);
      }, 145);
    };

    playStep(0);
  }

  function handleCellTap(idx: number): void {
    if (isAnimating || state.levelCleared || state.gameOver) return;
    host.sound.unlock();

    if (state.selectedIdx === -1) {
      state.selectedIdx = idx;
      host.sound.playFlip(CASCADE_ACOUSTICS);
      render();
      return;
    }

    if (state.selectedIdx === idx) {
      state.selectedIdx = -1;
      host.sound.playRetap(CASCADE_ACOUSTICS);
      render();
      return;
    }

    if (areAdjacent(state.selectedIdx, idx)) {
      executeSwap(state.selectedIdx, idx);
    } else {
      state.selectedIdx = idx;
      host.sound.playFlip(CASCADE_ACOUSTICS);
      render();
    }
  }

  function render(
    statusOverride?: string,
    fx?: {
      boardOverride?: CascadeCell[];
      matchedSet?: Set<number>;
      shatteringSet?: Set<number>;
      droppingSet?: Set<number>;
    },
  ): void {
    const cells = fx?.boardOverride ?? state.cells;
    elLevel.textContent = String(state.level);
    elFrost.textContent = String(state.frostRemaining);
    elMoves.textContent = String(state.movesLeft);
    elMoves.classList.toggle('accent', state.movesLeft <= 4 && !state.levelCleared);
    elScore.textContent = String(state.score);

    if (statusOverride !== undefined) {
      statusEl.textContent = statusOverride;
    }

    gridEl.innerHTML = '';
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const meta = GLAZE_META[cell.kind];
      const isSelected = !isAnimating && state.selectedIdx === i;
      const isInvalid =
        invalidPair !== null && (invalidPair[0] === i || invalidPair[1] === i);
      const showRecall = state.peekingRecall && cell.recallGold;
      const isMatched = fx?.matchedSet?.has(i) ?? false;
      const isShattering = fx?.shatteringSet?.has(i) ?? false;
      const isDropping = fx?.droppingSet?.has(i) ?? false;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gc-tile${cell.frost === 1 ? ' frost-1' : cell.frost >= 2 ? ' frost-2' : ''}${isSelected ? ' selected' : ''}${isInvalid ? ' invalid-shake' : ''}${showRecall ? ' recall-peek' : ''}${isMatched ? ' gc-matched' : ''}${isShattering ? ' gc-shatter' : ''}${isDropping ? ' gc-drop' : ''}${cell.special !== 'none' ? ` special-${cell.special}` : ''}`;
      btn.style.setProperty('--gc-bg', meta.bg);
      btn.style.setProperty('--gc-border', meta.border);
      btn.style.setProperty('--gc-ink', meta.ink);
      btn.disabled = isAnimating || state.levelCleared || state.gameOver;
      btn.setAttribute(
        'aria-label',
        `${meta.name}${cell.frost > 0 ? ', frosted' : ''}${cell.special !== 'none' ? `, ${cell.special}` : ''}`,
      );
      btn.innerHTML = `
        ${motifSvg(cell.kind, cell.special)}
        ${showRecall ? '<span class="gc-recall-tag" aria-hidden="true">3×</span>' : ''}
        ${cell.frost >= 2 ? '<span class="gc-frost-mark" aria-hidden="true">II</span>' : ''}
      `;

      // Support both swipe-to-swap and tap-to-swap
      btn.addEventListener('pointerdown', (e) => {
        if (state.levelCleared || state.gameOver) return;
        dragStart = { idx: i, x: e.clientX, y: e.clientY };
      });
      btn.addEventListener('pointermove', (e) => {
        if (!dragStart || dragStart.idx !== i) return;
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        if (Math.hypot(dx, dy) < 22) return;
        const r = Math.floor(i / BOARD_SIZE);
        const c = i % BOARD_SIZE;
        let target = -1;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx > 0 && c + 1 < BOARD_SIZE) target = i + 1;
          else if (dx < 0 && c - 1 >= 0) target = i - 1;
        } else {
          if (dy > 0 && r + 1 < BOARD_SIZE) target = i + BOARD_SIZE;
          else if (dy < 0 && r - 1 >= 0) target = i - BOARD_SIZE;
        }
        dragStart = null;
        if (target >= 0) {
          executeSwap(i, target);
        }
      });
      btn.addEventListener('pointerup', () => {
        if (dragStart && dragStart.idx === i) {
          dragStart = null;
          handleCellTap(i);
        }
      });
      btn.addEventListener('pointercancel', () => {
        dragStart = null;
      });

      gridEl.appendChild(btn);
    }

    actionsEl.innerHTML = '';
    if (state.levelCleared) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill-btn primary';
      nextBtn.textContent = `Next Level (Level ${state.level + 1})`;
      nextBtn.addEventListener('click', () => startLevel(state.level + 1, state.score));
      actionsEl.appendChild(nextBtn);
    } else if (state.gameOver) {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'pill-btn primary';
      retryBtn.innerHTML = `${icons.restart}<span>New Run (Level 1)</span>`;
      retryBtn.addEventListener('click', () => startLevel(1, 0));
      actionsEl.appendChild(retryBtn);
    } else {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'pill-btn';
      resetBtn.innerHTML = `${icons.restart}<span>Restart Level</span>`;
      resetBtn.addEventListener('click', () => startLevel(state.level, state.level === 1 ? 0 : state.score));
      actionsEl.appendChild(resetBtn);
    }
  }

  startLevel(1, 0);

  return {
    element: wrap,
    cleanup: () => clearTimers(),
  };
}
