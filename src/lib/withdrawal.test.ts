import { describe, expect, it } from 'vitest';
import { withdrawnNotice } from './withdrawal';

// The withdrawn page (D2, D29 / KAN-576), with a fixture essay and a fixture map.

describe('withdrawnNotice', () => {
  it('gives an essay’s date, reason and room links, primary room first', () => {
    const notice = withdrawnNotice({
      kind: 'essay',
      title: 'Maps That Age',
      withdrawn: { on: '2027-01-10', reason: 'rights query' },
      rooms: [
        { slug: 'archive', title: 'The Archive' },
        { slug: 'map', title: 'The Map' },
      ],
    });
    expect(notice).toEqual({
      kind: 'essay',
      title: 'Maps That Age',
      on: '2027-01-10',
      onLabel: '10 January 2027',
      reason: 'rights query',
      links: [
        { href: '/rooms/archive/', label: 'The Archive' },
        { href: '/rooms/map/', label: 'The Map' },
        { href: '/rooms/', label: 'All seven rooms' },
      ],
    });
  });

  it('works for a map with no room, linking the rooms overview', () => {
    const notice = withdrawnNotice({
      kind: 'map',
      title: 'Specht Map of Dacia',
      withdrawn: { on: '2027-03-01', reason: 'misattributed' },
      rooms: [],
    });
    expect(notice.onLabel).toBe('1 March 2027');
    expect(notice.links).toEqual([{ href: '/rooms/', label: 'All seven rooms' }]);
  });
});
