import '@fontsource-variable/outfit';
import '@fontsource-variable/plus-jakarta-sans';
import './styles/main.css';
import { inject } from '@vercel/analytics';
import { registerSW } from 'virtual:pwa-register';
import type {
  BoardState,
  ColorTheme,
  Difficulty,
  FailReason,
  GameMode,
  PersistedData,
  StageTheme,
} from './types/game';
import { getStageById, SEASONAL_STAGE_ID, STAGES } from './themes';
import {
  getDailySeed,
  getDailyStageId,
  getLocalDateKey,
  randomSeed,
} from './game/rng';
import {
  formatChallengeSummary,
  parseChallengeParam,
  type ActiveChallenge,
} from './game/challenge';
import {
  createBoard,
  evaluateRank,
  formatTime,
  restoreBoard,
  serializeBoard,
  tapTile,
} from './game/engine';
import type { LeaderboardEntry } from './services/leaderboard';
import { BoardCamera } from './game/camera';
import { BoardRenderer } from './game/renderer';
import { SoundEngine } from './audio/soundEngine';
import {
  getStageRecord,
  loadPersistedData,
  recordAtlasCompletion,
  recordDailyCompletion,
  saveActiveSession,
  savePersistedData,
  updateSettings,
} from './storage/persistence';
import { icons } from './ui/icons';
import {
  buildAtlasContent,
  buildCompletionContent,
  buildFailedContent,
  buildFreePlayContent,
  buildInstallGuideContent,
  buildLeaderboardContent,
  buildRulesContent,
  buildSettingsContent,
  copyTextWithFallback,
  type LeaderboardTab,
  type RulesGameKey,
} from './ui/modals';
import { buildBrainGamesView } from './ui/brainGames';
import { buildKilnCrossView } from './ui/kilnCrossView';
import { buildGlazeCascadeView } from './ui/glazeCascadeView';
import { buildLanternMazeView } from './ui/lanternMazeView';
import { CelebrationEngine } from './ui/celebrations';
import { renderStageGallery } from './ui/gallery';

const root = document.getElementById('app')!;
inject();

// Check for isolated motif inspection view (?gallery=3)
const urlParams = new URLSearchParams(window.location.search);
const galleryParam = urlParams.get('gallery');
if (galleryParam) {
  const stageNum = Math.max(1, Math.min(STAGES.length, Number(galleryParam) || 1));
  renderStageGallery(root, stageNum);
} else {
  bootstrapGame(root);
}

interface BeforeInstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function bootstrapGame(mount: HTMLElement): void {
  const data: PersistedData = loadPersistedData();
  const sound = new SoundEngine();
  sound.setEnabled(data.settings.soundEnabled);
  sound.setHapticsEnabled(data.settings.hapticsEnabled);

  let deferredInstallEvent: BeforeInstallEvent | null = null;
  let isAppInstalled =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;

  let currentTheme: StageTheme = getStageById(1);
  let board: BoardState;
  let activeChallenge: ActiveChallenge | null = null;
  let pendingLinkChallenge: ActiveChallenge | null = parseChallengeParam(
    new URLSearchParams(window.location.search).get('c'),
  );
  let shuffleTimers: number[] = [];
  let completionTimer: number | null = null;
  let toastTimer: number | null = null;
  let modalOpen = false;
  let modalCleanup: (() => void) | null = null;
  let returnToHubOnModalDismiss = false;
  let coverOpen = true;
  let flashLockActive = false;
  let flashTimer: number | null = null;
  let chapterTimer: number | null = null;
  let lastFrameTime = performance.now();
  let lastTickPersist = 0;

  const ROMAN = [
    'I',
    'II',
    'III',
    'IV',
    'V',
    'VI',
    'VII',
    'VIII',
    'IX',
    'X',
    'XI',
    'XII',
    'XIII',
    'XIV',
    'XV',
    'XVI',
  ];

  // Build application DOM shell
  mount.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand-group">
          <button type="button" class="brand-mark" data-brand-contact data-tooltip="daryl.created@gmail.com" data-tooltip-pos="bottom-start" aria-label="Contact daryl.created@gmail.com">${icons.brandMark}</button>
          <button type="button" class="stage-pill" id="m-stage-btn" aria-label="Open Atlas stage picker">
            <span class="stage-pill-label" id="m-stage-name"></span>
            <span class="stage-pill-grid tabular" id="m-stage-grid"></span>
          </button>
        </div>
        <div class="top-actions">
          <button type="button" class="icon-btn" id="m-lb-btn" data-tooltip="Global Leaderboard" data-tooltip-pos="bottom" aria-label="Global Leaderboard">${icons.leaderboard}</button>
          <button type="button" class="icon-btn" id="m-mode-daily" data-tooltip="Daily Board" data-tooltip-pos="bottom" aria-label="Daily Board">${icons.calendar}</button>
          <button type="button" class="icon-btn" id="m-mode-free" data-tooltip="Free Play" data-tooltip-pos="bottom" aria-label="Free Play">${icons.sliders}</button>
          <button type="button" class="icon-btn" id="m-help-btn" data-tooltip="How to Play" data-tooltip-pos="bottom" aria-label="How to Play">${icons.help}</button>
          <button type="button" class="icon-btn" id="m-settings-btn" data-tooltip="Settings" data-tooltip-pos="bottom-end" aria-label="Settings">${icons.settings}</button>
        </div>
      </header>

      <section class="stat-strip" aria-label="Board statistics">
        <div class="stat-cell"><span class="stat-label">Flips</span><span class="stat-value tabular" id="m-flips">0</span></div>
        <div class="stat-cell"><span class="stat-label">Pairs</span><span class="stat-value tabular" id="m-pairs">0/6</span></div>
        <div class="stat-cell"><span class="stat-label">Streak</span><span class="stat-value tabular accent" id="m-streak">0</span></div>
        <div class="stat-cell"><span class="stat-label">Best</span><span class="stat-value tabular" id="m-best">—</span></div>
        <div class="stat-cell"><span class="stat-label">Time</span><span class="stat-value tabular" id="m-time">0:00</span></div>
        <div class="progress-track mobile-progress" aria-hidden="true"><div class="progress-fill" id="m-progress-fill"></div></div>
      </section>

      <aside class="sidebar" aria-label="Game controls and status">
        <div class="sidebar-top">
          <div class="sidebar-header">
            <div class="sidebar-brand" data-brand-contact role="button" tabindex="0" data-tooltip="daryl.created@gmail.com" data-tooltip-pos="bottom-start" aria-label="Contact daryl.created@gmail.com">
              <span class="brand-mark">${icons.brandMark}</span>
              <div class="sidebar-brand-text">
                <h1>Puzzle Hub</h1>
                <span class="brand-tagline">Pairs · Tile Craft</span>
              </div>
            </div>
            <div class="top-actions">
              <button type="button" class="icon-btn" id="d-home-btn" data-tooltip="Game Studio" data-tooltip-pos="bottom" aria-label="Game Studio">${icons.home}</button>
              <button type="button" class="icon-btn" id="d-sound-btn" data-tooltip="Sound (M)" data-tooltip-pos="bottom" aria-label="Toggle sound"></button>
              <button type="button" class="icon-btn" id="d-help-btn" data-tooltip="How to Play (?)" data-tooltip-pos="bottom" aria-label="How to Play">${icons.help}</button>
              <button type="button" class="icon-btn" id="d-settings-btn" data-tooltip="Settings" data-tooltip-pos="bottom-end" aria-label="Settings">${icons.settings}</button>
            </div>
          </div>

          <div class="mode-tabs" role="tablist" aria-label="Game mode">
            <button type="button" class="mode-tab" data-mode="atlas" role="tab">${icons.atlas}<span>Atlas</span></button>
            <button type="button" class="mode-tab" data-mode="daily" role="tab">${icons.calendar}<span>Daily</span></button>
            <button type="button" class="mode-tab" data-mode="free" role="tab">${icons.sliders}<span>Free</span></button>
          </div>

          <div class="diff-tabs" role="radiogroup" aria-label="Difficulty">
            <button type="button" class="diff-tab" data-diff="easy">Easy</button>
            <button type="button" class="diff-tab" data-diff="medium">Medium</button>
            <button type="button" class="diff-tab" data-diff="hard">Hard</button>
          </div>

          <button type="button" class="stage-card" id="d-stage-btn" aria-label="Choose stage">
            <div class="stage-card-kicker">
              <span id="d-stage-kicker">Stage 1 · Atlas</span>
              <span class="tabular" id="d-stage-grid">4×3</span>
            </div>
            <div class="stage-card-title" id="d-stage-name">Kiln &amp; Cobalt</div>
            <div class="stage-card-sub" id="d-stage-sub">Stoneware &amp; Mediterranean majolica</div>
          </button>

          <div class="metrics-tray">
            <div class="sidebar-stats">
              <div class="sidebar-stat"><span class="stat-label">Flips</span><span class="stat-value tabular" id="d-flips">0</span></div>
              <div class="sidebar-stat"><span class="stat-label">Pairs</span><span class="stat-value tabular" id="d-pairs">0/6</span></div>
              <div class="sidebar-stat"><span class="stat-label">Streak</span><span class="stat-value tabular accent" id="d-streak">0</span></div>
              <div class="sidebar-stat"><span class="stat-label">Best</span><span class="stat-value tabular" id="d-best">—</span></div>
              <div class="sidebar-stat wide"><span class="stat-label">Time</span><span class="stat-value tabular" id="d-time">0:00</span></div>
            </div>
            <div class="progress-track" aria-hidden="true"><div class="progress-fill" id="d-progress-fill"></div></div>
          </div>

          <div class="plate-box" aria-live="polite">
            <span class="plate-kicker" id="d-plate-kicker">Underside</span>
            <div class="plate-name-row">
              <span class="plate-swatch" id="d-plate-swatch" aria-hidden="true"></span>
              <div class="plate-name" id="d-plate-name">Resting</div>
            </div>
            <div class="plate-note" id="d-plate-note">Tap a tile to inspect its underside</div>
          </div>
        </div>

        <div class="sidebar-actions">
          <div class="sidebar-row">
            <button type="button" class="pill-btn" id="d-restart-btn">${icons.restart}<span>Restart</span></button>
            <button type="button" class="pill-btn" id="d-shuffle-btn">${icons.shuffle}<span>Shuffle</span></button>
          </div>
          <div class="sidebar-row">
            <button type="button" class="pill-btn" id="d-atlas-btn">${icons.atlas}<span>Atlas</span></button>
            <button type="button" class="pill-btn" id="d-lb-btn">${icons.leaderboard}<span>Ranks</span></button>
          </div>
          <button type="button" class="pill-btn" id="d-hub-footer-btn">${icons.home}<span>All Games</span></button>
        </div>
      </aside>

      <main class="playfield" id="playfield">
        <canvas class="board-canvas" id="board-canvas" tabindex="-1" aria-label="Puzzle Hub tile board"></canvas>

        <div class="chapter-banner" id="chapter-banner" aria-hidden="true">
          <span class="chapter-num" id="chapter-num">I</span>
          <span class="chapter-sep">·</span>
          <span class="chapter-name" id="chapter-name">Kiln &amp; Cobalt</span>
        </div>

