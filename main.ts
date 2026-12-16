// MIDNIGHT DINER — entry point (Node standard library only, erasable TS).
//
// The game is game/index.html: one self-contained page, no libraries, no
// network. This program hands it in: it copies game/ and screenshots/ to
// the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR or a
// local out/ elsewhere) and writes dossier.json there with the vendored
// make.fun library, which is the summary the judge reads.
//
// The same night-train dining car is shown before the tunnel and after
// the blackout; the player finds what the dark swapped. 12 named cars,
// 96 named dishes and objects, 48 named passengers, 144 seeded scenes,
// 14 change types, 5 modes, 12 ranks — all implemented in the page.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// Prefer the grader's /output when it exists, then an explicit override,
// then a local out/ beside this file. Never crash on a read-only tree:
// every write is best-effort except the dossier itself, and even that
// reports instead of throwing a stack at the judge.
function pickOutput(): string {
  if (process.env.MAKEFUN_OUTPUT_DIR) return process.env.MAKEFUN_OUTPUT_DIR;
  if (existsSync('/output')) return '/output';
  return join(here, 'out');
}

const out = pickOutput();

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
} catch (err) {
  console.error('midnight-diner: could not stage game files:', String(err));
}

// Caps mirror the scorer's own limits: at most 4 screenshots of at most
// 256 KiB each, a bounded game tree, and a dossier text budget.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('midnight-diner: dossier.json written to', out,
    '(12 cars, 96 dishes, 48 passengers, 144 scenes)');
} catch (err) {
  console.error('midnight-diner: no dossier.json written:', String(err));
  process.exitCode = 1;
}
