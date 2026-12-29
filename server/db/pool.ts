import { Pool } from 'pg';

export function createDatabasePool(): Pool | null {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) return null;

  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n');
  const isProduction = process.env.NODE_ENV === 'production';

  const pool = new Pool({
    connectionString,
    ssl: isProduction ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : undefined,
    max: 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    statement_timeout: 8000,
    query_timeout: 10000,
  });
  pool.on('error', (error: NodeJS.ErrnoException) => {
    console.error(JSON.stringify({ event: 'database_pool_error', code: error.code || 'database_error' }));
  });
  return pool;
}