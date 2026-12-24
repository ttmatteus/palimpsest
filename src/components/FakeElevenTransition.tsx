import {type FormEvent, useEffect, useMemo, useRef, useState} from 'react';
import type {FakeTransitionPayload} from '../types';
import {
  playPowerCutAudio,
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

// Arc: 4.0s calm -> 7.0s escalating glitch -> 3.0s pure black silence -> 30.0s nature/angel interlude -> 1.2s breath -> 4.0s centered envelope reveal
const CALM_END_MS = 4000;
const GLITCH_END_MS = 11000;
const BLACKOUT_END_MS = 14000;
const INTERLUDE_BEAT_MS = 5000;
const INTERLUDE_TAIL_BLACK_MS = 1200;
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

export function FakeElevenTransition({
  data,
  onComplete,
}: FakeElevenTransitionProps) {
  const interlude = data.interlude ?? [];
  const interludeDurationMs = interlude.length * INTERLUDE_BEAT_MS;
  const interludeEndMs = BLACKOUT_END_MS + interludeDurationMs;
  const totalDurationMs =
    interlude.length > 0
      ? interludeEndMs + INTERLUDE_TAIL_BLACK_MS
      : BLACKOUT_END_MS;

  const [elapsedMs, setElapsedMs] = useState(0);
  const [fakeAnswer, setFakeAnswer] = useState('');
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);
  const glitchAudioStartedRef = useRef(false);
  const cutAudioPlayedRef = useRef(false);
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

      // Gentle antique 35mm dust specks drifting over the silent nature/angel interlude
      if (inInterlude) {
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
      const inInterlude =
        interlude.length > 0 && ms >= BLACKOUT_END_MS && ms < interludeEndMs;
      const progress = inGlitch
        ? Math.max(0, Math.min(1, (ms - CALM_END_MS) / (GLITCH_END_MS - CALM_END_MS)))
        : 0;
      const burst = inGlitch ? getActiveBurst(ms) : null;
      const mutedBlink = inGlitch && isMicroBlackout(ms);

      drawCanvas(ms, burst, progress, inInterlude);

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
        ms < BLACKOUT_END_MS &&
        !cutAudioPlayedRef.current &&
        playPowerCutAudio()
      ) {
        cutAudioPlayedRef.current = true;
      }

      if (
        inInterlude &&
        !interludeAudioStartedRef.current &&
        startInterludeAudio(interludeDurationMs)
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
  }, [isTabHidden, totalDurationMs, interlude.length, interludeEndMs]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    unlockTransitionAudio();
    if (elapsedRef.current < CALM_END_MS) {
      elapsedRef.current = CALM_END_MS;
      setElapsedMs(CALM_END_MS);
    }
  };

  const isCalm = elapsedMs < CALM_END_MS;
  const inInterlude =
    interlude.length > 0 &&
    elapsedMs >= BLACKOUT_END_MS &&
    elapsedMs < interludeEndMs;
  const inTailBlack = elapsedMs >= interludeEndMs;
  const isGlitchBlackout =
    (elapsedMs >= GLITCH_END_MS && elapsedMs < BLACKOUT_END_MS) ||
    (elapsedMs < GLITCH_END_MS && isMicroBlackout(elapsedMs));
  const isBlackout = isGlitchBlackout || inTailBlack;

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

  // Interlude playback computations (smooth cross-dissolves + slow Ken Burns film drift)
  const interludeElapsed = Math.max(0, elapsedMs - BLACKOUT_END_MS);
  const currentBeatIdx = Math.min(
    Math.max(0, interlude.length - 1),
    Math.floor(interludeElapsed / INTERLUDE_BEAT_MS),
  );
  const currentBeatLocal = interludeElapsed - currentBeatIdx * INTERLUDE_BEAT_MS;
  const activeInterludeLine = inInterlude
    ? interlude[currentBeatIdx]?.line ?? null
    : null;
  const activeLineOpacity = inInterlude
    ? smoothstep(450, 1450, currentBeatLocal) *
      (1 - smoothstep(3850, 4750, currentBeatLocal))
    : 0;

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

      {inInterlude && (
        <section
          className="fake11-interlude"
          aria-label="Nature and love prelude"
        >
          <div className="fake11-interlude-viewport" aria-hidden="true">
            {interlude.map((beat, idx) => {
              const beatStart = idx * INTERLUDE_BEAT_MS;
              const beatEnd = beatStart + INTERLUDE_BEAT_MS;
              const fadeInMs = 1150;
              const fadeOutMs = 1150;

              let opacity = 0;
              if (
                interludeElapsed >= beatStart - 300 &&
                interludeElapsed <= beatEnd + 300
              ) {
                const enter =
                  idx === 0
                    ? smoothstep(0, 1400, interludeElapsed)
                    : smoothstep(beatStart - 200, beatStart + fadeInMs, interludeElapsed);
                const exit =
                  idx === interlude.length - 1
                    ? 1 - smoothstep(beatEnd - 1250, beatEnd, interludeElapsed)
                    : 1 - smoothstep(beatEnd - fadeOutMs, beatEnd + 150, interludeElapsed);
                opacity = Math.max(0, Math.min(1, enter * exit));
              }

              if (opacity <= 0.002) return null;

              const driftT = Math.max(
                0,
                Math.min(1, (interludeElapsed - beatStart) / INTERLUDE_BEAT_MS),
              );
              const profile = DRIFT_PROFILES[idx % DRIFT_PROFILES.length];
              const scale =
                profile.scaleFrom + (profile.scaleTo - profile.scaleFrom) * driftT;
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
                  style={{
                    opacity,
                    transform: `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`,
                  }}
                />
              );
            })}
            <div className="fake11-interlude-vignette" />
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
