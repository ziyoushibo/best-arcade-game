// Synthesised sound effects only: every sound is built with WebAudio oscillators
// and a noise buffer at run time. No audio files, no network. The context is
// created lazily on the first user gesture, so a page opened for a screenshot
// stays silent and never throws.

export function createAudio() {
  let context = null;
  let noise = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      const length = Math.floor(context.sampleRate * 0.4);
      noise = context.createBuffer(1, length, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ type, from, to, duration, volume, delay = 0 }) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function burst({ duration, volume, cutoff }) {
    const ctx = ensure();
    if (ctx === null || muted || noise === null) return;
    const start = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    filter.frequency.exponentialRampToValueAtTime(80, start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shoot() {
      tone({ type: 'square', from: 880, to: 320, duration: 0.08, volume: 0.08 });
    },
    explode(large) {
      burst({ duration: large ? 0.45 : 0.25, volume: large ? 0.3 : 0.18, cutoff: large ? 2400 : 3200 });
      tone({ type: 'sine', from: large ? 160 : 220, to: 40, duration: 0.3, volume: 0.2 });
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone({ type: 'sine', from: base, to: base * 1.5, duration: 0.12, volume: 0.14 });
      tone({ type: 'sine', from: base * 1.5, to: base * 2, duration: 0.1, volume: 0.1, delay: 0.07 });
    },
    hit() {
      tone({ type: 'sawtooth', from: 220, to: 55, duration: 0.35, volume: 0.25 });
      burst({ duration: 0.3, volume: 0.2, cutoff: 1200 });
    },
    waveStart() {
      tone({ type: 'triangle', from: 330, to: 330, duration: 0.12, volume: 0.12 });
      tone({ type: 'triangle', from: 440, to: 440, duration: 0.12, volume: 0.12, delay: 0.12 });
      tone({ type: 'triangle', from: 660, to: 660, duration: 0.2, volume: 0.14, delay: 0.24 });
    },
    gameOver() {
      tone({ type: 'triangle', from: 392, to: 392, duration: 0.25, volume: 0.16 });
      tone({ type: 'triangle', from: 311, to: 311, duration: 0.25, volume: 0.16, delay: 0.25 });
      tone({ type: 'triangle', from: 233, to: 180, duration: 0.5, volume: 0.16, delay: 0.5 });
    },
  };
}
