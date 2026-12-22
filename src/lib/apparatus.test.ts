import { describe, expect, it } from 'vitest';
import {
  ChangelogSchema,
  NoteSchema,
  currentVersion,
  locatorDebt,
  type EssayNote,
} from './apparatus';

const note = (over: Partial<EssayNote> = {}): EssayNote => ({
  claim: 'A claim',
  source: 'A source',
  locator: 'p. 1',
  ...over,
});
const checked = { on: '2026-12-22', copy: 'First edition, reading-room copy' };
const entry = (version: string, on: string) => ({ version, on, note: 'Changed.' });

describe('NoteSchema', () => {
  it('needs only a claim and a source', () => {
    expect(NoteSchema.safeParse({ claim: 'A', source: 'B' }).success).toBe(true);
    expect(NoteSchema.safeParse({ claim: 'A' }).success).toBe(false);
    expect(NoteSchema.safeParse({ claim: 'A', source: '  ' }).success).toBe(false);
  });

  it('refuses a check with no locator, or with no copy named', () => {
    expect(NoteSchema.safeParse(note({ checked })).success).toBe(true);
    expect(NoteSchema.safeParse(note({ checked, locator: undefined })).success).toBe(false);
    expect(NoteSchema.safeParse({ ...note(), checked: { on: '2026-12-22' } }).success).toBe(false);
  });

  it('refuses a misspelt field rather than dropping it', () => {
    expect(NoteSchema.safeParse({ ...note(), locater: 'p. 2' }).success).toBe(false);
  });
});

describe('ChangelogSchema', () => {
  it('accepts newest first, comparing versions as numbers', () => {
    const log = [
      entry('v2', '2027-02-01'),
      entry('v1.10', '2027-01-01'),
      entry('v1.9', '2027-01-01'),
    ];
    expect(ChangelogSchema.safeParse(log).success).toBe(true);
    expect(currentVersion(log)?.version).toBe('v2');
  });

  it.each([
    ['oldest first', [entry('v1', '2026-01-01'), entry('v1.1', '2026-02-01')]],
    ['a repeated version', [entry('v1', '2026-02-01'), entry('v1', '2026-01-01')]],
    ['dates that run backwards', [entry('v1.1', '2026-01-01'), entry('v1', '2026-02-01')]],
    ['a version without its v', [entry('1.1', '2026-01-01')]],
  ])('refuses %s', (_, log) => {
    expect(ChangelogSchema.safeParse(log).success).toBe(false);
  });

  it('has no version when there is no changelog', () => {
    expect(currentVersion([])).toBeUndefined();
  });
});

describe('locatorDebt', () => {
  it('counts only notes that give a locator', () => {
    expect(locatorDebt([])).toBeNull();
    expect(locatorDebt([note({ locator: undefined })])).toBeNull();
    expect(locatorDebt([note({ checked })])).toBeNull();
    expect(locatorDebt([note()])).toMatch(/^The locator below has not/);
    expect(locatorDebt([note(), note()])).toMatch(/^None of the 2 locators/);
    expect(locatorDebt([note(), note({ checked })])).toMatch(/^1 of the 2 locators below has not/);
    expect(locatorDebt([note(), note(), note({ checked })])).toMatch(/^2 of the 3 .* have not/);
  });
});
