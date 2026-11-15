import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MenuChatSheet from '@/views/shopping/components/MenuChatSheet.vue';
import type { IMenuChatMessage } from '@/interfaces/IShopping';

const assistantMessage = (over: Partial<IMenuChatMessage> = {}): IMenuChatMessage => ({
  id: 1,
  role: 'assistant',
  content: 'Cambio el lunes por arroz.',
  operations: [],
  created_at: null,
  ...over
});

const mountSheet = (over: Record<string, unknown> = {}) =>
  render(MenuChatSheet, {
    props: {
      messages: [],
      preview: [],
      hasPending: false,
      loading: false,
      sending: false,
      applying: false,
      error: null,
      ...over
    }
  });

describe('MenuChatSheet', () => {
  it('opens as a labelled sheet with a hint when there is no conversation', () => {
    mountSheet();

    expect(screen.getByRole('dialog', { name: 'Ajustar menú' })).toBeInTheDocument();
    expect(screen.getByText(/Prueba: “cambia el martes/)).toBeInTheDocument();
  });

  it('shows the conversation', () => {
    mountSheet({ messages: [assistantMessage({ role: 'user', content: 'Hola' }), assistantMessage()] });

    expect(screen.getByText('Hola')).toBeInTheDocument();
    expect(screen.getByText('Cambio el lunes por arroz.')).toBeInTheDocument();
  });

  it('emits the typed message and clears the input', async () => {
    const { emitted } = mountSheet();
    const input = screen.getByRole('textbox', { name: 'Mensaje para ajustar el menú' });

    await userEvent.type(input, 'cambia el lunes');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(emitted().send).toEqual([['cambia el lunes']]);
    expect(input).toHaveValue('');
  });

  it('keeps send disabled while sending or with an empty message', async () => {
    mountSheet({ sending: true });

    expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled();
  });

  it('shows the preview and emits apply only when there is a pending change', async () => {
    const { emitted } = mountSheet({
      preview: ['lun 9 nov · Almuerzo: sin receta → Arroz'],
      hasPending: true
    });

    expect(screen.getByText(/lun 9 nov · Almuerzo: sin receta → Arroz/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Aplicar cambios' }));

    expect(emitted().apply).toHaveLength(1);
  });

  it('hides the apply action when there is nothing pending', () => {
    mountSheet();

    expect(screen.queryByRole('button', { name: 'Aplicar cambios' })).not.toBeInTheDocument();
  });

  it('surfaces the error inline', () => {
    mountSheet({ error: 'No pudimos enviar el mensaje.' });

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos enviar el mensaje.');
  });
});
