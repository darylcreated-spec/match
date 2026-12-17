import type { BoardState, StageTheme } from '../types/game';
import { getGrainPattern } from '../themes/textures';
import { roundedRectPath, setupMotifContext } from '../themes/motifHelpers';
import { BoardCamera } from './camera';

interface TileVisual {
  angle: number; // 0 = face-down, Math.PI = face-up
  targetAngle: number;
  startAngle: number;
  flipStart: number;
  flipDuration: number;
  // Match hold & sink
  matchState: 'none' | 'hold' | 'sink' | 'cleared';
  matchStart: number;
  // Mismatch tuck ring
  tuckStart: number;
  // Re-tap pulse
  pulseStart: number;
  // Deal entrance delay
  dealStart: number;
}

interface MatchArc {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  pigment: string;
  startTime: number;
  duration: number;
}

interface GlazeFleck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface SnowFlake {
  x: number; // normalized 0..1 of viewportW
  y: number; // normalized 0..1 of viewportH
  r: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

export interface TileRect {
  x: number;
  y: number;
  size: number;
  cx: number;
  cy: number;
}

export interface BoardGeometry {
  cols: number;
  rows: number;
  tileSize: number;
  gap: number;
  trayPad: number;
  rimExtra: number;
  showCoords: boolean;
  trayX: number;
  trayY: number;
  trayW: number;
  trayH: number;
  boardW: number;
  boardH: number;
  tiles: TileRect[];
}

export interface BeaconInfo {
  visible: boolean;
  screenX: number;
  screenY: number;
  angleRad: number;
  worldX: number;
  worldY: number;
}

export class BoardRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private camera: BoardCamera;
  private theme: StageTheme | null = null;
  private board: BoardState | null = null;
  private geom: BoardGeometry | null = null;

  private tileVisuals: TileVisual[] = [];
  private arcs: MatchArc[] = [];
  private flecks: GlazeFleck[] = [];
  private snowFlakes: SnowFlake[] = [];
  private snowfallEnabled = false;
  private reducedMotion = false;
  private focusedIdx = -1;
  private deskOverride: { bg: string; vignette: string } | null = null;

