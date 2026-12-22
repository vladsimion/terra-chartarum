// Asserts that no editorial console file reached the public build (KAN-577).
// Runs after `astro build` as part of `npm run build`.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { consoleLeaks } from './lib/console-isolation.mjs';

const DIST = resolve(import.meta.dirname, '../dist');

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = resolve(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

if (!existsSync(DIST)) {
  console.error('Console isolation: dist/ is missing; run the production build first.');
  process.exit(1);
}

const files = walk(DIST).map((path) => ({
  path: relative(DIST, path).split('\\').join('/'),
  // Only text can carry the marker; skip images, fonts and tiles.
  content: /\.(html|js|mjs|json|xml|txt|css)$/.test(path) ? readFileSync(path, 'utf8') : '',
}));
const leaks = consoleLeaks(files);
if (leaks.length) {
  console.error(`Console isolation failed (${leaks.length}):\n${leaks.join('\n')}`);
  process.exit(1);
}
console.log(
  `Console isolation passed: none of ${files.length} public files comes from the console.`,
);
