import {type FormEvent, useEffect, useMemo, useRef, useState} from 'react';
import type {FakeTransitionPayload} from '../types';
import {
  playPowerCutAudio,
  playVhsStatic,
  preloadTransitionAudio,
  setGlitchAudioIntensity,
  setTransitionAudioPaused,
  startGlitchAudio,
  startInterludeAudio,
  stopGlitchAudio,
  stopInterludeAudio,
  unlockTransitionAudio,
} from '../utils/transitionAudio';
import {PhaseTopline} from './PhaseTopline';

interface FakeElevenTransitionProps {
  data: FakeTransitionPayload;
  onComplete: () => void;
}

// Arc: calm -> 4 phrase images with glitch -> 10s black -> 3 invented messages -> new digital glitch -> VHS spin-up -> vintage film countdown -> VHS film -> closing fade
const CALM_END_MS = 4000;
const GLITCH_END_MS = 11000;
const BLACK_HOLD_END_MS = 21000;
const MESSAGE_BEAT_MS = 2200;
const MESSAGE_COUNT = 3;
const MESSAGES_END_MS = BLACK_HOLD_END_MS + MESSAGE_BEAT_MS * MESSAGE_COUNT;
const NEW_GLITCH_END_MS = MESSAGES_END_MS + 3000;
const VHS_INTRO_END_MS = NEW_GLITCH_END_MS + 2000;
const COUNTDOWN_START_MS = VHS_INTRO_END_MS;
const COUNTDOWN_DURATION_MS = 8000;
const COUNTDOWN_END_MS = COUNTDOWN_START_MS + COUNTDOWN_DURATION_MS;
const INTERLUDE_START_MS = COUNTDOWN_END_MS;
const INTERLUDE_BEAT_MS = 8000;
const INTERLUDE_END_FADE_MS = 3000;
const POWER_CUT_TRIGGER_MS = 10940;

interface BurstWindow {
  start: number;
  end: number;
  intensity: number;
  shiftX: number;
  shiftY: number;
  skewX?: number;
  invert?: boolean;
  slice?: boolean;
  heavy?: boolean;
}

const BURST_WINDOWS: ReadonlyArray<BurstWindow> = [
  // Early unsettling twitches on the calm "11" page
  {start: 4000, end: 4110, intensity: 0.28, shiftX: -4, shiftY: 0},
  {start: 4290, end: 4370, intensity: 0.36, shiftX: 7, shiftY: -2},
  {start: 4460, end: 4595, intensity: 0.56, shiftX: -14, shiftY: 3, slice: true},

  // Phrase 0 ("index out of order.")
  {start: 4820, end: 4920, intensity: 0.42, shiftX: 9, shiftY: -2},
  {start: 5310, end: 5460, intensity: 0.62, shiftX: -16, shiftY: 4, slice: true},
  {start: 5980, end: 6160, intensity: 0.72, shiftX: 20, shiftY: -5, skewX: -2.2, slice: true},

  // Phrase 1 ("there is no next plate.")
  {start: 6420, end: 6560, intensity: 0.68, shiftX: -18, shiftY: 4, slice: true},
  {start: 6920, end: 7020, intensity: 0.84, shiftX: 24, shiftY: -7, invert: true, slice: true},
  {start: 7440, end: 7620, intensity: 0.78, shiftX: -22, shiftY: 6, skewX: 2.6, slice: true},
  {start: 7740, end: 7850, intensity: 0.88, shiftX: 28, shiftY: -8, slice: true, heavy: true},

  // Phrase 2 ("no more riddles.")
  {start: 7990, end: 8170, intensity: 0.82, shiftX: -26, shiftY: 7, slice: true, heavy: true},
  {start: 8480, end: 8580, intensity: 0.92, shiftX: 30, shiftY: -9, skewX: -3.6, invert: true, slice: true, heavy: true},
  {start: 8860, end: 9040, intensity: 0.86, shiftX: -24, shiftY: 8, slice: true, heavy: true},
  {start: 9220, end: 9400, intensity: 0.96, shiftX: 34, shiftY: -10, skewX: 4.0, slice: true, heavy: true},

  // Phrase 3 ("i didn't make this for you to solve.")
  {start: 9540, end: 9740, intensity: 0.94, shiftX: -32, shiftY: 10, slice: true, heavy: true},
  {start: 9920, end: 10030, intensity: 1.0, shiftX: 38, shiftY: -12, invert: true, slice: true, heavy: true},
  {start: 10200, end: 10440, intensity: 0.96, shiftX: -36, shiftY: 13, skewX: -4.8, slice: true, heavy: true},
  {start: 10540, end: 10700, intensity: 1.0, shiftX: 40, shiftY: -14, skewX: 5.2, invert: true, slice: true, heavy: true},
  {start: 10760, end: 10940, intensity: 1.0, shiftX: -42, shiftY: 15, skewX: -6.0, slice: true, heavy: true},
];

const MICRO_BLACKOUTS: ReadonlyArray<readonly [number, number]> = [
  [4595, 4640],
  [6200, 6250],
  [7850, 7900],
  [8580, 8625],
  [9400, 9450],
  [10440, 10490],
  [10700, 10750],
  [POWER_CUT_TRIGGER_MS, GLITCH_END_MS],
];

interface PhraseBeat {
  start: number;
  end: number;
  mono: boolean;
}

const PHRASE_BEATS: ReadonlyArray<PhraseBeat> = [
  {start: 4640, end: 6200, mono: true},
  {start: 6250, end: 7850, mono: false},
  {start: 7900, end: 9400, mono: true},
  {start: 9450, end: 10940, mono: false},
];

