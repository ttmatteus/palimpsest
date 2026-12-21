import fs from 'node:fs';
import path from 'node:path';
import type {PhaseRoute} from './phases.js';
import {PHASE_HTML_COMMENTS, PHASE_TITLES} from './phases.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let cachedTemplate: string | null = null;

async function loadHtmlTemplate(): Promise<string> {
  // Prefer generated module (bundled cleanly inside Vercel serverless functions)
  try {
    const mod = await import('./generated/index-html.js');
    if (typeof mod.INDEX_HTML_TEMPLATE === 'string' && mod.INDEX_HTML_TEMPLATE) {
      return mod.INDEX_HTML_TEMPLATE;
    }
  } catch {
    // Generated file may not exist during dev
  }

  if (cachedTemplate) return cachedTemplate;

  const candidates = [
    path.resolve(process.cwd(), 'server', 'generated', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      cachedTemplate = fs.readFileSync(file, 'utf8');
      return cachedTemplate;
    }
  }

  throw new Error('HTML shell template not found.');
}

export async function renderPhaseHtml(route: PhaseRoute): Promise<string> {
  const baseHtml = await loadHtmlTemplate();
  const title = escapeHtml(PHASE_TITLES[route] || 'PALIMPSEST');
  const comment = PHASE_HTML_COMMENTS[route];

  let out = baseHtml.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${title}</title>`,
  );

  // Inject phase-specific HTML comment strictly for the authorized phase
  if (comment) {
    out = out.replace(
      '</body>',
      `    <!--${comment}-->\n  </body>`,
    );
  }

  return out;
}

export function renderNotFoundHtml(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="robots" content="noindex,nofollow" />
    <title>404</title>
    <style>
      html, body { margin: 0; height: 100%; background: #020202; color: #85817c; font-family: monospace; display: flex; align-items: center; justify-content: center; }
      span { letter-spacing: 0.2em; font-size: 13px; }
    </style>
  </head>
  <body><span>not found.</span></body>
</html>`;
}
