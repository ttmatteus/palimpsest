import {useEffect, useMemo, useRef, useState} from 'react';
import type {FinalSequencePayload} from '../types';

import {WordExtraction, AnswerMeanings, MemoryIntro, BlackReveal, DistanceVideo, FinalSoundtrack} from './FinalSequenceEffects';
import type {MemoryOrigin} from './FinalSequenceEffects';
import {MemoryConstellation, MemoryArchive} from './MemoryEvolution';
import {EXTRACTION_END_MS, MEANINGS_START_MS, MEANINGS_END_MS, MEANINGS_EXTENSION_MS, originalStoryTime} from '../utils/memoryTimeline';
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
  const inspector = typeof window !== 'undefined' && window.location.hostname === '127.0.0.1' && new URLSearchParams(window.location.search).has('inspect');
  const [inspectPaused,setInspectPaused]=useState(false);
  const [inspectRevision,setInspectRevision]=useState(0);
  const [archiveOpen,setArchiveOpen]=useState(false);
  const [rabbitClick,setRabbitClick]=useState(0);
  const whisperRef=useRef<HTMLDivElement>(null);
  const rabbitTimer=useRef<number|null>(null);
  const [rabbitJump,setRabbitJump]=useState(false);
  useEffect(()=>()=>{if(rabbitTimer.current!==null)window.clearTimeout(rabbitTimer.current);},[]);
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
    if (startAtFinal || isTabHidden || inspectPaused) return;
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
  }, [startAtFinal, isTabHidden, sequenceEndMs, inspectPaused, inspectRevision]);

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

  const storyElapsed = originalStoryTime(elapsedMs);
  const act1Active = !startAtFinal && storyElapsed < 22000;
  const act2Active = !startAtFinal && storyElapsed >= 65900 && storyElapsed < 75400;
  const act2Line1 = storyElapsed >= 66300 && storyElapsed < 73600;
  const act2Line2 = storyElapsed >= 70300 && storyElapsed < 73600;
  const act3Active = !startAtFinal && storyElapsed >= 74900 && storyElapsed < 91300;
  const act3Visible = storyElapsed >= 75300 && storyElapsed < 90300;
  const act4Active = !startAtFinal && storyElapsed >= 90800 && storyElapsed < 106300;
  const act4FadeOut = storyElapsed >= 104600;
  const act4Caption1 = storyElapsed >= 99400 && !act4FadeOut;
  const act4Caption2 = storyElapsed >= 101300 && !act4FadeOut;
  const act4Caption3 = storyElapsed >= 102600 && !act4FadeOut;
  const act5Active = startAtFinal || storyElapsed >= 105700;
  const act5Elapsed = startAtFinal ? 20000 : Math.max(0, storyElapsed - 105900);
  const act5ThankYou = !startAtFinal && storyElapsed >= 108900 && storyElapsed < 113600;
  const act5Final = startAtFinal || storyElapsed >= 115400;
  const act5Ended = startAtFinal || elapsedMs >= sequenceEndMs;

  return (
    <main
      className={`cine-root${isTabHidden || inspectPaused ? ' is-paused' : ''}${
        prefersReducedMotion ? ' is-reduced' : ''
      }`}
      data-sequence="final"
    >
      <FinalSoundtrack audio={soundtrack} elapsed={elapsedMs} hidden={isTabHidden || inspectPaused} skip={startAtFinal} end={sequenceEndMs} />
      <div className="cine-grain" aria-hidden="true" />

      {!startAtFinal && <MemoryConstellation data={data} elapsed={storyElapsed} />}
      {act1Active && <WordExtraction origins={origins} words={data.memoryWords} elapsed={storyElapsed} />}
      {!startAtFinal && elapsedMs >= EXTRACTION_END_MS && elapsedMs < MEANINGS_START_MS && <MemoryIntro line={data.memoryIntroLine} elapsed={elapsedMs} />}
      {!startAtFinal && elapsedMs < MEANINGS_END_MS && <AnswerMeanings data={data} elapsed={elapsedMs} paused={isTabHidden || inspectPaused} />}
      {!startAtFinal && storyElapsed >= 58000 && storyElapsed < 65900 && <BlackReveal line={data.revealLine} elapsed={storyElapsed} />}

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

      {!startAtFinal && storyElapsed >= 65500 && storyElapsed < 91300 && (
        <section className="cine-layer cine-center-col" style={{visibility:act3Active?'visible':'hidden',pointerEvents:'none'}}>
          <div className={`cine-distance-wrap preview-distance-wrap${act3Visible ? ' is-in' : ''}`}>
            <DistanceVideo data={data} elapsed={storyElapsed} hidden={isTabHidden || inspectPaused} />
          </div>
        </section>
      )}

      {act4Active && (
        <section
          className={`cine-layer cine-constellation-wrap memory-constellation-captions${
            act4FadeOut ? ' is-out' : ''
          }`}
          aria-live="polite"
        >
          {/* The same stars from the explanation sequence persist in MemoryConstellation. */}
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
        <section className="cine-layer cine-whisper-stage" inert={archiveOpen} onPointerMove={event=>{
          if(prefersReducedMotion||!whisperRef.current||event.pointerType==='touch')return;
          whisperRef.current.style.setProperty('--pointer-x',((event.clientX/window.innerWidth-.5)*14)+'px');
          whisperRef.current.style.setProperty('--pointer-y',((event.clientY/window.innerHeight-.5)*10)+'px');
        }} onPointerLeave={()=>{whisperRef.current?.style.setProperty('--pointer-x','0px');whisperRef.current?.style.setProperty('--pointer-y','0px');}}>

          <div ref={whisperRef} className="cine-whisper-wall memory-whisper-wall" aria-hidden="true">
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
                <button type="button" className={'memory-rabbit-button'+(rabbitJump?' is-jumping':'')} disabled={!act5Final}
                  aria-label="Give the rabbit a little love" onClick={()=>{
                    if(rabbitTimer.current!==null)window.clearTimeout(rabbitTimer.current);
                    setRabbitClick(v=>v+1);setRabbitJump(true);
                    rabbitTimer.current=window.setTimeout(()=>setRabbitJump(false),1000);
                  }}>
                  <img className="cine-rabbit-loop" src={data.rabbitLoopUrl} alt="A small rabbit hopping quietly in place." decoding="async" draggable={false}/>
                  {rabbitJump&&<span className="memory-rabbit-heart" key={rabbitClick} aria-hidden="true">{'\u2661'}</span>}
                </button>
              </div>
              {act5Ended && (
                <div className="memory-final-links">
                  <a className="cine-replay-letter cine-font-latin" href={data.letterReplayUrl}>read the letter again</a>
                  <button type="button" className="cine-replay-letter cine-font-latin memory-archive-link" onClick={()=>setArchiveOpen(true)}>our constellation</button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
      {archiveOpen&&<MemoryArchive data={data} onClose={()=>{setArchiveOpen(false);window.requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.memory-archive-link')?.focus());}}/>}
      {inspector&&!startAtFinal&&!archiveOpen&&<div className="memory-inspector">
        {[['extraction',3000],['intro',EXTRACTION_END_MS+2700],['meanings',MEANINGS_START_MS+1400],['reveal',59000+MEANINGS_EXTENSION_MS],['videos',76000+MEANINGS_EXTENSION_MS],['constellation',98200+MEANINGS_EXTENSION_MS],['ending',sequenceEndMs]].map(([label,time])=><button key={label} onClick={()=>{setElapsedMs(Number(time));setInspectPaused(true);setInspectRevision(v=>v+1);}}>{label}</button>)}
        <button onClick={()=>setInspectPaused(v=>!v)}>{inspectPaused?'play':'pause'}</button>
        <input aria-label="Preview timeline" type="range" min={0} max={sequenceEndMs} step={100} value={elapsedMs} onChange={e=>{setElapsedMs(Number(e.target.value));setInspectPaused(true);setInspectRevision(v=>v+1);}}/>
        <span>{(elapsedMs/1000).toFixed(1)}s</span>
      </div>}
    </main>
  );
}
