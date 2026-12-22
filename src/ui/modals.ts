import type {
  AppSettings,
  BoardState,
  ColorTheme,
  Difficulty,
  FailReason,
  PersistedData,
  StageTheme,
} from '../types/game';
import { GRID_OPTIONS } from '../types/game';
import { STAGES } from '../themes';
import { evaluateRank, formatShareText, formatTime } from '../game/engine';
import {
  buildChallengeUrl,
  evaluateChallengeVerdict,
  type ActiveChallenge,
} from '../game/challenge';
import { getLocalDateKey } from '../game/rng';
import {
  fetchBrainGameLeaderboard,
  fetchLeaderboard,
  isLeaderboardConfigured,
  sanitizePlayerName,
  submitLeaderboardScore,
  submitPlayerFeedback,
  type BrainGameId,
  type FeedbackRating,
  type LeaderboardEntry,
} from '../services/leaderboard';
import { getStageRecord, isStageUnlocked } from '../storage/persistence';
import { icons } from './icons';
import { renderStagePreviewCanvas } from './previewChip';

export function renderStarsHtml(count: number): string {
  let html = '<span class="star-row" aria-label="' + count + ' of 3 stars">';
  for (let i = 1; i <= 3; i++) {
    html += i <= count ? icons.starFilled : icons.starEmpty;
  }
  html += '</span>';
  return html;
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function buildAtlasContent(
  data: PersistedData,
  currentStageId: number,
  onSelectStage: (stageId: number) => void,
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'atlas-grid';

  for (const stage of STAGES) {
    const unlocked = isStageUnlocked(data, stage.id, Boolean(stage.seasonal));
    const rec = getStageRecord(data, stage.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `atlas-item${stage.id === currentStageId ? ' current' : ''}`;
    btn.disabled = !unlocked;

    const canvas = document.createElement('canvas');
    canvas.className = 'atlas-chip';
    renderStagePreviewCanvas(canvas, stage, !unlocked);
    btn.appendChild(canvas);

    const meta = document.createElement('div');
    meta.className = 'atlas-meta';

    const activeMatchPairs =
      data.activeSession && data.activeSession.stageId === stage.id
        ? Math.floor(data.activeSession.matchedIndices.length / 2)
        : null;

    const bestText =
      activeMatchPairs !== null
        ? `In progress · ${activeMatchPairs}/${stage.pairCount} pairs`
        : rec.bestFlips !== null && rec.bestTimeMs !== null
          ? `Best ${rec.bestFlips} flips · ${formatTime(rec.bestTimeMs)}`
          : unlocked
            ? `${stage.pairCount} pairs · Unplayed`
            : 'Clear prior stage to unlock';

    const titleLabel = stage.seasonal
      ? `Seasonal · ${stage.name}`
      : `${stage.id}. ${stage.name}`;

    meta.innerHTML = `
      <div class="atlas-name-row">
        <span class="atlas-name">${titleLabel}</span>
        <span class="atlas-dims tabular">${stage.cols}×${stage.rows}</span>
      </div>
      <div class="atlas-sub">${stage.subtitle}</div>
      <div class="atlas-stats-row">
        <span class="tabular">${bestText}</span>
        <span>${unlocked ? renderStarsHtml(rec.bestStars) : icons.lock}</span>
      </div>
    `;

    btn.appendChild(meta);
    if (unlocked) {
      btn.addEventListener('click', () => onSelectStage(stage.id));
    }
    container.appendChild(btn);
  }

  return container;
}

export function buildFreePlayContent(
  data: PersistedData,
  initialStageId: number,
  initialCols: number,
  initialRows: number,
  onLaunch: (stageId: number, cols: number, rows: number) => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '14px';

  const unlockedStages = STAGES.filter((s) => isStageUnlocked(data, s.id, Boolean(s.seasonal)));
  let selectedStage =
    unlockedStages.find((s) => s.id === initialStageId) ?? unlockedStages[0] ?? STAGES[0];
  let selectedCols = initialCols;
  let selectedRows = initialRows;

  // Ensure initial grid fits chosen stage capacity
  if ((selectedCols * selectedRows) / 2 > selectedStage.motifs.length) {
    selectedCols = selectedStage.cols;
    selectedRows = selectedStage.rows;
  }

  const themeGroup = document.createElement('div');
  themeGroup.className = 'form-group';
  themeGroup.innerHTML = '<label class="form-label" for="free-theme-select">Material Suite</label>';
  const select = document.createElement('select');
  select.id = 'free-theme-select';
  select.className = 'theme-select';
  for (const stage of unlockedStages) {
    const opt = document.createElement('option');
    opt.value = String(stage.id);
    opt.textContent = `${stage.id}. ${stage.name} (up to ${stage.cols}×${stage.rows})`;
    if (stage.id === selectedStage.id) opt.selected = true;
    select.appendChild(opt);
  }
  themeGroup.appendChild(select);

  const gridGroup = document.createElement('div');
  gridGroup.className = 'form-group';
  gridGroup.innerHTML = '<span class="form-label">Board Size</span>';
  const chips = document.createElement('div');
  chips.className = 'grid-chips';
  gridGroup.appendChild(chips);
  const gridHint = document.createElement('div');
  gridHint.className = 'form-hint';
  gridGroup.appendChild(gridHint);

  const renderGridChips = () => {
    chips.innerHTML = '';
    let hasLocked = false;
    for (const opt of GRID_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = opt.cols === selectedCols && opt.rows === selectedRows;
      const disabled = opt.pairs > selectedStage.motifs.length;
      if (disabled) hasLocked = true;
      btn.className = `choice-chip tabular${active ? ' active' : ''}`;
      btn.disabled = disabled;
      btn.textContent = `${opt.label} (${opt.pairs})`;
      btn.addEventListener('click', () => {
        selectedCols = opt.cols;
        selectedRows = opt.rows;
        renderGridChips();
      });
      chips.appendChild(btn);
    }
    gridHint.textContent = hasLocked
      ? 'Larger boards require a suite with enough motifs. Unlock more suites in Atlas or Settings.'
      : 'All board sizes available for this suite.';
  };

  select.addEventListener('change', () => {
    const id = Number(select.value);
    const next = unlockedStages.find((s) => s.id === id);
    if (!next) return;
    selectedStage = next;
    if ((selectedCols * selectedRows) / 2 > selectedStage.motifs.length) {
      selectedCols = selectedStage.cols;
      selectedRows = selectedStage.rows;
    }
    renderGridChips();
  });

  renderGridChips();

  const actions = document.createElement('div');
  actions.className = 'modal-actions';
  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'pill-btn primary';
  startBtn.innerHTML = `${icons.shuffle}<span>Deal Board</span>`;
  startBtn.addEventListener('click', () => {
    onLaunch(selectedStage.id, selectedCols, selectedRows);
  });
  actions.appendChild(startBtn);

  wrap.appendChild(themeGroup);
  wrap.appendChild(gridGroup);
  wrap.appendChild(actions);
  return wrap;
}

export function buildCompletionContent(
  board: BoardState,
  theme: StageTheme,
  data: PersistedData,
  activeChallenge: ActiveChallenge | null,
  onCopy: (text: string) => void,
  onChallengeFriend: (url: string) => void,
  onReplay: () => void,
  onNextStage: (() => void) | null,
  onSavePlayerName: (name: string) => void,
  onOpenLeaderboard: (opts: { mode: 'atlas' | 'daily'; stageId: number; difficulty: Difficulty }) => void,
): HTMLElement {
  const evalResult = evaluateRank(board.flips, board.pairCount);
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '14px';

  const subtitle =
    board.mode === 'daily' && board.dateKey
      ? `Daily Board · ${board.dateKey} · Streak ${data.daily.currentStreak}`
      : `${theme.name} · ${board.cols}×${board.rows}`;

  const threeStarMax = Math.round(board.pairCount * 2.5);
  const twoStarMax = Math.round(board.pairCount * 3.3);
  const hero = document.createElement('div');
  hero.className = 'complete-hero';
  hero.innerHTML = `
    ${renderStarsHtml(evalResult.stars)}
    <h3 class="complete-rank">${evalResult.rank}</h3>
    <div class="complete-sub">${subtitle}</div>
  `;
  wrap.appendChild(hero);

  // Head-to-head verdict banner when completing a Challenge
  if (activeChallenge) {
    const verdict = evaluateChallengeVerdict(board, activeChallenge);
    const verdictBox = document.createElement('div');
    verdictBox.className = `challenge-verdict ${verdict.outcome}`;
    verdictBox.innerHTML = `
      <div class="challenge-verdict-title">${verdict.headline}</div>
      <div class="challenge-verdict-detail tabular">${verdict.detail}</div>
    `;
    wrap.appendChild(verdictBox);
  }

  // Tactile Mastery Scale (replaces raw comparison symbols)
  const scaleWrap = document.createElement('div');
  scaleWrap.className = 'mastery-scale';
  const tiers = [
    { label: 'Photographic', target: `${evalResult.minFlips} flips`, active: evalResult.rank === 'Photographic' },
    { label: 'Razor Sharp', target: `Up to ${threeStarMax}`, active: evalResult.rank === 'Razor Sharp' },
    { label: 'Clean Sweep', target: `Up to ${twoStarMax}`, active: evalResult.rank === 'Clean Sweep' },
    { label: 'Board Cleared', target: `Over ${twoStarMax}`, active: evalResult.rank === 'Board Cleared' },
  ];
  scaleWrap.innerHTML = tiers
    .map(
      (t) => `
      <div class="mastery-tier${t.active ? ' active' : ''}">
        <span class="mastery-tier-name">${t.label}</span>
        <span class="mastery-tier-val tabular">${t.target}</span>
      </div>`,
    )
    .join('');
  wrap.appendChild(scaleWrap);

  const metrics = document.createElement('div');
  metrics.className = 'complete-metrics';
  metrics.innerHTML = `
    <div class="metric-box">
      <span class="stat-label">Flips</span>
      <div class="stat-value tabular">${board.flips} <span style="font-size:11px;color:var(--hud-muted);font-weight:500;">/ ${evalResult.minFlips} min</span></div>
    </div>
    <div class="metric-box">
      <span class="stat-label">Time</span>
      <div class="stat-value tabular">${formatTime(board.elapsedMs)}</div>
    </div>
    <div class="metric-box">
      <span class="stat-label">Best Streak</span>
      <div class="stat-value tabular">${board.bestStreak}</div>
    </div>
  `;
  wrap.appendChild(metrics);

  // Flip-Trace woven strip
  const traceSec = document.createElement('div');
  traceSec.className = 'trace-section';
  traceSec.innerHTML = `
    <div class="trace-header">
      <span class="form-label">Flip-Trace Record</span>
      <span class="trace-legend">Pigment = match · Stone = miss</span>
    </div>
  `;
  const strip = document.createElement('div');
  strip.className = 'trace-strip';
  for (const entry of board.trace) {
    const pip = document.createElement('span');
    pip.className = `trace-dot${entry.hit ? '' : ' miss'}`;
    pip.style.backgroundColor = entry.hit ? entry.pigment : '#A59E92';
    pip.title = entry.hit ? 'Matched pair' : 'Mismatch';
    strip.appendChild(pip);
  }
  traceSec.appendChild(strip);
  wrap.appendChild(traceSec);

  // Global Leaderboard Submission (for Atlas & Daily boards)
  if (board.mode === 'atlas' || board.mode === 'daily') {
    const lbBox = document.createElement('div');
    lbBox.className = 'submit-score-box';
    const configured = isLeaderboardConfigured();
    const lbMode: 'atlas' | 'daily' = board.mode;

    if (!configured) {
      lbBox.innerHTML = `
        <div class="submit-score-row">
          <span class="submit-score-note">Global leaderboard is ready once Supabase keys are added.</span>
        </div>
      `;
    } else {
      lbBox.innerHTML = `
        <div class="trace-header">
          <span class="form-label">Global Leaderboard</span>
          <span class="trace-legend">${board.difficulty[0].toUpperCase() + board.difficulty.slice(1)}</span>
        </div>
      `;
      const row = document.createElement('div');
      row.className = 'submit-score-row';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'name-input';
      input.maxLength = 18;
      input.placeholder = 'Add username to list score';
      input.value = data.playerName;
      input.setAttribute('aria-label', 'Username for global leaderboard');

      const postBtn = document.createElement('button');
      postBtn.type = 'button';
      postBtn.className = 'pill-btn primary';
      postBtn.textContent = 'List Score';

      const statusLine = document.createElement('div');
      statusLine.className = 'submit-score-note';

      const doSubmit = async (nameToUse: string) => {
        const clean = sanitizePlayerName(nameToUse);
        if (clean.length < 2) {
          statusLine.textContent = 'Enter a username (at least 2 characters) to list your score.';
          input.focus();
          return;
        }
        onSavePlayerName(clean);
        input.value = clean;
        postBtn.disabled = true;
        postBtn.textContent = 'Listing…';
        statusLine.textContent = '';

        const res = await submitLeaderboardScore({
          playerName: clean,
          mode: lbMode,
          stageId: theme.id,
          difficulty: board.difficulty,
          dateKey: board.dateKey,
          flips: board.flips,
          timeMs: board.elapsedMs,
          stars: evalResult.stars,
        });

        if (res.status === 'ok') {
          postBtn.textContent = 'Listed';
          input.disabled = true;
          statusLine.innerHTML = '';
          const msg = document.createElement('span');
          msg.textContent = `Listed as ${clean}. `;
          const viewBtn = document.createElement('button');
          viewBtn.type = 'button';
          viewBtn.className = 'inline-link-btn';
          viewBtn.textContent = 'View Global Board';
          viewBtn.addEventListener('click', () => {
            onOpenLeaderboard({
              mode: lbMode,
              stageId: theme.id,
              difficulty: board.difficulty,
            });
          });
          statusLine.appendChild(msg);
          statusLine.appendChild(viewBtn);
        } else if (res.status === 'offline') {
          postBtn.disabled = false;
          postBtn.textContent = 'List Score';
          statusLine.textContent = 'Offline — reconnect to list your score.';
        } else if (res.status === 'error') {
          postBtn.disabled = false;
          postBtn.textContent = 'List Score';
          statusLine.textContent = res.message;
        }
      };

      postBtn.addEventListener('click', () => {
        void doSubmit(input.value);
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          void doSubmit(input.value);
        }
      });

      row.appendChild(input);
      row.appendChild(postBtn);
      lbBox.appendChild(row);
      lbBox.appendChild(statusLine);

      // If the player already set a username, list their score automatically
      if (sanitizePlayerName(data.playerName).length >= 2) {
        void doSubmit(data.playerName);
      } else {
        statusLine.textContent = 'Add a username to list your score on the global leaderboard.';
      }
    }
    wrap.appendChild(lbBox);
  }

  const shareText = formatShareText(board, theme.name, evalResult);

  const actions = document.createElement('div');
  actions.className = 'modal-actions';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'pill-btn';
  copyBtn.innerHTML = `${icons.copy}<span>Copy Result</span>`;
  copyBtn.addEventListener('click', () => onCopy(shareText));
  actions.appendChild(copyBtn);

  const challengeBtn = document.createElement('button');
  challengeBtn.type = 'button';
  challengeBtn.className = 'pill-btn';
  challengeBtn.innerHTML = `${icons.link}<span>${activeChallenge ? 'Send Back' : 'Challenge Friend'}</span>`;
  challengeBtn.addEventListener('click', () => {
    const url = buildChallengeUrl(board, data.playerName || 'A friend');
    onChallengeFriend(url);
  });
  actions.appendChild(challengeBtn);

  const replayBtn = document.createElement('button');
  replayBtn.type = 'button';
  replayBtn.className = 'pill-btn';
  replayBtn.innerHTML = `${icons.restart}<span>Play Again</span>`;
  replayBtn.addEventListener('click', onReplay);
  actions.appendChild(replayBtn);

  if (onNextStage) {
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'pill-btn primary';
    nextBtn.innerHTML = `<span>Next Stage</span>${icons.chevronRight}`;
    nextBtn.addEventListener('click', onNextStage);
    actions.appendChild(nextBtn);
  }

  wrap.appendChild(actions);
  return wrap;
}

export function buildFailedContent(
  board: BoardState,
  theme: StageTheme,
  reason: FailReason,
  patternName: string | null,
  onRetry: () => void,
  onShuffle: () => void,
  onSwitchEasy: () => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '14px';

  const heading = reason === 'time' ? 'Time Expired' : 'Single-Look Spent';
  const detail =
    reason === 'time'
      ? `The ${formatTime(board.timeLimitMs ?? 0)} stage timer ran out on ${theme.name}.`
      : patternName
        ? `You tapped "${patternName}" again without matching it. In Hard mode, each tile may only be inspected once.`
        : 'In Hard mode, each tile may only be inspected once unless completing a match.';

  const hero = document.createElement('div');
  hero.className = 'complete-hero';
  hero.innerHTML = `
    <h3 class="complete-rank">${heading}</h3>
    <div class="complete-sub">${detail}</div>
  `;
  wrap.appendChild(hero);

  const metrics = document.createElement('div');
  metrics.className = 'complete-metrics';
  metrics.innerHTML = `
    <div class="metric-box">
      <span class="stat-label">Pairs</span>
      <div class="stat-value tabular">${board.matchedPairs}/${board.pairCount}</div>
    </div>
    <div class="metric-box">
      <span class="stat-label">Flips</span>
      <div class="stat-value tabular">${board.flips}</div>
    </div>
    <div class="metric-box">
      <span class="stat-label">Time</span>
      <div class="stat-value tabular">${formatTime(board.elapsedMs)}</div>
    </div>
  `;
  wrap.appendChild(metrics);

  const actions = document.createElement('div');
  actions.className = 'modal-actions';

  const easyBtn = document.createElement('button');
  easyBtn.type = 'button';
  easyBtn.className = 'pill-btn';
  easyBtn.textContent = 'Switch to Easy';
  easyBtn.addEventListener('click', onSwitchEasy);
  actions.appendChild(easyBtn);

  if (board.mode !== 'daily') {
    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'pill-btn';
    shuffleBtn.innerHTML = `${icons.shuffle}<span>New Shuffle</span>`;
    shuffleBtn.addEventListener('click', onShuffle);
    actions.appendChild(shuffleBtn);
  }

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'pill-btn primary';
  retryBtn.innerHTML = `${icons.restart}<span>Try Again</span>`;
  retryBtn.addEventListener('click', onRetry);
  actions.appendChild(retryBtn);

  wrap.appendChild(actions);
  return wrap;
}

export type RulesGameKey = 'pairs' | 'kilnCross' | 'glazeCascade' | 'lanternMaze' | 'imprint' | 'echo';

export function buildRulesContent(game: RulesGameKey = 'pairs'): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '14px';

  if (game === 'kilnCross') {
    wrap.innerHTML = `
      <ul class="rules-list">
        <li><strong>Goal:</strong> Swap the 21 ceramic letter tiles into <strong>6 interlocking 5-letter words</strong> (3 across, 3 down) within <strong>15 swaps</strong>.</li>
        <li><strong>How to Swap:</strong> Tap any unlocked tile, then tap a second unlocked tile to trade their positions.</li>
        <li><strong>Color Clues:</strong> <em>Emerald Glaze</em> locks a tile in its exact slot; <em>Antique Gold</em> means the letter belongs in that row or column word in a different slot; <em>Warm Stone</em> means it belongs in another word on the tray.</li>
        <li><strong>2× Gold Intersections &amp; Scoring:</strong> Every letter carries its classic point value (corner number). Locking letters on dashed <em>2×</em> intersections doubles their points, and leftover swaps award up to 5 stars plus bonus points.</li>
        <li><strong>Recall Flip Twist:</strong> When enabled, 4 unlocked tiles flash for 3 seconds then flip face-down. Locking a hidden tile from memory earns <strong>+25 Recall Bonus pts</strong>—or tap <em>Peek (-10 pts)</em> anytime for a quick glance.</li>
      </ul>
    `;
    return wrap;
  }

  if (game === 'glazeCascade') {
    wrap.innerHTML = `
      <ul class="rules-list">
        <li><strong>Goal:</strong> Clear every <strong>Frosted Socket</strong> on the 7×7 tray before running out of moves to advance to the next level.</li>
        <li><strong>How to Play:</strong> Swipe any ceramic tile into an adjacent neighbor—or tap two neighboring tiles—to match <strong>3 or more</strong> identical motifs in a row or column.</li>
        <li><strong>Special Power Tiles:</strong> Match <strong>4</strong> for a <em>Line Clear</em> (sweeps an entire row or column), match an <strong>L or T</strong> shape for a <em>3×3 Burst</em>, or match <strong>5 in a row</strong> for a <em>Wild Seal</em> (swap it with any motif to clear every matching tile on the board).</li>
        <li><strong>Combo Swaps:</strong> Swapping two special tiles together triggers both powers at once.</li>
        <li><strong>3× Recall Gold Twist:</strong> At the start of each level, 3 tiles flash gilded <em>3×</em> for 3 seconds. Matching through a remembered Recall tile triples that cascade’s points and cracks an extra frosted socket.</li>
      </ul>
    `;
    return wrap;
  }

  if (game === 'lanternMaze') {
    wrap.innerHTML = `
      <ul class="rules-list">
        <li><strong>Goal:</strong> Roll your glossy coral <strong>Hero Marble</strong> through 8 handcrafted labyrinths and drop it into the glowing green <strong>Exit Hole</strong>.</li>
        <li><strong>Phone Tilt Controls:</strong> Tap <strong>Enable Phone Tilt</strong> on mobile and gently tilt your phone to steer gravity across the tray. Tap <em>Recenter Tilt</em> anytime to calibrate your comfortable holding angle.</li>
        <li><strong>Desktop &amp; Touch Controls:</strong> Press and drag anywhere on the board to tilt smoothly in any direction, hold the on-screen D-pad arrows, or hold <kbd>Arrows</kbd> / <kbd>WASD</kbd>.</li>
        <li><strong>Blocker Marbles:</strong> Heavy brushed-steel <em>Blocker Marbles</em> sit in key corridors. Tilt carefully to bump and maneuver them into side alcoves so your path opens up.</li>
        <li><strong>Brass Bumpers &amp; Trap Pits:</strong> Golden <em>Brass Bumpers</em> ricochet marbles on contact. Open crimson <em>Trap Pits</em> will swallow your Hero Marble—unless you roll a <strong>Blocker Marble</strong> into a pit first to permanently plug it (+18 pts)!</li>
      </ul>
    `;
    return wrap;
  }

  if (game === 'imprint') {
    wrap.innerHTML = `
      <ul class="rules-list">
        <li><strong>Goal:</strong> Memorize the flashing gilded ceramic tiles and tap every one back from memory across endless escalating grids (<em>3×3 → 4×4 → 5×5 → 6×6</em>).</li>
        <li><strong>Lives:</strong> You start each run with <strong>3 lives</strong>. A wrong tile costs 1 life; clearing a grid advances you to the next level with one more tile to remember.</li>
        <li><strong>Global Ranks:</strong> Your highest level reached posts automatically to the <em>Imprint</em> Global Leaderboard when you have a username set.</li>
      </ul>
    `;
    return wrap;
  }

  if (game === 'echo') {
    wrap.innerHTML = `
      <ul class="rules-list">
        <li><strong>Goal:</strong> Watch and listen to the growing sequence of illuminated ceramic chimes, then tap the tiles back in the exact same order.</li>
        <li><strong>Pacing:</strong> Each completed round adds one new chime to the melody across the 9-note pentatonic pad.</li>
        <li><strong>Global Ranks:</strong> Your longest completed sequence posts automatically to the <em>Echo</em> Global Leaderboard when you have a username set.</li>
      </ul>
    `;
    return wrap;
  }

  wrap.innerHTML = `
    <ul class="rules-list">
      <li><strong>Single-Glance Rule:</strong> At most one unmatched tile stays face-up at a time.</li>
      <li><strong>Match:</strong> Tap a face-down tile that matches the open underside to clear both into their recessed sockets. You can tap the next tile immediately without waiting.</li>
      <li><strong>Mismatch:</strong> If the new underside differs, the previous tile turns back face-down at once while the newly tapped tile stays open so you can chain straight into a known pair.</li>
      <li><strong>Difficulty Modes:</strong> <em>Easy</em> has a calm count-up clock; <em>Medium</em> adds a countdown timer scaled to the board; <em>Hard</em> keeps the countdown timer and allows inspecting each tile only once (a seen tile is marked with a gold pin and may only be tapped again to complete its match).</li>
      <li><strong>Special Suite Twists:</strong> Later suites introduce <em>Wax-Sealed Corners</em> (match an adjacent tile to break the seal) and <em>Flash Glance</em> (a brief opening reveal before tiles turn face-down).</li>
      <li><strong>Pan &amp; Zoom:</strong> Pinch or scroll to inspect large boards closely. Double-tap the empty desk or tray border to toggle zoom.</li>
    </ul>
    <div>
      <div class="form-label" style="margin-bottom:8px;">Keyboard Controls</div>
      <div class="kbd-grid">
        <div><kbd>Arrows</kbd> / <kbd>WASD</kbd> Move focus</div>
        <div><kbd>Enter</kbd> / <kbd>Space</kbd> Flip tile</div>
        <div><kbd>+</kbd> / <kbd>-</kbd> Zoom in / out</div>
        <div><kbd>0</kbd> Fit board</div>
        <div><kbd>R</kbd> Restart board</div>
        <div><kbd>M</kbd> Toggle sound</div>
        <div><kbd>?</kbd> Rules</div>
        <div><kbd>Esc</kbd> Close dialog</div>
      </div>
    </div>
  `;
  return wrap;
}

