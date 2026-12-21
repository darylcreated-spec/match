/**
 * Unified 60fps Canvas 2D celebration burst, expanding halo ring, and
 * spring-animated Achievement Banner engine for PUZZLE HUB.
 * Runs RAF strictly on demand (zero idle CPU usage) and respects reducedMotion.
 */

export interface CelebrationParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: 'diamond' | 'pill' | 'circle';
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
}

export interface HaloRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export const DEFAULT_CELEBRATION_COLORS = [
  '#F43F5E',
  '#F59E0B',
  '#10B981',
  '#0EA5E9',
  '#6366F1',
];

const TROPHY_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;

export class CelebrationEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private bannerEl: HTMLElement;
  private particles: CelebrationParticle[] = [];
  private rings: HaloRing[] = [];
  private rafId = 0;
  private lastTs = 0;
  private reducedMotion = false;
  private bannerTimer: number | null = null;
  private bannerQueue: Array<{ title: string; subtitle: string; accent: string }> = [];
  private bannerShowing = false;
  private cssW = 0;
  private cssH = 0;

  constructor(canvas: HTMLCanvasElement, bannerEl: HTMLElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bannerEl = bannerEl;
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.particles = [];
      this.rings = [];
      this.clearCanvas();
    }
  }

  private ensureSize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w !== this.cssW || h !== this.cssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cssW = w;
      this.cssH = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  private clearCanvas(): void {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.cssW, this.cssH);
  }

  private startLoop(): void {
    if (this.rafId !== 0) return;
    this.lastTs = performance.now();
    this.rafId = window.requestAnimationFrame((ts) => this.tick(ts));
  }

  private tick(now: number): void {
    const dt = Math.min(0.05, Math.max(0.004, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.ensureSize();

    const ctx = this.ctx;
    if (!ctx) {
      this.rafId = 0;
      return;
    }

    ctx.clearRect(0, 0, this.cssW, this.cssH);

    // Step & render expanding halo rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - p, 3);
      const rad = r.radius + (r.maxRadius - r.radius) * eased;
      const alpha = (1 - p) * 0.72;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.2, 3.4 * (1 - p));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Step & render geometric celebration particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const damp = Math.pow(pt.drag, dt * 60);
      pt.vx *= damp;
      pt.vy = pt.vy * damp + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;

      const p = pt.life / pt.maxLife;
      const alpha = p < 0.7 ? 1 : (1 - p) / 0.3;
      const scale = p < 0.15 ? 0.5 + (p / 0.15) * 0.5 : 1 - p * 0.25;

      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = pt.color;

      if (pt.shape === 'diamond') {
        const s = pt.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'pill') {
        const w = pt.size * 1.55;
        const h = pt.size * 0.65;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.particles.length > 0 || this.rings.length > 0) {
      this.rafId = window.requestAnimationFrame((ts) => this.tick(ts));
    } else {
      this.rafId = 0;
    }
  }

  /**
   * Localized geometric particle pop + expanding halo ring on successful matches,
   * locked words, key pickups, or completed rounds.
   */
  public triggerMatchBurst(
    x: number,
    y: number,
    colors: string[] = DEFAULT_CELEBRATION_COLORS,
    count = 16,
  ): void {
    if (this.reducedMotion || typeof window === 'undefined') return;
    this.ensureSize();

    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 68,
      color: colors[0] ?? '#10B981',
      life: 0,
      maxLife: 0.44,
    });

    const shapes: Array<'diamond' | 'pill' | 'circle'> = ['diamond', 'pill', 'circle'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 110 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 4 + Math.random() * 3.8,
        color: colors[i % colors.length],
        shape: shapes[i % shapes.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.28,
        gravity: 340,
        drag: 0.94,
      });
    }
    this.startLoop();
  }

  public triggerElementBurst(
    el: HTMLElement | null,
    colors: string[] = DEFAULT_CELEBRATION_COLORS,
    count = 16,
  ): void {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return;
    this.triggerMatchBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, colors, count);
  }

  /**
   * Celebratory dual-cannon geometric cascade from both lower corners on
   * stage/level completions and major achievements.
   */
  public triggerVictoryBurst(colors: string[] = DEFAULT_CELEBRATION_COLORS): void {
    if (this.reducedMotion || typeof window === 'undefined') return;
    this.ensureSize();

    const w = this.cssW;
    const h = this.cssH;
    const shapes: Array<'diamond' | 'pill' | 'circle'> = ['pill', 'diamond', 'circle'];
    const origins = [
      { x: w * 0.14, y: h * 0.88, baseAngle: -Math.PI * 0.35 },
      { x: w * 0.86, y: h * 0.88, baseAngle: -Math.PI * 0.65 },
    ];

    for (const orig of origins) {
      this.rings.push({
        x: orig.x,
        y: orig.y,
        radius: 14,
        maxRadius: 110,
        color: colors[0] ?? '#F59E0B',
        life: 0,
        maxLife: 0.55,
      });

      for (let i = 0; i < 34; i++) {
        const spread = (Math.random() - 0.5) * 0.68;
        const ang = orig.baseAngle + spread;
        const spd = 420 + Math.random() * 440;
        this.particles.push({
          x: orig.x,
          y: orig.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 5 + Math.random() * 4.5,
          color: colors[i % colors.length],
          shape: shapes[i % shapes.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.65,
          gravity: 560,
          drag: 0.968,
        });
      }
    }
    this.startLoop();
  }

  /**
   * Spring-animated floating Achievement / Milestone banner at top-center.
   */
  public showAchievement(title: string, subtitle: string, accent = '#F59E0B'): void {
    this.bannerQueue.push({ title, subtitle, accent });
    if (!this.bannerShowing) {
      this.drainBannerQueue();
    }
  }

  private drainBannerQueue(): void {
    const next = this.bannerQueue.shift();
    if (!next) {
      this.bannerShowing = false;
      return;
    }
    this.bannerShowing = true;
    this.bannerEl.style.setProperty('--ach-accent', next.accent);
    this.bannerEl.innerHTML = `
      <span class="ach-icon">${TROPHY_SVG}</span>
      <div class="ach-copy">
        <div class="ach-title">${this.escapeHtml(next.title)}</div>
        <div class="ach-sub">${this.escapeHtml(next.subtitle)}</div>
      </div>
    `;
    this.bannerEl.classList.add('visible');

    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.bannerEl.classList.remove('visible');
      this.bannerTimer = window.setTimeout(() => {
        this.bannerTimer = null;
        this.drainBannerQueue();
      }, 280);
    }, 2600);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
