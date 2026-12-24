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
  | '11'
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
  '10': '/ante-vitam/',
  '11': '/the-last-word/',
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
  '10': 'LIMEN',
  '11': 'PALIMPSEST',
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
  11: '11',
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
  'limen-10': {
    key: 'limen-10',
    blobPathname: 'private-assets/limen-10.png',
    localFilename: 'limen-10.png',
    downloadName: 'limen-10.png',
    contentType: 'image/png',
    minPhase: 10,
  },
  'transition-glitch': {
    key: 'transition-glitch',
    blobPathname: 'private-assets/transition-glitch.mp3',
    localFilename: 'transition-glitch.mp3',
    downloadName: 'transition-glitch.mp3',
    contentType: 'audio/mpeg',
    minPhase: 10,
  },
  'transition-cut': {
    key: 'transition-cut',
    blobPathname: 'private-assets/transition-cut.mp3',
    localFilename: 'transition-cut.mp3',
    downloadName: 'transition-cut.mp3',
    contentType: 'audio/mpeg',
    minPhase: 10,
  },
  'transition-interlude': {
    key: 'transition-interlude',
    blobPathname: 'private-assets/transition-interlude.mp3',
    localFilename: 'transition-interlude.mp3',
    downloadName: 'transition-interlude.mp3',
    contentType: 'audio/mpeg',
    minPhase: 10,
  },
  'fake-phrase-01': {
    key: 'fake-phrase-01',
    blobPathname: 'private-assets/fake-phrase-01.jpg',
    localFilename: 'fake-phrase-01.jpg',
    downloadName: 'fake-phrase-01.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'fake-phrase-02': {
    key: 'fake-phrase-02',
    blobPathname: 'private-assets/fake-phrase-02.jpg',
    localFilename: 'fake-phrase-02.jpg',
    downloadName: 'fake-phrase-02.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'fake-phrase-03': {
    key: 'fake-phrase-03',
    blobPathname: 'private-assets/fake-phrase-03.jpg',
    localFilename: 'fake-phrase-03.jpg',
    downloadName: 'fake-phrase-03.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'fake-phrase-04': {
    key: 'fake-phrase-04',
    blobPathname: 'private-assets/fake-phrase-04.jpg',
    localFilename: 'fake-phrase-04.jpg',
    downloadName: 'fake-phrase-04.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'nature-01': {
    key: 'nature-01',
    blobPathname: 'private-assets/nature-01.jpg',
    localFilename: 'nature-01.jpg',
    downloadName: 'nature-01.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'nature-02': {
    key: 'nature-02',
    blobPathname: 'private-assets/nature-02.jpg',
    localFilename: 'nature-02.jpg',
    downloadName: 'nature-02.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'nature-03': {
    key: 'nature-03',
    blobPathname: 'private-assets/nature-03.jpg',
    localFilename: 'nature-03.jpg',
    downloadName: 'nature-03.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'nature-04': {
    key: 'nature-04',
    blobPathname: 'private-assets/nature-04.jpg',
    localFilename: 'nature-04.jpg',
    downloadName: 'nature-04.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'nature-05': {
    key: 'nature-05',
    blobPathname: 'private-assets/nature-05.jpg',
    localFilename: 'nature-05.jpg',
    downloadName: 'nature-05.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'nature-06': {
    key: 'nature-06',
    blobPathname: 'private-assets/nature-06.jpg',
    localFilename: 'nature-06.jpg',
    downloadName: 'nature-06.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'envelope-seal': {
    key: 'envelope-seal',
    blobPathname: 'private-assets/envelope-seal.mp3',
    localFilename: 'envelope-seal.mp3',
    downloadName: 'envelope-seal.mp3',
    contentType: 'audio/mpeg',
    minPhase: 11,
  },
  'envelope-paper': {
    key: 'envelope-paper',
    blobPathname: 'private-assets/envelope-paper.mp3',
    localFilename: 'envelope-paper.mp3',
    downloadName: 'envelope-paper.mp3',
    contentType: 'audio/mpeg',
    minPhase: 11,
  },
  'rabbit-loop': {
    key: 'rabbit-loop',
    blobPathname: 'private-assets/rabbit-loop.gif',
    localFilename: 'rabbit-loop.gif',
    downloadName: 'rabbit-loop.gif',
    contentType: 'image/gif',
    minPhase: 11,
    requiresCompleted10: true,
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
  '10': ['6749cc426d5c6b9e48e048a52513bccec39b8d63d1626fd60c436b026b22929d'],
  '11': ['623c48786942ee921070856f751360bd194c8d680eafb8f22c03c21680396d70'],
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
  'Bulgaria',
  'medicine',
  'apex',
  'peach candy noct',
  'Lovers Rock',
  'About Time',
  'safe place',
  '06/21',
];

