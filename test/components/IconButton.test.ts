import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import IconButton from '@/components/IconButton.vue';

const mount = (props: Record<string, unknown> = {}) =>
  render(IconButton, {
    props: { label: 'Configurar menú', icon: 'hi-cog', ...props },
    global: { stubs: { 'v-icon': true } }
  });

const button = () => screen.getByRole('button', { name: 'Configurar menú' });

describe('IconButton', () => {
  it('expone un nombre accesible aunque no tenga texto visible', () => {
    mount();

    expect(button()).toBeInTheDocument();
  });

  it('emite el clic y respeta el estado deshabilitado', async () => {
    const { emitted } = mount();
    await userEvent.click(button());
    expect(emitted().click).toHaveLength(1);

    render(IconButton, {
      props: { label: 'Configurar menú', icon: 'hi-cog', disabled: true },
      global: { stubs: { 'v-icon': true } }
    });
    expect(screen.getAllByRole('button', { name: 'Configurar menú' })[1]).toBeDisabled();
  });

  it('anuncia el estado expandido y presionado', () => {
    mount({ expanded: true, pressed: false });

    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(button()).toHaveAttribute('aria-pressed', 'false');
  });

  it('anuncia que está cargando', () => {
    mount({ loading: true });

    expect(button()).toHaveAttribute('aria-busy', 'true');
  });

  it.each([
    [{}, 'text-ink-muted'],
    [{ variant: 'outline' }, 'border-line'],
    [{ variant: 'soft' }, 'bg-action/10'],
    [{ variant: 'danger' }, 'text-danger'],
    [{ variant: 'primary' }, 'bg-action-solid'],
    [{ tone: 'info' }, 'text-info'],
    [{ selected: true }, 'bg-action-solid']
  ])('traduce %o a su clase', (props, expected) => {
    mount(props);

    expect(button()).toHaveClass(expected);
  });

  it('cambia el tamaño y puede mostrar la etiqueta', () => {
    mount({ size: 'sm' });
    expect(button()).toHaveClass('h-8', 'w-8');

    render(IconButton, {
      props: { label: 'Configurar menú', icon: 'hi-cog', showLabel: true },
      global: { stubs: { 'v-icon': true } }
    });
    expect(screen.getAllByText('Configurar menú').at(-1)).toBeInTheDocument();
  });
});
