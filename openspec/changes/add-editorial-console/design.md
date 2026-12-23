# Design

Decisions from the grill of 20 December 2026 (Q1–Q38) and its extension the
same afternoon (Q39–Q50), which set out to cover all eight areas of the
"Control Room" outline the editor liked. Each was put to the editor with a
recommended answer and accepted, apart from the amendment noted under D10.
Numbers follow the grill's questions.

## Context

- The live site is this edition (#208). The successor build is retired
  and out of scope (Q1). Its site, next.terra-chartarum.org, was taken down on
  23 December 2026 (KAN-594).
- An essay's visibility is decided at build time by `releaseAt`
  (`src/lib/release.ts`): a date on or before the build date is live,
  `2099-01-01` is held. Cloudflare Pages builds only on a push to `main`, so
  #207 removed the scheduled-release jobs when this edition was archived. Their
  daily job had failed for want of a working token.
- `npm run build` runs `editorial:validate`, the other validators and
  `reports:check`. `reports:check` compares two checked-in reports,
  `docs/generated/corpus-status.md` (live and held essays) and
  `docs/generated/collection-completeness.md` (map record completeness), with
  the records, so a change of release state or of a map field without
  regenerated reports fails the build.
- The 59 maps are a TypeScript array in `src/lib/corpus.ts`. Each carries its
  own `room`, `secondaryRooms`, `roomAnchor`, `essaySlug`,
  `relatedEssaySlugs` and `bibliography`. Every map is public whatever its
  essay's state.
- Essays link to maps through `essaySlug`, `relatedEssaySlugs`, and
  `/collection/<id>/` links in the text (4 essays, 23 maps).
- `roomAnchor` is not checked for uniqueness: the room page takes the first
  flagged essay.
- Manifests (`data/editorial/<slug>/manifest.json`) exist for only some essays
  and repeat the essay's rooms.
- The repository is public. Programme state lives in the Confluence index, in
  each dossier's Status line, and in Jira with Volume IX.

## Goals / Non-Goals

Goals: one private place to see and control research and release, with every
fact keeping one home and no running cost. Non-goals: see `proposal.md`.

## Decisions

### Scope and architecture

- **D1 (Q1) Target.** The console controls this edition, the live site.
- **D3 (Q3) Where it lives.** A separate static build (`admin/`) in this
  repository, deployed as its own Cloudflare Pages project, for example
  `admin.terra-chartarum.org`, behind Cloudflare Access (free plan). It is
  never part of the public `dist`.
- **D4 (Q4) How a change reaches the site.** Each tick is one commit straight
  to `main`, with no pull request. Cloudflare rebuilds and the change is live
  in minutes. If the build fails, the previous deployment stays live and the
  console shows the failure.
- **D5 (Q5) Credentials.** A fine-grained GitHub personal access token, scoped
  to this repository (contents) and to the proposals repository (issues),
  pasted into the console once and kept in that browser, expiring every 90
  days. No OAuth server.
- **D18 (Q18) Freshness.** The console rebuilds on every push, so it is at most
  minutes behind. After a tick it shows that commit's check results from
  GitHub, with the same token.
- **D19 (Q19) Index scope.** Version 1 indexes essays, maps, rooms and the
  bibliography. Cartographers, Atlas layers, series and programme pages come
  later, read-only.
- **D32 (Q32) Phone first.** Every screen works one-handed on a phone. Tables
  become cards, and controls are sized for touch.

### Release control

- **D7 (Q7) The essay switch.** `releaseAt` stays the only switch: a date on or
  before today is live, a later date is scheduled, `2099-01-01` is held.
- **D10 (Q10, amended by the editor) Dates and scheduling.** The console sets
  an essay's release date with a date field: any date, today included. A daily
  scheduled build, early each morning, triggers a Cloudflare Pages deploy hook
  kept as a GitHub secret (no token to expire), so a scheduled date goes live
  on its day.
- **D13 (Q13) Maps use the same switch.** Maps get `releaseAt` and
  `withdrawn`. All 59 start live.
- **D2, D29 (Q2, Q29) Withdrawal.** `withdrawn: {on, reason}` takes down a
  record that was public. It leaves rooms, the collection, the Atlas, search,
  RSS and the sitemap. Its address keeps a withdrawn page giving the date and
  reason, marked `noindex`, with links to the rooms. A record that was never
  public stays a 404. Putting a record back is one action: clear `withdrawn`
  and set a date.
- **D9 (Q9) Reports retired.** `docs/generated/corpus-status.md`,
  `docs/generated/collection-completeness.md` and `reports:check` are removed.
  The grill named the corpus report; the completeness report goes too, because
  editing a map field from the console would make it stale in the same way. The
  console is the status view, computed from the files at each build, and its
  needs-attention list carries the completeness findings (D28).
- **D14, D30 (Q14, Q30) A map used by a live essay.** The console refuses to
  hold or withdraw a map while any live essay links to it, through
  `essaySlug`, `relatedEssaySlugs` or a `/collection/<id>/` link, and lists
  those essays. The build refuses the same state.
- **D15 (Q15) An essay's maps.** Taking out an essay lists the maps only it
  uses, each with its own tick box, unticked by default.

### Relations and records

- **D8 (Q8) Map records as data.** The maps move from `src/lib/corpus.ts` to
  `data/maps/<id>.yaml`, one file each, keeping their comments. `getCorpus()`
  reads them and validates them with the existing schema.
- **D12 (Q12) Rooms' home.** An essay's rooms live only in its front matter
  and are removed from manifests.
- **D16 (Q16) Editable relations.** For essays: the primary room, up to two
  secondary rooms and the room headline. For maps: the primary room, secondary
  rooms, headline, `essaySlug`, `relatedEssaySlugs` and bibliography keys.
  Section-level room tags and links inside essay text are read-only.
- **D17 (Q17) One headline per room.** Each room has at most one headline.
  Choosing a new one clears the old, and the build refuses two.
- **D6 (Q6) What is switchable.** Essays and maps can be switched. Rooms stay
  public always. The bibliography is a read-only index.

### Flow

- **D11 (Q11) Stages.** Every essay, planned ones from the wave backlogs
  included, has a manifest. The console shows and moves `stage`, and
  `editorial:validate` refuses a stage the essay does not meet.
- **D21, D22 (Q21, Q22) Programmes.** One record per programme,
  `data/programmes/<code>.yaml`: code, title, state, a restart condition when
  parked, the Confluence dossier URL and the Jira epic. This record is the
  only home of a programme's state. The Confluence index's state column and the
  dossiers' Status lines are replaced by a pointer to the console. Confluence
  keeps the dossier narrative.
- **D23 (Q23) Programme states.** `concept` → `registered` (has a dossier and
  a Jira epic) → `active` → `parked` (requires `restart_condition`) →
  `completed`, and `retired` from any state. Gating ("corpus-gated",
  "research-gated") is a note, not a state.
- **D24 (Q24) Essays in programmes.** Optional front-matter `programme: <code>`,
  at most one per essay. Series stay series.
- **D25 (Q25) Initial programmes (13).** TC Cosmography Expansion, Crusades,
  Corpus Chartarum Daciae, TERRA INCOGNITA, The Empire as Itinerary, The Pole
  as Compilation, Privileges at the Water's Edge, Ada Kaleh, Venetian Maritime
  Network, The League That Left No Map, The Taste of a Place, Stage III
  Wallachia & Moldavia, and the Transylvania programme. The editor confirms
  each state on entry. The eleven retired "Terra Chartarum Next" build
  programmes are excluded.
- **D26 (Q26) Concepts.** A new idea starts as an essay at stage `concept`. It
  becomes a programme only when it needs its own dossier and Jira epic. The
  fourteen concepts of the Additional Essay Programme page enter as essays at
  `concept`.

### Seeing what is in place

- **D27 (Q27) Dashboard.** Counts of essays and maps live, scheduled, held and
  withdrawn; releases in the next eight weeks; essays by stage; programmes by
  state; room health (live essays and maps per room); the last build result.
- **D28 (Q28) Needs attention.** A failed build; a scheduled essay below the
  publish stage; a held essay with no date; maps with open `uncertainties` or
  no `rightsStatement`; rooms with no headline; parked programmes with their
  restart conditions.
- **D31 (Q31) History.** Each record shows its history from the git log. The
  console writes plain commit messages, for example `Withdraw essay
maps-that-age: rights query`.

### Change proposals

- **D34 (Q34) A proposal** on an essay or a map names a passage (a section
  chosen from the essay's headings, plus the quoted words), the proposed
  change, a reason and optionally a source. Saving it does not touch the
  record.
- **D35 (Q35) Storage.** Proposals are issues in a new private repository,
  `terra-chartarum-proposals`, labelled by record. This repository is public,
  so its issues would be too, and Jira cannot be reached from a static page
  without a server.
- **D36 (Q36) Recommendations.** Claude reviews open proposals when the editor
  asks, commenting on each with the kind of change (correction, minor or major
  revision), what to check and which sources are needed, what else it affects,
  and the next steps. A daily scheduled review is optional later.
- **D37 (Q37) From proposal to work.** Statuses: open, reviewed, accepted,
  declined. An accepted proposal gets a KAN ticket, and the issue closes with a
  link to it.

### Extension: the eight areas (Q39–Q50)

The outline's eight areas are Dashboard, Corpus Registry, Editorial, Rooms,
Relationships, Integrity, Publication Calendar and Configuration. With the
decisions below each one is covered. Corpus, Integrity and Relationships stop
short of their fully scholarly form (place, source, collection and dataset
records; citation and verification checks; typed links with confidence and
evidence), which is deferred until a programme needs it.

- **D39 (Q39) Rooms stay in code.** `src/data/rooms.ts` remains the home of
  the seven rooms, shown read-only. A room's page in the console reorders its
  essays by editing their existing `order` field. The order of the rooms is
  fixed.
- **D40 (Q40) Configuration through proposals.** Proposals may target a room
  (summary or intro text), navigation (`src/data/navigation.ts`) and site pages
  (About, Colophon). The console still edits no text (D16).
- **D41 (Q41) Calendar and deadlines.** A calendar page shows past and
  scheduled releases by month. A manifest may carry one `due: {on, label}`; it
  appears on the calendar and, once overdue, on the needs-attention list.
- **D42 (Q42) Private preview.** A third Cloudflare Pages project builds the
  whole site from `main` with `SHOW_UNRELEASED=1`, behind the same Cloudflare
  Access policy. Branch previews keep the release gate, so no held essay
  appears on a public address.
- **D43 (Q43) Editorial workspace.** Each essay has six tabs: Content (link to
  its private preview, word count), References (bibliography it uses),
  Relationships (maps, programme, rooms), Publication (dates, rooms,
  withdrawal), History and Proposals.
- **D44 (Q44) Integrity page.** Checks computed by the console from the files
  at each build (missing rights statements, open uncertainties, maps no live
  essay links to, bibliography entries nothing cites, essays with no programme),
  plus a pass or fail line per build validator from the last build, linked to
  its log. The validators are not rewritten: `main` cannot hold their errors.
- **D45 (Q45) Knowledge graph.** Read-only, built at the console's build from
  existing links: essays, maps, cartographers, bibliography entries, rooms,
  programmes and layers as nodes; `essaySlug`, `relatedEssaySlugs`,
  `relatedMapIds`, `cartographerId`, bibliography keys, rooms, `programme` and
  `/collection/<id>/` links as edges. Each record shows its neighbours, which
  can be followed. Saved queries start with the D44 checks, cartographers in
  several rooms, and rooms with few live essays. The graph downloads as CSV and
  JSON. Typed links with evidence are deferred.
- **D46 (Q46) Cartographers and layers** are indexed and in the graph,
  read-only; they move to data files only if editing them is wanted later.
- **D47 (Q47) Two roles.** The editor has write access to this repository and
  every control; a contributor has none, and sees everything read-only plus the
  proposal form. The console reads the role from the permissions GitHub reports
  for the person's token. A ruleset on `main` lets only the editor push; it is
  the real lock, the hidden buttons a convenience. Adding a contributor means
  adding their email to Cloudflare Access and inviting them to the proposals
  repository. A contributor's token is a classic one: GitHub does not let a
  fine-grained token reach a repository its owner only collaborates on.
- **D49 (Q49) What contributors see.** Everything the editor sees, held work
  and every proposal included: GitHub cannot hide one issue from another in a
  repository. Anything that must stay private from contributors stays out of
  the console.
- **D50 (Q50) New-essay proposals.** A proposal may be of the kind "new essay"
  (title, question, room, optional programme). Accepted, it becomes a manifest
  at stage `concept` (D26).

- **D51 Adding without a proposal** (22 December 2026). The editor may add an
  essay concept or a programme directly. Each is one new file in one reviewed
  commit, held to the same rules as D50 and D23. An existing file is never
  overwritten.
- **D52 Starting an essay** (22 December 2026). A planned essay's page is
  created from the console: a held `.mdx` with a placeholder text, and a
  placeholder cover. Its rooms and programme move from the manifest to the
  front matter in the same commit (D12). The console still edits no text (D16).

### Delivery

- **D33, D38, D48 (Q33, Q38, Q48) Order.** (1) Groundwork in the site. (2) A
  read-only console. (3) Ticks, release dates and proposals. (4) Stage and
  programme-state changes. (5) Calendar, private preview, workspace, integrity
  page and graph. (6) Roles, and proposals for rooms, navigation, site pages and
  new essays. Each step is usable on its own.

## Alternatives considered

- **A dynamic admin with a database** (Cloudflare D1 behind a Worker API).
  Rejected: it would be a second home for release and room state, and dynamic
  infrastructure the site does not otherwise need.
- **A headless CMS** (Directus, Payload, Sanity). Rejected: another platform
  where content lives.
- **Git-based CMS** (Sveltia, Decap). Rejected: generic screens with no
  dependency checks, and they rewrite whole files, losing comments. It is also
  unclear whether MDX front matter can be edited without touching the body.
- **Pull request per change.** Rejected: it adds a merge step to every tick,
  and the build is already the safety net.
- **A hidden-map list beside `corpus.ts`.** Rejected: map rooms and links would
  stay uneditable.
- **Regenerating the corpus report by a GitHub Action after each tick.**
  Rejected: more moving parts, and the same failure mode as #207.
- **Confluence as the home of programme state**, with a read-only copy in the
  console. Rejected: states would be changed outside the console.
- **Proposals in Jira or in this repository's issues.** Rejected: Jira needs a
  server to reach from a static page, and this repository's issues are public.
- **Editing room texts directly from the console** (to cover Configuration).
  Rejected for proposals (D40), keeping D16.
- **Rewriting the validators to emit findings.** Rejected: thirteen scripts in
  two languages, for errors `main` cannot hold.
- **Showing held essays on branch previews.** Rejected: `pages.dev` preview
  addresses are public.

## Risks / Trade-offs

- **Direct commits to `main` skip review.** Mitigation: every tick is a small
  diff with a plain message; the build validators refuse invalid states; the
  previous deployment stays live on failure.
- **A browser-held token.** Mitigation: fine-grained, two repositories only,
  90-day expiry, and the console sits behind Cloudflare Access.
- **Moving 59 maps is a large one-off diff.** Mitigation: a test asserts that
  the YAML records produce the same `getCorpus()` output as the array they
  replace, before the array is deleted.
- **Contributors see unpublished work.** Accepted (D49): contributors are
  people the editor trusts with it.
- **The private preview leaks if its Access policy is removed.** Mitigation:
  the preview sends `X-Robots-Tag: noindex`, is linked from nowhere public, and
  its Access protection is checked by opening it signed out when it is set up.
- **The daily build fails silently.** Mitigation: the dashboard shows the last
  build, and a scheduled essay past its date but not live is flagged.

## Migration Plan

Step 1 changes no public page except adding withdrawn pages, which none use at
first. Maps keep their visibility (all start live). The reports are retired in
the same pull request that removes their check. Rollback is a revert of that
pull request.

## Open Questions

None from the grill. To confirm while building:

- the exact Cloudflare Pages deploy hook and the cron hour;
- whether MDX front matter can be rewritten while preserving the body byte for
  byte (a test with the 22 essays decides).