        <div class="challenge-pill" id="challenge-pill" aria-live="polite">
          <span id="challenge-pill-text"></span>
          <button type="button" id="challenge-pill-clear" data-tooltip="Exit Challenge" data-tooltip-pos="bottom-end" aria-label="Exit challenge">${icons.close}</button>
        </div>

        <button type="button" class="tile-beacon" id="tile-beacon" data-tooltip="Center on Open Tile" aria-label="Center on open tile">
          ${icons.arrow}
        </button>

        <div class="zoom-capsule" id="zoom-capsule" aria-label="Zoom controls">
          <button type="button" class="zoom-btn" id="zoom-out-btn" data-tooltip="Zoom Out (-)" aria-label="Zoom out">${icons.zoomOut}</button>
          <button type="button" class="zoom-btn" id="zoom-fit-btn" data-tooltip="Fit Board (0)" aria-label="Fit board">${icons.fitView}</button>
          <button type="button" class="zoom-btn" id="zoom-in-btn" data-tooltip="Zoom In (+)" data-tooltip-pos="top-end" aria-label="Zoom in">${icons.zoomIn}</button>
          <button type="button" class="zoom-btn" id="zoom-fs-btn" data-tooltip="Fullscreen" data-tooltip-pos="top-end" aria-label="Toggle fullscreen" style="display:none;">${icons.fullscreen}</button>
        </div>
      </main>

      <footer class="bottombar">
        <div class="status-copy" aria-live="polite">
          <div class="plate-name-row">
            <span class="plate-swatch" id="m-plate-swatch" aria-hidden="true"></span>
            <div class="status-primary" id="m-status-primary">Tap a tile to inspect its underside</div>
          </div>
          <div class="status-secondary" id="m-status-secondary"></div>
        </div>
        <div class="bottom-actions">
          <button type="button" class="icon-btn" id="m-home-btn" data-tooltip="All Games" aria-label="All Games">${icons.home}</button>
          <button type="button" class="pill-btn" id="m-restart-btn" aria-label="Restart board">
            ${icons.restart}<span>Restart</span>
          </button>
        </div>
      </footer>
    </div>

    <div class="title-cover open" id="title-cover" role="dialog" aria-modal="true" aria-label="Puzzle Hub game studio">
      <div class="hub-shell">
        <div class="hub-header">
          <div class="hub-brand" data-brand-contact role="button" tabindex="0" data-tooltip="daryl.created@gmail.com" data-tooltip-pos="bottom-start" aria-label="Puzzle Hub · daryl.created@gmail.com">
            <div class="cover-emblem">
              <svg width="44" height="44" viewBox="0 0 128 128" fill="none" aria-hidden="true">
                <rect width="128" height="128" rx="30" fill="#0F172A"/>
                <rect x="14" y="14" width="100" height="100" rx="22" fill="#1E293B"/>
                <rect x="20" y="20" width="41" height="41" rx="11" fill="#4F46E5"/>
                <path d="M40.5 28 L44 37 L53 40.5 L44 44 L40.5 53 L37 44 L28 40.5 L37 37 Z" fill="#FFFFFF"/>
                <circle cx="40.5" cy="40.5" r="3" fill="#F43F5E"/>
                <rect x="67" y="20" width="41" height="41" rx="11" fill="#F59E0B"/>
                <rect x="76.5" y="29.5" width="9" height="9" rx="2.5" fill="#FFFFFF"/>
                <rect x="89.5" y="29.5" width="9" height="9" rx="2.5" fill="#0F172A"/>
                <rect x="76.5" y="42.5" width="9" height="9" rx="2.5" fill="#0F172A"/>
                <rect x="89.5" y="42.5" width="9" height="9" rx="2.5" fill="#FFFFFF"/>
                <rect x="20" y="67" width="41" height="41" rx="11" fill="#F43F5E"/>
                <circle cx="40.5" cy="87.5" r="10" stroke="#FFFFFF" stroke-width="2.6"/>
                <path d="M40.5 77.5 V97.5 M30.5 87.5 H50.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
                <circle cx="40.5" cy="87.5" r="3.4" fill="#FBBF24"/>
                <rect x="67" y="67" width="41" height="41" rx="11" fill="#10B981"/>
                <circle cx="87.5" cy="87.5" r="10.5" stroke="#FFFFFF" stroke-width="2.2"/>
                <circle cx="87.5" cy="87.5" r="5" stroke="#FEF08A" stroke-width="2.4"/>
                <circle cx="64" cy="64" r="11.5" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/>
                <circle cx="64" cy="64" r="4.2" fill="#38BDF8"/>
              </svg>
            </div>
            <div class="hub-brand-text">
              <h2 class="hub-title" id="cover-title">PUZZLE HUB</h2>
              <p class="hub-subtitle" id="cover-tagline">6 Modern Brain Games</p>
            </div>
          </div>
          <div class="hub-header-right">
            <div class="hub-user-box">
              <span class="hub-user-icon" aria-hidden="true">${icons.user}</span>
              <input
                type="text"
                class="name-input hub-name-input"
                id="cover-username-input"
                maxlength="18"
                placeholder="Player name"
                aria-label="Username for global leaderboard"
              />
            </div>
            <button type="button" class="icon-btn" id="cover-theme-btn" data-tooltip="Switch Theme" data-tooltip-pos="bottom-end" aria-label="Switch color theme">${icons.sun}</button>
            <button type="button" class="icon-btn" id="cover-settings-btn" data-tooltip="Settings & Themes" data-tooltip-pos="bottom-end" aria-label="Settings and themes">${icons.settings}</button>
          </div>
        </div>

        <!-- Incoming Challenge Spotlight (shown only on ?c=... links) -->
        <div class="cover-challenge-card" id="cover-challenge-card" style="display:none;">
          <div class="cover-challenge-meta" id="cover-challenge-meta"></div>
          <div class="cover-challenge-target tabular" id="cover-challenge-target"></div>
          <button type="button" class="pill-btn primary cover-play" id="cover-accept-btn" style="margin-top:8px;">Accept Challenge</button>
        </div>

        <!-- Holiday Seasonal Spotlight Banner -->
        <button type="button" class="seasonal-banner" id="cover-seasonal-btn">
          <div class="seasonal-banner-left">
            <div class="seasonal-banner-art">${icons.artWinter}</div>
            <div class="seasonal-banner-copy">
              <div class="seasonal-banner-kicker">${icons.snowflake}<span>Seasonal Event · 4×6 Holiday Board</span></div>
              <div class="seasonal-banner-title">Winter Hearth</div>
              <div class="seasonal-banner-desc">12 festive motifs with snowfall — play anytime</div>
            </div>
          </div>
          <span class="seasonal-banner-cta">Play Holiday →</span>
        </button>

        <!-- 6 Equal Modern Bento Game Cards -->
        <div class="hub-games-grid hub-six-games" id="hub-games-grid">
          <!-- Game 1: Pairs -->
          <div class="game-card standalone-card" data-accent="indigo">
            <div class="standalone-art-banner">${icons.artPairs}</div>
            <div class="game-card-head">
              <div class="game-card-title">Pairs</div>
              <span class="game-badge accent">Pattern Memory</span>
            </div>
            <div class="game-card-desc">Single-glance tile matching across 16 custom suites.</div>

            <div class="cover-diff-wrap compact-diff" id="cover-diff-wrap">
              <div class="diff-tabs" role="radiogroup" aria-label="Select difficulty">
                <button type="button" class="diff-tab" data-diff="easy">Easy</button>
                <button type="button" class="diff-tab" data-diff="medium">Medium</button>
                <button type="button" class="diff-tab" data-diff="hard">Hard</button>
              </div>
              <div class="cover-diff-note" id="cover-diff-note">Relaxed play · no time limit</div>
            </div>

            <div class="standalone-card-footer">
              <div class="standalone-sub-links">
                <button type="button" class="sub-link-btn" id="cover-stage1-btn" style="display:none;"><span>Stage 1</span></button>
                <button type="button" class="sub-link-btn" id="cover-daily-btn">${icons.calendar}<span>Daily</span></button>
                <button type="button" class="sub-link-btn" id="cover-atlas-btn">${icons.atlas}<span>Atlas</span></button>
              </div>
              <button type="button" class="pill-btn primary standalone-play-btn" id="cover-play-btn">Play Pairs</button>
            </div>
          </div>

          <!-- Game 2: Kiln Cross -->
          <div class="game-card standalone-card" data-accent="emerald">
            <div class="standalone-art-banner">${icons.artKilnCross}</div>
            <div class="game-card-head">
              <div class="game-card-title">Kiln Cross</div>
              <span class="game-badge accent tabular" id="hub-kilncross-best">Word Swap</span>
            </div>
            <div class="game-card-desc">Swap 21 letters into 6 intersecting words with Recall Flip.</div>
            <div class="standalone-meta-note">Daily + Endless · 15 swaps</div>
            <div class="standalone-card-footer">
              <button type="button" class="pill-btn primary standalone-play-btn" id="cover-kilncross-btn">Play Kiln Cross</button>
            </div>
          </div>

          <!-- Game 3: Glaze Cascade -->
          <div class="game-card standalone-card" data-accent="rose">
            <div class="standalone-art-banner">${icons.artGlazeCascade}</div>
            <div class="game-card-head">
              <div class="game-card-title">Glaze Cascade</div>
              <span class="game-badge accent tabular" id="hub-cascade-best">Match-3</span>
            </div>
            <div class="game-card-desc">Shatter gems, clear frost, and chain 3× Recall combos.</div>
            <div class="standalone-meta-note">Line · 3×3 Burst · Wild Seal</div>
            <div class="standalone-card-footer">
              <button type="button" class="pill-btn primary standalone-play-btn" id="cover-cascade-btn">Play Cascade</button>
            </div>
          </div>

          <!-- Game 4: Marble Maze (Tilt-Physics Labyrinth) -->
          <div class="game-card standalone-card" data-accent="teal">
            <div class="standalone-art-banner">${icons.artLanternMaze}</div>
            <div class="game-card-head">
              <div class="game-card-title">Marble Maze</div>
              <span class="game-badge accent tabular" id="hub-maze-best">Tilt Physics</span>
            </div>
            <div class="game-card-desc">Tilt your phone to roll your marble to the exit hole—maneuver blocker marbles out of your path.</div>
            <div class="standalone-meta-note">Phone tilt · Blocker physics · 8 levels</div>
            <div class="standalone-card-footer">
              <button type="button" class="pill-btn primary standalone-play-btn" id="cover-maze-btn">Play Marble Maze</button>
            </div>
          </div>

          <!-- Game 5: Imprint -->
          <div class="game-card standalone-card" data-accent="sky">
            <div class="standalone-art-banner">${icons.artImprint}</div>
            <div class="game-card-head">
              <div class="game-card-title">Imprint</div>
              <span class="game-badge accent tabular" id="hub-imprint-best">Matrix</span>
            </div>
            <div class="game-card-desc">Memorize flashing tiles across expanding 3×3 to 6×6 grids.</div>
            <div class="standalone-meta-note">3 lives · endless levels</div>
            <div class="standalone-card-footer">
              <button type="button" class="pill-btn primary standalone-play-btn" id="cover-imprint-btn">Play Imprint</button>
            </div>
          </div>

