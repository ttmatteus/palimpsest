import {FormEvent, useRef, useState} from 'react';
import {
  markPhase06Completed,
  normalizeAnswer,
  PHASE_06_EXPECTED_HASH,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseSixProps {
  onComplete: () => void;
}

export function PhaseSix({onComplete}: PhaseSixProps) {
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
      if (token !== PHASE_06_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      markPhase06Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="stage marginalia-stage" data-phase="marginalia">
      <PhaseTopline level="06" />

      <section
        className="center marginalia-center"
        aria-label="Sixth threshold"
      >
        <article className="marginalia-text">
          <div className="marginalia-ref">
            <p className="marginalia-heading">VENETIA · MCDXCIX</p>
            <p className="marginalia-epigraph">
              the dream concealed a confession.
            </p>
          </div>

          <div className="marginalia-ref marginalia-ref-spaced">
            <p className="marginalia-heading">MDCVI · LIBER I</p>
            <p className="marginalia-epigraph">
              the angels were never angels.
            </p>
          </div>

          <p className="marginalia-cipher">
            <span className="marginalia-line">saelith apxez</span>
            <span className="marginalia-line">elunor baxcu</span>
            <span className="marginalia-line">corvanel ohqci</span>
            <span className="marginalia-line">orveth vaxnu</span>
            <span className="marginalia-line">nethar edryl</span>
            <span className="marginalia-line">
              draelith inxoe morveth ocxta
            </span>
          </p>

          <p className="marginalia-method">
            verba alterna · litterae alternae
          </p>
          <p className="marginalia-step">+ II</p>
        </article>

        <form
          id="answer-form"
          className="answer-form marginalia-form"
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
