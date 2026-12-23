import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function landingAndAppRoutingPlugin(): Plugin {
  const landingHtmlPath = path.resolve(__dirname, 'public/landing.html');
  const appHtmlPath = path.resolve(__dirname, 'index.html');

  return {
    name: 'beyond-canopy-landing-and-app-routes',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '/';
        const pathname = rawUrl.split('?')[0];

        if (pathname === '/' || pathname === '/index.html') {
          if (fs.existsSync(landingHtmlPath)) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(fs.readFileSync(landingHtmlPath, 'utf-8'));
            return;
          }
        }

        if (pathname === '/app' || pathname.startsWith('/app/')) {
          const rawAppHtml = fs.readFileSync(appHtmlPath, 'utf-8');
          const transformed = await server.transformIndexHtml(rawUrl, rawAppHtml);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(transformed);
          return;
        }

        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url ?? '/';
        const pathname = rawUrl.split('?')[0];
        const distLanding = path.resolve(__dirname, 'dist/landing.html');
        const distApp = path.resolve(__dirname, 'dist/index.html');

        if ((pathname === '/' || pathname === '/index.html') && fs.existsSync(distLanding)) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(fs.readFileSync(distLanding, 'utf-8'));
          return;
        }
        if ((pathname === '/app' || pathname.startsWith('/app/')) && fs.existsSync(distApp)) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(fs.readFileSync(distApp, 'utf-8'));
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), landingAndAppRoutingPlugin()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/report': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
