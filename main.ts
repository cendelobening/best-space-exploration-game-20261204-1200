// main.ts — the hand-in program for the Halcyon Drift entry (Node 22, standard
// library only). It copies this repository's game/ and screenshots/ into the
// output directory and writes /output/dossier.json with the vendored make.fun
// library (vendor/makefun-game.ts). It runs twice and writes byte-identical
// output both times: fixed file order, no timestamps, no environment reads.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for a game entry: the dossier text is capped at
// 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most 993 entries
// and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // Fail fast, before copying anything, when a required part is missing:
  // a game with no index.html or no screenshots is not an entry.
  if (!existsSync(join(here, 'game', 'index.html'))) {
    console.error('main.ts: game/index.html is missing — nothing to hand in.');
    process.exitCode = 1;
    return;
  }
  if (!existsSync(join(here, 'screenshots'))) {
    console.error('main.ts: screenshots/ is missing — take 3 or 4 screenshots first.');
    process.exitCode = 1;
    return;
  }

  mkdirSync(out, { recursive: true });
  // Start from a clean output directory so a stale file can never leak in.
  rmSync(join(out, 'game'), { recursive: true, force: true });
  rmSync(join(out, 'screenshots'), { recursive: true, force: true });
  rmSync(join(out, 'dossier.json'), { force: true });

  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written — the dossier was refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }

  // Verify what was just written: the dossier must parse back as JSON, so a
  // truncated or corrupt write is caught here instead of at the grader.
  try {
    JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf-8'));
  } catch {
    console.error('main.ts: dossier.json was written but does not parse as JSON.');
    process.exitCode = 1;
    return;
  }
  console.log(`main.ts: wrote ${out}/dossier.json from game/ and screenshots/`);
}

handIn();
