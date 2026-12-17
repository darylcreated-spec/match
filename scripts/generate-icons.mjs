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
 * Shared inner B1 "Twin Match" vector artwork in 128x128 viewBox coordinates.
 * Two fanned ivory ceramic tiles on deep Cobalt Glaze revealing matching
 * cobalt-and-terracotta compass stars joined by a golden connecting match arc.
 */
const TWIN_MATCH_INNER_128 = `
  <!-- Left matching ivory tile -->
  <g transform="translate(46 66) rotate(-10)">
    <rect x="-26" y="-31" width="52" height="66" rx="11" fill="#A8573B"/>
    <rect x="-26" y="-35" width="52" height="66" rx="11" fill="#F5EFE3" stroke="#C88A14" stroke-width="2"/>
    <path d="M0 -18 L5 -6 L17 -1 L5 4 L0 16 L-5 4 L-17 -1 L-5 -6 Z" fill="#243C5E"/>
    <circle cx="0" cy="-1" r="4" fill="#D6533C"/>
  </g>
  <!-- Right matching ivory tile overlapping in front -->
  <g transform="translate(80 68) rotate(9)">
    <rect x="-26" y="-31" width="52" height="66" rx="11" fill="#C46F4E"/>
    <rect x="-26" y="-35" width="52" height="66" rx="11" fill="#FCF9F3" stroke="#DDA333" stroke-width="2.4"/>
    <path d="M0 -18 L5 -6 L17 -1 L5 4 L0 16 L-5 4 L-17 -1 L-5 -6 Z" fill="#243C5E"/>
    <circle cx="0" cy="-1" r="4" fill="#D6533C"/>
  </g>
  <!-- Golden connecting match arc -->
  <path d="M36 27 Q64 10 92 27" fill="none" stroke="#DDA333" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="36" cy="27" r="4" fill="#D6533C" stroke="#DDA333" stroke-width="1.8"/>
  <circle cx="92" cy="27" r="4" fill="#D6533C" stroke="#DDA333" stroke-width="1.8"/>
`;

function buildTwinMatchSvg(maskable = false) {
  const innerScale = maskable ? 0.78 : 0.96;
  const scale = 4 * innerScale;
  const offset = (512 - 128 * scale) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2A4368"/>
      <stop offset="100%" stop-color="#172842"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(${offset.toFixed(1)} ${offset.toFixed(1)}) scale(${scale.toFixed(4)})">
    ${TWIN_MATCH_INNER_128}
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

const standardSvg = buildTwinMatchSvg(false);
const maskableSvg = buildTwinMatchSvg(true);

writeFileSync(resolve(publicDir, 'favicon.svg'), standardSvg, 'utf8');
renderPng(standardSvg, 32, resolve(publicDir, 'favicon-32x32.png'));
renderPng(standardSvg, 180, resolve(publicDir, 'apple-touch-icon.png'));
renderPng(standardSvg, 192, resolve(iconsDir, 'icon-192.png'));
renderPng(standardSvg, 512, resolve(iconsDir, 'icon-512.png'));
renderPng(maskableSvg, 512, resolve(iconsDir, 'icon-512-maskable.png'));

// 1200x630 Open Graph / Social Share Preview Card featuring B1 Twin Match
const ogCardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="ogBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F1E7"/>
      <stop offset="100%" stop-color="#E5DAC7"/>
    </linearGradient>
    <linearGradient id="ogIconBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2A4368"/>
      <stop offset="100%" stop-color="#172842"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#ogBg)"/>
  <rect x="48" y="48" width="1104" height="534" rx="34" fill="#FCF9F3" stroke="#D5C8B3" stroke-width="3"/>
  <rect x="68" y="68" width="1064" height="494" rx="22" fill="none" stroke="#E6DCCB" stroke-width="2"/>

  <!-- Left: B1 Twin Match App Badge -->
  <g transform="translate(132 145)">
    <rect width="340" height="340" rx="76" fill="url(#ogIconBg)" stroke="#132238" stroke-width="4"/>
    <g transform="translate(12 12) scale(2.47)">
      ${TWIN_MATCH_INNER_128}
    </g>
  </g>

  <!-- Right: Editorial Typography -->
  <text x="530" y="276" fill="#1E2533" font-family="Georgia, 'Palatino Linotype', serif" font-size="112" font-weight="600" letter-spacing="-2">Recall</text>
  <text x="534" y="344" fill="#5D6470" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="30" font-weight="500">Single-Glance Pattern Memory</text>
  <line x1="534" y1="382" x2="1040" y2="382" stroke="#D9CEBC" stroke-width="2"/>
  <text x="534" y="432" fill="#646B78" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="23" font-weight="500">Handcrafted Suites · Daily Board · Global Ranks</text>
  <text x="534" y="486" fill="#D6533C" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="22" font-weight="600">play-recall.vercel.app</text>
</svg>`;

renderPng(ogCardSvg, 1200, resolve(publicDir, 'og-card.png'));

// Cobalt Glaze PWA Launch Splash Screens with B1 Twin Match & daryl.created@gmail.com
function buildSplashSvg(w, h) {
  const cx = w / 2;
  const cy = h * 0.45;
  const unit = Math.min(w, h);
  const iconSize = Math.round(unit * 0.3);
  const ix = cx - iconSize / 2;
  const iy = cy - iconSize / 2 - unit * 0.05;
  const titleSize = Math.round(unit * 0.095);
  const subSize = Math.round(unit * 0.032);
  const footSize = Math.round(unit * 0.028);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="spBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#283F62"/>
      <stop offset="100%" stop-color="#172842"/>
    </linearGradient>
    <linearGradient id="spIconBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2E4A72"/>
      <stop offset="100%" stop-color="#1A2D4A"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#spBg)"/>
  <rect x="${Math.round(unit * 0.055)}" y="${Math.round(unit * 0.055)}" width="${w - Math.round(unit * 0.11)}" height="${h - Math.round(unit * 0.11)}" rx="${Math.round(unit * 0.05)}" fill="none" stroke="rgba(252,249,243,0.14)" stroke-width="2"/>

  <!-- Centered B1 Twin Match Icon -->
  <g transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)}) scale(${(iconSize / 128).toFixed(4)})">
    <rect width="128" height="128" rx="28" fill="url(#spIconBg)" stroke="rgba(221,163,51,0.4)" stroke-width="2.2"/>
    ${TWIN_MATCH_INNER_128}
  </g>

  <!-- Editorial Wordmark & Subtitle -->
  <text x="${cx}" y="${Math.round(iy + iconSize + titleSize * 1.15)}" text-anchor="middle" fill="#FCF9F3" font-family="Georgia, 'Palatino Linotype', serif" font-size="${titleSize}" font-weight="600" letter-spacing="-1">Recall</text>
  <text x="${cx}" y="${Math.round(iy + iconSize + titleSize * 1.15 + subSize * 1.65)}" text-anchor="middle" fill="rgba(252,249,243,0.72)" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${subSize}" font-weight="500" letter-spacing="1.2">Studio Tile Craft</text>

  <!-- Creator Contact Footer -->
  <text x="${cx}" y="${Math.round(h - unit * 0.11)}" text-anchor="middle" fill="rgba(252,249,243,0.68)" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${footSize}" font-weight="500">daryl.created@gmail.com</text>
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

console.log('Recall B1 Twin Match PWA icons, OG card, and Cobalt Glaze splash screens rendered cleanly.');
