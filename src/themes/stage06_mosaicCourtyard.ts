import type { StageTheme } from '../types/game';
import {
  dot,
  regularPolygonPath,
  ring,
  starPolygonPath,
  withRadialSymmetry,
} from './motifHelpers';

export const stage06MosaicCourtyard: StageTheme = {
  id: 6,
  slug: 'mosaic-courtyard',
  name: 'Mosaic Courtyard',
  subtitle: 'Honed limestone & zellige tesserae',
  cols: 4,
  rows: 6,
  pairCount: 12,
  grainDesk: 'limestone',
  grainTray: 'limestone',
  grainBack: 'limestone',
  grainFace: 'limestone',
  palette: {
    deskBg: '#EBE8E2',
    deskVignette: 'rgba(84, 92, 88, 0.14)',
    trayOuter: '#D4CEC2',
    trayBevelLight: 'rgba(255, 254, 250, 0.46)',
    trayBevelDark: 'rgba(92, 86, 76, 0.28)',
    trayInner: '#E2DDD3',
    socketFill: '#D4CFC4',
    socketStroke: 'rgba(86, 94, 88, 0.26)',
    tileEdge: '#C7B89E',
    tileEdgeShade: '#96876D',
    tileBack: '#335953',
    tileBackRelief: 'rgba(220, 238, 234, 0.17)',
    tileBackBorder: '#213D39',
    tileFace: '#F8F7F4',
    tileFaceBorder: '#D0CEC7',
    inkPrimary: '#245B56',
    inkSecondary: '#B85432',
    inkAccent: '#2B4C7E',
    inkMuted: '#C49428',
    matchGold: '#C6901C',
    coordInk: 'rgba(72, 74, 68, 0.56)',
    hudBg: '#EBE8E2',
    hudSurface: '#E0DCD4',
    hudCard: '#F8F7F4',
    hudBorder: '#CCC7BC',
    hudInk: '#1F2625',
    hudMuted: '#5C6563',
    hudAccent: '#245B56',
    themeColor: '#EBE8E2',
  },
  acoustics: {
    clickFreq: 2150,
    clickQ: 2.5,
    bodyFreq: 240,
    bodyDecay: 0.064,
    tuckFreq: 168,
    brightness: 1.0,
    chordRoot: 392.0,
    material: 'stone',
  },
  drawBackRelief(ctx, p) {
    // 8-point zellige star deboss
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.065;
    regularPolygonPath(ctx, 4, 0.74, 0);
    ctx.stroke();
    regularPolygonPath(ctx, 4, 0.74, Math.PI / 4);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'mc-eight-point-khatam',
      name: 'Eight-Point Khatam',
      pigment: '#245B56',
      draw(ctx, p) {
        // Two overlapping rotated squares forming classic zellige star
        ctx.fillStyle = p.inkPrimary;
        regularPolygonPath(ctx, 4, 0.86, 0);
        ctx.fill();
        ctx.fillStyle = p.inkAccent;
        regularPolygonPath(ctx, 4, 0.86, Math.PI / 4);
        ctx.fill();

        regularPolygonPath(ctx, 8, 0.44, Math.PI / 8);
        ctx.fillStyle = p.tileFace;
        ctx.fill();
        regularPolygonPath(ctx, 8, 0.24, Math.PI / 8);
        ctx.fillStyle = p.inkMuted;
        ctx.fill();
      },
    },
    {
      id: 'mc-knotted-guilloche',
      name: 'Knotted Guilloche',
      pigment: '#B85432',
      draw(ctx, p) {
        // Roman braided figure-eight twist with central eye dots
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.13;
        ctx.beginPath();
        ctx.ellipse(-0.34, 0, 0.46, 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.ellipse(0.34, 0, 0.46, 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = p.inkMuted;
        dot(ctx, -0.36, 0, 0.14);
        dot(ctx, 0.36, 0, 0.14);
      },
    },
    {
      id: 'mc-scalloped-shell',
      name: 'Scalloped Shell',
      pigment: '#B85432',
      draw(ctx, p) {
        // Fluted Roman scallop niche shell
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, 0.72);
        ctx.arc(0, 0.12, 0.76, Math.PI * 1.12, -Math.PI * 0.12, false);
        ctx.closePath();
        ctx.fill();

        // Hinge ears
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(-0.34, 0.56, 0.68, 0.2);

        // Radiating flutes
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        for (let i = -3; i <= 3; i++) {
          const a = -Math.PI / 2 + i * 0.3;
          ctx.beginPath();
          ctx.moveTo(0, 0.56);
          ctx.lineTo(Math.cos(a) * 0.72, 0.12 + Math.sin(a) * 0.72);
          ctx.stroke();
        }
      },
    },
    {
      id: 'mc-checkered-shield',
      name: 'Checkered Shield',
      pigment: '#2B4C7E',
      draw(ctx, p) {
        // Heraldic curved shield divided into 3x3 alternating tesserae
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-0.68, -0.78);
        ctx.lineTo(0.68, -0.78);
        ctx.lineTo(0.68, 0.06);
        ctx.quadraticCurveTo(0.68, 0.64, 0, 0.88);
        ctx.quadraticCurveTo(-0.68, 0.64, -0.68, 0.06);
        ctx.closePath();
        ctx.clip();

        const step = 0.46;
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 3; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? p.inkAccent : p.inkMuted;
            ctx.fillRect(-0.69 + c * step, -0.79 + r * step, step + 0.01, step + 0.01);
          }
        }
        ctx.restore();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(-0.68, -0.78);
        ctx.lineTo(0.68, -0.78);
        ctx.lineTo(0.68, 0.06);
        ctx.quadraticCurveTo(0.68, 0.64, 0, 0.88);
        ctx.quadraticCurveTo(-0.68, 0.64, -0.68, 0.06);
        ctx.closePath();
        ctx.stroke();
      },
    },
    {
      id: 'mc-labyrinth-corner',
      name: 'Labyrinth Corner',
      pigment: '#245B56',
      draw(ctx, p) {
        // Square spiral Roman mosaic key
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.moveTo(-0.78, 0.78);
        ctx.lineTo(-0.78, -0.78);
        ctx.lineTo(0.78, -0.78);
        ctx.lineTo(0.78, 0.78);
        ctx.lineTo(-0.36, 0.78);
        ctx.lineTo(-0.36, -0.36);
        ctx.lineTo(0.36, -0.36);
        ctx.lineTo(0.36, 0.36);
        ctx.lineTo(0, 0.36);
        ctx.lineTo(0, 0);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.12);
      },
    },
    {
      id: 'mc-braided-wreath',
      name: 'Braided Wreath',
      pigment: '#245B56',
      draw(ctx, p) {
        // Circular laurel tessera ring with alternating chevron leaves
        withRadialSymmetry(ctx, 12, (i) => {
          ctx.fillStyle = i % 2 === 0 ? p.inkPrimary : p.inkMuted;
          ctx.beginPath();
          ctx.moveTo(-0.16, -0.58);
          ctx.lineTo(0, -0.86);
          ctx.lineTo(0.16, -0.58);
          ctx.lineTo(0, -0.44);
          ctx.closePath();
          ctx.fill();
        });
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.06;
        ring(ctx, 0, 0, 0.34);
      },
    },
    {
      id: 'mc-fluted-chalice',
      name: 'Fluted Chalice',
      pigment: '#C49428',
      draw(ctx, p) {
        // Classical Roman mosaic krater cup with wide bowl and foot
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.72, -0.68);
        ctx.lineTo(0.72, -0.68);
        ctx.bezierCurveTo(0.68, 0.1, 0.28, 0.24, 0.12, 0.32);
        ctx.lineTo(0.12, 0.64);
        ctx.lineTo(0.46, 0.8);
        ctx.lineTo(-0.46, 0.8);
        ctx.lineTo(-0.12, 0.64);
        ctx.lineTo(-0.12, 0.32);
        ctx.bezierCurveTo(-0.28, 0.24, -0.68, 0.1, -0.72, -0.68);
        ctx.closePath();
        ctx.fill();

        // Rim stripe & flutes
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(-0.74, -0.68);
        ctx.lineTo(0.74, -0.68);
        ctx.stroke();

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.05;
        for (const x of [-0.34, 0, 0.34]) {
          ctx.beginPath();
          ctx.moveTo(x, -0.52);
          ctx.lineTo(x * 0.55, 0.08);
          ctx.stroke();
        }
      },
    },
    {
      id: 'mc-quatrefoil-tile',
      name: 'Quatrefoil Tile',
      pigment: '#2B4C7E',
      draw(ctx, p) {
        // Four overlapping lobes with central square tessera
        ctx.fillStyle = p.inkAccent;
        withRadialSymmetry(ctx, 4, () => {
          dot(ctx, 0, -0.44, 0.42);
        });
        ctx.fillStyle = p.tileFace;
        regularPolygonPath(ctx, 4, 0.42, 0);
        ctx.fill();
        ctx.fillStyle = p.inkSecondary;
        regularPolygonPath(ctx, 4, 0.22, Math.PI / 4);
        ctx.fill();
      },
    },
    {
      id: 'mc-pierced-lantern',
      name: 'Pierced Lantern Arch',
      pigment: '#B85432',
      draw(ctx, p) {
        // Horseshoe Moorish archway with suspended finial drop
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.78, 0.82);
        ctx.lineTo(-0.78, -0.82);
        ctx.lineTo(0.78, -0.82);
        ctx.lineTo(0.78, 0.82);
        ctx.lineTo(0.42, 0.82);
        ctx.lineTo(0.42, 0.24);
        ctx.arc(0, -0.06, 0.5, 0.58, Math.PI - 0.58, true);
        ctx.lineTo(-0.42, 0.82);
        ctx.closePath();
        ctx.fill();

        // Hanging brass lantern inside arch
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(0, -0.54);
        ctx.lineTo(0, -0.14);
        ctx.stroke();
        ctx.fillStyle = p.inkMuted;
        regularPolygonPath(ctx, 4, 0.2, -Math.PI / 2, 0, 0.06);
        ctx.fill();
      },
    },
    {
      id: 'mc-interlocking-rings',
      name: 'Interlocking Rings',
      pigment: '#245B56',
      draw(ctx, p) {
        // Three Venn-arranged mosaic bands in three pigments
        const specs: Array<[number, number, string]> = [
          [0, -0.34, p.inkPrimary],
          [-0.32, 0.24, p.inkSecondary],
          [0.32, 0.24, p.inkAccent],
        ];
        ctx.lineWidth = 0.11;
        for (const [cx, cy, col] of specs) {
          ctx.strokeStyle = col;
          ring(ctx, cx, cy, 0.46);
        }
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0.04, 0.11);
      },
    },
    {
      id: 'mc-tessera-pinwheel',
      name: 'Tessera Pinwheel',
      pigment: '#C49428',
      draw(ctx, p) {
        // Four-blade offset Roman pinwheel around square hub
        withRadialSymmetry(ctx, 4, (i) => {
          ctx.fillStyle = i % 2 === 0 ? p.inkPrimary : p.inkSecondary;
          ctx.beginPath();
          ctx.moveTo(0.18, -0.18);
          ctx.lineTo(0.84, -0.18);
          ctx.lineTo(0.84, -0.62);
          ctx.lineTo(0.18, -0.84);
          ctx.closePath();
          ctx.fill();
        });
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(-0.2, -0.2, 0.4, 0.4);
      },
    },
    {
      id: 'mc-stepped-cross',
      name: 'Stepped Cross',
      pigment: '#2B4C7E',
      draw(ctx, p) {
        // Greek mosaic cross with chamfered corner tiles and inner star
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.28, -0.86, 0.56, 1.72);
        ctx.fillRect(-0.86, -0.28, 1.72, 0.56);

        ctx.fillStyle = p.tileFace;
        starPolygonPath(ctx, 4, 0.5, 0.18, -Math.PI / 2);
        ctx.fill();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, -0.62, -0.62, 0.12);
        dot(ctx, 0.62, -0.62, 0.12);
        dot(ctx, -0.62, 0.62, 0.12);
        dot(ctx, 0.62, 0.62, 0.12);
      },
    },
  ],
};
