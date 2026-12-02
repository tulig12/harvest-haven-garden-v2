// audio.js — semua suara disintesis WebAudio, tanpa aset. Bunyi kecil yang menjawab
// setiap aksi: tanam (thunk), siram (gemericik), panen (pluck), koin (ding), tidur (nada malam).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

export const sfx = {
  plant() { tone(180, 0.12, 'triangle', 0.16, 0, 90); tone(320, 0.08, 'sine', 0.08, 0.05); },
  water() { for (let i = 0; i < 5; i++) tone(900 + i * 120, 0.07, 'sine', 0.05, i * 0.05, 500); },
  harvest() { tone(520, 0.1, 'triangle', 0.14); tone(780, 0.14, 'triangle', 0.12, 0.07); },
  coin() { tone(988, 0.09, 'sine', 0.1); tone(1319, 0.16, 'sine', 0.1, 0.07); },
  error() { tone(140, 0.18, 'square', 0.07, 0, 90); },
  pest() { tone(300, 0.12, 'sawtooth', 0.06, 0, 180); },
  sleep() { tone(392, 0.25, 'sine', 0.09); tone(330, 0.3, 'sine', 0.09, 0.18); tone(262, 0.4, 'sine', 0.09, 0.36); },
  morning() { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.2, 'triangle', 0.1, 0.2); },
  festival() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.11)); },
};
