import crypto from 'crypto';
import express, { Application } from 'express';
import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { createApiRouter } from './routes/api';

export interface AppOptions {
  pool: Pool | null;
  appSecret: string;
  isProduction: boolean;
  trustProxyHops: number;
  rootDir: string;
}

export async function createApp(options: AppOptions): Promise<Application> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', options.trustProxyHops);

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
    ...(options.isProduction ? ["frame-ancestors 'self'"] : []),
  ].join('; ');

  app.use((req, res, next) => {
    const requestId = crypto.randomUUID();
    const startedAt = Date.now();
    res.locals.requestId = requestId;
    res.setHeader('X-Request-ID', requestId);
    res.on('finish', () => {
      if (req.path.startsWith('/api')) {
        console.log(JSON.stringify({
          event: 'api_request_completed',
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - startedAt,
        }));
      }
    });
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', contentSecurityPolicy);
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (options.isProduction) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));

  const publicPath = path.resolve(options.rootDir, 'public');
  app.use(express.static(publicPath, { dotfiles: 'deny', index: false }));
  const srcAssetsPath = path.resolve(options.rootDir, 'src/assets');
  app.use('/src/assets', express.static(srcAssetsPath, { dotfiles: 'deny', index: false }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    next();
  });
  app.use('/api', createApiRouter(options.pool, options.appSecret, options.isProduction));

  if (!options.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      try {
        if (req.originalUrl.startsWith('/api')) return next();
        let template = fs.readFileSync(path.resolve(options.rootDir, 'index.html'), 'utf8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).type('html').send(template);
      } catch (error) {
        vite.ssrFixStacktrace(error as Error);
        next(error);
      }
    });
  } else {
    const distPath = path.resolve(options.rootDir, 'dist');
    const distAssetsPath = path.resolve(distPath, 'assets');
    app.use('/assets', express.static(distAssetsPath, {
      dotfiles: 'deny',
      immutable: true,
      maxAge: '365d',
    }));
    app.use(express.static(distPath, {
      dotfiles: 'deny',
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    }));
    app.get('*', (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, error: 'API endpoint not found.' });
  });

  app.use((err: Error & { status?: number; type?: string; code?: string }, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ success: false, error: 'Request payload exceeds the maximum allowed size.' });
      return;
    }
    if (err instanceof SyntaxError && err.status === 400) {
      res.status(400).json({ success: false, error: 'Malformed JSON request body.' });
      return;
    }
    console.error(JSON.stringify({
      event: 'request_failed',
      requestId: res.locals.requestId,
      method: req.method,
      path: req.path,
      code: err?.code || 'unhandled',
    }));
    res.status(500).json({ success: false, error: 'An unexpected server error occurred.' });
  });

  return app;
}
