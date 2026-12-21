import {FormEvent, useEffect, useRef, useState} from 'react';
import {
  ASSETS,
  markPhase05Completed,
  normalizeAnswer,
  PHASE_05_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseFiveProps {
  onComplete: () => void;
}

export function PhaseFive({onComplete}: PhaseFiveProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [imageError, setImageError] = useState(false);
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const comment = document.createComment(
      ' the shadows hold what the light conceals. ',
    );
    stage.appendChild(comment);
    return () => {
      comment.remove();
    };
  }, []);

  const handleInputChange = (value: string) => {
    setAnswer(value);
    if (isInvalid) {
      setIsInvalid(false);
      setStatus('');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizeAnswer(answer);
    if (!normalized) return;

    setIsSubmitting(true);
    try {
      const token = await sha256Hex(normalized);
      if (token !== PHASE_05_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      markPhase05Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main ref={stageRef} className="stage phase05-stage" data-phase="vestige">
      <PhaseTopline level="05" />

      <section
        className="center w-full gap-7 py-4"
        aria-label="Fifth threshold"
      >
        {!imageError ? (
          <img
            className="block h-auto w-[min(92vw,680px)] max-w-full select-none"
            src={ASSETS.plate05}
            width={2304}
            height={1728}
            alt="Grainy monochrome photograph of a winding rural road flanked by stone cottages and dark trees."
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex aspect-[4/3] w-[min(92vw,680px)] max-w-full items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
            plate unavailable
          </div>
        )}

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
              aria-invalid={isInvalid ? 'true' : undefined}
            />
            <button
              className="answer-submit"
              type="submit"
              disabled={isSubmitting}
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
      </section>
    </main>
  );
}

