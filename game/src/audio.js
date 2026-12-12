// audio.js — synthesized WebAudio: card snaps, bell tolls, a low tide drone.
// No audio files, no network. Sound starts on the first user gesture.

let ctx = null;
let master = null;
let muted = false;
let droneStarted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.15, freq = 1200, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

/** A deep bell partial stack — the sound of the spire itself. */
function bell(base = 196, gain = 0.22) {
  tone(base, 1.6, { gain });
  tone(base * 2.02, 1.1, { gain: gain * 0.55 });
  tone(base * 2.74, 0.8, { gain: gain * 0.35 });
  tone(base * 3.76, 0.5, { gain: gain * 0.2 });
}

export function startDrone() {
  const ac = ensureContext();
  if (!ac || droneStarted) return;
  droneStarted = true;
  const osc = ac.createOscillator();
  const osc2 = ac.createOscillator();
  const g = ac.createGain();
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  osc.type = 'sine'; osc.frequency.value = 55;
  osc2.type = 'sine'; osc2.frequency.value = 82.4;
  g.gain.value = 0.028;
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.014;
  lfo.connect(lfoGain).connect(g.gain);
  osc.connect(g); osc2.connect(g); g.connect(master);
  osc.start(); osc2.start(); lfo.start();
}

export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'card': noise(0.09, { gain: 0.12, freq: 2400 }); tone(620, 0.07, { type: 'triangle', gain: 0.06 }); break;
    case 'draw': noise(0.07, { gain: 0.07, freq: 3200 }); break;
    case 'hit': noise(0.14, { gain: 0.22, freq: 700 }); tone(160, 0.16, { type: 'square', gain: 0.1, slideTo: 70 }); break;
    case 'bigHit': noise(0.25, { gain: 0.3, freq: 480 }); tone(110, 0.3, { type: 'square', gain: 0.14, slideTo: 45 }); bell(147, 0.12); break;
    case 'block': tone(340, 0.14, { type: 'triangle', gain: 0.14 }); tone(510, 0.1, { type: 'triangle', gain: 0.08, delay: 0.03 }); break;
    case 'burn': noise(0.3, { gain: 0.13, freq: 900 }); tone(220, 0.25, { type: 'sawtooth', gain: 0.04, slideTo: 440 }); break;
    case 'power': bell(262, 0.16); tone(523, 0.5, { gain: 0.08, delay: 0.08 }); break;
    case 'coin': tone(1320, 0.09, { type: 'square', gain: 0.05 }); tone(1760, 0.14, { type: 'square', gain: 0.05, delay: 0.06 }); break;
    case 'heal': tone(523, 0.3, { gain: 0.09 }); tone(659, 0.3, { gain: 0.09, delay: 0.1 }); tone(784, 0.45, { gain: 0.09, delay: 0.2 }); break;
    case 'hurt': tone(220, 0.2, { type: 'sawtooth', gain: 0.12, slideTo: 110 }); noise(0.15, { gain: 0.15, freq: 600 }); break;
    case 'death': tone(392, 0.5, { type: 'triangle', gain: 0.12, slideTo: 98 }); noise(0.4, { gain: 0.1, freq: 400 }); break;
    case 'victory': bell(196, 0.25); bell(262, 0.2); tone(784, 0.8, { gain: 0.1, delay: 0.25 }); break;
    case 'bell': bell(174, 0.28); break;
    case 'click': tone(880, 0.05, { type: 'triangle', gain: 0.06 }); break;
    case 'endTurn': noise(0.12, { gain: 0.1, freq: 1600 }); tone(440, 0.12, { type: 'triangle', gain: 0.07, slideTo: 330 }); break;
    case 'potion': tone(700, 0.15, { gain: 0.09, slideTo: 1050 }); noise(0.12, { gain: 0.06, freq: 2000, delay: 0.05 }); break;
    default: break;
  }
}