          <!-- Game 6: Echo -->
          <div class="game-card standalone-card" data-accent="mint">
            <div class="standalone-art-banner">${icons.artEcho}</div>
            <div class="game-card-head">
              <div class="game-card-title">Echo</div>
              <span class="game-badge accent tabular" id="hub-echo-best">Chimes</span>
            </div>
            <div class="game-card-desc">Watch and replay growing pentatonic synth chime orders.</div>
            <div class="standalone-meta-note">9-note pad · endless rounds</div>
            <div class="standalone-card-footer">
              <button type="button" class="pill-btn primary standalone-play-btn" id="cover-echo-btn">Play Echo</button>
            </div>
          </div>
        </div>

        <div class="hub-footer">
          <div class="hub-footer-btns">
            <button type="button" class="pill-btn" id="cover-lb-btn">${icons.leaderboard}<span>Global Ranks</span></button>
            <button type="button" class="pill-btn" id="cover-install-btn" style="display:none;">${icons.install}<span>Install App</span></button>
          </div>
          <a class="hub-contact" href="mailto:daryl.created@gmail.com">daryl.created@gmail.com</a>
        </div>
      </div>
    </div>

    <!-- Full-Screen Standalone Game View for Imprint & Echo -->
    <div class="studio-screen" id="studio-screen" role="region" aria-label="Standalone game">
      <header class="studio-topbar">
        <button type="button" class="pill-btn studio-home-btn" id="studio-home-btn" aria-label="Return to Home Screen">
          ${icons.home}<span>Home</span>
        </button>
        <div class="studio-title-group">
          <h2 class="studio-title" id="studio-title">Imprint</h2>
          <span class="studio-subtitle" id="studio-subtitle">Spatial Memory Matrix</span>
        </div>
        <div class="top-actions">
          <button type="button" class="icon-btn" id="studio-ranks-btn" data-tooltip="Global Ranks" data-tooltip-pos="bottom" aria-label="Global Ranks">${icons.leaderboard}</button>
          <button type="button" class="icon-btn" id="studio-sound-btn" data-tooltip="Sound (M)" data-tooltip-pos="bottom" aria-label="Toggle sound"></button>
          <button type="button" class="icon-btn" id="studio-help-btn" data-tooltip="How to Play (?)" data-tooltip-pos="bottom" aria-label="How to Play">${icons.help}</button>
          <button type="button" class="icon-btn" id="studio-settings-btn" data-tooltip="Settings" data-tooltip-pos="bottom-end" aria-label="Settings">${icons.settings}</button>
        </div>
      </header>
      <div class="studio-stage">
        <div class="studio-stage-inner" id="studio-stage-inner"></div>
      </div>
    </div>

    <canvas class="snow-overlay" id="snow-overlay" aria-hidden="true"></canvas>
    <canvas class="fx-canvas" id="fx-canvas" aria-hidden="true"></canvas>
    <div class="achievement-banner" id="achievement-banner" role="status" aria-live="polite"></div>

    <div class="modal-backdrop" id="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-panel">
        <div class="modal-header">
          <h2 class="modal-title" id="modal-title">Atlas</h2>
          <button type="button" class="icon-btn" id="modal-close-btn" data-tooltip="Close (Esc)" data-tooltip-pos="bottom-end" aria-label="Close dialog">${icons.close}</button>
        </div>
        <div class="modal-body" id="modal-body"></div>
      </div>
    </div>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>

