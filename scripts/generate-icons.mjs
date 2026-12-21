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
 * Shared inner "Puzzle Hub" 2x2 interlocking ceramic studio emblem in 128x128 viewBox.
 * Four distinct tactile game tiles (Pairs, Kiln Cross, Glaze Cascade, Imprint/Echo)
 * united around a central antique-gold Hub Medallion.
 */
const PUZZLE_HUB_INNER_128 = `
  <!-- Recessed tray bed -->
  <rect x="14" y="14" width="100" height="100" rx="22" fill="#10221A" stroke="#36594A" stroke-width="2.2"/>

  <!-- Top-Left Tile: Ivory Porcelain (Pairs compass star) -->
  <g transform="translate(21 21)">
    <rect x="0" y="3" width="40" height="40" rx="10" fill="#B5A48B"/>
    <rect x="0" y="0" width="40" height="40" rx="10" fill="#FCF9F3" stroke="#DDA333" stroke-width="1.8"/>
    <path d="M20 8 L23.5 16.5 L32 20 L23.5 23.5 L20 32 L16.5 23.5 L8 20 L16.5 16.5 Z" fill="#243C5E"/>
    <circle cx="20" cy="20" r="3" fill="#D6533C"/>
  </g>

  <!-- Top-Right Tile: Antique Gold Glaze (Kiln Cross interlocking bar) -->
  <g transform="translate(67 21)">
    <rect x="0" y="3" width="40" height="40" rx="10" fill="#9A6910"/>
    <rect x="0" y="0" width="40" height="40" rx="10" fill="#DDA333" stroke="#F4CE6A" stroke-width="1.6"/>
    <rect x="10" y="10" width="8.5" height="8.5" rx="2" fill="#1A2C23"/>
    <rect x="21.5" y="10" width="8.5" height="8.5" rx="2" fill="#FCF9F3"/>
    <rect x="10" y="21.5" width="8.5" height="8.5" rx="2" fill="#FCF9F3"/>
    <rect x="21.5" y="21.5" width="8.5" height="8.5" rx="2" fill="#1A2C23"/>
  </g>

  <!-- Bottom-Left Tile: Holly Crimson Glaze (Glaze Cascade rosette) -->
  <g transform="translate(21 67)">
    <rect x="0" y="3" width="40" height="40" rx="10" fill="#8B231F"/>
    <rect x="0" y="0" width="40" height="40" rx="10" fill="#C9453E" stroke="#EDA39B" stroke-width="1.4"/>
    <circle cx="20" cy="20" r="10" fill="none" stroke="#FCF9F3" stroke-width="2.2"/>
    <path d="M20 10 V30 M10 20 H30" stroke="#FCF9F3" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="20" cy="20" r="3.5" fill="#DDA333"/>
  </g>

  <!-- Bottom-Right Tile: Kiln Cobalt Glaze (Imprint & Echo chimes) -->
  <g transform="translate(67 67)">
    <rect x="0" y="3" width="40" height="40" rx="10" fill="#182B47"/>
    <rect x="0" y="0" width="40" height="40" rx="10" fill="#28466E" stroke="#5A7EA8" stroke-width="1.6"/>
    <circle cx="20" cy="20" r="11" fill="none" stroke="#8FB0D6" stroke-width="1.8"/>
    <circle cx="20" cy="20" r="6" fill="none" stroke="#DDA333" stroke-width="2.2"/>
    <circle cx="20" cy="20" r="2.6" fill="#FCF9F3"/>
  </g>

  <!-- Center Antique-Gold Hub Seal uniting all 4 quadrants -->
  <circle cx="64" cy="64" r="12.5" fill="#183026" stroke="#DDA333" stroke-width="3"/>
  <circle cx="64" cy="64" r="5" fill="#FCF9F3"/>
`;