const LETTER_PARAGRAPHS: ReadonlyArray<ReadonlyArray<LetterSegment>> = [
  [
    {text: "when i first started making this, i thought the most entertaining part would be imagining you trying to figure out what the hell i'd done with each stage. but i ended up having quite a bit of "},
    {markIsolatedWord: {mark: 'f', rest: 'un'}},
    {text: " making it too. it was funny realizing how much we've experienced together in such a short amount of time, especially considering how it all started."},
  ],
  [
    {text: "i'd joined ride storm without any particular intention, i just wanted to play for a bit. there was fox, kai, and you being all quiet in the corner. then you got a little lost during one of the laps and "},
    {markIsolatedWord: {mark: 'o', rest: 'bviously'}},
    {text: " i wasn't gonna miss the opportunity to tease you about it lmao."},
  ],
  [
    {text: 'we started '},
    {markIsolatedWord: {mark: 'r', rest: 'acing'}},
    {text: ' together, i showed you where to brake, how to hit the '},
    {memoryIndex: 4, memoryText: 'apex'},
    {text: " of a corner, and before i knew it i'd become your instructor. i genuinely enjoyed seeing your lap times improve, although i preferred it when you still couldn't overtake me."},
  ],
  [
    {text: "then we ended up playing that game where you jump into the water, which i can't remember the name of rn lmao, and eventually made our way to are u lonely?"},
  ],
  [
    {text: "and damn... i think that's where we really got to know each other. there was something so genuine about that conversation. we were just sitting there talking about life, sharing our experiences and getting to know a little more about each other."},
  ],
  [
    {text: "pretty ironic, isn't it? meeting someone i'd end up wanting to spend time with pretty much every day in a game called are u lonely?"},
  ],
  [
    {text: "i don't know exactly when i started joining games more for "},
    {markIsolatedWord: {mark: 'y', rest: 'our'}},
    {text: " company than for the games themselves. we started looking for "},
    {memoryIndex: 0, memoryText: 'survival'},
    {text: " games, trying different things, and even ended up running a restaurant together. never thought i'd spend so much time worrying about the interior of a restaurant on roblox while you were busy in the kitchen."},
  ],
  [
    {text: "eventually, it mattered less what we were actually doing. we could spend hours playing something or just listen to music while doing our own things. i enjoyed it either way."},
  ],
  [
    {text: "i've always found it pretty cool how similar our taste in music is. i like showing you a song and being curious about what you'll think of it. nowadays, whenever i hear "},
    {memoryIndex: 6, memoryText: 'Lovers Rock'},
    {text: ", i can't help but think of you."},
  ],
  [
    {text: "i've also always been curious about what your life was like before we met. whenever you told me about your childhood in that little village in "},
    {memoryIndex: 2, memoryText: 'Bulgaria'},
    {text: ", i liked imagining what things were like there. we grew up in completely different places, had entirely different experiences, and somehow still ended up having so much in common."},
  ],
  [
    {text: "then there are those conversations that don't have to be about anything particularly interesting. i like hearing about your morning, what you're doing, or what coffee you've decided to have. if i were there on "},
    {memoryIndex: 9, memoryText: '06/21'},
    {text: ", i'd probably show up with a "},
    {memoryIndex: 1, memoryText: 'hazelnut latte'},
    {text: " for you before we'd even figured out what to do for the rest of the day."},
  ],
  [
    {markIsolatedWord: {mark: 'o', rest: 'ne'}},
    {text: " of the things i really admire about you is the way you speak about your experiences in "},
    {memoryIndex: 3, memoryText: 'medicine'},
    {text: ". hearing you talk about the elderly people and children you took care of allowed me to get to know a side of you i never would've discovered through a motorcycle race. i genuinely enjoy listening to you talk about things that mean something to you, even when you end up going completely off topic halfway through explaining something lmao."},
  ],
  [
    {text: "that first time we watched a movie together still means a lot to me. i think "},
    {memoryIndex: 7, memoryText: 'About Time'},
    {text: " was a particularly good choice. i really enjoyed our conversation about Tim's dad and how little attention we sometimes pay to certain moments while they're happening."},
  ],
  [
    {text: "and i certainly never would've imagined on that first day that i'd eventually be having conversations about "},
    {memoryIndex: 5, memoryText: 'peach candy noct'},
    {text: " and getting married with that quiet girl from ride storm. the amount of completely unexpected conversations we've had is honestly ridiculous."},
  ],
  [
    {text: "sometimes i think about that comparison we made to Tim and Mary. mostly because a lot of the things i like about us aren't anything particularly extraordinary. they're just those ordinary days when we end up keeping each other company."},
  ],
  [
    {text: 'when you called me your '},
    {memoryIndex: 8, memoryText: 'safe place'},
    {text: ", it made me really happy. i don't know if i ever properly told you how much that meant to me. knowing that you found someone in me you could speak openly with and simply be yourself around is something i genuinely value."},
  ],
  [
    {text: "i know things are a little complicated right now, but that doesn't make any of these experiences mean any less to me. i'm really happy it was you i happened to meet that day."},
  ],
  [
    {text: "while making this, i realized there were still so many things i wanted to include. some meaningful, others completely stupid, but all of them meant something simply because they were part of our story."},
  ],
  [
    {text: "and i think that's what made doing all of this for you so special."},
  ],
  [
    {text: "i wanted to make something that someone else might be able to solve, but only you could fully "},
    {markIsolatedWord: {mark: 'u', rest: 'nderstand'}},
    {text: '.'},
  ],
  [
    {text: 'something that was yours.'},
  ],
];

