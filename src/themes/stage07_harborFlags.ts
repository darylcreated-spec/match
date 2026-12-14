import type { StageTheme } from '../types/game';
import { dot, ring, starPolygonPath, withRadialSymmetry } from './motifHelpers';

export const stage07HarborFlags: StageTheme = {
  id: 7,
  slug: 'harbor-flags',
  name: 'Harbor Flags & Brass',
  subtitle: 'Weathered teak & maritime cartography',
  cols: 4,
  rows: 6,
  pairCount: 12,
  grainDesk: 'linen',
  grainTray: 'teak',
  grainBack: 'slate',
  grainFace: 'linen',
  palette: {
    deskBg: '#EDE9DF',
    deskVignette: 'rgba(54, 66, 82, 0.14)',
    trayOuter: '#7A5B40',
    trayBevelLight: 'rgba(232, 198, 138, 0.34)',
    trayBevelDark: 'rgba(34, 22, 12, 0.38)',
    trayInner: '#5E4632',
    socketFill: '#4F3B2A',
    socketStroke: 'rgba(218, 188, 126, 0.25)',
    tileEdge: '#C79B42',
    tileEdgeShade: '#8E6922',
    tileBack: '#1B2D47',
    tileBackRelief: 'rgba(220, 232, 246, 0.17)',
    tileBackBorder: '#101D30',
    tileFace: '#FAF8F2',
    tileFaceBorder: '#D2CCC0',
    inkPrimary: '#1A3152',
    inkSecondary: '#CC432E',
    inkAccent: '#C99022',
    inkMuted: '#4C6478',
    matchGold: '#C99022',
    coordInk: 'rgba(238, 214, 168, 0.68)',
    hudBg: '#EDE9DF',
    hudSurface: '#E2DDD1',
    hudCard: '#FAF8F2',
    hudBorder: '#CFC8B8',
    hudInk: '#172335',
    hudMuted: '#586475',
    hudAccent: '#CC432E',
    themeColor: '#EDE9DF',
  },
  acoustics: {
    clickFreq: 1980,
    clickQ: 2.3,
    bodyFreq: 205,
    bodyDecay: 0.072,
    tuckFreq: 152,
    brightness: 0.96,
    chordRoot: 349.23,
    material: 'brass',
  },
  drawBackRelief(ctx, p) {
    // Subdued signal-flag X diagonal & porthole ring
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.065;
    ring(ctx, 0, 0, 0.72);
    ctx.beginPath();
    ctx.moveTo(-0.5, -0.5);
    ctx.lineTo(0.5, 0.5);
    ctx.moveTo(0.5, -0.5);
    ctx.lineTo(-0.5, 0.5);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'hf-fluked-anchor',
      name: 'Fluked Anchor',
      pigment: '#1A3152',
      draw(ctx, p) {
        // Classic fouled-free maritime anchor with brass ring
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.085;
        ring(ctx, 0, -0.68, 0.16);

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.moveTo(0, -0.52);
        ctx.lineTo(0, 0.76);
        ctx.moveTo(-0.42, -0.3);
        ctx.lineTo(0.42, -0.3);
        ctx.stroke();

        // Curved arms
        ctx.beginPath();
        ctx.arc(0, 0.08, 0.68, Math.PI * 0.16, Math.PI * 0.84, false);
        ctx.stroke();

        // Pointed flukes
        ctx.fillStyle = p.inkSecondary;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.64, 0.34);
          ctx.lineTo(s * 0.78, 0.14);
          ctx.lineTo(s * 0.46, 0.26);
          ctx.closePath();
          ctx.fill();
        }
      },
    },
    {
      id: 'hf-helm-wheel',
      name: 'Helm Wheel',
      pigment: '#C99022',
      draw(ctx, p) {
        // Eight-spoke ship helm with turned handles
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        withRadialSymmetry(ctx, 8, () => {
          ctx.beginPath();
          ctx.moveTo(0, -0.2);
          ctx.lineTo(0, -0.88);
          ctx.stroke();
        });
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.12;
        ring(ctx, 0, 0, 0.58);
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.22);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.08);
      },
    },
    {
      id: 'hf-lighthouse-tower',
      name: 'Lighthouse Tower',
      pigment: '#CC432E',
      draw(ctx, p) {
        // Tapered striped coastal lighthouse with lantern cupola
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.38, 0.82);
        ctx.lineTo(-0.22, -0.44);
        ctx.lineTo(0.22, -0.44);
        ctx.lineTo(0.38, 0.82);
        ctx.closePath();
        ctx.fill();

        // Vermilion daymark band
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.31, 0.24);
        ctx.lineTo(-0.26, -0.14);
        ctx.lineTo(0.26, -0.14);
        ctx.lineTo(0.31, 0.24);
        ctx.closePath();
        ctx.fill();

        // Gallery & cupola
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.32, -0.5, 0.64, 0.1);
        ctx.fillRect(-0.18, -0.72, 0.36, 0.22);
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.22, -0.72);
        ctx.lineTo(0, -0.9);
        ctx.lineTo(0.22, -0.72);
        ctx.closePath();
        ctx.fill();

        // Light beam rays (clean geometric lines)
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.055;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.32, -0.62);
          ctx.lineTo(s * 0.78, -0.72);
          ctx.moveTo(s * 0.32, -0.56);
          ctx.lineTo(s * 0.78, -0.48);
          ctx.stroke();
        }
      },
    },
    {
      id: 'hf-reef-knot',
      name: 'Reef Knot',
      pigment: '#4C6478',
      draw(ctx, p) {
        // Interlocked horizontal square knot bights
        ctx.lineWidth = 0.14;
        ctx.strokeStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.84, -0.26);
        ctx.lineTo(-0.12, -0.26);
        ctx.arc(-0.12, 0, 0.26, -Math.PI / 2, Math.PI / 2, false);
        ctx.lineTo(-0.84, 0.26);
        ctx.stroke();

        ctx.strokeStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0.84, -0.26);
        ctx.lineTo(0.12, -0.26);
        ctx.arc(0.12, 0, 0.26, -Math.PI / 2, Math.PI / 2, true);
        ctx.lineTo(0.84, 0.26);
        ctx.stroke();
      },
    },
    {
      id: 'hf-brass-spyglass',
      name: 'Brass Spyglass',
      pigment: '#C99022',
      draw(ctx, p) {
        // Diagonal 3-stage telescoping spyglass
        ctx.save();
        ctx.rotate(-Math.PI / 4);
        // Leather barrel
        ctx.fillStyle = p.inkPrimary;
        ctx.fillRect(-0.86, -0.22, 0.76, 0.44);
        // Mid brass drawtube
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.1, -0.17, 0.52, 0.34);
        // Eyepiece drawtube
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(0.42, -0.12, 0.4, 0.24);
        // Brass collar rings
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.88, -0.26, 0.12, 0.52);
        ctx.fillRect(-0.14, -0.24, 0.1, 0.48);
        ctx.restore();
      },
    },
    {
      id: 'hf-coiled-hawser',
      name: 'Coiled Hawser',
      pigment: '#1A3152',
      draw(ctx, p) {
        // Tight deck-coiled rope spiral with whipped ends
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        const turns = 3.2;
        const steps = 90;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const a = t * Math.PI * 2 * turns;
          const r = 0.14 + t * 0.7;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.14, 0, 0.09);
      },
    },
    {
      id: 'hf-twin-pennants',
      name: 'Twin Signal Pennants',
      pigment: '#CC432E',
      draw(ctx, p) {
        // Vertical halyard flying two distinct maritime signal pennants
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.62, -0.86);
        ctx.lineTo(-0.62, 0.86);
        ctx.stroke();

        // Top vermilion tapered pennant
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.56, -0.76);
        ctx.lineTo(0.84, -0.44);
        ctx.lineTo(-0.56, -0.12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.22, -0.44, 0.12);

        // Lower swallowtail burgee
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.56, 0.08);
        ctx.lineTo(0.8, 0.08);
        ctx.lineTo(0.46, 0.4);
        ctx.lineTo(0.8, 0.72);
        ctx.lineTo(-0.56, 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.56, 0.32, 0.84, 0.16);
      },
    },
    {
      id: 'hf-channel-buoy',
      name: 'Channel Buoy',
      pigment: '#CC432E',
      draw(ctx, p) {
        // Floating conical nun buoy with steel cage topmark and waterline
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.48, 0.48);
        ctx.lineTo(-0.38, -0.06);
        ctx.lineTo(0, -0.78);
        ctx.lineTo(0.38, -0.06);
        ctx.lineTo(0.48, 0.48);
        ctx.closePath();
        ctx.fill();

        // White hull stripe
        ctx.fillStyle = p.tileFace;
        ctx.fillRect(-0.34, 0.06, 0.68, 0.16);

        // Top beacon disc
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, -0.8, 0.12);

        // Waterline waves
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.84, 0.62);
        ctx.quadraticCurveTo(-0.42, 0.42, 0, 0.62);
        ctx.quadraticCurveTo(0.42, 0.82, 0.84, 0.62);
        ctx.stroke();
      },
    },
    {
      id: 'hf-ship-bell',
      name: 'Ship Bell',
      pigment: '#C99022',
      draw(ctx, p) {
        // Cast brass ship's bell with lanyard crown and clapper
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.18, -0.62);
        ctx.lineTo(0.18, -0.62);
        ctx.bezierCurveTo(0.42, -0.44, 0.46, 0.22, 0.72, 0.56);
        ctx.lineTo(-0.72, 0.56);
        ctx.bezierCurveTo(-0.46, 0.22, -0.42, -0.44, -0.18, -0.62);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ring(ctx, 0, -0.74, 0.12);

        // Sound bow band & clapper
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.56, 0.34);
        ctx.lineTo(0.56, 0.34);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0.68, 0.14);
      },
    },
    {
      id: 'hf-crossed-oars',
      name: 'Crossed Oars',
      pigment: '#1A3152',
      draw(ctx, p) {
        // Pair of crossed rowing sculls with vermilion painted blades
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.rotate(s * 0.72);
          // Loom shaft
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.085;
          ctx.beginPath();
          ctx.moveTo(0, -0.84);
          ctx.lineTo(0, 0.46);
          ctx.stroke();
          // Blade
          ctx.fillStyle = s === 1 ? p.inkSecondary : p.inkAccent;
          ctx.beginPath();
          ctx.moveTo(-0.06, 0.24);
          ctx.lineTo(0.06, 0.24);
          ctx.lineTo(0.16, 0.84);
          ctx.quadraticCurveTo(0, 0.94, -0.16, 0.84);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.12);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, 0, 0.12);
      },
    },
    {
      id: 'hf-whale-fluke',
      name: 'Whale Fluke',
      pigment: '#4C6478',
      draw(ctx, p) {
        // Sounding tail fluke rising above twin horizon lines
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.moveTo(-0.18, 0.56);
        ctx.quadraticCurveTo(-0.18, 0.06, -0.86, -0.34);
        ctx.quadraticCurveTo(-0.4, -0.64, 0, -0.22);
        ctx.quadraticCurveTo(0.4, -0.64, 0.86, -0.34);
        ctx.quadraticCurveTo(0.18, 0.06, 0.18, 0.56);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.84, 0.62);
        ctx.lineTo(0.84, 0.62);
        ctx.moveTo(-0.56, 0.82);
        ctx.lineTo(0.56, 0.82);
        ctx.stroke();
      },
    },
    {
      id: 'hf-wind-rose',
      name: 'Wind Rose',
      pigment: '#1A3152',
      draw(ctx, p) {
        // 8-point cartographic rhumb rose with bold north pointer
        starPolygonPath(ctx, 8, 0.84, 0.28, -Math.PI / 2);
        ctx.fillStyle = p.inkPrimary;
        ctx.fill();

        // Highlight North spearhead in vermilion
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, -0.9);
        ctx.lineTo(0.18, -0.28);
        ctx.lineTo(0, 0);
        ctx.lineTo(-0.18, -0.28);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.2);
        ctx.fillStyle = p.inkAccent;
        dot(ctx, 0, 0, 0.1);
      },
    },
  ],
};