export function buildInstallGuideContent(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '12px';

  const isIos =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);

  wrap.innerHTML = isIos
    ? `
      <ul class="rules-list">
        <li>Tap the <strong>Share</strong> icon in Safari’s toolbar.</li>
        <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
        <li>Tap <strong>Add</strong> to install Puzzle Hub for offline full-screen play.</li>
      </ul>
    `
    : `
      <ul class="rules-list">
        <li><strong>Chrome / Edge (Desktop):</strong> Click the <strong>Install</strong> icon at the right end of the address bar, or open the browser menu and select <strong>Install Puzzle Hub</strong>.</li>
        <li><strong>Android (Chrome):</strong> Open the browser menu (three dots) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
        <li><strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> and choose <strong>Add to Home Screen</strong>.</li>
      </ul>
    `;
  return wrap;
}

type BooleanSettingKey = 'soundEnabled' | 'hapticsEnabled' | 'reducedMotion' | 'unlockAllStages';

export function buildSettingsContent(
  settings: AppSettings,
  onToggle: (key: BooleanSettingKey, next: boolean) => void,
  onDifficultyChange: (difficulty: Difficulty) => void,
  onColorThemeChange: (colorTheme: ColorTheme) => void,
  installState?: { installed: boolean; onInstall: () => void },
  feedbackCtx?: { playerName: string; stageId: number; difficulty: Difficulty; onSent: () => void },
): HTMLElement {
  const wrap = document.createElement('div');

  // Difficulty selector row
  const diffRow = document.createElement('div');
  diffRow.className = 'setting-row setting-row-col';
  diffRow.innerHTML = `
    <div>
      <div class="setting-title">Difficulty</div>
      <div class="setting-desc">Easy: relaxed · Medium: stage timer · Hard: timer + single look per tile</div>
    </div>
  `;
  const diffTabs = document.createElement('div');
  diffTabs.className = 'diff-tabs';
  const diffs: Array<{ id: Difficulty; label: string }> = [
    { id: 'easy', label: 'Easy' },
    { id: 'medium', label: 'Medium' },
    { id: 'hard', label: 'Hard' },
  ];
  for (const d of diffs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `diff-tab${settings.difficulty === d.id ? ' active' : ''}`;
    btn.textContent = d.label;
    btn.addEventListener('click', () => {
      diffTabs.querySelectorAll('.diff-tab').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      onDifficultyChange(d.id);
    });
    diffTabs.appendChild(btn);
  }
  diffRow.appendChild(diffTabs);
  wrap.appendChild(diffRow);

  // Color Theme selector row — Studio Themes + extensible Holiday Themes
  const themeRow = document.createElement('div');
  themeRow.className = 'setting-row setting-row-col';
  themeRow.innerHTML = `
    <div>
      <div class="setting-title">Color Theme</div>
      <div class="setting-desc">Switch between crisp Studio palettes or Seasonal Holiday themes</div>
    </div>
  `;

  const makeThemeSection = (
    heading: string,
    items: Array<{ id: ColorTheme; label: string; dots: [string, string, string] }>,
  ) => {
    const sec = document.createElement('div');
    sec.className = 'theme-section';
    const lbl = document.createElement('div');
    lbl.className = 'theme-section-label';
    lbl.textContent = heading;
    const grid = document.createElement('div');
    grid.className = 'theme-swatch-grid';
    for (const opt of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-swatch-btn${settings.colorTheme === opt.id ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="swatch-dots" aria-hidden="true">
          <span style="background:${opt.dots[0]}"></span>
          <span style="background:${opt.dots[1]}"></span>
          <span style="background:${opt.dots[2]}"></span>
        </span>
        <span>${opt.label}</span>
      `;
      btn.addEventListener('click', () => {
        themeRow
          .querySelectorAll('.theme-swatch-btn')
          .forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        onColorThemeChange(opt.id);
      });
      grid.appendChild(btn);
    }
    sec.append(lbl, grid);
    return sec;
  };

  themeRow.append(
    makeThemeSection('Studio Themes', [
      { id: 'parchment', label: 'Studio Light', dots: ['#F6F8FB', '#4F46E5', '#F43F5E'] },
      { id: 'midnight', label: 'Obsidian', dots: ['#0B1120', '#38BDF8', '#FBBF24'] },
      { id: 'cobalt', label: 'Electric Cobalt', dots: ['#0F1D3A', '#38BDF8', '#F43F5E'] },
      { id: 'sage', label: 'Mint Daylight', dots: ['#F2F8F5', '#10B981', '#F59E0B'] },
      { id: 'suite', label: 'Suite Adaptive', dots: ['#F8FAFC', '#6366F1', '#F59E0B'] },
    ]),
    makeThemeSection('Holiday Themes', [
      { id: 'christmas', label: 'Nordic Frost · Christmas', dots: ['#0B1F1B', '#F43F5E', '#FBBF24'] },
    ]),
  );
  wrap.appendChild(themeRow);

  const rows: Array<{ key: BooleanSettingKey; title: string; desc: string }> = [
    {
      key: 'soundEnabled',
      title: 'Tabletop Acoustics',
      desc: 'Material-tuned ceramic, wood, brass, and stone sound effects.',
    },
    {
      key: 'hapticsEnabled',
      title: 'Tactile Haptics',
      desc: 'Brief vibration feedback on flip and match on supported devices.',
    },
    {
      key: 'reducedMotion',
      title: 'Reduced Motion',
      desc: 'Replace lifted flip arcs, flecks, and pan inertia with crisp transitions.',
    },
    {
      key: 'unlockAllStages',
      title: 'Unlock All Stages',
      desc: 'Open all Atlas suites immediately without clearing prior boards.',
    },
  ];

  for (const row of rows) {
    const div = document.createElement('div');
    div.className = 'setting-row';

    const text = document.createElement('div');
    text.innerHTML = `<div class="setting-title">${row.title}</div><div class="setting-desc">${row.desc}</div>`;

    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'switch';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-label', row.title);
    sw.setAttribute('aria-checked', String(settings[row.key]));
    sw.addEventListener('click', () => {
      const next = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(next));
      onToggle(row.key, next);
    });

    div.appendChild(text);
    div.appendChild(sw);
    wrap.appendChild(div);
  }

  if (installState && !installState.installed) {
    const installRow = document.createElement('div');
    installRow.className = 'setting-row';
    installRow.innerHTML = `
      <div>
        <div class="setting-title">Install Puzzle Hub</div>
        <div class="setting-desc">Add to your home screen or desktop for offline standalone play.</div>
      </div>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill-btn primary';
    btn.innerHTML = `${icons.install}<span>Install</span>`;
    btn.addEventListener('click', installState.onInstall);
    installRow.appendChild(btn);
    wrap.appendChild(installRow);
  }

  // Quiet in-app Feedback section (saved to Supabase player_feedback)
  if (feedbackCtx && isLeaderboardConfigured()) {
    const fbRow = document.createElement('div');
    fbRow.className = 'setting-row setting-row-col';
    fbRow.innerHTML = `
      <div>
        <div class="setting-title">Share Feedback</div>
        <div class="setting-desc">How is Puzzle Hub feeling so far?</div>
      </div>
    `;

    let selectedRating: FeedbackRating | null = null;
    const rateTabs = document.createElement('div');
    rateTabs.className = 'diff-tabs';
    const ratings: Array<{ id: FeedbackRating; label: string }> = [
      { id: 'love', label: 'Love it' },
      { id: 'good', label: 'Good' },
      { id: 'improve', label: 'Needs work' },
    ];
    for (const r of ratings) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'diff-tab';
      b.textContent = r.label;
      b.addEventListener('click', () => {
        selectedRating = r.id;
        rateTabs.querySelectorAll('.diff-tab').forEach((el) => el.classList.remove('active'));
        b.classList.add('active');
      });
      rateTabs.appendChild(b);
    }

    const noteRow = document.createElement('div');
    noteRow.className = 'submit-score-row';
    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.className = 'name-input';
    noteInput.maxLength = 500;
    noteInput.placeholder = 'Optional note or idea…';
    noteInput.setAttribute('aria-label', 'Optional feedback note');

    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'pill-btn primary';
    sendBtn.textContent = 'Send';

    const fbStatus = document.createElement('div');
    fbStatus.className = 'submit-score-note';

    sendBtn.addEventListener('click', async () => {
      if (!selectedRating) {
        fbStatus.textContent = 'Pick a rating above first.';
        return;
      }
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending…';
      fbStatus.textContent = '';
      const res = await submitPlayerFeedback({
        playerName: feedbackCtx.playerName,
        rating: selectedRating,
        note: noteInput.value,
        stageId: feedbackCtx.stageId,
        difficulty: feedbackCtx.difficulty,
      });
      if (res.ok) {
        sendBtn.textContent = 'Sent';
        noteInput.disabled = true;
        fbStatus.textContent = 'Thank you — feedback received.';
        feedbackCtx.onSent();
      } else {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Send';
        fbStatus.textContent = res.message ?? 'Could not send right now.';
      }
    });

    noteRow.append(noteInput, sendBtn);
    fbRow.append(rateTabs, noteRow, fbStatus);
    wrap.appendChild(fbRow);
  }

  const versionFoot = document.createElement('div');
  versionFoot.className = 'settings-version';
  versionFoot.textContent = 'Puzzle Hub · v2.0';
  wrap.appendChild(versionFoot);

  return wrap;
}

export type LeaderboardTab = 'atlas' | 'daily' | 'mosaic' | 'glaze_flip' | 'maze' | 'imprint' | 'echo';

export function buildLeaderboardContent(
  initial: { mode: LeaderboardTab; stageId: number; difficulty: Difficulty },
  currentPlayerName: string,
  onSavePlayerName: (name: string) => void,
  onChallengeEntry: (entry: LeaderboardEntry) => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '12px';

  let mode: LeaderboardTab = initial.mode;
  let stageId = initial.stageId;
  let difficulty: Difficulty = initial.difficulty;
  let activeName = currentPlayerName;
  const todayKey = getLocalDateKey();

  // Username bar so players can set/update their leaderboard handle anytime
  const userBar = document.createElement('div');
  userBar.className = 'submit-score-box';
  userBar.innerHTML = '<span class="form-label">Your Username</span>';
  const userRow = document.createElement('div');
  userRow.className = 'submit-score-row';
  const userInput = document.createElement('input');
  userInput.type = 'text';
  userInput.className = 'name-input';
  userInput.maxLength = 18;
  userInput.placeholder = 'Enter username to list scores';
  userInput.value = activeName;
  userInput.setAttribute('aria-label', 'Your username');
  const saveUserBtn = document.createElement('button');
  saveUserBtn.type = 'button';
  saveUserBtn.className = 'pill-btn';
  saveUserBtn.textContent = 'Save';
  const userHint = document.createElement('div');
  userHint.className = 'submit-score-note';
  userHint.textContent =
    activeName.length >= 2
      ? `Completed Atlas and Daily boards auto-list as ${activeName}.`
      : 'Add a username (2–18 characters) to list your scores globally.';

  const commitName = () => {
    const clean = sanitizePlayerName(userInput.value);
    if (clean.length < 2) {
      userHint.textContent = 'Username must be at least 2 characters.';
      return;
    }
    activeName = clean;
    userInput.value = clean;
    onSavePlayerName(clean);
    userHint.textContent = `Saved — future scores will list as ${clean}.`;
    void load();
  };
  saveUserBtn.addEventListener('click', commitName);
  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitName();
    }
  });
  userRow.append(userInput, saveUserBtn);
  userBar.append(userRow, userHint);
  wrap.appendChild(userBar);

  // Top filter bar: Daily / Stages / Words / Cascade / Maze / Imprint / Echo
  const modeBar = document.createElement('div');
  modeBar.className = 'lb-mode-tabs lb-mode-tabs-7';
  modeBar.innerHTML = `
    <button type="button" class="diff-tab${mode === 'daily' ? ' active' : ''}" data-lb-mode="daily">Daily</button>
    <button type="button" class="diff-tab${mode === 'atlas' ? ' active' : ''}" data-lb-mode="atlas">Stages</button>
    <button type="button" class="diff-tab${mode === 'mosaic' ? ' active' : ''}" data-lb-mode="mosaic">Words</button>
    <button type="button" class="diff-tab${mode === 'glaze_flip' ? ' active' : ''}" data-lb-mode="glaze_flip">Cascade</button>
    <button type="button" class="diff-tab${mode === 'maze' ? ' active' : ''}" data-lb-mode="maze">Maze</button>
    <button type="button" class="diff-tab${mode === 'imprint' ? ' active' : ''}" data-lb-mode="imprint">Imprint</button>
    <button type="button" class="diff-tab${mode === 'echo' ? ' active' : ''}" data-lb-mode="echo">Echo</button>
  `;
  wrap.appendChild(modeBar);

  // Stage dropdown (visible in Stages tab)
  const stageSelect = document.createElement('select');
  stageSelect.className = 'theme-select';
  stageSelect.setAttribute('aria-label', 'Select stage leaderboard');
  for (const s of STAGES) {
    const opt = document.createElement('option');
    opt.value = String(s.id);
    opt.textContent = `${s.id}. ${s.name} (${s.cols}×${s.rows})`;
    if (s.id === stageId) opt.selected = true;
    stageSelect.appendChild(opt);
  }
  stageSelect.style.display = mode === 'atlas' ? 'block' : 'none';
  wrap.appendChild(stageSelect);

  // Difficulty tabs (only for Daily / Stages)
  const diffBar = document.createElement('div');
  diffBar.className = 'diff-tabs';
  diffBar.innerHTML = `
    <button type="button" class="diff-tab${difficulty === 'easy' ? ' active' : ''}" data-lb-diff="easy">Easy</button>
    <button type="button" class="diff-tab${difficulty === 'medium' ? ' active' : ''}" data-lb-diff="medium">Medium</button>
    <button type="button" class="diff-tab${difficulty === 'hard' ? ' active' : ''}" data-lb-diff="hard">Hard</button>
  `;
  diffBar.style.display = mode === 'daily' || mode === 'atlas' ? 'grid' : 'none';
  wrap.appendChild(diffBar);

  // Results container
  const listWrap = document.createElement('div');
  listWrap.className = 'lb-list-wrap';
  wrap.appendChild(listWrap);

  let reqToken = 0;

  async function load(): Promise<void> {
    const token = ++reqToken;
    listWrap.innerHTML = '<div class="lb-empty">Loading global scores…</div>';

    if (mode === 'maze') {
      const mRes = await fetchLeaderboard({
        mode: 'atlas',
        stageId: 99,
        difficulty: 'easy',
        limit: 50,
      });
      if (token !== reqToken) return;
      if (mRes.status === 'unconfigured') {
        listWrap.innerHTML = '<div class="lb-empty">Database not connected yet.</div>';
        return;
      }
      if (mRes.status === 'offline') {
        listWrap.innerHTML = '<div class="lb-empty">Offline — reconnect to view global rankings.</div>';
        return;
      }
      if (mRes.status === 'error') {
        listWrap.innerHTML = `<div class="lb-empty">${mRes.message}</div>`;
        return;
      }
      if (mRes.entries.length === 0) {
        listWrap.innerHTML = '<div class="lb-empty">No Marble Maze scores posted yet. Roll into the exit hole to claim #1.</div>';
        return;
      }
      const me = activeName.trim().toLowerCase();
      const table = document.createElement('table');
      table.className = 'lb-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th class="lb-col-rank">#</th>
            <th>Player</th>
            <th class="lb-col-num">Score</th>
            <th class="lb-col-num">Time</th>
          </tr>
        </thead>
        <tbody></tbody>
      `;
      const tbody = table.querySelector('tbody')!;
      mRes.entries.forEach((entry, idx) => {
        const tr = document.createElement('tr');
        if (me && entry.player_name.trim().toLowerCase() === me) {
          tr.className = 'lb-row-me';
        }
        const rankCell = document.createElement('td');
        rankCell.className = 'lb-col-rank tabular';
        rankCell.textContent = String(idx + 1);

        const nameCell = document.createElement('td');
        nameCell.className = 'lb-col-name';
        nameCell.textContent = entry.player_name;

        const scoreCell = document.createElement('td');
        scoreCell.className = 'lb-col-num tabular';
        scoreCell.textContent = String(Math.max(1, 500 - entry.flips));

        const timeCell = document.createElement('td');
        timeCell.className = 'lb-col-num tabular';
        timeCell.textContent = formatTime(entry.time_ms);

        tr.append(rankCell, nameCell, scoreCell, timeCell);
        tbody.appendChild(tr);
      });
      listWrap.innerHTML = '';
      listWrap.appendChild(table);
      return;
    }

    if (mode === 'imprint' || mode === 'echo' || mode === 'mosaic' || mode === 'glaze_flip') {
      const bRes = await fetchBrainGameLeaderboard(mode as BrainGameId, 50);
      if (token !== reqToken) return;
      if (bRes.status === 'unconfigured') {
        listWrap.innerHTML = '<div class="lb-empty">Database not connected yet.</div>';
        return;
      }
      if (bRes.status === 'offline') {
        listWrap.innerHTML = '<div class="lb-empty">Offline — reconnect to view global rankings.</div>';
        return;
      }
      if (bRes.status === 'error') {
        listWrap.innerHTML = `<div class="lb-empty">${bRes.message}</div>`;
        return;
      }
      if (bRes.entries.length === 0) {
        const gameTitle =
          mode === 'mosaic'
            ? 'Kiln Cross'
            : mode === 'glaze_flip'
              ? 'Glaze Cascade'
              : mode === 'imprint'
                ? 'Imprint'
                : 'Echo';
        listWrap.innerHTML = `<div class="lb-empty">No ${gameTitle} scores posted yet. Play a round to claim #1.</div>`;
        return;
      }

      const me = activeName.trim().toLowerCase();
      const scoreLabel =
        mode === 'mosaic' || mode === 'glaze_flip'
          ? 'Score'
          : mode === 'imprint'
            ? 'Levels'
            : 'Sequence';
      const table = document.createElement('table');
      table.className = 'lb-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th class="lb-col-rank">#</th>
            <th>Player</th>
            <th class="lb-col-num">${scoreLabel}</th>
          </tr>
        </thead>
        <tbody></tbody>
      `;
      const tbody = table.querySelector('tbody')!;
      bRes.entries.forEach((entry, idx) => {
        const tr = document.createElement('tr');
        if (me && entry.player_name.trim().toLowerCase() === me) {
          tr.className = 'lb-row-me';
        }
        const rankCell = document.createElement('td');
        rankCell.className = 'lb-col-rank tabular';
        rankCell.textContent = String(idx + 1);

        const nameCell = document.createElement('td');
        nameCell.className = 'lb-col-name';
        nameCell.textContent = entry.player_name;

        const scoreCell = document.createElement('td');
        scoreCell.className = 'lb-col-num tabular';
        scoreCell.textContent = String(entry.score);

        tr.append(rankCell, nameCell, scoreCell);
        tbody.appendChild(tr);
      });
      listWrap.innerHTML = '';
      listWrap.appendChild(table);
      return;
    }

    const res = await fetchLeaderboard({
      mode,
      stageId,
      dateKey: todayKey,
      difficulty,
      limit: 50,
    });
    if (token !== reqToken) return;

    if (res.status === 'unconfigured') {
      listWrap.innerHTML = `
        <div class="lb-empty">
          <strong>Database not connected yet.</strong><br/>
          Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your Vercel environment variables to activate live global rankings.
        </div>
      `;
      return;
    }
    if (res.status === 'offline') {
      listWrap.innerHTML = '<div class="lb-empty">Offline — reconnect to view global rankings.</div>';
      return;
    }
    if (res.status === 'error') {
      listWrap.innerHTML = `<div class="lb-empty">${res.message}</div>`;
      return;
    }
    if (res.entries.length === 0) {
      listWrap.innerHTML =
        '<div class="lb-empty">No scores posted for this board yet. Clear it to claim #1.</div>';
      return;
    }

    const me = activeName.trim().toLowerCase();
    const table = document.createElement('table');
    table.className = 'lb-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th class="lb-col-rank">#</th>
          <th>Player</th>
          <th class="lb-col-num">Flips</th>
          <th class="lb-col-num">Time</th>
          <th class="lb-col-stars">Rank</th>
          <th class="lb-col-action"></th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector('tbody')!;
    res.entries.forEach((entry, idx) => {
      const tr = document.createElement('tr');
      if (me && entry.player_name.trim().toLowerCase() === me) {
        tr.className = 'lb-row-me';
      }
      const rankCell = document.createElement('td');
      rankCell.className = 'lb-col-rank tabular';
      rankCell.textContent = String(idx + 1);

      const nameCell = document.createElement('td');
      nameCell.className = 'lb-col-name';
      nameCell.textContent = entry.player_name;

      const flipsCell = document.createElement('td');
      flipsCell.className = 'lb-col-num tabular';
      flipsCell.textContent = String(entry.flips);

      const timeCell = document.createElement('td');
      timeCell.className = 'lb-col-num tabular';
      timeCell.textContent = formatTime(entry.time_ms);

      const starsCell = document.createElement('td');
      starsCell.className = 'lb-col-stars';
      starsCell.innerHTML = renderStarsHtml(entry.stars);

      const actionCell = document.createElement('td');
      actionCell.className = 'lb-col-action';
      const beatBtn = document.createElement('button');
      beatBtn.type = 'button';
      beatBtn.className = 'lb-challenge-btn';
      beatBtn.textContent = 'Challenge';
      beatBtn.title = `Challenge ${entry.player_name}’s score (${entry.flips} flips)`;
      beatBtn.addEventListener('click', () => onChallengeEntry(entry));
      actionCell.appendChild(beatBtn);

      tr.append(rankCell, nameCell, flipsCell, timeCell, starsCell, actionCell);
      tbody.appendChild(tr);
    });

    listWrap.innerHTML = '';
    listWrap.appendChild(table);
  }

  modeBar.querySelectorAll<HTMLButtonElement>('[data-lb-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.lbMode as LeaderboardTab;
      modeBar.querySelectorAll('.diff-tab').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      stageSelect.style.display = mode === 'atlas' ? 'block' : 'none';
      diffBar.style.display = mode === 'daily' || mode === 'atlas' ? 'grid' : 'none';
      void load();
    });
  });

  stageSelect.addEventListener('change', () => {
    stageId = Number(stageSelect.value) || 1;
    void load();
  });

  diffBar.querySelectorAll<HTMLButtonElement>('[data-lb-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      difficulty = btn.dataset.lbDiff as Difficulty;
      diffBar.querySelectorAll('.diff-tab').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      void load();
    });
  });

  void load();
  return wrap;
}
