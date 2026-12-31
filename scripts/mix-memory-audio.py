"""Mix the supplied private music, ambience and memory videos onto the shared story clock."""
from pathlib import Path
import json
import numpy as np
import subprocess as sp

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'private' / 'assets'
SOURCES = ROOT / 'private' / 'audio-sources'
SR = 48000

def frames(seconds): return round(seconds * SR)

def read(p, limited=False):
    args = ['ffmpeg', '-v', 'error', '-i', str(p), '-vn', '-ac', '2', '-ar', str(SR)]
    if limited:
        args += ['-af', 'alimiter=limit=0.40:attack=3:release=50:level=false:latency=true']
    return np.frombuffer(sp.check_output(args + ['-f', 'f32le', '-']), np.float32).reshape(-1, 2).copy()

def loop_to(a, seconds, crossfade):
    need = frames(seconds)
    n = min(frames(crossfade), len(a)//4)
    fade = np.linspace(0, 1, n, dtype=np.float32)[:, None]
    acc = a.copy()
    while len(acc) < need:
        acc = np.concatenate([acc[:-n], acc[-n:] * (1-fade) + a[:n] * fade, a[n:]], axis=0)
    return acc[:need].copy()

def fade_edges(a, fi, fo):
    a = a.copy()
    ni, no = frames(fi), frames(fo)
    if ni: a[:ni] *= np.linspace(0, 1, ni, dtype=np.float32)[:,None]
    if no: a[-no:] *= np.linspace(1, 0, no, dtype=np.float32)[:,None]
    return a

def put(dst, a, t):
    pos = frames(t)
    n = min(len(a), len(dst)-pos)
    dst[pos:pos+n] += a[:n]

def gain(db): return np.float32(10 ** (db/20))

# Read the real shared timeline, not a separately maintained schedule.
cmd = ['node', str(ROOT/'node_modules'/'tsx'/'dist'/'cli.mjs'), '-e',
       "import { MEANING_SLOTS, MEANINGS_START_MS, MEANINGS_END_MS, MEANINGS_EXTENSION_MS, MEMORY_VIDEOS } from './src/utils/memoryTimeline.ts'; console.log(JSON.stringify({slots:MEANING_SLOTS,start:MEANINGS_START_MS,end:MEANINGS_END_MS,extension:MEANINGS_EXTENSION_MS,videos:[...MEMORY_VIDEOS]}));"]
timing = json.loads(sp.check_output(cmd, cwd=ROOT, text=True))
start = timing['start']/1000
end = timing['end']/1000
extension = timing['extension']/1000
length = end-start
duration = 118.9+extension

music = loop_to(read(SOURCES/'memory-music.mp3'), length, 2.5) * gain(-7)
ambience = loop_to(read(SOURCES/'memory-ambience.mp3'), length, 3.5) * gain(5)
envelope = np.ones(frames(length), dtype=np.float32)
# Preserve the existing bed elsewhere. These three scenes have deliberately mixed, diegetic audio.
standalone = {6, 7, 8}
for slot in timing['slots']:
    idx = slot['index']
    if idx not in timing['videos']: continue
    t0 = slot['start']/1000-start
    t1 = t0+slot['duration']/1000
    level = 0 if idx in standalone else gain(-3.5)
    ramp = .8 if idx in standalone else .4
    lo = max(0, frames(t0-ramp)); a = frames(t0); b = frames(t1); hi = min(len(envelope),frames(t1+ramp))
    if a>lo: envelope[lo:a] = np.minimum(envelope[lo:a], np.linspace(1,level,a-lo,dtype=np.float32))
    envelope[a:b] = np.minimum(envelope[a:b], level)
    if hi>b: envelope[b:hi] = np.minimum(envelope[b:hi], np.linspace(level,1,hi-b,dtype=np.float32))
bed = fade_edges((music+ambience)*envelope[:,None], 1.1, 1.3)
mix = np.zeros((frames(duration),2), dtype=np.float32)
put(mix, read(ASSETS/'final-sequence-audio.mp3'), extension)
put(mix, bed, start)

for slot in timing['slots']:
    idx = slot['index']
    if idx not in timing['videos']: continue
    audio = read(ASSETS/f'memory-motion-{idx+1:02}.mp4', idx in [1,5])[:frames(slot['duration']/1000)]
    if idx == 3: audio *= gain(4)
    # Editorial audio bridges: let the country-road audio naturally settle,
    # and introduce quiet coffee-room sound just before the video is revealed.
    if idx == 1:
        prelude = fade_edges(audio[frames(1.0):frames(1.55)] * gain(3), .25, .10)
        put(mix, prelude, slot['start']/1000-.55)
    fade_out = .65 if idx == 2 else .24
    put(mix, fade_edges(audio, .15, fade_out), slot['start']/1000)
    print(f"video {idx+1:02} starts {slot['start']/1000:.1f}s", flush=True)

out = ASSETS/'final-memory-audio.tmp.mp3'
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','192k',str(out)],input=mix.tobytes(),check=True)
out.replace(ASSETS/'final-memory-audio.mp3')
print('duration',len(mix)/SR,'peak',float(np.max(np.abs(mix))),flush=True)
