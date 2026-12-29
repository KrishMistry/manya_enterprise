import 'dotenv/config';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createApp } from './server/app';
import { createDatabasePool } from './server/db/pool';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

async function startServer(): Promise<void> {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredHops = process.env.TRUST_PROXY_HOPS === undefined
    ? 0
    : Number(process.env.TRUST_PROXY_HOPS);
  if (!Number.isSafeInteger(configuredHops) || configuredHops < 0) {
    throw new Error('TRUST_PROXY_HOPS must be a non-negative integer.');
  }

  const appSecret = process.env.APP_SECRET?.trim() || (isProduction ? '' : crypto.randomBytes(32).toString('hex'));
  if (isProduction && Buffer.byteLength(appSecret, 'utf8') < 32) {
    throw new Error('APP_SECRET must contain at least 32 bytes in production.');
  }

  const pool = createDatabasePool();
  if (isProduction && !pool) {
    throw new Error('DATABASE_URL must be configured in production.');
  }
  if (pool) await pool.query('SELECT 1');

  const app = await createApp({
    pool,
    appSecret,
    isProduction,
    trustProxyHops: configuredHops,
    rootDir,
  });
  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(JSON.stringify({ event: 'server_started', port, environment: isProduction ? 'production' : 'development' }));
  });
  server.headersTimeout = 10_000;
  server.requestTimeout = 30_000;
  server.keepAliveTimeout = 5_000;

  const shutdown = (signal: string) => {
    console.log(JSON.stringify({ event: 'server_shutdown', signal }));
    server.close(async () => {
      await pool?.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((error: NodeJS.ErrnoException) => {
  console.error(JSON.stringify({ event: 'server_start_failed', code: error.code || 'configuration_error' }));
  process.exit(1);
});
