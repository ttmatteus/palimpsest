import {FormEvent, useRef, useState} from 'react';
import {
  markPhase08Completed,
  normalizeAnswer,
  PHASE_08_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseEightProps {
  onComplete: () => void;
}

export function PhaseEight({onComplete}: PhaseEightProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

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
      if (token !== PHASE_08_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      markPhase08Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="stage lacuna-stage" data-phase="lacuna">
      <PhaseTopline level="08" />

      <section className="center lacuna-center" aria-label="Eighth threshold">
        <div className="lacuna-text">
          <h1 className="lacuna-code">410</h1>
          <p className="lacuna-gone">gone.</p>
          <p className="lacuna-clue">
            even the crawlers were forbidden from remembering.
          </p>
        </div>

        <form
          id="answer-form"
          className="answer-form lacuna-form"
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
