import { describe, it, expect, vi, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';

/**
 * La hoja usa `teleport`, así que su marcado vive al final de `document.body`
 * y no en el `container` que devuelve `render`. Todo va por `screen`.
 */
const open = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(BaseBottomSheet, { props: { title: 'Categoría actualizada', ...props }, slots });

const sheet = () => screen.getByRole('dialog');
const backdrop = () => sheet().parentElement as HTMLElement;
const closeButton = () => screen.getByRole('button', { name: 'Cerrar' });

afterEach(() => {
  vi.restoreAllMocks();
  document.body.style.overflow = '';
});

describe('BaseBottomSheet', () => {
  it('se anuncia como diálogo con el nombre que le dieron', () => {
    open();

    expect(screen.getByRole('dialog', { name: 'Categoría actualizada' })).toHaveAttribute(
      'aria-modal',
      'true'
    );
  });

  it('muestra la bajada cuando se la pasan', () => {
    open({ description: 'Dos datos opcionales.' });

    expect(screen.getByText('Dos datos opcionales.')).toBeInTheDocument();
  });

  it('no deja un párrafo vacío cuando no hay bajada', () => {
    open();

    expect(sheet().querySelector('p')).toBeNull();
  });

  it('muestra su contenido', () => {
    open({}, { default: '<p>¿Se repite?</p>' });

    expect(screen.getByText('¿Se repite?')).toBeInTheDocument();
  });

  it('muestra las acciones que le den', () => {
    open({}, { actions: '<button type="button">Listo</button>' });

    expect(screen.getByRole('button', { name: 'Listo' })).toBeInTheDocument();
  });

  it('no dibuja el pie cuando nadie le pasó acciones', () => {
    // Ese pie lleva el relleno del área segura; vacío deja una franja muerta
    // sobre la barra de gestos.
    open({}, { default: '<p>Contenido</p>' });

    expect(screen.queryByRole('button', { name: 'Listo' })).toBeNull();
  });

  describe('salidas', () => {
    it('cierra desde su propio botón', async () => {
      const { emitted } = open();

      await userEvent.click(closeButton());

      expect(emitted().close).toHaveLength(1);
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('cierra al tocar fuera', async () => {
      const { emitted } = open();

      await fireEvent.click(backdrop());

      expect(emitted().close).toHaveLength(1);
    });

    it('no cierra al tocar dentro', async () => {
      const { emitted } = open();

      await fireEvent.click(sheet());

      expect(emitted().close).toBeUndefined();
    });

    it('cierra con Escape', async () => {
      const { emitted } = open();

      await fireEvent.keyDown(sheet(), { key: 'Escape' });

      expect(emitted().close).toHaveLength(1);
    });

    it('cierra con el «atrás» del sistema', async () => {
      const { emitted } = open();

      await fireEvent.popState(window);

      expect(emitted().close).toHaveLength(1);
    });
  });

  it('se lleva el foco al abrirse', () => {
    open();

    expect(document.activeElement).toBe(sheet());
  });

  it('congela la página de atrás mientras está abierta', () => {
    open();

    expect(document.body.style.overflow).toBe('hidden');
  });

  it('deja ver una franja de la pantalla de atrás', () => {
    // Es lo que la distingue de un modal a pantalla completa: el usuario no
    // perdió el contexto sobre el que está contestando.
    open();

    expect(sheet()).toHaveClass('max-h-[85dvh]');
  });

  it('se ancla abajo en móvil y vuelve al centro desde `sm`', () => {
    open();

    expect(backdrop()).toHaveClass('items-end', 'sm:items-center');
  });
});
