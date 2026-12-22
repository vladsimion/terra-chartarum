import { describe, expect, it } from 'vitest';
import { mapsOnlyUsedBy, planRelations, planRelease, type RelationChange } from './changes';
import type { EditableRecord, EssayRecord, MapRecord } from './records';

const TODAY = '2026-12-22';
const HELD = '2099-01-01';

const essay = (id: string, over: Partial<EssayRecord> = {}): EssayRecord => ({
  kind: 'essay',
  id,
  title: id,
  path: `src/content/essays/${id}.mdx`,
  releaseAt: '2026-01-01',
  withdrawn: null,
  room: 'map',
  secondaryRooms: [],
  roomAnchor: false,
  targetRelease: null,
  links: [],
  essayLinks: [],
  ...over,
});
const map = (id: string, essaySlug: string, over: Partial<MapRecord> = {}): MapRecord => ({
  kind: 'map',
  id,
  title: id,
  path: `data/maps/${id}.yaml`,
  releaseAt: '2026-01-01',
  withdrawn: null,
  room: 'map',
  secondaryRooms: [],
  roomAnchor: false,
  essaySlug,
  relatedEssaySlugs: [],
  bibliography: [],
  ...over,
});
const relations = (record: EditableRecord, over: Partial<RelationChange> = {}): RelationChange => ({
  room: record.room,
  secondaryRooms: record.secondaryRooms,
  roomAnchor: record.roomAnchor,
  ...over,
});
const written = (plan: ReturnType<typeof planRelease>) =>
  plan.edits.map(({ record, edits }) => [record.id, edits]);

describe('planRelease (D7, D10, D29)', () => {
  const live = essay('a');
  const held = essay('b', { releaseAt: HELD, targetRelease: '2027-01-15' });
  const records = [live, held];

  it('schedules a held essay, dropping the intended date the build would refuse', () => {
    const plan = planRelease(records, held, { action: 'date', date: '2027-01-07' }, TODAY);
    expect(plan.blockers).toEqual([]);
    expect(plan.message).toBe('Schedule essay b for 2027-01-07');
    expect(written(plan)).toEqual([['b', { releaseAt: '2027-01-07', targetRelease: null }]]);
  });

  it('holds a live essay with one field', () => {
    const plan = planRelease(records, live, { action: 'hold' }, TODAY);
    expect(plan.message).toBe('Hold essay a');
    expect(written(plan)).toEqual([['a', { releaseAt: HELD }]]);
  });

  it('withdraws with a reason, in house punctuation', () => {
    const change = { action: 'withdraw', reason: 'rights \u2014 query' } as const;
    const plan = planRelease(records, live, change, TODAY);
    expect(plan.message).toBe('Withdraw essay a: rights - query');
    expect(written(plan)).toEqual([['a', { withdrawn: { on: TODAY, reason: 'rights - query' } }]]);
  });

  it('refuses a withdrawal without a reason, or of a record that is not live', () => {
    expect(
      planRelease(records, live, { action: 'withdraw', reason: ' ' }, TODAY).blockers,
    ).toHaveLength(1);
    expect(
      planRelease(records, held, { action: 'withdraw', reason: 'x' }, TODAY).blockers,
    ).toHaveLength(1);
  });

  it('restores on a date', () => {
    const gone = essay('c', { withdrawn: { on: '2026-12-01', reason: 'x' } });
    const plan = planRelease([gone], gone, { action: 'restore', date: TODAY }, TODAY);
    expect(plan.message).toBe('Restore essay c on 2026-12-22');
    expect(written(plan)).toEqual([['c', { withdrawn: null, releaseAt: TODAY }]]);
  });

  it.each(['', '2027-02-30', 'soon'])('refuses the date "%s"', (date) => {
    expect(planRelease(records, live, { action: 'date', date }, TODAY).blockers).not.toEqual([]);
  });

  it('refuses to change nothing', () => {
    expect(
      planRelease(records, live, { action: 'date', date: live.releaseAt }, TODAY).blockers,
    ).toHaveLength(1);
  });
});

