// Handing Twin Atlas in. Node 22 runs this file as-is; it uses only
// the standard library plus the vendored make.fun dossier builder.
//
// What it does, in order:
//   1. copies the playable static game (game/) into the output folder
//   2. copies the four screenshots beside it
//   3. builds dossier.json there, refusing loudly if a cap is broken
//
// Every path is resolved from this file's own location, so the
// working directory the grader starts in does not matter. The output
// folder comes from MAKEFUN_OUTPUT_DIR, defaulting to /output, and
// is created when missing but never deleted.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's ceilings, checked locally so a refusal is loud here
// instead of silent after submission.
const ceilings: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(sourceName: string): void {
  const from = join(root, sourceName);
  if (!existsSync(from)) return;
  cpSync(from, join(destination, sourceName), { recursive: true });
}

mkdirSync(destination, { recursive: true });
copyInto('game');
mkdirSync(join(destination, 'screenshots'), { recursive: true });
copyInto('screenshots');

try {
  const dossier = buildDossier(destination, ceilings);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log('dossier.json written: Twin Atlas is ready to hand in');
} catch (problem) {
  if (problem instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${problem.message}`);
    process.exitCode = 1;
  } else {
    throw problem;
  }
}
