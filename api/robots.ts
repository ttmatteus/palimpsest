import type {IncomingMessage, ServerResponse} from 'node:http';
import {sendText} from '../server/http.js';
import {getRobotsTxtForSession} from '../server/phases.js';
import {readSession} from '../server/session.js';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const {session} = readSession(req);
  sendText(res, 200, getRobotsTxtForSession(session));
}
