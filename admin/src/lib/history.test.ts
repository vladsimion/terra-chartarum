import { describe, expect, it } from 'vitest';
import { LOG_FORMAT, historyFor, parseGitLog } from './history';

// What `git log --name-only --format=<LOG_FORMAT>` prints: a record separator,
// the commit's fields split by unit separators, then the paths it touched.
const RS = '\x1e';
const US = '\x1f';
const LOG = [
  `${RS}c3${US}2026-12-21${US}Vlad${US}Withdraw essay maps-that-age: rights query\n\n`,
  'src/content/essays/maps-that-age.mdx\n',
  `${RS}c2${US}2026-12-20${US}Vlad${US}Move maps to YAML\n\n`,
  'data/maps/ortelius-1570.yaml\n',
  'data/maps/mercator-1569.yaml\n',
  'data/editorial/maps-that-age/manifest.json\n',
  `${RS}c1${US}2026-12-01${US}Vlad${US}Merge without files\n`,
].join('');

describe('parseGitLog', () => {
  it('indexes each commit under every path it touched, newest first', () => {
    const byPath = parseGitLog(LOG);
    expect(byPath.get('data/maps/ortelius-1570.yaml')).toEqual([
      { hash: 'c2', date: '2026-12-20', author: 'Vlad', subject: 'Move maps to YAML' },
    ]);
    expect(byPath.get('src/content/essays/maps-that-age.mdx')?.[0].subject).toBe(
      'Withdraw essay maps-that-age: rights query',
    );
    expect([...byPath.keys()]).toHaveLength(4);
  });

  it('asks git for exactly the fields it parses', () => {
    expect(LOG_FORMAT).toBe('%x1e%H%x1f%ad%x1f%an%x1f%s');
  });
});

describe('historyFor', () => {
  it("merges a record's files into one list without repeating a commit", () => {
    const byPath = parseGitLog(LOG);
    const history = historyFor(byPath, [
      'src/content/essays/maps-that-age.mdx',
      'data/editorial/maps-that-age/manifest.json',
      null,
    ]);
    expect(history.map((commit) => commit.hash)).toEqual(['c3', 'c2']);
  });

  it('is empty for a record no commit touched', () => {
    expect(historyFor(parseGitLog(LOG), ['data/maps/unknown.yaml'])).toEqual([]);
  });
});
