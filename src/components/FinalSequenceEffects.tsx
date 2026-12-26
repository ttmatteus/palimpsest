import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import type {FinalSequencePayload} from '../types';

export interface MemoryOrigin {
  html: string;
}

const ease = (value: number) => {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
};

// The letter is captured from the server-provided, already rendered article.
interface ExtractionLayout {
  refs: Array<{x: number; y: number}>;
  baseLeft: number;
  baseTop: number;
  h: number;
  total: number;
  screenW: number;
  screenH: number;
  mobile: boolean;
}

export function WordExtraction({origins, words, elapsed}: {
  origins: MemoryOrigin | null;
  words: ReadonlyArray<string>;
  elapsed: number;
}) {
  const pane = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLElement>(null);
  const [layout, setLayout] = useState<ExtractionLayout | null>(null);
  const order = words.map((_, i) => i);
  const slot = Math.max(0, Math.min(words.length - 1, Math.floor((elapsed - 1700) / 1600)));
  const progress = elapsed - 1700 - slot * 1600;
  const active = elapsed >= 1700 && elapsed < 17700 ? order[slot] : -1;

  useLayoutEffect(() => {
    let alive = true;
    const measure = () => {
      if (!alive || !pane.current || !paper.current) return;
      const a = paper.current.getBoundingClientRect();
      const p = pane.current;
      const refs = words.map((_, i) => {
        const el = paper.current!.querySelector('[data-memory-index="' + i + '"]');
        if (!el) return {x: p.clientWidth * .5, y: 0};
        const box = el.getClientRects()[0] || el.getBoundingClientRect();
        return {x: box.left - a.left + box.width / 2, y: box.top - a.top + box.height / 2};
      });
      setLayout({refs, baseLeft: p.offsetLeft, baseTop: p.offsetTop, h: p.clientHeight,
        total: paper.current.scrollHeight, screenW: window.innerWidth, screenH: window.innerHeight,
        mobile: window.innerWidth < 700});
    };
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => {alive = false; window.removeEventListener('resize', measure);};
  }, [origins, words]);

  useLayoutEffect(() => {
    if (!paper.current) return;
    for (const el of paper.current.querySelectorAll<HTMLElement>('[data-memory-index]')) {
      const index = Number(el.dataset.memoryIndex);
      const done = elapsed >= 17700 || index < slot || (index === slot && progress >= 940);
      el.classList.toggle('is-extracted', done);
      el.classList.toggle('is-picked', index === active && progress >= 660 && progress < 940);
    }
  }, [active, slot, progress >= 660, progress >= 940, elapsed >= 17700]);

  const slide = layout ? (layout.mobile ? .11 : -.055) * layout.screenW * (1 - ease(elapsed / 1700)) : 0;
  const maxScroll = layout ? Math.max(0, layout.total - layout.h) : 0;
  const target = (i: number) => layout ? Math.max(0, Math.min(maxScroll, layout.refs[i].y - layout.h * .48)) : 0;
  const scroll = layout ? (elapsed < 1700
    ? maxScroll + (target(0) - maxScroll) * ease(elapsed / 1700)
    : elapsed >= 17700 ? target(words.length - 1)
    : slot === 0 ? target(0) : target(slot - 1) + (target(slot) - target(slot - 1)) * ease(progress / 660)) : 0;
  const letterOpacity = 1 - ease((elapsed - 17700) / 1500);
  const wordsOpacity = 1 - ease((elapsed - 21300) / 700);

  return <section className="cine-layer extraction-stage" aria-hidden="true">
    <div ref={pane} className="extract-pane" style={{transform: `translateX(${slide}px)`, opacity: letterOpacity}}>
      <article ref={paper} className="extract-paper final-letter" style={{transform: `translateY(${-scroll}px)`}}
        dangerouslySetInnerHTML={{__html: origins?.html || ''}} />
    </div>
    {layout && order.map((idx, i) => {
      const local = elapsed - 1700 - i * 1600;
      if (local < 940) return null;
      const src = layout.refs[i], f = ease((local - 940) / 660);
      const x0 = layout.baseLeft + slide + src.x, y0 = layout.baseTop + src.y - scroll;
      const gather = ease((elapsed - 17800) / 1700);
      const tx = layout.screenW * ((layout.mobile ? .805 : .867) * (1 - gather) + .5 * gather);
      const ty = layout.screenH * .5 + (i - (words.length - 1) / 2) * Math.min(layout.mobile ? 31 : 39, layout.screenH * .071);
      const px = f >= 1 ? tx : x0 + (tx - x0) * f, py = f >= 1 ? ty : y0 + (ty - y0) * f;
      return <span key={idx} className={`extract-token${f >= 1 ? ' is-arrived' : ''}`}
        style={{transform: `translate3d(${px}px,${py}px,0) translate(-50%,-50%)`,
          opacity: wordsOpacity * Math.min(1, (local - 940) / 110), fontSize: layout.mobile ? '13px' : '19px'}}>
        {words[idx]}
      </span>;
    })}
  </section>;
}

