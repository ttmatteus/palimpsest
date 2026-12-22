import crypto from 'node:crypto';
import type {
  FinalSequencePayload,
  LacunaFolioPayload,
  LetterSegment,
  PhasePayload,
  SessionData,
} from './types.js';

export type PhaseRoute =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | 'lacuna-01'
  | 'lacuna-02'
  | 'lacuna-03'
  | 'lacuna-04';

export interface PrivateAssetSpec {
  key: string;
  blobPathname: string;
  localFilename: string;
  downloadName: string;
  contentType: string;
  minPhase: number;
  requiresCompleted10?: boolean;
  preferPresigned?: boolean;
}

export const PHASE_PATHS: Record<PhaseRoute, string> = {
  '01': '/',
  '02': '/survival/',
  '03': '/03/',
  '04': '/04/surface/',
  '05': '/retrace/',
  '06': '/somnium/',
  '07': '/residue/',
  '08': '/lacuna/',
  '09': '/alignment/',
  '10': '/the-last-word/',
  'lacuna-01': '/lacuna/01',
  'lacuna-02': '/lacuna/02',
  'lacuna-03': '/lacuna/03',
  'lacuna-04': '/lacuna/04',
};

export const PHASE_TITLES: Record<PhaseRoute, string> = {
  '01': 'SURVIVAL',
  '02': 'SIGNAL',
  '03': 'ECHO',
  '04': 'SUBSTRATE',
  '05': 'VESTIGE',
  '06': 'MARGINALIA',
  '07': 'REPRISE',
  '08': 'LACUNA',
  '09': 'IMPRESSION',
  '10': 'PALIMPSEST',
  'lacuna-01': 'FOLIO 01',
  'lacuna-02': 'FOLIO 02',
  'lacuna-03': 'FOLIO 03',
  'lacuna-04': 'FOLIO 04',
};

export const PHASE_HTML_COMMENTS: Partial<Record<PhaseRoute, string>> = {
  '04': ' ars medendi ',
  '05': ' the shadows hold what the light conceals. ',
  '07': ' VICKS ',
};

export const PHASE_NUMBER_BY_ROUTE: Record<number, PhaseRoute> = {
  1: '01',
  2: '02',
  3: '03',
  4: '04',
  5: '05',
  6: '06',
  7: '07',
  8: '08',
  9: '09',
  10: '10',
};

export const PRIVATE_ASSETS: Record<string, PrivateAssetSpec> = {
  'plate-01': {
    key: 'plate-01',
    blobPathname: 'private-assets/plate-01.png',
    localFilename: 'plate-01.png',
    downloadName: 'plate-01.png',
    contentType: 'image/png',
    minPhase: 1,
  },
  'plate-02': {
    key: 'plate-02',
    blobPathname: 'private-assets/plate-02.png',
    localFilename: 'plate-02.png',
    downloadName: 'plate-02.png',
    contentType: 'image/png',
    minPhase: 2,
  },
  'signal-02': {
    key: 'signal-02',
    blobPathname: 'private-assets/signal-02.wav',
    localFilename: 'signal-02.wav',
    downloadName: 'signal-02.wav',
    contentType: 'audio/wav',
    minPhase: 2,
  },
  'plate-03': {
    key: 'plate-03',
    blobPathname: 'private-assets/plate-03.png',
    localFilename: 'plate-03.png',
    downloadName: 'plate-03.png',
    contentType: 'image/png',
    minPhase: 3,
  },
  'tape-03': {
    key: 'tape-03',
    blobPathname: 'private-assets/tape-03.wav',
    localFilename: 'tape-03.wav',
    downloadName: 'tape-03.wav',
    contentType: 'audio/wav',
    minPhase: 3,
  },
  'plate-04': {
    key: 'plate-04',
    blobPathname: 'private-assets/plate-04.png',
    localFilename: 'plate-04.png',
    downloadName: 'plate-04.png',
    contentType: 'image/png',
    minPhase: 4,
  },
  'plate-05': {
    key: 'plate-05',
    blobPathname: 'private-assets/plate-05.png',
    localFilename: 'plate-05.png',
    downloadName: 'plate-05.png',
    contentType: 'image/png',
    minPhase: 5,
    preferPresigned: true, // 7.54 MB — use short-lived presigned URL on Vercel Blob
  },
  'plate-07': {
    key: 'plate-07',
    blobPathname: 'private-assets/plate-07.png',
    localFilename: 'plate-07.png',
    downloadName: 'fragment-07.png',
    contentType: 'image/png',
    minPhase: 7,
  },
  'plate-09': {
    key: 'plate-09',
    blobPathname: 'private-assets/plate-09.png',
    localFilename: 'plate-09.png',
    downloadName: 'plate-09.png',
    contentType: 'image/png',
    minPhase: 9,
  },
  'final-distance': {
    key: 'final-distance',
    blobPathname: 'private-assets/final-distance.gif',
    localFilename: 'final-distance.gif',
    downloadName: 'final-distance.gif',
    contentType: 'image/gif',
    minPhase: 10,
    requiresCompleted10: true,
  },
  'distance-windows': {
    key: 'distance-windows',
    blobPathname: 'private-assets/distance-windows.jpg',
    localFilename: 'distance-windows.jpg',
    downloadName: 'distance-windows.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
    requiresCompleted10: true,
  },
  'catalog-xml': {
    key: 'catalog-xml',
    blobPathname: 'private-assets/catalog.xml',
    localFilename: 'catalog.xml',
    downloadName: 'catalog.xml',
    contentType: 'application/xml; charset=utf-8',
    minPhase: 8,
  },
};

