/**
 * Plans a change before anything is committed (KAN-578 tasks 3.3-3.5): which
 * fields of which records change, the commit message, and whether the result
 * is safe. Pure over the records, so the whole of D14-D17 is tested without
 * GitHub.
 */
import { validateProgramme } from '../../../scripts/lib/programme-rules.mjs';
import {
  duplicateHeadlines,
  mapsTakenOutUnderLiveEssays,
} from '../../../scripts/lib/release-rules.mjs';
import { cleanText, type FieldEdits } from './fields';
import { UNSCHEDULED, releaseState } from './model';
import {
  manifestPath,
  type AnyRecord,
  type EditableRecord,
  type EssayRecord,
  type ManifestRecord,
  type MapRecord,
  type ProgrammeRecord,
} from './records';

export interface PlannedEdit {
  record: AnyRecord;
  edits: FieldEdits;
}

export interface Plan {
  message: string;
  edits: PlannedEdit[];
  /** Files that do not exist yet. One already there stops the change, or stays with `keep`. */
  creates?: { path: string; content: string; keep?: boolean }[];
  /** Why the change is refused. Empty when it may be committed. */
  blockers: string[];
  /** What else the editor should know before committing. */
  notes: string[];
}

export type ReleaseChange =
  | { action: 'date'; date: string; maps?: string[] }
  | { action: 'hold'; maps?: string[] }
  | { action: 'withdraw'; reason: string; maps?: string[] }
  | { action: 'restore'; date: string };

export interface RelationChange {
  room: string | null;
  secondaryRooms: string[];
  roomAnchor: boolean;
  /** Maps only. */
  essaySlug?: string;
  relatedEssaySlugs?: string[];
  bibliography?: string[];
}

const label = (record: EditableRecord) => `${record.kind} ${record.id}`;
const isMap = (record: EditableRecord): record is MapRecord => record.kind === 'map';
const isEssay = (record: EditableRecord): record is EssayRecord => record.kind === 'essay';
const list = (items: string[]) => (items.length ? items.join(', ') : 'none');

export function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** A record as it stands once the edits are made. */
export function applied<T extends EditableRecord>(record: T, edits: FieldEdits): T {
  const { bibliography, ...rest } = edits;
  const next = { ...record, ...rest } as T;
  if (bibliography && isMap(next)) {
    next.bibliography = [
      ...next.bibliography.filter((ref) => ref.inline),
      ...bibliography.map((key) => ({ key, inline: false })),
    ];
  }
  return next;
}

/**
 * Live essays, and site pages, that link straight to an essay with no page.
 * `indexing:validate` and the handbook refuse such a build. A withdrawn essay
 * keeps a page, so links to it are fine.
 */
function linksToHeldEssays(
  essays: EssayRecord[],
  linkedFrom: Record<string, string[]>,
  date: string,
): string[] {
  const live = essays.filter((essay) => releaseState(essay, date) === 'live');
  return essays
    .filter((essay) => ['held', 'scheduled'].includes(releaseState(essay, date)))
    .flatMap((essay) => {
      const from = [
        ...live
          .filter((other) => other.essayLinks.includes(essay.id))
          .map((other) => `essay '${other.id}'`),
        ...(linkedFrom[essay.id] ?? []),
      ];
      if (from.length === 0) return [];
      const more = from.length > 3 ? ` and ${from.length - 3} more` : '';
      return [
        `held essay '${essay.id}' is linked from ${from.slice(0, 3).join(', ')}${more}; ` +
          `change those links first, or withdraw it: a withdrawn essay keeps a page`,
      ];
    });
}

/** What the build would refuse if the site were built on `date`. */
function refusedOn(
  records: EditableRecord[],
  linkedFrom: Record<string, string[]>,
  date: string,
): string[] {
  const live = (record: EditableRecord) => releaseState(record, date) === 'live';
  const essays = records.filter(isEssay).map((essay) => ({
    ...essay,
    slug: essay.id,
    live: live(essay),
    // The rule reads links out of the text; the index carries only the links.
    body: essay.links.map((id) => `/collection/${id}/`).join(' '),
  }));
  const maps = records.filter(isMap).map((map) => {
    const state = releaseState(map, date);
    return { ...map, live: live(map), state: state === 'scheduled' ? 'held' : state };
  });
  return [
    ...mapsTakenOutUnderLiveEssays(essays, maps),
    ...duplicateHeadlines('essay', essays),
    ...duplicateHeadlines('map', maps),
    ...linksToHeldEssays(records.filter(isEssay), linkedFrom, date),
  ];
}

