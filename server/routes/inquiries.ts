import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { Pool } from 'pg';
import { URGENCY_OPTIONS } from '../../src/data/companyData';
import { InquiryFormData, ServiceType } from '../../src/types';
import {
  sanitizeHeaderField,
  sanitizePlainText,
  isValidEmail,
  isValidPhone,
} from '../../src/utils/security';
import { InquiryRepository } from '../storage/inquiryStore';

const ALLOWED_SERVICES: ReadonlySet<string> = new Set<ServiceType>([
  'ETP Plant Setup',
  'ETP Chemical Supply',
  'Chlorination Plant',
  'Air Diffuser System',
  'Bectofine',
  'Labor Supply',
  'Other',
]);
const ALLOWED_URGENCY: ReadonlySet<string> = new Set<string>(URGENCY_OPTIONS);
const RATE_WINDOW_MINUTES = 5;
const RATE_MAX_REQUESTS = 5;
let lastRateLimitCleanup = 0;

function getClientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function enforceInquiryRateLimit(pool: Pool, appSecret: string) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const keyHash = crypto.createHmac('sha256', appSecret).update(getClientIp(req)).digest('hex');
      const result = await pool.query<{ attempt_count: number; window_started_at: Date | string }>(
        `INSERT INTO inquiry_rate_limits (key_hash, window_started_at, attempt_count)
         VALUES ($1, now(), 1)
         ON CONFLICT (key_hash) DO UPDATE SET
           attempt_count = CASE
             WHEN inquiry_rate_limits.window_started_at < now() - ($2::int * interval '1 minute') THEN 1
             ELSE inquiry_rate_limits.attempt_count + 1
           END,
           window_started_at = CASE
             WHEN inquiry_rate_limits.window_started_at < now() - ($2::int * interval '1 minute') THEN now()
             ELSE inquiry_rate_limits.window_started_at
           END
         RETURNING attempt_count, window_started_at`,
        [keyHash, RATE_WINDOW_MINUTES]
      );
      const { attempt_count: attempts, window_started_at: windowStartedAt } = result.rows[0];
      if (attempts > RATE_MAX_REQUESTS) {
        const startedAt = new Date(windowStartedAt).getTime();
        const retryAfterSec = Math.max(1, Math.ceil((startedAt + RATE_WINDOW_MINUTES * 60_000 - Date.now()) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({ success: false, error: 'Too many inquiry submissions. Please try again later.' });
        return;
      }
      const now = Date.now();
      if (now - lastRateLimitCleanup > 60 * 60 * 1000) {
        lastRateLimitCleanup = now;
        await pool.query("DELETE FROM inquiry_rate_limits WHERE window_started_at < now() - interval '1 day'");
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') {
    next();
    return;
  }
  const expectedHost = (req.headers.host || '').split(',')[0].trim().toLowerCase();
  const expectedProtocol = req.secure ? 'https:' : 'http:';
  try {
    const parsedOrigin = new URL(origin);
    if (!expectedHost || parsedOrigin.protocol !== expectedProtocol || parsedOrigin.host.toLowerCase() !== expectedHost) {
      res.status(403).json({ success: false, error: 'Cross-origin inquiry submissions are not permitted.' });
      return;
    }
    next();
  } catch {
    res.status(403).json({ success: false, error: 'Invalid request origin.' });
  }
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function createInquiriesRouter(pool: Pool | null, appSecret: string): Router {
  const router = Router();
  if (!pool) {
    router.post('/', (_req, res) => {
      res.status(503).json({ success: false, error: 'Inquiry storage is unavailable.' });
    });
    return router;
  }

  const repository = new InquiryRepository(pool);
  router.post('/', verifySameOrigin, enforceInquiryRateLimit(pool, appSecret), async (req, res, next) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ success: false, error: 'Invalid request body. Form data is required.' });
        return;
      }
      if (asString(body.website_hp).trim() !== '') {
        res.status(400).json({ success: false, error: 'Submission could not be processed.' });
        return;
      }

      const fullName = sanitizeHeaderField(asString(body.fullName), 80);
      const companyName = sanitizeHeaderField(asString(body.companyName), 100);
      const phoneNumber = sanitizeHeaderField(asString(body.phoneNumber), 25);
      const emailAddress = sanitizeHeaderField(asString(body.emailAddress), 100);
      const rawService = sanitizeHeaderField(asString(body.serviceRequired), 80);
      const serviceRequired = (
        ALLOWED_SERVICES.has(rawService) ? rawService : 'ETP Plant Setup'
      ) as ServiceType;
      const message = sanitizePlainText(asString(body.message), 2000);
      const plantCapacity = sanitizeHeaderField(asString(body.plantCapacity), 80);
      const locationCity = sanitizeHeaderField(asString(body.locationCity), 80);
      const rawUrgency = sanitizeHeaderField(asString(body.urgencyLevel), 80);
      const urgencyLevel = ALLOWED_URGENCY.has(rawUrgency) ? rawUrgency : URGENCY_OPTIONS[0];

      if (!fullName) {
        res.status(400).json({ success: false, error: 'Contact name is required.' });
        return;
      }
      if (!phoneNumber || !isValidPhone(phoneNumber)) {
        res.status(400).json({ success: false, error: 'A valid phone number is required.' });
        return;
      }
      if (!emailAddress || !isValidEmail(emailAddress)) {
        res.status(400).json({ success: false, error: 'A valid email address is required.' });
        return;
      }

      const cleanData: InquiryFormData = {
        fullName,
        companyName,
        phoneNumber,
        emailAddress,
        serviceRequired,
        message,
        plantCapacity,
        locationCity,
        urgencyLevel,
      };
      const dedupeInput = [
        emailAddress.toLowerCase(), phoneNumber.replace(/\D/g, ''), serviceRequired,
        message.trim().toLowerCase(),
      ].join('\0');
      const dedupeKey = crypto.createHmac('sha256', appSecret).update(dedupeInput).digest('hex');
      const { inquiry, duplicate } = await repository.add(cleanData, dedupeKey);

      res.status(duplicate ? 200 : 201).json({
        success: true,
        message: duplicate
          ? 'This inquiry was already received recently.'
          : 'Inquiry received successfully. Our team will contact you shortly.',
        duplicate,
        data: {
          inquiryId: inquiry.reference,
          createdAt: inquiry.createdAt,
          status: inquiry.status,
          serviceRequired: inquiry.serviceRequired,
          clientName: inquiry.fullName,
        },
      });
    } catch (error) {
      next(error);
    }
  });
  return router;
}
