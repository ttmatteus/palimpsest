import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import type {FinalSequencePayload} from '../types';
import {MemoryVisual} from './MemoryEvolution';
import {getMeaningSlot, getStoryCaption, MEANING_SLOTS, MEANINGS_START_MS, MEANINGS_END_MS, EXTRACTION_END_MS, storyPosition} from '../utils/memoryTimeline';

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
      el.classList.toggle('is-picked', index === active && progress >= 560 && progress < 940);
    }
  }, [active, slot, progress >= 560, progress >= 940, elapsed >= 17700]);

  const slide = layout ? (layout.mobile ? .11 : -.055) * layout.screenW * (1 - ease(elapsed / 1700)) : 0;
  const maxScroll = layout ? Math.max(0, layout.total - layout.h) : 0;
  const target = (i: number) => layout ? Math.max(0, Math.min(maxScroll, layout.refs[i].y - layout.h * .48)) : 0;
  const scroll = layout ? (elapsed < 1700
    ? maxScroll + (target(0) - maxScroll) * ease(elapsed / 1700)
    : elapsed >= 17700 ? target(words.length - 1)
    : slot === 0 ? target(0) : target(slot - 1) + (target(slot) - target(slot - 1)) * ease(progress / 660)) : 0;
  const letterOpacity = 1 - ease((elapsed - 17700) / 1500);
  const wordsOpacity = 1 - ease((elapsed - 21500) / 500);

  return <section className="cine-layer extraction-stage" aria-hidden="true">
    <div ref={pane} className="extract-pane" style={{transform: `translateX(${slide}px)`, opacity: letterOpacity}}>
      <article ref={paper} className="extract-paper final-letter" style={{transform: `translateY(${-scroll}px)`}}
        dangerouslySetInnerHTML={{__html: origins?.html || ''}} />
    </div>
    {layout && order.map((idx, i) => {
      const local = elapsed - 1700 - i * 1600;
      if (local < 940) return null;
      const src = layout.refs[i], raw=Math.max(0,Math.min(1,(local-940)/660));
      const f = 1 - Math.pow(1-raw,3);
      const x0 = layout.baseLeft + slide + src.x, y0 = layout.baseTop + src.y - scroll;
      const gather = ease((elapsed - 17800) / 1700);
      const handoff=ease((elapsed-20500)/1500);
      const railSpread=Math.min(layout.screenW*.72,450);
      const railX=layout.screenW/2+(storyPosition(idx)-(words.length-1)/2)*railSpread/Math.max(1,words.length-1);
      const centerX=layout.screenW*((layout.mobile?.805:.867)*(1-gather)+.5*gather);
      const centerY=layout.screenH*.5+(i-(words.length-1)/2)*Math.min(layout.mobile?31:39,layout.screenH*.071);
      const tx=centerX+(railX-centerX)*handoff;
      const ty=centerY+(layout.screenH*.79-centerY)*handoff;
      const px = f >= 1 ? tx : x0 + (tx - x0) * f, py = f >= 1 ? ty : y0 + (ty - y0) * f - Math.sin(raw*Math.PI)*8;
      return <span key={idx} className={`extract-token${f >= 1 ? ' is-arrived' : ''}`}
        style={{transform: `translate3d(${px}px,${py}px,0) translate(-50%,-50%)`,
          opacity: wordsOpacity * Math.min(1, (local - 940) / 80), fontSize: `${(layout.mobile?13:19)*(1-handoff)+5*handoff}px`,
          ['--memory-lift' as string]:Math.sin(raw*Math.PI)}}>
        {words[idx]}
      </span>;
    })}
  </section>;
}

