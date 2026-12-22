/**
 * Change proposals (D34, D35, D37): issues in a private repository, labelled
 * by record and by status. Filing one never touches this repository.
 */
import { GitHubError, type GitHub } from './github';
import { JIRA } from './links';

export const PROPOSALS_REPOSITORY = 'vladsimion/terra-chartarum-proposals';

export const STATUSES = ['open', 'reviewed', 'accepted', 'declined'] as const;
export type Status = (typeof STATUSES)[number];

const COLOURS: Record<Status, string> = {
  open: '7fb6e0',
  reviewed: 'd4b87a',
  accepted: '96cc84',
  declined: 'b0a68f',
};

/** What a proposal can be about (D34, D40), or a new essay (D50). */
export const TARGETS = ['essay', 'map', 'room', 'navigation', 'page', 'new-essay'] as const;
export type Target = (typeof TARGETS)[number];

/** Where the console shows a target. */
export function targetHref(kind: Target, id: string): string {
  if (kind === 'essay' || kind === 'map' || kind === 'room') return `/${kind}s/${id}/`;
  return kind === 'new-essay' ? '/essays/#propose' : '/site/';
}

export const statusLabel = (status: Status) => `status:${status}`;
export const recordLabel = (kind: Target, id: string) => `${kind}:${id}`;

export interface Draft {
  kind: Exclude<Target, 'new-essay'>;
  id: string;
  /** A heading of the essay or a field of the map. */
  section: string;
  quote: string;
  change: string;
  reason: string;
  source: string;
}

export interface Proposal {
  number: number;
  title: string;
  body: string;
  url: string;
  createdAt: string;
  status: Status;
  /** The record it is about, from its label; null on an issue filed by hand. */
  record: { kind: Target; id: string } | null;
}

interface Issue {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  created_at: string;
  labels: { name: string }[];
  pull_request?: unknown;
}

export function draftProblems(draft: Draft): string[] {
  return [
    !draft.section.trim() && 'Choose the section.',
    !draft.quote.trim() && 'Quote the words the proposal is about.',
    !draft.change.trim() && 'Say what should change.',
    !draft.reason.trim() && 'Give a reason.',
  ].filter((problem) => problem !== false);
}

export function issueFrom(draft: Draft) {
  const quote = draft.quote
    .trim()
    .split('\n')
    .map((line) => `> ${line}`.trimEnd())
    .join('\n');
  const parts = [
    `**Record:** ${draft.kind} \`${draft.id}\``,
    `**Section:** ${draft.section.trim()}`,
    `### Passage\n\n${quote}`,
    `### Proposed change\n\n${draft.change.trim()}`,
    `### Reason\n\n${draft.reason.trim()}`,
  ];
  if (draft.source.trim()) parts.push(`### Source\n\n${draft.source.trim()}`);
  return {
    title: `${draft.kind} ${draft.id}: ${draft.section.trim()}`.slice(0, 200),
    body: `${parts.join('\n\n')}\n`,
    labels: [recordLabel(draft.kind, draft.id), statusLabel('open')],
  };
}

/** A new essay, as proposed (D50). `room` is a slug, `programme` a code or empty. */
export interface EssayIdea {
  title: string;
  question: string;
  room: string;
  programme: string;
  reason: string;
}

export function ideaProblems(idea: EssayIdea): string[] {
  return [
    !idea.title.trim() && 'Give a title.',
    !idea.question.trim() && 'Give the question it asks.',
    !idea.room && 'Choose a room.',
    !idea.reason.trim() && 'Say why it belongs on this site.',
  ].filter((problem) => problem !== false);
}

/** Every new-essay proposal has this label, whatever its title. */
export const NEW_ESSAY_LABEL = recordLabel('new-essay', 'concept');

export function issueFromIdea(idea: EssayIdea) {
  const line = (text: string) => text.trim().replace(/\s+/g, ' ');
  const parts = [
    `**New essay:** ${line(idea.title)}`,
    `**Room:** ${idea.room}`,
    ...(idea.programme ? [`**Programme:** ${idea.programme}`] : []),
    `### Question\n\n${line(idea.question)}`,
    `### Why this site\n\n${line(idea.reason)}`,
  ];
  return {
    title: `new essay: ${line(idea.title)}`.slice(0, 200),
    body: `${parts.join('\n\n')}\n`,
    labels: [NEW_ESSAY_LABEL, statusLabel('open')],
  };
}

