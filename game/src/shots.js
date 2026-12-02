// shots.js — adegan deterministik untuk screenshot (?shot=cover&seed=1 …).
// Tiap shot menyiapkan state yang sama setiap kali dijalankan dengan seed yang sama,
// supaya screenshot yang diambil juri dan yang kami ambil identik.

import { newGame } from './state.js';
import { cropById } from './data.js';

function fillBed(state, i, cropId, growth, moisture = 1, composted = false) {
  const c = cropById(cropId);
  state.beds[i] = {
    crop: cropId, growth, moisture, composted,
    pest: false, pestDays: 0, withered: false, plantedDay: state.day - 1,
  };
  return state.beds[i];
}

export function applyShot(state, shot, seed) {
  if (shot === 'cover') {
    // Pagi musim semi, bedengan campuran di semua tahap + kaleng di tangan.
    state.day = 3;
    state.coins = 86;
    state.tool = 'kaleng';
    state.selectedSeed = 'tomat';
    fillBed(state, 0, 'wortel', 1, 1);          // daun muda
    fillBed(state, 1, 'tomat', 2, 1);           // semak berbunga
    fillBed(state, 2, 'stroberi', 3, 1);        // matang, siap panen
    fillBed(state, 3, 'labu', 0, 0);            // kecambah (ditanam kemarin, kering)
    fillBed(state, 4, 'jagung', 2, 1);
    fillBed(state, 5, 'selada', 1, 1, true);    // tanah kompos
    state.seeds = { wortel: 4, selada: 3, stroberi: 2, tomat: 2, jagung: 1, labu: 1 };
    state.harvest = { wortel: 2, selada: 1 };
    state.compost = 2;
    state.totalHarvested = 5;
    state.mouse = { x: 430, y: 180, inside: true, down: false };
    state.log = ['Tomat disiram pagi ini — besok mulai berbuah.', 'Stroberi sudah matang, panen dengan keranjang!'];
    return state;
  }
  if (shot === 'summer') {
    // Musim panas yang rimbun, keranjang panen penuh, matahari terik.
    state.day = 9;
    state.coins = 214;
    state.tool = 'keranjang';
    state.selectedSeed = 'jagung';
    fillBed(state, 0, 'jagung', 4, 1);
    fillBed(state, 1, 'tomat', 3, 1);
    fillBed(state, 2, 'stroberi', 3, 0);
    fillBed(state, 3, 'wortel', 2, 1);
    fillBed(state, 4, 'jagung', 5, 1);
    fillBed(state, 5, 'tomat', 2, 1, true);
    state.beds[2].pest = true; state.beds[2].pestDays = 1; // ulat muncul — drama
    state.seeds = { wortel: 5, selada: 2, stroberi: 1, tomat: 3, jagung: 2, labu: 0 };
    state.harvest = { tomat: 4, wortel: 3, stroberi: 2 };
    state.compost = 4;
    state.totalHarvested = 14;
    state.mouse = { x: 700, y: 150, inside: true, down: false };
    state.log = ['Ulat muncul di stroberi! Usir dengan tangan (4).', 'Jagung menjulang — dua hari lagi matang.'];
    return state;
  }
  if (shot === 'market') {
    // Musim gugur: labu raksasa matang, harga festival tertinggi di pasar.
    state.day = 15;
    state.coins = 388;
    state.tool = 'sekop';
    state.selectedSeed = 'labu';
    fillBed(state, 0, 'labu', 5, 1);
    fillBed(state, 1, 'labu', 6, 1);
    fillBed(state, 2, 'tomat', 3, 1);
    fillBed(state, 3, 'wortel', 2, 0);
    fillBed(state, 4, 'labu', 3, 1, true);
    fillBed(state, 5, 'tomat', 4, 1);
    state.seeds = { wortel: 2, selada: 0, stroberi: 0, tomat: 1, jagung: 0, labu: 2 };
    state.harvest = { labu: 3, tomat: 5, wortel: 4 };
    state.compost = 3;
    state.totalHarvested = 21;
    state.mouse = { x: 200, y: 380, inside: true, down: false };
    state.log = ['Harga labu naik — festival tiga hari lagi!', 'Jual sekarang atau simpan untuk pita biru?'];
    return state;
  }
  if (shot === 'festival') {
    // Layar akhir Festival Panen: pita biru diraih.
    state.day = 19;
    state.coins = 642;
    state.tool = 'kaleng';
    fillBed(state, 0, 'labu', 6, 1);
    fillBed(state, 1, 'tomat', 3, 1);
    fillBed(state, 2, 'wortel', 2, 1);
    fillBed(state, 3, 'stroberi', 3, 1);
    fillBed(state, 4, 'jagung', 5, 1);
    fillBed(state, 5, 'selada', 2, 1, true);
    state.seeds = { wortel: 3, selada: 2, stroberi: 1, tomat: 1, jagung: 1, labu: 1 };
    state.harvest = { labu: 2, tomat: 3 };
    state.totalHarvested = 26;
    state.totalEarned = 598;
    state.festival = { won: true, coins: 642, harvested: 26 };
    state.festivalShown = false;
    state.mouse = { x: 640, y: 240, inside: false, down: false };
    return state;
  }
  return state;
}

export function shotState(shot, seed) {
  const state = newGame(seed || 20261202);
  return applyShot(state, shot, seed || 20261202);
}
