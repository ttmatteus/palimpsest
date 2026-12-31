export interface SessionData {
  v: 1;
  maxPhase: number;
  completed10: boolean;
  iat: number;
}

export interface ImageAssetMeta {
  url: string;
  width: number;
  height: number;
  alt: string;
}

export interface ThresholdPhasePayload {
  kind: 'threshold';
  level: string;
  dataPhase: string;
  ariaLabel: string;
  image: ImageAssetMeta;
  clue: string;
}

export interface AudioPlatePhasePayload {
  kind: 'audio-plate';
  level: string;
  dataPhase: string;
  ariaLabel: string;
  stageClass: string;
  centerClass: string;
  artClass: string;
  artId: string;
  plateClass: string;
  image: ImageAssetMeta;
  audioId: string;
  audioUrl: string;
  playAriaLabel: string;
  pauseAriaLabel: string;
  hotspotClass: string;
  hotspotId?: string;
  threadMode: 'pulse' | 'ribbon';
  threadPath: string;
  threadClass: string;
  pulses?: ReadonlyArray<readonly [number, number]>;
  clue: string;
  clueClass: string;
}

export interface ImageFormPhasePayload {
  kind: 'image-form';
  level: string;
  dataPhase: string;
  ariaLabel: string;
  stageClass: string;
  centerClass: string;
  wrapInArt: boolean;
  artClass?: string;
  imageClass: string;
  fallbackClass: string;
  image: ImageAssetMeta;
  clue?: string;
  clueClass?: string;
  formClass: string;
  comment?: string;
}

export interface MarginaliaPhasePayload {
  kind: 'marginalia';
  level: string;
  dataPhase: string;
  ariaLabel: string;
  refs: ReadonlyArray<{heading: string; epigraph: string; spaced?: boolean}>;
  cipherLines: ReadonlyArray<string>;
  method: string;
  step: string;
}

export interface LacunaPhasePayload {
  kind: 'lacuna';
  level: string;
  dataPhase: string;
  ariaLabel: string;
  code: string;
  gone: string;
  clue: string;
}

export interface LacunaFolioPayload {
  kind: 'lacuna-folio';
  folio: '01' | '02' | '03' | '04';
  label: string;
  variant: 'register' | 'key';
  register?: string;
  chars?: ReadonlyArray<string>;
  sequence?: string;
  note?: string;
}

export interface LetterSegment {
  text?: string;
  italic?: boolean;
  memoryIndex?: number;
  memoryText?: string;
  mark?: string;
  markIsolatedWord?: {mark: string; rest: string};
}

export interface ConstellationNodePayload {
  id: string;
  x: number;
  y: number;
  isAnchor?: boolean;
  label: string;
  wordIndex?: number;
  labelDy: number;
}

export interface FinalSequencePayload {
  memoryWords: ReadonlyArray<string>;
  sequenceEndMs: number;
  answerMeanings: ReadonlyArray<string>;
  memoryStory: ReadonlyArray<string>;
  memoryIntroLine: string;
  revealLine: string;
  distanceVideoUrl: string;
  soundtrackUrl: string;
  videoCaptions: ReadonlyArray<string>;
  constellationNodes: ReadonlyArray<ConstellationNodePayload>;
  act2Line1: string;
  act2Line2: string;
  distanceGifUrl: string;
  distanceStillUrl: string;
  constellationAriaLabel: string;
  act4Caption1: string;
  act4Caption2: string;
  act4Caption3: string;
  whisperPhrases: ReadonlyArray<{text: string; isCyrillic: boolean}>;
  act5ThankYou: string;
  declaration: string;
  signature: string;
  rabbitLoopUrl: string;
  letterReplayUrl: string;
}

export interface LetterPhasePayload {
  kind: 'letter';
  mode: 'reading' | 'final';
  greeting?: string;
  paragraphs?: ReadonlyArray<ReadonlyArray<LetterSegment>>;
  signature?: string;
  memoryWords?: ReadonlyArray<string>;
  finalSequence?: FinalSequencePayload;
  openEnvelope?: boolean;
  envelopeAudio?: {
    sealUrl: string;
    paperUrl: string;
  };
}

export type PhasePayload =
  | ThresholdPhasePayload
  | AudioPlatePhasePayload
  | ImageFormPhasePayload
  | MarginaliaPhasePayload
  | LacunaPhasePayload
  | LacunaFolioPayload
  | LetterPhasePayload;

export interface PhaseApiResponse {
  route: string;
  title: string;
  canonicalPath: string;
  redirectTo?: string;
  payload?: PhasePayload;
}

export interface InterludeBeatPayload {
  imageUrl: string;
  line: string;
  alt: string;
}

export interface FakeTransitionPayload {
  level: string;
  tabTitle: string;
  clue: string;
  phrases: ReadonlyArray<string>;
  blackoutMessages?: ReadonlyArray<string>;
  phraseImages?: ReadonlyArray<string>;
  audio?: {
    glitchUrl: string;
    cutUrl: string;
    interludeUrl?: string;
  };
  interludeVideoUrl?: string;
  countdownVideoUrl?: string;
  interlude?: ReadonlyArray<InterludeBeatPayload>;
}

export interface VerifyApiResponse {
  ok: boolean;
  message?: string;
  nextPath?: string;
  completed10?: boolean;
  finalSequence?: FinalSequencePayload;
  fakeTransition?: FakeTransitionPayload;
}
