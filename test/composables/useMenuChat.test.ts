import { describe, it, expect, vi, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { withSetup } from '../helpers/withSetup';
import { useMenuChat } from '@/composables/useMenuChat';
import type { IMenuChatMessage, IMenuChatOperation } from '@/interfaces/IShopping';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
}));
vi.mock('vue-toastification', () => ({ useToast: () => toast }));

const swap: IMenuChatOperation = {
  op: 'swap_recipe',
  date: '2026-11-09',
  meal: 'lunch',
  recipe_id: 7
};

const message = (over: Partial<IMenuChatMessage> = {}): IMenuChatMessage => ({
  id: 1,
  role: 'assistant',
  content: 'Listo.',
  operations: [],
  created_at: null,
  ...over
});

const serveHistory = (messages: IMenuChatMessage[]) =>
  server.use(
    http.get(`${API}/shopping/menu/chat`, () =>
      HttpResponse.json({ data: { week_start: '2026-11-09', messages } })
    )
  );

const serveReply = (body: {
  reply: string;
  operations: IMenuChatOperation[];
  preview: string[];
  source: 'ai' | 'fallback';
}) =>
  server.use(http.post(`${API}/shopping/menu/chat`, () => HttpResponse.json({ data: body })));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useMenuChat', () => {
  it('loads the conversation of the week', async () => {
    serveHistory([message({ role: 'user', content: 'Hola' }), message()]);

    const [state] = withSetup(() => useMenuChat(vi.fn()));
    await state.load('2026-11-09');

    expect(state.messages.value.map((row) => row.content)).toEqual(['Hola', 'Listo.']);
    expect(state.hasPending.value).toBe(false);
    expect(state.error.value).toBeNull();
  });

  it('reports a failed load and leaves the conversation empty', async () => {
    server.use(http.get(`${API}/shopping/menu/chat`, () => HttpResponse.json({}, { status: 500 })));

    const [state] = withSetup(() => useMenuChat(vi.fn()));
    await state.load('2026-11-09');

    expect(state.messages.value).toEqual([]);
    expect(state.error.value).toBe('No pudimos cargar la conversación.');
  });

  it('sends a message, keeps the reply and the preview without applying', async () => {
    serveHistory([]);
    let sent: unknown;
    server.use(
      http.post(`${API}/shopping/menu/chat`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({
          data: {
            reply: 'Cambio el lunes.',
            operations: [swap],
            preview: ['lun 9 nov · Almuerzo: sin receta → Arroz'],
            source: 'ai'
          }
        });
      })
    );

    const onApplied = vi.fn();
    const [state] = withSetup(() => useMenuChat(onApplied));

    const ok = await state.send('2026-11-09', 'cambia el lunes');

    expect(ok).toBe(true);
    expect(sent).toEqual({ week_start: '2026-11-09', message: 'cambia el lunes' });
    expect(state.messages.value.map((row) => row.role)).toEqual(['user', 'assistant']);
    expect(state.operations.value).toEqual([swap]);
    expect(state.preview.value).toHaveLength(1);
    expect(state.hasPending.value).toBe(true);
    expect(onApplied).not.toHaveBeenCalled();
  });

  it('ignores an empty message without calling the API', async () => {
    const [state] = withSetup(() => useMenuChat(vi.fn()));

    const ok = await state.send('2026-11-09', '   ');

    expect(ok).toBe(false);
    expect(state.messages.value).toEqual([]);
  });

  it('warns when the backend had to fall back', async () => {
    serveHistory([]);
    serveReply({ reply: 'No entendí.', operations: [], preview: [], source: 'fallback' });

    const [state] = withSetup(() => useMenuChat(vi.fn()));
    await state.send('2026-11-09', 'hola');

    expect(toast.warning).toHaveBeenCalled();
    expect(state.hasPending.value).toBe(false);
  });

  it('keeps the typed turn out of the list when the send fails', async () => {
    serveHistory([]);
    server.use(http.post(`${API}/shopping/menu/chat`, () => HttpResponse.json({}, { status: 500 })));

    const [state] = withSetup(() => useMenuChat(vi.fn()));
    const ok = await state.send('2026-11-09', 'hola');

    expect(ok).toBe(false);
    expect(state.messages.value).toEqual([]);
    expect(state.error.value).toBe('No pudimos enviar el mensaje.');
  });

  it('applies the pending operations and refreshes the menu', async () => {
    serveHistory([]);
    serveReply({ reply: 'Cambio el lunes.', operations: [swap], preview: ['cambio'], source: 'ai' });
    let applied: unknown;
    server.use(
      http.post(`${API}/shopping/menu/chat/apply`, async ({ request }) => {
        applied = await request.json();
        return HttpResponse.json({ data: { applied: [swap] } });
      })
    );

    const onApplied = vi.fn();
    const [state] = withSetup(() => useMenuChat(onApplied));
    await state.send('2026-11-09', 'cambia el lunes');

    const ok = await state.apply('2026-11-09');

    expect(ok).toBe(true);
    expect(applied).toEqual({ week_start: '2026-11-09', operations: [swap] });
    expect(state.hasPending.value).toBe(false);
    expect(onApplied).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Menú actualizado');
    expect(state.messages.value[state.messages.value.length - 1]?.content).toBe('Cambios aplicados al menú.');
  });

  it('does nothing when there is no pending operation', async () => {
    serveHistory([]);
    let calls = 0;
    server.use(
      http.post(`${API}/shopping/menu/chat/apply`, () => {
        calls += 1;
        return HttpResponse.json({ data: { applied: [] } });
      })
    );

    const onApplied = vi.fn();
    const [state] = withSetup(() => useMenuChat(onApplied));

    const ok = await state.apply('2026-11-09');

    expect(ok).toBe(false);
    expect(calls).toBe(0);
    expect(onApplied).not.toHaveBeenCalled();
  });

  it('keeps the operations so the user can retry when applying fails', async () => {
    serveHistory([]);
    serveReply({ reply: 'Cambio el lunes.', operations: [swap], preview: ['cambio'], source: 'ai' });
    server.use(http.post(`${API}/shopping/menu/chat/apply`, () => HttpResponse.json({}, { status: 500 })));

    const [state] = withSetup(() => useMenuChat(vi.fn()));
    await state.send('2026-11-09', 'cambia el lunes');

    const ok = await state.apply('2026-11-09');

    expect(ok).toBe(false);
    expect(state.hasPending.value).toBe(true);
    expect(state.error.value).toBe('No pudimos aplicar los cambios.');
  });
});
