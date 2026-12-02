// render.js — menggambar seluruh layar di satu canvas 1280x480: bilah atas dengan
// kalender musim, bedengan sebagai bintang, panel kanan (alat, benih, panen, pasar),
// overlay laporan pagi, festival, dan layar akhir. Kursor alat digambar sendiri.

import { CROPS, SEASONS, TOOLS, FESTIVAL_DAY, FESTIVAL_COINS, FESTIVAL_HARVEST, BED_PRICE, cropById } from './data.js';
import { seasonOf, dayInSeason } from './state.js';
import { stageOf } from './logic.js';
import { drawCrop, drawWateringCan, drawDroplets } from './plants.js';

export const W = 1280, H = 480;

// Posisi semua elemen interaktif — dipakai juga oleh input.js.
export function layout(state) {
  const n = state.beds.length;
  const cols = n <= 6 ? 3 : 4;
  const bw = cols === 3 ? 256 : 192;
  const bh = 196;
  const beds = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    beds.push({ x: 16 + c * (bw + 8), y: 56 + r * (bh + 8), w: bw, h: bh });
  }
  const px = 832, pw = 432;
  const tools = TOOLS.map((t, i) => ({ x: px + i * 110, y: 56, w: 102, h: 40 }));
  const seeds = CROPS.map((c, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    return { id: c.id, name: c.name, x: px + col * 146, y: 108 + row * 52, w: 140, h: 46 };
  });
  const sellButtons = CROPS.map((c, i) => ({ id: c.id, x: px + 330, y: 216 + i * 0, w: 0, h: 0 }));
  return {
    beds, tools, seeds, sellButtons,
    panel: { x: px, y: 56, w: pw, h: 412 },
    sleepBtn: { x: px + 220, y: 424, w: 212, h: 44 },
    sellAllBtn: { x: px + 8, y: 246, w: 130, h: 26 },
    buyBedBtn: { x: px + 8, y: 424, w: 204, h: 44 },
    compostBtn: { x: px + 146, y: 246, w: 130, h: 26 },
    market: { x: px, y: 282, w: pw, h: 106 },
    harvest: { x: px, y: 210, w: pw, h: 66 },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function draw(state, t) {
  const canvas = state._canvas;
  const ctx = canvas.getContext('2d');
  const season = seasonOf(state);
  // langit / latar sesuai musim
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, season.sky);
  g.addColorStop(1, '#e9f5d8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, state, season, t);
  drawBeds(ctx, state, t);
  drawPanel(ctx, state, t);
  drawToast(ctx, state);
  if (state.report) drawReport(ctx, state);
  if (state.festival && !state.festivalShown && state.day === FESTIVAL_DAY + 1 && !state.report) drawFestival(ctx, state);
  if (state.gameOver) drawGameOver(ctx, state);
  drawCursor(ctx, state, t);
}

function drawTopBar(ctx, state, season, t) {
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(30, 23, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'HARVEST HAVEN', 48, 24, 19, '#fff', '800');
  text(ctx, 'Kebun Nenek Sari', 196, 25, 12, '#cfe8b8', '500');
  // kalender musim: 4 blok + titik hari
  let cx = 340;
  for (const s of SEASONS) {
    const active = s.id === season.id;
    ctx.fillStyle = active ? s.color : 'rgba(255,255,255,0.16)';
    rr(ctx, cx, 8, 108, 30, 7); ctx.fill();
    text(ctx, s.short, cx + 54, 18, 11, active ? '#20301c' : '#dfeeda', '800', 'center');
    for (let d = 0; d < s.days; d++) {
      const done = seasonOfDayIndex(state, s.id) > d;
      ctx.fillStyle = done ? '#fff' : 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(cx + 14 + d * 15, 32, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    cx += 114;
  }
  text(ctx, `Hari ${state.day} / 24`, 806, 24, 14, '#fff', '700');
  // koin
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(920, 23, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d1f'; ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('K', 920, 24);
  text(ctx, `${state.coins}`, 936, 24, 16, '#ffd76a', '800');
  // target festival
  const prog = Math.min(1, state.totalHarvested / FESTIVAL_HARVEST);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 1000, 15, 120, 16, 8); ctx.fill();
  ctx.fillStyle = '#7ec850';
  rr(ctx, 1000, 15, 120 * prog, 16, 8); ctx.fill();
  text(ctx, `Festival: ${state.totalHarvested}/${FESTIVAL_HARVEST} panen`, 1126, 24, 11, '#eaf7dc', '600');
}

function seasonOfDayIndex(state, seasonId) {
  let d = state.day;
  for (const s of SEASONS) {
    if (s.id === seasonId) return Math.min(s.days, d);
    d -= s.days;
  }
  return 0;
}

function drawBeds(ctx, state, t) {
  const L = layout(state);
  state.beds.forEach((bed, i) => {
    const b = L.beds[i];
    const hover = state.hoverBed === i;
    // bingkai kayu
    ctx.fillStyle = '#8a5a2b';
    rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 10); ctx.fill();
    ctx.fillStyle = '#a9743c';
    rr(ctx, b.x - 4, b.y - 4, b.w + 8, 10, 5); ctx.fill();
    // tanah: gelap bila lembap, terang bila kering
    ctx.fillStyle = bed.moisture ? '#4a3220' : '#7a5230';
    if (bed.composted) ctx.fillStyle = bed.moisture ? '#3a2a18' : '#5d3f22';
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    // garis garu tanah
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + 40 + r * 46); ctx.lineTo(b.x + b.w - 10, b.y + 34 + r * 46); ctx.stroke();
    }
    if (hover) {
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
      rr(ctx, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 8); ctx.stroke();
    }
    if (!bed.crop) {
      text(ctx, bed.composted ? '✦ tanah subur — siap ditanam' : 'Bedengan kosong — pilih benih, tanam!', b.x + b.w / 2, b.y + b.h / 2, 13, 'rgba(255,255,255,0.75)', '600', 'center');
      text(ctx, `Bedengan ${i + 1}`, b.x + 10, b.y + 16, 11, 'rgba(255,255,255,0.55)', '600');
      return;
    }
    const crop = cropById(bed.crop);
    const stage = stageOf(bed);
    // tiga tanaman per bedengan
    const h = b.h * 0.52;
    const ys = b.y + b.h - 34;
    const xs = [b.x + b.w * 0.24, b.x + b.w * 0.5, b.x + b.w * 0.76];
    for (let k = 0; k < 3; k++) drawCrop(ctx, bed.crop, stage, xs[k], ys, h * (0.9 + k * 0.08), t + k * 300);
    if (bed.withered) {
      ctx.fillStyle = 'rgba(90,70,50,0.45)';
      rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
      text(ctx, '🥀 LAYU', b.x + b.w / 2, b.y + 26, 15, '#fff', '800', 'center');
    }
    // label tanaman + tahap
    const stageName = ['Kecambah', 'Daun muda', 'Semak berbunga', 'SIAP PANEN!'][stage];
    text(ctx, `${crop.name} — ${stageName}`, b.x + 10, b.y + 16, 12, '#fff', '700');
    // pip pertumbuhan
    const need = Math.max(1, crop.growDays - (bed.composted ? 1 : 0));
    for (let p = 0; p < need; p++) {
      ctx.fillStyle = p < bed.growth ? '#7ec850' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(b.x + b.w - 14 - p * 14, b.y + 16, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    if (bed.moisture) {
      ctx.fillStyle = '#6db3e8';
      ctx.beginPath(); ctx.arc(b.x + 14, b.y + b.h - 14, 5, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'lembap', b.x + 24, b.y + b.h - 14, 10, '#bfe0ff', '600');
    }
    if (bed.composted) text(ctx, '✦ kompos', b.x + b.w - 10, b.y + b.h - 14, 10, '#ffe98a', '700', 'right');
    if (bed.pest) {
      ctx.fillStyle = '#e83a4e';
      ctx.beginPath(); ctx.arc(b.x + b.w - 18, b.y + 40, 13, 0, Math.PI * 2); ctx.fill();
      text(ctx, '!', b.x + b.w - 18, b.y + 41, 16, '#fff', '800', 'center');
      // ulat hijau
      ctx.fillStyle = '#69b455';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(b.x + b.w - 60 + k * 9, b.y + b.h - 26, 6, 0, Math.PI * 2); ctx.fill(); }
      text(ctx, 'ULAT! Usir (4)', b.x + b.w / 2, b.y + b.h - 46, 12, '#ffd76a', '800', 'center');
    }
    if (stage === 3 && !bed.withered) {
      ctx.fillStyle = '#ffd76a';
      rr(ctx, b.x + b.w / 2 - 52, b.y + b.h - 30, 104, 20, 10); ctx.fill();
      text(ctx, '★ SIAP PANEN ★', b.x + b.w / 2, b.y + b.h - 19, 11, '#5a3d00', '800', 'center');
    }
  });
}

function drawPanel(ctx, state, t) {
  const L = layout(state);
  const px = 832;
  // alat
  text(ctx, 'ALAT  (1–4)', px, 52, 11, '#2f5233', '800');
  TOOLS.forEach((tool, i) => {
    const b = L.tools[i];
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#2f5233' : '#fff';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = active ? '#ffd76a' : '#b9c9a8'; ctx.lineWidth = active ? 3 : 1.5;
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    if (tool.id === 'kaleng') drawWateringCan(ctx, b.x + 18, b.y + 20, 0.55, -0.4);
    if (tool.id === 'sekop') { ctx.strokeStyle = active ? '#fff' : '#5a4632'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x + 14, b.y + 30); ctx.lineTo(b.x + 24, b.y + 12); ctx.stroke(); ctx.fillStyle = '#8a8f96'; ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 12, 5, 8, 0.5, 0, Math.PI * 2); ctx.fill(); }
    if (tool.id === 'keranjang') { ctx.fillStyle = '#b07a3e'; ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + 16); ctx.lineTo(b.x + 28, b.y + 16); ctx.lineTo(b.x + 25, b.y + 32); ctx.lineTo(b.x + 13, b.y + 32); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(b.x + 19, b.y + 16, 7, Math.PI, 0); ctx.stroke(); }
    if (tool.id === 'tangan') { ctx.fillStyle = active ? '#ffd76a' : '#e8a87c'; ctx.beginPath(); ctx.arc(b.x + 19, b.y + 20, 8, 0, Math.PI * 2); ctx.fill(); }
    text(ctx, tool.name, b.x + 36, b.y + 21, 12, active ? '#fff' : '#2f5233', '700');
  });
  // benih
  text(ctx, 'TOKO BENIH — klik untuk beli', px, 104, 11, '#2f5233', '800');
  CROPS.forEach((c, i) => {
    const s = L.seeds[i];
    const sel = state.selectedSeed === c.id;
    const n = state.seeds[c.id] ?? 0;
    ctx.fillStyle = sel ? '#fff7d6' : '#fff';
    rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#e8a100' : '#c9d6b8'; ctx.lineWidth = sel ? 2.5 : 1;
    rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.stroke();
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(s.x + 14, s.y + 14, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.name, s.x + 26, s.y + 14, 12, '#2f5233', '700');
    text(ctx, `${c.growDays} hari`, s.x + s.w - 8, s.y + 14, 10, '#7a8a6a', '600', 'right');
    text(ctx, `x${n}  •  ${c.seed} koin`, s.x + 8, s.y + 33, 11, n > 0 ? '#2f5233' : '#c0392b', '600');
    const season = seasonOf(state);
    if (!c.seasons.includes(season.id)) text(ctx, '✕ musim ini', s.x + s.w - 8, s.y + 33, 10, '#c0392b', '700', 'right');
  });
  // panen
  text(ctx, 'KERANJANG PANEN', px, 206, 11, '#2f5233', '800');
  const items = CROPS.filter((c) => (state.harvest[c.id] ?? 0) > 0);
  if (!items.length) text(ctx, 'Masih kosong — panen tanaman matang.', px + 4, 230, 12, '#5a6a4a', '500');
  else {
    let hx = px + 4;
    for (const c of items) {
      const n = state.harvest[c.id];
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(hx + 8, 230, 7, 0, Math.PI * 2); ctx.fill();
      text(ctx, `${c.name} x${n} @${state.prices[c.id]}`, hx + 20, 230, 12, '#2f5233', '700');
      hx += 20 + ctx.measureText(`${c.name} x${n} @${state.prices[c.id]}`).width + 22;
    }
  }
  ctx.fillStyle = '#2f5233';
  rr(ctx, L.sellAllBtn.x, L.sellAllBtn.y, L.sellAllBtn.w, L.sellAllBtn.h, 7); ctx.fill();
  text(ctx, 'Jual Semua  (S)', L.sellAllBtn.x + 65, L.sellAllBtn.y + 14, 12, '#fff', '700', 'center');
  ctx.fillStyle = '#7a5230';
  rr(ctx, L.compostBtn.x, L.compostBtn.y, L.compostBtn.w, L.compostBtn.h, 7); ctx.fill();
  text(ctx, `Kompos x${state.compost}  (C)`, L.compostBtn.x + 65, L.compostBtn.y + 14, 12, '#fff', '700', 'center');
  // pasar
  text(ctx, 'PASAR PAK DARMA — harga pagi ini', px, 282, 11, '#2f5233', '800');
  ctx.fillStyle = '#fff8e6';
  rr(ctx, px, 290, 432, 122, 8); ctx.fill();
  ctx.strokeStyle = '#e0c98f'; ctx.lineWidth = 1;
  rr(ctx, px, 290, 432, 122, 8); ctx.stroke();
  CROPS.forEach((c, i) => {
    const y = 304 + i * 19;
    const price = state.prices[c.id] ?? c.base;
    const prev = state.prevPrices[c.id];
    const arrow = prev === undefined ? '—' : price > prev ? '▲' : price < prev ? '▼' : '—';
    const col = prev === undefined ? '#7a8a6a' : price > prev ? '#2e7d32' : price < prev ? '#c0392b' : '#7a8a6a';
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(px + 14, y, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.name, px + 26, y, 12, '#2f5233', '600');
    text(ctx, `${price} koin`, px + 300, y, 12, '#2f5233', '700', 'right');
    text(ctx, arrow, px + 330, y, 12, col, '800');
    text(ctx, seasonOf(state).id === 'gugur' ? 'festival!' : '', px + 360, y, 11, '#d97b2f', '700');
  });
  // bawah: cuaca + tombol
  const season = seasonOf(state);
  text(ctx, `${season.name} • Hari ke-${dayInSeason(state)} dari ${season.days} • ${season.blurb}`, px, 420, 11, '#5a6a4a', '600');
  ctx.fillStyle = '#2f5233';
  rr(ctx, L.buyBedBtn.x, L.buyBedBtn.y, L.buyBedBtn.w, L.buyBedBtn.h, 9); ctx.fill();
  const nextBed = state.beds.length - 6;
  text(ctx, nextBed < BED_PRICE.length ? `+ Bedengan (${BED_PRICE[nextBed]} koin)` : 'Kebun penuh', L.buyBedBtn.x + 102, L.buyBedBtn.y + 23, 13, '#fff', '700', 'center');
  ctx.fillStyle = '#d97b2f';
  rr(ctx, L.sleepBtn.x, L.sleepBtn.y, L.sleepBtn.w, L.sleepBtn.h, 9); ctx.fill();
  text(ctx, '😴 Tidur — Hari Berikutnya', L.sleepBtn.x + 106, L.sleepBtn.y + 23, 13, '#fff', '800', 'center');
  // log singkat
  state.log.slice(0, 2).forEach((m, i) => text(ctx, m, px, 452 + i * 0, 11, '#5a6a4a', '500'));
  if (state.log[0]) text(ctx, state.log[0], px, 452, 11, '#5a6a4a', '500');
  if (state.log[1]) text(ctx, state.log[1], px, 466, 11, '#8a9a7a', '500');
}

