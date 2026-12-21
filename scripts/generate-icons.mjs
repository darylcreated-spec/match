import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(__dirname, '..', 'public');
const iconsDir = resolve(publicDir, 'icons');
const splashDir = resolve(publicDir, 'splash');

mkdirSync(iconsDir, { recursive: true });
mkdirSync(splashDir, { recursive: true });

/**
 * Crisp 2026 "PUZZLE HUB" 4-Tile Bento Studio Emblem in 128x128 viewBox.
 * Vibrant modern jewel palette (Indigo, Amber, Coral, Emerald) united by
 * a central Obsidian & Sky Hub Seal.
 */
const PUZZLE_HUB_MODERN_128 = `
  <rect x="12" y="12" width="104" height="104" rx="26" fill="#1E293B" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>

  <!-- Top-Left: Indigo (Pairs) -->
  <g transform="translate(20 20)">
    <rect x="0" y="3" width="41" height="41" rx="12" fill="#312E81"/>
    <rect x="0" y="0" width="41" height="41" rx="12" fill="#4F46E5"/>
    <path d="M20.5 8 L24 17 L33 20.5 L24 24 L20.5 33 L17 24 L8 20.5 L17 17 Z" fill="#FFFFFF"/>
    <circle cx="20.5" cy="20.5" r="3" fill="#F43F5E"/>
  </g>

  <!-- Top-Right: Vibrant Amber (Kiln Cross) -->
  <g transform="translate(67 20)">
    <rect x="0" y="3" width="41" height="41" rx="12" fill="#B45309"/>
    <rect x="0" y="0" width="41" height="41" rx="12" fill="#F59E0B"/>
    <rect x="9.5" y="9.5" width="9" height="9" rx="2.5" fill="#FFFFFF"/>
    <rect x="22.5" y="9.5" width="9" height="9" rx="2.5" fill="#0F172A"/>
    <rect x="9.5" y="22.5" width="9" height="9" rx="2.5" fill="#0F172A"/>
    <rect x="22.5" y="22.5" width="9" height="9" rx="2.5" fill="#FFFFFF"/>
  </g>

  <!-- Bottom-Left: Coral Rose (Glaze Cascade) -->
  <g transform="translate(20 67)">
    <rect x="0" y="3" width="41" height="41" rx="12" fill="#BE123C"/>
    <rect x="0" y="0" width="41" height="41" rx="12" fill="#F43F5E"/>
    <circle cx="20.5" cy="20.5" r="10.5" fill="none" stroke="#FFFFFF" stroke-width="2.6"/>
    <path d="M20.5 10 V31 M10 20.5 H31" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="20.5" cy="20.5" r="3.6" fill="#FBBF24"/>
  </g>

  <!-- Bottom-Right: Crisp Emerald (Maze / Imprint / Echo) -->
  <g transform="translate(67 67)">
    <rect x="0" y="3" width="41" height="41" rx="12" fill="#047857"/>
    <rect x="0" y="0" width="41" height="41" rx="12" fill="#10B981"/>
    <circle cx="20.5" cy="20.5" r="11" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>
    <circle cx="20.5" cy="20.5" r="5.5" fill="none" stroke="#FEF08A" stroke-width="2.4"/>
    <circle cx="20.5" cy="20.5" r="2.6" fill="#FFFFFF"/>
  </g>

  <!-- Central Obsidian & Sky Hub Seal -->
  <circle cx="64" cy="64" r="12" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/>
  <circle cx="64" cy="64" r="4.5" fill="#38BDF8"/>
`;

