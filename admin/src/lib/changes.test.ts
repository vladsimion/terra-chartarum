import { describe, expect, it } from 'vitest';
import {
  mapsOnlyUsedBy,
  planDue,
  planEssayProgramme,
  planNewEssay,
  planOrder,
  planProgramme,
  planRelations,
  planRelease,
  planStage,
  slugify,
  type RelationChange,
} from './changes';
import type {
  EditableRecord,
  EssayRecord,
  ManifestRecord,
  MapRecord,
  ProgrammeRecord,
} from './records';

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
  order: 0,
  programme: null,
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

describe('planStage (task 4.1)', () => {
  const stages = ['concept', 'draft', 'publish'];
  const manifest: ManifestRecord = {
    kind: 'manifest',
    id: 'a',
    title: null,
    path: 'data/editorial/a/manifest.json',
    stage: 'concept',
    due: { on: '2027-01-10', label: 'first draft' },
    subtitle: null,
    room: null,
    secondaryRooms: [],
    programme: null,
    problems: { concept: [], draft: [], publish: ['a: no cross-links'] },
  };
  const move = (stage: string, over: Partial<ManifestRecord> = {}, clearDue = false) =>
    planStage({ ...manifest, ...over }, essay('a'), { stage, clearDue }, stages, TODAY);

  it('changes one field', () => {
    const plan = move('draft');
    expect(plan.blockers).toEqual([]);
    expect(plan.message).toBe('Move essay a to stage draft (was concept)');
    expect(written(plan)).toEqual([['a', { stage: 'draft' }]]);
  });

  it('clears the deadline in the same commit when asked', () => {
    expect(written(move('draft', {}, true))).toEqual([['a', { stage: 'draft', due: null }]]);
  });

  it('refuses a stage the build would refuse, the same stage and an unknown one', () => {
    expect(move('publish').blockers).toEqual(['a: no cross-links']);
    expect(move('concept').blockers).toHaveLength(1);
    expect(move('nowhere').blockers).toHaveLength(1);
  });

  it('says when it could not check what the stage requires', () => {
    const plan = move('publish', { problems: null });
    expect(plan.blockers).toEqual([]);
    expect(plan.notes.join()).toContain('was not checked here');
  });

  it('warns that a live essay stays live below publish', () => {
    expect(move('draft').notes.join()).toContain('This essay is live');
  });

  it('sets and clears a deadline', () => {
    expect(planDue(manifest, { on: '2027-02-30', label: ' ' }).blockers).toHaveLength(2);
    expect(planDue(manifest, manifest.due).blockers).toEqual(['Nothing changes.']);
    expect(written(planDue(manifest, null))).toEqual([['a', { due: null }]]);
    expect(planDue(manifest, { on: '2027-02-01', label: 'maps' }).message).toBe(
      'Set essay a deadline 2027-02-01: maps',
    );
  });
});

describe('planProgramme (task 4.2)', () => {
  const programme: ProgrammeRecord = {
    kind: 'programme',
    id: 'ada-kaleh',
    title: 'Ada Kaleh',
    path: 'data/programmes/ada-kaleh.yaml',
    state: 'active',
    restartCondition: null,
    dossier: 'https://example.atlassian.net/wiki/1',
    jiraEpic: 'KAN-510',
  };
  const change = (state: string, over = {}, record = programme) =>
    planProgramme(record, {
      state,
      restartCondition: '',
      dossier: record.dossier ?? '',
      jiraEpic: record.jiraEpic ?? '',
      ...over,
    });

  it('asks for a restart condition before parking', () => {
    expect(change('parked').blockers.join()).toContain('restart_condition');
    const plan = change('parked', { restartCondition: 'A reader is found.' });
    expect(plan.blockers).toEqual([]);
    expect(written(plan)).toEqual([
      ['ada-kaleh', { state: 'parked', restart_condition: 'A reader is found.' }],
    ]);
  });

  it('drops the restart condition when the programme restarts', () => {
    const parked = { ...programme, state: 'parked', restartCondition: 'x' };
    expect(written(change('active', { restartCondition: 'x' }, parked))).toEqual([
      ['ada-kaleh', { state: 'active', restart_condition: null }],
    ]);
  });

  it('needs a dossier and an epic from registered on, and takes them here', () => {
    const concept = { ...programme, state: 'concept', dossier: null, jiraEpic: null };
    expect(change('registered', {}, concept).blockers).toHaveLength(2);
    const plan = change('registered', { dossier: programme.dossier, jiraEpic: 'kan-510' }, concept);
    expect(plan.blockers).toEqual([]);
    expect(written(plan)[0][1]).toEqual({
      state: 'registered',
      dossier: programme.dossier,
      jira_epic: 'KAN-510',
    });
  });

  it('refuses to change nothing', () => {
    expect(change('active').blockers).toEqual(['Nothing changes.']);
  });
});

