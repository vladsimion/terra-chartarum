import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertPreviewIsPrivate,
  readEssayReleases,
  showUnreleased,
  today,
} from './lib/essay-release.mjs';
import { readMapRecords } from './lib/map-records.mjs';
import { duplicateHeadlines, mapsTakenOutUnderLiveEssays } from './lib/release-rules.mjs';
import { timelineLinkProblems } from './lib/timeline-links.mjs';
import { manifestCoverage } from './lib/manifests.mjs';
import { ROOM_SLUGS, packageProblems, words } from './lib/package-rules.mjs';
import { readProgrammes, validateEssayProgrammes, validateProgramme } from './lib/programmes.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const DATA_ROOT = resolve(ROOT, 'data/editorial');
const RELEASE_POLICY = resolve(DATA_ROOT, 'release-policy.json');
const WAVE_TWO_BACKLOG = resolve(DATA_ROOT, 'wave-2/backlog.json');
const WAVE_THREE_BACKLOG = resolve(DATA_ROOT, 'wave-3/backlog.json');

function check(condition, message, errors) {
  if (!condition) errors.push(message);
}

function validateWaveThreeBacklog() {
  if (!existsSync(WAVE_THREE_BACKLOG)) return [];
  const backlog = JSON.parse(readFileSync(WAVE_THREE_BACKLOG, 'utf8'));
  const entries = backlog.entries ?? [];
  const errors = [];
  const slugs = entries.map((entry) => entry.slug);
  const titles = entries.map((entry) => entry.title);
  const orders = entries.map((entry) => entry.waveOrder);

  check(backlog.wave === 3, 'wave-3: incorrect wave number', errors);
  check(backlog.intakeTicket === 'KAN-220', 'wave-3: intake ticket must be KAN-220', errors);
  check(backlog.status === 'verified', 'wave-3: backlog is not verified', errors);
  check(backlog.verificationTicket === 'KAN-225', 'wave-3: incorrect verification ticket', errors);
  check(
    backlog.componentModel === 'jira-label',
    'wave-3: unsupported component ownership model',
    errors,
  );
  check(entries.length === 12, `wave-3: expected 12 candidates; found ${entries.length}`, errors);
  check(new Set(slugs).size === entries.length, 'wave-3: duplicate slug', errors);
  check(new Set(titles).size === entries.length, 'wave-3: duplicate title', errors);
  check(
    JSON.stringify(orders) === JSON.stringify(Array.from({ length: 12 }, (_, index) => index + 1)),
    'wave-3: waveOrder must be the complete sequence 1–12',
    errors,
  );

  for (const entry of entries) {
    check(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug ?? ''),
      `wave-3/${entry.title}: invalid slug`,
      errors,
    );
    check(ROOM_SLUGS.has(entry.room), `wave-3/${entry.title}: invalid primary room`, errors);
    check(
      (entry.secondaryRooms ?? []).length <= 2 &&
        (entry.secondaryRooms ?? []).every((room) => ROOM_SLUGS.has(room) && room !== entry.room),
      `wave-3/${entry.title}: invalid secondary rooms`,
      errors,
    );
    check(
      /^KAN-22[1-4]$/.test(entry.bundleTicket ?? ''),
      `wave-3/${entry.title}: invalid bundle ticket`,
      errors,
    );
    check(
      ['candidate', 'tracked'].includes(entry.state),
      `wave-3/${entry.title}: invalid state`,
      errors,
    );
    check(
      (entry.roomRationale ?? '').length >= 80,
      `wave-3/${entry.title}: room rationale is not substantive`,
      errors,
    );
    check(/^KAN-\d+$/.test(entry.ticket ?? ''), `wave-3/${entry.title}: ticket missing`, errors);
    check(
      entry.component === 'Editorial',
      `wave-3/${entry.title}: Editorial ownership missing`,
      errors,
    );
    check(
      (entry.interactivePattern ?? '').length >= 40,
      `wave-3/${entry.title}: interactive pattern is not substantive`,
      errors,
    );
  }

  const tracked = entries.filter((entry) => entry.state === 'tracked');
  check(
    tracked.length === 12,
    `wave-3: expected 12 tracked entries; found ${tracked.length}`,
    errors,
  );
  check(
    tracked.every((entry) => /^KAN-22[1-4]$/.test(entry.bundleTicket)),
    'wave-3: tracked entries must belong to KAN-221–224',
    errors,
  );
  check(
    new Set(entries.map((entry) => entry.ticket)).size === entries.length,
    'wave-3: duplicate candidate ticket',
    errors,
  );
  return errors;
}

