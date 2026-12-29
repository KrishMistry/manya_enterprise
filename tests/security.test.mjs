import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../server/app.ts';

const projectRoot = process.cwd();
const appSecret = 'local-test-app-secret-with-at-least-32-bytes';
const adminEmail = 'admin@example.test';
const viewerEmail = 'viewer@example.test';
const password = 'Manya-Local-Admin-Passphrase-2026';
let database;
let pool;
let server;
let baseUrl;

function cookiePair(response, name = '__Host-manya-admin') {
  const cookies = response.headers.getSetCookie?.() || [response.headers.get('set-cookie') || ''];
  const header = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  assert.ok(header, `response should set ${name}`);
  return header.split(';', 1)[0];
}

async function json(response) {
  return response.json();
}

async function getPreauthSession() {
  const response = await fetch(`${baseUrl}/api/admin/session`);
  assert.equal(response.status, 200);
  const body = await json(response);
  return { cookie: cookiePair(response), csrfToken: body.csrfToken };
}

async function signIn(emailAddress, session = undefined) {
  const preauth = session || await getPreauthSession();
  const response = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: {
      cookie: preauth.cookie,
      origin: baseUrl,
      'content-type': 'application/json',
      'x-csrf-token': preauth.csrfToken,
    },
    body: JSON.stringify({ email: emailAddress, password }),
  });
  return { response, cookie: cookiePair(response), body: await json(response) };
}

async function requestAdmin(url, cookie, options = {}, csrfToken = undefined) {
  const headers = new Headers(options.headers);
  headers.set('cookie', cookie);
  if (csrfToken) {
    headers.set('origin', baseUrl);
    headers.set('x-csrf-token', csrfToken);
  }
  return fetch(`${baseUrl}${url}`, { ...options, headers });
}

