import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import RecipeRepository from '@/repositories/RecipeRepository';

beforeEach(() => {
  server.resetHandlers();
});

describe('RecipeRepository', () => {
  it('activa o desactiva una receta y manda el estado al backend', async () => {
    let sent: unknown;
    server.use(
      http.patch(`${API}/shopping/recipes/5/enabled`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({ data: { id: 5 } });
      })
    );

    await RecipeRepository.setEnabled(5, false);

    expect(sent).toEqual({ enabled: false });
  });

  it('manda use_pantry al borrador de receta', async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/shopping/recipes/draft`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({ data: { name: 'Seco de pollo' } });
      })
    );

    await RecipeRepository.draft('seco de pollo', true);

    expect(sent).toEqual({ idea: 'seco de pollo', use_pantry: true });
  });

});
