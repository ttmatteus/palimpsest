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

export const ASSETS = {
  plate01: '/assets/aistudio/plate-01_c9af8d72.png',
  plate02: '/assets/aistudio/plate-02_72295c43.png',
  signal02: '/assets/aistudio/signal-02_45d015ed.wav',
  plate03: '/assets/aistudio/image_40d6ffa3.png',
  tape03: '/assets/aistudio/fragment-03__2__d38d7f0e.wav',
  plate04: '/assets/aistudio/Hand_Beyond_the_Photographic_Edge__1__fb0afd50.png',
  plate05: '/assets/plate-05.png',
  plate07: '/assets/fragment-07.png',
  plate09: '/assets/plate-09.png',
} as const;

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

export const COMPLETION_KEY_02 = 'palimpsest.completed.02';
export const COMPLETION_KEY_03 = 'palimpsest.completed.03';
export const COMPLETION_KEY_04 = 'palimpsest.completed.04';
export const COMPLETION_KEY_05 = 'palimpsest.completed.05';
export const COMPLETION_KEY_06 = 'palimpsest.completed.06';
export const COMPLETION_KEY_07 = 'palimpsest.completed.07';
export const COMPLETION_KEY_08 = 'palimpsest.completed.08';
export const COMPLETION_KEY_09 = 'palimpsest.completed.09';
export const COMPLETION_KEY_10 = 'palimpsest.completed.10';

export const PHASE_02_EXPECTED_HASH =
  'b57b9003abee21c15e5a74e766583d72c32e6c7e453ebd0ab7d7c3490ad22c06';

export const PHASE_03_EXPECTED_HASHES: ReadonlyArray<string> = [
  '9e44a91f69c553dd69299d51458401e9efe7b0fc784f0b89d9c70b2159db90ff',
  '9aa35c8ccabff0e580bfe47f4627ba180cee855b0d6950601a86df357ad8d653',
];

export const PHASE_04_EXPECTED_HASH =
  'a82ce870f999b01b17b9135b72d1f4b6d31217aec9cbee69d5bfc9659018ca06';

export const PHASE_05_EXPECTED_HASH =
  '846be5fc541c5039f7972c6f0a054a3460d3f4b3ee3541991baee4027465abdb';

export const PHASE_06_EXPECTED_HASH =
  '5b54c98cd2b3d8faee14e67a8e6be291685110441b0f462b3508ead94749e161';

export const PHASE_07_EXPECTED_HASH =
  'a32d9d7c6187886c3b750722bdae1514fc990af3bbfebdce881fe9c2ce700097';

export const PHASE_08_EXPECTED_HASH =
  'a0773c810e297e77827f23e5f142feeab462dc6974a53a51c1f898fd81649963';

export const PHASE_09_EXPECTED_HASH =
  'f105509dd1598d64d1b5fc9f737f3c1e58d1f0421bc9b22b3f1ced4b8f823586';

export const PHASE_10_EXPECTED_HASH =
  '623c48786942ee921070856f751360bd194c8d680eafb8f22c03c21680396d70';

export const SIGNAL_02_PULSES: ReadonlyArray<readonly [number, number]> = [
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

export const SIGNAL_THREAD_PATH =
  'M894 433 C884 476 864 527 839 557 Q810 594 771 608 C747 616 712 621 691 637 C670 653 663 680 652 697 Q639 724 621 736';

export function normalizeAnswer(raw: string): string {
  return raw.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

function isCompleted(key: string): boolean {
  try {
    return (
      localStorage.getItem(key) === '1' || sessionStorage.getItem(key) === '1'
    );
  } catch {
    return false;
  }
}

function markCompleted(key: string): void {
  try {
    localStorage.setItem(key, '1');
  } catch {
    try {
      sessionStorage.setItem(key, '1');
    } catch {
      // Storage unavailable in restricted contexts
    }
  }
}

export const isPhase02Completed = () => isCompleted(COMPLETION_KEY_02);
export const markPhase02Completed = () => markCompleted(COMPLETION_KEY_02);
export const isPhase03Completed = () => isCompleted(COMPLETION_KEY_03);
export const markPhase03Completed = () => markCompleted(COMPLETION_KEY_03);
export const isPhase04Completed = () => isCompleted(COMPLETION_KEY_04);
export const markPhase04Completed = () => markCompleted(COMPLETION_KEY_04);
export const isPhase05Completed = () => isCompleted(COMPLETION_KEY_05);
export const markPhase05Completed = () => markCompleted(COMPLETION_KEY_05);
export const isPhase06Completed = () => isCompleted(COMPLETION_KEY_06);
export const markPhase06Completed = () => markCompleted(COMPLETION_KEY_06);
export const isPhase07Completed = () => isCompleted(COMPLETION_KEY_07);
export const markPhase07Completed = () => markCompleted(COMPLETION_KEY_07);
export const isPhase08Completed = () => isCompleted(COMPLETION_KEY_08);
export const markPhase08Completed = () => markCompleted(COMPLETION_KEY_08);
export const isPhase09Completed = () => isCompleted(COMPLETION_KEY_09);
export const markPhase09Completed = () => markCompleted(COMPLETION_KEY_09);
export const isPhase10Completed = () => isCompleted(COMPLETION_KEY_10);
export const markPhase10Completed = () => markCompleted(COMPLETION_KEY_10);
export const clearPhase10Completed = () => {
  try {
    localStorage.removeItem(COMPLETION_KEY_10);
  } catch {
    // Storage unavailable
  }
  try {
    sessionStorage.removeItem(COMPLETION_KEY_10);
  } catch {
    // Storage unavailable
  }
};

export function parseRouteFromPathname(pathname: string): PhaseRoute {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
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
  return '01';
}
