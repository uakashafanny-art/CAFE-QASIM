import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv, type Connect, type ViteDevServer, type PreviewServer } from 'vite';
import {
  DEFAULT_PUBLIC_ORIGIN,
  buildShareHtml,
  fetchAllSupabaseCatalog,
  handleShareRequest,
  parseSharePath,
} from './public/_worker.js';

function attachShareMiddleware(
  middlewares: Connect.Server,
  env: Record<string, string>
): void {
  middlewares.use(async (req, res, next) => {
    try {
      const reqUrl = req.url || '/';
      const parsedUrl = new URL(reqUrl, 'http://localhost');
      if (!parseSharePath(parsedUrl.pathname)) {
        next();
        return;
      }

      const host = String(req.headers.host || 'localhost:3000');
      const protoHeader = req.headers['x-forwarded-proto'];
      const proto = typeof protoHeader === 'string' && protoHeader.trim()
        ? protoHeader.split(',')[0].trim()
        : host.startsWith('localhost') || host.startsWith('127.0.0.1')
          ? 'http'
          : 'https';

      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === 'string') headers.set(k, v);
        else if (Array.isArray(v)) headers.set(k, v.join(', '));
      }

      const webReq = new Request(`${proto}://${host}${reqUrl}`, {
        method: req.method || 'GET',
        headers,
      });

      const webRes = await handleShareRequest(webReq, env);
      if (!webRes) {
        next();
        return;
      }

      res.statusCode = webRes.status;
      webRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const body = await webRes.text();
      res.end(body);
    } catch (err) {
      next(err);
    }
  });
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'share-og-middleware',
        configureServer(server: ViteDevServer) {
          attachShareMiddleware(server.middlewares, env);
        },
        configurePreviewServer(server: PreviewServer) {
          attachShareMiddleware(server.middlewares, env);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      {
        name: 'generate-og-share-pages',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          const catalog = await fetchAllSupabaseCatalog(env);
          const origin =
            (env.VITE_PUBLIC_ORIGIN || '').trim().replace(/\/+$/, '') || DEFAULT_PUBLIC_ORIGIN;

          const writeShareHtml = (type: 'item' | 'deal', entity: (typeof catalog.items)[number]) => {
            const outDir = path.resolve(distDir, 'share', type, String(entity.id));
            fs.mkdirSync(outDir, { recursive: true });
            const html = buildShareHtml({
              type,
              id: entity.id,
              entity,
              cafeName: catalog.cafeName,
              origin,
              includeJsRedirect: true,
            });
            fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
          };

          for (const item of catalog.items) {
            writeShareHtml('item', item);
          }
          for (const deal of catalog.deals) {
            writeShareHtml('deal', deal);
          }

          // Ensure .assetsignore is present in dist/ so Wrangler never uploads _worker.js as a public asset
          const srcAssetsIgnore = path.resolve(import.meta.dirname, 'public/.assetsignore');
          const distAssetsIgnore = path.resolve(distDir, '.assetsignore');
          if (fs.existsSync(srcAssetsIgnore)) {
            fs.copyFileSync(srcAssetsIgnore, distAssetsIgnore);
          } else {
            fs.writeFileSync(distAssetsIgnore, '_worker.js\n_routes.json\n_headers\n_redirects\n', 'utf8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router')) {
              return 'vendor-react';
            }
            if (id.includes('@tanstack/react-query')) return 'vendor-query';
            if (id.includes('@supabase/')) return 'vendor-supabase';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
