import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  base: '/The-Way/',

  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'root-pwa-redirect',
      configureServer(server) {
        const rootPwaPaths = new Set([
          '/manifest.json',
          '/manifest.webmanifest',
          '/sw.js',
          '/favicon.ico',
          '/favicon.png',
          '/favicon-32x32.png',
          '/apple-touch-icon.png',
          '/pwa-192x192.png',
          '/pwa-512x512.png',
          '/pwa-maskable-512x512.png',
        ]);
        server.middlewares.use((req, _res, next) => {
          const cleanPath = req.url?.split('?')[0];
          if (cleanPath && rootPwaPaths.has(cleanPath)) {
            req.url = `/The-Way${req.url}`;
          }
          next();
        });
      },
    },
  ],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    host: '0.0.0.0',
    port: 3000,
    hmr: process.env.DISABLE_HMR !== 'true',
  },
});