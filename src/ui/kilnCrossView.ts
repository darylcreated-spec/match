import type { PersistedData } from '../types/game';
import type { SoundEngine } from '../audio/soundEngine';
import {
  computeKilnCrossScore,
  computeKilnCrossStars,
  createKilnCrossGame,
  CUTOUT_INDICES,
  evaluateBoardFeedback,
  formatKilnCrossShare,
  GOLD_INTERSECTIONS,
  KILN_CROSS_PUZZLES,
  LETTER_POINTS,
  swapKilnTiles,
  type KilnCrossState,
} from '../game/kilnCross';
import { getLocalDateKey } from '../game/rng';
import {
  isLeaderboardConfigured,
  sanitizePlayerName,
  submitBrainGameScore,
  type BrainGameId,
} from '../services/leaderboard';
import { icons } from './icons';
import { copyTextWithFallback } from './modals';
import { STAGES } from '../themes';
import type { CelebrationEngine } from './celebrations';

export interface KilnCrossHost {
  data: PersistedData;
  sound: SoundEngine;
  celebrations: CelebrationEngine;
  onPersist: () => void;
  onToast: (msg: string) => void;
  onSavePlayerName: (name: string) => void;
  onOpenRanks: (gameId: BrainGameId) => void;
}

export interface KilnCrossView {
  element: HTMLElement;
  cleanup: () => void;
}

const KILN_ACOUSTICS = STAGES[0].acoustics;

