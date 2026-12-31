import {useEffect, useId, useRef, useState} from 'react';
import {MEMORY_VIDEO_DURATION_MS, MEMORY_VIDEOS} from '../utils/memoryTimeline';
import type {FinalSequencePayload} from '../types';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { x = clamp(x); return x*x*(3-2*x); };
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const ART = Array.from({length: 10}, (_, i) => 'memory-' + String(i + 1).padStart(2, '0'));

export function MemoryVisual({index, active, shown = active, opacity = 1, layer = 0, elapsed, paused}: {index: number; active: boolean; shown?: boolean; opacity?: number; layer?: number; elapsed: number; paused: boolean}) {
  const video = useRef<HTMLVideoElement>(null);
  const pending = useRef(false);
  const [failed, setFailed] = useState(false);
  const photoUrl = '/api/asset/' + ART[index];
  const motionUrl = '/api/asset/memory-motion-' + String(index + 1).padStart(2, '0');
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (!active) {
      if (!v.paused) v.pause();
      return;
    }
    const clipEnd = Number.isFinite(v.duration) ? v.duration : (MEMORY_VIDEO_DURATION_MS[index] ?? 8000) / 1000;
    const target = Math.max(0, Math.min(clipEnd - .04, elapsed / 1000));
    if (v.readyState >= 1 && Math.abs(v.currentTime - target) > (paused ? .08 : .25)) {
      try {v.currentTime = target;} catch {}
    }
    if (paused) {
      if (!v.paused) v.pause();
    } else if (v.paused && !pending.current) {
      pending.current = true;
      // This video is silent by design. The complete soundtrack contains the synchronized clip audio.
      void v.play().catch(() => {}).finally(() => {pending.current = false;});
    }
  }, [active, elapsed, paused]);
  return <div className="memory-visual-layer" hidden={!shown} style={{opacity, zIndex: layer}}>
    {MEMORY_VIDEOS.has(index) && !failed
      ? <video ref={video} className="memory-photo" src={motionUrl} poster={photoUrl} playsInline muted preload="auto" aria-hidden="true" onError={() => setFailed(true)} />
      : <img className="memory-photo" alt="" aria-hidden="true" src={photoUrl} decoding="async" draggable={false} />}
  </div>;
}

