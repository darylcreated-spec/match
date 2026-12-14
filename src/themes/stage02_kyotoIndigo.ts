import type { StageTheme } from '../types/game';
import { dot, petalPath, ring, withRadialSymmetry } from './motifHelpers';

export const stage02KyotoIndigo: StageTheme = {
  id: 2,
  slug: 'kyoto-indigo',
  name: 'Kyoto Indigo',
  subtitle: 'Hinoki woodblock & fibrous washi',
  cols: 4,
  rows: 4,
  pairCount: 8,
  grainDesk: 'washi',
  grainTray: 'walnut',
  grainBack: 'linen',
  grainFace: 'washi',
  palette: {
    deskBg: '#EFECE3',
    deskVignette: 'rgba(92, 86, 74, 0.13)',
    trayOuter: '#D9C3A3',
    trayBevelLight: 'rgba(255, 250, 238, 0.48)',
    trayBevelDark: 'rgba(116, 86, 54, 0.28)',
    trayInner: '#E5D8C3',
    socketFill: '#D9CAB2',
    socketStroke: 'rgba(104, 82, 56, 0.28)',
    tileEdge: '#C7A276',
    tileEdgeShade: '#967248',
    tileBack: '#213654',
    tileBackRelief: 'rgba(218, 228, 240, 0.16)',
    tileBackBorder: '#15253B',
    tileFace: '#F9F6EE',
    tileFaceBorder: '#D5CBB8',
    inkPrimary: '#1D375E',
    inkSecondary: '#A84834',
    inkAccent: '#486C8A',
    inkMuted: '#6A7582',
    matchGold: '#C48B22',
    coordInk: 'rgba(92, 70, 44, 0.56)',
    hudBg: '#EFECE3',
    hudSurface: '#E5DFD2',
    hudCard: '#F9F6EE',
    hudBorder: '#D2C8B6',
    hudInk: '#1A2434',
    hudMuted: '#5D6775',
    hudAccent: '#A84834',
    themeColor: '#EFECE3',
  },
  acoustics: {
    clickFreq: 1420,
    clickQ: 1.8,
    bodyFreq: 185,
    bodyDecay: 0.06,
    tuckFreq: 138,
    brightness: 0.85,
    chordRoot: 293.66,
    material: 'wood',
  },
  drawBackRelief(ctx, p) {
    // Subtle shibori diamond trellis
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.065;
    for (let o = -0.6; o <= 0.61; o += 0.6) {
      ctx.beginPath();
      ctx.moveTo(o, -0.82);
      ctx.lineTo(0.82, o);
      ctx.moveTo(-0.82, o);
      ctx.lineTo(o, 0.82);
      ctx.stroke();
    }
    ring(ctx, 0, 0, 0.28);
  },
  motifs: [
    {
      id: 'ki-seigaiha-arcs',
      name: 'Seigaiha Wave Arcs',
      pigment: '#1D375E',
      draw(ctx, p) {
        // Layered concentric scallop fans clipped cleanly in a circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 0.88, 0, Math.PI * 2);
        ctx.clip();

        const centers: Array<[number, number]> = [
          [-0.65, -0.35],
          [0.65, -0.35],
          [0, 0.12],
          [-0.65, 0.62],
          [0.65, 0.62],
        ];
        for (const [cx, cy] of centers) {
          ctx.fillStyle = p.tileFace;
          dot(ctx, cx, cy, 0.62);
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.065;
          for (const rad of [0.6, 0.42, 0.24]) {
            ring(ctx, cx, cy, rad);
          }
        }
        ctx.restore();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ring(ctx, 0, 0, 0.88);
      },
    },
    {
      id: 'ki-asanoha-star',
      name: 'Asanoha Hemp Star',
      pigment: '#1D375E',
      draw(ctx, p) {
        // Traditional 6-fold hemp leaf geometric woodblock star
        withRadialSymmetry(ctx, 6, () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -0.9);
          ctx.lineTo(0.32, -0.32);
          ctx.closePath();
          ctx.fillStyle = p.inkPrimary;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -0.9);
          ctx.lineTo(-0.32, -0.32);
          ctx.closePath();
          ctx.fillStyle = p.tileFace;
          ctx.fill();
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.055;
          ctx.stroke();
        });
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.13);
      },
    },
    {
      id: 'ki-folded-crane',
      name: 'Folded Crane',
      pigment: '#A84834',
      draw(ctx, p) {
        // Crisp origami tsuru silhouette with woodblock crease lines
        ctx.fillStyle = p.inkPrimary;
        // Left & right wings
        ctx.beginPath();
        ctx.moveTo(-0.08, 0.08);
        ctx.lineTo(-0.9, -0.42);
        ctx.lineTo(-0.36, 0.32);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0.08, 0.08);
        ctx.lineTo(0.9, -0.52);
        ctx.lineTo(0.42, 0.24);
        ctx.closePath();
        ctx.fill();

        // Neck & head + tail
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.18, 0.18);
        ctx.lineTo(-0.34, -0.68);
        ctx.lineTo(-0.56, -0.56);
        ctx.lineTo(-0.38, -0.46);
        ctx.lineTo(-0.05, 0.42);
        ctx.lineTo(0.36, 0.72);
        ctx.lineTo(0.18, 0.12);
        ctx.closePath();
        ctx.fill();

        // Center diamond body
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(-0.36, 0.32);
        ctx.lineTo(0.42, 0.24);
        ctx.stroke();
      },
    },
    {
      id: 'ki-kiku-chrysanthemum',
      name: 'Kiku Chrysanthemum',
      pigment: '#A84834',
      draw(ctx, p) {
        // 16-petal imperial chrysanthemum crest
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        withRadialSymmetry(ctx, 16, () => {
          ctx.beginPath();
          ctx.moveTo(-0.08, -0.24);
          ctx.lineTo(-0.09, -0.78);
          ctx.arc(0, -0.78, 0.09, Math.PI, 0, false);
          ctx.lineTo(0.08, -0.24);
          ctx.closePath();
          ctx.fillStyle = p.tileFace;
          ctx.fill();
          ctx.stroke();
        });
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.24);
        ctx.strokeStyle = p.inkPrimary;
        ring(ctx, 0, 0, 0.24);
      },
    },
    {
      id: 'ki-bamboo-nodes',
      name: 'Bamboo Nodes',
      pigment: '#1D375E',
      draw(ctx, p) {
        // Two upright culms with carved joints and sharp angled leaves
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.46, -0.84, 0.2, 1.68);
        ctx.fillRect(0.2, -0.84, 0.16, 1.68);

        // Node rings
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.065;
        for (const y of [-0.36, 0.26]) {
          ctx.beginPath();
          ctx.moveTo(-0.5, y);
          ctx.lineTo(-0.22, y);
          ctx.stroke();
        }
        for (const y of [-0.14, 0.44]) {
          ctx.beginPath();
          ctx.moveTo(0.16, y);
          ctx.lineTo(0.4, y);
          ctx.stroke();
        }

        // Sharp bamboo leaves
        ctx.fillStyle = p.inkAccent;
        const leaves: Array<[number, number, number, number]> = [
          [-0.26, -0.34, 0.85, 0.56],
          [-0.26, -0.34, 1.35, 0.46],
          [0.2, 0.42, -1.15, 0.52],
          [0.36, -0.14, 0.72, 0.48],
        ];
        for (const [x, y, ang, len] of leaves) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          petalPath(ctx, len, 0.11, 0);
          ctx.fill();
          ctx.restore();
        }
      },
    },
    {
      id: 'ki-torii-lintel',
      name: 'Torii Lintel',
      pigment: '#A84834',
      draw(ctx, p) {
        // Swept kasagi top lintel, lower tie beam, and twin pillars
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.92, -0.68);
        ctx.quadraticCurveTo(0, -0.44, 0.92, -0.68);
        ctx.lineTo(0.84, -0.46);
        ctx.quadraticCurveTo(0, -0.28, -0.84, -0.46);
        ctx.closePath();
        ctx.fill();

        // Lower tie beam
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.74, -0.2, 1.48, 0.15);

        // Twin pillars & plinths
        ctx.fillRect(-0.52, -0.42, 0.16, 1.24);
        ctx.fillRect(0.36, -0.42, 0.16, 1.24);
        ctx.fillRect(-0.6, 0.72, 0.32, 0.14);
        ctx.fillRect(0.28, 0.72, 0.32, 0.14);

        // Center tablet
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.09, -0.4, 0.18, 0.3);
      },
    },
    {
      id: 'ki-ginkgo-fan',
      name: 'Ginkgo Fan',
      pigment: '#486C8A',
      draw(ctx, p) {
        // Bilobed ginkgo leaf with radiating veins and slender stem
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0, 0.46);
        ctx.bezierCurveTo(-0.74, 0.34, -0.94, -0.32, -0.44, -0.78);
        ctx.quadraticCurveTo(-0.18, -0.88, -0.05, -0.56);
        ctx.lineTo(0, -0.34);
        ctx.lineTo(0.05, -0.56);
        ctx.quadraticCurveTo(0.18, -0.88, 0.44, -0.78);
        ctx.bezierCurveTo(0.94, -0.32, 0.74, 0.34, 0, 0.46);
        ctx.closePath();
        ctx.fill();

        // Stem
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(0, 0.42);
        ctx.quadraticCurveTo(-0.04, 0.68, -0.14, 0.88);
        ctx.stroke();

        // Fine radiating veins
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.04;
        for (const ang of [-0.75, -0.4, 0.4, 0.75]) {
          ctx.beginPath();
          ctx.moveTo(0, 0.34);
          ctx.lineTo(Math.sin(ang) * 0.62, 0.34 - Math.cos(ang) * 0.78);
          ctx.stroke();
        }
      },
    },
    {
      id: 'ki-river-eddy',
      name: 'River Eddy',
      pigment: '#1D375E',
      draw(ctx, p) {
        // Three interlocking tomoe-inspired swirling water streams
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        withRadialSymmetry(ctx, 3, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.18);
          ctx.bezierCurveTo(0.45, -0.28, 0.84, -0.08, 0.72, 0.44);
          ctx.bezierCurveTo(0.64, 0.72, 0.32, 0.84, 0.1, 0.78);
          ctx.stroke();

          ctx.fillStyle = p.inkSecondary;
          dot(ctx, 0, -0.44, 0.12);
        });
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, 0, 0.88);
      },
    },
  ],
};