before(async () => {
  database = new PGlite();
  const migration = readFileSync(path.join(projectRoot, 'migrations/001_initial_schema.sql'), 'utf8');
  await database.exec(migration);
  const query = async (text, values = []) => database.query(text, values);
  const client = {
    query,
    release() {},
  };
  pool = {
    query,
    connect: async () => client,
    end: () => database.close(),
  };

  await pool.query(
    'INSERT INTO admin_users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
    [randomUUID(), adminEmail, await bcrypt.hash(password, 12), 'admin']
  );
  await pool.query(
    'INSERT INTO admin_users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
    [randomUUID(), viewerEmail, await bcrypt.hash(password, 12), 'viewer']
  );

  const app = await createApp({
    pool,
    appSecret,
    isProduction: true,
    trustProxyHops: 0,
    rootDir: projectRoot,
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    const closed = once(server, 'close');
    server.close();
    await closed;
  }
  await pool?.end();
});

test('PostgreSQL-backed security and inquiry administration', async (context) => {
  await context.test('packages static assets and hashes the standalone inline module', async () => {
    const standaloneHtml = readFileSync(path.join(projectRoot, 'dist/index.html'), 'utf8');
    const scriptMatch = standaloneHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch, 'standalone page should contain its app module');
    const scriptHash = createHash('sha256').update(scriptMatch[1]).digest('base64');
    assert.ok(standaloneHtml.includes(`'sha256-${scriptHash}'`));
    assert.doesNotMatch(standaloneHtml, /unsafe-eval|script-src[^;]*'unsafe-inline'/);
    assert.ok(existsSync(path.join(projectRoot, 'dist/src/assets/images/hero_etp_facility_1798306021789.jpg')));
    assert.ok(existsSync(path.join(projectRoot, 'dist/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png')));
  });

  await context.test('serves media and reports database readiness without leaking details', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    const healthBody = await json(health);
    const publicImage = await fetch(`${baseUrl}/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png`);
    const sourceImage = await fetch(`${baseUrl}/src/assets/images/hero_etp_facility_1798306021789.jpg`);
    assert.equal(health.status, 200);
    assert.deepEqual(healthBody.status, 'online');
    assert.deepEqual(healthBody.database, 'ready');
    assert.equal(publicImage.status, 200);
    assert.match(publicImage.headers.get('content-type'), /^image\/png/);
    assert.equal(sourceImage.status, 200);
    assert.match(sourceImage.headers.get('content-type'), /^image\/jpeg/);
  });

  await context.test('sends restrictive production headers', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const policy = response.headers.get('content-security-policy');
    const page = await fetch(baseUrl);
    const pageHtml = await page.text();
    assert.match(policy, /script-src 'self'/);
    assert.doesNotMatch(policy, /unsafe-eval|default-src[^;]*https:/);
    assert.match(policy, /frame-ancestors 'self'/);
    assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(pageHtml, /http-equiv="Content-Security-Policy"/);
    assert.doesNotMatch(pageHtml, /unsafe-eval|default-src 'self' https:/);
  });

  await context.test('persists validated inquiries and suppresses recent duplicates', async () => {
    const inquiry = {
      fullName: 'Security Test',
      companyName: 'Local Test',
      phoneNumber: '+91 99983 78352',
      emailAddress: 'security-test@example.com',
      serviceRequired: 'ETP Plant Setup',
      message: 'A controlled local integration test',
      plantCapacity: '',
      locationCity: '',
      urgencyLevel: 'Within 1 month',
    };
    const post = () => fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: {
        origin: baseUrl,
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.55',
      },
      body: JSON.stringify(inquiry),
    });

    const first = await post();
    assert.equal(first.status, 201);
    const firstBody = await json(first);
    assert.equal(firstBody.success, true);

    const duplicate = await post();
    assert.equal(duplicate.status, 200);
    assert.equal((await json(duplicate)).duplicate, true);

    const persisted = await pool.query('SELECT count(*)::int AS total FROM inquiries');
    assert.equal(persisted.rows[0].total, 1);

    for (let attempt = 0; attempt < 3; attempt += 1) assert.equal((await post()).status, 200);
    const limited = await post();
    assert.equal(limited.status, 429);
  });

  await context.test('rejects malformed JSON and untrusted forwarded origin headers', async () => {
    const malformed = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });
    assert.equal(malformed.status, 400);
    assert.equal((await json(malformed)).error, 'Malformed JSON request body.');

    const spoofedOrigin = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: {
        origin: 'https://attacker.example',
        'x-forwarded-host': 'attacker.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    assert.equal(spoofedOrigin.status, 403);
  });

  await context.test('authenticates admins, protects CSRF mutations, paginates, and audits actions', async () => {
    const unauthorized = await fetch(`${baseUrl}/api/admin/inquiries`);
    assert.equal(unauthorized.status, 401);

    const preauth = await getPreauthSession();
    const badCsrf = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { cookie: preauth.cookie, origin: baseUrl, 'content-type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password }),
    });
    assert.equal(badCsrf.status, 403);

    const signedIn = await signIn(adminEmail, preauth);
    assert.equal(signedIn.response.status, 200);
    assert.equal(signedIn.body.user.role, 'admin');
    const sessionCookie = signedIn.cookie;
    cookiePairFromSignedInAdmin = sessionCookie;
    const cookieHeader = signedIn.response.headers.getSetCookie().find((item) => item.startsWith('__Host-manya-admin='));
    assert.match(cookieHeader, /HttpOnly/i);
    assert.match(cookieHeader, /Secure/i);
    assert.match(cookieHeader, /SameSite=Strict/i);

    const sessionResponse = await requestAdmin('/api/admin/session', sessionCookie);
    const session = await json(sessionResponse);
    assert.equal(session.authenticated, true);

    const listResponse = await requestAdmin('/api/admin/inquiries?limit=1&offset=0&search=Security', sessionCookie);
    const list = await json(listResponse);
    assert.equal(listResponse.status, 200);
    assert.equal(list.total, 1);
    assert.equal(list.data.length, 1);
    assert.equal(list.limit, 1);

    const inquiryId = list.data[0].id;
    const noCsrf = await requestAdmin(`/api/admin/inquiries/${inquiryId}/status`, sessionCookie, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'reviewed' }),
    });
    assert.equal(noCsrf.status, 403);

    const updated = await requestAdmin(`/api/admin/inquiries/${inquiryId}/status`, sessionCookie, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'reviewed' }),
    }, session.csrfToken);
    assert.equal(updated.status, 200);
    assert.equal((await json(updated)).data.status, 'reviewed');

    const audit = await pool.query('SELECT action FROM admin_audit_events ORDER BY id');
    assert.ok(audit.rows.some((row) => row.action === 'admin.login'));
    assert.ok(audit.rows.some((row) => row.action === 'inquiry.status_changed'));
  });

  await context.test('does not persist anonymous pre-auth sessions and throttles repeated login failures', async () => {
    const preauth = await getPreauthSession();
    const anonymousSessions = await pool.query('SELECT count(*)::int AS total FROM admin_sessions WHERE user_id IS NULL');
    assert.equal(anonymousSessions.rows[0].total, 0);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          cookie: preauth.cookie,
          origin: baseUrl,
          'content-type': 'application/json',
          'x-csrf-token': preauth.csrfToken,
        },
        body: JSON.stringify({ email: `lockout-${attempt}@example.test`, password: 'Definitely-Wrong-Passphrase' }),
      });
      assert.equal(response.status, 401);
    }
    const locked = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        cookie: preauth.cookie,
        origin: baseUrl,
        'content-type': 'application/json',
        'x-csrf-token': preauth.csrfToken,
      },
      body: JSON.stringify({ email: adminEmail, password }),
    });
    assert.equal(locked.status, 429);
    assert.ok(Number(locked.headers.get('retry-after')) > 0);
    await pool.query('DELETE FROM admin_login_limits');
  });

  await context.test('viewer role cannot change or delete inquiries; logout invalidates admin session', async () => {
    const viewerSignIn = await signIn(viewerEmail);
    assert.equal(viewerSignIn.response.status, 200);
    const viewerSessionResponse = await requestAdmin('/api/admin/session', viewerSignIn.cookie);
    const viewerSession = await json(viewerSessionResponse);
    const inquiryResult = await pool.query('SELECT id FROM inquiries LIMIT 1');
    const inquiryId = inquiryResult.rows[0].id;

    const forbiddenUpdate = await requestAdmin(`/api/admin/inquiries/${inquiryId}/status`, viewerSignIn.cookie, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'contacted' }),
    }, viewerSession.csrfToken);
    assert.equal(forbiddenUpdate.status, 403);

    const forbiddenDelete = await requestAdmin(`/api/admin/inquiries/${inquiryId}`, viewerSignIn.cookie, {
      method: 'DELETE',
    }, viewerSession.csrfToken);
    assert.equal(forbiddenDelete.status, 403);

    const adminSessionResponse = await requestAdmin('/api/admin/session', cookiePairFromSignedInAdmin);
    const adminSession = await json(adminSessionResponse);
    const logout = await requestAdmin('/api/admin/logout', cookiePairFromSignedInAdmin, { method: 'POST' }, adminSession.csrfToken);
    assert.equal(logout.status, 200);
    const afterLogout = await requestAdmin('/api/admin/inquiries', cookiePairFromSignedInAdmin);
    assert.equal(afterLogout.status, 401);
  });

  await context.test('deletes only an explicitly selected inquiry and records an audit event', async () => {
    const signedIn = await signIn(adminEmail);
    assert.equal(signedIn.response.status, 200);
    cookiePairFromSignedInAdmin = signedIn.cookie;
    const adminSessionResponse = await requestAdmin('/api/admin/session', cookiePairFromSignedInAdmin);
    const adminSession = await json(adminSessionResponse);
    const inquiryResult = await pool.query('SELECT id FROM inquiries LIMIT 1');
    const inquiryId = inquiryResult.rows[0].id;
    const deleted = await requestAdmin(`/api/admin/inquiries/${inquiryId}`, cookiePairFromSignedInAdmin, {
      method: 'DELETE',
    }, adminSession.csrfToken);
    assert.equal(deleted.status, 200);
    const count = await pool.query('SELECT count(*)::int AS total FROM inquiries');
    assert.equal(count.rows[0].total, 0);
    const audit = await pool.query("SELECT 1 FROM admin_audit_events WHERE action = 'inquiry.deleted'");
    assert.equal(audit.rows.length, 1);
  });
});

let cookiePairFromSignedInAdmin;
