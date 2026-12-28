import { describe, expect, it } from 'vitest';
import { buildRivers, formatSpan, getRivers } from './river-names';

describe('formatSpan', () => {
  it.each([
    ['-0439~', '-0424~', 'c. 440–425 BC'],
    ['0018~', '0024~', 'c. AD 18–24'],
    ['0551', '0551', 'AD 551'],
    ['1392-03-30', '1392-03-30', '1392'],
  ])('%s to %s reads %s', (from, to, expected) => {
    expect(formatSpan(from, to)).toBe(expected);
  });
});

describe('river names', () => {
  const place = {
    place_id: 'plc-x',
    place_type: 'river',
    reference_name: 'X',
    names: 'ro:X|hu:Y',
  };
  const form = {
    form_id: 'hf-1',
    river_id: 'plc-x',
    source_id: 'src-a',
    form: 'Xa',
    form_language: 'la',
    valid_from: '1200',
    valid_to: '1200',
    locator: 'p. 1',
    locator_state: 'verified',
    confidence: 'secure',
    contested: 'no',
    reader_note: '',
  };
  const source = { source_id: 'src-a', short_title: 'A', digital_copy: '' };

  it('counts an unchecked form but never shows it', () => {
    const pending = { ...form, form_id: 'hf-2', form: 'Secret', locator_state: 'pending' };
    const [river] = buildRivers([form, pending], [place], [source]);
    expect(river.forms.map((entry) => entry.form)).toEqual(['Xa']);
    expect(river.awaitingCheck).toBe(1);
    expect(river.otherNames).toBe('Y in Hungarian');
  });

  it('shows an explanation only once its page is checked', () => {
    const derivation = {
      derivation_id: 'hd-1',
      river_id: 'plc-x',
      path: 'via_slavic',
      reader_note: 'N',
    };
    const passage = {
      evidence_id: 'e-1',
      target_id: 'hd-1',
      source_id: 'src-a',
      locator: 'p. 2',
      locator_state: 'verified',
    };
    const build = (state: string) =>
      buildRivers(
        [form],
        [place],
        [source],
        [derivation],
        [{ ...passage, locator_state: state }],
      )[0].paths.map((entry) => entry.path);
    expect(build('verified')).toEqual(['Through Slavic']);
    expect(build('pending')).toEqual([]);
  });

  it('gives every explanation in the real data a note for readers', () => {
    for (const entry of getRivers().flatMap((river) => river.paths)) {
      expect(entry.note, entry.id).toBeTruthy();
    }
  });

  it('refuses a form whose source is unknown', () => {
    expect(() => buildRivers([form], [place], [])).toThrow(/unknown source/);
  });

  it('explains every disputed form in the real data', () => {
    const forms = getRivers().flatMap((river) => river.forms);
    expect(forms.length).toBeGreaterThan(0);
    for (const entry of forms.filter((item) => item.contested)) expect(entry.note).not.toBe('');
  });
});
