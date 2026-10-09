import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import CoveredSection from '@/views/shopping/components/CoveredSection.vue';
import { coveredLine } from './fixtures';

const two = [
  coveredLine(),
  coveredLine({ product_id: 10, product_name: 'Lentejas', unit: 'kg', needed_quantity: 0.5, available_quantity: 0.5 })
];

describe('CoveredSection', () => {
  it('starts collapsed and says how many products are covered', () => {
    render(CoveredSection, { props: { items: two } });

    const toggle = screen.getByRole('button', { name: /Cubierto \(2\)/ });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Arroz')).toBeNull();
    expect(screen.queryByText('Lentejas')).toBeNull();
  });

  it('expands on tap to list what the pantry already covers, with no prices', async () => {
    const { container } = render(CoveredSection, { props: { items: two } });

    await userEvent.click(screen.getByRole('button', { name: /Cubierto/ }));

    expect(screen.getByRole('button', { name: /Cubierto/ })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Arroz')).toBeInTheDocument();
    expect(screen.getByText('Tienes 2.5 kg de 1 kg')).toBeInTheDocument();
    expect(screen.getByText('Lentejas')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/S\//);
  });

  it('collapses again on a second tap', async () => {
    render(CoveredSection, { props: { items: two } });
    const toggle = screen.getByRole('button', { name: /Cubierto/ });

    await userEvent.click(toggle);
    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Arroz')).toBeNull();
  });

  it('draws nothing when nothing is covered', () => {
    const { container } = render(CoveredSection, { props: { items: [] } });

    expect(container.textContent?.trim()).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
