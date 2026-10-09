import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BudgetCategorySheet from '@/views/shopping/components/BudgetCategorySheet.vue';
import type { ICategory } from '@/interfaces/ICategory';

const category = (id: number, name: string): ICategory => ({
  id,
  name,
  monthly_budget: 100,
  budget_period: 'monthly',
  pareto_classification_id: null,
  type: 'expense'
});

const CATEGORIES = [category(5, 'Mercado'), category(7, 'Transporte')];

const mountSheet = (over: Record<string, unknown> = {}) =>
  render(BudgetCategorySheet, {
    props: { categories: CATEGORIES, loading: false, error: null, saving: false, currentId: null, ...over }
  });

describe('BudgetCategorySheet', () => {
  it('lists the categories the user can pick as a labelled sheet', () => {
    mountSheet();

    expect(screen.getByRole('dialog', { name: 'Elegir categoría' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Mercado' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Transporte' })).toBeInTheDocument();
  });

  it('cannot confirm until a category is picked', () => {
    mountSheet();

    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
  });

  it('emits the picked category on confirm', async () => {
    const { emitted } = mountSheet();

    await userEvent.click(screen.getByRole('radio', { name: 'Transporte' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(screen.getByRole('radio', { name: 'Transporte' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Mercado' })).not.toBeChecked();
    expect(emitted().save).toEqual([[7]]);
  });

  it('starts on the category that is already linked', () => {
    mountSheet({ currentId: 5 });

    expect(screen.getByRole('radio', { name: 'Mercado' })).toBeChecked();
  });

  it('blocks a second confirm while saving and says so', () => {
    mountSheet({ currentId: 5, saving: true });

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
  });

  it('shows a loading note instead of the list', () => {
    mountSheet({ categories: [], loading: true });

    expect(screen.getByText('Cargando categorías…')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('shows the error with a retry that asks for the list again', async () => {
    const { emitted } = mountSheet({ categories: [], error: 'No pudimos cargar tus categorías.' });

    expect(screen.getByText('No pudimos cargar tus categorías.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(emitted().retry).toHaveLength(1);
  });

  it('explains when there is no expense category to pick', () => {
    mountSheet({ categories: [] });

    expect(screen.getByText('No tienes categorías de gasto todavía.')).toBeInTheDocument();
  });

  it('asks the owner to close when the user dismisses it', async () => {
    const { emitted } = mountSheet();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(emitted().close).toHaveLength(1);
  });
});