/**
 * The refusals a change would introduce, today or on any scheduled date: a
 * date that arrives overnight must not fail that morning's build. A refusal
 * already there before the change is not held against it.
 */
export function newRefusals(
  before: EditableRecord[],
  after: EditableRecord[],
  today: string,
  linkedFrom: Record<string, string[]> = {},
): string[] {
  const dates = new Set([today]);
  for (const { releaseAt } of [...before, ...after]) {
    if (releaseAt > today && releaseAt !== UNSCHEDULED) dates.add(releaseAt);
  }
  const found = new Map<string, string>();
  for (const date of [...dates].sort()) {
    const already = new Set(refusedOn(before, linkedFrom, date));
    for (const message of refusedOn(after, linkedFrom, date)) {
      if (!already.has(message) && !found.has(message)) found.set(message, date);
    }
  }
  return [...found].map(([message, date]) =>
    date === today ? `${message}.` : `From ${date}: ${message}.`,
  );
}

function finish(
  records: EditableRecord[],
  today: string,
  linkedFrom: Record<string, string[]>,
  plan: Omit<Plan, 'blockers'> & { blockers?: string[] },
): Plan {
  const blockers = plan.blockers ?? [];
  if (blockers.length) return { ...plan, blockers };
  const byPath = new Map(plan.edits.map(({ record, edits }) => [record.path, edits]));
  const after = records.map((record) => applied(record, byPath.get(record.path) ?? {}));
  return { ...plan, blockers: newRefusals(records, after, today, linkedFrom) };
}

/** The live maps an essay uses that no other live or scheduled essay does (D15). */
export function mapsOnlyUsedBy(
  records: EditableRecord[],
  essay: EssayRecord,
  today: string,
): MapRecord[] {
  const uses = (user: EssayRecord, map: MapRecord) =>
    map.essaySlug === user.id ||
    map.relatedEssaySlugs.includes(user.id) ||
    user.links.includes(map.id);
  const others = records
    .filter(isEssay)
    .filter(
      (other) =>
        other.id !== essay.id && ['live', 'scheduled'].includes(releaseState(other, today)),
    );
  return records
    .filter(isMap)
    .filter(
      (map) =>
        releaseState(map, today) === 'live' &&
        uses(essay, map) &&
        !others.some((other) => uses(other, map)),
    );
}

/** Release date, hold, withdraw and restore (task 3.3), one commit each. */
export function planRelease(
  records: EditableRecord[],
  target: EditableRecord,
  change: ReleaseChange,
  today: string,
  linkedFrom: Record<string, string[]> = {},
): Plan {
  const state = releaseState(target, today);
  const blockers: string[] = [];
  const notes: string[] = [];
  let edits: FieldEdits = {};
  let verb = '';
  let tail = '';

  if (change.action === 'withdraw') {
    const reason = cleanText(change.reason);
    if (state !== 'live') {
      blockers.push(`Only a live record can be withdrawn; this one is ${state}. Hold it instead.`);
    }
    if (!reason) blockers.push('Give a reason: the withdrawn page prints it.');
    edits = { withdrawn: { on: today, reason } };
    verb = 'Withdraw';
    tail = `: ${reason}`;
    notes.push('The reason is public: it is printed on the withdrawn page and in the git history.');
  } else {
    const date = change.action === 'hold' ? UNSCHEDULED : change.date;
    if (!isDate(date)) blockers.push('Give a date.');
    if (change.action === 'restore') {
      if (state !== 'withdrawn') blockers.push('This record is not withdrawn.');
      edits = { withdrawn: null, releaseAt: date };
      verb = 'Restore';
    } else {
      if (state === 'withdrawn') blockers.push('This record is withdrawn; restore it first.');
      else if (date === target.releaseAt)
        blockers.push('Nothing changes: it has that date already.');
      edits = { releaseAt: date };
      verb = date === UNSCHEDULED ? 'Hold' : date > today ? 'Schedule' : 'Release';
    }
    if (date !== UNSCHEDULED) tail = change.action === 'restore' ? ` on ${date}` : ` for ${date}`;
    // An intended date beside a real one is a contradiction the build refuses.
    if (isEssay(target) && target.targetRelease && date !== UNSCHEDULED) {
      edits.targetRelease = null;
      notes.push(
        `The intended date (${target.targetRelease}) is removed: the release date replaces it.`,
      );
    }
    if (date === UNSCHEDULED && state === 'live') {
      notes.push(
        'A held record has no page: its address returns 404. Withdraw it to leave a notice.',
      );
    }
  }

  const planned: PlannedEdit[] = [{ record: target, edits }];
  const ticked = 'maps' in change ? (change.maps ?? []) : [];
  if (ticked.length && isEssay(target)) {
    const allowed = new Map(mapsOnlyUsedBy(records, target, today).map((map) => [map.id, map]));
    for (const id of ticked) {
      const map = allowed.get(id);
      if (map) planned.push({ record: map, edits: { ...edits } });
      else blockers.push(`Map '${id}' is not used by this essay alone.`);
    }
    const mapEdits = planned.slice(1);
    for (const { edits: own } of mapEdits) delete own.targetRelease;
    tail = ` with map${ticked.length > 1 ? 's' : ''} ${ticked.join(', ')}${tail}`;
  }
  return finish(records, today, linkedFrom, {
    message: `${verb} ${label(target)}${tail}`,
    edits: planned,
    blockers,
    notes,
  });
}

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));

