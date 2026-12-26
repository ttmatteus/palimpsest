import fs from 'node:fs';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {Readable} from 'node:stream';
import {get, issueSignedToken, presignUrl} from '@vercel/blob';
import type {PrivateAssetSpec} from './phases.js';
import {sendText, setNoStoreHeaders} from './http.js';

function isBlobConfigured(): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  if (
    process.env.VERCEL === '1' &&
    (process.env.BLOB_STORE_ID || process.env.VERCEL_OIDC_TOKEN)
  ) {
    return true;
  }
  return false;
}

function getLocalPrivateAssetsDir(): string {
  return path.resolve(process.cwd(), 'private', 'assets');
}

function setPrivateAssetHeaders(
  res: ServerResponse,
  spec: PrivateAssetSpec,
  extra?: {contentLength?: number; contentRange?: string; acceptRanges?: string},
): void {
  setNoStoreHeaders(res);
  res.setHeader('Content-Type', spec.contentType);
  res.setHeader('Content-Disposition', `inline; filename="${spec.downloadName}"`);
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (extra?.acceptRanges) {
    res.setHeader('Accept-Ranges', extra.acceptRanges);
  }
  if (extra?.contentRange) {
    res.setHeader('Content-Range', extra.contentRange);
  }
  if (typeof extra?.contentLength === 'number') {
    res.setHeader('Content-Length', String(extra.contentLength));
  }
}

async function serveFromLocalDisk(
  req: IncomingMessage,
  res: ServerResponse,
  spec: PrivateAssetSpec,
): Promise<void> {
  const baseDir = getLocalPrivateAssetsDir();
  const fullPath = path.resolve(baseDir, spec.localFilename);
  if (!fullPath.startsWith(baseDir + path.sep)) {
    sendText(res, 403, 'Forbidden');
    return;
  }

  let stat: fs.Stats;
  try {
    stat = await fs.promises.stat(fullPath);
  } catch {
    sendText(res, 404, 'Not found');
    return;
  }

  const rangeHeader = req.headers.range;
  const isAudio = spec.contentType.startsWith('audio/') || spec.contentType.startsWith('video/');
  if (rangeHeader && isAudio) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2]
        ? Math.min(Number.parseInt(match[2], 10), stat.size - 1)
        : stat.size - 1;
      if (start >= 0 && end >= start && start < stat.size) {
        res.statusCode = 206;
        setPrivateAssetHeaders(res, spec, {
          contentLength: end - start + 1,
          contentRange: `bytes ${start}-${end}/${stat.size}`,
          acceptRanges: 'bytes',
        });
        fs.createReadStream(fullPath, {start, end}).pipe(res);
        return;
      }
      res.statusCode = 416;
      setNoStoreHeaders(res);
      res.setHeader('Content-Range', `bytes */${stat.size}`);
      res.end();
      return;
    }
  }

  res.statusCode = 200;
  setPrivateAssetHeaders(res, spec, {
    contentLength: stat.size,
    acceptRanges: isAudio ? 'bytes' : undefined,
  });
  fs.createReadStream(fullPath).pipe(res);
}

async function serveFromVercelBlob(
  req: IncomingMessage,
  res: ServerResponse,
  spec: PrivateAssetSpec,
): Promise<void> {
  const deliveryMode = process.env.BLOB_DELIVERY_MODE?.toLowerCase();
  const usePresigned =
    deliveryMode === 'presigned' ||
    (deliveryMode !== 'stream' && Boolean(spec.preferPresigned));

  if (usePresigned) {
    const validUntil = Date.now() + 2 * 60 * 1000; // 2 minutes
    const signedToken = await issueSignedToken({
      pathname: spec.blobPathname,
      operations: ['get'],
      validUntil,
    });
    const {presignedUrl} = await presignUrl(signedToken, {
      operation: 'get',
      pathname: spec.blobPathname,
      access: 'private',
      validUntil,
    });

    setNoStoreHeaders(res);
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.statusCode = 307;
    res.setHeader('Location', presignedUrl);
    res.end();
    return;
  }

  const forwardHeaders: Record<string, string> = {};
  if (typeof req.headers.range === 'string') {
    forwardHeaders.range = req.headers.range;
  }

  const result = await get(spec.blobPathname, {
    access: 'private',
    headers: Object.keys(forwardHeaders).length > 0 ? forwardHeaders : undefined,
  });

  if (!result || result.statusCode !== 200 || !result.stream) {
    sendText(res, 404, 'Not found');
    return;
  }

  const contentRange = result.headers.get('content-range') || undefined;
  const acceptRanges = result.headers.get('accept-ranges') || undefined;
  const contentLengthHeader = result.headers.get('content-length');
  const parsedLen = contentLengthHeader
    ? Number.parseInt(contentLengthHeader, 10)
    : undefined;

  res.statusCode = contentRange ? 206 : 200;
  setPrivateAssetHeaders(res, spec, {
    contentLength: Number.isFinite(parsedLen) ? parsedLen : result.blob.size,
    contentRange,
    acceptRanges:
      acceptRanges || (spec.contentType.startsWith('audio/') ? 'bytes' : undefined),
  });

  const nodeStream = Readable.fromWeb(
    result.stream as unknown as import('node:stream/web').ReadableStream,
  );
  nodeStream.on('error', () => {
    if (!res.headersSent) {
      sendText(res, 500, 'Stream error');
    } else {
      res.destroy();
    }
  });
  nodeStream.pipe(res);
}

export async function servePrivateAsset(
  req: IncomingMessage,
  res: ServerResponse,
  spec: PrivateAssetSpec,
): Promise<void> {
  if (isBlobConfigured()) {
    await serveFromVercelBlob(req, res, spec);
    return;
  }

  // Strictly refuse local filesystem fallback on Vercel production runtime
  if (process.env.VERCEL === '1') {
    sendText(
      res,
      503,
      'Private blob storage is not configured. Set BLOB_READ_WRITE_TOKEN or connect a private Vercel Blob store.',
    );
    return;
  }

  await serveFromLocalDisk(req, res, spec);
}
