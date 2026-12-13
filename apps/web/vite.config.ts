import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['ikon.svg'],
      manifest: {
        name: 'Panay',
        short_name: 'Panay',
        description: 'Dunia main anak yang buka di akhir pekan, tanggal merah, dan libur sekolah.',
        lang: 'id',
        start_url: '/',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#7cc8f0',
        theme_color: '#2b2f4a',
        icons: [{ src: 'ikon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2,json}'] },
    }),
  ],
  server: { fs: { allow: ['../..'] } },
});
