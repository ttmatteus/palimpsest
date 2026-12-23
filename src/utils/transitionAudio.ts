import type {FakeTransitionPayload} from '../types';

type AudioKey = 'glitch' | 'cut' | 'interlude';

interface AudioStore {
  ctx: AudioContext | null;
  masterCompressor: DynamicsCompressorNode | null;
  masterMakeup: GainNode | null;
  buffers: Partial<Record<AudioKey, AudioBuffer>>;
  loadingPromise: Promise<void> | null;
  glitchSource: AudioBufferSourceNode | null;
  glitchGain: GainNode | null;
  glitchBurstGain: GainNode | null;
  interludeSource: AudioBufferSourceNode | null;
  interludeGain: GainNode | null;
}

const store: AudioStore = {
  ctx: null,
  masterCompressor: null,
  masterMakeup: null,
  buffers: {},
  loadingPromise: null,
  glitchSource: null,
  glitchGain: null,
  glitchBurstGain: null,
  interludeSource: null,
  interludeGain: null,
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

function getMasterBus(ctx: AudioContext): AudioNode {
  if (!store.masterCompressor || !store.masterMakeup) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, ctx.currentTime);
    compressor.knee.setValueAtTime(10, ctx.currentTime);
    compressor.ratio.setValueAtTime(12, ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    compressor.release.setValueAtTime(0.14, ctx.currentTime);

    const makeup = ctx.createGain();
    makeup.gain.setValueAtTime(1.22, ctx.currentTime);

    compressor.connect(makeup);
    makeup.connect(ctx.destination);

    store.masterCompressor = compressor;
    store.masterMakeup = makeup;
  }
  return store.masterCompressor;
}

export function unlockTransitionAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  getMasterBus(ctx);
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function preloadTransitionAudio(
  audio?: FakeTransitionPayload['audio'],
): Promise<void> {
  if (!audio) return Promise.resolve();
  const ctx = getAudioContext();
  if (!ctx) return Promise.resolve();

  if (store.loadingPromise) return store.loadingPromise;

  const entries: Array<[AudioKey, string]> = [
    ['glitch', audio.glitchUrl],
    ['cut', audio.cutUrl],
  ];
  if (audio.interludeUrl) {
    entries.push(['interlude', audio.interludeUrl]);
  }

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
        // Silently degrade if audio cannot load or decode
      }
    }),
  ).then(() => {});

  return store.loadingPromise;
}

export function setTransitionAudioPaused(paused: boolean): void {
  const ctx = store.ctx;
  if (!ctx) return;
  if (paused && ctx.state === 'running') {
    void ctx.suspend().catch(() => {});
  } else if (!paused && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function startGlitchAudio(): void {
  const ctx = store.ctx;
  const buf = store.buffers.glitch;
  if (!ctx || !buf) return;

  stopGlitchAudio();

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const master = getMasterBus(ctx);
    const source = ctx.createBufferSource();
    const presence = ctx.createBiquadFilter();
    const envelopeGain = ctx.createGain();
    const burstGain = ctx.createGain();

    source.buffer = buf;

    presence.type = 'peaking';
    presence.frequency.setValueAtTime(1750, ctx.currentTime);
    presence.Q.setValueAtTime(0.85, ctx.currentTime);
    presence.gain.setValueAtTime(4.0, ctx.currentTime);

    const now = ctx.currentTime;
    const playDuration = Math.min(buf.duration, 7.18);

    envelopeGain.gain.setValueAtTime(0.08, now);
    envelopeGain.gain.linearRampToValueAtTime(3.6, now + 0.06);
    envelopeGain.gain.linearRampToValueAtTime(5.4, now + 1.35);
    envelopeGain.gain.linearRampToValueAtTime(8.6, now + 3.8);
    envelopeGain.gain.linearRampToValueAtTime(
      11.8,
      now + Math.max(4.5, playDuration - 0.15),
    );

    burstGain.gain.setValueAtTime(1.0, now);

    source.connect(presence);
    presence.connect(envelopeGain);
    envelopeGain.connect(burstGain);
    burstGain.connect(master);

    source.start(now, 0, playDuration);

    store.glitchSource = source;
    store.glitchGain = envelopeGain;
    store.glitchBurstGain = burstGain;
  } catch {
    // Ignore playback errors
  }
}

export function setGlitchAudioIntensity(
  burstIntensity: number,
  isMutedBlink: boolean,
): void {
  const ctx = store.ctx;
  const burstGain = store.glitchBurstGain;
  if (!ctx || !burstGain) return;

  try {
    const now = ctx.currentTime;
    const target = isMutedBlink
      ? 0.08
      : burstIntensity > 0
        ? 1.0 + burstIntensity * 0.42
        : 0.72;
    burstGain.gain.setTargetAtTime(target, now, isMutedBlink ? 0.008 : 0.025);
  } catch {
    // Ignore parameter scheduling errors
  }
}

export function stopGlitchAudio(): void {
  const ctx = store.ctx;
  const source = store.glitchSource;
  const gain = store.glitchGain;
  const burstGain = store.glitchBurstGain;
  store.glitchSource = null;
  store.glitchGain = null;
  store.glitchBurstGain = null;

  if (!source) return;
  try {
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.015);
      if (burstGain) {
        burstGain.gain.cancelScheduledValues(now);
      }
      source.stop(now + 0.024);
    } else {
      source.stop();
    }
  } catch {
    // Source may have already stopped
  }
}

