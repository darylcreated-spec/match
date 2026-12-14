import type { StageTheme } from '../types/game';
import { dot, ring } from './motifHelpers';

export const stage08AlabasterInk: StageTheme = {
  id: 8,
  slug: 'alabaster-ink',
  name: 'Alabaster Ink',
  subtitle: 'Charcoal slate & sumi seal prints',
  cols: 5,
  rows: 6,
  pairCount: 15,
  grainDesk: 'slate',
  grainTray: 'slate',
  grainBack: 'slate',
  grainFace: 'washi',
  palette: {
    deskBg: '#E6E4DE',
    deskVignette: 'rgba(30, 32, 36, 0.16)',
    trayOuter: '#36383B',
    trayBevelLight: 'rgba(255, 255, 255, 0.16)',
    trayBevelDark: 'rgba(10, 11, 13, 0.5)',
    trayInner: '#25272A',
    socketFill: '#1D1F22',
    socketStroke: 'rgba(220, 218, 212, 0.18)',
    tileEdge: '#8E8B84',
    tileEdgeShade: '#5C5A55',
    tileBack: '#1B1D20',
    tileBackRelief: 'rgba(232, 228, 220, 0.15)',
    tileBackBorder: '#0E1012',
    tileFace: '#F7F5F0',
    tileFaceBorder: '#D2CFC6',
    inkPrimary: '#1A1C1F',
    inkSecondary: '#C23B2B',
    inkAccent: '#4E5258',
    inkMuted: '#787A7E',
    matchGold: '#C68A1E',
    coordInk: 'rgba(226, 224, 218, 0.58)',
    hudBg: '#E6E4DE',
    hudSurface: '#DCD9D2',
    hudCard: '#F7F5F0',
    hudBorder: '#C7C4BC',
    hudInk: '#17191C',
    hudMuted: '#5B5E63',
    hudAccent: '#C23B2B',
    themeColor: '#E6E4DE',
  },
  acoustics: {
    clickFreq: 2300,
    clickQ: 2.8,
    bodyFreq: 250,
    bodyDecay: 0.058,
    tuckFreq: 170,
    brightness: 1.0,
    chordRoot: 329.63,
    material: 'stone',
  },
  drawBackRelief(ctx, p) {
    // Minimal sumi double-square chop border
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    ctx.strokeRect(-0.62, -0.62, 1.24, 1.24);
    ctx.strokeRect(-0.34, -0.34, 0.68, 0.68);
  },
  motifs: [
    {
      id: 'ai-go-stones',
      name: 'Go Stone Cluster',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Three black and two white Go stones on a faint goban intersection
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.045;
        ctx.beginPath();
        ctx.moveTo(-0.78, -0.26);
        ctx.lineTo(0.78, -0.26);
        ctx.moveTo(-0.78, 0.26);
        ctx.lineTo(0.78, 0.26);
        ctx.moveTo(-0.26, -0.78);
        ctx.lineTo(-0.26, 0.78);
        ctx.moveTo(0.26, -0.78);
        ctx.lineTo(0.26, 0.78);
        ctx.stroke();

        // Black stones
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.26, -0.26, 0.22);
        dot(ctx, 0.26, 0.26, 0.22);
        dot(ctx, -0.26, 0.26, 0.22);

        // White stones outlined in sumi
        ctx.fillStyle = p.tileFace;
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        dot(ctx, 0.26, -0.26, 0.21);
        ring(ctx, 0.26, -0.26, 0.21);

        // Tiny vermilion seal dot
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.66, 0.66, 0.075);
      },
    },
    {
      id: 'ai-arching-bridge',
      name: 'Arching Bridge',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // High drum bridge silhouette with railing posts over still water
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.1;
        ctx.beginPath();
        ctx.arc(0, 0.78, 0.96, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();

        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.arc(0, 0.52, 0.96, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();

        // Railing posts
        for (const a of [-0.52, -0.26, 0, 0.26, 0.52]) {
          const x = Math.sin(a) * 0.96;
          const y1 = 0.78 - Math.cos(a) * 0.96;
          const y2 = 0.52 - Math.cos(a) * 0.96;
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.stroke();
        }

        // Reflection ripples
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(-0.76, 0.54);
        ctx.lineTo(0.76, 0.54);
        ctx.moveTo(-0.46, 0.74);
        ctx.lineTo(0.46, 0.74);
        ctx.stroke();
      },
    },
    {
      id: 'ai-slanted-rain',
      name: 'Slanted Rain Lines',
      pigment: '#4E5258',
      draw(ctx, p) {
        // Parallel diagonal woodblock rain strokes with vermilion umbrella tip
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        const lines: Array<[number, number, number]> = [
          [-0.58, -0.76, 0.96],
          [-0.22, -0.82, 1.38],
          [0.14, -0.68, 1.24],
          [0.48, -0.8, 1.04],
          [0.72, -0.34, 0.88],
        ];
        for (const [x, y, len] of lines) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - len * 0.34, y + len);
          ctx.stroke();
        }
        // Vermilion raindrop seal
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.42, 0.64, 0.11);
      },
    },
    {
      id: 'ai-cairn-stones',
      name: 'Stacked Cairn Stones',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Four balanced river pebbles stacked from broad base to small crown
        const stones: Array<[number, number, number, number, string]> = [
          [0, 0.6, 0.74, 0.22, p.inkPrimary],
          [-0.04, 0.2, 0.54, 0.2, p.inkAccent],
          [0.05, -0.18, 0.38, 0.17, p.inkPrimary],
          [0, -0.52, 0.22, 0.14, p.inkSecondary],
        ];
        for (const [cx, cy, rx, ry, col] of stones) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    },
    {
      id: 'ai-folding-fan',
      name: 'Open Folding Fan',
      pigment: '#C23B2B',
      draw(ctx, p) {
        // Sensu fan spread across 130 deg with sumi ribs and vermilion sun dot
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0, 0.68);
        ctx.arc(0, 0.68, 1.28, -Math.PI * 0.84, -Math.PI * 0.16, false);
        ctx.closePath();
        ctx.fill();

        // Inner cream cut-out showing ribs
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.moveTo(0, 0.68);
        ctx.arc(0, 0.68, 0.52, -Math.PI * 0.85, -Math.PI * 0.15, false);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        for (let i = -3; i <= 3; i++) {
          const a = -Math.PI / 2 + i * 0.34;
          ctx.beginPath();
          ctx.moveTo(0, 0.68);
          ctx.lineTo(Math.cos(a) * 0.58, 0.68 + Math.sin(a) * 0.58);
          ctx.stroke();
        }

        // Vermilion sun on the fan leaf
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.22, 0.18);
      },
    },
    {
      id: 'ai-enso-ring',
      name: 'Ensō Brush Ring',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Expressive tapered single-stroke ink circle with deliberate gap
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.18;
        ctx.beginPath();
        ctx.arc(0, 0, 0.68, -0.32, Math.PI * 1.62, false);
        ctx.stroke();

        // Tapered dry-brush tail
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.arc(0, 0, 0.68, Math.PI * 1.56, Math.PI * 1.76, false);
        ctx.stroke();

        // Vermilion square hanko chop in lower right
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(0.46, 0.46, 0.24, 0.24);
      },
    },
    {
      id: 'ai-curved-koi',
      name: 'Curved Koi Silhouette',
      pigment: '#C23B2B',
      draw(ctx, p) {
        // S-curved swimming carp with forked tail and dorsal fin
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0.18, -0.82);
        ctx.bezierCurveTo(0.68, -0.44, 0.52, 0.18, -0.06, 0.44);
        ctx.lineTo(-0.46, 0.84);
        ctx.lineTo(-0.26, 0.46);
        ctx.lineTo(-0.72, 0.54);
        ctx.lineTo(-0.32, 0.18);
        ctx.bezierCurveTo(0.14, -0.1, 0.18, -0.48, -0.06, -0.74);
        ctx.quadraticCurveTo(0.06, -0.86, 0.18, -0.82);
        ctx.closePath();
        ctx.fill();

        // Vermilion head spot & side pectoral fins
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.2, -0.52, 0.12);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0.36, -0.22);
        ctx.quadraticCurveTo(0.68, -0.16, 0.64, 0.06);
        ctx.stroke();
      },
    },
    {
      id: 'ai-carved-chop',
      name: 'Carved Chop Stamp',
      pigment: '#C23B2B',
      draw(ctx, p) {
        // Traditional vermilion seal stamp with crisp geometric labyrinth lines
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.72, -0.72, 1.44, 1.44);

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.11;
        ctx.strokeRect(-0.5, -0.5, 1.0, 1.0);
        ctx.beginPath();
        ctx.moveTo(0, -0.5);
        ctx.lineTo(0, 0.5);
        ctx.moveTo(-0.5, 0);
        ctx.lineTo(0.24, 0);
        ctx.moveTo(0.24, -0.24);
        ctx.lineTo(0.24, 0.26);
        ctx.stroke();
      },
    },
    {
      id: 'ai-pagoda-roof',
      name: 'Pagoda Roof',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Three stacked swept eaves crowned by a slender spire
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0, -0.52);
        ctx.stroke();

        const tiers: Array<[number, number]> = [
          [-0.44, 0.42],
          [0.02, 0.64],
          [0.48, 0.86],
        ];
        ctx.fillStyle = p.inkPrimary;
        for (const [y, halfW] of tiers) {
          ctx.beginPath();
          ctx.moveTo(-halfW, y);
          ctx.quadraticCurveTo(0, y - 0.18, halfW, y);
          ctx.lineTo(halfW * 0.72, y + 0.18);
          ctx.lineTo(-halfW * 0.72, y + 0.18);
          ctx.closePath();
          ctx.fill();
        }
        // Central core column
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.14, -0.32, 0.28, 1.08);
      },
    },
    {
      id: 'ai-mountain-peak',
      name: 'Single Mountain Peak',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Iconic volcanic cone silhouette with snow-cap negative space and red sun
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.48, -0.5, 0.22);

        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.9, 0.74);
        ctx.quadraticCurveTo(-0.34, 0.34, -0.16, -0.44);
        ctx.lineTo(0.16, -0.44);
        ctx.quadraticCurveTo(0.34, 0.34, 0.9, 0.74);
        ctx.closePath();
        ctx.fill();

        // Snow ridge cutout
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.moveTo(-0.14, -0.44);
        ctx.lineTo(0.14, -0.44);
        ctx.lineTo(0.28, 0.02);
        ctx.lineTo(0.1, -0.08);
        ctx.lineTo(0, 0.06);
        ctx.lineTo(-0.12, -0.08);
        ctx.lineTo(-0.28, 0.02);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      id: 'ai-water-drop',
      name: 'Concentric Water Drop',
      pigment: '#4E5258',
      draw(ctx, p) {
        // Suspended teardrop above three elliptical ripple rings
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.bezierCurveTo(0.28, -0.44, 0.28, -0.14, 0, -0.14);
        ctx.bezierCurveTo(-0.28, -0.14, -0.28, -0.44, 0, -0.84);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        for (const [rx, ry] of [
          [0.34, 0.13],
          [0.62, 0.24],
          [0.86, 0.34],
        ]) {
          ctx.beginPath();
          ctx.ellipse(0, 0.44, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      },
    },
    {
      id: 'ai-pine-spray',
      name: 'Pine Needle Spray',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Two radiating clusters of crisp black pine needles on a bent twig
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.76, 0.72);
        ctx.lineTo(-0.2, 0.28);
        ctx.lineTo(0.32, 0.44);
        ctx.stroke();

        const clusters: Array<[number, number, number]> = [
          [-0.2, 0.28, -0.9],
          [0.32, 0.44, -0.35],
        ];
        ctx.lineWidth = 0.055;
        for (const [cx, cy, baseA] of clusters) {
          for (let i = -3; i <= 3; i++) {
            const a = baseA + i * 0.26;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * 0.72, cy + Math.sin(a) * 0.72);
            ctx.stroke();
          }
          ctx.fillStyle = p.inkSecondary;
          dot(ctx, cx, cy, 0.08);
        }
      },
    },
    {
      id: 'ai-bamboo-fence',
      name: 'Bamboo Fence Lattice',
      pigment: '#4E5258',
      draw(ctx, p) {
        // Yotsume-gaki tied garden fence with vermilion twine knots
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.09;
        for (const x of [-0.52, 0, 0.52]) {
          ctx.beginPath();
          ctx.moveTo(x, -0.82);
          ctx.lineTo(x, 0.82);
          ctx.stroke();
        }
        for (const y of [-0.46, 0.06, 0.58]) {
          ctx.beginPath();
          ctx.moveTo(-0.82, y);
          ctx.lineTo(0.82, y);
          ctx.stroke();
        }
        // Vermilion lashings at intersections
        ctx.fillStyle = p.inkSecondary;
        for (const x of [-0.52, 0, 0.52]) {
          for (const y of [-0.46, 0.06, 0.58]) {
            dot(ctx, x, y, 0.075);
          }
        }
      },
    },
    {
      id: 'ai-wooden-kokeshi',
      name: 'Wooden Kokeshi Silhouette',
      pigment: '#C23B2B',
      draw(ctx, p) {
        // Turned folk doll silhouette: round head, tapered torso, vermilion obi
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, -0.46, 0.34);

        ctx.beginPath();
        ctx.moveTo(-0.28, -0.08);
        ctx.lineTo(0.28, -0.08);
        ctx.lineTo(0.36, 0.82);
        ctx.lineTo(-0.36, 0.82);
        ctx.closePath();
        ctx.fill();

        // Face oval & vermilion kimono bands
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, -0.42, 0.22);
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.08, -0.44, 0.035);
        dot(ctx, 0.08, -0.44, 0.035);

        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.31, 0.22, 0.62, 0.22);
      },
    },
    {
      id: 'ai-smoke-curl',
      name: 'Rising Smoke Curl',
      pigment: '#1A1C1F',
      draw(ctx, p) {
        // Incense bowl base with sinuous twin calligraphy smoke ribbons
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.56, 0.54);
        ctx.lineTo(0.56, 0.54);
        ctx.quadraticCurveTo(0.46, 0.84, 0, 0.84);
        ctx.quadraticCurveTo(-0.46, 0.84, -0.56, 0.54);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.44, 0.08);

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.moveTo(0, 0.36);
        ctx.bezierCurveTo(-0.54, 0.08, 0.56, -0.18, 0.02, -0.54);
        ctx.bezierCurveTo(-0.36, -0.74, -0.1, -0.88, 0.28, -0.84);
        ctx.stroke();
      },
    },
  ],
};
