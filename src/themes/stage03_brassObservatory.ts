import type { StageTheme } from '../types/game';
import { dot, ring, withRadialSymmetry } from './motifHelpers';

export const stage03BrassObservatory: StageTheme = {
  id: 3,
  slug: 'brass-observatory',
  name: 'Brass Observatory',
  subtitle: 'Brushed walnut & astronomical engraving',
  cols: 4,
  rows: 4,
  pairCount: 8,
  grainDesk: 'vellum',
  grainTray: 'walnut',
  grainBack: 'slate',
  grainFace: 'vellum',
  palette: {
    deskBg: '#EAE4D8',
    deskVignette: 'rgba(72, 56, 42, 0.16)',
    trayOuter: '#5D4332',
    trayBevelLight: 'rgba(222, 186, 128, 0.34)',
    trayBevelDark: 'rgba(26, 16, 10, 0.42)',
    trayInner: '#3E2E24',
    socketFill: '#33251D',
    socketStroke: 'rgba(202, 162, 92, 0.25)',
    tileEdge: '#BD9446',
    tileEdgeShade: '#846224',
    tileBack: '#2A2D32',
    tileBackRelief: 'rgba(210, 174, 104, 0.22)',
    tileBackBorder: '#1A1C20',
    tileFace: '#FAF5E8',
    tileFaceBorder: '#D2C29F',
    inkPrimary: '#222831',
    inkSecondary: '#A87C2D',
    inkAccent: '#2D6068',
    inkMuted: '#6D6A62',
    matchGold: '#C89220',
    coordInk: 'rgba(226, 194, 134, 0.65)',
    hudBg: '#EAE4D8',
    hudSurface: '#DFD7C8',
    hudCard: '#FAF5E8',
    hudBorder: '#CBBFA8',
    hudInk: '#1F232A',
    hudMuted: '#5D5A52',
    hudAccent: '#9F7425',
    themeColor: '#EAE4D8',
  },
  acoustics: {
    clickFreq: 2450,
    clickQ: 3.1,
    bodyFreq: 265,
    bodyDecay: 0.085,
    tuckFreq: 175,
    brightness: 1.05,
    chordRoot: 349.23,
    material: 'brass',
  },
  drawBackRelief(ctx, p) {
    // Etched astrolabe reticle
    ctx.strokeStyle = p.tileBackRelief;
    ctx.lineWidth = 0.06;
    ring(ctx, 0, 0, 0.78);
    ring(ctx, 0, 0, 0.46);
    ctx.beginPath();
    ctx.moveTo(-0.82, 0);
    ctx.lineTo(0.82, 0);
    ctx.moveTo(0, -0.82);
    ctx.lineTo(0, 0.82);
    ctx.stroke();
  },
  motifs: [
    {
      id: 'bo-waxing-crescent',
      name: 'Waxing Crescent',
      pigment: '#A87C2D',
      draw(ctx, p) {
        // Engraved lunar crescent with orbital degree ticks
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.05;
        ring(ctx, 0, 0, 0.86);

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 0.68, -Math.PI * 0.55, Math.PI * 0.55, false);
        ctx.bezierCurveTo(0.08, 0.45, 0.08, -0.45, -0.1, -0.67);
        ctx.closePath();
        ctx.fillStyle = p.inkSecondary;
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.stroke();
        ctx.restore();

        // Companion planetary dot on left limb
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, -0.48, -0.18, 0.1);
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.05;
        ring(ctx, -0.48, -0.18, 0.2);
      },
    },
    {
      id: 'bo-ringed-armillary',
      name: 'Ringed Armillary',
      pigment: '#2D6068',
      draw(ctx, p) {
        // Tilted celestial sphere with meridian and ecliptic bands
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.76);

        ctx.save();
        ctx.rotate(-0.42);
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.88, 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.065;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.34, 0.76, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Polar axis rod
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(0, -0.92);
        ctx.lineTo(0, 0.92);
        ctx.stroke();

        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0, 0.16);
      },
    },
    {
      id: 'bo-meridian-dial',
      name: 'Meridian Dial',
      pigment: '#222831',
      draw(ctx, p) {
        // Precision graduated dial with 12 index ticks and triangular gnomon
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.07;
        ring(ctx, 0, 0, 0.84);
        withRadialSymmetry(ctx, 12, (i) => {
          ctx.beginPath();
          ctx.moveTo(0, -0.84);
          ctx.lineTo(0, i % 3 === 0 ? -0.62 : -0.71);
          ctx.stroke();
        });

        // Brass gnomon fin
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, 0.45);
        ctx.lineTo(0, -0.52);
        ctx.lineTo(0.46, 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ctx.stroke();

        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0.45, 0.1);
      },
    },
    {
      id: 'bo-sextant-arc',
      name: 'Sextant Arc',
      pigment: '#A87C2D',
      draw(ctx, p) {
        // Navigational sextant frame, graduated arc, and index arm
        const apexX = 0;
        const apexY = -0.72;
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(-0.74, 0.56);
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(0.74, 0.56);
        ctx.stroke();

        // Graduated brass limb
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.11;
        ctx.beginPath();
        ctx.arc(apexX, apexY, 1.48, Math.PI * 0.33, Math.PI * 0.67);
        ctx.stroke();

        // Sighting arm
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.075;
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(0.24, 0.84);
        ctx.stroke();

        ctx.fillStyle = p.inkPrimary;
        dot(ctx, apexX, apexY, 0.14);
        ctx.fillStyle = p.tileFace;
        dot(ctx, apexX, apexY, 0.05);
      },
    },
    {
      id: 'bo-plumb-bob',
      name: 'Plumb Bob',
      pigment: '#2D6068',
      draw(ctx, p) {
        // Suspended brass plumb weight on taut vertical line with reference ticks
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(-0.56, -0.82);
        ctx.lineTo(0.56, -0.82);
        ctx.moveTo(0, -0.82);
        ctx.lineTo(0, -0.26);
        ctx.stroke();

        // Turned brass weight
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(-0.18, -0.28);
        ctx.lineTo(0.18, -0.28);
        ctx.lineTo(0.42, 0.06);
        ctx.lineTo(0, 0.86);
        ctx.lineTo(-0.42, 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.065;
        ctx.stroke();

        // Waist band
        ctx.strokeStyle = p.inkAccent;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.moveTo(-0.38, 0.06);
        ctx.lineTo(0.38, 0.06);
        ctx.stroke();
      },
    },
    {
      id: 'bo-escapement-gears',
      name: 'Twin Escapement Gears',
      pigment: '#222831',
      draw(ctx, p) {
        const drawGear = (cx: number, cy: number, r: number, teeth: number, fill: string) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = fill;
          ctx.strokeStyle = p.inkPrimary;
          ctx.lineWidth = 0.05;
          ctx.beginPath();
          for (let i = 0; i < teeth * 2; i++) {
            const a = (i * Math.PI) / teeth;
            const rad = i % 2 === 0 ? r : r * 0.78;
            const x = Math.cos(a) * rad;
            const y = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = p.tileFace;
          dot(ctx, 0, 0, r * 0.34);
          ctx.stroke();
          ctx.restore();
        };

        drawGear(-0.28, 0.22, 0.54, 10, p.inkSecondary);
        drawGear(0.42, -0.34, 0.38, 8, p.inkAccent);
      },
    },
    {
      id: 'bo-annular-eclipse',
      name: 'Annular Eclipse',
      pigment: '#A87C2D',
      draw(ctx, p) {
        // Dark lunar disc occluding a ringed brass solar corona
        ctx.strokeStyle = p.inkSecondary;
        ctx.lineWidth = 0.065;
        withRadialSymmetry(ctx, 16, (i) => {
          ctx.beginPath();
          ctx.moveTo(0, -0.66);
          ctx.lineTo(0, i % 2 === 0 ? -0.92 : -0.78);
          ctx.stroke();
        });

        ctx.fillStyle = p.inkSecondary;
        dot(ctx, 0, 0, 0.62);
        ctx.fillStyle = p.inkPrimary;
        dot(ctx, 0, 0, 0.45);
        ctx.strokeStyle = p.tileFace;
        ctx.lineWidth = 0.045;
        ring(ctx, 0, 0, 0.45);
      },
    },
    {
      id: 'bo-cardinal-needle',
      name: 'Cardinal Needle',
      pigment: '#2D6068',
      draw(ctx, p) {
        // Elongated diagonal magnetic needle inside a split horizon ring
        ctx.strokeStyle = p.inkPrimary;
        ctx.lineWidth = 0.06;
        ring(ctx, 0, 0, 0.8);

        ctx.save();
        ctx.rotate(Math.PI / 5);
        // North half (teal)
        ctx.fillStyle = p.inkAccent;
        ctx.beginPath();
        ctx.moveTo(0, -0.84);
        ctx.lineTo(0.22, 0);
        ctx.lineTo(-0.22, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // South half (ivory outlined)
        ctx.fillStyle = p.inkSecondary;
        ctx.beginPath();
        ctx.moveTo(0, 0.84);
        ctx.lineTo(0.22, 0);
        ctx.lineTo(-0.22, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.tileFace;
        dot(ctx, 0, 0, 0.12);
        ctx.restore();
      },
    },
  ],
};
