import {useEffect, useMemo, useState} from 'react';
import distanceWindowsImg from '../assets/images/distance_windows_1797891524176.jpg';

export interface MemoryOrigin {
  text: string;
  x: number;
  y: number;
  fontSize: number;
}

export const MEMORY_WORDS: ReadonlyArray<string> = [
  'survival',
  'hazelnut latte',
  'bulgaria',
  'medicine',
  'apex',
  'peach candy noct',
  'lovers',
  'about time',
  'safe place',
];

const SEQUENCE_END_MS = 52000;

interface ConstellationNode {
  id: string;
  x: number;
  y: number;
  isAnchor?: boolean;
  label?: string;
  wordIndex?: number;
  labelDy?: number;
}

const CONSTELLATION_NODES: ReadonlyArray<ConstellationNode> = [
  {id: 'M', x: 88, y: 342, isAnchor: true, label: 'M.', labelDy: 24},
  {id: '01', x: 176, y: 264, label: 'survival', wordIndex: 0, labelDy: -16},
  {id: '02', x: 256, y: 312, label: 'hazelnut latte', wordIndex: 1, labelDy: 22},
  {id: '03', x: 342, y: 204, label: 'bulgaria', wordIndex: 2, labelDy: -16},
  {id: '04', x: 432, y: 262, label: 'medicine', wordIndex: 3, labelDy: 22},
  {id: '05', x: 516, y: 164, label: 'apex', wordIndex: 4, labelDy: -16},
  {
    id: '06',
    x: 602,
    y: 268,
    label: 'peach candy noct',
    wordIndex: 5,
    labelDy: 22,
  },
  {id: '07', x: 682, y: 212, label: 'lovers', wordIndex: 6, labelDy: -16},
  {id: '08', x: 762, y: 316, label: 'about time', wordIndex: 7, labelDy: 22},
  {id: '09', x: 842, y: 240, label: 'safe place', wordIndex: 8, labelDy: -16},
  {id: 'G', x: 920, y: 192, isAnchor: true, label: 'G.', labelDy: -18},
];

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

interface FinalSequenceProps {
  origins: ReadonlyArray<MemoryOrigin> | null;
  skipToFinal?: boolean;
}

