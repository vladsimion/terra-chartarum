import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as prettier from 'prettier';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { changedLines, cleanText, editRecord, splitRecord, type FieldEdits } from './fields';

const ROOT = resolve(import.meta.dirname, '../../..');
const read = (dir: string) =>
  readdirSync(resolve(ROOT, dir))
    .filter((file) => /\.(mdx?|yaml)$/.test(file))
    .map((file) => ({ file, source: readFileSync(resolve(ROOT, dir, file), 'utf8') }));
const ESSAYS = read('src/content/essays');
const MAPS = read('data/maps');
const comments = (source: string) => source.split('\n').filter((line) => /^\s*#/.test(line));
const yamlOf = (kind: 'essay' | 'map', source: string) => parse(splitRecord(kind, source).yaml);
const formatted = async (kind: 'essay' | 'map', text: string) =>
  prettier.check(text, {
    parser: kind === 'essay' ? 'mdx' : 'yaml',
    singleQuote: true,
    printWidth: 100,
  });

const REASON =
  `rights query: the lender's "terms" # changed ${'and changed again '.repeat(12)}`.trim();
const EVERYTHING: FieldEdits = {
  releaseAt: '2027-01-07',
  targetRelease: null,
  withdrawn: { on: '2027-01-10', reason: REASON },
  room: 'earth',
  secondaryRooms: ['theatre', 'road'],
  roomAnchor: true,
};

describe('editRecord on every essay (task 3.2)', () => {
  it('has the 22 essays to run on', () => expect(ESSAYS.length).toBeGreaterThanOrEqual(22));

  it.each(ESSAYS)('$file: the body is unchanged byte for byte', async ({ source }) => {
    const edited = editRecord('essay', source, EVERYTHING);
    expect(splitRecord('essay', edited).tail).toBe(splitRecord('essay', source).tail);
    expect(comments(splitRecord('essay', edited).yaml)).toEqual(
      comments(splitRecord('essay', source).yaml),
    );
    const { targetRelease, ...rest } = yamlOf('essay', source);
    void targetRelease;
    const { targetRelease: _gone, ...wanted } = EVERYTHING;
    void _gone;
    const now = yamlOf('essay', edited);
    expect(now.secondaryRooms.sort()).toEqual(['road', 'theatre']);
    expect(now).toEqual({ ...rest, ...wanted, secondaryRooms: now.secondaryRooms });
    // CI runs Prettier over the commit, so an edit must be formatted already.
    const front = `${'---\n'}${splitRecord('essay', edited).yaml}---\n`;
    if (await formatted('essay', `---\n${splitRecord('essay', source).yaml}---\n`)) {
      expect(await formatted('essay', front)).toBe(true);
    }
  });

  it.each(ESSAYS)('$file: withdrawing and restoring returns the same file', ({ source: file }) => {
    // Whatever its state now: an essay may be withdrawn in the repository.
    const source = editRecord('essay', file, { withdrawn: null });
    const { releaseAt } = yamlOf('essay', source);
    const out = editRecord('essay', source, { withdrawn: { on: '2027-01-10', reason: 'x' } });
    expect(editRecord('essay', out, { withdrawn: null, releaseAt })).toBe(source);
  });
});

describe('editRecord on every map', () => {
  it.each(MAPS)('$file: changes only the named fields and keeps comments', async ({ source }) => {
    const before = yamlOf('map', source);
    const edits: FieldEdits = {
      ...EVERYTHING,
      essaySlug: 'dacia',
      relatedEssaySlugs: ['cartography', 'speculum'],
      bibliography: ['nuti-2003', 'a-new-key'],
    };
    const edited = editRecord('map', source, edits);
    expect(comments(edited)).toEqual(comments(source));
    const now = yamlOf('map', edited);
    for (const key of Object.keys(before)) {
      if (!(key in edits)) expect(now[key]).toEqual(before[key]);
    }
    const inline = (list: unknown[] = []) => list.filter((entry) => typeof entry === 'object');
    expect(inline(now.bibliography)).toEqual(inline(before.bibliography));
    expect(await formatted('map', edited)).toBe(true);
  });

  it('touches only the lines of a changed list (map-records spec)', () => {
    const { source } = MAPS.find(({ file }) => file === 'age-ort1-1570.yaml')!;
    const edited = editRecord('map', source, { secondaryRooms: ['theatre', 'city'] });
    expect(changedLines(source, edited)).toEqual([
      { sign: '-', text: '  - map' },
      { sign: '+', text: '  - city' },
    ]);
  });
});

describe('editRecord on every manifest and programme (KAN-579)', () => {
  const MANIFESTS = readdirSync(resolve(ROOT, 'data/editorial'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('wave-'))
    .map(({ name }) => ({
      name,
      source: readFileSync(resolve(ROOT, 'data/editorial', name, 'manifest.json'), 'utf8'),
    }));

  it.each(MANIFESTS)('$name: stage and deadline change, nothing else does', async ({ source }) => {
    const { stage } = JSON.parse(source);
    const due = { on: '2027-01-10', label: 'the "first" draft' };
    const { due: _due, ...rest } = JSON.parse(source);
    void _due;
    const edited = editRecord('manifest', source, { stage: 'outline', due });
    expect(JSON.parse(edited)).toEqual({ ...rest, stage: 'outline', due });
    expect(await prettier.check(edited, { parser: 'json', printWidth: 100 })).toBe(true);
    const without = editRecord('manifest', source, { due: null });
    expect(editRecord('manifest', edited, { stage, due: null })).toBe(without);
  });

  it('refuses a manifest laid out in another way', () => {
    expect(() => editRecord('manifest', '{"stage":"draft"}', { stage: 'build' })).toThrow(/hand/);
    expect(() =>
      editRecord('manifest', '{\n  "slug": "a",\n  "stage": "draft"\n}\n', { stage: 'build' }),
    ).toThrow(/hand/);
  });

  it.each(read('data/programmes'))('$file: parks and restarts', async ({ source }) => {
    const { restart_condition: _gone, ...before } = parse(source);
    void _gone;
    const parked = editRecord('programme', source, {
      state: 'parked',
      restart_condition: 'A reader is found: "soon".',
      dossier: before.dossier,
      jira_epic: before.jira_epic,
    });
    expect(parse(parked)).toEqual({
      ...before,
      state: 'parked',
      restart_condition: 'A reader is found: "soon".',
    });
    expect(comments(parked)).toEqual(comments(source));
    expect(await formatted('map', parked)).toBe(true);
    // An address or a ticket set again is written as it was.
    expect(changedLines(source, parked).some(({ text }) => /^(dossier|jira)/.test(text))).toBe(
      false,
    );
    const active = editRecord('programme', parked, { state: 'active', restart_condition: null });
    expect(parse(active)).toEqual({ ...before, state: 'active' });
  });

  it('adds a dossier and an epic to a concept', () => {
    expect(
      editRecord('programme', 'code: x\ntitle: X\nstate: concept\n', {
        state: 'registered',
        dossier: 'https://example.atlassian.net/wiki/pages/1',
        jira_epic: 'KAN-1',
      }),
    ).toBe(
      'code: x\ntitle: X\nstate: registered\ndossier: https://example.atlassian.net/wiki/pages/1\njira_epic: KAN-1\n',
    );
  });

  it.each(ESSAYS)('$file: the order changes on its own line', ({ source }) => {
    const edited = editRecord('essay', source, { order: 77 });
    expect(changedLines(source, edited)).toEqual([
      { sign: '-', text: `order: ${yamlOf('essay', source).order}` },
      { sign: '+', text: 'order: 77' },
    ]);
  });
});

describe('editRecord on awkward records', () => {
  const map = [
    'id: a',
    "releaseAt: '2026-01-01' # first public",
    'room: map',
    'roomAnchor: true # since 2026',
    'year: 1500',
    'essaySlug: x',
    'bibliography:',
    '  # the standard work',
    '  - one',
    '  - citation: Inline, 1900',
    '    year: 1900',
    '  - two # check the page',
    '# about the tags',
    'tags:',
    '  - room: not a field',
    '',
  ].join('\n');

  it('keeps comments beside and between the edited lines', () => {
    const edited = editRecord('map', map, {
      releaseAt: '2099-01-01',
      roomAnchor: false,
      bibliography: ['one', 'two', 'three'],
    });
    expect(edited).toContain("releaseAt: '2099-01-01' # first public\n");
    expect(edited).toContain('roomAnchor: false # since 2026\n');
    expect(edited).toContain('  - two # check the page\n  - three\n# about the tags\n');
  });

  it('refuses an edit that would lose a comment', () => {
    expect(() => editRecord('map', map, { bibliography: ['one'] })).toThrow(/lose a comment/);
  });

  it('removes a list with nothing left, and a headline with no comment', () => {
    const plain = 'id: a\nroom: map\nsecondaryRooms:\n  - city\nroomAnchor: true\ntitle: T\n';
    expect(editRecord('map', plain, { secondaryRooms: [], roomAnchor: false })).toBe(
      'id: a\nroom: map\ntitle: T\n',
    );
  });

  it('is not fooled by a nested field or by the body', () => {
    const essay =
      "---\ntitle: T\nroom: map\nsections:\n  - id: s\n    room: city\nreleaseAt: '2026-01-01'\n---\n\nroom: body\n---\nreleaseAt: no\n";
    expect(editRecord('essay', essay, { room: 'road', releaseAt: '2027-02-03' })).toBe(
      essay.replace('\nroom: map', '\nroom: road').replace('2026-01-01', '2027-02-03'),
    );
  });

  it('refuses a file without front matter or with Windows line endings', () => {
    expect(() => editRecord('essay', 'text', { room: 'map' })).toThrow(/front matter/);
    expect(() => editRecord('map', 'id: a\r\n', { room: 'map' })).toThrow(/line endings/);
  });

  it.each(["it's gone", '"quoted"', 'a: b # c', 'null', '2027-01-01', `both ' and "`, '\\n'])(
    'writes the reason %s so that it reads back the same',
    async (reason) => {
      const edited = editRecord('map', "id: a\nreleaseAt: '2026-01-01'\n", {
        withdrawn: { on: '2027-01-10', reason },
      });
      expect(parse(edited).withdrawn).toEqual({ on: '2027-01-10', reason });
      expect(await formatted('map', edited)).toBe(true);
    },
  );
});

describe('cleanText', () => {
  it('makes one line in house punctuation', () => {
    expect(cleanText('  rights\n query \u2014 pending ')).toBe('rights query - pending');
  });
});
