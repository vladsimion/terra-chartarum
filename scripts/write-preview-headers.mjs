/**
 * Marks the private preview (editorial console D42, KAN-580) `noindex`, after
 * `SHOW_UNRELEASED=1 npm run build`. Cloudflare Access keeps people out; this
 * keeps the held essays out of search engines if Access were ever removed.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { showUnreleased } from './lib/essay-release.mjs';

const HEADERS = resolve(import.meta.dirname, '../dist/_headers');

if (!showUnreleased()) {
  console.error('This is not a preview build: set SHOW_UNRELEASED=1.');
  process.exit(1);
}
// The site has none today. If it gains one, merge the two instead of losing it.
if (existsSync(HEADERS)) {
  console.error('dist/_headers exists already; add the preview headers to it here.');
  process.exit(1);
}
writeFileSync(HEADERS, '/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n');
console.log('Wrote dist/_headers: the preview is noindex.');
