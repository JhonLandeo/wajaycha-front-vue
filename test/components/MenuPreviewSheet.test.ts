import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MenuPreviewSheet from '@/views/shopping/components/MenuPreviewSheet.vue';
import type { IMealPlan, IMealPlanEntry } from '@/interfaces/IShopping';

const tooltipStub = {
  beforeMount: () => undefined,
  updated: () => undefined,
  unmounted: () => undefined
};

const entry = (over: Partial<IMealPlanEntry>): IMealPlanEntry => ({
  id: 1,
  plan_date: '2027-01-04',
  meal_type: 'lunch',
  meal_type_label: 'Almuerzo',
  kind: 'recipe',
  kind_label: 'Receta',
  status: 'planned',
  status_label: 'Planificada',
  recipe_id: 7,
  recipe: {
    id: 7,
    name: 'Arroz con pollo',
    origin: 'ai',
    origin_label: 'Propuesta IA',
    base_servings: 2,
    prep_minutes: 30,
    meal_types: ['lunch'],
    nutrition: {
      calories_kcal: 1200,
      protein_g: 40,
      carbs_g: 200,
      fat_g: 20,
      is_complete: true,
      missing: []
    }
  },
  drink_recipe_id: null,
  drink_recipe: null,
  servings: 2,
  cook_servings: 2,
  leftover_of_entry_id: null,
  leftover_from: null,
  nutrition: {
    calories_kcal: 1200,
    protein_g: 40,
    carbs_g: 200,
    fat_g: 20,
    is_complete: true,
    missing: []
  },
  notes: null,
  ...over
});

const preview = (): IMealPlan => ({
  week: { starts_on: '2027-01-04', ends_on: '2027-01-10' },
  settings: {
    household_size: 2,
    meal_types: ['breakfast', 'lunch', 'dinner'],
    plan_weekdays: [1, 2],
    excluded_terms: [],
    max_prep_minutes: null,
    menu_strategy: 'balanced',
    available_equipment: null,
    diet_profile: 'balanced',
    new_recipes_per_week: 0,
    daily_calorie_target: 800,
    dinner_carb_limit_g: 5
  },
  entries: [
    entry({ id: 1, plan_date: '2027-01-04', meal_type: 'lunch' }),
    entry({
      id: 2,
      plan_date: '2027-01-04',
      meal_type: 'dinner',
      meal_type_label: 'Cena',
      kind: 'leftover',
      kind_label: 'Sobras',
      leftover_of_entry_id: 1,
      leftover_from: {
        id: 1,
        plan_date: '2027-01-04',
        meal_type: 'lunch',
        recipe_name: 'Arroz con pollo'
      },
      recipe: {
        id: 8,
        name: 'Sopa ligera',
        base_servings: 2,
        prep_minutes: 15,
        meal_types: ['dinner'],
        nutrition: {
          calories_kcal: 500,
          protein_g: 30,
          carbs_g: 20,
          fat_g: 10,
          is_complete: true,
          missing: []
        }
      },
      nutrition: {
        calories_kcal: 500,
        protein_g: 30,
        carbs_g: 20,
        fat_g: 10,
        is_complete: true,
        missing: []
      }
    })
  ]
});

const renderSheet = () =>
  render(MenuPreviewSheet, {
    props: {
      preview: preview(),
      source: 'ai',
      applying: false,
      error: null,
      alternativeLoading: null,
      chatMessages: [{ role: 'assistant', content: 'Puedo cambiar la cena.' }],
      chatSending: false,
      chatError: null
    },
    global: { stubs: { 'v-icon': true }, directives: { tooltip: tooltipStub } }
  });

describe('MenuPreviewSheet', () => {
  it('muestra los días, las comidas y el resumen nutricional', () => {
    renderSheet();

    expect(screen.getByText('Arroz con pollo')).toBeInTheDocument();
    expect(screen.getByText('Sopa ligera')).toBeInTheDocument();
    expect(screen.getByText('Sobre el objetivo')).toBeInTheDocument();
    expect(screen.getByText('Cena con carbohidratos')).toBeInTheDocument();
    expect(screen.getByText('Sobras')).toBeInTheDocument();
    expect(screen.getByText('IA')).toBeInTheDocument();
  });

  it('resume cuántas comidas cambian, se mantienen o se quitan', () => {
    render(MenuPreviewSheet, {
      props: {
        preview: preview(),
        current: {
          ...preview(),
          entries: [
            entry({ id: 1, plan_date: '2027-01-04', meal_type: 'lunch', recipe_id: 7 }),
            entry({ id: 9, plan_date: '2027-01-04', meal_type: 'breakfast' })
          ]
        },
        source: 'ai',
        applying: false,
        error: null,
        alternativeLoading: null,
        chatMessages: [],
        chatSending: false,
        chatError: null
      },
      global: { stubs: { 'v-icon': true }, directives: { tooltip: tooltipStub } }
    });

    expect(screen.getByText(/comida cambia/)).toBeInTheDocument();
    expect(screen.getByText(/se mantiene/)).toBeInTheDocument();
    expect(screen.getByText(/se quita/)).toBeInTheDocument();
  });

  it('emite la comida para la que se pide otra opción', async () => {
    const { emitted } = renderSheet();

    await userEvent.click(screen.getAllByRole('button', { name: 'Otra opción' })[1]);

    expect(emitted().alternative?.[0]).toEqual(['2027-01-04', 'lunch']);
  });

  it('emite la comida para elegir un plato directamente', async () => {
    const { emitted } = renderSheet();

    await userEvent.click(screen.getAllByRole('button', { name: 'Cambiar' })[0]);

    expect(emitted().choose?.[0]).toEqual(['2027-01-04', 'lunch']);
  });

  it('emite la comida para abrir el movimiento', async () => {
    const { emitted } = renderSheet();

    await userEvent.click(screen.getAllByRole('button', { name: 'Mover' })[1]);

    expect(emitted()['move-request']?.[0]).toEqual(['2027-01-04', 'lunch']);
  });

  it('envía el chat desde la propuesta, no desde el menú guardado', async () => {
    const { emitted } = renderSheet();

    await userEvent.click(screen.getByRole('button', { name: /Ajustar esta propuesta por chat/ }));
    await userEvent.type(
      screen.getByLabelText('Mensaje para ajustar la propuesta'),
      'cambia la cena del martes'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(emitted()['send-chat']?.[0]).toEqual(['cambia la cena del martes']);
  });

  it('bloquea las acciones mientras se aplica', () => {
    render(MenuPreviewSheet, {
      props: {
        preview: preview(),
        source: 'ai',
        applying: true,
        error: null,
        alternativeLoading: null,
        chatMessages: [],
        chatSending: false,
        chatError: null
      },
      global: { stubs: { 'v-icon': true }, directives: { tooltip: tooltipStub } }
    });

    expect(screen.getByRole('button', { name: /Aplicando/ })).toBeDisabled();
  });
});
