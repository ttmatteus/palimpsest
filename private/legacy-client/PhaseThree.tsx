import {FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import {
  ASSETS,
  markPhase03Completed,
  normalizeAnswer,
  PHASE_03_EXPECTED_HASHES,
  sha256Hex,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseThreeProps {
  onComplete: () => void;
}

const ECHO_THREAD_PATH =
  'M792 426 C815 442 848 470 864 510 C878 548 876 588 852 616 C824 646 756 658 680 662 C626 666 614 694 624 726 C638 758 696 778 738 806 C774 830 794 858 784 882';

export function PhaseThree({onComplete}: PhaseThreeProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const syncPlaybackState = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setIsPlaying(!audio.paused && !audio.ended);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.8;

    const handleError = () => {
      setStatus('Transmission unavailable. Try again.');
      syncPlaybackState();
    };

    audio.addEventListener('play', syncPlaybackState);
    audio.addEventListener('pause', syncPlaybackState);
    audio.addEventListener('ended', syncPlaybackState);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('play', syncPlaybackState);
      audio.removeEventListener('pause', syncPlaybackState);
      audio.removeEventListener('ended', syncPlaybackState);
      audio.removeEventListener('error', handleError);
    };
  }, [syncPlaybackState]);

  const handleToggleTape = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }

    if (audio.ended) {
      audio.currentTime = 0;
    }

    if (status === 'Transmission unavailable. Try again.') {
      setStatus('');
    }

    try {
      await audio.play();
    } catch {
      setStatus('Transmission unavailable. Try again.');
    }
  };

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
      if (!PHASE_03_EXPECTED_HASHES.includes(token)) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      audioRef.current?.pause();
      setStatus('received.');
      setIsInvalid(false);
      markPhase03Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="stage echo-stage" data-phase="echo">
      <PhaseTopline level="03" />

      <section className="center echo-center" aria-label="Third threshold">
        <div
          className={`echo-art${isPlaying ? ' is-playing' : ''}`}
          id="echo-art"
        >
          {!imageError ? (
            <img
              className="echo-plate"
              src={ASSETS.plate03}
              width={1254}
              height={1254}
              alt="A distressed monochrome cassette tape linked by a crimson magnetic ribbon to its inverted mirror reflection."
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="echo-plate flex items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
              plate unavailable
            </div>
          )}

          <svg
            className="echo-thread"
            viewBox="0 0 1254 1254"
            aria-hidden="true"
          >
            <path
              className="echo-thread-base"
              d={ECHO_THREAD_PATH}
              fill="none"
              stroke="#c43742"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <path
              className="echo-thread-travel"
              d={ECHO_THREAD_PATH}
              fill="none"
              stroke="#e45762"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          </svg>

          <button
            className="tape-hotspot"
            type="button"
            onClick={handleToggleTape}
            aria-label={isPlaying ? 'Pause recording' : 'Play recording'}
            aria-pressed={isPlaying}
            title={isPlaying ? 'Pause' : 'Listen'}
          />

          <audio
            ref={audioRef}
            id="fragment-03-audio"
            preload="auto"
            src={ASSETS.tape03}
          />
        </div>

        <p className="clue echo-clue">what looks back speaks true.</p>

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
