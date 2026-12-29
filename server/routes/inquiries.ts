import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { inquiryStore } from '../storage/inquiryStore';
import { URGENCY_OPTIONS } from '../../src/data/companyData';
import { InquiryFormData, ServiceType } from '../../src/types';
import {
  sanitizeHeaderField,
  sanitizePlainText,
  isValidEmail,
  isValidPhone,
} from '../../src/utils/security';

const router = Router();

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

// Server-side sliding-window rate limiter (5 submissions per 5 minutes per IP)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const MAX_TRACKED_IPS = 2000;
const ipHits = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return ip.slice(0, 64);
}

function pruneStaleIps(now: number): void {
  if (ipHits.size <= MAX_TRACKED_IPS) return;
  for (const [key, timestamps] of ipHits.entries()) {
    const recent = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length === 0) {
      ipHits.delete(key);
    } else {
      ipHits.set(key, recent);
    }
  }
  while (ipHits.size > MAX_TRACKED_IPS) {
    const oldestIp = ipHits.keys().next().value;
    if (oldestIp === undefined) break;
    ipHits.delete(oldestIp);
  }
}

function enforceInquiryRateLimit(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const now = Date.now();
  const key = getClientIp(req);
  const existing = (ipHits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);

  if (existing.length >= RATE_MAX_REQUESTS) {
    const oldest = Math.min(...existing);
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      success: false,
      error: `Too many inquiry submissions. Please wait ${retryAfterSec} seconds and try again.`,
    });
    return;
  }

  existing.push(now);
  ipHits.delete(key);
  ipHits.set(key, existing);
  pruneStaleIps(now);
  next();
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') {
    next();
    return;
  }

  const expectedHost = (req.headers.host || '').split(',')[0].trim().toLowerCase();

  try {
    const originHost = new URL(origin).host.toLowerCase();
    if (!expectedHost || originHost !== expectedHost) {
      res.status(403).json({
        success: false,
        error: 'Cross-origin inquiry submissions are not permitted.',
      });
      return;
    }
    next();
  } catch {
    res.status(403).json({
      success: false,
      error: 'Invalid request origin.',
    });
  }
}

function requireAdminToken(req: Request, res: Response, next: NextFunction): void {
  const configuredToken = process.env.ADMIN_API_TOKEN?.trim();
  if (!configuredToken) {
    res.status(403).json({
      success: false,
      error:
        'Inquiry admin access is disabled until ADMIN_API_TOKEN is configured on the server.',
    });
    return;
  }
  if (Buffer.byteLength(configuredToken, 'utf8') < 32) {
    res.status(503).json({
      success: false,
      error: 'Inquiry admin access is not available.',
    });
    return;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Authentication required.',
    });
    return;
  }

  const provided = authHeader.slice('Bearer '.length).trim();
  const expectedBuf = Buffer.from(configuredToken, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    res.status(401).json({
      success: false,
      error: 'Invalid credentials.',
    });
    return;
  }

  next();
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

// GET all stored inquiries (Admin Bearer token required)
router.get('/', requireAdminToken, (_req: Request, res: Response) => {
  const inquiries = inquiryStore.getAll();
  res.json({
    success: true,
    total: inquiries.length,
    data: inquiries,
  });
});

// GET inquiry statistics (Admin Bearer token required)
router.get('/stats', requireAdminToken, (_req: Request, res: Response) => {
  const stats = inquiryStore.getStats();
  res.json({
    success: true,
    data: stats,
  });
});

// POST submit new public business inquiry
router.post(
  '/',
  verifySameOrigin,
  enforceInquiryRateLimit,
  (req: Request, res: Response) => {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({
        success: false,
        error: 'Invalid request body. Form data is required.',
      });
      return;
    }

    // Server-side honeypot verification
    if (asString(body.website_hp).trim() !== '') {
      res.status(400).json({
        success: false,
        error: 'Submission could not be processed.',
      });
      return;
    }

    // Strictly type-check, sanitize, and bound all fields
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
    const urgencyLevel = ALLOWED_URGENCY.has(rawUrgency)
      ? rawUrgency
      : URGENCY_OPTIONS[0];

    if (!fullName) {
      res.status(400).json({
        success: false,
        error: 'Contact name is required.',
      });
      return;
    }

    if (!phoneNumber || !isValidPhone(phoneNumber)) {
      res.status(400).json({
        success: false,
        error: 'A valid phone number is required.',
      });
      return;
    }

    if (!emailAddress || !isValidEmail(emailAddress)) {
      res.status(400).json({
        success: false,
        error: 'A valid email address is required.',
      });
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

    const stored = inquiryStore.add(cleanData);

    res.status(201).json({
      success: true,
      message: 'Inquiry received successfully. Our team will contact you shortly.',
      data: {
        inquiryId: stored.id,
        createdAt: stored.createdAt,
        status: stored.status,
        serviceRequired: stored.serviceRequired,
        clientName: stored.fullName,
      },
    });
  }
);

export default router;