const PHASE_EXPECTED_HASHES: Record<string, ReadonlyArray<string>> = {
  '02': ['b57b9003abee21c15e5a74e766583d72c32e6c7e453ebd0ab7d7c3490ad22c06'],
  '03': [
    '9e44a91f69c553dd69299d51458401e9efe7b0fc784f0b89d9c70b2159db90ff',
    '9aa35c8ccabff0e580bfe47f4627ba180cee855b0d6950601a86df357ad8d653',
  ],
  '04': ['a82ce870f999b01b17b9135b72d1f4b6d31217aec9cbee69d5bfc9659018ca06'],
  '05': ['846be5fc541c5039f7972c6f0a054a3460d3f4b3ee3541991baee4027465abdb'],
  '06': ['5b54c98cd2b3d8faee14e67a8e6be291685110441b0f462b3508ead94749e161'],
  '07': ['a32d9d7c6187886c3b750722bdae1514fc990af3bbfebdce881fe9c2ce700097'],
  '08': ['a0773c810e297e77827f23e5f142feeab462dc6974a53a51c1f898fd81649963'],
  '09': ['f105509dd1598d64d1b5fc9f737f3c1e58d1f0421bc9b22b3f1ced4b8f823586'],
  '10': ['623c48786942ee921070856f751360bd194c8d680eafb8f22c03c21680396d70'],
};

const SIGNAL_02_PULSES: ReadonlyArray<readonly [number, number]> = [
  [0.4, 0.56],
  [0.72, 0.88],
  [1.04, 1.2],
  [1.36, 1.52],
  [2, 2.16],
  [2.32, 2.8],
  [3.28, 3.76],
  [3.92, 4.4],
  [4.56, 4.72],
  [4.88, 5.04],
  [5.52, 5.68],
  [6.16, 6.32],
  [6.48, 6.96],
  [7.12, 7.28],
  [7.44, 7.6],
  [8.08, 8.56],
  [8.72, 8.88],
  [9.36, 9.52],
  [9.68, 9.84],
  [10, 10.48],
  [10.96, 11.44],
  [12.56, 12.72],
  [12.88, 13.36],
  [13.52, 13.68],
  [13.84, 14],
  [14.48, 14.64],
  [14.8, 15.28],
  [15.76, 16.24],
  [16.72, 17.2],
  [17.68, 17.84],
];

const SIGNAL_THREAD_PATH =
  'M894 433 C884 476 864 527 839 557 Q810 594 771 608 C747 616 712 621 691 637 C670 653 663 680 652 697 Q639 724 621 736';

