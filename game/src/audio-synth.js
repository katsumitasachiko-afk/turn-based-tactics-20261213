// Synthesised sound: steel, fire, bells. No audio files.

import { S } from './battle-state.js';

let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = .12, slideTo = null) {
  if (S.muted) return;
  try {
    const a = audio(), t = a.currentTime;
    const osc = a.createOscillator(), g = a.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration */ }
}

function noise(dur, gain = .1, freq = 900) {
  if (S.muted) return;
  try {
    const a = audio(), t = a.currentTime;
    const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const filter = a.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const g = a.createGain(); g.gain.value = gain;
    src.connect(filter).connect(g).connect(a.destination);
    src.start(t);
  } catch { /* sound is decoration */ }
}

export const sfx = {
  select: () => tone(660, .08, 'triangle', .06),
  move: () => noise(.12, .05, 500),
  hit: () => { noise(.16, .16, 1400); tone(180, .14, 'square', .07, 90); },
  crit: () => { noise(.25, .2, 2000); tone(880, .3, 'sawtooth', .08, 220); },
  miss: () => noise(.14, .06, 2600),
  heal: () => { tone(523, .22, 'sine', .09); setTimeout(() => tone(784, .3, 'sine', .09), 110); },
  death: () => tone(220, .5, 'triangle', .12, 55),
  bell: () => { tone(392, 1.4, 'sine', .14); tone(587, 1.1, 'sine', .07); tone(1175, .7, 'sine', .04); },
  turn: () => tone(440, .16, 'triangle', .08),
};
