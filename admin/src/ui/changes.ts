/**
 * The change panel of an essay or a map. Each button plans a change and shows
 * it for review; only "Commit to main" writes anything.
 */
import {
  mapsOnlyUsedBy,
  planRelations,
  planRelease,
  type Plan,
  type ReleaseChange,
} from '../lib/changes';
import { summariseChecks } from '../lib/checks';
import { changedLines, editRecord } from '../lib/fields';
import { GitHub, MovedError } from '../lib/github';
import { STATE_LABELS, commitUrl } from '../lib/links';
import { UNSCHEDULED, releaseState } from '../lib/model';
import type { EditableRecord } from '../lib/records';
import { loadSnapshot, type BuiltIndex, type Snapshot } from '../lib/snapshot';
import { expiry, readToken } from '../lib/token';
import {
  button,
  field,
  h,
  input,
  link,
  messageOf,
  needToken,
  problems,
  select,
  tick,
  ticked,
  today,
} from './dom';

const CHECK_EVERY = 20_000;
/** CI and Cloudflare take minutes; stop asking after half an hour. */
const CHECK_FOR = 30 * 60_000;

export async function mountChanges(root: HTMLElement) {
  const path = root.dataset.changes!;
  const repo = root.dataset.repository!;
  const body = root.querySelector<HTMLElement>('[data-body]')!;
  const stored = readToken();
  if (!stored) {
    body.replaceChildren(needToken('Changing this record'));
    return;
  }
  const github = new GitHub(stored.token);
  let built: BuiltIndex | null = null;

  /** Reads the record from `main` and draws its controls under `notice`. */
  async function show(notice?: HTMLElement) {
    try {
      built ??= await fetch('/index.json').then((response) => {
        if (!response.ok) throw new Error(`The console's index did not load (${response.status}).`);
        return response.json() as Promise<BuiltIndex>;
      });
      const snapshot = await loadSnapshot(github, repo, built!);
      const record = snapshot.records.find((candidate) => candidate.path === path);
      if (!record) throw new Error('This record is no longer on main.');
      draw(snapshot, record, notice);
    } catch (error) {
      body.replaceChildren(
        ...(notice ? [notice] : []),
        problems([messageOf(error)]),
        button('Try again', () => void show(notice)),
      );
    }
  }

  function draw(snapshot: Snapshot, record: EditableRecord, notice?: HTMLElement) {
    const review = h('div', { class: 'panel' });
    const propose = (plan: () => Plan) => void showReview(review, snapshot, plan());
    const tokenAge = expiry(stored!.expires, today());
    body.replaceChildren(
      ...(notice ? [notice] : []),
      ...(tokenAge.warn ? [h('p', { class: 'notice' }, tokenAge.text)] : []),
      ...(snapshot.refreshed
        ? [
            h(
              'p',
              { class: 'notice' },
              'Records have changed since this console was built. The controls below use what is on main now; the rest of the page catches up when the console rebuilds.',
            ),
          ]
        : []),
      releasePanel(snapshot, record, built!, propose),
      relationsPanel(snapshot, record, built!, propose),
      review,
    );
  }

  async function showReview(review: HTMLElement, snapshot: Snapshot, plan: Plan) {
    const heading = h('h3', { tabindex: '-1' }, 'Review');
    const cancel = button('Cancel', () => review.replaceChildren());
    const open = (...children: HTMLElement[]) => {
      review.replaceChildren(heading, ...children);
      heading.focus();
    };
    if (plan.blockers.length) {
      open(
        h('p', {}, 'This change is refused:'),
        problems(plan.blockers),
        h('div', { class: 'actions' }, cancel),
      );
      return;
    }
    open(h('p', { class: 'muted' }, 'Reading the files…'));
    try {
      const files = await Promise.all(
        plan.edits.map(async ({ record, edits }) => {
          const before = await github.file(repo, record.path, snapshot.head);
          const content = editRecord(record.kind, before, edits);
          return { path: record.path, content, diff: changedLines(before, content) };
        }),
      );
      const commit = button(
        'Commit to main',
        () => {
          commit.disabled = cancel.disabled = true;
          void save(snapshot, plan.message, files, review, () => {
            commit.disabled = cancel.disabled = false;
          });
        },
        true,
      );
      open(
        h('p', {}, h('strong', {}, plan.message)),
        ...plan.notes.map((note) => h('p', { class: 'notice' }, note)),
        ...files.map((file) =>
          h(
            'div',
            { class: 'card' },
            h('span', { class: 'meta' }, file.path),
            h(
              'pre',
              { class: 'diff' },
              ...file.diff.map(({ sign, text }) =>
                h('span', { class: sign === '+' ? 'add' : 'remove' }, `${sign} ${text}\n`),
              ),
            ),
          ),
        ),
        h('div', { class: 'actions' }, commit, cancel),
      );
    } catch (error) {
      open(problems([messageOf(error)]), h('div', { class: 'actions' }, cancel));
    }
  }

  async function save(
    snapshot: Snapshot,
    message: string,
    files: { path: string; content: string }[],
    review: HTMLElement,
    unlock: () => void,
  ) {
    try {
      const sha = await github.commit(
        repo,
        snapshot.head,
        files.map(({ path: file, content }) => ({ path: file, content })),
        message,
      );
      await show(committed(sha, message));
      body.querySelector<HTMLElement>('[data-committed]')?.focus();
    } catch (error) {
      if (error instanceof MovedError) {
        await show(problems([`${error.message} Review the change again.`]));
      } else {
        unlock();
        review.append(problems([messageOf(error)]));
      }
    }
  }

  /** The commit just made, with its checks as they come in (task 3.6). */
  function committed(sha: string, message: string) {
    const status = h('span', { class: 'meta', 'data-checks': true }, 'Waiting for its checks…');
    const failures = h('ul', { class: 'meta' });
    const started = Date.now();
    const ask = async () => {
      try {
        const summary = summariseChecks(await github.checks(repo, sha));
        const failed = summary.result === 'failed';
        status.textContent =
          summary.text +
          (failed ? '. If the site’s own build failed, the previous version stays live.' : '');
        failures.replaceChildren(
          ...summary.failed.map((run) => h('li', {}, link(run.html_url, run.name))),
        );
        if (summary.result === 'passed' || summary.result === 'superseded') return;
        if (failed && !summary.pending) return;
      } catch (error) {
        status.textContent = `Could not read its checks: ${messageOf(error)}`;
      }
      if (Date.now() - started < CHECK_FOR) setTimeout(() => void ask(), CHECK_EVERY);
      else status.textContent += ' Stopped asking; open the commit to see the rest.';
    };
    void ask();
    return h(
      'div',
      { class: 'card', tabindex: '-1', 'data-committed': true },
      h('span', { class: 'card-title' }, 'Committed: ', link(commitUrl(sha), message)),
      status,
      failures,
    );
  }

  await show();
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