const ECHO_THREAD_PATH =
  'M792 426 C815 442 848 470 864 510 C878 548 876 588 852 616 C824 646 756 658 680 662 C626 666 614 694 624 726 C638 758 696 778 738 806 C774 830 794 858 784 882';

const FOLIO_DATA: Record<'01' | '02' | '03' | '04', LacunaFolioPayload> = {
  '01': {
    kind: 'lacuna-folio',
    folio: '01',
    label: 'FOLIO 01',
    variant: 'register',
    register: 'REGISTER I',
    chars: ['Q', 'B', 'V', 'N', 'K', 'T', 'I', 'X', 'S'],
  },
  '02': {
    kind: 'lacuna-folio',
    folio: '02',
    label: 'FOLIO 02',
    variant: 'register',
    register: 'REGISTER II',
    chars: ['A', 'Z', 'F', 'U', 'D', 'L', 'P', 'R', 'E'],
  },
  '03': {
    kind: 'lacuna-folio',
    folio: '03',
    label: 'FOLIO 03',
    variant: 'key',
    sequence: 'II · I · III · II · III · I · I · III · II',
    note: 'one witness for each position.',
  },
  '04': {
    kind: 'lacuna-folio',
    folio: '04',
    label: 'FOLIO 04',
    variant: 'register',
    register: 'REGISTER III',
    chars: ['H', 'C', 'O', 'Y', 'T', 'G', 'W', 'M', 'J'],
  },
};

const MEMORY_WORDS: ReadonlyArray<string> = [
  'survival',
  'hazelnut latte',
  'bulgaria',
  'medicine',
  'apex',
  'peach candy noct',
  'lovers',
  'about time',
  'safe place',
];

const LETTER_PARAGRAPHS: ReadonlyArray<ReadonlyArray<LetterSegment>> = [
  [
    {
      text: "making this made me think about how much i've actually gotten to know you. it's funny because neither of us was really trying to get to know the other that deeply in the beginning. we were just two idiots racing bikes.",
    },
  ],
  [
    {text: 'somewhere between missing an '},
    {memoryIndex: 4, memoryText: 'apex'},
    {text: ', '},
    {markIsolatedWord: {mark: 'f', rest: 'inding'}},
    {text: ' an'},
    {mark: 'o'},
    {text: 'ther '},
    {memoryIndex: 0, memoryText: 'survival'},
    {
      text: " game to play and talking until neither of us wanted to go to sleep, you became someone whose little habits i'd ",
    },
    {mark: 'r'},
    {text: 'emember without even trying. even something as simple as a '},
    {memoryIndex: 1, memoryText: 'hazelnut latte'},
    {text: '.'},
  ],
  [
    {text: "i've always enjoyed listening to "},
    {mark: 'y'},
    {text: 'ou. hearing about your childhood in '},
    {memoryIndex: 2, memoryText: 'bulgaria'},
    {text: ', your experiences with '},
    {memoryIndex: 3, memoryText: 'medicine'},
    {
      text: " and the people you've cared for. sometimes you'd go completely off topic while explaining something, and honestly, those were some of my favourite c",
    },
    {mark: 'o'},
    {text: 'nversations with you.'},
  ],
  [
    {
      text: "and then there are the memories that wouldn't mean much to anyone else. ",
    },
    {memoryIndex: 5, memoryText: 'peach candy noct'},
    {text: ' and our conversations about getting married. watching '},
    {memoryIndex: 7, memoryText: 'about time'},
    {text: ' together. the fact that '},
    {memoryIndex: 6, memoryText: 'lovers'},
    {text: ' rock will probably always make me think of you now.'},
  ],
  [
    {text: 'i also remember you calling me your '},
    {memoryIndex: 8, memoryText: 'safe place'},
    {
      text: ". i don't think i ever properly told you how much that meant to me. getting to know someone as they are, without them feeling like they need to impress you, is something i gen",
    },
    {mark: 'u'},
    {text: 'inely value.'},
  ],
  [
    {
      text: "i know things are complicated right now, but that doesn't make any of those memories less meaningful to me. i'm really glad it was you i met that day.",
    },
  ],
  [
    {
      text: "that's why i made this. i wanted to give you something that couldn't have been made for anybody else.",
    },
  ],
  [{text: 'something that was yours.'}],
];