function drawToast(ctx, state) {
  if (!state.toast || performance.now() > state.toastUntil) return;
  ctx.font = '700 14px system-ui, sans-serif';
  const w = ctx.measureText(state.toast).width + 28;
  ctx.fillStyle = 'rgba(32,48,28,0.92)';
  rr(ctx, (W - w) / 2, 52, w, 30, 15); ctx.fill();
  text(ctx, state.toast, W / 2, 68, 14, '#fff', '700', 'center');
}

function drawReport(ctx, state) {
  const r = state.report;
  ctx.fillStyle = 'rgba(20,30,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fffdf4';
  rr(ctx, 340, 90, 600, 300, 14); ctx.fill();
  ctx.strokeStyle = '#2f5233'; ctx.lineWidth = 3;
  rr(ctx, 340, 90, 600, 300, 14); ctx.stroke();
  text(ctx, `☀ Pagi Hari ${r.day} — ${r.weather === 'hujan' ? 'Hujan semalam' : 'Matahari pagi'}`, 640, 122, 20, '#2f5233', '800', 'center');
  text(ctx, r.rainTomorrow ? 'Ramalan: hujan besok — hemat air!' : 'Ramalan: besok cerah.', 640, 150, 13, '#7a8a6a', '600', 'center');
  r.events.forEach((e, i) => text(ctx, '• ' + e, 380, 186 + i * 26, 14, '#3a4a30', '600'));
  text(ctx, 'Klik di mana saja untuk mulai berkebun  →', 640, 356, 13, '#d97b2f', '700', 'center');
}

