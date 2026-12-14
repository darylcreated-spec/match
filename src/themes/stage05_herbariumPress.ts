import type { StageTheme } from '../types/game';
import { dot, petalPath, ring } from './motifHelpers';

export const stage05HerbariumPress: StageTheme = {
  id: 5,
  slug: 'herbarium-press',
  name: 'Herbarium Press',
  subtitle: 'Linen folio & botanical linocuts',
  cols: 4,
  rows: 5,
  pairCount: 10,
  grainDesk: 'linen',
  grainTray: 'linen',
  grainBack: 'linen',
  grainFace: 'washi',
  palette: {
    deskBg: '#ECE9E0',
    deskVignette: 'rgba(64, 76, 62, 0.14)',
    trayOuter: '#C6BFA9',
    trayBevelLight: 'rgba(255, 253, 245, 0.44)',
    trayBevelDark: 'rgba(72, 74, 58, 0.28)',
    trayInner: '#DAD3C0',
    socketFill: '#CCC5B1',
    socketStroke: 'rgba(62, 74, 56, 0.26)',
    tileEdge: '#DDD2BC',
    tileEdgeShade: '#A99B82',
    tileBack: '#2F4639',
    tileBackRelief: 'rgba(228, 236, 222, 0.16)',
    tileBackBorder: '#1F3127',
    tileFace: '#FAF7EE',
    tileFaceBorder: '#D2CAB6',
    inkPrimary: '#2D553D',
    inkSecondary: '#B8533B',
    inkAccent: '#6D3D58',
    inkMuted: '#B8892E',
    matchGold: '#C48A1E',
    coordInk: 'rgba(54, 68, 52, 0.56)',
    hudBg: '#ECE9E0',
    hudSurface: '#E2DDD0',
    hudCard: '#FAF7EE',
    hudBorder: '#CDC6B4',
    hudInk: '#1F2A22',
    hudMuted: '#5A665C',
    hudAccent: '#2D553D',
    themeColor: '#ECE9E0',
  },
  acoustics: {
    clickFreq: 1320,
    clickQ: 1.7,
    bodyFreq: 170,
    bodyDecay: 0.056,
    tuckFreq: 130,
    brightness: 0.82,
    chordRoot: 329.63,
    material: 'wood',
  },
  drawBackRelief(ctx, p) {
    // Pressed leaf twin-vein folio mark
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.065;
    petalPath(ctx, 1.15, 0.45, 0.56);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0.56);
    ctx.lineTo(0, -0.56);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'hp-split-monstera',
      name: 'Split Monstera Leaf',
      pigment: '#2D553D',
      draw(ctx, p) {
        // Broad heart leaf with carved fenestration slits
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.bezierCurveTo(0.84, -0.58, 0.9, 0.42, 0, 0.72);
        ctx.bezierCurveTo(-0.9, 0.42, -0.84, -0.58, 0, -0.84);
        ctx.closePath();
        ctx.fill();

        // Carved linocut slits
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.1;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.8, -0.22);
          ctx.lineTo(s * 0.28, -0.1);
          ctx.moveTo(s * 0.74, 0.18);
          ctx.lineTo(s * 0.24, 0.22);
          ctx.stroke();
        }
        // Central midrib & petiole
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(0, -0.66);
        ctx.lineTo(0, 0.64);
        ctx.stroke();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0.66);
        ctx.lineTo(0, 0.9);
        ctx.stroke();
      },
    },
    {
      id: 'hp-fern-frond',
      name: 'Fern Frond',
      pigment: '#2D553D',
      draw(ctx, p) {
        // Arched rachis with diminishing paired pinnae
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.08, 0.86);
        ctx.quadraticCurveTo(-0.06, -0.1, 0.12, -0.84);
        ctx.stroke();

        ctx.fillStyle = p.inkPrimary;
        for (let i = 0; i < 6; i++) {
          const t = i / 5;
          const y = 0.58 - t * 1.18;
          const x = -0.05 + t * 0.12;
          const len = 0.56 * (1 - t * 0.58);
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(side * (1.15 - t * 0.2));
            petalPath(ctx, len, 0.1, 0);
            ctx.fill();
            ctx.restore();
          }
        }
      },
    },
    {
      id: 'hp-poppy-pod',
      name: 'Poppy Seed Pod',
      pigment: '#6D3D58',
      draw(ctx, p) {
        // Bulbous fluted capsule with scalloped crown cap
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0.42);
        ctx.lineTo(0, 0.88);
        ctx.stroke();

        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.ellipse(0, 0.06, 0.5, 0.56, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crown disc
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.ellipse(0, -0.56, 0.48, 0.16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Fluted linocut ribs
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.05;
        for (const ox of [-0.22, 0, 0.22]) {
          ctx.beginPath();
          ctx.moveTo(ox * 0.7, -0.4);
          ctx.quadraticCurveTo(ox * 1.4, 0.06, ox * 0.6, 0.52);
          ctx.stroke();
        }
      },
    },
    {
      id: 'hp-oak-acorn',
      name: 'Oak Acorn',
      pigment: '#B8892E',
      draw(ctx, p) {
        // Crosshatched cupule cap over smooth pointed nut
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.46, -0.1);
        ctx.bezierCurveTo(-0.5, 0.52, -0.22, 0.76, 0, 0.86);
        ctx.bezierCurveTo(0.22, 0.76, 0.5, 0.52, 0.46, -0.1);
        ctx.closePath();
        ctx.fill();

        // Textured cap
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.62, -0.1);
        ctx.bezierCurveTo(-0.62, -0.64, 0.62, -0.64, 0.62, -0.1);
        ctx.closePath();
        ctx.fill();

        // Cap stem
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(0, -0.52);
        ctx.quadraticCurveTo(0.06, -0.74, 0.22, -0.84);
        ctx.stroke();

        // Cap diamond score lines
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.04;
        for (let x = -0.35; x <= 0.36; x += 0.23) {
          ctx.beginPath();
          ctx.moveTo(x - 0.12, -0.14);
          ctx.lineTo(x + 0.12, -0.42);
          ctx.moveTo(x + 0.12, -0.14);
          ctx.lineTo(x - 0.12, -0.42);
          ctx.stroke();
        }
      },
    },
    {
      id: 'hp-halved-fig',
      name: 'Halved Fig',
      pigment: '#6D3D58',
      draw(ctx, p) {
        // Teardrop fig silhouette split open to reveal seed rosette
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.bezierCurveTo(0.18, -0.56, 0.68, -0.22, 0.64, 0.34);
        ctx.bezierCurveTo(0.6, 0.74, 0.28, 0.86, 0, 0.86);
        ctx.bezierCurveTo(-0.28, 0.86, -0.6, 0.74, -0.64, 0.34);
        ctx.bezierCurveTo(-0.68, -0.22, -0.18, -0.56, 0, -0.84);
        ctx.closePath();
        ctx.fill();

        // Inner cream pith & crimson flesh
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.ellipse(0, 0.26, 0.44, 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.ellipse(0, 0.28, 0.34, 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tiny ochre seeds
        ctx.fillStyle = p.tileFace;
        for (const [sx, sy] of [
          [-0.14, 0.16],
          [0.14, 0.16],
          [0, 0.32],
          [-0.12, 0.44],
          [0.12, 0.44],
        ]) {
          dot(ctx, sx, sy, 0.045);
        }
      },
    },
    {
      id: 'hp-eucalyptus-sprig',
      name: 'Eucalyptus Sprig',
      pigment: '#2D553D',
      draw(ctx, p) {
        // Slender stem with alternating round silver-dollar leaves
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(0, 0.88);
        ctx.quadraticCurveTo(-0.08, 0, 0.06, -0.84);
        ctx.stroke();

        const discs: Array<[number, number, number]> = [
          [-0.36, 0.42, 0.24],
          [0.34, 0.24, 0.24],
          [-0.34, -0.06, 0.22],
          [0.32, -0.28, 0.21],
          [-0.24, -0.54, 0.18],
          [0.1, -0.76, 0.15],
        ];
        for (const [dx, dy, r] of discs) {
          ctx.fillStyle = p.inkPrimary;
          dot(ctx, dx, dy, r);
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.035;
          ring(ctx, dx, dy, r * 0.56);
        }
      },
    },
    {
      id: 'hp-trefoil-clover',
      name: 'Trefoil Clover',
      pigment: '#2D553D',
      draw(ctx, p) {
        // Three notched heart leaflets meeting on a curved stalk
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0.12);
        ctx.quadraticCurveTo(0.06, 0.56, -0.18, 0.86);
        ctx.stroke();

        const angles = [0, -2.05, 2.05];
        for (const a of angles) {
          ctx.save();
          ctx.translate(0, 0.04);
          ctx.rotate(a);
          ctx.fillStyle = p.inkPrimary;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-0.46, -0.18, -0.44, -0.74, -0.1, -0.72);
          ctx.lineTo(0, -0.56);
          ctx.lineTo(0.1, -0.72);
          ctx.bezierCurveTo(0.44, -0.74, 0.46, -0.18, 0, 0);
          ctx.closePath();
          ctx.fill();

          // Pale chevron marking
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.045;
          ctx.beginPath();
          ctx.moveTo(-0.18, -0.34);
          ctx.lineTo(0, -0.44);
          ctx.lineTo(0.18, -0.34);
          ctx.stroke();
          ctx.restore();
        }
      },
    },
    {
      id: 'hp-pine-cone',
      name: 'Pine Cone',
      pigment: '#B8533B',
      draw(ctx, p) {
        // Layered overlapping woodcut cone scales
        const rows: Array<{ y: number; cols: number; w: number }> = [
          { y: -0.64, cols: 1, w: 0.24 },
          { y: -0.38, cols: 2, w: 0.34 },
          { y: -0.1, cols: 3, w: 0.36 },
          { y: 0.18, cols: 3, w: 0.36 },
          { y: 0.46, cols: 2, w: 0.34 },
          { y: 0.7, cols: 1, w: 0.26 },
        ];
        for (const row of rows) {
          for (let c = 0; c < row.cols; c++) {
            const x = (c - (row.cols - 1) / 2) * row.w * 0.92;
            ctx.fillStyle = p.inkSecondary;
            ctx.strokeStyle = p.tileFace;
            ctx.lineWidth = 0.055;
            ctx.beginPath();
            ctx.moveTo(x, row.y - 0.18);
            ctx.lineTo(x + row.w * 0.56, row.y + 0.06);
            ctx.lineTo(x, row.y + 0.22);
            ctx.lineTo(x - row.w * 0.56, row.y + 0.06);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      },
    },
    {
      id: 'hp-cupped-lotus',
      name: 'Cupped Lotus',
      pigment: '#B8533B',
      draw(ctx, p) {
        // Symmetrical five-petal open lotus chalice above water bar
        const petals: Array<[number, number, number, string]> = [
          [-0.95, 0.72, 0.2, p.inkMuted],
          [0.95, 0.72, 0.2, p.inkMuted],
          [-0.46, 0.88, 0.24, p.inkSecondary],
          [0.46, 0.88, 0.24, p.inkSecondary],
          [0, 1.0, 0.26, p.inkAccent],
        ];
        for (const [ang, len, wid, col] of petals) {
          ctx.save();
          ctx.translate(0, 0.42);
          ctx.rotate(ang);
          petalPath(ctx, len, wid, 0);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.045;
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(-0.74, 0.62);
        ctx.lineTo(0.74, 0.62);
        ctx.stroke();
      },
    },
    {
      id: 'hp-maple-samara',
      name: 'Maple Samara',
      pigment: '#B8892E',
      draw(ctx, p) {
        // Twin winged helicopter seed keys
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.scale(s, 1);
          ctx.fillStyle = p.inkMuted;
          ctx.beginPath();
          ctx.moveTo(0, -0.32);
          ctx.bezierCurveTo(0.32, -0.26, 0.88, 0.14, 0.82, 0.62);
          ctx.bezierCurveTo(0.76, 0.84, 0.42, 0.78, 0.22, 0.36);
          ctx.quadraticCurveTo(0.08, 0.06, 0, -0.02);
          ctx.closePath();
          ctx.fill();

          // Seed nutlet at base
          ctx.fillStyle = p.inkSecondary;
          ctx.beginPath();
          ctx.ellipse(0.14, -0.14, 0.16, 0.12, 0.4, 0, Math.PI * 2);
          ctx.fill();

          // Wing leading edge vein
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.04;
          ctx.beginPath();
          ctx.moveTo(0.18, -0.04);
          ctx.quadraticCurveTo(0.54, 0.2, 0.7, 0.56);
          ctx.stroke();
          ctx.restore();
        }

        // Stem
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0, -0.32);
        ctx.lineTo(0, -0.82);
        ctx.stroke();
      },
    },
  ],
};
