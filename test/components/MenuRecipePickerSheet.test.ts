import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MenuRecipePickerSheet from '@/views/shopping/components/MenuRecipePickerSheet.vue';
import type { IRecipe } from '@/interfaces/IShopping';

const recipe = (over: Partial<IRecipe>): IRecipe => ({
  id: 1,
  name: 'Arroz con pollo',
  base_servings: 2,
  meal_types: ['lunch'],
  prep_minutes: 25,
  instructions: null,
  is_active: true,
  is_global: true,
  ingredients: [],
  ...over
});

const recipes = [
  recipe({ id: 1, name: 'Arroz con pollo', origin: 'ai', origin_label: 'Propuesta IA' }),
  recipe({ id: 2, name: 'Ensalada de atún', meal_types: ['lunch', 'dinner'], origin: 'catalog', origin_label: 'Catálogo' }),
  recipe({ id: 3, name: 'Avena con plátano', meal_types: ['breakfast'] }),
  recipe({ id: 4, name: 'Bebida de soya', course: 'drink' })
];

const renderSheet = () =>
  render(MenuRecipePickerSheet, {
    props: { recipes, meal: 'lunch', mealLabel: 'Almuerzo' },
    global: { stubs: { 'v-icon': true } }
  });

describe('MenuRecipePickerSheet', () => {
  it('muestra solo platos de la comida elegida y marca los de IA', async () => {
    renderSheet();

    expect(screen.getByText('Arroz con pollo')).toBeInTheDocument();
    expect(screen.getByText('Ensalada de atún')).toBeInTheDocument();
    expect(screen.queryByText('Avena con plátano')).toBeNull();
    expect(screen.queryByText('Bebida de soya')).toBeNull();
    expect(screen.getByText('IA')).toBeInTheDocument();
  });

  it('busca y emite el plato elegido', async () => {
    const { emitted } = renderSheet();

    await userEvent.type(screen.getByLabelText('Buscar plato'), 'atún');
    await userEvent.click(screen.getByRole('button', { name: /Ensalada de atún/ }));

    expect(emitted().select?.[0]?.[0]).toMatchObject({ id: 2 });
  });
});