function validateWaveTwoBacklog() {
  if (!existsSync(WAVE_TWO_BACKLOG)) return [];
  const backlog = JSON.parse(readFileSync(WAVE_TWO_BACKLOG, 'utf8'));
  const entries = backlog.entries ?? [];
  const errors = [];
  const expectedTickets = [
    'KAN-228',
    'KAN-227',
    'KAN-230',
    'KAN-226',
    'KAN-231',
    'KAN-232',
    'KAN-233',
    'KAN-234',
  ];

  check(backlog.wave === 2, 'wave-2: incorrect wave number', errors);
  check(backlog.intakeTicket === 'KAN-229', 'wave-2: intake ticket must be KAN-229', errors);
  check(
    backlog.verificationTicket === 'KAN-235',
    'wave-2: verification ticket must be KAN-235',
    errors,
  );
  check(
    ['in-progress', 'verified'].includes(backlog.status),
    `wave-2: invalid release status '${backlog.status}'`,
    errors,
  );
  check(entries.length === 8, `wave-2: expected 8 essays; found ${entries.length}`, errors);
  check(
    JSON.stringify(entries.map((entry) => entry.waveOrder)) ===
      JSON.stringify(Array.from({ length: 8 }, (_, index) => index + 1)),
    'wave-2: waveOrder must be the complete sequence 1–8',
    errors,
  );
  check(
    JSON.stringify(entries.map((entry) => entry.editorialRef)) ===
      JSON.stringify(Array.from({ length: 8 }, (_, index) => `TC-10.${index + 1}`)),
    'wave-2: editorial references must be the canonical TC-10.1–TC-10.8 sequence',
    errors,
  );
  check(
    JSON.stringify(entries.map((entry) => entry.ticket)) === JSON.stringify(expectedTickets),
    'wave-2: ticket-to-editorial-order mapping has drifted',
    errors,
  );
  check(
    new Set(entries.map((entry) => entry.slug)).size === entries.length,
    'wave-2: duplicate slug',
    errors,
  );
  check(
    new Set(entries.map((entry) => entry.title)).size === entries.length,
    'wave-2: duplicate title',
    errors,
  );

  for (const entry of entries) {
    const label = `wave-2/${entry.ticket ?? entry.title}`;
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug ?? ''), `${label}: invalid slug`, errors);
    check(ROOM_SLUGS.has(entry.room), `${label}: invalid primary room`, errors);
    check(
      (entry.secondaryRooms ?? []).length <= 2 &&
        (entry.secondaryRooms ?? []).every((room) => ROOM_SLUGS.has(room) && room !== entry.room),
      `${label}: invalid secondary rooms`,
      errors,
    );
    check(entry.component === 'Editorial', `${label}: Editorial ownership missing`, errors);
    check(
      ['AdaptiveTimeline', 'Scrollytelling', 'CompareSlider', 'FragmentLedger'].includes(
        entry.componentAssignment,
      ),
      `${label}: component assignment is missing or unsupported`,
      errors,
    );
    check(
      (entry.interactivePattern ?? '').length >= 60,
      `${label}: interactive pattern is not substantive`,
      errors,
    );
    check(
      (entry.roomRationale ?? '').length >= 100,
      `${label}: room rationale is not substantive`,
      errors,
    );
    check(
      ['tracked', 'delivered'].includes(entry.state),
      `${label}: invalid state '${entry.state}'`,
      errors,
    );
    if (entry.state === 'delivered') {
      const contentPath = resolve(ROOT, entry.contentPath ?? '');
      check(existsSync(contentPath), `${label}: delivered content is missing`, errors);
      if (existsSync(contentPath)) {
        check(
          words(readFileSync(contentPath, 'utf8')) >= 700,
          `${label}: delivered essay is shorter than 700 words`,
          errors,
        );
      }
    }
  }

  if (backlog.status === 'verified') {
    check(
      entries.every((entry) => entry.state === 'delivered'),
      'wave-2: verified backlog still contains undelivered essays',
      errors,
    );
  }

  return errors;
}

