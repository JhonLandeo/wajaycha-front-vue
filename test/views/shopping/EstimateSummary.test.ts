import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import EstimateSummary from '@/views/shopping/components/EstimateSummary.vue';
import { estimate } from './fixtures';

describe('EstimateSummary', () => {
  it('shows a complete total with no partial label', () => {
    render(EstimateSummary, { props: { estimate: estimate() } });

    expect(screen.getByText('Total estimado')).toBeInTheDocument();
    expect(screen.getByText('S/ 20.00')).toBeInTheDocument();
    expect(screen.queryByText(/parcial/)).toBeNull();
  });

  it('labels a partial total and says how many lines have no price', () => {
    render(EstimateSummary, {
      props: { estimate: estimate({ total: 15, priced_lines: 1, unpriced_lines: 2, is_partial: true }) }
    });

    expect(screen.getByText('S/ 15.00')).toBeInTheDocument();
    expect(screen.getByText('parcial: faltan 2 sin precio')).toBeInTheDocument();
  });

  it('says "sin estimado" instead of S/ 0.00 when no line is priced', () => {
    const { container } = render(EstimateSummary, {
      props: { estimate: estimate({ total: null, priced_lines: 0, unpriced_lines: 2, is_partial: true }) }
    });

    expect(screen.getByText('sin estimado')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/S\//);
  });

  it('shows no total block for an empty list, even though its total is 0', () => {
    const { container } = render(EstimateSummary, {
      props: { estimate: estimate({ total: 0, priced_lines: 0, unpriced_lines: 0 }) }
    });

    expect(container.textContent?.trim()).toBe('');
  });

  it('shows no total block when the backend sent no estimate', () => {
    const { container } = render(EstimateSummary, { props: { estimate: null } });

    expect(container.textContent?.trim()).toBe('');
  });
});
