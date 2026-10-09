import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import TrendChip from '@/views/shopping/components/TrendChip.vue';
import type { IWholesaleTrend } from '@/interfaces/IShopping';

const trend = (over: Partial<IWholesaleTrend> = {}): IWholesaleTrend => ({
  direction: 'up',
  change_pct: 10,
  source: 'emmsa',
  as_of: '2026-10-07',
  ...over
});

describe('TrendChip', () => {
  it('labels a rise as mayorista with the percentage', () => {
    render(TrendChip, { props: { trend: trend() } });

    expect(screen.getByText('mayorista ▲ 10%')).toBeInTheDocument();
    expect(screen.getByLabelText('Precio mayorista: subió 10%')).toBeInTheDocument();
  });

  it('labels a fall and a flat week differently', async () => {
    const { rerender } = render(TrendChip, { props: { trend: trend({ direction: 'down', change_pct: -4.5 }) } });
    expect(screen.getByText('mayorista ▼ 4.5%')).toBeInTheDocument();

    await rerender({ trend: trend({ direction: 'flat', change_pct: 0.5 }) });

    expect(screen.getByText('mayorista ▬ estable')).toBeInTheDocument();
    expect(screen.queryByText(/▼/)).toBeNull();
  });

  it('draws nothing without a trend', () => {
    const { container } = render(TrendChip, { props: { trend: null } });

    expect(container.textContent?.trim()).toBe('');
  });
});
