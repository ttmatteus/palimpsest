import type {IncomingMessage} from 'node:http';

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS_PER_WINDOW = 30;

const buckets = new Map<string, {count: number; resetAt: number}>();

function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkVerifyRateLimit(req: IncomingMessage): boolean {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = buckets.get(ip);

  if (!entry || now >= entry.resetAt) {
    buckets.set(ip, {count: 1, resetAt: now + WINDOW_MS});
    if (buckets.size > 500) {
      for (const [key, value] of buckets.entries()) {
        if (now >= value.resetAt) {
          buckets.delete(key);
        }
      }
    }
    return true;
  }

  if (entry.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return false;
  }

  entry.count += 1;
  return true;
}
