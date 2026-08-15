import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BaseDynamicFilter from '@/components/BaseDynamicFilter.vue';
import type { FilterItem } from '@/components/BaseDynamicFilter.vue';

// Third-party widgets are stubbed: this component's job is choosing WHICH
// control to render for each config entry, not how those widgets behave.
const stubs = {
  VueDatePicker: true,
  'v-select': true,
  money3: true
};

const renderFilter = (config: FilterItem[], model: Record<string, unknown>, props = {}) =>
  render(BaseDynamicFilter, {
    props: { config, modelValue: model, ...props },
    global: { stubs }
  });

describe('BaseDynamicFilter', () => {
  it('labels each configured field', () => {
    renderFilter(
      [
        { key: 'search', label: 'Buscar', type: 'text' },
        { key: 'type', label: 'Tipo', type: 'select', options: [] }
      ],
      {}
    );

    expect(screen.getByText('Buscar')).toBeInTheDocument();
    expect(screen.getByText('Tipo')).toBeInTheDocument();
  });

  it('renders no label for a field configured without one', () => {
    const { container } = renderFilter([{ key: 'search', type: 'text' }], {});

    expect(container.querySelector('label')).toBeNull();
  });

  it('offers every option of a select field', () => {
    renderFilter(
      [
        {
          key: 'type',
          label: 'Tipo',
          type: 'select',
          options: [
            { id: 'expense', name: 'Gasto' },
            { id: 'income', name: 'Ingreso' }
          ]
        }
      ],
      { type: null }
    );

    expect(screen.getByRole('option', { name: 'Gasto' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Ingreso' })).toBeInTheDocument();
  });

  it('writes the chosen option into the model under its key', async () => {
    const model: Record<string, unknown> = { type: 'expense' };
    renderFilter(
      [
        {
          key: 'type',
          label: 'Tipo',
          type: 'select',
          options: [
            { id: 'expense', name: 'Gasto' },
            { id: 'income', name: 'Ingreso' }
          ]
        }
      ],
      model
    );

    await userEvent.selectOptions(screen.getByRole('combobox'), 'income');

    expect(model.type).toBe('income');
  });

  it('writes typed text into the model under its key', async () => {
    const model: Record<string, unknown> = { search: '' };
    renderFilter([{ key: 'search', label: 'Buscar', type: 'text' }], model);

    await userEvent.type(screen.getByRole('textbox'), 'plaza');

    expect(model.search).toBe('plaza');
  });

  it('writes a switch toggle into the model under its key', async () => {
    const model: Record<string, unknown> = { recurring: false };
    renderFilter([{ key: 'recurring', label: 'Recurrentes', type: 'switch' }], model);

    await userEvent.click(screen.getByRole('checkbox'));

    expect(model.recurring).toBe(true);
  });

  it('keys every field independently', async () => {
    const model: Record<string, unknown> = { search: '', recurring: false };
    renderFilter(
      [
        { key: 'search', label: 'Buscar', type: 'text' },
        { key: 'recurring', label: 'Recurrentes', type: 'switch' }
      ],
      model
    );

    await userEvent.type(screen.getByRole('textbox'), 'uber');

    expect(model).toEqual({ search: 'uber', recurring: false });
  });

  it('renders a responsive four-column grid by default', () => {
    const { container } = renderFilter([{ key: 'search', type: 'text' }], {});

    expect(container.firstElementChild?.firstElementChild).toHaveClass('lg:grid-cols-4');
  });

  it('honours a grid layout the parent imposes', () => {
    const { container } = renderFilter([{ key: 'search', type: 'text' }], {}, {
      gridClass: 'grid grid-cols-2'
    });

    expect(container.firstElementChild?.firstElementChild).toHaveClass('grid-cols-2');
  });

  it('spans a field across the columns it asks for', () => {
    const { container } = renderFilter(
      [{ key: 'search', type: 'text', colSpan: 'col-span-12' }],
      {}
    );

    expect(container.querySelector('.col-span-12')).not.toBeNull();
  });

  it('renders the footer slot the parent supplies', () => {
    render(BaseDynamicFilter, {
      props: { config: [{ key: 'search', type: 'text' }] as FilterItem[], modelValue: {} },
      slots: { footer: '<button>Buscar</button>' },
      global: { stubs }
    });

    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument();
  });

  it('renders nothing for an empty configuration', () => {
    renderFilter([], {});

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});
