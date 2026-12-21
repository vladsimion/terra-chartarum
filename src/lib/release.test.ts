import { describe, it, expect } from 'vitest';
import { UNSCHEDULED, isPublic, isReleased, today, validateTargetRelease } from './release';

// Staged essay release (KAN-263). The gate decides what the build contains, so
// its boundaries are worth pinning: an essay must appear ON its release date,
// not the day after, and an unscheduled essay must never appear by accident.

const at = (iso: string) => new Date(`${iso}T12:00:00`);

describe('today', () => {
  it('formats the local date, zero-padded', () => {
    expect(today(new Date('2026-03-07T23:30:00'))).toBe('2026-03-07');
  });

  it('reports the local day, not the UTC one', () => {
    // 2026-08-30 21:00 local is already the 31st in UTC east of Greenwich; the
    // gate must follow the wall clock of the machine running the build.
    const local = new Date(2026, 7, 30, 21, 0, 0);
    expect(today(local)).toBe('2026-08-30');
  });
});

describe('isReleased', () => {
  it('releases on the date itself', () => {
    expect(isReleased('2026-08-30', at('2026-08-30'))).toBe(true);
  });

  it('holds the day before', () => {
    expect(isReleased('2026-08-30', at('2026-08-29'))).toBe(false);
  });

  it('keeps releasing afterwards', () => {
    expect(isReleased('2026-08-30', at('2027-01-01'))).toBe(true);
  });

  it('orders across month and year boundaries', () => {
    expect(isReleased('2026-09-01', at('2026-08-31'))).toBe(false);
    expect(isReleased('2027-01-01', at('2026-12-31'))).toBe(false);
    expect(isReleased('2026-12-31', at('2027-01-01'))).toBe(true);
  });

  it('never releases an unscheduled essay', () => {
    expect(isReleased(UNSCHEDULED, at('2030-01-01'))).toBe(false);
  });

  it('rejects a malformed date rather than guessing', () => {
    expect(() => isReleased('2026-8-30', at('2026-09-01'))).toThrow(/YYYY-MM-DD/);
    expect(() => isReleased('soon', at('2026-09-01'))).toThrow(/YYYY-MM-DD/);
  });
});

describe('validateTargetRelease', () => {
  it('accepts an intended date on an unscheduled essay', () => {
    expect(validateTargetRelease(UNSCHEDULED, '2026-10-15')).toBeNull();
  });

  it('accepts an essay that declares no intention at all', () => {
    expect(validateTargetRelease(UNSCHEDULED, undefined)).toBeNull();
    expect(validateTargetRelease('2026-10-01', undefined)).toBeNull();
  });

  // The whole point of the field: it records a plan, and a plan must never be
  // able to publish. An essay with a real releaseAt is already scheduled, so a
  // second date there is a contradiction rather than an intention.
  it('refuses an intention on an essay that already has a real date', () => {
    expect(validateTargetRelease('2026-10-01', '2026-10-15')).toMatch(/only meaningful/);
  });

  it('rejects a malformed intention rather than guessing', () => {
    expect(validateTargetRelease(UNSCHEDULED, '15-10-2026')).toMatch(/YYYY-MM-DD/);
  });

  // Guards the property the field exists to preserve: releaseAt is the only
  // gate, so no target date can make a held essay visible.
  it('cannot release anything, whatever it says', () => {
    for (const target of ['2020-01-01', '2026-10-15', '2099-01-01']) {
      expect(validateTargetRelease(UNSCHEDULED, target)).toBeNull();
      expect(isReleased(UNSCHEDULED, at('2030-01-01'))).toBe(false);
    }
  });
});

describe('isPublic (KAN-576)', () => {
  it('is public once released and not withdrawn', () => {
    expect(isPublic({ releaseAt: '2026-08-30' }, false, at('2026-08-30'))).toBe(true);
    expect(isPublic({ releaseAt: '2026-08-30' }, false, at('2026-08-29'))).toBe(false);
  });

  it('keeps a withdrawn record out whatever its date', () => {
    const withdrawn = { on: '2027-01-10', reason: 'rights query' };
    expect(isPublic({ releaseAt: '2025-01-01', withdrawn }, false, at('2027-02-01'))).toBe(false);
  });

  it('shows held records for local authoring, but never withdrawn ones', () => {
    expect(isPublic({ releaseAt: UNSCHEDULED }, true)).toBe(true);
    expect(
      isPublic({ releaseAt: UNSCHEDULED, withdrawn: { on: '2027-01-10', reason: 'x' } }, true),
    ).toBe(false);
  });
});