type Point = {x:number;y:number};
function useViewport() {
  const [size,setSize]=useState(()=>({w:window.innerWidth,h:window.innerHeight}));
  useEffect(()=>{const resize=()=>setSize({w:window.innerWidth,h:window.innerHeight});window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
  return size;
}
function starField() {
  let seed=91; const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  return Array.from({length:72},()=>({x:rand(),y:rand(),r:.4+rand()*.8,o:.08+rand()*.17}));
}
const field=starField();
// The same twelve node identities follow a portrait-friendly arc, not a squeezed desktop chart.
const portrait:ReadonlyArray<readonly [number,number]> = [[.16,.12],[.47,.045],[.82,.13],[.78,.29],[.48,.34],[.17,.26],[.16,.47],[.50,.43],[.82,.52],[.76,.68],[.45,.61],[.16,.75]];

export function MemoryConstellation({data,elapsed}:{data:FinalSequencePayload;elapsed:number}) {
  const {w,h}=useViewport();
  const id=useId().replace(/:/g,'');
  const nodes=data.constellationNodes;
  const mobile=w<600;
  const scale=Math.min(w*.94/1000,h*.60/560,1.02);
  const destination=(i:number):Point=>mobile
    ? {x:portrait[i][0]*w,y:h*(.15+portrait[i][1]*.57)}
    : {x:w/2+(nodes[i].x-500)*scale,y:h*.42+(nodes[i].y-280)*scale};
  const intro=elapsed>=90800;
  const reveal=ease((elapsed-90800)/650);
  const gather=ease((elapsed-91400)/2250);
  const fade=1-ease((elapsed-104600)/1400);
  if (!intro || elapsed >= 106300) return null;
  // The constellation appears only here, rather than acting as a montage progress bar.
  const positions=nodes.map((node,i)=>{
    if(node.isAnchor) return destination(i);
    const j=node.wordIndex??i-1;
    const angle=j*2.39996;
    const radius=16+(j%3)*12;
    const from={x:w/2+Math.cos(angle)*radius,y:h*.42+Math.sin(angle)*radius};
    const to=destination(i);
    return {x:mix(from.x,to.x,gather),y:mix(from.y,to.y,gather)};
  });
  const pulseProgress=clamp((elapsed-98600)/2450);
  let pulse:Point|null=null;
  if (intro&&pulseProgress>0&&pulseProgress<1){
    const travel=pulseProgress*(positions.length-1),i=Math.min(positions.length-2,Math.floor(travel));
    pulse={x:mix(positions[i].x,positions[i+1].x,travel-i),y:mix(positions[i].y,positions[i+1].y,travel-i)};
  }
  return <svg className="memory-sky" width={w} height={h} viewBox={'0 0 '+w+' '+h} aria-hidden="true">
    <defs>
      <radialGradient id={id}><stop stopColor="#efe1c7" stopOpacity=".32"/><stop offset="1" stopColor="#e3cfa7" stopOpacity="0"/></radialGradient>
    </defs>
    {intro&&<g opacity={fade*gather}>
      {field.map((s,i)=><circle key={i} cx={w*(.04+s.x*.92)} cy={h*(.16+s.y*.53)} r={s.r} fill="#d2c7b5" opacity={s.o}/>)}
      {positions.slice(0,-1).map((p,i)=>{const q=positions[i+1],f=ease((elapsed-(93300+i*470))/650);return <line key={i} x1={p.x} y1={p.y} x2={mix(p.x,q.x,f)} y2={mix(p.y,q.y,f)} stroke="#c4b69d" strokeOpacity=".58" strokeWidth=".9"/>;})}
    </g>}
    {nodes.map((node,i)=>{
      const j=node.wordIndex??i-1;
      const p=positions[i];
      const opacity=reveal*fade*(node.isAnchor?ease((elapsed-93000)/700):1);
      const textOpacity=intro?fade*ease((elapsed-93500)/850):0;
      const arrival=intro?ease((elapsed-(93300+Math.max(0,i-1)*470))/650):0;
      const glow=node.isAnchor?20:11;
      return <g key={node.id} opacity={opacity}>
        <circle cx={p.x} cy={p.y} r={glow*(.8+arrival*.5)} fill={'url(#'+id+')'}/>
        <circle cx={p.x} cy={p.y} r={node.isAnchor?3.3:1.65+arrival*.65} fill="#eee1c9" />
        {intro&&node.isAnchor&&<text className="memory-anchor-label" x={p.x} y={p.y+node.labelDy*scale+Math.sign(node.labelDy)*4} textAnchor="middle" opacity={textOpacity}>{node.label}</text>}
        {intro&&!node.isAnchor&&<text className="memory-node-label" x={p.x} y={p.y+(mobile&&i===4?-13:mobile&&i===7?18:node.labelDy<0?-13:18)} textAnchor="middle"
          style={{fontSize:mobile?10.5:Math.min(12,10+scale*2)}} opacity={textOpacity*ease((elapsed-(93450+j*470))/350)}>{node.label}</text>}
      </g>;
    })}
    {pulse&&<g opacity={fade}><circle cx={pulse.x} cy={pulse.y} r="22" fill={'url(#'+id+')'}/><circle cx={pulse.x} cy={pulse.y} r="3" fill="#fff0d6"/></g>}
    {intro&&pulseProgress>=1&&<circle cx={positions[positions.length-1].x} cy={positions[positions.length-1].y} r={30*(1-ease((elapsed-101050)/1100))} fill={'url(#'+id+')'} opacity={fade}/>}
  </svg>;
}

export function MemoryArchive({data,onClose}:{data:FinalSequencePayload;onClose:()=>void}) {
  const [selected,setSelected]=useState(0);
  const {w}=useViewport(),mobile=w<600;
  const nodes=data.constellationNodes.map((n,i)=>mobile?{...n,x:portrait[i][0]*400,y:32+portrait[i][1]*430,labelDy:i===4?-14:i===7?20:i%2===0?20:-14}:n);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onClose]);
  return <div className="memory-archive" role="dialog" aria-modal="true" aria-label="Our constellation">
    <button className="memory-archive-close" onClick={onClose} autoFocus aria-label="Return to declaration">close</button>
    <svg className="memory-archive-chart" viewBox={mobile?"0 0 400 395":"0 0 1000 520"} role="group" aria-label="Select a memory">
      {field.map((s,i)=><circle key={i} cx={mobile?15+s.x*370:35+s.x*930} cy={mobile?12+s.y*370:20+s.y*470} r={s.r} opacity={s.o} fill="#d2c7b5"/>)}
      {nodes.slice(0,-1).map((n,i)=><line key={i} x1={n.x} y1={n.y} x2={nodes[i+1].x} y2={nodes[i+1].y} stroke="#7f7566" strokeWidth="1.2"/>)}
      {nodes.map((node,i)=>{const active=node.wordIndex===selected;const choose=()=>node.wordIndex!==undefined&&setSelected(node.wordIndex);
        return <g key={node.id} className={'archive-star'+(active?' is-selected':'')} role={node.isAnchor?undefined:'button'} tabIndex={node.isAnchor?undefined:0}
          aria-label={node.isAnchor?undefined:node.label} aria-pressed={node.isAnchor?undefined:active}
          onClick={choose} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}}}>
          <circle className="archive-hit" cx={node.x} cy={node.y} r={mobile?24:27} fill="transparent"/>
          <circle className="archive-halo" cx={node.x} cy={node.y} r={active?19:0} fill="#e8d2ad" opacity=".13"/>
          <circle cx={node.x} cy={node.y} r={node.isAnchor?4:active?5:3} fill="#e9ddc8"/>
          <text x={node.x} y={node.y+node.labelDy} textAnchor="middle" className={node.isAnchor?'archive-anchor':'archive-label'}>{node.label}</text>
        </g>;
      })}
    </svg>
    <div className="memory-archive-detail" aria-live="polite" key={selected}>
      <p className="answer-meaning-word">{data.memoryWords[selected]}</p>
      <p className="answer-meaning-why">{data.answerMeanings[selected]}</p>
    </div>
    <div className="memory-archive-nav"><button onClick={()=>setSelected((selected+data.memoryWords.length-1)%data.memoryWords.length)} aria-label="Previous memory">←</button><button onClick={()=>setSelected((selected+1)%data.memoryWords.length)} aria-label="Next memory">→</button></div>
  </div>;
}
