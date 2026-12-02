// main.js — titik masuk game: boot canvas, pasang input, jalankan loop gambar,
// terapkan adegan ?shot= untuk screenshot, dan simpan progres ke localStorage.

import { newGame } from './state.js';
import { draw, W, H } from './render.js';
import { attachInput } from './input.js';
import { shotState } from './shots.js';
import { dismissReport } from './logic.js';
import { ensureAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '20261202', 10) || 20261202;

let state;
if (shot) {
  state = shotState(shot, seed);
} else {
  state = newGame(seed);
  try {
    const saved = localStorage.getItem('harvest-haven-v2');
    if (saved) {
      const s = JSON.parse(saved);
      if (s && s.day >= 1 && s.day <= 24 && Array.isArray(s.beds)) {
        Object.assign(state, s);
        state.report = null; state.gameOver = false; state.festivalShown = false;
        state.mouse = { x: 640, y: 200, inside: false, down: false };
        state.anim = { water: [], sparkles: [] };
      }
    }
  } catch { /* simpanan rusak: mulai dari awal */ }
}

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
state._canvas = canvas;

function save() {
  if (shot) return; // adegan screenshot tidak menimpa simpanan
  try {
    const { _canvas, mouse, anim, toast, toastUntil, ...rest } = state;
    localStorage.setItem('harvest-haven-v2', JSON.stringify(rest));
  } catch { /* penyimpanan penuh / diblokir: main tetap jalan */ }
}

attachInput(canvas, state, (action) => {
  if (action === 'restart') { state = newGame(seed); state._canvas = canvas; }
  save();
});

// Festival: klik menutup overlay-nya sekali saja.
canvas.addEventListener('mousedown', () => {
  if (state.festival && !state.festivalShown && state.day === 19 && !state.report) {
    state.festivalShown = true;
    save();
  }
});

let last = performance.now();
function frame(now) {
  const t = now;
  draw(state, t);
  // animasi air memudar
  state.anim.water = state.anim.water.filter((w) => now < w.until);
  requestAnimationFrame(frame);
  last = now;
}
requestAnimationFrame(frame);

// Judul tab ikut musim, supaya juri tahu ini game yang hidup.
document.title = `Harvest Haven — Kebun Nenek Sari (Hari ${state.day})`;
ensureAudio();
