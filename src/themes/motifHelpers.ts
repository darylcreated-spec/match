/**
 * Low-level geometric helpers for deterministic vector printmaking.
 * Coordinates inside motif draw callbacks are normalized to [-1, 1],
 * pre-inset by 19% inside the tile face for disciplined studio margins.
 */

export function withRadialSymmetry(
  ctx: CanvasRenderingContext2D,
  count: number,
  drawArm: (index: number) => void,
  startAngle = 0,
): void {
  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate(startAngle + i * step);
    drawArm(i);
    ctx.restore();
  }
}

export function regularPolygonPath(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
  rotation = -Math.PI / 2,
  cx = 0,
  cy = 0,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function starPolygonPath(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerR: number,
  innerR: number,
  rotation = -Math.PI / 2,
  cx = 0,
  cy = 0,
): void {
  ctx.beginPath();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawHatchLines(
  ctx: CanvasRenderingContext2D,
  spacing: number,
  angleRad: number,
  extent = 1.1,
): void {
  ctx.save();
  ctx.rotate(angleRad);
  ctx.beginPath();
  for (let y = -extent; y <= extent; y += spacing) {
    ctx.moveTo(-extent, y);
    ctx.lineTo(extent, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function dot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function ring(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

export function petalPath(
  ctx: CanvasRenderingContext2D,
  length: number,
  width: number,
  offsetY = 0,
): void {
  ctx.beginPath();
  ctx.moveTo(0, offsetY);
  ctx.bezierCurveTo(
    width,
    offsetY - length * 0.35,
    width * 0.85,
    offsetY - length * 0.8,
    0,
    offsetY - length,
  );
  ctx.bezierCurveTo(
    -width * 0.85,
    offsetY - length * 0.8,
    -width,
    offsetY - length * 0.35,
    0,
    offsetY,
  );
  ctx.closePath();
}

export function setupMotifContext(ctx: CanvasRenderingContext2D): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}
