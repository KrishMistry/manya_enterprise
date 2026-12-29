import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRouter from './server/routes/api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';
  const configuredProxyHops = Number(process.env.TRUST_PROXY_HOPS);
  const trustedProxyHops = Number.isSafeInteger(configuredProxyHops) && configuredProxyHops >= 0
    ? configuredProxyHops
    : 0;

  app.disable('x-powered-by');
  app.set('trust proxy', trustedProxyHops);

  const contentSecurityPolicy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "script-src 'self'",
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "connect-src 'self'",
    'frame-src https://maps.google.com https://www.google.com',
    "form-action 'self' mailto:",
    ...(isProd ? ["frame-ancestors 'self'"] : []),
  ].join('; ');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', contentSecurityPolicy);
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (isProd) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }
    if (isProd && req.secure) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains'
      );
    }
    next();
  });

  // Strict payload size limits to mitigate memory-exhaustion / oversized POST attacks
  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));

  // Serve uploaded field photos & video directly with dotfile denial
  const publicPath = path.resolve(__dirname, 'public');
  app.use(express.static(publicPath, { dotfiles: 'deny', index: false }));
  app.use('/public', express.static(publicPath, { dotfiles: 'deny', index: false }));

  // Serve generated industrial imagery for single-file index.html compatibility
  const srcAssetsPath = path.resolve(__dirname, 'src/assets');
  app.use('/src/assets', express.static(srcAssetsPath, { dotfiles: 'deny', index: false }));

  // Prevent proxy/browser caching of dynamic API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Mount backend API routes under /api
  app.use('/api', apiRouter);

  if (!isProd) {
    // When HMR/WebSocket is disabled in this environment, provide a clean no-WS
    // shim for /@vite/client so CSS updates work without failed WS rejections.
    app.get('/@vite/client', (_req, res) => {
      res
        .status(200)
        .set({
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
        })
        .end(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
    data: {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || !queryToInject) return url;
  return url + (url.includes('?') ? '&' : '?') + queryToInject;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        if (url.startsWith('/api')) return next();
        const indexPath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(indexPath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distAssetsPath = path.resolve(distPath, 'assets');

    // Long-lived immutable caching for hashed Vite build bundles
    app.use(
      '/assets',
      express.static(distAssetsPath, {
        dotfiles: 'deny',
        immutable: true,
        maxAge: '365d',
      })
    );

    // Remaining built files (robots.txt, sitemap.xml, etc.)
    app.use(
      express.static(distPath, {
        dotfiles: 'deny',
        maxAge: '1d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );

    app.get('*', (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  // Catch-all for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: 'API endpoint not found.',
    });
  });

  // Global error handler — avoid exposing internal stack traces to callers
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err?.type === 'entity.too.large') {
        res.status(413).json({
          success: false,
          error: 'Request payload exceeds the maximum allowed size.',
        });
        return;
      }
      if (err instanceof SyntaxError && err.status === 400) {
        res.status(400).json({
          success: false,
          error: 'Malformed JSON request body.',
        });
        return;
      }
      console.error('Unhandled server error:', err?.message || 'Unknown error');
      res.status(500).json({
        success: false,
        error: 'An unexpected server error occurred.',
      });
    }
  );

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server started on http://0.0.0.0:${PORT} [${isProd ? 'production' : 'development'}]`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Closing server gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal: Failed to start server:', err);
  process.exit(1);
});