function validateReleasePolicy() {
  const errors = [];
  check(existsSync(RELEASE_POLICY), 'release-policy: policy file is missing', errors);
  if (!existsSync(RELEASE_POLICY)) return errors;

  const policy = JSON.parse(readFileSync(RELEASE_POLICY, 'utf8'));
  check(policy.schemaVersion === 1, 'release-policy: unsupported schema version', errors);
  check(policy.policyTicket === 'KAN-260', 'release-policy: policy ticket must be KAN-260', errors);
  check(policy.parentTicket === 'KAN-12', 'release-policy: parent ticket must be KAN-12', errors);
  check(
    existsSync(resolve(ROOT, policy.styleGuide ?? '')),
    'release-policy: style guide does not resolve',
    errors,
  );
  check(
    existsSync(resolve(ROOT, policy.reviewTemplate ?? '')),
    'release-policy: review template does not resolve',
    errors,
  );
  const requiredCommands = new Set(policy.requiredCommands ?? []);
  for (const command of [
    'npm run editorial:validate',
    'npm run check',
    'npm test',
    'npm run build',
  ]) {
    check(
      requiredCommands.has(command),
      `release-policy: required command '${command}' missing`,
      errors,
    );
  }
  check(
    JSON.stringify(policy.approvalGate?.acceptedDecisions) ===
      JSON.stringify(['approved', 'approved-with-notes']),
    'release-policy: approval decisions have drifted',
    errors,
  );
  check(
    (policy.holdCriteria ?? []).length >= 5,
    'release-policy: expected at least five hold criteria',
    errors,
  );
  check(
    (policy.rollbackCriteria ?? []).length >= 3,
    'release-policy: expected at least three rollback criteria',
    errors,
  );
  for (const criterion of [...(policy.holdCriteria ?? []), ...(policy.rollbackCriteria ?? [])]) {
    check(
      Boolean(criterion.id && criterion.condition && (criterion.releaseAction || criterion.action)),
      'release-policy: incomplete hold or rollback criterion',
      errors,
    );
  }
  check(
    (policy.recoveryRule ?? '').length >= 120,
    'release-policy: recovery rule is not substantive',
    errors,
  );
  return errors;
}

/**
 * The programme release stream (KAN-509).
 *
 * `targetRelease` records the date a gated essay is *intended* to publish on,
 * so the second stream is visible to the build rather than living in a plan.
 * It is not the gate - `releaseAt` alone decides visibility - and this check
 * exists to keep it that way. An essay carrying a real `releaseAt` is already
 * scheduled; a target there would be a second, contradictory answer to the
 * same question, and the next reader could not tell which one governs.
 */
function validateProgrammeStream() {
  const errors = [];
  const dir = resolve(ROOT, 'src/content/essays');
  if (!existsSync(dir)) return errors;
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.mdx'))) {
    const front = readFileSync(resolve(dir, name), 'utf8').split(/^---$/m)[1] ?? '';
    const releaseAt = front.match(/^releaseAt:\s*'?([\d-]+)'?\s*$/m)?.[1];
    const target = front.match(/^targetRelease:\s*'?([\d-]+)'?\s*$/m)?.[1];
    if (target === undefined) continue;
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(target),
      `programme-stream: ${name} has a malformed targetRelease '${target}'`,
      errors,
    );
    check(
      releaseAt === '2099-01-01',
      `programme-stream: ${name} carries targetRelease '${target}' while already scheduled for ${releaseAt}; releaseAt is the schedule`,
      errors,
    );
  }
  return errors;
}