export function getFinalSequencePayload(): FinalSequencePayload {
  return {
    memoryWords: MEMORY_WORDS,
    sequenceEndMs: 52000,
    constellationNodes: [
      {id: 'M', x: 88, y: 342, isAnchor: true, label: 'M.', labelDy: 24},
      {id: '01', x: 176, y: 264, label: 'survival', wordIndex: 0, labelDy: -16},
      {
        id: '02',
        x: 256,
        y: 312,
        label: 'hazelnut latte',
        wordIndex: 1,
        labelDy: 22,
      },
      {id: '03', x: 342, y: 204, label: 'bulgaria', wordIndex: 2, labelDy: -16},
      {id: '04', x: 432, y: 262, label: 'medicine', wordIndex: 3, labelDy: 22},
      {id: '05', x: 516, y: 164, label: 'apex', wordIndex: 4, labelDy: -16},
      {
        id: '06',
        x: 602,
        y: 268,
        label: 'peach candy noct',
        wordIndex: 5,
        labelDy: 22,
      },
      {id: '07', x: 682, y: 212, label: 'lovers', wordIndex: 6, labelDy: -16},
      {
        id: '08',
        x: 762,
        y: 316,
        label: 'about time',
        wordIndex: 7,
        labelDy: 22,
      },
      {
        id: '09',
        x: 842,
        y: 240,
        label: 'safe place',
        wordIndex: 8,
        labelDy: -16,
      },
      {id: 'G', x: 920, y: 192, isAnchor: true, label: 'G.', labelDy: -18},
    ],
    act2Line1:
      'сигурно дори не си предполагала, че тези малки неща си струва да бъдат запомнени.',
    act2Line2: 'аз ги запомних.',
    distanceGifUrl: '/api/asset/final-distance',
    distanceStillUrl: '/api/asset/distance-windows',
    constellationAriaLabel: 'A constellation linking eleven stars from M. to G.',
    act4Caption1: 'съзвездие само за нас.',
    act4Caption2: 'от всичко, което можеше да се случи,',
    act4Caption3: 'радвам се, че срещнах точно теб.',
    whisperPhrases: [
      {text: 'eu te amo', isCyrillic: false},
      {text: 'i love you', isCyrillic: false},
      {text: 'обичам те', isCyrillic: true},
    ],
    act5ThankYou: 'благодаря ти, че ми позволи да те опозная.',
    declaration: 'обичам те, гери.',
    signature: '— matt',
  };
}

export function normalizeAnswer(raw: string): string {
  return raw.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function verifyPhaseAnswer(phase: string, rawAnswer: string): boolean {
  const expected = PHASE_EXPECTED_HASHES[phase];
  if (!expected) return false;
  const normalized = normalizeAnswer(rawAnswer);
  if (!normalized) return false;

  const actualBuf = Buffer.from(sha256Hex(normalized), 'hex');
  let matched = false;
  for (const hex of expected) {
    const expBuf = Buffer.from(hex, 'hex');
    if (
      actualBuf.length === expBuf.length &&
      crypto.timingSafeEqual(actualBuf, expBuf)
    ) {
      matched = true;
    }
  }
  return matched;
}

export function getNextPhaseAfter(phase: string): number | null {
  const num = Number.parseInt(phase, 10);
  if (!Number.isInteger(num) || num < 2 || num > 9) return null;
  return num + 1;
}

export function parseRouteFromPathname(pathname: string): PhaseRoute | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (clean === '/') return '01';
  if (clean === '/survival') return '02';
  if (clean === '/03') return '03';
  if (clean === '/04' || clean === '/04/surface') return '04';
  if (clean === '/05' || clean === '/retrace') return '05';
  if (clean === '/06' || clean === '/somnium') return '06';
  if (clean === '/07' || clean === '/residue') return '07';
  if (clean === '/08' || clean === '/lacuna') return '08';
  if (clean === '/09' || clean === '/alignment') return '09';
  if (clean === '/10' || clean === '/the-last-word') return '10';
  if (clean === '/lacuna/01') return 'lacuna-01';
  if (clean === '/lacuna/02') return 'lacuna-02';
  if (clean === '/lacuna/03') return 'lacuna-03';
  if (clean === '/lacuna/04') return 'lacuna-04';
  return null;
}

