import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import assetHandler from '../api/asset.js';
import catalogHandler from '../api/catalog.js';
import pageHandler from '../api/page.js';
import phaseHandler from '../api/phase.js';
import robotsHandler from '../api/robots.js';
import verifyHandler from '../api/verify.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({limit: '8kb'}));

// Public Vite hashed JS/CSS only (no private media assets exist in dist/assets)
const distAssetsDir = path.resolve(process.cwd(), 'dist', 'assets');
app.use('/assets', express.static(distAssetsDir));
app.use('/assets', (_req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

// API routes matching vercel.json
app.all('/api/phase', (req, res) => void phaseHandler(req, res));
app.all('/api/verify', (req, res) => void verifyHandler(req, res));
app.all('/api/asset/:name', (req, res) => void assetHandler(req, res));
app.all('/api/asset', (req, res) => void assetHandler(req, res));
app.all('/api/robots', (req, res) => void robotsHandler(req, res));
app.all('/api/catalog', (req, res) => void catalogHandler(req, res));
app.get('/robots.txt', (req, res) => void robotsHandler(req, res));
app.get('/lacuna/catalog.xml', (req, res) => void catalogHandler(req, res));

// Catch-all HTML route handler (same as Vercel rewrite -> /api/page)
app.use((req, res) => void pageHandler(req, res));

const port = Number.parseInt(process.env.PORT || '3000', 10);
app.listen(port, '127.0.0.1', () => {
  console.log(`PALIMPSEST server listening on http://127.0.0.1:${port}`);
});