/**
 * Release states the build refuses (D14, D17 / KAN-576): a held or withdrawn
 * map used by a live essay, and two live headlines in one primary room.
 */
function validateReleaseState() {
  const cutoff = today();
  const live = (record) => !record.withdrawn && (showUnreleased() || record.releaseAt <= cutoff);
  const essays = readEssayReleases().map((essay) => ({
    ...essay,
    id: essay.slug,
    live: live(essay),
    body: readFileSync(resolve(ROOT, 'src/content/essays', essay.file), 'utf8')
      .split(/^---$/m)
      .slice(2)
      .join('---'),
  }));
  const maps = readMapRecords().map((map) => ({
    ...map,
    live: live(map),
    state: map.withdrawn ? 'withdrawn' : live(map) ? 'live' : 'held',
  }));
  return [
    ...mapsTakenOutUnderLiveEssays(essays, maps),
    ...duplicateHeadlines('essay', essays),
    ...duplicateHeadlines('map', maps),
  ].map((message) => `release: ${message}`);
}

/** Every timeline event links somewhere real, or says why it does not. */
function validateTimelines() {
  const mapIds = new Set(readMapRecords().map((map) => map.id));
  return readEssayReleases()
    .flatMap((essay) =>
      timelineLinkProblems(
        essay.slug,
        readFileSync(resolve(ROOT, 'src/content/essays', essay.file), 'utf8'),
        mapIds,
      ),
    )
    .map((message) => `timelines: ${message}`);
}

assertPreviewIsPrivate();

if (!existsSync(DATA_ROOT)) {
  console.log('Editorial QA: no packages registered.');
  process.exit(0);
}

const files = readdirSync(DATA_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => resolve(DATA_ROOT, entry.name, 'manifest.json'))
  .filter(existsSync);

/** Every essay, planned or written, has a manifest (D11, D26). */
function validateManifestCoverage() {
  const wave3 = existsSync(WAVE_THREE_BACKLOG)
    ? (JSON.parse(readFileSync(WAVE_THREE_BACKLOG, 'utf8')).entries ?? [])
    : [];
  const wave2 = existsSync(WAVE_TWO_BACKLOG)
    ? (JSON.parse(readFileSync(WAVE_TWO_BACKLOG, 'utf8')).entries ?? [])
    : [];
  return manifestCoverage({
    essaySlugs: readEssayReleases().map((essay) => essay.slug),
    plannedSlugs: [...wave2, ...wave3].map((entry) => entry.slug),
    manifests: files.map((file) => ({
      dir: file.split('/').at(-2),
      manifest: JSON.parse(readFileSync(file, 'utf8')),
    })),
  }).map((message) => `manifests: ${message}`);
}

/** Programme records and the essays that name them (D21-D24). */
function validateProgrammes() {
  const programmes = readProgrammes();
  return [
    ...programmes.flatMap(({ file, record }) => validateProgramme(record, file)),
    ...validateEssayProgrammes(
      readEssayReleases(),
      new Set(programmes.map(({ record }) => record.code)),
    ),
  ].map((message) => `programmes: ${message}`);
}

const errors = [
  ...files.flatMap((file) => packageProblems(JSON.parse(readFileSync(file, 'utf8')), file)),
  ...validateManifestCoverage(),
  ...validateProgrammes(),
  ...validateReleasePolicy(),
  ...validateWaveTwoBacklog(),
  ...validateWaveThreeBacklog(),
  ...validateProgrammeStream(),
  ...validateReleaseState(),
  ...validateTimelines(),
];
if (errors.length) {
  console.error(`Editorial QA failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Editorial QA passed: ${files.length} manifest(s), ${readProgrammes().length} programme(s).`,
);
