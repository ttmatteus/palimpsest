import crypto from 'node:crypto';
import {MEANINGS_EXTENSION_MS} from '../src/utils/memoryTimeline.js';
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
  'vhs-interlude': {
    key: 'vhs-interlude',
    blobPathname: 'private-assets/vhs-interlude.mp4',
    localFilename: 'vhs-interlude.mp4',
    downloadName: 'vhs-interlude.mp4',
    contentType: 'video/mp4',
    minPhase: 10,
  },
  'countdown-film': {
    key: 'countdown-film',
    blobPathname: 'private-assets/countdown-film.mp4',
    localFilename: 'countdown-film.mp4',
    downloadName: 'countdown-film.mp4',
    contentType: 'video/mp4',
    minPhase: 10,
  },
  'vhs-01': {
    key: 'vhs-01',
    blobPathname: 'private-assets/vhs-01.jpg',
    localFilename: 'vhs-01.jpg',
    downloadName: 'vhs-01.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'vhs-02': {
    key: 'vhs-02',
    blobPathname: 'private-assets/vhs-02.jpg',
    localFilename: 'vhs-02.jpg',
    downloadName: 'vhs-02.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'vhs-03': {
    key: 'vhs-03',
    blobPathname: 'private-assets/vhs-03.jpg',
    localFilename: 'vhs-03.jpg',
    downloadName: 'vhs-03.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'vhs-04': {
    key: 'vhs-04',
    blobPathname: 'private-assets/vhs-04.jpg',
    localFilename: 'vhs-04.jpg',
    downloadName: 'vhs-04.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'vhs-05': {
    key: 'vhs-05',
    blobPathname: 'private-assets/vhs-05.jpg',
    localFilename: 'vhs-05.jpg',
    downloadName: 'vhs-05.jpg',
    contentType: 'image/jpeg',
    minPhase: 10,
  },
  'vhs-06': {
    key: 'vhs-06',
    blobPathname: 'private-assets/vhs-06.jpg',
    localFilename: 'vhs-06.jpg',
    downloadName: 'vhs-06.jpg',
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
  'final-sequence-video': {
    key: 'final-sequence-video',
    blobPathname: 'private-assets/final-sequence-video-back-v2.mp4',
    localFilename: 'final-sequence-video.mp4',
    downloadName: 'final-sequence-video.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'final-sequence-poster': {
    key: 'final-sequence-poster',
    blobPathname: 'private-assets/final-sequence-poster.jpg',
    localFilename: 'final-sequence-poster.jpg',
    downloadName: 'final-sequence-poster.jpg',
    contentType: 'image/jpeg',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-01': {
    key: 'memory-01',
    blobPathname: 'private-assets/memory-01.png',
    localFilename: 'memory-01.png',
    downloadName: 'memory-01.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-02': {
    key: 'memory-02',
    blobPathname: 'private-assets/memory-02.png',
    localFilename: 'memory-02.png',
    downloadName: 'memory-02.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-03': {
    key: 'memory-03',
    blobPathname: 'private-assets/memory-03.png',
    localFilename: 'memory-03.png',
    downloadName: 'memory-03.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-04': {
    key: 'memory-04',
    blobPathname: 'private-assets/memory-04.png',
    localFilename: 'memory-04.png',
    downloadName: 'memory-04.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-05': {
    key: 'memory-05',
    blobPathname: 'private-assets/memory-05.png',
    localFilename: 'memory-05.png',
    downloadName: 'memory-05.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-06': {
    key: 'memory-06',
    blobPathname: 'private-assets/memory-06.png',
    localFilename: 'memory-06.png',
    downloadName: 'memory-06.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-07': {
    key: 'memory-07',
    blobPathname: 'private-assets/memory-07.png',
    localFilename: 'memory-07.png',
    downloadName: 'memory-07.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-08': {
    key: 'memory-08',
    blobPathname: 'private-assets/memory-08.png',
    localFilename: 'memory-08.png',
    downloadName: 'memory-08.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-09': {
    key: 'memory-09',
    blobPathname: 'private-assets/memory-09.png',
    localFilename: 'memory-09.png',
    downloadName: 'memory-09.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-10': {
    key: 'memory-10',
    blobPathname: 'private-assets/memory-10.png',
    localFilename: 'memory-10.png',
    downloadName: 'memory-10.png',
    contentType: 'image/png',
    minPhase: 11,
    requiresCompleted10: true,
  },
  'memory-motion-01': {
    key: 'memory-motion-01',
    blobPathname: 'private-assets/memory-motion-01.mp4',
    localFilename: 'memory-motion-01.mp4',
    downloadName: 'memory-motion-01.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-02': {
    key: 'memory-motion-02',
    blobPathname: 'private-assets/memory-motion-02.mp4',
    localFilename: 'memory-motion-02.mp4',
    downloadName: 'memory-motion-02.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-03': {
    key: 'memory-motion-03',
    blobPathname: 'private-assets/memory-motion-03.mp4',
    localFilename: 'memory-motion-03.mp4',
    downloadName: 'memory-motion-03.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-04': {
    key: 'memory-motion-04',
    blobPathname: 'private-assets/memory-motion-04.mp4',
    localFilename: 'memory-motion-04.mp4',
    downloadName: 'memory-motion-04.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-05': {
    key: 'memory-motion-05',
    blobPathname: 'private-assets/memory-motion-05.mp4',
    localFilename: 'memory-motion-05.mp4',
    downloadName: 'memory-motion-05.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-06': {
    key: 'memory-motion-06',
    blobPathname: 'private-assets/memory-motion-06.mp4',
    localFilename: 'memory-motion-06.mp4',
    downloadName: 'memory-motion-06.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-07': {
    key: 'memory-motion-07',
    blobPathname: 'private-assets/memory-motion-07.mp4',
    localFilename: 'memory-motion-07.mp4',
    downloadName: 'memory-motion-07.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-08': {
    key: 'memory-motion-08',
    blobPathname: 'private-assets/memory-motion-08.mp4',
    localFilename: 'memory-motion-08.mp4',
    downloadName: 'memory-motion-08.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'memory-motion-09': {
    key: 'memory-motion-09',
    blobPathname: 'private-assets/memory-motion-09.mp4',
    localFilename: 'memory-motion-09.mp4',
    downloadName: 'memory-motion-09.mp4',
    contentType: 'video/mp4',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'final-memory-audio': {
    key: 'final-memory-audio',
    blobPathname: 'private-assets/final-memory-audio.mp3',
    localFilename: 'final-memory-audio.mp3',
    downloadName: 'final-memory-audio.mp3',
    contentType: 'audio/mpeg',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
  },
  'final-sequence-audio': {
    key: 'final-sequence-audio',
    blobPathname: 'private-assets/final-sequence-audio.mp3',
    localFilename: 'final-sequence-audio.mp3',
    downloadName: 'final-sequence-audio.mp3',
    contentType: 'audio/mpeg',
    minPhase: 11,
    requiresCompleted10: true,
    preferPresigned: true,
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
    {
      text: `i think i've rewritten the beginning of this letter more times than i'd care to admit. every time i thought i was finally happy with it, i'd come back a few hours later and find something else to change.`,
    },
  ],
  [
    {
      text: `the funny thing is that, out of everything i had to do for this project, writing this letter was probably the part i underestimated the most.`,
    },
  ],
  [
    {
      text: `i spent hours working on things you'd probably solve in a few minutes. sometimes i'd catch myself paying attention to some completely insignificant detail and think, "is this woman even gonna notice that?"`,
    },
  ],
  [{text: `and there went another few hours of my life.`}],
  [
    {
      text: `although, knowing you, there was also the possibility that you'd end up researching something that had absolutely nothing to do with the riddle and somehow find the answer anyway.`,
    },
  ],
  [{text: `which, honestly, would be very typical of you.`}],
  [
    {text: `but i had quite a bit of `},
    {markIsolatedWord: {mark: 'f', rest: 'un'}},
    {
      text: ` making all of this, amor. especially because coming up with each of these things meant going back through quite a few of our memories together.`,
    },
  ],
  [
    {
      text: `and it surprised me how much there was to look back on, considering how recently we met.`,
    },
  ],
  [{text: `do you remember how quiet you were that first day on ride storm?`}],
  [
    {
      text: `i'd only joined to ride for a bit. there was fox, kai and you. then you somehow managed to get lost during one of the laps and, `,
    },
    {markIsolatedWord: {mark: 'o', rest: 'f'}},
    {
      text: ` course, i wasn't gonna miss the opportunity to give you shit for it.`,
    },
  ],
  [
    {
      text: `if someone had told me that day that i'd end up spending several days making an entire riddle for that quiet girl who barely spoke to me, i probably would've asked them what the fuck they'd been smoking.`,
    },
  ],
  [{text: `but here we are.`}],
  [
    {text: `we started `},
    {markIsolatedWord: {mark: 'r', rest: 'acing'}},
    {
      text: ` together, and before i knew it i was showing you where to brake, how to approach corners and where to hit the `,
    },
    {memoryIndex: 4, memoryText: 'apex'},
    {text: `.`},
  ],
  [
    {
      text: `i genuinely enjoyed those days. i liked watching you improve, seeing you get more comfortable with the bike and watching your lap times come down.`,
    },
  ],
  [
    {
      text: `although, thinking about it now, i probably should've kept a few things to myself. clearly i hadn't considered the consequences of teaching my own student how to overtake me.`,
    },
  ],
  [
    {
      text: `and then there was that game where we'd jump into the water, which i still can't remember the fucking name of, and which somehow led us to `,
    },
    {text: 'are u lonely?', italic: true},
  ],
  [{text: `i remember really enjoying that conversation.`}],
  [
    {
      text: `there wasn't anything particularly interesting happening in that game. we were just sitting there talking about our lives, and yet i didn't really feel like doing anything else.`,
    },
  ],
  [
    {
      text: `i think that was one of the first times i became genuinely curious about you.`,
    },
  ],
  [
    {
      text: `and what an inconveniently appropriate name for a game in which i met someone i'd eventually want to spend practically every day with, isn't it?`,
    },
  ],
  [
    {text: `i can't quite tell you when i started looking forward to `},
    {markIsolatedWord: {mark: 'y', rest: 'our'}},
    {
      text: ` company more than whatever game we were going to play.`,
    },
  ],
  [
    {
      text: `i just know that, at some point, it didn't really matter what we chose to do anymore.`,
    },
  ],
  [
    {text: `we looked for `},
    {memoryIndex: 0, memoryText: 'survival'},
    {
      text: ` games, tried completely random things and somehow even ended up running a restaurant together.`,
    },
  ],
  [
    {
      text: `imagine trying to explain to someone that i was genuinely concerned about the furniture layout of a restaurant on roblox while some bulgarian woman was busy in the kitchen.`,
    },
  ],
  [{text: `but for some reason, that made me happy.`}],
  [
    {
      text: `and the funny thing is that i also enjoyed those moments when we were doing absolutely nothing interesting. when we'd put some music on, do our own things and occasionally start talking about whatever came to mind.`,
    },
  ],
  [{text: `that was enough.`}],
  [
    {
      text: `i've always found it pretty cool how similar our taste in music is. i like discovering a song and wondering what you're gonna think of it. sometimes, before i've even shown it to you, i can already imagine which part would catch your attention.`,
    },
  ],
  [
    {text: `although you've managed to completely ruin `},
    {memoryIndex: 6, memoryText: 'lovers rock', italic: true},
    {text: ` for me.`},
  ],
  [{text: `i can't listen to that song without thinking of you anymore.`}],
  [{text: `but i suppose i can live with that minor inconvenience.`}],
  [
    {text: `whenever you'd tell me some `},
    {markIsolatedWord: {mark: 'o', rest: 'f'}},
    {
      text: ` those stories about your childhood in that little village in `,
    },
    {memoryIndex: 2, memoryText: 'bulgaria'},
    {
      text: `, i'd find myself trying to imagine what growing up there must've been like.`,
    },
  ],
  [
    {
      text: `i wanted to see the places you described to me. even the ones that might seem completely unremarkable to you, simply because they'd been a part of your life.`,
    },
  ],
  [
    {
      text: `it's strange to think that, while i was living my life on one side of the world, you were living yours on another, without either of us even knowing the other existed.`,
    },
  ],
  [
    {
      text: `sometimes i wonder what little geri was like. did you already have that habit of starting a story, remembering something halfway through and ending up telling two other stories before finishing the first one?`,
    },
  ],
  [
    {text: `whenever you spoke about `},
    {
      memoryIndex: 3,
      memoryText: `the elderly people and the children you'd taken care of`,
    },
    {
      text: `, i'd sometimes be surprised by how many little details you still remembered.`,
    },
  ],
  [
    {
      text: `i wonder how many of those people still have some little memory of you, without you even knowing it.`,
    },
  ],
  [
    {
      text: `after all, i remember things you probably wouldn't even expect me to remember.`,
    },
  ],
  [
    {
      text: `at this point, i probably wouldn't even have to ask what coffee to bring you on `,
    },
    {memoryIndex: 9, memoryText: 'june 21st'},
    {text: `. a `},
    {memoryIndex: 1, memoryText: 'hazelnut latte'},
    {text: ` would be a pretty safe bet, wouldn't it?`},
  ],
  [
    {
      text: `sometimes i think about how nice it'd be to be part of those ordinary little moments of your day. bringing you a coffee, listening to your stories in person or simply sitting beside you while we both do our own things.`,
    },
  ],
  [
    {
      text: `i think i understand that conversation we had about tim and mary a little better now.`,
    },
  ],
  [
    {text: `i'm really glad `},
    {memoryIndex: 7, memoryText: 'about time', italic: true},
    {
      text: ` was our first movie together, especially because of the conversation we had about tim's dad afterwards.`,
    },
  ],
  [
    {
      text: `i thought about that film quite a few times while making this.`,
    },
  ],
  [
    {
      text: `because so many of my favourite memories with you came from days when we weren't doing anything particularly special.`,
    },
  ],
  [
    {
      text: `neither of us was trying to make a memory at the time. we were just enjoying each other's company.`,
    },
  ],
  [
    {
      text: `although some of those conversations certainly deserved to be documented.`,
    },
  ],
  [
    {memoryIndex: 5, memoryText: 'peach candy noct'},
    {
      text: ` and somehow ending up speaking about marriage, for fuck's sake.`,
    },
  ],
  [{text: `how did we even get there?`}],
  [{text: `ahhh, amor.`}],
  [
    {text: `you called me your `},
    {memoryIndex: 8, memoryText: 'safe place'},
    {
      text: ` once. i don't know if i ever properly told you how happy it made me to know that you felt that way with me.`,
    },
  ],
  [
    {
      text: `i hope you continue feeling comfortable enough to share even the things you think are too insignificant to be interesting.`,
    },
  ],
  [{text: `i like getting to know your world, geri.`}],
  [
    {
      text: `and do you know what one of the hardest parts of making all of this was?`,
    },
  ],
  [{text: `deciding what to leave out.`}],
  [
    {
      text: `how was i supposed to turn the excitement in your voice when you figure something out into a riddle? or that stupid smile you sometimes put on my face without even trying?`,
    },
  ],
  [
    {
      text: `that's when i realised that not everything could fit into a riddle and that there were some things i'd simply have to tell you myself.`,
    },
  ],
  [
    {
      text: `if i could go back to that first day on ride storm, knowing everything i know now, i'd join that same server without a second thought.`,
    },
  ],
  [
    {
      text: `and for the first time since i started teaching you how to ride, i'm genuinely glad you got that corner wrong.`,
    },
  ],
  [
    {
      text: `the nicest thing about all of this is that, while you were trying to figure out where i'd gotten all these ideas from, you had the answer with you the entire time.`,
    },
  ],
  [
    {
      text: `you were the one who gave me every single one of them, amor.`,
    },
  ],
  [
    {
      text: `without having to do anything other than be yourself.`,
    },
  ],
  [
    {
      text: `i wanted to make something someone else might be able to solve, but only you could fully `,
    },
    {markIsolatedWord: {mark: 'u', rest: 'nderstand'}},
    {text: `.`},
  ],
  [
    {
      text: `after all those little pieces of your life you'd shared with me, i wanted you to have something from me too, made from all the things i've had the pleasure of getting to know about you.`,
    },
  ],
  [{text: `something that was yours.`}],
];
export function getFinalSequencePayload(): FinalSequencePayload {
  return {
    memoryWords: MEMORY_WORDS,
    sequenceEndMs: 118900 + MEANINGS_EXTENSION_MS,
    answerMeanings: ["because of all those nights we spent looking for survival games together.", "because i wanted to remember how you liked your coffee.", "because i loved hearing about the little village you grew up in.", "because the way you spoke about your patients told me so much about you.", "because i still remember teaching you how to take those corners.", "because somehow that conversation ended up being about getting married.", "because i can't listen to that song without thinking of you anymore.", "because it was the first movie we watched together.", "because you once called me yours, and i've never forgotten that.", "because june 21st is the day you were born."],
    memoryIntroLine: "they were never just answers.",
    memoryStory: [
      "and suddenly, i had someone to spend my nights with.",
      "i'd like to be the one who brings you your coffee someday.",
      "before i knew your name, there was a whole little world you called home.",
      "and people whose lives you'd already become a part of.",
      "then, of all the places we could've met, we met on a road that didn't even exist.",
      "our conversations started taking us a little further than either of us expected.",
      "even the music i listened to started feeling different.",
      "i started thinking less about extraordinary days, and more about ordinary ones.",
      "the kind where we wouldn't even need to say anything.",
      "and be there when you blow out your birthday candles.",
    ],
    revealLine: "you gave me every answer long before i ever asked you a question.",
    distanceVideoUrl: '/api/asset/final-sequence-video',
    soundtrackUrl: '/api/asset/final-memory-audio',
    videoCaptions: ["somewhere, i was living my own little life.", "and somewhere else, you were living yours.", "then your ordinary days became part of mine."],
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
    distanceStillUrl: '/api/asset/final-sequence-poster',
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
    blackoutMessages: [
      'the page was only a decoy.',
      'what mattered was never written down.',
      'it was only ever recorded.',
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
    interludeVideoUrl: '/api/asset/vhs-interlude',
    countdownVideoUrl: '/api/asset/countdown-film',
    interlude: [
      {
        imageUrl: '/api/asset/vhs-01',
        line: "we weren't looking for anything.",
        alt: 'A rural lane seen from inside a car.',
      },
      {
        imageUrl: '/api/asset/vhs-02',
        line: 'somewhere along the way,',
        alt: 'Lace curtain moving in an open window.',
      },
      {
        imageUrl: '/api/asset/vhs-03',
        line: 'ordinary days became worth remembering.',
        alt: 'Two cups of coffee on a kitchen table.',
      },
      {
        imageUrl: '/api/asset/vhs-04',
        line: 'not because of what we were doing,',
        alt: 'A woman walking through a meadow at sunset, seen from behind.',
      },
      {
        imageUrl: '/api/asset/vhs-05',
        line: 'but because of who was there.',
        alt: 'Two shadows cast on grass.',
      },
      {
        imageUrl: '/api/asset/vhs-06',
        line: "and i'm glad it was you.",
        alt: 'A quiet hillside after sunset.',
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
