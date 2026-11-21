import { describe, it, expect } from 'vitest';
import {
  ACQUISITION_SOURCES,
  NO_PRICE_LABEL,
  SHOPPING_UNITS,
  acquisitionLabel,
  describeComparison,
  describeEstimate,
  describePrice,
  describeTrend,
  formatDayMonth,
  formatMoney,
  formatQuantity,
  isExpired,
  isExpiringSoon,
  matchesSearch,
  partialNote,
  toDateInput,
  todayInLima
} from '@/utils/shoppingFormat';
import type {
  ILinePrice,
  IPlanEstimate,
  IWholesaleTrend
} from '@/interfaces/IShopping';

const fresh = (over: Partial<ILinePrice> = {}): ILinePrice => ({
  state: 'fresh',
  unit_price: 8.9,
  estimated_cost: 13.35,
  basis: 'measured',
  source: 'plazavea',
  source_label: 'Plaza Vea',
  period_start: '2026-10-05',
  period_end: '2026-10-05',
  attribution: 'Precio online de Plaza Vea al 05/10',
  alternatives: [],
  ...over
});

const estimate = (over: Partial<IPlanEstimate> = {}): IPlanEstimate => ({
  total: 20,
  priced_lines: 3,
  unpriced_lines: 0,
  is_partial: false,
  ceiling_comparison: null,
  ...over
});

describe('formatMoney', () => {
  it('renders soles with a plain space after the symbol', () => {
    expect(formatMoney(13.35)).toBe('S/ 13.35');
  });

  it('pads whole amounts and groups thousands', () => {
    expect(formatMoney(20)).toBe('S/ 20.00');
    expect(formatMoney(1234.5)).toBe('S/ 1,234.50');
  });

  it('keeps the sign of a negative amount', () => {
    expect(formatMoney(-10)).toBe('-S/ 10.00');
  });
});

describe('formatQuantity', () => {
  it.each([
    [1.5, 'kg', '1.5 kg'],
    [2, 'kg', '2 kg'],
    [0.25, 'l', '0.25 l'],
    [500, 'g', '500 g'],
    [750, 'ml', '750 ml']
  ] as const)('writes %s %s as "%s"', (quantity, unit, expected) => {
    expect(formatQuantity(quantity, unit)).toBe(expected);
  });

  it('reads the decimal strings Eloquent sends', () => {
    expect(formatQuantity('1.500', 'kg')).toBe('1.5 kg');
    expect(formatQuantity('2.000', 'unidad')).toBe('2 unidades');
  });

  it.each([
    [1, 'unidad', '1 unidad'],
    [3, 'unidad', '3 unidades'],
    [1, 'atado', '1 atado'],
    [2, 'atado', '2 atados'],
    [1, 'paquete', '1 paquete'],
    [4, 'paquete', '4 paquetes']
  ] as const)('pluralises countable units: %s %s', (quantity, unit, expected) => {
    expect(formatQuantity(quantity, unit)).toBe(expected);
  });

  it('keeps three decimals at most', () => {
    expect(formatQuantity(0.3333333, 'kg')).toBe('0.333 kg');
  });
});

describe('dates', () => {
  it('writes day and month from a plain date', () => {
    expect(formatDayMonth('2026-09-20')).toBe('20/09');
  });

  it('does not slide a UTC-midnight datetime back to the previous day in Lima', () => {
    // Laravel serialises a date cast as an ISO datetime at UTC midnight. Handing it
    // to `new Date` in Lima (UTC-5) would print the 11th for the 12th.
    expect(formatDayMonth('2026-10-12T00:00:00.000000Z')).toBe('12/10');
  });

  it('answers an empty string for a missing or malformed date', () => {
    expect(formatDayMonth(null)).toBe('');
    expect(formatDayMonth(undefined)).toBe('');
    expect(formatDayMonth('mañana')).toBe('');
  });

  it('cuts a datetime down to what a date input accepts', () => {
    expect(toDateInput('2026-10-12T00:00:00.000000Z')).toBe('2026-10-12');
    expect(toDateInput('2026-10-12')).toBe('2026-10-12');
    expect(toDateInput(null)).toBe('');
  });

  it('names today in Lima even when UTC has already rolled over', () => {
    // 2026-10-09 02:00 UTC is still the 8th at 21:00 in Lima.
    expect(todayInLima(new Date('2026-10-09T02:00:00Z'))).toBe('2026-10-08');
    expect(todayInLima(new Date('2026-10-09T06:00:00Z'))).toBe('2026-10-09');
  });
});

