import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import MainLayout from '@/layouts/MainLayout.vue';

/**
 * The shell: the frame every view is rendered inside. Two files reach all 27
 * views at once, which is why they were the first thing to fix and why these
 * cases are worth having — a regression here is a regression everywhere.
 *
 * `SideBar` is stubbed. Its own behaviour has its own suite; what matters here
 * is the wiring between them, and mounting the real one would drag in Pinia and
 * the router for no assertion made below.
 */
const sideBarStub = {
  props: ['isDrawerOpen'],
  emits: ['update-expanded', 'close'],
  template: `
    <aside data-testid="sidebar" :data-open="String(isDrawerOpen)">
      <button data-testid="rail-open" @click="$emit('update-expanded', true)"></button>
      <button data-testid="rail-close" @click="$emit('update-expanded', false)"></button>
      <button data-testid="sidebar-close" @click="$emit('close')"></button>
    </aside>
  `
};

const stubs = {
  SideBar: sideBarStub,
  AppBreadcrumbs: true,
  'v-icon': true
};

const mountLayout = () =>
  render(MainLayout, {
    slots: { main: '<p>contenido</p>' },
    global: { stubs }
  });

const sidebar = () => screen.getByTestId('sidebar');
const hamburger = () => screen.getByLabelText('Abrir menú');

describe('MainLayout', () => {
  beforeEach(() => {
    document.body.style.overflow = '';
  });

  it('renders the view it frames', () => {
    mountLayout();

    expect(screen.getByText('contenido')).toBeInTheDocument();
  });

  it('starts with the drawer shut', () => {
    mountLayout();

    expect(sidebar()).toHaveAttribute('data-open', 'false');
    expect(hamburger()).toHaveAttribute('aria-expanded', 'false');
  });

  /**
   * The entry point that did not exist. Without it a phone had no way to reach
   * the navigation labels at all.
   */
  it('opens the drawer from the hamburger', async () => {
    mountLayout();

    await userEvent.click(hamburger());

    expect(sidebar()).toHaveAttribute('data-open', 'true');
    expect(hamburger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('points the hamburger at the sidebar it controls', () => {
    mountLayout();

    expect(hamburger()).toHaveAttribute('aria-controls', 'app-sidebar');
  });

  it('closes the drawer when the sidebar asks', async () => {
    mountLayout();

    await userEvent.click(hamburger());
    await userEvent.click(screen.getByTestId('sidebar-close'));

    expect(sidebar()).toHaveAttribute('data-open', 'false');
  });

  /**
   * Tapping outside a drawer to dismiss it is the gesture people already have.
   * The curtain only exists while the drawer is open, so its absence is the
   * assertion for the closed state.
   */
  it('closes the drawer when the curtain is tapped', async () => {
    const { container } = mountLayout();

    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();

    await userEvent.click(hamburger());
    const curtain = container.querySelector('[aria-hidden="true"]');
    expect(curtain).not.toBeNull();

    await userEvent.click(curtain as Element);

    expect(sidebar()).toHaveAttribute('data-open', 'false');
  });

  /**
   * Without the lock the page keeps scrolling behind an open drawer, which on a
   * phone reads as the screen having split in two.
   */
  it('stops the page scrolling behind an open drawer', async () => {
    mountLayout();

    await userEvent.click(hamburger());
    expect(document.body.style.overflow).toBe('hidden');

    await userEvent.click(screen.getByTestId('sidebar-close'));
    expect(document.body.style.overflow).toBe('');
  });

  /**
   * Unmounting with the drawer open — logging out, say — would leave
   * `overflow: hidden` on a body nobody is going to clean up, and the whole
   * application loses its scroll until a reload.
   */
  it('gives the page its scroll back when it goes away', async () => {
    const { unmount } = mountLayout();

    await userEvent.click(hamburger());
    unmount();

    expect(document.body.style.overflow).toBe('');
  });

  /**
   * The margin is synced from the event's value rather than toggled on each
   * notice. Toggling inverts permanently the first time one is missed, which is
   * exactly what the previous `isExpanded = !isExpanded` did.
   */
  it('follows the rail width instead of toggling with each notice', async () => {
    const { container } = mountLayout();
    const main = container.querySelector('main') as HTMLElement;

    expect(main.className).toContain('md:ml-16');

    await userEvent.click(screen.getByTestId('rail-open'));
    expect(main.className).toContain('md:ml-64');

    // Dos avisos seguidos del mismo valor tienen que dejar el mismo margen.
    await userEvent.click(screen.getByTestId('rail-open'));
    expect(main.className).toContain('md:ml-64');

    await userEvent.click(screen.getByTestId('rail-close'));
    expect(main.className).toContain('md:ml-16');
  });

  /**
   * The bug that made this unusable on a phone: `ml-16`/`ml-64` with no
   * breakpoint ate between 64 and 256 px of a 360 px screen before any content
   * rendered. Every offset has to be behind `md:`.
   */
  it('never offsets the content below the md breakpoint', async () => {
    const { container } = mountLayout();
    const main = container.querySelector('main') as HTMLElement;

    const unprefixedOffset = /(^|\s)ml-(16|64)(\s|$)/;

    expect(main.className).not.toMatch(unprefixedOffset);

    await userEvent.click(screen.getByTestId('rail-open'));

    expect(main.className).not.toMatch(unprefixedOffset);
  });
});
