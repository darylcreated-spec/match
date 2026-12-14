import type { StageTheme } from '../types/game';
import { roundedRectPath, setupMotifContext } from '../themes/motifHelpers';

/**
 * Renders a crisp miniature paired tile-back + emblem chip onto a canvas
 * for the Atlas stage picker and Free Play selector.
 */
export function renderStagePreviewCanvas(
  canvas: HTMLCanvasElement,
  theme: StageTheme,
  locked: boolean,
): void {
  const w = 88;
  const h = 56;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  const p = theme.palette;

  // Mini tray background
  roundedRectPath(ctx, 0.5, 0.5, w - 1, h - 1, 9);
  ctx.fillStyle = p.trayInner;
  ctx.fill();
  ctx.strokeStyle = p.trayOuter;
  ctx.lineWidth = 2;
  ctx.stroke();

  const tileS = 38;
  const y = (h - tileS) / 2;

  // Left tile: embossed back
  const lx = 6;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;
  roundedRectPath(ctx, lx, y, tileS, tileS, 6);
  ctx.fillStyle = p.tileBack;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(lx + tileS / 2, y + tileS / 2);
  const ub = tileS * 0.34;
  ctx.scale(ub, ub);
  setupMotifContext(ctx);
  theme.drawBackRelief(ctx, p);
  ctx.restore();

  roundedRectPath(ctx, lx, y, tileS, tileS, 6);
  ctx.strokeStyle = p.tileBackBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Right tile: face with flagship first motif
  const rx = w - tileS - 6;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;
  roundedRectPath(ctx, rx, y, tileS, tileS, 6);
  ctx.fillStyle = p.tileFace;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(rx + tileS / 2, y + tileS / 2);
  const uf = tileS * 0.31;
  ctx.scale(uf, uf);
  setupMotifContext(ctx);
  if (theme.motifs[0]) {
    theme.motifs[0].draw(ctx, p);
  }
  ctx.restore();

  roundedRectPath(ctx, rx, y, tileS, tileS, 6);
  ctx.strokeStyle = p.tileFaceBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (locked) {
    roundedRectPath(ctx, 0.5, 0.5, w - 1, h - 1, 9);
    ctx.fillStyle = 'rgba(30, 32, 36, 0.32)';
    ctx.fill();
  }

  ctx.restore();
}
