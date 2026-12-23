import {useCallback, useEffect, useRef, useState} from 'react';
import type {
  AudioPlatePhasePayload,
  FakeTransitionPayload,
  ImageFormPhasePayload,
  LacunaFolioPayload,
  LacunaPhasePayload,
  MarginaliaPhasePayload,
  PhasePayload,
  ThresholdPhasePayload,
  VerifyApiResponse,
} from '../types';
import {AnswerForm} from './AnswerForm';
import {LetterView} from './LetterView';
import {PhaseTopline} from './PhaseTopline';

function ThresholdView({payload}: {payload: ThresholdPhasePayload}) {
  const [imageError, setImageError] = useState(false);

  return (
    <main className="stage" data-phase={payload.dataPhase}>
      <PhaseTopline level={payload.level} />

      <section className="center" aria-label={payload.ariaLabel}>
        {!imageError ? (
          <img
            className="threshold-plate"
            src={payload.image.url}
            width={payload.image.width}
            height={payload.image.height}
            alt={payload.image.alt}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="threshold-plate flex aspect-square items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
            plate unavailable
          </div>
        )}
        <p className="clue">{payload.clue}</p>
        <div className="trace" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>
    </main>
  );
}

function AudioPlateView({
  phase,
  payload,
  onAdvance,
}: {
  phase: string;
  payload: AudioPlatePhasePayload;
  onAdvance: (nextPath: string) => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const artRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [mediaStatus, setMediaStatus] = useState('');

  const isPulseMode = payload.threadMode === 'pulse';

  const stopLoop = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
  }, []);

  const syncPulse = useCallback(() => {
    const audio = audioRef.current;
    const art = artRef.current;
    if (!audio || !art || !payload.pulses) return;

    const active = !audio.paused && !audio.ended;
    const t = audio.currentTime;
    const on =
      active && payload.pulses.some(([start, end]) => t >= start && t < end);
    art.classList.toggle('pulse-on', on);

    if (active) {
      frameRef.current = requestAnimationFrame(syncPulse);
    } else {
      art.classList.remove('pulse-on');
      frameRef.current = 0;
    }
  }, [payload.pulses]);

  const updatePlaybackState = useCallback(() => {
    stopLoop();
    const audio = audioRef.current;
    const art = artRef.current;
    if (!audio) return;

    const active = !audio.paused && !audio.ended;
    setIsPlaying(active);

    if (isPulseMode && art) {
      art.classList.toggle('is-playing', active);
      if (active) {
        frameRef.current = requestAnimationFrame(syncPulse);
      } else {
        art.classList.remove('pulse-on');
      }
    }
  }, [isPulseMode, stopLoop, syncPulse]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.8;

    const handleError = () => {
      setMediaStatus('Transmission unavailable. Try again.');
      updatePlaybackState();
    };

    audio.addEventListener('play', updatePlaybackState);
    audio.addEventListener('pause', updatePlaybackState);
    audio.addEventListener('ended', updatePlaybackState);
    audio.addEventListener('error', handleError);

    return () => {
      stopLoop();
      audio.pause();
      audio.removeEventListener('play', updatePlaybackState);
      audio.removeEventListener('pause', updatePlaybackState);
      audio.removeEventListener('ended', updatePlaybackState);
      audio.removeEventListener('error', handleError);
    };
  }, [stopLoop, updatePlaybackState]);

  const handleToggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }

    if (audio.ended) {
      audio.currentTime = 0;
    }

    if (mediaStatus) {
      setMediaStatus('');
    }

    try {
      await audio.play();
    } catch {
      setMediaStatus('Transmission unavailable. Try again.');
    }
  };

  const handleSuccess = (result: VerifyApiResponse) => {
    audioRef.current?.pause();
    if (result.nextPath) {
      onAdvance(result.nextPath);
    }
  };

  return (
    <main className={payload.stageClass} data-phase={payload.dataPhase}>
      <PhaseTopline level={payload.level} />

      <section className={payload.centerClass} aria-label={payload.ariaLabel}>
        <div
          ref={artRef}
          className={`${payload.artClass}${!isPulseMode && isPlaying ? ' is-playing' : ''}`}
          id={payload.artId}
        >
          {!imageError ? (
            <img
              className={payload.plateClass}
              src={payload.image.url}
              width={payload.image.width}
              height={payload.image.height}
              alt={payload.image.alt}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              className={`${payload.plateClass} flex items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]`}
            >
              plate unavailable
            </div>
          )}

          <svg
            className={payload.threadClass}
            viewBox="0 0 1254 1254"
            aria-hidden="true"
          >
            {isPulseMode ? (
              <path
                d={payload.threadPath}
                fill="none"
                stroke="#c43742"
                strokeWidth={3}
                strokeLinecap="round"
              />
            ) : (
              <>
                <path
                  className="echo-thread-base"
                  d={payload.threadPath}
                  fill="none"
                  stroke="#c43742"
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <path
                  className="echo-thread-travel"
                  d={payload.threadPath}
                  fill="none"
                  stroke="#e45762"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>

          <button
            className={payload.hotspotClass}
            type="button"
            id={payload.hotspotId}
            onClick={handleToggle}
            aria-label={isPlaying ? payload.pauseAriaLabel : payload.playAriaLabel}
            aria-pressed={isPlaying}
            title={isPlaying ? 'Pause' : 'Listen'}
          />

          <audio
            ref={audioRef}
            id={payload.audioId}
            preload="auto"
            src={payload.audioUrl}
          />
        </div>

        <p className={payload.clueClass}>{payload.clue}</p>

        <AnswerForm
          phase={phase}
          onBeforeSuccess={() => audioRef.current?.pause()}
          onSuccess={handleSuccess}
        />

        {mediaStatus && (
          <p className="answer-status" role="status" aria-live="polite">
            {mediaStatus}
          </p>
        )}
      </section>
    </main>
  );
}

function ImageFormView({
  phase,
  payload,
  onAdvance,
}: {
  phase: string;
  payload: ImageFormPhasePayload;
  onAdvance: (nextPath: string, fakeTransition?: FakeTransitionPayload) => void;
}) {
  const [imageError, setImageError] = useState(false);

  const imageEl = !imageError ? (
    <img
      className={payload.imageClass}
      src={payload.image.url}
      width={payload.image.width}
      height={payload.image.height}
      alt={payload.image.alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setImageError(true)}
    />
  ) : (
    <div className={payload.fallbackClass}>plate unavailable</div>
  );

  return (
    <main
      className={payload.stageClass}
      data-phase={payload.dataPhase}
    >
      <PhaseTopline level={payload.level} />

      <section className={payload.centerClass} aria-label={payload.ariaLabel}>
        {payload.wrapInArt ? (
          <div className={payload.artClass || 'echo-art'}>{imageEl}</div>
        ) : (
          imageEl
        )}

        {payload.clue && <p className={payload.clueClass}>{payload.clue}</p>}

        <AnswerForm
          phase={phase}
          className={payload.formClass}
          onSuccess={(result) => {
            if (result.nextPath) {
              onAdvance(result.nextPath, result.fakeTransition);
            }
          }}
        />
      </section>
    </main>
  );
}

function MarginaliaView({
  phase,
  payload,
  onAdvance,
}: {
  phase: string;
  payload: MarginaliaPhasePayload;
  onAdvance: (nextPath: string) => void;
}) {
  return (
    <main className="stage marginalia-stage" data-phase={payload.dataPhase}>
      <PhaseTopline level={payload.level} />

      <section
        className="center marginalia-center"
        aria-label={payload.ariaLabel}
      >
        <article className="marginalia-text">
          {payload.refs.map((ref, idx) => (
            <div
              key={idx}
              className={`marginalia-ref${ref.spaced ? ' marginalia-ref-spaced' : ''}`}
            >
              <p className="marginalia-heading">{ref.heading}</p>
              <p className="marginalia-epigraph">{ref.epigraph}</p>
            </div>
          ))}

          <p className="marginalia-cipher">
            {payload.cipherLines.map((line, idx) => (
              <span key={idx} className="marginalia-line">
                {line}
              </span>
            ))}
          </p>

          <p className="marginalia-method">{payload.method}</p>
          <p className="marginalia-step">{payload.step}</p>
        </article>

        <AnswerForm
          phase={phase}
          className="answer-form marginalia-form"
          onSuccess={(result) => {
            if (result.nextPath) onAdvance(result.nextPath);
          }}
        />
      </section>
    </main>
  );
}

function LacunaView({
  phase,
  payload,
  onAdvance,
}: {
  phase: string;
  payload: LacunaPhasePayload;
  onAdvance: (nextPath: string) => void;
}) {
  return (
    <main className="stage lacuna-stage" data-phase={payload.dataPhase}>
      <PhaseTopline level={payload.level} />

      <section className="center lacuna-center" aria-label={payload.ariaLabel}>
        <div className="lacuna-text">
          <h1 className="lacuna-code">{payload.code}</h1>
          <p className="lacuna-gone">{payload.gone}</p>
          <p className="lacuna-clue">{payload.clue}</p>
        </div>

        <AnswerForm
          phase={phase}
          className="answer-form lacuna-form"
          onSuccess={(result) => {
            if (result.nextPath) onAdvance(result.nextPath);
          }}
        />
      </section>
    </main>
  );
}

function LacunaFolioView({payload}: {payload: LacunaFolioPayload}) {
  return (
    <main className="lacuna-folio-stage" data-folio={payload.folio}>
      <section className="lacuna-folio-center" aria-label={payload.label}>
        <p className="lacuna-folio-label">{payload.label}</p>

        {payload.variant === 'register' && payload.chars ? (
          <>
            <p className="lacuna-folio-register">{payload.register}</p>
            <div
              className="lacuna-register-row"
              aria-label={payload.chars.join(' ')}
            >
              {payload.chars.map((char, index) => (
                <span
                  key={`${payload.folio}-${index}`}
                  className="lacuna-register-cell"
                >
                  {char}
                </span>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="lacuna-folio-sequence">{payload.sequence}</p>
            <p className="lacuna-folio-note">{payload.note}</p>
          </>
        )}
      </section>
    </main>
  );
}

interface PhaseRendererProps {
  route: string;
  payload: PhasePayload;
  onAdvance: (nextPath: string, fakeTransition?: FakeTransitionPayload) => void;
  revealLetterFromBlur?: boolean;
  onRevealComplete?: () => void;
}

export function PhaseRenderer({
  route,
  payload,
  onAdvance,
  revealLetterFromBlur = false,
  onRevealComplete,
}: PhaseRendererProps) {
  switch (payload.kind) {
    case 'threshold':
      return <ThresholdView key={route} payload={payload} />;
    case 'audio-plate':
      return (
        <AudioPlateView
          key={route}
          phase={route}
          payload={payload}
          onAdvance={onAdvance}
        />
      );
    case 'image-form':
      return (
        <ImageFormView
          key={route}
          phase={route}
          payload={payload}
          onAdvance={onAdvance}
        />
      );
    case 'marginalia':
      return (
        <MarginaliaView
          key={route}
          phase={route}
          payload={payload}
          onAdvance={onAdvance}
        />
      );
    case 'lacuna':
      return (
        <LacunaView
          key={route}
          phase={route}
          payload={payload}
          onAdvance={onAdvance}
        />
      );
    case 'lacuna-folio':
      return <LacunaFolioView key={route} payload={payload} />;
    case 'letter':
      return (
        <LetterView
          key={route}
          phase={route}
          payload={payload}
          revealFromBlur={revealLetterFromBlur && payload.mode === 'reading'}
          onRevealComplete={onRevealComplete}
        />
      );
  }
}
