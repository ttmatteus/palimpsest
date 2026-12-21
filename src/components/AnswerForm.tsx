import {FormEvent, useRef, useState} from 'react';
import type {VerifyApiResponse} from '../types';

interface AnswerFormProps {
  phase: string;
  className?: string;
  disabled?: boolean;
  onSuccess: (result: VerifyApiResponse) => void;
  onBeforeSuccess?: () => void;
}

export function AnswerForm({
  phase,
  className = 'answer-form',
  disabled = false,
  onSuccess,
  onBeforeSuccess,
}: AnswerFormProps) {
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
    if (disabled || isSubmitting) return;
    if (!answer.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify({phase, answer}),
      });

      const data = (await response.json()) as VerifyApiResponse;

      if (!response.ok || !data.ok) {
        setIsInvalid(true);
        setStatus(data.message || 'not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setIsInvalid(false);
      setStatus(data.completed10 ? '' : data.message || 'received.');
      onBeforeSuccess?.();
      onSuccess(data);
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      id="answer-form"
      className={className}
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
          disabled={disabled}
          aria-invalid={isInvalid ? 'true' : undefined}
        />
        <button
          className="answer-submit"
          type="submit"
          disabled={isSubmitting || disabled}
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
  );
}
