// Synthesized sound: no audio files. Every sound is an office noise, never a chime.
let ac = null, master = null, muted = false, depth = 0;

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
  muzak();
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function setDepth(d) { depth = d; }
export const isMuted = () => muted;

function env(g, t, a, d, peak = 1) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, glide = 0) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), t + dur);
  env(g, t, 0.005, dur, vol);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.3, when = 0, f0 = 1200, q = 1, type = 'bandpass') {
  if (!ac) return;
  const t = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
  const g = ac.createGain(); env(g, t, 0.003, dur, vol);
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

// Elevator ding, a semitone lower per floor of depth.
export function ding() { const f = 1318 * Math.pow(2, -depth / 12); tone(f, 0.9, 'sine', 0.25); tone(f * 0.794, 1.1, 'sine', 0.2, 0.18); }
export function stamp() { tone(90, 0.15, 'square', 0.35, 0, 0.5); noise(0.08, 0.4, 0, 400, 0.7); }
export function redact() { noise(0.05, 0.25, 0, 3000, 2); }
export function tear() { for (let i = 0; i < 8; i++) noise(0.04, 0.25, i * 0.035, 1800 + Math.random() * 1500, 3); tone(60, 0.5, 'sine', 0.4, 0.2, 0.5); }
export function thump() { tone(55, 0.35, 'sine', 0.5, 0, 0.4); noise(0.2, 0.25, 0, 200, 0.5, 'lowpass'); }
export function whoosh() { noise(0.4, 0.15, 0, 900, 0.6); }
export function swipe(ok) { noise(0.12, 0.2, 0, 2500, 1); tone(ok ? 880 : 220, 0.15, ok ? 'sine' : 'square', 0.15, 0.12); }
export function printer() { for (let i = 0; i < 10; i++) tone(1800 + (i % 3) * 300, 0.02, 'square', 0.04, i * 0.04); }
export function shredder() { noise(0.7, 0.2, 0, 300, 4); tone(70, 0.7, 'sawtooth', 0.06); }
export function glitch() { for (let i = 0; i < 6; i++) tone(200 + Math.random() * 2000, 0.04, 'square', 0.06, i * 0.05); }
export function clockTick() { tone(2000, 0.02, 'square', 0.08); }
export function applause() { for (let i = 0; i < 40; i++) noise(0.03, 0.15, Math.random() * 2.5, 2000 + Math.random() * 2000, 2); }
export function memo() { noise(0.06, 0.15, 0, 5000, 1); }
export function hum() { tone(120, 0.6, 'sawtooth', 0.03); }

// Elevator muzak: a slow arpeggio whose pitch sags as you descend.
function muzak() {
  const notes = [0, 4, 7, 11, 9, 7, 4, 2];
  let i = 0;
  setInterval(() => {
    if (!ac || muted) return;
    const detune = 1 - depth * 0.006 + (depth > 8 ? Math.sin(i) * 0.01 : 0);
    const f = 262 * Math.pow(2, notes[i % notes.length] / 12) * detune;
    tone(f, 0.5, 'triangle', 0.035);
    if (i % 4 === 0) tone(f / 2, 0.9, 'sine', 0.03);
    i++;
  }, 420);
}