describe('a map used by a live essay (D14)', () => {
  it.each([
    ['essaySlug', [essay('a')], map('m', 'a')],
    ['relatedEssaySlugs', [essay('a')], map('m', 'x', { relatedEssaySlugs: ['a'] })],
    ['a link in the text', [essay('a', { links: ['m'] })], map('m', 'x')],
  ])('refuses to hold or withdraw it through %s, naming the essay', (_via, essays, used) => {
    const records = [...essays, used];
    for (const change of [
      { action: 'hold' },
      { action: 'withdraw', reason: 'x' },
      { action: 'date', date: '2027-01-01' },
    ] as const) {
      expect(planRelease(records, used, change, TODAY).blockers.join()).toContain("'a'");
    }
  });

  it('lets it go once no live essay uses it', () => {
    const records = [essay('a', { releaseAt: HELD }), map('m', 'a')];
    expect(planRelease(records, records[1], { action: 'hold' }, TODAY).blockers).toEqual([]);
  });

  it('refuses to release or schedule an essay whose map is out, before that build fails', () => {
    const records = [essay('a', { releaseAt: HELD }), map('m', 'a', { releaseAt: HELD })];
    const on = (date: string) =>
      planRelease(records, records[0], { action: 'date', date }, TODAY).blockers.join();
    expect(on(TODAY)).toContain("held map 'm'");
    expect(on('2027-01-07')).toMatch(/^From 2027-01-07: .*held map 'm'/);
  });

  it('refuses to hold a map that an already scheduled essay will need', () => {
    const records = [essay('a', { releaseAt: '2027-01-07' }), map('m', 'a')];
    expect(planRelease(records, records[1], { action: 'hold' }, TODAY).blockers.join()).toMatch(
      /^From 2027-01-07/,
    );
  });
});

describe('an essay other pages link to', () => {
  const target = essay('target');
  const records = [target, essay('from', { essayLinks: ['target'] })];

  it('cannot be held or postponed, since the build refuses the dead link', () => {
    for (const change of [{ action: 'hold' }, { action: 'date', date: '2027-01-07' }] as const) {
      expect(planRelease(records, target, change, TODAY).blockers.join()).toContain("essay 'from'");
    }
    expect(
      planRelease([target], target, { action: 'hold' }, TODAY, {
        target: ["handbook page 'x'"],
      }).blockers.join(),
    ).toContain("handbook page 'x'");
  });

  it('can be withdrawn, since it keeps a page', () => {
    const change = { action: 'withdraw', reason: 'x' } as const;
    expect(planRelease(records, target, change, TODAY).blockers).toEqual([]);
  });

  it('does not stop an essay whose only links come from held essays', () => {
    const held = [target, essay('from', { essayLinks: ['target'], releaseAt: HELD })];
    expect(planRelease(held, target, { action: 'hold' }, TODAY).blockers).toEqual([]);
    expect(
      planRelease(
        [essay('target', { releaseAt: HELD }), held[1]],
        held[1],
        { action: 'date', date: TODAY },
        TODAY,
      ).blockers.join(),
    ).toContain("'target'");
  });
});

describe('taking out an essay with its own maps (D15)', () => {
  const a = essay('a', { links: ['linked'] });
  const records = [
    a,
    essay('b'),
    essay('c', { releaseAt: '2027-02-01' }),
    essay('d', { releaseAt: HELD }),
    map('own', 'a'),
    map('linked', 'd'),
    map('shared', 'a', { relatedEssaySlugs: ['b'] }),
    map('needed-soon', 'a', { relatedEssaySlugs: ['c'] }),
    map('already-held', 'a', { releaseAt: HELD }),
    map('other', 'b'),
  ];

  it('lists the live maps no other live or scheduled essay uses', () => {
    expect(mapsOnlyUsedBy(records, a, TODAY).map(({ id }) => id)).toEqual(['own', 'linked']);
  });

  it('leaves unticked maps live', () => {
    const plan = planRelease(records, a, { action: 'withdraw', reason: 'x' }, TODAY);
    expect(plan.edits.map(({ record }) => record.id)).toEqual(['a']);
    expect(plan.blockers).toEqual([]);
  });

  it('takes the ticked maps out in the same commit', () => {
    const plan = planRelease(
      records,
      a,
      { action: 'withdraw', reason: 'rights query', maps: ['own', 'linked'] },
      TODAY,
    );
    expect(plan.message).toBe('Withdraw essay a with maps own, linked: rights query');
    expect(plan.edits.map(({ record, edits }) => [record.id, edits.withdrawn?.on])).toEqual([
      ['a', TODAY],
      ['own', TODAY],
      ['linked', TODAY],
    ]);
    expect(plan.blockers).toEqual([]);
  });

  it('refuses a map another essay needs', () => {
    expect(
      planRelease(records, a, { action: 'hold', maps: ['shared'] }, TODAY).blockers,
    ).not.toEqual([]);
  });
});

