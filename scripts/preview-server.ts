import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import assetHandler from '../api/asset.js';
import catalogHandler from '../api/catalog.js';
import pageHandler from '../api/page.js';
import phaseHandler from '../api/phase.js';
import robotsHandler from '../api/robots.js';
import verifyHandler from '../api/verify.js';
import {renderPhaseHtml} from '../server/html.js';
import {
  getFakeTransitionPayload,
  PHASE_PATHS,
} from '../server/phases.js';
import {serializeSessionCookie} from '../server/session.js';
import type {SessionData} from '../server/types.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({limit: '8kb'}));

const distAssetsDir = path.resolve(process.cwd(), 'dist', 'assets');
app.use('/assets', express.static(distAssetsDir));
app.use('/assets', (_req, res) => res.status(404).type('text/plain').send('Not found'));

app.get('/__preview/limen', (req, res) => {
  const previewSession: SessionData = {
    v: 1,
    maxPhase: 10,
    completed10: false,
    iat: Math.floor(Date.now() / 1000),
  };
  res.setHeader('Set-Cookie', serializeSessionCookie(previewSession, req));
  res.redirect('/ante-vitam/');
});

app.get('/__preview/final', (req, res) => {
  const previewSession: SessionData = {
    v: 1,
    maxPhase: 11,
    completed10: true,
    iat: Math.floor(Date.now() / 1000),
  };
  res.setHeader('Set-Cookie', serializeSessionCookie(previewSession, req));
  res.redirect('/the-last-word/');
});

app.get('/__preview/fake', async (req, res) => {
  const previewSession: SessionData = {
    v: 1,
    maxPhase: 11,
    completed10: false,
    iat: Math.floor(Date.now() / 1000),
  };
  res.setHeader('Set-Cookie', serializeSessionCookie(previewSession, req));
  const html = await renderPhaseHtml('10');
  const bootstrap = JSON.stringify({
    nextPath: PHASE_PATHS['11'],
    data: getFakeTransitionPayload(),
  }).replace(/</g, '\\u003c');
  const injected = html.replace(
    '</head>',
    `    <script>window.__PALIMPSEST_PREVIEW_FAKE__ = ${bootstrap};</script>\n  </head>`,
  );
  res.setHeader('Cache-Control', 'no-store');
  res.type('html').send(injected);
});

app.get('/__preview/reveal', (req, res) => {
  const previewSession: SessionData = {v:1,maxPhase:11,completed10:true,iat:Math.floor(Date.now()/1000)};
  res.setHeader('Set-Cookie',serializeSessionCookie(previewSession,req));
  res.redirect('/the-last-word/?replay'+(req.query.inspect?'&inspect=1':''));
});

app.get('/__preview/letter', (req, res) => {
  const previewSession: SessionData = {
    v: 1,
    maxPhase: 11,
    completed10: false,
    iat: Math.floor(Date.now() / 1000),
  };
  res.setHeader('Set-Cookie', serializeSessionCookie(previewSession, req));
  res.redirect('/the-last-word/');
});

app.all('/api/phase', (req, res) => void phaseHandler(req, res));
app.all('/api/verify', (req, res) => void verifyHandler(req, res));
app.all('/api/asset/:name', (req, res) => void assetHandler(req, res));
app.all('/api/asset', (req, res) => void assetHandler(req, res));
app.all('/api/robots', (req, res) => void robotsHandler(req, res));
app.all('/api/catalog', (req, res) => void catalogHandler(req, res));
app.get('/robots.txt', (req, res) => void robotsHandler(req, res));
app.get('/lacuna/catalog.xml', (req, res) => void catalogHandler(req, res));
app.use((req, res) => void pageHandler(req, res));

const port = 37815;
app.listen(port, '127.0.0.1', () => {
  console.log(`PALIMPSEST preview server listening on http://127.0.0.1:${port}`);
});
