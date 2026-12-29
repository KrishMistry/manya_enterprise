import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const migrationsDir = path.join(root, 'migrations');
const connectionString = process.env.DATABASE_MIGRATION_URL?.trim() || process.env.DATABASE_URL?.trim();
const MIGRATION_LOCK_ID = '468017231';

if (!connectionString) {
  console.error('DATABASE_MIGRATION_URL or DATABASE_URL must be configured before running migrations.');
  process.exit(1);
}

const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n');
const pool = new Pool({
  connectionString,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) }
    : undefined,
  max: 1,
  connectionTimeoutMillis: 5000,
});
const client = await pool.connect();
let lockAcquired = false;

try {
  await client.query('SELECT pg_advisory_lock($1::bigint)', [MIGRATION_LOCK_ID]);
  lockAcquired = true;
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version varchar(128) PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const files = (await fs.readdir(migrationsDir))
    .filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name))
    .sort();

  for (const file of files) {
    const alreadyApplied = await client.query(
      'SELECT 1 FROM schema_migrations WHERE version = $1',
      [file]
    );
    if (alreadyApplied.rowCount) continue;

    try {
      await client.query('BEGIN');
      await client.query(await fs.readFile(path.join(migrationsDir, file), 'utf8'));
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(JSON.stringify({ event: 'database_migration_applied', version: file }));
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
} catch (error) {
  console.error(JSON.stringify({ event: 'database_migration_failed', code: error?.code || 'unknown' }));
  process.exitCode = 1;
} finally {
  if (lockAcquired) await client.query('SELECT pg_advisory_unlock($1::bigint)', [MIGRATION_LOCK_ID]);
  client.release();
  await pool.end();
}
