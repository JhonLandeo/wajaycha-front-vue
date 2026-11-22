import { describe, it, expect } from 'vitest';
import { aisleFor, groupByAisle } from '@/utils/aisles';

describe('aisleFor', () => {
  it.each([
    ['Plátano', 'Frutas y verduras'],
    ['Pechuga de pollo', 'Carnes y pescados'],
    ['Leche evaporada', 'Lácteos y huevos'],
    ['Pan francés', 'Panadería'],
    ['Arroz extra', 'Despensa'],
    ['Agua mineral', 'Bebidas'],
    ['Té', 'Bebidas'],
    ['Sal', 'Despensa'],
    ['Detergente líquido', 'Limpieza'],
    ['Papel higiénico', 'Limpieza'],
    ['Producto raro', 'Otros'],
  ])('clasifica %s en %s', (name, aisle) => {
    expect(aisleFor(name)).toBe(aisle);
  });
});

describe('groupByAisle', () => {
  it('agrupa en el orden de pasillos y descarta los vacíos', () => {
    const groups = groupByAisle([
      { product_name: 'Detergente' },
      { product_name: 'Plátano' },
      { product_name: 'Pollo' },
      { product_name: 'Manzana' }
    ]);

    expect(groups.map((group) => group.aisle)).toEqual([
      'Frutas y verduras',
      'Carnes y pescados',
      'Limpieza'
    ]);
    expect(groups[0]?.lines).toEqual([{ product_name: 'Plátano' }, { product_name: 'Manzana' }]);
  });
});
