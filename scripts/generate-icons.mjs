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
 * Renders the Recall "Paired Halves" ceramic tile mark in the Kiln & Cobalt palette.
 * Maskable icons scale the central emblem inside the 80% safe zone.
 */
function buildPairedHalvesSvg(maskable = false) {
  const scale = maskable ? 0.78 : 1.0;
  const tx = (512 * (1 - scale)) / 2;
  const ty = (512 * (1 - scale)) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F1E7"/>
      <stop offset="100%" stop-color="#E8DFCE"/>
    </linearGradient>
    <linearGradient id="cobalt" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2E476B"/>
      <stop offset="100%" stop-color="#1E314D"/>
    </linearGradient>
    <linearGradient id="ivory" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFDF9"/>
      <stop offset="100%" stop-color="#F4EDE0"/>
    </linearGradient>
    <linearGradient id="clayDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9B5035"/>
      <stop offset="100%" stop-color="#763A24"/>
    </linearGradient>
    <linearGradient id="clayLight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#CE7856"/>
      <stop offset="100%" stop-color="#A65536"/>
    </linearGradient>
  </defs>

  <rect width="512" height="512" fill="url(#bg)"/>

  <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale})">
    <!-- Left tile: glazed slate-cobalt back with extruded clay base -->
    <rect x="64" y="96" width="176" height="336" rx="40" fill="url(#clayDark)"/>
    <rect x="64" y="80" width="176" height="336" rx="40" fill="url(#cobalt)" stroke="#17263C" stroke-width="6"/>
    <rect x="80" y="96" width="144" height="304" rx="28" fill="none" stroke="rgba(252,249,243,0.16)" stroke-width="3"/>
    <!-- Blind-debossed left half-diamond chevron -->
    <path d="M240 160 L152 248 L240 336" fill="none" stroke="rgba(252,249,243,0.34)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Right tile: revealed warm ivory underside with extruded terracotta clay base -->
    <rect x="272" y="96" width="176" height="336" rx="40" fill="url(#clayLight)"/>
    <rect x="272" y="80" width="176" height="336" rx="40" fill="url(#ivory)" stroke="#CFC3AE" stroke-width="6"/>
    <rect x="288" y="96" width="144" height="304" rx="28" fill="none" stroke="rgba(166,148,120,0.28)" stroke-width="3"/>
    <!-- Revealed antique-gold half-diamond emblem -->
    <path d="M272 160 L360 248 L272 336 Z" fill="#C88A14"/>
    <circle cx="312" cy="248" r="18" fill="#FCF9F3"/>

    <!-- Connecting terracotta kiln registration dot -->
    <circle cx="256" cy="248" r="23" fill="#D6533C" stroke="#F3EEE4" stroke-width="10"/>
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

const standardSvg = buildPairedHalvesSvg(false);
const maskableSvg = buildPairedHalvesSvg(true);

writeFileSync(resolve(publicDir, 'favicon.svg'), standardSvg, 'utf8');
renderPng(standardSvg, 32, resolve(publicDir, 'favicon-32x32.png'));
renderPng(standardSvg, 180, resolve(publicDir, 'apple-touch-icon.png'));
renderPng(standardSvg, 192, resolve(iconsDir, 'icon-192.png'));
renderPng(standardSvg, 512, resolve(iconsDir, 'icon-512.png'));
renderPng(maskableSvg, 512, resolve(iconsDir, 'icon-512-maskable.png'));

