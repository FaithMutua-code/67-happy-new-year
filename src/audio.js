// Lightweight Web Audio synthesizer — zero external audio assets needed.
export function createAudioEngine() {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, startOffset = 0, duration = 0.2, type = 'triangle', gainPeak = 0.08, endFreq = null) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },

    setEnabled(next) {
      enabled = Boolean(next);
      return enabled;
    },

    isEnabled() {
      return enabled;
    },

    toggle() {
      enabled = !enabled;
      if (enabled) tone(660, 0, 0.09, 'square', 0.04);
      return enabled;
    },

    bootBlip() {
      tone(520 + Math.random() * 140, 0, 0.055, 'square', 0.025);
    },

    bounceTick(phase = 1) {
      tone(phase > 0 ? 523.25 : 587.33, 0, 0.11, 'triangle', 0.055);
    },

    byeSix() {
      tone(523.25, 0.0, 0.24, 'triangle', 0.09);
      tone(440.0, 0.14, 0.24, 'triangle', 0.085);
      tone(392.0, 0.28, 0.36, 'sine', 0.08);
    },

    hiSeven() {
      tone(392.0, 0.0, 0.18, 'triangle', 0.08);
      tone(523.25, 0.11, 0.2, 'triangle', 0.085);
      tone(659.25, 0.22, 0.24, 'triangle', 0.09);
      tone(783.99, 0.34, 0.38, 'sine', 0.09);
    },

    achievement() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => tone(f, i * 0.085, 0.32, 'square', 0.038));
      tone(1046.5, 0.36, 0.55, 'triangle', 0.08);
    },

    fireworkPop() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const len = Math.floor(c.sampleRate * 0.14);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100 + Math.random() * 900;
      const g = c.createGain();
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      src.connect(filter).connect(g).connect(c.destination);
      src.start(now);
    },

    countdownTick(n = 3) {
      const f = n === 1 ? 783.99 : n === 2 ? 659.25 : 523.25;
      tone(f, 0, 0.14, 'triangle', 0.085);
    },

    midnightChime() {
      tone(523.25, 0, 0.55, 'triangle', 0.09);
      tone(659.25, 0.08, 0.55, 'triangle', 0.08);
      tone(783.99, 0.16, 0.65, 'sine', 0.085);
      tone(1046.5, 0.24, 0.85, 'sine', 0.085);
    },

    shutterClick() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const len = Math.floor(c.sampleRate * 0.055);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      const g = c.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      src.connect(filter).connect(g).connect(c.destination);
      src.start(now);
    },

    partyFanfare() {
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
      chord.forEach((f, i) => tone(f, i * 0.09, 0.55, 'triangle', 0.075));
    },

    waitChord() {
      tone(293.66, 0, 0.38, 'sine', 0.06);
      tone(349.23, 0.16, 0.45, 'sine', 0.06);
    },

    heartLove() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
      notes.forEach((f, i) => tone(f, i * 0.1, 0.72, 'sine', 0.085));
      tone(1046.5, 0.55, 0.9, 'triangle', 0.06);
    },

    catPurr() {
      tone(92, 0, 0.28, 'sawtooth', 0.012, 82);
    },
  };
}