export function AnswerMeanings({data, elapsed, paused}: {data: FinalSequencePayload; elapsed: number; paused: boolean}) {
  const visible = elapsed >= MEANINGS_START_MS && elapsed < MEANINGS_END_MS;
  const slot = getMeaningSlot(elapsed);
  const i = slot.index, ms = elapsed - slot.start;
  // A home-video montage: clean cuts, except for two intentional dissolves.
  const dissolveDuration = i === 0 ? 390 : i === 8 ? 540 : 0;
  const transition = visible && dissolveDuration > 0 && ms < dissolveDuration;
  const previous = transition ? MEANING_SLOTS[slot.position - 1]?.index : undefined;
  const currentOpacity = transition ? ease(ms / dissolveDuration) : 1;
  const opening = slot.position === 0 ? ease(ms / 390) : 1;
  const closing = slot.position === MEANING_SLOTS.length - 1 ? ease((slot.duration - ms) / 800) : 1;
  const opacity = visible ? Math.min(opening, closing) : 0;
  const caption = visible ? getStoryCaption(elapsed) : undefined;
  return <section className="cine-layer answer-meaning-stage memory-meaning-stage" aria-live={visible ? 'polite' : 'off'} aria-hidden={!visible}
    style={{visibility: visible ? 'visible' : 'hidden', pointerEvents: 'none'}}>
    <div className="memory-meaning-frame" style={{opacity}}>
      <div className="memory-media-stack" data-memory-index={i}>
        {data.memoryWords.map((_, index) => <MemoryVisual key={index} index={index}
          active={visible && index === i} shown={visible && (index === i || index === previous)}
          opacity={index === i ? currentOpacity : 1} layer={index === i ? 1 : 0}
          elapsed={visible && index === i ? ms : 0} paused={paused} />)}
      </div>
      <div className="memory-story-caption" data-caption-index={caption?.index}>
        {caption && <p key={caption.index}>{data.memoryStory[caption.index]}</p>}
      </div>
    </div>
  </section>;
}

export function MemoryIntro({line, elapsed}: {line: string; elapsed: number}) {
  const local = elapsed - EXTRACTION_END_MS;
  const untilMontage = MEANINGS_START_MS - elapsed;
  const opacity = Math.min(ease((local - 1200) / 550), ease((untilMontage - 350) / 650));
  return <section className="cine-layer cine-center-col black-reveal-stage memory-intro-stage" aria-live="polite">
    <p className="black-reveal-line" style={{opacity}}>{line}</p>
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
  const [retry, setRetry] = useState(0);
  const time = Math.max(0, elapsed - 75300), i = Math.min(2, Math.floor(time / 5000)), local = time - i * 5000;
  const showVideo = i === 0;
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const target = Math.max(0, Math.min(4.96, (elapsed - 75300) / 1000));
    const shouldPlay = elapsed >= 75300 && showVideo && !hidden;
    if (showVideo && v.readyState >= 1 && Math.abs(v.currentTime - target) > .25) {
      try {v.currentTime = target;} catch {}
    }
    if (shouldPlay) {
      if (v.paused) void v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }, [elapsed, hidden, showVideo, retry]);
  const opacity = Math.max(0, Math.min(1, local / 480, (5000 - local) / 400));
  const videoStyle = {display: showVideo ? undefined : 'none', opacity: Math.max(0, Math.min(1, (5000 - local) / 350))};
  return <figure className={`preview-video-figure${showVideo ? '' : ' is-text-only'}`}>
    {failed ? <img src={data.distanceStillUrl} className="cine-distance-img preview-distance-video" style={videoStyle} alt="" /> :
      <video ref={ref} src={data.distanceVideoUrl + (retry ? '?retry=1' : '')} poster={data.distanceStillUrl} className="cine-distance-img preview-distance-video"
        style={videoStyle} muted playsInline preload="auto" aria-hidden="true" onError={() => retry ? setFailed(true) : setRetry(1)} />}
    <figcaption className="preview-video-caption" style={{opacity}}>{data.videoCaptions[i]}</figcaption>
  </figure>;
}

// Started from the successful answer event so the browser can authorize playback.
// A single synchronized mix covers the memory montage and the original final cues.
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
  if (!blocked || hidden || skip || elapsed >= end || !audio) return null;
  return <button type="button" className="final-sound-retry" onClick={() => {
    try {audio.currentTime = elapsed / 1000;} catch {}
    void audio.play().then(() => setBlocked(false)).catch(() => {});
  }}>enable sound</button>;
}
