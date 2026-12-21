import {FormEvent, useEffect, useRef, useState} from 'react';
import {
  ASSETS,
  markPhase07Completed,
  normalizeAnswer,
  PHASE_07_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseSevenProps {
  onComplete: () => void;
}

export function PhaseSeven({onComplete}: PhaseSevenProps) {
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
    const comment = document.createComment(' VICKS ');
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
      if (token !== PHASE_07_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      markPhase07Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main ref={stageRef} className="stage echo-stage" data-phase="reprise">
      <PhaseTopline level="07" />

      <section className="center echo-center" aria-label="Seventh threshold">
        <div className="echo-art">
          {!imageError ? (
            <img
              className="echo-plate"
              src={ASSETS.plate07}
              width={1254}
              height={1254}
              alt="Monochrome collage of a torn vintage microphone and a vinyl record fragment with faded archival labels."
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

        <p className="clue echo-clue italic">only the first remains.</p>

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
