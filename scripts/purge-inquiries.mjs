import 'dotenv/config';
import crypto from 'node:crypto';
import pg from 'pg';

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL?.trim();
const retentionDays = Number(process.env.INQUIRY_RETENTION_DAYS);
const confirmed = process.argv.includes('--confirm');

if (!connectionString) {
  console.error('DATABASE_URL must be configured.');
  process.exit(1);
}
if (!Number.isInteger(retentionDays) || retentionDays < 30 || retentionDays > 3650) {
  console.error('INQUIRY_RETENTION_DAYS must be set between 30 and 3650 days.');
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

try {
  const eligible = await pool.query<{ total: string }>(
    `SELECT count(*)::text AS total FROM inquiries
     WHERE created_at < now() - ($1::int * interval '1 day')`,
    [retentionDays]
  );
  const total = Number(eligible.rows[0]?.total || 0);
  if (!confirmed) {
    console.log(JSON.stringify({ event: 'inquiry_retention_dry_run', retention_days: retentionDays, eligible_count: total }));
    console.log('No rows were deleted. Review the count and rerun with --confirm only after a verified backup.');
  } else {
    const requestId = `retention-${crypto.randomUUID()}`;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `WITH removed AS (
           DELETE FROM inquiries
           WHERE created_at < now() - ($1::int * interval '1 day')
           RETURNING id
         )
         INSERT INTO admin_audit_events (actor_id, action, target_id, request_id)
         SELECT NULL, 'inquiry.retention_purged', id, $2 FROM removed`,
        [retentionDays, requestId]
      );
      await client.query('COMMIT');
      console.log(JSON.stringify({ event: 'inquiry_retention_purge_completed', retention_days: retentionDays, deleted_count: result.rowCount }));
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
} catch (error) {
  console.error(JSON.stringify({ event: 'inquiry_retention_operation_failed', code: error?.code || 'operation_failed' }));
  process.exitCode = 1;
} finally {
  await pool.end();
}