  // Zoom-bucketed offscreen tile face & back caches (keyed by `${stageId}:${tier}:${key}`)
  private spriteCache = new Map<string, HTMLCanvasElement>();
  private viewportW = 1;
  private viewportH = 1;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement, camera: BoardCamera) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not initialize 2D rendering context');
    }
    this.ctx = ctx;
    this.camera = camera;
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  public setDeskOverride(override: { bg: string; vignette: string } | null): void {
    this.deskOverride = override;
  }

  public setSnowfallEnabled(enabled: boolean): void {
    this.snowfallEnabled = enabled;
    if (enabled && this.snowFlakes.length === 0) {
      // Seed 52 gentle drifting snow motes deterministically
      let s = 20261225;
      const next = () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 52; i++) {
        this.snowFlakes.push({
          x: next(),
          y: next(),
          r: 1.2 + next() * 2.2,
          speed: 0.028 + next() * 0.048,
          drift: 0.008 + next() * 0.016,
          phase: next() * Math.PI * 2,
          alpha: 0.22 + next() * 0.36,
        });
      }
    }
  }

  public setFocusedTile(index: number): void {
    this.focusedIdx = index;
  }

  public getFocusedTile(): number {
    return this.focusedIdx;
  }

  public getGeometry(): BoardGeometry | null {
    return this.geom;
  }

  public clearCaches(): void {
    this.spriteCache.clear();
  }

  public resize(width: number, height: number, resetView = false): void {
    this.viewportW = Math.max(1, Math.floor(width));
    this.viewportH = Math.max(1, Math.floor(height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(this.viewportW * this.dpr);
    this.canvas.height = Math.round(this.viewportH * this.dpr);

    if (this.geom && this.board) {
      this.camera.configure(
        this.viewportW,
        this.viewportH,
        this.geom.boardW,
        this.geom.boardH,
        this.board.cols,
        this.board.rows,
        resetView,
      );
    }
  }

  public setBoard(
    board: BoardState,
    theme: StageTheme,
    options: { animateDeal?: boolean; resetView?: boolean } = {},
  ): void {
    const themeChanged = this.theme?.id !== theme.id;
    this.board = board;
    this.theme = theme;
    if (themeChanged) {
      this.spriteCache.clear();
    }
    this.geom = this.computeGeometry(board.cols, board.rows);
    this.arcs = [];
    this.flecks = [];
    this.focusedIdx = -1;

    const now = performance.now();
    this.tileVisuals = board.tiles.map((t, i) => {
      const isOpen = board.activeIdx === i;
      return {
        angle: isOpen ? Math.PI : 0,
        targetAngle: isOpen ? Math.PI : 0,
        startAngle: isOpen ? Math.PI : 0,
        flipStart: 0,
        flipDuration: 260,
        matchState: t.matched ? 'cleared' : 'none',
        matchStart: 0,
        tuckStart: 0,
        pulseStart: 0,
        dealStart:
          options.animateDeal && !this.reducedMotion && !t.matched
            ? now + Math.min(i * 18, 320)
            : 0,
      };
    });

    this.camera.configure(
      this.viewportW,
      this.viewportH,
      this.geom.boardW,
      this.geom.boardH,
      board.cols,
      board.rows,
      options.resetView ?? true,
    );
  }

  public skipDealAnimation(): void {
    for (const v of this.tileVisuals) {
      v.dealStart = 0;
    }
  }

  /**
   * Flash Glance mechanic: briefly opens all unsealed, unmatched tiles face-up,
   * then turns them back face-down cleanly.
   */
  public triggerFlashReveal(showFace: boolean): void {
    if (!this.board) return;
    const now = performance.now();
    this.skipDealAnimation();
    for (let i = 0; i < this.board.tiles.length; i++) {
      const tile = this.board.tiles[i];
      const v = this.tileVisuals[i];
      if (!v || tile.matched || tile.sealed) continue;
      v.startAngle = v.angle;
      v.targetAngle = showFace ? Math.PI : 0;
      v.flipStart = now;
      v.flipDuration = this.reducedMotion ? 80 : 260;
    }
  }

  private computeGeometry(cols: number, rows: number): BoardGeometry {
    // Fixed canonical world tile size so camera scaling handles all viewport sizes crisply
    const tileSize = 104;
    const gap = cols >= 6 ? 12 : 14;
    const showCoords = cols >= 5 || rows >= 7;
    const rimExtra = showCoords ? 26 : 16;
    const trayPad = 20;

    const gridW = cols * tileSize + (cols - 1) * gap;
    const gridH = rows * tileSize + (rows - 1) * gap;
    const innerW = gridW + trayPad * 2;
    const innerH = gridH + trayPad * 2;
    const trayW = innerW + rimExtra * 2;
    const trayH = innerH + rimExtra * 2;
    const trayX = -trayW / 2;
    const trayY = -trayH / 2;

    const startX = -gridW / 2;
    const startY = -gridH / 2;
    const tiles: TileRect[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (tileSize + gap);
        const y = startY + r * (tileSize + gap);
        tiles.push({
          x,
          y,
          size: tileSize,
          cx: x + tileSize / 2,
          cy: y + tileSize / 2,
        });
      }
    }

    return {
      cols,
      rows,
      tileSize,
      gap,
      trayPad,
      rimExtra,
      showCoords,
      trayX,
      trayY,
      trayW,
      trayH,
      boardW: trayW + 24,
      boardH: trayH + 24,
      tiles,
    };
  }

  public hitTestTile(worldX: number, worldY: number): number {
    if (!this.geom || !this.board) return -1;
    for (let i = 0; i < this.geom.tiles.length; i++) {
      const r = this.geom.tiles[i];
      if (
        worldX >= r.x &&
        worldX <= r.x + r.size &&
        worldY >= r.y &&
        worldY <= r.y + r.size
      ) {
        return i;
      }
    }
    return -1;
  }

  public isPointOnPlayableTile(worldX: number, worldY: number): boolean {
    const idx = this.hitTestTile(worldX, worldY);
    if (idx < 0 || !this.board) return false;
    return !this.board.tiles[idx].matched;
  }

  public triggerOpen(index: number): void {
    const v = this.tileVisuals[index];
    if (!v) return;
    this.skipDealAnimation();
    const now = performance.now();
    v.startAngle = v.angle;
    v.targetAngle = Math.PI;
    v.flipStart = now;
    v.flipDuration = this.reducedMotion ? 85 : 270;
  }

  public triggerRetap(index: number): void {
    const v = this.tileVisuals[index];
    if (!v) return;
    v.pulseStart = performance.now();
  }

  public triggerMismatch(closedIndex: number, openedIndex: number): void {
    const now = performance.now();
    this.skipDealAnimation();
    const closed = this.tileVisuals[closedIndex];
    if (closed) {
      closed.startAngle = closed.angle;
      closed.targetAngle = 0;
      closed.flipStart = now;
      closed.flipDuration = this.reducedMotion ? 80 : 240;
      closed.tuckStart = now;
    }
    const opened = this.tileVisuals[openedIndex];
    if (opened) {
      opened.startAngle = opened.angle;
      opened.targetAngle = Math.PI;
      opened.flipStart = now;
      opened.flipDuration = this.reducedMotion ? 85 : 270;
    }
  }

  public triggerMatch(firstIndex: number, secondIndex: number, pigment: string): void {
    const now = performance.now();
    this.skipDealAnimation();

    const first = this.tileVisuals[firstIndex];
    const second = this.tileVisuals[secondIndex];
    if (first) {
      first.startAngle = first.angle;
      first.targetAngle = Math.PI;
      first.flipStart = now;
      first.flipDuration = this.reducedMotion ? 60 : 140;
      first.matchState = 'hold';
      first.matchStart = now;
    }
    if (second) {
      second.startAngle = second.angle;
      second.targetAngle = Math.PI;
      second.flipStart = now;
      second.flipDuration = this.reducedMotion ? 80 : 210;
      second.matchState = 'hold';
      second.matchStart = now;
    }

    if (this.geom) {
      const ra = this.geom.tiles[firstIndex];
      const rb = this.geom.tiles[secondIndex];
      if (ra && rb) {
        this.arcs.push({
          ax: ra.cx,
          ay: ra.cy,
          bx: rb.cx,
          by: rb.cy,
          pigment,
          startTime: now,
          duration: this.reducedMotion ? 200 : 520,
        });

        if (!this.reducedMotion) {
          this.spawnFlecks(ra.cx, ra.cy, pigment);
          this.spawnFlecks(rb.cx, rb.cy, pigment);
        }
      }
    }
  }

  private spawnFlecks(cx: number, cy: number, pigment: string): void {
    const gold = this.theme?.palette.matchGold ?? '#C88A14';
    const count = 7;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = 28 + Math.random() * 52;
      this.flecks.push({
        x: cx + Math.cos(ang) * 14,
        y: cy + Math.sin(ang) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        size: 1.8 + Math.random() * 2.2,
        color: i % 3 === 0 ? gold : pigment,
        alpha: 0.9,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  public getActiveTileBeaconInfo(): BeaconInfo {
    if (!this.board || !this.geom || this.board.activeIdx < 0 || !this.camera.isZoomed()) {
      return { visible: false, screenX: 0, screenY: 0, angleRad: 0, worldX: 0, worldY: 0 };
    }
    const rect = this.geom.tiles[this.board.activeIdx];
    if (!rect) {
      return { visible: false, screenX: 0, screenY: 0, angleRad: 0, worldX: 0, worldY: 0 };
    }
    const screen = this.camera.worldToScreen(rect.cx, rect.cy);
    const pad = 22;
    const isInside =
      screen.x >= pad &&
      screen.x <= this.viewportW - pad &&
      screen.y >= pad &&
      screen.y <= this.viewportH - pad;

    if (isInside) {
      return { visible: false, screenX: 0, screenY: 0, angleRad: 0, worldX: rect.cx, worldY: rect.cy };
    }

    const cx = this.viewportW / 2;
    const cy = this.viewportH / 2;
    const dx = screen.x - cx;
    const dy = screen.y - cy;
    const angleRad = Math.atan2(dy, dx);

    const edgePad = 30;
    const halfW = this.viewportW / 2 - edgePad;
    const halfH = this.viewportH / 2 - edgePad;
    const scaleX = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
    const scaleY = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
    const t = Math.min(scaleX, scaleY);

    return {
      visible: true,
      screenX: cx + dx * t,
      screenY: cy + dy * t,
      angleRad,
      worldX: rect.cx,
      worldY: rect.cy,
    };
  }

  public stepAndRender(now: number, dtSec: number): void {
    this.camera.update(dtSec, now);
    this.updateAnimations(now, dtSec);
    this.draw(now);
  }

  private updateAnimations(now: number, dtSec: number): void {
    const holdDur = this.reducedMotion ? 160 : 380;
    const sinkDur = this.reducedMotion ? 90 : 210;

    for (const v of this.tileVisuals) {
      if (v.flipStart > 0) {
        const rawT = Math.min(1, (now - v.flipStart) / Math.max(1, v.flipDuration));
        // Spring-damped smooth ease-out
        const ease =
          this.reducedMotion
            ? rawT
            : 1 - Math.pow(1 - rawT, 3) * Math.cos(rawT * Math.PI * 0.28);
        v.angle = v.startAngle + (v.targetAngle - v.startAngle) * Math.min(1, ease);
        if (rawT >= 1) {
          v.angle = v.targetAngle;
          v.flipStart = 0;
        }
      }

      if (v.matchState === 'hold') {
        if (now - v.matchStart >= holdDur) {
          v.matchState = 'sink';
          v.matchStart = now;
        }
      } else if (v.matchState === 'sink') {
        if (now - v.matchStart >= sinkDur) {
          v.matchState = 'cleared';
        }
      }
    }

    // Prune expired arcs
    this.arcs = this.arcs.filter((a) => now - a.startTime < a.duration);

    // Update glaze flecks with light gravity
    for (let i = this.flecks.length - 1; i >= 0; i--) {
      const f = this.flecks[i];
      f.life += dtSec;
      if (f.life >= f.maxLife) {
        this.flecks.splice(i, 1);
        continue;
      }
      f.x += f.vx * dtSec;
      f.y += f.vy * dtSec;
      f.vy += 120 * dtSec;
      f.vx *= Math.exp(-3.2 * dtSec);
      f.alpha = 1 - f.life / f.maxLife;
    }

    // Update gentle seasonal snowfall
    if (this.snowfallEnabled && !this.reducedMotion) {
      const t = now * 0.001;
      for (const fl of this.snowFlakes) {
        fl.y += fl.speed * dtSec;
        fl.x += Math.sin(t * 0.9 + fl.phase) * fl.drift * dtSec;
        if (fl.y > 1.03) {
          fl.y = -0.03;
          fl.x = (fl.x + 0.37) % 1;
        }
        if (fl.x < -0.02) fl.x += 1.04;
        if (fl.x > 1.02) fl.x -= 1.04;
      }
    }
  }

  private getZoomTier(): number {
    const effective = this.camera.getZoomRatio() * this.dpr;
    if (effective <= 1.35) return 1;
    if (effective <= 2.3) return 1.8;
    return 3;
  }

  private getTileSprite(
    kind: 'back' | 'face',
    motifIndex: number,
    tileSize: number,
  ): HTMLCanvasElement {
    const theme = this.theme!;
    const tier = this.getZoomTier();
    const key = `${theme.id}:${tier}:${kind}:${kind === 'back' ? 0 : motifIndex}`;
    const cached = this.spriteCache.get(key);
    if (cached) return cached;

    const px = Math.ceil(tileSize * tier);
    const off = document.createElement('canvas');
    off.width = px;
    off.height = px;
    const octx = off.getContext('2d');
    if (!octx) return off;

    octx.scale(tier, tier);
    const p = theme.palette;
    const rad = 11;

    if (kind === 'back') {
      // Glazed tile back base
      roundedRectPath(octx, 0.5, 0.5, tileSize - 1, tileSize - 1, rad);
      octx.fillStyle = p.tileBack;
      octx.fill();

      // Subtle top-left studio lighting gradient across back surface
      const grad = octx.createLinearGradient(0, 0, tileSize, tileSize);
      grad.addColorStop(0, 'rgba(255,255,255,0.11)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.14)');
      octx.fillStyle = grad;
      octx.fill();

      // Procedural surface grain clipped to tile
      octx.save();
      roundedRectPath(octx, 0.5, 0.5, tileSize - 1, tileSize - 1, rad);
      octx.clip();
      const grain = getGrainPattern(octx, theme.grainBack);
      if (grain) {
        octx.fillStyle = grain;
        octx.fillRect(0, 0, tileSize, tileSize);
      }

      // Blind-debossed geometric relief (low contrast so open undersides pop)
      octx.save();
      octx.translate(tileSize / 2, tileSize / 2);
      const u = tileSize * 0.34;
      octx.scale(u, u);
      setupMotifContext(octx);
      theme.drawBackRelief(octx, p);
      octx.restore();
      octx.restore();

      // Inner bevel highlight & crisp border
      roundedRectPath(octx, 1.5, 1.5, tileSize - 3, tileSize - 3, rad - 1);
      octx.strokeStyle = 'rgba(255,255,255,0.14)';
      octx.lineWidth = 1;
      octx.stroke();

      roundedRectPath(octx, 0.5, 0.5, tileSize - 1, tileSize - 1, rad);
      octx.strokeStyle = p.tileBackBorder;
      octx.lineWidth = 1.25;
      octx.stroke();
    } else {
      // Glazed underside face
      roundedRectPath(octx, 0.5, 0.5, tileSize - 1, tileSize - 1, rad);
      octx.fillStyle = p.tileFace;
      octx.fill();

      // Subtle warm directional studio glaze sheen
      const grad = octx.createLinearGradient(0, 0, tileSize, tileSize);
      grad.addColorStop(0, 'rgba(255,255,255,0.22)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(20,16,10,0.06)');
      octx.fillStyle = grad;
      octx.fill();

      octx.save();
      roundedRectPath(octx, 0.5, 0.5, tileSize - 1, tileSize - 1, rad);
      octx.clip();

      // Surface micro-texture
      const grain = getGrainPattern(octx, theme.grainFace);
      if (grain) {
        octx.fillStyle = grain;
        octx.fillRect(0, 0, tileSize, tileSize);
      }

      // Delicate inset hairline framing the print plate
      roundedRectPath(octx, 6.5, 6.5, tileSize - 13, tileSize - 13, Math.max(4, rad - 5));
      octx.strokeStyle = p.tileFaceBorder;
      octx.globalAlpha = 0.45;
      octx.lineWidth = 0.9;
      octx.stroke();
      octx.globalAlpha = 1;

      // Motif drawn inside disciplined 19% inner margin ([-1, 1] maps to 62% of tile)
      const motif = theme.motifs[motifIndex];
      if (motif) {
        octx.save();
        octx.translate(tileSize / 2, tileSize / 2);
        const u = tileSize * 0.31;
        octx.scale(u, u);
        setupMotifContext(octx);
        motif.draw(octx, p);
        octx.restore();
      }
      octx.restore();

      // Crisp outer rim
      roundedRectPath(octx, 0.5, 0.5, tileSize - 1, tileSize - 1, rad);
      octx.strokeStyle = p.tileFaceBorder;
      octx.lineWidth = 1.25;
      octx.stroke();
    }

    this.spriteCache.set(key, off);
    return off;
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    const theme = this.theme;
    const board = this.board;
    const geom = this.geom;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Tabletop background with subtle directional warmth + procedural grain
    if (theme) {
      ctx.fillStyle = this.deskOverride ? this.deskOverride.bg : theme.palette.deskBg;
      ctx.fillRect(0, 0, this.viewportW, this.viewportH);

      const deskGrad = ctx.createRadialGradient(
        this.viewportW * 0.25,
        this.viewportH * 0.18,
        20,
        this.viewportW * 0.5,
        this.viewportH * 0.5,
        Math.max(this.viewportW, this.viewportH) * 0.85,
      );
      deskGrad.addColorStop(0, this.deskOverride ? 'rgba(255,252,246,0.05)' : 'rgba(255,252,246,0.12)');
      deskGrad.addColorStop(1, this.deskOverride ? this.deskOverride.vignette : theme.palette.deskVignette);
      ctx.fillStyle = deskGrad;
      ctx.fillRect(0, 0, this.viewportW, this.viewportH);

      const deskGrain = getGrainPattern(ctx, theme.grainDesk);
      if (deskGrain) {
        ctx.fillStyle = deskGrain;
        ctx.fillRect(0, 0, this.viewportW, this.viewportH);
      }
    } else {
      ctx.fillStyle = '#F3EEE4';
      ctx.fillRect(0, 0, this.viewportW, this.viewportH);
      ctx.restore();
      return;
    }

    if (!board || !geom) {
      ctx.restore();
      return;
    }

    // 2. Apply Camera Transform (world space centered at 0,0)
    ctx.translate(this.viewportW / 2, this.viewportH / 2);
    ctx.scale(this.camera.scale, this.camera.scale);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 3. Draw Beveled Board Tray + Recessed Interior + Coordinate Markings
    this.drawTray(ctx, theme, geom);

    // 4. Draw Concave Recessed Dish Sockets for every slot
    this.drawSockets(ctx, theme, geom, now);

    // 5. Draw Tiles (resting tiles first, lifted/flipping tiles on top)
    const resting: number[] = [];
    const elevated: number[] = [];
    for (let i = 0; i < board.tiles.length; i++) {
      const v = this.tileVisuals[i];
      if (!v || v.matchState === 'cleared') continue;
      if (v.flipStart > 0 || v.matchState === 'hold' || v.matchState === 'sink' || board.activeIdx === i) {
        elevated.push(i);
      } else {
        resting.push(i);
      }
    }

    for (const idx of resting) {
      this.drawTile(ctx, theme, geom, idx, now);
    }
    for (const idx of elevated) {
      this.drawTile(ctx, theme, geom, idx, now);
    }

    // 6. Draw Match Connecting Arcs
    this.drawMatchArcs(ctx, theme, now);

    // 7. Draw Glaze/Pigment Flecks
    this.drawFlecks(ctx);

    // 8. Draw Keyboard Focus Ring
    if (this.focusedIdx >= 0 && this.focusedIdx < geom.tiles.length) {
      const fr = geom.tiles[this.focusedIdx];
      ctx.save();
      roundedRectPath(ctx, fr.x - 4, fr.y - 4, fr.size + 8, fr.size + 8, 14);
      ctx.strokeStyle = theme.palette.hudAccent;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // 9. Gentle screen-space seasonal snowfall over tabletop (subtle & non-obstructive)
    if (this.snowfallEnabled && this.snowFlakes.length > 0) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      for (const fl of this.snowFlakes) {
        ctx.fillStyle = `rgba(255, 253, 248, ${fl.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fl.x * this.viewportW, fl.y * this.viewportH, fl.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawTray(
    ctx: CanvasRenderingContext2D,
    theme: StageTheme,
    geom: BoardGeometry,
  ): void {
    const p = theme.palette;
    const { trayX, trayY, trayW, trayH, rimExtra } = geom;
    const outerR = 22;

    // Layered ambient & top-left 320 deg directional cast shadow
    ctx.save();
    ctx.shadowColor = 'rgba(20, 16, 12, 0.22)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 9;
    ctx.shadowOffsetY = 14;
    roundedRectPath(ctx, trayX, trayY, trayW, trayH, outerR);
    ctx.fillStyle = p.trayOuter;
    ctx.fill();
    ctx.restore();

    // Closer contact shadow
    ctx.save();
    ctx.shadowColor = 'rgba(20, 16, 12, 0.16)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 5;
    roundedRectPath(ctx, trayX, trayY, trayW, trayH, outerR);
    ctx.fillStyle = p.trayOuter;
    ctx.fill();
    ctx.restore();

    // Tray outer rim texture
    ctx.save();
    roundedRectPath(ctx, trayX, trayY, trayW, trayH, outerR);
    ctx.clip();
    const trayGrain = getGrainPattern(ctx, theme.grainTray);
    if (trayGrain) {
      ctx.fillStyle = trayGrain;
      ctx.fillRect(trayX, trayY, trayW, trayH);
    }
    // Top-left bevel sheen
    const bevelGrad = ctx.createLinearGradient(trayX, trayY, trayX + trayW, trayY + trayH);
    bevelGrad.addColorStop(0, p.trayBevelLight);
    bevelGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
    bevelGrad.addColorStop(1, p.trayBevelDark);
    ctx.fillStyle = bevelGrad;
    ctx.fillRect(trayX, trayY, trayW, trayH);
    ctx.restore();

    // Outer rim stroke
    roundedRectPath(ctx, trayX + 0.75, trayY + 0.75, trayW - 1.5, trayH - 1.5, outerR);
    ctx.strokeStyle = p.trayBevelDark;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Recessed tray interior well
    const ix = trayX + rimExtra;
    const iy = trayY + rimExtra;
    const iw = trayW - rimExtra * 2;
    const ih = trayH - rimExtra * 2;
    const innerR = 14;

    roundedRectPath(ctx, ix, iy, iw, ih, innerR);
    ctx.fillStyle = p.trayInner;
    ctx.fill();

    ctx.save();
    roundedRectPath(ctx, ix, iy, iw, ih, innerR);
    ctx.clip();
    if (trayGrain) {
      ctx.fillStyle = trayGrain;
      ctx.fillRect(ix, iy, iw, ih);
    }
    // Subtle inset lip shadow from top-left light source
    ctx.strokeStyle = 'rgba(18, 14, 10, 0.24)';
    ctx.lineWidth = 4;
    roundedRectPath(ctx, ix + 1, iy + 1, iw, ih, innerR);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    roundedRectPath(ctx, ix - 1, iy - 1, iw, ih, innerR);
    ctx.stroke();
    ctx.restore();

    // Coordinate markings debossed into outer physical rim for large boards (5x6, 6x6, 6x8)
    if (geom.showCoords) {
      ctx.save();
      ctx.font = '600 11px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = p.coordInk;
      const letters = 'ABCDEFGH';
      for (let c = 0; c < geom.cols; c++) {
        const cx = geom.tiles[c].cx;
        const topY = trayY + rimExtra * 0.52;
        const botY = trayY + trayH - rimExtra * 0.52;
        ctx.fillText(letters[c] ?? String(c + 1), cx, topY);
        ctx.fillText(letters[c] ?? String(c + 1), cx, botY);
      }
      for (let r = 0; r < geom.rows; r++) {
        const cy = geom.tiles[r * geom.cols].cy;
        const leftX = trayX + rimExtra * 0.52;
        const rightX = trayX + trayW - rimExtra * 0.52;
        ctx.fillText(String(r + 1), leftX, cy);
        ctx.fillText(String(r + 1), rightX, cy);
      }
      ctx.restore();
    }
  }

  private drawSockets(
    ctx: CanvasRenderingContext2D,
    theme: StageTheme,
    geom: BoardGeometry,
    now: number,
  ): void {
    const p = theme.palette;
    for (let i = 0; i < geom.tiles.length; i++) {
      const r = geom.tiles[i];
      const v = this.tileVisuals[i];

      // Shallow concave dish socket
      roundedRectPath(ctx, r.x + 2, r.y + 2, r.size - 4, r.size - 4, 10);
      ctx.fillStyle = p.socketFill;
      ctx.fill();

      // Concave subtle gradient (darker top-left inner edge, lighter bottom-right)
      const dishGrad = ctx.createLinearGradient(r.x, r.y, r.x + r.size, r.y + r.size);
      dishGrad.addColorStop(0, 'rgba(15, 12, 8, 0.14)');
      dishGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      dishGrad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
      ctx.fillStyle = dishGrad;
      ctx.fill();

      // Faint inset border mark inside cleared socket
      roundedRectPath(ctx, r.x + 10, r.y + 10, r.size - 20, r.size - 20, 6);
      ctx.strokeStyle = p.socketStroke;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Tiny centered registration mark in empty socket
      ctx.fillStyle = p.socketStroke;
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Quiet ~280ms recessed tuck ring when a mismatched tile closes
      if (v && v.tuckStart > 0) {
        const elapsed = now - v.tuckStart;
        if (elapsed < 280) {
          const t = elapsed / 280;
          const alpha = (1 - t) * 0.48;
          ctx.save();
          roundedRectPath(
            ctx,
            r.x - 1 - t * 3,
            r.y - 1 - t * 3,
            r.size + 2 + t * 6,
            r.size + 2 + t * 6,
            12,
          );
          ctx.strokeStyle = p.inkMuted;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        } else {
          v.tuckStart = 0;
        }
      }
    }
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    theme: StageTheme,
    geom: BoardGeometry,
    index: number,
    now: number,
  ): void {
    const board = this.board!;
    const tile = board.tiles[index];
    const rect = geom.tiles[index];
    const v = this.tileVisuals[index];
    if (!v || v.matchState === 'cleared') return;

    // Deal entrance animation
    let dealScale = 1;
    let dealAlpha = 1;
    let dealOffsetY = 0;
    if (v.dealStart > 0) {
      const dt = now - v.dealStart;
      if (dt < 0) {
        dealAlpha = 0;
        return;
      }
      if (dt < 220) {
        const p = dt / 220;
        const ease = 1 - Math.pow(1 - p, 3);
        dealScale = 0.92 + 0.08 * ease;
        dealAlpha = ease;
        dealOffsetY = (1 - ease) * -8;
      } else {
        v.dealStart = 0;
      }
    }

    // Re-tap micro-pulse
    let pulseScale = 1;
    if (v.pulseStart > 0) {
      const pt = (now - v.pulseStart) / 190;
      if (pt < 1) {
        pulseScale = 1 + Math.sin(pt * Math.PI) * 0.045;
      } else {
        v.pulseStart = 0;
      }
    }

    // Match sink ease-down into socket over ~210ms
    let sinkScale = 1;
    let sinkAlpha = 1;
    let sinkY = 0;
    if (v.matchState === 'sink') {
      const sinkDur = this.reducedMotion ? 90 : 210;
      const st = Math.min(1, (now - v.matchStart) / sinkDur);
      const ease = st * st;
      sinkScale = 1 - ease * 0.14;
      sinkAlpha = 1 - ease;
      sinkY = ease * 6;
    }

    const angle = v.angle; // 0 .. PI
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle); // 0 at rest, 1 at 90 deg
    const showingFace = angle > Math.PI / 2;
    const scaleX = Math.max(0.025, Math.abs(cosA));

    // Lift during flip
    const lift = this.reducedMotion ? 0 : sinA * 10;
    const flipScale = (1 + (this.reducedMotion ? 0 : sinA * 0.065)) * dealScale * pulseScale * sinkScale;

    // Extruded edge thickness visible as tile turns past 90 deg
    const edgeThickness = 7.5;
    const visibleEdge = sinA * edgeThickness;

    ctx.save();
    ctx.globalAlpha = dealAlpha * sinkAlpha;
    ctx.translate(rect.cx, rect.cy + dealOffsetY + sinkY - lift * 0.45);

    // 1. Dynamic Studio Cast Shadow (top-left 320 deg light -> bottom-right shadow)
    if (v.matchState !== 'sink') {
      const shOffX = 2.6 + lift * 0.55;
      const shOffY = 4.2 + lift * 0.85;
      const shBlur = 5.5 + lift * 1.4;
      ctx.save();
      ctx.scale(scaleX * flipScale, flipScale);
      ctx.shadowColor = `rgba(18, 14, 10, ${(0.24 - sinA * 0.07).toFixed(3)})`;
      ctx.shadowBlur = shBlur;
      ctx.shadowOffsetX = shOffX;
      ctx.shadowOffsetY = shOffY;
      roundedRectPath(ctx, -rect.size / 2, -rect.size / 2, rect.size, rect.size, 11);
      ctx.fillStyle = theme.palette.tileEdgeShade;
      ctx.fill();
      ctx.restore();
    }

    // 2. Mild vertical trapezoidal perspective tilt while turning
    const tiltSkew = this.reducedMotion ? 0 : sinA * (showingFace ? -0.045 : 0.045);
    ctx.transform(flipScale, tiltSkew * flipScale, 0, flipScale, 0, 0);

    // 3. Visible Extruded Tile Rim/Edge (terracotta, brass, cedar, stone, pewter, jade)
    const half = rect.size / 2;
    const halfW = half * scaleX;
    if (visibleEdge > 0.35) {
      const edgeDir = showingFace ? -1 : 1;
      const edgeX = edgeDir * halfW;
      ctx.save();
      ctx.fillStyle = theme.palette.tileEdge;
      roundedRectPath(
        ctx,
        edgeDir > 0 ? edgeX - 2 : edgeX - visibleEdge,
        -half + 1,
        visibleEdge + 2,
        rect.size - 2,
        5,
      );
      ctx.fill();

      // Rim bevel shading along thickness
      const rimGrad = ctx.createLinearGradient(0, -half, 0, half);
      rimGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
      rimGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
      rimGrad.addColorStop(1, theme.palette.tileEdgeShade);
      ctx.fillStyle = rimGrad;
      ctx.fill();
      ctx.restore();
    }

    // Resting bottom/right physical lip thickness so tiles look 3D even at rest
    if (sinA < 0.15) {
      ctx.save();
      roundedRectPath(ctx, -halfW, -half + 2.5, halfW * 2, rect.size, 11);
      ctx.fillStyle = theme.palette.tileEdgeShade;
      ctx.fill();
      ctx.restore();
    }

    // 4. Draw Cached Crisp Vector Tile Sprite (back or face)
    const sprite = this.getTileSprite(showingFace ? 'face' : 'back', tile.motifIndex, rect.size);
    ctx.drawImage(sprite, -halfW, -half, halfW * 2, rect.size);

    // 4b. Wax-sealed corner emblem on locked tiles
    if (tile.sealed && !showingFace && scaleX > 0.35) {
      ctx.save();
      ctx.scale(scaleX, 1);
      // Outer scalloped terracotta wax stamp
      ctx.fillStyle = '#B84231';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7F271B';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Inner recessed ring & keyhole diamond
      ctx.strokeStyle = 'rgba(252, 244, 232, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(252, 244, 232, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4c. In Hard mode, show a subtle corner registration pin on closed tiles already inspected once
    if (board.difficulty === 'hard' && tile.inspected && !showingFace && scaleX > 0.35) {
      ctx.save();
      ctx.fillStyle = theme.palette.matchGold;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(halfW - 12 * scaleX, -half + 12, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Specular Glaze Sweep Band during flip
    if (!this.reducedMotion && sinA > 0.08) {
      ctx.save();
      roundedRectPath(ctx, -halfW, -half, halfW * 2, rect.size, 11);
      ctx.clip();
      const bandX = (angle / Math.PI - 0.5) * rect.size * 1.4;
      const spec = ctx.createLinearGradient(bandX - 28, -half, bandX + 28, half);
      spec.addColorStop(0, 'rgba(255,255,255,0)');
      spec.addColorStop(0.5, `rgba(255,252,245,${(sinA * 0.24).toFixed(3)})`);
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.fillRect(-halfW, -half, halfW * 2, rect.size);
      ctx.restore();
    }

    // 6. Antique-gold rim highlight during match hold or quiet active open trim
    if (v.matchState === 'hold' || v.matchState === 'sink') {
      roundedRectPath(ctx, -halfW + 1, -half + 1, halfW * 2 - 2, rect.size - 2, 10.5);
      ctx.strokeStyle = theme.palette.matchGold;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (board.activeIdx === index && showingFace) {
      roundedRectPath(ctx, -halfW + 1, -half + 1, halfW * 2 - 2, rect.size - 2, 10.5);
      ctx.strokeStyle = theme.palette.hudAccent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawMatchArcs(
    ctx: CanvasRenderingContext2D,
    theme: StageTheme,
    now: number,
  ): void {
    for (const arc of this.arcs) {
      const t = Math.min(1, (now - arc.startTime) / arc.duration);
      const alpha = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      const mx = (arc.ax + arc.bx) / 2;
      const my = (arc.ay + arc.by) / 2;
      const dx = arc.bx - arc.ax;
      const dy = arc.by - arc.ay;
      const dist = Math.hypot(dx, dy);
      const bend = Math.min(44, dist * 0.18);
      // Perpendicular upward arch
      const nx = dist > 1 ? -dy / dist : 0;
      const ny = dist > 1 ? dx / dist : -1;
      const cpx = mx + nx * bend;
      const cpy = my + ny * bend - 8;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha * 0.78);
      ctx.strokeStyle = theme.palette.matchGold;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(arc.ax, arc.ay);
      ctx.quadraticCurveTo(cpx, cpy, arc.bx, arc.by);
      ctx.stroke();

      // Subtle anchor dots at tile centers
      ctx.fillStyle = arc.pigment;
      ctx.beginPath();
      ctx.arc(arc.ax, arc.ay, 3.2, 0, Math.PI * 2);
      ctx.arc(arc.bx, arc.by, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFlecks(ctx: CanvasRenderingContext2D): void {
    for (const f of this.flecks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
