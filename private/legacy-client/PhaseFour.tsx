import {FormEvent, useEffect, useRef, useState} from 'react';
import {
  ASSETS,
  markPhase04Completed,
  normalizeAnswer,
  PHASE_04_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseFourProps {
  onComplete: () => void;
}

export function PhaseFour({onComplete}: PhaseFourProps) {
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
    const comment = document.createComment(' ars medendi ');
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
      if (token !== PHASE_04_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      markPhase04Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main ref={stageRef} className="stage echo-stage" data-phase="substrate">
      <PhaseTopline level="04" />

      <section className="center echo-center" aria-label="Fourth threshold">
        <div className="echo-art">
          {!imageError ? (
            <img
              className="echo-plate"
              src={ASSETS.plate04}
              width={1254}
              height={1254}
              alt="A monochrome halftone arm peeling back the edge of a torn photograph beneath the word SUBSTRATE."
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="echo-plate flex items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
              plate unavailable
            </div>
          )}
        </div>

        <form
          id="answer-form"
          className="answer-form mt-2"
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
