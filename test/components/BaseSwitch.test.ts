import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BaseSwitch from '@/components/BaseSwitch.vue';

describe('BaseSwitch', () => {
  it('reflects the off state it was given', () => {
    render(BaseSwitch, { props: { modelValue: false } });

    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('reflects the on state it was given', () => {
    render(BaseSwitch, { props: { modelValue: true } });

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('asks the parent to turn on when toggled from off', async () => {
    const { emitted } = render(BaseSwitch, { props: { modelValue: false } });

    await userEvent.click(screen.getByRole('checkbox'));

    expect(emitted()['update:modelValue']).toEqual([[true]]);
  });

  it('asks the parent to turn off when toggled from on', async () => {
    const { emitted } = render(BaseSwitch, { props: { modelValue: true } });

    await userEvent.click(screen.getByRole('checkbox'));

    expect(emitted()['update:modelValue']).toEqual([[false]]);
  });

  it('follows the parent when the parent accepts the change', async () => {
    const { rerender } = render(BaseSwitch, { props: { modelValue: false } });

    await userEvent.click(screen.getByRole('checkbox'));
    await rerender({ modelValue: true });

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  // CHARACTERISATION — `:checked` is a one-way binding, so the browser flips the
  // box on click and Vue has nothing to re-render while the prop stays the same.
  // A parent that ignores `update:modelValue` therefore ends up with a switch
  // that shows the opposite of the data behind it.
  it('drifts from its prop when the parent ignores the event', async () => {
    render(BaseSwitch, { props: { modelValue: false } });

    await userEvent.click(screen.getByRole('checkbox'));

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('shows the label it was given', () => {
    render(BaseSwitch, { props: { modelValue: false, label: 'Incluir recurrentes' } });

    expect(screen.getByText('Incluir recurrentes')).toBeInTheDocument();
  });

  it('is reachable by its label', async () => {
    render(BaseSwitch, { props: { modelValue: false, label: 'Incluir recurrentes' } });

    expect(screen.getByLabelText('Incluir recurrentes')).toBe(screen.getByRole('checkbox'));
  });

  it('renders no label element when none was given', () => {
    const { container } = render(BaseSwitch, { props: { modelValue: false } });

    expect(container.querySelector('span')).toBeNull();
  });
});
