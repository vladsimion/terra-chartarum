/**
 * The change panels: an essay's stage and deadline, a record's release and
 * relations, a programme's state, a room's reading order. Each button plans a
 * change; ./workbench.ts reviews and commits it.
 */
import {
  mapsOnlyUsedBy,
  planDue,
  planEssayProgramme,
  planOrder,
  planProgramme,
  planRelations,
  planRelease,
  planStage,
  roomOrder,
  type Plan,
  type ReleaseChange,
} from '../lib/changes';
import { STATE_LABELS } from '../lib/links';
import { UNSCHEDULED, releaseState } from '../lib/model';
import type { EditableRecord, EssayRecord, ManifestRecord, ProgrammeRecord } from '../lib/records';
import type { BuiltIndex, Snapshot } from '../lib/snapshot';
import { button, field, h, input, select, tick, ticked, today } from './dom';
import { conceptForm, programmeFields, programmeForm, programmeSelect, startPanel } from './create';
import { mountWorkbench, type Bench } from './workbench';

const GONE = 'This record is no longer on main.';

/** The element names what it changes: a record and its manifest, a programme or a room. */
export function mountChanges(root: HTMLElement) {
  const { path, manifest, programme, room, create } = root.dataset;
  const body = root.querySelector<HTMLElement>('[data-body]')!;
  if (create) return mountCreate(body, root.dataset.repository!, create);
  return mountWorkbench(body, root.dataset.repository!, {
    draw(bench) {
      const { snapshot, built, propose } = bench;
      if (room) return [orderPanel(bench, room)];
      if (programme) {
        const record = snapshot.programmes.find((one) => one.path === programme);
        if (!record) throw new Error(GONE);
        return [programmePanel(bench, record)];
      }
      const stages = snapshot.manifests.find((one) => one.path === manifest) ?? null;
      // Planned when the console was built, an essay may have a page by now.
      const record =
        snapshot.records.find((one) =>
          path ? one.path === path : one.kind === 'essay' && one.id === stages?.id,
        ) ?? null;
      const essay = record?.kind === 'essay' ? record : record ? null : stages;
      if ((path && !record) || (manifest && !stages)) throw new Error(GONE);
      return [
        ...(record
          ? [
              releasePanel(snapshot, record, built, propose),
              relationsPanel(snapshot, record, built, propose),
            ]
          : []),
        ...(stages && !record ? [startPanel(bench, stages)] : []),
        ...(essay ? [memberPanel(bench, essay)] : []),
        ...(stages ? [stagePanel(bench, stages, record), duePanel(bench, stages)] : []),
      ];
    },
  });
}

/** Adds a record; the form is emptied once it is committed. */
function mountCreate(body: HTMLElement, repo: string, create: string) {
  const blank = { title: '', question: '', room: '', programme: '', reason: '' };
  const form = () => (create === 'programme' ? programmeForm() : conceptForm(blank, null).folded);
  let draw = form();
  return mountWorkbench(body, repo, {
    what: create === 'programme' ? 'Adding a programme' : 'Adding an essay',
    draw: (bench) => [
      ...draw(bench),
      h(
        'p',
        { class: 'muted' },
        'A new record gets its page here when the console rebuilds, some minutes after the commit.',
      ),
    ],
    reset: () => (draw = form()),
  });
}

/** The programme an essay belongs to (D24). */
function memberPanel({ snapshot, propose }: Bench, essay: EssayRecord | ManifestRecord) {
  const programme = programmeSelect(snapshot.programmes, essay.programme ?? '');
  return h(
    'div',
    { class: 'panel' },
    h('h3', {}, 'Programme'),
    field('Belongs to', programme),
    h(
      'div',
      { class: 'actions' },
      button('Review its programme', () =>
        propose(() =>
          planEssayProgramme(
            essay,
            programme.value || null,
            snapshot.programmes.map(({ id }) => id),
          ),
        ),
      ),
    ),
  );
}

function stagePanel(
  { built, propose }: Bench,
  manifest: ManifestRecord,
  essay: EditableRecord | null,
) {
  const stage = select(
    'stage',
    built.stages.map((value) => ({ value, label: value })),
    manifest.stage,
  );
  const panel = h(
    'div',
    { class: 'panel' },
    h('h3', {}, 'Stage'),
    h('p', { 'data-stage': manifest.stage }, `On main: ${manifest.stage}.`),
    field('Stage', stage),
    manifest.due && tick('clearDue', 'yes', `Also clear its deadline: ${manifest.due.label}`, true),
  );
  panel.append(
    h(
      'div',
      { class: 'actions' },
      button('Move stage', () =>
        propose(() =>
          planStage(
            manifest,
            essay,
            { stage: stage.value, clearDue: ticked(panel, 'clearDue').length > 0 },
            built.stages,
            today(),
          ),
        ),
      ),
    ),
  );
  return panel;
}

