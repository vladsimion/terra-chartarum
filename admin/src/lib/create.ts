/**
 * Plans the records the console creates: a programme (D51) and the page of a
 * planned essay (D52). A planned essay itself is `planNewEssay` in ./changes.ts.
 */
import { placeholderCover } from '../../../scripts/lib/cover.mjs';
import { validateProgramme } from '../../../scripts/lib/programme-rules.mjs';
import type { Plan } from './changes';
import { cleanText, quoted, yamlText } from './fields';
import { UNSCHEDULED } from './model';
import { programmePath, type EditableRecord, type ManifestRecord } from './records';

const PUBLIC = 'What you wrote becomes public: this repository is public.';

export interface NewProgramme {
  code: string;
  title: string;
  state: string;
  restartCondition: string;
  dossier: string;
  jiraEpic: string;
  note: string;
}

/** A programme as a new record, held to the build's own rules (D21-D23). */
export function planNewProgramme(taken: { id: string }[], programme: NewProgramme): Plan {
  const { code, state } = programme;
  const title = cleanText(programme.title);
  const restart = state === 'parked' ? cleanText(programme.restartCondition) : '';
  const dossier = programme.dossier.trim();
  const epic = programme.jiraEpic.trim().toUpperCase();
  const note = cleanText(programme.note);
  const blockers = validateProgramme(
    { code, title, state, restart_condition: restart, dossier, jira_epic: epic },
    `${code}.yaml`,
  );
  // The build checks these only from `registered` on; a wrong one is wrong earlier too.
  if (dossier && !/^https:\/\/\S+$/.test(dossier)) {
    blockers.push('The dossier must be a web address that starts with https://.');
  }
  if (epic && !/^[A-Z][A-Z0-9]*-\d+$/.test(epic)) {
    blockers.push('The Jira epic must look like KAN-510.');
  }
  if (taken.some(({ id }) => id === code)) blockers.push(`There is already a programme '${code}'.`);
  const lines = [
    '# Research programme record (editorial console D21-D25, KAN-576). The only',
    "# home of this programme's state; Confluence keeps the dossier narrative.",
    `code: ${yamlText(code)}`,
    `title: ${quoted(title)}`,
    `state: ${state}`,
    restart && `restart_condition: ${quoted(restart)}`,
    dossier && `dossier: ${yamlText(dossier)}`,
    epic && `jira_epic: ${epic}`,
    note && `note: ${quoted(note)}`,
  ].filter(Boolean);
  return {
    message: `Add programme ${code}: ${title}`,
    edits: [],
    creates: [{ path: programmePath(code), content: `${lines.join('\n')}\n` }],
    blockers: [...new Set(blockers)],
    notes: [PUBLIC],
  };
}

export interface EssayStart {
  subtitle: string;
  summary: string;
  room: string;
  yearFrom: string;
  yearTo: string;
}

const isYear = (text: string) => /^-?\d{1,4}$/.test(text.trim());

/**
 * Starts the page of a planned essay: a held `.mdx` with a placeholder text and
 * cover. The rooms and the programme move out of the manifest in the same
 * commit, because a written essay keeps them in its front matter only (D12).
 */
export function planStartEssay(
  manifest: ManifestRecord,
  records: EditableRecord[],
  rooms: string[],
  start: EssayStart,
  today: string,
): Plan {
  const slug = manifest.id;
  const title = cleanText(manifest.title ?? '');
  const subtitle = cleanText(start.subtitle);
  const summary = cleanText(start.summary);
  const { room } = start;
  const [from, to] = [start.yearFrom, start.yearTo].map(Number);
  const years = isYear(start.yearFrom) && isYear(start.yearTo);
  const essays = records.filter((record) => record.kind === 'essay');
  const blockers = [
    essays.some(({ id }) => id === slug) && 'This essay has a page already.',
    !title && 'The essay has no title in its manifest; add it there first.',
    !subtitle && 'Give a subtitle.',
    !summary && 'Give a summary: gallery cards and shared links show it.',
    // `essays:validate` reads the whole file as MDX, the front matter included.
    /[<>{}]/.test(title + subtitle + summary) &&
      'The title, subtitle and summary cannot contain < > { or }.',
    !rooms.includes(room) && 'Choose a room.',
    !years && 'Give the first and last year as whole numbers; use a minus sign for BC.',
    years && from > to && 'The first year must not be after the last.',
  ].filter((problem): problem is string => Boolean(problem));
  const secondary = manifest.secondaryRooms.filter((one) => one !== room);
  // Placeholder scores: the site's tests ask every essay for them, held or not.
  const scores = ['measure', 'witness', 'use', 'cosmos', 'power', 'silence'];
  const lines = [
    '---',
    `title: ${quoted(title)}`,
    `subtitle: ${quoted(subtitle)}`,
    `summary: ${quoted(summary)}`,
    `cover: /covers/${slug}.svg`,
    'status: native',
    'eras: []',
    'regions: []',
    'lenses: []',
    `yearFrom: ${from}`,
    `yearTo: ${to}`,
    "accent: '#d4b87a'",
    `order: ${Math.max(0, ...essays.map(({ order }) => order)) + 1}`,
    'featured: false',
    `room: ${room}`,
    secondary.length && `secondaryRooms: [${secondary.join(', ')}]`,
    `publishedAt: '${today}'`,
    `updatedAt: '${today}'`,
    `releaseAt: '${UNSCHEDULED}'`,
    manifest.programme && `programme: ${yamlText(manifest.programme)}`,
    '# Placeholders: score the essay before its release.',
    'metaScores:',
    ...scores.map((score) => `  ${score}: 0.5`),
    '---',
    '',
    '## Opening',
    '',
    'Write the essay here.',
  ].filter((line) => typeof line === 'string');
  return {
    message: `Start essay ${slug}, held`,
    edits: [{ record: manifest, edits: { room: null, secondaryRooms: null, programme: null } }],
    creates: [
      { path: `src/content/essays/${slug}.mdx`, content: `${lines.join('\n')}\n` },
      { path: `public/covers/${slug}.svg`, content: placeholderCover(title), keep: true },
    ],
    blockers,
    notes: [
      'The essay is held: it has no page on the site until you give it a release date.',
      'Its rooms and programme move from the manifest to the essay.',
      PUBLIC,
    ],
  };
}
