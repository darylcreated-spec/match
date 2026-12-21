import type { PersistedData } from '../types/game';
import type { SoundEngine } from '../audio/soundEngine';
import {
  isLeaderboardConfigured,
  sanitizePlayerName,
  submitBrainGameScore,
  type BrainGameId,
} from '../services/leaderboard';
import { icons } from './icons';
import { copyTextWithFallback } from './modals';
import type { CelebrationEngine } from './celebrations';

export interface BrainGamesHost {
  data: PersistedData;
  sound: SoundEngine;
  celebrations: CelebrationEngine;
  onPersist: () => void;
  onToast: (msg: string) => void;
  onSavePlayerName: (name: string) => void;
  onOpenRanks: (gameId: BrainGameId) => void;
}

export interface BrainGamesView {
  element: HTMLElement;
  cleanup: () => void;
}

const ECHO_PAD_COLORS = [
  '#38BDF8',
  '#6366F1',
  '#A855F7',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#0EA5E9',
  '#14B8A6',
  '#EC4899',
];

const PENTATONIC_9 = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
];

function imprintGridConfig(level: number): { size: number; count: number } {
  if (level <= 2) return { size: 3, count: level + 2 };         // 3x3: 3, 4
  if (level <= 5) return { size: 4, count: level + 2 };         // 4x4: 5, 6, 7
  if (level <= 9) return { size: 5, count: level + 2 };         // 5x5: 8, 9, 10, 11
  return { size: 6, count: Math.min(20, level + 2) };           // 6x6: 12..20
}

