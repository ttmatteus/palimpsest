import crypto from 'node:crypto';
import type {IncomingMessage} from 'node:http';
import type {SessionData} from './types.js';

export const SESSION_COOKIE_NAME = 'palimpsest_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MAX_PHASE_NUMBER = 11;

let ephemeralDevSecret: string | null = null;

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
    if (!envSecret) {
      throw new Error(
        'SESSION_SECRET environment variable must be set (minimum 16 characters) in production.',
      );
    }
    throw new Error('SESSION_SECRET must be at least 16 characters long.');
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  try {
    return Buffer.from(padded, 'base64');
  } catch {
    return null;
  }
}

function signPayload(encodedPayload: string): string {
  const hmac = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest();
  return base64UrlEncode(hmac);
}

export function createInitialSession(): SessionData {
  return {
    v: 1,
    maxPhase: 1,
    completed10: false,
    iat: Math.floor(Date.now() / 1000),
  };
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function readSession(req: IncomingMessage): {
  session: SessionData;
  isNew: boolean;
} {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) {
    return {session: createInitialSession(), isNew: true};
  }

  const parts = raw.split('.');
  if (parts.length !== 2) {
    return {session: createInitialSession(), isNew: true};
  }

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return {session: createInitialSession(), isNew: true};
  }

  const expectedSig = signPayload(encodedPayload);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return {session: createInitialSession(), isNew: true};
  }

  const decodedBuf = base64UrlDecode(encodedPayload);
  if (!decodedBuf) {
    return {session: createInitialSession(), isNew: true};
  }

  try {
    const parsed = JSON.parse(decodedBuf.toString('utf8')) as Partial<SessionData>;
    if (
      parsed.v !== 1 ||
      typeof parsed.maxPhase !== 'number' ||
      !Number.isInteger(parsed.maxPhase) ||
      parsed.maxPhase < 1 ||
      parsed.maxPhase > MAX_PHASE_NUMBER ||
      typeof parsed.completed10 !== 'boolean' ||
      typeof parsed.iat !== 'number' ||
      !Number.isFinite(parsed.iat)
    ) {
      return {session: createInitialSession(), isNew: true};
    }

    // Completing the final puzzle also unlocks the final sequence phase.
    const normalized: SessionData = {
      v: 1,
      maxPhase: parsed.completed10 ? MAX_PHASE_NUMBER : parsed.maxPhase,
      completed10: parsed.completed10,
      iat: parsed.iat,
    };
    return {session: normalized, isNew: false};
  } catch {
    return {session: createInitialSession(), isNew: true};
  }
}

function shouldUseSecureCookie(req: IncomingMessage): boolean {
  if (process.env.FORCE_SECURE_COOKIE === '1') return true;
  if (process.env.FORCE_SECURE_COOKIE === '0') return false;
  if (process.env.VERCEL === '1') return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return false;
}

export function serializeSessionCookie(
  session: SessionData,
  req: IncomingMessage,
): string {
  const encodedPayload = base64UrlEncode(JSON.stringify(session));
  const sig = signPayload(encodedPayload);
  const value = `${encodedPayload}.${sig}`;
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (shouldUseSecureCookie(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
