import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  regularPolygonPath,
  ring,
  withRadialSymmetry,
} from './motifHelpers';

export const stage09StainedCloister: StageTheme = {
  id: 9,
  slug: 'stained-cloister',
  name: 'Stained Cloister',
  subtitle: 'Weathered oak & leaded vellum panes',
  cols: 6,
  rows: 6,
  pairCount: 18,
  grainDesk: 'vellum',
  grainTray: 'walnut',
  grainBack: 'slate',
  grainFace: 'vellum',
  palette: {
    deskBg: '#E7E2D6',
    deskVignette: 'rgba(42, 36, 30, 0.18)',
    trayOuter: '#42362D',
    trayBevelLight: 'rgba(210, 196, 174, 0.24)',
    trayBevelDark: 'rgba(14, 11, 8, 0.5)',
    trayInner: '#2D2621',
    socketFill: '#231E1A',
    socketStroke: 'rgba(198, 184, 158, 0.22)',
    tileEdge: '#6E737A',
    tileEdgeShade: '#464A50',
    tileBack: '#2D343E',
    tileBackRelief: 'rgba(218, 224, 232, 0.16)',
    tileBackBorder: '#1A2028',
    tileFace: '#FAF4E6',
    tileFaceBorder: '#B9AE99',
    inkPrimary: '#242930',
    inkSecondary: '#8F2631',
    inkAccent: '#224775',
    inkMuted: '#28614A',
    matchGold: '#C68C1E',
    coordInk: 'rgba(220, 206, 182, 0.64)',
    hudBg: '#E7E2D6',
    hudSurface: '#DCD5C6',
    hudCard: '#FAF4E6',
    hudBorder: '#C5BBA8',
    hudInk: '#1D2026',
    hudMuted: '#5C5A54',
    hudAccent: '#8F2631',
    themeColor: '#E7E2D6',
  },
  acoustics: {
    clickFreq: 2650,
    clickQ: 3.4,
    bodyFreq: 290,
    bodyDecay: 0.08,
    tuckFreq: 182,
    brightness: 1.05,
    chordRoot: 293.66,
    material: 'glass',
  },
  drawBackRelief(ctx, p) {
    // Gothic diamond quarry leading
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    regularPolygonPath(ctx, 4, 0.78, -Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -0.78);
    ctx.lineTo(0, 0.78);
    ctx.moveTo(-0.78, 0);
    ctx.lineTo(0.78, 0);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'sc-rose-window',
      name: 'Rose Window',
      pigment: '#8F2631',
      draw(ctx, p) {
        const amber = '#C28A22';
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.86);
        withRadialSymmetry(ctx, 8, (i) => {
          petalPath(ctx, 0.56, 0.17, -0.22);
          ctx.fillStyle = i % 2 === 0 ? p.inkSecondary : amber;
          ctx.fill();
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.05;
          ctx.stroke();
        });
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.24);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.86);
        ring(ctx, 0, 0, 0.24);
      },
    },
    {
      id: 'sc-trefoil-lancet',
      name: 'Trefoil Lancet',
      pigment: '#224775',
      draw(ctx, p) {
        // Pointed Gothic window with emerald base and sapphire trefoil head
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.46, 0.82);
        ctx.lineTo(-0.46, -0.14);
        ctx.quadraticCurveTo(-0.46, -0.66, 0, -0.88);
        ctx.quadraticCurveTo(0.46, -0.66, 0.46, -0.14);
        ctx.lineTo(0.46, 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.stroke();

        // Trefoil upper tracery in warm amber glass with crisp lead outline
        ctx.fillStyle = '#C28A22';
        dot(ctx, 0, -0.44, 0.2);
        dot(ctx, -0.19, -0.18, 0.17);
        dot(ctx, 0.19, -0.18, 0.17);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, -0.44, 0.2);
        ring(ctx, -0.19, -0.18, 0.17);
        ring(ctx, 0.19, -0.18, 0.17);
        ctx.beginPath();
        ctx.moveTo(0, 0.02);
        ctx.lineTo(0, 0.82);
        ctx.stroke();
      },
    },
    {
      id: 'sc-fleur-de-lis',
      name: 'Fleur-de-Lis',
      pigment: '#C28A22',
      draw(ctx, p) {
        const amber = '#C28A22';
        ctx.fillStyle = amber;
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;

        // Center spear petal
        petalPath(ctx, 1.32, 0.28, 0.44);
        ctx.fill();
        ctx.stroke();

        // Side curling petals
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, 0.22);
          ctx.bezierCurveTo(s * 0.28, -0.26, s * 0.88, -0.26, s * 0.72, 0.24);
          ctx.bezierCurveTo(s * 0.62, 0.48, s * 0.34, 0.38, s * 0.24, 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Horizontal binding bar & foot
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.5, 0.22, 1.0, 0.18);
        ctx.strokeRect(-0.5, 0.22, 1.0, 0.18);
        ctx.fillStyle = amber;
        ctx.beginPath();
        ctx.moveTo(-0.26, 0.4);
        ctx.lineTo(0.26, 0.4);
        ctx.lineTo(0, 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      },
    },
    {
      id: 'sc-heraldic-saltire',
      name: 'Heraldic Saltire',
      pigment: '#8F2631',
      draw(ctx, p) {
        // Bold leaded X cross in ruby and cobalt quarters
        ctx.save();
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.76, -0.76, 1.52, 1.52);

        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.36;
        ctx.beginPath();
        ctx.moveTo(-0.76, -0.76);
        ctx.lineTo(0.76, 0.76);
        ctx.moveTo(0.76, -0.76);
        ctx.lineTo(-0.76, 0.76);
        ctx.stroke();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.strokeRect(-0.76, -0.76, 1.52, 1.52);
        ctx.fillStyle = '#C28A22';
        dot(ctx, 0, 0, 0.22);
        ring(ctx, 0, 0, 0.22);
        ctx.restore();
      },
    },
    {
      id: 'sc-winged-key',
      name: 'Winged Iron Key',
      pigment: '#242930',
      draw(ctx, p) {
        // Ornate medieval cloister key with quatrefoil bow and notched bit
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.095;
        ctx.fillStyle = '#C28A22';
        ring(ctx, 0, -0.52, 0.28);

        ctx.beginPath();
        ctx.moveTo(0, -0.24);
        ctx.lineTo(0, 0.84);
        ctx.moveTo(0, 0.44);
        ctx.lineTo(0.38, 0.44);
        ctx.moveTo(0, 0.68);
        ctx.lineTo(0.32, 0.68);
        ctx.stroke();

        // Twin side wings at collar
        ctx.fillStyle = p.inkSecondary;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, -0.1);
          ctx.lineTo(s * 0.68, -0.26);
          ctx.lineTo(s * 0.54, 0.08);
          ctx.lineTo(0, 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 0.055;
          ctx.stroke();
        }
      },
    },
    {
      id: 'sc-pointed-ogive',
      name: 'Pointed Ogive',
      pigment: '#28614A',
      draw(ctx, p) {
        // Nested pointed vesica arch filled with alternating stained panes
        const drawOgive = (scale: number, fill: string) => {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(0, -0.88 * scale);
          ctx.quadraticCurveTo(0.86 * scale, 0, 0, 0.88 * scale);
          ctx.quadraticCurveTo(-0.86 * scale, 0, 0, -0.88 * scale);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.065;
          ctx.stroke();
        };
        drawOgive(1.0, p.inkMuted);
        drawOgive(0.64, '#C28A22');
        drawOgive(0.32, p.inkSecondary);
      },
    },
    {
      id: 'sc-radiant-roundel',
      name: 'Radiant Sun Roundel',
      pigment: '#C28A22',
      draw(ctx, p) {
        // Leaded amber sun disc with alternating straight and curved beams
        const amber = '#C28A22';
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        withRadialSymmetry(ctx, 12, (i) => {
          ctx.strokeStyle = i % 2 === 0 ? amber : p.inkSecondary;
          ctx.beginPath();
          ctx.moveTo(0, -0.42);
          ctx.lineTo(0, i % 2 === 0 ? -0.88 : -0.74);
          ctx.stroke();
        });
        ctx.fillStyle = amber;
        dot(ctx, 0, 0, 0.42);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.42);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.16);
      },
    },
    {
      id: 'sc-candelabra-branch',
      name: 'Candelabra Branch',
      pigment: '#C28A22',
      draw(ctx, p) {
        // Three-branched iron sconce with amber candle flames
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(0, -0.34);
        ctx.lineTo(0, 0.82);
        ctx.moveTo(-0.36, 0.82);
        ctx.lineTo(0.36, 0.82);
        ctx.moveTo(-0.62, -0.18);
        ctx.quadraticCurveTo(-0.62, 0.34, 0, 0.34);
        ctx.quadraticCurveTo(0.62, 0.34, 0.62, -0.18);
        ctx.stroke();

        // Three candles & flames
        for (const [cx, cy] of [
          [-0.62, -0.18],
          [0, -0.34],
          [0.62, -0.18],
        ]) {
          ctx.fillStyle = p.inkSecondary;
          ctx.fillRect(cx - 0.12, cy - 0.04, 0.24, 0.1);
          ctx.fillStyle = '#C28A22';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 0.46);
          ctx.bezierCurveTo(cx + 0.16, cy - 0.24, cx + 0.14, cy - 0.06, cx, cy - 0.06);
          ctx.bezierCurveTo(cx - 0.14, cy - 0.06, cx - 0.16, cy - 0.24, cx, cy - 0.46);
          ctx.closePath();
          ctx.fill();
        }
      },
    },
    {
      id: 'sc-diamond-quarry',
      name: 'Diamond Quarry Pane',
      pigment: '#224775',
      draw(ctx, p) {
        // Traditional leaded diamond casement panes with jewel center
        const panes: Array<[number, number, string]> = [
          [0, -0.45, p.inkAccent],
          [-0.45, 0, p.inkMuted],
          [0.45, 0, p.inkMuted],
          [0, 0.45, p.inkAccent],
          [0, 0, p.inkSecondary],
        ];
        for (const [cx, cy, col] of panes) {
          regularPolygonPath(ctx, 4, 0.42, -Math.PI / 2, cx, cy);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.065;
          ctx.stroke();
        }
      },
    },
    {
      id: 'sc-crowned-arch',
      name: 'Crowned Arch',
      pigment: '#8F2631',
      draw(ctx, p) {
        // Three-point abbey crown seated over a leaded arch
        ctx.fillStyle = '#C28A22';
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.68, 0.12);
        ctx.lineTo(-0.78, -0.58);
        ctx.lineTo(-0.32, -0.22);
        ctx.lineTo(0, -0.76);
        ctx.lineTo(0.32, -0.22);
        ctx.lineTo(0.78, -0.58);
        ctx.lineTo(0.68, 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ruby band below crown
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.68, 0.12, 1.36, 0.26);
        ctx.strokeRect(-0.68, 0.12, 1.36, 0.26);

        // Lower leaded arch
        ctx.beginPath();
        ctx.arc(0, 0.82, 0.46, Math.PI, 0, false);
        ctx.fillStyle = p.inkAccent;
        ctx.fill();
        ctx.stroke();
      },
    },
    {
      id: 'sc-crossed-croziers',
      name: 'Crossed Croziers',
      pigment: '#28614A',
      draw(ctx, p) {
        // Twin abbey staffs with curled volute heads crossed in X
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.095;
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.scale(s, 1);
          ctx.strokeStyle = s === 1 ? p.inkMuted : p.inkSecondary;
          ctx.beginPath();
          ctx.moveTo(-0.56, 0.82);
          ctx.lineTo(0.36, -0.44);
          ctx.arc(0.5, -0.56, 0.22, Math.PI * 0.8, -Math.PI * 0.3, false);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#C28A22';
        dot(ctx, 0, 0.06, 0.15);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, 0.06, 0.15);
      },
    },
    {
      id: 'sc-descending-dove',
      name: 'Descending Dove Silhouette',
      pigment: '#224775',
      draw(ctx, p) {
        // Stained-glass circular halo framing a downward-sweeping white dove
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.84);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.84);

        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.moveTo(0, 0.62);
        ctx.bezierCurveTo(-0.22, 0.22, -0.74, 0.08, -0.72, -0.26);
        ctx.quadraticCurveTo(-0.34, -0.24, -0.14, 0.04);
        ctx.lineTo(-0.18, -0.58);
        ctx.lineTo(0, -0.44);
        ctx.lineTo(0.18, -0.58);
        ctx.lineTo(0.14, 0.04);
        ctx.quadraticCurveTo(0.34, -0.24, 0.72, -0.26);
        ctx.bezierCurveTo(0.74, 0.08, 0.22, 0.22, 0, 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      },
    },
    {
      id: 'sc-portcullis-grate',
      name: 'Portcullis Grate',
      pigment: '#242930',
      draw(ctx, p) {
        // Heavy iron abbey gate grid with spiked bottom teeth and top chains
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.09;
        for (const x of [-0.56, -0.18, 0.18, 0.56]) {
          ctx.beginPath();
          ctx.moveTo(x, -0.68);
          ctx.lineTo(x, 0.78);
          ctx.stroke();
        }
        for (const y of [-0.52, -0.1, 0.32]) {
          ctx.beginPath();
          ctx.moveTo(-0.68, y);
          ctx.lineTo(0.68, y);
          ctx.stroke();
        }
        // Ruby center square & brass corner rings
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.18, -0.1, 0.36, 0.42);
        ctx.strokeStyle = '#C28A22';
        ctx.lineWidth = 0.065;
        ring(ctx, -0.56, -0.74, 0.11);
        ring(ctx, 0.56, -0.74, 0.11);
      },
    },
    {
      id: 'sc-knotwork-vesica',
      name: 'Knotwork Vesica',
      pigment: '#28614A',
      draw(ctx, p) {
        // Interlaced triquetra knot in emerald and antique lead
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.14;
        withRadialSymmetry(ctx, 3, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.82);
          ctx.bezierCurveTo(0.62, -0.22, 0.48, 0.52, 0, 0.48);
          ctx.bezierCurveTo(-0.48, 0.52, -0.62, -0.22, 0, -0.82);
          ctx.stroke();
        });
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, 0, 0.48);
      },
    },
    {
      id: 'sc-hanging-censer',
      name: 'Hanging Censer',
      pigment: '#C28A22',
      draw(ctx, p) {
        // Suspended thurible vessel on three chains
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.lineTo(-0.44, 0.12);
        ctx.moveTo(0, -0.84);
        ctx.lineTo(0, 0.04);
        ctx.moveTo(0, -0.84);
        ctx.lineTo(0.44, 0.12);
        ctx.stroke();

        // Pierced conical lid & bowl
        ctx.fillStyle = '#C28A22';
        ctx.beginPath();
        ctx.moveTo(-0.5, 0.12);
        ctx.lineTo(0, -0.24);
        ctx.lineTo(0.5, 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.5, 0.12);
        ctx.lineTo(0.5, 0.12);
        ctx.quadraticCurveTo(0.42, 0.68, 0, 0.72);
        ctx.quadraticCurveTo(-0.42, 0.68, -0.5, 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0.82, 0.09);
      },
    },
    {
      id: 'sc-triskelion-arc',
      name: 'Triskelion Arc',
      pigment: '#8F2631',
      draw(ctx, p) {
        // Three bold curving stained-glass spiral arms around an amber central boss
        const cols = [p.inkSecondary, p.inkAccent, p.inkMuted];
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ring(ctx, 0, 0, 0.86);

        withRadialSymmetry(ctx, 3, (i) => {
          ctx.strokeStyle = cols[i];
          ctx.lineWidth = 0.15;
          ctx.beginPath();
          ctx.moveTo(0, -0.18);
          ctx.bezierCurveTo(0.46, -0.22, 0.68, -0.58, 0.34, -0.76);
          ctx.bezierCurveTo(0.08, -0.88, -0.16, -0.68, -0.06, -0.5);
          ctx.stroke();

          ctx.fillStyle = cols[i];
          dot(ctx, 0.16, -0.62, 0.11);
        });

        ctx.fillStyle = '#C28A22';
        dot(ctx, 0, 0, 0.2);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ring(ctx, 0, 0, 0.2);
      },
    },
    {
      id: 'sc-twin-spires',
      name: 'Twin Cathedral Spires',
      pigment: '#224775',
      draw(ctx, p) {
        // Two steep Gothic bell towers flanking a central rose portal
        ctx.fillStyle = p.inkAccent;
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;

        for (const x of [-0.48, 0.48]) {
          ctx.beginPath();
          ctx.moveTo(x - 0.24, 0.82);
          ctx.lineTo(x - 0.22, -0.18);
          ctx.lineTo(x, -0.88);
          ctx.lineTo(x + 0.22, -0.18);
          ctx.lineTo(x + 0.24, 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Central nave & rose oculus
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.26, 0.04, 0.52, 0.78);
        ctx.strokeRect(-0.26, 0.04, 0.52, 0.78);
        ctx.fillStyle = '#C28A22';
        dot(ctx, 0, 0.34, 0.16);
      },
    },
    {
      id: 'sc-clasp-codex',
      name: 'Clasp-Bound Codex',
      pigment: '#8F2631',
      draw(ctx, p) {
        // Illuminated leather manuscript with brass corner bosses and twin clasps
        ctx.fillStyle = p.inkSecondary;
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.fillRect(-0.62, -0.78, 1.18, 1.56);
        ctx.strokeRect(-0.62, -0.78, 1.18, 1.56);

        // Spine ridge
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.62, -0.78, 0.2, 1.56);

        // Brass center medallion & corner studs
        ctx.fillStyle = '#C28A22';
        regularPolygonPath(ctx, 4, 0.32, -Math.PI / 2, 0.06, 0);
        ctx.fill();
        ctx.stroke();

        // Twin fore-edge brass clasps
        ctx.fillRect(0.46, -0.44, 0.26, 0.18);
        ctx.strokeRect(0.46, -0.44, 0.26, 0.18);
        ctx.fillRect(0.46, 0.26, 0.26, 0.18);
        ctx.strokeRect(0.46, 0.26, 0.26, 0.18);
      },
    },
  ],
};