export function FinalSequence({
  origins,
  skipToFinal = false,
}: FinalSequenceProps) {
  const [prefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
  );

  const startAtFinal = skipToFinal || prefersReducedMotion;

  const [elapsedMs, setElapsedMs] = useState<number>(
    startAtFinal ? SEQUENCE_END_MS : 0,
  );
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [viewport, setViewport] = useState<{w: number; h: number}>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    const onResize = () =>
      setViewport({w: window.innerWidth, h: window.innerHeight});
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (startAtFinal || isTabHidden) return;
    if (elapsedMs >= SEQUENCE_END_MS) return;

    let rafId = 0;
    let lastTime = performance.now();
    let acc = elapsedMs;

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 120);
      lastTime = now;
      acc = Math.min(acc + dt, SEQUENCE_END_MS);
      setElapsedMs(acc);
      if (acc < SEQUENCE_END_MS) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startAtFinal, isTabHidden]);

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
    const phrases: ReadonlyArray<{text: string; isCyrillic: boolean}> = [
      {text: 'eu te amo', isCyrillic: false},
      {text: 'i love you', isCyrillic: false},
      {text: 'обичам те', isCyrillic: true},
    ];
    // Balanced pool (18 of each = 54 total), Fisher-Yates shuffled deterministically
    const pool: Array<{text: string; isCyrillic: boolean}> = [];
    for (let i = 0; i < 18; i++) {
      pool.push(phrases[0], phrases[1], phrases[2]);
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
      let left = edgeBias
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
  }, []);

  // Act visibility & timing windows (ms)
  const act1Active = !startAtFinal && elapsedMs < 8400;
  const act1Gathered = elapsedMs >= 1650;
  const act1FadeOut = elapsedMs >= 6400;

  const act2Active = !startAtFinal && elapsedMs >= 7900 && elapsedMs < 17400;
  const act2Line1 = elapsedMs >= 8300 && elapsedMs < 15600;
  const act2Line2 = elapsedMs >= 12300 && elapsedMs < 15600;

  const act3Active = !startAtFinal && elapsedMs >= 16900 && elapsedMs < 24400;
  const act3Visible = elapsedMs >= 17300 && elapsedMs < 22500;

  const act4Active = !startAtFinal && elapsedMs >= 23900 && elapsedMs < 39400;
  const act4FadeOut = elapsedMs >= 37700;
  const act4Caption1 = elapsedMs >= 32500 && !act4FadeOut;
  const act4Caption2 = elapsedMs >= 34400 && !act4FadeOut;
  const act4Caption3 = elapsedMs >= 35700 && !act4FadeOut;

  const act5Active = startAtFinal || elapsedMs >= 38800;
  const act5Elapsed = startAtFinal ? 20000 : Math.max(0, elapsedMs - 39000);
  const act5ThankYou = !startAtFinal && elapsedMs >= 42000 && elapsedMs < 46700;
  const act5Final = startAtFinal || elapsedMs >= 48500;

  // Target column positions for Act 01 gathering
  const stepY = Math.min(44, Math.max(30, (viewport.h * 0.58) / 8));
  const columnStartY = viewport.h / 2 - stepY * 4;
  const targetFontSize = viewport.w < 480 ? 17 : 20;

  return (
    <main
      className={`cine-root${isTabHidden ? ' is-paused' : ''}${
        prefersReducedMotion ? ' is-reduced' : ''
      }`}
      data-sequence="final"
    >
      <div className="cine-grain" aria-hidden="true" />

      {/* Sequence 01 — The Remains (0–8s) */}
      {act1Active && (
        <section
          className={`cine-layer cine-remains${act1FadeOut ? ' is-out' : ''}`}
          aria-hidden="true"
        >
          {MEMORY_WORDS.map((word, index) => {
            const orig = origins?.[index];
            const startX = orig ? orig.x : viewport.w / 2;
            const startY = orig ? orig.y : columnStartY + index * stepY;
            const startSize = orig ? orig.fontSize : 18;
            const targetX = viewport.w / 2;
            const targetY = columnStartY + index * stepY;
            const x = act1Gathered ? targetX : startX;
            const y = act1Gathered ? targetY : startY;
            const fontSize = act1Gathered ? targetFontSize : startSize;

            return (
              <span
                key={word}
                className={`remains-word${act1Gathered ? ' is-gathered' : ''}`}
                style={{
                  transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`,
                  fontSize: `${fontSize}px`,
                  transitionDelay: act1Gathered ? `${index * 90}ms` : '0ms',
                }}
              >
                {word}
              </span>
            );
          })}
        </section>
      )}

      {/* Sequence 02 — The Things I Remember (8–17s) */}
      {act2Active && (
        <section className="cine-layer cine-center-col" aria-live="polite">
          <p className={`cine-line cine-font-cyrillic cine-line-soft${act2Line1 ? ' is-in' : ''}`}>
            сигурно дори не си предполагала, че тези малки неща си струва да бъдат запомнени.
          </p>
          <p
            className={`cine-line cine-font-cyrillic cine-line-bright cine-mt-md${
              act2Line2 ? ' is-in' : ''
            }`}
          >
            аз ги запомних.
          </p>
        </section>
      )}

      {/* Sequence 03 — The Distance (17–24s) */}
      {act3Active && (
        <section className="cine-layer cine-center-col" aria-hidden="true">
          <div className={`cine-distance-wrap${act3Visible ? ' is-in' : ''}`}>
            <img
              className="cine-distance-img"
              src={
                prefersReducedMotion
                  ? distanceWindowsImg
                  : '/assets/final-distance.gif'
              }
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
            />
          </div>
        </section>
      )}

      {/* Sequence 04 — A Constellation of Our Own (24–39s) */}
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
            aria-label="A constellation linking eleven stars from M. to G."
          >
            {/* Subtle antique star-chart meridian guides */}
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

            {/* Faint irregular background stars */}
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

            {/* Progressive thin lines connecting consecutive stars */}
            {CONSTELLATION_NODES.slice(0, -1).map((node, idx) => {
              const next = CONSTELLATION_NODES[idx + 1];
              const revealAt = 24600 + (idx + 1) * 650;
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

            {/* 11 main constellation stars */}
            {CONSTELLATION_NODES.map((node, idx) => {
              const revealAt = 24300 + idx * 650;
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
                      y={node.y + (node.labelDy ?? 22)}
                      textAnchor="middle"
                      className="cine-star-anchor-label"
                    >
                      {node.label}
                    </text>
                  ) : (
                    <text
                      x={node.x}
                      y={node.y + (node.labelDy ?? -16)}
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
              съзвездие само за нас.
            </p>
            <p
              className={`cine-line cine-font-cyrillic cine-line-soft cine-mt-sm${
                act4Caption2 ? ' is-in' : ''
              }`}
            >
              от всичко, което можеше да се случи,
            </p>
            <p
              className={`cine-line cine-font-cyrillic cine-line-bright cine-mt-xs${
                act4Caption3 ? ' is-in' : ''
              }`}
            >
              радвам се, че срещнах точно теб.
            </p>
          </div>
        </section>
      )}

      {/* Sequence 05 — Multilingual final composition (39–52s -> permanent final state) */}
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
                благодаря ти, че ми позволи да те опозная.
              </p>
            )}

            <div
              className={`cine-declaration-wrap${act5Final ? ' is-in' : ''}`}
            >
              <p className="cine-declaration cine-font-cyrillic">
                обичам те, гери.
              </p>
              <p className="cine-declaration-sig cine-font-latin">— matt</p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
