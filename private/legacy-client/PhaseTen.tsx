import {FormEvent, useEffect, useRef, useState} from 'react';
import {
  isPhase10Completed,
  markPhase10Completed,
  normalizeAnswer,
  PHASE_10_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {FinalSequence, MEMORY_WORDS, MemoryOrigin} from './FinalSequence';

type EndingMode = 'reading' | 'dissolving' | 'sequence' | 'final';

interface PhaseTenProps {
  onFinished?: () => void;
}

export function PhaseTen({onFinished}: PhaseTenProps) {
  const articleRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const [mode, setMode] = useState<EndingMode>(() =>
    isPhase10Completed() ? 'final' : 'reading',
  );
  const [origins, setOrigins] = useState<ReadonlyArray<MemoryOrigin> | null>(
    null,
  );
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleInputChange = (value: string) => {
    setAnswer(value);
    if (isInvalid) {
      setIsInvalid(false);
      setStatus('');
    }
  };

  const captureMemoryOrigins = (): ReadonlyArray<MemoryOrigin> => {
    const root = articleRef.current;
    if (!root) return [];

    return MEMORY_WORDS.map((word, index) => {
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode !== 'reading') return;

    const normalized = normalizeAnswer(answer);
    if (!normalized) return;

    setIsSubmitting(true);
    try {
      const token = await sha256Hex(normalized);
      if (token !== PHASE_10_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setIsInvalid(false);
      setStatus('');

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const captured = captureMemoryOrigins();
      setOrigins(captured);
      markPhase10Completed();
      onFinished?.();

      if (prefersReducedMotion) {
        setMode('final');
        return;
      }

      // Mount FinalSequence seamlessly over the dissolving letter
      setMode('dissolving');
      timerRef.current = window.setTimeout(() => {
        setMode('sequence');
      }, 1500);
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (mode === 'final') {
    return <FinalSequence origins={null} skipToFinal />;
  }

  const isDissolving = mode === 'dissolving';
  const showLetter = mode === 'reading' || mode === 'dissolving';
  const showSequence = mode === 'dissolving' || mode === 'sequence';

  return (
    <>
      {showLetter && (
        <main className={`final-stage${isDissolving ? ' is-dissolving' : ''}`}>
          <div className="final-content">
            <article ref={articleRef} className="final-letter">
              <p>geri,</p>

              <p>
                making this made me think about how much i&apos;ve actually
                gotten to know you. it&apos;s funny because neither of us was
                really trying to get to know the other that deeply in the
                beginning. we were just two idiots racing bikes.
              </p>

              <p>
                somewhere between missing an{' '}
                <span className="memory-anchor" data-memory-index="4">
                  apex
                </span>
                , <span className="letter-word"><span className="letter-mark letter-mark-isolated">f</span>inding</span> an
                <span className="letter-mark">o</span>ther{' '}
                <span className="memory-anchor" data-memory-index="0">
                  survival
                </span>{' '}
                game to play and talking until neither of us wanted to go to
                sleep, you became someone whose little habits i&apos;d{' '}
                <span className="letter-mark">r</span>emember without even
                trying. even something as simple as a{' '}
                <span className="memory-anchor" data-memory-index="1">
                  hazelnut latte
                </span>
                .
              </p>

              <p>
                i&apos;ve always enjoyed listening to{' '}
                <span className="letter-mark">y</span>ou. hearing about your
                childhood in{' '}
                <span className="memory-anchor" data-memory-index="2">
                  bulgaria
                </span>
                , your experiences with{' '}
                <span className="memory-anchor" data-memory-index="3">
                  medicine
                </span>{' '}
                and the people you&apos;ve cared for. sometimes you&apos;d go
                completely off topic while explaining something, and honestly,
                those were some of my favourite c
                <span className="letter-mark">o</span>nversations with you.
              </p>

              <p>
                and then there are the memories that wouldn&apos;t mean much to
                anyone else.{' '}
                <span className="memory-anchor" data-memory-index="5">
                  peach candy noct
                </span>{' '}
                and our conversations about getting married. watching{' '}
                <span className="memory-anchor" data-memory-index="7">
                  about time
                </span>{' '}
                together. the fact that{' '}
                <span className="memory-anchor" data-memory-index="6">
                  lovers
                </span>{' '}
                rock will probably always make me think of you now.
              </p>

              <p>
                i also remember you calling me your{' '}
                <span className="memory-anchor" data-memory-index="8">
                  safe place
                </span>
                . i don&apos;t think i ever properly told you how much that
                meant to me. getting to know someone as they are, without them
                feeling like they need to impress you, is something i gen
                <span className="letter-mark">u</span>inely value.
              </p>

              <p>
                i know things are complicated right now, but that doesn&apos;t
                make any of those memories less meaningful to me. i&apos;m really
                glad it was you i met that day.
              </p>

              <p>
                that&apos;s why i made this. i wanted to give you something that
                couldn&apos;t have been made for anybody else.
              </p>

              <p>something that was yours.</p>

              <p className="letter-signature">— matt</p>
            </article>

            <div className="final-form-wrap">
              <form
                id="answer-form"
                className="answer-form"
                autoComplete="off"
                onSubmit={handleSubmit}
              >
                <div className="answer-line">
                  <label className="visually-hidden" htmlFor="answer">
                    Answer
                  </label>
                  <input
                    ref={inputRef}
                    id="answer"
                    type="text"
                    name="answer"
                    value={answer}
                    onChange={(event) => handleInputChange(event.target.value)}
                    placeholder="answer"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={80}
                    disabled={isDissolving}
                    aria-invalid={isInvalid ? 'true' : undefined}
                  />
                  <button
                    className="answer-submit"
                    type="submit"
                    disabled={isSubmitting || isDissolving}
                  >
                    enter
                  </button>
                </div>
                <p
                  className="answer-status"
                  id="answer-status"
                  role="status"
                  aria-live="polite"
                >
                  {status}
                </p>
              </form>
            </div>
          </div>
        </main>
      )}

      {showSequence && <FinalSequence origins={origins} />}
    </>
  );
}
