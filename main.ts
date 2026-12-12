// Lanternfall — Deck of the Drowned Bell.
// Hand-in program for the make.fun best roguelike deckbuilder bounty
// (Node 22, standard library only, no network, deterministic).
//
// The game itself is the static site under game/ (index.html + ES modules,
// playable offline in desktop Chrome with keyboard and mouse). This program
// copies game/ and screenshots/ from beside this file into the output
// directory (/output in the grader; MAKEFUN_OUTPUT_DIR stands in for it
// locally) and writes dossier.json there with buildDossier from the
// vendored make.fun library, unchanged from the competition kit.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open http://localhost:8080)
// Screenshots:  /?shot=cover  /?shot=map  /?shot=reward  /?shot=boss
//
// The hand-in is byte-for-byte deterministic: the same repository always
// writes the same /output, with no clock, randomness or network involved.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly here, where the maker can read it, rather than in the grader:
// the gate wants game/index.html plus 3-4 screenshots (cover first by name).
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing — nothing to hand in');
}
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ holds ${shots.length} images; the bounty wants 3 or 4`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(
  `Lanternfall handed in: game/ + ${shots.length} screenshots (${shots.join(', ')})`
  + ` -> dossier.json (${Buffer.byteLength(dossier)} bytes)`,
);