describe('isExpired', () => {
  it('is expired only when the date is strictly before today', () => {
    expect(isExpired('2026-10-07', '2026-10-08')).toBe(true);
    expect(isExpired('2026-10-08', '2026-10-08')).toBe(false);
    expect(isExpired('2026-10-09', '2026-10-08')).toBe(false);
  });

  it('reads the ISO datetime the API sends', () => {
    expect(isExpired('2026-10-07T00:00:00.000000Z', '2026-10-08')).toBe(true);
  });

  it('never expires an item that has no expiry', () => {
    expect(isExpired(null, '2026-10-08')).toBe(false);
  });
});

describe('isExpiringSoon', () => {
  it('is soon from today through the inclusive limit', () => {
    expect(isExpiringSoon('2026-10-08', '2026-10-08')).toBe(true);
    expect(isExpiringSoon('2026-10-15', '2026-10-08')).toBe(true);
    expect(isExpiringSoon('2026-10-16', '2026-10-08')).toBe(false);
  });

  it('does not treat an expired item as soon', () => {
    expect(isExpiringSoon('2026-10-07', '2026-10-08')).toBe(false);
  });

  it('reads the ISO datetime the API sends', () => {
    expect(isExpiringSoon('2026-10-10T00:00:00.000000Z', '2026-10-08')).toBe(true);
  });

  it('never marks an item with no expiry', () => {
    expect(isExpiringSoon(null, '2026-10-08')).toBe(false);
  });
});

describe('labels', () => {
  it('offers the seven units of the catalogue', () => {
    expect(SHOPPING_UNITS).toEqual(['kg', 'g', 'l', 'ml', 'unidad', 'atado', 'paquete']);
  });

  it('labels the three acquisition sources in Spanish', () => {
    expect(ACQUISITION_SOURCES).toEqual([
      { value: 'purchased', label: 'Comprado' },
      { value: 'gift', label: 'Regalo' },
      { value: 'harvested', label: 'Cosechado' }
    ]);
    expect(acquisitionLabel('gift')).toBe('Regalo');
  });

  it('falls back to the raw value for a source it does not know', () => {
    expect(acquisitionLabel('barter')).toBe('barter');
  });

  it('builds the partial note with the number of lines left out', () => {
    expect(partialNote(2)).toBe('parcial: faltan 2 sin precio');
    expect(partialNote(1)).toBe('parcial: faltan 1 sin precio');
  });
});

