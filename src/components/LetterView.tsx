import {useEffect, useRef, useState} from 'react';
import type {
  FinalSequencePayload,
  LetterPhasePayload,
  VerifyApiResponse,
} from '../types';
import {
  playEnvelopeOpenAudio,
  preloadEnvelopeAudio,
} from '../utils/envelopeAudio';
import {AnswerForm} from './AnswerForm';
import {FinalSequenceView, MemoryOrigin} from './FinalSequenceView';

type EndingMode = 'reading' | 'dissolving' | 'sequence' | 'final';

interface LetterViewProps {
  phase: string;
  payload: LetterPhasePayload;
  revealFromBlur?: boolean;
  onRevealComplete?: () => void;
}

export function LetterView({
  phase,
  payload,
  revealFromBlur = false,
  onRevealComplete,
}: LetterViewProps) {
  const articleRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const envelopeTimerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<EndingMode>(
    payload.mode === 'final' ? 'final' : 'reading',
  );
  const [finalData, setFinalData] = useState<FinalSequencePayload | null>(
    payload.finalSequence ?? null,
  );
  const [origins, setOrigins] = useState<ReadonlyArray<MemoryOrigin> | null>(
    null,
  );
  const [envelopeOpen, setEnvelopeOpen] = useState(
    phase !== '11' ||
      payload.mode === 'final' ||
      Boolean(payload.openEnvelope),
  );
  const [envelopeOpening, setEnvelopeOpening] = useState(false);
  const [isEnvelopeRevealing, setIsEnvelopeRevealing] = useState(
    revealFromBlur && phase === '11' && payload.mode !== 'final',
  );
  const revealDoneRef = useRef(false);
  const onRevealCompleteRef = useRef(onRevealComplete);
  onRevealCompleteRef.current = onRevealComplete;

  useEffect(() => {
    setMode(payload.mode === 'final' ? 'final' : 'reading');
    setFinalData(payload.finalSequence ?? null);
    setOrigins(null);
    setEnvelopeOpen(
      phase !== '11' ||
        payload.mode === 'final' ||
        Boolean(payload.openEnvelope),
    );
    setEnvelopeOpening(false);
  }, [payload, phase]);

  useEffect(() => {
    if (!revealFromBlur || phase !== '11' || payload.mode === 'final') {
      setIsEnvelopeRevealing(false);
      return;
    }
    revealDoneRef.current = false;
    setIsEnvelopeRevealing(true);
    const fallbackId = window.setTimeout(() => {
      if (!revealDoneRef.current) {
        revealDoneRef.current = true;
        setIsEnvelopeRevealing(false);
        onRevealCompleteRef.current?.();
      }
    }, 4200);
    return () => window.clearTimeout(fallbackId);
  }, [revealFromBlur, phase, payload.mode]);

  useEffect(() => {
    if (
      phase === '11' &&
      payload.mode !== 'final' &&
      !payload.openEnvelope &&
      payload.envelopeAudio
    ) {
      void preloadEnvelopeAudio(payload.envelopeAudio);
    }
  }, [phase, payload.mode, payload.openEnvelope, payload.envelopeAudio]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (envelopeTimerRef.current !== null) {
        window.clearTimeout(envelopeTimerRef.current);
      }
    };
  }, []);

  const handleRevealEnd = (event: React.AnimationEvent<HTMLButtonElement>) => {
    if (event.animationName !== 'envelopeBlurReveal') return;
    if (!revealDoneRef.current) {
      revealDoneRef.current = true;
      setIsEnvelopeRevealing(false);
      onRevealCompleteRef.current?.();
    }
  };

  const handleEnvelopeOpen = () => {
    if (phase !== '11' || envelopeOpening || envelopeOpen) return;

    playEnvelopeOpenAudio();
    setEnvelopeOpening(true);
    const prefersReducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    envelopeTimerRef.current = window.setTimeout(() => {
      setEnvelopeOpen(true);
      setEnvelopeOpening(false);
    }, prefersReducedMotion ? 0 : 1300);
  };

  const captureMemoryOrigins = (): ReadonlyArray<MemoryOrigin> => {
    const root = articleRef.current;
    const words = payload.memoryWords ?? [];
    if (!root) return [];

    return words.map((word, index) => {
      const el = root.querySelector<HTMLElement>(
        `[data-memory-index="${index}"]`,
      );
      if (!el) {
        return {
          text: word,
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
          fontSize: 18,
        };
      }
      const rect = el.getBoundingClientRect();
      const computed = window.getComputedStyle(el);
      return {
        text: word,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        fontSize: parseFloat(computed.fontSize) || 18,
      };
    });
  };

  const handleSuccess = (result: VerifyApiResponse) => {
    if (!result.finalSequence) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const captured = captureMemoryOrigins();
    setOrigins(captured);
    setFinalData(result.finalSequence);

    if (prefersReducedMotion) {
      setMode('final');
      return;
    }

    setMode('dissolving');
    timerRef.current = window.setTimeout(() => {
      setMode('sequence');
    }, 1500);
  };

  if (mode === 'final' && finalData) {
    return <FinalSequenceView data={finalData} origins={null} skipToFinal />;
  }

  const isDissolving = mode === 'dissolving';
  const showLetter = mode === 'reading' || mode === 'dissolving';
  const showSequence = (mode === 'dissolving' || mode === 'sequence') && finalData;

  return (
    <>
      {showLetter && (
        <main
          className={`final-stage${isDissolving ? ' is-dissolving' : ''}${
            phase === '11' ? ' envelope-stage palimpsest-envelope-stage' : ''
          }${envelopeOpen ? ' is-envelope-open' : ''}`}
        >
          {phase === '11' && !envelopeOpen && (
            <button
              type="button"
              className={`palimpsest-envelope${envelopeOpening ? ' is-open' : ''}${
                isEnvelopeRevealing ? ' is-blur-reveal' : ''
              }`}
              aria-label={envelopeOpening ? 'Letter opening' : 'Open the letter'}
              aria-expanded={envelopeOpening}
              onClick={handleEnvelopeOpen}
              onAnimationEnd={handleRevealEnd}
            >
              <span className="env-base" aria-hidden="true" />
              <span className="env-paper" aria-hidden="true"><span>geri,</span></span>
              <span className="env-fold env-left" aria-hidden="true" />
              <span className="env-fold env-right" aria-hidden="true" />
              <span className="env-fold env-bottom" aria-hidden="true" />
              <span className="env-flap" aria-hidden="true" />
              <span className="env-grain" aria-hidden="true" />
              <span className="env-ink" aria-hidden="true">geri,</span>
              <span className="env-seal" aria-hidden="true"><span className="env-seal-mark">m.</span></span>
            </button>
          )}
          <div className="final-content">
            <article ref={articleRef} className="final-letter">
              {payload.greeting && <p>{payload.greeting}</p>}

              {payload.paragraphs?.map((segments, pIdx) => (
                <p key={pIdx}>
                  {segments.map((seg, sIdx) => {
                    const renderText = (value: string) =>
                      seg.italic ? <em>{value}</em> : value;

                    if (typeof seg.memoryIndex === 'number' && seg.memoryText) {
                      return (
                        <span
                          key={sIdx}
                          className="memory-anchor"
                          data-memory-index={seg.memoryIndex}
                        >
                          {renderText(seg.memoryText)}
                        </span>
                      );
                    }
                    if (seg.markIsolatedWord) {
                      return (
                        <span key={sIdx} className="letter-word">
                          <span className="letter-mark letter-mark-isolated">
                            {seg.markIsolatedWord.mark}
                          </span>
                          {seg.markIsolatedWord.rest}
                        </span>
                      );
                    }
                    if (seg.mark) {
                      return (
                        <span key={sIdx} className="letter-mark">
                          {seg.mark}
                        </span>
                      );
                    }
                    return (
                      <span key={sIdx}>{renderText(seg.text ?? '')}</span>
                    );
                  })}
                </p>
              ))}

              {payload.signature && (
                <p className="letter-signature">{payload.signature}</p>
              )}
            </article>

            <div className="final-form-wrap">
              <AnswerForm
                phase={phase}
                disabled={isDissolving}
                onSuccess={handleSuccess}
              />
            </div>
          </div>
        </main>
      )}

      {showSequence && (
        <FinalSequenceView data={finalData} origins={origins} />
      )}
    </>
  );
}
