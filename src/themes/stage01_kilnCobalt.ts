import type { StageTheme } from '../types/game';
import {
  dot,
  drawHatchLines,
  petalPath,
  regularPolygonPath,
  ring,
  starPolygonPath,
  withRadialSymmetry,
} from './motifHelpers';

export const stage01KilnCobalt: StageTheme = {
  id: 1,
  slug: 'kiln-cobalt',
  name: 'Kiln & Cobalt',
  subtitle: 'Stoneware & Mediterranean majolica',
  cols: 4,
  rows: 3,
  pairCount: 6,
  grainDesk: 'linen',
  grainTray: 'stoneware',
  grainBack: 'stoneware',
  grainFace: 'stoneware',
  palette: {
    deskBg: '#F3EEE4',
    deskVignette: 'rgba(130, 114, 92, 0.14)',
    trayOuter: '#D7C8B2',
    trayBevelLight: 'rgba(255, 251, 244, 0.42)',
    trayBevelDark: 'rgba(98, 78, 56, 0.28)',
    trayInner: '#E7DDD0',
    socketFill: '#DDD1C0',
    socketStroke: 'rgba(118, 99, 76, 0.28)',
    tileEdge: '#B8694B',
    tileEdgeShade: '#884730',
    tileBack: '#263C5B',
    tileBackRelief: 'rgba(220, 232, 248, 0.15)',
    tileBackBorder: '#1A2B44',
    tileFace: '#FCF9F3',
    tileFaceBorder: '#D8CEBC',
    inkPrimary: '#22457A',
    inkSecondary: '#C85337',
    inkAccent: '#C98E24',
    inkMuted: '#6A7B8E',
    matchGold: '#C88A14',
    coordInk: 'rgba(84, 68, 52, 0.56)',
    hudBg: '#F3EEE4',
    hudSurface: '#ECE4D6',
    hudCard: '#FCF9F3',
    hudBorder: '#D9CEBC',
    hudInk: '#1E2533',
    hudMuted: '#646B78',
    hudAccent: '#D6533C',
    themeColor: '#F3EEE4',
  },
  acoustics: {
    clickFreq: 1850,
    clickQ: 2.2,
    bodyFreq: 215,
    bodyDecay: 0.068,
    tuckFreq: 160,
    brightness: 0.95,
    chordRoot: 329.63,
    material: 'ceramic',
  },
  drawBackRelief(ctx, p) {
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.075;
    ring(ctx, 0, 0, 0.72);
    ring(ctx, 0, 0, 0.34);
    withRadialSymmetry(ctx, 8, () => {
      ctx.beginPath();
      ctx.moveTo(0, -0.34);
      ctx.lineTo(0, -0.72);
      ctx.stroke();
    });
  },
  motifs: [
    {
      id: 'kc-sunburst-rosette',
      name: 'Sunburst Rosette',
      pigment: '#C98E24',
      draw(ctx, p) {
        // 12-petal majolica rosette with ochre heart and cobalt scalloped rim
        ctx.fillStyle = p.inkAccent;
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        withRadialSymmetry(ctx, 12, (i) => {
          petalPath(ctx, i % 2 === 0 ? 0.9 : 0.72, 0.16, -0.18);
          ctx.fillStyle = i % 2 === 0 ? p.inkAccent : p.inkPrimary;
          ctx.fill();
        });
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.34);
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.34);
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.14);
      },
    },
    {
      id: 'kc-crested-wave',
      name: 'Crested Wave',
      pigment: '#22457A',
      draw(ctx, p) {
        // Bold curling Mediterranean wave with foam beads
        ctx.strokeStyle = p.inkPrimary;
        ctx.fillStyle = p.inkPrimary;
        ctx.lineWidth = 0.095;
        ctx.beginPath();
        ctx.moveTo(-0.88, 0.45);
        ctx.bezierCurveTo(-0.62, -0.58, 0.25, -0.82, 0.54, -0.22);
        ctx.bezierCurveTo(0.68, 0.08, 0.34, 0.32, 0.12, 0.12);
        ctx.bezierCurveTo(-0.04, -0.02, 0.08, -0.26, 0.26, -0.18);
        ctx.stroke();

        // Lower wave swell
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.85, 0.72);
        ctx.quadraticCurveTo(-0.22, 0.34, 0.24, 0.62);
        ctx.quadraticCurveTo(0.56, 0.8, 0.86, 0.56);
        ctx.stroke();

        // Spray droplets
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.76, -0.45, 0.085);
        dot(ctx, 0.62, -0.68, 0.06);
        dot(ctx, 0.84, -0.18, 0.055);
      },
    },
    {
      id: 'kc-loom-diamond',
      name: 'Loom Diamond',
      pigment: '#C85337',
      draw(ctx, p) {
        // Stepped majolica diamond with hatched center
        ctx.save();
        regularPolygonPath(ctx, 4, 0.9, -Math.PI / 2);
        ctx.fillStyle = p.inkSecondary;
        ctx.fill();

        regularPolygonPath(ctx, 4, 0.58, -Math.PI / 2);
        ctx.fillStyle = p.tileFace;
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        drawHatchLines(ctx, 0.19, Math.PI / 4, 0.8);
        ctx.restore();

        regularPolygonPath(ctx, 4, 0.58, -Math.PI / 2);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.stroke();

        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.74, 0.065);
        dot(ctx, 0, 0.74, 0.065);
        dot(ctx, -0.74, 0, 0.065);
        dot(ctx, 0.74, 0, 0.065);
      },
    },
    {
      id: 'kc-compass-star',
      name: 'Compass Star',
      pigment: '#22457A',
      draw(ctx, p) {
        // Crisp 4-point faceted mariner star with diagonal needles
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.065;
        starPolygonPath(ctx, 4, 0.68, 0.18, -Math.PI / 4);
        ctx.fillStyle = p.inkAccent;
        ctx.fill();

        // Faceted cardinal points (half-filled printmaker look)
        withRadialSymmetry(ctx, 4, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.92);
          ctx.lineTo(0.2, -0.2);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fillStyle = p.inkPrimary;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(0, -0.92);
          ctx.lineTo(-0.2, -0.2);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fillStyle = p.tileFace;
          ctx.fill();
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.055;
          ctx.stroke();
        });

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.12);
      },
    },
    {
      id: 'kc-amphora-arch',
      name: 'Amphora Arch',
      pigment: '#C85337',
      draw(ctx, p) {
        // Two-handled terracotta vessel framed under a cobalt arch
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(-0.76, 0.84);
        ctx.lineTo(-0.76, -0.1);
        ctx.arc(0, -0.1, 0.76, Math.PI, 0, false);
        ctx.lineTo(0.76, 0.84);
        ctx.stroke();

        // Amphora body
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.18, -0.54);
        ctx.lineTo(0.18, -0.54);
        ctx.lineTo(0.12, -0.3);
        ctx.bezierCurveTo(0.46, -0.12, 0.42, 0.42, 0.14, 0.72);
        ctx.lineTo(-0.14, 0.72);
        ctx.bezierCurveTo(-0.42, 0.42, -0.46, -0.12, -0.12, -0.3);
        ctx.closePath();
        ctx.fill();

        // Handles
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.14, -0.4);
        ctx.bezierCurveTo(-0.5, -0.4, -0.5, 0.04, -0.28, 0.12);
        ctx.moveTo(0.14, -0.4);
        ctx.bezierCurveTo(0.5, -0.4, 0.5, 0.04, 0.28, 0.12);
        ctx.stroke();

        // Decorative belly band
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.34, 0.12);
        ctx.lineTo(0.34, 0.12);
        ctx.stroke();
      },
    },
    {
      id: 'kc-olive-sprig',
      name: 'Olive Sprig',
      pigment: '#4F7252',
      draw(ctx, p) {
        // Curved olive branch with paired leaves and three cobalt-black olives
        const oliveGreen = '#4B6B4D';
        ctx.strokeStyle = oliveGreen;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(-0.72, 0.72);
        ctx.quadraticCurveTo(-0.08, 0.1, 0.68, -0.68);
        ctx.stroke();

        const leaves: Array<[number, number, number]> = [
          [-0.36, 0.34, -0.95],
          [-0.08, 0.12, 0.6],
          [0.06, -0.1, -0.9],
          [0.34, -0.28, 0.55],
          [0.58, -0.58, -0.2],
        ];
        ctx.fillStyle = oliveGreen;
        for (const [lx, ly, ang] of leaves) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(ang);
          petalPath(ctx, 0.44, 0.16, 0);
          ctx.fill();
          ctx.restore();
        }

        // Olives
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.46, 0.06, 0.12);
        dot(ctx, 0.16, 0.34, 0.12);
        dot(ctx, 0.04, -0.48, 0.11);
      },
    },
  ],
};
