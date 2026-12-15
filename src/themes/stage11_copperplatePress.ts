import type { StageTheme } from '../types/game';
import {
  dot,
  drawHatchLines,
  regularPolygonPath,
  ring,
  withRadialSymmetry,
} from './motifHelpers';

export const stage11CopperplatePress: StageTheme = {
  id: 11,
  slug: 'copperplate-press',
  name: 'Copperplate Press',
  subtitle: 'Wax-sealed corners · copperplate etchings',
  cols: 4,
  rows: 5,
  pairCount: 10,
  mechanic: 'wax-seal',
  grainDesk: 'vellum',
  grainTray: 'walnut',
  grainBack: 'slate',
  grainFace: 'washi',
  palette: {
    deskBg: '#ECE5DA',
    deskVignette: 'rgba(66, 48, 36, 0.16)',
    trayOuter: '#4C3629',
    trayBevelLight: 'rgba(218, 152, 114, 0.3)',
    trayBevelDark: 'rgba(20, 12, 8, 0.44)',
    trayInner: '#34251D',
    socketFill: '#291D16',
    socketStroke: 'rgba(198, 134, 96, 0.24)',
    tileEdge: '#B86E4B',
    tileEdgeShade: '#7E452B',
    tileBack: '#3C544D',
    tileBackRelief: 'rgba(232, 206, 182, 0.2)',
    tileBackBorder: '#243530',
    tileFace: '#FAF5EB',
    tileFaceBorder: '#D2C2AE',
    inkPrimary: '#2A221E',
    inkSecondary: '#A85634',
    inkAccent: '#2F6359',
    inkMuted: '#6E6359',
    matchGold: '#C48A22',
    coordInk: 'rgba(226, 186, 152, 0.64)',
    hudBg: '#ECE5DA',
    hudSurface: '#E2D8CA',
    hudCard: '#FAF5EB',
    hudBorder: '#CEBFA9',
    hudInk: '#251E1A',
    hudMuted: '#645A52',
    hudAccent: '#A85634',
    themeColor: '#ECE5DA',
  },
  acoustics: {
    clickFreq: 2380,
    clickQ: 2.9,
    bodyFreq: 235,
    bodyDecay: 0.072,
    tuckFreq: 162,
    brightness: 1.0,
    chordRoot: 329.63,
    material: 'brass',
  },
  drawBackRelief(ctx, p) {
    // Copperplate registration frame with corner ticks
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    ctx.strokeRect(-0.68, -0.68, 1.36, 1.36);
    ctx.beginPath();
    ctx.moveTo(-0.24, 0);
    ctx.lineTo(0.24, 0);
    ctx.moveTo(0, -0.24);
    ctx.lineTo(0, 0.24);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'cp-engraver-burin',
      name: 'Engraver Burin',
      pigment: '#A85634',
      draw(ctx, p) {
        // Diagonal copperplate graver tool with turned mushroom handle
        ctx.save();
        ctx.rotate(-0.68);
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.arc(-0.52, 0, 0.3, Math.PI * 0.45, Math.PI * 1.55, false);
        ctx.lineTo(-0.22, -0.14);
        ctx.lineTo(-0.22, 0.14);
        ctx.closePath();
        ctx.fill();

        // Brass ferrule
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.22, -0.13, 0.16, 0.26);

        // Tapered steel blade
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.06, -0.09);
        ctx.lineTo(0.76, -0.03);
        ctx.lineTo(0.9, 0.07);
        ctx.lineTo(-0.06, 0.09);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
    },
    {
      id: 'cp-rolling-press',
      name: 'Rolling Press',
      pigment: '#2A221E',
      draw(ctx, p) {
        // Intaglio star-wheel printing press silhouette
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        withRadialSymmetry(ctx, 6, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.18);
          ctx.lineTo(0, -0.86);
          ctx.stroke();
        });
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.34);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.14);

        // Press bed bar below
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.78, 0.56, 1.56, 0.2);
      },
    },
    {
      id: 'cp-ink-brayer',
      name: 'Ink Brayer',
      pigment: '#2F6359',
      draw(ctx, p) {
        // Printmaker ink roller with arched metal fork and wooden handle
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.74, -0.76, 1.48, 0.42);
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(-0.6, -0.62);
        ctx.lineTo(0.6, -0.62);
        ctx.stroke();

        // Metal bracket fork
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.8, -0.55);
        ctx.lineTo(-0.8, -0.16);
        ctx.lineTo(0.8, -0.16);
        ctx.lineTo(0.8, -0.55);
        ctx.moveTo(0, -0.16);
        ctx.lineTo(0, 0.18);
        ctx.stroke();

        // Turned handle
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.roundRect(-0.14, 0.14, 0.28, 0.72, 0.12);
        ctx.fill();
      },
    },
    {
      id: 'cp-copper-plate',
      name: 'Beveled Copper Plate',
      pigment: '#A85634',
      draw(ctx, p) {
        // Framed intaglio plate with diagonal crosshatch engraving
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.76, -0.62, 1.52, 1.24);
        ctx.save();
        ctx.fillStyle = p.tileFace;
        ctx.fillRect(-0.56, -0.44, 1.12, 0.88);
        ctx.beginPath();
        ctx.rect(-0.56, -0.44, 1.12, 0.88);
        ctx.clip();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.045;
        drawHatchLines(ctx, 0.18, Math.PI / 4, 0.9);
        drawHatchLines(ctx, 0.18, -Math.PI / 4, 0.9);
        ctx.restore();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.strokeRect(-0.56, -0.44, 1.12, 0.88);
      },
    },
    {
      id: 'cp-quill-nib',
      name: 'Split Steel Nib',
      pigment: '#2A221E',
      draw(ctx, p) {
        // Broad calligraphic dip-pen nib with breather hole and ink drop
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0.46, 0.02);
        ctx.lineTo(0.28, 0.76);
        ctx.lineTo(-0.28, 0.76);
        ctx.lineTo(-0.46, 0.02);
        ctx.closePath();
        ctx.fill();

        // Central slit & breather hole
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(0, -0.86);
        ctx.lineTo(0, 0.06);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.1, 0.14);
      },
    },
    {
      id: 'cp-caliper-dividers',
      name: 'Brass Dividers',
      pigment: '#2F6359',
      draw(ctx, p) {
        // Precision engraving compass legs with curved lock arc
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.095;
        ctx.beginPath();
        ctx.moveTo(0, -0.64);
        ctx.lineTo(-0.56, 0.82);
        ctx.moveTo(0, -0.64);
        ctx.lineTo(0.56, 0.82);
        ctx.stroke();

        // Winged lock arc
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.arc(0, -0.64, 0.88, Math.PI * 0.34, Math.PI * 0.66);
        ctx.stroke();

        // Hinge head
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.64, 0.2);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, -0.64, 0.07);
      },
    },
    {
      id: 'cp-letterpress-chase',
      name: 'Type Case Grid',
      pigment: '#2A221E',
      draw(ctx, p) {
        // Asymmetric California job-case printer tray layout
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.strokeRect(-0.78, -0.68, 1.56, 1.36);

        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.68, -0.58, 0.56, 0.52);
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(0.0, -0.58, 0.68, 0.52);
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.68, 0.06, 0.94, 0.52);
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(0.36, 0.06, 0.32, 0.52);
      },
    },
    {
      id: 'cp-wax-stamp',
      name: 'Signet Seal',
      pigment: '#A85634',
      draw(ctx, p) {
        // Turned wax-seal stamp standing upright with flared die base
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.arc(0, -0.52, 0.28, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-0.16, -0.28);
        ctx.lineTo(0.16, -0.28);
        ctx.quadraticCurveTo(0.18, 0.2, 0.58, 0.52);
        ctx.lineTo(0.58, 0.78);
        ctx.lineTo(-0.58, 0.78);
        ctx.lineTo(-0.58, 0.52);
        ctx.quadraticCurveTo(-0.18, 0.2, -0.16, -0.28);
        ctx.closePath();
        ctx.fillStyle = p.inkPrimary;
        ctx.fill();

        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.62, 0.6, 1.24, 0.18);
      },
    },
    {
      id: 'cp-etching-flask',
      name: 'Mordant Flask',
      pigment: '#2F6359',
      draw(ctx, p) {
        // Stoppered glass acid-bath carafe with meniscus line
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.18, -0.68);
        ctx.lineTo(0.18, -0.68);
        ctx.lineTo(0.16, -0.24);
        ctx.bezierCurveTo(0.68, -0.04, 0.72, 0.76, 0.26, 0.82);
        ctx.lineTo(-0.26, 0.82);
        ctx.bezierCurveTo(-0.72, 0.76, -0.68, -0.04, -0.16, -0.24);
        ctx.closePath();
        ctx.fill();

        // Cork stopper
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.14, -0.88, 0.28, 0.2);

        // Liquid level & bubbles
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.46, 0.26);
        ctx.lineTo(0.46, 0.26);
        ctx.stroke();
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.14, 0.5, 0.08);
        dot(ctx, 0.18, 0.44, 0.06);
      },
    },
    {
      id: 'cp-folio-watermark',
      name: 'Folio Watermark',
      pigment: '#2A221E',
      draw(ctx, p) {
        // Papermaker's laid-line octagon with central fleur-cross
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        regularPolygonPath(ctx, 8, 0.84, Math.PI / 8);
        ctx.stroke();
        ring(ctx, 0, 0, 0.52);

        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.moveTo(-0.52, 0);
        ctx.lineTo(0.52, 0);
        ctx.moveTo(0, -0.52);
        ctx.lineTo(0, 0.52);
        ctx.stroke();

        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.16);
      },
    },
  ],
};
