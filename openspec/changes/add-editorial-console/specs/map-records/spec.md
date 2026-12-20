# Spec Delta

## Purpose

Defines map records as data files, so their release state, rooms and links can
be edited one field at a time without editing TypeScript.

## ADDED Requirements

### Requirement: Each map is one YAML record

Each map SHALL be stored as `data/maps/<id>.yaml`, validated by the existing map
schema. `getCorpus()` SHALL read these files. Comments in a record SHALL be
preserved when a single field is edited.

#### Scenario: The move changes nothing public

- **WHEN** the 59 maps are moved from `src/lib/corpus.ts` to YAML
- **THEN** `getCorpus()` returns records equal to those of the former array,
  checked by a test before the array is deleted

#### Scenario: Editing one field keeps comments

- **WHEN** a map's `secondaryRooms` is changed by a targeted edit
- **THEN** the file differs from before only on that field's lines, and every
  comment remains