export function AnswerMeanings({data, elapsed}: {data: FinalSequencePayload; elapsed: number}) {
  const local = elapsed - 22000, i = Math.max(0, Math.min(data.memoryWords.length - 1, Math.floor(local / 3600)));
  const ms = local - i * 3600, opacity = Math.min(ease(ms / 330), ease((3600 - ms) / 430));
  return <section className="cine-layer answer-meaning-stage" aria-live="polite">
    <div className="answer-meaning-card" style={{opacity, transform: `translateY(${5 * (1 - opacity)}px)`}}>
      <p className="answer-meaning-word">{data.memoryWords[i]}</p>
      <p className="answer-meaning-why">{data.answerMeanings[i]}</p>
    </div>
  </section>;
}

export function BlackReveal({line, elapsed}: {line: string; elapsed: number}) {
  const opacity = Math.min(ease((elapsed - 59000) / 1000), ease((65500 - elapsed) / 1100));
  return <section className="cine-layer cine-center-col black-reveal-stage">
    <p className="black-reveal-line" style={{opacity}}>{line}</p>
  </section>;
}

export function DistanceVideo({data, elapsed, hidden}: {data: FinalSequencePayload; elapsed: number; hidden: boolean}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const target = Math.max(0, Math.min(14.96, (elapsed - 75300) / 1000));
    const shouldPlay = elapsed >= 75300 && elapsed < 90300 && !hidden;
    if (v.readyState >= 1 && Math.abs(v.currentTime - target) > .25) {
      try {v.currentTime = target;} catch {}
    }
    if (shouldPlay) {
      if (v.paused) void v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }, [elapsed, hidden]);
  const time = Math.max(0, elapsed - 75300), i = Math.min(2, Math.floor(time / 5000)), local = time - i * 5000;
  const opacity = Math.max(0, Math.min(1, local / 480, (5000 - local) / 400));
  return <figure className="preview-video-figure">
    {failed ? <img src={data.distanceGifUrl} className="cine-distance-img preview-distance-video" alt="" /> :
      <video ref={ref} src={data.distanceVideoUrl} className="cine-distance-img preview-distance-video"
        muted playsInline preload="auto" aria-hidden="true" onError={() => setFailed(true)} />}
    <figcaption className="preview-video-caption" style={{opacity}}>{data.videoCaptions[i]}</figcaption>
  </figure>;
}

// Started from the successful answer event so the browser can authorize playback.
// The file itself is silent during the complete written reveal.
export function createFinalSoundtrack(url: string): HTMLAudioElement {
  const audio = new Audio(url);
  audio.preload = 'auto';
  audio.volume = 1;
  void audio.play().catch(() => {});
  return audio;
}

export function FinalSoundtrack({audio, elapsed, hidden, skip, end}: {
  audio: HTMLAudioElement | null; elapsed: number; hidden: boolean; skip: boolean; end: number;
}) {
  const pending = useRef(false);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!audio) return;
    if (skip || hidden || elapsed >= end) {
      if (!audio.paused) audio.pause();
      return;
    }
    const target = Math.max(0, Math.min((end - 50) / 1000, elapsed / 1000));
    if (audio.readyState >= 1 && Math.abs(audio.currentTime - target) > .24) {
      try {audio.currentTime = target;} catch {}
    }
    if (audio.paused && !pending.current && !blocked) {
      pending.current = true;
      void audio.play().catch(() => setBlocked(true)).finally(() => {pending.current = false;});
    }
  }, [audio, elapsed, hidden, skip, end, blocked]);
  useEffect(() => () => {audio?.pause();}, [audio]);
  if (!blocked || hidden || skip || elapsed < 61400 || elapsed >= end || !audio) return null;
  return <button type="button" className="final-sound-retry" onClick={() => {
    try {audio.currentTime = elapsed / 1000;} catch {}
    void audio.play().then(() => setBlocked(false)).catch(() => {});
  }}>enable sound</button>;
}