export function getRequiredPhaseNumber(route: PhaseRoute): number {
  if (route.startsWith('lacuna-')) return 8;
  return Number.parseInt(route, 10);
}

export function getCurrentFallbackRoute(session: SessionData): PhaseRoute {
  return PHASE_NUMBER_BY_ROUTE[session.maxPhase] ?? '01';
}

export interface RouteResolution {
  status: 'ok' | 'redirect' | 'not-found';
  route?: PhaseRoute;
  canonicalPath?: string;
  redirectTo?: string;
  updatedSession?: SessionData;
}

/**
 * Resolves a requested pathname against the server-verified session.
 * Never leaks existence of locked lacuna folios (returns 404).
 * Only unlocks Phase 02 when navigating to /survival/ (the Phase 01 puzzle).
 * Only honors ?replay when Phase 10 has already been completed on the server.
 */
export function resolveAuthorizedRoute(
  pathname: string,
  session: SessionData,
  wantsReplay: boolean,
): RouteResolution {
  // Block ?replay bypass unless the player has genuinely completed Phase 10
  if (wantsReplay) {
    if (session.completed10) {
      return {
        status: 'ok',
        route: '10',
        canonicalPath: PHASE_PATHS['10'],
      };
    }
    const fallbackRoute = getCurrentFallbackRoute(session);
    return {
      status: 'redirect',
      redirectTo: PHASE_PATHS[fallbackRoute],
    };
  }

  const parsed = parseRouteFromPathname(pathname);

  // Unknown path: return 404 for /lacuna/*, /src/*, or direct file-extension probes
  if (!parsed) {
    const lower = pathname.toLowerCase();
    if (
      lower.startsWith('/lacuna') ||
      lower.startsWith('/src/') ||
      /\.(png|jpe?g|gif|webp|wav|mp3|ogg|xml|md|txt|json|js|css|map|env)$/i.test(
        lower,
      )
    ) {
      return {status: 'not-found'};
    }
    return {
      status: 'redirect',
      redirectTo: PHASE_PATHS['01'],
    };
  }

  // Navigating to /survival/ IS the Phase 01 puzzle solution -> legitimately unlocks Phase 02
  if (parsed === '02' && session.maxPhase < 2) {
    const updated: SessionData = {
      ...session,
      maxPhase: 2,
    };
    const canonicalPath = PHASE_PATHS['02'];
    if (pathname !== canonicalPath) {
      return {
        status: 'redirect',
        redirectTo: canonicalPath,
        updatedSession: updated,
      };
    }
    return {
      status: 'ok',
      route: '02',
      canonicalPath,
      updatedSession: updated,
    };
  }

  // Hidden lacuna folios return 404 (not redirect) until Phase 08 is unlocked
  if (parsed.startsWith('lacuna-') && session.maxPhase < 8) {
    return {status: 'not-found'};
  }

  const required = getRequiredPhaseNumber(parsed);
  if (session.maxPhase < required) {
    const fallbackRoute = getCurrentFallbackRoute(session);
    return {
      status: 'redirect',
      redirectTo: PHASE_PATHS[fallbackRoute],
    };
  }

  // Enforce canonical URLs (preserving original app behavior)
  const canonicalPath = PHASE_PATHS[parsed];
  const needsCanonicalRedirect =
    (parsed === '02' && pathname !== canonicalPath) ||
    (parsed === '03' && pathname !== canonicalPath) ||
    (parsed === '04' && pathname !== canonicalPath) ||
    (parsed === '05' && pathname !== canonicalPath) ||
    (parsed === '06' && pathname !== canonicalPath) ||
    (parsed === '07' && pathname !== canonicalPath) ||
    (parsed === '08' && pathname !== canonicalPath) ||
    (parsed === '09' && pathname !== canonicalPath) ||
    (parsed === '10' && pathname !== canonicalPath);

  if (needsCanonicalRedirect) {
    return {
      status: 'redirect',
      redirectTo: canonicalPath,
    };
  }

  return {
    status: 'ok',
    route: parsed,
    canonicalPath,
  };
}

