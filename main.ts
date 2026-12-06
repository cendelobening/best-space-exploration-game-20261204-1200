// Starfall Survey — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes the dossier.json the judge reads, using the kit's
// vendored buildDossier. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The grader runs this program twice and both runs must write the same bytes.

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory tree of plain files, refusing symlinks outright. */
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    // Hidden files (editor state, .DS_Store) are not part of the entry.
    if (entry.name.startsWith('.')) continue;
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`refusing to copy a symbolic link: ${src}`);
    if (entry.isDirectory()) copyTree(src, dst);
    else if (entry.isFile()) copyFileSync(src, dst);
  }
}

/** A readable list of what is wrong with the output tree, for stderr. */
function describeProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`screenshots/ holds ${shots.length} images (max ${DOSSIER_MAX_IMAGES})`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is ${bytes} bytes (max ${DOSSIER_MAX_BYTES})`);
    }
  }
  if (existsSync(gameDir)) {
    let entries = 0;
    let bytes = 0;
    const walk = (d: string): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        entries += 1;
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) bytes += lstatSync(p).size;
      }
    };
    walk(gameDir);
    if (entries > 993) problems.push(`game/ holds ${entries} entries (max 993)`);
    if (bytes > 48 * 1024 * 1024) problems.push(`game/ is ${bytes} bytes (max 48 MiB)`);
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
}

try {
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  // Prove the hand-in is complete before reporting success: the dossier
  // must exist on disk and hold more than an empty document.
  const written = statSync(dossierPath).size;
  if (written < 100) throw new Error(`dossier.json written but only ${written} bytes`);
  const shots = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length
    : 0;
  console.log(`main.ts: wrote ${dossierPath} (${written} bytes) with ${shots} screenshots`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = describeProblems(outDir);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry.');
  for (const p of problems) console.error(`  ${p}`);
  console.error(`  (buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
