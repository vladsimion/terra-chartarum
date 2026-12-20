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
