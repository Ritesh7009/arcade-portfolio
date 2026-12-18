import { projectFiles } from './scripts/projectPages';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { apiBase } from './src/apiBase';
import { build, defineConfig, loadEnv, type Plugin } from 'vite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

// Build the same initial screen for visitors and crawlers, without a runtime server.
function prerender(mode: string, verification?: string): Plugin {
  if (verification && !/^[A-Za-z0-9_-]+$/.test(verification)) {
    throw new Error('Set GOOGLE_SITE_VERIFICATION to the public HTML tag content value only.');
  }
  return {
    name: 'portfolio-html',
    apply: 'build',
    async transformIndexHtml(html) {
      const root = '<div id="root"></div>';
      if (!html.includes(root)) throw new Error('Cannot find the portfolio root in index.html');
      await build({
        configFile: false,
        mode,
        build: {
          ssr: 'src/App.tsx',
          outDir: 'node_modules/.vite/portfolio-ssr',
          copyPublicDir: false,
          rollupOptions: { output: { inlineDynamicImports: true, entryFileNames: 'app.mjs' } },
        },
      });
      const entry = new URL('./node_modules/.vite/portfolio-ssr/app.mjs', import.meta.url);
      const { default: App } = await import(entry.href);
      const markup = renderToString(createElement(App));
      return {
        html: html.replace(root, () => `<div id="root">${markup}</div>`),
        tags: verification ? [{
          tag: 'meta',
          attrs: { name: 'google-site-verification', content: verification },
          injectTo: 'head',
        }] : [],
      };
    },
  };
}

// In development the frontend runs on :5173 and the API on :4000.
// The proxy forwards /api calls so the browser only ever talks to one
// origin — no CORS friction while developing.
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, '.', ['VITE_', 'VERCEL', 'GOOGLE_SITE_VERIFICATION']);
  apiBase(env.VITE_API_URL, env.VERCEL === '1', command === 'build');
  return {
    plugins: [
      react(), tailwindcss(), prerender(mode, env.GOOGLE_SITE_VERIFICATION?.trim()),
      {
        name: 'project-pages',
        generateBundle() {
          for (const [fileName, source] of projectFiles()) {
            this.emitFile({ type: 'asset', fileName, source });
          }
        },
        configureServer(server) {
          const files = projectFiles();
          server.middlewares.use((request, response, next) => {
            const req = request as { url?: string };
            const res = response as { setHeader(key: string, value: string): void; end(body: string): void };
            const path = (req.url || '').split('?')[0].slice(1);
            const body = files.get(path.endsWith('/') ? path + 'index.html' : path);
            if (!body) return next();
            res.setHeader('Content-Type', path === 'sitemap.xml' ? 'application/xml' : 'text/html; charset=utf-8');
            res.end(body);
          });
        },
      } satisfies Plugin,
    ],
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
