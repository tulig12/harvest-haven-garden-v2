# Harvest Haven v2 — Kebun Nenek Sari

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tulig12/harvest-haven-garden-v2/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tulig12/harvest-haven-garden-v2/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Game berkebun 2D untuk bounty make.fun **best-gardening-game-20261201-2200** — "Make the best gardening game". Mira pulang ke Lembah Embun untuk menghidupkan lagi kebun neneknya, Sari, sebelum Festival Panen: tanam benih, siram bedengan, usir ulat, jual panen di pasar Pak Darma yang harganya bergerak tiap pagi, dan rebut pita biru desa.

## Cara bermain

- **Tanam** — pilih benih di toko, klik bedengan kosong dengan sekop (1). Tiap tanaman punya jadwal panen dan musimnya sendiri: wortel cepat, labu hanya mau tumbuh di musim gugur.
- **Siram** — kaleng siram (2) selalu terlihat di tangan. Tanah yang disiram menggelap; tanaman hanya tumbuh kalau tanahnya lembap saat hari berganti. Musim panas mengeringkan tanah semalam.
- **Panen & jual** — keranjang (3) memanen yang matang; jual ke pasar yang harganya naik-turun tiap hari, tertinggi di musim gugur.
- **Hari berganti** — tidur (Spasi) untuk ke pagi berikut: hujan menyiram gratis, ulat datang diam-diam (usir dengan tangan, 4), kompos dari sisa panen menyuburkan bedengan (C).
- **Tujuan** — kumpulkan 600 koin atau 24 panen sebelum Festival Panen di akhir musim gugur (hari 18).

## Menjalankan

```sh
node serve.ts
# buka http://localhost:8080 di desktop Chrome
```

Tanpa build step, tanpa network: semua art digambar dengan canvas, semua suara disintesis WebAudio. Progres tersimpan di localStorage.

## Struktur

- `game/index.html` — halaman game (canvas 1280×480)
- `game/src/data.js` — tanaman, musim, pasar, alat
- `game/src/state.js` — keadaan kebun + harga pasar
- `game/src/logic.js` — aturan main (tanam/siram/panen/tidur/cuaca/ulat/kompos)
- `game/src/plants.js` — gambar tanaman tiap tahap tumbuh
- `game/src/render.js` — gambar layar (kalender musim, bedengan, panel pasar)
- `game/src/input.js` — mouse + keyboard
- `game/src/shots.js` — adegan deterministik untuk screenshot (`?shot=cover&seed=1`)
- `game/src/audio.js` — suara WebAudio
- `game/src/rng.js` — acak deterministik
- `main.ts` — program penyerahan (menyalin game/ + screenshots/, menulis dossier.json)
- `shots.json` — daftar screenshot
