import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  regularPolygonPath,
  ring,
  withRadialSymmetry,
} from './motifHelpers';

export const stage10RoyalPorcelain: StageTheme = {
  id: 10,
  slug: 'royal-porcelain',
  name: 'Royal Porcelain Atlas',
  subtitle: 'Velvet cedar & heirloom celadon china',
  cols: 6,
  rows: 8,
  pairCount: 24,
  grainDesk: 'linen',
  grainTray: 'walnut',
  grainBack: 'porcelain',
  grainFace: 'porcelain',
  palette: {
    deskBg: '#ECEAE3',
    deskVignette: 'rgba(42, 54, 50, 0.16)',
    trayOuter: '#3F2D24',
    trayBevelLight: 'rgba(218, 226, 214, 0.28)',
    trayBevelDark: 'rgba(16, 10, 8, 0.48)',
    trayInner: '#243532',
    socketFill: '#1B2A27',
    socketStroke: 'rgba(182, 206, 194, 0.24)',
    tileEdge: '#B9CEBF',
    tileEdgeShade: '#7F9988',
    tileBack: '#6E9181',
    tileBackRelief: 'rgba(244, 250, 246, 0.24)',
    tileBackBorder: '#4A695B',
    tileFace: '#FCFBF7',
    tileFaceBorder: '#D2DBD4',
    inkPrimary: '#1E4074',
    inkSecondary: '#94282C',
    inkAccent: '#2B6C58',
    inkMuted: '#B98928',
    matchGold: '#C48D1A',
    coordInk: 'rgba(226, 232, 224, 0.66)',
    hudBg: '#ECEAE3',
    hudSurface: '#E2DFD6',
    hudCard: '#FCFBF7',
    hudBorder: '#C9D0C9',
    hudInk: '#1A2426',
    hudMuted: '#586666',
    hudAccent: '#1E4074',
    themeColor: '#ECEAE3',
  },
  acoustics: {
    clickFreq: 2950,
    clickQ: 3.8,
    bodyFreq: 320,
    bodyDecay: 0.088,
    tuckFreq: 196,
    brightness: 1.08,
    chordRoot: 392.0,
    material: 'porcelain',
  },
  drawBackRelief(ctx, p) {
    // Celadon incised double-ring cloud collar
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    ring(ctx, 0, 0, 0.72);
    withRadialSymmetry(ctx, 4, () => {
      ctx.beginPath();
      ctx.arc(0, -0.46, 0.22, Math.PI * 0.15, Math.PI * 0.85, true);
      ctx.stroke();
    });
  },
  motifs: [
    {
      id: 'rp-imperial-medallion',
      name: 'Imperial Medallion',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Cobalt lotus roundel with gilded eight-lobe core
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ring(ctx, 0, 0, 0.86);
        withRadialSymmetry(ctx, 8, (i) => {
          ctx.fillStyle = i % 2 === 0 ? p.inkPrimary : p.inkMuted;
          petalPath(ctx, 0.44, 0.14, -0.34);
          ctx.fill();
        });
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.26);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.11);
      },
    },
    {
      id: 'rp-curved-teapot',
      name: 'Curved Teapot',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Porcelain globular teapot with swan spout and loop handle
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.ellipse(-0.04, 0.18, 0.52, 0.46, 0, 0, Math.PI * 2);
        ctx.fill();

        // Lid & finial
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.ellipse(-0.04, -0.28, 0.34, 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        dot(ctx, -0.04, -0.44, 0.1);

        // Spout & handle
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.1;
        ctx.beginPath();
        ctx.moveTo(0.42, 0.22);
        ctx.bezierCurveTo(0.76, 0.18, 0.72, -0.26, 0.86, -0.34);
        ctx.stroke();

        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.arc(-0.56, 0.14, 0.26, Math.PI * 0.52, Math.PI * 1.48, false);
        ctx.stroke();

        // Foot ring & glaze band
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(-0.48, 0.18);
        ctx.lineTo(0.4, 0.18);
        ctx.stroke();
      },
    },
    {
      id: 'rp-cherry-branch',
      name: 'Cherry Blossom Branch',
      pigment: '#94282C',
      draw(ctx, p) {
        // Gnarled cobalt twig bearing two five-petal oxblood blossoms
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.84, 0.62);
        ctx.quadraticCurveTo(-0.18, 0.22, 0.22, -0.18);
        ctx.quadraticCurveTo(0.54, -0.46, 0.84, -0.52);
        ctx.stroke();

        const drawBloom = (cx: number, cy: number, r: number) => {
          ctx.save();
          ctx.translate(cx, cy);
          withRadialSymmetry(ctx, 5, () => {
            ctx.fillStyle = p.inkSecondary;
            dot(ctx, 0, -r * 0.62, r * 0.48);
          });
          ctx.fillStyle = p.inkMuted;
          dot(ctx, 0, 0, r * 0.3);
          ctx.restore();
        };
        drawBloom(-0.24, -0.22, 0.34);
        drawBloom(0.44, 0.34, 0.28);
      },
    },
    {
      id: 'rp-ruyi-cloud',
      name: 'Ruyi Cloud Scroll',
      pigment: '#2B6C58',
      draw(ctx, p) {
        // Auspicious jade ruyi cloud collar with curling side volutes
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0, -0.68);
        ctx.bezierCurveTo(0.42, -0.68, 0.44, -0.22, 0.24, -0.14);
        ctx.bezierCurveTo(0.86, -0.24, 0.94, 0.46, 0.36, 0.46);
        ctx.quadraticCurveTo(0.14, 0.46, 0, 0.72);
        ctx.quadraticCurveTo(-0.14, 0.46, -0.36, 0.46);
        ctx.bezierCurveTo(-0.94, 0.46, -0.86, -0.24, -0.24, -0.14);
        ctx.bezierCurveTo(-0.44, -0.22, -0.42, -0.68, 0, -0.68);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, -0.26, 0.16);
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0.18, 0.12);
      },
    },
    {
      id: 'rp-octagonal-cartouche',
      name: 'Octagonal Cartouche',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Framed porcelain reserve panel with inner oxblood diamond
        regularPolygonPath(ctx, 8, 0.88, Math.PI / 8);
        ctx.fillStyle = p.inkPrimary;
        ctx.fill();

        regularPolygonPath(ctx, 8, 0.66, Math.PI / 8);
        ctx.fillStyle = p.tileFace;
        ctx.fill();

        regularPolygonPath(ctx, 4, 0.42, -Math.PI / 2);
        ctx.fillStyle = p.inkSecondary;
        ctx.fill();

        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0, 0.14);
      },
    },
    {
      id: 'rp-ginger-jar',
      name: 'Lidded Ginger Jar',
      pigment: '#1E4074',
      draw(ctx, p) {
        // High-shouldered ovoid jar with domed cap and jade collar band
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.32, -0.44);
        ctx.bezierCurveTo(-0.74, -0.26, -0.68, 0.56, -0.34, 0.82);
        ctx.lineTo(0.34, 0.82);
        ctx.bezierCurveTo(0.68, 0.56, 0.74, -0.26, 0.32, -0.44);
        ctx.closePath();
        ctx.fill();

        // Domed lid
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.38, -0.46);
        ctx.quadraticCurveTo(0, -0.84, 0.38, -0.46);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, -0.76, 0.09);

        // Decorative band & central blossom
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(-0.56, 0.02);
        ctx.lineTo(0.56, 0.02);
        ctx.moveTo(-0.5, 0.34);
        ctx.lineTo(0.5, 0.34);
        ctx.stroke();
      },
    },
    {
      id: 'rp-double-coin',
      name: 'Double Coin Knot',
      pigment: '#B98928',
      draw(ctx, p) {
        // Two overlapping pierced antique cash coins
        for (const [cx, col] of [
          [-0.28, p.inkMuted],
          [0.28, p.inkSecondary],
        ] as const) {
          ctx.fillStyle = col;
          dot(ctx, cx, 0, 0.54);
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.055;
          ring(ctx, cx, 0, 0.42);
          ctx.fillStyle = p.tileFace;
          ctx.fillRect(cx - 0.16, -0.16, 0.32, 0.32);
        }
      },
    },
    {
      id: 'rp-moon-gate',
      name: 'Arched Moon Gate',
      pigment: '#2B6C58',
      draw(ctx, p) {
        // Circular garden wall opening framing a cobalt threshold step
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.84, -0.76, 1.68, 1.52);

        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, -0.02, 0.62);

        // Threshold steps
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.46, 0.5, 0.92, 0.14);
        ctx.fillRect(-0.62, 0.64, 1.24, 0.14);

        // Hanging gold moon lantern
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, -0.22, 0.18);
      },
    },
    {
      id: 'rp-dragonfly',
      name: 'Dragonfly Silhouette',
      pigment: '#2B6C58',
      draw(ctx, p) {
        // Slender vertical body with four outstretched veined wings
        ctx.fillStyle = p.inkAccent;
        for (const s of [-1, 1]) {
          // Upper wing
          ctx.beginPath();
          ctx.ellipse(s * 0.48, -0.28, 0.44, 0.14, s * -0.18, 0, Math.PI * 2);
          ctx.fill();
          // Lower wing
          ctx.fillStyle = p.inkPrimary;
          ctx.beginPath();
          ctx.ellipse(s * 0.42, 0.02, 0.38, 0.12, s * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.inkAccent;
        }
        // Body & head
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, -0.56, 0.13);
        ctx.fillRect(-0.07, -0.44, 0.14, 1.28);
        ctx.fillStyle = p.inkMuted;
        dot(ctx, -0.08, -0.6, 0.045);
        dot(ctx, 0.08, -0.6, 0.045);
      },
    },
    {
      id: 'rp-split-pomegranate',
      name: 'Split Pomegranate',
      pigment: '#94282C',
      draw(ctx, p) {
        // Fluted crown calyx and rounded fruit revealing ruby arils
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.22, -0.54);
        ctx.lineTo(-0.3, -0.82);
        ctx.lineTo(-0.1, -0.68);
        ctx.lineTo(0, -0.86);
        ctx.lineTo(0.1, -0.68);
        ctx.lineTo(0.3, -0.82);
        ctx.lineTo(0.22, -0.54);
        ctx.closePath();
        ctx.fill();

        dot(ctx, 0, 0.12, 0.68);

        // Open cutaway wedge
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.moveTo(0.02, 0.08);
        ctx.arc(0.02, 0.08, 0.52, -0.35, 1.35, false);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkSecondary;
        for (const [ax, ay] of [
          [0.24, 0.08],
          [0.36, 0.24],
          [0.18, 0.34],
          [0.32, 0.4],
        ]) {
          dot(ctx, ax, ay, 0.065);
        }
      },
    },
    {
      id: 'rp-standing-heron',
      name: 'Standing Heron',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Graceful wading bird on one leg with long bill and crest plume
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        // Standing leg & tucked leg
        ctx.beginPath();
        ctx.moveTo(0.04, 0.24);
        ctx.lineTo(0.04, 0.84);
        ctx.moveTo(-0.14, 0.84);
        ctx.lineTo(0.22, 0.84);
        ctx.moveTo(-0.1, 0.24);
        ctx.lineTo(-0.28, 0.5);
        ctx.lineTo(-0.02, 0.56);
        ctx.stroke();

        // Body & S-neck
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.ellipse(-0.08, 0.06, 0.42, 0.24, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.moveTo(0.2, -0.06);
        ctx.bezierCurveTo(0.42, -0.34, 0.06, -0.58, 0.24, -0.74);
        ctx.stroke();

        // Bill & red crown touch
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(0.26, -0.78);
        ctx.lineTo(0.84, -0.68);
        ctx.lineTo(0.26, -0.66);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.2, -0.76, 0.08);
      },
    },
    {
      id: 'rp-footed-bowl',
      name: 'Footed Porcelain Bowl',
      pigment: '#2B6C58',
      draw(ctx, p) {
        // Flared tea bowl on tall celadon foot with gilded rim
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.84, -0.36);
        ctx.lineTo(0.84, -0.36);
        ctx.bezierCurveTo(0.76, 0.34, 0.42, 0.48, 0.3, 0.5);
        ctx.lineTo(0.34, 0.74);
        ctx.lineTo(-0.34, 0.74);
        ctx.lineTo(-0.3, 0.5);
        ctx.bezierCurveTo(-0.42, 0.48, -0.76, 0.34, -0.84, -0.36);
        ctx.closePath();
        ctx.fill();

        // Gilded rim & wave decoration
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.84, -0.36);
        ctx.lineTo(0.84, -0.36);
        ctx.stroke();

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(-0.62, 0.04);
        ctx.quadraticCurveTo(-0.31, -0.14, 0, 0.04);
        ctx.quadraticCurveTo(0.31, 0.22, 0.62, 0.04);
        ctx.stroke();
      },
    },
    {
      id: 'rp-jade-bi-disc',
      name: 'Jade Bi Disc',
      pigment: '#2B6C58',
      draw(ctx, p) {
        // Ceremonial carved jade ring with grain-boss dots
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.86);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.34);

        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.05;
        ring(ctx, 0, 0, 0.86);
        ring(ctx, 0, 0, 0.34);

        ctx.fillStyle = p.tileFace;
        withRadialSymmetry(ctx, 12, () => {
          dot(ctx, 0, -0.6, 0.065);
        });
      },
    },
    {
      id: 'rp-layered-peony',
      name: 'Layered Peony Bloom',
      pigment: '#94282C',
      draw(ctx, p) {
        // Ruffled double-tier royal peony in oxblood and antique gold
        withRadialSymmetry(ctx, 8, () => {
          ctx.fillStyle = p.inkSecondary;
          dot(ctx, 0, -0.5, 0.34);
        });
        withRadialSymmetry(ctx, 6, () => {
          ctx.fillStyle = p.tileFace;
          dot(ctx, 0, -0.28, 0.22);
          ctx.fillStyle = p.inkSecondary;
          dot(ctx, 0, -0.26, 0.16);
        }, Math.PI / 6);
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0, 0.2);
      },
    },
    {
      id: 'rp-silk-tassel',
      name: 'Silk Pendant Tassel',
      pigment: '#94282C',
      draw(ctx, p) {
        // Jade bead suspended on a cord with flaring silk skirt
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0, -0.44);
        ctx.stroke();

        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.34, 0.2);

        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(-0.18, -0.14, 0.36, 0.16);

        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.16, 0.02);
        ctx.lineTo(0.16, 0.02);
        ctx.lineTo(0.42, 0.84);
        ctx.lineTo(-0.42, 0.84);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.045;
        for (const x of [-0.14, 0, 0.14]) {
          ctx.beginPath();
          ctx.moveTo(x * 0.5, 0.08);
          ctx.lineTo(x * 1.4, 0.82);
          ctx.stroke();
        }
      },
    },
    {
      id: 'rp-river-sampan',
      name: 'River Sampan',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Low flat-bottomed skiff with arched woven canopy and pole
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.88, 0.26);
        ctx.lineTo(0.88, 0.26);
        ctx.lineTo(0.58, 0.56);
        ctx.lineTo(-0.58, 0.56);
        ctx.closePath();
        ctx.fill();

        // Arched canopy
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.arc(-0.08, 0.26, 0.42, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();

        // Oar pole
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0.36, -0.46);
        ctx.lineTo(0.76, 0.72);
        ctx.stroke();

        // Waterline
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.74, 0.74);
        ctx.lineTo(0.74, 0.74);
        ctx.stroke();
      },
    },
    {
      id: 'rp-ribboned-scroll',
      name: 'Ribboned Scroll',
      pigment: '#B98928',
      draw(ctx, p) {
        // Rolled calligraphy scroll with jade roller knobs and tied crimson sash
        ctx.save();
        ctx.rotate(-0.52);
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.76, -0.24, 1.52, 0.48);

        // Jade roller endcaps
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.9, -0.14, 0.14, 0.28);
        ctx.fillRect(0.76, -0.14, 0.14, 0.28);

        // Gilded trim stripes
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(-0.62, -0.24, 0.1, 0.48);
        ctx.fillRect(0.52, -0.24, 0.1, 0.48);

        // Tied oxblood ribbon
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.1, -0.28, 0.2, 0.56);
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0.24);
        ctx.lineTo(-0.24, 0.62);
        ctx.moveTo(0, 0.24);
        ctx.lineTo(0.24, 0.62);
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      id: 'rp-plum-triad',
      name: 'Plum-Blossom Triad',
      pigment: '#94282C',
      draw(ctx, p) {
        // Three five-petal winter plum flowers arranged in a tight triad
        const centers: Array<[number, number, string]> = [
          [0, -0.4, p.inkSecondary],
          [-0.4, 0.34, p.inkPrimary],
          [0.4, 0.34, p.inkAccent],
        ];
        for (const [cx, cy, col] of centers) {
          ctx.save();
          ctx.translate(cx, cy);
          withRadialSymmetry(ctx, 5, () => {
            ctx.fillStyle = col;
            dot(ctx, 0, -0.2, 0.16);
          });
          ctx.fillStyle = p.inkMuted;
          dot(ctx, 0, 0, 0.1);
          ctx.restore();
        }
      },
    },
    {
      id: 'rp-silk-parasol',
      name: 'Ribbed Silk Parasol',
      pigment: '#94282C',
      draw(ctx, p) {
        // Open arched oiled-silk parasol with bamboo ribs and curved handle
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(0, -0.82);
        ctx.lineTo(0, 0.66);
        ctx.arc(0.14, 0.66, 0.14, Math.PI, 0, true);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.86, 0.04);
        ctx.quadraticCurveTo(0, -0.96, 0.86, 0.04);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.05;
        for (const x of [-0.52, -0.22, 0.22, 0.52]) {
          ctx.beginPath();
          ctx.moveTo(0, -0.58);
          ctx.lineTo(x, 0.04);
          ctx.stroke();
        }
      },
    },
    {
      id: 'rp-tripod-burner',
      name: 'Tripod Incense Burner',
      pigment: '#B98928',
      draw(ctx, p) {
        // Ceremonial bronze ding censer with twin upright loop ears and three legs
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.085;
        ring(ctx, -0.42, -0.44, 0.16);
        ring(ctx, 0.42, -0.44, 0.16);

        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.62, -0.26);
        ctx.lineTo(0.62, -0.26);
        ctx.bezierCurveTo(0.66, 0.36, 0.34, 0.48, 0, 0.48);
        ctx.bezierCurveTo(-0.34, 0.48, -0.66, 0.36, -0.62, -0.26);
        ctx.closePath();
        ctx.fill();

        // Three sturdy legs
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.48, 0.36, 0.15, 0.46);
        ctx.fillRect(-0.075, 0.42, 0.15, 0.4);
        ctx.fillRect(0.33, 0.36, 0.15, 0.46);

        // Fret stripe
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(-0.52, 0.06);
        ctx.lineTo(0.52, 0.06);
        ctx.stroke();
      },
    },
    {
      id: 'rp-forked-swallow',
      name: 'Fork-Tailed Swallow',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Sweeping cobalt barn swallow in banked flight
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(0, -0.58);
        ctx.quadraticCurveTo(0.18, -0.24, 0.88, -0.34);
        ctx.quadraticCurveTo(0.46, 0.08, 0.14, 0.14);
        ctx.lineTo(0.42, 0.84);
        ctx.lineTo(0, 0.42);
        ctx.lineTo(-0.42, 0.84);
        ctx.lineTo(-0.14, 0.14);
        ctx.quadraticCurveTo(-0.46, 0.08, -0.88, -0.34);
        ctx.quadraticCurveTo(-0.18, -0.24, 0, -0.58);
        ctx.closePath();
        ctx.fill();

        // Warm throat patch
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.22, 0.14);
      },
    },
    {
      id: 'rp-persimmon-crown',
      name: 'Persimmon Crown',
      pigment: '#94282C',
      draw(ctx, p) {
        // Plump four-lobed autumn persimmon topped with a jade star calyx
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.ellipse(0, 0.14, 0.72, 0.62, 0, 0, Math.PI * 2);
        ctx.fill();

        // Four-leaf jade calyx
        ctx.fillStyle = p.inkAccent;
        withRadialSymmetry(ctx, 4, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.44);
          ctx.lineTo(0.16, -0.56);
          ctx.lineTo(0, -0.86);
          ctx.lineTo(-0.16, -0.56);
          ctx.closePath();
          ctx.fill();
        }, Math.PI / 4);

        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, -0.44, 0.12);
      },
    },
    {
      id: 'rp-butterfly-crest',
      name: 'Gilded Butterfly Crest',
      pigment: '#B98928',
      draw(ctx, p) {
        // Symmetrical porcelain swallowtail butterfly with cobalt wing eyes
        for (const s of [-1, 1]) {
          // Upper wing
          ctx.fillStyle = p.inkMuted;
          ctx.beginPath();
          ctx.moveTo(0, -0.1);
          ctx.bezierCurveTo(s * 0.32, -0.82, s * 0.94, -0.68, s * 0.8, -0.04);
          ctx.quadraticCurveTo(s * 0.56, 0.18, 0, 0.12);
          ctx.closePath();
          ctx.fill();

          // Lower wing
          ctx.fillStyle = p.inkPrimary;
          ctx.beginPath();
          ctx.moveTo(0, 0.1);
          ctx.bezierCurveTo(s * 0.68, 0.14, s * 0.72, 0.74, s * 0.24, 0.78);
          ctx.quadraticCurveTo(s * 0.06, 0.64, 0, 0.32);
          ctx.closePath();
          ctx.fill();

          // Wing ocellus dot
          ctx.fillStyle = p.tileFace;
          dot(ctx, s * 0.48, -0.26, 0.12);
          ctx.fillStyle = p.inkSecondary;
          dot(ctx, s * 0.48, -0.26, 0.06);
        }

        // Body & antennae
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.06, -0.36, 0.12, 0.84);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(0, -0.34);
        ctx.quadraticCurveTo(-0.18, -0.66, -0.32, -0.74);
        ctx.moveTo(0, -0.34);
        ctx.quadraticCurveTo(0.18, -0.66, 0.32, -0.74);
        ctx.stroke();
      },
    },
    {
      id: 'rp-baluster-vase',
      name: 'Baluster Vase',
      pigment: '#1E4074',
      draw(ctx, p) {
        // Tall meiping-style flared-lip porcelain vase with oxblood shoulder ring
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.34, -0.84);
        ctx.lineTo(0.34, -0.84);
        ctx.quadraticCurveTo(0.18, -0.62, 0.22, -0.44);
        ctx.bezierCurveTo(0.64, -0.24, 0.52, 0.34, 0.32, 0.72);
        ctx.lineTo(0.4, 0.84);
        ctx.lineTo(-0.4, 0.84);
        ctx.lineTo(-0.32, 0.72);
        ctx.bezierCurveTo(-0.52, 0.34, -0.64, -0.24, -0.22, -0.44);
        ctx.quadraticCurveTo(-0.18, -0.62, -0.34, -0.84);
        ctx.closePath();
        ctx.fill();

        // Oxblood collar & jade belly reserve
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.24, -0.46, 0.48, 0.14);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0.12, 0.24);
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0.12, 0.13);
      },
    },
  ],
};
