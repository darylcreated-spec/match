import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifestFilename: 'manifest.webmanifest',
      includeAssets: [
        'favicon.svg',
        'favicon-32x32.png',
        'apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-512-maskable.png',
        'og-card.png',
        'splash/splash-750x1334.png',
        'splash/splash-1170x2532.png',
        'splash/splash-1179x2556.png',
        'splash/splash-1290x2796.png',
        'splash/splash-1536x2048.png',
      ],
      manifest: {
        name: 'Puzzle Hub',
        short_name: 'Puzzle Hub',
        description: '6 handcrafted tabletop brain games: Pairs, Kiln Cross, Glaze Cascade, Lantern Maze, Imprint, and Echo.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#F6F8FB',
        theme_color: '#F6F8FB',
        categories: ['games', 'puzzle'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
