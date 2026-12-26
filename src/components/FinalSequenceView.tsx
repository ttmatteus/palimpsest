import {useEffect, useMemo, useState} from 'react';
import type {FinalSequencePayload} from '../types';

import {WordExtraction, AnswerMeanings, BlackReveal, DistanceVideo, FinalSoundtrack} from './FinalSequenceEffects';
import type {MemoryOrigin} from './FinalSequenceEffects';
export type {MemoryOrigin} from './FinalSequenceEffects';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

interface WhisperItem {
  text: string;
  isCyrillic: boolean;
  left: number;
  top: number;
  size: number;
  opacity: number;
  rotate: number;
  driftDur: number;
  driftDelay: number;
  pulseDur: number;
  pulseDelay: number;
  appearDelay: number;
  variant: 0 | 1 | 2;
  italic: boolean;
  worn: boolean;
}

interface FinalSequenceViewProps {
  data: FinalSequencePayload;
  origins: MemoryOrigin | null;
  soundtrack?: HTMLAudioElement | null;
  skipToFinal?: boolean;
}

export function FinalSequenceView({
  data,
  origins,
  skipToFinal = false,
  soundtrack = null,
}: FinalSequenceViewProps) {
  const sequenceEndMs = data.sequenceEndMs;

  const [prefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
  );

  const startAtFinal = skipToFinal || prefersReducedMotion;

  const [elapsedMs, setElapsedMs] = useState<number>(
    startAtFinal ? sequenceEndMs : 0,
  );
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (startAtFinal || isTabHidden) return;
    if (elapsedMs >= sequenceEndMs) return;

    let rafId = 0;
    let lastTime = performance.now();
    let acc = elapsedMs;

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 120);
      lastTime = now;
      acc = Math.min(acc + dt, sequenceEndMs);
      setElapsedMs(acc);
      if (acc < sequenceEndMs) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startAtFinal, isTabHidden, sequenceEndMs]);

  const bgStars = useMemo<ReadonlyArray<BgStar>>(() => {
    const rand = mulberry32(14991606);
    const list: BgStar[] = [];
    for (let i = 0; i < 96; i++) {
      list.push({
        x: Math.round(rand() * 1000 * 10) / 10,
        y: Math.round(rand() * 560 * 10) / 10,
        r: 0.45 + rand() * 1.15,
        opacity: 0.08 + rand() * 0.28,
      });
    }
    return list;
  }, []);

  const whispers = useMemo<ReadonlyArray<WhisperItem>>(() => {
    const rand = mulberry32(20260709);
    const phrases = data.whisperPhrases;
    if (phrases.length === 0) return [];

    const pool: Array<{text: string; isCyrillic: boolean}> = [];
    for (let i = 0; i < 18; i++) {
      for (const phrase of phrases) {
        pool.push(phrase);
      }
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const items: WhisperItem[] = [];
    for (let i = 0; i < pool.length; i++) {
      const entry = pool[i];
      const edgeBias = i < 14;
      const left = edgeBias
        ? i % 2 === 0
          ? -8 + rand() * 18
          : 84 + rand() * 20
        : -5 + rand() * 106;
      let top = edgeBias ? -2 + rand() * 104 : -4 + rand() * 104;

      const distX = Math.abs(left - 50);
      const distY = Math.abs(top - 50);
      let opacity = 0.055 + rand() * 0.165;
      if (distX < 22 && distY < 13) {
        opacity *= 0.4;
        if (rand() > 0.45) top += top > 50 ? 16 : -16;
      }

      const sizeRoll = rand();
      const size =
        sizeRoll < 0.52
          ? 12 + rand() * 8
          : sizeRoll < 0.84
            ? 20 + rand() * 11
            : 32 + rand() * 12;

      items.push({
        text: entry.text,
        isCyrillic: entry.isCyrillic,
        left: Math.round(left * 10) / 10,
        top: Math.round(top * 10) / 10,
        size: Math.round(size * 10) / 10,
        opacity: Math.round(opacity * 1000) / 1000,
        rotate: Math.round((-16 + rand() * 32) * 10) / 10,
        driftDur: Math.round((28 + rand() * 30) * 10) / 10,
        driftDelay: Math.round(-rand() * 28 * 10) / 10,
        pulseDur: Math.round((7 + rand() * 10) * 10) / 10,
        pulseDelay: Math.round(-rand() * 12 * 10) / 10,
        appearDelay: Math.round(rand() * 5600),
        variant: (i % 3) as 0 | 1 | 2,
        italic: rand() > 0.35,
        worn: rand() > 0.62,
      });
    }
    return items;
  }, [data.whisperPhrases]);

  const act1Active = !startAtFinal && elapsedMs < 22000;
  const act2Active = !startAtFinal && elapsedMs >= 65900 && elapsedMs < 75400;
  const act2Line1 = elapsedMs >= 66300 && elapsedMs < 73600;
  const act2Line2 = elapsedMs >= 70300 && elapsedMs < 73600;
  const act3Active = !startAtFinal && elapsedMs >= 74900 && elapsedMs < 91300;
  const act3Visible = elapsedMs >= 75300 && elapsedMs < 90300;
  const act4Active = !startAtFinal && elapsedMs >= 90800 && elapsedMs < 106300;
  const act4FadeOut = elapsedMs >= 104600;
  const act4Caption1 = elapsedMs >= 99400 && !act4FadeOut;
  const act4Caption2 = elapsedMs >= 101300 && !act4FadeOut;
  const act4Caption3 = elapsedMs >= 102600 && !act4FadeOut;
  const act5Active = startAtFinal || elapsedMs >= 105700;
  const act5Elapsed = startAtFinal ? 20000 : Math.max(0, elapsedMs - 105900);
  const act5ThankYou = !startAtFinal && elapsedMs >= 108900 && elapsedMs < 113600;
  const act5Final = startAtFinal || elapsedMs >= 115400;
  const act5Ended = startAtFinal || elapsedMs >= sequenceEndMs;

  return (
    <main
      className={`cine-root${isTabHidden ? ' is-paused' : ''}${
        prefersReducedMotion ? ' is-reduced' : ''
      }`}
      data-sequence="final"
    >
      <FinalSoundtrack audio={soundtrack} elapsed={elapsedMs} hidden={isTabHidden} skip={startAtFinal} end={sequenceEndMs} />
      <div className="cine-grain" aria-hidden="true" />

      {act1Active && <WordExtraction origins={origins} words={data.memoryWords} elapsed={elapsedMs} />}
      {!startAtFinal && elapsedMs >= 22000 && elapsedMs < 58000 && <AnswerMeanings data={data} elapsed={elapsedMs} />}
      {!startAtFinal && elapsedMs >= 58000 && elapsedMs < 65900 && <BlackReveal line={data.revealLine} elapsed={elapsedMs} />}

      {act2Active && (
        <section className="cine-layer cine-center-col" aria-live="polite">
          <p
            className={`cine-line cine-font-cyrillic cine-line-soft${
              act2Line1 ? ' is-in' : ''
            }`}
          >
            {data.act2Line1}
          </p>
          <p
            className={`cine-line cine-font-cyrillic cine-line-bright cine-mt-md${
              act2Line2 ? ' is-in' : ''
            }`}
          >
            {data.act2Line2}
          </p>
        </section>
      )}

      {act3Active && (
        <section className="cine-layer cine-center-col">
          <div className={`cine-distance-wrap preview-distance-wrap${act3Visible ? ' is-in' : ''}`}>
            <DistanceVideo data={data} elapsed={elapsedMs} hidden={isTabHidden} />
          </div>
        </section>
      )}

      {act4Active && (
        <section
          className={`cine-layer cine-constellation-wrap${
            act4FadeOut ? ' is-out' : ''
          }`}
          aria-live="polite"
        >
          <svg
            className="cine-constellation-svg"
            viewBox="0 0 1000 560"
            role="img"
            aria-label={data.constellationAriaLabel}
          >
            <circle
              cx="504"
              cy="265"
              r="235"
              fill="none"
              stroke="rgba(197,193,186,0.05)"
              strokeWidth="0.7"
              strokeDasharray="2 7"
            />
            <line
              x1="40"
              y1="265"
              x2="968"
              y2="265"
              stroke="rgba(197,193,186,0.035)"
              strokeWidth="0.6"
            />

            {bgStars.map((star, idx) => (
              <circle
                key={`bg-${idx}`}
                cx={star.x}
                cy={star.y}
                r={star.r}
                fill="#c5c1ba"
                opacity={star.opacity}
              />
            ))}

            {data.constellationNodes.slice(0, -1).map((node, idx) => {
              const next = data.constellationNodes[idx + 1];
              const revealAt = 91500 + (idx + 1) * 650;
              const isDrawn = elapsedMs >= revealAt;
              return (
                <line
                  key={`edge-${idx}`}
                  x1={node.x}
                  y1={node.y}
                  x2={next.x}
                  y2={next.y}
                  pathLength={1}
                  className={`cine-star-edge${isDrawn ? ' is-drawn' : ''}`}
                />
              );
            })}

            {data.constellationNodes.map((node, idx) => {
              const revealAt = 91200 + idx * 650;
              const isLit = elapsedMs >= revealAt;
              const isWordActive =
                !node.isAnchor &&
                elapsedMs >= revealAt &&
                elapsedMs < revealAt + 1450;

              return (
                <g
                  key={node.id}
                  className={`cine-star-node${isLit ? ' is-in' : ''}`}
                >
                  {node.isAnchor && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={11}
                      fill="rgba(226,221,212,0.09)"
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.isAnchor ? 3.8 : 2.3}
                    fill={node.isAnchor ? '#f0ece4' : '#c8c3ba'}
                  />
                  {node.isAnchor ? (
                    <text
                      x={node.x}
                      y={node.y + node.labelDy}
                      textAnchor="middle"
                      className="cine-star-anchor-label"
                    >
                      {node.label}
                    </text>
                  ) : (
                    <text
                      x={node.x}
                      y={node.y + node.labelDy}
                      textAnchor="middle"
                      className={`cine-star-word${
                        isWordActive ? ' is-in' : ''
                      }`}
                    >
                      {node.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="cine-constellation-captions">
            <p
              className={`cine-line cine-font-cyrillic cine-line-soft${
                act4Caption1 ? ' is-in' : ''
              }`}
            >
              {data.act4Caption1}
            </p>
            <p
              className={`cine-line cine-font-cyrillic cine-line-soft cine-mt-sm${
                act4Caption2 ? ' is-in' : ''
              }`}
            >
              {data.act4Caption2}
            </p>
            <p
              className={`cine-line cine-font-cyrillic cine-line-bright cine-mt-xs${
                act4Caption3 ? ' is-in' : ''
              }`}
            >
              {data.act4Caption3}
            </p>
          </div>
        </section>
      )}

      {act5Active && (
        <section className="cine-layer cine-whisper-stage">
          <div className="cine-whisper-wall" aria-hidden="true">
            {whispers.map((item, idx) => {
              const visible = startAtFinal || act5Elapsed >= item.appearDelay;
              return (
                <span
                  key={`w-${idx}`}
                  className={`cine-whisper-slot${visible ? ' is-in' : ''}`}
                  style={{
                    left: `${item.left}%`,
                    top: `${item.top}%`,
                    ['--base-opacity' as string]: item.opacity,
                    transitionDelay: startAtFinal
                      ? '0ms'
                      : `${Math.min(600, (idx % 6) * 80)}ms`,
                  }}
                >
                  <span
                    className={`cine-whisper-item drift-${item.variant} ${
                      item.isCyrillic ? 'cine-font-cyrillic' : 'cine-font-latin'
                    }${item.worn ? ' is-worn' : ''}`}
                    style={{
                      fontSize: `${item.size}px`,
                      fontStyle: item.italic ? 'italic' : 'normal',
                      ['--base-rot' as string]: `${item.rotate}deg`,
                      animationDuration: `${item.driftDur}s, ${item.pulseDur}s`,
                      animationDelay: `${item.driftDelay}s, ${item.pulseDelay}s`,
                    }}
                  >
                    {item.text}
                  </span>
                </span>
              );
            })}
          </div>

          <div className="cine-final-center">
            {!startAtFinal && (
              <p
                className={`cine-line cine-font-cyrillic cine-line-soft cine-thankyou${
                  act5ThankYou ? ' is-in' : ''
                }`}
              >
                {data.act5ThankYou}
              </p>
            )}

            <div
              className={`cine-declaration-wrap${act5Final ? ' is-in' : ''}`}
            >
              <p className="cine-declaration cine-font-cyrillic">
                {data.declaration}
              </p>
              <p className="cine-declaration-sig cine-font-latin">
                {data.signature}
              </p>
              <div className="cine-rabbit-loop-wrap">
                <img
                  className="cine-rabbit-loop"
                  src={data.rabbitLoopUrl}
                  alt="A small rabbit hopping quietly in place."
                  decoding="async"
                  draggable={false}
                />
              </div>
              {act5Ended && (
                <a
                  className="cine-replay-letter cine-font-latin"
                  href={data.letterReplayUrl}
                >
                  read the letter again
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
