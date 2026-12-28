/**
 * Enterprise Security Utility for Manya Enterprise
 * Provides defenses against:
 * 1. Cross-Site Scripting (XSS)
 * 2. Email Header Injection (CRLF / SMTP Splitting)
 * 3. Automated Spambot Crawlers & Scrapers (Honeypot + Submission timing)
 * 4. Denial of Service & Form Flooding (Rate Limiting)
 * 5. Input Buffer Overflows (Strict length constraints)
 */

// Rate limit configuration: Max 5 inquiries per 5 minutes per client browser
const RATE_LIMIT_KEY = 'me_sec_rl_inquiry';
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Removes control characters, null bytes, dangerous markup, and script protocols
 * without HTML-entity double-encoding (safe for React JSX and plain-text mail/WhatsApp).
 */
export const sanitizePlainText = (input: string, maxLength = 2000): string => {
  if (!input || typeof input !== 'string') return '';

  return input
    .slice(0, maxLength)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '')
    .replace(/\b(?:javascript|vbscript|data)\s*:/gi, '')
    .replace(/\bon[a-z]+\s*=/gi, '')
    .trim();
};

/**
 * Strips HTML tags, script injection, javascript: protocols, and encodes dangerous characters
 * for contexts expecting HTML-escaped output.
 */
export const sanitizeText = (input: string, maxLength = 2000): string => {
  const cleaned = sanitizePlainText(input, maxLength);
  if (!cleaned) return '';

  return cleaned
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
};

/**
 * Validates that a URL uses an explicit safe protocol (blocks javascript:, data:, vbscript:).
 */
export const isSafeExternalUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
};

/**
 * Prevents Email Header Injection (SMTP CRLF Splitting)
 * Strips carriage returns, line feeds, null bytes, and control characters for single-line fields.
 */
export const sanitizeHeaderField = (input: string, maxLength = 150): string => {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F\r\n\t\f\v\u200B-\u200D\uFEFF]/g, ' ')
    .replace(/[<>"'`;=]/g, '')
    .slice(0, maxLength)
    .trim();
};

/**
 * Validates Email against strict standard RFC 5322 format, disallowing header injection
 */
export const isValidEmail = (email: string): boolean => {
  if (!email || typeof email !== 'string') return false;
  if (email.length > 254) return false;

  // Disallow CRLF or whitespace characters
  if (/[\r\n\s]/.test(email)) return false;

  // Strict email regex pattern
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return emailRegex.test(email);
};

/**
 * Validates Phone numbers allowing standard international/Indian formats (+91, 10-digit, spaces, dashes)
 */
export const isValidPhone = (phone: string): boolean => {
  if (!phone || typeof phone !== 'string') return false;
  if (phone.length < 8 || phone.length > 20) return false;

  // Must only contain digits, spaces, hyphens, parentheses, or leading plus
  const phoneRegex = /^\+?[0-9\s\-()]{8,20}$/;
  return phoneRegex.test(phone);
};

function readRateHistory(): number[] {
  const raw = localStorage.getItem(RATE_LIMIT_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  const now = Date.now();
  return parsed.filter(
    (ts): ts is number => typeof ts === 'number' && Number.isFinite(ts) && now - ts < WINDOW_MS
  );
}

/**
 * Client-side Rate Limiting Check (paired with authoritative server-side limiter)
 */
export const checkRateLimit = (): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} => {
  try {
    const now = Date.now();
    const history = readRateHistory();

    if (history.length >= MAX_ATTEMPTS) {
      const oldest = Math.min(...history);
      const retryAfterSeconds = Math.ceil((oldest + WINDOW_MS - now) / 1000);
      return {
        allowed: false,
        remainingAttempts: 0,
        retryAfterSeconds: Math.max(1, retryAfterSeconds),
      };
    }

    return {
      allowed: true,
      remainingAttempts: MAX_ATTEMPTS - history.length,
      retryAfterSeconds: 0,
    };
  } catch {
    return { allowed: true, remainingAttempts: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }
};

/**
 * Records a successful submission to client-side rate limiter
 */
export const recordRateLimitAttempt = (): void => {
  try {
    const history = readRateHistory();
    history.push(Date.now());
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(history));
  } catch {
    // Graceful no-op
  }
};

/**
 * Bot Detection: Checks whether form was completed inhumanly fast (< 1.5 seconds)
 */
export const isHumanTiming = (mountTimestamp: number, minSeconds = 1.5): boolean => {
  const elapsed = (Date.now() - mountTimestamp) / 1000;
  return elapsed >= minSeconds;
};
