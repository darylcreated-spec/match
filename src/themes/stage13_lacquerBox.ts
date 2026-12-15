import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  regularPolygonPath,
  ring,
  withRadialSymmetry,
} from './motifHelpers';

export const stage13LacquerBox: StageTheme = {
  id: 13,
  slug: 'lacquer-box',
  name: 'Lacquer Box',
  subtitle: 'Wax-sealed corners · urushi & gold leaf',
  cols: 5,
  rows: 6,
  pairCount: 15,
  mechanic: 'wax-seal',
  grainDesk: 'linen',
  grainTray: 'porcelain',
  grainBack: 'porcelain',
  grainFace: 'washi',
  palette: {
    deskBg: '#EAE4DA',
    deskVignette: 'rgba(34, 18, 16, 0.18)',
    trayOuter: '#221B1A',
    trayBevelLight: 'rgba(214, 168, 76, 0.3)',
    trayBevelDark: 'rgba(8, 5, 5, 0.56)',
    trayInner: '#171211',
    socketFill: '#110D0C',
    socketStroke: 'rgba(212, 164, 68, 0.24)',
    tileEdge: '#A82E26',
    tileEdgeShade: '#6E1914',
    tileBack: '#1B1616',
    tileBackRelief: 'rgba(222, 178, 86, 0.24)',
    tileBackBorder: '#0C0909',
    tileFace: '#FBF6EA',
    tileFaceBorder: '#D4C3A3',
    inkPrimary: '#1D1817',
    inkSecondary: '#B22E26',
    inkAccent: '#C49224',
    inkMuted: '#6A5B4C',
    matchGold: '#D49E24',
    coordInk: 'rgba(228, 192, 118, 0.68)',
    hudBg: '#EAE4DA',
    hudSurface: '#E0D8CB',
    hudCard: '#FBF6EA',
    hudBorder: '#CEBFA8',
    hudInk: '#1D1817',
    hudMuted: '#635A52',
    hudAccent: '#B22E26',
    themeColor: '#EAE4DA',
  },
  acoustics: {
    clickFreq: 2050,
    clickQ: 2.6,
    bodyFreq: 210,
    bodyDecay: 0.068,
    tuckFreq: 148,
    brightness: 0.96,
    chordRoot: 311.13,
    material: 'wood',
  },
  drawBackRelief(ctx, p) {
    // Maki-e gold-leaf corner bracket & double circle
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    ring(ctx, 0, 0, 0.66);
    regularPolygonPath(ctx, 4, 0.44, -Math.PI / 2);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'lb-cinnabar-knot',
      name: 'Cinnabar Endless Knot',
      pigment: '#B22E26',
      draw(ctx, p) {
        // Interlaced rectangular vermilion lacquer cord knot
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.12;
        ctx.strokeRect(-0.54, -0.54, 1.08, 1.08);
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.1;
        regularPolygonPath(ctx, 4, 0.78, -Math.PI / 2);
        ctx.stroke();
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0, 0.18);
      },
    },
    {
      id: 'lb-lacquer-inro',
      name: 'Tiered Inrō Case',
      pigment: '#1D1817',
      draw(ctx, p) {
        // Three-section stacked medicine box hung by a gold cord
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0, -0.58);
        ctx.stroke();
        dot(ctx, 0, -0.78, 0.1);

        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.roundRect(-0.56, -0.56, 1.12, 1.38, 0.24);
        ctx.fill();

        // Gold tier dividers & cinnabar crest
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.56, -0.1);
        ctx.lineTo(0.56, -0.1);
        ctx.moveTo(-0.56, 0.36);
        ctx.lineTo(0.56, 0.36);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.13, 0.16);
      },
    },
    {
      id: 'lb-gold-fan-crest',
      name: 'Twin War Fans',
      pigment: '#C49224',
      draw(ctx, p) {
        // Crossed circular uchiwa paddle fans in gold leaf & cinnabar
        for (const [ang, col] of [
          [-0.45, p.inkSecondary],
          [0.45, p.inkAccent],
        ] as const) {
          ctx.save();
          ctx.rotate(ang);
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.08;
          ctx.beginPath();
          ctx.moveTo(0, 0.12);
          ctx.lineTo(0, 0.84);
          ctx.stroke();

          ctx.fillStyle = col;
          dot(ctx, 0, -0.26, 0.44);
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.055;
          ring(ctx, 0, -0.26, 0.44);
          ctx.restore();
        }
      },
    },
    {
      id: 'lb-crimson-maple',
      name: 'Autumn Momiji Leaf',
      pigment: '#B22E26',
      draw(ctx, p) {
        // Seven-pointed scarlet maple leaf on slender curved petiole
        ctx.fillStyle = p.inkSecondary;
        const lobes: Array<[number, number, number]> = [
          [0, 0.92, 0.16],
          [-0.62, 0.78, 0.14],
          [0.62, 0.78, 0.14],
          [-1.25, 0.62, 0.12],
          [1.25, 0.62, 0.12],
          [-1.85, 0.4, 0.09],
          [1.85, 0.4, 0.09],
        ];
        for (const [ang, len, wid] of lobes) {
          ctx.save();
          ctx.translate(0, 0.22);
          ctx.rotate(ang);
          petalPath(ctx, len, wid, 0);
          ctx.fill();
          ctx.restore();
        }
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0, 0.22);
        ctx.quadraticCurveTo(0.06, 0.6, -0.12, 0.88);
        ctx.stroke();
      },
    },
    {
      id: 'lb-sake-cup',
      name: 'Sakazuki Cup',
      pigment: '#B22E26',
      draw(ctx, p) {
        // Wide shallow ceremonial lacquer saucer cup with gold moon
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.86, -0.24);
        ctx.lineTo(0.86, -0.24);
        ctx.quadraticCurveTo(0.64, 0.44, 0.24, 0.48);
        ctx.lineTo(0.28, 0.72);
        ctx.lineTo(-0.28, 0.72);
        ctx.lineTo(-0.24, 0.48);
        ctx.quadraticCurveTo(-0.64, 0.44, -0.86, -0.24);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.52, 0.22);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.86, -0.24);
        ctx.lineTo(0.86, -0.24);
        ctx.stroke();
      },
    },
    {
      id: 'lb-gold-pine-cone',
      name: 'Maki-e Pine Trio',
      pigment: '#C49224',
      draw(ctx, p) {
        // Three stacked stylized cloud-pine boughs (matsu) in urushi & gold
        const tiers: Array<[number, number, string]> = [
          [-0.44, 0.36, p.inkAccent],
          [0.02, 0.56, p.inkPrimary],
          [0.48, 0.76, p.inkSecondary],
        ];
        for (const [y, r, col] of tiers) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(0, y + 0.14, r, Math.PI, 0, false);
          ctx.closePath();
          ctx.fill();
        }
      },
    },
    {
      id: 'lb-turtle-shell',
      name: 'Kikkō Tortoiseshell',
      pigment: '#1D1817',
      draw(ctx, p) {
        // Concentric nested lacquer hexagons with gold blossom heart
        regularPolygonPath(ctx, 6, 0.86, -Math.PI / 2);
        ctx.fillStyle = p.inkPrimary;
        ctx.fill();

        regularPolygonPath(ctx, 6, 0.62, -Math.PI / 2);
        ctx.fillStyle = p.tileFace;
        ctx.fill();

        regularPolygonPath(ctx, 6, 0.44, -Math.PI / 2);
        ctx.fillStyle = p.inkSecondary;
        ctx.fill();

        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.18);
      },
    },
    {
      id: 'lb-drum-taiko',
      name: 'Festival Drum',
      pigment: '#C49224',
      draw(ctx, p) {
        // Round gold-rimmed drum on crossed black lacquer stand
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.095;
        ctx.beginPath();
        ctx.moveTo(-0.56, 0.84);
        ctx.lineTo(0.24, 0.08);
        ctx.moveTo(0.56, 0.84);
        ctx.lineTo(-0.24, 0.08);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.14, 0.58);
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.09;
        ring(ctx, 0, -0.14, 0.58);

        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, -0.14, 0.34);
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, -0.14, 0.13);
      },
    },
    {
      id: 'lb-bamboo-moon',
      name: 'Crescent Bamboo Ring',
      pigment: '#1D1817',
      draw(ctx, p) {
        // Bent circular bamboo wreath cradling a vermilion full moon
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.36);

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.arc(0, 0, 0.76, -Math.PI * 0.85, Math.PI * 0.68, false);
        ctx.stroke();

        // Gold bamboo leaf tips
        ctx.fillStyle = p.inkAccent;
        for (const ang of [-2.4, 2.1, 2.55]) {
          ctx.save();
          ctx.translate(Math.cos(ang) * 0.76, Math.sin(ang) * 0.76);
          ctx.rotate(ang + 1.1);
          petalPath(ctx, 0.36, 0.1, 0);
          ctx.fill();
          ctx.restore();
        }
      },
    },
    {
      id: 'lb-golden-gourd',
      name: 'Double Gourd',
      pigment: '#C49224',
      draw(ctx, p) {
        // Hourglass hyōtan sake gourd tied with a crimson silk bow
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.38, 0.32);
        dot(ctx, 0, 0.32, 0.5);

        // Neck spout
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.12, -0.82, 0.24, 0.2);

        // Crimson waist tie
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.32, -0.14, 0.64, 0.14);
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, -0.06);
        ctx.lineTo(-0.48, 0.18);
        ctx.moveTo(0, -0.06);
        ctx.lineTo(0.48, 0.18);
        ctx.stroke();
      },
    },
    {
      id: 'lb-sword-tsuba',
      name: 'Pierced Sword Guard',
      pigment: '#1D1817',
      draw(ctx, p) {
        // Circular iron-black tsuba guard with central blade slot and side cutouts
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0, 0.84);
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.075;
        ring(ctx, 0, 0, 0.84);

        // Blade tang slot
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.moveTo(0, -0.44);
        ctx.lineTo(0.14, 0.42);
        ctx.lineTo(-0.14, 0.42);
        ctx.closePath();
        ctx.fill();

        // Twin kidney openings
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * 0.46, 0, 0.15, 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    },
    {
      id: 'lb-crimson-camellia',
      name: 'Winter Camellia',
      pigment: '#B22E26',
      draw(ctx, p) {
        // Five broad overlapping lacquer-red petals with dense gold stamen crown
        withRadialSymmetry(ctx, 5, () => {
          ctx.fillStyle = p.inkSecondary;
          dot(ctx, 0, -0.44, 0.36);
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.04;
          ring(ctx, 0, -0.44, 0.36);
        });
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.26);
        ctx.fillStyle = p.inkPrimary;
        withRadialSymmetry(ctx, 6, () => {
          dot(ctx, 0, -0.14, 0.045);
        });
      },
    },
    {
      id: 'lb-origami-kabuto',
      name: 'Helmet Crest',
      pigment: '#1D1817',
      draw(ctx, p) {
        // Lacquered samurai kabuto silhouette with sweeping gold crescent horns
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.1;
        ctx.beginPath();
        ctx.moveTo(0, -0.18);
        ctx.quadraticCurveTo(-0.56, -0.34, -0.78, -0.82);
        ctx.moveTo(0, -0.18);
        ctx.quadraticCurveTo(0.56, -0.34, 0.78, -0.82);
        ctx.stroke();

        // Helmet dome
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.arc(0, 0.16, 0.56, Math.PI, 0, false);
        ctx.lineTo(0.8, 0.68);
        ctx.lineTo(-0.8, 0.68);
        ctx.closePath();
        ctx.fill();

        // Crimson visor band
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.62, 0.16, 1.24, 0.18);
      },
    },
    {
      id: 'lb-gold-carp-banner',
      name: 'Gold Koinobori',
      pigment: '#C49224',
      draw(ctx, p) {
        // Diagonal festive carp windsock streaming from a pole
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.74, -0.82);
        ctx.lineTo(-0.74, 0.84);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.64, -0.58);
        ctx.quadraticCurveTo(0.18, -0.66, 0.84, -0.18);
        ctx.lineTo(0.62, 0.02);
        ctx.lineTo(0.84, 0.24);
        ctx.quadraticCurveTo(0.08, 0.28, -0.64, -0.06);
        ctx.closePath();
        ctx.fill();

        // Gold scale bands & eye
        ctx.fillStyle = p.inkAccent;
        dot(ctx, -0.36, -0.34, 0.11);
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.arc(-0.04, -0.22, 0.22, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0.24, -0.14, 0.2, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      },
    },
    {
      id: 'lb-lacquer-tray-key',
      name: 'Cloverleaf Clasp',
      pigment: '#1D1817',
      draw(ctx, p) {
        // Ornate brass-and-lacquer chest escutcheon plate with four lobed corners
        ctx.fillStyle = p.inkPrimary;
        withRadialSymmetry(ctx, 4, () => {
          dot(ctx, 0.42, 0.42, 0.34);
        });
        ctx.fillRect(-0.46, -0.46, 0.92, 0.92);

        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.12, 0.18);
        ctx.beginPath();
        ctx.moveTo(-0.1, -0.02);
        ctx.lineTo(0.1, -0.02);
        ctx.lineTo(0.16, 0.36);
        ctx.lineTo(-0.16, 0.36);
        ctx.closePath();
        ctx.fill();
      },
    },
  ],
};