export function getFinalSequencePayload(): FinalSequencePayload {
  return {
    memoryWords: MEMORY_WORDS,
    sequenceEndMs: 52000,
    constellationNodes: [
      {id: 'M', x: 88, y: 342, isAnchor: true, label: 'M.', labelDy: 24},
      {id: '01', x: 164, y: 264, label: 'survival', wordIndex: 0, labelDy: -16},
      {
        id: '02',
        x: 239,
        y: 312,
        label: 'hazelnut latte',
        wordIndex: 1,
        labelDy: 22,
      },
      {id: '03', x: 315, y: 204, label: 'Bulgaria', wordIndex: 2, labelDy: -16},
      {id: '04', x: 390, y: 262, label: 'medicine', wordIndex: 3, labelDy: 22},
      {id: '05', x: 466, y: 164, label: 'apex', wordIndex: 4, labelDy: -16},
      {
        id: '06',
        x: 542,
        y: 268,
        label: 'peach candy noct',
        wordIndex: 5,
        labelDy: 22,
      },
      {id: '07', x: 617, y: 212, label: 'Lovers Rock', wordIndex: 6, labelDy: -16},
      {
        id: '08',
        x: 693,
        y: 316,
        label: 'About Time',
        wordIndex: 7,
        labelDy: 22,
      },
      {
        id: '09',
        x: 768,
        y: 240,
        label: 'safe place',
        wordIndex: 8,
        labelDy: -16,
      },
      {
        id: '10',
        x: 844,
        y: 300,
        label: '06/21',
        wordIndex: 9,
        labelDy: 22,
      },
      {id: 'G', x: 920, y: 192, isAnchor: true, label: 'G.', labelDy: -18},
    ],
    act2Line1:
      'сигурно дори не си предполагала, че тези малки неща си струва да бъдат запомнени.',
    act2Line2: 'аз ги запомних.',
    distanceGifUrl: '/api/asset/final-distance',
    distanceStillUrl: '/api/asset/distance-windows',
    constellationAriaLabel: 'A constellation linking twelve stars from M. to G.',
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
    rabbitLoopUrl: '/api/asset/rabbit-loop',
    letterReplayUrl: '/the-last-word/?replay',
  };
}

