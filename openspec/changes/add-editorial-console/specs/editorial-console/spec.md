# Spec Delta

## Purpose

Defines the editorial console: a private, static view over this repository that
indexes the records, shows what is in place and changes the public site only by
committing small record edits to `main`.

## ADDED Requirements

### Requirement: The console is private, static and stores no content

The console SHALL be a separate static build, deployed apart from the public
site behind Cloudflare Access. Its index SHALL be generated from the repository
at each build. It SHALL NOT keep any record of its own. Nothing from it SHALL
appear in the public `dist`.

#### Scenario: Public build contains no console data

- **WHEN** the public site is built
- **THEN** no console page or index file is present in `dist`

### Requirement: A change is one commit to main

Each change made in the console SHALL be a single commit to `main` that edits
only the fields concerned, with a plain message naming the action, the record
and any reason. The console SHALL then show that commit's check result.

#### Scenario: Holding an essay

- **WHEN** the editor clears an essay's release date
- **THEN** one commit sets its `releaseAt` to `2099-01-01`, the essay body is
  byte-for-byte unchanged, and the console shows the build result

### Requirement: Release dates and withdrawals are set from the console

The console SHALL let the editor set any release date for an essay or a map,
hold it, withdraw it with a reason, and restore it.

#### Scenario: Scheduling an essay

- **WHEN** the editor picks 7 January 2027 for a held essay
- **THEN** its `releaseAt` becomes `2027-01-07` and the dashboard lists it among
  upcoming releases

### Requirement: The console refuses unsafe take-downs and offers related ones

The console SHALL refuse to hold or withdraw a map that a live essay links to,
listing those essays. When an essay is taken out, it SHALL list the maps only
that essay uses, each unticked.

#### Scenario: Taking out an essay with its own maps

- **WHEN** the editor withdraws an essay that is the only user of two maps
- **THEN** the console lists both maps unticked, and they stay live unless ticked

### Requirement: Relations are edited in the records

The console SHALL edit essay rooms, secondary rooms and room headline, and map
rooms, secondary rooms, headline, `essaySlug`, `relatedEssaySlugs` and
bibliography keys. Making a record a room's headline SHALL clear the previous
headline in the same commit. Section-level room tags and links in essay text
SHALL be read-only.

#### Scenario: A new room headline

- **WHEN** the editor makes an essay the headline of its room
- **THEN** one commit sets its `roomAnchor` and clears the previous headline's

### Requirement: Stages and programme states are changed from the console

The console SHALL show and change an essay's `stage` and a programme's `state`,
requiring a restart condition when parking a programme.

#### Scenario: Parking a programme

- **WHEN** the editor parks a programme
- **THEN** the console asks for a restart condition before committing

### Requirement: The editor adds essays and programmes from the console

The console SHALL let the editor add an essay concept or a programme, and start
the page of a planned essay, each as one commit that creates files and never
overwrites one. A started essay SHALL be held.

#### Scenario: Adding a programme

- **WHEN** the editor adds a programme with a code already in use, or without
  what its state requires
- **THEN** the console refuses it and names the reason

#### Scenario: Starting a planned essay

- **WHEN** the editor starts a planned essay
- **THEN** one commit creates its page with `releaseAt: '2099-01-01'` and moves
  its rooms and programme out of the manifest

### Requirement: The dashboard shows what is in place and what needs attention

The console SHALL show: counts of essays and maps live, scheduled, held and
withdrawn; releases in the next eight weeks; essays by stage; programmes by
state; live essays and maps per room; and the last build result. A
needs-attention list SHALL show a failed build, scheduled essays below the
publish stage, held essays with no date, maps with open uncertainties or no
rights statement, rooms with no headline, and parked programmes with their
restart conditions.

#### Scenario: A scheduled essay is not ready

- **WHEN** an essay has a future `releaseAt` and its stage is below `publish`
- **THEN** it appears on the needs-attention list

