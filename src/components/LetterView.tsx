import {useEffect, useRef, useState} from 'react';
import type {
  FinalSequencePayload,
  LetterPhasePayload,
  VerifyApiResponse,
} from '../types';
import {AnswerForm} from './AnswerForm';
import {FinalSequenceView, MemoryOrigin} from './FinalSequenceView';

type EndingMode = 'reading' | 'dissolving' | 'sequence' | 'final';

interface LetterViewProps {
  payload: LetterPhasePayload;
}

export function LetterView({payload}: LetterViewProps) {
  const articleRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<EndingMode>(
    payload.mode === 'final' ? 'final' : 'reading',
  );
  const [finalData, setFinalData] = useState<FinalSequencePayload | null>(
    payload.finalSequence ?? null,
  );
  const [origins, setOrigins] = useState<ReadonlyArray<MemoryOrigin> | null>(
    null,
  );

  useEffect(() => {
    setMode(payload.mode === 'final' ? 'final' : 'reading');
    setFinalData(payload.finalSequence ?? null);
    setOrigins(null);
  }, [payload]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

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
        <main className={`final-stage${isDissolving ? ' is-dissolving' : ''}`}>
          <div className="final-content">
            <article ref={articleRef} className="final-letter">
              {payload.greeting && <p>{payload.greeting}</p>}

              {payload.paragraphs?.map((segments, pIdx) => (
                <p key={pIdx}>
                  {segments.map((seg, sIdx) => {
                    if (typeof seg.memoryIndex === 'number' && seg.memoryText) {
                      return (
                        <span
                          key={sIdx}
                          className="memory-anchor"
                          data-memory-index={seg.memoryIndex}
                        >
                          {seg.memoryText}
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
                    return <span key={sIdx}>{seg.text}</span>;
                  })}
                </p>
              ))}

              {payload.signature && (
                <p className="letter-signature">{payload.signature}</p>
              )}
            </article>

            <div className="final-form-wrap">
              <AnswerForm
                phase="10"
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
