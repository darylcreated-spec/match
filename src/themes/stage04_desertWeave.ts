import type { StageTheme } from '../types/game';
import { dot, regularPolygonPath, withRadialSymmetry } from './motifHelpers';

export const stage04DesertWeave: StageTheme = {
  id: 4,
  slug: 'desert-weave',
  name: 'Desert Weave',
  subtitle: 'Sun-baked travertine & kilim linen',
  cols: 4,
  rows: 5,
  pairCount: 10,
  grainDesk: 'limestone',
  grainTray: 'limestone',
  grainBack: 'linen',
  grainFace: 'linen',
  palette: {
    deskBg: '#EFE7DA',
    deskVignette: 'rgba(138, 104, 68, 0.16)',
    trayOuter: '#D2BC9E',
    trayBevelLight: 'rgba(255, 248, 236, 0.42)',
    trayBevelDark: 'rgba(104, 76, 48, 0.3)',
    trayInner: '#E2D2BC',
    socketFill: '#D4C2A8',
    socketStroke: 'rgba(110, 78, 48, 0.28)',
    tileEdge: '#C48344',
    tileEdgeShade: '#8D5824',
    tileBack: '#6E3B2B',
    tileBackRelief: 'rgba(246, 224, 198, 0.18)',
    tileBackBorder: '#4E271B',
    tileFace: '#F9F3E6',
    tileFaceBorder: '#D5C4A9',
    inkPrimary: '#9E3728',
    inkSecondary: '#D08B27',
    inkAccent: '#4E6B58',
    inkMuted: '#3B342E',
    matchGold: '#C98A1A',
    coordInk: 'rgba(92, 66, 40, 0.58)',
    hudBg: '#EFE7DA',
    hudSurface: '#E5D9C7',
    hudCard: '#F9F3E6',
    hudBorder: '#D3C2AA',
    hudInk: '#2B241E',
    hudMuted: '#6A5E52',
    hudAccent: '#9E3728',
    themeColor: '#EFE7DA',
  },
  acoustics: {
    clickFreq: 1620,
    clickQ: 2.0,
    bodyFreq: 195,
    bodyDecay: 0.062,
    tuckFreq: 145,
    brightness: 0.9,
    chordRoot: 311.13,
    material: 'ceramic',
  },
  drawBackRelief(ctx, p) {
    // Kilim stepped diamond back deboss
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.075;
    regularPolygonPath(ctx, 4, 0.72, -Math.PI / 2);
    ctx.stroke();
    regularPolygonPath(ctx, 4, 0.36, -Math.PI / 2);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'dw-stepped-lozenge',
      name: 'Stepped Lozenge',
      pigment: '#9E3728',
      draw(ctx, p) {
        // Stepped ziggurat kilim lozenge in madder & saffron
        ctx.fillStyle = p.inkPrimary;
        const pts: Array<[number, number]> = [
          [0, -0.88],
          [0.24, -0.64],
          [0.48, -0.64],
          [0.48, -0.4],
          [0.72, -0.4],
          [0.72, -0.16],
          [0.88, 0],
          [0.72, 0.16],
          [0.72, 0.4],
          [0.48, 0.4],
          [0.48, 0.64],
          [0.24, 0.64],
          [0, 0.88],
          [-0.24, 0.64],
          [-0.48, 0.64],
          [-0.48, 0.4],
          [-0.72, 0.4],
          [-0.72, 0.16],
          [-0.88, 0],
          [-0.72, -0.16],
          [-0.72, -0.4],
          [-0.48, -0.4],
          [-0.48, -0.64],
          [-0.24, -0.64],
        ];
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.fill();

        regularPolygonPath(ctx, 4, 0.44, -Math.PI / 2);
        ctx.fillStyle = p.tileFace;
        ctx.fill();

        regularPolygonPath(ctx, 4, 0.24, -Math.PI / 2);
        ctx.fillStyle = p.inkSecondary;
        ctx.fill();
      },
    },
    {
      id: 'dw-stacked-chevrons',
      name: 'Stacked Chevrons',
      pigment: '#D08B27',
      draw(ctx, p) {
        // Three bold nested kilim chevrons with contrasting ink bars
        const colors = [p.inkPrimary, p.inkSecondary, p.inkAccent];
        ctx.lineWidth = 0.14;
        colors.forEach((col, i) => {
          const y = -0.42 + i * 0.42;
          ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.moveTo(-0.78, y + 0.34);
          ctx.lineTo(0, y - 0.3);
          ctx.lineTo(0.78, y + 0.34);
          ctx.stroke();
        });
      },
    },
    {
      id: 'dw-woven-hourglass',
      name: 'Woven Hourglass',
      pigment: '#3B342E',
      draw(ctx, p) {
        // Twin opposing triangles framed by side warp bars
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.72, -0.82);
        ctx.lineTo(0.72, -0.82);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.72, 0.82);
        ctx.lineTo(0.72, 0.82);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        // Inner saffron triangles
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.34, -0.64);
        ctx.lineTo(0.34, -0.64);
        ctx.lineTo(0, -0.26);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-0.34, 0.64);
        ctx.lineTo(0.34, 0.64);
        ctx.lineTo(0, 0.26);
        ctx.closePath();
        ctx.fill();

        // Side guard dots
        ctx.fillStyle = p.inkAccent;
        dot(ctx, -0.72, 0, 0.1);
        dot(ctx, 0.72, 0, 0.1);
      },
    },
    {
      id: 'dw-loom-comb',
      name: 'Loom Comb',
      pigment: '#4E6B58',
      draw(ctx, p) {
        // Wooden weaver's beater comb with 5 crisp teeth and arched grip
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.74, -0.14);
        ctx.quadraticCurveTo(0, -0.94, 0.74, -0.14);
        ctx.lineTo(0.74, 0.08);
        ctx.lineTo(-0.74, 0.08);
        ctx.closePath();
        ctx.fill();

        // Grip eyelet
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, -0.34, 0.15);

        // Five comb teeth
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.3;
          ctx.beginPath();
          ctx.moveTo(x, 0.06);
          ctx.lineTo(x, 0.84);
          ctx.stroke();
        }
      },
    },
    {
      id: 'dw-water-channel',
      name: 'Water Channel',
      pigment: '#4E6B58',
      draw(ctx, p) {
        // Angular desert irrigation meander (fret)
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.12;
        ctx.beginPath();
        ctx.moveTo(-0.84, 0.56);
        ctx.lineTo(-0.44, 0.56);
        ctx.lineTo(-0.44, -0.56);
        ctx.lineTo(0.06, -0.56);
        ctx.lineTo(0.06, 0.56);
        ctx.lineTo(0.46, 0.56);
        ctx.lineTo(0.46, -0.56);
        ctx.lineTo(0.84, -0.56);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, -0.2, 0, 0.1);
        dot(ctx, 0.26, 0, 0.1);
      },
    },
    {
      id: 'dw-ram-horn-scroll',
      name: 'Ram-Horn Scroll',
      pigment: '#9E3728',
      draw(ctx, p) {
        // Symmetrical Anatolian koçboynuzu twin curled horns
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, 0.72);
          ctx.lineTo(0, -0.32);
          ctx.bezierCurveTo(0, -0.82, s * 0.86, -0.82, s * 0.82, -0.22);
          ctx.bezierCurveTo(s * 0.8, 0.16, s * 0.34, 0.16, s * 0.36, -0.14);
          ctx.stroke();
        }
        ctx.fillStyle = p.inkSecondary;
        regularPolygonPath(ctx, 4, 0.22, -Math.PI / 2, 0, 0.58);
        ctx.fill();
      },
    },
    {
      id: 'dw-eight-arm-medallion',
      name: 'Eight-Arm Medallion',
      pigment: '#D08B27',
      draw(ctx, p) {
        // Radiating hooked kilim star medallion
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.085;
        withRadialSymmetry(ctx, 8, (i) => {
          ctx.strokeStyle = i % 2 === 0 ? p.inkPrimary : p.inkSecondary;
          ctx.beginPath();
          ctx.moveTo(0, -0.28);
          ctx.lineTo(0, -0.82);
          ctx.moveTo(-0.16, -0.66);
          ctx.lineTo(0, -0.82);
          ctx.lineTo(0.16, -0.66);
          ctx.stroke();
        });
        regularPolygonPath(ctx, 8, 0.32, Math.PI / 8);
        ctx.fillStyle = p.inkAccent;
        ctx.fill();
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.12);
      },
    },
    {
      id: 'dw-diamond-lattice',
      name: 'Diamond Lattice',
      pigment: '#3B342E',
      draw(ctx, p) {
        // 2x2 woven diamond grid with alternating filled centers
        const coords: Array<[number, number, string]> = [
          [0, -0.44, p.inkPrimary],
          [-0.44, 0, p.inkSecondary],
          [0.44, 0, p.inkSecondary],
          [0, 0.44, p.inkPrimary],
        ];
        for (const [cx, cy, col] of coords) {
          regularPolygonPath(ctx, 4, 0.4, -Math.PI / 2, cx, cy);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = p.inkMuted;
          ctx.lineWidth = 0.055;
          ctx.stroke();
          ctx.fillStyle = p.tileFace;
          dot(ctx, cx, cy, 0.09);
        }
      },
    },
    {
      id: 'dw-tassel-sash',
      name: 'Tassel Sash',
      pigment: '#9E3728',
      draw(ctx, p) {
        // Horizontal woven band with three hanging braided tassels
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.84, -0.62, 1.68, 0.34);
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.84, -0.45);
        ctx.lineTo(0.84, -0.45);
        ctx.stroke();

        for (const x of [-0.52, 0, 0.52]) {
          ctx.strokeStyle = p.inkMuted;
          ctx.lineWidth = 0.065;
          ctx.beginPath();
          ctx.moveTo(x, -0.28);
          ctx.lineTo(x, 0.08);
          ctx.stroke();

          ctx.fillStyle = x === 0 ? p.inkAccent : p.inkSecondary;
          ctx.beginPath();
          ctx.moveTo(x, 0.04);
          ctx.lineTo(x + 0.18, 0.78);
          ctx.lineTo(x - 0.18, 0.78);
          ctx.closePath();
          ctx.fill();
        }
      },
    },
    {
      id: 'dw-terraced-mesa',
      name: 'Terraced Mesa',
      pigment: '#D08B27',
      draw(ctx, p) {
        // Stepped desert plateau under a high ochre sun disc
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.42, -0.52, 0.24);

        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.86, 0.72);
        ctx.lineTo(-0.86, 0.36);
        ctx.lineTo(-0.52, 0.36);
        ctx.lineTo(-0.52, -0.04);
        ctx.lineTo(-0.18, -0.04);
        ctx.lineTo(-0.18, -0.34);
        ctx.lineTo(0.32, -0.34);
        ctx.lineTo(0.32, 0.12);
        ctx.lineTo(0.64, 0.12);
        ctx.lineTo(0.64, 0.42);
        ctx.lineTo(0.86, 0.42);
        ctx.lineTo(0.86, 0.72);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(-0.62, 0.54);
        ctx.lineTo(0.62, 0.54);
        ctx.stroke();
      },
    },
  ],
};