function buildAppIconSvg(maskable = false) {
  const innerScale = maskable ? 0.78 : 0.96;
  const scale = 4 * innerScale;
  const offset = (512 - 128 * scale) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#224033"/>
      <stop offset="100%" stop-color="#13261E"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(${offset.toFixed(1)} ${offset.toFixed(1)}) scale(${scale.toFixed(4)})">
    ${PUZZLE_HUB_INNER_128}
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

// 1200x630 Open Graph / Social Share Preview Card for Puzzle Hub
const ogCardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="ogBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#223F32"/>
      <stop offset="100%" stop-color="#13251D"/>
    </linearGradient>
    <linearGradient id="ogIconBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#264739"/>
      <stop offset="100%" stop-color="#14271F"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#ogBg)"/>
  <rect x="44" y="44" width="1112" height="542" rx="34" fill="#1C342A" stroke="#37594A" stroke-width="3"/>
  <rect x="64" y="64" width="1072" height="502" rx="22" fill="none" stroke="rgba(221,163,51,0.28)" stroke-width="2"/>

  <!-- Left: Puzzle Hub App Badge -->
  <g transform="translate(120 145)">
    <rect width="340" height="340" rx="76" fill="url(#ogIconBg)" stroke="#DDA333" stroke-width="3.5"/>
    <g transform="translate(12 12) scale(2.47)">
      ${PUZZLE_HUB_INNER_128}
    </g>
  </g>

  <!-- Right: Editorial Typography -->
  <text x="514" y="264" fill="#FCF9F3" font-family="Georgia, 'Palatino Linotype', serif" font-size="78" font-weight="600" letter-spacing="-1">PUZZLE HUB</text>
  <text x="518" y="328" fill="#DDA333" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="27" font-weight="600">6 Handcrafted Tabletop Brain Games</text>
  <line x1="518" y1="366" x2="1068" y2="366" stroke="#37594A" stroke-width="2"/>
  <text x="518" y="416" fill="#C9D6CE" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="20" font-weight="500">Pairs · Kiln Cross · Cascade · Maze · Imprint · Echo</text>
  <text x="518" y="474" fill="#E06D64" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="23" font-weight="600">daryl.created@gmail.com</text>
</svg>`;

renderPng(ogCardSvg, 1200, resolve(publicDir, 'og-card.png'));

// Winter Hearth Evergreen PWA Launch Splash Screens for Puzzle Hub + daryl.created@gmail.com
function buildSplashSvg(w, h) {
  const cx = w / 2;
  const cy = h * 0.44;
  const unit = Math.min(w, h);
  const iconSize = Math.round(unit * 0.3);
  const ix = cx - iconSize / 2;
  const iy = cy - iconSize / 2 - unit * 0.04;
  const titleSize = Math.round(unit * 0.082);
  const subSize = Math.round(unit * 0.032);
  const footSize = Math.round(unit * 0.03);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="spBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#223F32"/>
      <stop offset="100%" stop-color="#13251D"/>
    </linearGradient>
    <linearGradient id="spIconBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#27493A"/>
      <stop offset="100%" stop-color="#14271F"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#spBg)"/>
  <rect x="${Math.round(unit * 0.055)}" y="${Math.round(unit * 0.055)}" width="${w - Math.round(unit * 0.11)}" height="${h - Math.round(unit * 0.11)}" rx="${Math.round(unit * 0.05)}" fill="none" stroke="rgba(221,163,51,0.28)" stroke-width="2"/>

  <!-- Centered Puzzle Hub Icon -->
  <g transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)}) scale(${(iconSize / 128).toFixed(4)})">
    <rect width="128" height="128" rx="28" fill="url(#spIconBg)" stroke="rgba(221,163,51,0.55)" stroke-width="2.4"/>
    ${PUZZLE_HUB_INNER_128}
  </g>

  <!-- Editorial Wordmark & Subtitle -->
  <text x="${cx}" y="${Math.round(iy + iconSize + titleSize * 1.25)}" text-anchor="middle" fill="#FCF9F3" font-family="Georgia, 'Palatino Linotype', serif" font-size="${titleSize}" font-weight="600" letter-spacing="1.5">PUZZLE HUB</text>
  <text x="${cx}" y="${Math.round(iy + iconSize + titleSize * 1.25 + subSize * 1.7)}" text-anchor="middle" fill="rgba(221,163,51,0.9)" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${subSize}" font-weight="600" letter-spacing="1">6 Tabletop Brain Games</text>

  <!-- Creator Contact Footer -->
  <text x="${cx}" y="${Math.round(h - unit * 0.11)}" text-anchor="middle" fill="rgba(252,249,243,0.78)" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-size="${footSize}" font-weight="500">daryl.created@gmail.com</text>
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

console.log('PUZZLE HUB PWA icons, OG card, and Winter Hearth splash screens rendered cleanly.');
