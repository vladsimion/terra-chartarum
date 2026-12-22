/** Lists open proposals, files new ones and records decisions on them. */
import { planNewEssay, slugify } from '../lib/changes';
import { GitHub, GitHubError } from '../lib/github';
import { fileUrl } from '../lib/links';
import { manifestPath } from '../lib/records';
import { readRole, type Role } from '../lib/role';
import {
  PROPOSALS_REPOSITORY,
  decide,
  draftProblems,
  fileProposal,
  ideaProblems,
  isTicket,
  issueFrom,
  issueFromIdea,
  openProposals,
  readIdea,
  recordLabel,
  targetHref,
  type Decision,
  type Draft,
  type Proposal,
  type Target,
} from '../lib/proposals';
import { readToken } from '../lib/token';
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
  textarea,
  today,
} from './dom';
import { mountWorkbench } from './workbench';

type Option = { value: string; label: string };

export async function mountProposals(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>('[data-body]')!;
  const { kind, id } = root.dataset as { kind?: Target; id?: string };
  const repo = root.dataset.repository!;
  const stored = readToken();
  if (!stored) {
    body.replaceChildren(needToken(kind ? 'Proposing a change' : 'Listing proposals'));
    return;
  }
  const github = new GitHub(stored.token);
  const list = h('div', { class: 'panel' }, h('p', { class: 'muted' }, 'Loading…'));
  const passages = JSON.parse(root.dataset.passages ?? '[]') as string[];
  body.replaceChildren(list);
  const filed = (proposal: Proposal) => void refresh(proposal);
  if (kind === 'new-essay') {
    const options = (name: string) => JSON.parse(root.dataset[name] ?? '[]') as Option[];
    body.append(ideaForm(github, options('rooms'), options('programmes'), filed));
  } else if (kind && id) body.append(form(github, kind, id, passages, filed));
  // Until GitHub says otherwise, nobody is the editor.
  let role: Role = 'contributor';
  const asked = readRole(github, repo).then(
    (answer) => void (role = answer),
    () => {},
  );

  /** GitHub's list lags a few seconds behind a write, so `filed` is merged in. */
  async function refresh(filed?: Proposal, decided?: number) {
    try {
      await asked;
      const found = await openProposals(github, kind && id ? recordLabel(kind, id) : undefined);
      const proposals = found.filter(({ number }) => number !== decided);
      if (filed && !proposals.some(({ number }) => number === filed.number))
        proposals.unshift(filed);
      list.replaceChildren(
        proposals.length
          ? h('ul', { class: 'cards' }, ...proposals.map((proposal) => h('li', {}, card(proposal))))
          : h('p', { class: 'muted' }, 'No open proposals.'),
      );
    } catch (error) {
      const missing = error instanceof GitHubError && error.status === 404;
      list.replaceChildren(
        problems([
          missing
            ? `The token cannot see ${PROPOSALS_REPOSITORY}. Create the repository, or add it to the token, then reload.`
            : messageOf(error),
        ]),
      );
    }
  }

  function card(proposal: Proposal) {
    const { record } = proposal;
    const idea = record?.kind === 'new-essay';
    const status = h('div', { class: 'panel' });
    const act = async (decision: Decision) => {
      for (const control of status.querySelectorAll('button')) control.disabled = true;
      try {
        await decide(github, proposal, decision);
        if (decision.status === 'reviewed') await refresh({ ...proposal, status: 'reviewed' });
        else await refresh(undefined, proposal.number);
      } catch (error) {
        for (const control of status.querySelectorAll('button')) control.disabled = false;
        status.append(problems([messageOf(error)]));
      }
    };
    if (role === 'editor') decisions(status, proposal, idea, act);
    return h(
      'details',
      { class: 'card' },
      h('summary', {}, `${proposal.title} (${proposal.status})`),
      h(
        'p',
        { class: 'meta' },
        h('span', {}, proposal.createdAt),
        link(proposal.url, `Issue ${proposal.number}`),
        !kind && record && link(targetHref(record.kind, record.id), `${record.kind} ${record.id}`),
      ),
      h('pre', { class: 'prewrap' }, proposal.body),
      status,
    );
  }

  /** The editor's controls on one proposal (D37); a new essay is accepted by adding it (D50). */
  function decisions(
    status: HTMLElement,
    proposal: Proposal,
    idea: boolean,
    act: (decision: Decision) => Promise<void>,
  ) {
    const ticket = input('text', 'ticket');
    ticket.placeholder = 'KAN-600';
    const why = input('text', 'why');
    status.append(
      ...(idea ? [] : [field('KAN ticket (needed to accept)', ticket)]),
      field('Reason for declining (optional)', why),
      h(
        'div',
        { class: 'actions' },
        proposal.status === 'open' &&
          button('Mark reviewed', () => void act({ status: 'reviewed' })),
        idea
          ? button('Accept as a concept', () => acceptIdea(status, github, repo, proposal, refresh))
          : button('Accept', () => {
              const key = ticket.value.trim().toUpperCase();
              if (isTicket(key)) void act({ status: 'accepted', ticket: key });
              else {
                ticket.setCustomValidity('Create the KAN ticket first, then give its key.');
                ticket.reportValidity();
                ticket.setCustomValidity('');
              }
            }),
        button('Decline', () => void act({ status: 'declined', reason: why.value })),
      ),
    );
  }

  await refresh();
}

/**
 * Accepts a new essay (D50): the editor completes the concept, one commit adds
 * its manifest, and the issue then closes with a link to it.
 */
