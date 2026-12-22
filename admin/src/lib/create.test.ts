import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as prettier from 'prettier';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { STAGES, manifestRules } from '../../../scripts/lib/manifests.mjs';
import { validateProgramme } from '../../../scripts/lib/programme-rules.mjs';
import { planNewProgramme, planStartEssay } from './create';
import { editRecord } from './fields';
import { manifestPath, readManifest, readProgramme, readRecord } from './records';

const ROOT = resolve(import.meta.dirname, '../../..');
const TODAY = '2026-12-22';
const AWKWARD = `The "Sailor's" Coast: 50% #1 {a} <b> & more`;
/** The same without what MDX would read as code. */
const PLAIN = AWKWARD.replace(/ \{a\} <b>/, '');
/** CI runs Prettier over every commit, so a new file must be formatted already. */
const formatted = (text: string, parser: string) =>
  prettier.check(text, { parser, singleQuote: true, printWidth: 100 });

describe('planNewProgramme (D51)', () => {
  const blank = { restartCondition: '', dossier: '', jiraEpic: '', note: '' };
  const lights = { ...blank, code: 'lights', title: 'Lights', state: 'concept' };
  const plan = (over = {}) => planNewProgramme([{ id: 'taken' }], { ...lights, ...over });

  it('writes a record the build accepts, whatever the texts hold', async () => {
    for (const over of [
      {},
      { title: AWKWARD, note: `${AWKWARD} ${'and on '.repeat(40)}` },
      {
        state: 'parked',
        restartCondition: AWKWARD,
        dossier: 'https://example.atlassian.net/wiki/1',
        jiraEpic: 'kan-600',
      },
    ]) {
      const { blockers, creates } = plan(over);
      expect(blockers).toEqual([]);
      const { path, content } = creates![0];
      expect(path).toBe('data/programmes/lights.yaml');
      expect(validateProgramme(parse(content), 'lights.yaml')).toEqual([]);
      expect(await formatted(content, 'yaml')).toBe(true);
      expect(readProgramme(path, content).title).toBe({ ...lights, ...over }.title);
    }
  });

  it('refuses a taken or malformed code and what the state lacks', () => {
    for (const over of [
      { code: 'taken' },
      { code: '../x' },
      { code: '' },
      { title: ' ' },
      { state: 'active' },
      { state: 'parked' },
      { dossier: 'not an address' },
      { jiraEpic: 'soon' },
    ]) {
      expect([over, plan(over).blockers.length > 0]).toEqual([over, true]);
    }
  });
});

describe('planStartEssay (D52)', () => {
  const start = {
    subtitle: PLAIN,
    summary: `${PLAIN} ${'and on '.repeat(40)}`,
    room: 'road',
    yearFrom: '-200',
    yearTo: '1900',
  };
  const essays = readdirSync(resolve(ROOT, 'src/content/essays'));
  const records = essays
    .filter((file) => file !== 'starter-example.mdx')
    .map((file) => `src/content/essays/${file}`)
    .map((path) => readRecord(path, readFileSync(resolve(ROOT, path), 'utf8')));
  const planned = readdirSync(resolve(ROOT, 'data/editorial'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('wave-'))
    .map(({ name }) => name)
    .filter((slug) => !essays.some((file) => file.replace(/\.mdx?$/, '') === slug))
    .map((slug) => ({ slug, source: readFileSync(resolve(ROOT, manifestPath(slug)), 'utf8') }));
  const rooms = ['road', 'map'];

  it('has planned essays to run on', () => expect(planned.length).toBeGreaterThan(0));

  it.each(planned)('$slug: a held page, and a manifest without rooms', async ({ slug, source }) => {
    const manifest = readManifest(manifestPath(slug), source);
    const plan = planStartEssay(manifest, records, rooms, start, TODAY);
    expect(plan.blockers).toEqual([]);
    const [page, cover] = plan.creates!;
    expect(await formatted(page.content, 'mdx')).toBe(true);
    const essay = readRecord(page.path, page.content);
    expect(essay).toMatchObject({ id: slug, releaseAt: '2099-01-01', room: 'road' });
    expect(essay.title).toBe(manifest.title);
    const highest = Math.max(...records.map((one) => (one.kind === 'essay' ? one.order : 0)));
    expect(essay).toMatchObject({ order: highest + 1, programme: manifest.programme });
    expect(cover).toMatchObject({ path: `public/covers/${slug}.svg`, keep: true });

    const edited = editRecord('manifest', source, plan.edits[0].edits);
    expect(await formatted(edited, 'json')).toBe(true);
    const { room, secondaryRooms, programme, ...rest } = JSON.parse(source);
    void [room, secondaryRooms, programme];
    expect(JSON.parse(edited)).toEqual(rest);
    const context = { essayExists: true, draftIndex: STAGES.indexOf('draft') };
    const roomSlugs = new Set(rooms);
    expect(manifestRules(rest, { ...context, stageIndex: 0, roomSlugs })).toEqual([]);
  });

  it('keeps the programme and the other rooms', () => {
    const manifest = readManifest(
      manifestPath('a'),
      '{"title":"A","stage":"concept","room":"map","secondaryRooms":["road","city"],"programme":"crusades"}',
    );
    const { creates } = planStartEssay(manifest, [], rooms, start, TODAY);
    expect(readRecord(creates![0].path, creates![0].content)).toMatchObject({
      secondaryRooms: ['city'],
      programme: 'crusades',
      order: 1,
    });
  });

  it('puts a title in the cover as text', () => {
    const manifest = readManifest(manifestPath('a'), JSON.stringify({ title: '<b> & "c"' }));
    const cover = planStartEssay(manifest, [], rooms, start, TODAY).creates![1].content;
    expect(cover).toContain('&lt;b&gt; &amp; &quot;c&quot;');
    expect(cover).not.toContain('<b>');
  });

  it('refuses gaps, bad years and an essay that is written', () => {
    const manifest = readManifest(manifestPath('a'), '{"title":"A","stage":"concept"}');
    for (const over of [
      { subtitle: '' },
      { summary: ' ' },
      { summary: 'A {b}' },
      { subtitle: 'A <b>' },
      { room: '' },
      { yearFrom: '' },
      { yearTo: '12.5' },
      { yearFrom: '1950' },
    ]) {
      const { blockers } = planStartEssay(manifest, [], rooms, { ...start, ...over }, TODAY);
      expect([over, blockers.length]).toEqual([over, 1]);
    }
    const written = { ...manifest, id: records[0].id };
    expect(planStartEssay(written, records, rooms, start, TODAY).blockers).toHaveLength(1);
  });
});
