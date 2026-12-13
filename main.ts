// Emberfall Tactics hand-in: copy game/ + screenshots/ to the output
// directory and write dossier.json with the kit's buildDossier.

import { chmodSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function futureRealPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return join(futureRealPath(dirname(path)), basename(path));
  }
}

const actualOutput = futureRealPath(output);
for (const source of ['game', 'screenshots']) {
  const protectedPath = realpathSync(join(root, source));
  if (actualOutput === protectedPath || actualOutput.startsWith(protectedPath + sep)) {
    throw new Error('Output must be outside game/ and screenshots/.');
  }
}
if (actualOutput === realpathSync(root)) throw new Error('Output cannot be the repository root.');

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true, mode: 0o755 });
  chmodSync(to, 0o755);
  for (const name of readdirSync(from).sort()) {
    const source = join(from, name);
    const target = join(to, name);
    const stat = lstatSync(source);
    if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(name)) throw new Error(`Invalid output name: ${name}`);
    if (stat.isDirectory()) {
      copyTree(source, target);
    } else if (stat.isFile()) {
      writeFileSync(target, readFileSync(source), { mode: 0o644 });
      chmodSync(target, 0o644);
    } else {
      throw new Error('Only regular files and directories may be shipped.');
    }
  }
}

const shots = readdirSync(join(root, 'screenshots')).filter((name) => /\.(jpg|jpeg|png)$/i.test(name));
if (shots.length < 3 || shots.length > 4) throw new Error('Expected three or four screenshots.');

mkdirSync(output, { recursive: true, mode: 0o755 });
copyTree(join(root, 'game'), join(output, 'game'));
copyTree(join(root, 'screenshots'), join(output, 'screenshots'));

const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (dossier.length > 1572864) throw new Error('Dossier exceeds 1.5 MiB.');
writeFileSync(join(output, 'dossier.json'), dossier, { mode: 0o644 });
chmodSync(join(output, 'dossier.json'), 0o644);
console.log('Emberfall Tactics handed in: game/, screenshots/, dossier.json');