function drawFestival(ctx, state) {
  const f = state.festival;
  ctx.fillStyle = 'rgba(20,30,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff7d6';
  rr(ctx, 330, 80, 620, 320, 16); ctx.fill();
  ctx.strokeStyle = f.won ? '#2e7d32' : '#8a6d1f'; ctx.lineWidth = 4;
  rr(ctx, 330, 80, 620, 320, 16); ctx.stroke();
  text(ctx, '🎉 FESTIVAL PANEN 🎉', 640, 122, 26, '#2f5233', '800', 'center');
  if (f.won) {
    text(ctx, 'PITA BIRU DESA UNTUK MIRA!', 640, 164, 20, '#2e7d32', '800', 'center');
    text(ctx, 'Kebun Nenek Sari selamat — desa bersorak.', 640, 194, 14, '#3a4a30', '600', 'center');
  } else {
    text(ctx, 'Belum cukup untuk pita biru…', 640, 164, 20, '#8a5a2b', '800', 'center');
    text(ctx, `Target: ${FESTIVAL_COINS} koin atau ${FESTIVAL_HARVEST} panen. Musim dingin masih memberi waktu.`, 640, 194, 13, '#3a4a30', '600', 'center');
  }
  text(ctx, `Koin: ${f.coins}   •   Total panen: ${f.harvested}`, 640, 232, 15, '#2f5233', '700', 'center');
  text(ctx, 'Pak Darma: "Panenmu harum, Mira. Nenekmu pasti bangga."', 640, 268, 13, '#7a5a2b', '600', 'center');
  text(ctx, 'Klik untuk lanjut ke musim dingin  →', 640, 356, 13, '#d97b2f', '700', 'center');
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,18,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fffdf4';
  rr(ctx, 330, 90, 620, 300, 16); ctx.fill();
  ctx.strokeStyle = '#2f5233'; ctx.lineWidth = 3;
  rr(ctx, 330, 90, 620, 300, 16); ctx.stroke();
  text(ctx, state.won ? '🏆 KEBUN SELAMAT!' : '🌱 SETAHUN BERKEBUN', 640, 132, 26, '#2f5233', '800', 'center');
  text(ctx, state.won
    ? 'Pita biru tergantung di gubuk. Surat Nenek Sari terjawab: kebun ini hidup lagi.'
    : 'Musim berganti, tanah beristirahat. Tahun depan, kebun ini akan lebih subur.',
  640, 172, 14, '#3a4a30', '600', 'center');
  text(ctx, `Koin akhir: ${state.coins}   •   Panen: ${state.totalHarvested}   •   Pendapatan: ${state.totalEarned}`, 640, 214, 15, '#2f5233', '700', 'center');
  text(ctx, 'Terima kasih sudah berkebun di Lembah Embun.', 640, 250, 13, '#7a8a6a', '600', 'center');
  text(ctx, 'Tekan R untuk main lagi', 640, 330, 15, '#d97b2f', '800', 'center');
}