export function getFakeTransitionPayload() {
  return {
    level: '11',
    tabTitle: 'COLOPHON',
    clue: 'nothing left to uncover.',
    phrases: [
      'index out of order.',
      'there is no next plate.',
      'no more riddles.',
      "i didn't make this for you to solve.",
    ],
    phraseImages: [
      '/api/asset/fake-phrase-01',
      '/api/asset/fake-phrase-02',
      '/api/asset/fake-phrase-03',
      '/api/asset/fake-phrase-04',
    ],
    audio: {
      glitchUrl: '/api/asset/transition-glitch',
      cutUrl: '/api/asset/transition-cut',
      interludeUrl: '/api/asset/transition-interlude',
    },
    interlude: [
      {
        imageUrl: '/api/asset/nature-01',
        line: 'everything living learns to bend toward light.',
        alt: 'Dark forest canopy reaching toward a pale overcast sky.',
      },
      {
        imageUrl: '/api/asset/nature-02',
        line: 'stone breaks. seasons forget their names.',
        alt: 'Weathered gothic stone angel standing in soft rain.',
      },
      {
        imageUrl: '/api/asset/nature-03',
        line: 'nothing stays the way it was first made.',
        alt: 'Still dark lake dissolving into thick silver fog.',
      },
      {
        imageUrl: '/api/asset/nature-04',
        line: 'even language wears thin if you hold it too long.',
        alt: 'Wilted dark rose and fallen petals on cracked wet slate.',
      },
      {
        imageUrl: '/api/asset/nature-05',
        line: 'love is not the proof that things survive.',
        alt: 'Close-up of carved antique marble angel wings and folded hands.',
      },
      {
        imageUrl: '/api/asset/nature-06',
        line: 'it is what makes staying worth it anyway.',
        alt: 'Soft beam of evening light breaking through dark clouds over cypress trees.',
      },
    ],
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
  if (!Number.isInteger(num) || num < 2 || num > 10) return null;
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
  if (clean === '/10' || clean === '/ante-vitam') return '10';
  if (clean === '/11' || clean === '/the-last-word') return '11';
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
        route: '11',
        canonicalPath: PHASE_PATHS['11'],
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
    (parsed === '10' && pathname !== canonicalPath) ||
    (parsed === '11' && pathname !== canonicalPath);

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
      return {
        kind: 'image-form',
        level: '10',
        dataPhase: 'limen',
        ariaLabel: 'Tenth threshold',
        stageClass: 'stage limen-stage',
        centerClass: 'center limen-center',
        wrapInArt: false,
        imageClass: 'limen-plate',
        fallbackClass:
          'limen-plate flex aspect-square items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]',
        image: {
          url: '/api/asset/limen-10',
          width: 1254,
          height: 1254,
          alt: 'An underexposed angel beside an antique mirror, with a human reflection and a strip of film in the shadows.',
        },
        clue: 'EPH. V : XIII',
        clueClass: 'clue limen-clue',
        formClass: 'answer-form limen-form',
      };

    case '11':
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
        ...(wantsReplay ? {openEnvelope: true} : {}),
        envelopeAudio: {
          sealUrl: '/api/asset/envelope-seal',
          paperUrl: '/api/asset/envelope-paper',
        },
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
