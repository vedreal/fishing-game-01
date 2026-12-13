// Lanternwater hand-in program (Node 22, standard library only).
//
// The game lives beside this file: game/ is plain static files a desktop
// browser plays offline (index.html plus its ES modules, no library, no
// network request), and screenshots/ holds four real renders of it.
// This program copies both folders to the output directory and writes
// dossier.json there with the kit's vendored buildDossier, which is the
// summary the judge reads. It writes the same bytes on every run: no
// clock, no randomness, no environment value reaches the output except
// MAKEFUN_OUTPUT_DIR, which only chooses where the bytes land.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts        (play it locally in a browser)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so a local run refuses exactly what the gate
// would refuse: four screenshots of at most 256 KiB, a game tree of at
// most 993 entries and 48 MiB, and a 160 KiB dossier text.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): number {
  const from = join(here, name);
  if (!existsSync(from)) return 0;
  cpSync(from, join(out, name), { recursive: true });
  let files = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else if (entry.isFile()) files++;
    }
  };
  walk(from);
  return files;
}

function totalBytes(dir: string): number {
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) bytes += totalBytes(path);
    else if (entry.isFile()) bytes += statSync(path).size;
  }
  return bytes;
}

mkdirSync(out, { recursive: true });
const gameFiles = copyTree('game');
const shotFiles = copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const dossierBytes = typeof dossier === 'string' ? Buffer.byteLength(dossier) : dossier.length;
  console.log(
    `lanternwater: ${gameFiles} game files (${totalBytes(join(out, 'game'))} bytes), ` +
    `${shotFiles} screenshots, dossier.json ${dossierBytes} bytes -> ${out}`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`lanternwater: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
