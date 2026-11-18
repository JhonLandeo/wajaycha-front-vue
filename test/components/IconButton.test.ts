import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import IconButton from '@/components/IconButton.vue';

const mount = (props: Record<string, unknown> = {}) =>
  render(IconButton, {
    props: { label: 'Configurar menú', icon: 'hi-cog', ...props },
    global: { stubs: { 'v-icon': true } }
  });

describe('IconButton', () => {
  it('expone un nombre accesible aunque no tenga texto visible', () => {
    mount();

    expect(screen.getByRole('button', { name: 'Configurar menú' })).toBeInTheDocument();
  });

  it('emite el clic y respeta el estado deshabilitado', async () => {
    const { emitted } = mount();
    await userEvent.click(screen.getByRole('button', { name: 'Configurar menú' }));
    expect(emitted().click).toHaveLength(1);

    const disabled = render(IconButton, {
      props: { label: 'Configurar menú', icon: 'hi-cog', disabled: true },
      global: { stubs: { 'v-icon': true } }
    });
    expect(within(disabled.container).getByRole('button', { name: 'Configurar menú' })).toBeDisabled();
  });
});