function acceptIdea(
  status: HTMLElement,
  github: GitHub,
  repo: string,
  proposal: Proposal,
  refresh: (filed?: Proposal, decided?: number) => Promise<void>,
) {
  const idea = readIdea(proposal.body);
  const title = input('text', 'title', idea.title);
  const slug = input('text', 'slug', slugify(idea.title));
  const thesis = textarea('thesis');
  thesis.value = idea.question;
  const why = textarea('whyThisSite');
  why.value = idea.reason;
  const body = h('div', { 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Loading…'));
  status.replaceChildren(body);

  const close = async (card: HTMLElement) => {
    try {
      const added = slug.value.trim();
      await decide(github, proposal, {
        status: 'accepted',
        manifest: { slug: added, url: fileUrl(manifestPath(added)) },
      });
      card.append(h('p', {}, 'The proposal is accepted and closed.'));
    } catch (error) {
      const retry = h(
        'div',
        {},
        problems([`The concept is added, but its proposal is still open: ${messageOf(error)}`]),
        button('Close the proposal', () => {
          retry.remove();
          void close(card);
        }),
      );
      card.append(retry);
    }
  };

  void mountWorkbench(body, repo, {
    draw({ snapshot, built, propose }) {
      const rooms = built.rooms.map((room) => ({ value: room.slug, label: room.title }));
      const room = select('room', [{ value: '', label: 'Choose a room' }, ...rooms], '');
      if (rooms.some(({ value }) => value === idea.room)) room.value = idea.room;
      const codes = snapshot.programmes.map(({ id }) => id);
      const programme = select(
        'programme',
        [
          { value: '', label: 'none' },
          ...snapshot.programmes.map(({ id, title: name }) => ({ value: id, label: name })),
        ],
        codes.includes(idea.programme) ? idea.programme : '',
      );
      return [
        h(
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
                  proposal.number,
                  today(),
                ),
              ),
            ),
            button('Back', () => void refresh()),
          ),
        ),
      ];
    },
    after: close,
  });
}

/** Files what the fields say, or names what is missing. */
function filing(
  github: GitHub,
  label: string,
  read: () => { missing: string[]; issue: () => ReturnType<typeof issueFrom> },
  controls: { value: string }[],
  filed: (proposal: Proposal) => void,
) {
  const answer = h('div', {});
  const submit = button(
    label,
    async () => {
      const { missing, issue } = read();
      if (missing.length) {
        answer.replaceChildren(problems(missing));
        return;
      }
      submit.disabled = true;
      try {
        const proposal = await fileProposal(github, issue());
        for (const control of controls) control.value = '';
        answer.replaceChildren(
          h('p', {}, 'Filed as ', link(proposal.url, `issue ${proposal.number}`), '.'),
        );
        filed(proposal);
      } catch (error) {
        answer.replaceChildren(problems([messageOf(error)]));
      }
      submit.disabled = false;
    },
    true,
  );
  return [h('div', { class: 'actions' }, submit), answer];
}

function ideaForm(
  github: GitHub,
  rooms: Option[],
  programmes: Option[],
  filed: (proposal: Proposal) => void,
) {
  const title = input('text', 'title');
  const question = textarea('question');
  const room = select('room', [{ value: '', label: 'Choose a room' }, ...rooms], '');
  const programme = select('programme', [{ value: '', label: 'none' }, ...programmes], '');
  const reason = textarea('reason');
  const read = () => {
    const idea = {
      title: title.value,
      question: question.value,
      room: room.value,
      programme: programme.value,
      reason: reason.value,
    };
    return { missing: ideaProblems(idea), issue: () => issueFromIdea(idea) };
  };
  return h(
    'details',
    { 'data-propose': true },
    h('summary', {}, 'Propose a new essay'),
    h(
      'div',
      { class: 'panel' },
      field('Title', title),
      field('The question it asks', question),
      field('Room', room),
      field('Programme (optional)', programme),
      field('Why it belongs on this site', reason),
      ...filing(github, 'File proposal', read, [title, question, reason], filed),
    ),
  );
}

const WHOLE: Partial<Record<Target, string>> = {
  essay: 'Whole essay',
  map: 'Whole record',
  page: 'Whole page',
  navigation: 'Whole navigation',
};

function form(
  github: GitHub,
  kind: Draft['kind'],
  id: string,
  passages: string[],
  filed: (proposal: Proposal) => void,
) {
  const whole = WHOLE[kind];
  const sections = [...passages, ...(whole ? [whole] : [])];
  const section = select(
    'section',
    sections.map((value) => ({ value, label: value })),
    sections[0],
  );
  const quote = textarea('quote');
  const change = textarea('change');
  const reason = textarea('reason');
  const source = input('text', 'source');
  const read = () => {
    const draft: Draft = {
      kind,
      id,
      section: section.value,
      quote: quote.value,
      change: change.value,
      reason: reason.value,
      source: source.value,
    };
    return { missing: draftProblems(draft), issue: () => issueFrom(draft) };
  };
  return h(
    'details',
    { 'data-propose': true },
    h('summary', {}, 'Propose a change'),
    h(
      'div',
      { class: 'panel' },
      field(kind === 'essay' || kind === 'page' ? 'Section' : 'Field', section),
      field('The words it is about', quote),
      field('Proposed change', change),
      field('Reason', reason),
      field('Source (optional)', source),
      ...filing(github, 'File proposal', read, [quote, change, reason, source], filed),
    ),
  );
}
