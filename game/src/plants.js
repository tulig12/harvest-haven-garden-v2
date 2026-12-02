// plants.js — menggambar setiap tanaman di tiap tahap tumbuh, murni dengan canvas.
// Tiap jenis dikenali dari bentuknya: wortel berumbi oranye, tomat berbuah merah,
// stroberi berbintik, jagung menjulang, labu membulat, selada mengembang.

import { cropById } from './data.js';

// Gambar satu tanaman di (x, y) = pangkal batang di tanah, tinggi kira-kira h px.
export function drawCrop(ctx, cropId, stage, x, y, h, t) {
  const crop = cropById(cropId);
  if (!crop) return;
  const sway = Math.sin(t / 700 + x * 0.05) * 1.5;
  ctx.save();
  ctx.translate(x + sway, y);
  if (stage === 0) { drawSprout(ctx, h); }
  else if (stage === 1) { drawYoung(ctx, crop, h); }
  else if (stage === 2) { drawBush(ctx, crop, h); }
  else { drawMature(ctx, crop, h); }
  ctx.restore();
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, h, color = '#3d7a2e') {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, h * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(2, -h * 0.5, 0, -h);
  ctx.stroke();
}

function drawSprout(ctx, h) {
  ctx.strokeStyle = '#4c8a35';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.45); ctx.stroke();
  leaf(ctx, 0, -h * 0.45, h * 0.5, -0.7, '#69b455');
  leaf(ctx, 0, -h * 0.45, h * 0.5, 0.7, '#7ec850');
}

function drawYoung(ctx, crop, h) {
  stem(ctx, h * 0.7);
  for (const [ang, len] of [[-0.9, 0.55], [-0.35, 0.7], [0.35, 0.7], [0.9, 0.55]]) {
    leaf(ctx, 0, -h * 0.55, h * len, ang, crop.leaf);
  }
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.arc(0, -h * 0.75, h * 0.16, 0, Math.PI * 2); ctx.fill();
}

function drawBush(ctx, crop, h) {
  stem(ctx, h * 0.85);
  for (let i = 0; i < 6; i++) {
    const ang = -1.2 + i * 0.48;
    leaf(ctx, 0, -h * (0.5 + (i % 2) * 0.2), h * 0.62, ang, i % 2 ? crop.leaf : '#57a047');
  }
  // kuncup bunga putih/kuning — janji buah
  ctx.fillStyle = crop.id === 'stroberi' ? '#fff' : '#ffe98a';
  for (const [dx, dy] of [[-h * 0.2, -h * 0.85], [h * 0.18, -h * 0.95], [0, -h * 0.7]]) {
    ctx.beginPath(); ctx.arc(dx, dy, h * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMature(ctx, crop, h) {
  if (crop.id === 'wortel') {
    stem(ctx, h * 0.6);
    for (const a of [-0.8, -0.3, 0.3, 0.8]) leaf(ctx, 0, -h * 0.45, h * 0.55, a, crop.leaf);
    // bahu umbi oranye menyembul dari tanah
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(-h * 0.14, -h * 0.04, h * 0.11, h * 0.09, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(h * 0.14, -h * 0.02, h * 0.11, h * 0.09, 0.3, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (crop.id === 'jagung') {
    ctx.strokeStyle = '#4c8a35'; ctx.lineWidth = Math.max(3, h * 0.07);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 1.05); ctx.stroke();
    for (let i = 0; i < 4; i++) leaf(ctx, 0, -h * (0.35 + i * 0.2), h * 0.6, i % 2 ? 0.9 : -0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(h * 0.1, -h * 0.62, h * 0.12, h * 0.24, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    for (let i = 0; i < 3; i++) { ctx.fillRect(h * 0.02 + i * 2, -h * 0.78 + i * 5, 2, 2); }
    return;
  }
  if (crop.id === 'labu') {
    stem(ctx, h * 0.5);
    for (const a of [-1, -0.4, 0.4, 1]) leaf(ctx, 0, -h * 0.35, h * 0.6, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.06, h * 0.34, h * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.06, h * 0.2, h * 0.26, 0, -1.2, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -h * 0.06, h * 0.2, h * 0.26, 0, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke();
    ctx.fillStyle = '#7a4a12'; ctx.fillRect(-2, -h * 0.34, 4, h * 0.1);
    return;
  }
  if (crop.id === 'selada') {
    for (let i = 0; i < 5; i++) {
      const ang = -1.1 + i * 0.55;
      leaf(ctx, 0, -h * 0.2, h * 0.75, ang, i % 2 ? '#8ccb6a' : crop.leaf);
    }
    ctx.fillStyle = '#c9ec9a';
    ctx.beginPath(); ctx.arc(0, -h * 0.28, h * 0.2, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // tomat & stroberi: semak berbuah
  stem(ctx, h * 0.8);
  for (let i = 0; i < 6; i++) {
    const ang = -1.2 + i * 0.48;
    leaf(ctx, 0, -h * (0.5 + (i % 2) * 0.18), h * 0.6, ang, i % 2 ? crop.leaf : '#4e9a3d');
  }
  ctx.fillStyle = crop.fruit;
  const fruits = crop.id === 'stroberi'
    ? [[-h * 0.22, -h * 0.55, 0.13], [h * 0.2, -h * 0.7, 0.12], [0, -h * 0.42, 0.14], [-h * 0.05, -h * 0.85, 0.11]]
    : [[-h * 0.24, -h * 0.6, 0.17], [h * 0.22, -h * 0.75, 0.16], [0, -h * 0.45, 0.18], [h * 0.05, -h * 0.92, 0.13]];
  for (const [dx, dy, r] of fruits) {
    ctx.beginPath(); ctx.arc(dx, dy, h * r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(dx - h * r * 0.3, dy - h * r * 0.3, h * r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
  }
}

// Kaleng penyiram, digambar di tangan kursor (dan di tombol alat).
export function drawWateringCan(ctx, x, y, s, tilt = -0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.fillStyle = '#5b8fd6';
  ctx.beginPath(); ctx.roundRect(-16, -12, 34, 24, 6); ctx.fill();
  ctx.fillStyle = '#4a7cc0';
  ctx.beginPath(); ctx.roundRect(-16, -12, 34, 7, 3); ctx.fill();
  ctx.strokeStyle = '#3d6aa8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(18, -6); ctx.lineTo(34, 2); ctx.stroke();
  ctx.fillStyle = '#7fb0e8';
  ctx.beginPath(); ctx.arc(36, 4, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3d6aa8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-20, 0, 9, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#2f5b8f';
  ctx.fillRect(-14, -16, 10, 5);
  ctx.restore();
}

// Tetesan air saat menyiram.
export function drawDroplets(ctx, x, y, t) {
  ctx.fillStyle = 'rgba(90,160,230,0.85)';
  for (let i = 0; i < 5; i++) {
    const dy = ((t / 18 + i * 13) % 34);
    const dx = Math.sin((t / 90 + i) * 2) * 4 + (i - 2) * 7;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
