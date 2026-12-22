/** A pass or fail line per validator of the last build of `main` (D44). */
import { GitHub } from '../lib/github';
import { commitUrl } from '../lib/links';
import { readToken } from '../lib/token';
import { lastValidators } from '../lib/validators';
import { h, link, messageOf, problems } from './dom';

const WORDS: Record<string, string> = {
  success: 'Passed',
  failure: 'Failed',
  cancelled: 'Stopped',
  skipped: 'Not run',
  running: 'Running',
};

export async function mountValidators(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>('[data-body]')!;
  const repo = root.dataset.repository!;
  try {
    const run = await lastValidators(new GitHub(readToken()?.token ?? null), repo)
      // The token may not read Actions, or may have expired; the repository is public.
      .catch(() => lastValidators(new GitHub(null), repo));
    if (!run) {
      body.replaceChildren(h('p', { class: 'muted' }, 'CI has not run on main yet.'));
      return;
    }
    body.replaceChildren(
      h(
        'p',
        { class: 'meta' },
        link(run.url, `CI of ${run.date}`),
        link(commitUrl(run.commit), run.commit.slice(0, 7)),
      ),
      run.validators.length
        ? h(
            'ul',
            { class: 'cards' },
            ...run.validators.map(({ name, result, url }) =>
              h(
                'li',
                { class: 'card', 'data-result': result },
                link(url, name),
                h(
                  'span',
                  { class: result === 'failure' ? 'meta problem' : 'meta' },
                  WORDS[result] ?? result,
                ),
              ),
            ),
          )
        : h('p', { class: 'muted' }, 'This run has no validator steps yet.'),
    );
  } catch (error) {
    body.replaceChildren(problems([messageOf(error)]));
  }
}
