import type {LetterPhasePayload} from '../types';

type EnvelopeAudioKey = 'seal' | 'paper';

interface EnvelopeAudioStore {
  ctx: AudioContext | null;
  compressor: DynamicsCompressorNode | null;
  buffers: Partial<Record<EnvelopeAudioKey, AudioBuffer>>;
  loadingPromise: Promise<void> | null;
}

const store: EnvelopeAudioStore = {
  ctx: null,
  compressor: null,
  buffers: {},
  loadingPromise: null,
};

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!store.ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      store.ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return store.ctx;
}

function getLimiter(ctx: AudioContext): AudioNode {
  if (!store.compressor) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, ctx.currentTime);
    comp.knee.setValueAtTime(8, ctx.currentTime);
    comp.ratio.setValueAtTime(10, ctx.currentTime);
    comp.attack.setValueAtTime(0.002, ctx.currentTime);
    comp.release.setValueAtTime(0.12, ctx.currentTime);
    comp.connect(ctx.destination);
    store.compressor = comp;
  }
  return store.compressor;
}

export function preloadEnvelopeAudio(
  audio?: LetterPhasePayload['envelopeAudio'],
): Promise<void> {
  if (!audio) return Promise.resolve();
  const ctx = getAudioContext();
  if (!ctx) return Promise.resolve();

  if (store.loadingPromise) return store.loadingPromise;

  const entries: ReadonlyArray<[EnvelopeAudioKey, string]> = [
    ['seal', audio.sealUrl],
    ['paper', audio.paperUrl],
  ];

  store.loadingPromise = Promise.all(
    entries.map(async ([key, url]) => {
      if (store.buffers[key]) return;
      try {
        const res = await fetch(url, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok) return;
        const arrayBuf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        store.buffers[key] = decoded;
      } catch {
        // Silently degrade if audio cannot load
      }
    }),
  ).then(() => {});

  return store.loadingPromise;
}

// Synchronized foley matching the 1.3s envelope opening animation:
// 0.00s click -> dry wax seal crack (~0.14s peak)
// 0.26s slide -> soft thick cotton paper sliding out (aligns with 0.32s–1.27s CSS transition)
export function playEnvelopeOpenAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const limiter = getLimiter(ctx);

    const sealBuf = store.buffers.seal;
    if (sealBuf) {
      const sealSource = ctx.createBufferSource();
      const sealGain = ctx.createGain();
      sealSource.buffer = sealBuf;

      // Trim leading silence so the wax snap lands right as the flap gives way
      const sealOffset = sealBuf.duration > 1.4 ? 0.86 : 0;
      const sealDur = Math.min(0.88, Math.max(0.2, sealBuf.duration - sealOffset));

      sealGain.gain.setValueAtTime(0.01, now);
      sealGain.gain.linearRampToValueAtTime(2.6, now + 0.03);
      sealGain.gain.setValueAtTime(2.6, now + Math.max(0.1, sealDur - 0.16));
      sealGain.gain.linearRampToValueAtTime(0.001, now + sealDur);

      sealSource.connect(sealGain);
      sealGain.connect(limiter);
      sealSource.start(now, sealOffset, sealDur);
    }

    const paperBuf = store.buffers.paper;
    if (paperBuf) {
      const paperSource = ctx.createBufferSource();
      const paperGain = ctx.createGain();
      paperSource.buffer = paperBuf;

      // Align the soft unfolding rustle right with the CSS paper slide (0.32s–1.27s)
      const paperOffset = paperBuf.duration > 1.5 ? 0.72 : 0;
      const paperDur = Math.min(1.18, Math.max(0.25, paperBuf.duration - paperOffset));
      const startAt = now + 0.26;

      paperGain.gain.setValueAtTime(0.001, startAt);
      paperGain.gain.linearRampToValueAtTime(3.2, startAt + 0.14);
      paperGain.gain.setValueAtTime(3.2, startAt + Math.max(0.25, paperDur - 0.24));
      paperGain.gain.linearRampToValueAtTime(0.001, startAt + paperDur);

      paperSource.connect(paperGain);
      paperGain.connect(limiter);
      paperSource.start(startAt, paperOffset, paperDur);
    }
  } catch {
    // Ignore playback errors
  }
}
