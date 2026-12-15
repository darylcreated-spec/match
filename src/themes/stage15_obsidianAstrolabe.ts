import type { StageTheme } from '../types/game';
import {
  dot,
  petalPath,
  regularPolygonPath,
  ring,
  starPolygonPath,
  withRadialSymmetry,
} from './motifHelpers';

export const stage15ObsidianAstrolabe: StageTheme = {
  id: 15,
  slug: 'obsidian-astrolabe',
  name: 'Obsidian Astrolabe',
  subtitle: 'Flash glance + wax seals · basalt & silver star charts',
  cols: 6,
  rows: 8,
  pairCount: 24,
  mechanic: 'flash-seal',
  flashDurationMs: 4500,
  grainDesk: 'slate',
  grainTray: 'slate',
  grainBack: 'slate',
  grainFace: 'vellum',
  palette: {
    deskBg: '#E6E6E9',
    deskVignette: 'rgba(22, 26, 36, 0.2)',
    trayOuter: '#272A32',
    trayBevelLight: 'rgba(208, 214, 226, 0.24)',
    trayBevelDark: 'rgba(8, 10, 14, 0.56)',
    trayInner: '#191C22',
    socketFill: '#121419',
    socketStroke: 'rgba(190, 198, 214, 0.22)',
    tileEdge: '#8D95A3',
    tileEdgeShade: '#5A616E',
    tileBack: '#1B1F29',
    tileBackRelief: 'rgba(214, 222, 238, 0.2)',
    tileBackBorder: '#0E1117',
    tileFace: '#F8F8FA',
    tileFaceBorder: '#C9CDD8',
    inkPrimary: '#1A2236',
    inkSecondary: '#B54834',
    inkAccent: '#3C5F7A',
    inkMuted: '#B68C2E',
    matchGold: '#C89624',
    coordInk: 'rgba(210, 216, 228, 0.64)',
    hudBg: '#E6E6E9',
    hudSurface: '#DCDDE3',
    hudCard: '#F8F8FA',
    hudBorder: '#C5C8D2',
    hudInk: '#161B26',
    hudMuted: '#565E6E',
    hudAccent: '#3C5F7A',
    themeColor: '#E6E6E9',
  },
  acoustics: {
    clickFreq: 2800,
    clickQ: 3.5,
    bodyFreq: 300,
    bodyDecay: 0.084,
    tuckFreq: 188,
    brightness: 1.06,
    chordRoot: 392.0,
    material: 'glass',
  },
  drawBackRelief(ctx, p) {
    // Incised silver celestial meridian rings
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.055;
    ring(ctx, 0, 0, 0.76);
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.76, 0.34, Math.PI / 4, 0, Math.PI * 2);
    ctx.stroke();
    dot(ctx, 0, 0, 0.09);
  },
  motifs: [
    {
      id: 'oa-saturn-rings',
      name: 'Ringed Gas Giant',
      pigment: '#B68C2E',
      draw(ctx, p) {
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0, 0.48);
        ctx.save();
        ctx.rotate(-0.4);
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.88, 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      id: 'oa-dipper-constellation',
      name: 'Northern Plough',
      pigment: '#1A2236',
      draw(ctx, p) {
        // Seven connected constellation stars forming the Big Dipper
        const pts: Array<[number, number]> = [
          [-0.8, -0.32],
          [-0.44, -0.22],
          [-0.14, -0.02],
          [0.14, 0.16],
          [0.24, 0.56],
          [0.72, 0.44],
          [0.68, 0.02],
        ];
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.lineTo(pts[3][0], pts[3][1]);
        ctx.stroke();

        for (let i = 0; i < pts.length; i++) {
          ctx.fillStyle = i === 0 || i === 6 ? p.inkSecondary : p.inkPrimary;
          dot(ctx, pts[i][0], pts[i][1], 0.1);
        }
      },
    },
    {
      id: 'oa-comet-tail',
      name: 'Halley Comet',
      pigment: '#B54834',
      draw(ctx, p) {
        // Sweeping geometric comet coma with triple streaming tail lines
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(-0.34, 0.34);
        ctx.lineTo(0.84, -0.82);
        ctx.moveTo(-0.22, 0.46);
        ctx.lineTo(0.84, -0.44);
        ctx.moveTo(-0.46, 0.22);
        ctx.lineTo(0.44, -0.82);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, -0.42, 0.42, 0.3);
        ctx.fillStyle = p.tileFace;
        dot(ctx, -0.42, 0.42, 0.12);
      },
    },
    {
      id: 'oa-lunar-phases',
      name: 'Lunar Phase Trio',
      pigment: '#1A2236',
      draw(ctx, p) {
        // Three horizontal aligned moons: waxing, full, waning
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0, 0.34);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ring(ctx, 0, 0, 0.34);

        // Left crescent
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.arc(-0.62, 0, 0.24, Math.PI * 0.5, Math.PI * 1.5, false);
        ctx.quadraticCurveTo(-0.74, 0, -0.62, 0.24);
        ctx.fill();

        // Right crescent
        ctx.beginPath();
        ctx.arc(0.62, 0, 0.24, -Math.PI * 0.5, Math.PI * 0.5, false);
        ctx.quadraticCurveTo(0.74, 0, 0.62, -0.24);
        ctx.fill();
      },
    },
    {
      id: 'oa-polar-star',
      name: 'Polaris Beacon',
      pigment: '#3C5F7A',
      draw(ctx, p) {
        // Crisp 8-ray polar star enclosed in twin astrolabe rings
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, 0, 0.84);
        starPolygonPath(ctx, 8, 0.72, 0.2, -Math.PI / 2);
        ctx.fillStyle = p.inkPrimary;
        ctx.fill();
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0, 0.18);
      },
    },
    {
      id: 'oa-orrery-orbit',
      name: 'Concentric Orrery',
      pigment: '#3C5F7A',
      draw(ctx, p) {
        // Three nested planetary orbits with positioned brass planets
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.055;
        ring(ctx, 0, 0, 0.36);
        ring(ctx, 0, 0, 0.62);
        ring(ctx, 0, 0, 0.86);

        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0, 0.18);
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.36, 0, 0.11);
        ctx.fillStyle = p.inkAccent;
        dot(ctx, -0.44, -0.44, 0.12);
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0.28, 0.81, 0.11);
      },
    },
    {
      id: 'oa-zenith-dome',
      name: 'Observatory Dome',
      pigment: '#1A2236',
      draw(ctx, p) {
        // Slotted hemispherical telescope dome on stone drum base
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.arc(0, 0.14, 0.74, Math.PI, 0, false);
        ctx.lineTo(0.74, 0.74);
        ctx.lineTo(-0.74, 0.74);
        ctx.closePath();
        ctx.fill();

        // Dome viewing slit
        ctx.fillStyle = p.tileFace;
        ctx.fillRect(-0.12, -0.62, 0.24, 0.76);

        // Refracting telescope barrel peeking out
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.moveTo(0, -0.18);
        ctx.lineTo(0.46, -0.78);
        ctx.stroke();

        // Drum cornice
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.74, 0.2);
        ctx.lineTo(0.74, 0.2);
        ctx.stroke();
      },
    },
    {
      id: 'oa-equinox-balance',
      name: 'Equinox Scales',
      pigment: '#B68C2E',
      draw(ctx, p) {
        // Astronomical balance beam with twin suspended scale pans
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, -0.74);
        ctx.lineTo(0, 0.76);
        ctx.moveTo(-0.36, 0.76);
        ctx.lineTo(0.36, 0.76);
        ctx.moveTo(-0.74, -0.44);
        ctx.lineTo(0.74, -0.44);
        ctx.stroke();

        for (const x of [-0.66, 0.66]) {
          ctx.strokeStyle = p.inkAccent;
          ctx.lineWidth = 0.05;
          ctx.beginPath();
          ctx.moveTo(x, -0.44);
          ctx.lineTo(x - 0.18, 0.12);
          ctx.moveTo(x, -0.44);
          ctx.lineTo(x + 0.18, 0.12);
          ctx.stroke();

          ctx.fillStyle = p.inkMuted;
          ctx.beginPath();
          ctx.arc(x, 0.12, 0.22, 0, Math.PI, false);
          ctx.closePath();
          ctx.fill();
        }
      },
    },
    {
      id: 'oa-solstice-arc',
      name: 'Solstice Sun Path',
      pigment: '#B54834',
      draw(ctx, p) {
        // Horizon line with high arched solar path and apex disc
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.86, 0.56);
        ctx.lineTo(0.86, 0.56);
        ctx.stroke();

        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.arc(0, 0.56, 0.74, Math.PI, 0, false);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, -0.18, 0.22);
        ctx.fillStyle = p.inkMuted;
        dot(ctx, -0.74, 0.56, 0.1);
        dot(ctx, 0.74, 0.56, 0.1);
      },
    },
    {
      id: 'oa-binary-stars',
      name: 'Binary Star System',
      pigment: '#B54834',
      draw(ctx, p) {
        // Two orbiting stars linked by a tilted figure-eight trajectory
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.ellipse(-0.34, 0.16, 0.46, 0.34, -0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0.34, -0.16, 0.46, 0.34, -0.45, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, -0.46, 0.22, 0.22);
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0.46, -0.22, 0.18);
      },
    },
    {
      id: 'oa-zodiac-ram',
      name: 'Aries Horns',
      pigment: '#1A2236',
      draw(ctx, p) {
        // Minimal engraved celestial Aries glyph
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.11;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, 0.78);
          ctx.lineTo(0, -0.22);
          ctx.bezierCurveTo(0, -0.82, s * 0.84, -0.86, s * 0.72, -0.22);
          ctx.stroke();
        }
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0.78, 0.11);
      },
    },
    {
      id: 'oa-astrolabe-rete',
      name: 'Brass Rete Ring',
      pigment: '#B68C2E',
      draw(ctx, p) {
        // Offset ecliptic star-pointer ring inside an outer mater circle
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ring(ctx, 0, 0, 0.84);

        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.085;
        ring(ctx, 0, -0.18, 0.5);

        // Star pointers
        ctx.fillStyle = p.inkSecondary;
        for (const [x, y, ang] of [
          [-0.42, 0.32, -0.7],
          [0.42, 0.32, 0.7],
          [0, 0.56, 0],
        ]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          petalPath(ctx, 0.32, 0.09, 0);
          ctx.fill();
          ctx.restore();
        }
      },
    },
    {
      id: 'oa-meteor-shower',
      name: 'Perseid Streaks',
      pigment: '#3C5F7A',
      draw(ctx, p) {
        // Four parallel diagonal shooting star trails with crisp heads
        const streaks: Array<[number, number, number, string]> = [
          [-0.48, -0.42, 0.62, p.inkPrimary],
          [-0.08, -0.66, 0.84, p.inkSecondary],
          [0.24, -0.22, 0.76, p.inkAccent],
          [-0.24, 0.24, 0.58, p.inkMuted],
        ];
        ctx.lineWidth = 0.075;
        for (const [x, y, len, col] of streaks) {
          ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + len * 0.72, y + len * 0.72);
          ctx.stroke();
          ctx.fillStyle = col;
          dot(ctx, x + len * 0.72, y + len * 0.72, 0.095);
        }
      },
    },
    {
      id: 'oa-prism-spectrum',
      name: 'Refracting Prism',
      pigment: '#3C5F7A',
      draw(ctx, p) {
        // Equilateral optical glass triangle splitting an incoming beam
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(-0.88, 0.14);
        ctx.lineTo(-0.24, 0.02);
        ctx.stroke();

        // Split beams exiting right
        const cols = [p.inkSecondary, p.inkMuted, p.inkAccent];
        cols.forEach((c, i) => {
          ctx.strokeStyle = c;
          ctx.beginPath();
          ctx.moveTo(0.22, 0.02);
          ctx.lineTo(0.88, -0.28 + i * 0.28);
          ctx.stroke();
        });

        regularPolygonPath(ctx, 3, 0.66, -Math.PI / 2, 0, 0.14);
        ctx.fillStyle = p.tileFace;
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.stroke();
      },
    },
    {
      id: 'oa-terrestrial-globe',
      name: 'Meridian Globe',
      pigment: '#1A2236',
      draw(ctx, p) {
        // Engraved latitude/longitude sphere with tilted axis
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.76);
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.36, 0.76, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-0.76, 0);
        ctx.lineTo(0.76, 0);
        ctx.moveTo(-0.62, -0.4);
        ctx.lineTo(0.62, -0.4);
        ctx.moveTo(-0.62, 0.4);
        ctx.lineTo(0.62, 0.4);
        ctx.stroke();
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.12);
      },
    },
    {
      id: 'oa-pendulum-arc',
      name: 'Foucault Pendulum',
      pigment: '#B68C2E',
      draw(ctx, p) {
        // Swinging brass bob over a graduated floor compass ring
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.ellipse(0, 0.62, 0.76, 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.lineTo(0.28, 0.36);
        ctx.stroke();

        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0.28, 0.36, 0.22);
        ctx.strokeStyle = p.inkPrimary;
        ring(ctx, 0.28, 0.36, 0.22);
      },
    },
    {
      id: 'oa-horizon-level',
      name: 'Spirit Level',
      pigment: '#3C5F7A',
      draw(ctx, p) {
        // Precision horizontal brass bar with centered glass vial bubble
        ctx.fillStyle = p.inkPrimary;
        ctx.beginPath();
        ctx.roundRect(-0.86, -0.26, 1.72, 0.52, 0.14);
        ctx.fill();

        ctx.fillStyle = p.tileFace;
        ctx.beginPath();
        ctx.roundRect(-0.46, -0.14, 0.92, 0.28, 0.14);
        ctx.fill();

        // Centered gold bubble & graduation lines
        ctx.fillStyle = p.inkMuted;
        dot(ctx, 0, 0, 0.11);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        ctx.moveTo(-0.18, -0.14);
        ctx.lineTo(-0.18, 0.14);
        ctx.moveTo(0.18, -0.14);
        ctx.lineTo(0.18, 0.14);
        ctx.stroke();
      },
    },
    {
      id: 'oa-nebula-spiral',
      name: 'Spiral Galaxy',
      pigment: '#3C5F7A',
      draw(ctx, p) {
        // Two symmetrical sweeping barred-spiral galaxy arms
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.11;
        withRadialSymmetry(ctx, 2, () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(0.42, -0.18, 0.82, -0.58, 0.24, -0.82);
          ctx.quadraticCurveTo(-0.18, -0.92, -0.52, -0.66);
          ctx.stroke();
        });
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.22);
        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.09);
      },
    },
    {
      id: 'oa-telescope-tripod',
      name: 'Refractor Scope',
      pigment: '#1A2236',
      draw(ctx, p) {
        // Angled brass refracting telescope mounted on tripod legs
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0.06);
        ctx.lineTo(-0.48, 0.84);
        ctx.moveTo(0, 0.06);
        ctx.lineTo(0, 0.84);
        ctx.moveTo(0, 0.06);
        ctx.lineTo(0.48, 0.84);
        ctx.stroke();

        ctx.save();
        ctx.translate(0, -0.04);
        ctx.rotate(-0.56);
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(-0.74, -0.14, 1.12, 0.28);
        ctx.fillStyle = p.inkMuted;
        ctx.fillRect(0.38, -0.2, 0.34, 0.4);
        ctx.restore();
      },
    },
    {
      id: 'oa-sundial-gnomon',
      name: 'Equatorial Sundial',
      pigment: '#B68C2E',
      draw(ctx, p) {
        // Semicircular graduated brass arc pierced by a polar shaft
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.arc(0, 0, 0.72, 0.15, Math.PI - 0.15, false);
        ctx.stroke();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(-0.62, -0.68);
        ctx.lineTo(0.62, 0.68);
        ctx.stroke();

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.14);
      },
    },
    {
      id: 'oa-alchemical-sun',
      name: 'Solar Monogram',
      pigment: '#B68C2E',
      draw(ctx, p) {
        // Classical circumpunct solar glyph framed by four cardinal crescents
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.095;
        ring(ctx, 0, 0, 0.54);
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.18);

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        withRadialSymmetry(ctx, 4, () => {
          ctx.beginPath();
          ctx.arc(0, -0.76, 0.14, 0.2, Math.PI - 0.2, false);
          ctx.stroke();
        });
      },
    },
    {
      id: 'oa-magnetic-dipole',
      name: 'Lodestone Dipole',
      pigment: '#B54834',
      draw(ctx, p) {
        // U-shaped horseshoe magnet with twin radiating field arcs
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.18;
        ctx.beginPath();
        ctx.moveTo(-0.46, -0.64);
        ctx.lineTo(-0.46, 0.18);
        ctx.arc(0, 0.18, 0.46, Math.PI, 0, true);
        ctx.lineTo(0.46, -0.64);
        ctx.stroke();

        // Vermilion & silver pole tips
        ctx.fillStyle = p.inkSecondary;
        ctx.fillRect(-0.56, -0.74, 0.2, 0.24);
        ctx.fillStyle = p.inkAccent;
        ctx.fillRect(0.36, -0.74, 0.2, 0.24);

        // Field arc above poles
        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.arc(0, -0.68, 0.34, Math.PI * 1.1, -Math.PI * 0.1, false);
        ctx.stroke();
      },
    },
    {
      id: 'oa-star-quadrant',
      name: 'Quarter Quadrant',
      pigment: '#1A2236',
      draw(ctx, p) {
        // 90-degree brass navigator quadrant with hanging plumb line
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(-0.68, -0.68);
        ctx.lineTo(0.76, -0.68);
        ctx.arc(-0.68, -0.68, 1.44, 0, Math.PI / 2, false);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.stroke();

        // Inner cutout & plumb line
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.arc(-0.68, -0.68, 1.12, 0.08, Math.PI / 2 - 0.08, false);
        ctx.stroke();

        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(-0.68, -0.68);
        ctx.lineTo(0.02, 0.72);
        ctx.stroke();
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0.02, 0.72, 0.12);
      },
    },
    {
      id: 'oa-celestial-key',
      name: 'Meridian Compass Key',
      pigment: '#B68C2E',
      draw(ctx, p) {
        // Architectural hexagonal astrolabe finial with crossed diamond spire
        regularPolygonPath(ctx, 6, 0.56, -Math.PI / 2);
        ctx.fillStyle = p.inkPrimary;
        ctx.fill();

        ctx.strokeStyle = p.inkMuted;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0, 0.88);
        ctx.moveTo(-0.88, 0);
        ctx.lineTo(0.88, 0);
        ctx.stroke();

        regularPolygonPath(ctx, 4, 0.34, -Math.PI / 2);
        ctx.fillStyle = p.tileFace;
        ctx.fill();
        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.14);
      },
    },
  ],
};