/** Rooms, headline and, for maps, essays and bibliography (D16, D17). */
export function planRelations(
  records: EditableRecord[],
  target: EditableRecord,
  change: RelationChange,
  today: string,
  linkedFrom: Record<string, string[]> = {},
): Plan {
  const blockers: string[] = [];
  const notes: string[] = [];
  const edits: FieldEdits = {};
  const said: string[] = [];

  if (change.room !== target.room) {
    if (change.room === null) blockers.push('Choose a primary room.');
    else {
      edits.room = change.room;
      said.push(`room ${change.room}`);
    }
  }
  const secondary = [...new Set(change.secondaryRooms)];
  if (secondary.length > 2) blockers.push('A record has at most two secondary rooms.');
  if (change.room && secondary.includes(change.room)) {
    blockers.push(`'${change.room}' is the primary room; it cannot be a secondary room too.`);
  }
  if (secondary.length && !change.room) blockers.push('Choose a primary room.');
  if (!sameSet(secondary, target.secondaryRooms)) {
    edits.secondaryRooms = secondary;
    said.push(`secondary rooms ${list(secondary)}`);
  }

  const cleared: EditableRecord[] = [];
  if (change.roomAnchor && !change.room) blockers.push('A headline needs a primary room.');
  if (change.roomAnchor !== target.roomAnchor) edits.roomAnchor = change.roomAnchor;
  if (change.roomAnchor && change.room && (edits.roomAnchor || edits.room)) {
    cleared.push(
      ...records.filter(
        (other) =>
          other.kind === target.kind &&
          other.id !== target.id &&
          other.room === change.room &&
          other.roomAnchor,
      ),
    );
    said.push(
      `headline of ${change.room}` +
        (cleared.length ? ` (was ${cleared.map((other) => other.id).join(', ')})` : ''),
    );
    const state = releaseState(target, today);
    if (state !== 'live' && cleared.some((other) => releaseState(other, today) === 'live')) {
      notes.push(`This record is ${state}: the room has no headline on the site until it is live.`);
    }
  } else if (edits.roomAnchor === false) said.push('no longer the headline');

  if (isMap(target)) {
    const essay = change.essaySlug ?? target.essaySlug;
    const related = [...new Set(change.relatedEssaySlugs ?? target.relatedEssaySlugs)];
    const known = new Set(records.filter(isEssay).map(({ id }) => id));
    if (essay !== target.essaySlug) {
      if (!known.has(essay)) blockers.push(`There is no essay '${essay}'.`);
      edits.essaySlug = essay;
      said.push(`essay ${essay}`);
    }
    if (related.includes(essay)) {
      blockers.push(`'${essay}' is this map's essay; it cannot be a related essay too.`);
    }
    if (!sameSet(related, target.relatedEssaySlugs)) {
      edits.relatedEssaySlugs = related;
      said.push(`related essays ${list(related)}`);
    }
    const keys = target.bibliography.filter((ref) => !ref.inline).map((ref) => ref.key);
    const wanted = [...new Set(change.bibliography ?? keys)];
    if (!sameSet(wanted, keys)) {
      edits.bibliography = wanted;
      const added = wanted.filter((key) => !keys.includes(key)).map((key) => `+${key}`);
      const removed = keys.filter((key) => !wanted.includes(key)).map((key) => `-${key}`);
      said.push(`bibliography ${[...added, ...removed].join(' ')}`);
    }
  }

  if (Object.keys(edits).length === 0 && blockers.length === 0) blockers.push('Nothing changes.');
  return finish(records, today, linkedFrom, {
    message: `Set ${label(target)}: ${said.join('; ')}`,
    edits: [
      { record: target, edits },
      ...cleared.map((record) => ({ record, edits: { roomAnchor: false } })),
    ],
    blockers,
    notes,
  });
}

