/** Lists open proposals, files new ones and records decisions on them. */
import type { RecordKind } from '../lib/fields';
import { GitHub, GitHubError } from '../lib/github';
import {
  PROPOSALS_REPOSITORY,
  decide,
  draftProblems,
  fileProposal,
  isTicket,
  openProposals,
  recordLabel,
  type Decision,
  type Draft,
  type Proposal,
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
} from './dom';

export async function mountProposals(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>('[data-body]')!;
  const { kind, id } = root.dataset as { kind?: RecordKind; id?: string };
  const stored = readToken();
  if (!stored) {
    body.replaceChildren(needToken(kind ? 'Proposing a change' : 'Listing proposals'));
    return;
  }
  const github = new GitHub(stored.token);
  const list = h('div', { class: 'panel' }, h('p', { class: 'muted' }, 'Loading…'));
  const passages = JSON.parse(root.dataset.passages ?? '[]') as string[];
  body.replaceChildren(list);
  if (kind && id) body.append(form(github, kind, id, passages, (filed) => void refresh(filed)));

  /** GitHub's list lags a few seconds behind a write, so `filed` is merged in. */
  async function refresh(filed?: Proposal, decided?: number) {
    try {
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
    const ticket = input('text', 'ticket');
    ticket.placeholder = 'KAN-600';
    const why = input('text', 'why');
    status.append(
      field('KAN ticket (needed to accept)', ticket),
      field('Reason for declining (optional)', why),
      h(
        'div',
        { class: 'actions' },
        proposal.status === 'open' &&
          button('Mark reviewed', () => void act({ status: 'reviewed' })),
        button('Accept', () => {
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
    return h(
      'details',
      { class: 'card' },
      h('summary', {}, `${proposal.title} (${proposal.status})`),
      h(
        'p',
        { class: 'meta' },
        h('span', {}, proposal.createdAt),
        link(proposal.url, `Issue ${proposal.number}`),
        !kind && record && link(`/${record.kind}s/${record.id}/`, `${record.kind} ${record.id}`),
      ),
      h('pre', { class: 'prewrap' }, proposal.body),
      status,
    );
  }

  await refresh();
}

function form(
  github: GitHub,
  kind: RecordKind,
  id: string,
  passages: string[],
  filed: (proposal: Proposal) => void,
) {
  const whole = kind === 'essay' ? 'Whole essay' : 'Whole record';
  const section = select(
    'section',
    [...passages, whole].map((value) => ({ value, label: value })),
    passages[0] ?? whole,
  );
  const quote = textarea('quote');
  const change = textarea('change');
  const reason = textarea('reason');
  const source = input('text', 'source');
  const answer = h('div', {});
  const submit = button(
    'File proposal',
    async () => {
      const draft: Draft = {
        kind,
        id,
        section: section.value,
        quote: quote.value,
        change: change.value,
        reason: reason.value,
        source: source.value,
      };
      const missing = draftProblems(draft);
      if (missing.length) {
        answer.replaceChildren(problems(missing));
        return;
      }
      submit.disabled = true;
      try {
        const proposal = await fileProposal(github, draft);
        for (const control of [quote, change, reason, source]) control.value = '';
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
  return h(
    'details',
    { 'data-propose': true },
    h('summary', {}, 'Propose a change'),
    h(
      'div',
      { class: 'panel' },
      field(kind === 'essay' ? 'Section' : 'Field', section),
      field('The words it is about', quote),
      field('Proposed change', change),
      field('Reason', reason),
      field('Source (optional)', source),
      h('div', { class: 'actions' }, submit),
      answer,
    ),
  );
}
