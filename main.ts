// main.ts — program penyerahan Harvest Haven v2 (Node 22, standard library saja).
// Menyalin game/ dan screenshots/ dari repo ke direktori output (/output di grader,
// MAKEFUN_OUTPUT_DIR di luar grader) lalu menulis /output/dossier.json dengan
// buildDossier dari ./vendor/makefun-game.ts. Jalankan:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
// Bersihkan dulu: tanpa ini, file yang sudah dihapus dari repo (mis. screenshot lama)
// akan tertinggal di direktori output dan ikut terserahkan / merusak determinisme.
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas yang sama dengan yang dipakai scorer: teks dossier, screenshot, dan game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json ditulis (${countFiles(join(out, 'game'))} file game, ${countShots(join(out, 'screenshots'))} screenshot).`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: dossier.json tidak ditulis — buildDossier menolak:');
  console.error(`  ${err.message}`);
  for (const line of quickRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// ---- pemeriksaan cepat saat buildDossier menolak (hanya untuk dibaca lokal) ----

function countFiles(dir: string): number {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    n += e.isDirectory() ? countFiles(join(dir, e.name)) : 1;
  }
  return n;
}

function countShots(dir: string): number {
  try {
    return readdirSync(dir).filter((f) => !f.startsWith('.')).length;
  } catch {
    return 0;
  }
}

/** Daftar singkat kemungkinan penyebab penolakan, supaya tidak menebak-nebak. */
function quickRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html hilang.');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ hilang.');
    return found;
  }
  const shots = readdirSync(shotsDir).filter((f) => !f.startsWith('.')).sort();
  if (shots.length === 0) found.push('screenshots/ kosong.');
  if (shots.length > 4) found.push(`screenshots/ berisi ${shots.length} file (maks 4).`);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > 262144) found.push(`screenshots/${name} ${size} byte (maks 262144).`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`screenshots/${name}: nama tidak valid.`);
  }
  return found;
}
