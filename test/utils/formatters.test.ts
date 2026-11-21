import { describe, it, expect } from 'vitest';
import { titleYape, titleFrequencyGeneral, formatCurrency, formatShortDate } from '@/utils/formatters';
import type { IYapeTransaction } from '@/views/transaction/components/interfaces/Itransaction';

/**
 * Every Unicode space separator collapsed to a plain one, before comparing.
 *
 * `Intl` takes that separator from ICU, and ICU CHANGES IT between releases.
 * The space before `a. m.` was plain, became U+202F in ICU 72, and reads U+00A0
 * under ICU 77. So Node 20 and Node 24 disagree about a string that looks
 * character-for-character identical on screen.
 *
 * That is exactly how this suite came to be green on a developer's machine and
 * red in CI for a day, on an assertion nobody could see was wrong. Pinning the
 * literal — which is what these cases used to do — pins an ICU implementation
 * detail, and every case here is about the WORDS.
 *
 * The one case that genuinely is about the separator asserts on it directly,
 * without this helper.
 */
const withPlainSpaces = (value: string) => value.replace(/\p{Zs}/gu, ' ');

// `titleYape` pins America/Lima itself, so these are stable regardless of the
// machine's timezone — including Stryker's dry run, which does not inherit the
// TZ that vitest.config.ts sets.
describe('Formatters Utils', () => {
  describe('titleYape', () => {
    const yapeAt = (date_operation: string) =>
      ({ date_operation, detail_name: 'Test', amount: '10' }) as IYapeTransaction;

    it('renders the operation timestamp in full Spanish, in Lima time', () => {
      expect(withPlainSpaces(titleYape(yapeAt('2023-11-01T15:30:00Z'))))
        .toBe('miércoles, 1 de noviembre de 2023, 10:30:00 a. m.');
    });

    it('renders afternoon operations as p. m.', () => {
      expect(withPlainSpaces(titleYape(yapeAt('2023-11-01T20:15:00Z'))))
        .toBe('miércoles, 1 de noviembre de 2023, 03:15:00 p. m.');
    });

    it('keeps a late-night operation on its local day', () => {
      // 02:00 UTC on the 2nd is still 21:00 on the 1st in Lima.
      expect(titleYape(yapeAt('2023-11-02T02:00:00Z'))).toContain('1 de noviembre de 2023');
    });
  });

  describe('titleFrequencyGeneral', () => {
    it('returns yape placeholder if source_type is yape_unmatched', () => {
      const result = titleFrequencyGeneral('[]', 'yape_unmatched');
      expect(result).toEqual(['Transaccion de Yape']);
    });

    it('parses valid json array and formats it correctly', () => {
      const jsonStr = JSON.stringify([
        { name: 'Uber', count: 3 },
        { name: 'Rappi', count: 2 }
      ]);
      const result = titleFrequencyGeneral(jsonStr, 'other_source');
      expect(result).toEqual(['Uber - 3 ', 'Rappi - 2 ']);
    });

    it('returns empty array on invalid json', () => {
      const result = titleFrequencyGeneral('not-valid-json', 'other');
      expect(result).toEqual([]);
    });

    it('returns an empty list for an empty json array', () => {
      expect(titleFrequencyGeneral('[]', 'other')).toEqual([]);
    });

    it('prefers the yape placeholder over parsing the payload', () => {
      const jsonStr = JSON.stringify([{ name: 'Uber', count: 3 }]);
      expect(titleFrequencyGeneral(jsonStr, 'yape_unmatched')).toEqual(['Transaccion de Yape']);
    });
  });

  describe('formatCurrency', () => {
    it('renders soles with the S/ symbol and two decimals', () => {
      expect(withPlainSpaces(formatCurrency(1234.5))).toBe('S/ 1,234.50');
    });

    it('groups thousands with commas', () => {
      expect(withPlainSpaces(formatCurrency(1000000))).toBe('S/ 1,000,000.00');
    });

    it('pads whole amounts to two decimals', () => {
      expect(withPlainSpaces(formatCurrency(42))).toBe('S/ 42.00');
    });

    it('renders zero rather than an empty string', () => {
      expect(withPlainSpaces(formatCurrency(0))).toBe('S/ 0.00');
    });

    it('puts the minus sign before the symbol for refunds', () => {
      expect(withPlainSpaces(formatCurrency(-45.9))).toBe('-S/ 45.90');
    });

    it('rounds a third decimal up at the halfway point', () => {
      expect(withPlainSpaces(formatCurrency(10.005))).toBe('S/ 10.01');
    });

    it('rounds a third decimal down below the halfway point', () => {
      expect(withPlainSpaces(formatCurrency(10.004))).toBe('S/ 10.00');
    });

    /**
     * The one assertion that is about the character rather than the words, so it
     * does not normalise. WHICH non-breaking space ICU picks is its business and
     * changes between versions; what must never change is that it is not a plain
     * one, because a plain space is what lets `S/` and the amount land on
     * different lines.
     */
    it('separates the symbol with a non-breaking space so the amount never wraps', () => {
      const separator = formatCurrency(9.9).charAt(2);

      expect(separator).toMatch(/\p{Zs}/u);
      expect(separator).not.toBe(' ');
    });

    // Characterisation, not endorsement: the helper has no numeric guard, so a
    // missing amount reaches the user as the literal text "S/ NaN".
    it('renders NaN verbatim because it does not guard its input', () => {
      expect(withPlainSpaces(formatCurrency(Number.NaN))).toBe('S/ NaN');
    });
  });
  describe('formatShortDate', () => {
    it('turns an ISO date into day and short month', () => {
      expect(formatShortDate('2026-08-01')).toBe('1 ago');
    });

    it('does not shift the date backwards in a UTC-negative timezone', () => {
      // `new Date('2026-08-01')` is UTC midnight, which is the 31st of July in
      // Lima. Every movement would show one day early, for every user this
      // product has.
      expect(formatShortDate('2026-01-01')).toBe('1 ene');
      expect(formatShortDate('2026-12-31')).toBe('31 dic');
    });

    it('accepts a full timestamp and reads only the date part', () => {
      expect(formatShortDate('2026-08-14T23:45:00.000Z')).toBe('14 ago');
    });

    it('returns the input verbatim when it is not a date', () => {
      expect(formatShortDate('')).toBe('');
      expect(formatShortDate('sin fecha')).toBe('sin fecha');
    });
  });
});
