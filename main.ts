// main.ts — hands Lantern Labyrinth in: copies the static game under
// game/ and its screenshots to the output directory, then writes
// dossier.json with make.fun's vendored library, unchanged, so the
// gate's rebuild matches byte for byte.
// Locally: MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror the gate's caps: 160 KiB dossier text, 4 screenshots of
// 256 KiB, game/ within 993 entries / 48 MiB / 1000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

if (!existsSync(join(root, 'game', 'index.html'))) {
  throw new Error('game/index.html missing beside main.ts');
}
mkdirSync(destination, { recursive: true });
cpSync(join(root, 'game'), join(destination, 'game'), { recursive: true });
mkdirSync(join(destination, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(destination, 'screenshots'), { recursive: true });
}

import { readdirSync } from 'node:fs';
const shotNames = readdirSync(join(destination, 'screenshots'))
  .filter((name) => !name.startsWith('.'));
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error('screenshots/ must hold 3 or 4 images, found ' + shotNames.length);
}
try {
  const text = buildDossier(destination, caps);
  writeFileSync(join(destination, 'dossier.json'), text);
  console.log('dossier.json: ' + text.length + ' bytes');
} catch (problem) {
  if (problem instanceof DossierError) {
    console.error('dossier refused: ' + problem.message);
    process.exitCode = 1;
  } else {
    throw problem;
  }
}
