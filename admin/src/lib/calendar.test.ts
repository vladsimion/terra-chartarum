import { describe, expect, it } from 'vitest';
import { calendar, isOverdue } from './calendar';
import { needsAttention } from './dashboard';
import { TODAY, essay, index, map } from './fixtures';

const due = { on: '2026-12-10', label: 'first draft' };

describe('calendar (D41)', () => {
  it('puts releases and deadlines in their months, leaving out held records', () => {
    const months = calendar(
      index({
        essays: [
          essay('old', { releaseAt: '2025-01-01' }),
          essay('soon', { state: 'scheduled', releaseAt: '2027-01-07' }),
          essay('held', { state: 'held', releaseAt: '2099-01-01' }),
          essay('planned', { state: 'unwritten', releaseAt: null, due }),
        ],
        maps: [map('m', { releaseAt: '2027-01-03' }), map('n', { releaseAt: '2099-01-01' })],
      }),
    );
    expect(
      months.map(({ month, items }) => [month, items.map(({ kind, title }) => `${kind} ${title}`)]),
    ).toEqual([
      ['2025-01', ['essay old']],
      ['2026-12', ['due planned']],
      ['2027-01', ['map m', 'essay soon']],
    ]);
    expect(months[1].items[0]).toMatchObject({ label: 'first draft', overdue: true });
  });
});

describe('isOverdue', () => {
  it.each([
    ['past, stage never moved', due, null, true],
    ['past, stage moved before it', due, '2026-12-01', true],
    ['past, stage moved on the day', due, '2026-12-10', false],
    ['past, stage moved since', due, '2026-12-15', false],
    ['due today', { ...due, on: TODAY }, null, false],
    ['no deadline', null, null, false],
  ])('%s', (_case, value, stageMovedOn, expected) => {
    expect(isOverdue({ due: value, stageMovedOn }, TODAY)).toBe(expected);
  });

  it('puts the essay on the needs-attention list with its label', () => {
    const [group] = needsAttention(index({ essays: [essay('a', { due })] })).filter(
      ({ id }) => id === 'overdue',
    );
    expect(group.items[0].detail).toContain('first draft');
  });
});
