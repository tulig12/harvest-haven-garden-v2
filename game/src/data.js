// data.js — data tanaman, musim, pasar dan alat untuk Harvest Haven v2.
// Semua angka penyeimbang tinggal di sini, supaya logika di logic.js tetap murni aturan main.

export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', short: 'SEMI', days: 6, color: '#7ec850', sky: '#bfe8a8', rainChance: 0.45, dryRate: 0, priceMult: 1.0, blurb: 'Hujan murah hati, tanah lembap.' },
  { id: 'panas', name: 'Musim Panas', short: 'PANAS', days: 6, color: '#f2a541', sky: '#ffe9a8', rainChance: 0.12, dryRate: 1, priceMult: 1.1, blurb: 'Tanah cepat kering, tanaman haus.' },
  { id: 'gugur', name: 'Musim Gugur', short: 'GUGUR', days: 6, color: '#d97b2f', sky: '#f7c98b', rainChance: 0.25, dryRate: 0, priceMult: 1.45, blurb: 'Harga panen tertinggi di pasar!' },
  { id: 'dingin', name: 'Musim Dingin', short: 'DINGIN', days: 6, color: '#7fb2d9', sky: '#d7e8f5', rainChance: 0.2, dryRate: 0, priceMult: 0.85, blurb: 'Salju tipis. Waktunya merencana.' },
];

export const YEAR_DAYS = 24;
export const FESTIVAL_DAY = 18; // akhir musim gugur: Festival Panen
export const FESTIVAL_COINS = 600;
export const FESTIVAL_HARVEST = 24;

// growDays = berapa pagi yang disiram sampai matang. stage = 0 kecambah, 1 muda, 2 semak, 3 matang.
export const CROPS = [
  { id: 'wortel', name: 'Wortel', seed: 4, base: 9, growDays: 2, seasons: ['semi', 'panas', 'gugur'], leaf: '#3f9e4d', fruit: '#e8821e', desc: 'Cepat panen, tahan segala musim.' },
  { id: 'selada', name: 'Selada', seed: 3, base: 7, growDays: 2, seasons: ['semi', 'panas'], leaf: '#69b455', fruit: '#a8d97a', desc: 'Daun renyah, panen dua hari.' },
  { id: 'stroberi', name: 'Stroberi', seed: 8, base: 18, growDays: 3, seasons: ['semi', 'panas'], leaf: '#2f8f3e', fruit: '#e83a4e', desc: 'Manis, disukai pasar desa.' },
  { id: 'tomat', name: 'Tomat', seed: 10, base: 26, growDays: 4, seasons: ['panas', 'gugur'], leaf: '#2e7d32', fruit: '#e23b2e', desc: 'Suka disiram pagi, buahnya lebat.' },
  { id: 'jagung', name: 'Jagung', seed: 12, base: 32, growDays: 5, seasons: ['panas'], leaf: '#4c9a2a', fruit: '#f7d54d', desc: 'Tinggi menjulang, hanya musim panas.' },
  { id: 'labu', name: 'Labu', seed: 15, base: 45, growDays: 6, seasons: ['gugur'], leaf: '#3c7a2e', fruit: '#ef7d1a', desc: 'Raja musim gugur, mahal di festival.' },
];

export const TOOLS = [
  { id: 'sekop', name: 'Sekop', key: '1', hint: 'Tanam benih' },
  { id: 'kaleng', name: 'Kaleng Siram', key: '2', hint: 'Siram bedengan' },
  { id: 'keranjang', name: 'Keranjang', key: '3', hint: 'Panen yang matang' },
  { id: 'tangan', name: 'Tangan', key: '4', hint: 'Usir ulat, periksa' },
];

export const BED_PRICE = [60, 120]; // bedengan ke-7 dan ke-8
export const COMPOST_BONUS = 1; // kompos: panen +1 hari lebih cepat (tumbuh 2x di pagi itu)

export function cropById(id) { return CROPS.find((c) => c.id === id); }
export function seasonOfDay(day) {
  let d = day;
  for (const s of SEASONS) { if (d <= s.days) return s; d -= s.days; }
  return SEASONS[SEASONS.length - 1];
}
export function dayInSeason(day) {
  let d = day;
  for (const s of SEASONS) { if (d <= s.days) return d; d -= s.days; }
  return d;
}
