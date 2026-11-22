import { describe, expect, it } from 'vitest';
import { buildShoppingShareText } from '@/utils/shoppingShare';
import { planLine } from '../views/shopping/fixtures';

describe('buildShoppingShareText', () => {
  it('agrupa por pasillo en el mismo orden que la interfaz y conserva las marcas', () => {
    const text = buildShoppingShareText({
      lines: [
        planLine({ product_id: 1, product_name: 'Detergente', unit: 'unidad', to_buy_quantity: 1, price: null }),
        planLine({ product_id: 2, product_name: 'Plátano', unit: 'kg', to_buy_quantity: 2, price: null }),
        planLine({ product_id: 3, product_name: 'Pollo', unit: 'kg', to_buy_quantity: 1.5, price: null, checked: true })
      ],
      weekLabel: 'Semana del 5 oct al 11 oct',
      sourceLabel: 'Fuente: menú semanal de Wajaycha.',
      estimateTotal: 12.5
    });

    expect(text).toBe([
      'Compra · Semana del 5 oct al 11 oct',
      '',
      'Frutas y verduras',
      '[ ] Plátano: 2 kg',
      '',
      'Carnes y pescados',
      '[x] Pollo: 1.5 kg',
      '',
      'Limpieza',
      '[ ] Detergente: 1 unidad',
      '',
      'Total estimado: S/ 12.50',
      '',
      'Fuente: menú semanal de Wajaycha.'
    ].join('\n'));
  });

  it('incluye el costo estimado cuando la linea tiene precio', () => {
    const text = buildShoppingShareText({
      lines: [planLine({ product_id: 3, product_name: 'Pollo', unit: 'kg', to_buy_quantity: 1.5 })],
      weekLabel: 'Semana del 5 oct al 11 oct',
      sourceLabel: 'Fuente: menú semanal de Wajaycha.',
      estimateTotal: null
    });

    expect(text).toContain('[ ] Pollo: 1.5 kg · S/ 13.35');
  });

  it('avisa cuando no hay compras y omite el total ausente', () => {    const text = buildShoppingShareText({
      lines: [],
      weekLabel: 'Semana del 5 oct al 11 oct',
      sourceLabel: 'Fuente: hábitos de Wajaycha.',
      estimateTotal: null
    });

    expect(text).toBe([
      'Compra · Semana del 5 oct al 11 oct',
      'No hay compras pendientes.',
      '',
      'Fuente: hábitos de Wajaycha.'
    ].join('\n'));
  });
});
