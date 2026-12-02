// logic.js — aturan main: tanam, siram, panen, tidur, cuaca, ulat, kompos, pasar.
// Setiap fungsi mengembalikan pesan singkat untuk log/toast, atau null bila gagal.

import { CROPS, FESTIVAL_DAY, FESTIVAL_COINS, FESTIVAL_HARVEST, BED_PRICE, cropById, seasonOfDay } from './data.js';
import { canPlantHere, rollMarket, seasonOf } from './state.js';
import { mulberry32, chance } from './rng.js';
import { sfx } from './audio.js';

export function toast(state, msg) {
  state.toast = msg;
  state.toastUntil = performance.now() + 2600;
}

export function log(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 4) state.log.length = 4;
}

export function stageOf(bed) {
  if (!bed.crop) return -1;
  const c = cropById(bed.crop);
  const need = Math.max(1, c.growDays - (bed.composted ? 1 : 0));
  if (bed.growth >= need) return 3;
  return Math.min(2, Math.floor((bed.growth / need) * 3));
}

export function isMature(bed) { return bed.crop && stageOf(bed) === 3; }

export function plantSeed(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed) return null;
  if (bed.crop) { sfx.error(); return 'Bedengan ini sudah ditanami.'; }
  const seedId = state.selectedSeed;
  if ((state.seeds[seedId] ?? 0) <= 0) { sfx.error(); return `Benih ${cropById(seedId).name} habis — beli dulu di toko benih.`; }
  const check = canPlantHere(state, seedId);
  if (!check.ok) { sfx.error(); return check.why; }
  state.seeds[seedId]--;
  state.beds[bedIdx] = { crop: seedId, growth: 0, moisture: 0, composted: false, pest: false, pestDays: 0, withered: false, plantedDay: state.day };
  sfx.plant();
  const msg = `${cropById(seedId).name} ditanam. Siram supaya tumbuh besok!`;
  log(state, msg);
  return msg;
}

export function waterBed(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed) return null;
  if (!bed.crop) { sfx.error(); return 'Tidak ada tanaman di sini — tanam benih dulu.'; }
  if (bed.withered) { sfx.error(); return 'Tanaman ini sudah layu.'; }
  bed.moisture = 1;
  state.anim.water.push({ bed: bedIdx, until: performance.now() + 700 });
  sfx.water();
  return 'Disiram — tanah menggelap dan lembap.';
}

export function harvestBed(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed || !bed.crop) return null;
  if (!isMature(bed)) { sfx.error(); return 'Belum matang — tunggu sampai berbuah penuh.'; }
  const id = bed.crop;
  state.harvest[id] = (state.harvest[id] ?? 0) + 1;
  state.totalHarvested++;
  state.compost += 1;
  state.beds[bedIdx] = { crop: null, growth: 0, moisture: bed.moisture, composted: bed.composted, pest: false, pestDays: 0, withered: false, plantedDay: 0 };
  sfx.harvest();
  const msg = `${cropById(id).name} dipanen! (+1 kompos dari sisa panen)`;
  log(state, msg);
  return msg;
}

export function shooPest(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed || !bed.pest) return null;
  bed.pest = false; bed.pestDays = 0;
  sfx.pest();
  return 'Ulat diusir sebelum memakan daun!';
}

export function applyCompost(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed) return null;
  if (state.compost <= 0) { sfx.error(); return 'Kompos habis — panen dulu untuk membuat kompos.'; }
  if (bed.composted) return 'Bedengan ini sudah dikompos.';
  if (bed.crop) return 'Kompos hanya bisa ditabur di bedengan kosong.';
  state.compost--;
  bed.composted = true;
  return 'Kompos ditabur — tanaman berikutnya tumbuh 1 hari lebih cepat.';
}

export function buySeed(state, cropId) {
  const c = cropById(cropId);
  if (state.coins < c.seed) { sfx.error(); return `Koin kurang untuk benih ${c.name} (${c.seed} koin).`; }
  state.coins -= c.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  state.selectedSeed = cropId;
  sfx.coin();
  return `Beli 1 benih ${c.name}.`;
}

export function sellHarvest(state, cropId) {
  const n = state.harvest[cropId] ?? 0;
  if (n <= 0) return null;
  const price = state.prices[cropId] ?? cropById(cropId).base;
  const gain = n * price;
  state.coins += gain;
  state.totalEarned += gain;
  state.harvest[cropId] = 0;
  sfx.coin();
  const msg = `Jual ${n}x ${cropById(cropId).name} — +${gain} koin @ ${price}.`;
  log(state, msg);
  return msg;
}

