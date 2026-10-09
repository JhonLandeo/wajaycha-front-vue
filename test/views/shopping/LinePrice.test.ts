import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import LinePrice from '@/views/shopping/components/LinePrice.vue';
import { freshPrice, unknownPrice } from './fixtures';
import type { ILinePrice } from '@/interfaces/IShopping';

const mountPrice = (price: ILinePrice | null | undefined) =>
  render(LinePrice, { props: { price, unit: 'kg' } });

describe('LinePrice', () => {
  it('shows a fresh measured price per unit, the cost and where it came from', () => {
    mountPrice(freshPrice());

    expect(screen.getByText('S/ 8.90 / kg')).toBeInTheDocument();
    expect(screen.getByText('S/ 13.35')).toBeInTheDocument();
    expect(screen.getByText('Precio online de Plaza Vea al 05/10')).toBeInTheDocument();
    expect(screen.queryByText(/~/)).toBeNull();
    expect(screen.queryByText(/Precio del/)).toBeNull();
  });

  it('prefixes both figures with "~" when the price comes from an equivalence', () => {
    mountPrice(freshPrice({ basis: 'equivalence' }));

    expect(screen.getByText('~S/ 8.90 / kg')).toBeInTheDocument();
    expect(screen.getByText('~S/ 13.35')).toBeInTheDocument();
  });

  it('warns with the date when the quote is stale, keeping its attribution', () => {
    mountPrice(freshPrice({ state: 'stale', period_end: '2026-09-20', attribution: 'Precio online de Plaza Vea al 20/09' }));

    expect(screen.getByText(/Precio del 20\/09/)).toBeInTheDocument();
    expect(screen.getByText('Precio online de Plaza Vea al 20/09')).toBeInTheDocument();
  });

  it('says "sin precio" for an unknown price and prints no amount at all', () => {
    const { container } = mountPrice(unknownPrice());

    expect(screen.getByText('sin precio')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/S\//);
    expect(container.textContent).not.toMatch(/\d/);
  });

  it('renders nothing for a line the backend sent without a price object', () => {
    const { container } = mountPrice(null);

    expect(container.textContent?.trim()).toBe('');
    mountPrice(undefined);
    expect(screen.queryByText('sin precio')).toBeNull();
  });

  it('adds exactly one secondary line for the first alternative, with its attribution', () => {
    mountPrice(
      freshPrice({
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
            state: 'fresh',
            basis: 'measured',
            period_start: '2026-08-01',
            period_end: '2026-08-31',
            attribution: 'Segunda alternativa'
          }
        ]
      })
    );

    expect(screen.getByText('Otra fuente: S/ 7.50 / kg')).toBeInTheDocument();
    expect(screen.getByText('Promedio Lima INEI, ago 2026')).toBeInTheDocument();
    expect(screen.queryByText('Segunda alternativa')).toBeNull();
  });

  it('marks a stale, approximate alternative the same way as a main price', () => {
    mountPrice(
      freshPrice({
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

    expect(screen.getByText('Otra fuente: ~S/ 7.50 / kg')).toBeInTheDocument();
    expect(screen.getByText(/Precio del 30\/06/)).toBeInTheDocument();
  });

  it('keeps the unit price when the API priced the unit but not the line', () => {
    mountPrice(freshPrice({ estimated_cost: null }));

    expect(screen.getByText('S/ 8.90 / kg')).toBeInTheDocument();
    expect(screen.queryByText('S/ 13.35')).toBeNull();
  });

  it('omits the attribution line when none arrived', () => {
    mountPrice(freshPrice({ attribution: null }));

    expect(screen.queryByText(/Precio online/)).toBeNull();
    expect(screen.getByText('S/ 8.90 / kg')).toBeInTheDocument();
  });
});
