import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadHistory, loadIndex } from './load';

// The console index is read from the repository with the site's own loaders
// (task 2.1). These tests run it on the real records.
const ROOT = resolve(import.meta.dirname, '../../..');
const files = (dir: string, pattern: RegExp) =>
  readdirSync(resolve(ROOT, dir)).filter((file) => pattern.test(file));

describe('loadIndex', async () => {
  const index = await loadIndex(new Date('2026-12-21T12:00:00'));

  it('has every map record', () => {
    expect(index.maps).toHaveLength(files('data/maps', /\.yaml$/).length);
    expect(index.maps.every((map) => map.state === 'live')).toBe(true);
  });

  it('has every written essay except the template, and every manifest', () => {
    const written = files('src/content/essays', /\.mdx?$/).filter(
      (file) => !file.startsWith('starter-example.'),
    );
    expect(index.essays.filter((essay) => essay.file !== null)).toHaveLength(written.length);
    const manifests = index.essays.filter((essay) => essay.manifest !== null);
    expect(manifests.length).toBe(
      readdirSync(resolve(ROOT, 'data/editorial'), { withFileTypes: true }).filter(
        (entry) =>
          entry.isDirectory() &&
          files(`data/editorial/${entry.name}`, /^manifest\.json$/).length === 1,
      ).length,
    );
  });

  it('gives every essay a stage, since every essay has a manifest', () => {
    expect(index.essays.filter((essay) => essay.stage === null)).toEqual([]);
  });

  it('has every programme, the seven rooms and the bibliography', () => {
    expect(index.programmes).toHaveLength(files('data/programmes', /\.yaml$/).length);
    expect(index.rooms.map((room) => room.slug)).toEqual([
      'earth',
      'map',
      'city',
      'border',
      'road',
      'archive',
      'theatre',
    ]);
    expect(index.bibliography.length).toBeGreaterThan(0);
  });
});

describe('loadHistory', () => {
  const history = loadHistory();

  it('indexes only record files', () => {
    const outside = [...history.byPath.keys()].filter(
      (path) => !/^(src\/content\/essays|data\/editorial|data\/maps|data\/programmes)\//.test(path),
    );
    expect(outside).toEqual([]);
  });

  it('finds the last commit that touched each programme, as git reports it', () => {
    // CI checks out one commit, so ask git rather than assume a history.
    for (const file of files('data/programmes', /\.yaml$/)) {
      const path = `data/programmes/${file}`;
      const last = execFileSync('git', ['log', '-1', '--format=%H', '--', path], {
        cwd: ROOT,
        encoding: 'utf8',
      }).trim();
      expect(history.byPath.get(path)?.[0]?.hash ?? '').toBe(last);
    }
  });
});
