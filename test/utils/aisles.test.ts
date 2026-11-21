import { describe, it, expect } from 'vitest';
import { aisleFor } from '@/utils/aisles';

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
