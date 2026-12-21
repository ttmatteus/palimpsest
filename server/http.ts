import type {IncomingMessage, ServerResponse} from 'node:http';

export function appendSetCookie(res: ServerResponse, cookie: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookie);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookie]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookie]);
  }
}

export function setNoStoreHeaders(res: ServerResponse): void {
  res.setHeader(
    'Cache-Control',
    'private, no-store, no-cache, must-revalidate, proxy-revalidate',
  );
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

export function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
): void {
  setNoStoreHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export function sendText(
  res: ServerResponse,
  statusCode: number,
  body: string,
  contentType = 'text/plain; charset=utf-8',
): void {
  setNoStoreHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', contentType);
  res.end(body);
}

export function sendHtml(
  res: ServerResponse,
  statusCode: number,
  html: string,
): void {
  setNoStoreHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.end(html);
}

export function sendRedirect(res: ServerResponse, location: string): void {
  setNoStoreHeaders(res);
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

export function getRequestUrl(req: IncomingMessage): URL {
  const host = req.headers.host || 'localhost';
  const rawUrl = req.url || '/';
  return new URL(rawUrl, `http://${host}`);
}

export function getRequestedRoutePath(req: IncomingMessage): string {
  const url = getRequestUrl(req);
  const queryRoute = url.searchParams.get('__route') || url.searchParams.get('path');
  if (queryRoute) {
    return queryRoute.startsWith('/') ? queryRoute : `/${queryRoute}`;
  }
  return url.pathname || '/';
}

export async function readJsonBody(
  req: IncomingMessage,
  maxBytes = 4096,
): Promise<Record<string, unknown> | null> {
  // Vercel/Express may already have parsed req.body
  const maybeReq = req as IncomingMessage & {body?: unknown};
  if (maybeReq.body && typeof maybeReq.body === 'object' && !Buffer.isBuffer(maybeReq.body)) {
    return maybeReq.body as Record<string, unknown>;
  }
  if (typeof maybeReq.body === 'string') {
    try {
      const parsed = JSON.parse(maybeReq.body);
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const done = (value: Record<string, unknown> | null) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        done(null);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        if (!text) return done({});
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          done(parsed as Record<string, unknown>);
        } else {
          done(null);
        }
      } catch {
        done(null);
      }
    });

    req.on('error', () => done(null));
  });
}
