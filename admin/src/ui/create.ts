/** The forms that add a record: a planned essay (D50, D51), a programme and an essay's page (D52). */
import { planNewEssay, slugify } from '../lib/changes';
import { planNewProgramme, planStartEssay } from '../lib/create';
import type { ManifestRecord } from '../lib/records';
import type { EssayIdea } from '../lib/proposals';
import { button, field, h, input, select, textarea, today } from './dom';
import type { Bench } from './workbench';

/** Fills the address from the title until someone types an address. */
function follow(title: HTMLInputElement, address: HTMLInputElement) {
  let own = false;
  address.addEventListener('input', () => (own = address.value !== ''));
  title.addEventListener('input', () => {
    if (!own) address.value = slugify(title.value);
  });
}

/** Folded, unless something is typed: a review that has to be repeated must not hide it. */
function folded(summary: string, open: boolean, ...children: HTMLElement[]) {
  return h('details', { open, 'data-create': true }, h('summary', {}, summary), ...children);
}

/**
 * A new essay at stage concept, from a proposal or from nothing. The fields
 * outlive a redraw; the function returned draws them on the bench.
 */
export function conceptForm(idea: EssayIdea, proposal: number | null, ...more: HTMLElement[]) {
  const title = input('text', 'title', idea.title);
  const slug = input('text', 'slug', slugify(idea.title));
  follow(title, slug);
  const thesis = textarea('thesis');
  thesis.value = idea.question;
  const why = textarea('whyThisSite');
  why.value = idea.reason;
  let [roomNow, programmeNow] = [idea.room, idea.programme];

  const draw = ({ snapshot, built, propose }: Bench) => {
    const rooms = built.rooms.map((room) => ({ value: room.slug, label: room.title }));
    const room = select('room', [{ value: '', label: 'Choose a room' }, ...rooms], '');
    if (rooms.some(({ value }) => value === roomNow)) room.value = roomNow;
    room.addEventListener('change', () => (roomNow = room.value));
    const codes = snapshot.programmes.map(({ id }) => id);
    const programme = programmeSelect(snapshot.programmes, programmeNow);
    programme.addEventListener('change', () => (programmeNow = programme.value));
    return h(
      'div',
      { class: 'panel' },
      h('h3', {}, 'New essay, at stage concept'),
      field('Title', title),
      field('Address', slug),
      field('Room', room),
      field('Programme', programme),
      field('Question or thesis (public)', thesis),
      field('Why this site (public)', why),
      h(
        'div',
        { class: 'actions' },
        button('Review the concept', () =>
          propose(() =>
            planNewEssay(
              [...snapshot.manifests, ...snapshot.records.filter((r) => r.kind === 'essay')],
              built.rooms.map((one) => one.slug),
              codes,
              {
                slug: slug.value.trim(),
                title: title.value,
                room: room.value,
                programme: programme.value || null,
                thesis: thesis.value,
                whyThisSite: why.value,
              },
              proposal,
              today(),
            ),
          ),
        ),
        ...more,
      ),
    );
  };
  return {
    draw,
    slug: () => slug.value.trim(),
    folded: (bench: Bench) => [folded('Add an essay', title.value !== '', draw(bench))],
  };
}

/** A programme to choose, or none. An unknown one counts as none. */
export function programmeSelect(programmes: { id: string; title: string }[], current: string) {
  return select(
    'programme',
    [
      { value: '', label: 'none' },
      ...programmes.map(({ id, title }) => ({ value: id, label: title })),
    ],
    programmes.some(({ id }) => id === current) ? current : '',
  );
}

/** What a programme's state asks for, for a new one and an existing one. */
export function programmeFields(
  states: string[],
  now: { state: string; restart: string; dossier: string; epic: string },
) {
  const state = select(
    'state',
    states.map((value) => ({ value, label: value })),
    now.state,
  );
  const restart = input('text', 'restart', now.restart);
  const restartField = field('Restart condition (needed to park)', restart);
  const dossier = input('url', 'dossier', now.dossier);
  const epic = input('text', 'epic', now.epic);
  const showRestart = () => (restartField.hidden = state.value !== 'parked');
  state.addEventListener('change', showRestart);
  showRestart();
  return {
    fields: [
      field('State', state),
      restartField,
      field('Dossier in Confluence (needed from registered on)', dossier),
      field('Jira epic (needed from registered on)', epic),
    ],
    read: () => ({
      state: state.value,
      restartCondition: restart.value,
      dossier: dossier.value,
      jiraEpic: epic.value,
    }),
  };
}

/** A new programme. As in `conceptForm`, what is typed outlives a redraw. */
export function programmeForm() {
  const title = input('text', 'title');
  const code = input('text', 'code');
  follow(title, code);
  const note = input('text', 'note');
  let rest: ReturnType<typeof programmeFields> | null = null;
  return ({ snapshot, built, propose }: Bench) => {
    rest ??= programmeFields(built.programmeStates, {
      state: built.programmeStates[0],
      restart: '',
      dossier: '',
      epic: '',
    });
    const { fields, read } = rest;
    return [
      folded(
        'Add a programme',
        title.value !== '',
        h(
          'div',
          { class: 'panel' },
          field('Title', title),
          field('Code (its short name in addresses)', code),
          ...fields,
          field('Note (optional, public)', note),
          h(
            'div',
            { class: 'actions' },
            button('Review the new programme', () =>
              propose(() =>
                planNewProgramme(snapshot.programmes, {
                  ...read(),
                  code: code.value.trim(),
                  title: title.value,
                  note: note.value,
                }),
              ),
            ),
          ),
        ),
      ),
    ];
  };
}

/** Starts the page of an essay that has only a manifest. */
export function startPanel({ snapshot, built, propose }: Bench, manifest: ManifestRecord) {
  const subtitle = input('text', 'subtitle', manifest.subtitle ?? '');
  const summary = textarea('summary');
  const rooms = built.rooms.map((room) => ({ value: room.slug, label: room.title }));
  const room = select(
    'startRoom',
    [{ value: '', label: 'Choose a room' }, ...rooms],
    manifest.room ?? '',
  );
  const from = input('number', 'yearFrom');
  const to = input('number', 'yearTo');
  return h(
    'div',
    { class: 'panel' },
    h('h3', {}, 'Start writing'),
    h(
      'p',
      { class: 'muted' },
      'Creates the essay’s page, held, with a placeholder text and cover. You then write it on GitHub.',
    ),
    field('Subtitle', subtitle),
    field('Summary, one or two sentences', summary),
    field('Primary room', room),
    field('First year it covers (minus for BC)', from),
    field('Last year it covers', to),
    h(
      'div',
      { class: 'actions' },
      button('Start the essay', () =>
        propose(() =>
          planStartEssay(
            manifest,
            snapshot.records,
            built.rooms.map(({ slug }) => slug),
            {
              subtitle: subtitle.value,
              summary: summary.value,
              room: room.value,
              yearFrom: from.value,
              yearTo: to.value,
            },
            today(),
          ),
        ),
      ),
    ),
  );
}
