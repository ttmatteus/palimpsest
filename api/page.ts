import type {IncomingMessage, ServerResponse} from 'node:http';
import {
  appendSetCookie,
  getRequestedRoutePath,
  getRequestUrl,
  sendHtml,
  sendRedirect,
} from '../server/http.js';
import {renderNotFoundHtml, renderPhaseHtml} from '../server/html.js';
import {resolveAuthorizedRoute} from '../server/phases.js';
import {readSession, serializeSessionCookie} from '../server/session.js';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = getRequestUrl(req);
  const routePath = getRequestedRoutePath(req);
  const wantsReplay = url.searchParams.has('replay');

  const {session, isNew} = readSession(req);
  const resolution = resolveAuthorizedRoute(routePath, session, wantsReplay);

  const sessionToPersist = resolution.updatedSession ?? (isNew ? session : null);
  if (sessionToPersist) {
    appendSetCookie(res, serializeSessionCookie(sessionToPersist, req));
  }

  if (resolution.status === 'not-found') {
    sendHtml(res, 404, renderNotFoundHtml());
    return;
  }

  if (resolution.status === 'redirect' && resolution.redirectTo) {
    sendRedirect(res, resolution.redirectTo);
    return;
  }

  const html = await renderPhaseHtml(resolution.route!);
  sendHtml(res, 200, html);
}
