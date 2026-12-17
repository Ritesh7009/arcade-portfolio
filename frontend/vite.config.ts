import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { apiBase } from './src/apiBase';
import { defineConfig, loadEnv } from 'vite';

// In development the frontend runs on :5173 and the API on :4000.
// The proxy forwards /api calls so the browser only ever talks to one
// origin — no CORS friction while developing.
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, '.', ['VITE_', 'VERCEL']);
  apiBase(env.VITE_API_URL, env.VERCEL === '1', command === 'build');
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            motion: ['framer-motion'],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:4000',
      },
    },
    // Same proxy for `npm run preview`, so the production build can be
    // smoke-tested locally against the real API.
    preview: {
      port: 4173,
      proxy: {
        '/api': 'http://localhost:4000',
      },
    },
  };
});
