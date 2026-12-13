// Sound with no sound files: every effect is a short WebAudio
// oscillator or filtered noise burst, built on first use so the
// browser's autoplay rules are satisfied by the player's first click.

import { S } from './battle-state.js';

let context = null;

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

// One pitched blip, optionally sliding to another pitch.
function blip(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (S.muted) return;
  try {
    const ac = ensureContext();
    if (!ac) return;
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds);
  } catch {
    // Audio is decoration; never let it break a turn.
  }
}

// A burst of decaying white noise through a band-pass filter: steel,
// whooshes and fire, depending on the centre frequency.
function burst(seconds, { gain = 0.1, freq = 900 } = {}) {
  if (S.muted) return;
  try {
    const ac = ensureContext();
    if (!ac) return;
    const frames = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      samples[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = ac.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ac.destination);
    source.start();
  } catch {
    // See blip().
  }
}

export const sfx = {
  select: () => blip(660, 0.08, { type: 'triangle', gain: 0.06 }),
  move: () => burst(0.12, { gain: 0.05, freq: 500 }),
  hit: () => {
    burst(0.16, { gain: 0.16, freq: 1400 });
    blip(180, 0.14, { type: 'square', gain: 0.07, slideTo: 90 });
  },
  crit: () => {
    burst(0.25, { gain: 0.2, freq: 2000 });
    blip(880, 0.3, { type: 'sawtooth', gain: 0.08, slideTo: 220 });
  },
  miss: () => burst(0.14, { gain: 0.06, freq: 2600 }),
  heal: () => {
    blip(523, 0.22, { gain: 0.09 });
    blip(784, 0.3, { gain: 0.09, delay: 0.11 });
  },
  death: () => blip(220, 0.5, { type: 'triangle', gain: 0.12, slideTo: 55 }),
  bell: () => {
    blip(392, 1.4, { gain: 0.14 });
    blip(587, 1.1, { gain: 0.07 });
    blip(1175, 0.7, { gain: 0.04 });
  },
  turn: () => blip(440, 0.16, { type: 'triangle', gain: 0.08 }),
};