function duePanel({ propose }: Bench, manifest: ManifestRecord) {
  const on = input('date', 'dueOn', manifest.due?.on);
  const label = input('text', 'dueLabel', manifest.due?.label);
  return h(
    'div',
    { class: 'panel' },
    h('h3', {}, 'Deadline'),
    field('Due on', on),
    field('What is due (public, in the repository)', label),
    h(
      'div',
      { class: 'actions' },
      button('Set deadline', () =>
        propose(() => planDue(manifest, { on: on.value, label: label.value })),
      ),
      manifest.due && button('Clear deadline', () => propose(() => planDue(manifest, null))),
    ),
  );
}

function programmePanel({ built, propose }: Bench, programme: ProgrammeRecord) {
  const { fields, read } = programmeFields(built.programmeStates, {
    state: programme.state,
    restart: programme.restartCondition ?? '',
    dossier: programme.dossier ?? '',
    epic: programme.jiraEpic ?? '',
  });
  return h(
    'div',
    { class: 'panel' },
    h('p', { 'data-state': programme.state }, `On main: ${programme.state}.`),
    ...fields,
    h(
      'div',
      { class: 'actions' },
      button('Review programme', () => propose(() => planProgramme(programme, read()))),
    ),
  );
}

function orderPanel({ snapshot, propose }: Bench, room: string) {
  const essays = roomOrder(snapshot.records, room);
  if (essays.length < 2) {
    return h('p', { class: 'muted' }, 'A room needs two essays before they can be reordered.');
  }
  const list = h('ol', { class: 'cards' });
  const said = h('p', { class: 'muted', role: 'status' });
  const move = (from: number, by: number) => {
    const to = from + by;
    [essays[from], essays[to]] = [essays[to], essays[from]];
    said.textContent = `${essays[to].title}: ${to + 1} of ${essays.length}.`;
    draw();
    // Keep the focus on the essay that moved, on a button it still can use.
    const buttons = [...list.children[to].querySelectorAll('button')];
    const same = buttons[by < 0 ? 0 : 1];
    (same.disabled ? buttons.find(({ disabled }) => !disabled) : same)?.focus();
  };
  const arrow = (label: string, index: number, by: number) => {
    const element = button(by < 0 ? 'Up' : 'Down', () => move(index, by));
    element.setAttribute('aria-label', label);
    element.disabled = index + by < 0 || index + by >= essays.length;
    return element;
  };
  function draw() {
    list.replaceChildren(
      ...essays.map((essay, i) =>
        h(
          'li',
          { class: 'card', 'data-slug': essay.id },
          h('span', { class: 'card-title' }, `${i + 1}. ${essay.title}`),
          h('span', { class: 'meta' }, STATE_LABELS[releaseState(essay, today())]),
          h(
            'div',
            { class: 'actions' },
            arrow(`Move ${essay.title} up`, i, -1),
            arrow(`Move ${essay.title} down`, i, 1),
          ),
        ),
      ),
    );
  }
  draw();
  return h(
    'div',
    { class: 'panel' },
    list,
    said,
    h(
      'div',
      { class: 'actions' },
      button('Review order', () =>
        propose(() =>
          planOrder(
            snapshot.records,
            room,
            essays.map(({ id }) => id),
          ),
        ),
      ),
    ),
  );
}

