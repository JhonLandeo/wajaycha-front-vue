import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MenuEntrySheet from '@/views/shopping/components/MenuEntrySheet.vue';
import type {
  IMealPlanEntry,
  IMealPlanLeftoverSource,
  IMealPlanRecipeSummary,
  IRecipe
} from '@/interfaces/IShopping';

const mainSummary: IMealPlanRecipeSummary = {
  id: 1,
  name: 'Pan con palta',
  base_servings: 2,
  prep_minutes: 10,
  meal_types: ['breakfast'],
  course: 'main',
  ingredients: [
    { product_id: 1, product_name: 'Pan', quantity: 2, unit: 'unidad', is_optional: false }
  ]
};

const drinkSummary: IMealPlanRecipeSummary = {
  id: 2,
  name: 'Quinua con leche',
  base_servings: 2,
  prep_minutes: 10,
  meal_types: ['breakfast'],
  course: 'drink',
  ingredients: [
    { product_id: 2, product_name: 'Quinua', quantity: 0.05, unit: 'kg', is_optional: false },
    { product_id: 3, product_name: 'Leche evaporada', quantity: 1, unit: 'unidad', is_optional: false }
  ]
};

const mainRecipe: IRecipe = {
  ...mainSummary,
  ingredients: mainSummary.ingredients ?? [],
  instructions: null,
  is_active: true,
  is_global: true
};

const otherRecipe: IRecipe = {
  ...mainRecipe,
  id: 3,
  name: 'Tostadas con queso',
  origin: 'ai',
  origin_label: 'Propuesta IA'
};

const drinkRecipe: IRecipe = {
  ...drinkSummary,
  ingredients: drinkSummary.ingredients ?? [],
  instructions: null,
  is_active: true,
  is_global: true
};

const entry: IMealPlanEntry = {
  id: 10,
  plan_date: '2026-11-16',
  meal_type: 'breakfast',
  meal_type_label: 'Desayuno',
  kind: 'recipe',
  kind_label: 'Receta',
  status: 'planned',
  status_label: 'Pendiente',
  recipe_id: mainSummary.id,
  recipe: mainSummary,
  drink_recipe_id: drinkSummary.id,
  drink_recipe: drinkSummary,
  servings: 2,
  cook_servings: 2,
  leftover_of_entry_id: null,
  leftover_from: null,
  notes: null
};

const leftoverSource: IMealPlanLeftoverSource = {
  id: 9,
  plan_date: '2026-11-15',
  meal_type: 'lunch',
  meal_type_label: 'Almuerzo',
  recipe_name: 'Arroz con pollo',
  available_servings: 2
};

const mountSheet = (sources: IMealPlanLeftoverSource[] = []) =>
  render(MenuEntrySheet, {
    props: {
      entry,
      planDate: entry.plan_date,
      mealType: 'breakfast',
      householdSize: 2,
      recipes: [mainRecipe, drinkRecipe],
      leftoverSources: sources,
      leftoverSourcesLoading: false,
      leftoverSourcesError: null,
      saving: false,
      serverErrors: {}
    },
    global: { stubs: { 'v-icon': true } }
  });

describe('MenuEntrySheet', () => {
  it('breaks down the main recipe and the drink with their ingredients', () => {
    mountSheet();

    expect(screen.getByText(/Ingredientes · Pan con palta/)).toBeInTheDocument();
    expect(screen.getByText(/Pan · 2 unidad/)).toBeInTheDocument();
    expect(screen.getByText(/Ingredientes · Quinua con leche/)).toBeInTheDocument();
    expect(screen.getByText(/Quinua · 0\.05 kg/)).toBeInTheDocument();
    expect(screen.getByText(/Leche evaporada · 1 unidad/)).toBeInTheDocument();
  });

  it('lets the user choose an accompaniment', () => {
    mountSheet();

    const drinkSelect = screen.getByLabelText(/Bebida/);

    expect(drinkSelect).toBeInTheDocument();
    expect(within(drinkSelect).getByRole('option', { name: 'Quinua con leche' })).toBeInTheDocument();
  });

  it('cambia el plato desde el selector y guarda la receta elegida', async () => {
    const { emitted } = render(MenuEntrySheet, {
      props: {
        entry,
        planDate: entry.plan_date,
        mealType: 'breakfast',
        householdSize: 2,
        recipes: [mainRecipe, otherRecipe, drinkRecipe],
        leftoverSources: [],
        leftoverSourcesLoading: false,
        leftoverSourcesError: null,
        saving: false,
        serverErrors: {}
      },
      global: { stubs: { 'v-icon': true } }
    });

    await userEvent.click(screen.getByRole('button', { name: /Pan con palta/ }));

    expect(screen.getByText('Elegir plato')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Tostadas con queso/ }));
    expect(screen.getByRole('button', { name: /Tostadas con queso/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar comida' }));

    expect(emitted().save?.[0]?.[0]).toMatchObject({ recipe_id: 3 });
  });

  it('guarda una comida de sobras con la comida de origen elegida', async () => {
    const { emitted } = mountSheet([leftoverSource]);

    await userEvent.click(screen.getByRole('button', { name: 'Sobras' }));
    await userEvent.selectOptions(screen.getByLabelText(/Comida de origen/), String(leftoverSource.id));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar comida' }));

    expect(emitted().save?.[0]?.[0]).toMatchObject({
      kind: 'leftover',
      leftover_of_entry_id: leftoverSource.id,
      servings: 2
    });
  });

  it('deshabilita Guardar cuando no hay sobras disponibles', async () => {
    mountSheet();

    await userEvent.click(screen.getByRole('button', { name: 'Sobras' }));

    expect(screen.getByText('No hay comidas anteriores con sobras disponibles.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar comida' })).toBeDisabled();
  });

  it('marca con IA el plato elegido', () => {
    render(MenuEntrySheet, {
      props: {
        entry: { ...entry, recipe_id: otherRecipe.id, recipe: otherRecipe },
        planDate: entry.plan_date,
        mealType: 'breakfast',
        householdSize: 2,
        recipes: [mainRecipe, otherRecipe, drinkRecipe],
        leftoverSources: [],
        leftoverSourcesLoading: false,
        leftoverSourcesError: null,
        saving: false,
        serverErrors: {}
      },
      global: { stubs: { 'v-icon': true } }
    });

    expect(screen.getByText('✦ IA')).toBeInTheDocument();
  });
});