describe('describePrice', () => {
  it('is absent when the backend sent no price object', () => {
    expect(describePrice(null)).toEqual({ kind: 'absent' });
    expect(describePrice(undefined)).toEqual({ kind: 'absent' });
  });

  it('prices a fresh measured line without approximation or warning', () => {
    expect(describePrice(fresh())).toEqual({
      kind: 'priced',
      unitPrice: 'S/ 8.90',
      cost: 'S/ 13.35',
      approximate: false,
      stale: false,
      staleDate: null,
      attribution: 'Precio online de Plaza Vea al 05/10',
      sourceLabel: 'Plaza Vea',
      alternative: null
    });
  });

  it('prefixes both figures with "~" when the basis is an equivalence', () => {
    const view = describePrice(fresh({ basis: 'equivalence' }));

    expect(view).toMatchObject({ kind: 'priced', unitPrice: '~S/ 8.90', cost: '~S/ 13.35', approximate: true });
  });

  it('carries the date of a stale quote from period_end', () => {
    const view = describePrice(fresh({ state: 'stale', period_end: '2026-09-20' }));

    expect(view).toMatchObject({ kind: 'priced', stale: true, staleDate: '20/09' });
  });

  it('says "sin precio" for an unknown line and never a number', () => {
    const view = describePrice({
      state: 'unknown',
      unit_price: null,
      estimated_cost: null,
      alternatives: []
    });

    expect(view).toEqual({ kind: 'unknown', label: NO_PRICE_LABEL });
    expect(NO_PRICE_LABEL).toBe('sin precio');
  });

  it.each([
    ['a fresh quote without a unit price', fresh({ unit_price: null })],
    ['a fresh quote priced at zero', fresh({ unit_price: 0 })],
    ['a state the client does not know', { ...fresh(), state: 'frozen' as never }]
  ])('treats %s as unknown instead of printing S/ 0.00', (_label, price) => {
    expect(describePrice(price)).toEqual({ kind: 'unknown', label: 'sin precio' });
  });

  it('omits the cost when the API priced the unit but not the line', () => {
    expect(describePrice(fresh({ estimated_cost: null }))).toMatchObject({ kind: 'priced', cost: null });
  });

  it('keeps only the first alternative, with its own attribution', () => {
    const view = describePrice(
      fresh({
        alternatives: [
          {
            source: 'inei',
            source_label: 'INEI',
            unit_price: 7.5,
            state: 'fresh',
            basis: 'measured',
            period_start: '2026-08-01',
            period_end: '2026-08-31',
            attribution: 'Promedio Lima INEI, ago 2026'
          },
          {
            source: 'otra',
            source_label: 'Otra',
            unit_price: 6,
            state: 'stale',
            basis: 'measured',
            period_start: '2026-07-01',
            period_end: '2026-07-31',
            attribution: 'Otra fuente'
          }
        ]
      })
    );

    expect(view).toMatchObject({
      kind: 'priced',
      alternative: {
        unitPrice: 'S/ 7.50',
        attribution: 'Promedio Lima INEI, ago 2026',
        sourceLabel: 'INEI',
        approximate: false,
        stale: false
      }
    });
  });

  it('marks a stale equivalence alternative as both', () => {
    const view = describePrice(
      fresh({
        alternatives: [
          {
            source: 'inei',
            source_label: 'INEI',
            unit_price: 7.5,
            state: 'stale',
            basis: 'equivalence',
            period_start: '2026-06-01',
            period_end: '2026-06-30',
            attribution: 'Promedio Lima INEI, jun 2026'
          }
        ]
      })
    );

    expect(view).toMatchObject({
      alternative: { unitPrice: '~S/ 7.50', approximate: true, stale: true, staleDate: '30/06' }
    });
  });

  it('does not invent an attribution for an alternative that arrives without one', () => {
    const bare = {
      source: 'inei',
      unit_price: 7.5,
      state: 'fresh',
      basis: 'measured',
      period_start: '2026-08-01',
      period_end: '2026-08-31'
    } as never;

    expect(describePrice(fresh({ alternatives: [bare] }))).toMatchObject({
      alternative: { unitPrice: 'S/ 7.50', attribution: null, sourceLabel: null }
    });
  });

  it('shows no attribution when the API sent none, rather than inventing one', () => {
    expect(describePrice(fresh({ attribution: null, source_label: null }))).toMatchObject({
      attribution: null,
      sourceLabel: null
    });
  });
});

