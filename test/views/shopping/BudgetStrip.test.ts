import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BudgetStrip from '@/views/shopping/components/BudgetStrip.vue';
import { estimate } from './fixtures';
import type { ICeilingReading, IPlanEstimate, CeilingState } from '@/interfaces/IShopping';

const ceiling = (over: Partial<ICeilingReading> = {}): ICeilingReading => ({
  category_id: 5,
  category_name: 'Mercado',
  amount: 500,
  spent: 120,
  remaining: 380,
  is_exceeded: false,
  overspend: 0,
  budget_period: 'monthly',
  window_starts_at: '2026-10-01',
  window_ends_at: '2026-10-31',
  ...over
});

const withComparison = (over: Partial<IPlanEstimate> & { after?: number; exceeds?: boolean } = {}) => {
  const { after = 40, exceeds = false, ...rest } = over;
  return estimate({
    ceiling_comparison: { remaining: 100, remaining_after_estimate: after, would_exceed: exceeds },
    ...rest
  });
};

const mountStrip = (props: {
  ceilingState: CeilingState;
  ceiling?: ICeilingReading | null;
  estimate?: IPlanEstimate | null;
  categoryName?: string | null;
}) => render(BudgetStrip, { props: { ceiling: null, estimate: null, categoryName: null, ...props } });

describe('BudgetStrip', () => {
  describe('unlinked', () => {
    it('invites the user to pick a category and shows no amount', () => {
      const { container } = mountStrip({ ceilingState: 'unlinked' });

      expect(screen.getByRole('button', { name: 'Elegir categoría' })).toBeInTheDocument();
      expect(container.textContent).not.toMatch(/S\//);
    });

    it('asks the owner to open the category sheet', async () => {
      const { emitted } = mountStrip({ ceilingState: 'unlinked' });

      await userEvent.click(screen.getByRole('button', { name: 'Elegir categoría' }));

      expect(emitted().choose).toHaveLength(1);
    });
  });

  describe('unbudgeted', () => {
    it('explains the category has no budget, apart from the unlinked wording, with no S/ 0', () => {
      const { container } = mountStrip({ ceilingState: 'unbudgeted', categoryName: 'Mercado' });

      expect(screen.getByText('Mercado no tiene un presupuesto')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Elegir categoría' })).toBeNull();
      expect(container.textContent).not.toMatch(/S\//);
    });

    it('still reads well when the plan could not name the category', () => {
      mountStrip({ ceilingState: 'unbudgeted', categoryName: null });

      expect(screen.getByText('La categoría elegida no tiene un presupuesto')).toBeInTheDocument();
    });

    it('offers a way to change the category', async () => {
      const { emitted } = mountStrip({ ceilingState: 'unbudgeted', categoryName: 'Mercado' });

      await userEvent.click(screen.getByRole('button', { name: 'Cambiar categoría' }));

      expect(emitted().choose).toHaveLength(1);
    });
  });

  describe('set', () => {
    it('shows how much is spent and what remains, with a bar', () => {
      mountStrip({ ceilingState: 'set', ceiling: ceiling() });

      expect(screen.getByText('Mercado')).toBeInTheDocument();
      expect(screen.getByText('Gastado S/ 120.00 de S/ 500.00')).toBeInTheDocument();
      expect(screen.getByText('Te quedan S/ 380.00')).toBeInTheDocument();
      expect(screen.getByRole('progressbar', { name: 'Gastado del techo' })).toHaveAttribute('aria-valuenow', '24');
    });

    it('says what is left after the purchase when the estimate fits', () => {
      mountStrip({ ceilingState: 'set', ceiling: ceiling(), estimate: withComparison() });

      expect(screen.getByText('queda S/ 40.00 después de la compra')).toBeInTheDocument();
      expect(screen.queryByText(/parcial/)).toBeNull();
    });

    it('warns with the excess when the estimate would exceed the ceiling', () => {
      mountStrip({
        ceilingState: 'set',
        ceiling: ceiling(),
        estimate: withComparison({ after: -10, exceeds: true })
      });

      expect(screen.getByText('superaría el techo por S/ 10.00')).toBeInTheDocument();
    });

    it('labels the comparison a lower bound when the estimate is partial', () => {
      mountStrip({
        ceilingState: 'set',
        ceiling: ceiling(),
        estimate: withComparison({ is_partial: true, unpriced_lines: 2 })
      });

      expect(screen.getByText('queda S/ 40.00 después de la compra')).toBeInTheDocument();
      expect(screen.getByText('parcial: faltan 2 sin precio')).toBeInTheDocument();
    });

    it('shows the bar and no comparison line when there is no comparison', () => {
      mountStrip({ ceilingState: 'set', ceiling: ceiling(), estimate: estimate({ ceiling_comparison: null }) });

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
      expect(screen.queryByText(/después de la compra/)).toBeNull();
      expect(screen.queryByText(/superaría/)).toBeNull();
    });

    it('states the overspend when the ceiling is already blown, and fills the bar', () => {
      mountStrip({
        ceilingState: 'set',
        ceiling: ceiling({ spent: 560, remaining: -60, is_exceeded: true, overspend: 60 })
      });

      expect(screen.getByText('Superaste el techo por S/ 60.00')).toBeInTheDocument();
      expect(screen.queryByText(/Te quedan/)).toBeNull();
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    });

    it('lets the user change the category', async () => {
      const { emitted } = mountStrip({ ceilingState: 'set', ceiling: ceiling() });

      await userEvent.click(screen.getByRole('button', { name: 'Cambiar categoría' }));

      expect(emitted().choose).toHaveLength(1);
    });

    it('falls back to the plain strip when a set ceiling arrives without its reading', () => {
      const { container } = mountStrip({ ceilingState: 'set', ceiling: null });

      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(container.textContent).not.toMatch(/S\//);
    });
  });
});
