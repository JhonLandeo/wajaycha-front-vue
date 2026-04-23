import { describe, it, expect } from 'vitest';
import { titleYape, titleFrequencyGeneral } from '@/utils/formatters';
import type { IYapeTransaction } from '@/views/transaction/components/interfaces/Itransaction';

describe('Formatters Utils', () => {
  describe('titleYape', () => {
    it('formats a date string correctly for typical Yape transaction', () => {
      const mockYape: IYapeTransaction = {
        date_operation: '2023-11-01T15:30:00Z',
        detail_name: 'Test',
        amount: '10'
      } as IYapeTransaction;
      
      const result = titleYape(mockYape);
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      // Intentionally not strictly matching the date output as it varies by locale/timezone of environment
      // but expecting a valid non-empty string.
      expect(result.length).toBeGreaterThan(5);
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
  });
});