describe('describeEstimate', () => {
  it('is absent when the backend sent no estimate', () => {
    expect(describeEstimate(null)).toEqual({ kind: 'none' });
    expect(describeEstimate(undefined)).toEqual({ kind: 'none' });
  });

  it('is absent for an empty list, even though its total is 0', () => {
    expect(describeEstimate(estimate({ total: 0, priced_lines: 0, unpriced_lines: 0 }))).toEqual({
      kind: 'none'
    });
  });

  it('shows a complete total without the partial label', () => {
    expect(describeEstimate(estimate())).toEqual({ kind: 'complete', total: 'S/ 20.00' });
  });

  it('labels a partial total and says how many lines are left out', () => {
    expect(
      describeEstimate(estimate({ total: 15, priced_lines: 1, unpriced_lines: 2, is_partial: true }))
    ).toEqual({
      kind: 'partial',
      total: 'S/ 15.00',
      note: 'parcial: faltan 2 sin precio',
      unpriced: 2
    });
  });

  it('says "sin estimado" when lines exist but none is priced', () => {
    expect(
      describeEstimate(estimate({ total: null, priced_lines: 0, unpriced_lines: 2, is_partial: true }))
    ).toEqual({ kind: 'unestimated', label: 'sin estimado' });
  });
});

describe('describeTrend', () => {
  const trend = (over: Partial<IWholesaleTrend> = {}): IWholesaleTrend => ({
    direction: 'up',
    change_pct: 10,
    source: 'emmsa',
    as_of: '2026-10-07',
    ...over
  });

  it('is absent without a trend', () => {
    expect(describeTrend(null)).toBeNull();
    expect(describeTrend(undefined)).toBeNull();
  });

  it('labels a rise as mayorista with the arrow and the percentage', () => {
    expect(describeTrend(trend())).toEqual({
      direction: 'up',
      text: 'mayorista ▲ 10%',
      ariaLabel: 'Precio mayorista: subió 10%'
    });
  });

  it('labels a fall with the magnitude, not a double negative', () => {
    expect(describeTrend(trend({ direction: 'down', change_pct: -4.5 }))).toEqual({
      direction: 'down',
      text: 'mayorista ▼ 4.5%',
      ariaLabel: 'Precio mayorista: bajó 4.5%'
    });
  });

  it('labels a flat week as stable', () => {
    expect(describeTrend(trend({ direction: 'flat', change_pct: 1.2 }))).toEqual({
      direction: 'flat',
      text: 'mayorista ▬ estable',
      ariaLabel: 'Precio mayorista: estable'
    });
  });
});

describe('describeComparison', () => {
  const comparison = (over = {}) => ({
    remaining: 100,
    remaining_after_estimate: 40,
    would_exceed: false,
    ...over
  });

  it('is absent without a comparison', () => {
    expect(describeComparison(estimate({ ceiling_comparison: null }))).toEqual({ kind: 'none' });
    expect(describeComparison(null)).toEqual({ kind: 'none' });
  });

  it('says how much is left after the purchase when it fits', () => {
    expect(describeComparison(estimate({ ceiling_comparison: comparison() }))).toEqual({
      kind: 'fits',
      text: 'queda S/ 40.00 después de la compra',
      partialNote: null
    });
  });

  it('states the excess when the estimate exceeds the ceiling', () => {
    expect(
      describeComparison(
        estimate({ ceiling_comparison: comparison({ remaining_after_estimate: -10, would_exceed: true }) })
      )
    ).toEqual({
      kind: 'exceeds',
      text: 'superaría el techo por S/ 10.00',
      partialNote: null
    });
  });

  it('labels the figure a lower bound when the estimate is partial', () => {
    expect(
      describeComparison(
        estimate({
          is_partial: true,
          unpriced_lines: 2,
          ceiling_comparison: comparison()
        })
      )
    ).toEqual({
      kind: 'fits',
      text: 'queda S/ 40.00 después de la compra',
      partialNote: 'parcial: faltan 2 sin precio'
    });
  });
});

describe('matchesSearch', () => {
  it.each([
    ['Arroz extra', 'arr', true],
    ['Arroz extra', 'EXTRA', true],
    ['Plátano de isla', 'platano', true],
    ['Ají amarillo', 'aji', true],
    ['Arroz extra', 'fideos', false]
  ])('"%s" for the text "%s" is %s', (name, query, expected) => {
    expect(matchesSearch(name, query)).toBe(expected);
  });

  it('matches everything when nothing has been typed', () => {
    expect(matchesSearch('Arroz', '')).toBe(true);
    expect(matchesSearch('Arroz', '   ')).toBe(true);
  });
});
