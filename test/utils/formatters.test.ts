import { describe, it, expect } from 'vitest';
import { titleYape, titleFrequencyGeneral, formatCurrency } from '@/utils/formatters';
import type { IYapeTransaction } from '@/views/transaction/components/interfaces/Itransaction';

// `es-PE` currency and `es-ES` date output separate their parts with a
// NON-BREAKING space (U+00A0), not a plain one. Every literal below spells it
// out on purpose — comparing against a normal space fails for invisible reasons.
const NBSP = ' ';

// The suite pins TZ to America/Lima (see vitest.config.ts), so these are stable.
describe('Formatters Utils', () => {
  describe('titleYape', () => {
    const yapeAt = (date_operation: string) =>
      ({ date_operation, detail_name: 'Test', amount: '10' }) as IYapeTransaction;

    it('renders the operation timestamp in full Spanish, in Lima time', () => {
      expect(titleYape(yapeAt('2023-11-01T15:30:00Z')))
        .toBe(`miércoles, 1 de noviembre de 2023, 10:30:00 a.${NBSP}m.`);
    });

    it('renders afternoon operations as p. m.', () => {
      expect(titleYape(yapeAt('2023-11-01T20:15:00Z')))
        .toBe(`miércoles, 1 de noviembre de 2023, 03:15:00 p.${NBSP}m.`);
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
      expect(formatCurrency(1234.5)).toBe(`S/${NBSP}1,234.50`);
    });

    it('groups thousands with commas', () => {
      expect(formatCurrency(1000000)).toBe(`S/${NBSP}1,000,000.00`);
    });

    it('pads whole amounts to two decimals', () => {
      expect(formatCurrency(42)).toBe(`S/${NBSP}42.00`);
    });

    it('renders zero rather than an empty string', () => {
      expect(formatCurrency(0)).toBe(`S/${NBSP}0.00`);
    });

    it('puts the minus sign before the symbol for refunds', () => {
      expect(formatCurrency(-45.9)).toBe(`-S/${NBSP}45.90`);
    });

    it('rounds a third decimal up at the halfway point', () => {
      expect(formatCurrency(10.005)).toBe(`S/${NBSP}10.01`);
    });

    it('rounds a third decimal down below the halfway point', () => {
      expect(formatCurrency(10.004)).toBe(`S/${NBSP}10.00`);
    });

    it('separates the symbol with a non-breaking space so the amount never wraps', () => {
      expect(formatCurrency(9.9)).toContain(NBSP);
      expect(formatCurrency(9.9)).not.toContain('S/ '); // plain space
    });

    // Characterisation, not endorsement: the helper has no numeric guard, so a
    // missing amount reaches the user as the literal text "S/ NaN".
    it('renders NaN verbatim because it does not guard its input', () => {
      expect(formatCurrency(Number.NaN)).toBe(`S/${NBSP}NaN`);
    });
  });
});