export function sellAll(state) {
  let total = 0;
  for (const c of CROPS) {
    const n = state.harvest[c.id] ?? 0;
    if (n > 0) { total += n * (state.prices[c.id] ?? c.base); state.harvest[c.id] = 0; }
  }
  if (total <= 0) { sfx.error(); return 'Keranjang panen kosong — belum ada yang dijual.'; }
  state.coins += total;
  state.totalEarned += total;
  sfx.coin();
  const msg = `Semua panen dijual — +${total} koin!`;
  log(state, msg);
  return msg;
}

export function buyBed(state) {
  const idx = state.beds.length - 6;
  if (idx >= BED_PRICE.length) return 'Kebun sudah seluas-luasnya.';
  const price = BED_PRICE[idx];
  if (state.coins < price) { sfx.error(); return `Bedengan baru ${price} koin — koinmu belum cukup.`; }
  state.coins -= price;
  state.beds.push({ crop: null, growth: 0, moisture: 0, composted: false, pest: false, pestDays: 0, withered: false, plantedDay: 0 });
  sfx.coin();
  return `Bedengan baru dibuka! Sekarang ada ${state.beds.length} bedengan.`;
}

// ---- pergantian hari ----
export function sleepDay(state) {
  if (state.report || state.gameOver) return null;
  const rand = mulberry32(state.seed * 1000 + state.day * 77 + 13);
  const season = seasonOf(state);
  const events = [];
  const tomorrowRain = chance(rand, season.rainChance);
  const rainToday = state.rainTomorrow;
  state.weather = rainToday ? 'hujan' : (chance(rand, 0.25) ? 'berawan' : 'cerah');
  state.rainTomorrow = tomorrowRain;

  let grew = 0, withered = 0, dried = 0;
  for (const bed of state.beds) {
    if (!bed.crop || bed.withered) continue;
    if (bed.pest) {
      bed.pestDays++;
      if (bed.pestDays >= 2) { bed.withered = true; withered++; events.push(`Satu ${cropById(bed.crop).name} layu dimakan ulat.`); continue; }
    }
    const watered = bed.moisture > 0 || rainToday;
    if (watered) { bed.growth++; grew++; }
    // musim panas mengeringkan tanah semalam
    if (season.dryRate && bed.moisture > 0) { bed.moisture = 0; dried++; }
    else if (!rainToday) bed.moisture = 0;
    else bed.moisture = 1;
  }
  // ulat baru datang diam-diam
  if (chance(rand, 0.4)) {
    const planted = state.beds.map((b, i) => (b.crop && !b.withered && !b.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length) {
      const idx = planted[Math.floor(rand() * planted.length)];
      state.beds[idx].pest = true; state.beds[idx].pestDays = 0;
      events.push(`Ulat muncul di bedengan ${idx + 1}! Usir dengan tangan sebelum 2 hari.`);
    }
  }
  if (rainToday) events.push('Hujan semalam menyiram semua bedengan gratis.');
  if (grew > 0) events.push(`${grew} tanaman tumbuh semalam.`);
  if (dried > 0) events.push(`${dried} bedengan kering lagi karena panas.`);
  if (withered > 0) events.push(`${withered} tanaman layu.`);

  state.day++;
  rollMarket(state, mulberry32(state.seed * 31 + state.day * 101));
  sfx.sleep();

  // Festival Panen di akhir hari 18
  if (state.day === FESTIVAL_DAY + 1) {
    const won = state.coins >= FESTIVAL_COINS || state.totalHarvested >= FESTIVAL_HARVEST;
    state.festival = { won, coins: state.coins, harvested: state.totalHarvested };
    if (won) sfx.festival();
  }
  if (state.day > 24) {
    state.gameOver = true;
    state.won = (state.festival && state.festival.won) || state.coins >= FESTIVAL_COINS;
    return null;
  }
  state.report = { day: state.day, weather: state.weather, rainTomorrow: state.rainTomorrow, events: events.length ? events : ['Malam yang tenang. Embun menetes di daun.'] };
  return state.report;
}

export function dismissReport(state) {
  state.report = null;
  sfx.morning();
}
