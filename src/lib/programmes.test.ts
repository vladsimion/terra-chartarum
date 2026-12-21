import { describe, expect, it } from 'vitest';
import { validateEssayProgrammes, validateProgramme } from '../../scripts/lib/programmes.mjs';

// Programme records (editorial console D21-D24 / KAN-576).

const base = {
  code: 'ada-kaleh',
  title: 'Ada Kaleh',
  state: 'registered',
  dossier: 'https://example.atlassian.net/wiki/pages/1',
  jira_epic: 'KAN-510',
};

describe('validateProgramme', () => {
  it('accepts a complete record', () => {
    expect(validateProgramme(base, 'ada-kaleh.yaml')).toEqual([]);
  });

  it('refuses a parked programme with no restart condition', () => {
    expect(validateProgramme({ ...base, state: 'parked' }, 'ada-kaleh.yaml')).toEqual([
      expect.stringContaining('restart_condition'),
    ]);
    expect(
      validateProgramme(
        { ...base, state: 'parked', restart_condition: 'A reader is found.' },
        'ada-kaleh.yaml',
      ),
    ).toEqual([]);
  });

  it('refuses a registered programme without a dossier or an epic', () => {
    const bare: Record<string, unknown> = { ...base };
    delete bare.dossier;
    delete bare.jira_epic;
    const errors = validateProgramme(bare, 'ada-kaleh.yaml');
    expect(errors.join(' ')).toContain('dossier');
    expect(errors.join(' ')).toContain('jira_epic');
  });

  it('lets a concept go without a dossier or an epic', () => {
    expect(validateProgramme({ code: 'x', title: 'X', state: 'concept' }, 'x.yaml')).toEqual([]);
  });

  it('refuses an unknown state and a code that does not match the file', () => {
    expect(validateProgramme({ ...base, state: 'gated' }, 'ada-kaleh.yaml')[0]).toContain('state');
    expect(validateProgramme(base, 'other.yaml')[0]).toContain('file name');
  });
});

describe('validateEssayProgrammes', () => {
  it('refuses an essay naming a programme with no record, naming the essay', () => {
    const errors = validateEssayProgrammes(
      [
        { slug: 'dacia', programme: 'corpus-chartarum-daciae' },
        { slug: 'stray', programme: 'nowhere' },
        { slug: 'free', programme: null },
      ],
      new Set(['corpus-chartarum-daciae']),
    );
    expect(errors).toEqual([expect.stringMatching(/stray.*nowhere/)]);
  });
});