export function playPowerCutAudio(): void {
  stopGlitchAudio();
  const ctx = store.ctx;
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const master = getMasterBus(ctx);

    const glitchBuf = store.buffers.glitch;
    if (glitchBuf && glitchBuf.duration > 7.2) {
      const clack = ctx.createBufferSource();
      const clackGain = ctx.createGain();
      clack.buffer = glitchBuf;
      clackGain.gain.setValueAtTime(4.0, now);
      clack.connect(clackGain);
      clackGain.connect(master);
      clack.start(now, 7.18, 0.36);
    }

    const cutBuf = store.buffers.cut;
    if (cutBuf) {
      const snap = ctx.createBufferSource();
      const snapGain = ctx.createGain();
      snap.buffer = cutBuf;
      const offset = cutBuf.duration > 2.25 ? 2.16 : 0;
      const dur = Math.min(0.45, Math.max(0.12, cutBuf.duration - offset));
      snapGain.gain.setValueAtTime(6.2, now);
      snap.connect(snapGain);
      snapGain.connect(master);
      snap.start(now + 0.01, offset, dur);
    }

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(92, now);
    subOsc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.42, now + 0.006);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    subOsc.stop(now + 0.23);
  } catch {
    // Ignore playback errors
  }
}

// Plays the uploaded 30s felt piano + vinyl crackle + distant rain track across the collage interlude
export function startInterludeAudio(durationMs = 30000): void {
  stopInterludeAudio();
  const ctx = store.ctx;
  const buf = store.buffers.interlude;
  if (!ctx || !buf) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const master = getMasterBus(ctx);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buf;

    const now = ctx.currentTime;
    const playSec = Math.min(buf.duration, Math.max(5, durationMs / 1000));

    // Keep the intimate piano soft and gentle beneath the captions
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.68, now + 1.6);
    gain.gain.setValueAtTime(0.68, now + Math.max(2.2, playSec - 2.6));
    gain.gain.linearRampToValueAtTime(0.001, now + playSec);

    source.connect(gain);
    gain.connect(master);
    source.start(now, 0, playSec);
    source.onended = () => {
      if (store.interludeSource === source) {
        store.interludeSource = null;
        store.interludeGain = null;
      }
    };

    store.interludeSource = source;
    store.interludeGain = gain;
  } catch {
    // Ignore playback errors
  }
}

export function stopInterludeAudio(): void {
  const ctx = store.ctx;
  const source = store.interludeSource;
  const gain = store.interludeGain;
  store.interludeSource = null;
  store.interludeGain = null;

  if (!source) return;
  try {
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
      source.stop(now + 0.16);
    } else {
      source.stop();
    }
  } catch {
    // Already stopped
  }
}
