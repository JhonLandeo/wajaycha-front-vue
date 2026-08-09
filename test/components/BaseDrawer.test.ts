import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BaseDrawer from '@/components/BaseDrawer.vue';

const stubs = { 'v-icon': true };

const open = (props: Record<string, unknown> = {}) =>
  render(BaseDrawer, {
    props: { modelValue: true, title: 'Filtros', ...props },
    global: { stubs }
  });

describe('BaseDrawer', () => {
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('shows the title it was given', () => {
    open();

    expect(screen.getByRole('heading', { name: 'Filtros' })).toBeInTheDocument();
  });

  it('renders its default slot content', () => {
    render(BaseDrawer, {
      props: { modelValue: true, title: 'Filtros' },
      slots: { default: '<p>Contenido del panel</p>' },
      global: { stubs }
    });

    expect(screen.getByText('Contenido del panel')).toBeInTheDocument();
  });

  it('renders no footer region when no footer slot was provided', () => {
    const { container } = open();

    expect(container.querySelector('footer')).toBeNull();
    expect(screen.queryByText('Aplicar')).toBeNull();
  });

  it('renders the footer slot when one is provided', () => {
    render(BaseDrawer, {
      props: { modelValue: true, title: 'Filtros' },
      slots: { footer: '<button>Aplicar</button>' },
      global: { stubs }
    });

    expect(screen.getByRole('button', { name: 'Aplicar' })).toBeInTheDocument();
  });

  it('asks the parent to close when the close button is pressed', async () => {
    const { emitted } = open();

    await userEvent.click(screen.getAllByRole('button')[0]);

    expect(emitted()['update:modelValue']).toEqual([[false]]);
  });

  it('locks the page behind it while open', async () => {
    const { rerender } = render(BaseDrawer, {
      props: { modelValue: false, title: 'Filtros' },
      global: { stubs }
    });
    expect(document.body.style.overflow).toBe('');

    await rerender({ modelValue: true });

    expect(document.body.style.overflow).toBe('hidden');
  });

  it('gives the page back its scroll when closed', async () => {
    const { rerender } = open();
    await rerender({ modelValue: true });

    await rerender({ modelValue: false });

    expect(document.body.style.overflow).toBe('');
  });

  // Without this the page stays frozen forever if the drawer is torn down while
  // open — a route change mid-drawer would leave the app unscrollable.
  it('gives the page back its scroll if it is destroyed while still open', async () => {
    const { rerender, unmount } = render(BaseDrawer, {
      props: { modelValue: false, title: 'Filtros' },
      global: { stubs }
    });
    await rerender({ modelValue: true });
    expect(document.body.style.overflow).toBe('hidden');

    unmount();

    expect(document.body.style.overflow).toBe('');
  });
});
