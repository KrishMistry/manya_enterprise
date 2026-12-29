import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { once } from 'node:events';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';

const adminToken = 'test-only-admin-token-with-at-least-32-bytes';
let serverProcess;
let serverOutput = '';
let baseUrl;
const projectRoot = process.cwd();

async function findAvailablePort() {
  const listener = net.createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = listener.address().port;
  const closed = once(listener, 'close');
  listener.close();
  await closed;
  return port;
}

before(async () => {
  const port = await findAvailablePort();
  baseUrl = `http://127.0.0.1:${port}`;
  serverProcess = spawn(process.execPath, ['server.js'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      TRUST_PROXY_HOPS: '0',
      ADMIN_API_TOKEN: adminToken,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProcess.stdout.setEncoding('utf8').on('data', (chunk) => {
    serverOutput += chunk;
  });
  serverProcess.stderr.setEncoding('utf8').on('data', (chunk) => {
    serverOutput += chunk;
  });

  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (serverProcess.exitCode !== null) {
      throw new Error(`Test server exited during startup. ${serverOutput}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      // The server may not have bound its port yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  serverProcess.kill('SIGTERM');
  throw new Error(`Test server did not become ready. ${serverOutput}`);
});

after(async () => {
  if (!serverProcess || serverProcess.exitCode !== null) return;
  const exited = once(serverProcess, 'exit');
  serverProcess.kill('SIGTERM');
  await exited;
});

test('production HTTP security regressions', async (context) => {
  await context.test('packages static media and hashes the standalone inline module', async () => {
    const standaloneHtml = readFileSync(path.join(projectRoot, 'dist/index.html'), 'utf8');
    const scriptMatch = standaloneHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch, 'standalone page should contain its app module');

    const scriptHash = createHash('sha256').update(scriptMatch[1]).digest('base64');
    assert.ok(standaloneHtml.includes(`'sha256-${scriptHash}'`));
    assert.doesNotMatch(standaloneHtml, /unsafe-eval|script-src[^;]*'unsafe-inline'/);
    assert.ok(existsSync(path.join(projectRoot, 'dist/src/assets/images/hero_etp_facility_1798306021789.jpg')));
    assert.ok(existsSync(path.join(projectRoot, 'dist/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png')));
  });

  await context.test('serves static public and source media from the production server', async () => {
    const publicImage = await fetch(`${baseUrl}/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png`);
    const sourceImage = await fetch(`${baseUrl}/src/assets/images/hero_etp_facility_1798306021789.jpg`);

    assert.equal(publicImage.status, 200);
    assert.match(publicImage.headers.get('content-type'), /^image\/png/);
    assert.equal(sourceImage.status, 200);
    assert.match(sourceImage.headers.get('content-type'), /^image\/jpeg/);
  });

  await context.test('sends restrictive security headers', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const policy = response.headers.get('content-security-policy');
    const pageResponse = await fetch(baseUrl);
    const pageHtml = await pageResponse.text();

    assert.equal(response.status, 200);
    assert.equal(pageResponse.status, 200);
    assert.match(policy, /script-src 'self'/);
    assert.doesNotMatch(policy, /unsafe-eval|default-src[^;]*https:/);
    assert.match(pageHtml, /http-equiv="Content-Security-Policy"/);
    assert.doesNotMatch(pageHtml, /unsafe-eval|default-src 'self' https:/);
    assert.match(policy, /frame-ancestors 'self'/);
    assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  });

  await context.test('rejects malformed JSON without exposing internals', async () => {
    const response = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, 'Malformed JSON request body.');
    assert.equal('stack' in body, false);
  });

  await context.test('does not trust a forwarded host to validate cross-origin requests', async () => {
    const response = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: {
        origin: 'https://attacker.example',
        'x-forwarded-host': 'attacker.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    assert.equal(response.status, 403);
  });

  await context.test('does not let forwarded IP headers evade inquiry throttling', async () => {
    const inquiry = {
      fullName: 'Security Test',
      companyName: 'Local Test',
      phoneNumber: '+91 99983 78352',
      emailAddress: 'security-test@example.com',
      serviceRequired: 'ETP Plant Setup',
      message: 'Automated local regression test',
      plantCapacity: '',
      locationCity: '',
      urgencyLevel: 'Within 1 month',
    };

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/inquiries`, {
        method: 'POST',
        headers: {
          origin: baseUrl,
          'content-type': 'application/json',
          'x-forwarded-for': `198.51.100.${attempt + 1}`,
        },
        body: JSON.stringify(inquiry),
      });
      assert.equal(response.status, 201);
    }

    const limited = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: {
        origin: baseUrl,
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.88',
      },
      body: JSON.stringify(inquiry),
    });
    assert.equal(limited.status, 429);
  });

  await context.test('requires the admin bearer token and minimizes stored metadata', async () => {
    const unauthorized = await fetch(`${baseUrl}/api/inquiries`);
    assert.equal(unauthorized.status, 401);

    const authorized = await fetch(`${baseUrl}/api/inquiries`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    const body = await authorized.json();

    assert.equal(authorized.status, 200);
    assert.equal(body.total, 5);
    assert.equal('clientIp' in body.data[0], false);
    assert.equal('userAgent' in body.data[0], false);
  });
});