    <div class="update-pill" id="update-pill" role="status">
      <span>Update available</span>
      <button type="button" id="update-reload-btn">Reload</button>
    </div>
  `;

  // DOM references
  const playfield = document.getElementById('playfield')!;
  const canvas = document.getElementById('board-canvas') as HTMLCanvasElement;
  const zoomCapsule = document.getElementById('zoom-capsule')!;
  const zoomOutBtn = document.getElementById('zoom-out-btn') as HTMLButtonElement;
  const zoomFitBtn = document.getElementById('zoom-fit-btn') as HTMLButtonElement;
  const zoomInBtn = document.getElementById('zoom-in-btn') as HTMLButtonElement;
  const tileBeacon = document.getElementById('tile-beacon') as HTMLButtonElement;
  const modalBackdrop = document.getElementById('modal-backdrop')!;
  const modalTitle = document.getElementById('modal-title')!;
  const modalBody = document.getElementById('modal-body')!;
  const modalCloseBtn = document.getElementById('modal-close-btn')!;
  const toastEl = document.getElementById('toast')!;
  const updatePill = document.getElementById('update-pill')!;
  const updateReloadBtn = document.getElementById('update-reload-btn')!;

  const elMStageName = document.getElementById('m-stage-name')!;
  const elMStageGrid = document.getElementById('m-stage-grid')!;
  const elMFlips = document.getElementById('m-flips')!;
  const elMPairs = document.getElementById('m-pairs')!;
  const elMStreak = document.getElementById('m-streak')!;
  const elMBest = document.getElementById('m-best')!;
  const elMTime = document.getElementById('m-time')!;
  const elMStatusPrimary = document.getElementById('m-status-primary')!;
  const elMStatusSecondary = document.getElementById('m-status-secondary')!;
  const elMProgressFill = document.getElementById('m-progress-fill')!;
  const elMPlateSwatch = document.getElementById('m-plate-swatch')!;
  const elDProgressFill = document.getElementById('d-progress-fill')!;
  const elDPlateSwatch = document.getElementById('d-plate-swatch')!;
  const chapterBanner = document.getElementById('chapter-banner')!;
  const chapterNum = document.getElementById('chapter-num')!;
  const chapterName = document.getElementById('chapter-name')!;
  const challengePill = document.getElementById('challenge-pill')!;
  const challengePillText = document.getElementById('challenge-pill-text')!;
  const challengePillClear = document.getElementById('challenge-pill-clear')!;
  const titleCover = document.getElementById('title-cover')!;
  const coverTitle = document.getElementById('cover-title')!;
  const coverTagline = document.getElementById('cover-tagline')!;
  const coverChallengeCard = document.getElementById('cover-challenge-card')!;
  const coverChallengeMeta = document.getElementById('cover-challenge-meta')!;
  const coverChallengeTarget = document.getElementById('cover-challenge-target')!;
  const coverPlayBtn = document.getElementById('cover-play-btn')!;
  const coverAcceptBtn = document.getElementById('cover-accept-btn')!;
  const coverStage1Btn = document.getElementById('cover-stage1-btn')!;
  const coverSeasonalBtn = document.getElementById('cover-seasonal-btn')!;
  const coverDailyBtn = document.getElementById('cover-daily-btn')!;
  const coverAtlasBtn = document.getElementById('cover-atlas-btn')!;
  const coverLbBtn = document.getElementById('cover-lb-btn')!;
  const coverKilnCrossBtn = document.getElementById('cover-kilncross-btn')!;
  const coverCascadeBtn = document.getElementById('cover-cascade-btn')!;
  const coverMazeBtn = document.getElementById('cover-maze-btn')!;
  const coverImprintBtn = document.getElementById('cover-imprint-btn')!;
  const coverEchoBtn = document.getElementById('cover-echo-btn')!;
  const hubKilnCrossBest = document.getElementById('hub-kilncross-best')!;
  const hubCascadeBest = document.getElementById('hub-cascade-best')!;
  const hubMazeBest = document.getElementById('hub-maze-best')!;
  const hubImprintBest = document.getElementById('hub-imprint-best')!;
  const hubEchoBest = document.getElementById('hub-echo-best')!;
  const hubGamesGrid = document.getElementById('hub-games-grid')!;
  const coverInstallBtn = document.getElementById('cover-install-btn')!;
  const coverThemeBtn = document.getElementById('cover-theme-btn')!;
  const coverSettingsBtn = document.getElementById('cover-settings-btn')!;
  const coverDiffNote = document.getElementById('cover-diff-note')!;
  const fxCanvas = document.getElementById('fx-canvas') as HTMLCanvasElement;
  const achievementBanner = document.getElementById('achievement-banner')!;
  const celebrations = new CelebrationEngine(fxCanvas, achievementBanner);
  celebrations.setReducedMotion(data.settings.reducedMotion);
  const studioScreen = document.getElementById('studio-screen')!;
  const studioHomeBtn = document.getElementById('studio-home-btn')!;
  const studioTitle = document.getElementById('studio-title')!;
  const studioSubtitle = document.getElementById('studio-subtitle')!;
  const studioRanksBtn = document.getElementById('studio-ranks-btn')!;
  const studioSoundBtn = document.getElementById('studio-sound-btn')!;
  const studioHelpBtn = document.getElementById('studio-help-btn')!;
  const studioSettingsBtn = document.getElementById('studio-settings-btn')!;
  const studioStageInner = document.getElementById('studio-stage-inner')!;
  const snowOverlay = document.getElementById('snow-overlay') as HTMLCanvasElement;
  const snowCtx = snowOverlay.getContext('2d');
  let activeStudioGame: 'imprint' | 'echo' | 'kilnCross' | 'glazeCascade' | 'lanternMaze' | null = null;
  let studioCleanup: (() => void) | null = null;

  // Lightweight app-wide holiday snow particles for Home Screen & Standalone Games
  interface OverlayFlake {
    x: number;
    y: number;
    r: number;
    vy: number;
    vx: number;
    alpha: number;
    phase: number;
  }
  const overlayFlakes: OverlayFlake[] = Array.from({ length: 48 }, (_, i) => ({
    x: ((i * 73.13) % 100) / 100,
    y: ((i * 37.91) % 100) / 100,
    r: 1.2 + (i % 5) * 0.55,
    vy: 0.022 + (i % 7) * 0.006,
    vx: ((i % 3) - 1) * 0.008,
    alpha: 0.22 + (i % 4) * 0.14,
    phase: i * 0.9,
  }));
  let snowCssW = 0;
  let snowCssH = 0;
  function stepOverlaySnow(nowSec: number, dtSec: number): void {
    const active =
      data.settings.colorTheme === 'christmas' &&
      !data.settings.reducedMotion &&
      (coverOpen || activeStudioGame !== null);
    snowOverlay.classList.toggle('visible', active);
    if (!active || !snowCtx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w !== snowCssW || h !== snowCssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      snowCssW = w;
      snowCssH = h;
      snowOverlay.width = Math.round(w * dpr);
      snowOverlay.height = Math.round(h * dpr);
      snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    snowCtx.clearRect(0, 0, w, h);
    for (const f of overlayFlakes) {
      f.y += f.vy * dtSec;
      f.x += (f.vx + Math.sin(nowSec * 0.7 + f.phase) * 0.009) * dtSec;
      if (f.y > 1.03) {
        f.y = -0.03;
        f.x = (f.x + 0.37) % 1;
      }
      if (f.x < -0.02) f.x += 1.04;
      if (f.x > 1.02) f.x -= 1.04;
      snowCtx.fillStyle = `rgba(255, 250, 240, ${f.alpha})`;
      snowCtx.beginPath();
      snowCtx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
      snowCtx.fill();
    }
  }

  function syncHubBestBadges(): void {
    hubKilnCrossBest.textContent =
      data.kilnCrossBest > 0 ? `Best · ${data.kilnCrossBest} pts` : 'Word Swap';
    hubCascadeBest.textContent =
      data.glazeCascadeBest > 0 ? `Best · ${data.glazeCascadeBest} pts` : 'Match-3 Cascade';
    hubMazeBest.textContent =
      data.lanternMazeBest > 0 ? `Best · ${data.lanternMazeBest} pts` : 'Tilt Physics';
    hubImprintBest.textContent =
      data.imprintBest > 0 ? `Best · Lv ${data.imprintBest}` : 'Spatial Matrix';
    hubEchoBest.textContent =
      data.echoBest > 0 ? `Best · Rd ${data.echoBest}` : 'Chime Order';
  }
  syncHubBestBadges();
  const coverUsernameInput = document.getElementById('cover-username-input') as HTMLInputElement;
  coverUsernameInput.value = data.playerName;
  coverUsernameInput.addEventListener('input', () => {
    data.playerName = coverUsernameInput.value.replace(/\s+/g, ' ').trim().slice(0, 18);
    savePersistedData(data);
  });

  const elDStageKicker = document.getElementById('d-stage-kicker')!;
  const elDStageGrid = document.getElementById('d-stage-grid')!;
  const elDStageName = document.getElementById('d-stage-name')!;
  const elDStageSub = document.getElementById('d-stage-sub')!;
  const elDFlips = document.getElementById('d-flips')!;
  const elDPairs = document.getElementById('d-pairs')!;
  const elDStreak = document.getElementById('d-streak')!;
  const elDBest = document.getElementById('d-best')!;
  const elDTime = document.getElementById('d-time')!;
  const elDPlateKicker = document.getElementById('d-plate-kicker')!;
  const elDPlateName = document.getElementById('d-plate-name')!;
  const elDPlateNote = document.getElementById('d-plate-note')!;
  const elDSoundBtn = document.getElementById('d-sound-btn')!;
  const elDShuffleBtn = document.getElementById('d-shuffle-btn') as HTMLButtonElement;
  const elMModeDaily = document.getElementById('m-mode-daily')!;
  const elMModeFree = document.getElementById('m-mode-free')!;
  const elMFsBtn = document.getElementById('zoom-fs-btn') as HTMLButtonElement;

  const canUseFullscreen =
    !isAppInstalled &&
    typeof document.documentElement.requestFullscreen === 'function' &&
    document.fullscreenEnabled !== false;

  function syncFullscreenButton(): void {
    if (!canUseFullscreen) {
      elMFsBtn.style.display = 'none';
      return;
    }
    elMFsBtn.style.display = 'inline-flex';
    const active = Boolean(document.fullscreenElement);
    elMFsBtn.innerHTML = active ? icons.exitFullscreen : icons.fullscreen;
    elMFsBtn.setAttribute('data-tooltip', active ? 'Exit Fullscreen' : 'Fullscreen');
  }

  async function enterMobileFullscreen(): Promise<void> {
    if (!canUseFullscreen || document.fullscreenElement) return;
    const isTouchPhone = window.matchMedia('(max-width: 919px) and (pointer: coarse)').matches;
    if (!isTouchPhone) return;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      // Ignore if browser rejects fullscreen
    }
  }

  async function toggleFullscreen(): Promise<void> {
    if (!canUseFullscreen) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      }
    } catch {
      // Ignore browser restriction
    }
  }

  elMFsBtn.addEventListener('click', () => {
    void toggleFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    syncFullscreenButton();
    window.requestAnimationFrame(() => syncViewportSize(false));
  });
  syncFullscreenButton();

  let renderer!: BoardRenderer;

  const camera = new BoardCamera({
    onTap(worldX, worldY) {
      if (modalOpen || coverOpen || flashLockActive) return;
      sound.unlock();
      const idx = renderer.hitTestTile(worldX, worldY);
      if (idx >= 0) {
        renderer.setFocusedTile(-1);
        handleTileTap(idx);
      }
    },
    isPointOnTile(worldX, worldY) {
      return renderer.isPointOnPlayableTile(worldX, worldY);
    },
    onCameraChange() {
      syncZoomControls();
    },
  });
  camera.setReducedMotion(data.settings.reducedMotion);

  renderer = new BoardRenderer(canvas, camera);
  renderer.setReducedMotion(data.settings.reducedMotion);
  camera.attach(canvas);

  function syncChallengePill(): void {
    if (activeChallenge) {
      const flipsPace = board ? `${board.flips}/${activeChallenge.targetFlips} flips` : `${activeChallenge.targetFlips} flips`;
      challengePillText.textContent = `Beat ${activeChallenge.challenger} · ${flipsPace} · ${formatTime(activeChallenge.targetTimeMs)}`;
      challengePill.classList.add('visible');
    } else {
      challengePill.classList.remove('visible');
    }
  }

  function clearChallengeUrlParam(): void {
    if (window.location.search.includes('c=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }

  function startChallenge(challenge: ActiveChallenge): void {
    activeChallenge = challenge;
    const theme = getStageById(challenge.stageId);
    updateSettings(data, { difficulty: challenge.difficulty });
    syncDifficultyControls();
    const isDaily = Boolean(challenge.dateKey);
    const next = createBoard({
      mode: isDaily ? 'daily' : 'atlas',
      difficulty: challenge.difficulty,
      theme,
      cols: challenge.cols,
      rows: challenge.rows,
      seed: challenge.seed,
      dateKey: challenge.dateKey,
    });
    startBoard(next, theme, { animateDeal: true });
    syncChallengePill();
  }

  function startLeaderboardChallenge(entry: LeaderboardEntry): void {
    closeModal();
    const theme = getStageById(entry.stage_id);
    const isDaily = entry.mode === 'daily' && Boolean(entry.date_key);
    const dateKey = isDaily ? (entry.date_key ?? getLocalDateKey()) : undefined;
    const seed = isDaily && dateKey ? getDailySeed(dateKey) : randomSeed();
    startChallenge({
      challenger: entry.player_name,
      stageId: theme.id,
      cols: theme.cols,
      rows: theme.rows,
      difficulty: entry.difficulty,
      seed,
      targetFlips: entry.flips,
      targetTimeMs: entry.time_ms,
      source: 'leaderboard',
      dateKey,
    });
    showToast(`Challenging ${entry.player_name}’s score`);
  }

  function clearFlashTimer(): void {
    if (flashTimer !== null) {
      window.clearTimeout(flashTimer);
      flashTimer = null;
    }
    flashLockActive = false;
  }

  function runFlashGlanceIfNeeded(theme: StageTheme): void {
    clearFlashTimer();
    const isFlash = theme.mechanic === 'flash-glance' || theme.mechanic === 'flash-seal';
    if (!isFlash || board.started || coverOpen) return;
    const dur = theme.flashDurationMs ?? 3600;
    flashLockActive = true;
    renderer.triggerFlashReveal(true);
    elMStatusPrimary.textContent = 'Flash Glance — memorize the board';
    elDPlateKicker.textContent = 'Flash Glance';
    elDPlateName.textContent = 'Memorize';
    elDPlateNote.textContent = 'Tiles turn face-down in a moment';
    flashTimer = window.setTimeout(() => {
      flashTimer = null;
      flashLockActive = false;
      renderer.triggerFlashReveal(false);
      syncHud();
    }, dur);
  }

  function dismissCover(): void {
    if (!coverOpen) return;
    coverOpen = false;
    titleCover.classList.remove('open');
    sound.unlock();
    void enterMobileFullscreen();
    if (pendingLinkChallenge) {
      const ch = pendingLinkChallenge;
      pendingLinkChallenge = null;
      clearChallengeUrlParam();
      startChallenge(ch);
      return;
    }
    showChapterBanner(currentTheme);
    runFlashGlanceIfNeeded(currentTheme);
    canvas.focus({ preventScroll: true });
  }

  function hideChapterBanner(): void {
    if (chapterTimer !== null) {
      window.clearTimeout(chapterTimer);
      chapterTimer = null;
    }
    chapterBanner.classList.remove('visible');
  }

  function showChapterBanner(theme: StageTheme): void {
    if (data.settings.reducedMotion || coverOpen) return;
    hideChapterBanner();
    chapterNum.textContent = ROMAN[theme.id - 1] ?? String(theme.id);
    chapterName.textContent =
      board.mode === 'daily' ? `Daily · ${theme.name}` : theme.name;
    chapterBanner.classList.add('visible');
    chapterTimer = window.setTimeout(() => {
      chapterBanner.classList.remove('visible');
    }, 1700);
  }

  function showToast(message: string, durationMs = 2000): void {
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('visible');
    }, durationMs);
  }

  const COLOR_THEME_OVERRIDES: Record<
    Exclude<ColorTheme, 'suite'>,
    {
      deskBg: string;
      deskVignette: string;
      hudBg: string;
      hudSurface: string;
      hudCard: string;
      hudBorder: string;
      hudInk: string;
      hudMuted: string;
      hudAccent: string;
      matchGold: string;
      coverScrim: string;
      themeColor: string;
    }
  > = {
    parchment: {
      deskBg: '#F6F8FB',
      deskVignette: 'rgba(79, 70, 229, 0.06)',
      hudBg: '#F6F8FB',
      hudSurface: '#EDF2F7',
      hudCard: '#FFFFFF',
      hudBorder: '#E2E8F0',
      hudInk: '#0F172A',
      hudMuted: '#64748B',
      hudAccent: '#4F46E5',
      matchGold: '#F59E0B',
      coverScrim: '#F6F8FB',
      themeColor: '#F6F8FB',
    },
    cobalt: {
      deskBg: '#0F1D3A',
      deskVignette: 'rgba(14, 165, 233, 0.14)',
      hudBg: '#0F1D3A',
      hudSurface: '#16274B',
      hudCard: '#1C315E',
      hudBorder: 'rgba(148, 163, 184, 0.22)',
      hudInk: '#F8FAFC',
      hudMuted: '#94A3B8',
      hudAccent: '#38BDF8',
      matchGold: '#FBBF24',
      coverScrim: '#0F1D3A',
      themeColor: '#0F1D3A',
    },
    midnight: {
      deskBg: '#0B1120',
      deskVignette: 'rgba(56, 189, 248, 0.1)',
      hudBg: '#0B1120',
      hudSurface: '#131C31',
      hudCard: '#18233B',
      hudBorder: 'rgba(148, 163, 184, 0.16)',
      hudInk: '#F8FAFC',
      hudMuted: '#94A3B8',
      hudAccent: '#38BDF8',
      matchGold: '#FBBF24',
      coverScrim: '#0B1120',
      themeColor: '#0B1120',
    },
    sage: {
      deskBg: '#F2F8F5',
      deskVignette: 'rgba(16, 185, 129, 0.08)',
      hudBg: '#F2F8F5',
      hudSurface: '#E5F2EC',
      hudCard: '#FFFFFF',
      hudBorder: '#CBE3D7',
      hudInk: '#0F291E',
      hudMuted: '#4D7362',
      hudAccent: '#10B981',
      matchGold: '#F59E0B',
      coverScrim: '#F2F8F5',
      themeColor: '#F2F8F5',
    },
    christmas: {
      deskBg: '#0B1F1B',
      deskVignette: 'rgba(16, 185, 129, 0.14)',
      hudBg: '#0B1F1B',
      hudSurface: '#122B26',
      hudCard: '#173630',
      hudBorder: 'rgba(148, 210, 189, 0.2)',
      hudInk: '#F8FAFC',
      hudMuted: '#9BBDB2',
      hudAccent: '#F43F5E',
      matchGold: '#FBBF24',
      coverScrim: '#0B1F1B',
      themeColor: '#0B1F1B',
    },
  };

  function isDarkHex(hex: string): boolean {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }

  function syncQuickThemeButton(): void {
    const t = data.settings.colorTheme;
    if (t === 'christmas') {
      coverThemeBtn.innerHTML = icons.snowflake;
      coverThemeBtn.setAttribute('data-tooltip', 'Theme: Nordic Frost');
    } else if (t === 'midnight' || t === 'cobalt') {
      coverThemeBtn.innerHTML = icons.moon;
      coverThemeBtn.setAttribute('data-tooltip', 'Theme: Dark');
    } else {
      coverThemeBtn.innerHTML = icons.sun;
      coverThemeBtn.setAttribute('data-tooltip', 'Theme: Light');
    }
  }

  function applyStagePalette(theme: StageTheme): void {
    const s = document.documentElement.style;
    const choice = data.settings.colorTheme;
    syncQuickThemeButton();
    renderer.setSnowfallEnabled(Boolean(theme.snowfall) || choice === 'christmas');
    if (choice !== 'suite') {
      const o = COLOR_THEME_OVERRIDES[choice];
      document.documentElement.dataset.surfaceTone = isDarkHex(o.hudBg) ? 'dark' : 'light';
      s.setProperty('--hud-bg', o.hudBg);
      s.setProperty('--hud-surface', o.hudSurface);
      s.setProperty('--hud-card', o.hudCard);
      s.setProperty('--hud-border', o.hudBorder);
      s.setProperty('--hud-ink', o.hudInk);
      s.setProperty('--hud-muted', o.hudMuted);
      s.setProperty('--hud-accent', o.hudAccent);
      s.setProperty('--match-gold', o.matchGold);
      s.setProperty('--cover-scrim', o.coverScrim);
      renderer.setDeskOverride({ bg: o.deskBg, vignette: o.deskVignette });
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', o.themeColor);
      return;
    }

    const p = theme.palette;
    const darkSuite = isDarkHex(p.hudBg);
    document.documentElement.dataset.surfaceTone = darkSuite ? 'dark' : 'light';
    s.setProperty('--hud-bg', p.hudBg);
    s.setProperty('--hud-surface', p.hudSurface);
    s.setProperty('--hud-card', p.hudCard);
    s.setProperty('--hud-border', p.hudBorder);
    s.setProperty('--hud-ink', p.hudInk);
    s.setProperty('--hud-muted', p.hudMuted);
    s.setProperty('--hud-accent', p.hudAccent);
    s.setProperty('--match-gold', p.matchGold);
    s.setProperty(
      '--cover-scrim',
      darkSuite ? 'rgba(18, 22, 28, 0.94)' : 'rgba(243, 238, 228, 0.95)',
    );
    renderer.setDeskOverride(null);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', p.themeColor);
    }
  }

  function clearShuffleTimers(): void {
    for (const id of shuffleTimers) window.clearTimeout(id);
    shuffleTimers = [];
  }

  function playStaggeredShuffle(theme: StageTheme, count: number): void {
    clearShuffleTimers();
    if (data.settings.reducedMotion || !data.settings.soundEnabled) return;
    const ticks = Math.min(count, 8);
    for (let i = 0; i < ticks; i++) {
      const id = window.setTimeout(() => {
        sound.playShuffleTick(theme.acoustics, i);
      }, i * 32);
      shuffleTimers.push(id);
    }
  }

  function syncSoundButton(): void {
    const icon = data.settings.soundEnabled ? icons.soundOn : icons.soundOff;
    const tip = data.settings.soundEnabled ? 'Mute Sound (M)' : 'Unmute Sound (M)';
    elDSoundBtn.innerHTML = icon;
    elDSoundBtn.setAttribute('data-tooltip', tip);
    studioSoundBtn.innerHTML = icon;
    studioSoundBtn.setAttribute('data-tooltip', tip);
  }

  function syncZoomControls(): void {
    const zoomed = camera.isZoomed();
    zoomCapsule.classList.toggle('zoomed', zoomed);
    zoomOutBtn.disabled = camera.scale <= camera.minScale * 1.01;
    zoomInBtn.disabled = camera.scale >= camera.maxScale * 0.99;
    zoomFitBtn.disabled = !zoomed;
  }

  function getDisplayTimeInfo(): { text: string; urgent: boolean } {
    if (board.timeLimitMs !== null) {
      const remaining = Math.max(0, board.timeLimitMs - board.elapsedMs);
      return {
        text: formatTime(remaining),
        urgent: board.started && !board.completed && remaining <= 10000,
      };
    }
    return { text: formatTime(board.elapsedMs), urgent: false };
  }

  function syncDifficultyControls(): void {
    const d = data.settings.difficulty;
    document.querySelectorAll<HTMLButtonElement>('.diff-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === d);
    });
    coverDiffNote.textContent =
      d === 'hard'
        ? 'Countdown timer · each tile flips once'
        : d === 'medium'
          ? 'Countdown timer per stage'
          : 'Relaxed play · no time limit';
  }

  function applyDifficulty(next: Difficulty): void {
    if (data.settings.difficulty === next && board.difficulty === next) return;
    updateSettings(data, { difficulty: next });
    syncDifficultyControls();
    const restarted = createBoard({
      mode: board.mode,
      difficulty: next,
      theme: currentTheme,
      cols: board.cols,
      rows: board.rows,
      seed: board.mode === 'daily' ? board.seed : randomSeed(),
      dateKey: board.dateKey,
    });
    startBoard(restarted, currentTheme, { animateDeal: !coverOpen });
  }

  function syncHud(): void {
    const diffBadge =
      board.difficulty === 'hard'
        ? ' · Hard'
        : board.difficulty === 'medium'
          ? ' · Medium'
          : '';
    const modeLabel =
      board.mode === 'daily'
        ? `Daily · ${board.dateKey ?? ''}${diffBadge}`
        : board.mode === 'free'
          ? `Free Play${diffBadge}`
          : `Stage ${currentTheme.id} · Atlas${diffBadge}`;

    elMStageName.textContent =
      board.mode === 'daily' ? `Daily · ${currentTheme.name}` : currentTheme.name;
    elMStageGrid.textContent = `${board.cols}×${board.rows}`;
    elDStageKicker.textContent = modeLabel;
    elDStageGrid.textContent = `${board.cols}×${board.rows}`;
    elDStageName.textContent = currentTheme.name;
    elDStageSub.textContent = currentTheme.subtitle;

    // Mode highlights
    document.querySelectorAll<HTMLButtonElement>('.mode-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === board.mode);
    });
    elMModeDaily.classList.toggle('active', board.mode === 'daily');
    elMModeFree.classList.toggle('active', board.mode === 'free');
    elDShuffleBtn.disabled = board.mode === 'daily';
    elDShuffleBtn.title =
      board.mode === 'daily' ? 'Daily board uses today’s shared layout' : 'Deal a new shuffle';

    // Best flips display
    let bestStr = '—';
    if (board.mode === 'atlas') {
      const rec = getStageRecord(data, currentTheme.id);
      if (rec.bestFlips !== null) bestStr = String(rec.bestFlips);
    } else if (board.mode === 'daily' && board.dateKey) {
      const rec = data.daily.bestByDate[board.dateKey];
      if (rec) bestStr = String(rec.flips);
    }

    const pairsStr = `${board.matchedPairs}/${board.pairCount}`;
    const timeInfo = getDisplayTimeInfo();

    elMFlips.textContent = String(board.flips);
    elMPairs.textContent = pairsStr;
    elMStreak.textContent = String(board.streak);
    elMBest.textContent = bestStr;
    elMTime.textContent = timeInfo.text;
    elMTime.classList.toggle('accent', timeInfo.urgent);
    syncChallengePill();

    elDFlips.textContent = String(board.flips);
    elDPairs.textContent = pairsStr;
    elDStreak.textContent = String(board.streak);
    elDBest.textContent = bestStr;
    elDTime.textContent = timeInfo.text;
    elDTime.classList.toggle('accent', timeInfo.urgent);

    // Pairs progress track
    const pct = board.pairCount > 0 ? Math.min(100, (board.matchedPairs / board.pairCount) * 100) : 0;
    elMProgressFill.style.width = `${pct}%`;
    elDProgressFill.style.width = `${pct}%`;

    // Specimen plate swatch dot
    const activeTile = board.activeIdx >= 0 ? board.tiles[board.activeIdx] : null;
    if (activeTile && !board.completed) {
      elMPlateSwatch.style.backgroundColor = activeTile.pigment;
      elDPlateSwatch.style.backgroundColor = activeTile.pigment;
      elMPlateSwatch.classList.add('visible');
      elDPlateSwatch.classList.add('visible');
    } else {
      elMPlateSwatch.classList.remove('visible');
      elDPlateSwatch.classList.remove('visible');
    }

    // Status copy + calm self-teaching first-visit whisper
    if (board.completed) {
      const evalRes = evaluateRank(board.flips, board.pairCount);
      elMStatusPrimary.textContent = evalRes.rank;
      elMStatusSecondary.textContent = `${board.flips} flips · ${formatTime(board.elapsedMs)}`;
      elDPlateKicker.textContent = 'Completed';
      elDPlateName.textContent = evalRes.rank;
      elDPlateNote.textContent = `Cleared in ${board.flips} flips`;
    } else if (board.failedReason !== null) {
      const label = board.failedReason === 'time' ? 'Time Expired' : 'Single-Look Spent';
      elMStatusPrimary.textContent = label;
      elMStatusSecondary.textContent = `${board.matchedPairs}/${board.pairCount} pairs cleared`;
      elDPlateKicker.textContent = 'Round Ended';
      elDPlateName.textContent = label;
      elDPlateNote.textContent = `${board.matchedPairs}/${board.pairCount} pairs cleared`;
    } else if (board.activeIdx >= 0) {
      const openTile = board.tiles[board.activeIdx];
      elMStatusPrimary.textContent = openTile.name;
      if (data.tutorialStep === 1) {
        elMStatusSecondary.textContent = 'Tap another tile—a miss turns this one back over';
        elDPlateNote.textContent = 'Tap another tile—a miss turns this one back over';
      } else if (board.lastClosedName) {
        elMStatusSecondary.textContent = `Closed: ${board.lastClosedName}`;
        elDPlateNote.textContent = `Closed: ${board.lastClosedName}`;
      } else {
        elMStatusSecondary.textContent = 'Open underside';
        elDPlateNote.textContent = 'Find its matching underside';
      }
      elDPlateKicker.textContent = 'Open Pattern';
      elDPlateName.textContent = openTile.name;
    } else {
      if (data.tutorialStep === 0 && board.flips === 0) {
        elMStatusPrimary.textContent = 'Tap a tile to inspect its underside';
        elMStatusSecondary.textContent = '';
        elDPlateKicker.textContent = 'First Glance';
        elDPlateName.textContent = 'Ready';
        elDPlateNote.textContent = 'Tap a tile to inspect its underside';
      } else {
        const sealedCount = board.tiles.filter((t) => !t.matched && t.sealed).length;
        const sealNote =
          sealedCount > 0 ? ` · ${sealedCount} wax ${sealedCount === 1 ? 'seal' : 'seals'}` : '';
        elMStatusPrimary.textContent = `${board.pairCount - board.matchedPairs} pairs remaining`;
        elMStatusSecondary.textContent =
          board.streak >= 2
            ? `${board.streak} match streak${sealNote}`
            : sealedCount > 0
              ? `${sealedCount} wax ${sealedCount === 1 ? 'seal' : 'seals'} remaining`
              : 'Select any face-down tile';
        elDPlateKicker.textContent = 'Underside';
        elDPlateName.textContent = `${board.pairCount - board.matchedPairs} pairs left`;
        elDPlateNote.textContent =
          board.streak >= 2
            ? `${board.streak} consecutive matches${sealNote}`
            : sealedCount > 0
              ? `${sealedCount} wax ${sealedCount === 1 ? 'seal' : 'seals'} locked`
              : 'Tap any tile to reveal';
      }
    }
  }

  function startBoard(
    newBoard: BoardState,
    theme: StageTheme,
    options: { animateDeal?: boolean; persist?: boolean } = {},
  ): void {
    if (completionTimer !== null) {
      window.clearTimeout(completionTimer);
      completionTimer = null;
    }
    clearFlashTimer();
    currentTheme = theme;
    board = newBoard;
    applyStagePalette(theme);
    renderer.setBoard(board, theme, {
      animateDeal: options.animateDeal ?? true,
      resetView: true,
    });
    if (options.animateDeal ?? true) {
      playStaggeredShuffle(theme, board.tiles.length);
    }
    if (options.persist !== false) {
      saveActiveSession(data, serializeBoard(board));
    }
    syncHud();
    syncZoomControls();
    if (!coverOpen) {
      showChapterBanner(theme);
      runFlashGlanceIfNeeded(theme);
      canvas.focus({ preventScroll: true });
    }
  }

  function launchAtlasStage(stageId: number, seed = randomSeed()): void {
    activeChallenge = null;
    syncChallengePill();
    const theme = getStageById(stageId);
    const next = createBoard({ mode: 'atlas', difficulty: data.settings.difficulty, theme, seed });
    startBoard(next, theme, { animateDeal: true });
  }

  function launchDailyBoard(): void {
    activeChallenge = null;
    syncChallengePill();
    const dateKey = getLocalDateKey();
    const stageId = getDailyStageId(dateKey, STAGES.length);
    const theme = getStageById(stageId);
    const seed = getDailySeed(dateKey);
    const next = createBoard({
      mode: 'daily',
      difficulty: data.settings.difficulty,
      theme,
      seed,
      dateKey,
    });
    startBoard(next, theme, { animateDeal: true });
  }

  function launchFreeBoard(stageId: number, cols: number, rows: number, seed = randomSeed()): void {
    activeChallenge = null;
    syncChallengePill();
    const theme = getStageById(stageId);
    const next = createBoard({
      mode: 'free',
      difficulty: data.settings.difficulty,
      theme,
      cols,
      rows,
      seed,
    });
    startBoard(next, theme, { animateDeal: true });
  }

  function restartSameLayout(): void {
    const keepSeed = board.mode === 'daily' || activeChallenge?.source === 'link';
    const next = createBoard({
      mode: board.mode,
      difficulty: data.settings.difficulty,
      theme: currentTheme,
      cols: board.cols,
      rows: board.rows,
      seed: keepSeed ? board.seed : randomSeed(),
      dateKey: board.dateKey,
    });
    startBoard(next, currentTheme, { animateDeal: true });
  }

  function shuffleNewLayout(): void {
    if (board.mode === 'daily') {
      restartSameLayout();
      showToast('Daily board uses today’s shared layout');
      return;
    }
    const next = createBoard({
      mode: board.mode,
      difficulty: data.settings.difficulty,
      theme: currentTheme,
      cols: board.cols,
      rows: board.rows,
      seed: randomSeed(),
    });
    startBoard(next, currentTheme, { animateDeal: true });
  }

  function handleTileTap(index: number): void {
    if (flashLockActive) return;
    clearShuffleTimers();
    hideChapterBanner();
    const outcome = tapTile(board, index);
    if (outcome.kind === 'ignored') return;

    if (outcome.kind === 'sealed') {
      renderer.triggerRetap(outcome.index);
      sound.playRetap(currentTheme.acoustics);
      showToast('Wax-sealed — clear an adjacent tile to unlock');
      return;
    }

    if (outcome.kind === 'retap') {
      renderer.triggerRetap(outcome.index);
      sound.playRetap(currentTheme.acoustics);
      return;
    }

    // Advance calm self-teaching whisper through first two taps
    if (data.tutorialStep < 2) {
      data.tutorialStep = Math.min(2, data.tutorialStep + 1);
      savePersistedData(data);
    }

    if (outcome.kind === 'relook-fail') {
      renderer.triggerRetap(outcome.index);
      sound.playRetap(currentTheme.acoustics);
      saveActiveSession(data, null);
      syncHud();
      openFailedModal('relook', outcome.patternName);
      return;
    }

    if (outcome.kind === 'open') {
      renderer.triggerOpen(outcome.index);
      sound.playFlip(currentTheme.acoustics);
    } else if (outcome.kind === 'mismatch') {
      renderer.triggerMismatch(outcome.closedIndex, outcome.openedIndex);
      sound.playMismatch(currentTheme.acoustics);
    } else if (outcome.kind === 'match') {
      renderer.triggerMatch(outcome.firstIndex, outcome.secondIndex, outcome.pigment);
      sound.playMatch(currentTheme.acoustics, outcome.streak);

      // Fire crisp modern match burst at the matched tile's screen coordinates
      const geom = renderer.getGeometry();
      const canvasRect = canvas.getBoundingClientRect();
      if (geom && geom.tiles[outcome.secondIndex]) {
        const t2 = geom.tiles[outcome.secondIndex];
        const pt = camera.worldToScreen(t2.cx, t2.cy);
        const sx = canvasRect.left + pt.x;
        const sy = canvasRect.top + pt.y;
        celebrations.triggerMatchBurst(
          sx,
          sy,
          [outcome.pigment, '#F59E0B', '#10B981', '#38BDF8'],
          outcome.streak >= 3 ? 22 : 14,
        );
      }
      if (!outcome.completed && (outcome.streak === 3 || outcome.streak === 5)) {
        celebrations.showAchievement(
          `${outcome.streak}× Match Streak`,
          'Sharp memory — keep the chain going',
          '#F59E0B',
        );
      }

      if (outcome.unsealedIndices.length > 0 && !outcome.completed) {
        showToast(
          outcome.unsealedIndices.length === 1 ? 'Wax seal broken' : 'Wax seals broken',
        );
      }

      if (outcome.completed) {
        const evalRes = evaluateRank(board.flips, board.pairCount);
        let isNewBest = false;
        if (board.mode === 'atlas') {
          isNewBest = recordAtlasCompletion(
            data,
            currentTheme.id,
            board.flips,
            board.elapsedMs,
            evalRes,
          );
        } else if (board.mode === 'daily' && board.dateKey) {
          recordDailyCompletion(data, board.dateKey, board.flips, board.elapsedMs, evalRes);
        } else {
          saveActiveSession(data, null);
        }
        completionTimer = window.setTimeout(() => {
          sound.playComplete(currentTheme.acoustics);
          celebrations.triggerVictoryBurst(['#4F46E5', '#F43F5E', '#F59E0B', '#10B981', '#38BDF8']);
          if (evalRes.rank === 'Photographic') {
            celebrations.showAchievement('Photographic Memory', 'Perfect minimum flips cleared', '#F59E0B');
          } else if (board.mode === 'daily') {
            celebrations.showAchievement('Daily Board Cleared', `${data.daily.currentStreak}-day streak`, '#10B981');
          } else if (isNewBest) {
            celebrations.showAchievement('New Personal Best', `${currentTheme.name} · ${board.flips} flips`, '#4F46E5');
          }
          openCompletionModal();
        }, data.settings.reducedMotion ? 260 : 620);
      }
    }

    if (!board.completed) {
      saveActiveSession(data, serializeBoard(board));
    }
    syncHud();
  }

  // Modal helpers
  function openModal(title: string, content: HTMLElement, onCleanup?: () => void): void {
    if (modalCleanup) {
      modalCleanup();
      modalCleanup = null;
    }
    modalTitle.textContent = title;
    modalBody.innerHTML = '';
    modalBody.appendChild(content);
    modalBackdrop.classList.add('open');
    modalOpen = true;
    modalCleanup = onCleanup ?? null;
  }

  function closeModal(dismissedByUser = false): void {
    const goHome = dismissedByUser && returnToHubOnModalDismiss;
    returnToHubOnModalDismiss = false;
    if (modalCleanup) {
      modalCleanup();
      modalCleanup = null;
    }
    modalBackdrop.classList.remove('open');
    modalOpen = false;
    if (goHome) {
      openHub();
      return;
    }
    canvas.focus({ preventScroll: true });
  }

  function closeStudioGame(goHome = true): void {
    if (studioCleanup) {
      studioCleanup();
      studioCleanup = null;
    }
    activeStudioGame = null;
    studioScreen.classList.remove('open');
    studioStageInner.innerHTML = '';
    if (goHome) {
      openHub();
    }
  }

  function openStudioGame(
    game: 'imprint' | 'echo' | 'kilnCross' | 'glazeCascade' | 'lanternMaze',
  ): void {
    if (modalOpen) closeModal();
    if (studioCleanup) {
      studioCleanup();
      studioCleanup = null;
    }
    coverOpen = false;
    titleCover.classList.remove('open');
    activeStudioGame = game;
    studioTitle.textContent =
      game === 'kilnCross'
        ? 'Kiln Cross'
        : game === 'glazeCascade'
          ? 'Glaze Cascade'
          : game === 'lanternMaze'
            ? 'Marble Maze'
            : game === 'imprint'
              ? 'Imprint'
              : 'Echo';
    studioSubtitle.textContent =
      game === 'kilnCross'
        ? 'Interlocking Ceramic Word Swap'
        : game === 'glazeCascade'
          ? 'Match-3 Ceramic Cascade'
          : game === 'lanternMaze'
            ? 'Tilt-Physics Marble Labyrinth'
            : game === 'imprint'
              ? 'Spatial Memory Matrix'
              : 'Ceramic Chime Sequence';

    const sharedHost = {
      data,
      sound,
      celebrations,
      onPersist: () => {
        savePersistedData(data);
        syncHubBestBadges();
      },
      onToast: (msg: string) => showToast(msg),
      onSavePlayerName: (name: string) => {
        data.playerName = name;
        coverUsernameInput.value = name;
        savePersistedData(data);
      },
      onOpenRanks: (gameId: 'imprint' | 'echo' | 'glaze_flip' | 'mosaic') => {
        openLeaderboardModal({ mode: gameId });
      },
      onOpenMazeRanks: () => {
        openLeaderboardModal({ mode: 'maze' });
      },
    };

    const view =
      game === 'kilnCross'
        ? buildKilnCrossView(sharedHost)
        : game === 'glazeCascade'
          ? buildGlazeCascadeView(sharedHost)
          : game === 'lanternMaze'
            ? buildLanternMazeView(sharedHost)
            : buildBrainGamesView(sharedHost, game, true);

    studioStageInner.innerHTML = '';
    studioStageInner.appendChild(view.element);
    studioCleanup = view.cleanup;
    studioScreen.classList.add('open');
    syncSoundButton();
  }

  function openAtlasModal(): void {
    const content = buildAtlasContent(data, currentTheme.id, (stageId) => {
      closeModal();
      launchAtlasStage(stageId);
    });
    openModal('Atlas — Material Suites', content);
  }

  function openFreePlayModal(): void {
    const content = buildFreePlayContent(
      data,
      currentTheme.id,
      board.cols,
      board.rows,
      (stageId, cols, rows) => {
        closeModal();
        launchFreeBoard(stageId, cols, rows);
      },
    );
    openModal('Free Play', content);
  }

  function openLeaderboardModal(opts?: {
    mode?: LeaderboardTab;
    stageId?: number;
    difficulty?: Difficulty;
  }): void {
    const mode: LeaderboardTab = opts?.mode ?? (board.mode === 'daily' ? 'daily' : 'atlas');
    const stageId = opts?.stageId ?? currentTheme.id;
    const difficulty = opts?.difficulty ?? data.settings.difficulty;
    const content = buildLeaderboardContent(
      { mode, stageId, difficulty },
      data.playerName,
      (name) => {
        data.playerName = name;
        coverUsernameInput.value = name;
        savePersistedData(data);
      },
      (entry) => {
        startLeaderboardChallenge(entry);
      },
    );
    openModal('Global Leaderboard', content);
  }

  function openCompletionModal(): void {
    const hasNext = board.mode === 'atlas' && currentTheme.id < STAGES.length;
    const content = buildCompletionContent(
      board,
      currentTheme,
      data,
      activeChallenge,
      async (text) => {
        const ok = await copyTextWithFallback(text);
        showToast(ok ? 'Result copied to clipboard' : 'Could not copy result');
      },
      async (url) => {
        const ok = await copyTextWithFallback(url);
        showToast(ok ? 'Challenge link copied — share with a friend' : 'Could not copy link');
      },
      () => {
        closeModal();
        if (board.mode === 'daily' || activeChallenge?.source === 'link') restartSameLayout();
        else shuffleNewLayout();
      },
      hasNext
        ? () => {
            closeModal();
            launchAtlasStage(currentTheme.id + 1);
          }
        : null,
      (name) => {
        data.playerName = name;
        coverUsernameInput.value = name;
        savePersistedData(data);
      },
      (opts) => {
        openLeaderboardModal(opts);
      },
    );
    openModal(activeChallenge ? 'Challenge Complete' : 'Board Complete', content);
  }

  function openFailedModal(reason: FailReason, patternName: string | null = null): void {
    const content = buildFailedContent(
      board,
      currentTheme,
      reason,
      patternName,
      () => {
        closeModal();
        restartSameLayout();
      },
      () => {
        closeModal();
        shuffleNewLayout();
      },
      () => {
        closeModal();
        applyDifficulty('easy');
      },
    );
    openModal(reason === 'time' ? 'Time Expired' : 'Single-Look Spent', content);
  }

  function openRulesModal(game: RulesGameKey = 'pairs'): void {
    const titles: Record<RulesGameKey, string> = {
      pairs: 'How to Play · Pairs',
      kilnCross: 'How to Play · Kiln Cross',
      glazeCascade: 'How to Play · Glaze Cascade',
      lanternMaze: 'How to Play · Marble Maze',
      imprint: 'How to Play · Imprint',
      echo: 'How to Play · Echo',
    };
    openModal(titles[game], buildRulesContent(game));
  }

  function syncInstallButton(): void {
    coverInstallBtn.style.display = isAppInstalled ? 'none' : 'inline-flex';
  }

  async function triggerInstallApp(): Promise<void> {
    if (deferredInstallEvent) {
      const evt = deferredInstallEvent;
      deferredInstallEvent = null;
      await evt.prompt();
      const choice = await evt.userChoice;
      if (choice.outcome === 'accepted') {
        isAppInstalled = true;
        syncInstallButton();
        showToast('Puzzle Hub installed');
      }
      return;
    }
    openModal('Install Puzzle Hub', buildInstallGuideContent());
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallEvent = e as BeforeInstallEvent;
    isAppInstalled = false;
    syncInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallEvent = null;
    isAppInstalled = true;
    syncInstallButton();
    showToast('Puzzle Hub installed');
  });

  syncInstallButton();

  function openSettingsModal(): void {
    const content = buildSettingsContent(
      data.settings,
      (key, next) => {
        updateSettings(data, { [key]: next });
        sound.setEnabled(data.settings.soundEnabled);
        sound.setHapticsEnabled(data.settings.hapticsEnabled);
        camera.setReducedMotion(data.settings.reducedMotion);
        renderer.setReducedMotion(data.settings.reducedMotion);
        celebrations.setReducedMotion(data.settings.reducedMotion);
        syncSoundButton();
      },
      (difficulty) => {
        applyDifficulty(difficulty);
      },
      (colorTheme) => {
        updateSettings(data, { colorTheme });
        applyStagePalette(currentTheme);
      },
      {
        installed: isAppInstalled,
        onInstall: () => {
          void triggerInstallApp();
        },
      },
      {
        playerName: data.playerName,
        stageId: currentTheme.id,
        difficulty: board.difficulty,
        onSent: () => showToast('Thank you — feedback sent'),
      },
    );
    openModal('Settings', content);
  }

  function openHub(): void {
    if (modalOpen) closeModal();
    if (activeStudioGame !== null) {
      if (studioCleanup) {
        studioCleanup();
        studioCleanup = null;
      }
      activeStudioGame = null;
      studioScreen.classList.remove('open');
      studioStageInner.innerHTML = '';
    }
    coverChallengeCard.style.display = 'none';
    coverSeasonalBtn.style.display = '';
    hubGamesGrid.style.display = '';
    coverTitle.textContent = 'PUZZLE HUB';
    coverTagline.textContent =
      data.settings.colorTheme === 'christmas'
        ? 'Nordic Frost Holiday · 6 Modern Brain Games'
        : '6 Modern Brain Games';
    coverUsernameInput.value = data.playerName;
    syncHubBestBadges();
    syncDifficultyControls();
    if (!board.completed && board.failedReason === null && board.started) {
      coverPlayBtn.textContent = `Resume Stage ${currentTheme.id}`;
      coverStage1Btn.style.display = 'inline-flex';
      const labelSpan = coverStage1Btn.querySelector('span');
      if (labelSpan) {
        labelSpan.textContent = currentTheme.id === 1 ? 'Start Fresh' : 'Stage 1';
      }
    } else {
      coverPlayBtn.textContent = 'Play Pairs';
      coverStage1Btn.style.display = currentTheme.id > 1 ? 'inline-flex' : 'none';
    }
    coverOpen = true;
    titleCover.classList.add('open');
  }

  // Subtle ceramic UI click feedback on studio buttons & tabs
  mount.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest(
      '.pill-btn, .icon-btn, .mode-tab, .diff-tab, .sub-link-btn, .seasonal-banner, .atlas-item, .theme-swatch-btn',
    );
    if (target) {
      sound.playUiClick();
    }
  });

  // Tapping anywhere on a Home Screen game card (artwork, title, or body) launches that game
  hubGamesGrid.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target || target.closest('button')) return;
    const card = target.closest<HTMLElement>('.standalone-card');
    const playBtn = card?.querySelector<HTMLButtonElement>('.standalone-play-btn');
    if (playBtn) {
      sound.playUiClick();
      playBtn.click();
    }
  });

  // Bind UI buttons
  document.getElementById('d-home-btn')!.addEventListener('click', openHub);
  document.getElementById('d-hub-footer-btn')!.addEventListener('click', openHub);
  document.getElementById('m-home-btn')!.addEventListener('click', openHub);
  studioHomeBtn.addEventListener('click', () => closeStudioGame(true));
  studioRanksBtn.addEventListener('click', () => {
    const tab: LeaderboardTab =
      activeStudioGame === 'kilnCross'
        ? 'mosaic'
        : activeStudioGame === 'glazeCascade'
          ? 'glaze_flip'
          : activeStudioGame === 'lanternMaze'
            ? 'maze'
            : activeStudioGame === 'echo'
              ? 'echo'
              : 'imprint';
    openLeaderboardModal({ mode: tab });
  });
  studioSoundBtn.addEventListener('click', () => {
    const next = !data.settings.soundEnabled;
    updateSettings(data, { soundEnabled: next });
    sound.setEnabled(next);
    syncSoundButton();
    showToast(next ? 'Sound on' : 'Sound muted');
  });
  studioHelpBtn.addEventListener('click', () => {
    openRulesModal(activeStudioGame ?? 'pairs');
  });
  studioSettingsBtn.addEventListener('click', openSettingsModal);
  coverThemeBtn.addEventListener('click', () => {
    const cycle: ColorTheme[] = ['parchment', 'midnight', 'christmas'];
    const idx = cycle.indexOf(data.settings.colorTheme);
    const next = cycle[(idx + 1) % cycle.length];
    updateSettings(data, { colorTheme: next });
    applyStagePalette(currentTheme);
    const names: Record<ColorTheme, string> = {
      parchment: 'Studio Light',
      midnight: 'Obsidian Dark',
      christmas: 'Nordic Frost · Holiday',
      cobalt: 'Electric Cobalt',
      sage: 'Mint Daylight',
      suite: 'Suite Adaptive',
    };
    coverTagline.textContent =
      next === 'christmas'
        ? 'Nordic Frost Holiday · 6 Modern Brain Games'
        : '6 Modern Brain Games';
    showToast(`Theme: ${names[next]}`);
  });
  coverSettingsBtn.addEventListener('click', () => {
    coverOpen = false;
    titleCover.classList.remove('open');
    openSettingsModal();
    returnToHubOnModalDismiss = true;
  });

  document.querySelectorAll<HTMLElement>('[data-brand-contact]').forEach((el) => {
    const showContact = () => {
      showToast('daryl.created@gmail.com', 3600);
    };
    el.addEventListener('click', showContact);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showContact();
      }
    });
  });

  document.getElementById('m-stage-btn')!.addEventListener('click', openAtlasModal);
  document.getElementById('d-stage-btn')!.addEventListener('click', openAtlasModal);
  document.getElementById('d-atlas-btn')!.addEventListener('click', openAtlasModal);
  document.getElementById('m-lb-btn')!.addEventListener('click', () => openLeaderboardModal());
  document.getElementById('d-lb-btn')!.addEventListener('click', () => openLeaderboardModal());
  document.getElementById('m-mode-daily')!.addEventListener('click', launchDailyBoard);
  document.getElementById('m-mode-free')!.addEventListener('click', openFreePlayModal);
  document.getElementById('m-help-btn')!.addEventListener('click', () => openRulesModal('pairs'));
  document.getElementById('d-help-btn')!.addEventListener('click', () => openRulesModal('pairs'));
  document.getElementById('m-settings-btn')!.addEventListener('click', openSettingsModal);
  document.getElementById('d-settings-btn')!.addEventListener('click', openSettingsModal);
  document.getElementById('m-restart-btn')!.addEventListener('click', restartSameLayout);
  document.getElementById('d-restart-btn')!.addEventListener('click', restartSameLayout);
  document.getElementById('d-shuffle-btn')!.addEventListener('click', shuffleNewLayout);

  elDSoundBtn.addEventListener('click', () => {
    const next = !data.settings.soundEnabled;
    updateSettings(data, { soundEnabled: next });
    sound.setEnabled(next);
    syncSoundButton();
    showToast(next ? 'Sound on' : 'Sound muted');
  });

  document.querySelectorAll<HTMLButtonElement>('.mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode as GameMode;
      if (mode === 'atlas') {
        openAtlasModal();
      } else if (mode === 'daily') {
        launchDailyBoard();
      } else if (mode === 'free') {
        openFreePlayModal();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.diff-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.diff as Difficulty;
      if (next) applyDifficulty(next);
    });
  });

  zoomInBtn.addEventListener('click', () => camera.zoomBy(1.32));
  zoomOutBtn.addEventListener('click', () => camera.zoomBy(1 / 1.32));
  zoomFitBtn.addEventListener('click', () => camera.fitToBoard(true));

  tileBeacon.addEventListener('click', () => {
    const info = renderer.getActiveTileBeaconInfo();
    if (info.visible) {
      camera.panToWorldPoint(info.worldX, info.worldY, true);
    }
  });

  coverPlayBtn.addEventListener('click', dismissCover);
  coverAcceptBtn.addEventListener('click', dismissCover);
  coverStage1Btn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    coverOpen = false;
    titleCover.classList.remove('open');
    sound.unlock();
    void enterMobileFullscreen();
    launchAtlasStage(1);
  });
  coverSeasonalBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    coverOpen = false;
    titleCover.classList.remove('open');
    sound.unlock();
    void enterMobileFullscreen();
    launchAtlasStage(SEASONAL_STAGE_ID);
  });
  challengePillClear.addEventListener('click', () => {
    activeChallenge = null;
    syncChallengePill();
    showToast('Challenge cleared');
  });
  coverDailyBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    coverOpen = false;
    titleCover.classList.remove('open');
    sound.unlock();
    void enterMobileFullscreen();
    launchDailyBoard();
  });
  coverAtlasBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    coverOpen = false;
    titleCover.classList.remove('open');
    sound.unlock();
    openAtlasModal();
    returnToHubOnModalDismiss = true;
  });
  coverLbBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    coverOpen = false;
    titleCover.classList.remove('open');
    sound.unlock();
    openLeaderboardModal();
    returnToHubOnModalDismiss = true;
  });
  coverKilnCrossBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    sound.unlock();
    void enterMobileFullscreen();
    openStudioGame('kilnCross');
  });
  coverCascadeBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    sound.unlock();
    void enterMobileFullscreen();
    openStudioGame('glazeCascade');
  });
  coverMazeBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    sound.unlock();
    void enterMobileFullscreen();
    openStudioGame('lanternMaze');
  });
  coverImprintBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    sound.unlock();
    void enterMobileFullscreen();
    openStudioGame('imprint');
  });
  coverEchoBtn.addEventListener('click', () => {
    pendingLinkChallenge = null;
    clearChallengeUrlParam();
    sound.unlock();
    void enterMobileFullscreen();
    openStudioGame('echo');
  });
  coverInstallBtn.addEventListener('click', () => {
    void triggerInstallApp();
  });

  modalCloseBtn.addEventListener('click', () => closeModal(true));
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal(true);
  });

  // Keyboard support
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      camera.setSpacePressed(true);
    }
    if (coverOpen) {
      const activeTag = (e.target as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' && e.key !== 'Enter' && e.key !== 'Escape') {
        return;
      }
      if (e.key === 'Enter' || (e.key === ' ' && activeTag !== 'INPUT') || e.key === 'Escape') {
        e.preventDefault();
        dismissCover();
      }
      return;
    }
    if (e.key === 'Escape' && modalOpen) {
      e.preventDefault();
      closeModal(true);
      return;
    }
    if (e.key === 'Escape' && activeStudioGame !== null) {
      e.preventDefault();
      closeStudioGame(true);
      return;
    }
    if ((e.key === '?' || (e.key === '/' && e.shiftKey)) && activeStudioGame !== null && !modalOpen) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        openRulesModal(activeStudioGame);
        return;
      }
    }
    if (modalOpen || activeStudioGame !== null) return;

    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
      e.preventDefault();
      openRulesModal();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      const next = !data.settings.soundEnabled;
      updateSettings(data, { soundEnabled: next });
      sound.setEnabled(next);
      syncSoundButton();
      showToast(next ? 'Sound on' : 'Sound muted');
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      restartSameLayout();
      return;
    }
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      camera.zoomBy(1.28);
      return;
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      camera.zoomBy(1 / 1.28);
      return;
    }
    if (e.key === '0') {
      e.preventDefault();
      camera.fitToBoard(true);
      return;
    }

    const dirMap: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      w: [0, -1],
      W: [0, -1],
      ArrowDown: [0, 1],
      s: [0, 1],
      S: [0, 1],
      ArrowLeft: [-1, 0],
      a: [-1, 0],
      A: [-1, 0],
      ArrowRight: [1, 0],
      d: [1, 0],
      D: [1, 0],
    };

    if (e.key in dirMap) {
      e.preventDefault();
      const [dc, dr] = dirMap[e.key];
      let cur = renderer.getFocusedTile();
      if (cur < 0) {
        cur = board.activeIdx >= 0 ? board.activeIdx : 0;
      } else {
        const col = (cur % board.cols + dc + board.cols) % board.cols;
        const row = (Math.floor(cur / board.cols) + dr + board.rows) % board.rows;
        cur = row * board.cols + col;
      }
      renderer.setFocusedTile(cur);
      const geom = renderer.getGeometry();
      if (geom && geom.tiles[cur]) {
        camera.ensureWorldPointVisible(geom.tiles[cur].cx, geom.tiles[cur].cy);
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      const cur = renderer.getFocusedTile();
      if (cur >= 0) {
        e.preventDefault();
        sound.unlock();
        handleTileTap(cur);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') {
      camera.setSpacePressed(false);
    }
  });

  // ResizeObserver + visualViewport sync for crisp mobile centering
  const syncViewportSize = (resetView = false) => {
    const rect = playfield.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      renderer.resize(rect.width, rect.height, resetView);
    }
  };

  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        renderer.resize(width, height, false);
      }
    }
  });
  ro.observe(playfield);

  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => syncViewportSize(true), 140);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      window.requestAnimationFrame(() => syncViewportSize(false));
    });
  }

  // Initial board setup: resume saved active session or launch Stage 1 directly
  const initialRect = playfield.getBoundingClientRect();
  renderer.resize(initialRect.width || window.innerWidth, initialRect.height || window.innerHeight, true);

  if (pendingLinkChallenge) {
    const chTheme = getStageById(pendingLinkChallenge.stageId);
    const previewBoard = createBoard({
      mode: 'atlas',
      difficulty: pendingLinkChallenge.difficulty,
      theme: chTheme,
      cols: pendingLinkChallenge.cols,
      rows: pendingLinkChallenge.rows,
      seed: pendingLinkChallenge.seed,
    });
    startBoard(previewBoard, chTheme, { animateDeal: false, persist: false });
    coverTitle.textContent = `${pendingLinkChallenge.challenger} challenged you`;
    coverTagline.textContent = 'Same exact deal. Fewer flips wins—time breaks ties.';
    coverChallengeCard.style.display = 'flex';
    coverChallengeMeta.textContent = formatChallengeSummary(pendingLinkChallenge, chTheme);
    coverChallengeTarget.textContent = `Target: ${pendingLinkChallenge.targetFlips} flips · ${formatTime(pendingLinkChallenge.targetTimeMs)}`;
    coverSeasonalBtn.style.display = 'none';
    hubGamesGrid.style.display = 'none';
  } else if (data.activeSession) {
    const savedTheme = getStageById(data.activeSession.stageId);
    const restored = restoreBoard(data.activeSession, savedTheme);
    startBoard(restored, savedTheme, { animateDeal: false, persist: false });
    coverPlayBtn.textContent = `Continue Stage ${savedTheme.id}`;
    coverStage1Btn.style.display = 'inline-flex';
    const labelSpan = coverStage1Btn.querySelector('span');
    if (labelSpan) {
      labelSpan.textContent = savedTheme.id === 1 ? 'Start Fresh' : 'Stage 1';
    }
  } else {
    launchAtlasStage(1);
    coverPlayBtn.textContent = 'Play Pairs';
    coverStage1Btn.style.display = 'none';
  }
  syncSoundButton();
  syncDifficultyControls();

  // Main animation & timer loop
  let prevDisplayedSec = -1;
  function frame(now: number): void {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (
      board.started &&
      !board.completed &&
      board.failedReason === null &&
      !modalOpen &&
      !coverOpen &&
      activeStudioGame === null &&
      !document.hidden
    ) {
      board.elapsedMs += dtSec * 1000;

      if (board.timeLimitMs !== null && board.elapsedMs >= board.timeLimitMs) {
        board.elapsedMs = board.timeLimitMs;
        board.failedReason = 'time';
        saveActiveSession(data, null);
        syncHud();
        openFailedModal('time');
      } else {
        const timeInfo = getDisplayTimeInfo();
        const sec =
          board.timeLimitMs !== null
            ? Math.ceil(Math.max(0, board.timeLimitMs - board.elapsedMs) / 1000)
            : Math.floor(board.elapsedMs / 1000);
        if (sec !== prevDisplayedSec) {
          prevDisplayedSec = sec;
          elMTime.textContent = timeInfo.text;
          elDTime.textContent = timeInfo.text;
          elMTime.classList.toggle('accent', timeInfo.urgent);
    syncChallengePill();
          elDTime.classList.toggle('accent', timeInfo.urgent);
        }
        if (now - lastTickPersist > 4000) {
          lastTickPersist = now;
          saveActiveSession(data, serializeBoard(board));
        }
      }
    }

    renderer.stepAndRender(now, dtSec);
    stepOverlaySnow(now * 0.001, dtSec);

    // Update active-tile edge beacon when zoomed in
    const beacon = renderer.getActiveTileBeaconInfo();
    if (beacon.visible) {
      tileBeacon.classList.add('visible');
      tileBeacon.style.left = `${beacon.screenX}px`;
      tileBeacon.style.top = `${beacon.screenY}px`;
      tileBeacon.style.transform = `translate(-50%, -50%) rotate(${beacon.angleRad}rad)`;
    } else {
      tileBeacon.classList.remove('visible');
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Save elapsed time on page hide
  window.addEventListener('pagehide', () => {
    if (board.started && !board.completed) {
      saveActiveSession(data, serializeBoard(board));
    }
  });

  // Register offline-first Service Worker with non-blocking update pill
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updatePill.classList.add('visible');
    },
    onOfflineReady() {
      // Ready for offline play
    },
  });

  updateReloadBtn.addEventListener('click', () => {
    updatePill.classList.remove('visible');
    void updateSW(true);
  });
}
