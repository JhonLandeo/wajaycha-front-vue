import { describe, it, expect } from 'vitest';
import { groupPantryItems, shelfFor } from '@/utils/pantryShelves';

describe('shelfFor', () => {
  it.each([
    ['Manzana', 'Frutas'],
    ['Palta', 'Frutas'],
    ['Papaya', 'Frutas'],
    ['Fresa', 'Frutas'],
    ['Tomate', 'Verduras'],
    ['Brócoli', 'Verduras'],
    ['Pechuga de pollo', 'Carnes y pescados'],
    ['Pescado fresco', 'Carnes y pescados'],
    ['Leche evaporada', 'Lácteos y huevos'],
    ['Huevos', 'Lácteos y huevos'],
    ['Arveja partida', 'Granos y menestras'],
    ['Arroz extra', 'Granos y menestras'],
    ['Pan francés', 'Panadería'],
    ['Aceite vegetal', 'Despensa'],
    ['Sal', 'Despensa'],
    ['Café molido', 'Bebidas'],
    ['Detergente líquido', 'Limpieza'],
    ['Producto raro', 'Otros']
  ])('clasifica %s en %s', (name, shelf) => {
    expect(shelfFor(name)).toBe(shelf);
  });
});

describe('groupPantryItems', () => {
  it('agrupa en el orden de la estantería y descarta los estantes vacíos', () => {
    const groups = groupPantryItems(
      [
        { name: 'Detergente' },
        { name: 'Plátano' },
        { name: 'Pollo' },
        { name: 'Manzana' },
        { name: 'Tomate' }
      ],
      (item) => item.name
    );

    expect(groups.map((group) => group.shelf)).toEqual([
      'Frutas',
      'Verduras',
      'Carnes y pescados',
      'Limpieza'
    ]);
    expect(groups[0]?.items).toEqual([{ name: 'Plátano' }, { name: 'Manzana' }]);
  });
});
