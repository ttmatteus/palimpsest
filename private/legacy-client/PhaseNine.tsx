import {FormEvent, useRef, useState} from 'react';
import {
  ASSETS,
  markPhase09Completed,
  normalizeAnswer,
  PHASE_09_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseNineProps {
  onComplete: () => void;
}

export function PhaseNine({onComplete}: PhaseNineProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [imageError, setImageError] = useState(false);
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      if (token !== PHASE_09_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      markPhase09Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="stage impression-stage" data-phase="impression">
      <PhaseTopline level="09" />

      <section
        className="center impression-center"
        aria-label="Ninth threshold"
      >
        {!imageError ? (
          <img
            className="impression-plate"
            src={ASSETS.plate09}
            width={1920}
            height={1160}
            alt="Two weathered monochrome archival plates side by side, each etched with a three-by-three grid of perforated impressions and a single triangular corner mark."
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="impression-plate flex aspect-[1920/1160] items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
            plate unavailable
          </div>
        )}

        <p className="impression-clue">neither holds the whole message.</p>

        <form
          id="answer-form"
          className="answer-form impression-form"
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