export function buildKilnCrossView(host: KilnCrossHost): KilnCrossView {
  const wrap = document.createElement('div');
  wrap.className = 'kc-wrap';

  let mode: 'daily' | 'endless' = 'daily';
  let recallFlip = true;
  let endlessIdx = 0;
  let state: KilnCrossState;
  let peekTimer: number | null = null;
  let recentSwapped = new Set<number>();
  let recentLocked = new Set<number>();

  const clearPeekTimer = () => {
    if (peekTimer !== null) {
      window.clearTimeout(peekTimer);
      peekTimer = null;
    }
  };

  // Top mode & Recall Flip controls
  const controlsBar = document.createElement('div');
  controlsBar.className = 'kc-controls';
  controlsBar.innerHTML = `
    <div class="lb-mode-tabs kc-mode-tabs" role="tablist" aria-label="Kiln Cross mode">
      <button type="button" class="diff-tab active" data-kc-mode="daily">Daily</button>
      <button type="button" class="diff-tab" data-kc-mode="endless">Endless</button>
    </div>
    <button type="button" class="pill-btn kc-twist-btn active" id="kc-twist-btn" aria-pressed="true">
      <span>Recall Flip: On</span>
    </button>
  `;
  wrap.appendChild(controlsBar);

  // Metric strip
  const statsBar = document.createElement('div');
  statsBar.className = 'bg-stats';
  statsBar.innerHTML = `
    <div class="bg-stat"><span class="stat-label">Swaps Left</span><span class="stat-value tabular" id="kc-swaps">15</span></div>
    <div class="bg-stat"><span class="stat-label">Score</span><span class="stat-value tabular" id="kc-score">0</span></div>
    <div class="bg-stat"><span class="stat-label">Best</span><span class="stat-value tabular" id="kc-best">—</span></div>
  `;
  wrap.appendChild(statsBar);

  // Subtitle / status whisper
  const statusEl = document.createElement('div');
  statusEl.className = 'bg-status kc-status';
  wrap.appendChild(statusEl);

  // 5x5 Ceramic Waffle Grid
  const gridEl = document.createElement('div');
  gridEl.className = 'kc-grid';
  wrap.appendChild(gridEl);

  // Compact Legend
  const legendEl = document.createElement('div');
  legendEl.className = 'kc-legend';
  legendEl.innerHTML = `
    <span class="kc-leg-item"><i class="kc-dot correct"></i>Locked</span>
    <span class="kc-leg-item"><i class="kc-dot word"></i>In word</span>
    <span class="kc-leg-item"><i class="kc-dot elsewhere"></i>Elsewhere</span>
    <span class="kc-leg-item"><i class="kc-dot gold2x"></i>2× Gold</span>
  `;
  wrap.appendChild(legendEl);

  // Footer Actions
  const actionsEl = document.createElement('div');
  actionsEl.className = 'bg-actions kc-actions';
  wrap.appendChild(actionsEl);

  // Post-score widget container (shown on completion)
  const postBox = document.createElement('div');
  postBox.className = 'bg-post-wrap';
  wrap.appendChild(postBox);

  const elSwaps = statsBar.querySelector('#kc-swaps')!;
  const elScore = statsBar.querySelector('#kc-score')!;
  const elBest = statsBar.querySelector('#kc-best')!;
  const twistBtn = controlsBar.querySelector('#kc-twist-btn') as HTMLButtonElement;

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
        gameId: 'mosaic',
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
        link.addEventListener('click', () => host.onOpenRanks('mosaic'));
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

  function startPuzzle(): void {
    clearPeekTimer();
    postBox.innerHTML = '';
    const dateKey = getLocalDateKey();
    state = createKilnCrossGame({
      mode,
      recallFlip,
      puzzleIndex: endlessIdx,
      dateKey,
    });
    render();

    if (state.recallFlip && state.hiddenIndices.size > 0) {
      statusEl.textContent = `${state.puzzle.title} — memorize the 4 gilded underside tiles…`;
      peekTimer = window.setTimeout(() => {
        peekTimer = null;
        state.peeking = false;
        render();
      }, 3200);
    }
  }

  function triggerPeek(): void {
    if (state.completed || state.failed || state.hiddenIndices.size === 0 || state.peeking) {
      return;
    }
    host.sound.unlock();
    host.sound.playFlip(KILN_ACOUSTICS);
    state.peeksUsed += 1;
    state.peeking = true;
    render();
    clearPeekTimer();
    peekTimer = window.setTimeout(() => {
      peekTimer = null;
      state.peeking = false;
      render();
    }, 1800);
  }

  function handleCellTap(idx: number): void {
    if (state.completed || state.failed) return;
    if (state.solution[idx] === null) return;
    if (state.current[idx] === state.solution[idx]) {
      host.sound.playRetap(KILN_ACOUSTICS);
      return;
    }

    host.sound.unlock();

    if (state.selectedIdx === -1) {
      state.selectedIdx = idx;
      host.sound.playFlip(KILN_ACOUSTICS);
      render();
      return;
    }

    if (state.selectedIdx === idx) {
      state.selectedIdx = -1;
      host.sound.playRetap(KILN_ACOUSTICS);
      render();
      return;
    }

    const prevRecallBonus = state.recallBonusCount;
    const prevA = state.selectedIdx;
    const res = swapKilnTiles(state, prevA, idx);
    if (!res.swapped) return;

    recentSwapped = new Set([prevA, idx]);
    recentLocked = new Set(res.newlyLocked);

    if (res.solved) {
      host.sound.playComplete(KILN_ACOUSTICS);
      const finalScore = computeKilnCrossScore(state);
      const isBest = finalScore > host.data.kilnCrossBest;
      if (isBest) {
        host.data.kilnCrossBest = finalScore;
        host.onPersist();
      }
      const stars = computeKilnCrossStars(state);
      host.celebrations.triggerVictoryBurst(['#10B981', '#F59E0B', '#38BDF8', '#4F46E5']);
      host.celebrations.showAchievement(
        isBest ? 'New Personal Best' : stars >= 5 ? '5-Star Word Master' : 'Kiln Cross Solved',
        `${state.puzzle.title} · ${finalScore} pts`,
        '#10B981',
      );
      render();
      renderPostScore(finalScore);
    } else if (res.failed) {
      host.sound.playMismatch(KILN_ACOUSTICS);
      render();
    } else if (state.recallBonusCount > prevRecallBonus) {
      host.sound.playKeyPickup();
      render();
      const lockedBtn = gridEl.querySelectorAll<HTMLElement>('.kc-tile')[res.newlyLocked[0]];
      host.celebrations.triggerElementBurst(lockedBtn ?? gridEl, ['#F59E0B', '#10B981', '#FFFFFF'], 18);
      host.celebrations.showAchievement('Recall Flip Bonus', '+25 pts locked from memory', '#F59E0B');
    } else if (res.newlyLocked.length > 0) {
      host.sound.playMatch(KILN_ACOUSTICS, res.newlyLocked.length);
      render();
      const lockedBtn = gridEl.querySelectorAll<HTMLElement>('.kc-tile')[res.newlyLocked[0]];
      host.celebrations.triggerElementBurst(lockedBtn ?? gridEl, ['#10B981', '#34D399', '#FBBF24'], 12);
    } else {
      host.sound.playFlip(KILN_ACOUSTICS);
      render();
    }
  }

  function render(): void {
    const feedback = evaluateBoardFeedback(state);
    const swapsLeft = Math.max(0, state.maxSwaps - state.swapsUsed);
    const score = computeKilnCrossScore(state);

    elSwaps.textContent = String(swapsLeft);
    elSwaps.classList.toggle('accent', swapsLeft <= 3 && !state.completed);
    elScore.textContent = String(score);
    elBest.textContent = host.data.kilnCrossBest > 0 ? String(host.data.kilnCrossBest) : '—';

    if (state.completed) {
      const stars = computeKilnCrossStars(state);
      statusEl.textContent = `${state.puzzle.title} cleared · ${'◆'.repeat(stars)}${'◇'.repeat(5 - stars)} · ${score} pts`;
    } else if (state.failed) {
      statusEl.textContent = `Out of swaps — solution: ${state.puzzle.across.join(' · ')}`;
    } else if (state.peeking && state.hiddenIndices.size > 0) {
      statusEl.textContent = `${state.puzzle.title} — memorize the 4 underside tiles…`;
    } else if (state.selectedIdx >= 0) {
      statusEl.textContent = 'Tap another unlocked tile to swap';
    } else {
      statusEl.textContent = `${state.puzzle.title} · tap two tiles to swap into 6 words`;
    }

    gridEl.innerHTML = '';
    for (let i = 0; i < 25; i++) {
      if (CUTOUT_INDICES.has(i)) {
        const hole = document.createElement('div');
        hole.className = 'kc-cutout';
        hole.setAttribute('aria-hidden', 'true');
        gridEl.appendChild(hole);
        continue;
      }

      const letter = state.current[i]!;
      const fb = feedback[i]!;
      const isHidden = state.hiddenIndices.has(i) && !state.peeking && !state.completed && !state.failed;
      const isGold = GOLD_INTERSECTIONS.has(i);
      const isSelected = state.selectedIdx === i;

      const btn = document.createElement('button');
      const animCls = recentLocked.has(i)
        ? ' kc-just-locked'
        : recentSwapped.has(i)
          ? ' kc-swapped'
          : '';
      btn.type = 'button';
      btn.className = `kc-tile ${fb}${isHidden ? ' hidden-face' : ''}${isSelected ? ' selected' : ''}${isGold ? ' gold-socket' : ''}${animCls}`;
      btn.disabled = state.completed || state.failed || fb === 'correct';
      btn.setAttribute(
        'aria-label',
        isHidden
          ? `Hidden underside tile, ${fb === 'word' ? 'in word' : 'elsewhere'}`
          : `${letter}, ${LETTER_POINTS[letter] ?? 1} points, ${fb}`,
      );

      if (isHidden) {
        btn.innerHTML = `
          <span class="kc-back-mark" aria-hidden="true">◇</span>
          ${isGold ? '<span class="kc-gold-tag" aria-hidden="true">2×</span>' : ''}
        `;
      } else {
        btn.innerHTML = `
          <span class="kc-letter">${letter}</span>
          <span class="kc-pts tabular">${LETTER_POINTS[letter] ?? 1}</span>
          ${isGold ? '<span class="kc-gold-tag" aria-hidden="true">2×</span>' : ''}
        `;
      }

      btn.addEventListener('click', () => handleCellTap(i));
      gridEl.appendChild(btn);
    }

    // Actions bar
    actionsEl.innerHTML = '';
    if (state.completed || state.failed) {
      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'pill-btn';
      shareBtn.innerHTML = `${icons.copy}<span>Copy Result</span>`;
      shareBtn.addEventListener('click', async () => {
        const ok = await copyTextWithFallback(formatKilnCrossShare(state));
        host.onToast(ok ? 'Kiln Cross result copied' : 'Could not copy result');
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill-btn primary';
      nextBtn.textContent = mode === 'daily' ? 'Play Endless Board' : 'Next Puzzle';
      nextBtn.addEventListener('click', () => {
        if (mode === 'daily') {
          mode = 'endless';
          controlsBar.querySelectorAll<HTMLButtonElement>('[data-kc-mode]').forEach((b) => {
            b.classList.toggle('active', b.dataset.kcMode === 'endless');
          });
        } else {
          endlessIdx = (endlessIdx + 1) % KILN_CROSS_PUZZLES.length;
        }
        startPuzzle();
      });

      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'pill-btn';
      retryBtn.innerHTML = `${icons.restart}<span>Retry</span>`;
      retryBtn.addEventListener('click', () => startPuzzle());

      actionsEl.append(shareBtn, retryBtn, nextBtn);
    } else {
      if (state.recallFlip && state.hiddenIndices.size > 0) {
        const peekBtn = document.createElement('button');
        peekBtn.type = 'button';
        peekBtn.className = 'pill-btn';
        peekBtn.textContent = 'Peek (-10 pts)';
        peekBtn.disabled = state.peeking;
        peekBtn.addEventListener('click', triggerPeek);
        actionsEl.appendChild(peekBtn);
      }
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'pill-btn';
      resetBtn.innerHTML = `${icons.restart}<span>Reset</span>`;
      resetBtn.addEventListener('click', () => startPuzzle());
      actionsEl.appendChild(resetBtn);

      if (mode === 'endless') {
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'pill-btn';
        skipBtn.textContent = 'Next Puzzle';
        skipBtn.addEventListener('click', () => {
          endlessIdx = (endlessIdx + 1) % KILN_CROSS_PUZZLES.length;
          startPuzzle();
        });
        actionsEl.appendChild(skipBtn);
      }
    }
  }

  // Bind mode & Recall Flip toggle
  controlsBar.querySelectorAll<HTMLButtonElement>('[data-kc-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.kcMode as 'daily' | 'endless';
      if (next === mode) return;
      mode = next;
      controlsBar.querySelectorAll<HTMLButtonElement>('[data-kc-mode]').forEach((b) => {
        b.classList.toggle('active', b.dataset.kcMode === mode);
      });
      startPuzzle();
    });
  });

  twistBtn.addEventListener('click', () => {
    recallFlip = !recallFlip;
    twistBtn.classList.toggle('active', recallFlip);
    twistBtn.setAttribute('aria-pressed', String(recallFlip));
    twistBtn.innerHTML = `<span>Recall Flip: ${recallFlip ? 'On' : 'Off'}</span>`;
    startPuzzle();
  });

  startPuzzle();

  return {
    element: wrap,
    cleanup: () => clearPeekTimer(),
  };
}