export interface StageChange {
  stage: string;
  /** The deadline was for this move, so it goes in the same commit (D41). */
  clearDue: boolean;
}

/** Moves an essay's stage (task 4.1). `essay` is null until it is written. */
export function planStage(
  manifest: ManifestRecord,
  essay: EditableRecord | null,
  change: StageChange,
  stages: string[],
  today: string,
): Plan {
  const { stage } = change;
  const blockers: string[] = [];
  const notes: string[] = [];
  const edits: FieldEdits = { stage };
  if (!stages.includes(stage)) blockers.push(`There is no stage '${stage}'.`);
  else if (stage === manifest.stage) blockers.push(`Nothing changes: it is at ${stage} already.`);
  else if (manifest.problems) blockers.push(...(manifest.problems[stage] ?? []));
  else {
    notes.push(
      'The essay or its manifest changed since this console was built, so what the stage requires was not checked here. The build checks it.',
    );
  }
  const state = essay && releaseState(essay, today);
  if (state && ['live', 'scheduled'].includes(state) && stage !== stages.at(-1)) {
    notes.push(`This essay is ${state}. Its stage does not take it off the site or stop its date.`);
  }
  if (change.clearDue && manifest.due) {
    edits.due = null;
    notes.push(`The deadline "${manifest.due.label}" (${manifest.due.on}) is removed.`);
  }
  return {
    message: `Move essay ${manifest.id} to stage ${stage} (was ${manifest.stage})`,
    edits: [{ record: manifest, edits }],
    blockers,
    notes,
  };
}

/** Sets or, with null, clears an essay's one deadline (D41). */
export function planDue(manifest: ManifestRecord, due: { on: string; label: string } | null): Plan {
  const blockers: string[] = [];
  const next = due && { on: due.on, label: cleanText(due.label) };
  if (next && !isDate(next.on)) blockers.push('Give a date.');
  if (next && !next.label) blockers.push('Say what is due.');
  if (JSON.stringify(next) === JSON.stringify(manifest.due)) blockers.push('Nothing changes.');
  return {
    message: next
      ? `Set essay ${manifest.id} deadline ${next.on}: ${next.label}`
      : `Clear essay ${manifest.id} deadline`,
    edits: [{ record: manifest, edits: { due: next } }],
    blockers,
    notes: [],
  };
}

export interface ProgrammeChange {
  state: string;
  restartCondition: string;
  dossier: string;
  jiraEpic: string;
}

/** Changes a programme's state (task 4.2), with the build's own rules. */
export function planProgramme(programme: ProgrammeRecord, change: ProgrammeChange): Plan {
  const { state } = change;
  const parked = state === 'parked';
  const restart = parked ? cleanText(change.restartCondition) || null : null;
  const dossier = change.dossier.trim() || null;
  const epic = change.jiraEpic.trim().toUpperCase() || null;
  const edits: FieldEdits = {};
  const notes: string[] = [];
  if (state !== programme.state) edits.state = state;
  if (restart !== programme.restartCondition) {
    edits.restart_condition = restart;
    if (!parked) notes.push('The restart condition is removed: only a parked programme has one.');
  }
  if (dossier && dossier !== programme.dossier) edits.dossier = dossier;
  if (epic && epic !== programme.jiraEpic) edits.jira_epic = epic;
  const blockers = validateProgramme(
    {
      code: programme.id,
      title: programme.title,
      state,
      restart_condition: restart,
      dossier: dossier ?? programme.dossier,
      jira_epic: epic ?? programme.jiraEpic,
    },
    `${programme.id}.yaml`,
  );
  if (Object.keys(edits).length === 0) blockers.push('Nothing changes.');
  const said = [
    edits.state && `state ${state} (was ${programme.state})`,
    parked && edits.restart_condition && `restart when: ${restart}`,
    edits.dossier && 'dossier',
    edits.jira_epic && `epic ${epic}`,
  ].filter(Boolean);
  return {
    message: `Set programme ${programme.id}: ${said.join('; ')}`,
    edits: [{ record: programme, edits }],
    blockers,
    notes,
  };
}

