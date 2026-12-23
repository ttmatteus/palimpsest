import type {IncomingMessage, ServerResponse} from 'node:http';
import {
  appendSetCookie,
  readJsonBody,
  sendJson,
} from '../server/http.js';
import {
  getFakeTransitionPayload,
  getFinalSequencePayload,
  getNextPhaseAfter,
  PHASE_NUMBER_BY_ROUTE,
  PHASE_PATHS,
  verifyPhaseAnswer,
} from '../server/phases.js';
import {checkVerifyRateLimit} from '../server/rate-limit.js';
import {readSession, serializeSessionCookie} from '../server/session.js';
import type {VerifyApiResponse} from '../server/types.js';

const VERIFIABLE_PHASES = new Set([
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
]);

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, {ok: false, message: 'Method not allowed'});
    return;
  }

  if (!checkVerifyRateLimit(req)) {
    sendJson(res, 429, {ok: false, message: 'Too many attempts. Try again shortly.'});
    return;
  }

  const body = await readJsonBody(req);
  if (!body) {
    sendJson(res, 400, {ok: false, message: 'Invalid request.'});
    return;
  }

  const phase = typeof body.phase === 'string' ? body.phase.trim() : '';
  const answer = typeof body.answer === 'string' ? body.answer : '';

  if (!VERIFIABLE_PHASES.has(phase) || !answer || answer.length > 160) {
    sendJson(res, 400, {ok: false, message: 'Invalid submission.'});
    return;
  }

  const {session, isNew} = readSession(req);
  const phaseNum = Number.parseInt(phase, 10);

  // Strictly block verification attempts for locked future phases
  if (session.maxPhase < phaseNum) {
    if (isNew) {
      appendSetCookie(res, serializeSessionCookie(session, req));
    }
    sendJson(res, 403, {ok: false, message: 'forbidden.'});
    return;
  }

  if (!verifyPhaseAnswer(phase, answer)) {
    if (isNew) {
      appendSetCookie(res, serializeSessionCookie(session, req));
    }
    const fail: VerifyApiResponse = {ok: false, message: 'not quite.'};
    sendJson(res, 200, fail);
    return;
  }

  if (phase === '11') {
    const updated = {
      ...session,
      maxPhase: 11,
      completed10: true,
    };
    appendSetCookie(res, serializeSessionCookie(updated, req));
    const win: VerifyApiResponse = {
      ok: true,
      completed10: true,
      finalSequence: getFinalSequencePayload(),
    };
    sendJson(res, 200, win);
    return;
  }

  const nextNum = getNextPhaseAfter(phase);
  if (!nextNum) {
    sendJson(res, 500, {ok: false, message: 'Unable to advance.'});
    return;
  }

  const updated = {
    ...session,
    maxPhase: Math.max(session.maxPhase, nextNum),
  };
  appendSetCookie(res, serializeSessionCookie(updated, req));
  const nextRoute = PHASE_NUMBER_BY_ROUTE[nextNum];
  const success: VerifyApiResponse = {
    ok: true,
    message: 'received.',
    nextPath: PHASE_PATHS[nextRoute],
    ...(phase === '10' ? {fakeTransition: getFakeTransitionPayload()} : {}),
  };
  sendJson(res, 200, success);
}