describe('planOrder (D39, task 5.6)', () => {
  const records = [
    essay('one', { order: 4 }),
    essay('two', { order: 9 }),
    essay('three', { order: 20 }),
    essay('other', { room: 'city', order: 10 }),
  ];

  it('lets the essays of a room trade their numbers, so other rooms keep their place', () => {
    const plan = planOrder(records, 'map', ['two', 'one', 'three']);
    expect(plan.blockers).toEqual([]);
    expect(written(plan)).toEqual([
      ['two', { order: 4 }],
      ['one', { order: 9 }],
    ]);
  });

  it('separates essays that share a number', () => {
    const same = [essay('a', { order: 1 }), essay('b', { order: 1 })];
    expect(written(planOrder(same, 'map', ['b', 'a']))).toEqual([['a', { order: 2 }]]);
  });

  it('refuses the same order, and a list that is not the room', () => {
    expect(planOrder(records, 'map', ['one', 'two', 'three']).blockers).toHaveLength(1);
    expect(planOrder(records, 'map', ['one', 'two']).blockers).toHaveLength(1);
    expect(planOrder(records, 'map', ['one', 'two', 'other']).blockers).toHaveLength(1);
  });
});

describe('planNewEssay (D50, task 6.5)', () => {
  const idea = {
    slug: 'the-sea-road',
    title: 'The Sea Road',
    room: 'road',
    programme: null,
    thesis: 'q'.repeat(80),
    whyThisSite: 'w'.repeat(80),
  };
  const plan = (over = {}) =>
    planNewEssay([{ id: 'taken' }], ['road'], ['crusades'], { ...idea, ...over }, 12, TODAY);

  it('creates one manifest at stage concept', () => {
    const { blockers, creates, edits } = plan({ programme: 'crusades' });
    expect(blockers).toEqual([]);
    expect(edits).toEqual([]);
    expect(creates![0].path).toBe('data/editorial/the-sea-road/manifest.json');
    expect(JSON.parse(creates![0].content)).toMatchObject({
      slug: 'the-sea-road',
      stage: 'concept',
      room: 'road',
      programme: 'crusades',
    });
  });

  it('refuses a taken or malformed address, an unknown room or programme, and thin texts', () => {
    for (const over of [
      { slug: 'taken' },
      { slug: '../x' },
      { slug: '' },
      { room: 'sea' },
      { programme: 'nobody' },
      { thesis: 'short' },
      { whyThisSite: 'short' },
      { title: ' ' },
    ]) {
      expect([over, plan(over).blockers.length]).toEqual([over, 1]);
    }
  });

  it('names its proposal, or says that there was none', () => {
    const args = [[], ['road'], [], idea] as const;
    expect(plan().message).toContain('(proposal 12)');
    const direct = planNewEssay([...args[0]], [...args[1]], [...args[2]], args[3], null, TODAY);
    expect(direct.message).toBe('Add essay concept the-sea-road');
    expect(JSON.parse(direct.creates![0].content).concept.source).toBe('Editorial console');
  });

  it('makes an address of a title', () => {
    expect(slugify("L\u2019\u00c9chelle: the Map's Edge ")).toBe('lechelle-the-maps-edge');
  });
});

describe('planEssayProgramme (D24)', () => {
  const member = essay('a', { programme: 'crusades' });
  it('puts an essay in a programme and takes it out', () => {
    expect(planEssayProgramme(essay('a'), 'crusades', ['crusades'])).toMatchObject({
      message: 'Put essay a in programme crusades',
      edits: [{ edits: { programme: 'crusades' } }],
      blockers: [],
    });
    expect(planEssayProgramme(member, null, ['crusades'])).toMatchObject({
      message: 'Take essay a out of programme crusades',
      edits: [{ edits: { programme: null } }],
      blockers: [],
    });
  });
  it('refuses no change and an unknown programme', () => {
    expect(planEssayProgramme(member, 'crusades', ['crusades']).blockers).toHaveLength(1);
    expect(planEssayProgramme(member, 'nobody', ['crusades']).blockers).toHaveLength(1);
  });
});
