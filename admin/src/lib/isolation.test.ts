import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONSOLE_MARKER, consoleLeaks } from '../../../scripts/lib/console-isolation.mjs';

describe('consoleLeaks', () => {
  it('passes a public build with no console page', () => {
    expect(
      consoleLeaks([
        { path: 'index.html', content: '<meta name="generator" content="Astro v4">' },
        { path: 'essays/speculum/index.html', content: '<h1>Speculum</h1>' },
      ]),
    ).toEqual([]);
  });

  it('refuses a page carrying the console marker, or anything under admin/', () => {
    expect(
      consoleLeaks([
        {
          path: 'attention/index.html',
          content: `<meta name="generator" content="${CONSOLE_MARKER}">`,
        },
        { path: 'admin/robots.txt', content: '' },
      ]),
    ).toEqual([
      'dist/attention/index.html comes from the editorial console; it must not be public',
      'dist/admin/robots.txt comes from the editorial console; it must not be public',
    ]);
  });

  it('matches the marker every console page carries', () => {
    const layout = readFileSync(resolve(import.meta.dirname, '../layouts/Console.astro'), 'utf8');
    expect(layout).toContain(`<meta name="generator" content="${CONSOLE_MARKER}" />`);
  });
});
