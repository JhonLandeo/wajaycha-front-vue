import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { usePreviewChat } from '@/composables/usePreviewChat';
import type { IMealPlanEntry } from '@/interfaces/IShopping';

const entry = (over: Partial<IMealPlanEntry> = {}): IMealPlanEntry => ({
  id: 1,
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

const serveChat = (body: {
  reply: string;
  operations: unknown[];
  preview: string[];
  entries: IMealPlanEntry[];
  source: 'ai' | 'fallback';
}) =>
  server.use(
    http.post(`${API}/shopping/menu/suggest/chat`, () => HttpResponse.json({ data: body }))
  );

beforeEach(() => {
  server.resetHandlers();
});

describe('usePreviewChat', () => {
  it('sends the current proposal and returns the updated entries', async () => {
    let sent: unknown;
    const updated = entry({ recipe_id: 9 });
    server.use(
      http.post(`${API}/shopping/menu/suggest/chat`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({
          data: {
            reply: 'Cambié el almuerzo.',
            operations: [],
            preview: [],
            entries: [updated],
            source: 'ai'
          }
        });
      })
    );

    const [state] = withSetup(() => usePreviewChat());
    const result = await state.send('2026-11-09', 'cambia el almuerzo', [entry()]);

    expect(sent).toEqual({
      week_start: '2026-11-09',
      message: 'cambia el almuerzo',
      entries: [entry()]
    });
    expect(result).toEqual([updated]);
    expect(state.messages.value.map((row) => row.role)).toEqual(['user', 'assistant']);
    expect(state.error.value).toBeNull();
  });

  it('ignores an empty message without calling the API', async () => {
    const [state] = withSetup(() => usePreviewChat());
    const result = await state.send('2026-11-09', '   ', []);

    expect(result).toBeNull();
    expect(state.messages.value).toEqual([]);
  });

  it('keeps the proposal untouched and reports a failure', async () => {
    server.use(
      http.post(`${API}/shopping/menu/suggest/chat`, () => HttpResponse.json({}, { status: 500 }))
    );

    const [state] = withSetup(() => usePreviewChat());
    const result = await state.send('2026-11-09', 'cambia el almuerzo', [entry()]);

    expect(result).toBeNull();
    expect(state.messages.value).toEqual([]);
    expect(state.error.value).toBe(
      'No pudimos ajustar la propuesta. Intenta decirlo de otra forma.'
    );
  });

  it('resets the conversation without touching the template', async () => {
    serveChat({ reply: 'Listo.', operations: [], preview: [], entries: [], source: 'ai' });

    const [state] = withSetup(() => usePreviewChat());
    await state.send('2026-11-09', 'hola', [entry()]);
    state.reset();

    expect(state.messages.value).toEqual([]);
    expect(state.error.value).toBeNull();
    expect(state.sending.value).toBe(false);
  });
});