describe('planRelations (D16, D17)', () => {
  const old = essay('old', { roomAnchor: true });
  const next = essay('next');
  const elsewhere = essay('elsewhere', { room: 'city', roomAnchor: true });
  const m = map('m', 'old', {
    roomAnchor: true,
    bibliography: [
      { key: 'one', inline: false },
      { key: 'Inline, 1900', inline: true },
    ],
  });
  const records = [old, next, elsewhere, m];

  it('swaps the headline in one commit, leaving other rooms and kinds alone', () => {
    const plan = planRelations(records, next, relations(next, { roomAnchor: true }), TODAY);
    expect(plan.blockers).toEqual([]);
    expect(plan.message).toBe('Set essay next: headline of map (was old)');
    expect(written(plan)).toEqual([
      ['next', { roomAnchor: true }],
      ['old', { roomAnchor: false }],
    ]);
  });

  it('swaps the headline of the room a headline moves into', () => {
    const plan = planRelations(records, elsewhere, relations(elsewhere, { room: 'map' }), TODAY);
    expect(written(plan)).toEqual([
      ['elsewhere', { room: 'map' }],
      ['old', { roomAnchor: false }],
    ]);
    expect(plan.blockers).toEqual([]);
  });

  it('says so when the new headline is not live', () => {
    const held = essay('held', { releaseAt: HELD });
    const plan = planRelations(
      [...records, held],
      held,
      relations(held, { roomAnchor: true }),
      TODAY,
    );
    expect(plan.notes.join()).toContain('no headline');
  });

  it('refuses more than two secondary rooms, or the primary among them', () => {
    const change = (secondaryRooms: string[]) =>
      planRelations(records, next, relations(next, { secondaryRooms }), TODAY).blockers;
    expect(change(['city', 'road', 'earth'])).toHaveLength(1);
    expect(change(['map'])).toHaveLength(1);
    expect(change(['city', 'road'])).toEqual([]);
  });

  it("edits a map's essays and bibliography, leaving inline citations alone", () => {
    const plan = planRelations(
      records,
      m,
      relations(m, { essaySlug: 'next', relatedEssaySlugs: ['old'], bibliography: ['two'] }),
      TODAY,
    );
    expect(plan.blockers).toEqual([]);
    expect(written(plan)).toEqual([
      ['m', { essaySlug: 'next', relatedEssaySlugs: ['old'], bibliography: ['two'] }],
    ]);
    expect(plan.message).toBe('Set map m: essay next; related essays old; bibliography +two -one');
  });

  it('refuses an unknown essay, an essay twice, a link that needs a held map, and no change', () => {
    const blocked = (record: MapRecord, over: Partial<RelationChange>) =>
      planRelations([...records, record], record, relations(record, over), TODAY).blockers;
    expect(blocked(m, { essaySlug: 'nobody' })).not.toEqual([]);
    expect(blocked(m, { relatedEssaySlugs: ['old'] })).not.toEqual([]);
    expect(blocked(map('h', 'x', { releaseAt: HELD }), { essaySlug: 'old' }).join()).toContain(
      "'old'",
    );
    expect(blocked(m, {})).toEqual(['Nothing changes.']);
  });
});