// 1200x630 Open Graph / Social Share Preview Card
const ogCardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="ogBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F1E7"/>
      <stop offset="100%" stop-color="#E5DAC7"/>
    </linearGradient>
    <linearGradient id="ogCobalt" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2E476B"/>
      <stop offset="100%" stop-color="#1D304C"/>
    </linearGradient>
    <linearGradient id="ogIvory" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFDF9"/>
      <stop offset="100%" stop-color="#F3ECDF"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#ogBg)"/>
  <!-- Outer recessed tray frame -->
  <rect x="48" y="48" width="1104" height="534" rx="34" fill="#FCF9F3" stroke="#D5C8B3" stroke-width="3"/>
  <rect x="68" y="68" width="1064" height="494" rx="22" fill="none" stroke="#E6DCCB" stroke-width="2"/>

  <!-- Left: Large Paired Halves Emblem -->
  <g transform="translate(132 145) scale(0.68)">
    <rect x="64" y="96" width="176" height="336" rx="40" fill="#884730"/>
    <rect x="64" y="80" width="176" height="336" rx="40" fill="url(#ogCobalt)" stroke="#17263C" stroke-width="6"/>
    <path d="M240 160 L152 248 L240 336" fill="none" stroke="rgba(252,249,243,0.34)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="272" y="96" width="176" height="336" rx="40" fill="#C46F4E"/>
    <rect x="272" y="80" width="176" height="336" rx="40" fill="url(#ogIvory)" stroke="#CFC3AE" stroke-width="6"/>
    <path d="M272 160 L360 248 L272 336 Z" fill="#C88A14"/>
    <circle cx="312" cy="248" r="18" fill="#FCF9F3"/>
    <circle cx="256" cy="248" r="23" fill="#D6533C" stroke="#FCF9F3" stroke-width="10"/>
  </g>

  <!-- Right: Editorial Typography -->
  <text x="530" y="276" fill="#1E2533" font-family="Georgia, 'Palatino Linotype', serif" font-size="112" font-weight="600" letter-spacing="-2">Recall</text>
  <text x="534" y="344" fill="#5D6470" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="30" font-weight="500">Single-Glance Pattern Memory</text>
  <line x1="534" y1="382" x2="1040" y2="382" stroke="#D9CEBC" stroke-width="2"/>
  <text x="534" y="432" fill="#646B78" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="23" font-weight="500">15 Handcrafted Suites · Daily Board · Global Ranks</text>
  <text x="534" y="486" fill="#D6533C" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="22" font-weight="600">play-recall.vercel.app</text>
</svg>`;

renderPng(ogCardSvg, 1200, resolve(publicDir, 'og-card.png'));

// Cobalt Glaze PWA Launch Splash Screens (with daryl.created@gmail.com)
function buildSplashSvg(w, h) {
  const cx = w / 2;
  const cy = h * 0.45;
  const unit = Math.min(w, h);
  const iconSize = Math.round(unit * 0.28);
  const ix = cx - iconSize / 2;
  const iy = cy - iconSize / 2 - unit * 0.05;
  const titleSize = Math.round(unit * 0.095);
  const subSize = Math.round(unit * 0.032);
  const footSize = Math.round(unit * 0.028);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="spBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#283F62"/>
      <stop offset="100%" stop-color="#192A44"/>
    </linearGradient>
    <linearGradient id="spTileBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F1E7"/>
      <stop offset="100%" stop-color="#E6DCCA"/>
    </linearGradient>
    <linearGradient id="spCobalt" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2E476B"/>
      <stop offset="100%" stop-color="#1C2E4A"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#spBg)"/>
  <!-- Subtle porcelain hairline frame -->
  <rect x="${Math.round(unit * 0.055)}" y="${Math.round(unit * 0.055)}" width="${w - Math.round(unit * 0.11)}" height="${h - Math.round(unit * 0.11)}" rx="${Math.round(unit * 0.05)}" fill="none" stroke="rgba(252,249,243,0.14)" stroke-width="2"/>

  <!-- Centered Paired Halves App Icon -->
  <g transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)}) scale(${(iconSize / 512).toFixed(4)})">
    <rect width="512" height="512" rx="115" fill="url(#spTileBg)"/>
    <rect x="64" y="96" width="176" height="336" rx="40" fill="#884730"/>
    <rect x="64" y="80" width="176" height="336" rx="40" fill="url(#spCobalt)" stroke="#152338" stroke-width="6"/>
    <path d="M240 160 L152 248 L240 336" fill="none" stroke="rgba(252,249,243,0.34)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="272" y="96" width="176" height="336" rx="40" fill="#C87454"/>
    <rect x="272" y="80" width="176" height="336" rx="40" fill="#FCF9F3" stroke="#CFC3AE" stroke-width="6"/>
    <path d="M272 160 L360 248 L272 336 Z" fill="#D9A034"/>
    <circle cx="312" cy="248" r="18" fill="#FCF9F3"/>
    <circle cx="256" cy="248" r="23" fill="#D6533C" stroke="#F3EEE4" stroke-width="10"/>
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

console.log('Recall Paired Halves PWA icons, OG card, and Cobalt Glaze splash screens rendered cleanly.');
