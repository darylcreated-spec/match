import { getStageById } from '../themes';
import { getGrainPattern } from '../themes/textures';
import { roundedRectPath, setupMotifContext } from '../themes/motifHelpers';

/**
 * Isolated motif inspection sheet (?gallery=stageId) for checking silhouette balance,
 * inner margins, contrast, and stroke clarity across every pattern of a stage.
 */
export function renderStageGallery(root: HTMLElement, stageId: number): void {
  const theme = getStageById(stageId);
  const p = theme.palette;

  document.documentElement.style.setProperty('--hud-bg', p.hudBg);
  document.documentElement.style.setProperty('--hud-surface', p.hudSurface);
  document.documentElement.style.setProperty('--hud-card', p.hudCard);
  document.documentElement.style.setProperty('--hud-border', p.hudBorder);
  document.documentElement.style.setProperty('--hud-ink', p.hudInk);
  document.documentElement.style.setProperty('--hud-muted', p.hudMuted);
  document.documentElement.style.setProperty('--hud-accent', p.hudAccent);

  const page = document.createElement('div');
  page.className = 'gallery-page';

  const header = document.createElement('div');
  header.className = 'gallery-header';
  header.innerHTML = `
    <div>
      <h1 style="margin:0;font-family:var(--font-serif);font-size:24px;">Stage ${theme.id} — ${theme.name}</h1>
      <div style="color:var(--hud-muted);font-size:13px;">${theme.subtitle} · ${theme.cols}×${theme.rows} (${theme.motifs.length} motifs)</div>
    </div>
    <a href="/" style="font-size:13px;font-weight:600;color:var(--hud-accent);text-decoration:none;">Return to Board</a>
  `;
  page.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'gallery-grid';

  const tileSize = 112;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const makeCard = (label: string, drawFn: (ctx: CanvasRenderingContext2D) => void) => {
    const card = document.createElement('div');
    card.className = 'gallery-card';
    const canvas = document.createElement('canvas');
    canvas.width = tileSize * dpr;
    canvas.height = tileSize * dpr;
    canvas.style.width = `${tileSize}px`;
    canvas.style.height = `${tileSize}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      drawFn(ctx);
    }
    const name = document.createElement('div');
    name.className = 'gallery-card-name';
    name.textContent = label;
    card.appendChild(canvas);
    card.appendChild(name);
    grid.appendChild(card);
  };

  // First card: Tile Back
  makeCard('Tile Back Relief', (ctx) => {
    roundedRectPath(ctx, 0.5, 0.5, tileSize - 1, tileSize - 1, 12);
    ctx.fillStyle = p.tileBack;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const g = getGrainPattern(ctx, theme.grainBack);
    if (g) {
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, tileSize, tileSize);
    }
    ctx.translate(tileSize / 2, tileSize / 2);
    ctx.scale(tileSize * 0.34, tileSize * 0.34);
    setupMotifContext(ctx);
    theme.drawBackRelief(ctx, p);
    ctx.restore();
    roundedRectPath(ctx, 0.5, 0.5, tileSize - 1, tileSize - 1, 12);
    ctx.strokeStyle = p.tileBackBorder;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  });

  // All motifs
  for (const motif of theme.motifs) {
    makeCard(motif.name, (ctx) => {
      roundedRectPath(ctx, 0.5, 0.5, tileSize - 1, tileSize - 1, 12);
      ctx.fillStyle = p.tileFace;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const g = getGrainPattern(ctx, theme.grainFace);
      if (g) {
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, tileSize, tileSize);
      }
      roundedRectPath(ctx, 7, 7, tileSize - 14, tileSize - 14, 7);
      ctx.strokeStyle = p.tileFaceBorder;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.translate(tileSize / 2, tileSize / 2);
      ctx.scale(tileSize * 0.31, tileSize * 0.31);
      setupMotifContext(ctx);
      motif.draw(ctx, p);
      ctx.restore();
      roundedRectPath(ctx, 0.5, 0.5, tileSize - 1, tileSize - 1, 12);
      ctx.strokeStyle = p.tileFaceBorder;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    });
  }

  page.appendChild(grid);
  root.innerHTML = '';
  root.appendChild(page);
}
