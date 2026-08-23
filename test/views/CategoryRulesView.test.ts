import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server, API } from '../msw/server';
import { flushPromises } from '@vue/test-utils';
import CategoryRulesView from '@/views/category/CategoryRulesView.vue';

const { toast, route } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
  route: { params: { id: '7' } as Record<string, string> }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));
vi.mock('vue-router', () => ({ useRoute: () => route }));

const stubs = {
  'v-icon': true,
  'router-link': { props: ['to'], template: '<a><slot /></a>' }
};

const page = (rows: { id: number; description: string }[]) => ({
  data: rows,
  current_page: 1,
  per_page: 10,
  last_page: 1,
  total: rows.length
});

const handlers = {
  category: () => http.get(`${API}/categories/7`, () => HttpResponse.json({ id: 7, name: 'Mercado' })),
  rules: () =>
    http.get(`${API}/categories/7/rules`, () =>
      HttpResponse.json(page([{ id: 1, description: 'PLAZA VEA' }]))
    ),
  suggestions: () =>
    http.get(`${API}/categories/7/suggestions`, () =>
      HttpResponse.json(page([{ id: 2, description: 'METRO SURCO' }]))
    )
};

const openRules = async () => {
  const utils = render(CategoryRulesView, { global: { stubs } });
  await flushPromises();
  return utils;
};

describe('CategoryRulesView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    route.params = { id: '7' };
    server.use(handlers.category(), handlers.rules(), handlers.suggestions());
  });

  it('ofrece una salida explícita hacia las categorías', async () => {
    // Un modal no tiene dónde poner esto. En móvil es la salida que el usuario
    // busca antes que el «atrás» del sistema.
    await openRules();

    expect(screen.getByText('Volver a categorías')).toBeInTheDocument();
  });

  it('dice de qué categoría son las reglas', async () => {
    await openRules();

    expect(screen.getByText(/Mercado/)).toBeInTheDocument();
  });

  it('se sostiene con un texto genérico si el nombre no llega', async () => {
    // El nombre es un adorno del encabezado: que falle no justifica tumbar la
    // pantalla entera, que sí tiene las reglas.
    server.use(http.get(`${API}/categories/7`, () => new HttpResponse(null, { status: 500 })));

    await openRules();

    expect(screen.getByText(/Lo que se archiva automáticamente en esta categoría/)).toBeInTheDocument();
  });

  describe('pestañas', () => {
    it('se anuncian como pestañas y no como enlaces de la página actual', async () => {
      // Antes eran botones con `aria-current="page"`, que le dice a un lector
      // de pantalla algo que no es cierto.
      await openRules();

      const tabs = within(screen.getByRole('tablist')).getAllByRole('tab');

      expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
        'Reglas asignadas',
        'Sugerencias'
      ]);
    });

    it('arranca en las reglas ya asignadas', async () => {
      await openRules();

      expect(screen.getByRole('tab', { name: 'Reglas asignadas' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(screen.getByText('PLAZA VEA')).toBeInTheDocument();
    });

    it('trae las sugerencias al cambiar de pestaña', async () => {
      await openRules();

      await userEvent.click(screen.getByRole('tab', { name: 'Sugerencias' }));
      await flushPromises();

      expect(screen.getByText('METRO SURCO')).toBeInTheDocument();
      expect(screen.queryByText('PLAZA VEA')).toBeNull();
    });

    it('avisa cuando las reglas no se pudieron traer', async () => {
      server.use(http.get(`${API}/categories/7/rules`, () => new HttpResponse(null, { status: 500 })));

      await openRules();

      expect(toast.error).toHaveBeenCalledWith('Error al obtener las reglas asignadas', {
        timeout: 2000
      });
    });

    it('distingue el fallo de las sugerencias del de las reglas', async () => {
      server.use(
        http.get(`${API}/categories/7/suggestions`, () => new HttpResponse(null, { status: 500 }))
      );
      await openRules();

      await userEvent.click(screen.getByRole('tab', { name: 'Sugerencias' }));
      await flushPromises();

      expect(toast.error).toHaveBeenCalledWith('Error al obtener las sugerencias de reglas', {
        timeout: 2000
      });
    });
  });

  describe('adoptar una sugerencia', () => {
    it('la manda con el detalle que corresponde y avisa', async () => {
      const sync = vi.fn();
      server.use(
        http.post(`${API}/categories/7/sync`, async ({ request }) => {
          sync(await request.json());
          return HttpResponse.json({ ok: true });
        })
      );
      await openRules();
      await userEvent.click(screen.getByRole('tab', { name: 'Sugerencias' }));
      await flushPromises();

      await userEvent.click(screen.getByRole('button', { name: 'Agregar la regla METRO SURCO' }));
      await flushPromises();

      expect(sync).toHaveBeenCalledWith({ detail_id: 2 });
      expect(toast.success).toHaveBeenCalledWith('Regla sincronizada exitosamente', {
        timeout: 2000
      });
    });

    it('avisa cuando no se pudo', async () => {
      server.use(http.post(`${API}/categories/7/sync`, () => new HttpResponse(null, { status: 500 })));
      await openRules();
      await userEvent.click(screen.getByRole('tab', { name: 'Sugerencias' }));
      await flushPromises();

      await userEvent.click(screen.getByRole('button', { name: 'Agregar la regla METRO SURCO' }));
      await flushPromises();

      expect(toast.error).toHaveBeenCalledWith('Error al sincronizar la regla', { timeout: 2000 });
    });

    it('nombra cada acción por su regla, no sólo por su ícono', async () => {
      // Con un `title` en el ícono, un lector de pantalla anunciaba «Agregar
      // regla» tantas veces como filas hubiera, sin decir cuál.
      await openRules();

      expect(
        screen.getByRole('button', { name: 'Eliminar la regla PLAZA VEA' })
      ).toBeInTheDocument();
    });
  });
});

describe('CategoryRulesView cuando la API falla', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    route.params = { id: '7' };
    server.use(handlers.category());
  });

  it('deja la tabla en pie en vez de romper la pantalla', async () => {
    // El `catch` del modal viejo no devolvía nada, y `TablePaginate` asigna lo
    // que reciba antes de leer `data.data.length`: un error de red rompía el
    // render, no sólo la carga.
    server.use(
      http.get(`${API}/categories/7/rules`, () => new HttpResponse(null, { status: 500 }))
    );

    await openRules();

    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getByText('Volver a categorías')).toBeInTheDocument();
  });
});
