import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import type { IMealPlanEntry } from '@/interfaces/IShopping';

const entry = (over: Partial<IMealPlanEntry> = {}): IMealPlanEntry => ({
  id: 10,
  plan_date: '2026-11-09',
  meal_type: 'lunch',
  meal_type_label: 'Almuerzo',
  kind: 'recipe',
  kind_label: 'Receta',
  status: 'planned',
  status_label: 'Planificada',
  recipe_id: 7,
  recipe: null,
  drink_recipe_id: null,
  drink_recipe: null,
  servings: 2,
  cook_servings: 2,
  leftover_of_entry_id: null,
  leftover_from: null,
  notes: null,
  ...over
});

beforeEach(() => {
  server.resetHandlers();
});

describe('MealPlanRepository', () => {
  it('pide otra opción para una comida con la propuesta actual', async () => {
    let sent: unknown;
    const replacement = entry({ recipe_id: 9 });
    server.use(
      http.post(`${API}/shopping/menu/suggest/alternative`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({ data: replacement });
      })
    );

    const { data } = await MealPlanRepository.suggestAlternative(
      '2026-11-09',
      '2026-11-09',
      'lunch',
      [entry()]
    );

    expect(sent).toEqual({
      week_start: '2026-11-09',
      date: '2026-11-09',
      meal: 'lunch',
      entries: [entry()]
    });
    expect(data.data).toEqual(replacement);
  });

  it('pide intercambiar dos días del menú guardado', async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/shopping/menu/swap-days`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({ status: 'swapped' });
      })
    );

    const { data } = await MealPlanRepository.swapDays('2026-11-09', '2026-11-09', '2026-11-10');

    expect(sent).toEqual({
      week_start: '2026-11-09',
      date_a: '2026-11-09',
      date_b: '2026-11-10'
    });
    expect(data.status).toBe('swapped');
  });

  it('pide mover una comida entre dos días', async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/shopping/menu/swap-entries`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({ status: 'swapped' });
      })
    );

    const { data } = await MealPlanRepository.swapEntries(
      '2026-11-09',
      '2026-11-09',
      '2026-11-10',
      'lunch'
    );

    expect(sent).toEqual({
      week_start: '2026-11-09',
      date_a: '2026-11-09',
      date_b: '2026-11-10',
      meal_type: 'lunch'
    });
    expect(data.status).toBe('swapped');
  });

  it('manda el chat del preview con la propuesta actual', async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/shopping/menu/suggest/chat`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({
          data: {
            reply: 'Listo.',
            operations: [],
            preview: [],
            entries: [entry({ recipe_id: 9 })],
            source: 'ai'
          }
        });
      })
    );

    const { data } = await MealPlanRepository.chatPreview('2026-11-09', 'cambia el almuerzo', [
      entry()
    ]);

    expect(sent).toEqual({
      week_start: '2026-11-09',
      message: 'cambia el almuerzo',
      entries: [entry()]
    });
    expect(data.data.entries[0].recipe_id).toBe(9);
  });
});
