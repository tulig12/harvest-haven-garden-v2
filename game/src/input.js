// input.js — mouse + keyboard. Klik bedengan memakai alat aktif; tombol dan panel
// kanan juga bisa diklik. Keyboard: 1-4 alat, Spasi tidur, S jual semua, M bisu, R ulang.

import { TOOLS } from './data.js';
import { plantSeed, waterBed, harvestBed, shooPest, applyCompost, buySeed, sellHarvest, sellAll, buyBed, sleepDay, dismissReport, toast, log, stageOf } from './logic.js';
import { toggleMute, ensureAudio } from './audio.js';
import { layout } from './render.js';

export function attachInput(canvas, state, onAction) {
  const rectOf = () => canvas.getBoundingClientRect();

  canvas.addEventListener('mousemove', (e) => {
    const r = rectOf();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    state.mouse.x = x; state.mouse.y = y; state.mouse.inside = true;
    state.hoverBed = bedAt(state, x, y);
  });
  canvas.addEventListener('mouseleave', () => { state.mouse.inside = false; state.hoverBed = -1; });
  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const r = rectOf();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    state.mouse.down = true;
    handleClick(state, x, y);
    onAction();
  });
  canvas.addEventListener('mouseup', () => { state.mouse.down = false; });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (state.report) { if (k === ' ' || k === 'enter') { dismissReport(state); onAction(); } return; }
    if (state.gameOver) { if (k === 'r') { onAction('restart'); } return; }
    if (k >= '1' && k <= '4') { state.tool = TOOLS[+k - 1].id; ensureAudio(); onAction(); return; }
    if (k === ' ') { e.preventDefault(); sleepDay(state); onAction(); return; }
    if (k === 's') { const m = sellAll(state); if (m) toast(state, m); onAction(); return; }
    if (k === 'm') { state.muted = toggleMute(); toast(state, state.muted ? 'Suara dimatikan.' : 'Suara dinyalakan.'); onAction(); return; }
    if (k === 'c') { const b = state.hoverBed; if (b >= 0) { const m = applyCompost(state, b); if (m) toast(state, m); onAction(); } return; }
  });
}

export function bedAt(state, x, y) {
  const L = layout(state);
  for (let i = 0; i < state.beds.length; i++) {
    const b = L.beds[i];
    if (b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return i;
  }
  return -1;
}

function handleClick(state, x, y) {
  const L = layout(state);
  // overlay laporan pagi: klik di mana saja menutupnya
  if (state.report) { dismissReport(state); return; }
  if (state.gameOver) return;
  // tombol alat
  for (let i = 0; i < L.tools.length; i++) {
    const t = L.tools[i];
    if (x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h) {
      state.tool = TOOLS[i].id;
      toast(state, `${TOOLS[i].name} dipegang. ${TOOLS[i].hint}.`);
      return;
    }
  }
  // kartu benih: pilih + beli
  for (let i = 0; i < L.seeds.length; i++) {
    const s = L.seeds[i];
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      const id = s.id;
      if (state.selectedSeed === id && (state.seeds[id] ?? 0) > 0) { state.selectedSeed = id; toast(state, `${s.name} dipilih untuk ditanam.`); return; }
      state.selectedSeed = id;
      const m = buySeed(state, id);
      if (m) toast(state, m);
      return;
    }
  }
  // tombol jual per panen
  for (const s of L.sellButtons) {
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      const m = sellHarvest(state, s.id);
      if (m) toast(state, m);
      return;
    }
  }
  // tombol besar kanan bawah
  if (L.sleepBtn && x >= L.sleepBtn.x && x < L.sleepBtn.x + L.sleepBtn.w && y >= L.sleepBtn.y && y < L.sleepBtn.y + L.sleepBtn.h) {
    sleepDay(state); return;
  }
  if (L.sellAllBtn && x >= L.sellAllBtn.x && x < L.sellAllBtn.x + L.sellAllBtn.w && y >= L.sellAllBtn.y && y < L.sellAllBtn.y + L.sellAllBtn.h) {
    const m = sellAll(state); if (m) toast(state, m); return;
  }
  if (L.buyBedBtn && x >= L.buyBedBtn.x && x < L.buyBedBtn.x + L.buyBedBtn.w && y >= L.buyBedBtn.y && y < L.buyBedBtn.y + L.buyBedBtn.h) {
    const m = buyBed(state); if (m) toast(state, m); return;
  }
  if (L.compostBtn && x >= L.compostBtn.x && x < L.compostBtn.x + L.compostBtn.w && y >= L.compostBtn.y && y < L.compostBtn.y + L.compostBtn.h) {
    const b = state.hoverBed;
    if (b >= 0) { const m = applyCompost(state, b); if (m) toast(state, m); }
    else toast(state, 'Arahkan ke bedengan kosong dulu, lalu tabur kompos.');
    return;
  }
  // bedengan
  const b = bedAt(state, x, y);
  if (b >= 0) {
    const bed = state.beds[b];
    let msg = null;
    if (bed.pest && state.tool === 'tangan') msg = shooPest(state, b);
    else if (state.tool === 'sekop') msg = plantSeed(state, b);
    else if (state.tool === 'kaleng') msg = waterBed(state, b);
    else if (state.tool === 'keranjang') msg = harvestBed(state, b);
    else if (state.tool === 'tangan') {
      if (bed.pest) msg = shooPest(state, b);
      else if (bed.crop) msg = `${bed.crop} — tahap ${['kecambah', 'muda', 'semak', 'matang'][Math.max(0, stageOf(bed))]}${bed.moisture ? ', tanah lembap' : ', tanah kering'}.`;
      else msg = 'Bedengan kosong. Pilih benih, lalu tanam dengan sekop.';
    }
    if (msg) { toast(state, msg); log(state, msg); }
    return;
  }
}
}
