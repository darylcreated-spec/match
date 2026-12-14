import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(__dirname, '..', 'public');
const iconsDir = resolve(publicDir, 'icons');

mkdirSync(iconsDir, { recursive: true });

function buildTileSvg(maskable = false) {
  const pad = maskable ? 84 : 36;
  const tileSize = 512 - pad * 2;
  const rx = maskable ? 52 : 68;
  const cx = 256;
  const cy = 256;
  const scale = maskable ? 0.8 : 1.0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F1E7"/>
      <stop offset="100%" stop-color="#E7DEC9"/>
    </linearGradient>
    <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2E476B"/>
      <stop offset="100%" stop-color="#1E314D"/>
    </linearGradient>
    <linearGradient id="clay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C87454"/>
      <stop offset="100%" stop-color="#9A4E33"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <!-- Extruded terracotta clay base thickness -->
  <rect x="${pad}" y="${pad + 14}" width="${tileSize}" height="${tileSize}" rx="${rx}" fill="url(#clay)"/>
  <!-- Main glazed stoneware tile -->
  <rect x="${pad}" y="${pad}" width="${tileSize}" height="${tileSize}" rx="${rx}" fill="url(#tile)" stroke="#152338" stroke-width="5"/>
  <!-- Inner hairline recess -->
  <rect x="${pad + 22}" y="${pad + 22}" width="${tileSize - 44}" height="${tileSize - 44}" rx="${Math.max(18, rx - 18)}" fill="none" stroke="rgba(252,249,243,0.22)" stroke-width="3"/>
  <!-- Geometric ceramic rosette emblem -->
  <g transform="translate(${cx} ${cy}) scale(${scale})">
    <circle r="118" fill="none" stroke="#FCF9F3" stroke-width="10" opacity="0.92"/>
    <path d="M 0 -106 L 34 -34 L 106 0 L 34 34 L 0 106 L -34 34 L -106 0 L -34 -34 Z" fill="#FCF9F3"/>
    <path d="M 0 -64 L 64 0 L 0 64 L -64 0 Z" fill="#C88A14"/>
    <circle r="24" fill="#263C5B"/>
    <circle r="10" fill="#FCF9F3"/>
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

const standardSvg = buildTileSvg(false);
const maskableSvg = buildTileSvg(true);

writeFileSync(resolve(publicDir, 'favicon.svg'), standardSvg, 'utf8');
renderPng(standardSvg, 32, resolve(publicDir, 'favicon-32x32.png'));
renderPng(standardSvg, 180, resolve(publicDir, 'apple-touch-icon.png'));
renderPng(standardSvg, 192, resolve(iconsDir, 'icon-192.png'));
renderPng(standardSvg, 512, resolve(iconsDir, 'icon-512.png'));
renderPng(maskableSvg, 512, resolve(iconsDir, 'icon-512-maskable.png'));

console.log('Static PWA icons rendered cleanly.');
