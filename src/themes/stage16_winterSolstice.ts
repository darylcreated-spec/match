import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  ring,
  withRadialSymmetry,
} from './motifHelpers';

export const stage16WinterHearth: StageTheme = {
  id: 16,
  slug: 'winter-hearth',
  name: 'Winter Hearth',
  subtitle: 'Seasonal · Christmas letterpress & falling snow',
  cols: 4,
  rows: 6,
  pairCount: 12,
  seasonal: true,
  snowfall: true,
  grainDesk: 'linen',
  grainTray: 'walnut',
  grainBack: 'linen',
  grainFace: 'washi',
  palette: {
    deskBg: '#192D24',
    deskVignette: 'rgba(8, 18, 13, 0.44)',
    trayOuter: '#274436',
    trayBevelLight: 'rgba(232, 194, 110, 0.34)',
    trayBevelDark: 'rgba(8, 16, 12, 0.52)',
    trayInner: '#1B3127',
    socketFill: '#14261E',
    socketStroke: 'rgba(222, 188, 114, 0.24)',
    tileEdge: '#C6922E',
    tileEdgeShade: '#8E6216',
    tileBack: '#7E2228',
    tileBackRelief: 'rgba(252, 236, 200, 0.24)',
    tileBackBorder: '#521318',
    tileFace: '#FCF8F0',
    tileFaceBorder: '#D5C7AE',
    inkPrimary: '#1F5239',
    inkSecondary: '#A8242D',
    inkAccent: '#C68D1E',
    inkMuted: '#243C5E',
    matchGold: '#D69D26',
    coordInk: 'rgba(244, 224, 178, 0.68)',
    hudBg: '#192D24',
    hudSurface: '#213A2F',
    hudCard: '#264337',
    hudBorder: '#37594A',
    hudInk: '#F7F3EA',
    hudMuted: '#B6C5BC',
    hudAccent: '#E0534A',
    themeColor: '#192D24',
  },
  acoustics: {
    clickFreq: 2450,
    clickQ: 3.0,
    bodyFreq: 260,
    bodyDecay: 0.08,
    tuckFreq: 174,
    brightness: 1.04,
    chordRoot: 392.0,
    material: 'porcelain',
  },
  drawBackRelief(ctx, p) {
    // Blind-debossed 8-point Christmas star & subtle wreath ring
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    ring(ctx, 0, 0, 0.72);
    withRadialSymmetry(ctx, 8, (i) => {
      ctx.beginPath();
      ctx.moveTo(0, -0.16);
      ctx.lineTo(0, i % 2 === 0 ? -0.66 : -0.44);
      ctx.stroke();
    });
  },
  motifs: [
    {
      id: 'xm-holly-berries',
      name: 'Holly & Berries',
      pigment: '#1F5239',
      draw(ctx, p) {
        // Two angled scalloped evergreen holly leaves + three scarlet berries
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.rotate(s * 0.68);
          ctx.fillStyle = p.inkPrimary;
          ctx.beginPath();
          ctx.moveTo(0, 0.14);
          ctx.quadraticCurveTo(0.26, -0.14, 0.44, -0.1);
          ctx.quadraticCurveTo(0.28, -0.34, 0.42, -0.54);
          ctx.quadraticCurveTo(0.18, -0.6, 0, -0.86);
          ctx.quadraticCurveTo(-0.18, -0.6, -0.42, -0.54);
          ctx.quadraticCurveTo(-0.28, -0.34, -0.44, -0.1);
          ctx.quadraticCurveTo(-0.26, -0.14, 0, 0.14);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.045;
          ctx.beginPath();
          ctx.moveTo(0, 0.04);
          ctx.lineTo(0, -0.74);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.22, 0.19);
        dot(ctx, -0.2, 0.44, 0.18);
        dot(ctx, 0.2, 0.44, 0.18);
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.05, 0.16, 0.045);
        dot(ctx, -0.25, 0.39, 0.04);
        dot(ctx, 0.15, 0.39, 0.04);
      },
    },
    {
      id: 'xm-glass-bauble',
      name: 'Glass Bauble',
      pigment: '#A8242D',
      draw(ctx, p) {
        // Hanging vintage crimson ornament with gold finial cap & decorative band
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, -0.76, 0.12);
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.18, -0.64, 0.36, 0.18);

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.14, 0.68);

        // Decorative scalloped gold belly band
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.moveTo(-0.64, 0.14);
        ctx.lineTo(0.64, 0.14);
        ctx.stroke();

        ctx.fillStyle = p.tileFace;
        for (const x of [-0.36, 0, 0.36]) {
          dot(ctx, x, 0.14, 0.065);
        }
        // Soft glass gleam
        ctx.beginPath();
        ctx.ellipse(-0.26, -0.18, 0.1, 0.2, -0.45, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      id: 'xm-bethlehem-star',
      name: 'Star of Bethlehem',
      pigment: '#C68D1E',
      draw(ctx, p) {
        // Elongated four-point golden Christmas star with diagonal secondary rays
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.06;
        for (const a of [Math.PI / 4, (3 * Math.PI) / 4]) {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -0.52, Math.sin(a) * -0.52);
          ctx.lineTo(Math.cos(a) * 0.52, Math.sin(a) * 0.52);
          ctx.stroke();
        }

        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0.18, -0.18);
        ctx.lineTo(0.76, 0);
        ctx.lineTo(0.18, 0.18);
        ctx.lineTo(0, 0.9);
        ctx.lineTo(-0.18, 0.18);
        ctx.lineTo(-0.76, 0);
        ctx.lineTo(-0.18, -0.18);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.12);
      },
    },
    {
      id: 'xm-candy-cane',
      name: 'Peppermint Cane',
      pigment: '#A8242D',
      draw(ctx, p) {
        // Hooked striped peppermint cane with evergreen bow
        ctx.save();
        ctx.lineWidth = 0.24;
        ctx.strokeStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0.14, 0.8);
        ctx.lineTo(0.14, -0.34);
        ctx.arc(-0.18, -0.34, 0.32, 0, Math.PI, true);
        ctx.stroke();

        // Cream candy stripes
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.18;
        ctx.setLineDash([0.16, 0.22]);
        ctx.beginPath();
        ctx.moveTo(0.14, 0.74);
        ctx.lineTo(0.14, -0.34);
        ctx.arc(-0.18, -0.34, 0.32, 0, Math.PI, true);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Evergreen ribbon bow at neck
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0.14, 0.04);
        ctx.lineTo(-0.26, -0.14);
        ctx.lineTo(-0.22, 0.2);
        ctx.closePath();
        ctx.moveTo(0.14, 0.04);
        ctx.lineTo(0.54, -0.14);
        ctx.lineTo(0.5, 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0.14, 0.04, 0.1);
      },
    },
    {
      id: 'xm-gingerbread-man',
      name: 'Gingerbread Cookie',
      pigment: '#B4692B',
      draw(ctx, p) {
        // Classic spiced gingerbread cookie silhouette with icing trim & buttons
        const spice = '#A65F28';
        ctx.fillStyle = spice;
        dot(ctx, 0, -0.52, 0.28);

        // Arms & legs
        ctx.strokeStyle = spice;
        ctx.lineWidth = 0.26;
        ctx.beginPath();
        ctx.moveTo(-0.62, -0.1);
        ctx.lineTo(0.62, -0.1);
        ctx.moveTo(0, -0.22);
        ctx.lineTo(0, 0.26);
        ctx.moveTo(-0.08, 0.22);
        ctx.lineTo(-0.34, 0.74);
        ctx.moveTo(0.08, 0.22);
        ctx.lineTo(0.34, 0.74);
        ctx.stroke();

        // Icing eyes & crimson buttons
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.1, -0.56, 0.05);
        dot(ctx, 0.1, -0.56, 0.05);
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.06, 0.085);
        dot(ctx, 0, 0.18, 0.085);
      },
    },
    {
      id: 'xm-advent-wreath',
      name: 'Evergreen Wreath',
      pigment: '#1F5239',
      draw(ctx, p) {
        // Scalloped pine wreath dotted with golden berries and crimson top bow
        withRadialSymmetry(ctx, 12, () => {
          ctx.fillStyle = p.inkPrimary;
          dot(ctx, 0, -0.62, 0.22);
        });
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.42);

        // Gold berries around ring
        ctx.fillStyle = p.inkAccent;
        withRadialSymmetry(ctx, 6, () => {
          dot(ctx, 0, -0.62, 0.075);
        }, Math.PI / 6);

        // Scarlet bow at bottom
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, 0.62);
        ctx.lineTo(-0.36, 0.44);
        ctx.lineTo(-0.32, 0.8);
        ctx.closePath();
        ctx.moveTo(0, 0.62);
        ctx.lineTo(0.36, 0.44);
        ctx.lineTo(0.32, 0.8);
        ctx.closePath();
        ctx.fill();
        dot(ctx, 0, 0.62, 0.11);
      },
    },
    {
      id: 'xm-nutcracker-crown',
      name: 'Nutcracker Shako',
      pigment: '#A8242D',
      draw(ctx, p) {
        // Festive wooden nutcracker face with tall navy shako hat & white mustache
        // Tall shako hat
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(-0.46, -0.84, 0.92, 0.56);
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.54, -0.34, 1.08, 0.12);
        dot(ctx, 0, -0.58, 0.14);

        // Face & cheeks
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.4, -0.22, 0.8, 0.66);
        ctx.fillStyle = p.tileFace;
        ctx.fillRect(-0.34, -0.16, 0.68, 0.42);

        // Eyes & curved mustache
        ctx.fillStyle = p.inkMuted;
        dot(ctx, -0.16, -0.02, 0.065);
        dot(ctx, 0.16, -0.02, 0.065);
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.095;
        ctx.beginPath();
        ctx.moveTo(-0.38, 0.22);
        ctx.quadraticCurveTo(-0.16, 0.1, 0, 0.22);
        ctx.quadraticCurveTo(0.16, 0.1, 0.38, 0.22);
        ctx.stroke();

        // Beard
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.24, 0.44);
        ctx.lineTo(0.24, 0.44);
        ctx.lineTo(0, 0.84);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      id: 'xm-jingle-bells',
      name: 'Sleigh Bells',
      pigment: '#C68D1E',
      draw(ctx, p) {
        // Twin crossed golden bells beneath a crimson ribbon bow
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(s * 0.26, 0.14);
          ctx.rotate(s * -0.32);
          ctx.fillStyle = p.inkAccent;
          ctx.beginPath();
          ctx.moveTo(-0.16, -0.38);
          ctx.lineTo(0.16, -0.38);
          ctx.bezierCurveTo(0.32, -0.2, 0.36, 0.22, 0.48, 0.44);
          ctx.lineTo(-0.48, 0.44);
          ctx.bezierCurveTo(-0.36, 0.22, -0.32, -0.2, -0.16, -0.38);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = p.inkSecondary;
          dot(ctx, 0, 0.5, 0.11);
          ctx.restore();
        }
        // Top crimson bow
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, -0.44);
        ctx.lineTo(-0.42, -0.68);
        ctx.lineTo(-0.36, -0.26);
        ctx.closePath();
        ctx.moveTo(0, -0.44);
        ctx.lineTo(0.42, -0.68);
        ctx.lineTo(0.36, -0.26);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, -0.44, 0.12);
      },
    },
    {
      id: 'xm-fireside-stocking',
      name: 'Fireside Stocking',
      pigment: '#A8242D',
      draw(ctx, p) {
        // Knit crimson Christmas stocking with broad cream cuff & toe patch
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.28, -0.52);
        ctx.lineTo(0.34, -0.52);
        ctx.lineTo(0.34, 0.38);
        ctx.arc(0.06, 0.38, 0.28, 0, Math.PI * 0.5, false);
        ctx.lineTo(-0.38, 0.66);
        ctx.arc(-0.38, 0.38, 0.28, Math.PI * 0.5, Math.PI * 1.5, false);
        ctx.lineTo(-0.28, 0.1);
        ctx.closePath();
        ctx.fill();

        // Evergreen cuff & gold stripe
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.roundRect(-0.38, -0.82, 0.82, 0.34, 0.1);
        ctx.fill();

        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.28, -0.14, 0.62, 0.14);
      },
    },
    {
      id: 'xm-gift-box',
      name: 'Ribboned Parcel',
      pigment: '#1F5239',
      draw(ctx, p) {
        // Evergreen wrapped gift box with gold ribbon cross and twin loops
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.68, -0.28, 1.36, 1.06);
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(-0.76, -0.46, 1.52, 0.24);

        // Crossed scarlet ribbon
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.14, -0.46, 0.28, 1.24);
        ctx.fillRect(-0.68, 0.16, 1.36, 0.22);

        // Gold bow loops on top
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.ellipse(-0.24, -0.62, 0.24, 0.16, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0.24, -0.62, 0.24, 0.16, 0.25, 0, Math.PI * 2);
        ctx.stroke();
      },
    },
    {
      id: 'xm-wooden-sleigh',
      name: 'Winter Sleigh',
      pigment: '#A8242D',
      draw(ctx, p) {
        // Curved crimson sleigh body on gilded scrolling runners
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.74, -0.34);
        ctx.lineTo(-0.34, -0.34);
        ctx.quadraticCurveTo(-0.18, 0.08, 0.24, 0.08);
        ctx.lineTo(0.68, -0.16);
        ctx.lineTo(0.56, 0.42);
        ctx.lineTo(-0.62, 0.42);
        ctx.closePath();
        ctx.fill();

        // Evergreen bough tucked inside
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.12, -0.12, 0.22);
        dot(ctx, 0.18, -0.08, 0.18);

        // Curved gold runner blade
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.095;
        ctx.beginPath();
        ctx.moveTo(-0.78, 0.68);
        ctx.lineTo(0.62, 0.68);
        ctx.arc(0.62, 0.48, 0.2, Math.PI / 2, -Math.PI * 0.4, true);
        ctx.moveTo(-0.42, 0.42);
        ctx.lineTo(-0.42, 0.68);
        ctx.moveTo(0.32, 0.42);
        ctx.lineTo(0.32, 0.68);
        ctx.stroke();
      },
    },
    {
      id: 'xm-yule-candle',
      name: 'Yule Candle',
      pigment: '#C68D1E',
      draw(ctx, p) {
        // Crimson pillar candle in a brass saucer with golden flame & pine sprigs
        ctx.fillStyle = p.inkAccent;
        petalPath(ctx, 0.46, 0.18, -0.34);
        ctx.fill();
        ctx.fillStyle = p.tileFace;
        petalPath(ctx, 0.22, 0.08, -0.38);
        ctx.fill();

        // Candle wax body
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.24, -0.32, 0.48, 0.92);

        // Brass saucer & handle loop
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.roundRect(-0.66, 0.58, 1.32, 0.22, 0.1);
        ctx.fill();
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.085;
        ring(ctx, 0.66, 0.56, 0.16);

        // Pine sprigs at base
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.36, 0.52, 0.13);
        dot(ctx, 0.36, 0.52, 0.13);
      },
    },
  ],
};