export function getPhasePayload(
  route: PhaseRoute,
  session: SessionData,
  wantsReplay: boolean,
): PhasePayload {
  switch (route) {
    case '01':
      return {
        kind: 'threshold',
        level: '01',
        dataPhase: 'threshold',
        ariaLabel: 'The first threshold',
        image: {
          url: '/api/asset/plate-01',
          width: 1254,
          height: 1254,
          alt: 'An upward-looking eye beneath the outline of a blank crimson tab.',
        },
        clue: 'the page has a name.',
      };

    case '02':
      return {
        kind: 'audio-plate',
        level: '02',
        dataPhase: 'signal',
        ariaLabel: 'Second threshold',
        stageClass: 'stage signal-stage',
        centerClass: 'center signal-center',
        artClass: 'signal-art',
        artId: 'signal-art',
        plateClass: 'signal-plate',
        image: {
          url: '/api/asset/plate-02',
          width: 1254,
          height: 1254,
          alt: 'An unidentified historical portrait, its eyes censored, linked by a crimson thread to an ear.',
        },
        audioId: 'transmission',
        audioUrl: '/api/asset/signal-02',
        playAriaLabel: 'Play transmission',
        pauseAriaLabel: 'Pause transmission',
        hotspotClass: 'listen-hotspot',
        hotspotId: 'listen',
        threadMode: 'pulse',
        threadPath: SIGNAL_THREAD_PATH,
        threadClass: 'signal-thread',
        pulses: SIGNAL_02_PULSES,
        clue: 'even silence has a rhythm.',
        clueClass: 'clue signal-clue',
      };

    case '03':
      return {
        kind: 'audio-plate',
        level: '03',
        dataPhase: 'echo',
        ariaLabel: 'Third threshold',
        stageClass: 'stage echo-stage',
        centerClass: 'center echo-center',
        artClass: 'echo-art',
        artId: 'echo-art',
        plateClass: 'echo-plate',
        image: {
          url: '/api/asset/plate-03',
          width: 1254,
          height: 1254,
          alt: 'A distressed monochrome cassette tape linked by a crimson magnetic ribbon to its inverted mirror reflection.',
        },
        audioId: 'fragment-03-audio',
        audioUrl: '/api/asset/tape-03',
        playAriaLabel: 'Play recording',
        pauseAriaLabel: 'Pause recording',
        hotspotClass: 'tape-hotspot',
        threadMode: 'ribbon',
        threadPath: ECHO_THREAD_PATH,
        threadClass: 'echo-thread',
        clue: 'what looks back speaks true.',
        clueClass: 'clue echo-clue',
      };

    case '04':
      return {
        kind: 'image-form',
        level: '04',
        dataPhase: 'substrate',
        ariaLabel: 'Fourth threshold',
        stageClass: 'stage substrate-stage',
        centerClass: 'center substrate-center',
        wrapInArt: true,
        artClass: 'echo-art',
        imageClass: 'echo-plate',
        fallbackClass:
          'echo-plate flex items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]',
        image: {
          url: '/api/asset/plate-04',
          width: 1254,
          height: 1254,
          alt: 'A monochrome halftone arm peeling back the edge of a torn photograph beneath the word SUBSTRATE.',
        },
        formClass: 'answer-form substrate-form',
        comment: PHASE_HTML_COMMENTS['04'],
      };

    case '05':
      return {
        kind: 'image-form',
        level: '05',
        dataPhase: 'vestige',
        ariaLabel: 'Fifth threshold',
        stageClass: 'stage phase05-stage',
        centerClass: 'center w-full gap-7 py-4',
        wrapInArt: false,
        imageClass: 'block h-auto w-[min(92vw,680px)] max-w-full select-none',
        fallbackClass:
          'flex aspect-[4/3] w-[min(92vw,680px)] max-w-full items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]',
        image: {
          url: '/api/asset/plate-05',
          width: 2304,
          height: 1728,
          alt: 'Grainy monochrome photograph of a winding rural road flanked by stone cottages and dark trees.',
        },
        formClass: 'answer-form',
        comment: PHASE_HTML_COMMENTS['05'],
      };

    case '06':
      return {
        kind: 'marginalia',
        level: '06',
        dataPhase: 'marginalia',
        ariaLabel: 'Sixth threshold',
        refs: [
          {
            heading: 'VENETIA · MCDXCIX',
            epigraph: 'the dream concealed a confession.',
          },
          {
            heading: 'MDCVI · LIBER I',
            epigraph: 'the angels were never angels.',
            spaced: true,
          },
        ],
        cipherLines: [
          'saelith apxez',
          'elunor baxcu',
          'corvanel ohqci',
          'orveth vaxnu',
          'nethar edryl',
          'draelith inxoe morveth ocxta',
        ],
        method: 'verba alterna · litterae alternae',
        step: '+ II',
      };

    case '07':
      return {
        kind: 'image-form',
        level: '07',
        dataPhase: 'reprise',
        ariaLabel: 'Seventh threshold',
        stageClass: 'stage echo-stage',
        centerClass: 'center echo-center',
        wrapInArt: true,
        artClass: 'echo-art',
        imageClass: 'echo-plate',
        fallbackClass:
          'echo-plate flex items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]',
        image: {
          url: '/api/asset/plate-07',
          width: 1254,
          height: 1254,
          alt: 'Monochrome collage of a torn vintage microphone and a vinyl record fragment with faded archival labels.',
        },
        clue: 'only the first remains.',
        clueClass: 'clue echo-clue italic',
        formClass: 'answer-form',
        comment: PHASE_HTML_COMMENTS['07'],
      };

    case '08':
      return {
        kind: 'lacuna',
        level: '08',
        dataPhase: 'lacuna',
        ariaLabel: 'Eighth threshold',
        code: '410',
        gone: 'gone.',
        clue: 'even the crawlers were forbidden from remembering.',
      };

    case '09':
      return {
        kind: 'image-form',
        level: '09',
        dataPhase: 'impression',
        ariaLabel: 'Ninth threshold',
        stageClass: 'stage impression-stage',
        centerClass: 'center impression-center',
        wrapInArt: false,
        imageClass: 'impression-plate',
        fallbackClass:
          'impression-plate flex aspect-[1920/1160] items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]',
        image: {
          url: '/api/asset/plate-09',
          width: 1920,
          height: 1160,
          alt: 'Two weathered monochrome archival plates side by side, each etched with a three-by-three grid of perforated impressions and a single triangular corner mark.',
        },
        clue: 'neither holds the whole message.',
        clueClass: 'impression-clue',
        formClass: 'answer-form impression-form',
      };

    case '10':
      if (session.completed10 && !wantsReplay) {
        return {
          kind: 'letter',
          mode: 'final',
          finalSequence: getFinalSequencePayload(),
        };
      }
      return {
        kind: 'letter',
        mode: 'reading',
        greeting: 'geri,',
        paragraphs: LETTER_PARAGRAPHS,
        signature: '— matt',
        memoryWords: MEMORY_WORDS,
      };

    case 'lacuna-01':
      return FOLIO_DATA['01'];
    case 'lacuna-02':
      return FOLIO_DATA['02'];
    case 'lacuna-03':
      return FOLIO_DATA['03'];
    case 'lacuna-04':
      return FOLIO_DATA['04'];
  }
}

export function canAccessAsset(
  spec: PrivateAssetSpec,
  session: SessionData,
): boolean {
  if (session.maxPhase < spec.minPhase) return false;
  if (spec.requiresCompleted10 && !session.completed10) return false;
  return true;
}

export function getRobotsTxtForSession(session: SessionData): string {
  if (session.maxPhase >= 8) {
    return 'User-agent: *\nDisallow: /lacuna/catalog.xml\n';
  }
  return 'User-agent: *\nDisallow: /api/\n';
}
