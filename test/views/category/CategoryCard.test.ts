import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import CategoryCard from '@/views/category/components/CategoryCard.vue';

/**
 * La tarjeta con un presupuesto anual.
 *
 * El reporte que la alimenta es mensual: `spent` y `percentage_spent` son de
 * este mes, mientras que `monthly_budget` pasa a ser del año cuando
 * `budget_period` es 'yearly'. Mostrar la barra de consumo con esos dos numeros
 * produce una barra casi vacia todo el año — tranquilizadora y falsa. Estos
 * tests fijan que no se dibuje.
 */
const monthlyCategory = {
  id: 1,
  name: 'Comida',
  type: 'expense',
  budget_period: 'monthly',
  monthly_budget: 400,
  spent: 150,
  available_budget: 250,
  percentage_spent: 38,
  rule_quantity: 0
};

const yearlyCategory = {
  ...monthlyCategory,
  id: 2,
  name: 'Salud',
  budget_period: 'yearly',
  monthly_budget: 1200,
  spent: 350,
  available_budget: 850,
  percentage_spent: 29
};

const renderCard = (category: object) =>
  render(CategoryCard, {
    props: { category },
    global: {
      stubs: { 'v-icon': true },
      directives: { tooltip: () => {} }
    }
  });

describe('CategoryCard', () => {
  it('marca como anual una categoria con presupuesto de sobre', () => {
    renderCard(yearlyCategory);

    expect(screen.getByText('Anual')).toBeTruthy();
    expect(screen.getByText('Presupuesto anual')).toBeTruthy();
  });

  it('no marca nada en una categoria mensual', () => {
    renderCard(monthlyCategory);

    expect(screen.queryByText('Anual')).toBeNull();
    expect(screen.getByText('Presupuesto')).toBeTruthy();
  });

  it('oculta la barra de consumo en un presupuesto anual', () => {
    renderCard(yearlyCategory);

    // 29% seria el gasto de un mes sobre el presupuesto de un año: cierto como
    // division y desinformante como barra.
    expect(screen.queryByText('29%')).toBeNull();
    expect(screen.queryByText('Consumo')).toBeNull();
    expect(screen.getByText('Se mide contra el año, no contra el mes.')).toBeTruthy();
  });

  it('sigue mostrando la barra en un presupuesto mensual', () => {
    renderCard(monthlyCategory);

    expect(screen.getByText('38%')).toBeTruthy();
    expect(screen.getByText('Consumo')).toBeTruthy();
  });

  it('cambia disponible por el gasto del mes cuando el presupuesto es anual', () => {
    renderCard(yearlyCategory);

    // "Disponible" restaria el gasto de un mes al presupuesto de un año, que no
    // es lo disponible de ningun periodo.
    expect(screen.queryByText('Disponible')).toBeNull();
    expect(screen.getByText('Gasto del mes')).toBeTruthy();
  });

  it('trata como mensual una fila que no trae el periodo', () => {
    const withoutPeriod: Record<string, unknown> = { ...yearlyCategory };
    delete withoutPeriod.budget_period;

    renderCard(withoutPeriod);

    expect(screen.queryByText('Anual')).toBeNull();
    expect(screen.getByText('Presupuesto')).toBeTruthy();
  });
});
