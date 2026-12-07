import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { VitePWA } from 'vite-plugin-pwa';

// `npm run dev:phone` يفعّل HTTPS محليًا، لأن الجوال لا يسمح بالكاميرا إلا عبر HTTPS.
const useHttps = process.env.HTTPS === '1';

export default defineConfig({
  plugins: [
    react(),
    useHttps && basicSsl(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.svg', 'audio/**/*'],
      manifest: {
        name: 'نبضة · مدرّب الإنعاش',
        short_name: 'نبضة',
        description: 'مدرّب إنعاش قلبي رئوي بالكاميرا: يعدّ ضغطاتك ويصحّح إيقاعك بالصوت.',
        lang: 'ar',
        dir: 'rtl',
        theme_color: '#0B0D12',
        background_color: '#0B0D12',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icons/icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        // ملفات الموديل و WASM كبيرة؛ نخزّنها حتى يعمل التطبيق بلا شبكة بعد أول فتح.
        globPatterns: ['**/*.{js,css,html,svg,woff2,mp3}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/mediapipe/') || url.pathname.startsWith('/models/'),
            handler: 'CacheFirst',
            options: { cacheName: 'nabda-ai-assets' },
          },
          {
            urlPattern: ({ url }) => url.origin.includes('fonts.g'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'nabda-fonts' },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
