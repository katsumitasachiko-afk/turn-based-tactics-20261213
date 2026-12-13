// Hand-in script for Emberfall Tactics.
//
// Copies the playable game/ tree and the screenshots/ tree into the output
// directory (MAKEFUN_OUTPUT_DIR, default /output), then asks the kit's
// buildDossier to describe that output in dossier.json. Node standard
// library only; the repository is located from this file's own URL so the
// script works from any working directory.

import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// Resolve symlinks for the deepest existing ancestor, then re-attach the
// not-yet-created tail, so containment checks see the real destination.
function canonical(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return join(canonical(dirname(path)), basename(path));
  }
}

const realOutput = canonical(outputDir);
if (realOutput === realpathSync(repoRoot)) {
  throw new Error('Refusing to write the hand-in over the repository root.');
}
for (const shipped of ['game', 'screenshots']) {
  const source = realpathSync(join(repoRoot, shipped));
  if (realOutput === source || realOutput.startsWith(source + sep)) {
    throw new Error(`Output directory must not live inside ${shipped}/.`);
  }
}

const SAFE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;

// Recursive copy with fixed permissions: directories 0755, files 0644,
// entries visited in sorted order so two runs produce identical trees.
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  for (const name of readdirSync(from).sort()) {
    if (!SAFE_NAME.test(name)) throw new Error(`Unsafe file name: ${name}`);
    const source = join(from, name);
    const target = join(to, name);
    const info = lstatSync(source);
    if (info.isDirectory()) {
      copyTree(source, target);
    } else if (info.isFile()) {
      writeFileSync(target, readFileSync(source));
      chmodSync(target, 0o644);
    } else {
      throw new Error(`Only plain files and folders ship; found ${source}`);
    }
  }
}

const shotCount = readdirSync(join(repoRoot, 'screenshots'))
  .filter((name) => /\.(?:jpe?g|png)$/i.test(name)).length;
if (shotCount < 3 || shotCount > 4) {
  throw new Error(`Expected 3 or 4 screenshots, found ${shotCount}.`);
}

// The hand-in folder itself may already exist under another owner (the
// grader pre-creates it world-writable), so only ensure it is there and
// leave its own permissions untouched: retuning a folder we do not own
// is refused. Everything created inside it below is ours to set modes on.
mkdirSync(outputDir, { recursive: true });
copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (dossier.length > 1572864) throw new Error('dossier.json exceeds 1.5 MiB.');
writeFileSync(join(outputDir, 'dossier.json'), dossier);
chmodSync(join(outputDir, 'dossier.json'), 0o644);

console.log(`Emberfall Tactics: game/, screenshots/ and dossier.json written to ${outputDir}`);
