/**
 * What every change in the console goes through: the records as they are on
 * `main`, a plan, its review, one commit and that commit's checks. Only
 * "Commit to main" writes anything, and only the editor sees the controls (D47).
 */
import type { Plan } from '../lib/changes';
import { summariseChecks } from '../lib/checks';
import { changedLines, editRecord, type DiffLine } from '../lib/fields';
import { GitHub, MovedError } from '../lib/github';
import { commitUrl } from '../lib/links';
import { readRole } from '../lib/role';
import { loadSnapshot, type BuiltIndex, type Snapshot } from '../lib/snapshot';
import { expiry, readToken } from '../lib/token';
import { button, h, link, messageOf, needToken, problems, today } from './dom';

const CHECK_EVERY = 20_000;
/** CI and Cloudflare take minutes; stop asking after half an hour. */
const CHECK_FOR = 30 * 60_000;

export interface Bench {
  snapshot: Snapshot;
  built: BuiltIndex;
  /** Shows a plan for review under the controls. */
  propose: (plan: () => Plan) => void;
}

interface ReviewedFile {
  path: string;
  content: string;
  diff: DiffLine[];
}

interface Options {
  /** The controls, drawn again after each commit. May throw to say why there are none. */
  draw: (bench: Bench) => HTMLElement[];
  /** Runs once the commit is made, in place of drawing the controls again. */
  after?: (card: HTMLElement) => Promise<void>;
  /** Runs once the commit is made and before the controls are drawn again: empties a form. */
  reset?: () => void;
  /** What needs a token, as the start of a sentence. */
  what?: string;
}

export async function mountWorkbench(
  body: HTMLElement,
  repo: string,
  { draw, after, reset, what = 'Changing this record' }: Options,
): Promise<void> {
  const stored = readToken();
  if (!stored) {
    body.replaceChildren(needToken(what));
    return;
  }
  const github = new GitHub(stored.token);
  let built: BuiltIndex | null = null;

  /** Reads the records from `main` and draws the controls under `notice`. */
  async function show(notice?: HTMLElement) {
    try {
      if ((await readRole(github, repo)) !== 'editor') {
        body.replaceChildren(
          h(
            'p',
            { class: 'muted', 'data-read-only': true },
            'Read-only: only the editor changes records. You can propose a change instead.',
          ),
        );
        return;
      }
      built ??= await fetch('/index.json').then((response) => {
        if (!response.ok) throw new Error(`The console's index did not load (${response.status}).`);
        return response.json() as Promise<BuiltIndex>;
      });
      const snapshot = await loadSnapshot(github, repo, built!);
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
        ...draw({ snapshot, built: built!, propose }),
        review,
      );
    } catch (error) {
      body.replaceChildren(
        ...(notice ? [notice] : []),
        problems([messageOf(error)]),
        button('Try again', () => void show(notice)),
      );
    }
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
        plan.edits.map(async ({ record, edits }): Promise<ReviewedFile> => {
          const before = await github.file(repo, record.path, snapshot.head);
          const content = editRecord(record.kind, before, edits);
          return { path: record.path, content, diff: changedLines(before, content) };
        }),
      );
      for (const { path, content, keep } of plan.creates ?? []) {
        if (await github.exists(repo, path, snapshot.head)) {
          if (keep) continue;
          throw new Error(`${path} is on main already; nothing was changed.`);
        }
        const diff = content
          .trimEnd()
          .split('\n')
          .map((text) => ({ sign: '+' as const, text }));
        files.push({ path, content, diff });
      }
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
      const card = committed(sha, message);
      reset?.();
      if (after) body.replaceChildren(card);
      else await show(card);
      body.querySelector<HTMLElement>('[data-committed]')?.focus();
      if (after) await after(card);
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
