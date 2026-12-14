import type { GrainPreset } from '../types/game';
import { mulberry32 } from '../game/rng';

const patternCache = new Map<string, CanvasPattern | null>();
const canvasCache = new Map<GrainPreset, HTMLCanvasElement>();

function createGrainCanvas(preset: GrainPreset): HTMLCanvasElement {
  const cached = canvasCache.get(preset);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rng = mulberry32(preset.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7919));

  if (preset === 'stoneware') {
    // Fine ceramic speckle + subtle kiln mineral flecks
    for (let i = 0; i < 650; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 0.45 + rng() * 0.9;
      const dark = rng() > 0.35;
      ctx.fillStyle = dark
        ? `rgba(42, 34, 28, ${(0.03 + rng() * 0.045).toFixed(3)})`
        : `rgba(255, 252, 246, ${(0.03 + rng() * 0.04).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === 'washi') {
    // Delicate mulberry paper fibers
    for (let i = 0; i < 240; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 4 + rng() * 14;
      const ang = rng() * Math.PI;
      ctx.strokeStyle =
        rng() > 0.45
          ? `rgba(70, 58, 44, ${(0.028 + rng() * 0.032).toFixed(3)})`
          : `rgba(255, 255, 250, ${(0.04 + rng() * 0.045).toFixed(3)})`;
      ctx.lineWidth = 0.6 + rng() * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(ang + 0.3) * len * 0.5,
        y + Math.sin(ang + 0.3) * len * 0.5,
        x + Math.cos(ang) * len,
        y + Math.sin(ang) * len,
      );
      ctx.stroke();
    }
  } else if (preset === 'walnut' || preset === 'teak') {
    // Subtle brushed horizontal wood grain
    const count = preset === 'walnut' ? 95 : 85;
    for (let i = 0; i < count; i++) {
      const y = rng() * size;
      const dark = rng() > 0.32;
      ctx.strokeStyle = dark
        ? `rgba(24, 15, 10, ${(0.03 + rng() * 0.05).toFixed(3)})`
        : `rgba(255, 238, 214, ${(0.02 + rng() * 0.03).toFixed(3)})`;
      ctx.lineWidth = 0.6 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      const amp = (rng() - 0.5) * 3.5;
      ctx.bezierCurveTo(size * 0.33, y + amp, size * 0.66, y - amp, size, y);
      ctx.stroke();
    }
  } else if (preset === 'linen') {
    // Fine woven crosshatch warp and weft
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = `rgba(60, 48, 36, ${(0.018 + rng() * 0.022).toFixed(3)})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += 4) {
      ctx.fillStyle = `rgba(255, 252, 245, ${(0.022 + rng() * 0.022).toFixed(3)})`;
      ctx.fillRect(x, 0, 1, size);
    }
  } else if (preset === 'limestone') {
    // Honed limestone mineral pitting & soft travertine veins
    for (let i = 0; i < 420; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const rx = 0.5 + rng() * 1.8;
      const ry = 0.4 + rng() * 0.9;
      ctx.fillStyle =
        rng() > 0.4
          ? `rgba(68, 60, 50, ${(0.025 + rng() * 0.035).toFixed(3)})`
          : `rgba(255, 254, 250, ${(0.03 + rng() * 0.035).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === 'slate') {
    // Fine matte stone grain with faint diagonal cleavage
    for (let i = 0; i < 520; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const w = 1 + rng() * 3;
      ctx.fillStyle =
        rng() > 0.5
          ? `rgba(255, 255, 255, ${(0.018 + rng() * 0.025).toFixed(3)})`
          : `rgba(0, 0, 0, ${(0.028 + rng() * 0.035).toFixed(3)})`;
      ctx.fillRect(x, y, w, 1);
    }
  } else if (preset === 'vellum') {
    // Soft cotton-rag mottling
    for (let i = 0; i < 160; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 3 + rng() * 9;
      ctx.fillStyle =
        rng() > 0.5
          ? `rgba(92, 74, 52, ${(0.012 + rng() * 0.016).toFixed(3)})`
          : `rgba(255, 250, 240, ${(0.018 + rng() * 0.02).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Porcelain: whisper-light satin glaze sheen
    for (let i = 0; i < 220; i++) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.fillStyle =
        rng() > 0.5
          ? `rgba(255, 255, 255, ${(0.02 + rng() * 0.025).toFixed(3)})`
          : `rgba(30, 42, 54, ${(0.012 + rng() * 0.018).toFixed(3)})`;
      ctx.fillRect(x, y, 1.2, 1.2);
    }
  }

  canvasCache.set(preset, canvas);
  return canvas;
}

export function getGrainPattern(
  ctx: CanvasRenderingContext2D,
  preset: GrainPreset,
): CanvasPattern | null {
  const key = preset;
  if (patternCache.has(key)) {
    return patternCache.get(key) ?? null;
  }
  const canvas = createGrainCanvas(preset);
  const pattern = ctx.createPattern(canvas, 'repeat');
  patternCache.set(key, pattern);
  return pattern;
}

export function clearGrainCache(): void {
  patternCache.clear();
}