export function buildBrainGamesView(
  host: BrainGamesHost,
  initialTab: 'imprint' | 'echo' = 'imprint',
  standalone = true,
): BrainGamesView {
  const wrap = document.createElement('div');
  wrap.className = 'bg-wrap';

  const activeTimers = new Set<number>();
  const later = (fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  };
  const clearAllTimers = () => {
    for (const id of activeTimers) window.clearTimeout(id);
    activeTimers.clear();
  };

  let currentTab: 'imprint' | 'echo' = initialTab;

  // Game switcher tabs (omitted when launched as a dedicated full-screen game)
  const tabs = document.createElement('div');
  tabs.className = 'lb-mode-tabs';
  tabs.innerHTML = `
    <button type="button" class="diff-tab${currentTab === 'imprint' ? ' active' : ''}" data-bg-tab="imprint">Imprint · Matrix</button>
    <button type="button" class="diff-tab${currentTab === 'echo' ? ' active' : ''}" data-bg-tab="echo">Echo · Chimes</button>
  `;
  if (!standalone) {
    wrap.appendChild(tabs);
  }

  const stageArea = document.createElement('div');
  stageArea.className = 'bg-stage-area';
  wrap.appendChild(stageArea);

  function renderPostScoreWidget(
    container: HTMLElement,
    gameId: BrainGameId,
    score: number,
  ): void {
    container.innerHTML = '';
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

      const res = await submitBrainGameScore({ playerName: clean, gameId, score });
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
        link.addEventListener('click', () => host.onOpenRanks(gameId));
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
    container.appendChild(box);

    if (sanitizePlayerName(host.data.playerName).length >= 2) {
      void doPost(host.data.playerName);
    }
  }

  // =========================================================================
  // GAME 1: IMPRINT (Spatial Memory Matrix)
  // =========================================================================
  function mountImprint(): void {
    clearAllTimers();
    stageArea.innerHTML = '';

    let level = 1;
    let lives = 3;
    let phase: 'idle' | 'showing' | 'input' | 'over' = 'idle';
    let targetSet = new Set<number>();
    let foundSet = new Set<number>();
    let wrongSet = new Set<number>();

    const statsBar = document.createElement('div');
    statsBar.className = 'bg-stats';
    statsBar.innerHTML = `
      <div class="bg-stat"><span class="stat-label">Level</span><span class="stat-value tabular" id="imp-lvl">1</span></div>
      <div class="bg-stat"><span class="stat-label">Lives</span><span class="stat-value tabular accent" id="imp-lives">3</span></div>
      <div class="bg-stat"><span class="stat-label">Best</span><span class="stat-value tabular" id="imp-best">${host.data.imprintBest || '—'}</span></div>
    `;
    stageArea.appendChild(statsBar);

    const statusLine = document.createElement('div');
    statusLine.className = 'bg-status';
    statusLine.textContent = 'Memorize the gilded tiles, then tap them back from memory.';
    stageArea.appendChild(statusLine);

    const boardEl = document.createElement('div');
    boardEl.className = 'bg-board';
    stageArea.appendChild(boardEl);

    const actionsEl = document.createElement('div');
    actionsEl.className = 'bg-actions';
    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'pill-btn primary';
    startBtn.textContent = 'Start Imprint';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'pill-btn';
    copyBtn.style.display = 'none';
    copyBtn.innerHTML = `${icons.copy}<span>Copy Result</span>`;

    actionsEl.append(startBtn, copyBtn);
    stageArea.appendChild(actionsEl);

    const postSlot = document.createElement('div');
    postSlot.style.width = '100%';
    stageArea.appendChild(postSlot);

    const elLvl = statsBar.querySelector('#imp-lvl')!;
    const elLives = statsBar.querySelector('#imp-lives')!;
    const elBest = statsBar.querySelector('#imp-best')!;

    function syncStats(): void {
      elLvl.textContent = String(level);
      elLives.textContent = String(lives);
      elBest.textContent = host.data.imprintBest > 0 ? String(host.data.imprintBest) : '—';
    }

    function renderGrid(): void {
      const cfg = imprintGridConfig(level);
      boardEl.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;
      boardEl.innerHTML = '';
      const total = cfg.size * cfg.size;
      for (let i = 0; i < total; i++) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'bg-tile';
        if (phase === 'showing' && targetSet.has(i)) {
          tile.classList.add('lit');
        } else if (foundSet.has(i)) {
          tile.classList.add('lit', 'found');
        } else if (wrongSet.has(i)) {
          tile.classList.add('wrong');
        } else if (phase === 'over' && targetSet.has(i)) {
          tile.classList.add('missed');
        }
        tile.setAttribute('aria-label', `Tile ${i + 1}`);
        tile.addEventListener('click', () => handleTap(i));
        boardEl.appendChild(tile);
      }
    }

    function startLevel(): void {
      clearAllTimers();
      const cfg = imprintGridConfig(level);
      const total = cfg.size * cfg.size;
      const pool = Array.from({ length: total }, (_, i) => i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      targetSet = new Set(pool.slice(0, cfg.count));
      foundSet = new Set();
      wrongSet = new Set();
      phase = 'showing';
      syncStats();
      statusLine.textContent = `Level ${level} — memorize ${cfg.count} gilded tiles…`;
      renderGrid();
      host.sound.playChime(392, 0.2);

      const showMs = Math.min(2100, 1200 + cfg.count * 75);
      later(() => {
        phase = 'input';
        statusLine.textContent = `Tap all ${cfg.count} gilded tiles (${cfg.count - foundSet.size} left)`;
        renderGrid();
      }, showMs);
    }

    function handleTap(idx: number): void {
      if (phase !== 'input') return;
      if (foundSet.has(idx) || wrongSet.has(idx)) return;

      if (targetSet.has(idx)) {
        foundSet.add(idx);
        const noteIdx = Math.min(PENTATONIC_9.length - 1, foundSet.size - 1);
        host.sound.playChime(PENTATONIC_9[noteIdx], 0.22);
        renderGrid();

        if (foundSet.size === targetSet.size) {
          phase = 'showing';
          const isBest = level > host.data.imprintBest;
          if (isBest) {
            host.data.imprintBest = level;
            host.onPersist();
          }
          host.celebrations.triggerElementBurst(boardEl, ['#38BDF8', '#6366F1', '#FBBF24', '#10B981'], 20);
          if (level === 5 || level === 10 || (isBest && level >= 3)) {
            host.celebrations.showAchievement(
              isBest ? 'New Imprint Best' : `Imprint Level ${level}`,
              'Spatial memory milestone reached',
              '#38BDF8',
            );
          }
          syncStats();
          statusLine.textContent = `Level ${level} cleared!`;
          later(() => {
            level += 1;
            startLevel();
          }, 680);
        } else {
          statusLine.textContent = `${targetSet.size - foundSet.size} gilded ${targetSet.size - foundSet.size === 1 ? 'tile' : 'tiles'} left`;
        }
      } else {
        wrongSet.add(idx);
        lives -= 1;
        host.sound.playChime(140, 0.26, true);
        syncStats();

        if (lives <= 0) {
          phase = 'over';
          const reached = Math.max(0, level - 1);
          if (reached > host.data.imprintBest) {
            host.data.imprintBest = reached;
            host.onPersist();
          }
          syncStats();
          statusLine.textContent = `Run complete — reached Level ${level} (${reached} cleared).`;
          startBtn.textContent = 'Play Again';
          startBtn.style.display = 'inline-flex';
          copyBtn.style.display = 'inline-flex';
          renderPostScoreWidget(postSlot, 'imprint', reached);
          renderGrid();
        } else {
          statusLine.textContent = `Miss — ${lives} ${lives === 1 ? 'life' : 'lives'} left`;
          renderGrid();
        }
      }
    }

    startBtn.addEventListener('click', () => {
      host.sound.unlock();
      level = 1;
      lives = 3;
      postSlot.innerHTML = '';
      startBtn.style.display = 'none';
      copyBtn.style.display = 'none';
      startLevel();
    });

    copyBtn.addEventListener('click', async () => {
      const cleared = Math.max(0, level - 1);
      const text = `PUZZLE HUB · Imprint\nLevel ${level} (${cleared} cleared) · Best ${host.data.imprintBest}`;
      const ok = await copyTextWithFallback(text);
      host.onToast(ok ? 'Imprint result copied' : 'Could not copy result');
    });

    // Render resting preview grid
    renderGrid();
  }

  // =========================================================================
  // GAME 2: ECHO (Ceramic Chime Sequence)
  // =========================================================================
  function mountEcho(): void {
    clearAllTimers();
    stageArea.innerHTML = '';

    let sequence: number[] = [];
    let playerStep = 0;
    let phase: 'idle' | 'playing' | 'input' | 'over' = 'idle';
    let litIdx = -1;
    let wrongIdx = -1;

    const statsBar = document.createElement('div');
    statsBar.className = 'bg-stats';
    statsBar.innerHTML = `
      <div class="bg-stat"><span class="stat-label">Round</span><span class="stat-value tabular" id="echo-rnd">0</span></div>
      <div class="bg-stat"><span class="stat-label">Step</span><span class="stat-value tabular accent" id="echo-step">0/0</span></div>
      <div class="bg-stat"><span class="stat-label">Best</span><span class="stat-value tabular" id="echo-best">${host.data.echoBest || '—'}</span></div>
    `;
    stageArea.appendChild(statsBar);

    const statusLine = document.createElement('div');
    statusLine.className = 'bg-status';
    statusLine.textContent = 'Watch and listen to the ceramic chime order, then repeat it.';
    stageArea.appendChild(statusLine);

    const boardEl = document.createElement('div');
    boardEl.className = 'bg-board bg-board-echo';
    boardEl.style.gridTemplateColumns = 'repeat(3, 1fr)';
    stageArea.appendChild(boardEl);

    const actionsEl = document.createElement('div');
    actionsEl.className = 'bg-actions';
    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'pill-btn primary';
    startBtn.textContent = 'Start Echo';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'pill-btn';
    copyBtn.style.display = 'none';
    copyBtn.innerHTML = `${icons.copy}<span>Copy Result</span>`;

    actionsEl.append(startBtn, copyBtn);
    stageArea.appendChild(actionsEl);

    const postSlot = document.createElement('div');
    postSlot.style.width = '100%';
    stageArea.appendChild(postSlot);

    const echoPostSlot = document.createElement('div');
    echoPostSlot.style.width = '100%';
    stageArea.appendChild(echoPostSlot);

    const elRnd = statsBar.querySelector('#echo-rnd')!;
    const elStep = statsBar.querySelector('#echo-step')!;
    const elBest = statsBar.querySelector('#echo-best')!;

    function syncStats(): void {
      elRnd.textContent = String(sequence.length);
      elStep.textContent = `${playerStep}/${sequence.length}`;
      elBest.textContent = host.data.echoBest > 0 ? String(host.data.echoBest) : '—';
    }

    function renderGrid(): void {
      boardEl.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'bg-tile bg-tile-echo';
        tile.style.setProperty('--pad-color', ECHO_PAD_COLORS[i]);
        if (litIdx === i) tile.classList.add('lit');
        if (wrongIdx === i) tile.classList.add('wrong');
        tile.setAttribute('aria-label', `Chime tile ${i + 1}`);
        tile.innerHTML = '<span class="echo-pad-dot" aria-hidden="true"></span>';
        tile.addEventListener('click', () => handleTap(i));
        boardEl.appendChild(tile);
      }
    }

    function playNextRound(): void {
      clearAllTimers();
      phase = 'playing';
      playerStep = 0;
      wrongIdx = -1;
      sequence.push(Math.floor(Math.random() * 9));
      syncStats();
      statusLine.textContent = `Round ${sequence.length} — listen and watch…`;
      renderGrid();

      const stepGap = Math.max(360, 560 - sequence.length * 14);
      const litDur = Math.max(240, stepGap - 130);

      sequence.forEach((tileIdx, i) => {
        later(() => {
          litIdx = tileIdx;
          host.sound.playChime(PENTATONIC_9[tileIdx], 0.3);
          renderGrid();
          later(() => {
            litIdx = -1;
            renderGrid();
          }, litDur);
        }, 420 + i * stepGap);
      });

      later(() => {
        phase = 'input';
        statusLine.textContent = `Your turn — repeat all ${sequence.length} chimes`;
      }, 420 + sequence.length * stepGap + 60);
    }

    function handleTap(idx: number): void {
      if (phase !== 'input') return;

      if (idx === sequence[playerStep]) {
        litIdx = idx;
        host.sound.playChime(PENTATONIC_9[idx], 0.25);
        playerStep += 1;
        syncStats();
        renderGrid();
        later(() => {
          if (litIdx === idx) {
            litIdx = -1;
            renderGrid();
          }
        }, 180);

        if (playerStep >= sequence.length) {
          phase = 'playing';
          const isBest = sequence.length > host.data.echoBest;
          if (isBest) {
            host.data.echoBest = sequence.length;
            host.onPersist();
          }
          host.celebrations.triggerElementBurst(boardEl, ['#10B981', '#38BDF8', '#A855F7', '#F59E0B'], 20);
          if (sequence.length === 5 || sequence.length === 10 || (isBest && sequence.length >= 4)) {
            host.celebrations.showAchievement(
              isBest ? 'New Echo Best' : `Echo Round ${sequence.length}`,
              'Harmonic sequence mastered',
              '#10B981',
            );
          }
          syncStats();
          statusLine.textContent = `Sequence ${sequence.length} matched!`;
          later(() => playNextRound(), 640);
        }
      } else {
        wrongIdx = idx;
        phase = 'over';
        host.sound.playChime(135, 0.32, true);
        const score = Math.max(0, sequence.length - 1);
        if (score > host.data.echoBest) {
          host.data.echoBest = score;
          host.onPersist();
        }
        syncStats();
        statusLine.textContent = `Missed on step ${playerStep + 1} — completed ${score} ${score === 1 ? 'round' : 'rounds'}.`;
        startBtn.textContent = 'Play Again';
        startBtn.style.display = 'inline-flex';
        copyBtn.style.display = 'inline-flex';
        renderPostScoreWidget(echoPostSlot, 'echo', score);
        renderGrid();
      }
    }

    startBtn.addEventListener('click', () => {
      host.sound.unlock();
      sequence = [];
      playerStep = 0;
      echoPostSlot.innerHTML = '';
      startBtn.style.display = 'none';
      copyBtn.style.display = 'none';
      playNextRound();
    });

    copyBtn.addEventListener('click', async () => {
      const score = Math.max(0, sequence.length - 1);
      const text = `PUZZLE HUB · Echo\nSequence ${score} · Best ${host.data.echoBest}`;
      const ok = await copyTextWithFallback(text);
      host.onToast(ok ? 'Echo result copied' : 'Could not copy result');
    });

    renderGrid();
  }

  function mountCurrentTab(): void {
    if (currentTab === 'imprint') mountImprint();
    else mountEcho();
  }

  tabs.querySelectorAll<HTMLButtonElement>('[data-bg-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.bgTab as 'imprint' | 'echo';
      if (next === currentTab) return;
      currentTab = next;
      tabs.querySelectorAll('.diff-tab').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      mountCurrentTab();
    });
  });

  mountCurrentTab();

  return {
    element: wrap,
    cleanup: clearAllTimers,
  };
}
