import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import assetHandler from '../api/asset.js';
import catalogHandler from '../api/catalog.js';
import pageHandler from '../api/page.js';
import phaseHandler from '../api/phase.js';
import robotsHandler from '../api/robots.js';
import verifyHandler from '../api/verify.js';
import {serializeSessionCookie} from '../server/session.js';
import type {SessionData} from '../server/types.js';

process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');

const root = process.cwd();
const distDir = path.resolve(root, 'dist');
const distAssetsDir = path.resolve(distDir, 'assets');

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string) {
  if (condition) {
    console.log(`  [PASS] ${label}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

async function runBundleAudit() {
  console.log('\n=== 1. DIST & JS BUNDLE LEAK AUDIT ===');
  assert(!fs.existsSync(path.join(distDir, 'index.html')), 'dist/index.html removed (all HTML routed through /api/page)');
  assert(!fs.existsSync(path.join(distDir, 'robots.txt')), 'dist/robots.txt absent (served dynamically)');
  assert(!fs.existsSync(path.join(distDir, 'lacuna')), 'dist/lacuna absent (gated by server)');
  assert(!fs.existsSync(path.join(distDir, 'src')), 'dist/src absent (no unbundled src/assets leak)');

  const distFiles: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else distFiles.push(path.relative(distDir, full));
    }
  }
  walk(distDir);
  console.log('  Files in dist/:', distFiles.join(', '));
  assert(
    distFiles.every((f) => /\.(js|css)$/i.test(f)),
    'dist/ contains ONLY JS and CSS bundles (no PNG/WAV/GIF/JPG/XML/MD)',
    distFiles.join(', '),
  );

  const jsBundle = distFiles
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(distDir, f), 'utf8'))
    .join('\n');

  const forbiddenStrings = [
    // Future phase routes
    '/survival',
    '/04/surface',
    '/retrace',
    '/somnium',
    '/residue',
    '/lacuna/',
    '/alignment',
    '/ante-vitam',
    '/the-last-word',
    'catalog.xml',
    // Phase titles / clues / comments
    'ars medendi',
    'the shadows hold what the light conceals',
    'VICKS',
    'even silence has a rhythm',
    'what looks back speaks true',
    'only the first remains',
    'neither holds the whole message',
    'even the crawlers were forbidden',
    'VENETIA',
    'MCDXCIX',
    'saelith apxez',
    'verba alterna',
    'REGISTER I',
    'REGISTER II',
    'REGISTER III',
    'one witness for each position',
    // Answer SHA-256 hashes
    'b57b9003abee21c15e5a74e766583d72c32e6c7e453ebd0ab7d7c3490ad22c06',
    '9e44a91f69c553dd69299d51458401e9efe7b0fc784f0b89d9c70b2159db90ff',
    'a82ce870f999b01b17b9135b72d1f4b6d31217aec9cbee69d5bfc9659018ca06',
    '846be5fc541c5039f7972c6f0a054a3460d3f4b3ee3541991baee4027465abdb',
    '5b54c98cd2b3d8faee14e67a8e6be291685110441b0f462b3508ead94749e161',
    'a32d9d7c6187886c3b750722bdae1514fc990af3bbfebdce881fe9c2ce700097',
    'a0773c810e297e77827f23e5f142feeab462dc6974a53a51c1f898fd81649963',
    'f105509dd1598d64d1b5fc9f737f3c1e58d1f0421bc9b22b3f1ced4b8f823586',
    '6749cc426d5c6b9e48e048a52513bccec39b8d63d1626fd60c436b026b22929d',
    '623c48786942ee921070856f751360bd194c8d680eafb8f22c03c21680396d70',
    // Asset filenames
    'plate-02',
    'signal-02',
    'plate-03',
    'tape-03',
    'plate-04',
    'plate-05',
    'plate-07',
    'fragment-07',
    'plate-09',
    'limen-10',
    'final-distance.gif',
    'rabbit-loop.gif',
    'distance_windows',
    'PALIMPSEST-CONTEXT',
    // Personal letter / Final sequence secrets
    'two idiots racing bikes',
    'hazelnut latte',
    'peach candy noct',
    'safe place',
    'обичам те',
    'eu te amo',
    'съзвездие само за нас',
    'аз ги запомних',
    // Client-side storage bypass
    'localStorage',
    'sessionStorage',
    'palimpsest.completed',
    // Phase 01 clue (delivered by server, not bundled)
    'the page has a name.',
    'SURVIVAL',
  ];

  const leaks = forbiddenStrings.filter((s) =>
    jsBundle.toLowerCase().includes(s.toLowerCase()),
  );
  assert(
    leaks.length === 0,
    'Client JS bundle contains ZERO future routes, hashes, clues, comments, assets, or personal text',
    leaks.length ? `Leaked: ${leaks.join(', ')}` : undefined,
  );
}

async function main() {
  await runBundleAudit();

  const app = express();
  app.use(express.json({limit: '8kb'}));
  app.use('/assets', express.static(distAssetsDir));
  app.use('/assets', (_req, res) => {
    res.status(404).type('text/plain').send('Not found');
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

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as {port: number}).port;
  const base = `http://127.0.0.1:${port}`;

  const req = async (
    urlPath: string,
    opts?: {method?: string; cookie?: string; body?: unknown; headers?: Record<string, string>},
  ) => {
    const res = await fetch(`${base}${urlPath}`, {
      method: opts?.method || 'GET',
      redirect: 'manual',
      headers: {
        ...(opts?.cookie ? {Cookie: opts.cookie} : {}),
        ...(opts?.body ? {'Content-Type': 'application/json'} : {}),
        ...(opts?.headers || {}),
      },
      body: opts?.body ? JSON.stringify(opts.body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    const cookiePair = setCookie ? setCookie.split(';')[0] : undefined;
    return {res, setCookie, cookiePair};
  };

  try {
    console.log('\n=== 2. PHASE 01 BASELINE & COOKIE SECURITY ===');
    const p1Html = await req('/');
    const p1HtmlText = await p1Html.res.text();
    assert(p1Html.res.status === 200, 'GET / returns 200');
    assert(p1HtmlText.includes('<title>SURVIVAL</title>'), 'Phase 01 HTML has <title>SURVIVAL</title>');
    assert(!p1HtmlText.includes('ars medendi'), 'Phase 01 HTML does NOT leak Phase 04 comment');
    assert(
      Boolean(p1Html.setCookie?.includes('HttpOnly') && p1Html.setCookie?.includes('SameSite=Lax')),
      'Session cookie is HttpOnly and SameSite=Lax',
    );
    const phase1Cookie = p1Html.cookiePair!;

    const p1Asset = await req('/api/asset/plate-01', {cookie: phase1Cookie});
    const p1Buf = Buffer.from(await p1Asset.res.arrayBuffer());
    assert(p1Asset.res.status === 200 && p1Buf.length === 2215707, 'Phase 01 plate-01 served (exact byte size 2215707)');

    const p1Api = await req('/api/phase?path=/', {cookie: phase1Cookie});
    const p1Json = (await p1Api.res.json()) as {route: string; title: string; payload: {clue: string}};
    assert(p1Json.route === '01' && p1Json.payload.clue === 'the page has a name.', 'GET /api/phase?path=/ returns Phase 01');

    console.log('\n=== 3. DIRECT URL SKIP ATTEMPTS (FROM PHASE 01) ===');
    for (const locked of [
      '/03/',
      '/04/',
      '/04/surface/',
      '/05/',
      '/retrace/',
      '/06/',
      '/somnium/',
      '/07/',
      '/residue/',
      '/08/',
      '/lacuna/',
      '/09/',
      '/alignment/',
      '/10/',
      '/ante-vitam/',
      '/the-last-word/',
    ]) {
      const r = await req(locked, {cookie: phase1Cookie});
      assert(
        r.res.status === 302 && r.res.headers.get('location') === '/',
        `Direct URL ${locked} blocked with 302 -> /`,
        `got ${r.res.status} -> ${r.res.headers.get('location')}`,
      );
    }

    for (const hidden of ['/lacuna/01', '/lacuna/02', '/lacuna/03', '/lacuna/04', '/lacuna/catalog.xml']) {
      const r = await req(hidden, {cookie: phase1Cookie});
      assert(r.res.status === 404, `Hidden route ${hidden} returns 404 before Phase 08`, `got ${r.res.status}`);
    }

    const robotsEarly = await req('/robots.txt', {cookie: phase1Cookie});
    const robotsEarlyText = await robotsEarly.res.text();
    assert(!robotsEarlyText.includes('catalog.xml'), '/robots.txt does NOT leak catalog.xml before Phase 08');

    console.log('\n=== 4. ?replay BYPASS ATTEMPTS ===');
    for (const replayUrl of ['/?replay', '/the-last-word/?replay', '/?replay=1']) {
      const r = await req(replayUrl, {cookie: phase1Cookie});
      assert(
        r.res.status === 302 && r.res.headers.get('location') === '/',
        `?replay bypass ${replayUrl} blocked with 302 -> /`,
        `got ${r.res.status} -> ${r.res.headers.get('location')}`,
      );
    }
    const replayApi = await req('/api/phase?path=/the-last-word/&replay=1', {cookie: phase1Cookie});
    const replayJson = (await replayApi.res.json()) as {route: string; redirectTo?: string};
    assert(
      replayJson.route === '01' && replayJson.redirectTo === '/',
      'API /api/phase?path=/the-last-word/&replay=1 returns Phase 01 redirect',
    );

    console.log('\n=== 5. PRIVATE ASSET PROTECTION & TRAVERSAL ===');
    for (const asset of [
      'plate-02',
      'signal-02',
      'plate-03',
      'tape-03',
      'plate-04',
      'plate-05',
      'plate-07',
      'plate-09',
      'final-distance',
      'final-sequence-video',
      'final-sequence-audio',
      'distance-windows',
      'rabbit-loop',
    ]) {
      const r = await req(`/api/asset/${asset}`, {cookie: phase1Cookie});
      assert(r.res.status === 403, `Locked asset /api/asset/${asset} returns 403`, `got ${r.res.status}`);
    }
    const catalogAsset = await req('/api/asset/catalog-xml', {cookie: phase1Cookie});
    assert(catalogAsset.res.status === 404, '/api/asset/catalog-xml blocked (served only via /lacuna/catalog.xml)');
    const trav = await req('/api/asset/..%2F..%2Fpackage.json', {cookie: phase1Cookie});
    assert(trav.res.status === 404, 'Path traversal attempt returns 404');
    for (const legacy of [
      '/assets/final-distance.gif',
      '/assets/plate-05.png',
      '/assets/aistudio/PALIMPSEST-CONTEXT_f98ebe5b.md',
      '/src/assets/images/distance_windows_1797891524176.jpg',
    ]) {
      const r = await req(legacy, {cookie: phase1Cookie});
      assert(r.res.status === 404, `Old public asset URL ${legacy} returns 404`, `got ${r.res.status}`);
    }

    console.log('\n=== 6. COOKIE TAMPERING & FORGED PROGRESS ===');
    const forgedPayload = Buffer.from(
      JSON.stringify({v: 1, maxPhase: 10, completed10: true, iat: Math.floor(Date.now() / 1000)}),
    ).toString('base64url');
    const forgedCookie = `palimpsest_session=${forgedPayload}.invalidsignature`;
    const tamperRes = await req('/the-last-word/', {cookie: forgedCookie});
    assert(
      tamperRes.res.status === 302 && tamperRes.res.headers.get('location') === '/',
      'Tampered HMAC cookie is rejected and redirects to /',
    );
    const verifyLocked = await req('/api/verify', {
      method: 'POST',
      cookie: phase1Cookie,
      body: {phase: '10', answer: 'anything'},
    });
    assert(verifyLocked.res.status === 403, 'POST /api/verify on locked Phase 10 returns 403');

    console.log('\n=== 7. LEGITIMATE PROGRESSION (01 -> 02 -> 03) & RANGE AUDIO ===');
    const p2Html = await req('/survival/', {cookie: phase1Cookie});
    assert(p2Html.res.status === 200, 'Navigating to /survival/ unlocks Phase 02');
    const p2Cookie = p2Html.cookiePair!;
    assert(Boolean(p2Cookie), 'Server issued upgraded Phase 02 cookie');

    const audioRange = await req('/api/asset/signal-02', {
      cookie: p2Cookie,
      headers: {Range: 'bytes=0-1023'},
    });
    const audioSlice = Buffer.from(await audioRange.res.arrayBuffer());
    assert(
      audioRange.res.status === 206 && audioSlice.length === 1024,
      'Audio /api/asset/signal-02 supports HTTP Range (206, 1024 bytes)',
    );

    const wrong2 = await req('/api/verify', {
      method: 'POST',
      cookie: p2Cookie,
      body: {phase: '02', answer: 'wrong answer'},
    });
    const wrong2Json = (await wrong2.res.json()) as {ok: boolean; message: string};
    assert(!wrong2Json.ok && wrong2Json.message === 'not quite.', 'Wrong Phase 02 answer rejected with "not quite."');

    const right2 = await req('/api/verify', {
      method: 'POST',
      cookie: p2Cookie,
      body: {phase: '02', answer: 'Hazelnut Latte'},
    });
    const right2Json = (await right2.res.json()) as {ok: boolean; nextPath: string};
    assert(right2Json.ok && right2Json.nextPath === '/03/', 'Correct Phase 02 answer advances to /03/');
    const p3Cookie = right2.cookiePair!;

    const p3Skip4 = await req('/04/surface/', {cookie: p3Cookie});
    assert(
      p3Skip4.res.status === 302 && p3Skip4.res.headers.get('location') === '/03/',
      'At Phase 03, direct URL /04/surface/ redirects back to /03/',
    );

    console.log('\n=== 8. PHASE-SPECIFIC METADATA, COMMENTS, LACUNA & LARGE ASSET ===');
    const makeCookie = (session: SessionData) => {
      const fakeReq = {headers: {}} as http.IncomingMessage;
      return serializeSessionCookie(session, fakeReq).split(';')[0];
    };

    const p4Cookie = makeCookie({v: 1, maxPhase: 4, completed10: false, iat: 1});
    const p4Html = await (await req('/04/surface/', {cookie: p4Cookie})).res.text();
    assert(p4Html.includes('<title>SUBSTRATE</title>') && p4Html.includes('<!-- ars medendi -->'), 'Phase 04 raw HTML has title + ars medendi comment');

    const p5Cookie = makeCookie({v: 1, maxPhase: 5, completed10: false, iat: 1});
    const p5Html = await (await req('/retrace/', {cookie: p5Cookie})).res.text();
    assert(p5Html.includes('<!-- the shadows hold what the light conceals. -->'), 'Phase 05 raw HTML has shadow comment');

    const p5Asset = await req('/api/asset/plate-05', {cookie: p5Cookie});
    const p5Buf = Buffer.from(await p5Asset.res.arrayBuffer());
    const p5Hash = crypto.createHash('sha256').update(p5Buf).digest('hex');
    assert(
      p5Asset.res.status === 200 && p5Hash === '6161d864c9dc174bce7dbb504d1af631640762ec812c7ad6a15affd593947c0c',
      'plate-05.png (7.54 MB) served intact with matching SHA-256',
    );

    const p7Cookie = makeCookie({v: 1, maxPhase: 7, completed10: false, iat: 1});
    const p7Html = await (await req('/residue/', {cookie: p7Cookie})).res.text();
    assert(p7Html.includes('<!-- VICKS -->'), 'Phase 07 raw HTML has VICKS comment');

    const p8Cookie = makeCookie({v: 1, maxPhase: 8, completed10: false, iat: 1});
    const robots8 = await (await req('/robots.txt', {cookie: p8Cookie})).res.text();
    assert(robots8.includes('Disallow: /lacuna/catalog.xml'), 'At Phase 08, /robots.txt reveals /lacuna/catalog.xml');
    const catalog8 = await req('/lacuna/catalog.xml', {cookie: p8Cookie});
    const catalog8Text = await catalog8.res.text();
    assert(
      catalog8.res.status === 200 &&
        catalog8Text.includes('/lacuna/01') &&
        catalog8Text.includes('/lacuna/02') &&
        catalog8Text.includes('/lacuna/04') &&
        !catalog8Text.includes('/lacuna/03'),
      'At Phase 08, /lacuna/catalog.xml returns authentic XML omitting 03',
      `status=${catalog8.res.status}`,
    );
    const folio3 = await req('/lacuna/03', {cookie: p8Cookie});
    assert(folio3.res.status === 200, 'At Phase 08, /lacuna/03 returns 200');

    const p10OpenCookie = makeCookie({v: 1, maxPhase: 10, completed10: false, iat: 1});
    const p10Api = await (await req('/api/phase?path=/ante-vitam/', {cookie: p10OpenCookie})).res.json() as {
      route: string;
      title: string;
      payload: {kind: string; clue?: string; image?: {url: string}};
    };
    assert(
      p10Api.route === '10' && p10Api.title === 'LIMEN' &&
        p10Api.payload.kind === 'image-form' &&
        p10Api.payload.clue === 'EPH. V : XIII' &&
        p10Api.payload.image?.url === '/api/asset/limen-10',
      'Phase 10 serves LIMEN with the private plate',
    );
    const gifLocked = await req('/api/asset/final-distance', {cookie: p10OpenCookie});
    assert(gifLocked.res.status === 403, 'final-distance.gif returns 403 even on Phase 10 until solved');
    const replayBeforeSolve = await req('/the-last-word/?replay', {cookie: p10OpenCookie});
    assert(replayBeforeSolve.res.status === 302, '?replay blocked even on Phase 10 until solved');

    const p10DoneCookie = makeCookie({v: 1, maxPhase: 11, completed10: true, iat: 1});
    const gifUnlocked = await req('/api/asset/final-distance', {cookie: p10DoneCookie});
    assert(gifUnlocked.res.status === 200, 'final-distance.gif returns 200 after Phase 10 completion');
    const replayAfterSolve = await (await req('/api/phase?path=/the-last-word/&replay=1', {cookie: p10DoneCookie})).res.json() as {
      payload: {mode: string; openEnvelope?: boolean};
    };
    assert(
      replayAfterSolve.payload.mode === 'reading' && replayAfterSolve.payload.openEnvelope === true,
      '?replay works legitimately after Phase 11 completion and opens the letter directly',
    );
    const finalAfterSolve = await (await req('/api/phase?path=/the-last-word/', {cookie: p10DoneCookie})).res.json() as {
      payload: {
        mode: string;
        finalSequence?: {
          declaration: string;
          rabbitLoopUrl: string;
          letterReplayUrl: string;
        };
      };
    };
    assert(
      finalAfterSolve.payload.mode === 'final' && finalAfterSolve.payload.finalSequence?.declaration === 'обичам те, гери.',
      'Phase 11 after completion serves FinalSequence',
    );
    assert(
      finalAfterSolve.payload.finalSequence?.letterReplayUrl === '/the-last-word/?replay',
      'FinalSequence payload includes the letter replay URL',
    );
    const rabbitLocked = await req('/api/asset/rabbit-loop', {
      cookie: makeCookie({v: 1, maxPhase: 11, completed10: false, iat: 1}),
    });
    assert(rabbitLocked.res.status === 403, 'rabbit-loop.gif remains locked until Phase 11 completion');
    assert(
      finalAfterSolve.payload.finalSequence?.rabbitLoopUrl === '/api/asset/rabbit-loop',
      'FinalSequence payload includes the rabbit loop asset',
    );
    for (const key of ['final-sequence-video', 'final-sequence-audio']) {
      const locked = await req('/api/asset/' + key, {
        cookie: makeCookie({v: 1, maxPhase: 11, completed10: false, iat: 1}),
      });
      assert(locked.res.status === 403, key + ' stays locked until the final answer');
      const unlocked = await req('/api/asset/' + key, {cookie: p10DoneCookie});
      assert(unlocked.res.status === 200, key + ' is available after the final answer');
    }
    const rabbitUnlocked = await req('/api/asset/rabbit-loop', {cookie: p10DoneCookie});
    assert(
      rabbitUnlocked.res.status === 200 &&
        rabbitUnlocked.res.headers.get('content-type') === 'image/gif',
      'rabbit-loop.gif returns 200 with image/gif after Phase 11 unlock',
      `got ${rabbitUnlocked.res.status} (${rabbitUnlocked.res.headers.get('content-type')})`,
    );

    console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