/** Puts an essay in a programme, or with null in none (D24). A planned one is its manifest. */
export function planEssayProgramme(
  essay: EssayRecord | ManifestRecord,
  code: string | null,
  programmes: string[],
): Plan {
  const blockers: string[] = [];
  if (code === essay.programme) blockers.push('Nothing changes.');
  else if (code && !programmes.includes(code)) blockers.push(`There is no programme '${code}'.`);
  return {
    message: code
      ? `Put essay ${essay.id} in programme ${code}`
      : `Take essay ${essay.id} out of programme ${essay.programme}`,
    edits: [{ record: essay, edits: { programme: code } }],
    blockers,
    notes: [],
  };
}

/** A room's own essays in reading order, as the site sorts them. */
export function roomOrder(records: EditableRecord[], room: string): EssayRecord[] {
  return records
    .filter(isEssay)
    .filter((essay) => essay.room === room)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/**
 * Reorders a room's essays (D39, task 5.6). `order` also sorts the list of all
 * essays, so the room's essays trade the numbers they already have and every
 * other room stays as it is.
 */
export function planOrder(records: EditableRecord[], room: string, slugs: string[]): Plan {
  const current = roomOrder(records, room);
  const bySlug = new Map(current.map((essay) => [essay.id, essay]));
  const next = slugs.map((slug) => bySlug.get(slug));
  const blockers: string[] = [];
  const edits: PlannedEdit[] = [];
  if (
    next.length !== current.length ||
    new Set(slugs).size !== current.length ||
    !next.every(Boolean)
  ) {
    blockers.push('The essays of this room have changed; reload the page.');
  } else if (slugs.join() === current.map(({ id }) => id).join()) {
    blockers.push('Nothing changes.');
  } else {
    let last = -Infinity;
    next.forEach((essay, i) => {
      // Two essays with one number are ordered by title, so numbers must differ.
      const order = Math.max(current[i].order, last + 1);
      last = order;
      if (essay!.order !== order) edits.push({ record: essay!, edits: { order } });
    });
  }
  return { message: `Reorder room ${room}: ${slugs.join(', ')}`, edits, blockers, notes: [] };
}

export interface NewEssay {
  slug: string;
  title: string;
  room: string;
  programme: string | null;
  thesis: string;
  whyThisSite: string;
}

/** A title as an address: `Maps That Age` -> `maps-that-age`. */
export const slugify = (title: string) =>
  title
    .normalize('NFD')
    .replace(/[\u0300-\u036f'\u2019]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The build's minimum for both texts of a concept (scripts/lib/package-rules.mjs). */
export const CONCEPT_TEXT = 80;

/** A new essay, proposed or not, as a manifest at stage `concept` (D50). */
export function planNewEssay(
  taken: { id: string }[],
  rooms: string[],
  programmes: string[],
  essay: NewEssay,
  /** Null when the editor adds it without a proposal (D51). */
  proposal: number | null,
  today: string,
): Plan {
  const title = cleanText(essay.title);
  const thesis = cleanText(essay.thesis);
  const whyThisSite = cleanText(essay.whyThisSite);
  const { slug, room, programme } = essay;
  const blockers = [
    !title && 'Give a title.',
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
      'The address must be lowercase letters, numbers and hyphens.',
    taken.some(({ id }) => id === slug) && `There is already an essay '${slug}'.`,
    !rooms.includes(room) && 'Choose a room.',
    programme && !programmes.includes(programme) && `There is no programme '${programme}'.`,
    thesis.length < CONCEPT_TEXT &&
      `The question or thesis needs at least ${CONCEPT_TEXT} characters; it has ${thesis.length}.`,
    whyThisSite.length < CONCEPT_TEXT &&
      `Why this site needs at least ${CONCEPT_TEXT} characters; it has ${whyThisSite.length}.`,
  ].filter((problem): problem is string => Boolean(problem));
  const manifest = {
    slug,
    title,
    stage: 'concept',
    room,
    ...(programme ? { programme } : {}),
    thesis,
    whyThisSite,
    concept: {
      source: `Editorial console${proposal === null ? '' : ` proposal ${proposal}`}`,
      logged: today,
    },
  };
  return {
    message: `Add essay concept ${slug}${proposal === null ? '' : ` (proposal ${proposal})`}`,
    edits: [],
    creates: [{ path: manifestPath(slug), content: `${JSON.stringify(manifest, null, 2)}\n` }],
    blockers,
    notes: ['The question and the reason become public: this repository is public.'],
  };
}
