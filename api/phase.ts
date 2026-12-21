import type {IncomingMessage, ServerResponse} from 'node:http';
import {
  appendSetCookie,
  getRequestUrl,
  sendJson,
} from '../server/http.js';
import {
  getPhasePayload,
  PHASE_TITLES,
  resolveAuthorizedRoute,
} from '../server/phases.js';
import {readSession, serializeSessionCookie} from '../server/session.js';
import type {PhaseApiResponse} from '../server/types.js';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, {error: 'Method not allowed'});
    return;
  }

  const url = getRequestUrl(req);
  const rawPath = url.searchParams.get('path') || '/';
  const routePath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const wantsReplay =
    url.searchParams.get('replay') === '1' ||
    url.searchParams.get('replay') === 'true';

  const {session, isNew} = readSession(req);
  const resolution = resolveAuthorizedRoute(routePath, session, wantsReplay);
  const activeSession = resolution.updatedSession ?? session;

  if (resolution.updatedSession || isNew) {
    appendSetCookie(res, serializeSessionCookie(activeSession, req));
  }

  if (resolution.status === 'not-found') {
    sendJson(res, 404, {error: 'not found.'});
    return;
  }

  if (resolution.status === 'redirect' && resolution.redirectTo) {
    // Also deliver the authorized fallback phase directly so the SPA renders with zero extra leak
    const fallbackResolution = resolveAuthorizedRoute(
      resolution.redirectTo,
      activeSession,
      false,
    );
    const fallbackRoute = fallbackResolution.route ?? '01';
    const body: PhaseApiResponse = {
      route: fallbackRoute,
      title: PHASE_TITLES[fallbackRoute],
      canonicalPath: fallbackResolution.canonicalPath ?? '/',
      redirectTo: resolution.redirectTo,
      payload: getPhasePayload(fallbackRoute, activeSession, false),
    };
    sendJson(res, 200, body);
    return;
  }

  const route = resolution.route!;
  const body: PhaseApiResponse = {
    route,
    title: PHASE_TITLES[route],
    canonicalPath: resolution.canonicalPath!,
    payload: getPhasePayload(route, activeSession, wantsReplay),
  };
  sendJson(res, 200, body);
}