function buildAppIconSvg(maskable = false) {
  const innerScale = maskable ? 0.78 : 0.96;
  const scale = 4 * innerScale;
  const offset = (512 - 128 * scale) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0B1120"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(${offset.toFixed(1)} ${offset.toFixed(1)}) scale(${scale.toFixed(4)})">
    ${PUZZLE_HUB_MODERN_128}
  </g>
</svg>`;
}

function renderPng(svg, width, outPath) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
  });
  const pngData = resvg.render().asPng();
  writeFileSync(outPath, pngData);
}

const standardSvg = buildAppIconSvg(false);
const maskableSvg = buildAppIconSvg(true);

writeFileSync(resolve(publicDir, 'favicon.svg'), standardSvg, 'utf8');
renderPng(standardSvg, 32, resolve(publicDir, 'favicon-32x32.png'));
renderPng(standardSvg, 180, resolve(publicDir, 'apple-touch-icon.png'));
renderPng(standardSvg, 192, resolve(iconsDir, 'icon-192.png'));
renderPng(standardSvg, 512, resolve(iconsDir, 'icon-512.png'));
renderPng(maskableSvg, 512, resolve(iconsDir, 'icon-512-maskable.png'));

// 1200x630 Crisp Modern Open Graph Card
const ogCardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="ogBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="100%" stop-color="#E2E8F0"/>
    </linearGradient>
    <linearGradient id="ogIconBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0B1120"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#ogBg)"/>
  <rect x="44" y="44" width="1112" height="542" rx="36" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="3"/>

  <!-- Left: Modern 4-Tile Bento Badge -->
  <g transform="translate(116 145)">
    <rect width="340" height="340" rx="80" fill="url(#ogIconBg)"/>
    <g transform="translate(12 12) scale(2.47)">
      ${PUZZLE_HUB_MODERN_128}
    </g>
  </g>

  <!-- Right: Bold Modern Geometric Sans Typography -->
  <text x="514" y="256" fill="#0F172A" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="80" font-weight="800" letter-spacing="-2">PUZZLE HUB</text>
  <text x="518" y="320" fill="#4F46E5" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="28" font-weight="700">6 Modern Tabletop Brain Games</text>
  <line x1="518" y1="358" x2="1068" y2="358" stroke="#E2E8F0" stroke-width="2"/>
  <text x="518" y="408" fill="#475569" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="21" font-weight="600">Pairs · Kiln Cross · Cascade · Maze · Imprint · Echo</text>
  <text x="518" y="472" fill="#F43F5E" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="23" font-weight="700">daryl.created@gmail.com</text>
</svg>`;

renderPng(ogCardSvg, 1200, resolve(publicDir, 'og-card.png'));

// Clean Modern Studio Launch Splash Screens for Puzzle Hub + daryl.created@gmail.com
function buildSplashSvg(w, h) {
  const cx = w / 2;
  const cy = h * 0.44;
  const unit = Math.min(w, h);
  const iconSize = Math.round(unit * 0.3);
  const ix = cx - iconSize / 2;
  const iy = cy - iconSize / 2 - unit * 0.04;
  const titleSize = Math.round(unit * 0.084);
  const subSize = Math.round(unit * 0.032);
  const footSize = Math.round(unit * 0.03);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="spBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#0B1120"/>
    </linearGradient>
    <linearGradient id="spIconBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#spBg)"/>

  <!-- Centered Modern Puzzle Hub Icon -->
  <g transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)}) scale(${(iconSize / 128).toFixed(4)})">
    <rect width="128" height="128" rx="30" fill="url(#spIconBg)" stroke="rgba(255,255,255,0.16)" stroke-width="2.2"/>
    ${PUZZLE_HUB_MODERN_128}
  </g>

  <!-- Bold Modern Sans Wordmark & Subtitle -->
  <text x="${cx}" y="${Math.round(iy + iconSize + titleSize * 1.25)}" text-anchor="middle" fill="#F8FAFC" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${titleSize}" font-weight="800" letter-spacing="1">PUZZLE HUB</text>
  <text x="${cx}" y="${Math.round(iy + iconSize + titleSize * 1.25 + subSize * 1.7)}" text-anchor="middle" fill="#38BDF8" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${subSize}" font-weight="600" letter-spacing="0.5">6 Modern Brain Games</text>

  <!-- Creator Contact Footer -->
  <text x="${cx}" y="${Math.round(h - unit * 0.11)}" text-anchor="middle" fill="rgba(248,250,252,0.68)" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${footSize}" font-weight="500">daryl.created@gmail.com</text>
</svg>`;
}

const splashTargets = [
  [750, 1334],
  [1170, 2532],
  [1179, 2556],
  [1290, 2796],
  [1536, 2048],
];
for (const [w, h] of splashTargets) {
  renderPng(buildSplashSvg(w, h), w, resolve(splashDir, `splash-${w}x${h}.png`));
}

console.log('Modern 2026 PUZZLE HUB PWA icons, OG card, and splash screens rendered cleanly.');
