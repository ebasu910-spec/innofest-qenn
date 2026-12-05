import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {BRAND_CONFIG} from './src/lib/brand.config.ts';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'brand/favicon.svg',
          'brand/logo.svg',
          'brand/logo-mark.svg',
          'brand/logo-mark-dark.svg',
          'brand/logo-mark-small.svg',
          'brand/logo-dark.svg',
          'brand/scales.svg',
          'brand/hero-bg.svg',
          'apple-touch-icon.png',
        ],
        manifest: {
          id: '/',
          name: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.taglineRu}`,
          short_name: BRAND_CONFIG.shortName,
          description: `${BRAND_CONFIG.taglineRu} (${BRAND_CONFIG.taglineKk}): обучение правам по Конституции РК, составление заявлений и каталог верифицированных юристов.`,
          theme_color: '#14213D',
          background_color: '#F7F8FA',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: BRAND_CONFIG.pwaIcon192,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: BRAND_CONFIG.pwaIcon512,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^\/api\/(constitution|companies\/top|stats\/public)/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'zakon-public-api-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