function drawCursor(ctx, state, t) {
  if (!state.mouse.inside || state.report || state.gameOver) return;
  if (state.festival && !state.festivalShown && state.day === FESTIVAL_DAY + 1) return;
  const { x, y } = state.mouse;
  ctx.save();
  if (state.tool === 'kaleng') {
    drawWateringCan(ctx, x + 6, y - 6, 0.9, -0.45);
    if (state.hoverBed >= 0) drawDroplets(ctx, x + 34, y + 8, t);
  } else if (state.tool === 'sekop') {
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x + 12, y - 12); ctx.stroke();
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath(); ctx.ellipse(x + 14, y - 14, 6, 9, 0.6, 0, Math.PI * 2); ctx.fill();
    const c = cropById(state.selectedSeed);
    if (c) { ctx.fillStyle = c.fruit; ctx.beginPath(); ctx.arc(x + 22, y + 8, 5, 0, Math.PI * 2); ctx.fill(); text(ctx, c.name, x + 30, y + 9, 11, '#2f5233', '700'); }
  } else if (state.tool === 'keranjang') {
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath(); ctx.moveTo(x - 12, y - 4); ctx.lineTo(x + 14, y - 4); ctx.lineTo(x + 10, y + 14); ctx.lineTo(x - 8, y + 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x + 1, y - 4, 9, Math.PI, 0); ctx.stroke();
  } else {
    ctx.fillStyle = '#e8a87c';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7c9a0';
    ctx.beginPath(); ctx.arc(x, y + 2, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