const GLYPH_POOL = '_·/\\|=-:;#';

function corruptText(text: string, amount: number, seed: number): string {
  if (amount <= 0) return text;
  let s = seed >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ' || ch === '.' || ch === "'") {
      out += ch;
      continue;
    }
    if (next() < amount) {
      out += GLYPH_POOL[Math.floor(next() * GLYPH_POOL.length)];
    } else {
      out += ch;
    }
  }
  return out;
}

function getActiveBurst(ms: number): BurstWindow | null {
  for (const burst of BURST_WINDOWS) {
    if (ms >= burst.start && ms < burst.end) return burst;
  }
  return null;
}

function isMicroBlackout(ms: number): boolean {
  for (const [start, end] of MICRO_BLACKOUTS) {
    if (ms >= start && ms < end) return true;
  }
  return false;
}

interface SliceStrip {
  clipPath: string;
  transform: string;
  opacity: number;
}

function buildSliceStrips(
  burst: BurstWindow,
  seed: number,
): ReadonlyArray<SliceStrip> {
  if (!burst.slice) return [];
  let s = (seed * 2654435761) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const count = burst.heavy ? 5 : 3;
  const strips: SliceStrip[] = [];
  for (let i = 0; i < count; i++) {
    const top = Math.floor(10 + rand() * 72);
    const height = Math.floor((burst.heavy ? 7 : 5) + rand() * 14);
    const bottom = Math.max(0, 100 - top - height);
    const dir = rand() > 0.5 ? 1 : -1;
    const maxOffset = burst.heavy ? 96 : 52;
    const dx = Math.round(dir * (14 + rand() * maxOffset) * burst.intensity);
    const dy = Math.round((rand() - 0.5) * (burst.heavy ? 12 : 4));
    strips.push({
      clipPath: `inset(${top}% 0% ${bottom}% 0%)`,
      transform: `translate3d(${dx}px, ${dy}px, 0)`,
      opacity: burst.heavy ? 0.94 : 0.78,
    });
  }
  return strips;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hasStickyUserActivation(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(
    (
      navigator as Navigator & {
        userActivation?: {hasBeenActive?: boolean};
      }
    ).userActivation?.hasBeenActive,
  );
}

// Subtle floating museum drift profiles for centered 1:1 torn-paper collages
const DRIFT_PROFILES: ReadonlyArray<{
  scaleFrom: number;
  scaleTo: number;
  xFrom: number;
  xTo: number;
  yFrom: number;
  yTo: number;
}> = [
  {scaleFrom: 0.985, scaleTo: 1.035, xFrom: -0.5, xTo: 0.5, yFrom: 0.4, yTo: -0.4},
  {scaleFrom: 1.03, scaleTo: 0.985, xFrom: 0.5, xTo: -0.5, yFrom: -0.4, yTo: 0.4},
  {scaleFrom: 0.98, scaleTo: 1.03, xFrom: -0.4, xTo: 0.6, yFrom: 0.3, yTo: -0.3},
  {scaleFrom: 1.035, scaleTo: 0.99, xFrom: 0.6, xTo: -0.4, yFrom: 0.4, yTo: -0.3},
  {scaleFrom: 0.985, scaleTo: 1.03, xFrom: -0.5, xTo: 0.4, yFrom: -0.4, yTo: 0.3},
  {scaleFrom: 1.025, scaleTo: 0.985, xFrom: 0.4, xTo: -0.4, yFrom: 0.3, yTo: -0.4},
];

function seededRand(seed: number) {
  let s = (Math.floor(seed) * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawNewGlitchFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ms: number,
  dpr: number,
) {
  const local = ms - MESSAGES_END_MS;
  const duration = NEW_GLITCH_END_MS - MESSAGES_END_MS;
  const env =
    smoothstep(0, 120, local) *
    (1 - smoothstep(duration - 240, duration, local));
  const rand = seededRand(Math.floor(ms / 33) + 511);

  if (rand() > 0.9) {
    ctx.fillStyle = `rgba(228, 224, 214, ${(0.05 + rand() * 0.08).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  const blockCount = Math.floor(5 + env * 10);
  for (let i = 0; i < blockCount; i++) {
    const y = rand() * h;
    const bh = (8 + rand() * 92) * dpr;
    const bw = w * (0.12 + rand() * 0.86);
    const x = (rand() - 0.5) * w * 0.34;
    const light = rand() > 0.55;
    ctx.fillStyle = light
      ? `rgba(228, 224, 214, ${((0.035 + rand() * 0.11) * env).toFixed(3)})`
      : `rgba(0, 0, 0, ${(0.55 + rand() * 0.4).toFixed(3)})`;
    ctx.fillRect(x, y, bw, bh);
  }

  const tearCount = Math.floor(18 + env * 30);
  for (let i = 0; i < tearCount; i++) {
    const y = rand() * h;
    const bh = (1 + rand() * 13) * dpr;
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.45 + rand() * 0.45).toFixed(3)})`;
    ctx.fillRect(0, y, w, bh * 1.8);
    const off = (rand() - 0.5) * w * 0.28;
    const bw = w * (0.72 + rand() * 0.38);
    ctx.fillStyle =
      rand() > 0.62
        ? `rgba(230, 226, 218, ${((0.08 + rand() * 0.34) * env).toFixed(3)})`
        : `rgba(125, 121, 114, ${((0.08 + rand() * 0.22) * env).toFixed(3)})`;
    ctx.fillRect(off, y, bw, bh);
  }

  const chromaCount = Math.floor(8 + env * 24);
  for (let i = 0; i < chromaCount; i++) {
    const y = rand() * h;
    const th = (1 + rand() * 3) * dpr;
    const len = w * (0.16 + rand() * 0.84);
    const x = rand() * w * 0.5;
    ctx.fillStyle = `rgba(160, 42, 52, ${((0.16 + rand() * 0.34) * env).toFixed(3)})`;
    ctx.fillRect(x, y, len, th);
    ctx.fillStyle = `rgba(66, 146, 154, ${((0.16 + rand() * 0.3) * env).toFixed(3)})`;
    ctx.fillRect(
      x - (6 + rand() * 20) * dpr,
      y + th * 0.6,
      len,
      th * 0.7,
    );
  }

  const noiseCount = Math.floor(180 + env * 520);
  for (let i = 0; i < noiseCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const bw = (1 + rand() * 15) * dpr;
    const bh = (1 + rand() * 2) * dpr;
    ctx.fillStyle =
      rand() > 0.48
        ? `rgba(228, 224, 214, ${(0.035 + rand() * 0.28).toFixed(3)})`
        : `rgba(0, 0, 0, ${(0.3 + rand() * 0.5).toFixed(3)})`;
    ctx.fillRect(x, y, bw, bh);
  }

  const rollY = ((local / 650) % 1) * h;
  ctx.fillStyle = `rgba(230, 226, 218, ${(0.06 * env).toFixed(3)})`;
  ctx.fillRect(0, rollY, w, 42 * dpr);
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.78 * env).toFixed(3)})`;
  ctx.fillRect(0, rollY + 42 * dpr, w, 7 * dpr);
}

function drawVhsIntroFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ms: number,
  dpr: number,
) {
  const local = ms - NEW_GLITCH_END_MS;
  const duration = VHS_INTRO_END_MS - NEW_GLITCH_END_MS;
  const env =
    smoothstep(0, 140, local) *
    (1 - smoothstep(duration - 280, duration, local));
  const rand = seededRand(Math.floor(ms / 44) + 1907);

  if (local < 100) {
    ctx.fillStyle = `rgba(232, 228, 218, ${(0.14 * (1 - local / 100)).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  const streakCount = Math.floor(220 + env * 220);
  for (let i = 0; i < streakCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = (6 + rand() * 170) * dpr;
    const alpha = (0.025 + rand() * 0.16) * env;
    ctx.fillStyle =
      rand() > 0.8
        ? `rgba(236, 232, 224, ${alpha.toFixed(3)})`
        : `rgba(142, 144, 139, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, len, 1 * dpr);
  }

  const bandCount = Math.floor(4 + rand() * 4);
  for (let i = 0; i < bandCount; i++) {
    const y = rand() * h;
    const bh = (2 + rand() * 30) * dpr;
    ctx.fillStyle = `rgba(214, 211, 202, ${((0.04 + rand() * 0.1) * env).toFixed(3)})`;
    ctx.fillRect(0, y, w, bh);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(0, y + bh, w, 2 * dpr);
  }

  const rollY = ((local / 1000) % 1) * h;
  for (let i = 0; i < 90; i++) {
    const x = rand() * w;
    const y = rollY + rand() * 54 * dpr;
    const len = (10 + rand() * 130) * dpr;
    const alpha = (0.06 + rand() * 0.28) * env;
    ctx.fillStyle =
      rand() > 0.48
        ? `rgba(236, 233, 225, ${alpha.toFixed(3)})`
        : `rgba(98, 100, 96, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, len, 1 * dpr);
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.82 * env).toFixed(3)})`;
  ctx.fillRect(0, rollY + 56 * dpr, w, 5 * dpr);
}

export function FakeElevenTransition({
  data,
  onComplete,
}: FakeElevenTransitionProps) {
  const interlude = data.interlude ?? [];
  const hasInterlude = interlude.length > 0;
  const blackMessages = (data.blackoutMessages ?? []).slice(0, MESSAGE_COUNT);
  const interludeDurationMs = interlude.length * INTERLUDE_BEAT_MS;
  const interludeEndMs = INTERLUDE_START_MS + interludeDurationMs;
  const interludeTotalMs = hasInterlude
    ? interludeDurationMs + INTERLUDE_END_FADE_MS
    : 0;
  const totalDurationMs = hasInterlude
    ? INTERLUDE_START_MS + interludeTotalMs
    : COUNTDOWN_END_MS;

  const [elapsedMs, setElapsedMs] = useState(0);
  const [fakeAnswer, setFakeAnswer] = useState('');
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const interludeVideoRef = useRef<HTMLVideoElement | null>(null);
  const [interludeVideoSrc, setInterludeVideoSrc] = useState<string | null>(
    null,
  );
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const countdownVideoRef = useRef<HTMLVideoElement | null>(null);
  const [countdownVideoSrc, setCountdownVideoSrc] = useState<string | null>(
    null,
  );
  const [countdownVideoFailed, setCountdownVideoFailed] = useState(false);
  const inInterlude =
    hasInterlude &&
    elapsedMs >= INTERLUDE_START_MS &&
    elapsedMs < totalDurationMs;
  const inCountdown =
    elapsedMs >= COUNTDOWN_START_MS && elapsedMs < COUNTDOWN_END_MS;
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);
  const glitchAudioStartedRef = useRef(false);
  const cutAudioPlayedRef = useRef(false);
  const newGlitchAudioStartedRef = useRef(false);
  const vhsStaticStartedRef = useRef(false);
  const interludeAudioStartedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Preload both ElevenLabs audio files and all scene collages silently during calm/glitch
  useEffect(() => {
    void preloadTransitionAudio(data.audio);
    for (const imageUrl of data.phraseImages ?? []) {
      const img = new Image();
      img.decoding = 'async';
      img.src = imageUrl;
    }
    for (const beat of interlude) {
      const img = new Image();
      img.decoding = 'async';
      img.src = beat.imageUrl;
    }
    return () => {
      stopGlitchAudio();
      stopInterludeAudio();
    };
  }, [data.audio, data.phraseImages, interlude]);

  useEffect(() => {
    if (!data.interludeVideoUrl) return;
    const controller = new AbortController();
    let active = true;
    let objectUrl: string | null = null;
    setInterludeVideoSrc(null);
    setIsVideoPlaying(false);
    setVideoFailed(false);

    fetch(data.interludeVideoUrl, {
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('VHS interlude unavailable');
        return response.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setInterludeVideoSrc(objectUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [data.interludeVideoUrl]);

  useEffect(() => {
    if (!data.countdownVideoUrl) return;
    const controller = new AbortController();
    let active = true;
    let objectUrl: string | null = null;
    setCountdownVideoSrc(null);
    setCountdownVideoFailed(false);

    fetch(data.countdownVideoUrl, {
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Countdown film unavailable');
        return response.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setCountdownVideoSrc(objectUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [data.countdownVideoUrl]);

  useEffect(() => {
    const video = interludeVideoRef.current;
    if (!video || videoFailed) return;
    if (!inInterlude || isTabHidden) {
      video.pause();
      return;
    }

    const sync = (force = false) => {
      const elapsed = elapsedRef.current;
      if (elapsed >= interludeEndMs) {
        if (!video.paused) video.pause();
        return;
      }
      if (video.readyState < 1) return;

      const target = Math.max(0, (elapsed - INTERLUDE_START_MS) / 1000);
      const duration =
        Number.isFinite(video.duration) && video.duration > 0
          ? video.duration
          : interludeDurationMs / 1000;
      const clamped = Math.min(target, Math.max(0, duration - 0.04));
      if (
        (force || Math.abs(video.currentTime - clamped) > 0.2) &&
        Math.abs(video.currentTime - clamped) > 0.04
      ) {
        video.currentTime = clamped;
      }
      if (video.paused && !video.ended) {
        void video.play().catch(() => setIsVideoPlaying(false));
      }
    };
    const handleLoadedMetadata = () => sync(true);

    sync(true);
    const intervalId = window.setInterval(() => sync(false), 500);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    return () => {
      window.clearInterval(intervalId);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.pause();
    };
  }, [
    inInterlude,
    isTabHidden,
    interludeVideoSrc,
    videoFailed,
    interludeEndMs,
    interludeDurationMs,
  ]);

  useEffect(() => {
    const video = countdownVideoRef.current;
    if (!video || countdownVideoFailed) return;
    if (!inCountdown || isTabHidden) {
      video.pause();
      return;
    }

    const sync = (force = false) => {
      const elapsed = elapsedRef.current;
      if (elapsed >= COUNTDOWN_END_MS) {
        if (!video.paused) video.pause();
        return;
      }
      if (video.readyState < 1) return;

      const target = Math.max(0, (elapsed - COUNTDOWN_START_MS) / 1000);
      const duration =
        Number.isFinite(video.duration) && video.duration > 0
          ? video.duration
          : COUNTDOWN_DURATION_MS / 1000;
      const clamped = Math.min(target, Math.max(0, duration - 0.04));
      if (
        (force || Math.abs(video.currentTime - clamped) > 0.2) &&
        Math.abs(video.currentTime - clamped) > 0.04
      ) {
        video.currentTime = clamped;
      }

      if (hasStickyUserActivation() && video.muted) {
        video.muted = false;
      }

      if (video.paused && !video.ended) {
        const attempt = video.play();
        if (attempt) {
          void attempt.catch(() => {
            if (!video.muted) {
              video.muted = true;
              void video.play().catch(() => {});
            }
          });
        }
      }
    };
    const handleReady = () => sync(true);

    sync(true);
    const intervalId = window.setInterval(() => sync(false), 250);
    video.addEventListener('loadedmetadata', handleReady);
    video.addEventListener('canplay', handleReady);
    return () => {
      window.clearInterval(intervalId);
      video.removeEventListener('loadedmetadata', handleReady);
      video.removeEventListener('canplay', handleReady);
      video.pause();
    };
  }, [inCountdown, isTabHidden, countdownVideoSrc, countdownVideoFailed]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = data.tabTitle;
    return () => {
      document.title =
        previousTitle === data.tabTitle ? 'PALIMPSEST' : previousTitle;
    };
  }, [data.tabTitle]);

  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.hidden;
      setIsTabHidden(hidden);
      setTransitionAudioPaused(hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    const handleUnlock = () => unlockTransitionAudio();
    let lastMoveAttempt = 0;
    const handleMove = () => {
      const now = performance.now();
      if (now - lastMoveAttempt < 200) return;
      lastMoveAttempt = now;
      unlockTransitionAudio();
    };
    window.addEventListener('pointerdown', handleUnlock, {passive: true});
    window.addEventListener('keydown', handleUnlock);
    window.addEventListener('touchstart', handleUnlock, {passive: true});
    window.addEventListener('pointermove', handleMove, {passive: true});
    window.addEventListener('mousemove', handleMove, {passive: true});
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      window.removeEventListener('touchstart', handleUnlock);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('mousemove', handleMove);
    };
  }, []);

  useEffect(() => {
    if (isTabHidden || completedRef.current) return;

    let rafId = 0;
    let lastTime = performance.now();

    const drawCanvas = (
      ms: number,
      burst: BurstWindow | null,
      progress: number,
      inInterlude: boolean,
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, w, h);

      // Gentle antique 35mm dust specks drifting over the fallback interlude stills
      if (inInterlude) {
        if (data.interludeVideoUrl) return;
        const seed = Math.floor(ms / 95);
        let s = (seed * 2654435761) >>> 0;
        const rand = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
        const grainCount = 46;
        for (let i = 0; i < grainCount; i++) {
          const x = rand() * w;
          const y = rand() * h;
          const size = (0.7 + rand() * 1.4) * dpr;
          const alpha = 0.03 + rand() * 0.09;
          ctx.fillStyle = `rgba(220, 214, 204, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, size, size);
        }
        return;
      }

      if (ms >= MESSAGES_END_MS && ms < NEW_GLITCH_END_MS) {
        drawNewGlitchFrame(ctx, w, h, ms, dpr);
        return;
      }
      if (ms >= NEW_GLITCH_END_MS && ms < VHS_INTRO_END_MS) {
        drawVhsIntroFrame(ctx, w, h, ms, dpr);
        return;
      }

      if (ms < CALM_END_MS || ms >= GLITCH_END_MS || isMicroBlackout(ms)) return;

      const randSeed = Math.floor(ms / 22);
      let s = (randSeed * 2654435761) >>> 0;
      const rand = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };

      const ambientCount = Math.floor(24 + progress * 110);
      for (let i = 0; i < ambientCount; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const gw = (1 + rand() * (3 + progress * 10)) * dpr;
        const alpha = (0.025 + progress * 0.08) * rand();
        ctx.fillStyle = `rgba(197, 193, 186, ${alpha.toFixed(3)})`;
        ctx.fillRect(x, y, gw, 1 * dpr);
      }

      if (!burst) {
        if (progress > 0.2 && rand() > 0.86) {
          ctx.fillStyle = `rgba(197, 193, 186, ${(0.06 + progress * 0.1).toFixed(3)})`;
          ctx.fillRect(0, rand() * h, w, 1 * dpr);
        }
        return;
      }

      const bandCount = Math.floor(10 + burst.intensity * 30);
      for (let i = 0; i < bandCount; i++) {
        const y = rand() * h;
        const bh = (1.5 + rand() * (burst.heavy ? 8 : 4.5)) * dpr;
        const dark = rand() > 0.36;
        if (dark) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.68 + rand() * 0.3).toFixed(2)})`;
          ctx.fillRect(0, y, w, bh * (1 + rand() * (burst.heavy ? 5.5 : 3.2)));
        } else {
          const alpha = (0.09 + rand() * 0.32) * burst.intensity;
          const x = rand() < 0.35 ? 0 : rand() * w * 0.35;
          const bw = rand() < 0.45 ? w : w * (0.28 + rand() * 0.72);
          ctx.fillStyle = burst.invert
            ? `rgba(18, 16, 14, ${alpha.toFixed(3)})`
            : `rgba(216, 211, 200, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, bw, bh);
        }
      }

      if (burst.slice) {
        const speckCount = Math.floor((burst.heavy ? 320 : 180) * burst.intensity);
        for (let i = 0; i < speckCount; i++) {
          const x = rand() * w;
          const y = rand() * h;
          const sw = (1 + rand() * (burst.heavy ? 24 : 14)) * dpr;
          const sh = (0.9 + rand() * 1.4) * dpr;
          const alpha = 0.1 + rand() * 0.36;
          ctx.fillStyle = burst.invert
            ? `rgba(20, 18, 16, ${alpha.toFixed(3)})`
            : `rgba(205, 200, 192, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, sw, sh);
        }

        const oxideCount = burst.heavy ? 2 : rand() > 0.55 ? 1 : 0;
        for (let i = 0; i < oxideCount; i++) {
          const y = rand() * h;
          ctx.fillStyle = `rgba(165, 42, 53, ${(0.28 + rand() * 0.34).toFixed(2)})`;
          ctx.fillRect(0, y, w, (rand() > 0.7 ? 2 : 1) * dpr);
        }
      }

      if (burst.intensity >= 0.72) {
        const blockCount = burst.heavy ? 3 : 1;
        for (let i = 0; i < blockCount; i++) {
          const blockY = (0.1 + rand() * 0.78) * h;
          const blockH = (16 + rand() * (burst.heavy ? 54 : 34)) * dpr;
          ctx.fillStyle = burst.invert
            ? 'rgba(18, 16, 14, 0.18)'
            : `rgba(216, 211, 200, ${(0.07 + rand() * 0.12).toFixed(3)})`;
          ctx.fillRect(0, blockY, w, blockH);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
          ctx.fillRect(0, blockY + blockH, w, (2 + rand() * 4) * dpr);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 120);
      lastTime = now;
      elapsedRef.current = Math.min(elapsedRef.current + dt, totalDurationMs);
      const ms = elapsedRef.current;
      setElapsedMs(ms);

      const inGlitch = ms >= CALM_END_MS && ms < GLITCH_END_MS;
      const inInterludeNow =
        hasInterlude && ms >= INTERLUDE_START_MS && ms < totalDurationMs;
      const progress = inGlitch
        ? Math.max(0, Math.min(1, (ms - CALM_END_MS) / (GLITCH_END_MS - CALM_END_MS)))
        : 0;
      const burst = inGlitch ? getActiveBurst(ms) : null;
      const mutedBlink = inGlitch && isMicroBlackout(ms);

      drawCanvas(ms, burst, progress, inInterludeNow);

      if (
        ms >= CALM_END_MS &&
        ms < GLITCH_END_MS &&
        !glitchAudioStartedRef.current &&
        startGlitchAudio()
      ) {
        glitchAudioStartedRef.current = true;
      }

      if (inGlitch && ms < POWER_CUT_TRIGGER_MS) {
        setGlitchAudioIntensity(burst?.intensity ?? 0, mutedBlink);
      }

      if (
        ms >= POWER_CUT_TRIGGER_MS &&
        ms < BLACK_HOLD_END_MS &&
        !cutAudioPlayedRef.current &&
        playPowerCutAudio()
      ) {
        cutAudioPlayedRef.current = true;
      }

      if (
        ms >= MESSAGES_END_MS &&
        ms < NEW_GLITCH_END_MS &&
        !newGlitchAudioStartedRef.current &&
        startGlitchAudio()
      ) {
        newGlitchAudioStartedRef.current = true;
      }

      if (ms >= NEW_GLITCH_END_MS && !vhsStaticStartedRef.current) {
        vhsStaticStartedRef.current = true;
        stopGlitchAudio();
        playVhsStatic(VHS_INTRO_END_MS - NEW_GLITCH_END_MS);
      }

      if (
        inInterludeNow &&
        !interludeAudioStartedRef.current &&
        startInterludeAudio(interludeTotalMs)
      ) {
        interludeAudioStartedRef.current = true;
      }

      if (ms >= totalDurationMs) {
        if (!completedRef.current) {
          completedRef.current = true;
          document.title = 'PALIMPSEST';
          onCompleteRef.current();
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isTabHidden, totalDurationMs, hasInterlude, interludeTotalMs]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    unlockTransitionAudio();
    if (elapsedRef.current < CALM_END_MS) {
      elapsedRef.current = CALM_END_MS;
      setElapsedMs(CALM_END_MS);
    }
  };

  const isCalm = elapsedMs < CALM_END_MS;
  const isGlitchBlackout =
    (elapsedMs >= GLITCH_END_MS && !inInterlude) ||
    (elapsedMs < GLITCH_END_MS && isMicroBlackout(elapsedMs));
  const isBlackout = isGlitchBlackout;
  const inInterludeEnding =
    hasInterlude && elapsedMs >= interludeEndMs && elapsedMs < totalDurationMs;

  const activeMessageIndex =
    elapsedMs >= BLACK_HOLD_END_MS && elapsedMs < MESSAGES_END_MS
      ? Math.floor((elapsedMs - BLACK_HOLD_END_MS) / MESSAGE_BEAT_MS)
      : -1;
  const activeErrorMessage =
    activeMessageIndex >= 0
      ? (blackMessages[activeMessageIndex] ?? null)
      : null;
  const activeMessageLocal =
    activeMessageIndex >= 0
      ? elapsedMs - BLACK_HOLD_END_MS - activeMessageIndex * MESSAGE_BEAT_MS
      : 0;
  const activeMessageOpacity =
    activeMessageIndex >= 0
      ? smoothstep(0, 300, activeMessageLocal) *
        (1 -
          smoothstep(
            MESSAGE_BEAT_MS - 300,
            MESSAGE_BEAT_MS,
            activeMessageLocal,
          ))
      : 0;

  const inNewGlitch =
    elapsedMs >= MESSAGES_END_MS && elapsedMs < NEW_GLITCH_END_MS;
  const inVhsIntro =
    elapsedMs >= NEW_GLITCH_END_MS && elapsedMs < VHS_INTRO_END_MS;

  const activeBurst =
    !isCalm && elapsedMs < GLITCH_END_MS ? getActiveBurst(elapsedMs) : null;
  const isShowingIllusion = elapsedMs < 4640;

  const activePhraseIndex = useMemo(() => {
    for (let i = 0; i < PHRASE_BEATS.length; i++) {
      const beat = PHRASE_BEATS[i];
      if (elapsedMs >= beat.start && elapsedMs < beat.end) return i;
    }
    return -1;
  }, [elapsedMs]);

  const activePhraseText =
    activePhraseIndex >= 0 ? data.phrases[activePhraseIndex] : null;
  const activePhraseBeat =
    activePhraseIndex >= 0 ? PHRASE_BEATS[activePhraseIndex] : null;
  const activePhraseImage =
    activePhraseIndex >= 0
      ? (data.phraseImages?.[activePhraseIndex] ?? null)
      : null;

  const frameSeed = Math.floor(elapsedMs / 28);
  const displayedLevel =
    elapsedMs >= 8800
      ? '—'
      : activeBurst
        ? corruptText(data.level, Math.min(1, activeBurst.intensity * 0.9), frameSeed)
        : elapsedMs >= 6250
          ? '10'
          : data.level;

  const displayedClue =
    activeBurst && isShowingIllusion
      ? corruptText(data.clue, activeBurst.intensity * 0.72, frameSeed + 17)
      : data.clue;

  const displayedPhrase =
    activePhraseText && activeBurst
      ? corruptText(activePhraseText, activeBurst.intensity * 0.34, frameSeed + 91)
      : activePhraseText;

  const jitterSign = frameSeed % 2 === 0 ? 1 : -1;
  const frameTransform = activeBurst
    ? `translate3d(${Math.round(activeBurst.shiftX * jitterSign * 0.85)}px, ${Math.round(activeBurst.shiftY * (frameSeed % 3 === 0 ? -1 : 1))}px, 0)${
        activeBurst.skewX ? ` skewX(${(activeBurst.skewX * jitterSign).toFixed(2)}deg)` : ''
      }`
    : undefined;

  const sliceStrips = useMemo(() => {
    if (!activeBurst || isBlackout || inInterlude) return [];
    return buildSliceStrips(activeBurst, frameSeed + 31);
  }, [activeBurst, isBlackout, inInterlude, frameSeed]);

  const interludeElapsed = Math.max(0, elapsedMs - INTERLUDE_START_MS);
  const currentBeatIdx = Math.min(
    Math.max(0, interlude.length - 1),
    Math.floor(interludeElapsed / INTERLUDE_BEAT_MS),
  );
  const currentBeatLocal = interludeElapsed - currentBeatIdx * INTERLUDE_BEAT_MS;
  const currentInterludeBeat = interlude[currentBeatIdx] ?? null;
  const activeInterludeLine = inInterlude
    ? (currentInterludeBeat?.line ?? null)
    : null;
  const isLastInterludeBeat = currentBeatIdx === interlude.length - 1;
  const vhsEntryOpacity = smoothstep(0, 650, interludeElapsed);
  const vhsImageOpacity =
    vhsEntryOpacity *
    (1 -
      smoothstep(
        interludeDurationMs,
        interludeDurationMs + INTERLUDE_END_FADE_MS,
        interludeElapsed,
      ));
  const activeLineOpacity = inInterlude
    ? smoothstep(1000, 2000, currentBeatLocal) *
      (isLastInterludeBeat
        ? 1 -
          smoothstep(
            interludeDurationMs,
            interludeDurationMs + INTERLUDE_END_FADE_MS,
            interludeElapsed,
          )
        : 1 - smoothstep(7000, 8000, currentBeatLocal))
    : 0;
  const fallbackVisible = !(
    data.interludeVideoUrl &&
    interludeVideoSrc &&
    !videoFailed &&
    isVideoPlaying &&
    interludeElapsed >= interludeDurationMs
  );
  const showVhsTrackingCut =
    Boolean(data.interludeVideoUrl) &&
    !inInterludeEnding &&
    currentBeatIdx === 1 &&
    currentBeatLocal < 90;

  const renderFrameContent = (isGhost: boolean) => (
    <>
      {activePhraseImage && (
        <img
          className="fake11-phrase-scene"
          src={activePhraseImage}
          alt={isGhost ? '' : (activePhraseText ?? '')}
          aria-hidden={isGhost ? true : undefined}
          decoding="async"
          draggable={false}
        />
      )}

      {elapsedMs < 9600 && (
        <div className="fake11-topline-wrap">
          <PhaseTopline level={displayedLevel} />
        </div>
      )}

      <section
        className="center fake11-center"
        aria-label={isGhost ? undefined : 'Eleventh threshold'}
      >
        {isShowingIllusion && (
          <div className="fake11-illusion">
            <p className="clue fake11-clue">{displayedClue}</p>

            <div className="trace" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>

            {!isGhost ? (
              <form
                className="answer-form fake11-form"
                autoComplete="off"
                onSubmit={handleSubmit}
              >
                <div className="answer-line">
                  <label className="visually-hidden" htmlFor="fake11-answer">
                    Answer
                  </label>
                  <input
                    id="fake11-answer"
                    type="text"
                    name="answer"
                    value={fakeAnswer}
                    onFocus={() => unlockTransitionAudio()}
                    onChange={(event) => {
                      unlockTransitionAudio();
                      setFakeAnswer(event.target.value);
                    }}
                    placeholder="answer"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={80}
                    disabled={!isCalm}
                    tabIndex={isCalm ? 0 : -1}
                  />
                  <button
                    className="answer-submit"
                    type="submit"
                    disabled={!isCalm}
                    tabIndex={isCalm ? 0 : -1}
                  >
                    enter
                  </button>
                </div>
                <p className="answer-status" aria-hidden="true" />
              </form>
            ) : (
              <div className="answer-form fake11-form" aria-hidden="true">
                <div className="answer-line">
                  <span className="fake11-ghost-input">{fakeAnswer || 'answer'}</span>
                  <span className="answer-submit">enter</span>
                </div>
              </div>
            )}
          </div>
        )}

        {activePhraseText && activePhraseBeat && !activePhraseImage && (
          <p
            className={`fake11-phrase${
              activePhraseBeat.mono ? ' is-mono' : ' is-editorial'
            }`}
          >
            {displayedPhrase}
          </p>
        )}
      </section>
    </>
  );

  return (
    <main
      className={`stage fake11-stage${isBlackout ? ' is-blackout' : ''}${
        inInterlude ? ' is-interlude' : ''
      }${activeBurst?.invert && !inInterlude ? ' is-inverted' : ''}`}
      data-phase={inInterlude ? 'interlude' : 'colophon'}
      aria-live="polite"
    >
      <canvas
        ref={canvasRef}
        className="fake11-canvas"
        aria-hidden="true"
      />

      {!isBlackout && !inInterlude && (
        <>
          <div
            className={`fake11-frame${activePhraseImage ? ' has-scene' : ''}`}
            style={frameTransform ? {transform: frameTransform} : undefined}
          >
            {renderFrameContent(false)}
          </div>

          {sliceStrips.map((strip, idx) => (
            <div
              key={idx}
              className={`fake11-frame fake11-slice-layer${
                activePhraseImage ? ' has-scene' : ''
              }`}
              aria-hidden="true"
              style={{
                clipPath: strip.clipPath,
                transform: strip.transform,
                opacity: strip.opacity,
              }}
            >
              {renderFrameContent(true)}
            </div>
          ))}
        </>
      )}

      {!isCalm && !inInterlude && activeErrorMessage && (
        <div className="fake11-error-layer">
          <p
            key={activeMessageIndex}
            className="fake11-error-message"
            style={{opacity: activeMessageOpacity}}
          >
            {activeErrorMessage}
          </p>
        </div>
      )}

      {inNewGlitch && (
        <div className="fake11-digital-overlay" aria-hidden="true" />
      )}

      {inVhsIntro && (
        <div className="fake11-vhs-intro" aria-hidden="true">
          <div className="fake11-vhs-osd">
            <span className="fake11-vhs-play">
              <i />
              PLAY
            </span>
            <span>SP</span>
          </div>
          <span className="fake11-vhs-time">0:00:00</span>
        </div>
      )}

      <div
        className={`fake11-countdown-film${inCountdown ? ' is-active' : ''}`}
        aria-hidden="true"
      >
        {countdownVideoSrc && !countdownVideoFailed && (
          <video
            ref={countdownVideoRef}
            src={countdownVideoSrc}
            className="fake11-countdown-video"
            preload="auto"
            playsInline
            disablePictureInPicture
            tabIndex={-1}
            aria-hidden="true"
            onError={() => setCountdownVideoFailed(true)}
          />
        )}
      </div>

      {inInterlude && (
        <section
          className={`fake11-interlude${
            data.interludeVideoUrl ? ' is-vhs' : ''
          }`}
          aria-label={
            data.interludeVideoUrl
              ? 'VHS memory interlude'
              : 'Nature and love prelude'
          }
        >
          <div className="fake11-interlude-viewport" aria-hidden="true">
            {interlude.map((beat, idx) => {
              const isLastBeat = idx === interlude.length - 1;
              const beatStart = idx * INTERLUDE_BEAT_MS;
              const beatEnd = beatStart + INTERLUDE_BEAT_MS;
              const fadeInMs = 1150;
              const fadeOutMs = 1150;
              const holdEnd = isLastBeat
                ? interludeDurationMs + INTERLUDE_END_FADE_MS
                : beatEnd + 300;

              let opacity = 0;
              if (
                interludeElapsed >= beatStart - 300 &&
                interludeElapsed <= holdEnd
              ) {
                const enter =
                  idx === 0
                    ? smoothstep(0, 1400, interludeElapsed)
                    : smoothstep(
                        beatStart - 200,
                        beatStart + fadeInMs,
                        interludeElapsed,
                      );
                const exit = isLastBeat
                  ? 1 -
                    smoothstep(
                      interludeDurationMs,
                      interludeDurationMs + INTERLUDE_END_FADE_MS,
                      interludeElapsed,
                    )
                  : 1 -
                    smoothstep(
                      beatEnd - fadeOutMs,
                      beatEnd + 150,
                      interludeElapsed,
                    );
                opacity = Math.max(0, Math.min(1, enter * exit));
              }

              if (opacity <= 0.002) return null;

              const driftT = Math.max(
                0,
                Math.min(
                  1,
                  (interludeElapsed - beatStart) / INTERLUDE_BEAT_MS,
                ),
              );
              const profile = DRIFT_PROFILES[idx % DRIFT_PROFILES.length];
              const scale =
                profile.scaleFrom +
                (profile.scaleTo - profile.scaleFrom) * driftT;
              const tx =
                profile.xFrom + (profile.xTo - profile.xFrom) * driftT;
              const ty =
                profile.yFrom + (profile.yTo - profile.yFrom) * driftT;

              return (
                <img
                  key={beat.imageUrl}
                  src={beat.imageUrl}
                  alt={beat.alt}
                  className="fake11-interlude-img"
                  decoding="async"
                  draggable={false}
                  style={{
                    opacity: fallbackVisible ? opacity : 0,
                    transform: data.interludeVideoUrl
                      ? undefined
                      : `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`,
                  }}
                />
              );
            })}

            {data.interludeVideoUrl ? (
              <>
                {interludeVideoSrc && !videoFailed && (
                  <video
                    ref={interludeVideoRef}
                    src={interludeVideoSrc}
                    className="fake11-interlude-video"
                    preload="auto"
                    muted
                    playsInline
                    disablePictureInPicture
                    tabIndex={-1}
                    aria-hidden="true"
                    onPlaying={() => setIsVideoPlaying(true)}
                    onError={() => {
                      setIsVideoPlaying(false);
                      setVideoFailed(true);
                    }}
                    style={{opacity: isVideoPlaying ? vhsImageOpacity : 0}}
                  />
                )}
                <div
                  className="fake11-vhs-cut"
                  style={{opacity: showVhsTrackingCut ? 0.44 : 0}}
                />
              </>
            ) : (
              <div className="fake11-interlude-vignette" />
            )}
          </div>

          {activeInterludeLine && (
            <div className="fake11-interlude-caption-wrap">
              <p
                className="fake11-interlude-caption"
                style={{opacity: activeLineOpacity}}
              >
                {activeInterludeLine}
              </p>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
