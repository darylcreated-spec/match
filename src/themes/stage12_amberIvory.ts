import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  regularPolygonPath,
  ring,
  withRadialSymmetry,
} from './motifHelpers';

export const stage12AmberIvory: StageTheme = {
  id: 12,
  slug: 'amber-ivory',
  name: 'Amber & Ivory',
  subtitle: 'Flash glance · Baltic amber & scrimshaw',
  cols: 4,
  rows: 6,
  pairCount: 12,
  mechanic: 'flash-glance',
  flashDurationMs: 3600,
  grainDesk: 'linen',
  grainTray: 'teak',
  grainBack: 'porcelain',
  grainFace: 'vellum',
  palette: {
    deskBg: '#F2EBE0',
    deskVignette: 'rgba(120, 82, 34, 0.16)',
    trayOuter: '#7A5434',
    trayBevelLight: 'rgba(246, 214, 152, 0.36)',
    trayBevelDark: 'rgba(34, 20, 10, 0.42)',
    trayInner: '#593D26',
    socketFill: '#47301E',
    socketStroke: 'rgba(232, 196, 134, 0.25)',
    tileEdge: '#E5DBC7',
    tileEdgeShade: '#B6A88E',
    tileBack: '#8D4B16',
    tileBackRelief: 'rgba(255, 228, 172, 0.24)',
    tileBackBorder: '#5E2E0A',
    tileFace: '#FCF8EE',
    tileFaceBorder: '#D8CCB4',
    inkPrimary: '#472B16',
    inkSecondary: '#C27419',
    inkAccent: '#7F3C20',
    inkMuted: '#8B7458',
    matchGold: '#CC8D18',
    coordInk: 'rgba(244, 220, 174, 0.68)',
    hudBg: '#F2EBE0',
    hudSurface: '#E7DDD0',
    hudCard: '#FCF8EE',
    hudBorder: '#D4C5AE',
    hudInk: '#2D1D10',
    hudMuted: '#6D5B49',
    hudAccent: '#B86A14',
    themeColor: '#F2EBE0',
  },
  acoustics: {
    clickFreq: 2550,
    clickQ: 3.0,
    bodyFreq: 275,
    bodyDecay: 0.078,
    tuckFreq: 180,
    brightness: 1.02,
    chordRoot: 349.23,
    material: 'porcelain',
  },
  drawBackRelief(ctx, p) {
    // Translucent Baltic amber faceted oval cabochon
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.065;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.56, 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.26, 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'am-honeycomb-cell',
      name: 'Honeycomb Cluster',
      pigment: '#C27419',
      draw(ctx, p) {
        // Three interlocking amber hexagonal cells
        const centers: Array<[number, number, string]> = [
          [0, -0.4, p.inkSecondary],
          [-0.36, 0.24, p.inkAccent],
          [0.36, 0.24, p.inkPrimary],
        ];
        for (const [cx, cy, col] of centers) {
          regularPolygonPath(ctx, 6, 0.42, Math.PI / 6, cx, cy);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = p.tileFace;
          ctx.lineWidth = 0.06;
          ctx.stroke();
        }
      },
    },
    {
      id: 'am-fossil-ammonite',
      name: 'Fossil Ammonite',
      pigment: '#472B16',
      draw(ctx, p) {
        // Chambered logarithmic spiral shell with radiating suture ribs
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        const steps = 80;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const a = t * Math.PI * 4.4;
          const r = 0.1 + t * 0.74;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.045;
        withRadialSymmetry(ctx, 10, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.34);
          ctx.lineTo(0, -0.78);
          ctx.stroke();
        });
      },
    },
    {
      id: 'am-resin-teardrop',
      name: 'Baltic Cabochon',
      pigment: '#C27419',
      draw(ctx, p) {
        // Suspended polished amber drop with internal gleam facet
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.bezierCurveTo(0.68, -0.2, 0.74, 0.56, 0, 0.84);
        ctx.bezierCurveTo(-0.74, 0.56, -0.68, -0.2, 0, -0.88);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.stroke();

        // Inner highlight facet
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.ellipse(-0.18, 0.12, 0.12, 0.3, -0.22, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      id: 'am-scarab-beetle',
      name: 'Carved Scarab',
      pigment: '#7F3C20',
      draw(ctx, p) {
        // Symmetrical carved oval beetle with split wingcase
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.ellipse(0, 0.14, 0.52, 0.64, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head & mandibles
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.ellipse(0, -0.58, 0.3, 0.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wingcase seam & pronotum bar
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.48, -0.14);
        ctx.lineTo(0.48, -0.14);
        ctx.moveTo(0, -0.14);
        ctx.lineTo(0, 0.76);
        ctx.stroke();

        // Six crisp legs
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        for (const s of [-1, 1]) {
          for (const y of [-0.26, 0.1, 0.44]) {
            ctx.beginPath();
            ctx.moveTo(s * 0.46, y);
            ctx.lineTo(s * 0.8, y + 0.08);
            ctx.stroke();
          }
        }
      },
    },
    {
      id: 'am-bone-comb',
      name: 'Scrimshaw Comb',
      pigment: '#472B16',
      draw(ctx, p) {
        // Curved carved ivory hair comb with pierced arch dots
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.82, -0.24);
        ctx.quadraticCurveTo(0, -0.92, 0.82, -0.24);
        ctx.lineTo(0.82, 0.04);
        ctx.lineTo(-0.82, 0.04);
        ctx.closePath();
        ctx.fill();

        // Pierced amber jewels in crown
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, -0.34, -0.26, 0.09);
        dot(ctx, 0, -0.38, 0.11);
        dot(ctx, 0.34, -0.26, 0.09);

        // Seven slender teeth
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.075;
        for (let i = -3; i <= 3; i++) {
          const x = i * 0.22;
          ctx.beginPath();
          ctx.moveTo(x, 0.04);
          ctx.lineTo(x, 0.84);
          ctx.stroke();
        }
      },
    },
    {
      id: 'am-wheat-sheaf',
      name: 'Golden Wheat Sheaf',
      pigment: '#C27419',
      draw(ctx, p) {
        // Bound bundle of bearded wheat stalks tied at waist
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        for (const ang of [-0.36, 0, 0.36]) {
          ctx.save();
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(0, 0.84);
          ctx.lineTo(0, -0.76);
          ctx.stroke();
          ctx.fillStyle = p.inkSecondary;
          petalPath(ctx, 0.36, 0.12, -0.44);
          ctx.fill();
          ctx.restore();
        }
        // Waist binding ribbon
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.34, 0.12, 0.68, 0.18);
      },
    },
    {
      id: 'am-ivory-dice',
      name: 'Carved Bone Die',
      pigment: '#472B16',
      draw(ctx, p) {
        // Isometric antique bone cube with recessed dark pips
        ctx.fillStyle = p.inkSecondary;
        regularPolygonPath(ctx, 6, 0.84, -Math.PI / 2);
        ctx.fill();

        // Top face (ivory)
        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.lineTo(0.73, -0.42);
        ctx.lineTo(0, 0);
        ctx.lineTo(-0.73, -0.42);
        ctx.closePath();
        ctx.fill();

        // Right face (deep amber)
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0.73, -0.42);
        ctx.lineTo(0.73, 0.42);
        ctx.lineTo(0, 0.84);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        regularPolygonPath(ctx, 6, 0.84, -Math.PI / 2);
        ctx.stroke();

        // Pips
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, -0.42, 0.1);
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.36, 0.16, 0.085);
        dot(ctx, -0.36, 0.44, 0.085);
        dot(ctx, 0.36, 0.24, 0.085);
      },
    },
    {
      id: 'am-nautilus-wing',
      name: 'Cicada Wing',
      pigment: '#8B7458',
      draw(ctx, p) {
        // Elongated amber-veined translucent insect wing
        ctx.save();
        ctx.rotate(-0.45);
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.88, 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.stroke();

        // Veins
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.045;
        ctx.beginPath();
        ctx.moveTo(-0.82, 0);
        ctx.lineTo(0.82, 0);
        for (const x of [-0.3, 0.1, 0.46]) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x + 0.22, -0.28);
          ctx.moveTo(x, 0);
          ctx.lineTo(x + 0.22, 0.28);
        }
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      id: 'am-antler-crown',
      name: 'Stag Antler Crown',
      pigment: '#472B16',
      draw(ctx, p) {
        // Symmetrical branching bone antlers flanking a golden sun disc
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.09;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.12, 0.72);
          ctx.quadraticCurveTo(s * 0.72, 0.34, s * 0.76, -0.58);
          ctx.moveTo(s * 0.56, 0.26);
          ctx.lineTo(s * 0.28, -0.14);
          ctx.moveTo(s * 0.68, -0.16);
          ctx.lineTo(s * 0.38, -0.54);
          ctx.stroke();
        }
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.22, 0.2);
      },
    },
    {
      id: 'am-sandglass-vessel',
      name: 'Turned Sandglass',
      pigment: '#7F3C20',
      draw(ctx, p) {
        // Wooden-capped hourglass with flowing amber sand cones
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.62, -0.84, 1.24, 0.16);
        ctx.fillRect(-0.62, 0.68, 1.24, 0.16);

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(-0.48, -0.68);
        ctx.bezierCurveTo(-0.48, -0.18, -0.08, -0.1, -0.08, 0);
        ctx.bezierCurveTo(-0.08, 0.1, -0.48, 0.18, -0.48, 0.68);
        ctx.moveTo(0.48, -0.68);
        ctx.bezierCurveTo(0.48, -0.18, 0.08, -0.1, 0.08, 0);
        ctx.bezierCurveTo(0.08, 0.1, 0.48, 0.18, 0.48, 0.68);
        ctx.stroke();

        // Amber sand piles
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.34, -0.42);
        ctx.lineTo(0.34, -0.42);
        ctx.lineTo(0, -0.06);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-0.4, 0.66);
        ctx.lineTo(0.4, 0.66);
        ctx.lineTo(0, 0.28);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      id: 'am-ivory-chess-rook',
      name: 'Carved Rook Tower',
      pigment: '#472B16',
      draw(ctx, p) {
        // Crenellated scrimshaw chess tower with amber collar band
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.56, 0.82);
        ctx.lineTo(-0.46, 0.56);
        ctx.lineTo(-0.34, -0.34);
        ctx.lineTo(-0.5, -0.48);
        ctx.lineTo(-0.5, -0.82);
        ctx.lineTo(-0.24, -0.82);
        ctx.lineTo(-0.24, -0.64);
        ctx.lineTo(-0.1, -0.64);
        ctx.lineTo(-0.1, -0.82);
        ctx.lineTo(0.1, -0.82);
        ctx.lineTo(0.1, -0.64);
        ctx.lineTo(0.24, -0.64);
        ctx.lineTo(0.24, -0.82);
        ctx.lineTo(0.5, -0.82);
        ctx.lineTo(0.5, -0.48);
        ctx.lineTo(0.34, -0.34);
        ctx.lineTo(0.46, 0.56);
        ctx.lineTo(0.56, 0.82);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.38, -0.36, 0.76, 0.16);
      },
    },
    {
      id: 'am-sun-brooch',
      name: 'Amber Sun Brooch',
      pigment: '#C27419',
      draw(ctx, p) {
        // Circular carved ivory brooch set with an amber bezel and 6 outer beads
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ring(ctx, 0, 0, 0.64);
        withRadialSymmetry(ctx, 6, () => {
          ctx.fillStyle = p.inkAccent;
          dot(ctx, 0, -0.82, 0.11);
        });
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.42);
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.12, -0.12, 0.1);
      },
    },
  ],
};
