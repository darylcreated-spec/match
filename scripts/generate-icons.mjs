import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(__dirname, '..', 'public');
const iconsDir = resolve(publicDir, 'icons');

mkdirSync(iconsDir, { recursive: true });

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

console.log('Recall Paired Halves PWA icons rendered cleanly.');
