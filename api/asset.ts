import type {IncomingMessage, ServerResponse} from 'node:http';
import {servePrivateAsset} from '../server/assets.js';
import {getRequestUrl, sendText} from '../server/http.js';
import {canAccessAsset, PRIVATE_ASSETS} from '../server/phases.js';
import {readSession} from '../server/session.js';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method not allowed');
    return;
  }

  const url = getRequestUrl(req);
  let assetName = url.searchParams.get('name') || '';

  // Also support direct /api/asset/<name> without rewrite param (e.g. local Express)
  if (!assetName) {
    const match = /^\/api\/asset\/([^/?#]+)$/.exec(url.pathname);
    if (match) {
      assetName = decodeURIComponent(match[1]);
    }
  }

  // Strict allowlist lookup (zero path traversal possible)
  if (!Object.prototype.hasOwnProperty.call(PRIVATE_ASSETS, assetName)) {
    sendText(res, 404, 'Not found');
    return;
  }

  const spec = PRIVATE_ASSETS[assetName];
  if (assetName === 'catalog-xml') {
    // Catalog is served exclusively via /lacuna/catalog.xml
    sendText(res, 404, 'Not found');
    return;
  }

  const {session} = readSession(req);
  if (!canAccessAsset(spec, session)) {
    sendText(res, 403, 'Forbidden');
    return;
  }

  try {
    await servePrivateAsset(req, res, spec);
  } catch (error) {
    console.error('Asset serving failed:', error);
    if (!res.headersSent) {
      sendText(res, 500, 'Asset unavailable');
    } else {
      res.destroy();
    }
  }
}
