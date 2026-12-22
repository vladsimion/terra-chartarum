/** Saves, checks and removes the token. */
import { isDate } from '../lib/changes';
import { GitHub, GitHubError } from '../lib/github';
import { addDays } from '../lib/model';
import { readRole } from '../lib/role';
import { expiry, forgetToken, isClassic, isFineGrained, readToken, saveToken } from '../lib/token';
import { button, field, h, input, messageOf, problems, today } from './dom';

export function mountSettings(root: HTMLElement) {
  const { repository, proposalsRepository } = root.dataset as Record<string, string>;
  const status = h('div', { class: 'panel', 'aria-live': 'polite' });
  const token = input('password', 'token');
  const expires = input('date', 'expires', addDays(today(), 90));
  const answer = h('div', {});

  async function check(github: GitHub, repo: string, write: boolean) {
    try {
      const { permissions } = await github.repository(repo);
      if (write) {
        return permissions?.push
          ? `${repo}: you are the editor, with every control.`
          : `${repo}: you are a contributor. You see everything and can file proposals.`;
      }
      return `${repo}: found.`;
    } catch (error) {
      if (error instanceof GitHubError && error.status === 404) {
        return `${repo}: not found. Create it, or add it to the token.`;
      }
      return `${repo}: ${messageOf(error)}`;
    }
  }

  async function show() {
    const stored = readToken();
    if (!stored) {
      status.replaceChildren(h('p', { class: 'muted' }, 'No token in this browser.'));
      return;
    }
    const { text, warn } = expiry(stored.expires, today());
    const access = h('ul', {}, h('li', {}, 'Asking GitHub…'));
    status.replaceChildren(
      h('p', { class: warn ? 'notice' : '', 'data-expiry': true }, text),
      access,
      h(
        'p',
        { class: 'muted' },
        'GitHub does not say here which permissions a token carries; the first change or proposal shows it.',
      ),
      h(
        'div',
        { class: 'actions' },
        button('Remove token from this browser', () => {
          forgetToken();
          void show();
        }),
      ),
    );
    const github = new GitHub(stored.token);
    const lines = await Promise.all([
      check(github, repository, true),
      check(github, proposalsRepository, false),
    ]);
    access.replaceChildren(...lines.map((line) => h('li', {}, line)));
  }

  root.replaceChildren(
    status,
    h(
      'div',
      { class: 'panel' },
      field('Token', token),
      field('Expires on', expires),
      h(
        'div',
        { class: 'actions' },
        button(
          'Save token',
          async () => {
            const value = token.value.trim();
            const wrong = [
              !isFineGrained(value) &&
                !isClassic(value) &&
                'That is not a GitHub token: it should start with github_pat_, or ghp_ for a contributor.',
              !isDate(expires.value) && 'Give the expiration date.',
            ].filter((problem) => problem !== false);
            answer.replaceChildren(...(wrong.length ? [problems(wrong)] : []));
            if (wrong.length) return;
            if (isClassic(value)) {
              // A classic token reaches everything its owner can; the editor has a narrower kind.
              try {
                if ((await readRole(new GitHub(value), repository)) === 'editor') {
                  answer.replaceChildren(
                    problems([
                      'The editor needs a fine-grained token, which starts with github_pat_. This one was not saved.',
                    ]),
                  );
                  return;
                }
              } catch (error) {
                answer.replaceChildren(problems([messageOf(error)]));
                return;
              }
            }
            saveToken({ token: value, expires: expires.value });
            token.value = '';
            void show();
          },
          true,
        ),
      ),
      answer,
    ),
  );
  void show();
}
