import 'dotenv/config';
import crypto from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;
const [command, rawEmail, requestedRole = 'admin'] = process.argv.slice(2);
const email = (rawEmail || '').trim().toLowerCase();
const role = requestedRole;

function readSecret(prompt) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in an interactive terminal so passwords are not echoed.'));
  }
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    let value = '';
    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    const finish = (error) => {
      input.off('data', onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') return finish(new Error('Cancelled.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u007f' || character === '\b') value = value.slice(0, -1);
        else if (character >= ' ') value += character;
      }
    };
    input.on('data', onData);
  });
}

function validPassword(password) {
  return password.length >= 14 && Buffer.byteLength(password, 'utf8') <= 72;
}

const connectionString = process.env.DATABASE_MIGRATION_URL?.trim() || process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error('DATABASE_MIGRATION_URL or DATABASE_URL must be configured.');
  process.exit(1);
}
if (!['create', 'reset'].includes(command) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    (command === 'create' && !['admin', 'viewer'].includes(role))) {
  console.error('Usage: npm run admin:user -- <create|reset> <email> [admin|viewer]');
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
  const password = await readSecret('New administrator password (14-72 bytes): ');
  if (!validPassword(password)) throw new Error('Password must be at least 14 characters and at most 72 UTF-8 bytes.');
  const confirmation = await readSecret('Confirm password: ');
  if (password !== confirmation) throw new Error('Passwords do not match.');
  const passwordHash = await bcrypt.hash(password, 12);
  const id = crypto.randomUUID();

  if (command === 'create') {
    await pool.query(
      'INSERT INTO admin_users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [id, email, passwordHash, role]
    );
    console.log(JSON.stringify({ event: 'admin_user_created', role }));
  } else {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const updated = await client.query(
        'UPDATE admin_users SET password_hash = $2 WHERE email = $1 AND disabled_at IS NULL RETURNING id',
        [email, passwordHash]
      );
      if (!updated.rows[0]) throw new Error('No active administrator matched that email.');
      await client.query('DELETE FROM admin_sessions WHERE user_id = $1', [updated.rows[0].id]);
      await client.query(
        `INSERT INTO admin_audit_events (actor_id, action, target_id, request_id)
         VALUES ($1, 'admin.password_reset', $1, $2)`,
        [updated.rows[0].id, `cli-${crypto.randomUUID()}`]
      );
      await client.query('COMMIT');
      console.log(JSON.stringify({ event: 'admin_password_reset', sessions_invalidated: true }));
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
} catch (error) {
  console.error(JSON.stringify({ event: 'admin_user_operation_failed', code: error?.code || 'operation_failed' }));
  process.exitCode = 1;
} finally {
  await pool.end();
}
