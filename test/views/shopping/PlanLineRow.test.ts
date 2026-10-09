import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import PlanLineRow from '@/views/shopping/components/PlanLineRow.vue';
import { freshPrice, planLine, unknownPrice } from './fixtures';

// A row is an <li>; a list wraps it so the markup is valid.
const mountRow = (line = planLine()) =>
  render({ components: { PlanLineRow }, props: ['line'], template: '<ul><PlanLineRow :line="line" /></ul>' }, { props: { line } });

describe('PlanLineRow', () => {
  it('shows what to buy, with its unit, next to the price block', () => {
    mountRow();

    expect(screen.getByText('Pollo')).toBeInTheDocument();
    expect(screen.getByText('Comprar 1.5 kg')).toBeInTheDocument();
    expect(screen.getByText('S/ 13.35')).toBeInTheDocument();
    expect(screen.getByText('Precio online de Plaza Vea al 05/10')).toBeInTheDocument();
  });

  it('pluralises a countable unit in the quantity', () => {
    mountRow(planLine({ product_name: 'Huevos', unit: 'unidad', to_buy_quantity: 12, price: null }));

    expect(screen.getByText('Comprar 12 unidades')).toBeInTheDocument();
  });

  it('says "sin precio" and no amount when the price is unknown', () => {
    const { container } = mountRow(planLine({ price: unknownPrice() }));

    expect(screen.getByText('sin precio')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/S\//);
  });

  it('renders like phase 1 when the backend sent no price at all', () => {
    const { container } = mountRow(planLine({ price: null, wholesale_trend: null }));

    expect(screen.getByText('Comprar 1.5 kg')).toBeInTheDocument();
    expect(screen.queryByText('sin precio')).toBeNull();
    expect(container.textContent).not.toMatch(/S\//);
  });

  it('survives keys that are simply missing, as an older backend would send', () => {
    const bare = planLine();
    delete bare.price;
    delete bare.wholesale_trend;

    mountRow(bare);

    expect(screen.getByText('Pollo')).toBeInTheDocument();
    expect(screen.queryByText('sin precio')).toBeNull();
  });

  it('shows the wholesale trend as a chip, never as a price', () => {
    const { container } = mountRow(
      planLine({
        price: unknownPrice(),
        wholesale_trend: { direction: 'up', change_pct: 10, source: 'emmsa', as_of: '2026-10-07' }
      })
    );

    expect(screen.getByText('mayorista ▲ 10%')).toBeInTheDocument();
    expect(screen.getByText('sin precio')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/S\//);
  });

  it('shows the stale warning of its price', () => {
    mountRow(planLine({ price: freshPrice({ state: 'stale', period_end: '2026-09-20' }) }));

    expect(screen.getByText(/Precio del 20\/09/)).toBeInTheDocument();
  });
});