### Requirement: Each record shows its history

Each record's page SHALL list the commits that changed it, read from git.

#### Scenario: Viewing a map's history

- **WHEN** the editor opens a map
- **THEN** its page lists the commits that touched `data/maps/<id>.yaml`, newest first

### Requirement: The console works on a phone

Every console screen SHALL be usable on a 360 px wide screen with one hand, with
tables shown as cards and touch-sized controls.

#### Scenario: Ticking from a phone

- **WHEN** the console is opened on a phone
- **THEN** every action is reachable without horizontal scrolling

### Requirement: A calendar shows releases and deadlines

The console SHALL show past and scheduled releases by month. A manifest MAY carry
`due: {on, label}`; it SHALL appear on the calendar, and an overdue `due` SHALL
appear on the needs-attention list.

#### Scenario: An overdue deadline

- **WHEN** a manifest's `due.on` is in the past and its stage has not moved since
- **THEN** the essay appears on the needs-attention list with the `due` label

### Requirement: Held essays can be previewed privately

A private preview deployment SHALL build the whole site from `main` with held
essays shown, behind the same Cloudflare Access policy as the console, and
SHALL send `X-Robots-Tag: noindex`. Branch preview deployments SHALL keep the
release gate.

#### Scenario: Previewing a held essay

- **WHEN** the editor opens a held essay's Content tab
- **THEN** it links to the essay on the private preview, and the same address on
  a branch preview returns 404

### Requirement: Each essay has an editorial workspace

Each essay SHALL have tabs for Content, References, Relationships, Publication,
History and Proposals.

#### Scenario: Opening an essay

- **WHEN** the editor opens an essay in the console
- **THEN** the six tabs are shown, with the bibliography it uses under References
  and its maps, programme and rooms under Relationships

### Requirement: An integrity page lists gaps and the last build's validators

The console SHALL list, from the files at each build: maps with no rights
statement, maps with open uncertainties, maps no live essay links to,
bibliography entries no live record cites, and essays with no programme. It
SHALL also show a pass or fail line for each build validator from the last
build, linked to its log.

#### Scenario: An uncited bibliography entry

- **WHEN** no live essay or map lists a bibliography entry
- **THEN** the entry appears on the integrity page

### Requirement: The corpus can be explored as a read-only graph

The console SHALL derive a graph at each build from the existing links between
essays, maps, cartographers, bibliography entries, rooms, programmes and
layers. Each record's page SHALL show its neighbours and let the editor follow
them. Saved queries SHALL include the integrity checks, cartographers in several
rooms, and rooms with few live essays. The graph SHALL be downloadable as CSV and
JSON. The graph SHALL NOT be edited directly; links change only through the
record fields.

#### Scenario: Following a map's links

- **WHEN** the editor opens a map
- **THEN** its essays, cartographer, bibliography entries, related maps and rooms
  are listed, and opening the cartographer lists that cartographer's other maps

#### Scenario: Downloading the graph

- **WHEN** the editor downloads the graph
- **THEN** a nodes file and an edges file are provided in CSV and in JSON

### Requirement: Essays can be reordered within a room

A room's page in the console SHALL let the editor reorder its essays by editing
their existing `order` field, in one commit. The order of the rooms SHALL NOT be
editable.

#### Scenario: Moving an essay up in a room

- **WHEN** the editor moves an essay above another in a room
- **THEN** one commit changes the `order` of the essays concerned, and the room
  page lists them in the new order

### Requirement: Roles come from GitHub permissions

The console SHALL treat a person whose token has write access to this repository
as the editor, with every control, and anyone else as a contributor, who sees
everything read-only and may file proposals. A ruleset on `main` SHALL allow only
the editor to push.

#### Scenario: A contributor opens the console

- **WHEN** a contributor signs in with a token that cannot write to this repository
- **THEN** no release, relation, stage or programme control is shown, and the
  proposal form is available
