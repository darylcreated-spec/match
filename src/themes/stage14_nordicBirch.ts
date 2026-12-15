import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  regularPolygonPath,
  ring,
  starPolygonPath,
  withRadialSymmetry,
} from './motifHelpers';

export const stage14NordicBirch: StageTheme = {
  id: 14,
  slug: 'nordic-birch',
  name: 'Nordic Birch',
  subtitle: 'Flash glance · bentwood & fjord folk prints',
  cols: 6,
  rows: 6,
  pairCount: 18,
  mechanic: 'flash-glance',
  flashDurationMs: 4500,
  grainDesk: 'linen',
  grainTray: 'walnut',
  grainBack: 'walnut',
  grainFace: 'washi',
  palette: {
    deskBg: '#EFECE6',
    deskVignette: 'rgba(58, 72, 86, 0.14)',
    trayOuter: '#D7C4A5',
    trayBevelLight: 'rgba(255, 252, 244, 0.5)',
    trayBevelDark: 'rgba(116, 94, 64, 0.28)',
    trayInner: '#E5D8C2',
    socketFill: '#D7C9B0',
    socketStroke: 'rgba(72, 86, 98, 0.25)',
    tileEdge: '#C7AF8B',
    tileEdgeShade: '#967F5C',
    tileBack: '#304C64',
    tileBackRelief: 'rgba(232, 240, 246, 0.19)',
    tileBackBorder: '#1E3345',
    tileFace: '#FAF8F3',
    tileFaceBorder: '#D4CCBC',
    inkPrimary: '#24425C',
    inkSecondary: '#B83C32',
    inkAccent: '#365E4B',
    inkMuted: '#C48E28',
    matchGold: '#C68E1E',
    coordInk: 'rgba(78, 66, 48, 0.6)',
    hudBg: '#EFECE6',
    hudSurface: '#E5E0D6',
    hudCard: '#FAF8F3',
    hudBorder: '#CFC7B8',
    hudInk: '#1D2936',
    hudMuted: '#5C6976',
    hudAccent: '#B83C32',
    themeColor: '#EFECE6',
  },
  acoustics: {
    clickFreq: 1540,
    clickQ: 1.9,
    bodyFreq: 192,
    bodyDecay: 0.062,
    tuckFreq: 142,
    brightness: 0.88,
    chordRoot: 329.63,
    material: 'wood',
  },
  drawBackRelief(ctx, p) {
    // Selbu-inspired Nordic eight-petal winter star
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    withRadialSymmetry(ctx, 8, () => {
      ctx.beginPath();
      ctx.moveTo(0, -0.2);
      ctx.lineTo(0, -0.76);
      ctx.stroke();
    });
    ring(ctx, 0, 0, 0.26);
  },
  motifs: [
    {
      id: 'nb-selbu-star',
      name: 'Selbu Knit Star',
      pigment: '#24425C',
      draw(ctx, p) {
        // Classic Norwegian 8-point knitted diamond rosette
        ctx.fillStyle = p.inkPrimary;
        withRadialSymmetry(ctx, 8, (i) => {
          ctx.fillStyle = i % 2 === 0 ? p.inkPrimary : p.inkSecondary;
          ctx.beginPath();
          ctx.moveTo(0, -0.24);
          ctx.lineTo(0.14, -0.56);
          ctx.lineTo(0, -0.88);
          ctx.lineTo(-0.14, -0.56);
          ctx.closePath();
          ctx.fill();
        });
        ctx.fillStyle = p.inkMuted;
        regularPolygonPath(ctx, 4, 0.24, -Math.PI / 2);
        ctx.fill();
      },
    },
    {
      id: 'nb-dala-horse',
      name: 'Carved Dala Horse',
      pigment: '#B83C32',
      draw(ctx, p) {
        // Iconic Swedish folk painted wooden horse silhouette
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.62, 0.78);
        ctx.lineTo(-0.56, 0.14);
        ctx.lineTo(-0.74, -0.02);
        ctx.lineTo(-0.52, -0.24);
        ctx.lineTo(0.16, -0.22);
        ctx.lineTo(0.32, -0.78);
        ctx.lineTo(0.56, -0.78);
        ctx.lineTo(0.76, -0.56);
        ctx.lineTo(0.58, -0.44);
        ctx.lineTo(0.46, 0.14);
        ctx.lineTo(0.56, 0.78);
        ctx.lineTo(0.34, 0.78);
        ctx.lineTo(0.24, 0.26);
        ctx.lineTo(-0.28, 0.26);
        ctx.lineTo(-0.38, 0.78);
        ctx.closePath();
        ctx.fill();

        // Painted folk saddle arch
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.arc(-0.08, -0.2, 0.26, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.inkMuted;
        dot(ctx, -0.08, -0.08, 0.08);
      },
    },
    {
      id: 'nb-spruce-tree',
      name: 'Winter Spruce',
      pigment: '#365E4B',
      draw(ctx, p) {
        // Three-tiered triangular Scandinavian evergreen on timber trunk
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.12, 0.46, 0.24, 0.38);

        ctx.fillStyle = p.inkAccent;
        const tiers: Array<[number, number, number]> = [
          [-0.86, -0.22, 0.44],
          [-0.44, 0.16, 0.64],
          [-0.04, 0.56, 0.82],
        ];
        for (const [top, bot, halfW] of tiers) {
          ctx.beginPath();
          ctx.moveTo(0, top);
          ctx.lineTo(halfW, bot);
          ctx.lineTo(-halfW, bot);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.34, 0.08);
        dot(ctx, -0.22, 0.34, 0.08);
        dot(ctx, 0.22, 0.34, 0.08);
      },
    },
    {
      id: 'nb-fjord-cabin',
      name: 'Timber Boathouse',
      pigment: '#B83C32',
      draw(ctx, p) {
        // Steep-gabled red wooden naust boathouse over fjord waterlines
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, -0.78);
        ctx.lineTo(0.76, -0.14);
        ctx.lineTo(0.64, -0.14);
        ctx.lineTo(0.64, 0.54);
        ctx.lineTo(-0.64, 0.54);
        ctx.lineTo(-0.64, -0.14);
        ctx.lineTo(-0.76, -0.14);
        ctx.closePath();
        ctx.fill();

        // White trim door & loft window
        ctx.fillStyle = p.tileFace;
        ctx.fillRect(-0.22, 0.04, 0.44, 0.5);
        dot(ctx, 0, -0.34, 0.13);

        // Fjord waves
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.84, 0.74);
        ctx.lineTo(0.84, 0.74);
        ctx.stroke();
      },
    },
    {
      id: 'nb-birch-leaf',
      name: 'Silver Birch Leaf',
      pigment: '#365E4B',
      draw(ctx, p) {
        // Crisp serrated diamond-ovate birch leaf with diagonal veins
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.bezierCurveTo(0.68, -0.28, 0.74, 0.42, 0, 0.64);
        ctx.bezierCurveTo(-0.74, 0.42, -0.68, -0.28, 0, -0.84);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(0, -0.68);
        ctx.lineTo(0, 0.6);
        for (const y of [-0.26, 0.06, 0.34]) {
          ctx.moveTo(0, y);
          ctx.lineTo(-0.34, y - 0.18);
          ctx.moveTo(0, y);
          ctx.lineTo(0.34, y - 0.18);
        }
        ctx.stroke();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(0, 0.62);
        ctx.lineTo(0, 0.88);
        ctx.stroke();
      },
    },
    {
      id: 'nb-lingonberry-cluster',
      name: 'Lingonberry Sprig',
      pigment: '#B83C32',
      draw(ctx, p) {
        // Curved twig with paired green boxwood leaves and 4 scarlet berries
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.72, 0.64);
        ctx.quadraticCurveTo(0, 0.22, 0.66, -0.46);
        ctx.stroke();

        ctx.fillStyle = p.inkAccent;
        for (const [x, y, ang] of [
          [-0.24, 0.34, -0.9],
          [0.14, 0.06, 0.9],
          [-0.08, -0.02, -0.8],
        ]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          petalPath(ctx, 0.42, 0.18, 0);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.42, -0.58, 0.15);
        dot(ctx, 0.66, -0.32, 0.15);
        dot(ctx, 0.36, -0.24, 0.15);
        dot(ctx, 0.68, -0.62, 0.13);
      },
    },
    {
      id: 'nb-longship-prow',
      name: 'Drakkar Sail',
      pigment: '#24425C',
      draw(ctx, p) {
        // Striped square Norse sail billowing above a curved clinker hull
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.56, -0.74, 1.12, 0.78);
        ctx.fillStyle = p.tileFace;
        ctx.fillRect(-0.28, -0.74, 0.28, 0.78);
        ctx.fillRect(0.28, -0.74, 0.28, 0.78);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.strokeRect(-0.56, -0.74, 1.12, 0.78);

        // Hull
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.86, 0.22);
        ctx.quadraticCurveTo(0, 0.86, 0.86, 0.22);
        ctx.lineTo(0.64, 0.42);
        ctx.lineTo(-0.64, 0.42);
        ctx.closePath();
        ctx.fill();

        // Shields along gunwale
        ctx.fillStyle = p.inkMuted;
        for (const x of [-0.36, 0, 0.36]) {
          dot(ctx, x, 0.4, 0.11);
        }
      },
    },
    {
      id: 'nb-snowflake-crystal',
      name: 'Hexagonal Frost Crystal',
      pigment: '#24425C',
      draw(ctx, p) {
        // Six-branched Nordic geometric frost star with chevron barbs
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        withRadialSymmetry(ctx, 6, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.18);
          ctx.lineTo(0, -0.86);
          ctx.moveTo(-0.18, -0.58);
          ctx.lineTo(0, -0.72);
          ctx.lineTo(0.18, -0.58);
          ctx.stroke();
        });
        ctx.fillStyle = p.inkMuted;
        regularPolygonPath(ctx, 6, 0.22, -Math.PI / 2);
        ctx.fill();
      },
    },
    {
      id: 'nb-wool-mitten',
      name: 'Knit Mitten',
      pigment: '#B83C32',
      draw(ctx, p) {
        // Scandinavian knit winter mitten with cuff stripe and thumb
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.roundRect(-0.4, -0.82, 0.68, 1.24, 0.34);
        ctx.fill();

        // Thumb
        ctx.beginPath();
        ctx.roundRect(0.18, -0.16, 0.42, 0.26, 0.13);
        ctx.fill();

        // Ribbed cuff
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.42, 0.42, 0.72, 0.36);

        // Cream Nordic star on palm
        ctx.fillStyle = p.tileFace;
        starPolygonPath(ctx, 4, 0.24, 0.08, -Math.PI / 2, -0.06, -0.26);
        ctx.fill();
      },
    },
    {
      id: 'nb-wooden-kuksa',
      name: 'Birch Kuksa Cup',
      pigment: '#C48E28',
      draw(ctx, p) {
        // Carved Sami burlwood drinking cup with dual finger-loop handle
        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.8, -0.28);
        ctx.lineTo(0.46, -0.28);
        ctx.bezierCurveTo(0.46, 0.44, 0.18, 0.64, -0.17, 0.64);
        ctx.bezierCurveTo(-0.52, 0.64, -0.8, 0.44, -0.8, -0.28);
        ctx.closePath();
        ctx.fill();

        // Handle loop
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.13;
        ring(ctx, 0.6, 0.04, 0.22);

        // Carved rim band
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(-0.8, -0.28);
        ctx.lineTo(0.46, -0.28);
        ctx.stroke();
      },
    },
    {
      id: 'nb-reindeer-tracks',
      name: 'Carved Reindeer Horn',
      pigment: '#24425C',
      draw(ctx, p) {
        // Stylized Nordic folk reindeer head silhouette with sweeping antlers
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.34, 0.82);
        ctx.lineTo(-0.26, 0.08);
        ctx.lineTo(0.32, 0.14);
        ctx.lineTo(0.42, 0.32);
        ctx.lineTo(0.06, 0.44);
        ctx.lineTo(0.08, 0.82);
        ctx.closePath();
        ctx.fill();

        // Sweeping branching rack
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.18, 0.08);
        ctx.quadraticCurveTo(-0.56, -0.44, -0.22, -0.84);
        ctx.moveTo(-0.36, -0.28);
        ctx.lineTo(-0.74, -0.44);
        ctx.moveTo(-0.1, 0.04);
        ctx.quadraticCurveTo(0.18, -0.5, 0.62, -0.78);
        ctx.moveTo(0.14, -0.34);
        ctx.lineTo(0.56, -0.32);
        ctx.stroke();
      },
    },
    {
      id: 'nb-fjord-mountain',
      name: 'Twin Fjord Peaks',
      pigment: '#24425C',
      draw(ctx, p) {
        // Two steep angular alpine peaks reflecting in calm water
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.88, 0.24);
        ctx.lineTo(-0.32, -0.72);
        ctx.lineTo(0.18, 0.24);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.14, 0.24);
        ctx.lineTo(0.4, -0.52);
        ctx.lineTo(0.88, 0.24);
        ctx.closePath();
        ctx.fill();

        // Pale sun & reflection bars
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0.44, -0.68, 0.14);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.moveTo(-0.78, 0.48);
        ctx.lineTo(0.78, 0.48);
        ctx.moveTo(-0.46, 0.72);
        ctx.lineTo(0.46, 0.72);
        ctx.stroke();
      },
    },
    {
      id: 'nb-nordic-lantern',
      name: 'Candle Lantern',
      pigment: '#C48E28',
      draw(ctx, p) {
        // Glass-paned winter porch lantern with arched handle and warm flame
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.arc(0, -0.62, 0.22, Math.PI, 0, false);
        ctx.stroke();

        // Roof & base
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.56, -0.4);
        ctx.lineTo(0, -0.64);
        ctx.lineTo(0.56, -0.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-0.54, 0.64, 1.08, 0.18);

        // Glass frame
        ctx.strokeStyle = p.inkPrimary;
        ctx.strokeRect(-0.42, -0.4, 0.84, 1.04);

        // Candle & ochre flame
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.14, 0.16, 0.28, 0.48);
        ctx.fillStyle = p.inkMuted;
        petalPath(ctx, 0.36, 0.14, 0.14);
        ctx.fill();
      },
    },
    {
      id: 'nb-folk-tulip',
      name: 'Folk Painted Tulip',
      pigment: '#B83C32',
      draw(ctx, p) {
        // Symmetrical Scandinavian rosemaling tulip blossom with twin leaves
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0.04);
        ctx.lineTo(0, 0.84);
        ctx.stroke();

        ctx.fillStyle = p.inkAccent;
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(0, 0.68);
          ctx.rotate(s * 0.72);
          petalPath(ctx, 0.68, 0.16, 0);
          ctx.fill();
          ctx.restore();
        }

        // Three-pointed tulip cup
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.5, -0.64);
        ctx.lineTo(-0.18, -0.28);
        ctx.lineTo(0, -0.78);
        ctx.lineTo(0.18, -0.28);
        ctx.lineTo(0.5, -0.64);
        ctx.bezierCurveTo(0.54, 0.06, 0.24, 0.16, 0, 0.16);
        ctx.bezierCurveTo(-0.24, 0.16, -0.54, 0.06, -0.5, -0.64);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      id: 'nb-nordic-owl',
      name: 'Snowy Owl',
      pigment: '#24425C',
      draw(ctx, p) {
        // Compact folk-art perched owl with twin golden eyes and scalloped breast
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.ellipse(0, 0.08, 0.56, 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ear tufts
        ctx.beginPath();
        ctx.moveTo(-0.46, -0.44);
        ctx.lineTo(-0.54, -0.82);
        ctx.lineTo(-0.18, -0.56);
        ctx.moveTo(0.46, -0.44);
        ctx.lineTo(0.54, -0.82);
        ctx.lineTo(0.18, -0.56);
        ctx.fill();

        // Eyes & beak
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.22, -0.22, 0.17);
        dot(ctx, 0.22, -0.22, 0.17);
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.22, -0.22, 0.075);
        dot(ctx, 0.22, -0.22, 0.075);

        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.09, -0.04);
        ctx.lineTo(0.09, -0.04);
        ctx.lineTo(0, 0.14);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      id: 'nb-birch-basket',
      name: 'Woven Birch Basket',
      pigment: '#C48E28',
      draw(ctx, p) {
        // Diagonal plait-woven basket with arched bentwood handle
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.arc(0, -0.1, 0.54, Math.PI, 0, false);
        ctx.stroke();

        ctx.fillStyle = p.inkMuted;
        ctx.beginPath();
        ctx.moveTo(-0.74, -0.1);
        ctx.lineTo(0.74, -0.1);
        ctx.lineTo(0.54, 0.76);
        ctx.lineTo(-0.54, 0.76);
        ctx.closePath();
        ctx.fill();

        // Cross-woven plait lines
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.05;
        for (const x of [-0.42, 0, 0.42]) {
          ctx.beginPath();
          ctx.moveTo(x - 0.22, -0.1);
          ctx.lineTo(x + 0.22, 0.76);
          ctx.moveTo(x + 0.22, -0.1);
          ctx.lineTo(x - 0.22, 0.76);
          ctx.stroke();
        }
      },
    },
    {
      id: 'nb-hearth-kettle',
      name: 'Copper Coffee Kettle',
      pigment: '#B83C32',
      draw(ctx, p) {
        // Tapered Scandinavian campfire kettle with long curved spout
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.34, -0.34);
        ctx.lineTo(0.34, -0.34);
        ctx.lineTo(0.54, 0.68);
        ctx.lineTo(-0.54, 0.68);
        ctx.closePath();
        ctx.fill();

        // Lid knob & bail handle
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, -0.46, 0.12);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.arc(0, -0.34, 0.46, Math.PI * 1.05, -Math.PI * 0.05, false);
        ctx.stroke();

        // Spout
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.1;
        ctx.beginPath();
        ctx.moveTo(0.4, 0.36);
        ctx.lineTo(0.84, -0.18);
        ctx.stroke();
      },
    },
    {
      id: 'nb-crossed-skis',
      name: 'Timber Skis',
      pigment: '#365E4B',
      draw(ctx, p) {
        // Pair of crossed upturned wooden mountain skis
        for (const [ang, col] of [
          [-0.58, p.inkAccent],
          [0.58, p.inkPrimary],
        ] as const) {
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(0, -0.9);
          ctx.lineTo(0.13, -0.62);
          ctx.lineTo(0.13, 0.84);
          ctx.lineTo(-0.13, 0.84);
          ctx.lineTo(-0.13, -0.62);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.06, 0.14);
      },
    },
  ],
};
