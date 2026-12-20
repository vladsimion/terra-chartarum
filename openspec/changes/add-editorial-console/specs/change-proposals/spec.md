# Spec Delta

## Purpose

Defines how the editor proposes a change to an essay's or a map's text from the
console without making it, and how a proposal becomes work.

## ADDED Requirements

### Requirement: A proposal is filed without changing the record

The console SHALL let the editor file a proposal on an essay or a map, naming
the passage (a section from the essay's headings and the quoted words), the
proposed change, a reason and optionally a source. Filing SHALL create an issue
in the private repository `terra-chartarum-proposals`, labelled with the
record, and SHALL NOT change any file in this repository.

#### Scenario: Proposing a wording change

- **WHEN** the editor proposes new wording for a sentence in an essay
- **THEN** an issue labelled with that essay is created in the proposals
  repository, and this repository has no new commit

### Requirement: Proposals can target configuration and new essays

A proposal MAY target a room (its summary or intro text), navigation, or a site
page (About, Colophon), or MAY propose a new essay with a title, a question, a
room and optionally a programme. An accepted new-essay proposal SHALL become a
manifest at stage `concept`.

#### Scenario: Proposing a new essay

- **WHEN** a contributor proposes a new essay and the editor accepts it
- **THEN** a manifest at stage `concept` exists for it, and the issue links to it
  and is closed

#### Scenario: Proposing a room text change

- **WHEN** the editor proposes new wording for a room's intro text
- **THEN** an issue labelled with that room is created, and `src/data/rooms.ts`
  is unchanged

### Requirement: Proposals have a status and lead to work

A proposal SHALL be `open`, `reviewed`, `accepted` or `declined`. The console
SHALL list open proposals on the record and on the dashboard. An accepted
proposal SHALL link to the KAN ticket created for it, and its issue SHALL close.

#### Scenario: Accepting a reviewed proposal

- **WHEN** the editor accepts a reviewed proposal
- **THEN** a KAN ticket exists for it, the issue links to the ticket and is closed