function releasePanel(
  snapshot: Snapshot,
  record: EditableRecord,
  built: BuiltIndex,
  propose: (plan: () => Plan) => void,
) {
  const now = today();
  const state = releaseState(record, now);
  const panel = h('div', { class: 'panel' });
  const plan = (change: ReleaseChange) =>
    propose(() => planRelease(snapshot.records, record, change, now, built.linkedFrom));
  const status =
    `${STATE_LABELS[state]}` +
    (record.withdrawn
      ? ` on ${record.withdrawn.on}: ${record.withdrawn.reason}`
      : state === 'held'
        ? ''
        : `, release date ${record.releaseAt}`);
  panel.append(h('h3', {}, 'Release'), h('p', { 'data-state': state }, `On main: ${status}.`));

  if (state === 'withdrawn') {
    const date = input('date', 'date', now);
    panel.append(
      field('Release date once restored', date),
      h(
        'div',
        { class: 'actions' },
        button('Restore', () => plan({ action: 'restore', date: date.value })),
      ),
    );
    return panel;
  }

  const own =
    record.kind === 'essay' && state === 'live'
      ? mapsOnlyUsedBy(snapshot.records, record, now)
      : [];
  // Ticks apply only when the essay leaves the site; a new past date does not.
  const maps = () => ticked(panel, 'maps');
  const date = input('date', 'date', record.releaseAt === UNSCHEDULED ? '' : record.releaseAt);
  if (own.length) {
    panel.append(
      h(
        'fieldset',
        {},
        h('legend', {}, 'If this essay is taken out: maps only it uses, to take out with it'),
        ...own.map((map) => tick('maps', map.id, map.title)),
      ),
    );
  }
  panel.append(
    field('Release date', date),
    h(
      'div',
      { class: 'actions' },
      button('Set release date', () =>
        plan({ action: 'date', date: date.value, maps: date.value > now ? maps() : [] }),
      ),
      state !== 'held' && button('Hold', () => plan({ action: 'hold', maps: maps() })),
    ),
  );
  if (state === 'live') {
    const reason = input('text', 'reason');
    panel.append(
      field('Reason for withdrawing (public)', reason),
      h(
        'div',
        { class: 'actions' },
        button('Withdraw', () => plan({ action: 'withdraw', reason: reason.value, maps: maps() })),
      ),
    );
  }
  return panel;
}

function relationsPanel(
  snapshot: Snapshot,
  record: EditableRecord,
  built: BuiltIndex,
  propose: (plan: () => Plan) => void,
) {
  const rooms = built.rooms.map(({ slug, title }) => ({ value: slug, label: title }));
  const room = select(
    'room',
    record.room ? rooms : [{ value: '', label: 'none' }, ...rooms],
    record.room ?? '',
  );
  const panel = h(
    'div',
    { class: 'panel' },
    h('h3', {}, 'Rooms and links'),
    field('Primary room', room),
    h(
      'fieldset',
      {},
      h('legend', {}, 'Also in (at most two)'),
      ...rooms.map(({ value, label }) =>
        tick('secondaryRooms', value, label, record.secondaryRooms.includes(value)),
      ),
    ),
    tick('roomAnchor', 'yes', 'Headline of its primary room', record.roomAnchor),
  );

  let essay: HTMLSelectElement | null = null;
  if (record.kind === 'map') {
    const essays = snapshot.records
      .filter((other) => other.kind === 'essay')
      .map(({ id, title }) => ({ value: id, label: title }))
      .sort((a, b) => a.label.localeCompare(b.label));
    const known = essays.some(({ value }) => value === record.essaySlug);
    essay = select(
      'essaySlug',
      known ? essays : [{ value: record.essaySlug, label: record.essaySlug }, ...essays],
      record.essaySlug,
    );
    // A related slug with no written essay still gets a box, or saving would drop it.
    const related = [
      ...record.relatedEssaySlugs
        .filter((slug) => !essays.some(({ value }) => value === slug))
        .map((slug) => ({ value: slug, label: slug })),
      ...essays,
    ];
    const cited = record.bibliography.filter((ref) => !ref.inline).map(({ key }) => key);
    const works = [
      ...cited
        .filter((key) => !built.bibliography.some(({ id }) => id === key))
        .map((key) => ({ id: key, citation: key })),
      ...built.bibliography,
    ];
    const inline = record.bibliography.length - cited.length;
    panel.append(
      field('Its essay', essay),
      h(
        'details',
        {},
        h('summary', {}, `Related essays (${record.relatedEssaySlugs.length})`),
        ...related.map(({ value, label }) =>
          tick('relatedEssaySlugs', value, label, record.relatedEssaySlugs.includes(value)),
        ),
      ),
      h(
        'details',
        {},
        h('summary', {}, `Bibliography (${cited.length})`),
        inline > 0 && h('p', { class: 'muted' }, `${inline} inline citation(s) stay as they are.`),
        ...works.map(({ id, citation }) => tick('bibliography', id, citation, cited.includes(id))),
      ),
    );
  }

  panel.append(
    h(
      'div',
      { class: 'actions' },
      button('Review rooms and links', () =>
        propose(() =>
          planRelations(
            snapshot.records,
            record,
            {
              room: room.value || null,
              secondaryRooms: ticked(panel, 'secondaryRooms'),
              roomAnchor: ticked(panel, 'roomAnchor').length > 0,
              ...(essay
                ? {
                    essaySlug: essay.value,
                    relatedEssaySlugs: ticked(panel, 'relatedEssaySlugs'),
                    bibliography: ticked(panel, 'bibliography'),
                  }
                : {}),
            },
            today(),
            built.linkedFrom,
          ),
        ),
      ),
    ),
  );
  return panel;
}
