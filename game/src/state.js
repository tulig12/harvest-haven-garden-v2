// state.js — keadaan kebun: hari, koin, bedengan, inventaris, pasar, cuaca.
// Satu objek state; semua perubahan lewat fungsi di logic.js.

import { CROPS, SEASONS } from './data.js';
import { mulberry32 } from './rng.js';

export function newGame(seed = 20261202) {
  const rand = mulberry32(seed);
  const state = {
    seed,
    day: 1,
    coins: 40,
    tool: 'kaleng',
    selectedSeed: 'wortel',
    beds: [],
    seeds: { wortel: 3, selada: 2, stroberi: 1, tomat: 1, jagung: 0, labu: 0 },
    harvest: {},
    compost: 1,
    totalHarvested: 0,
    totalEarned: 0,
    weather: 'cerah',
    rainTomorrow: false,
    prices: {},
    prevPrices: {},
    log: ['Selamat pagi, Mira. Kebun Nenek Sari menunggumu.'],
    toast: '',
    toastUntil: 0,
    report: null, // ringkasan semalam, tampil sebagai overlay pagi
    festival: null, // hasil festival saat hari 18 berakhir
    gameOver: false,
    won: false,
    muted: false,
    mouse: { x: 640, y: 200, inside: false, down: false },
    hoverBed: -1,
    anim: { water: [], sparkles: [] },
  };
  for (let i = 0; i < 6; i++) state.beds.push(emptyBed());
  rollMarket(state, rand);
  return state;
}

export function emptyBed() {
  return { crop: null, growth: 0, moisture: 0, composted: false, pest: false, pestDays: 0, withered: false, plantedDay: 0 };
}

export function seasonOf(state) {
  let d = state.day;
  for (const s of SEASONS) { if (d <= s.days) return s; d -= s.days; }
  return SEASONS[SEASONS.length - 1];
}

export function dayInSeason(state) {
  let d = state.day;
  for (const s of SEASONS) { if (d <= s.days) return d; d -= s.days; }
  return d;
}

// Harga pasar pagi ini: harga dasar x pengali musim x goyangan acak per tanaman.
export function rollMarket(state, rand) {
  const season = seasonOf(state);
  state.prevPrices = { ...state.prices };
  state.prices = {};
  for (const c of CROPS) {
    const jitter = 0.85 + rand() * 0.4;
    state.prices[c.id] = Math.max(1, Math.round(c.base * season.priceMult * jitter));
  }
}

export function priceOf(state, cropId) { return state.prices[cropId] ?? cropByIdPrice(cropId); }
function cropByIdPrice(id) { const c = CROPS.find((x) => x.id === id); return c ? c.base : 1; }

export function bedsUnlocked(state) { return state.beds.length; }
export function canPlantHere(state, cropId) {
  const c = CROPS.find((x) => x.id === cropId);
  if (!c) return { ok: false, why: 'Benih tidak dikenal.' };
  const season = seasonOf(state);
  if (season.id === 'dingin') return { ok: false, why: 'Musim dingin: tanah beku, tak bisa menanam.' };
  if (!c.seasons.includes(season.id)) return { ok: false, why: `${c.name} tidak mau tumbuh di ${season.name}.` };
  return { ok: true };
}