/** The idea back out of its issue, which may have been edited on GitHub; gaps are empty. */
export function readIdea(body: string): EssayIdea {
  const text = body.replaceAll('\r', '');
  const field = (name: string) =>
    text.match(new RegExp(`^\\*\\*${name}:\\*\\*[ \\t]*(.*)$`, 'm'))?.[1].trim() ?? '';
  const section = (name: string) =>
    (text.split(new RegExp(`^### ${name}[ \\t]*$`, 'm'))[1] ?? '').split(/^### /m)[0].trim();
  return {
    title: field('New essay'),
    room: field('Room'),
    programme: field('Programme'),
    question: section('Question'),
    reason: section('Why this site'),
  };
}

export function readIssue(issue: Issue): Proposal {
  const names = issue.labels.map(({ name }) => name);
  const record = names
    .map((name) => name.match(/^([a-z-]+):(.+)$/))
    .find((match) => match && TARGETS.includes(match[1] as Target));
  return {
    number: issue.number,
    title: issue.title,
    body: issue.body ?? '',
    url: issue.html_url,
    createdAt: issue.created_at.slice(0, 10),
    status: STATUSES.find((status) => names.includes(statusLabel(status))) ?? 'open',
    record: record ? { kind: record[1] as Target, id: record[2] } : null,
  };
}

const path = (rest: string) => `repos/${PROPOSALS_REPOSITORY}/${rest}`;

/** Creates a label unless it is there already. */
async function ensureLabel(github: GitHub, name: string, color: string) {
  try {
    await github.json('POST', path('labels'), { name, color });
  } catch (error) {
    if (!(error instanceof GitHubError && error.status === 422)) throw error;
  }
}

export async function fileProposal(
  github: GitHub,
  issue: ReturnType<typeof issueFrom>,
): Promise<Proposal> {
  await ensureLabel(github, issue.labels[0], 'c9b98a');
  await ensureLabel(github, issue.labels[1], COLOURS.open);
  return readIssue(await github.json<Issue>('POST', path('issues'), issue));
}

/** Proposals not yet accepted or declined, newest first; all, or one record's. */
export async function openProposals(github: GitHub, label?: string): Promise<Proposal[]> {
  const found: Issue[] = [];
  for (let page = 1; ; page += 1) {
    const filter = label ? `&labels=${encodeURIComponent(label)}` : '';
    const batch = await github.json<Issue[]>(
      'GET',
      path(`issues?state=open&per_page=100&page=${page}${filter}`),
    );
    found.push(...batch);
    if (batch.length < 100) break;
  }
  return found.filter((issue) => !issue.pull_request).map(readIssue);
}

export type Decision =
  | { status: 'reviewed' }
  | { status: 'accepted'; ticket: string }
  /** A new essay needs no ticket: its manifest is the work (D50). */
  | { status: 'accepted'; manifest: { slug: string; url: string } }
  | { status: 'declined'; reason: string };

export const isTicket = (text: string) => /^KAN-[1-9]\d*$/.test(text);

/**
 * Moves a proposal on (D37). Accepting needs its KAN ticket, which the page
 * cannot create: Jira is out of reach of a static site. The comment goes
 * first, so an issue is never closed without saying why.
 */
export async function decide(github: GitHub, proposal: Proposal, decision: Decision) {
  const { number } = proposal;
  if (decision.status === 'accepted') {
    let link: string;
    if ('manifest' in decision) {
      const { slug, url } = decision.manifest;
      link = `[${slug}](${url}), at stage concept`;
    } else {
      if (!isTicket(decision.ticket)) throw new Error('Give the KAN ticket, for example KAN-600.');
      link = `[${decision.ticket}](${JIRA}${decision.ticket})`;
    }
    await github.json('POST', path(`issues/${number}/comments`), { body: `Accepted: ${link}.` });
  } else if (decision.status === 'declined' && decision.reason.trim()) {
    await github.json('POST', path(`issues/${number}/comments`), {
      body: `Declined: ${decision.reason.trim()}`,
    });
  }
  const label = statusLabel(decision.status);
  await ensureLabel(github, label, COLOURS[decision.status]);
  const current = await github.json<Issue>('GET', path(`issues/${number}`));
  const labels = current.labels
    .map(({ name }) => name)
    .filter((name) => !name.startsWith('status:'));
  await github.json('PATCH', path(`issues/${number}`), {
    labels: [...labels, label],
    ...(decision.status === 'reviewed'
      ? {}
      : {
          state: 'closed',
          state_reason: decision.status === 'accepted' ? 'completed' : 'not_planned',
        }),
  });
}
