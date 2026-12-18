// Sound effects synthesized with WebAudio (no files): short tones and noise bursts for each game event,
// plus one master volume and a mute switch that persist locally.
let ctx = null;
let volume = 0.5;
let muted = false;
try {
  const saved = JSON.parse(localStorage.getItem('dao.audio') ?? '{}');
  if (typeof saved.volume === 'number') volume = saved.volume;
  muted = !!saved.muted;
} catch { /* first run */ }

const persist = () => { try { localStorage.setItem('dao.audio', JSON.stringify({ volume, muted })); } catch { /* private mode */ } };
export const getAudio = () => ({ volume, muted });
export function setVolume(v) { volume = Math.max(0, Math.min(1, v)); persist(); }
export function setMuted(m) { muted = m; persist(); }

function ac() {
  if (!ctx) { const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return null; ctx = new A(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.3, slide = 0, delay = 0 } = {}) {
  const c = ac();
  if (!c || muted || volume === 0) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain * volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, { gain = 0.25, freq = 1800, delay = 0 } = {}) {
  const c = ac();
  if (!c || muted || volume === 0) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = gain * volume;
  src.connect(filt).connect(g).connect(c.destination);
  src.start(t);
}

const BELL = [523, 659, 784];
export const sfx = {
  deal: () => { noise(0.08, { freq: 3000, gain: 0.2 }); tone(300, 0.08, { type: 'triangle', gain: 0.15, slide: -80 }); },
  play: () => { tone(392, 0.12, { type: 'triangle' }); tone(587, 0.18, { type: 'sine', delay: 0.06, gain: 0.2 }); },
  summon: () => { tone(196, 0.3, { type: 'sawtooth', gain: 0.12, slide: 160 }); tone(784, 0.35, { gain: 0.18, delay: 0.08 }); },
  slash: () => { noise(0.18, { freq: 5200, gain: 0.35 }); tone(900, 0.15, { type: 'sawtooth', gain: 0.1, slide: -600 }); },
  hit: () => { noise(0.12, { freq: 400, gain: 0.4 }); tone(120, 0.18, { type: 'square', gain: 0.18, slide: -60 }); },
  reaction: () => BELL.forEach((f, i) => tone(f, 0.5, { gain: 0.22, delay: i * 0.08 })),
  trap: () => { tone(220, 0.35, { type: 'sawtooth', gain: 0.22, slide: 300 }); noise(0.2, { freq: 2200, gain: 0.3 }); },
  harmony: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.7, { gain: 0.2, delay: i * 0.1 })),
  ascend: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, { gain: 0.18, delay: i * 0.09, type: 'triangle' })),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.6, { gain: 0.25, delay: i * 0.14, type: 'triangle' })),
  lose: () => [330, 262, 220, 165].forEach((f, i) => tone(f, 0.8, { gain: 0.25, delay: i * 0.2, type: 'sine' })),
  click: () => tone(660, 0.05, { type: 'square', gain: 0.08 }),
  pass: () => tone(240, 0.12, { type: 'sine', gain: 0.12 }),
};
