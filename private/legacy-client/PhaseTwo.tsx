import {FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import {
  ASSETS,
  markPhase02Completed,
  normalizeAnswer,
  PHASE_02_EXPECTED_HASH,
  sha256Hex,
  SIGNAL_02_PULSES,
  SIGNAL_THREAD_PATH,
} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

interface PhaseTwoProps {
  onComplete: () => void;
}

export function PhaseTwo({onComplete}: PhaseTwoProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const artRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stopLoop = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
  }, []);

  const syncPulse = useCallback(() => {
    const audio = audioRef.current;
    const art = artRef.current;
    if (!audio || !art) return;

    const active = !audio.paused && !audio.ended;
    const t = audio.currentTime;
    const on =
      active && SIGNAL_02_PULSES.some(([start, end]) => t >= start && t < end);
    art.classList.toggle('pulse-on', on);

    if (active) {
      frameRef.current = requestAnimationFrame(syncPulse);
    } else {
      art.classList.remove('pulse-on');
      frameRef.current = 0;
    }
  }, []);

  const updatePlaybackState = useCallback(() => {
    stopLoop();
    const audio = audioRef.current;
    const art = artRef.current;
    if (!audio || !art) return;

    const active = !audio.paused && !audio.ended;
    setIsPlaying(active);
    art.classList.toggle('is-playing', active);

    if (active) {
      frameRef.current = requestAnimationFrame(syncPulse);
    } else {
      art.classList.remove('pulse-on');
    }
  }, [stopLoop, syncPulse]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.8;

    const handleError = () => {
      setStatus('Transmission unavailable. Try again.');
      updatePlaybackState();
    };

    audio.addEventListener('play', updatePlaybackState);
    audio.addEventListener('pause', updatePlaybackState);
    audio.addEventListener('ended', updatePlaybackState);
    audio.addEventListener('error', handleError);

    return () => {
      stopLoop();
      audio.pause();
      audio.removeEventListener('play', updatePlaybackState);
      audio.removeEventListener('pause', updatePlaybackState);
      audio.removeEventListener('ended', updatePlaybackState);
      audio.removeEventListener('error', handleError);
    };
  }, [stopLoop, updatePlaybackState]);

  const handleToggleListen = async () => {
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
      if (token !== PHASE_02_EXPECTED_HASH) {
        setIsInvalid(true);
        setStatus('not quite.');
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      setStatus('received.');
      setIsInvalid(false);
      audioRef.current?.pause();
      markPhase02Completed();
      onComplete();
    } catch {
      setStatus('Unable to verify. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="stage signal-stage" data-phase="signal">
      <PhaseTopline level="02" />

      <section className="center signal-center" aria-label="Second threshold">
        <div ref={artRef} className="signal-art" id="signal-art">
          {!imageError ? (
            <img
              className="signal-plate"
              src={ASSETS.plate02}
              width={1254}
              height={1254}
              alt="An unidentified historical portrait, its eyes censored, linked by a crimson thread to an ear."
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="signal-plate flex items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
              plate unavailable
            </div>
          )}

          <svg
            className="signal-thread"
            viewBox="0 0 1254 1254"
            aria-hidden="true"
          >
            <path
              d={SIGNAL_THREAD_PATH}
              fill="none"
              stroke="#c43742"
              strokeWidth={3}
              strokeLinecap="round"
            />
          </svg>

          <button
            className="listen-hotspot"
            type="button"
            id="listen"
            onClick={handleToggleListen}
            aria-label={isPlaying ? 'Pause transmission' : 'Play transmission'}
            aria-pressed={isPlaying}
            title={isPlaying ? 'Pause' : 'Listen'}
          />

          <audio
            ref={audioRef}
            id="transmission"
            preload="auto"
            src={ASSETS.signal02}
          />
        </div>

        <p className="clue signal-clue">even silence has a rhythm.</p>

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
