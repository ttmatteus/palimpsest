import type {IncomingMessage, ServerResponse} from 'node:http';
import {servePrivateAsset} from '../server/assets.js';
import {sendText} from '../server/http.js';
import {canAccessAsset, PRIVATE_ASSETS} from '../server/phases.js';
import {readSession} from '../server/session.js';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const {session} = readSession(req);
  const spec = PRIVATE_ASSETS['catalog-xml'];

  if (!canAccessAsset(spec, session)) {
    sendText(res, 404, 'Not found');
    return;
  }

  try {
    await servePrivateAsset(req, res, spec);
  } catch (error) {
    console.error('Catalog serving failed:', error);
    if (!res.headersSent) {
      sendText(res, 500, 'Unavailable');
    }
  }
}
