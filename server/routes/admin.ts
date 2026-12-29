import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router, Request, Response, NextFunction } from 'express';
import { Pool } from 'pg';
import { InquiryRepository } from '../storage/inquiryStore';
import { AdminIdentity, StoredInquiry } from '../types/backend';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const PREAUTH_TTL_MS = 10 * 60 * 1000;
const LOGIN_WINDOW_MINUTES = 15;
const MAX_LOGIN_ATTEMPTS = 5;
const BCRYPT_COST = 12;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type AdminRole = AdminIdentity['role'];

interface AdminSession {
  rawToken: string;
  user: AdminIdentity | null;
  preAuth: boolean;
}

interface AdminRequest extends Request {
  adminSession?: AdminSession;
}

interface AdminUserRow {
  id: string;
  email: string;
  password_hash: string;
  role: AdminRole;
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function keyedHash(secret: string, value: string): string {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

function csrfToken(secret: string, sessionToken: string): string {
  return crypto.createHmac('sha256', secret).update(`csrf:${sessionToken}`).digest('base64url');
}

function createPreAuthToken(secret: string, now = Date.now()): string {
  const payload = `p.${now + PREAUTH_TTL_MS}.${crypto.randomBytes(32).toString('base64url')}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function isValidPreAuthToken(secret: string, token: string, now = Date.now()): boolean {
  const [prefix, expiresAtText, nonce, signature, extra] = token.split('.');
  const expiresAt = Number(expiresAtText);
  if (prefix !== 'p' || extra !== undefined || !Number.isSafeInteger(expiresAt) ||
      expiresAt <= now || expiresAt > now + PREAUTH_TTL_MS + 1000 ||
      !/^[A-Za-z0-9_-]{43}$/.test(nonce || '') || !signature) return false;
  const payload = `${prefix}.${expiresAtText}.${nonce}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return safeEqual(expected, signature);
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function cookieName(isProduction: boolean): string {
  return isProduction ? '__Host-manya-admin' : 'manya_admin';
}

function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const separator = pair.indexOf('=');
    if (separator < 0 || pair.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(pair.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function writeCookie(response: Response, name: string, value: string, isProduction: boolean, maxAgeMs: number): void {
  const attributes = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ];
  if (isProduction) attributes.push('Secure');
  response.append('Set-Cookie', attributes.join('; '));
}

function clearCookie(response: Response, name: string, isProduction: boolean): void {
  const attributes = [`${name}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (isProduction) attributes.push('Secure');
  response.append('Set-Cookie', attributes.join('; '));
}

function requestId(request: Request, response: Response): string {
  return String(response.locals.requestId || request.header('x-request-id') || 'unknown');
}

function requireSession(request: AdminRequest, response: Response, next: NextFunction): void {
  if (!request.adminSession?.user) {
    response.status(401).json({ success: false, error: 'Authentication required.' });
    return;
  }
  next();
}

function requireAdmin(request: AdminRequest, response: Response, next: NextFunction): void {
  if (request.adminSession?.user?.role !== 'admin') {
    response.status(403).json({ success: false, error: 'Administrator permission required.' });
    return;
  }
  next();
}

function verifyOrigin(request: Request, response: Response): boolean {
  const origin = request.headers.origin;
  const host = request.headers.host?.split(',')[0].trim().toLowerCase();
  const expectedProtocol = request.secure ? 'https:' : 'http:';
  if (!origin || !host) {
    response.status(403).json({ success: false, error: 'A same-origin request is required.' });
    return false;
  }
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.protocol !== expectedProtocol || parsedOrigin.host.toLowerCase() !== host) {
      response.status(403).json({ success: false, error: 'Cross-origin requests are not permitted.' });
      return false;
    }
  } catch {
    response.status(403).json({ success: false, error: 'Invalid request origin.' });
    return false;
  }
  return true;
}

function requireCsrf(secret: string) {
  return (request: AdminRequest, response: Response, next: NextFunction): void => {
    if (!verifyOrigin(request, response)) return;
    const sessionToken = request.adminSession?.rawToken;
    const supplied = request.header('x-csrf-token') || '';
    if (!sessionToken || !safeEqual(csrfToken(secret, sessionToken), supplied)) {
      response.status(403).json({ success: false, error: 'Invalid request verification token.' });
      return;
    }
    next();
  };
}

function validInquiryId(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function createAdminRouter(pool: Pool, appSecret: string, isProduction: boolean): Router {
  const router = Router();
  const repository = new InquiryRepository(pool);
  const name = cookieName(isProduction);
  let lastCleanup = 0;

  router.use(async (request: AdminRequest, response, next) => {
    try {
      const token = readCookie(request, name);
      if (token && isValidPreAuthToken(appSecret, token)) {
        request.adminSession = { rawToken: token, user: null, preAuth: true };
        next();
        return;
      }
      if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
        if (token) clearCookie(response, name, isProduction);
        next();
        return;
      }
      const result = await pool.query<{
        user_id: string;
        email: string;
        role: AdminRole;
      }>(
        `SELECT s.user_id, u.email, u.role
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > now()
           AND u.disabled_at IS NULL`,
        [sha256(token)]
      );
      const session = result.rows[0];
      if (!session) {
        clearCookie(response, name, isProduction);
        next();
        return;
      }
      request.adminSession = {
        rawToken: token,
        user: { id: session.user_id, email: session.email, role: session.role },
        preAuth: false,
      };
      next();
    } catch (error) {
      next(error);
    }
  });

  router.get('/session', async (request: AdminRequest, response, next) => {
    try {
      const now = Date.now();
      if (now - lastCleanup > 60 * 60 * 1000) {
        lastCleanup = now;
        await Promise.all([
          pool.query('DELETE FROM admin_sessions WHERE expires_at <= now()'),
          pool.query("DELETE FROM admin_login_limits WHERE window_started_at < now() - interval '1 day'"),
        ]);
      }
      let session = request.adminSession;
      if (!session) {
        const token = createPreAuthToken(appSecret, now);
        writeCookie(response, name, token, isProduction, PREAUTH_TTL_MS);
        session = { rawToken: token, user: null, preAuth: true };
      }
      response.setHeader('Cache-Control', 'no-store');
      response.json({
        success: true,
        authenticated: Boolean(session.user),
        user: session.user,
        csrfToken: csrfToken(appSecret, session.rawToken),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', requireCsrf(appSecret), async (request: AdminRequest, response, next) => {
    try {
      if (!request.adminSession?.preAuth || request.adminSession.user) {
        response.status(403).json({ success: false, error: 'Refresh the sign-in page and try again.' });
        return;
      }
      const email = typeof request.body?.email === 'string'
        ? request.body.email.trim().toLowerCase().slice(0, 254)
        : '';
      const password = typeof request.body?.password === 'string' ? request.body.password : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          password.length < 14 || Buffer.byteLength(password, 'utf8') > 72) {
        response.status(400).json({ success: false, error: 'Invalid email or password format.' });
        return;
      }

      const rateKeys = [
        keyedHash(appSecret, `ip:${request.ip || 'unknown'}`),
        keyedHash(appSecret, `account:${email}`),
      ].sort();
      const limitClient = await pool.connect();
      let attemptWindows: Array<{ attempt_count: number; window_started_at: Date | string }>;
      try {
        await limitClient.query('BEGIN');
        attemptWindows = [];
        for (const keyHash of rateKeys) {
          const attempts = await limitClient.query<{
            attempt_count: number;
            window_started_at: Date | string;
          }>(
            `INSERT INTO admin_login_limits (key_hash, window_started_at, attempt_count)
             VALUES ($1, now(), 1)
             ON CONFLICT (key_hash) DO UPDATE SET
               attempt_count = CASE
                 WHEN admin_login_limits.window_started_at < now() - ($2::int * interval '1 minute') THEN 1
                 ELSE admin_login_limits.attempt_count + 1
               END,
               window_started_at = CASE
                 WHEN admin_login_limits.window_started_at < now() - ($2::int * interval '1 minute') THEN now()
                 ELSE admin_login_limits.window_started_at
               END
             RETURNING attempt_count, window_started_at`,
            [keyHash, LOGIN_WINDOW_MINUTES]
          );
          attemptWindows.push(attempts.rows[0]);
        }
        await limitClient.query('COMMIT');
      } catch (error) {
        await limitClient.query('ROLLBACK');
        throw error;
      } finally {
        limitClient.release();
      }
      const throttledWindows = attemptWindows
        .filter((window) => window.attempt_count > MAX_LOGIN_ATTEMPTS);
      if (throttledWindows.length) {
        const retryAfter = Math.max(...throttledWindows.map((window) => {
          const startedAt = new Date(window.window_started_at).getTime();
          return Math.max(1, Math.ceil((startedAt + LOGIN_WINDOW_MINUTES * 60_000 - Date.now()) / 1000));
        }));
        response.setHeader('Retry-After', String(retryAfter));
        response.status(429).json({ success: false, error: 'Too many sign-in attempts. Try again later.' });
        return;
      }

      const userResult = await pool.query<AdminUserRow>(
        `SELECT id, email, password_hash, role FROM admin_users
         WHERE email = $1 AND disabled_at IS NULL`,
        [email]
      );
      const user = userResult.rows[0];
      const passwordMatches = user
        ? await bcrypt.compare(password, user.password_hash)
        : (await bcrypt.hash(password, BCRYPT_COST), false);
      if (!user || !passwordMatches) {
        console.warn(JSON.stringify({ event: 'admin_login_failed', requestId: requestId(request, response) }));
        response.status(401).json({ success: false, error: 'Email or password is incorrect.' });
        return;
      }

      const currentToken = request.adminSession?.rawToken;
      if (!currentToken) {
        response.status(403).json({ success: false, error: 'Request session expired. Reload and try again.' });
        return;
      }
      const sessionToken = crypto.randomBytes(32).toString('base64url');
      const sessionHash = sha256(sessionToken);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(
          'INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
          [sessionHash, user.id, new Date(Date.now() + SESSION_TTL_MS)]
        );
        await client.query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [user.id]);
        await client.query('DELETE FROM admin_login_limits WHERE key_hash = ANY($1::char(64)[])', [rateKeys]);
        await client.query(
          `INSERT INTO admin_audit_events (actor_id, action, request_id)
           VALUES ($1, 'admin.login', $2)`,
          [user.id, requestId(request, response)]
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
      writeCookie(response, name, sessionToken, isProduction, SESSION_TTL_MS);
      response.json({
        success: true,
        user: { id: user.id, email: user.email, role: user.role },
        csrfToken: csrfToken(appSecret, sessionToken),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/logout', requireSession, requireCsrf(appSecret), async (request: AdminRequest, response, next) => {
    try {
      const session = request.adminSession!;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(session.rawToken)]);
        await client.query(
          `INSERT INTO admin_audit_events (actor_id, action, request_id)
           VALUES ($1, 'admin.logout', $2)`,
          [session.user!.id, requestId(request, response)]
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
      clearCookie(response, name, isProduction);
      response.json({ success: true });
    } catch (error) {
      next(error);
    }
  });

  router.get('/inquiries', requireSession, async (request: AdminRequest, response, next) => {
    try {
      const limitValue = Number(request.query.limit ?? 20);
      const offsetValue = Number(request.query.offset ?? 0);
      const status = typeof request.query.status === 'string' ? request.query.status : undefined;
      const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 100) : undefined;
      if (!Number.isInteger(limitValue) || limitValue < 1 || limitValue > 100 ||
          !Number.isInteger(offsetValue) || offsetValue < 0 || offsetValue > 1_000_000 ||
          (status && !['new', 'reviewed', 'contacted'].includes(status))) {
        response.status(400).json({ success: false, error: 'Invalid pagination or filter.' });
        return;
      }
      const page = await repository.list({
        limit: limitValue,
        offset: offsetValue,
        status: status as StoredInquiry['status'] | undefined,
        search,
      });
      response.json({ success: true, ...page });
    } catch (error) {
      next(error);
    }
  });

  router.get('/inquiries/stats', requireSession, async (_request, response, next) => {
    try {
      response.json({ success: true, data: await repository.stats() });
    } catch (error) {
      next(error);
    }
  });

  router.get('/inquiries/:id', requireSession, async (request, response, next) => {
    try {
      if (!validInquiryId(request.params.id)) {
        response.status(400).json({ success: false, error: 'Invalid inquiry identifier.' });
        return;
      }
      const inquiry = await repository.getById(request.params.id);
      if (!inquiry) {
        response.status(404).json({ success: false, error: 'Inquiry not found.' });
        return;
      }
      response.json({ success: true, data: inquiry });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    '/inquiries/:id/status',
    requireSession,
    requireAdmin,
    requireCsrf(appSecret),
    async (request: AdminRequest, response, next) => {
      try {
        const { id } = request.params;
        const status = request.body?.status;
        if (!validInquiryId(id) || !['new', 'reviewed', 'contacted'].includes(status)) {
          response.status(400).json({ success: false, error: 'Invalid inquiry status update.' });
          return;
        }
        const inquiry = await repository.setStatus(
          id,
          status as StoredInquiry['status'],
          request.adminSession!.user!.id,
          requestId(request, response)
        );
        if (!inquiry) {
          response.status(404).json({ success: false, error: 'Inquiry not found.' });
          return;
        }
        response.json({ success: true, data: inquiry });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/inquiries/:id',
    requireSession,
    requireAdmin,
    requireCsrf(appSecret),
    async (request: AdminRequest, response, next) => {
      try {
        const { id } = request.params;
        if (!validInquiryId(id)) {
          response.status(400).json({ success: false, error: 'Invalid inquiry identifier.' });
          return;
        }
        const deleted = await repository.delete(
          id,
          request.adminSession!.user!.id,
          requestId(request, response)
        );
        if (!deleted) {
          response.status(404).json({ success: false, error: 'Inquiry not found.' });
          return;
        }
        response.json({ success: true });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
